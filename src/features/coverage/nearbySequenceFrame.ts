/** Resolve one coverage click from local image tiles; never enumerate a sequence or call image search. */
type TurboBbox = [number, number, number, number];

type Tile = [number, number, number];
interface ImageLayer { length: number; feature(index: number): { properties: Record<string, any>; extent?: number; loadGeometry(): { x: number; y: number }[][] } }
interface TileSource {
  layer: ImageLayer;
  index?: { visitIndices(bbox: TurboBbox, signal: AbortSignal, visit: (index: number) => void): Promise<void> };
}
export interface NearbyFrameDependencies {
  localFirst?: boolean;
  visitLocal?: (visit: (id: string, lon: number, lat: number) => void) => void;
  reportEarlyFrame?: (sample: Record<string, unknown>) => void;
  promotionSignal?: AbortSignal;
  acceptedAt?: () => number | undefined;
  reportTiming?: (stage: 'frameFirstCandidate' | 'frameConfirmWait' | 'clickExtensionWait' | 'frameAgeAtPromotion' | 'frameBudgetAtPromotion' | 'frameRemainingWait' | 'regionalTileLoad' | 'regionalTileScan' | 'regionalCandidateSelection' | 'regionalSpatialScan', elapsed: number) => void;
  /** Apply the same active coverage constraints before accepting a nearby frame. */
  matches?: (properties: Record<string, any>) => boolean;
  // Reuse host geometry helpers; installations may keep coverage utilities in one file.
  boxes: (points: readonly { lon: number; lat: number }[]) => TurboBbox[];
  tiles: (bbox: TurboBbox, zoom: number) => Iterable<Tile>;
  load: (tile: Tile, signal: AbortSignal) => Promise<TileSource | null>;
  distance: (lat1: number, lon1: number, lat2: number, lon2: number) => number;
  cached?: (tile: Tile) => boolean;
  allowLateHover?: () => boolean;
  deadlineOwner?: () => 'deadlineClick' | 'deadlinePromoted' | 'deadlineHover';
  reportPick?: (event: 'frameFirstConfirmed' | 'frameFirstChanged' | 'clickExtensionStarted' | 'clickExtensionRecovered' | 'clickExtensionMiss' | 'deadlineClick' | 'deadlinePromoted' | 'deadlineHover' | 'deadlinePendingLoad' | 'deadlineScanning' | 'deadlineAfterGrace' | 'deadlinePendingCenter' | 'regionalGraceStarted' | 'regionalGraceRecovered' | 'regionalDeadlineWithCandidate' | 'regionalDeadlineMiss' | 'regionalWarmFirst' | 'regionalNeighborCached' | 'regionalPruned') => void;
  tileLowerBound?: (location: { lon: number; lat: number }, tile: Tile) => number;
}

/** Conservative haversine lower bound for any point inside this Web Mercator tile. */
export function coverageTileDistanceLowerBound(location: { lon: number; lat: number }, [x, y, zoom]: Tile): number {
  const size = 2 ** zoom;
  const radians = Math.PI / 180;
  const west = x / size * 360 - 180;
  const east = (x + 1) / size * 360 - 180;
  const latitude = (row: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * row / size))) / radians;
  const north = latitude(y), south = latitude(y + 1);
  const gap = (value: number, min: number, max: number) => Math.max(min - value, value - max, 0);
  const lon = ((location.lon + 180) % 360 + 360) % 360 - 180;
  const deltaLon = Math.min(gap(lon, west, east), gap(lon - 360, west, east), gap(lon + 360, west, east));
  const deltaLat = gap(location.lat, south, north);
  // Each nonnegative term uses an independent minimum, so the result cannot overestimate.
  const cosine = Math.cos(location.lat * radians) * Math.cos(Math.max(Math.abs(south), Math.abs(north)) * radians);
  const a = Math.sin(deltaLat * radians / 2) ** 2 + cosine * Math.sin(deltaLon * radians / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(Math.min(1, a)));
}

// Reuse the sequence membership found during a complete cold scan. The decoded
// layer is tied to cached tile bytes, with only a few bounded memberships per tile.
const nearbyMembers = new WeakMap<ImageLayer, Map<string, Uint32Array>>();
const maxMembership = 8192;
const maxSequencesPerTile = 4;

