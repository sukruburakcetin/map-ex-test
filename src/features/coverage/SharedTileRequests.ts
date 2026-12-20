export interface SharedTileRequestStats {
  started: number;
  shared: number;
  aborted: number;
  active: number;
}
type TileOutcome = { ok: true; value: ArrayBuffer } | { ok: false; error: unknown };
interface TileSubscriber {
  finish(outcome: TileOutcome): void;
}
type Priority = 0 | 1 | 2; // prefetch, normal, click
type Load = (signal: AbortSignal, click: boolean, prefetch: boolean) => Promise<ArrayBuffer>;
interface TileRequest {
  priority: Priority;
  run?: () => void;
  queuedAt?: number;
  key: string;
  controller: AbortController;
  subscribers: Set<TileSubscriber>;
  settled: boolean;
  started: boolean;
  release?: ReturnType<typeof setTimeout>;
}
interface HoldSample {
  since: number;
  result?: 'expired' | 'rescued' | 'completed' | 'failed' | 'invalidated' | 'evicted';
  released?: number;
  stop?: number;
  returned?: number;
  priority?: Priority;
  dispatched?: boolean;
  clickAt?: number;
  pressure?: number;
}

// Observe actual holds and first subsequent demand. Only tile coordinates are
// used internally. The owner clears the lookup on token/view invalidation.
class RetentionAudit {
  private rows: HoldSample[] = [];
  private pending = new Map<string, HoldSample>();
  private holds = new WeakMap<TileRequest, HoldSample>();
  private repeats = new WeakMap<TileRequest, HoldSample>();
  private dropped = 0;

  private tile(task: TileRequest) {
    return /(?:^|:)(14\/\d+\/\d+)$/.exec(task.key)?.[1];
  }
  hold(task: TileRequest) {
    if (!this.tile(task)) return;
    const row = { since: performance.now() };
    this.holds.set(task, row);
    if (this.rows.length >= 256) {
      const old = this.rows.shift();
      for (const [key, sample] of this.pending) if (sample === old) this.pending.delete(key);
      this.dropped++;
    }
    this.rows.push(row);
  }
  release(task: TileRequest, result: NonNullable<HoldSample['result']>, click = false) {
    const row = this.holds.get(task);
    if (!row) return;
    this.holds.delete(task);
    row.result = result;
    row.released = performance.now();
    if (click) row.clickAt = row.released;
    if (result === 'expired') this.pending.set(this.tile(task)!, row);
  }
  request(task: TileRequest) {
    const key = this.tile(task);
    if (!key) return;
    const row = this.pending.get(key);
    if (!row) return;
    this.pending.delete(key);
    const now = performance.now();
    if (now - row.since > 1500) return;
    row.returned = now;
    row.priority = task.priority;
    if (task.priority === 2) row.clickAt = now;
    this.repeats.set(task, row);
  }
  promote(task: TileRequest) {
    const row = this.repeats.get(task);
    if (row) row.clickAt ??= performance.now();
  }
  start(task: TileRequest, occupied: number, capacity: number) {
    const repeat = this.repeats.get(task);
    if (repeat) repeat.dispatched = true;
    if (!this.pending.size) return;
    const now = performance.now();
    for (const [key, row] of this.pending) {
      if (now - row.since > 1500) this.pending.delete(key);
      // An extra running producer could have filled the last available slot.
      else if (occupied >= capacity) row.pressure ??= now;
    }
  }
  invalidate() {
    const now = performance.now();
    for (const row of this.pending.values()) row.stop = now;
    this.pending.clear();
  }
  snapshot() {
    const now = performance.now();
    const expired = this.rows.filter(r => r.result === 'expired');
    const rescued = this.rows.filter(r => r.result === 'rescued');
    const windows = [300, 500, 750, 1000, 1500].map(ms => {
      let extraReturns = 0, clickReturns = 0, restarted = 0, prefetchReturns = 0;
      let extraHoldMs = 0, noReturn = 0, incomplete = 0, pressureRisk = 0;
      for (const row of expired) {
        const end = row.since + ms;
        const until = Math.min(end, row.stop ?? now, row.returned ?? now);
        extraHoldMs += Math.max(0, until - row.released!);
        if (row.pressure != null && row.pressure <= until) pressureRisk++;
        if (row.returned != null && row.returned <= end) {
          extraReturns++;
          if (row.priority === 0) prefetchReturns++;
          if (row.clickAt != null && row.clickAt <= end) clickReturns++;
          if (row.dispatched) restarted++;
        } else if ((row.stop ?? now) < end) incomplete++;
        else noReturn++;
      }
      return { ms, extraReturns, clickReturns, prefetchReturns, restarted, noReturn, incomplete,
        pressureRisk, extraHoldMs: Math.round(extraHoldMs) };
    });
    return { version: 1, layer: 'image', held: this.rows.length, dropped: this.dropped,
      rescued: rescued.length, clickRescued: rescued.filter(r => r.clickAt != null).length,
      expired: expired.length, windows,
      repeatDelays: expired.filter(r => r.returned != null).map(r => ({
        idleMs: Math.round(r.returned! - r.since), afterAbortMs: Math.round(r.returned! - r.released!),
        priority: r.priority === 2 ? 'click' : r.priority === 0 ? 'prefetch' : 'normal',
        dispatched: !!r.dispatched
      })) };
  }
}

