export type SequenceIndexSource = 'sequence' | 'image';
interface IndexLayer { length: number; feature(index: number): { properties: Record<string, unknown> } }
export type SequenceTileDecode = (buffer: ArrayBuffer) => { layers: Partial<Record<SequenceIndexSource, IndexLayer>> };
export interface SequenceFeatureIndex {
  /** Approximation includes retained source bytes, typed indices, strings and map bookkeeping. */
  readonly estimatedBytes: number;
  indices(source: SequenceIndexSource, sequenceId: string): Uint32Array;
  imageIndex(imageId: string): number | undefined;
}
interface IndexTask { repeated: boolean; controller: AbortController; users: number; promise: Promise<SequenceFeatureIndex> }
const empty = new Uint32Array(0);
const cancelled = () => new DOMException('Cancelled', 'AbortError');
const check = (signal: AbortSignal) => { if (signal.aborted) throw cancelled(); };

// Canonical decimal IDs up to 18 digits fit in two exact nine-digit
// integers. Never round a complete ID through Number or match by hash alone.
class ImagePositions {
  private readonly slots: Uint32Array;
  private readonly count: number;
  private other?: Map<string, number>;
  bytes: number;
  packed = 0;
  constructor(length: number) {
    this.count = Math.ceil(length * 1.5) + 1;
    this.slots = new Uint32Array(this.count * 3);
    this.bytes = this.slots.byteLength + 192;
  }

  private slot(id: string, insert?: number): number {
    if (!/^(?:0|[1-9][0-9]{0,17})$/.test(id)) return -1;
    const high = id.length > 9 ? Number(id.slice(0, -9)) : 0;
    const low = Number(id.slice(-9));
    const hash = Math.imul(high, 2654435761) ^ Math.imul(low, 2246822519);
    let offset = ((hash >>> 0) % this.count) * 3;
    while (this.slots[offset + 2] && (this.slots[offset] !== high || this.slots[offset + 1] !== low)) {
      offset += 3;
      if (offset === this.slots.length) offset = 0;
    }
    if (insert !== undefined && !this.slots[offset + 2]) {
      this.slots[offset] = high;
      this.slots[offset + 1] = low;
      this.slots[offset + 2] = insert + 1;
      ++this.packed;
    }
    return offset;
  }

  add(id: string, index: number) {
    if (this.slot(id, index) < 0) {
      this.other ??= new Map();
      if (!this.other.has(id)) {
        this.other.set(id, index);
        this.bytes += id.length * 2 + 112;
      }
    }
  }

  get(id: string): number | undefined {
    const offset = this.slot(id);
    if (offset < 0) return this.other?.get(id);
    const position = this.slots[offset + 2];
    return position ? position - 1 : undefined;
  }
}

const largeTile = 512 * 1024;

// Build closures outside the decoder scope so they cannot retain the input tile.
function membership(estimatedBytes: number, lookups: Record<SequenceIndexSource, Map<string, Uint32Array>>,
  images?: ImagePositions): SequenceFeatureIndex {
  return { estimatedBytes, indices: (source, id) => lookups[source].get(id) || empty, imageIndex: id => images?.get(id) };
}

/** Compact membership only: never retains decoded features, geometry, or metadata.
 * ArrayBuffer identity keeps indices tied to immutable tile bytes. The LRU budget
 * counts those retained bytes too; oversized results remain usable without caching.
 */
export class SequenceTileIndex {
  // Large raw tiles already have an independent cache. A token never points back
  // at the bytes. Unreachable tokens age out under the same byte and entry caps.
  private reused = new WeakSet<object>();
  private tokens = new WeakMap<ArrayBuffer, object>();
  private entries = new Map<object, SequenceFeatureIndex>();
  private pending = new Map<ArrayBuffer, IndexTask>();
  private bytes = 0;
  private generation = 0;
  private hits = 0;
  private builds = 0;
  private seen = new WeakSet<ArrayBuffer>();
  private paused?: { task: IndexTask; ready: Promise<void>; wake(): void };
  private counts = { secondChances: 0, largeHits: 0, largeStored: 0, largeResumed: 0, packedIds: 0, pausedBuilds: 0, resumedBuilds: 0, expiredBuilds: 0, rebuilt: 0, joined: 0, completed: 0, cancelled: 0, failed: 0,
    entryEvictions: 0, byteEvictions: 0, oversized: 0, invalidated: 0 };
  get diagnostics() { return { ...this.stats, ...this.counts }; }
  constructor(private readonly limit = 8 * 1024 * 1024, private readonly maxEntries = 16) {}

