import { GRAPH_API } from '../../utils/constants';
import { imageAltitudeFields } from '../../utils/imageAltitude';
import { SequenceMemoryCache, SEQUENCE_MEMORY_LIMITS, sequenceIndexWeight } from './sequenceMemoryBudget';
import type { SequenceMemoryLimits } from './sequenceMemoryBudget';
import type { SequenceCoordinate } from './sequenceCoordinates';

export const SEQUENCE_DEMAND_LIMITS = { radius: 64, step: 32, retained: 384 } as const;
type Pending<T> = { controller: AbortController; users: number; promise: Promise<T> };
type Index = { generation: number; ids: string[]; positions: Map<string, number> };
const cancelled = () => new DOMException('Cancelled', 'AbortError');
const check = (signal: AbortSignal) => { if (signal.aborted) throw cancelled(); };
const valid = (p: SequenceCoordinate) => Number.isFinite(p.lon) && Number.isFinite(p.lat) && Math.abs(p.lon) <= 180 && Math.abs(p.lat) <= 90;

/** Ordered IDs are cheap navigation data. Coordinates are a separate, bounded cache.
 * All network operations belong to a selection/tool signal; failed/aborted work
 * never becomes a successful cache entry. Full routes live in the existing store.
 */
export class SequenceDemandData {
  private indices: SequenceMemoryCache<Index>;
  private points = new Map<string, Map<string, SequenceCoordinate>>();
  private generation = 0;
  private pendingIds = new Map<string, Pending<Index>>();
  private pendingCoordinates = new Map<string, Pending<SequenceCoordinate[]> & { sequenceId: string; ids: string[] }>();
  readonly diagnostics = { indexHits: 0, indexStarts: 0, staleWindowsSkipped: 0, windows: 0, cachedIds: 0, joinedIds: 0, requestedIds: 0, batches: 0 };
  constructor(private readonly fetchJson: (url: string, signal: AbortSignal) => Promise<any>,
    limits: SequenceMemoryLimits = SEQUENCE_MEMORY_LIMITS.indices,
    private readonly mark?: (stage: 'contextDwell' | 'contextIndex' | 'contextRange' | 'contextPage' | 'contextIndexed') => void,
    private readonly indexSlice?: (start: number) => void) {
    this.indices = new SequenceMemoryCache(limits, index => sequenceIndexWeight(index.ids), key => this.points.delete(key));
  }
  /** Retained index estimates only; the current operation may use an uncached oversized index. */
  get memoryStats(): { entries: number; items: number; estimatedBytes: number } { return this.indices.stats; }
  private async index(sequenceId: string, signal: AbortSignal): Promise<Index> {
    check(signal);
    const cached = this.indices.get(sequenceId); if (cached) { this.diagnostics.indexHits++; return cached; }
    let entry = this.pendingIds.get(sequenceId);
    if (!entry || entry.controller.signal.aborted) {
      this.diagnostics.indexStarts++;
      const controller = new AbortController(), requestSignal = controller.signal;
      const promise = (async () => {
        const ids: string[] = [], positions = new Map<string, number>(), visited = new Set<string>();
        let next = `${GRAPH_API.BASE}/image_ids?sequence_id=${encodeURIComponent(sequenceId)}`;
        while (next) {
          check(requestSignal);
          if (visited.has(next)) throw new Error('Mapillary sequence pagination repeated');
          visited.add(next);
          const data = await this.fetchJson(next, requestSignal); check(requestSignal);
          if (!Array.isArray(data.data)) throw new Error('Mapillary returned invalid sequence data');
          this.mark?.('contextPage');
          // Construct the final position map directly. Preserve first occurrence
          // across pages without allocating one temporary tuple per capture.
          let sliceStart = performance.now(), deadline = sliceStart + 4;
          for (let i = 0; i < data.data.length; i++) {
            if (i && (i & 1023) === 0 && performance.now() >= deadline) {
              this.indexSlice?.(sliceStart);
              await new Promise(resolve => setTimeout(resolve, 0));
              check(requestSignal);
              sliceStart = performance.now();
              deadline = sliceStart + 4;
            }
            const value = data.data[i].id;
            if (value == null) continue;
            const id = String(value);
            if (positions.has(id)) continue;
            positions.set(id, ids.length);
            ids.push(id);
          }
          this.indexSlice?.(sliceStart);
          next = data.paging?.next || '';
          if (next && new URL(next).origin !== new URL(GRAPH_API.BASE).origin) throw new Error('Unexpected sequence pagination host');
        }
        if (!ids.length) throw new Error('This sequence has no available images');
        const index = { generation: this.generation, ids, positions };
        check(requestSignal); this.indices.set(sequenceId, index);
        this.mark?.('contextIndexed');
        return index;
      })();
      entry = { controller, promise, users: 0 }; this.pendingIds.set(sequenceId, entry);
      const task = entry;
      const cleanup = () => { if (this.pendingIds.get(sequenceId) === task) this.pendingIds.delete(sequenceId); };
      promise.then(cleanup, cleanup);
    }
    return this.subscribe(entry, signal);
  }