const cancelled = () => new DOMException('Cancelled', 'AbortError');

/** Share only in-flight work. The host owns cache, transport, retries and key scope.
 * Every caller owns its subscription; only its last departure aborts the producer.
 * Counters contain no tile keys, URLs or credentials and survive clear().
 */
export class SharedTileRequests {
  private tasks = new Map<string, TileRequest>();
  private started = 0;
  private shared = 0;
  private aborted = 0;
  private readonly idle = new Set<TileRequest>();
  private readonly reuse = { held: 0, rescued: 0, completedIdle: 0, failedIdle: 0,
    expired: 0, evicted: 0, invalidated: 0, clickJoined: 0, clickRescued: 0 };

  // Only the coverage owner opts into admission control. Map-feature
  // downloads retain their existing unrestricted scheduling.
  constructor(private readonly scheduling?: { limit: number; reserved: number; retentionAudit?: boolean }) {
    if (scheduling?.retentionAudit) this.audit = new RetentionAudit();
  }
  private audit?: RetentionAudit;
  get retentionStats() { return this.audit?.snapshot(); }
  private running = 0;
  private waiting = new Set<TileRequest>();
  private scheduled = false;
  private focus?: { task: TileRequest; signal: AbortSignal };

  // A transient tie-breaker among normal requests. Never consume click slots,
  // restart a fetch, or tie the shared producer lifetime to the pointer.
  focusHover(key: string, signal: AbortSignal): void {
    if (!this.scheduling || signal.aborted) return;
    const task = this.tasks.get(key);
    if (!task || task.started || task.priority !== 1 || !this.waiting.has(task)) return;
    this.focus = { task, signal };
  }
  private readonly traffic = { peakActive: 0, peakQueued: 0, promoted: 0, joinedActive: 0,
    hoverAdvanced: 0, cancelledQueued: 0, clickStarts: 0, normalStarts: 0, prefetchStarts: 0,
    clickWaits: 0, clickWaitMs: 0, maxClickWaitMs: 0, otherWaits: 0, otherWaitMs: 0, maxOtherWaitMs: 0 };

  get scheduleStats() {
    return { ...this.traffic, active: this.running, queued: this.waiting.size };
  }

