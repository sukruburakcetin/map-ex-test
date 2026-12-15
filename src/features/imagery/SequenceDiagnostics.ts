/** Local diagnostic callbacks; snapshot contents remain with the widget coordinator. */
export interface SequenceDiagnosticsHost {
  meter?: Pick<import('./SequencePerformance').SequencePerformance, 'observe' | 'observeCount'> & { reset?(): void };
  view?(): string | undefined;
  snapshot(): unknown;
  reset(): void;
  resetSchedulerStats?(): void;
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
    graph: {
      ...numbers(data.graph, ['cooldownMs']),
      sources: Object.fromEntries(['click', 'metadata', 'background', 'sequenceDemand', 'route', 'imageInfo', 'thumbnail', 'hover', 'nearby', 'timeTravel', 'pointCloud', 'nerf', 'detections']
        .filter(key => data.graph?.sources?.[key])
        .map(key => [key, numbers(data.graph.sources[key], ['started', 'limited', 'lastBackoffMs', 'retryAfterUsed', 'fallbackUsed', 'suppressed', 'joined', 'reorderedJoins'])])),
    },
    pageLongTasks: timing(data.longTasks),
    demand: numbers(data.demand, ['indexStarts', 'indexHits', 'windows', 'cachedIds', 'joinedIds', 'requestedIds', 'batches']),
    travel: numbers(data.travel, ['viewerUsed', 'graphFallback']),
    sequenceIndex: numbers(data.sequenceIndex, ['builds', 'hits', 'entries', 'bytes', 'active', 'rebuilt', 'joined',
      'completed', 'cancelled', 'failed', 'entryEvictions', 'byteEvictions', 'oversized', 'invalidated',
      'secondChances', 'largeStored', 'largeHits', 'largeResumed', 'packedIds', 'pausedBuilds', 'resumedBuilds', 'expiredBuilds']),
    tileSchedule: numbers(data.tileSchedule, ['active', 'queued', 'peakActive', 'peakQueued', 'promoted', 'joinedActive',
      'cancelledQueued', 'clickStarts', 'normalStarts', 'prefetchStarts', 'clickWaits', 'clickWaitMs',
      'maxClickWaitMs', 'otherWaits', 'otherWaitMs', 'maxOtherWaitMs']),
    tileReuse: numbers(data.tileReuse, ['held', 'rescued', 'completedIdle', 'failedIdle', 'expired',
      'evicted', 'invalidated', 'idle', 'clickJoined', 'clickRescued']),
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

function localReset() {
  const entries = Object.values((window as any).__mapillarySequencePerformance ?? {});
  for (const entry of entries as any[]) entry?.resetSession?.();
  return localReport();
}

// These owners outlive a diagnostic session. Subtract monotonic counts only;
// cache occupancy, active work, cooldowns and capacity are live gauges.
function sessionSummary(snapshot: unknown, baseline?: ReturnType<typeof summary>) {
  const result = summary(snapshot);
  if (!baseline) return result;
  const delta = (values: Record<string, number | null>, base: Record<string, number | null> | undefined, gauges: string[]) => {
    for (const key of Object.keys(values)) {
      const n = values[key], previous = base?.[key];
      if (typeof n === 'number' && typeof previous === 'number' && n >= previous && !gauges.includes(key))
        values[key] = n - previous;
    }
  };
  delta(result.sequenceIndex, baseline.sequenceIndex, ['entries','bytes','active']);
  delta(result.tiles, baseline.tiles, ['active','cachedEntries','cachedBytes']);
  delta(result.tileReuse, baseline.tileReuse, ['idle']);
  delta(result.tileSchedule, baseline.tileSchedule, ['active','queued','peakActive','peakQueued','maxClickWaitMs','maxOtherWaitMs']);
  delta(result.background, baseline.background, ['active','queued','limit']);
  delta(result.demand, baseline.demand, ['windows','cachedIds']);
  delta(result.travel, baseline.travel, []);
  for (const [source, stats] of Object.entries(result.graph.sources))
    delta(stats, baseline.graph.sources[source], ['lastBackoffMs']);
  return result;
}

type Mode = '2d' | '3d' | 'unknown';
type PickDetail = { sdk?: Span; frame?: Span; reason?: string; source?: string };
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

// Classify locally and retain only this fixed set of labels.
function scriptSource(url?: string) {
  if (!url) return 'unknown';
  const path = url.split(/[?#]/, 1)[0].toLowerCase();
  if (/[/]mapillary([.-](module|min|js|umd))*[.]js$/.test(path)) return 'mapillary';
  if (path.includes('/mapillary-explorer/')) return 'widget';
  if (path.includes('/@arcgis/core/') || path.includes('/esri/') || /^https?:[/][/]js[.]arcgis[.]com[/]/.test(path)) return 'arcgis';
  return 'unknown';
}

/** Created only for mlyPerf=1. All histories and tile identities are bounded. */
class ViewActivity {
  readonly picks = {
    coldPickDeferred: 0, coldPickDiscarded: 0, coldFrameDeferred: 0,
    nativeUpdates: 0, nativeSettled: 0, hoverDuringUpdate: 0, tilesDuringUpdate: 0,
    peakActiveDuringUpdate: 0, prefetchDeferred: 0,
    regionalDeadlineWithCandidate: 0, regionalDeadlineMiss: 0,
    regionalWarmFirst: 0, regionalPruned: 0, resourceObserved: 0, resourceMissing: 0, resourceRestricted: 0,
    fullNotes: 0, fullPlaces: 0, fullRouteGraphics: 0, fullUnresolved: 0, fullMissingLayer: 0,
    sdkFull: 0, sdkScoped: 0, sdkSkipped: 0, sdkFallback: 0,
    displayedFrame: 0, pointPreview: 0, representativePreview: 0,
    hoverTimeoutRetry: 0, hoverDeferred: 0, hoverDiscarded: 0, hoverPromoted: 0, hoverSettled: 0,
    frameHeld: 0, frameReleasedBeforeSelection: 0,
    previewMetadataRequest: 0, previewMetadataHit: 0, previewRequestReused: 0,
    thumbnailStored: 0, thumbnailWideStored: 0, thumbnailNotRetained: 0, thumbnailEvicted: 0,
    thumbnailLiveReuse: 0, thumbnailRestored: 0, thumbnailSourceSet: 0, thumbnailError: 0,
    metadataCleared: 0, thumbnailsCleared: 0, metadataPartial: 0, metadataAbsent: 0,
    thumbnailDecodedHit: 0, thumbnailDecodedMiss: 0,
    frameImmediate: 0, decodedNearby: 0,
    frameNew: 0, frameExpired: 0, frameJoined: 0, frameCached: 0,
  };
  // Diagnostic fingerprints only. Never use these to select an image or export them.
  private readonly recent = new Map<string, number>();
  readonly reuse = { metadataFirst: 0, metadataRepeat: 0, thumbnailFirst: 0,
    thumbnailRepeat: 0, thumbnailUrlChanged: 0, historyEvictions: 0 };
  readonly previewVisit = (id: string, url?: string) => {
    const fingerprint = (text: string) => {
      let hash = 2166136261;
      for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
      return hash >>> 0;
    };
    const key = (url === undefined ? 'm' : 't') + fingerprint(id);
    const previous = this.recent.get(key), next = url === undefined ? 0 : fingerprint(url);
    if (url === undefined) this.reuse[previous === undefined ? 'metadataFirst' : 'metadataRepeat']++;
    else if (previous === undefined) this.reuse.thumbnailFirst++;
    else if (previous === next) this.reuse.thumbnailRepeat++;
    else this.reuse.thumbnailUrlChanged++;
    this.recent.delete(key);
    this.recent.set(key, next);
    if (this.recent.size > 128) {
      this.recent.delete(this.recent.keys().next().value!);
      this.reuse.historyEvictions++;
    }
  };
  readonly reportPick = (event: string) => {
    if (Object.prototype.hasOwnProperty.call(this.picks, event)) this.picks[event as keyof typeof this.picks]++;
  };
  readonly sdkErrors: Record<string, number> = {};
  readonly failures = { beforeViewer: 0, moveTo: 0, getImage: 0, afterViewer: 0,
    abort: 0, timeout: 0, network: 0, server: 0, other: 0 };
  readonly openings = {
    started: 0, pending: 0, completed: 0, hiddenAtStart: 0, hidden: 0, superseded: 0,
    teardown: 0, viewChanged: 0, viewerReplaced: 0, unavailable: 0, rateLimited: 0, failed: 0, cancelled: 0,
    newViewer: 0, existingViewer: 0, moveTo: 0, getImage: 0, confirmedImage: 0,
  };
  readonly counters: Record<string, number> = {};
  snapshot() {
    return { sdkErrors: { ...this.sdkErrors }, openings: { ...this.openings }, openingFailures: { ...this.failures },
      pickCounts: { ...this.picks }, previewReuse: { ...this.reuse }, counters: { ...this.counters } };
  }
}

function timingReport(samples: Map<string, number[]>) {
  return Object.fromEntries(Array.from(samples, ([key, values]) => [key, distribution(values)]));
}

class ExplorationTrace {
  private current?: Mode;
  private transitions: { from: Mode; to: Mode; atMs: number }[] = [];
  private interactionAt?: number;
  readonly interaction = () => {
    if (this.stopped) return;
    const group = this.group(this.mode());
    group.interactionAt ??= performance.now();
    this.interactionAt ??= group.interactionAt;
  };
  readonly viewChanged = () => { this.mode(); };
  get activity() { return this.group(this.mode()).activity; }
  readonly previewVisit = (id: string, url?: string) => {
    if (!this.stopped) this.activity.previewVisit(id, url);
  };
  readonly reportPick = (event: string) => {
    if (!this.stopped) this.activity.reportPick(event);
  };
  private count = (name: string, delta: number) => {
    const counts = this.activity.counters;
    counts[name] = (counts[name] ?? 0) + delta;
  };
  readonly reportTileTiming = (stage: 'regionalSpatialScan' | 'regionalCandidateSelection' | 'regionalCachedWait' | 'regionalNewWait' | 'regionalSharedWait' | 'nativeVisibleUpdate' | 'promotedTileWait' | 'nativeAttach' | 'nativeUpdate' | 'joinedFrameWait' | 'cachedFrameWait' | 'newFrameWait' | 'tilePreRequest' | 'tileConnect' | 'tileFirstByte' | 'tileTransfer' | 'sdkFull' | 'sdkFallback' | 'sdkScoped' | 'sdkSkipped' | 'clickFrameWait' | 'clickSharedTileWait' | 'clickNewTileWait' | 'representativeIndexBuild' | 'representativeDecode' | 'representativeTileLoad' | 'representativeClickWait' | 'viewerConstruction' | 'viewerEventBinding' | 'regionalDecode' | 'regionalClickLoad' | 'regionalTileLoad' | 'regionalTileScan' | 'pointTileLoad' | 'pointIndexBuild' | 'pointClickWait' | 'pointHoverWait', elapsed: number) => {
    this.recordTiming(stage, elapsed, this.mode());
    if (stage === 'regionalTileScan' || stage === 'regionalDecode') {
      const end = performance.now();
      keep(this.processing, { start: end - elapsed, end, mode: this.mode(), kind: stage }, 512);
    }
  };
  private recordTiming(stage: string, elapsed: number, mode: Mode, interaction = this.group(mode).interactionAt !== undefined) {
    if (this.stopped || !Number.isFinite(elapsed) || elapsed < 0) return;
    const group = this.group(mode);
    for (const timings of [group.timings, interaction ? group.interaction : group.startup]) {
      const samples = timings.get(stage) ?? [];
      keep(samples, elapsed);
      timings.set(stage, samples);
    }
  }
  // The page resource buffer often fills before exploration begins. Keep only
  // bounded numeric samples, even when observing credential-bearing fetches.
  private resourceObserver?: PerformanceObserver;
  private resources: Array<Pick<PerformanceResourceTiming, 'startTime' | 'responseEnd' | 'requestStart' |
    'responseStart' | 'connectStart' | 'connectEnd'> & { key: number }> = [];
  private resourceTimers = new Set<number>();
  private resourceKey(name: string) {
    let key = 0;
    for (let i = 0; i < name.length; i++) key = Math.imul(key, 31) + name.charCodeAt(i) | 0;
    return key;
  }
  private captureResources(entries: PerformanceEntry[]) {
    if (this.stopped) return;
    for (const item of entries as PerformanceResourceTiming[]) {
      if (item.initiatorType !== 'fetch' || item.responseEnd < item.startTime) continue;
      const {startTime, responseEnd, requestStart, responseStart, connectStart, connectEnd} = item;
      keep(this.resources, { key: this.resourceKey(item.name), startTime, responseEnd,
        requestStart, responseStart, connectStart, connectEnd }, 128);
    }
  }
  readonly reportResourceTiming = (url: string, start: number) => {
    if (this.stopped) return;
    const name = new URL(url, window.location.href).href;
    const entries = performance.getEntriesByName(name, 'resource') as PerformanceResourceTiming[];
    const entry = entries.filter(item => item.initiatorType === 'fetch' && item.startTime >= start &&
      item.responseEnd >= item.startTime).pop();
    const mode = this.mode();
    if (entry) return this.recordResource(entry, mode);
    if (!this.resourceObserver || typeof window.setTimeout !== 'function' || this.resourceTimers.size >= 32) return this.group(mode).activity.reportPick('resourceMissing');
    this.retryResource(this.resourceKey(name), start, performance.now(), mode);
  };
  private retryResource(key: number, start: number, end: number, mode: Mode) {
    // Let the observer receive late entries without delaying tile publication.
    const timer = window.setTimeout(() => {
      this.resourceTimers.delete(timer);
      if (this.stopped) return;
      this.captureResources(this.resourceObserver?.takeRecords() ?? []);
      const pos = this.resources.findIndex(item => item.key === key && item.startTime >= start && item.startTime <= end);
      if (pos < 0) return this.group(mode).activity.reportPick('resourceMissing');
      this.group(mode).activity.reportPick('resourceObserved');
      this.recordResource(this.resources.splice(pos, 1)[0], mode);
    }, 80);
    this.resourceTimers.add(timer);
  }
  private recordResource(entry: Omit<typeof this.resources[number], 'key'>, mode: Mode) {
    keep(this.fetches, { start: entry.startTime, end: entry.responseEnd, mode, kind: 'tile' }, 512);
    if (!entry.requestStart || !entry.responseStart) { this.group(mode).activity.reportPick('resourceRestricted'); return; }
    const record = (stage: string, value: number) => this.recordTiming(stage, value, mode);
    // Pre-request includes connection setup. First byte includes network transit.
    record('tilePreRequest', entry.requestStart - entry.startTime);
    if (entry.connectStart > 0) record('tileConnect', entry.connectEnd - entry.connectStart);
    record('tileFirstByte', entry.responseStart - entry.requestStart);
    record('tileTransfer', entry.responseEnd - entry.responseStart);
  };
  private stopped = false;
  private frame?: number;
  private timer?: number;
  private lastFrame?: number;
  private frameMode?: Mode;
  private gaps: Span[] = [];
  private animationObserver?: PerformanceObserver;
  private animationFrames: {atMs: number; durationMs: number; blockingMs: number; renderMs: number; longestScriptMs: number; longestScriptSource: string; scriptOffset?: number; layoutMs: number; compileMs: number}[] = [];
  private checkpoints: { atMs: number; mode: Mode; heapBytes: number | null }[] = [];
  private tasks: Span[] = [];
  private work: Span[] = [];
  private fetches: Span[] = [];
  private processing: Span[] = [];
  private pick?: { detail: PickDetail; start: number; phases: Record<string, number> };
  beginPick(start: number) {
    this.interaction();
    const mode = this.mode();
    const phases: Record<string, number> = {};
    const detail: PickDetail = {};
    this.pick = { start, phases, detail };
    let previous = start;
    return (stage: string, source?: string) => {
      if (this.stopped) return;
      const now = performance.now();
      phases[stage] = rounded(now-previous);
      if (stage === 'sdkFull' || stage === 'sdkFallback' || stage === 'sdkScoped') {
        detail.sdk = { start: previous, end: now, mode, kind: stage };
        if (source && ['fullNotes','fullPlaces','fullRouteGraphics','fullUnresolved','fullMissingLayer'].includes(source)) detail.reason = source;
      }
      if (stage === 'sdkFull' || stage === 'sdkScoped' || stage === 'sdkSkipped' || stage === 'sdkFallback')
        this.recordTiming(stage, now-previous, mode);
      if (stage === 'frameLookup') {
        detail.frame = { start: previous, end: now, mode, kind: stage };
        if (source && ['frameCached','frameJoined','frameNew','frameExpired','frameImmediate'].includes(source)) detail.source = source;
        this.recordTiming('clickFrameWait', now-previous, mode);
        if (source === 'frameJoined') this.recordTiming('joinedFrameWait', now-previous, mode);
        if (source === 'frameCached') this.recordTiming('cachedFrameWait', now-previous, mode);
        if (source === 'frameNew' || source === 'frameExpired') this.recordTiming('newFrameWait', now-previous, mode);
      }
      previous = now;
    };
  }
  private clicks: (Span & { detail?: PickDetail; pickMs?: Record<string, number>; paintWaitMs?: number; stagesMs: Record<string, number> })[] = [];
  private aborted = new Map<string, number>();
  private modes = new Map<Mode, {
    interactionAt?: number;
    activity: ViewActivity;
    startup: Map<string, number[]>;
    interaction: Map<string, number[]>;
    timings: Map<string, number[]>;
    frames: { intervals: number; over50ms: number; over100ms: number; maxGapMs: number };
    tiles: { started: number; aborted: number; restartedWithin5s: number; retries: number };
  }>();

  constructor(private host: SequenceDiagnosticsHost, private start: number) {
    this.mode();
    if (host.meter) { host.meter.observe = this.begin; host.meter.observeCount = this.count; }
    try {
      if (typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes?.includes('resource')) {
        this.resourceObserver = new PerformanceObserver(list => this.captureResources(list.getEntries()));
        this.resourceObserver.observe({ type: 'resource' });
      }
    } catch {
      this.resourceObserver?.disconnect();
      this.resourceObserver = undefined;
    }
    try {
      if (typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes?.includes('long-animation-frame')) {
        this.animationObserver = new PerformanceObserver(list => {
          if (this.stopped) return;
          for (const entry of list.getEntries()) {
            const frame = entry as PerformanceEntry & {
              blockingDuration: number; renderStart: number; scripts: readonly (PerformanceEntry & { sourceURL?: string; sourceCharPosition?: number; forcedStyleAndLayoutDuration?: number; executionStart?: number })[];
            };
            if (frame.duration < 100 || frame.startTime < this.start) continue;
            const longest = frame.scripts.reduce<typeof frame.scripts[number] | undefined>(
              (best, script) => !best || script.duration > best.duration ? script : best, undefined);
            // Retain numeric details and a fixed source category only. Script URLs and function names may contain user data.
            keep(this.animationFrames, {
              atMs: rounded(frame.startTime - this.start), durationMs: rounded(frame.duration),
              blockingMs: rounded(frame.blockingDuration),
              renderMs: frame.renderStart ? rounded(frame.startTime + frame.duration - frame.renderStart) : 0,
              longestScriptMs: rounded(longest?.duration ?? 0),
              longestScriptSource: scriptSource(longest?.sourceURL),
              scriptOffset: longest && Number.isSafeInteger(longest.sourceCharPosition) && longest.sourceCharPosition! >= 0
                ? longest.sourceCharPosition : undefined,
              layoutMs: rounded(longest?.forcedStyleAndLayoutDuration ?? 0),
              compileMs: longest?.executionStart ? rounded(Math.max(0, longest.executionStart - longest.startTime)) : 0,
            }, 128);
          }
        });
        this.animationObserver.observe({type:'long-animation-frame'});
      }
    } catch {
      this.animationObserver?.disconnect();
      this.animationObserver = undefined;
    }
    if (typeof window.requestAnimationFrame === 'function') {
      document.addEventListener('visibilitychange', this.visibility);
      this.visibility();
    }
    if (typeof window.setInterval === 'function') this.timer = window.setInterval(this.checkpoint, 30000);
  }
  private mode(): Mode {
    const view = this.host.view?.();
    const mode = view === '2d' || view === '3d' ? view : 'unknown';
    if (this.current !== mode) {
      if (this.current) keep(this.transitions, { from: this.current, to: mode, atMs: rounded(performance.now()-this.start) }, 64);
      this.current = mode;
      this.group(mode);
    }
    return mode;
  }
  private group(mode: Mode) {
    let group = this.modes.get(mode);
    if (!group) {
      group = { activity: new ViewActivity(), startup: new Map(), interaction: new Map(), timings: new Map(), frames: { intervals: 0, over50ms: 0, over100ms: 0, maxGapMs: 0 },
        tiles: { started: 0, aborted: 0, restartedWithin5s: 0, retries: 0 } };
      this.modes.set(mode, group);
    }
    return group;
  }
  private checkpoint = () => {
    keep(this.checkpoints, { atMs: Math.round(performance.now()-this.start), mode: this.mode(), heapBytes: heapBytes() }, 60);
  };
  private hiddenSince?: number;
  private hiddenTotal = 0;
  readonly visibleClock = () => (this.hiddenSince ?? performance.now()) - this.hiddenTotal;
  private visibility = () => {
    if (document.hidden) this.hiddenSince ??= performance.now();
    else if (this.hiddenSince !== undefined) {
      this.hiddenTotal += performance.now() - this.hiddenSince;
      this.hiddenSince = undefined;
    }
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
      if (gap > 100) {
        f.over100ms++;
        keep(this.gaps, {start:this.lastFrame, end:time, mode, kind:'frame-gap'}, 128);
      }
      f.maxGapMs = Math.max(f.maxGapMs, rounded(gap));
    }
    this.frameMode = mode;
    this.lastFrame = time;
    this.frame = window.requestAnimationFrame(this.tick);
  };
  stop() {
    this.stopped = true;
    if (this.host.meter?.observeCount === this.count) this.host.meter.observeCount = undefined;
    this.resourceObserver?.disconnect();
    this.resourceTimers.forEach(timer => window.clearTimeout(timer));
    this.resourceTimers.clear();
    this.resources.length = 0;
    this.animationObserver?.disconnect();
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
    const mode = this.mode(), { activity, tiles } = this.group(mode);
    const interaction = this.group(mode).interactionAt !== undefined;
    const stages: Record<string, number> = {};
    const pick = kind === 'click-image' && this.pick?.start === start ? this.pick : undefined;
    const pickMs = pick?.phases;
    let phase = 'opening', previous = invoked, attempts = 0;
    const opening = kind === 'click-image' ? activity.openings : undefined;
    let closed = false, confirmed = false;
    let sdkStart: number | undefined;
    let sdkMethod: 'getImage' | 'moveTo' | undefined;
    let outcome: 'hidden' | 'superseded' | 'teardown' | 'viewChanged' | 'viewerReplaced' |
      'unavailable' | 'rateLimited' | 'failed' | 'cancelled' = 'cancelled';
    if (opening) {
      opening.started++; opening.pending++;
      stages.beforeOpening = rounded(invoked-start);
    }
    const record = (name: string, ms: number) => {
      this.recordTiming(name, ms, mode, interaction);
    };
    const closePhase = (now: number) => {
      if (kind === 'click-image') {
        stages[phase] = rounded(now-previous);
        if (['prepare','commit','setup','viewer','afterViewer'].includes(phase))
          keep(this.work, { start: previous, end: now, mode, kind: 'image-' + phase }, 512);
      }
      if (kind === 'tile-load' && (phase === 'headers' || phase === 'body' || phase === 'publish'))
        record('tile-'+phase, now-previous);
      previous = now;
    };
    let paintStart: number | undefined;
    let paintWaitMs: number | undefined;
    let key: string | undefined;
    return {
      mark: (name: string, tile?: string) => {
        if (this.stopped) return;
        const now = performance.now();
        if (closed) return;
        if (opening) {
          switch (name) {
            case 'sdkCause':
            case 'sdkErrorName':
            case 'sdkStatus': {
              const label = name === 'sdkStatus'
                ? (tile && /^[45]\d{2}$/.test(tile) ? 'status' + tile : 'unknown')
                : (tile && /^(?:CancelMapillaryError|MapillaryError|GraphMapillaryError|OAuthMapillaryError|ArgumentMapillaryError|AbortError|TimeoutError|NetworkError|TypeError|Error)$/.test(tile) ? tile : 'unknown');
              const key = name === 'sdkCause' ? 'cause:' + label : label;
              activity.sdkErrors[key] = (activity.sdkErrors[key] ?? 0) + 1;
              return;
            }
            case 'failureDetail':
              if (phase === 'afterViewer') activity.failures.afterViewer++;
              else activity.failures[sdkMethod ?? 'beforeViewer']++;
              if (tile === 'abort' || tile === 'timeout' || tile === 'network' || tile === 'server') activity.failures[tile]++;
              else activity.failures.other++;
              return;
            case 'newViewer': case 'existingViewer':
              opening[name]++; return;
            case 'moveTo': case 'getImage':
              sdkMethod = name; sdkStart = now; opening[name]++; return;
            case 'confirmedImage':
              if (!confirmed && sdkStart !== undefined) {
                confirmed = true; opening.confirmedImage++;
                record('sdkToImageEvent', now-sdkStart);
              }
              return;
            case 'superseded': case 'hidden': case 'teardown': case 'viewChanged':
            case 'viewerReplaced': case 'failed': case 'rateLimited': case 'unavailable':
              if (outcome === 'cancelled') outcome = name;
              return;
            case 'afterViewer':
              if (sdkStart !== undefined && sdkMethod) record(sdkMethod, now-sdkStart);
              break;
          }
        }
        // Submeasure the existing afterViewer phase without splitting its historical total.
        if (kind === 'click-image' && name === 'paintStart') { paintStart = now; return; }
        if (kind === 'click-image' && name === 'paintEnd') {
          if (paintStart !== undefined) paintWaitMs = rounded(now - paintStart);
          return;
        }
        if (kind === 'hover-to-thumbnail' && (name === 'resolveStart' || name === 'identityReady' || name === 'thumbnailStart')) {
          stages[name] = now - start;
        }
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
        if (closed) return;
        closed = true;
        if (opening) {
          opening.pending--;
          opening[completed ? 'completed' : outcome]++;
          if (completed) {
            for (const key of ['beforeOpening', 'prepare', 'commit', 'setup', 'viewer'])
              if (stages[key] !== undefined) record('opening-' + key, stages[key]);
          } else record('openingInterrupted', end-invoked);
        }
        const span = { start, end, mode, kind };
        if (completed || end-start >= 50) keep(this.work, span, 512);
        if (!completed) return;
        closePhase(end);
        record(kind, end-start);
        if (paintWaitMs !== undefined) record('viewerPaintWait', paintWaitMs);
        if (kind === 'hover-to-thumbnail') {
          for (const [stage, elapsed] of Object.entries(stages)) record('hover-until-' + stage, elapsed);
        }
        if (kind === 'click-image' && end-start >= 1000) keep(this.clicks, { ...span, detail: pick?.detail, pickMs, paintWaitMs, stagesMs: stages }, 16);
      },
    };
  };
  report() {
    // Retained overlapping intervals are evidence of concurrent work only.
    // Merge parallel fetches so the reported overlap cannot exceed the phase.
    const overlapMs = (phase: Span | undefined, samples: Span[]) => {
      if (!phase) return undefined;
      let cursor = phase.start, total = 0;
      for (const s of samples.filter(s => s.mode === phase.mode && s.start < phase.end && s.end > phase.start)
        .sort((a,b) => a.start - b.start)) {
        const end = Math.min(s.end, phase.end);
        total += Math.max(0, end - Math.max(cursor, s.start));
        cursor = Math.max(cursor, end);
      }
      return rounded(total);
    };
    const overlaps = (a: Span, b: Span) => a.start < b.end && b.start < a.end;
    const time = (s: Span) => ({ mode: s.mode, atMs: Math.round(s.start-this.start), durationMs: rounded(s.end-s.start) });
    this.mode();
    const totals = new ViewActivity().snapshot();
    for (const {activity} of this.modes.values()) {
      const snapshot = activity.snapshot();
      for (const [key, value] of Object.entries(snapshot.sdkErrors))
        totals.sdkErrors[key] = (totals.sdkErrors[key] ?? 0) + value;
      for (const name of ['openingFailures','previewReuse','openings','pickCounts'] as const) {
        const target: Record<string, number> = totals[name];
        for (const [key, value] of Object.entries(snapshot[name]))
          target[key] = key === 'peakActiveDuringUpdate' ? Math.max(target[key], value) : target[key] + value;
      }
    }
    return {
      sdkErrors: totals.sdkErrors, openingFailures: totals.openingFailures, previewReuse: totals.previewReuse,
      openings: totals.openings, pickCounts: totals.pickCounts,
      viewTransitions: this.transitions.map(t => ({...t})),
      interactionStartMs: this.interactionAt === undefined ? null : rounded(this.interactionAt-this.start),
      byView: Object.fromEntries(Array.from(this.modes, ([mode, g]) => [mode, {
        ...g.activity.snapshot(),
        interactionStartMs: g.interactionAt === undefined ? null : rounded(g.interactionAt-this.start),
        startupTimings: timingReport(g.startup), interactionTimings: timingReport(g.interaction),
        frames: { ...g.frames }, tiles: { ...g.tiles },
        timings: timingReport(g.timings),
      }])),
      slowClicks: this.clicks.map(c => ({ ...time(c), paintWaitMs: c.paintWaitMs, pickMs: c.pickMs && { ...c.pickMs }, stagesMs: { ...c.stagesMs },
        sdkReason: c.detail?.reason, frameSource: c.detail?.source,
        sdkLongTaskOverlapMs: overlapMs(c.detail?.sdk, this.tasks),
        frameTileFetchOverlapMs: overlapMs(c.detail?.frame, this.fetches),
        frameRegionalProcessingOverlapMs: overlapMs(c.detail?.frame, this.processing),
        frameLongTaskOverlapMs: overlapMs(c.detail?.frame, this.tasks),
        retainedLongTasksOverlapping: this.tasks.filter(t => overlaps(t,c)).length })),
      animationTimingSupported: !!this.animationObserver,
      slowAnimationFrames: this.animationFrames.slice().sort((a,b) => b.durationMs-a.durationMs).slice(0,12)
        .map(frame => {
          const start = this.start + frame.atMs;
          const operations = this.work.filter(span => span.start < start + frame.durationMs && span.end > start);
          return { ...frame, overlappingOperations: [...new Set(operations.map(span => span.kind))] };
        }),
      longestFrameGaps: this.gaps.slice().sort((a,b) => (b.end-b.start)-(a.end-a.start)).slice(0,12)
        .map(g => ({ ...time(g), retainedLongTasksOverlapping: this.tasks.filter(t => overlaps(t,g)).length,
          overlappingOperations: [...new Set(this.work.filter(w => overlaps(w,g)).map(w => w.kind))] })),
      longestPageTasks: this.tasks.slice().sort((a,b) => (b.end-b.start)-(a.end-a.start)).slice(0,12)
        .map(t => ({ ...time(t), overlappingOperations: [...new Set(this.work.filter(w=>overlaps(w,t)).map(w=>w.kind))] })),
      heapCheckpoints: this.checkpoints.map(c => ({ ...c })),
    };
  }
}

/** Own only this widget's optional browser registry entry and long-task observer. */
export class SequenceDiagnostics {
  private trace?: ExplorationTrace;
  viewChanged() { this.trace?.viewChanged(); }
  interaction() { this.trace?.interaction(); }
  observeCoverageConcurrency(active: number) {
    const counts = this.trace?.activity.picks;
    if (counts) counts.peakActiveDuringUpdate = Math.max(counts.peakActiveDuringUpdate, active);
  }
  reportHiddenOpening() { if (this.trace) this.trace.activity.openings.hiddenAtStart++; }
  get reportResourceTiming() { return this.trace?.reportResourceTiming; }
  get previewVisit() { return this.trace?.previewVisit; }
  get visibleClock() { return this.trace?.visibleClock; }
  get reportRegionalTiming() { return this.trace?.reportTileTiming; }
  get reportPointTiming() { return this.trace?.reportTileTiming; }
  get reportPick() { return this.trace?.reportPick; }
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
    if (registry && (window as any).mlyPerfReset === localReset &&
        !Object.values(registry).some((item: any) => typeof item?.resetSession === 'function'))
      delete (window as any).mlyPerfReset;
    this.entry = null;
  }

  sync(id: string, enabled: boolean, closed: boolean, baseline?: ReturnType<typeof summary>): void {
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
      Object.assign(entry, { resetSession: () => {
        if (this.entry !== entry || registry[id] !== entry) return;
        this.host.meter?.reset?.();
        this.host.resetSchedulerStats?.();
        this.sync(id, enabled, closed, summary(this.host.snapshot()));
      }, report: () => ({
        version: 2, ...trace.report(), observerAgeMs: Math.round(performance.now() - start),
        pageHeapStartBytes: initialHeap, pageHeapNowBytes: heapBytes(),
        longTasksSupported: !!this.observer, ...sessionSummary(this.host.snapshot(), baseline),
      }) });
      if (!('mlyPerfReset' in window)) (window as any).mlyPerfReset = localReset;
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
