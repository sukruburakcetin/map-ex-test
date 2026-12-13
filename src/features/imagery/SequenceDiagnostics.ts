/** Local diagnostic callbacks; snapshot contents remain with the widget coordinator. */
export interface SequenceDiagnosticsHost {
  meter?: Pick<import('./SequencePerformance').SequencePerformance, 'observe'>;
  view?(): string | undefined;
  snapshot(): unknown;
  reset(): void;
  recordLongTask(duration: number): void;
}

// Explicitly select numeric fields. Never serialize a live widget, URL or request.
function numbers(source: any, fields: string[]): Record<string, number | null> {
  return Object.fromEntries(fields.map(key => [key, Number.isFinite(source?.[key]) ? source[key] : null]));
}
function summary(value: unknown) {
  const data = value as any;
  const timing = (item: unknown) => numbers(item, ['count', 'retained', 'p50Ms', 'p95Ms', 'maxMs', 'lastMs']);
  const kinds = ['click-dispatch', 'viewer-open', 'click-image', 'hover-highlight', 'context-ready',
    'tile-load', 'sequence-index', 'hover-frame-lookup', 'hover-metadata', 'hover-thumbnail',
    'hover-to-thumbnail', 'hover-sequence-thumbnail'];
  const cache = (item: unknown) => numbers(item, ['entries', 'items', 'estimatedBytes']);
  return {
    view: data.view === '2d' || data.view === '3d' ? data.view : null,
    timings: Object.fromEntries(kinds.map(key => [key, timing(data.timings?.[key])]).filter(([, item]) => (item as any).count > 0)),
    playbackFrameGaps: timing(data.playbackFrameGaps),
    counters: numbers(data.counters, ['clicks', 'hoverRequests', 'tileRequests', 'sharedTileRequests',
      'tileCacheHits', 'indexBuilds', 'indexHits', 'backgroundRequests', 'cancelledWork', 'hoverFrameLookups', 'hoverFrameTimeouts']),
    pageLongTasks: timing(data.longTasks),
    tiles: numbers(data.tiles, ['active', 'started', 'shared', 'aborted', 'cachedEntries', 'cachedBytes']),
    background: numbers(data.background, ['active', 'queued', 'limit', 'completed', 'aborted']),
    routes: cache(data.routes), nearby: cache(data.nearby),
  };
}

function heapBytes(): number | null {
  const bytes = (window.performance as any)?.memory?.usedJSHeapSize;
  return Number.isFinite(bytes) ? bytes : null;
}

// Read on demand only. The helper holds no widget reference across teardown.
function localReport() {
  const registry = (window as any).__mapillarySequencePerformance;
  return Object.values(registry ?? {}).flatMap((entry: any) => entry?.report ? [entry.report()] : []);
}

type Mode = '2d' | '3d' | 'unknown';
type Span = { start: number; end: number; kind: string; mode: Mode };
const rounded = (n: number) => Math.round(n * 10) / 10;
function keep<T>(items: T[], item: T, max = 128) {
  if (items.length === max) items.shift();
  items.push(item);
}
function distribution(values: number[]) {
  const sorted = values.slice().sort((a,b) => a-b);
  const at = (percent: number) => rounded(sorted[Math.ceil(percent * sorted.length)-1]);
  return { retained: sorted.length, p50Ms: at(.5), p95Ms: at(.95), maxMs: at(1) };
}

/** Created only for mlyPerf=1. All histories and tile identities are bounded. */
class ExplorationTrace {
  private stopped = false;
  private frame?: number;
  private timer?: number;
  private lastFrame?: number;
  private frameMode?: Mode;
  private checkpoints: { atMs: number; mode: Mode; heapBytes: number | null }[] = [];
  private tasks: Span[] = [];
  private work: Span[] = [];
  private pick?: { start: number; phases: Record<string, number> };
  beginPick(start: number) {
    const phases: Record<string, number> = {};
    this.pick = { start, phases };
    let previous = start;
    return (stage: string) => {
      const now = performance.now();
      phases[stage] = rounded(now-previous);
      previous = now;
    };
  }
  private clicks: (Span & { pickMs?: Record<string, number>; stagesMs: Record<string, number> })[] = [];
  private aborted = new Map<string, number>();
  private modes = new Map<Mode, {
    timings: Map<string, number[]>;
    frames: { intervals: number; over50ms: number; over100ms: number; maxGapMs: number };
    tiles: { started: number; aborted: number; restartedWithin5s: number; retries: number };
  }>();

