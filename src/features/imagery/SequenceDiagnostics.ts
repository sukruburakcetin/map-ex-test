/** Local diagnostic callbacks; snapshot contents remain with the widget coordinator. */
export type SceneTrial = 'normal' | 'lineOff' | 'hoverOff' | 'sceneOnly';
export function readSceneTrial(search: string): SceneTrial {
  const q = new URLSearchParams(search);
  if (q.get('mlyPerf') !== '1' || q.getAll('mlyScene').length !== 1 ||
      ['mlyNoHoverLine','mlyTileProbe','mlyNativeProbe','mlyGeoPreview','mlyGeoProbe'].some(k => q.get(k) === '1')) return 'normal';
  const mode = q.get('mlyScene');
  return mode === 'lineOff' || mode === 'hoverOff' || mode === 'sceneOnly' ? mode : 'normal';
}
type FreezeMode = 'normal' | 'nativeOff' | 'hoverOff' | 'mapOnly';
export function readFreezeTrial(search: string): FreezeMode | undefined {
  const q = new URLSearchParams(search);
  if (q.get('mlyPerf') !== '1' || q.getAll('mlyPerf').length !== 1 ||
      q.getAll('mly2D').length !== 1 || q.getAll('mlyScene').some(x => x !== 'normal') ||
      ['mlyNoHoverLine','mlyTileProbe','mlyNativeProbe','mlyGeoPreview','mlyGeoProbe','mlySplitHover'].some(k => q.getAll(k).includes('1')) ||
      q.getAll('mlyPrefetch').some(x => x !== 'disabled')) return;
  const value = q.get('mly2D');
  if (value === 'normal' || value === 'nativeOff' || value === 'hoverOff' || value === 'mapOnly') return value;
}

// Scope visibility to this view and to the lifetime of the coverage binding.
export function hideTrialCoverage(target: object, signal: AbortSignal) {
  const layer = target as { visible?: boolean; destroyed?: boolean; suspended?: boolean };
  const state = () => ({ hidden: layer.visible === false, suspended: layer.suspended === true });
  if (signal.aborted || layer.destroyed || layer.visible !== true) return state;
  try {
    layer.visible = false;
    signal.addEventListener('abort', () => {
      try { if (!layer.destroyed && layer.visible === false) layer.visible = true; }
      catch { /* layer view already disposed */ }
    }, { once: true });
  } catch { /* Read-only SDK versions report hidden=false. */ }
  return state;
}

