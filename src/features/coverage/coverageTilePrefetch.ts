type Tile = [number, number, number];

export function centralCoverageTiles(lon: number, lat: number, level = 14, warm?: (tile: Tile) => boolean, alternate?: { longitude: number; latitude: number }): Tile[] {
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lat) > 85.05) return [];
  const zoom = 14, size = 2 ** zoom;
  const wrap = (x: number) => ((x % size) + size) % size;
  const x = wrap((lon + 180) / 360 * size);
  const y = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * size;
  const col = Math.floor(x), row = Math.floor(y);
  const nextRow = row + (y - row < .5 ? -1 : 1);
  const tiles: Tile[] = [[col, row, zoom], [wrap(col + (x - col < .5 ? -1 : 1)), row, zoom]];
  if (nextRow >= 0 && nextRow < size) tiles.push([col, nextRow, zoom]);
  // The representative must be picked before its nearby image can be resolved.
  // Substitute it for the last neighbor, keeping the same request ceiling.
  const z = Math.floor(level);
  if (z >= 6 && z < zoom) {
    const divisor = 2 ** (zoom - z);
    const representative: Tile = [Math.floor(wrap(col) / divisor), Math.floor(row / divisor), z];
    if (!warm?.(representative)) {
      tiles.pop();
      tiles.unshift(representative);
    }
  }
  // Use a second representative only when the pointer and viewport
  // center are in distinct tiles. Retain the image tile under the pointer.
  if (alternate && z >= 6 && z < zoom) {
    const other = centralCoverageTiles(alternate.longitude, alternate.latitude, z, warm)[0];
    if (other && other[2] === z && !tiles.some(t => t[2] === z && t[0] === other[0] && t[1] === other[1])) {
      tiles.splice(tiles[0][2] === z ? 1 : 0, 0, other);
      tiles.length = Math.min(3, tiles.length);
    }
  }
  return tiles;
}

type Mode = 'current' | 'conservative' | 'disabled';
function trialMode(): Mode | undefined {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location?.search ?? '');
  if (params.getAll('mlyPerf').length !== 1 || params.get('mlyPerf') !== '1') return;
  // Only explicit diagnostics may enable speculative coverage downloads.
  const mode = params.getAll('mlyPrefetch');
  if (mode.length === 1 && (mode[0] === 'current' || mode[0] === 'conservative')) return mode[0];
  return 'disabled';
}

function totals() {
  return { completed: 0, completedBytes: 0, interactive: 0, interactiveBytes: 0,
    firstHover: 0, firstClick: 0, clickAfterHover: 0, joined: 0, joinedBytes: 0,
    ready: 0, readyBytes: 0, readyAgeMs: 0, joinedLeadMs: 0 };
}

// Follow actual buffers without retaining them or modifying cache recency.
class PrefetchAudit {
  private readonly image = totals();
  private readonly representative = totals();
  private readonly records = new WeakMap<ArrayBuffer, {
    stats: ReturnType<typeof totals>; start: number; end: number; first?: 'hover' | 'click'; clicked?: boolean;
  }>();
  constructor(readonly mode: Mode) {}
  complete(bytes: ArrayBuffer, zoom: number, start: number) {
    if (!bytes.byteLength || this.records.has(bytes)) return;
    const stats = zoom === 14 ? this.image : this.representative;
    stats.completed++;
    stats.completedBytes += bytes.byteLength;
    this.records.set(bytes, { stats, start, end: performance.now() });
  }
  use(bytes: ArrayBuffer, role: 'hover' | 'click', joined = false, requestAt = 0) {
    const row = this.records.get(bytes);
    if (!row) return;
    const stats = row.stats;
    if (role === 'click' && !row.clicked) {
      if (row.first === 'hover') stats.clickAfterHover++;
      row.clicked = true;
    }
    if (row.first) return;
    row.first = role;
    stats.interactive++;
    stats.interactiveBytes += bytes.byteLength;
    stats[role === 'click' ? 'firstClick' : 'firstHover']++;
    if (joined) {
      stats.joined++;
      stats.joinedBytes += bytes.byteLength;
      stats.joinedLeadMs += Math.max(0, requestAt - row.start);
    } else {
      stats.ready++;
      stats.readyBytes += bytes.byteLength;
      stats.readyAgeMs += Math.max(0, performance.now() - row.end);
    }
  }
  snapshot(cache: [string, ArrayBuffer][]) {
    const summarize = (stats: ReturnType<typeof totals>) => {
      let unusedResident = 0, unusedResidentBytes = 0;
      for (const [, bytes] of cache) {
        const row = this.records.get(bytes);
        if (row?.stats === stats && !row.first) {
          unusedResident++;
          unusedResidentBytes += bytes.byteLength;
        }
      }
      // A decoded index may outlive the raw cache. Absence is not proof of waste.
      return { ...stats, unusedResident, unusedResidentBytes,
        unusedOutsideRawCache: stats.completed - stats.interactive - unusedResident,
        unusedOutsideRawCacheBytes: stats.completedBytes - stats.interactiveBytes - unusedResidentBytes };
    };
    return { version: 1, mode: this.mode, image: summarize(this.image), representative: summarize(this.representative) };
  }
}