  get stats(): { hits: number; builds: number; bytes: number; entries: number; active: number } {
    return { hits: this.hits, builds: this.builds, bytes: this.bytes, entries: this.entries.size, active: this.pending.size };
  }

  has(buffer: ArrayBuffer): boolean { return this.entries.has(this.tokens.get(buffer) ?? buffer); }

  /** Read only a finished index for these exact bytes. Never start or join a build. */
  imageMembers(buffer: ArrayBuffer, sequenceId: string): Uint32Array | undefined {
    return this.entries.get(this.tokens.get(buffer) ?? buffer)?.indices('image', sequenceId);
  }

  get(buffer: ArrayBuffer, decode: SequenceTileDecode, signal: AbortSignal, highlight = false): Promise<SequenceFeatureIndex> {
    if (signal.aborted) return Promise.reject(cancelled());
    const key = this.tokens.get(buffer) ?? buffer;
    const cached = this.entries.get(key);
    if (cached) {
      this.reused.add(key);
      if (key !== buffer) ++this.counts.largeHits;
      ++this.hits; this.entries.delete(key); this.entries.set(key, cached);
      return Promise.resolve(cached);
    }
    let task = this.pending.get(buffer);
    if (!task || task.controller.signal.aborted) {
      const controller = new AbortController(), generation = this.generation;
      ++this.builds;
      const repeated = this.seen.has(buffer);
      if (repeated) ++this.counts.rebuilt;
      else this.seen.add(buffer);
      const promise = this.build(buffer, decode, controller.signal).then(async index => {
        while (this.paused?.task.controller === controller) await this.paused.ready;
        if (controller.signal.aborted || generation !== this.generation) throw cancelled();
        this.store(buffer, index); return index;
      });
      task = { repeated, controller, users: 0, promise }; this.pending.set(buffer, task);
      const entry = task;
      const cleanup = () => {
        if (this.paused?.task === entry) this.paused.wake();
        if (this.pending.get(buffer) === entry) this.pending.delete(buffer);
      };
      promise.then(() => { ++this.counts.completed; cleanup(); }, () => {
        if (controller.signal.aborted) ++this.counts.cancelled;
        else ++this.counts.failed;
        cleanup();
      });
    } else ++this.counts.joined;
    const entry = task; ++entry.users;
    if (this.paused?.task === entry) {
      if (buffer.byteLength > largeTile) ++this.counts.largeResumed;
      ++this.counts.resumedBuilds;
      this.paused.wake();
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const release = () => {
        signal.removeEventListener('abort', abort);
        entry.controller.signal.removeEventListener('abort', abort);
        if (--entry.users !== 0 || this.pending.get(buffer) !== entry || entry.controller.signal.aborted) return;
        // Only a cancelled highlight may hand off unfinished CPU work. Never
        // keep a subscriber, start a fetch, or hold a second abandoned scan.
        // A large scan must have demonstrated repeat demand before it can pause.
        if (highlight && signal.aborted && (buffer.byteLength <= largeTile ||
            (entry.repeated && buffer.byteLength <= this.limit))) this.pause(entry);
        else entry.controller.abort();
      };
      const abort = () => {
        if (settled) return; settled = true; release(); reject(cancelled());
      };
      signal.addEventListener('abort', abort, { once: true });
      entry.controller.signal.addEventListener('abort', abort, { once: true });
      entry.promise.then(index => { if (!settled) { settled = true; release(); resolve(index); } },
        error => { if (!settled) { settled = true; release(); reject(error); } });
      if (signal.aborted || entry.controller.signal.aborted) abort();
    });
  }

  private pause(task: IndexTask) {
    this.paused?.task.controller.abort();
    const signal = task.controller.signal;
    let resume!: () => void;
    const ready = new Promise<void>(resolve => { resume = resolve; });
    const wake = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', wake);
      if (this.paused?.task === task) this.paused = undefined;
      resume();
    };
    const timer = setTimeout(() => {
      ++this.counts.expiredBuilds;
      task.controller.abort();
    }, 60);
    signal.addEventListener('abort', wake, { once: true });
    this.paused = { task, ready, wake };
    ++this.counts.pausedBuilds;
  }

  private async yieldScan(signal: AbortSignal) {
    await new Promise(resolve => setTimeout(resolve, 0));
    while (this.paused?.task.controller.signal === signal) await this.paused.ready;
    check(signal);
  }

  clear(): void {
    ++this.generation;
    this.counts.invalidated += this.entries.size;
    this.seen = new WeakSet<ArrayBuffer>();
    this.pending.forEach(task => task.controller.abort()); this.pending.clear();
    this.reused = new WeakSet();
    this.tokens = new WeakMap();
    this.entries.clear(); this.bytes = 0;
  }

  private store(buffer: ArrayBuffer, index: SequenceFeatureIndex): void {
    if (index.estimatedBytes > this.limit) { ++this.counts.oversized; return; }
    if (this.maxEntries < 1) return;
    while (this.entries.size && (this.bytes + index.estimatedBytes > this.limit || this.entries.size >= this.maxEntries)) {
      // One second chance per hit cycle. Even a fully hot cache makes
      // progress after a single rotation, with no extra retained entries.
      const oldest = this.entries.keys().next().value!;
      if (this.entries.size > 1 && this.reused.delete(oldest)) {
        const hot = this.entries.get(oldest)!;
        this.entries.delete(oldest);
        this.entries.set(oldest, hot);
        ++this.counts.secondChances;
        continue;
      }
      if (this.bytes + index.estimatedBytes > this.limit) ++this.counts.byteEvictions;
      else ++this.counts.entryEvictions;
      this.reused.delete(oldest);
      this.bytes -= this.entries.get(oldest)!.estimatedBytes; this.entries.delete(oldest);
    }
    let key: object = buffer;
    if (buffer.byteLength > largeTile) {
      key = {};
      this.tokens.set(buffer, key);
      ++this.counts.largeStored;
    }
    this.entries.set(key, index); this.bytes += index.estimatedBytes;
  }

  private async build(buffer: ArrayBuffer, decode: SequenceTileDecode, signal: AbortSignal): Promise<SequenceFeatureIndex> {
    check(signal);
    const lookups: Record<SequenceIndexSource, Map<string, Uint32Array>> = { sequence: new Map(), image: new Map() };
    let images: ImagePositions | undefined;
    let estimatedBytes = (buffer.byteLength > largeTile ? 0 : buffer.byteLength) + 256, deadline = performance.now() + 4;
    if (buffer.byteLength) {
      // The decoder scans the entire value table synchronously. Give a large
      // producer a cancellation point before that work and register it first.
      if (buffer.byteLength > largeTile) {
        await this.yieldScan(signal);
        deadline = performance.now() + 4;
      }
      const layers = decode(buffer).layers;
      for (const source of ['sequence', 'image'] as const) {
        const layer = layers[source]; if (!layer) continue;
        const groups = new Map<string, number[]>();
        for (let i = 0; i < layer.length; i++) {
          if ((i & 127) === 0) {
            check(signal);
            if (performance.now() >= deadline) { await this.yieldScan(signal); deadline = performance.now() + 4; }
          }
          const properties = layer.feature(i).properties;
          if (source === 'image' && (typeof properties.id === 'string' || typeof properties.id === 'number')) {
            const imageId = String(properties.id);
            if (imageId) {
              images ??= new ImagePositions(layer.length);
              images.add(imageId, i);
            }
          }
          const value = properties[source === 'sequence' ? 'id' : 'sequence_id'];
          const id = typeof value === 'string' || typeof value === 'number' ? String(value) : '';
          if (!id) continue;
          const indices = groups.get(id);
          if (indices) indices.push(i); else groups.set(id, [i]);
        }
        let groupsVisited = 0;
        for (const [id, positions] of groups) {
          if ((groupsVisited++ & 127) === 0) {
            check(signal);
            if (performance.now() >= deadline) { await this.yieldScan(signal); deadline = performance.now() + 4; }
          }
          const indices = Uint32Array.from(positions);
          estimatedBytes += indices.byteLength + id.length * 2 + 128;
          lookups[source].set(id, indices); groups.delete(id);
        }
      }
    }
    check(signal);
    if (images) {
      estimatedBytes += images.bytes;
      this.counts.packedIds += images.packed;
    }
    return membership(estimatedBytes, lookups, images);
  }
}
