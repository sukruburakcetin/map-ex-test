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

/** One optional tile request at a time. Foreground work can take over a shared request. */
export class CoverageTilePrefetch {
  private pointer?: { view: object; x: number; y: number; at: number; dx: number; dy: number };

  // Sample screen coordinates only. Never schedule work from a pointer move.
  sample(view: object, x: number, y: number, at: number): void {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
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
    if (this.request || this.timer !== undefined) return;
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
    if (this.draining) return;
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
        const plan = tiles();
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
    this.timer = setTimeout(() => run(false), 150);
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