  // An already dispatched fetch cannot safely be reprioritized or restarted.
  promote(key: string, click = true): void {
    const task = this.tasks.get(key);
    if (!task || task.settled) return;
    if (click) this.audit?.promote(task);
    if (task.started) {
      if (click) ++this.traffic.joinedActive;
      return;
    }
    const priority = click ? 2 : 1;
    if (task.priority >= priority) return;
    task.priority = priority;
    if (click) {
      ++this.traffic.promoted;
      // Count only the time spent waiting after the click.
      if (task.queuedAt !== undefined) task.queuedAt = performance.now();
    }
    this.schedule();
  }

  private schedule() {
    if (this.scheduled || !this.waiting.size) return;
    this.scheduled = true;
    Promise.resolve().then(() => {
      this.scheduled = false;
      const limit = this.scheduling?.limit ?? Infinity;
      const ordinary = limit - (this.scheduling?.reserved ?? 0);
      while (this.waiting.size && this.running < limit) {
        let next: TileRequest | undefined;
        for (const task of this.waiting) {
          if (!next || task.priority > next.priority) next = task;
          if (next.priority === 2) break;
        }
        if (!next || (next.priority < 2 && this.running >= ordinary)) break;
        const focus = this.focus;
        if (focus?.signal.aborted) this.focus = undefined;
        else if (focus && next.priority === 1 && focus.task.priority === 1 &&
            focus.task !== next && this.waiting.has(focus.task)) {
          next = focus.task;
          ++this.traffic.hoverAdvanced;
        }
        if (this.focus?.task === next) this.focus = undefined;
        this.waiting.delete(next);
        next.started = true;
        const stats = this.traffic;
        stats.peakActive = Math.max(stats.peakActive, ++this.running);
        ++stats[next.priority === 2 ? 'clickStarts' : next.priority ? 'normalStarts' : 'prefetchStarts'];
        if (next.queuedAt !== undefined) {
          const ms = Math.max(0, Math.round(performance.now() - next.queuedAt));
          if (next.priority === 2) {
            ++stats.clickWaits; stats.clickWaitMs += ms; stats.maxClickWaitMs = Math.max(stats.maxClickWaitMs, ms);
          } else {
            ++stats.otherWaits; stats.otherWaitMs += ms; stats.maxOtherWaitMs = Math.max(stats.maxOtherWaitMs, ms);
          }
        }
        const run = next.run!;
        next.run = undefined;
        this.audit?.start(next, this.running, next.priority === 2 ? limit : ordinary);
        run();
      }
      if (this.waiting.size) {
        this.traffic.peakQueued = Math.max(this.traffic.peakQueued, this.waiting.size);
        const now = performance.now();
        for (const task of this.waiting) task.queuedAt ??= now;
      }
    });
  }

  private retire(task: TileRequest) {
    if (this.focus?.task === task) this.focus = undefined;
    if (task.started) --this.running;
    else if (this.waiting.delete(task)) ++this.traffic.cancelledQueued;
    this.schedule();
  }

  get reuseStats() { return { ...this.reuse, idle: this.idle.size }; }
  resetReuseStats(): void {
    for (const key of Object.keys(this.traffic) as (keyof typeof this.traffic)[]) this.traffic[key] = 0;
    if (this.audit) this.audit = new RetentionAudit();
    this.traffic.peakActive = this.running;
    this.traffic.peakQueued = this.waiting.size;
    for (const key of Object.keys(this.reuse) as (keyof typeof this.reuse)[]) this.reuse[key] = 0;
  }

  hasPending(key: string): boolean {
    return this.tasks.has(key);
  }

  get stats(): SharedTileRequestStats {
    return { started: this.started, shared: this.shared, aborted: this.aborted, active: this.tasks.size };
  }