  // Selection and tools may share transport, but never share cancellation ownership.
  private subscribe<T>(task: Pending<T>, signal: AbortSignal): Promise<T> {
    ++task.users;
    return new Promise<T>((resolve, reject) => {
      const producer = task.controller.signal;
      let settled = false;
      const release = () => {
        if (settled) return false;
        settled = true;
        signal.removeEventListener('abort', abort);
        producer.removeEventListener('abort', abort);
        --task.users;
        return true;
      };
      const abort = () => {
        if (!release()) return;
        reject(cancelled());
        if (!task.users && !producer.aborted) task.controller.abort();
      };
      signal.addEventListener('abort', abort, { once: true });
      producer.addEventListener('abort', abort, { once: true });
      task.promise.then(value => { if (release()) resolve(value); }, error => { if (release()) reject(error); });
      if (signal.aborted || producer.aborted) abort();
    });
  }

  // Join only same-sequence work, including partially overlapping windows.
  // A reader leaving must never cancel another reader's remaining batch.
  private async coordinates(sequenceId: string, batch: string[], signal: AbortSignal): Promise<SequenceCoordinate[]> {
    const remaining = new Set(batch);
    const reads: Promise<SequenceCoordinate[]>[] = [];
    for (const task of this.pendingCoordinates.values()) {
      if (task.sequenceId !== sequenceId || task.controller.signal.aborted) continue;
      const shared = new Set(task.ids.filter(id => remaining.delete(id)));
      if (!shared.size) continue;
      this.diagnostics.joinedIds += shared.size;
      reads.push(this.subscribe(task, signal).then(points => points.filter(p => shared.has(p.id))));
      if (!remaining.size) break;
    }
    if (remaining.size) reads.push(this.startBatch(sequenceId, [...remaining], signal));
    return (await Promise.all(reads)).flat();
  }

  private startBatch(sequenceId: string, batch: string[], signal: AbortSignal): Promise<SequenceCoordinate[]> {
    const key = JSON.stringify([sequenceId, batch]);
    this.diagnostics.batches++;
    this.diagnostics.requestedIds += batch.length;
    const controller = new AbortController();
    const promise = this.downloadBatch(batch, controller.signal);
    const task = { controller, promise, users: 0, sequenceId, ids: batch };
    this.pendingCoordinates.set(key, task);
    const cleanup = () => {
      if (this.pendingCoordinates.get(key) === task) this.pendingCoordinates.delete(key);
    };
    promise.then(cleanup, cleanup);
    return this.subscribe(task, signal);
  }

  private async downloadBatch(batch: string[], signal: AbortSignal): Promise<SequenceCoordinate[]> {
    const points: SequenceCoordinate[] = [];
    const data = await this.fetchJson(`${GRAPH_API.BASE}/?ids=${batch.join(',')}&fields=id,geometry,captured_at,computed_altitude,altitude`, signal); check(signal);
    for (const id of batch) {
      const value = data[id], xy = value?.geometry?.coordinates;
      if (!xy) continue;
      const point = { id, lon: xy[0], lat: xy[1], ...imageAltitudeFields(value), captured_at: value.captured_at ? new Date(value.captured_at).getTime() : undefined };
      if (valid(point)) points.push(point);
    }
    return points;
  }