  constructor(private host: SequenceDiagnosticsHost, private start: number) {
    if (host.meter) host.meter.observe = this.begin;
    if (typeof window.requestAnimationFrame === 'function') {
      document.addEventListener('visibilitychange', this.visibility);
      this.visibility();
    }
    if (typeof window.setInterval === 'function') this.timer = window.setInterval(this.checkpoint, 30000);
  }
  private mode(): Mode {
    const view = this.host.view?.();
    return view === '2d' || view === '3d' ? view : 'unknown';
  }
  private group(mode: Mode) {
    let group = this.modes.get(mode);
    if (!group) {
      group = { timings: new Map(), frames: { intervals: 0, over50ms: 0, over100ms: 0, maxGapMs: 0 },
        tiles: { started: 0, aborted: 0, restartedWithin5s: 0, retries: 0 } };
      this.modes.set(mode, group);
    }
    return group;
  }
  private checkpoint = () => {
    keep(this.checkpoints, { atMs: Math.round(performance.now()-this.start), mode: this.mode(), heapBytes: heapBytes() }, 60);
  };
  private visibility = () => {
    if (this.frame !== undefined) window.cancelAnimationFrame(this.frame);
    this.frame = this.lastFrame = undefined;
    if (!document.hidden && !this.stopped) this.frame = window.requestAnimationFrame(this.tick);
  };
  private tick = (time: number) => {
    if (this.stopped || document.hidden) return;
    const mode = this.mode();
    if (this.lastFrame !== undefined && mode === this.frameMode) {
      const gap = time-this.lastFrame, f = this.group(mode).frames;
      f.intervals++;
      if (gap > 50) f.over50ms++;
      if (gap > 100) f.over100ms++;
      f.maxGapMs = Math.max(f.maxGapMs, rounded(gap));
    }
    this.frameMode = mode;
    this.lastFrame = time;
    this.frame = window.requestAnimationFrame(this.tick);
  };
  stop() {
    this.stopped = true;
    if (this.host.meter?.observe === this.begin) this.host.meter.observe = undefined;
    if (this.timer !== undefined) window.clearInterval(this.timer);
    if (this.frame !== undefined) window.cancelAnimationFrame(this.frame);
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.visibility);
    this.aborted.clear();
  }
  task(start: number, duration: number) {
    if (Number.isFinite(start) && start >= this.start)
      keep(this.tasks, { start, end: start+duration, kind: 'longtask', mode: this.mode() });
  }
  private begin = (kind: string, start: number, invoked: number) => {
    const mode = this.mode(), { timings, tiles } = this.group(mode);
    const stages: Record<string, number> = {};
    const pickMs = kind === 'click-image' && this.pick?.start === start ? this.pick.phases : undefined;
    let phase = 'opening', previous = invoked, attempts = 0;
    if (kind === 'click-image') stages.beforeOpening = rounded(invoked-start);
    const record = (name: string, ms: number) => {
      let values = timings.get(name);
      if (!values) timings.set(name, values = []);
      keep(values, ms);
    };
    const closePhase = (now: number) => {
      if (kind === 'click-image') stages[phase] = rounded(now-previous);
      if (kind === 'tile-load' && (phase === 'headers' || phase === 'body' || phase === 'publish'))
        record('tile-'+phase, now-previous);
      previous = now;
    };
    let key: string | undefined;
    return {
      mark: (name: string, tile?: string) => {
        if (this.stopped) return;
        const now = performance.now();
        if (name === 'tile' && tile) {
          key = tile;
          tiles.started++;
          const last = this.aborted.get(tile);
          if (last !== undefined && now-last <= 5000) tiles.restartedWithin5s++;
          this.aborted.delete(tile);
        }
        if (name === 'headers' && attempts++ > 0) tiles.retries++;
        if (name === 'aborted' && key) {
          tiles.aborted++;
          this.aborted.delete(key);
          this.aborted.set(key, now);
          if (this.aborted.size > 128) this.aborted.delete(this.aborted.keys().next().value!);
        }
        if (name !== 'aborted') closePhase(now);
        phase = name;
      },
      end: (end: number, completed: boolean) => {
        if (this.stopped) return;
        const span = { start, end, mode, kind };
        if (completed || end-start >= 50) keep(this.work, span, 512);
        if (!completed) return;
        closePhase(end);
        record(kind, end-start);
        if (kind === 'click-image' && end-start >= 1000) keep(this.clicks, { ...span, pickMs, stagesMs: stages }, 16);
      },
    };
  };
  report() {
    const overlaps = (a: Span, b: Span) => a.start < b.end && b.start < a.end;
    const time = (s: Span) => ({ mode: s.mode, atMs: Math.round(s.start-this.start), durationMs: rounded(s.end-s.start) });
    return {
      byView: Object.fromEntries(Array.from(this.modes, ([mode, g]) => [mode, {
        frames: { ...g.frames }, tiles: { ...g.tiles },
        timings: Object.fromEntries(Array.from(g.timings, ([key, samples]) => [key, distribution(samples)])),
      }])),
      slowClicks: this.clicks.map(c => ({ ...time(c), pickMs: c.pickMs && { ...c.pickMs }, stagesMs: { ...c.stagesMs },
        retainedLongTasksOverlapping: this.tasks.filter(t => overlaps(t,c)).length })),
      longestPageTasks: this.tasks.slice().sort((a,b) => (b.end-b.start)-(a.end-a.start)).slice(0,12)
        .map(t => ({ ...time(t), overlappingOperations: [...new Set(this.work.filter(w=>overlaps(w,t)).map(w=>w.kind))] })),
      heapCheckpoints: this.checkpoints.map(c => ({ ...c })),
    };
  }
}

