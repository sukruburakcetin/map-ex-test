import { PbfReader } from 'pbf';
import { VectorTileFeature } from '@mapbox/vector-tile';

// All offsets refer to the immutable, shared source. Only the private copy
// enters the worker. Properties and full paths are read for grid hits only.
type Packed = {
  extent: number; features: Uint32Array; keys: Uint32Array; values: Uint32Array;
  bounds: Float32Array | Float64Array; offsets: Uint32Array;
  ids: Uint16Array | Uint32Array; wideIds: Uint16Array | Uint32Array;
};

// Self-contained for Blob workers. Accept standard MVT sequence layers only.
// Bail out to the installed decoder for unsupported encodings and large tables.
function buildSequence(buffer: ArrayBuffer): Packed {
  const bytes = new Uint8Array(buffer);
  let pos = 0;
  function fail(): never { throw new Error('Unsupported sequence tile'); }
  function uint(): number {
    let n = 0;
    for (let shift = 0; shift <= 28; shift += 7) {
      if (pos >= bytes.length) fail();
      const b = bytes[pos++];
      if (shift === 28 && b > 15) fail();
      n |= (b & 127) << shift;
      if (b < 128) return n >>> 0;
    }
    return fail();
  }
  function end(limit: number): number {
    const e = uint() + pos;
    if (e > limit) fail();
    return e;
  }
  function skip(tag: number, limit: number) {
    switch (tag & 7) {
      case 0: {
        let count = 0;
        while (pos < limit && ++count <= 10) if (bytes[pos++] < 128) return;
        fail();
      }
      case 1: pos += 8; break;
      case 2: pos = end(limit); break;
      case 5: pos += 4; break;
      default: fail();
    }
    if (pos > limit) fail();
  }
  let start = -1, stop = 0, extent = 4096, nf = 0, nk = 0, nv = 0;
  const text = new TextDecoder();
  while (pos < bytes.length) {
    const tag = uint();
    if (tag !== 26) { skip(tag, bytes.length); continue; }
    const limit = end(bytes.length), first = pos;
    let name = '', size = 4096, f = 0, k = 0, v = 0;
    while (pos < limit) {
      const field = uint();
      if (field === 10) {
        const e = end(limit);
        if (e - pos > 256) fail();
        name = text.decode(bytes.subarray(pos, e)); pos = e;
      } else if (field === 40) size = uint();
      else {
        if (field === 18) f++;
        if (field === 26) k++;
        if (field === 34) v++;
        skip(field, limit);
      }
    }
    if (pos !== limit) fail();
    if (name === 'sequence' && f) {
      start = first; stop = limit; extent = size; nf = f; nk = k; nv = v;
    }
  }
  if (start < 0 || !extent || nf > 300000 || nk > 4096 || nv > 2000000) fail();
  const features = new Uint32Array(nf), keys = new Uint32Array(nk), values = new Uint32Array(nv);
  let bounds: Float32Array | Float64Array = new Float32Array(nf * 4);
  const offsets = new Uint32Array(1025);
  const cell = (x: number) => Math.max(0, Math.min(31, Math.floor(x * 32)));
  let f = 0, k = 0, v = 0, wide = 0;
  pos = start;
  while (pos < stop) {
    const field = uint();
    if (field === 26) keys[k++] = pos;
    if (field === 34) values[v++] = pos;
    if (field !== 18) { skip(field, stop); continue; }
    features[f] = pos;
    const limit = end(stop);
    let x = 0, y = 0, l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    let geometry = false;
    while (pos < limit) {
      const tag = uint();
      if (tag !== 34) { skip(tag, limit); continue; }
      if (geometry) fail();
      geometry = true;
      const e = end(limit);
      while (pos < e) {
        const cmd = uint(), op = cmd & 7, count = cmd >>> 3;
        if (op === 7) continue;
        if ((op !== 1 && op !== 2) || count > (e - pos) / 2) fail();
        for (let j = 0; j < count; j++) {
          const dx = uint(), dy = uint();
          x += (dx >>> 1) ^ -(dx & 1); y += (dy >>> 1) ^ -(dy & 1);
          l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x); b = Math.max(b, y);
        }
      }
      if (pos !== e) fail();
    }
    if (pos !== limit || !Number.isFinite(l)) fail();
    l /= extent; t /= extent; r /= extent; b /= extent;
    if (bounds instanceof Float32Array && (Math.fround(l) !== l || Math.fround(t) !== t ||
        Math.fround(r) !== r || Math.fround(b) !== b)) bounds = new Float64Array(bounds);
    const i = f++ * 4;
    bounds[i] = l; bounds[i+1] = t; bounds[i+2] = r; bounds[i+3] = b;
    const x0 = cell(l), y0 = cell(t), x1 = cell(r), y1 = cell(b);
    if ((x1-x0+1)*(y1-y0+1) > 16) { wide++; continue; }
    for (let row=y0; row<=y1; row++) for (let col=x0; col<=x1; col++) offsets[row*32+col+1]++;
  }
  if (f !== nf || k !== nk || v !== nv) fail();
  for (let i=1; i<offsets.length; i++) offsets[i] += offsets[i-1];
  if (offsets[1024] > 2000000) fail();
  const Id = nf <= 65536 ? Uint16Array : Uint32Array;
  const ids = new Id(offsets[1024]), wideIds = new Id(wide), cursor = offsets.slice();
  wide = 0;
  for (let i=0; i<nf; i++) {
    const q=i*4, x0=cell(bounds[q]), y0=cell(bounds[q+1]), x1=cell(bounds[q+2]), y1=cell(bounds[q+3]);
    if ((x1-x0+1)*(y1-y0+1) > 16) { wideIds[wide++] = i; continue; }
    for (let row=y0; row<=y1; row++) for (let col=x0; col<=x1; col++) ids[cursor[row*32+col]++] = i;
  }
  return { features, keys, values, extent, bounds, offsets, ids, wideIds };
}