/** One optional tile request at a time. Foreground work can take over a shared request. */
export class CoverageTilePrefetch {
  private readonly trial = trialMode();
  readonly mode: Mode = this.trial ?? 'disabled';
  readonly enabled = this.mode !== 'disabled';
  audit = this.trial ? new PrefetchAudit(this.mode) : undefined;
  resetAudit() { if (this.audit) this.audit = new PrefetchAudit(this.mode); }

  // Require a recent stationary pointer. Never trigger requests from a move.
  allowPlan(view: { width: number; height: number }, now: number) {
    if (this.mode !== 'conservative') return this.mode !== 'disabled';
    return !!this.pointer && now - this.pointer.at >= 500 && !!this.target(view, now);
  }
  private pointer?: { view: object; x: number; y: number; at: number; dx: number; dy: number };

  // Sample screen coordinates only. Never schedule work from a pointer move.
  sample(view: object, x: number, y: number, at: number): void {
    if (!this.enabled || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const prev = this.pointer;
    const dt = prev && prev.view === view ? at - prev.at : 0;
    const lead = dt > 0 && dt < 180 ? Math.min(2, 60 / dt) : 0;
    const dx = prev ? (x - prev.x) * lead : 0, dy = prev ? (y - prev.y) * lead : 0;
    const scale = Math.min(1, 72 / (Math.hypot(dx, dy) || 1));
    this.pointer = { view, x, y, at, dx: dx * scale, dy: dy * scale };
  }

  target(view: { width: number; height: number }, now: number) {
    const p = this.pointer;
    if (!p || p.view !== view || now - p.at > 2500 || p.x < 0 || p.y < 0 ||
        p.x >= view.width || p.y >= view.height) return;
    const lead = now - p.at <= 600;
    return { x: Math.max(0, Math.min(view.width - 1, p.x + (lead ? p.dx : 0))),
      y: Math.max(0, Math.min(view.height - 1, p.y + (lead ? p.dy : 0))) };
  }

  forget(): void { this.pointer = undefined; }
  private timer?: ReturnType<typeof setTimeout>;
  private request?: AbortController;

  private activeRepresentative = false;
  private draining = false;
  protectRedraw(): boolean {
    if (!this.request || !this.activeRepresentative) return false;
    if (!this.draining) this.report?.('prefetchRedrawProtected');
    this.draining = true;
    return true;
  }

  // One opportunity during a prolonged native update. Normal schedule()
  // replaces the timer on settle, but an active transfer can finish.
  duringUpdate(plan: () => Tile | undefined, load: (tile: Tile, signal: AbortSignal) => Promise<unknown>,
      report?: (event: string) => void): void {
    if (this.mode === 'disabled' || this.mode === 'conservative' || this.request || this.timer !== undefined) return;
    this.report = report;
    this.timer = setTimeout(async () => {
      this.timer = undefined;
      const tile = plan();
      if (!tile || tile[2] >= 14) { report?.('nativePrefetchSkipped'); return; }
      const controller = new AbortController();
      this.request = controller;
      this.activeRepresentative = this.draining = true;
      report?.('nativePrefetchStarted');
      try { await load(tile, controller.signal); }
      catch { if (!controller.signal.aborted) report?.('prefetchFailed'); }
      finally {
        if (this.request === controller) {
          this.request = undefined;
          this.activeRepresentative = this.draining = false;
        }
      }
    }, 2000);
  }

  private report?: (event: string) => void;
  schedule(tiles: () => Tile[], load: (tile: Tile, signal: AbortSignal) => Promise<unknown>,
      busy?: () => boolean, report?: (event: string) => void): void {
    if (this.mode === 'disabled' || this.draining) return;
    this.clear();
    this.report = report;
    report?.('prefetchScheduled');
    const run = async (retry: boolean) => {
      this.timer = undefined;
      if (busy?.()) {
        report?.(retry ? 'prefetchBusySkipped' : 'prefetchBusyDeferred');
        if (!retry) this.timer = setTimeout(() => run(true), 500);
        return;
      }
      const controller = new AbortController();
      this.request = controller;
      try {
        const plan = this.mode === 'conservative' ? tiles().slice(0, 1) : tiles();
        if (!plan.length) report?.('prefetchEmpty');
        for (const tile of plan) {
          if (controller.signal.aborted || busy?.()) break;
          this.activeRepresentative = tile[2] < 14;
          if (tile[2] < 14) report?.('prefetchRepresentative');
          await load(tile, controller.signal);
          if (this.draining) break;
        }
      } catch {
        if (!controller.signal.aborted) report?.('prefetchFailed');
      } finally {
        if (this.request === controller) {
          this.request = undefined;
          this.activeRepresentative = this.draining = false;
        }
      }
    };
    this.timer = setTimeout(() => run(false), this.mode === 'conservative' ? 500 : 150);
  }

  clear(reason: 'prefetchYieldDemand' | 'prefetchYieldNative' | 'prefetchOtherCancel' = 'prefetchOtherCancel'): void {
    if (this.timer !== undefined || this.request) this.report?.(reason);
    if (this.timer !== undefined) {
      this.report?.('prefetchTimerCancelled');
      clearTimeout(this.timer);
    }
    this.timer = undefined;
    if (this.request) this.report?.('prefetchInterrupted');
    this.activeRepresentative = this.draining = false;
    this.request?.abort();
    this.request = undefined;
    this.report = undefined;
  }
}