  get(key: string, signal: AbortSignal, load: Load, canHandoff?: () => boolean, click = false, prefetch = false): Promise<ArrayBuffer> {
    if (signal.aborted) return Promise.reject(cancelled());
    let entry = this.tasks.get(key);
    if (!entry || entry.settled || entry.controller.signal.aborted) {
      entry = { key, priority: click ? 2 : prefetch ? 0 : 1, controller: new AbortController(), subscribers: new Set(), settled: false, started: false };
      this.audit?.request(entry);
      this.tasks.set(key, entry); ++this.started;
      const task = entry;
      // Install the entry and subscribers before invoking host code, including
      // synchronous throws, reentrant clear(), and immediately fulfilled loads.
      task.run = () => {
        const fail = (error: unknown) => this.finish(task, { ok: false, error });
        try {
          Promise.resolve(load(task.controller.signal, task.priority === 2, task.priority === 0))
            .then(value => this.finish(task, { ok: true, value }), fail);
        } catch (error) { fail(error); }
      };
      this.waiting.add(task);
      this.schedule();
    } else {
      if (!prefetch) this.promote(key, click);
      ++this.shared;
      if (click) ++this.reuse.clickJoined;
      if (this.idle.has(entry)) {
        this.audit?.release(entry, 'rescued', click);
        ++this.reuse.rescued;
        if (click) ++this.reuse.clickRescued;
      }
    }
    const task = entry;
    this.clearRelease(task);
    return new Promise<ArrayBuffer>((resolve, reject) => {
      let settled = false;
      const subscriber: TileSubscriber = {
        finish: outcome => {
          if (settled) return;
          settled = true; signal.removeEventListener('abort', abort); task.subscribers.delete(subscriber);
          if (outcome.ok) resolve(outcome.value); else reject(outcome.error);
        },
      };
      const abort = () => {
        subscriber.finish({ ok: false, error: cancelled() });
        if (task.settled || task.subscribers.size > 0) return;
        // Never start a speculative download solely to keep it alive.
        if (!task.started || !canHandoff?.()) { this.cancel(task); return; }
        // Evict by time of departure, independent of original request order.
        if (this.idle.size >= 4) this.cancel(this.idle.values().next().value!, 'evicted');
        this.idle.add(task);
        this.audit?.hold(task);
        ++this.reuse.held;
        task.release = setTimeout(() => this.cancel(task, 'expired'), 300);
      };
      task.subscribers.add(subscriber);
      signal.addEventListener('abort', abort, { once: true });
      if (signal.aborted) abort();
    });
  }

  private clearRelease(task: TileRequest): void {
    if (task.release !== undefined) clearTimeout(task.release);
    this.idle.delete(task);
    task.release = undefined;
  }

  clearHandoffs(): void {
    this.audit?.invalidate();
    for (const task of [...this.idle]) this.cancel(task);
  }

  private finish(task: TileRequest, outcome: TileOutcome): void {
    if (task.settled) return;
    if (task.controller.signal.aborted) { this.cancel(task); return; }
    this.audit?.release(task, outcome.ok ? 'completed' : 'failed');
    if (this.idle.has(task)) ++this.reuse[outcome.ok ? 'completedIdle' : 'failedIdle'];
    task.settled = true;
    this.retire(task);
    this.clearRelease(task);
    if (this.tasks.get(task.key) === task) this.tasks.delete(task.key);
    for (const subscriber of [...task.subscribers]) subscriber.finish(outcome);
  }

  private cancel(task: TileRequest, reason: 'expired' | 'evicted' | 'invalidated' = 'invalidated'): void {
    if (task.settled) return;
    this.audit?.release(task, reason);
    if (this.idle.has(task)) ++this.reuse[reason];
    task.settled = true;
    this.retire(task);
    this.clearRelease(task);
    if (this.tasks.get(task.key) === task) this.tasks.delete(task.key);
    ++this.aborted;
    task.controller.abort();
    for (const subscriber of [...task.subscribers]) subscriber.finish({ ok: false, error: cancelled() });
  }

  /** Reject subscribers promptly even when an obsolete transport ignores abort. */
  clear(): void {
    this.audit?.invalidate();
    for (const task of [...this.tasks.values()]) this.cancel(task);
  }
}