/** Own only this widget's optional browser registry entry and long-task observer. */
export class SequenceDiagnostics {
  private trace?: ExplorationTrace;
  beginPick(start: number) { return this.trace?.beginPick(start); }
  private entry: object | null = null;
  private observer: PerformanceObserver | null = null;

  constructor(private readonly host: SequenceDiagnosticsHost) {}

  clear(id: string): void {
    this.trace?.stop(); this.trace = undefined;
    this.observer?.disconnect(); this.observer = null;
    const registry = typeof window === 'undefined' ? undefined : (window as any).__mapillarySequencePerformance;
    if (registry && registry[id] === this.entry) delete registry[id];
    if (registry && (window as any).mlyPerf === localReport &&
        !Object.values(registry).some((item: any) => typeof item?.report === 'function')) {
      delete (window as any).mlyPerf;
    }
    this.entry = null;
  }

  sync(id: string, enabled: boolean, closed: boolean): void {
    this.clear(id);
    if (closed || typeof window === 'undefined') return;
    const local = new URLSearchParams(window.location?.search ?? '').get('mlyPerf') === '1';
    if (!enabled && !local) return;
    const registry = (window as any).__mapillarySequencePerformance ??= Object.create(null);
    const entry = { snapshot: () => this.host.snapshot(), reset: () => this.host.reset() };
    registry[id] = entry; this.entry = entry;
    if (local) {
      const start = performance.now(), initialHeap = heapBytes();
      const trace = this.trace = new ExplorationTrace(this.host, start);
      Object.assign(entry, { report: () => ({
        version: 2, ...trace.report(), observerAgeMs: Math.round(performance.now() - start),
        pageHeapStartBytes: initialHeap, pageHeapNowBytes: heapBytes(),
        longTasksSupported: !!this.observer, ...summary(this.host.snapshot()),
      }) });
      if (!('mlyPerf' in window)) (window as any).mlyPerf = localReport;
    }
    try {
      if (typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes?.includes('longtask')) {
        this.observer = new PerformanceObserver(list => {
          if (this.entry !== entry) return;
          for (const task of list.getEntries()) {
            this.host.recordLongTask(task.duration);
            this.trace?.task(task.startTime, task.duration);
          }
        });
        this.observer.observe({ type: 'longtask', buffered: false });
      }
    } catch {
      // Embedded browsers can expose the API while refusing observation.
      this.observer?.disconnect(); this.observer = null;
    }
  }
}
