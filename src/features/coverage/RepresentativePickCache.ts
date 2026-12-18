/** Numeric bounds and a small candidate memo for overview/sequence picking; no SDK graphics. */
type Box = readonly [number, number, number, number];
type Vertex = { x: number; y: number };
interface Feature { properties: Record<string, any>; extent?: number; bbox?(): readonly number[]; loadGeometry(): Vertex[][] }
interface Layer {
  grid?: { bounds: Float32Array | Float64Array; offsets: Uint32Array; ids: Uint16Array | Uint32Array; wideIds: Uint16Array | Uint32Array };
  tableBytes?: number;
  length: number; byteLength?: number; buffer?: ArrayBuffer; feature(index: number): Feature }
export interface PickSource { readonly sourceBytes?: number; query(boxes: readonly Box[], tile: readonly [number, number, number]): Layer }

/**
 * Index every feature once into lossless bounds and compact numeric grid buckets.
 * Queries decode/project only intersecting candidates. Pointer cancellation does
 * not restart construction; coverage teardown invalidates pending work. The LRU
 * accounts for source bytes, index arrays and a small feature memo. If a tile is
 * too large to retain, its query still uses numeric bounds, never a full source
 * geometry/projection scan. Filters remain caller-owned and run on every pick.
 */
export class RepresentativePickCache {
  private entries = new Map<string, { value: PickSource; buffer?: ArrayBuffer; bytes: number; credit: number }>();
  private pending = new Map<string, Promise<PickSource | null>>();
  private bytes = 0;
  private generation = 0;
  private readonly largeThreshold = 16 * 1024 * 1024;
  private readonly ceiling: number;
  constructor(limit?: number) {
    // Explicit caller budgets stay hard limits.
    this.ceiling = limit ?? 32 * 1024 * 1024;
  }
  get byteLength(): number { return this.bytes; }
  /** Borrow read-only source bytes without extending the index eviction lifetime. */
  sourceBuffer(key: string): ArrayBuffer | undefined {
    return this.entries.get(key)?.buffer;
  }
  status(key: string): 'warm' | 'joined' | 'cold' {
    return this.entries.has(key) ? 'warm' : this.pending.has(key) ? 'joined' : 'cold';
  }
  hasOrPending(key: string): boolean { return this.entries.has(key) || this.pending.has(key); }
  get size(): number { return this.entries.size; }
  async get(key: string, load: () => Promise<Layer | null>, signal: AbortSignal, report?: (stage: "representativeIndexBuild", ms: number) => void, onJoin?: () => void, reportEvent?: (event: string) => void,
      measure?: (source: number, arrays: number, estimated: number, retained: number) => void,
      slice?: (stage: 'index', start: number, bytes: number, features: number) => void): Promise<PickSource | null> {
    if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
    const cached = this.entries.get(key);
    if (cached) { if (cached.bytes > this.largeThreshold) reportEvent?.('representativeLargeHit'); reportEvent?.("representativeHit"); cached.credit = Math.min(2, cached.credit + 1); this.entries.delete(key); this.entries.set(key, cached); return cached.value; }
    const pending = this.pending.get(key);
    if (pending) { reportEvent?.("representativeJoined"); onJoin?.(); return pending; }
    reportEvent?.("representativeMiss");
    const generation = this.generation;
    const check = () => { if (signal.aborted || generation !== this.generation) throw new DOMException('Cancelled', 'AbortError'); };
    const task = (async () => {
      check(); const layer = await load(); check(); if (!layer) return null;
      const started = report || slice ? performance.now() : 0;
      let sliceStart = started;
      const cells = 32, count = layer.length;
      const clamp = (v: number) => Math.max(0, Math.min(cells - 1, Math.floor(v * cells)));
      let bounds: Float32Array | Float64Array, offsets: Uint32Array;
      let ids: Uint16Array | Uint32Array, wideIds: Uint16Array | Uint32Array;
      if (layer.grid) {
        ({ bounds, offsets, ids, wideIds } = layer.grid);
      } else {
        bounds = new Float32Array(count * 4);
        const counts = new Uint32Array(cells * cells);
        const wide: number[] = [];
        let deadline = performance.now() + 8;
        for (let i = 0; i < count; i++) {
          if ((i & 31) === 0 && performance.now() >= deadline) {
            slice?.('index', sliceStart, layer.buffer?.byteLength ?? 0, count);
            await new Promise(resolve => setTimeout(resolve, 0));
            sliceStart = performance.now();
            deadline = sliceStart + 8;
          }
          check(); const feature = layer.feature(i), extent = Number(feature.extent) || 4096;
          let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
          // Mapbox reads the encoded coordinates directly, without allocating
          // a Point object per vertex. Keep the geometry path for other adapters.
          const box = feature.bbox?.();
          if (box && box.length === 4) {
            left = box[0] / extent; top = box[1] / extent;
            right = box[2] / extent; bottom = box[3] / extent;
          } else {
            for (const path of feature.loadGeometry()) for (const p of path) {
              left = Math.min(left, p.x / extent); right = Math.max(right, p.x / extent);
              top = Math.min(top, p.y / extent); bottom = Math.max(bottom, p.y / extent);
            }
          }
          // Native power-of-two extents usually normalize exactly. Promote
          // once before writing any coordinate that would round a boundary.
          if (bounds instanceof Float32Array && (Math.fround(left) !== left || Math.fround(right) !== right ||
              Math.fround(top) !== top || Math.fround(bottom) !== bottom)) bounds = new Float64Array(bounds);
          const offset = i * 4; bounds[offset] = left; bounds[offset + 1] = top; bounds[offset + 2] = right; bounds[offset + 3] = bottom;
          if (!Number.isFinite(left)) continue;
          const x0 = clamp(left), x1 = clamp(right), y0 = clamp(top), y1 = clamp(bottom);
          if ((x1 - x0 + 1) * (y1 - y0 + 1) > 16) { wide.push(i); continue; }
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) counts[y * cells + x]++;
        }
        offsets = new Uint32Array(cells * cells + 1);
        for (let i = 0; i < counts.length; i++) offsets[i + 1] = offsets[i] + counts[i];
        const Ids = count <= 65536 ? Uint16Array : Uint32Array;
        ids = new Ids(offsets[offsets.length - 1]); const positions = offsets.slice(0, -1);
        wideIds = new Ids(wide); const wideSet = new Set(wide);
        for (let i = 0; i < count; i++) {
          if ((i & 511) === 0 && performance.now() >= deadline) {
            slice?.('index', sliceStart, layer.buffer?.byteLength ?? 0, count);
            await new Promise(resolve => setTimeout(resolve, 0));
            sliceStart = performance.now();
            deadline = sliceStart + 8;
          }
          check(); const b = i * 4;
          if (!Number.isFinite(bounds[b]) || wideSet.has(i)) continue;
          for (let y = clamp(bounds[b + 1]); y <= clamp(bounds[b + 3]); y++) for (let x = clamp(bounds[b]); x <= clamp(bounds[b + 2]); x++) ids[positions[y * cells + x]++] = i;
        }
      }
      check();
      const memo = new Map<number, Feature>();
      const value: PickSource = { sourceBytes: layer.buffer?.byteLength ?? layer.byteLength ?? 0, query(boxes, tile) {
        const [tx, ty, z] = tile, n = 2 ** z, hits = new Set<number>();
        const latitudeY = (lat: number) => (1 - Math.asinh(Math.tan(Math.max(-85.05112878, Math.min(85.05112878, lat)) * Math.PI / 180)) / Math.PI) / 2 * n - ty;
        for (const box of boxes) {
          const l = (box[0] + 180) / 360 * n - tx, r = (box[2] + 180) / 360 * n - tx, t = latitudeY(box[3]), b = latitudeY(box[1]);
          const consider = (i: number) => { const k = i * 4; if (bounds[k] <= r && bounds[k + 2] >= l && bounds[k + 1] <= b && bounds[k + 3] >= t) hits.add(i); };
          for (let y = clamp(t); y <= clamp(b); y++) for (let x = clamp(l); x <= clamp(r); x++) {
            const cell = y * cells + x;
            for (let p = offsets[cell]; p < offsets[cell + 1]; p++) consider(ids[p]);
          }
          for (const i of wideIds) consider(i);
        }
        const indexes = [...hits].sort((a, b) => a - b);
        return { length: indexes.length, feature(index) {
          const id = indexes[index]; let feature = memo.get(id);
          if (!feature) {
            const raw = layer.feature(id); let geometry: Vertex[][] | undefined;
            feature = { properties: raw.properties, extent: raw.extent, loadGeometry: () => geometry ??= raw.loadGeometry() };
            if (memo.size >= 64) memo.delete(memo.keys().next().value!);
            memo.set(id, feature);
          }
          return feature;
        } };
      } };
      const arrays = bounds.byteLength + offsets.byteLength + ids.byteLength + wideIds.byteLength + (layer.tableBytes ?? 0);
      const source = layer.buffer?.byteLength ?? layer.byteLength ?? 0;
      const bytes = source + arrays + 65536;
      if (bytes <= this.ceiling) {
        // A hit earns one extra pass, capped at two so old hot tiles age out.
        while (this.entries.size >= 8 || this.bytes + bytes > this.ceiling) {
          const oldest = this.entries.keys().next().value!;
          const entry = this.entries.get(oldest)!;
          this.entries.delete(oldest);
          if (entry.credit > 0) {
            entry.credit--;
            this.entries.set(oldest, entry);
            continue;
          }
          this.bytes -= entry.bytes;
          reportEvent?.('representativeEvicted');
        }
        this.entries.set(key, { value, buffer: layer.buffer, bytes, credit: 0 });
        this.bytes += bytes;
        if (bytes > this.largeThreshold) reportEvent?.('representativeLargeStored');
      } else reportEvent?.('representativeOversize');
      measure?.(source, arrays, bytes, this.bytes);
      slice?.('index', sliceStart, layer.buffer?.byteLength ?? 0, count);
      report?.("representativeIndexBuild", performance.now() - started);
      return value;
    })();
    this.pending.set(key, task);
    try { return await task; } finally { if (this.pending.get(key) === task) this.pending.delete(key); }
  }
  /** Release every retained source/index and invalidate work tied to the previous coverage lifecycle. */
  clear(): void { this.generation++; this.entries.clear(); this.pending.clear(); this.bytes = 0; }
}