/** Await abort even when an SDK/network adapter fails to settle after cancellation. */
function cancellable<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () => { signal.removeEventListener('abort', abort); reject(new DOMException('Cancelled', 'AbortError')); };
    if (signal.aborted) { work.catch(() => undefined); abort(); return; }
    signal.addEventListener('abort', abort, { once: true });
    work.then(value => { signal.removeEventListener('abort', abort); resolve(value); }, error => { signal.removeEventListener('abort', abort); reject(error); });
  });
}

/**
 * Search at most 2×2 z14 tiles with two concurrent downloads and 8 ms scan slices.
 * A sub-tile envelope tolerates coarse regional line displacement without a broad
 * search. A four-second cold-network deadline returns the best completed candidate;
 * timeouts and transport failures remain distinguishable from complete empty results.
 * Caller cancellation propagates; no sequence enumeration or Graph search occurs.
 */
export async function findNearbySequenceFrame(sequenceId: string, location: { lon: number; lat: number }, signal: AbortSignal,
  dependencies: NearbyFrameDependencies, budgetMs = 4000): Promise<string | undefined> {
  if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
  if (!Number.isFinite(location.lon) || !Number.isFinite(location.lat) || Math.abs(location.lat) > 85.04) return undefined;
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener('abort', abort, { once: true });
  // Observe priority promotion separately
  // from the consumer's joinedFrameWait, which begins after click checks.
  const promotion = dependencies.reportTiming ? dependencies.promotionSignal : undefined;
  const audit = dependencies.reportEarlyFrame;
  type Hit = { id: string; at: number; distance: number; center: boolean };
  let initial: Hit | undefined, near400: Hit | undefined, near100: Hit | undefined;
  let firstSourceAt: number | undefined, centerSourceAt: number | undefined;
  let loads = 0, sources = 0;
  const began = audit || promotion || dependencies.acceptedAt ? performance.now() : 0;
  let promotedAt: number | undefined;
  const promoted = () => {
    if (signal.aborted) return;
    promotedAt = performance.now();
    const age = promotedAt - began;
    dependencies.reportTiming?.('frameAgeAtPromotion', age);
    dependencies.reportTiming?.('frameBudgetAtPromotion', Math.max(0, budgetMs - age));
  };
  if (promotion?.aborted) promoted();
  else promotion?.addEventListener('abort', promoted, { once: true });
  let timedOut = false;
  let pending = 0, grace = false;
  let centerPending = false;
  let extensionStart: number | undefined;
  const extendClick = () => {
    if (extensionStart !== undefined || nearest || !pending || controller.signal.aborted) return false;
    const accepted = dependencies.acceptedAt?.();
    if (accepted == null) return false;
    const now = performance.now();
    const until = Math.min(accepted + budgetMs, began + budgetMs + 1500);
    if (!(until > now)) return false;
    extensionStart = now;
    grace = true; // Drain only the loads already in flight.
    dependencies.reportPick?.('clickExtensionStarted');
    timer = setTimeout(expire, until - now);
    return true;
  };
  let recoveryAt: number | undefined;
  const expire = () => {
    if (extendClick()) return;
    // Drain the existing center request once. A speculative hover or a
    // priority hold alone cannot extend this deadline.
    if (dependencies.localFirst && !nearest && centerPending && !controller.signal.aborted &&
        recoveryAt == null && (!dependencies.promotionSignal || dependencies.acceptedAt?.() != null)) {
      recoveryAt = performance.now();
      grace = true;
      timer = setTimeout(expire, 1500);
      return;
    }
    timedOut = true;
    if (dependencies.deadlineOwner) dependencies.reportPick?.(dependencies.deadlineOwner());
    dependencies.reportPick?.(pending ? 'deadlinePendingLoad' : 'deadlineScanning');
    if (centerPending) dependencies.reportPick?.('deadlinePendingCenter');
    if (grace && extensionStart === undefined) dependencies.reportPick?.('deadlineAfterGrace');
    abort();
  };
  let timer = setTimeout(() => {
    // A promoted lookup checks its accepted click in expire().
    if (!nearest && pending && !controller.signal.aborted && dependencies.allowLateHover?.()) {
      grace = true;
      dependencies.reportPick?.('regionalGraceStarted');
      timer = setTimeout(expire, 600);
    } else expire();
  }, budgetMs);
  let tileError: unknown;
  let nearest: string | undefined, best = Infinity;
  let first: { id: string; at: number } | undefined;
  let localSource: 'metadata' | 'tile' | undefined;
  let cachedScans = 0;
  const check = () => { if (controller.signal.aborted) throw new DOMException('Cancelled', 'AbortError'); };
  try {
    const cosine = Math.cos(location.lat * Math.PI / 180);
    const radius = Math.min(1500, 40075016.686 * cosine / 16384 * 0.45);
    const limit = Math.min(radius, 400);
    if (dependencies.localFirst) {
      dependencies.visitLocal?.((id, lon, lat) => {
        const distance = dependencies.distance(location.lat, location.lon, lat, lon);
        if (distance <= limit && distance < best) {
          nearest = id;
          best = distance;
          localSource = 'metadata';
        }
      });
    }
    const dy = radius / 111320, dx = dy / cosine;
    const boxes = dependencies.boxes([{ lon: location.lon - dx, lat: location.lat - dy }, { lon: location.lon + dx, lat: location.lat + dy }]);
    const tiles = new Map<string, Tile>();
    for (const box of boxes) for (const tile of dependencies.tiles(box, 14)) tiles.set(tile.join('/'), tile);
    if (tiles.size > 4 && !localSource) return undefined;
    if (localSource) tiles.clear();
    // Try the tile containing the click first; cold neighboring tiles must not
    // consume the lookup budget before the most useful tile is considered.
    const n = 2 ** 14;
    const cx = Math.max(0, Math.min(n - 1, Math.floor((location.lon + 180) / 360 * n)));
    const cy = Math.max(0, Math.min(n - 1, Math.floor((1 - Math.asinh(Math.tan(location.lat * Math.PI / 180)) / Math.PI) / 2 * n)));
    const ordered = [...tiles.values()].sort((a, b) => Number(b[0] === cx && b[1] === cy) - Number(a[0] === cx && a[1] === cy));
    const remaining = new Map(ordered.map(tile => [tile, dependencies.tileLowerBound?.(location, tile) ?? 0]));
    // Give the second download slot to the closest possible neighbor.
    // Stable ties preserve the containing tile first, including on boundaries.
    ordered.sort((a, b) => remaining.get(a)! - remaining.get(b)!);
    // While the containing tile loads, inspect cached neighbors before
    // starting more downloads. Preserve distance order within each group.
    if (ordered.length > 2 && dependencies.cached && !dependencies.cached(ordered[0])) {
      const warm = new Set(ordered.slice(1).filter(dependencies.cached));
      if (warm.size && !warm.has(ordered[1])) {
        ordered.splice(1, ordered.length - 1, ...ordered.slice(1).sort((a,b) => Number(warm.has(b)) - Number(warm.has(a))));
        dependencies.reportPick?.('regionalNeighborCached');
      }
    }
    // Leave a small margin for rounding. Equal-distance tiles retain their existing behavior.
    const canSkip = (lowerBound: number) => lowerBound > Math.min(radius, best) + 0.01;
    let next = 0;
    const inspect = async (tile: Tile) => {
      check();
      const started = dependencies.reportTiming ? performance.now() : 0;
      let source: TileSource | null;
      const center = tile[0] === cx && tile[1] === cy;
      if (center) centerPending = true;
      if (audit) loads++;
      pending++;
      try { source = await cancellable(dependencies.load(tile, controller.signal), controller.signal); }
      finally { pending--; if (center) centerPending = false; }
      check();
      const loaded = audit || dependencies.reportTiming ? performance.now() : 0;
      dependencies.reportTiming?.('regionalTileLoad', loaded - started);
      if (!source) return;
      if (audit) {
        sources++;
        firstSourceAt ??= loaded;
        if (center) centerSourceAt = loaded;
      }
      const [tx, ty, z] = tile, n = 2 ** z;
      const memberships = nearbyMembers.get(source.layer);
      const cached = memberships?.get(sequenceId);
      let found: number[] | undefined = cached || source.index ? undefined : [];
      let selectionMs = 0;
      const consider = (i: number) => {
        check();
        const feature = source.layer.feature(i), props = feature.properties;
        if (props.id == null || props.sequence_id == null || String(props.sequence_id) !== sequenceId) return;
        if (found) {
          if (found.length < maxMembership) found.push(i);
          else found = undefined;
        }
        const selecting = dependencies.reportTiming ? performance.now() : 0;
        try {
          if (dependencies.matches && !dependencies.matches(props)) return;
          const point = feature.loadGeometry()?.[0]?.[0], extent = Number(feature.extent) || 4096;
          if (!point || point.x < 0 || point.y < 0 || point.x >= extent || point.y >= extent) return;
          const lon = (tx + point.x / extent) / n * 360 - 180;
          const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + point.y / extent) / n))) * 180 / Math.PI;
          if (!boxes.some(box => lon >= box[0] && lon <= box[2] && lat >= box[1] && lat <= box[3])) return;
          const distance = dependencies.distance(location.lat, location.lon, lat, lon);
          if (distance <= radius && distance < best) {
            best = distance;
            nearest = String(props.id);
            if (audit && (!initial || (!near400 && distance <= 400) || (!near100 && distance <= 100))) {
              const hit = { id: nearest, at: performance.now(), distance, center };
              initial ??= hit;
              if (distance <= 400) near400 ??= hit;
              if (distance <= 100) near100 ??= hit;
            }
            if (promotion && !first && !promotion.aborted) first = { id: nearest, at: performance.now() };
          }
        } finally {
          if (dependencies.reportTiming) selectionMs += performance.now() - selecting;
        }
      };
      if (source.index) {
        for (const box of boxes) await cancellable(source.index.visitIndices(box, controller.signal, consider), controller.signal);
      } else {
        let deadline = performance.now() + 8;
        const count = cached?.length ?? source.layer.length;
        for (let i = 0; i < count; i++) {
          if ((i & 255) === 0 && performance.now() >= deadline) {
            await new Promise(resolve => setTimeout(resolve, 0)); deadline = performance.now() + 8;
          }
          consider(cached ? cached[i] : i);
        }
        if (found) {
          const entries = memberships ?? new Map<string, Uint32Array>();
          if (entries.size >= maxSequencesPerTile) entries.delete(entries.keys().next().value!);
          entries.set(sequenceId, Uint32Array.from(found));
          nearbyMembers.set(source.layer, entries);
        }
      }
      if (dependencies.reportTiming) {
        const elapsed = performance.now() - loaded;
        dependencies.reportTiming('regionalTileScan', elapsed);
        dependencies.reportTiming('regionalCandidateSelection', selectionMs);
        // Includes cooperative yields while finding matching sequence members.
        dependencies.reportTiming('regionalSpatialScan', Math.max(0, elapsed - selectionMs));
      }
    };
    // Inspect warm sources before issuing cold requests. Remove each inspected
    // tile from both queues so misses never scan the same layer twice.
    if (dependencies.localFirst && dependencies.cached) {
      for (const tile of ordered.slice()) {
        if (!dependencies.cached(tile) || canSkip(remaining.get(tile) ?? 0)) continue;
        check();
        cachedScans++;
        try { await inspect(tile); }
        catch (error) { if (controller.signal.aborted) throw error; tileError = error; }
        remaining.delete(tile);
        ordered.splice(ordered.indexOf(tile), 1);
        if (nearest && best <= limit) {
          localSource = 'tile';
          ordered.length = 0;
          break;
        }
      }
    }
    const worker = async () => {
      while (!grace && next < ordered.length && !controller.signal.aborted) {
        const tile = ordered[next++];
        if (!canSkip(remaining.get(tile) ?? 0)) {
          try { await inspect(tile); }
          catch (error) { if (controller.signal.aborted) throw error; tileError = error; }
        }
        else dependencies.reportPick?.('regionalPruned');
        remaining.delete(tile);
        if (recoveryAt != null && nearest) controller.abort();
        if (remaining.size && [...remaining.values()].every(canSkip)) {
          if (next < ordered.length) dependencies.reportPick?.('regionalPruned');
          controller.abort();
        }
      }
    };
    // A warm containing tile often proves the nearest frame on its own.
    // Allow one task for its scan, never wait for a cold fetch or a long scan.
    const warmFirst = ordered.length > 1 && dependencies.cached?.(ordered[0]) &&
      !dependencies.cached(ordered[1]);
    if (warmFirst) {
      dependencies.reportPick?.('regionalWarmFirst');
      let wake: ReturnType<typeof setTimeout> | undefined;
      const first = worker();
      try {
        await Promise.race([first, new Promise<void>(resolve => { wake = setTimeout(resolve, 0); })]);
        await Promise.all([first, worker()]);
      } finally { clearTimeout(wake); }
    } else await Promise.all([worker(), worker()]);
  } catch (error) {
    if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
    // Report a local miss or timeout; never substitute the sequence representative.
  } finally {
    promotion?.removeEventListener('abort', promoted);
    if (promotedAt !== undefined && !signal.aborted)
      dependencies.reportTiming?.('frameRemainingWait', performance.now() - promotedAt);
    clearTimeout(timer); signal.removeEventListener('abort', abort); controller.abort();
  }
  if (extensionStart !== undefined) {
    dependencies.reportTiming?.('clickExtensionWait', performance.now() - extensionStart);
    dependencies.reportPick?.(nearest ? 'clickExtensionRecovered' : 'clickExtensionMiss');
  } else if (grace && nearest) dependencies.reportPick?.('regionalGraceRecovered');
  if (grace && !nearest) timedOut = true;
  if (timedOut) dependencies.reportPick?.(nearest ? 'regionalDeadlineWithCandidate' : 'regionalDeadlineMiss');
  if (audit && !signal.aborted) {
    const end = performance.now();
    const accepted = dependencies.acceptedAt?.();
    // Holding a pending lookup during tool checks does not yet confirm a click.
    const origin = accepted ?? began;
    const elapsed = (at: number) => Math.round(Math.max(0, at - origin) * 10) / 10;
    const compare = (hit?: Hit) => hit && ({
      waitMs: elapsed(hit.at), availableAtJoin: accepted != null && hit.at <= accepted,
      remainingMs: Math.round(Math.max(0, end - Math.max(origin, hit.at)) * 10) / 10,
      center: hit.center, distanceM: Math.round(hit.distance), sameFrame: hit.id === nearest,
      extraDistanceM: Math.round(hit.distance - best)
    });
    audit({
      kind: accepted != null ? 'joined' : dependencies.promotionSignal ? 'hover' : 'direct',
      outcome: nearest ? 'hit' : timedOut ? 'timeout' : tileError ? 'error' : 'miss',
      ...(dependencies.localFirst ? { localFirst: true, localSource, cachedScans,
        recoveryMs: recoveryAt == null ? undefined : Math.round(end - recoveryAt) } : {}),
      timedOut, loads, sources, totalMs: elapsed(end),
      firstSourceMs: firstSourceAt == null ? undefined : elapsed(firstSourceAt),
      centerSourceMs: centerSourceAt == null ? undefined : elapsed(centerSourceAt),
      finalDistanceM: nearest ? Math.round(best) : undefined,
      first: compare(initial), within400: compare(near400), within100: compare(near100)
    });
  }
  if (!nearest && timedOut) throw new DOMException("Nearby image tiles did not finish in time", "TimeoutError");
  if (!nearest && tileError) throw tileError;
  if (first && nearest && !promotion?.aborted && !signal.aborted) {
    dependencies.reportTiming?.('frameFirstCandidate', first.at - began);
    dependencies.reportTiming?.('frameConfirmWait', performance.now() - first.at);
    dependencies.reportPick?.(first.id === nearest ? 'frameFirstConfirmed' : 'frameFirstChanged');
  }
  return nearest;
}
