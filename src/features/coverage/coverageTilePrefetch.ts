type Tile = [number, number, number];

export function centralCoverageTiles(lon: number, lat: number): Tile[] {
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lat) > 85.05) return [];
  const zoom = 14, size = 2 ** zoom;
  const wrap = (x: number) => ((x % size) + size) % size;
  const x = wrap((lon + 180) / 360 * size);
  const y = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * size;
  const col = Math.floor(x), row = Math.floor(y);
  const nextRow = row + (y - row < .5 ? -1 : 1);
  const tiles: Tile[] = [[col, row, zoom], [wrap(col + (x - col < .5 ? -1 : 1)), row, zoom]];
  if (nextRow >= 0 && nextRow < size) tiles.push([col, nextRow, zoom]);
  return tiles;
}

/** One optional tile request at a time. Foreground work can take over a shared request. */
export class CoverageTilePrefetch {
  private timer?: ReturnType<typeof setTimeout>;
  private request?: AbortController;

  schedule(tiles: () => Tile[], load: (tile: Tile, signal: AbortSignal) => Promise<unknown>): void {
    this.clear();
    this.timer = setTimeout(async () => {
      this.timer = undefined;
      const controller = new AbortController();
      this.request = controller;
      try {
        for (const tile of tiles()) {
          if (controller.signal.aborted) break;
          await load(tile, controller.signal);
        }
      } catch {
        // Foreground lookups retain their own retry and error handling.
      } finally {
        if (this.request === controller) this.request = undefined;
      }
    }, 400);
  }

  clear(): void {
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
    this.request?.abort();
    this.request = undefined;
  }
}
