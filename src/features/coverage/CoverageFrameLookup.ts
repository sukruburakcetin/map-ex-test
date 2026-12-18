export interface FrameLookupLocation { lon: number; lat: number }
type Loader = (sequence: string, location: FrameLookupLocation, signal: AbortSignal, hover: boolean, foreground?: AbortSignal, acceptedAt?: () => number | undefined) => Promise<string | undefined>;
interface Entry { click?: { signal: AbortSignal; at: number }; foreground?: AbortController; controller: AbortController; promise: Promise<string | undefined>; users: number; settled: boolean; expires: number; value?: string; release?: ReturnType<typeof setTimeout> }

/** Metre-scale identity shared by a stable hover and the click that follows it. */
export function coverageFrameKey(sequence: string, location: FrameLookupLocation): string {
  return `${sequence}:${Math.round(location.lon * 1e5)}:${Math.round(location.lat * 1e5)}`;
}

/** Independent cancellation for each consumer, including uncooperative producers. */
function abortable<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () => { signal.removeEventListener('abort', abort); reject(new DOMException('Cancelled', 'AbortError')); };
    if (signal.aborted) { work.catch(() => {}); abort(); return; }
    signal.addEventListener('abort', abort, { once: true });
    work.then(value => { signal.removeEventListener('abort', abort); resolve(value); }, error => { signal.removeEventListener('abort', abort); reject(error); });
  });
}

/** Shares bounded local tile work between hover and click; never enumerates routes.
 * Retains at most 16 successful ID hints for 30 seconds. Misses/errors are retryable.
 * The last departing consumer cancels work on the next task, permitting click handoff.
 */
export class CoverageFrameLookup {
  private readonly load: Loader;
  private readonly entries = new Map<string, Entry>();
  private view: unknown;
  private handoff?: AbortController;
  private hover: AbortController | null = null;
  constructor(load: Loader) { this.load = load; }

  /** Acquire the new hover before releasing the old one, preserving shared producers. */
  warm(view: unknown, sequence: string, location: FrameLookupLocation): Promise<string | undefined> {
    const previous = this.hover, controller = new AbortController();
    const promise = this.resolve(view, sequence, location, controller.signal, true);
    this.hover = controller; previous?.abort(); return promise;
  }

  /** Read a completed, unexpired hint without starting work or acquiring a consumer. */
  peek(view: unknown, sequence: string, location: FrameLookupLocation): string | undefined {
    if (this.view !== view) return undefined;
    const key = coverageFrameKey(sequence, location);
    const entry = this.entries.get(key);
    if (!entry?.settled || entry.controller.signal.aborted || entry.expires < Date.now()) return;
    // Protect revisited frames from one-off scans without refreshing their expiry.
    this.entries.delete(key);
    this.entries.set(key, entry);
    return entry.value;
  }

  hasPending(view: unknown, sequence: string, location: FrameLookupLocation): boolean {
    if (this.view !== view) return false;
    const entry = this.entries.get(coverageFrameKey(sequence, location));
    return !!entry && !entry.settled && !entry.controller.signal.aborted;
  }

  /** Hold only already-running work while competing click tools are checked. */
  retainPending(view: unknown, sequence: string, location: FrameLookupLocation): (() => void) | undefined {
    const entry = this.view === view && this.entries.get(coverageFrameKey(sequence, location));
    if (!entry || entry.settled || entry.controller.signal.aborted) return;
    this.releaseHandoff();
    const owner = this.handoff = new AbortController();
    // The actual click resolves independently after priority checks, including retry on failure.
    const release = () => {
      if (this.handoff === owner) this.releaseHandoff();
    };
    void this.resolve(view, sequence, location, owner.signal).then(release, release);
    return release;
  }

  releaseHandoff(): void {
    this.handoff?.abort();
    this.handoff = undefined;
  }

  /** Join a producer or cached success with independent cancellation. */
  resolve(view: unknown, sequence: string, location: FrameLookupLocation, signal: AbortSignal, hover = false, report?: (event: "frameExpired" | "frameNew" | "frameCached" | "frameJoined") => void, acceptedClick = false): Promise<string | undefined> {
    if (signal.aborted) return Promise.reject(new DOMException('Cancelled', 'AbortError'));
    if (this.view !== view) { this.clear(); this.view = view; }
    const key = coverageFrameKey(sequence, location);
    let entry = this.entries.get(key);
    const expired = entry?.settled && entry.expires < Date.now();
    if (entry && (entry.controller.signal.aborted || expired)) {
      if (entry.release) clearTimeout(entry.release);
      this.entries.delete(key); entry = undefined;
    }
    report?.(entry ? entry.settled ? "frameCached" : "frameJoined" : expired ? "frameExpired" : "frameNew");
    if (entry?.settled) {
      this.entries.delete(key);
      this.entries.set(key, entry);
    }
    if (!entry) {
      const controller = new AbortController();
      entry = { controller, foreground: hover ? new AbortController() : undefined, promise: null!, users: 0, settled: false, expires: Infinity };
      const owned = entry;
      entry.promise = abortable(Promise.resolve().then(() => this.load(sequence, location, controller.signal, hover, owned.foreground?.signal,
        hover ? () => owned.click && !owned.click.signal.aborted ? owned.click.at : undefined : undefined)), controller.signal).then(value => {
        owned.settled = true; owned.value = value; owned.expires = Date.now() + 30000;
        if (!value && this.entries.get(key) === owned) this.entries.delete(key);
        this.trim(); return value;
      }, error => { owned.settled = true; if (this.entries.get(key) === owned) this.entries.delete(key); throw error; });
      this.entries.set(key, entry);
    }
    if (entry.release) { clearTimeout(entry.release); entry.release = undefined; }
    // Priority handoffs can belong to another tool. Only a confirmed imagery
    // click may extend an in-flight hover lookup, once per producer.
    if (acceptedClick && !hover && entry.foreground && !entry.settled && !entry.click)
      entry.click = { signal, at: performance.now() };
    // A captured click ends the speculative delay without cancelling the producer.
    if (!hover) entry.foreground?.abort();
    ++entry.users;
    const owned = entry;
    return abortable(entry.promise, signal).finally(() => {
      if (owned.click?.signal === signal && owned.settled) owned.click = undefined;
      --owned.users;
      this.trim();
      if (!owned.users && !owned.settled) owned.release = setTimeout(() => {
        if (!owned.users && !owned.settled) {
          owned.controller.abort();
          if (this.entries.get(key) === owned) this.entries.delete(key);
        }
      }, 0);
    });
  }

  /** Release speculative ownership without stopping an accepted click. */
  clearHover(): void { this.hover?.abort(); this.hover = null; }

  /** Abort view-owned producers and release timers and ID hints on teardown. */
  clear(): void {
    this.releaseHandoff();
    this.clearHover();
    for (const entry of this.entries.values()) { if (entry.release) clearTimeout(entry.release); entry.controller.abort(); }
    this.entries.clear(); this.view = undefined;
  }

  private trim(): void {
    if (this.entries.size <= 16) return;
    const now = Date.now();
    for (const [key, entry] of this.entries) {
      if (entry.settled && !entry.users && entry.expires < now) this.entries.delete(key);
    }
    for (const [key, entry] of this.entries) {
      if (this.entries.size <= 16) break;
      if (entry.settled && !entry.users) this.entries.delete(key);
    }
  }
}