  async ids(sequenceId: string, signal: AbortSignal): Promise<readonly string[]> { return (await this.index(sequenceId, signal)).ids; }
  seed(sequenceId: string, values: readonly SequenceCoordinate[]): void {
    const cache = this.points.get(sequenceId) || new Map<string, SequenceCoordinate>();
    this.points.delete(sequenceId);
    this.points.set(sequenceId, cache);
    for (const point of values) if (point.id != null && valid(point)) { cache.delete(String(point.id)); cache.set(String(point.id), point); }
    while (cache.size > SEQUENCE_DEMAND_LIMITS.retained) cache.delete(cache.keys().next().value!);
    // Share the original six full buffers across more short sequences.
    let total = 0;
    for (const group of this.points.values()) total += group.size;
    while (this.points.size > SEQUENCE_MEMORY_LIMITS.indices.maxEntries || total > 6 * SEQUENCE_DEMAND_LIMITS.retained) {
      const oldest = this.points.keys().next().value!;
      total -= this.points.get(oldest)!.size;
      this.points.delete(oldest);
    }
  }
  find(sequenceId: string, id: string): SequenceCoordinate | undefined { return this.points.get(sequenceId)?.get(id); }
  private async range(sequenceId: string, index: Index, start: number, end: number, signal: AbortSignal): Promise<SequenceCoordinate[]> {
    check(signal);
    if (index.generation !== this.generation) throw cancelled();
    const cache = this.points.get(sequenceId), ids = index.ids.slice(start, end);
    const found = new Map<string, SequenceCoordinate>();
    for (const id of ids) { const p = cache?.get(id); if (p) found.set(id, p); }
    if (found.size && cache) {
      this.points.delete(sequenceId);
      this.points.set(sequenceId, cache);
    }
    this.diagnostics.cachedIds += found.size;
    const missing = ids.filter(id => !found.has(id));
    // One worker, at most 50 images per request. Nearby metadata cannot saturate
    // the connection used by MapillaryJS imagery and interactive map tiles.
    for (let i = 0; i < missing.length; i += 50) {
      const batch = missing.slice(i, i + 50);
      const points = await this.coordinates(sequenceId, batch, signal);
      check(signal);
      if (index.generation !== this.generation) throw cancelled();
      // Keep verified batches if a later page is throttled. Never mark
      // missing IDs as resolved or publish an incomplete window.
      this.seed(sequenceId, points);
      for (const point of points) found.set(point.id, point);
    }
    check(signal); const result = ids.flatMap(id => found.has(id) ? [found.get(id)!] : []); this.seed(sequenceId, result); return result;
  }
  windowKey(sequenceId: string, imageId: string): string {
    const at = this.indices.get(sequenceId)?.positions.get(imageId);
    return `${sequenceId}:${at === undefined ? imageId : Math.floor(at / SEQUENCE_DEMAND_LIMITS.step)}`;
  }
  async window(sequenceId: string, imageId: string, signal: AbortSignal, dwellMs = 0, browsing = false, stillNeeded?: () => boolean): Promise<SequenceCoordinate[]> {
    check(signal);
    // Delay only cold automatic discovery. Explicit tools and warm indices bypass this.
    if (dwellMs > 0 && !this.indices.get(sequenceId) && !this.pendingIds.has(sequenceId)) {
      if (browsing) this.mark?.('contextDwell');
      await new Promise<void>((resolve, reject) => {
        const abort = () => { clearTimeout(timer); reject(cancelled()); };
        const timer = setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, dwellMs);
        signal.addEventListener('abort', abort, { once: true });
      });
      check(signal);
    }
    // Playback may advance while the selection signal remains valid.
    // The runtime schedules the newest window after this task returns.
    if (stillNeeded && !stillNeeded()) { this.diagnostics.staleWindowsSkipped++; return []; }
    if (browsing) this.mark?.('contextIndex');
    const index = await this.index(sequenceId, signal); check(signal);
    if (stillNeeded && !stillNeeded()) { this.diagnostics.staleWindowsSkipped++; return []; }
    const position = index.positions.get(imageId); if (position === undefined) return [];
    const center = Math.floor(position / SEQUENCE_DEMAND_LIMITS.step) * SEQUENCE_DEMAND_LIMITS.step;
    const lower = Math.max(0, center - SEQUENCE_DEMAND_LIMITS.radius);
    const upper = Math.min(index.ids.length, center + SEQUENCE_DEMAND_LIMITS.radius + 1);
    if (!browsing) return this.range(sequenceId, index, lower, upper, signal);
    // Cover the entire 32-frame key plus nine frames on each side. As the
    // user moves, preserve contiguous warm context within the old limits.
    this.mark?.('contextRange');
    this.diagnostics.windows++;
    const padding = Math.floor((50 - SEQUENCE_DEMAND_LIMITS.step) / 2);
    let start = Math.max(lower, center - padding);
    let end = Math.min(upper, center + SEQUENCE_DEMAND_LIMITS.step + padding);
    const cached = this.points.get(sequenceId);
    while (start > lower && cached?.has(index.ids[start - 1])) --start;
    while (end < upper && cached?.has(index.ids[end])) ++end;
    return this.range(sequenceId, index, start, end, signal);
  }
  /** Point-cloud discovery needs anchors up to 200 m in both directions, not
   * an arbitrary number of frames. Expand locally until that distance or an end.
   * Keep the tool's result separately so bounded browsing-cache eviction is safe.
   */
  async corridor(sequenceId: string, imageId: string, signal: AbortSignal, distance: (a: SequenceCoordinate, b: SequenceCoordinate) => number): Promise<SequenceCoordinate[]> {
    const index = await this.index(sequenceId, signal), at = index.positions.get(imageId);
    if (at === undefined) return [];
    const first = await this.range(sequenceId, index, at, at + 1, signal), current = first[0]; if (!current) return [];
    const result = new Map<string, SequenceCoordinate>([[imageId, current]]);
    for (const direction of [-1, 1]) {
      let cursor = at + direction, done = false;
      while (!done && cursor >= 0 && cursor < index.ids.length) {
        const start = direction < 0 ? Math.max(0, cursor - 63) : cursor;
        const end = direction < 0 ? cursor + 1 : Math.min(index.ids.length, cursor + 64);
        const batch = await this.range(sequenceId, index, start, end, signal);
        if (direction < 0) batch.reverse();
        for (const point of batch) { result.set(point.id, point); if (distance(current, point) > 200) { done = true; break; } }
        cursor = direction < 0 ? start - 1 : end;
      }
    }
    check(signal); return Array.from(result.values()).sort((a, b) => index.positions.get(a.id)! - index.positions.get(b.id)!);
  }
  clear(): void {
    ++this.generation;
    this.pendingIds.forEach(task => task.controller.abort());
    this.pendingCoordinates.forEach(task => task.controller.abort());
    this.pendingIds.clear();
    this.pendingCoordinates.clear();
    this.indices.clear();
    this.points.clear();
  }
}