function packedLayer(buffer: ArrayBuffer, grid: Packed) {
  const input = new Uint8Array(buffer);
  const dictionary = new PbfReader(input);
  const keys = Array.from(grid.keys, offset => {
    dictionary.pos = offset;
    return dictionary.readString();
  });
  // Mapbox accesses only numeric dictionary slots. Use a separate cursor so
  // decoding a value cannot disturb the current feature or its later geometry.
  type Value = string | number | boolean;
  const values = new Proxy<Value[]>([], {
    get(_, key) {
      if (typeof key !== 'string') return undefined;
      const offset = grid.values[Number(key)];
      if (offset === undefined) return undefined;
      dictionary.pos = offset;
      const end = dictionary.readVarint() + dictionary.pos;
      let value: Value | undefined;
      while (dictionary.pos < end) {
        const tag = dictionary.readVarint();
        switch (tag) {
          case 10: value = dictionary.readString(); break;
          case 21: value = dictionary.readFloat(); break;
          case 25: value = dictionary.readDouble(); break;
          case 32: value = dictionary.readVarint(true); break;
          case 40: value = dictionary.readVarint(); break;
          case 48: value = dictionary.readSVarint(); break;
          case 56: value = dictionary.readBoolean(); break;
          default: dictionary.skip(tag); value = undefined;
        }
      }
      if (value === undefined) throw new Error('Invalid vector tile property');
      return value;
    }
  });
  const reader = new PbfReader(input);
  const tableBytes = grid.features.byteLength + grid.keys.byteLength + grid.values.byteLength;
  return { length: grid.features.length, buffer, grid, tableBytes,
    feature(i: number) {
      reader.pos = grid.features[i];
      const end = reader.readVarint() + reader.pos;
      return new VectorTileFeature(reader, end, grid.extent, keys, values);
    }
  };
}

type Result = ReturnType<typeof packedLayer> | undefined;
type Job = { buffer: ArrayBuffer; signal: AbortSignal; done: (value: Result) => void; abort: () => void };
export class RepresentativeWorker {
  private worker?: Worker;
  private active?: Job;
  private queued?: Job;
  private timer?: ReturnType<typeof setTimeout>;
  private disabled = false;
  private stats = { oversized: 0, unsupported: 0, started: 0, built: 0, busy: 0, failed: 0, cancelled: 0, timeout: 0,
    maxCopyMs: 0, maxCopySliceMs: 0, copyYields: 0, maxBuildMs: 0, maxPrepareMs: 0, maxBytes: 0 };
  resetStats() { for (const key of Object.keys(this.stats) as (keyof typeof this.stats)[]) this.stats[key] = 0; }
  snapshot() { return { enabled: true, ...this.stats, disabled: this.disabled, active: !!this.active, queued: !!this.queued }; }