export interface SequenceDiagnosticsHost {
  freezeMode?: FreezeMode;
  navHighlightEnabled?: () => boolean;
  freezeLayer?(): {hidden: boolean; suspended: boolean} | undefined;
  sceneTrial?: SceneTrial;
  tileWorkerStats?(): Record<string, number | boolean> | undefined;
  retentionStats?(): unknown;
  tileRetention?(): unknown;
  previewQueue?(): PreviewQueue;
  prefetchStats?(): unknown;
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
    ...(typeof data.representativeAuditEnabled === 'boolean'
      ? { representativeAuditEnabled: data.representativeAuditEnabled } : {}),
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
    demand: numbers(data.demand, ['indexStarts', 'indexHits', 'staleWindowsSkipped', 'windows', 'cachedIds', 'joinedIds', 'requestedIds', 'batches']),
    travel: numbers(data.travel, ['viewerUsed', 'graphFallback']),
    sequenceIndex: numbers(data.sequenceIndex, ['builds', 'hits', 'entries', 'bytes', 'active', 'rebuilt', 'joined',
      'completed', 'cancelled', 'failed', 'entryEvictions', 'byteEvictions', 'oversized', 'invalidated',
      'secondChances', 'largeStored', 'largeHits', 'largeResumed', 'packedIds', 'pausedBuilds', 'resumedBuilds', 'expiredBuilds']),
    tileSchedule: numbers(data.tileSchedule, ['active', 'queued', 'peakActive', 'peakQueued', 'promoted', 'joinedActive', 'hoverAdvanced',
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

type NetworkResource = Pick<PerformanceResourceTiming, 'startTime' | 'requestStart' | 'responseStart' | 'responseEnd'>;
type NetworkRow = {
  requestId: number; previousRequestId?: number; bodyReadMs?: number;
  mode: Mode; role: 'prefetch' | 'hover' | 'click' | 'normal'; layer: 'image' | 'representative';
  queueMs: number; activeAtStart: number; prefetchOverlap: boolean; prefetchAtStart: boolean; prefetchBeforeHeaders?: boolean; restartMs?: number; restartRole?: NetworkRow['role'];
  outcome: 'pending' | 'complete' | 'aborted' | 'failed'; attempts: number;
  totalMs?: number; headersMs?: number; status?: number; bodyBytes?: number;
  resource: 'missing' | 'restricted' | 'available' | 'ambiguous';
  preRequestMs?: number; firstByteMs?: number; transferMs?: number;
};
type Mode = '2d' | '3d' | 'unknown';
type PickDetail = { sdk?: Span; representative?: Span; frame?: Span; reason?: string; source?: string };
const frameActions = ['navigationStart', 'navigationEnd', 'coverageBusy', 'coverageReady', 'indexRequest', 'indexBuild', 'indexReady',
  'contextDwell', 'contextIndex', 'contextPage', 'contextIndexed', 'contextRange', 'contextCommit', 'nativeHoverDeferred', 'hoverLayerShown', 'selectedLayerShown',
  'hoverGraphics', 'selectedGraphics', 'routeGraphics', 'nativeAttach', 'nativeRemove', 'nativeHoverCancelled', 'layerOrder', 'layerReorder', 'viewerMove', 'viewerReturn',
  'clickHitTestDone', 'hoverHitTest', 'symbolHitTest', 'viewGoTo'] as const;
type FrameAction = typeof frameActions[number];
type FrameContext = {
  truncated: boolean;
  actions: { action: FrameAction; mode: Mode; before: number; during: number; lastOffsetMs: number; graphics?: number }[];
};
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

// Stable comparison hints, never identifiers for user data. Restrict input to SDK
// paths below a known package root. Omit the host, credentials, query and fragment.
function sdkFingerprint(value: string): string {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16).padStart(8, '0');
}
const sdkModules = ['MapView', 'SceneView', 'Map', 'LayerView', 'GraphicsLayer', 'VectorTileLayer',
  'VectorTileLayerView2D', 'VectorTileLayerView3D', 'FeatureLayer', 'FeatureLayerView2D', 'FeatureLayerView3D',
  'MapView2D', 'TileLayer', 'Collection', 'Accessor', 'reactiveUtils', 'geometryEngine', 'projection', 'Graphic'];
function sdkIdentity(url?: string, name?: string) {
  if (scriptSource(url) !== 'arcgis' || !url) return;
  const path = url.split(/[?#]/, 1)[0].replace(/^https?:\/\/[^/]+/i, '');
  const relative = path.split(/\/(?:@arcgis\/core|esri)\//i).pop()!;
  if (!relative || relative.length > 1024 || !/\.m?js$/i.test(relative)) return;
  const file = relative.split('/').pop()!.replace(/(?:\.min)?\.m?js$/i, '');
  const moduleName = sdkModules.find(m => m === file);
  const scriptKey = sdkFingerprint(relative);
  return { moduleName: moduleName ?? 'other', scriptKey,
    functionKey: name && /^[\w$.]{1,128}$/.test(name) ? sdkFingerprint(scriptKey + ':' + name) : undefined };
}

const sdkCalls = ['clickHitTest', 'scopedHitTest', 'hoverHitTest', 'symbolHitTest', 'viewGoTo',
  'orderLayers', 'attachHighlight', 'removeHighlight', 'addGraphics', 'removeGraphics', 'coverageStyle'] as const;
type SdkCall = typeof sdkCalls[number];
type CallSpan = { action: SdkCall; start: number; end: number; mode: Mode };

/** Created only for mlyPerf=1. All histories and tile identities are bounded. */
class ViewActivity {
  readonly picks = {
    coldPickDeferred: 0, coldPickDiscarded: 0, coldFrameDeferred: 0,
    nativeInitial: 0, nativeFilterChange: 0, nativeNavigation: 0, nativeStationary: 0, nativeVisibility: 0,
    stationaryNoticeSkipped: 0, prefetchCompleted: 0, prefetchFirstHover: 0, prefetchFirstClick: 0,
    representativeSlowHeaders: 0, representativeRetry429: 0, representativeRetryServer: 0, representativeRetryTransport: 0,
    nativeUpdates: 0, nativeSettled: 0, hoverDuringUpdate: 0, tilesDuringUpdate: 0,
    peakActiveDuringUpdate: 0, prefetchDeferred: 0,
    regionalGraceStarted: 0, regionalGraceRecovered: 0,
    clickExtensionStarted: 0, clickExtensionRecovered: 0, clickExtensionMiss: 0,
    scenePointerSkipped: 0, sceneHoverSuppressed: 0, deadlineClick: 0, deadlineHover: 0, deadlinePromoted: 0, deadlinePendingLoad: 0, deadlineScanning: 0, deadlineAfterGrace: 0, deadlinePendingCenter: 0,
    sequenceEarlyBackoff: 0, sequenceMemoryStarted: 0, sequenceMemoryShown: 0,
    sequenceSpeculationDeferred: 0, sequenceSpeculationAvoided: 0,
    hoverSlotReserved: 0, hoverSlotExpired: 0, hoverSlotBusy: 0, hoverSlotHeld: 0,
    frameFirstConfirmed: 0, frameFirstChanged: 0,
    regionalDeadlineWithCandidate: 0, regionalDeadlineMiss: 0,
    regionalWarmFirst: 0, regionalPruned: 0,
    regionalReuseLookup: 0, regionalRetainedReady: 0, regionalMemberHit: 0, regionalMemberEmpty: 0,
    regionalMemberUnavailable: 0, resourceObserved: 0, resourceMissing: 0, resourceRestricted: 0,
    bareRegionalSkipped: 0, fullNotes: 0, fullPlaces: 0, fullRouteGraphics: 0, fullUnresolved: 0, fullMissingLayer: 0,
    sdkFull: 0, sdkScoped: 0, sdkSkipped: 0, sdkFallback: 0,
    notesBoth: 0, notesSharedOnly: 0, notesFieldOnly: 0, notesSharedHidden: 0, notesSharedPresent: 0,
    notesScopeAttempt: 0, notesScopeCompleted: 0, notesScopeUnavailable: 0, notesScopeFallback: 0,
    notesStillFull: 0, notesCouldSkip: 0, notesCouldScope: 0, notesSuperseded: 0,
    notesAtLeast1s: 0, notes250To999: 0, notesUnder250: 0, notesSharedHit: 0, notesFieldHit: 0, notesMiss: 0,
    notesScopedFieldHit: 0, notesFullFieldHit: 0,
    displayedFrame: 0, pointPreview: 0, representativePreview: 0,
    hoverTimeoutRetry: 0, hoverDeferred: 0, hoverDiscarded: 0, hoverPromoted: 0, hoverSettled: 0,
    frameHeld: 0, frameReleasedBeforeSelection: 0,
    replayViewGone: 0, replayInactive: 0, replayRevisionChanged: 0, replayInteracting: 0, replayMoving: 0,
    replayLayerUnavailable: 0, replayHidden: 0, replayOutside: 0, replayLayoutChanged: 0, replayOccluded: 0, replayControl: 0,
    prefetchYieldDemand: 0, prefetchYieldNative: 0, prefetchOtherCancel: 0,
    prefetchScheduled: 0, prefetchBusySkipped: 0, prefetchBusyDeferred: 0, prefetchEmpty: 0,
    prefetchRepresentative: 0, prefetchFailed: 0, prefetchTimerCancelled: 0, prefetchInterrupted: 0,
    prefetchWaitingNative: 0, stationaryDuringHover: 0, stationaryDuringLoad: 0, stationaryOther: 0,
    nativePrefetchStarted: 0, nativePrefetchSkipped: 0, representativeRefetch: 0, representativeRebuild: 0,
    occlusionNoElement: 0, occlusionControl: 0, occlusionEsri: 0, occlusionMedia: 0, occlusionOther: 0,
    representativeLargeStored: 0, representativeLargeHit: 0, sameUrlOverlap: 0, sameUrlEarlier: 0,
    prefetchRedrawProtected: 0, slowPreview: 0,
    artworkHoverHit: 0, artworkHoverPixelsMissing: 0,
    sequenceNoMatch: 0, sequenceIneligible: 0, sequenceTooFar: 0, sequenceUnavailable: 0,
    sequenceUrlEligible: 0, sequenceDecodedEligible: 0, sequenceWarmPriority: 0,
    artworkGeoHit: 0, artworkDetectionHit: 0, artworkBeforeMetadata: 0, artworkFallbackRequestSkipped: 0,
    geoGroundMiss: 0, geoDateLine: 0, geoIneligible: 0, geoMalformedResponse: 0, geoEmptyResponse: 0,
    geoRows: 0, geoInvalidRow: 0, geoOutsideRadius: 0, geoMissingThumbnail: 0, geoProjectionMiss: 0, geoOutsidePixels: 0,
    geoPreviewShown: 0, geoPreviewFailed: 0, geoPreviewInterrupted: 0,
    geoCancelSignal: 0, geoCancelStale: 0, geoCancelStopped: 0,
    geoProbeCancelled: 0, geoProbeCandidate: 0, geoProbeDifferentSequence: 0,
    geoProbeEarlier: 0, geoProbeEmpty: 0, geoProbeError: 0,
    geoProbeLimited: 0, geoProbeNoReference: 0, geoProbeSameSequence: 0,
    geoProbeHasThumbnail: 0, geoProbeThumbnailLead: 0, geoProbeSameRepresentative: 0,
    geoProbeWithin100m: 0, geoProbeWithin250m: 0, geoProbeBeyond250m: 0,
    geoProbeStarted: 0, geoProbeTimeout: 0, nativeMissWithLine: 0,
    nativeMissWithoutLine: 0, nativeProbeEmpty: 0, nativeProbeGround: 0,
    nativeProbeLines: 0, nativeProbeRanked: 0, nativeProbeUnranked: 0,
    nativeRankMatch: 0, nativeRankMismatch: 0,
    nativeProbeAttributes: 0, nativeProbeComparisonStale: 0, nativeProbeEarlier: 0,
    nativeProbeError: 0, nativeProbeFirstMatch: 0, nativeProbeHit: 0,
    nativeProbeImage: 0, nativeProbeMismatch: 0, nativeProbeMiss: 0,
    nativeProbeMultiple: 0, nativeProbeNoReference: 0, nativeProbeOtherMatch: 0,
    nativeProbePair: 0, nativeProbeSequence: 0, nativeProbeStale: 0,
    nativeSnapStarted: 0, nativeSnapStale: 0, nativeSnapSamePixel: 0, nativeSnapComplete: 0,
    snapScopedEmpty: 0, snapScopedOther: 0, snapScopedHit: 0, snapScopedPair: 0, snapScopedMatch: 0,
    snapScopedFirstMatch: 0, snapScopedSequence: 0, snapScopedImage: 0, snapScopedError: 0,
    snapAllEmpty: 0, snapAllOther: 0, snapAllHit: 0, snapAllPair: 0, snapAllMatch: 0,
    snapAllFirstMatch: 0, snapAllSequence: 0, snapAllImage: 0, snapAllError: 0,
    tilePathObserved: 0, tilePathRepeat: 0, tilePathOverlap: 0, tilePathMixedInitiators: 0,
    tilePathTransferReported: 0, tilePathBothTransferred: 0,
    nativeProbeStarted: 0, nativeProbeUnattributed: 0, nativeProbeWaitingMatch: 0,
    sceneWarmBoundary: 0, adaptiveBoundary: 0, adaptiveFrame: 0,
    adaptiveWithin1px: 0, adaptiveWithin3px: 0, adaptiveWithin6px: 0,
    adaptiveWithin100m: 0, adaptiveWithin400m: 0, adaptiveWithin1500m: 0,
    representativeBufferReuse: 0, representativeHit: 0, representativeJoined: 0, representativeMiss: 0,
    representativeEvicted: 0, representativeOversize: 0,
    pointerPrefetch: 0, representativePair: 0, previewLargeFallback: 0, previewPreservedUrl: 0,
    regionalNeighborCached: 0, sequenceDecodedPreview: 0, sequenceEarlyRequest: 0, sequenceEarlyShown: 0, sequenceEarlyStopped: 0, sequenceEarlyPromoted: 0, sequenceEarlyFailed: 0, fallbackCached: 0, fallbackNearby: 0, fallbackRequested: 0,
    hoverReplayQueued: 0, hoverReplayBlocked: 0, hoverReplayDispatched: 0, hoverReplayCancelled: 0,
    avoidedMissingAsset: 0, avoidedRepeatedFailure: 0, sdkFailureRemembered: 0,
    missingPreviewOpened: 0, missingPreviewTargetAbsent: 0, missingPreview404: 0,
    previewMissingUrl: 0, previewNoFrame: 0, previewDetailsFailed: 0, previewNearbyFailed: 0,
    previewRateLimited: 0, previewTimedOut: 0, previewPendingMetadata: 0,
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
  readonly recovery = {
    sdkProbeTimeout: 0, sdkTargetAbsent: 0, sdkNullPipeDetected: 0, sdkRecoveryAttempted: 0, sdkRecoverySucceeded: 0,
    sdkRecoveryFailed: 0, sdkRecoveryCancelled: 0, sdkRecoveryAlreadyOpen: 0,
  };
  readonly openings = {
    started: 0, pending: 0, completed: 0, hiddenAtStart: 0, hidden: 0, superseded: 0,
    teardown: 0, viewChanged: 0, viewerReplaced: 0, unavailable: 0, rateLimited: 0, failed: 0, cancelled: 0,
    newViewer: 0, existingViewer: 0, moveTo: 0, getImage: 0, confirmedImage: 0,
  };
  readonly counters: Record<string, number> = {};
  snapshot() {
    return { recovery: { ...this.recovery }, sdkErrors: { ...this.sdkErrors }, openings: { ...this.openings }, openingFailures: { ...this.failures },
      pickCounts: { ...this.picks }, previewReuse: { ...this.reuse }, counters: { ...this.counters } };
  }
}

function timingReport(samples: Map<string, number[]>) {
  return Object.fromEntries(Array.from(samples, ([key, values]) => [key, distribution(values)]));
}

type ProbePixel = { x: number; y: number };
export type TileOwner = 'selectedHighlight' | 'hoverHighlight' | 'coverageAnalysis' | 'directionAnchor' |
  'nearbyFrame' | 'prefetch' | 'pointPick' | 'pointFallback' | 'regionalPick' | 'nativeAnchor' |
  'nearbyPreview' | 'cachedPreview' | 'other';

function tileCounts() {
  return { requests: 0, cached: 0, joined: 0, starts: 0, completed: 0, bytes: 0,
    aborted: 0, failed: 0, startedMoving: 0, abortedMoving: 0, abortedAcrossNavigation: 0,
    completedAcrossNavigation: 0, repeatStarts: 0, afterAbort: 0, afterAbortWithin5s: 0,
    repeatBytes: 0, completedMs: 0, abortedMs: 0,
    maxBodyBytes: 0, over8MiB: 0, over8MiBBytes: 0, cachedOver8MiB: 0,
    refetched: 0, refetchedBytes: 0, refetchedWithin5s: 0, refetchedWithin30s: 0,
    refetchedOver8MiBBytes: 0, refetchedOtherOwner: 0, abortedUnder250ms: 0, abortedAfter1s: 0 };
}
function indexCounts() {
  return { requests: 0, hits: 0, builds: 0, ready: 0, cancelled: 0, failed: 0,
    readyAcrossNavigation: 0, buildWaitMs: 0 };
}

// Per-session aggregates. Keys stay private and exclude credentials and imagery IDs.
class TileOwnership {
  // Bounded metadata only. Never retain buffers, credentials or locations in the report.
  private completedKeys = new Map<string, { at: number; owner: TileOwner }>();
  private completionEvictions = 0;
  private keyEpoch = 0;
  private rows = new Map<string, ReturnType<typeof tileCounts>>();
  private indexes = new Map<TileOwner, ReturnType<typeof indexCounts>>();
  private history = new Map<string, { abortedAt?: number }>();
  private navigation = 0;
  private moving = false;
  private dropped = 0;
  private orderChecks = 0;
  private orderChanges = 0;
  private reorderCalls = 0;
  private moved = false;
  action(action: FrameAction) {
    if (action === 'navigationStart') { this.navigation++; this.moving = true; }
    if (action === 'navigationEnd') this.moving = false;
    if (action === 'layerOrder') { this.orderChecks++; this.moved = false; }
    if (action === 'layerReorder') {
      this.reorderCalls++;
      if (!this.moved) this.orderChanges++;
      this.moved = true;
    }
  }
  private row(owner: TileOwner, key: string) {
    const name = owner + (key.startsWith('14/') ? '.image' : '.regional');
    let row = this.rows.get(name);
    if (!row) this.rows.set(name, row = tileCounts());
    return row;
  }
  demand(owner: TileOwner, key: string, cached: boolean, cachedBytes = 0) {
    const row = this.row(owner, key);
    row.requests++;
    if (cached) row.cached++;
    if (cached && cachedBytes > 8388608) row.cachedOver8MiB++;
  }
  join(owner: TileOwner, key: string) { this.row(owner, key).joined++; }
  clearKeys() { this.history.clear(); this.completedKeys.clear(); this.keyEpoch++; }
  // The creator owns the producer even when another subscriber takes over.
  watch(owner: TileOwner, key: string, signal: AbortSignal, work: Promise<ArrayBuffer>) {
    const row = this.row(owner, key), start = performance.now(), epoch = this.navigation;
    const previous = this.history.get(key);
    const priorBody = this.completedKeys.get(key), keyEpoch = this.keyEpoch;
    const record: { abortedAt?: number } = {};
    row.starts++;
    if (this.moving) row.startedMoving++;
    if (previous) {
      row.repeatStarts++;
      if (previous.abortedAt != null) {
        row.afterAbort++;
        if (start - previous.abortedAt <= 5000) row.afterAbortWithin5s++;
      }
      this.history.delete(key);
    }
    if (this.history.size >= 512) {
      this.history.delete(this.history.keys().next().value!);
      this.dropped++;
    }
    this.history.set(key, record);
    const abort = () => {
      if (record.abortedAt != null) return;
      record.abortedAt = performance.now();
      row.aborted++;
      row.abortedMs += Math.round(record.abortedAt - start);
      if (record.abortedAt - start < 250) row.abortedUnder250ms++;
      if (record.abortedAt - start >= 1000) row.abortedAfter1s++;
      if (this.moving) row.abortedMoving++;
      if (this.navigation !== epoch) row.abortedAcrossNavigation++;
    };
    if (signal.aborted) abort();
    else signal.addEventListener('abort', abort, { once: true });
    void work.then(bytes => {
      signal.removeEventListener('abort', abort);
      if (record.abortedAt != null) return;
      row.completed++;
      row.bytes += bytes.byteLength;
      const size = bytes.byteLength;
      row.maxBodyBytes = Math.max(row.maxBodyBytes, size);
      if (size > 8388608) { row.over8MiB++; row.over8MiBBytes += size; }
      if (size && priorBody) {
        row.refetched++;
        row.refetchedBytes += size;
        if (size > 8388608) row.refetchedOver8MiBBytes += size;
        if (priorBody.owner !== owner) row.refetchedOtherOwner++;
        if (start - priorBody.at <= 5000) row.refetchedWithin5s++;
        if (start - priorBody.at <= 30000) row.refetchedWithin30s++;
      }
      if (size && this.keyEpoch === keyEpoch) {
        this.completedKeys.delete(key);
        if (this.completedKeys.size >= 512) {
          this.completedKeys.delete(this.completedKeys.keys().next().value!);
          this.completionEvictions++;
        }
        this.completedKeys.set(key, { at: performance.now(), owner });
      }
      if (previous) row.repeatBytes += bytes.byteLength;
      row.completedMs += Math.round(performance.now() - start);
      if (this.navigation !== epoch) row.completedAcrossNavigation++;
    }, error => {
      signal.removeEventListener('abort', abort);
      if (signal.aborted || error?.name === 'AbortError') abort();
      else row.failed++;
    });
  }
  index(owner: TileOwner, built: boolean, hit: boolean, signal: AbortSignal, work: Promise<unknown>) {
    const row = this.indexes.get(owner) ?? indexCounts();
    this.indexes.set(owner, row);
    row.requests++;
    if (hit) row.hits++;
    if (!built) return;
    row.builds++;
    const epoch = this.navigation, start = performance.now();
    void work.then(() => {
      row.ready++;
      row.buildWaitMs += Math.round(performance.now() - start);
      if (epoch !== this.navigation) row.readyAcrossNavigation++;
    }, error => {
      if (signal.aborted || error?.name === 'AbortError') row.cancelled++;
      else row.failed++;
    });
  }
  snapshot() {
    return { version: 1, navigationStarts: this.navigation, historyEvictions: this.dropped,
      bodyAuditVersion: 1, completionEvictions: this.completionEvictions,
      layerOrder: { checks: this.orderChecks, changed: this.orderChanges, calls: this.reorderCalls },
      tiles: Object.fromEntries([...this.rows].map(([name,row]) => [name, { ...row }])),
      indexes: Object.fromEntries([...this.indexes].map(([name,row]) => [name, { ...row }])) };
  }
}

/** A graphic addition is an SDK submission, not a GPU presentation timestamp. */
class HoverStages {
  private active?: { start: number; signal: AbortSignal; first?: number; work?: number; batches: number };
  private samples: { firstAddMs: number | null; workMs: number; frameWaitMs: number; totalMs: number; batches: number }[] = [];
  private completed = 0;

  begin(start: number, signal: AbortSignal) {
    const run: NonNullable<HoverStages['active']> = { start, signal, batches: 0 };
    this.active = run;
    return {
      ready: () => {
        if (this.active === run && !signal.aborted) run.work = performance.now();
      },
      finish: () => {
        if (this.active !== run || signal.aborted || run.work === undefined) return;
        this.active = undefined;
        const now = performance.now();
        this.completed++;
        if (this.samples.length >= 128) this.samples.shift();
        this.samples.push({ firstAddMs: run.first === undefined ? null : rounded(run.first - start),
          workMs: rounded(run.work - start), frameWaitMs: rounded(now - run.work),
          totalMs: rounded(now - start), batches: run.batches });
      }
    };
  }

  added() {
    const run = this.active;
    if (!run || run.signal.aborted || run.work !== undefined) return;
    if (!run.batches++) run.first = performance.now();
  }

  snapshot() { return { version: 1, completed: this.completed, samples: this.samples.map(s => ({ ...s })) }; }
}

type PreviewQueue = { active: number; queued: number; limit: number; opening: boolean; held: boolean };
type ArtworkSource = 'metadata' | 'nearby' | 'signs' | 'objects' | 'detection' | 'geo' | 'hover' | 'priorHover';
class DeliverySample {
  readonly artwork: Partial<Record<ArtworkSource, 'url' | 'decoded'>> = {};
  readonly events: Record<string, number> = {};
  image?: { status: string; resourceMs?: number; afterResponseMs?: number; firstByteMs?: number; transferMs?: number };
  event(name: 'fallbackRequested' | 'fallbackShown' | 'fallbackPromoted' | 'fallbackStopped' |
    'fallbackHeld' | 'fallbackReplaced' | 'thumbnailSourceSet' | 'thumbnailRestored' | 'thumbnailLiveReuse' | 'thumbnailError' |
    'blocked' | 'checked', elapsed: number) {
    this.events[name] ??= rounded(elapsed);
  }
  // Called after settlement. Never keep a URL, a PerformanceEntry or an image.
  loaded(url: string, assigned: number, shown: number) {
    if (this.image) return;
    try {
      const entries = performance.getEntriesByName(url, 'resource').filter(e =>
        e.startTime >= assigned - 1 && e.startTime <= shown &&
        (e as PerformanceResourceTiming).initiatorType === 'img') as PerformanceResourceTiming[];
      if (entries.length !== 1) {
        this.image = { status: entries.length ? 'ambiguous' : 'missing' };
        return;
      }
      const e = entries[0];
      if (!(e.responseEnd >= e.startTime && e.responseEnd <= shown + 1)) {
        this.image = { status: 'incomplete' }; return;
      }
      const detail = e.requestStart > 0 && e.responseStart >= e.requestStart && e.responseEnd >= e.responseStart;
      this.image = {
        status: detail ? 'available' : 'restricted',
        resourceMs: rounded(e.responseEnd - e.startTime),
        afterResponseMs: rounded(Math.max(0, shown - e.responseEnd)),
        firstByteMs: detail ? rounded(e.responseStart - e.requestStart) : undefined,
        transferMs: detail ? rounded(e.responseEnd - e.responseStart) : undefined
      };
    } catch { this.image = { status: 'unsupported' }; }
  }
}

class PreviewAudit {
  private serial = 0;
  private readonly pending = new Map<number, DeliverySample>();
  private regionalInterrupted: object[] = [];
  private interruptedCount = 0;
  constructor(readonly delivery = false, private waits?: RegionalWaits) {}
  open(mark: (phase: string, value?: string) => void) {
    if (!this.delivery) return;
    const sample = new DeliverySample();
    this.pending.set(++this.serial, sample);
    if (this.pending.size > 128) this.pending.delete(this.pending.keys().next().value!);
    mark('deliverySerial', String(this.serial));
    return sample;
  }
  private shown: object[] = [];
  private interrupted: object[] = [];
  private counts = { shown: 0, interrupted: 0 };
  private nearby = {
    hover: { started: 0, completed: 0, aborted: 0, failed: 0 },
    click: { started: 0, completed: 0, aborted: 0, failed: 0 }
  };
  // Count physical producers by initial priority. A later promotion does not start a new one.
  watch(click: boolean, signal: AbortSignal, task: Promise<ArrayBuffer>) {
    const row = click ? this.nearby.click : this.nearby.hover;
    row.started++;
    void task.then(() => {
      if (signal.aborted) row.aborted++; else row.completed++;
    }, error => {
      if (signal.aborted || error?.name === 'AbortError') row.aborted++; else row.failed++;
    });
  }
  record(mode: Mode, shown: boolean, elapsed: number, stages: Record<string, number>, queue?: PreviewQueue) {
    const path = stages.previewPoint != null ? 'point' : stages.previewLocal != null ? 'local' :
      stages.previewRegional != null ? 'regional' : 'other';
    const times: Record<string, number> = {};
    for (const key of ['planned','dwellFired','dwellBypass','resolveStart','identityReady','metadataQueue',
        'metadataJoin','metadataSlot','metadataRequest','metadataHeaders','metadataReady','thumbnailStart',
        'imageSource','noFrame','frameError','metadataError','imageError']) {
      if (Number.isFinite(stages[key])) times[key] = rounded(stages[key]);
    }
    this.counts[shown ? 'shown' : 'interrupted']++;
    const delivery = this.pending.get(stages.deliverySerial);
    if (delivery) this.pending.delete(stages.deliverySerial);
    const sample = { mode, path, elapsedMs: rounded(elapsed), times, queue, link: stages.regionalLink,
      delivery: delivery && { artwork: { ...delivery.artwork }, events: { ...delivery.events }, image: delivery.image },
      winner: delivery && this.waits?.winner(stages.regionalLink) };
    keep(shown ? this.shown : this.interrupted, sample, 128);
    if (this.delivery && !shown && path === 'regional') {
      this.interruptedCount++;
      keep(this.regionalInterrupted, sample, 128);
    }
  }
  snapshot() {
    return {version: 1, ...this.counts, nearby: {hover: {...this.nearby.hover}, click: {...this.nearby.click}},
      shownSamples: this.shown.slice(), interruptedSamples: this.interrupted.slice(),
      deliveryVersion: this.delivery ? 1 : undefined,
      regionalInterrupted: this.delivery ? this.interruptedCount : undefined,
      regionalInterruptedSamples: this.delivery ? this.regionalInterrupted.slice() : undefined};
  }
}

class RegionalWaits {
  constructor(private delivery = false) {}
  private winners = new Map<number, object>();
  winner(link: number) { return this.winners.get(link); }
  private links = new WeakMap<object, number>();
  private serial = 0;
  private count = 0;
  private rows: object[] = [];
  link(location: object) {
    let id = this.links.get(location);
    if (id === undefined) this.links.set(location, id = ++this.serial);
    return id;
  }
  begin(location: object, hover: boolean, zoom: number) {
    const link = this.link(location);
    return (sample: import('../coverage/nearbySequenceFrame').RegionalWait) => {
      this.count++;
      keep(this.rows, { link, hover, zoom, ...sample }, 256);
      if (this.delivery) {
        this.winners.delete(link);
        const tile = sample.winningTile == null ? undefined : sample.tiles[sample.winningTile];
        if (sample.outcome === 'hit' && tile) {
          this.winners.set(link, { zoom, elapsedMs: sample.elapsedMs, deadline: sample.deadline, ...tile });
          if (this.winners.size > 256) this.winners.delete(this.winners.keys().next().value!);
        }
      }
    };
  }
  snapshot() { return { version: 1, count: this.count, samples: this.rows.slice() }; }
}

class ExplorationTrace {
  private readonly delivery = typeof window !== 'undefined' &&
    new URLSearchParams(window.location?.search ?? '').get('mlyDelivery') === '1';
  readonly regionalWaits = typeof window !== 'undefined' &&
    new URLSearchParams(window.location?.search ?? '').get('mlyRegionalWaits') === '1' ? new RegionalWaits(this.delivery) : undefined;
  readonly previewAudit = typeof window !== 'undefined' &&
    new URLSearchParams(window.location?.search ?? '').get('mlyPreviewStages') === '1' ? new PreviewAudit(this.delivery, this.regionalWaits) : undefined;
  readonly hoverStages = typeof window !== 'undefined' &&
    new URLSearchParams(window.location?.search ?? '').get('mlyHoverStages') === '1' ? new HoverStages() : undefined;
  readonly ownership = typeof window !== 'undefined' &&
    new URLSearchParams(window.location?.search ?? '').get('mlyOwners') === '1' ? new TileOwnership() : undefined;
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
  private readonly tileHistory = new Map<string, { id: number; mode: Mode; fetches: number; builds: number }>();
  private nextTile = 0;
  readonly tileEvent = (key: string, event: 'fetches' | 'builds') => {
    if (this.stopped) return;
    const mode = this.mode(), identity = mode + ':' + key;
    const item = this.tileHistory.get(identity) ?? { id: ++this.nextTile, mode, fetches: 0, builds: 0 };
    if (++item[event] > 1) this.reportPick(event === 'fetches' ? 'representativeRefetch' : 'representativeRebuild');
    this.tileHistory.delete(identity);
    this.tileHistory.set(identity, item);
    if (this.tileHistory.size > 128) this.tileHistory.delete(this.tileHistory.keys().next().value!);
  };
  private readonly representativeSizes: { mode: Mode; sourceBytes: number; indexBytes: number; estimatedBytes: number; retainedBytes: number }[] = [];
  readonly measureRepresentative = (sourceBytes: number, indexBytes: number, estimatedBytes: number, retainedBytes: number) => {
    if (!this.stopped) keep(this.representativeSizes, { mode: this.mode(), sourceBytes, indexBytes, estimatedBytes, retainedBytes }, 32);
  };
  // Diagnostic only. One native request at a time, even if the pointer moves.
  private geoFlight?: AbortController;
  private geoNext = 0;
  private geoRemaining = 5;
  get geoProbeEnabled() { return this.geoEnabled; }
  readonly hoverSlot = typeof window !== 'undefined' &&
    new URLSearchParams(window.location?.search ?? '').get('mlyHoverSlot') === '1';
  readonly sequenceFirst = typeof window !== 'undefined' &&
    new URLSearchParams(window.location?.search ?? '').get('mlySequenceFirst') === '1';
  readonly geoPreviewEnabled = typeof window !== 'undefined' &&
    new URLSearchParams(window.location?.search ?? '').get('mlyGeoPreview') === '1';
  private readonly geoEnabled = this.geoPreviewEnabled || typeof window !== 'undefined' &&
    new URLSearchParams(window.location?.search ?? '').get('mlyGeoProbe') === '1';

  // Sample only slow hovers. Never update selection, caches or preview ownership.
  readonly probeGeo = async (signal: AbortSignal, current: () => boolean,
      pick: Promise<{ attributes: any } | null>, lookup: (signal: AbortSignal) => Promise<{ sequence: string; image: string; hasThumbnail: boolean; metres: number } | undefined>) => {
    const start = performance.now();
    if (!this.geoEnabled || this.stopped || this.geoFlight || !this.geoRemaining ||
        start < this.geoNext || signal.aborted || !current()) return;
    const mode = this.mode(), count = this.group(mode).activity.reportPick;
    const controller = this.geoFlight = new AbortController();
    const abort = () => controller.abort();
    signal.addEventListener('abort', abort, { once: true });
    const reference = pick.then(g => ({ sequence: g?.attributes?.sequence_id, image: g?.attributes?.image_id, ms: performance.now() - start }), () => null);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const interrupted = () => {
      if (controller.signal.aborted && !signal.aborted && !this.stopped) { count('geoProbeTimeout'); return; }
      count('geoProbeCancelled');
      count(this.stopped ? 'geoCancelStopped' : signal.aborted ? 'geoCancelSignal' : 'geoCancelStale');
    };
    let sent = false;
    try {
      const ready = new Promise<boolean>(resolve => {
        timer = setTimeout(() => resolve(true), 350);
        controller.signal.addEventListener('abort', () => resolve(false), { once: true });
      });
      if (!await Promise.race([ready, reference.then(() => false)]) || !current() || controller.signal.aborted) return;
      const requested = performance.now();
      this.geoNext = requested + 10000;
      this.geoRemaining--;
      sent = true;
      count('geoProbeStarted');
      timer = setTimeout(abort, 3500);
      const candidate = await lookup(controller.signal);
      clearTimeout(timer);
      if (!current() || controller.signal.aborted) { interrupted(); return; }
      const elapsed = performance.now() - start;
      this.recordTiming('geoProbeLookup', start + elapsed - requested, mode);
      if (!candidate) { count('geoProbeEmpty'); return; }
      const { sequence, image, metres, hasThumbnail } = candidate;
      count(metres <= 100 ? 'geoProbeWithin100m' : metres <= 250 ? 'geoProbeWithin250m' : 'geoProbeBeyond250m');
      if (hasThumbnail) count('geoProbeHasThumbnail');
      count('geoProbeCandidate');
      const result = await reference;
      if (!current() || controller.signal.aborted || !result?.sequence) { count('geoProbeNoReference'); return; }
      if (String(result.sequence) !== sequence) { count('geoProbeDifferentSequence'); return; }
      count('geoProbeSameSequence');
      if (String(result.image) === image) count('geoProbeSameRepresentative');
      if (result.ms > elapsed) {
        count('geoProbeEarlier');
        if (hasThumbnail) count('geoProbeThumbnailLead');
        this.recordTiming('geoProbeLead', result.ms - elapsed, mode);
      }
    } catch (error) {
      if ((error as any)?.status === 429) { this.geoRemaining = 0; count('geoProbeLimited'); }
      else if (sent && (controller.signal.aborted || !current())) interrupted();
      else if (sent) count('geoProbeError');
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
      this.geoFlight = undefined;
    }
  };

  private readonly compareNative = typeof window !== 'undefined' &&
    new URLSearchParams(window.location?.search ?? '').get('mlyNativeProbe') === '1';
  get nativeProbeEnabled() { return this.compareNative; }
  private readonly tileProbe = this.compareNative || (typeof window !== 'undefined' &&
    new URLSearchParams(window.location?.search ?? '').get('mlyTileProbe') === '1');
  readonly isolateSceneHover = this.tileProbe && !this.compareNative && !this.geoEnabled &&
    new URLSearchParams(window.location?.search ?? '').get('mlyNoHoverLine') === '1';
  private snapping = false;
  private nextSnap = 0;
  private async compareSnap(layer: object, attrs: any, screen: ProbePixel, valid: () => boolean,
      test: (point: ProbePixel, scoped: boolean) => Promise<{ results: readonly any[] }>) {
    // Conditional follow-up after a scoped miss. Measures capability, never a production pick.
    const point = { x: attrs.turbo_screen_x, y: attrs.turbo_screen_y };
    const distance = Math.hypot(point.x - screen.x, point.y - screen.y);
    const now = performance.now();
    const activity = this.group('3d').activity, count = activity.reportPick;
    if (this.snapping || now < this.nextSnap || activity.picks.nativeSnapStarted >= 12 ||
        !Number.isFinite(distance) || distance > 8.01 || !valid()) return;
    this.snapping = true;
    this.nextSnap = now + 1500;
    count('nativeSnapStarted');
    if (distance < 0.5) count('nativeSnapSamePixel');
    const id = (value: unknown) => typeof value === 'string' ? value.trim() :
      Number.isSafeInteger(value) ? String(value) : '';
    try {
      for (const scoped of [true, false]) {
        const prefix = scoped ? 'snapScoped' : 'snapAll';
        const start = performance.now();
        try {
          const response = await test(point, scoped);
          if (!valid()) { count('nativeSnapStale'); return; }
          this.recordTiming(prefix + 'HitTest', performance.now() - start, '3d');
          const hits = response.results.filter(hit => hit.type !== 'ground' && hit.graphic &&
            (hit.layer === layer || hit.graphic.layer === layer));
          if (!hits.length) { count(prefix + (response.results.length ? 'Other' : 'Empty')); continue; }
          count(prefix + 'Hit');
          const rows = hits.map(hit => hit.graphic.attributes ?? {}).map(a =>
            ({ sequence: id(a.sequence_id) || id(a.id), image: id(a.image_id) }));
          if (rows.some(a => a.sequence)) count(prefix + 'Sequence');
          if (rows.some(a => a.image)) count(prefix + 'Image');
          if (!rows.some(a => a.sequence && a.image)) continue;
          count(prefix + 'Pair');
          const match = rows.findIndex(a => a.sequence && a.image &&
            a.sequence === id(attrs.sequence_id) && a.image === id(attrs.image_id));
          if (match >= 0) count(prefix + 'Match');
          if (match === 0) count(prefix + 'FirstMatch');
        } catch {
          if (!valid()) { count('nativeSnapStale'); return; }
          count(prefix + 'Error');
        }
      }
      count('nativeSnapComplete');
    } finally { this.snapping = false; }
  }

  private probing = false;
  private nextProbe = 0;
  readonly probeCoverage = async (layer: object, zoom: number, current: () => boolean,
      hitTest: () => Promise<{ results: readonly any[] }>,
      pick: Promise<{ attributes: any } | null>, source: (graphic: object) => string | undefined,
      screen?: ProbePixel, project?: (geometry: any, vertex: number[]) => ProbePixel | null,
      snapTest?: (point: ProbePixel, scoped: boolean) => Promise<{ results: readonly any[] }>) => {
    const start = performance.now();
    if (this.stopped || this.probing || start < this.nextProbe || !(zoom >= 6 && zoom < 14) || !current()) return;
    const mode = this.mode(), activity = this.group(mode).activity;
    const count = activity.reportPick;
    if (activity.picks.nativeProbeStarted >= 60) return;
    this.nextProbe = start + 600;
    this.probing = true;
    count('nativeProbeStarted');
    const valid = () => !this.stopped && current() && this.mode() === mode;
    const reference = pick.then(graphic => ({ graphic, ms: performance.now() - start }), () => null);
    try {
      const response = await hitTest();
      if (!valid()) { count('nativeProbeStale'); return; }
      const ms = performance.now() - start;
      this.recordTiming('nativeCoverageHitTest', ms, mode);
      const hits = response.results.filter(hit => hit.type !== 'ground' && hit.graphic &&
        (hit.layer === layer || hit.graphic.layer === layer));
      if (!hits.length) {
        if (response.results.some(hit => hit.type === 'ground')) count('nativeProbeGround');
        if (!response.results.length) count('nativeProbeEmpty');
        void reference.then(result => {
          if (!valid()) return;
          if (result?.graphic?.attributes?.sequence_id) {
            count('nativeMissWithLine');
            if (this.compareNative && mode === '3d' && zoom < 10 && screen && snapTest)
              void this.compareSnap(layer, result.graphic.attributes, screen, valid, snapTest).catch(() => {});
          }
          else if (result) count('nativeMissWithoutLine');
        });
        count(response.results.some(hit => hit.type !== 'ground' && hit.graphic && !hit.layer && !hit.graphic.layer)
          ? 'nativeProbeUnattributed' : 'nativeProbeMiss');
        return;
      }
      count('nativeProbeHit');
      if (hits.length > 1) count('nativeProbeMultiple');
      // No IDs, attributes, screen positions or SDK objects enter the report.
      const id = (v: unknown) => typeof v === 'string' ? v.trim() : Number.isSafeInteger(v) ? String(v) : '';
      const rows = hits.map(hit => hit.graphic.attributes ?? {});
      if (rows.some(a => Object.keys(a).length)) count('nativeProbeAttributes');
      const candidates = rows.map(a => ({ sequence: id(a.sequence_id) || id(a.id), image: id(a.image_id) }));
      if (candidates.some(a => a.sequence)) count('nativeProbeSequence');
      if (candidates.some(a => a.image)) count('nativeProbeImage');
      if (!candidates.some(a => a.sequence && a.image)) return;
      count('nativeProbePair');
      // Only rank complete geometry. Clipping the candidate list would bias the comparison.
      const paths = hits.map(hit => hit.graphic.geometry?.paths);
      const rankStart = performance.now();
      let winner = -1, nearest = Infinity, tied = false;
      if (paths.some(Array.isArray)) count('nativeProbeLines');
      if (screen && project && hits.length <= 24 && paths.every(Array.isArray)) {
        let remaining = 512, complete = true;
        outer: for (let i = 0; i < hits.length; i++) {
          let distance = Infinity;
          for (const path of paths[i]) {
            if (!Array.isArray(path) || path.length < 2 || path.length > remaining) { complete = false; break outer; }
            remaining -= path.length;
            let a: ProbePixel | null = null;
            for (const vertex of path) {
              if (performance.now() - rankStart > 4) { complete = false; break outer; }
              const b = project(hits[i].graphic.geometry, vertex);
              if (!b || !Number.isFinite(b.x) || !Number.isFinite(b.y)) { complete = false; break outer; }
              if (a) {
                const dx = b.x - a.x, dy = b.y - a.y;
                const t = Math.max(0, Math.min(1, ((screen.x-a.x)*dx + (screen.y-a.y)*dy) / (dx*dx+dy*dy || 1)));
                distance = Math.min(distance, Math.hypot(screen.x-a.x-t*dx, screen.y-a.y-t*dy));
              }
              a = b;
            }
          }
          if (!Number.isFinite(distance)) { complete = false; break; }
          if (distance < nearest - 0.01) { nearest = distance; winner = i; tied = false; }
          else if (Math.abs(distance - nearest) <= 0.01 && (candidates[i].sequence !== candidates[winner].sequence ||
            candidates[i].image !== candidates[winner].image)) tied = true;
        }
        if (!complete || tied || nearest > 8) winner = -1;
      }
      count(winner < 0 ? 'nativeProbeUnranked' : 'nativeProbeRanked');
      this.recordTiming('nativeProbeRanking', performance.now() - rankStart, mode);

      const result = await reference;
      if (!valid()) { count('nativeProbeComparisonStale'); return; }
      const attrs = result?.graphic?.attributes;
      if (!result?.graphic || !id(attrs?.sequence_id) || !id(attrs?.image_id)) {
        count('nativeProbeNoReference'); return;
      }
      if (winner >= 0) count(candidates[winner].sequence === id(attrs.sequence_id) &&
        candidates[winner].image === id(attrs.image_id) ? 'nativeRankMatch' : 'nativeRankMismatch');
      const index = candidates.findIndex(a => a.sequence === id(attrs.sequence_id) && a.image === id(attrs.image_id));
      if (index < 0) { count('nativeProbeMismatch'); return; }
      count(index === 0 ? 'nativeProbeFirstMatch' : 'nativeProbeOtherMatch');
      const kind = source(result.graphic);
      if (kind === 'cold' || kind === 'joined') {
        count('nativeProbeWaitingMatch');
        this.recordTiming('nativeMatchedPickerWait', result.ms, mode);
        if (result.ms > ms) {
          count('nativeProbeEarlier');
          this.recordTiming('nativeMatchedLead', result.ms - ms, mode);
        }
      }
    } catch {
      if (!this.stopped) count(current() ? 'nativeProbeError' : 'nativeProbeStale');
    } finally {
      this.probing = false;
    }
  };
  readonly pointerTiming = (stage: 'pick' | 'exact' | 'sequence' | 'adaptive', zoom: number, elapsed: number, source?: 'warm' | 'joined' | 'cold') => {
    const band = zoom < 6 ? '0-5' : zoom < 10 ? '6-9' : zoom < 14 ? '10-13' : '14+';
    this.recordTiming('pointer-' + stage + '-z' + band, elapsed, this.mode());
    if (source) this.recordTiming('pointer-' + stage + '-' + source + '-z' + band, elapsed, this.mode());
  };
  readonly reportTileTiming = (stage: 'frameFirstCandidate' | 'frameConfirmWait' | 'frameHoverDelay' | 'artworkMetadataLead' | 'geoPreviewReady' | 'geoPreviewLead' | 'clickExtensionWait' | 'frameAgeAtPromotion' | 'frameBudgetAtPromotion' | 'frameRemainingWait' | 'pointerFirstWarm' | 'pointerFirstCold' | 'pointerFirstJoined' | 'pointerFirstDecoded' | 'pointerFirstNotDecoded' | 'representativeQueueWait' | 'pointerFirstThumbnail' | 'pointerPendingFrame' | 'pointerMarkerFrame' | 'hoverFeedbackFrame' | 'hoverLayerDispatch' | 'hoverLayerReadyWait' | 'sequenceDecodeSync' | 'representativeHoverWait' | 'representativeJoinWait' | 'regionalSpatialScan' | 'regionalCandidateSelection' | 'regionalCachedWait' | 'regionalNewWait' | 'regionalSharedWait' | 'nativeVisibleUpdate' | 'promotedTileWait' | 'nativeAttach' | 'nativeUpdate' | 'joinedFrameWait' | 'cachedFrameWait' | 'newFrameWait' | 'tilePreRequest' | 'tileConnect' | 'tileFirstByte' | 'tileTransfer' | 'sdkFull' | 'sdkFallback' | 'sdkScoped' | 'sdkSkipped' | 'clickFrameWait' | 'clickSharedTileWait' | 'clickNewTileWait' | 'representativeIndexBuild' | 'representativeDecode' | 'representativeTileLoad' | 'representativeClickWait' | 'viewerConstruction' | 'viewerEventBinding' | 'regionalDecode' | 'regionalClickLoad' | 'regionalTileLoad' | 'regionalTileScan' | 'pointTileLoad' | 'pointIndexBuild' | 'pointClickWait' | 'pointHoverWait', elapsed: number) => {
    this.recordTiming(stage, elapsed, this.mode());
    if (stage === 'representativeDecode' || stage === 'representativeIndexBuild') {
      const end = performance.now();
      keep(this.representativeWork, { start: end - elapsed, end, mode: this.mode(), kind: stage }, 512);
    }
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
  readonly densityEnabled = typeof window !== 'undefined' &&
    new URLSearchParams(window.location?.search ?? '').get('mlyDensity') === '1';
  private earlyFrames: Record<string, unknown>[] = [];
  readonly reportEarlyFrame = (sample: Record<string, unknown>) => {
    if (!this.stopped) keep(this.earlyFrames, sample, 256);
  };
  private densityRows: Record<string, unknown>[] = [];
  private densityByGraphic = new WeakMap<object, Record<string, unknown>>();
  readonly frameForDensity = (graphic: object) => {
    const row = this.densityByGraphic.get(graphic);
    if (!row) return;
    const start = performance.now();
    return () => { row.frameLookupMs = rounded(performance.now() - start); };
  };
  // Shadow only. IDs and screen points stay local to this lookup and never enter the report.
  readonly beginDensity = (zoom: number, hover: boolean, radius: number, tiles: number) => {
    const started = performance.now();
    const row = { mode: this.mode(), zoom, hover, radius, tiles, loaded: 0, bytes: 0,
      candidates: 0, eligible: 0, inRadius: 0, vertices: 0, projections: 0, projectionMs: 0, tileWaitMs: 0, yieldMs: 0 };
    type Point = { x: number; y: number };
    type Match = { seq: string; id: string; point: Point; px: number; at: number; wait: number; yields: number };
    let first: Match | undefined, tight: Match | undefined;
    return { row,
      candidate: (seq: string, id: string, point: Point, squared: number) => {
        if (!seq || !Number.isFinite(squared) || squared > radius * radius || tight || (first && squared > 4)) return;
        const hit = { seq, id, point: { x: point.x, y: point.y }, px: Math.sqrt(squared),
          at: performance.now(), wait: row.tileWaitMs, yields: row.yieldMs };
        first ??= hit;
        if (squared <= 4) tight = hit;
      },
      finish: (rank: number, best: number, chosen: { sequence?: string; id: string; pixel: Point } | null,
          metres: (point: Point) => number | undefined) => {
        if (this.stopped) return;
        const end = performance.now();
        const compare = (hit?: Match) => {
          if (!hit || !chosen) return;
          let gap: number | undefined;
          try { gap = metres(hit.point); } catch { /* Optional scene projection. */ }
          const remaining = end - hit.at;
          return { sameSequence: hit.seq === chosen.sequence, sameRepresentative: hit.id === chosen.id,
            offsetPx: rounded(hit.px), separationPx: rounded(Math.hypot(hit.point.x-chosen.pixel.x, hit.point.y-chosen.pixel.y)),
            separationM: gap != null && Number.isFinite(gap) ? Math.round(gap) : undefined,
            remainingMs: rounded(remaining), remainingWorkMs: rounded(Math.max(0, remaining -
              (row.tileWaitMs - hit.wait) - (row.yieldMs - hit.yields))) };
        };
        const firstStats = compare(first);
        const record: Record<string, unknown> = { ...row, tileWaitMs: rounded(row.tileWaitMs),
          yieldMs: rounded(row.yieldMs), projectionMs: rounded(row.projectionMs),
          cache: ['warm','joined','cold'][rank], totalMs: rounded(end-started),
          scanMs: rounded(Math.max(0,end-started-row.tileWaitMs-row.yieldMs)),
          bestPx: chosen ? rounded(Math.sqrt(best)) : undefined,
          first: firstStats, tight: tight === first ? firstStats : compare(tight) };
        keep(this.densityRows, record, 256);
        return record;
      },
      link: (graphic: object, record: Record<string, unknown>) => this.densityByGraphic.set(graphic, record)
    };
  };
  readonly networkEnabled = typeof window !== 'undefined' &&
    new URLSearchParams(window.location?.search ?? '').get('mlyNetwork') === '1';
  private networkRows: NetworkRow[] = [];
  private networkSerial = 0;
  private readonly origins = new WeakMap<ArrayBuffer, NetworkRow>();
  private readonly completed = new Map<string, number>();
  private networkEpoch = 0;
  clearNetworkKeys() {
    this.networkEpoch++;
    this.completed.clear();
    this.networkAborts.clear();
  }
  origin(buffer: ArrayBuffer) {
    const row = this.origins.get(buffer);
    // A shared or cached buffer reports its original producer's timings.
    // Copy the measurements so ring eviction cannot break preview attribution.
    return row && { ...row };
  }
  private networkActive = new Set<NetworkRow>();
  private networkAborts = new Map<string, { at: number; role: NetworkRow['role'] }>();
  readonly beginNetwork = (key: string, role: NetworkRow['role'], queued: number) => {
    const epoch = this.networkEpoch;
    let received: number | undefined;
    const start = performance.now();
    const last = this.networkAborts.get(key);
    this.networkAborts.delete(key);
    const row: NetworkRow = { mode: this.mode(), role,
      requestId: ++this.networkSerial, previousRequestId: this.completed.get(key), layer: key.startsWith('14/') ? 'image' : 'representative',
      queueMs: rounded(Math.max(0, start - queued)), activeAtStart: this.networkActive.size,
      prefetchOverlap: false, prefetchAtStart: false, attempts: 0, resource: 'missing', outcome: 'pending' };
    if (last) { row.restartMs = rounded(start - last.at); row.restartRole = last.role; }
    for (const active of this.networkActive) {
      if (active.role === 'prefetch') row.prefetchOverlap = true;
      if (role === 'prefetch') active.prefetchOverlap = true;
    }
    row.prefetchAtStart = row.prefetchOverlap;
    this.networkActive.add(row);
    keep(this.networkRows, row, 256);
    return {
      attempt: () => { row.attempts++; received = undefined; delete row.bodyReadMs; delete row.headersMs; delete row.status; delete row.prefetchBeforeHeaders; },
      headers: (started: number, status: number) => {
        received = performance.now();
        row.headersMs = rounded(received - started);
        row.status = status;
        row.prefetchBeforeHeaders = row.prefetchOverlap;
      },
      bodyReady: (buffer: ArrayBuffer) => {
        if (received !== undefined) row.bodyReadMs = rounded(performance.now() - received);
        this.origins.set(buffer, row);
      },
      resource: (entry?: NetworkResource) => {
        if (!entry) { row.resource = 'ambiguous'; return; }
        if (!(entry.requestStart > 0 && entry.requestStart >= entry.startTime &&
            entry.responseStart >= entry.requestStart && entry.responseEnd >= entry.responseStart)) {
          row.resource = 'restricted'; return;
        }
        row.resource = 'available';
        row.preRequestMs = rounded(entry.requestStart - entry.startTime);
        row.firstByteMs = rounded(entry.responseStart - entry.requestStart);
        row.transferMs = rounded(entry.responseEnd - entry.responseStart);
      },
      finish: (aborted: boolean, bytes?: number) => {
        if (!this.networkActive.delete(row)) return;
        row.totalMs = rounded(performance.now() - start);
        row.outcome = aborted ? 'aborted' : bytes === undefined ? 'failed' : 'complete';
        row.bodyBytes = bytes;
        if (epoch !== this.networkEpoch || this.stopped) return;
        if (row.outcome === 'complete') {
          this.completed.delete(key);
          this.completed.set(key, row.requestId);
          if (this.completed.size > 256) this.completed.delete(this.completed.keys().next().value!);
        }
        if (aborted) {
          this.networkAborts.set(key, { at: performance.now(), role });
          if (this.networkAborts.size > 128) this.networkAborts.delete(this.networkAborts.keys().next().value!);
        }
      }
    };
  };
  private resourceObserver?: PerformanceObserver;
  private resources: Array<Pick<PerformanceResourceTiming, 'startTime' | 'responseEnd' | 'requestStart' |
    'responseStart' | 'connectStart' | 'connectEnd'> & { key: number }> = [];
  private resourceTimers = new Set<number>();
  private resourceKey(name: string) {
    let key = 0;
    for (let i = 0; i < name.length; i++) key = Math.imul(key, 31) + name.charCodeAt(i) | 0;
    return key;
  }
  // Match the public coverage path across query variants. A repeated resource
  // is not proof of a second transfer, particularly without Timing-Allow-Origin.
  // Correlation only. Multiple layers use identical URLs. No query strings or
  // tile coordinates are exported, and the request/cache key is unchanged.
  private readonly tileStarts: { at: number; key: number }[] = [];
  private readonly tileContexts = {
    pickerWindow: { seen: 0, repeats: 0 }, baseWindow: { seen: 0, repeats: 0 },
    hoverWindow: { seen: 0, repeats: 0 }, selectedWindow: { seen: 0, repeats: 0 },
    mixedWindow: { seen: 0, repeats: 0 }, unassigned: { seen: 0, repeats: 0 }
  };
  private correlateTile(key: number, start: number, repeat: boolean) {
    // A widget transport start precedes fetch in the same task. Consume it once.
    const i = this.tileStarts.findIndex(x => x.key === key && start >= x.at && start - x.at <= 20);
    let category: keyof typeof this.tileContexts = 'unassigned';
    if (i >= 0) {
      this.tileStarts.splice(i, 1);
      category = 'pickerWindow';
    } else {
      let roles = 0;
      for (let j = this.marks.length - 1; j >= 0; j--) {
        const {at, action} = this.marks[j];
        if (at > start) continue;
        if (start - at > 1000) break;
        if (action === 'coverageBusy' || action === 'navigationStart') roles |= 1;
        if (action === 'hoverLayerShown') roles |= 2;
        if (action === 'selectedLayerShown') roles |= 4;
      }
      category = roles === 1 ? 'baseWindow' : roles === 2 ? 'hoverWindow' :
        roles === 4 ? 'selectedWindow' : roles ? 'mixedWindow' : 'unassigned';
    }
    this.tileContexts[category].seen++;
    if (repeat) this.tileContexts[category].repeats++;
  }
  private readonly tilePaths = new Map<number, { start: number; end: number; xhr: boolean; transferred: boolean }>();
  private observeTilePath(item: PerformanceResourceTiming) {
    if (!/^https:\/\/tiles\.mapillary\.com\/maps\/vtp\/mly1_public\/2\/\d+\/\d+\/\d+(?:[?#]|$)/.test(item.name)) return;
    const key = this.resourceKey(item.name.split(/[?#]/, 1)[0]);
    const prev = this.tilePaths.get(key);
    this.correlateTile(key, item.startTime, !!prev);
    const count = this.group(this.mode()).activity.reportPick;
    const xhr = item.initiatorType === 'xmlhttprequest', transferred = item.transferSize > 0;
    count('tilePathObserved');
    if (transferred) count('tilePathTransferReported');
    if (prev) {
      count('tilePathRepeat');
      if (prev.end > item.startTime && item.responseEnd > prev.start) count('tilePathOverlap');
      if (prev.xhr !== xhr) count('tilePathMixedInitiators');
      if (prev.transferred && transferred) count('tilePathBothTransferred');
      this.tilePaths.delete(key);
    }
    this.tilePaths.set(key, { start: item.startTime, end: item.responseEnd, xhr, transferred });
    if (this.tilePaths.size > 256) this.tilePaths.delete(this.tilePaths.keys().next().value!);
  }
  private freezeResources: { end: number; kind: string; bytes?: number }[] = [];
  private freezeEvents: { start: number; end: number; offset: number; context: FrameContext; frameMs: number }[] = [];
  private freezeTotals = { response: 0, scheduler: 0, over250ms: 0, resources: 0 };
  private freezeReport() {
    if (!this.host.freezeMode) return;
    const activity = this.group('2d').activity.snapshot();
    return { version: 1, mode: this.host.freezeMode, view: this.mode(),
      native: this.host.freezeLayer?.(), resourcesSupported: !!this.resourceObserver,
      animationSupported: !!this.animationObserver, ...this.freezeTotals,
      nativeUpdates: activity.pickCounts.nativeUpdates, skippedPointers: activity.pickCounts.scenePointerSkipped,
      resourceRows: this.freezeResources.length, eventRows: this.freezeEvents.length,
      // ResponseEnd proximity is a lead, never proof of who initiated a resource.
      events: this.freezeEvents.slice().sort((a,b) => (b.end-b.start)-(a.end-a.start)).slice(0,24).map(e => {
        const nearby = this.freezeResources.filter(r => r.end >= e.start-100 && r.end <= e.end);
        return { atMs: rounded(e.start-this.start), offset: e.offset, scriptMs: rounded(e.end-e.start),
          frameMs: e.frameMs, context: e.context,
          before: nearby.filter(r => r.end <= e.start).length, during: nearby.filter(r => r.end > e.start).length,
          closest: nearby.sort((a,b) => Math.abs(a.end-e.start)-Math.abs(b.end-e.start)).slice(0,6)
            .map(r => ({ kind: r.kind, deltaMs: rounded(r.end-e.start), bodyBytes: r.bytes })) };
      }) };
  }
  private captureResources(entries: PerformanceEntry[]) {
    if (this.stopped) return;
    for (const item of entries as PerformanceResourceTiming[]) {
      if (item.responseEnd < item.startTime) continue;
      if (this.host.freezeMode && item.responseEnd >= this.start && this.mode() === '2d' &&
          (item.initiatorType === 'fetch' || item.initiatorType === 'xmlhttprequest')) {
        const path = item.name.split(/[?#]/,1)[0].toLowerCase();
        const kind = /^https?:\/\/tiles\.mapillary\.com\/maps\/vtp\/mly1_public\//.test(path) ? 'coverage'
          : /\/vectortileserver\/|\.pbf$/.test(path) ? 'vector'
          : /\/mapserver\/|\/imageserver\//.test(path) ? 'map'
          : /\/featureserver\//.test(path) ? 'feature' : 'other';
        this.freezeTotals.resources++;
        keep(this.freezeResources, { end: item.responseEnd, kind,
          bytes: item.decodedBodySize > 0 ? item.decodedBodySize : undefined }, 2048);
      }
      if (this.tileProbe && (item.initiatorType === 'fetch' || item.initiatorType === 'xmlhttprequest'))
        this.observeTilePath(item);
      if (item.initiatorType !== 'fetch') continue;
      const {startTime, responseEnd, requestStart, responseStart, connectStart, connectEnd} = item;
      keep(this.resources, { key: this.resourceKey(item.name), startTime, responseEnd,
        requestStart, responseStart, connectStart, connectEnd }, 128);
    }
  }
  readonly reportResourceTiming = (url: string, start: number, sample?: (entry?: NetworkResource) => void) => {
    if (this.stopped) return;
    const name = new URL(url, window.location.href).href;
    const entries = performance.getEntriesByName(name, 'resource') as PerformanceResourceTiming[];
    const matches = entries.filter(item => item.initiatorType === 'fetch' && item.startTime >= start &&
      item.responseEnd >= item.startTime);
    const entry = matches[matches.length - 1];
    if (entry) sample?.(matches.length === 1 ? entry : undefined);
    const mode = this.mode();
    // Same URL overlap is a lead only. Resource Timing cannot identify
    // the other caller or prove two transfers passed through the network.
    if (entry && entries.some(other => other !== entry && other.startTime < entry.responseEnd &&
        other.responseEnd > entry.startTime)) this.group(mode).activity.reportPick('sameUrlOverlap');
    if (entry && entries.some(other => other !== entry && other.responseEnd > 0 &&
        other.responseEnd <= entry.startTime)) this.group(mode).activity.reportPick('sameUrlEarlier');
    if (entry) return this.recordResource(entry, mode);
    if (!this.resourceObserver || typeof window.setTimeout !== 'function' || this.resourceTimers.size >= 32) return this.group(mode).activity.reportPick('resourceMissing');
    this.retryResource(this.resourceKey(name), start, performance.now(), mode, sample);
  };
  private retryResource(key: number, start: number, end: number, mode: Mode, sample?: (entry?: NetworkResource) => void) {
    // Let the observer receive late entries without delaying tile publication.
    const timer = window.setTimeout(() => {
      this.resourceTimers.delete(timer);
      if (this.stopped) return;
      this.captureResources(this.resourceObserver?.takeRecords() ?? []);
      const pos = this.resources.findIndex(item => item.key === key && item.startTime >= start && item.startTime <= end);
      if (pos < 0) return this.group(mode).activity.reportPick('resourceMissing');
      if (sample) {
        const hits = this.resources.filter(item => item.key === key && item.startTime >= start && item.startTime <= end);
        sample(hits.length === 1 ? hits[0] : undefined);
      }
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
  // Save context at observer delivery. Later activity must not erase an early stall.
  private marks: { at: number; action: FrameAction; mode: Mode; graphics: number }[] = [];
  private droppedAt = -Infinity;
  private actionCounts: Partial<Record<FrameAction, number>> = {};
  readonly frameAction = (action: FrameAction, graphics = 0) => {
    if (this.stopped || !frameActions.includes(action)) return;
    this.ownership?.action(action);
    const at = performance.now();
    if (this.marks.length >= 512) this.droppedAt = this.marks.shift()!.at;
    this.marks.push({ at, action, mode: this.mode(), graphics: Number.isSafeInteger(graphics) && graphics > 0 ? graphics : 0 });
    this.actionCounts[action] = (this.actionCounts[action] ?? 0) + 1;
  };
  private frameContext(start: number, end: number): FrameContext {
    const actions: FrameContext['actions'] = [];
    // Relative to the beginning of the interval. Exclude later observer activity.
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const mark = this.marks[i];
      if (mark.at < start - 500) break;
      if (mark.at >= end) continue;
      let row = actions.find(a => a.action === mark.action && a.mode === mark.mode);
      if (!row) {
        row = { action: mark.action, mode: mark.mode, before: 0, during: 0, lastOffsetMs: rounded(mark.at - start) };
        actions.push(row);
      }
      if (mark.at < start) row.before++; else row.during++;
      if (mark.graphics) row.graphics = (row.graphics ?? 0) + mark.graphics;
    }
    return { truncated: this.droppedAt >= start - 500, actions };
  }
  private calls: CallSpan[] = [];
  private callStats: Partial<Record<SdkCall, { count: number; over16ms: number; maxMs: number }>> = {};
  // Stop immediately on return, including a Promise return. Network and render
  // waits belong to the existing asynchronous measurements.
  readonly measureSync = <T>(action: SdkCall, run: () => T): T => {
    if (this.stopped || !sdkCalls.includes(action)) return run();
    const mode = this.mode(), start = performance.now();
    try { return run(); }
    finally {
      const end = performance.now(), ms = end - start;
      const stat = this.callStats[action] ??= { count: 0, over16ms: 0, maxMs: 0 };
      stat.count++;
      if (ms > 16) stat.over16ms++;
      stat.maxMs = Math.max(stat.maxMs, rounded(ms));
      if (ms >= 1) keep(this.calls, { action, start, end, mode }, 256);
    }
  };
  private callsDuring(start: number, end: number) {
    return this.calls.filter(c => c.start < end && c.end > start)
      .map(c => ({ action: c.action, mode: c.mode, offsetMs: rounded(c.start - start),
        durationMs: rounded(c.end - c.start), overlapMs: rounded(Math.min(end,c.end) - Math.max(start,c.start)) }))
      .sort((a,b) => b.overlapMs - a.overlapMs).slice(0, 8);
  }
  // Completed synchronous sections only. Never bridge the cooperative index yields.
  private tileSlices: (Span & { bytes: number; features: number })[] = [];
  private scriptMatches: { atMs: number; scriptMs: number; offset?: number; decodeMs: number; indexMs: number; bytes?: number; features?: number }[] = [];
  readonly tileSlice = (kind: 'decode' | 'index', start: number, bytes: number, features: number) => {
    if (this.stopped) return;
    const end = performance.now();
    if (end - start >= 1 && this.mode() === '3d')
      keep(this.tileSlices, { kind, start, end, mode: '3d', bytes, features }, 512);
  };
  private matchTileScript(start: number, duration: number, offset?: number) {
    const end = start + duration;
    let decode = 0, index = 0, largest = 0, bytes: number | undefined, features: number | undefined;
    for (const slice of this.tileSlices) {
      const ms = Math.min(end, slice.end) - Math.max(start, slice.start);
      if (ms <= 0) continue;
      if (slice.kind === 'decode') decode += ms;
      else index += ms;
      if (ms > largest) { largest = ms; bytes = slice.bytes; features = slice.features; }
    }
    const stagesMs: Record<string, number> = {};
    for (const s of this.highlightSpans) {
      const ms = Math.min(end, s.end) - Math.max(start, s.start);
      if (ms > 0) stagesMs[s.kind] = rounded((stagesMs[s.kind] ?? 0) + ms);
    }
    if (Object.keys(stagesMs).length) keep(this.highlightMatches, {
      atMs: rounded(start - this.start), offset: Number.isSafeInteger(offset) && offset! >= 0 ? offset : undefined,
      scriptMs: rounded(duration), stagesMs
    }, 64);
    keep(this.scriptMatches, { atMs: rounded(start - this.start), scriptMs: rounded(duration),
      offset: Number.isSafeInteger(offset) && offset! >= 0 ? offset : undefined,
      decodeMs: rounded(decode), indexMs: rounded(index), bytes, features }, 64);
  }
  private readonly splitRequested = typeof window !== 'undefined' &&
    new URLSearchParams(window.location?.search ?? '').get('mlySplitHover') === '1';
  get deferHoverDestroy() { return this.splitRequested &&
    (this.host.sceneTrial ?? 'normal') === 'normal' && !this.tileProbe && !this.geoEnabled; }
  private highlightSpans: Span[] = [];
  private highlightRuns = new Map<string, { count: number; over16ms: number; totalMs: number; maxMs: number }>();
  private highlightMatches: { atMs: number; offset?: number; scriptMs: number; stagesMs: Record<string, number> }[] = [];
  readonly measureHighlight = <T>(role: 'hover' | 'selected', stage: string, run: () => T): T => {
    if (this.stopped || !['style','create','visibility','attach','remove','destroy','deferredDestroy','readySetup'].includes(stage)
        || (role !== 'hover' && role !== 'selected')) return run();
    const start = performance.now();
    try { return run(); }
    finally {
      const end = performance.now(), ms = end - start, kind = role + '.' + stage;
      let stat = this.highlightRuns.get(kind);
      if (!stat) this.highlightRuns.set(kind, stat = { count: 0, over16ms: 0, totalMs: 0, maxMs: 0 });
      stat.count++;
      stat.totalMs += ms;
      stat.maxMs = Math.max(stat.maxMs, ms);
      if (ms > 16) stat.over16ms++;
      if (ms >= 0.1) keep(this.highlightSpans, { start, end, kind, mode: '3d' }, 256);
    }
  };
  private contextSlices: Span[] = [];
  private shortGaps: Span[] = [];
  readonly contextSlice = (kind: 'index' | 'setLocal', start: number) => {
    if (this.stopped || (kind !== 'index' && kind !== 'setLocal')) return;
    const end = performance.now();
    if (end - start >= 1) keep(this.contextSlices, { kind, start, end, mode: this.mode() }, 256);
  };
  private gaps: (Span & { widgetContext: FrameContext })[] = [];
  private animationObserver?: PerformanceObserver;
  private animationFrames: { sdk?: ReturnType<typeof sdkIdentity>; scriptStartMs?: number; eventType?: string; eventTarget?: string; invokerType?: string;
    syncCalls: ReturnType<ExplorationTrace['callsDuring']>; widgetContext: FrameContext; atMs: number; durationMs: number; blockingMs: number; renderMs: number; longestScriptMs: number; longestScriptSource: string; scriptOffset?: number; layoutMs: number; compileMs: number}[] = [];
  private checkpoints: { atMs: number; mode: Mode; heapBytes: number | null }[] = [];
  private tasks: (Span & { widgetContext: FrameContext })[] = [];
  private work: Span[] = [];
  // Attribute only the first direct interactive use of actual speculative downloads.
  private unusedPrefetch = new WeakSet<ArrayBuffer>();
  readonly prefetchBuffer = (bytes: ArrayBuffer, role: 'prefetch' | 'hover' | 'click') => {
    if (this.stopped || !bytes.byteLength) return;
    if (role === 'prefetch') {
      this.unusedPrefetch.add(bytes);
      this.reportPick('prefetchCompleted');
    } else if (this.unusedPrefetch.delete(bytes)) {
      this.reportPick(role === 'hover' ? 'prefetchFirstHover' : 'prefetchFirstClick');
    }
  };
  private representativeWork: Span[] = [];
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
        this.frameAction('clickHitTestDone');
        detail.sdk = { start: previous, end: now, mode, kind: stage };
        if (source && ['fullNotes','fullPlaces','fullRouteGraphics','fullUnresolved','fullMissingLayer'].includes(source)) detail.reason = source;
      }
      if (stage === 'sdkFull' || stage === 'sdkScoped' || stage === 'sdkSkipped' || stage === 'sdkFallback')
        this.recordTiming(stage, now-previous, mode);
      if (stage === 'representative') detail.representative = { start: previous, end: now, mode, kind: stage };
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
              blockingDuration: number; renderStart: number; scripts: readonly (PerformanceEntry & { sourceURL?: string; sourceFunctionName?: string; invoker?: string; invokerType?: string; sourceCharPosition?: number; forcedStyleAndLayoutDuration?: number; executionStart?: number })[];
            };
            if (frame.startTime < this.start) continue;
            if (this.host.freezeMode && this.mode() === '2d') for (const script of frame.scripts) {
              const offset = script.sourceCharPosition;
              if (script.duration < 50 || (offset !== 78174 && offset !== 139892) ||
                  sdkIdentity(script.sourceURL)?.scriptKey !== 'ab34b5fa') continue;
              this.freezeTotals[offset === 78174 ? 'response' : 'scheduler']++;
              keep(this.freezeEvents, { start: script.startTime, end: script.startTime + script.duration,
                offset, context: this.frameContext(script.startTime, script.startTime + script.duration), frameMs: rounded(frame.duration) }, 256);
            }
            if (this.mode() === '3d') for (const script of frame.scripts) {
              if (script.duration >= 50 && scriptSource(script.sourceURL) === 'widget')
                this.matchTileScript(script.startTime, script.duration, script.sourceCharPosition);
            }
            if (frame.duration < 100) continue;
            const longest = frame.scripts.reduce<typeof frame.scripts[number] | undefined>(
              (best, script) => !best || script.duration > best.duration ? script : best, undefined);
            // Keep the worst frames even during long sessions with frequent smaller stalls.
            if (this.animationFrames.length >= 128) {
              const shortest = this.animationFrames.reduce((a,b) => a.durationMs < b.durationMs ? a : b);
              if (frame.duration <= shortest.durationMs) continue;
              this.animationFrames.splice(this.animationFrames.indexOf(shortest), 1);
            }
            const invoker = longest?.invokerType;
            // The raw invoker may include DOM identifiers. Export only known event names.
            const eventType = invoker === 'event-listener' && typeof longest?.invoker === 'string'
              ? /(?:^|[.#: ])(?:on)?(pointermove|mousemove|pointerdown|pointerup|click|wheel|message|messageerror|load|loadend|progress|error|readystatechange|resize|scroll|visibilitychange)$/.exec(longest.invoker)?.[1]
              : undefined;
            keep(this.animationFrames, {
              sdk: sdkIdentity(longest?.sourceURL, longest?.sourceFunctionName),
              eventType,
              eventTarget: eventType ? /^(HTMLImageElement|IMG|XMLHttpRequest|FileReader|Window|Document|HTMLScriptElement|SCRIPT|Worker)(?=[.#: ])/.exec(longest?.invoker ?? '')?.[1] : undefined,
              invokerType: invoker && ['classic-script','module-script','event-listener','user-callback','resolve-promise','reject-promise'].includes(invoker) ? invoker : undefined,
              scriptStartMs: longest ? rounded(longest.startTime - frame.startTime) : undefined,
              syncCalls: this.callsDuring(frame.startTime, frame.startTime + frame.duration),
              widgetContext: this.frameContext(frame.startTime, frame.startTime + frame.duration),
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
      if (mode === '2d' && this.host.freezeMode && gap > 250) this.freezeTotals.over250ms++;
      if (mode === '3d' && gap > 50 && gap <= 100)
        keep(this.shortGaps, { start: this.lastFrame, end: time, mode, kind: 'frame-gap' }, 128);
      if (gap > 100) {
        f.over100ms++;
        keep(this.gaps, {start:this.lastFrame, end:time, mode, kind:'frame-gap', widgetContext:this.frameContext(this.lastFrame,time)}, 128);
      }
      f.maxGapMs = Math.max(f.maxGapMs, rounded(gap));
    }
    this.frameMode = mode;
    this.lastFrame = time;
    this.frame = window.requestAnimationFrame(this.tick);
  };
  stop() {
    this.stopped = true;
    this.geoFlight?.abort();
    if (this.host.meter?.observeCount === this.count) this.host.meter.observeCount = undefined;
    this.resourceObserver?.disconnect();
    this.resourceTimers.forEach(timer => window.clearTimeout(timer));
    this.resourceTimers.clear();
    this.resources.length = 0; this.tilePaths.clear();
    this.animationObserver?.disconnect();
    if (this.host.meter?.observe === this.begin) this.host.meter.observe = undefined;
    if (this.timer !== undefined) window.clearInterval(this.timer);
    if (this.frame !== undefined) window.cancelAnimationFrame(this.frame);
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.visibility);
    this.networkAborts.clear(); this.networkActive.clear();
    this.aborted.clear();
  }
  task(start: number, duration: number) {
    if (Number.isFinite(start) && start >= this.start)
      keep(this.tasks, { start, end: start+duration, kind: 'longtask', mode: this.mode(), widgetContext: this.frameContext(start,start+duration) });
  }
  private begin = (kind: string, start: number, invoked: number) => {
    const mode = this.mode(), { activity, tiles } = this.group(mode);
    const interaction = this.group(mode).interactionAt !== undefined;
    const stages: Record<string, number> = {};
    let queueAtRequest: PreviewQueue | undefined;
    const pick = kind === 'click-image' && this.pick?.start === start ? this.pick : undefined;
    const pickMs = pick?.phases;
    let phase = 'opening', previous = invoked, attempts = 0;
    const opening = kind === 'click-image' ? activity.openings : undefined;
    let closed = false, confirmed = false;
    let sdkStart: number | undefined, sdkReturn: number | undefined, sdkEvent: number | undefined;
    let tileType = 'unknown';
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
      if (kind === 'tile-load' && phase === 'body' && tileType === 'representative')
        record('representativeBodyWait', now-previous);
      previous = now;
    };
    let paintStart: number | undefined;
    let paintWaitMs: number | undefined;
    let key: string | undefined;
    return {
      mark: (name: string, tile?: string) => {
        if (this.stopped) return;
        if (kind === 'click-image' && name === 'moveTo') this.frameAction('viewerMove');
        if (kind === 'click-image' && name === 'afterViewer') this.frameAction('viewerReturn');
        const now = performance.now();
        if (closed) return;
        if (opening) {
          switch (name) {
            case 'sdkProbeTimeout': case 'sdkTargetAbsent':
            case 'sdkNullPipeDetected': case 'sdkRecoveryAttempted': case 'sdkRecoverySucceeded':
            case 'sdkRecoveryFailed': case 'sdkRecoveryCancelled': case 'sdkRecoveryAlreadyOpen':
              activity.recovery[name]++;
              return;
            case 'sdkCategory':
              if (tile && ['missing','network','timeout','cancelled','permission','rateLimit','unclassified'].includes(tile)) {
                const key = 'category:' + tile;
                activity.sdkErrors[key] = (activity.sdkErrors[key] ?? 0) + 1;
              }
              return;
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
                sdkEvent = now;
                stages.sdkToImageEvent = rounded(now-sdkStart);
                if (sdkReturn !== undefined) {
                  stages.returnToImageEvent = rounded(now-sdkReturn);
                  record('returnToImageEvent', now-sdkReturn);
                }
                record('sdkToImageEvent', now-sdkStart);
              }
              return;
            case 'superseded': case 'hidden': case 'teardown': case 'viewChanged':
            case 'viewerReplaced': case 'failed': case 'rateLimited': case 'unavailable':
              if (outcome === 'cancelled') outcome = name;
              return;
            case 'afterViewer':
              if (sdkStart !== undefined && sdkMethod) {
                sdkReturn = now;
                stages.sdkCall = rounded(now-sdkStart);
                record(sdkMethod, now-sdkStart);
                if (sdkEvent !== undefined) {
                  stages.imageEventToReturn = rounded(now-sdkEvent);
                  record('imageEventToReturn', stages.imageEventToReturn);
                }
              }
              break;
          }
        }
        // Submeasure the existing afterViewer phase without splitting its historical total.
        if (kind === 'click-image' && name === 'paintStart') { paintStart = now; return; }
        if (kind === 'click-image' && name === 'paintEnd') {
          if (paintStart !== undefined) paintWaitMs = rounded(now - paintStart);
          return;
        }
        if (kind === 'hover-to-thumbnail') {
          if (this.previewAudit) {
            if (name === 'deliverySerial' && this.previewAudit.delivery && Number.isSafeInteger(Number(tile))) {
              stages.deliverySerial = Number(tile); return;
            }
            if (name === 'regionalLink' && this.regionalWaits && Number.isSafeInteger(Number(tile))) {
              stages.regionalLink = Number(tile); return;
            }
            if (name === 'metadataQueue' || name === 'metadataJoin') queueAtRequest = this.host.previewQueue?.();
            if (['previewPoint','previewRegional','previewLocal','noFrame','frameError','metadataError','imageError'].includes(name)) {
              stages[name] = now - start;
              return;
            }
          }
          if (name === 'pickSetup' || name === 'dwellScheduled') {
            const ms = Number(tile);
            if (Number.isFinite(ms) && ms >= 0) stages[name === 'pickSetup' ? 'setup' : 'planned'] = ms;
          }
          if (['resolveStart','identityReady','thumbnailStart','dwellScheduled','dwellFired','dwellBypass',
              'metadataQueue','metadataJoin','metadataSlot','metadataRequest','metadataHeaders','metadataReady',
              'imageSource'].includes(name) && stages[name] === undefined) stages[name] = now - start;
        }
        if (name === 'tile' && tile) {
          key = tile;
          if (this.tileProbe) keep(this.tileStarts, {
            at: now, key: this.resourceKey('https://tiles.mapillary.com/maps/vtp/mly1_public/2/' + tile)
          }, 256);
          tileType = tile.startsWith('14/') ? 'image' : 'representative';
          tiles.started++;
          const last = this.aborted.get(tile);
          if (last !== undefined && now-last <= 5000) tiles.restartedWithin5s++;
          this.aborted.delete(tile);
        }
        // fetch() to response headers remains observable even without Timing-Allow-Origin.
        if (kind === 'tile-load' && name === 'retryReason') {
          if (tileType === 'representative') activity.reportPick(tile === '429' ? 'representativeRetry429' :
            tile === 'server' ? 'representativeRetryServer' : 'representativeRetryTransport');
          return;
        }
        if (kind === 'tile-load' && name === 'received' && phase === 'headers') {
          if (tileType === 'representative' && now-previous >= 2000) activity.reportPick('representativeSlowHeaders');
          record(tileType + 'HeaderWait', now-previous);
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
          if (completed && stages.sdkCall !== undefined) {
            stages.outsideSdkCall = rounded(Math.max(0, end-start-stages.sdkCall));
            record('outsideSdkCall', stages.outsideSdkCall);
          }
          opening[completed ? 'completed' : outcome]++;
          if (completed) {
            for (const key of ['beforeOpening', 'prepare', 'commit', 'setup', 'viewer'])
              if (stages[key] !== undefined) record('opening-' + key, stages[key]);
          } else record('openingInterrupted', end-invoked);
        }
        const span = { start, end, mode, kind };
        if (kind === 'hover-to-thumbnail') this.previewAudit?.record(mode, completed, end-start, stages, queueAtRequest);
        if (completed || end-start >= 50) keep(this.work, span, 512);
        if (!completed) return;
        closePhase(end);
        record(kind, end-start);
        if (paintWaitMs !== undefined) record('viewerPaintWait', paintWaitMs);
        if (kind === 'hover-to-thumbnail') {
          // Subtract timestamps from the same successful hover before aggregation.
          for (const stage of ['resolveStart','identityReady','thumbnailStart','imageSource'])
            if (stages[stage] !== undefined) record('hover-until-' + stage, stages[stage]);
          const gap = (label: string, from: string, to: string) => {
            const ms = stages[to] - stages[from];
            if (ms >= 0) record('hover-' + label, ms);
          };
          if (stages.imageSource !== undefined && stages.setup !== undefined)
            record('hover-pickToSource', stages.setup + stages.imageSource);
          if (stages.dwellFired !== undefined && stages.planned !== undefined) {
            record('hover-plannedDwell', stages.planned);
            record('hover-timerLate', Math.max(0, stages.dwellFired - stages.dwellScheduled - stages.planned));
          }
          gap('earlyDwell', 'dwellScheduled', 'dwellBypass');
          gap('frameWait', 'resolveStart', 'identityReady');
          gap('identityToSource', 'identityReady', 'imageSource');
          gap('enrichmentDelay', 'identityReady', 'metadataQueue');
          gap('metadataQueue', 'metadataQueue', 'metadataSlot');
          gap('metadataHeaders', 'metadataRequest', 'metadataHeaders');
          gap('metadataBody', 'metadataHeaders', 'metadataReady');
          gap('metadataJoin', 'metadataJoin', 'metadataReady');
          gap('metadataToSource', 'metadataReady', 'imageSource');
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
    // Correlate bounded samples only on export. Concurrent async work is
    // context, never counted as synchronous execution or a cause of a stall.
    const sceneGaps = [...this.shortGaps, ...this.gaps.filter(g => g.mode === '3d')];
    const sceneEvidence = sceneGaps.map(g => {
      const animation = this.animationFrames.filter(f => {
        const start = this.start + f.atMs;
        return start < g.end && start + f.durationMs > g.start;
      }).sort((a,b) => b.durationMs - a.durationMs)[0];
      const calls = this.calls.filter(c => c.mode === g.mode && c.start < g.end && g.start < c.end)
        .map(c => ({ ...c, kind: c.action }));
      const sync = [...calls, ...this.contextSlices];
      return { ...time(g), longTaskMs: overlapMs(g, this.tasks)!,
        contextIndexMs: overlapMs(g, this.contextSlices.filter(s => s.kind === 'index'))!,
        setLocalMs: overlapMs(g, this.contextSlices.filter(s => s.kind === 'setLocal'))!,
        sdkSyncMs: overlapMs(g, calls)!, measuredSyncMs: overlapMs(g, sync)!,
        regionalWorkMs: overlapMs(g, this.processing)!, representativeWorkMs: overlapMs(g, this.representativeWork)!,
        concurrent: [...new Set(this.work.filter(w => w.mode === g.mode && overlaps(w,g)).map(w => w.kind))],
        longestOverlappingAnimation: animation && { durationMs: animation.durationMs,
          renderMs: animation.renderMs, scriptMs: animation.longestScriptMs, source: animation.longestScriptSource }
      };
    });
    const totals = new ViewActivity().snapshot();
    for (const {activity} of this.modes.values()) {
      const snapshot = activity.snapshot();
      for (const [key, value] of Object.entries(snapshot.sdkErrors))
        totals.sdkErrors[key] = (totals.sdkErrors[key] ?? 0) + value;
      for (const name of ['recovery','openingFailures','previewReuse','openings','pickCounts'] as const) {
        const target: Record<string, number> = totals[name];
        for (const [key, value] of Object.entries(snapshot[name]))
          target[key] = key === 'peakActiveDuringUpdate' ? Math.max(target[key], value) : target[key] + value;
      }
    }
    return {
      highlightLifecycle: {
        version: 1, splitHover: this.deferHoverDestroy,
        stages: Object.fromEntries([...this.highlightRuns].map(([key, s]) =>
          [key, { ...s, totalMs: rounded(s.totalMs), maxMs: rounded(s.maxMs) }])),
        slowest: this.highlightSpans.slice().sort((a,b) => (b.end-b.start)-(a.end-a.start))
          .slice(0,16).map(s => ({ ...time(s), stage: s.kind })),
        widgetScripts: this.highlightMatches.map(s => ({ ...s, stagesMs: { ...s.stagesMs } })),
      },
      density: { enabled: this.densityEnabled, limit: 256, picks: this.densityRows.map(row => ({ ...row })) },
      tileNetwork: { enabled: this.networkEnabled, version: 2, limit: 256, requests: this.networkRows.map(row => ({ ...row })) },
      tileWorker: this.host.tileWorkerStats?.() ?? { enabled: false },
      retentionAudit: this.host.retentionStats?.(),
      freeze2D: this.freezeReport(),
      tileOwners: this.ownership?.snapshot(),
      tileRetention: this.host.tileRetention?.(),
      hoverStages: this.hoverStages?.snapshot(),
      previewStages: this.previewAudit?.snapshot(),
      regionalWaits: this.regionalWaits?.snapshot(),
      denseScanEnabled: typeof window !== 'undefined' && new URLSearchParams(window.location?.search ?? '').get('mlyDenseScan') !== '0',
      seamlessPreviewEnabled: typeof window !== 'undefined' && new URLSearchParams(window.location?.search ?? '').get('mlySeamlessPreview') !== '0',
      centerPriorityEnabled: typeof window !== 'undefined' && new URLSearchParams(window.location?.search ?? '').get('mlyCenterPriority') === '1',
      regionalReuseEnabled: typeof window !== 'undefined' && new URLSearchParams(window.location?.search ?? '').get('mlyRegionalReuse') === '1',
      scopedNotesEnabled: typeof window !== 'undefined' &&
        new URLSearchParams(window.location?.search ?? '').get('mlyScopedNotes') !== '0',
      navHighlightEnabled: this.host.navHighlightEnabled?.() ?? false,
      prefetchAudit: this.host.prefetchStats?.(),
      tileAttribution: {
        version: 1, supported: !!this.animationObserver, minimumSliceMs: 1, minimumScriptMs: 50,
        retainedSlices: this.tileSlices.length,
        slowestSlices: this.tileSlices.slice().sort((a,b) => (b.end-b.start)-(a.end-a.start)).slice(0,16)
          .map(s => ({ ...time(s), stage: s.kind, bytes: s.bytes, features: s.features })),
        widgetScripts: this.scriptMatches.map(s => ({ ...s })),
      },
      sceneFrameEvidence: {
        version: 1, minimumSyncMs: 1, retainedOnly: true,
        bands: [false, true].map(severe => {
          const samples = sceneEvidence.filter((_, i) => (sceneGaps[i].end - sceneGaps[i].start > 100) === severe);
          return { band: severe ? 'over100' : '50to100', retained: samples.length,
            withLongTask: samples.filter(s => s.longTaskMs > 0).length,
            withContextReady: samples.filter(s => s.concurrent.includes('context-ready')).length,
            withContextSync: samples.filter(s => s.contextIndexMs || s.setLocalMs).length,
            withSdkSync: samples.filter(s => s.sdkSyncMs > 0).length,
            worst: samples.sort((a,b) => b.durationMs - a.durationMs).slice(0, 12) };
        })
      },
      sdkDiagnostics: { version: 1, minimumSpanMs: 1, syncCalls: Object.fromEntries(
        Object.entries(this.callStats).map(([action, stats]) => [action, { ...stats }])) },
      earlyFrames: this.earlyFrames.map(row => ({ ...row })),
      frameDiagnostics: { lookbackMs: 500, actionCounts: { ...this.actionCounts } },
      hoverSlot: this.hoverSlot,
      sequenceFirst: this.sequenceFirst,
      geoPreviewEnabled: this.geoPreviewEnabled,
      geoComparisonEnabled: this.geoEnabled,
      nativeComparisonEnabled: this.compareNative,
      sceneHoverIsolation: this.isolateSceneHover || this.host.sceneTrial === 'lineOff',
      sceneTrial: { version: 1, mode: this.host.sceneTrial ?? 'normal', tileProbe: this.tileProbe,
        widgetStartupSkipped: this.host.sceneTrial === 'sceneOnly' },
      tileResourceWindows: this.tileProbe ? Object.fromEntries(Object.entries(this.tileContexts)
        .map(([key, value]) => [key, { ...value }])) : undefined,
      representativeHistory: Array.from(this.tileHistory.values(), item => ({ ...item })),
      representativeSizes: this.representativeSizes.map(sample => ({ ...sample })),
      recovery: totals.recovery, sdkErrors: totals.sdkErrors, openingFailures: totals.openingFailures, previewReuse: totals.previewReuse,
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
        representativeTileFetchOverlapMs: overlapMs(c.detail?.representative, this.fetches),
        representativeProcessingOverlapMs: overlapMs(c.detail?.representative, this.representativeWork),
        representativeLongTaskOverlapMs: overlapMs(c.detail?.representative, this.tasks),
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
        .map(g => ({ ...time(g), widgetContext: g.widgetContext, retainedLongTasksOverlapping: this.tasks.filter(t => overlaps(t,g)).length,
          overlappingOperations: [...new Set(this.work.filter(w => overlaps(w,g)).map(w => w.kind))] })),
      longestPageTasks: this.tasks.slice().sort((a,b) => (b.end-b.start)-(a.end-a.start)).slice(0,12)
        .map(t => ({ ...time(t), widgetContext: t.widgetContext, overlappingOperations: [...new Set(this.work.filter(w=>overlaps(w,t)).map(w=>w.kind))] })),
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
  get prefetchBuffer() { return this.trace?.prefetchBuffer; }
  get beginDensity() { return this.trace?.densityEnabled ? this.trace.beginDensity : undefined; }
  get frameForDensity() { return this.trace?.densityEnabled ? this.trace.frameForDensity : undefined; }
  get beginNetwork() { return this.trace?.networkEnabled ? this.trace.beginNetwork : undefined; }
  clearNetworkKeys() { this.trace?.clearNetworkKeys(); }
  tileOrigin(buffer: ArrayBuffer) { return this.trace?.origin(buffer); }
  get reportResourceTiming() { return this.trace?.reportResourceTiming; }
  get previewVisit() { return this.trace?.previewVisit; }
  get visibleClock() { return this.trace?.visibleClock; }
  get tileEvent() { return this.trace?.tileEvent; }
  get measureRepresentative() { return this.trace?.measureRepresentative; }
  get hoverSlot() { return !!this.trace?.hoverSlot; }
  get sequenceFirst() { return !!this.trace?.sequenceFirst; }
  get geoPreviewEnabled() { return !!this.trace?.geoPreviewEnabled; }
  get probeGeo() { return this.trace?.geoProbeEnabled ? this.trace.probeGeo : undefined; }
  get isolateSceneHover() { return this.host.sceneTrial === 'lineOff' || this.trace?.isolateSceneHover === true; }
  get probeCoverage() { return this.trace?.nativeProbeEnabled ? this.trace.probeCoverage : undefined; }
  get pointerTiming() { return this.trace?.pointerTiming; }
  get reportEarlyFrame() { return this.trace?.reportEarlyFrame; }
  get reportRegionalTiming() { return this.trace?.reportTileTiming; }
  get reportPointTiming() { return this.trace?.reportTileTiming; }
  get deferHoverDestroy() { return this.trace?.deferHoverDestroy === true; }
  get measureHighlight() { return this.trace?.measureHighlight; }
  get tileSlice() { return this.trace?.tileSlice; }
  get contextSlice() { return this.trace?.contextSlice; }
  get measureSync() { return this.trace?.measureSync; }
  get frameAction() { return this.trace?.frameAction; }
  get tileOwners() { return this.trace?.ownership; }
  get hoverStages() { return this.trace?.hoverStages; }
  get previewAudit() { return this.trace?.previewAudit; }
  get regionalWaits() { return this.trace?.regionalWaits; }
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