  build(buffer: ArrayBuffer, signal: AbortSignal): Promise<Result> {
    if (signal.aborted || this.disabled || buffer.byteLength < 4*1024*1024) return Promise.resolve(undefined);
    if (buffer.byteLength > 24*1024*1024) { this.stats.oversized++; return Promise.resolve(undefined); }
    if (this.queued) { this.stats.busy++; return Promise.resolve(undefined); }
    return new Promise<Result>(resolve => {
      const job: Job = { buffer, signal,
        done: result => { signal.removeEventListener('abort', job.abort); resolve(result); },
        abort: () => {
          this.stats.cancelled++;
          if (this.queued === job) { this.queued = undefined; job.done(undefined); }
          else if (this.active === job) { this.stop(); this.finish(job, undefined); }
        }
      };
      signal.addEventListener('abort', job.abort, { once: true });
      if (this.active) this.queued = job;
      else this.start(job);
    });
  }

  private stop() {
    clearTimeout(this.timer);
    this.worker?.terminate();
    this.worker = undefined;
  }

  private finish(job: Job, result: Result) {
    if (this.active !== job) return;
    clearTimeout(this.timer);
    this.active = undefined;
    if (this.worker) { this.worker.onmessage = null; this.worker.onmessageerror = null; this.worker.onerror = null; }
    job.done(result);
    const next = this.queued;
    this.queued = undefined;
    if (next && !this.disabled && !next.signal.aborted) this.start(next);
    else {
      next?.done(undefined);
      if (this.worker) this.timer = setTimeout(() => this.stop(), 15000);
    }
  }

  private async start(job: Job) {
    this.active = job;
    clearTimeout(this.timer);
    const fallback = () => {
      if (this.active !== job) return;
      this.stats.failed++;
      this.disabled = true;
      this.stop();
      this.finish(job, undefined);
    };
    try {
      if (!this.worker) {
        const source = 'const build = (' + buildSequence.toString() + ');' +
          'self.onmessage = e => { const start = performance.now();' +
          'try { const grid = build(e.data); self.postMessage({grid, ms: performance.now()-start},' +
          'Object.values(grid).filter(ArrayBuffer.isView).map(a => a.buffer)); }' +
          'catch (err) { if (err.message === "Unsupported sequence tile") self.postMessage(null); else throw err; } };';
        const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
        try { this.worker = new Worker(url); } finally { URL.revokeObjectURL(url); }
      }
      const worker = this.worker;
      worker.onerror = e => { e.preventDefault(); fallback(); };
      worker.onmessageerror = fallback;
      worker.onmessage = event => {
        if (this.active !== job) return;
        if (!event.data?.grid) {
          // One unusual layer must not disable acceleration for later valid tiles.
          this.stats.unsupported++;
          this.finish(job, undefined);
          return;
        }
        try {
          const start = performance.now();
          const layer = packedLayer(job.buffer, event.data.grid);
          this.stats.maxPrepareMs = Math.max(this.stats.maxPrepareMs, performance.now()-start);
          this.stats.maxBuildMs = Math.max(this.stats.maxBuildMs, event.data.ms);
          this.stats.built++;
          this.finish(job, layer);
        } catch { fallback(); }
      };
      this.timer = setTimeout(() => { this.stats.timeout++; fallback(); }, 2500);
      // Keep the shared cache entry intact. Transfer a private copy and yield
      // between chunks on slow devices. Never post after teardown or timeout.
      const start = performance.now();
      let sliceStart = start;
      const raw = new Uint8Array(job.buffer);
      const copy = new Uint8Array(raw.length);
      const chunk = 512 * 1024;
      for (let i = 0; i < raw.length; i += chunk) {
        copy.set(raw.subarray(i, i + chunk), i);
        const elapsed = performance.now() - sliceStart;
        if (elapsed >= 4 && i + chunk < raw.length) {
          this.stats.maxCopySliceMs = Math.max(this.stats.maxCopySliceMs, elapsed);
          this.stats.copyYields++;
          await new Promise<void>(resume => setTimeout(resume, 0));
          if (this.active !== job) return;
          sliceStart = performance.now();
        }
      }
      worker.postMessage(copy.buffer, [copy.buffer]);
      this.stats.started++;
      this.stats.maxBytes = Math.max(this.stats.maxBytes, job.buffer.byteLength);
      this.stats.maxCopySliceMs = Math.max(this.stats.maxCopySliceMs, performance.now()-sliceStart);
      this.stats.maxCopyMs = Math.max(this.stats.maxCopyMs, performance.now()-start);
    } catch { fallback(); }
  }

  clear() {
    this.stop();
    const active = this.active, queued = this.queued;
    this.active = this.queued = undefined;
    for (const job of [active, queued]) if (job) { this.stats.cancelled++; job.done(undefined); }
  }
}
