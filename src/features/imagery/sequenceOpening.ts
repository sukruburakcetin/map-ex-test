import type { LiveSequenceFrames, ViewerFrameImage } from './LiveSequenceFrames';
import type { SequenceCoordinate } from './sequenceCoordinates';
import type { SequencePerformance } from './SequencePerformance';

/** Only the SDK image fields consumed while opening a capture. */
export interface OpeningImage extends ViewerFrameImage { capturedAt?: number; cameraType?: string; }
export interface SequenceOpeningViewer {
  getImage(): Promise<OpeningImage | null>;
  moveTo(id: string): Promise<OpeningImage | null>;
}
export interface SelectionSnapshot {
  sequenceImages: SequenceCoordinate[];
  imageId: string | null;
  sequenceId: string | null;
  selectedSequenceId: string | null;
}
/** Selection state writes; nullable identities retain the existing failed-open recovery contract. */
export interface OpeningState {
  sequenceImages: { id: string; lat: number; lon: number; captured_at?: number }[];
  imageId: string | null;
  sequenceId: string | null;
  selectedSequenceId?: string | null;
  sequenceRouteLoading?: boolean;
  isLoading: boolean;
  imageryRepresentative?: boolean;
  sequenceRouteProgress?: string | undefined;
  selectionImageOpen?: boolean;
  selectionError?: string | undefined;
  selectionRetryAt?: number;
  selectionCanRetry?: boolean;
  hasTimeTravel: boolean;
  nearbyLoading?: boolean;
}
type Timing = ReturnType<SequencePerformance['begin']>;
type Retry = { sequenceId: string; imageId: string; clickPoint?: { lon: number; lat: number }; nearestToClick?: boolean };
type Cancellable = { cancel(): void };

/** Session-only hints. A preview by itself cannot establish viewer availability.
 * The SDK uses 2048 for panoramas, which the hover query deliberately omits. */
export class CaptureAvailability {
  private entries = new Map<string, { until: number; reason: 'metadata' | 'sdk' }>();
  constructor(private readonly now = Date.now) {}
  clear(): void { this.entries.clear(); }
  forget(id: string): void { this.entries.delete(id); }
  peekReason(id: string) {
    const entry = this.entries.get(id);
    return entry && entry.until > this.now() ? entry.reason : undefined;
  }
  reason(id: string) {
    const entry = this.entries.get(id);
    if (!entry) return;
    if (entry.until > this.now()) return entry.reason;
    this.entries.delete(id);
  }
  remember(id: string, reason: 'metadata' | 'sdk'): void {
    this.entries.delete(id);
    this.entries.set(id, { reason, until: this.now() + 30000 });
    if (this.entries.size > 64) this.entries.delete(this.entries.keys().next().value!);
  }
  observe(id: string, data: { id?: unknown; error?: unknown; is_pano?: unknown;
    thumb_256_url?: unknown; thumb_1024_url?: unknown } | null): void {
    if (!data || data.error || String(data.id) !== id) return;
    if (data.is_pano === false && data.thumb_256_url === null && data.thumb_1024_url === null) {
      this.remember(id, 'metadata');
    } else if (data.is_pano === false && typeof data.thumb_1024_url === 'string' && data.thumb_1024_url.trim()) {
      this.forget(id);
    }
  }
}

/** Live capabilities for one foreground selection. Existing owners retain data, cancellation and presentation lifetimes. */
export interface SequenceOpeningHost<Viewer extends SequenceOpeningViewer, View extends object, Graphic extends { attributes?: { image_id?: unknown } }> {
  alignOpeningPanorama?(viewer: Viewer, image: OpeningImage, bearing: number): void;
  readonly state: Readonly<Pick<OpeningState, 'sequenceImages' | 'imageId' | 'sequenceId' | 'selectionRetryAt'> & {
    sequenceRouteLoading?: boolean;
    turboModeActive?: boolean;
    isElevationProfileActive?: boolean;
    jimuMapView?: { view: View } | null;
  }>;
  readonly viewer: Viewer | null;
  readonly routeOverlayVisible: boolean;
  readonly nearbyDiscovery: Cancellable | null;
  readonly stopRoutePreview: (() => void) | null;
  sharedStartupImageId: string | null;
  sharedStartupBearing: number | null;
  isFlyInActive: boolean;
  selectionRequestId: number;
  localSequenceDeferredRequest: number | null;
  selectionAbort: AbortController | null;
  readonly liveSequenceFrames: Pick<LiveSequenceFrames, 'sequenceId' | 'complete' | 'current' | 'find' | 'cancelPending' | 'beginSelection' | 'remember' | 'begin' | 'finish'>;
  readonly liveSequenceLine: { sequenceId: string } | null;
  readonly liveFrameDetails: { clear(): void };
  readonly timeTravelAvailability: { clear(): void; cancelUnless?(id: string): void } | null;
  readonly cachedSequencePreview: { clear(): void } | null;
  lastSuccessfulSelection: SelectionSnapshot | null;
  selectionRetry: Retry | null;
  currentGreenGraphic: Graphic | null;
  userPaused: boolean;
  readonly currentImageBearing: { select(viewer: Viewer | null, id: string, nearest: boolean): void; image(viewer: Viewer, id: string): void } | null;
  readonly nativeSequenceSelection: { select(id: null): unknown };
  readonly sequencePerformance: Pick<SequencePerformance, 'begin' | 'count'> | null;
  imageSequenceTiming: Timing | undefined;
  reportHiddenOpening?(): void;
  retryImageMessage?(): string;
  missingPreview?(id: string): boolean;
  readonly availability?: CaptureAvailability;
  reportAvailability?(event: 'avoidedMissingAsset' | 'avoidedRepeatedFailure' | 'sdkFailureRemembered' | 'missingPreviewOpened' | 'missingPreviewTargetAbsent' | 'missingPreview404'): void;
  recoveryBlocked(): boolean;
  imageryOpeningRequest: number | null;
  readonly placesExploreAbort: AbortController | null;
  readonly places: { controller: { sync(): void } } | null;
  readonly backgroundRequests: { setPaused(paused: boolean): void } | null;
  readonly reverseAddressEnrichment: Cancellable;
  readonly detectionAbort: AbortController | null;
  readonly accessToken: string;
  readonly profileConfirmedViewer: Viewer | null;
  readonly profileConfirmedImageId: string | null;
  readonly lastBearing: number;
  readonly coneLengths: readonly number[];
  readonly coneSpreads: readonly number[];
  readonly zoomStepIndex: number;
  readonly sequenceCoordsCache: Record<string, SequenceCoordinate[]>;
  commit<Key extends keyof OpeningState>(update: Pick<OpeningState, Key> | (() => Pick<OpeningState, Key> | null), after?: () => void): void;
  stopMapAnimation(): void;
  highlightNearbyPin(image: null): void;
  clearGreenPulse(): void;
  clearConeGraphics(): void;
  clearElevationProfile(): void;
  nearestCoverageImage(sequence: string, point: { lon: number; lat: number }, signal: AbortSignal): Promise<string | null | undefined>;
  getSequencesInBBox(lon: number, lat: number, token: string): Promise<{ sequenceId: string; images: { id: string; dist: number }[] }[]>;
  ensureImageViewer(image: string): void;
  waitForSequencePaint(signal: AbortSignal): Promise<unknown>;
  updateNativeSequenceSelection(): void;
  getSelectedImageCoords(sequence: string, image: string, signal: AbortSignal): Promise<SequenceCoordinate>;
  checkForTimeTravel(image: string, opened?: OpeningImage | null): unknown;
  drawPulsingPoint(lon: number, lat: number, color: number[], image: string): Graphic | null;
  refreshSequenceMarkerWindow(): Promise<unknown>;
  drawPoint(lon: number, lat: number): void;
  updateProfileIndicator(): void;
  drawCone(lon: number, lat: number, bearing: number, length: number, spread: number): void;
  clearActiveSequenceGraphics(sequence: string, preserve: boolean): void;
  clearActiveSequenceLayer(): void;
  prepareDemandSequence(sequence: string, request: number, controller: AbortController, view: View): Promise<unknown>;
  translate(message: string): string;
}

// Match the observed SDK failure narrowly. Never log the exception text.
function isNullPipe(error: unknown): boolean {
  const e = error as { name?: string; message?: string; code?: unknown; status?: unknown;
    response?: unknown; cause?: unknown } | null;
  return e?.name === 'TypeError' && e.message === "Cannot read properties of null (reading 'pipe')" &&
    e.status == null && e.code == null && e.response == null && e.cause == null;
}

// SDK promises do not take an AbortSignal. Release this selection immediately
// on abort and ignore any later SDK settlement. Bound the current-image probe.
async function recoveryWait<T>(signal: AbortSignal, work?: () => Promise<T>, delay?: number): Promise<T | undefined> {
  if (signal.aborted) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stop!: () => void;
  const cancelled = new Promise<undefined>(resolve => {
    stop = () => resolve(undefined);
    signal.addEventListener('abort', stop, { once: true });
    if (delay !== undefined) timer = setTimeout(stop, delay);
  });
  try {
    return await (work ? Promise.race([work(), cancelled]) : cancelled);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', stop);
  }
}

/** Open one capture before optional route/metadata work, rejecting superseded selection and view results.
 * Request ownership, recovery and metrics retain their original order. The caller supplies live owners;
 * no additional route enumeration, cache, request queue or SDK subscription is created here.
 * @param sequenceId Coverage or associated-image sequence context.
 * @param startImageId Exact capture, or representative capture when nearest-to-click resolution is requested.
 * @param clickPoint Optional WGS84 marker/resolution anchor.
 * @param representative Whether initial UI marks this capture as representative.
 * @param nearestToClick Resolve a line pick locally before opening imagery.
 * @param clickStartedAt Existing performance-clock start time, when supplied by the caller.
 * @param host Live selection, viewer and presentation capabilities.
 */
export async function openSequence<Viewer extends SequenceOpeningViewer, View extends object, Graphic extends { attributes?: { image_id?: unknown } }>(
  sequenceId: string, startImageId: string, clickPoint: { lon: number; lat: number } | undefined,
  representative: boolean, nearestToClick: boolean, clickStartedAt: number | undefined,
  host: SequenceOpeningHost<Viewer, View, Graphic>, panoramaBearing?: number): Promise<void> {
    const shouldSkip = (id: string) => {
      if (!host.availability || (host.viewer && host.lastSuccessfulSelection?.imageId === id)) return false;
      const reason = host.availability.reason(id);
      if (!reason) return false;
      host.reportAvailability?.(reason === 'metadata' ? 'avoidedMissingAsset' : 'avoidedRepeatedFailure');
      return true;
    };
    const unavailableMessage = () => host.translate("This image is unavailable. Choose another point.");
    // Do not disturb the current image, marker, route or camera for a known miss.
    // In-flight selections still go through cancellation and rollback below.
    if (!nearestToClick && host.imageryOpeningRequest == null && host.state.jimuMapView &&
        shouldSkip(String(startImageId))) {
      host.selectionRetry = { sequenceId, imageId: startImageId, clickPoint };
      host.commit({ selectionImageOpen: false, selectionError: unavailableMessage(),
        selectionCanRetry: true, selectionRetryAt: undefined });
      return;
    }
    host.nearbyDiscovery?.cancel();
    host.highlightNearbyPin?.(null);
    host.stopRoutePreview?.();
    if (host.sharedStartupImageId && String(startImageId) !== host.sharedStartupImageId) {
      host.sharedStartupImageId = null; host.sharedStartupBearing = null; host.isFlyInActive = false;
      host.stopMapAnimation();
    }
    // Reuse completed geometry in its current view. Other selections open first,
    // then reuse cached geometry or request only a nearby coordinate window.
    const loadedSequence = host.state.sequenceImages;
    const reuseLoadedRoute = !nearestToClick && !!host.viewer &&
      host.state.sequenceId === sequenceId && !host.state.sequenceRouteLoading &&
      host.lastSuccessfulSelection?.sequenceImages === loadedSequence &&
      host.lastSuccessfulSelection?.sequenceId === sequenceId &&
      (host.state.turboModeActive || host.routeOverlayVisible) &&
      host.liveSequenceFrames.sequenceId === sequenceId && host.liveSequenceFrames.complete === loadedSequence &&
      host.liveSequenceLine?.sequenceId === sequenceId && !!host.liveSequenceFrames.find(String(startImageId));
    host.imageSequenceTiming?.mark?.('superseded');
    const requestId = ++host.selectionRequestId;
    host.localSequenceDeferredRequest = requestId;
    host.selectionAbort?.abort(); host.liveSequenceFrames.cancelPending(); host.liveFrameDetails.clear();
    if (String(host.state.imageId) !== String(startImageId)) {
      const travel = host.timeTravelAvailability;
      if (travel?.cancelUnless) travel.cancelUnless(String(startImageId));
      else travel?.clear();
    }
    host.cachedSequencePreview?.clear();
    const controller = new AbortController(); host.selectionAbort = controller;
    const previous = host.viewer ? host.lastSuccessfulSelection : null;
    host.selectionRetry = { sequenceId, imageId: startImageId, clickPoint, nearestToClick };
    const current = () => requestId === host.selectionRequestId && !controller.signal.aborted && host.state.jimuMapView?.view === jimuMapView?.view;
    if (host.currentGreenGraphic?.attributes?.image_id !== String(startImageId)) host.clearGreenPulse();
    host.userPaused = true;
    host.currentImageBearing?.select(host.viewer, String(startImageId), nearestToClick);
    host.clearConeGraphics();
    // Cancelled highlight jobs keep their already-painted graphics. Retire the
    // old selected role now, before awaiting image navigation, without touching
    // coverage styles or the geometry cache. Same-sequence navigation reuses it.
    if (host.state.turboModeActive && host.state.sequenceId && host.state.sequenceId !== sequenceId) void host.nativeSequenceSelection.select(null);

    const { jimuMapView } = host.state;
    if (!jimuMapView) return;
    const hidden = typeof document !== 'undefined' && document.visibilityState !== 'visible';
    if (hidden) host.reportHiddenOpening?.();
    const imageTiming = hidden
      ? undefined : host.sequencePerformance?.begin('click-image', clickStartedAt);
    host.imageSequenceTiming = imageTiming;
    host.sequencePerformance?.count('clicks');
    host.imageryOpeningRequest = requestId;
    host.placesExploreAbort?.abort(); host.places?.controller.sync();
    host.backgroundRequests?.setPaused(true);
    host.reverseAddressEnrichment.cancel();
    host.detectionAbort?.abort();

    if (clickPoint && Number.isFinite(clickPoint.lon) && Number.isFinite(clickPoint.lat)) {
      host.drawPulsingPoint(clickPoint.lon, clickPoint.lat, [0, 255, 0, 1], startImageId);
    }
    host.commit({ ...(host.state.selectionRetryAt ? { selectionRetryAt: undefined } : {}), nearbyLoading: false, isLoading: true, imageryRepresentative: representative && !nearestToClick, sequenceRouteProgress: undefined, sequenceRouteLoading: false, selectionError: undefined, selectionCanRetry: false });

    if (host.state.isElevationProfileActive && !reuseLoadedRoute) host.clearElevationProfile();

    let missingPreview = false;
    let targetAbsent = false;
    let guarded = false;
    let imageOpened = false;
    let viewerTiming: ReturnType<SequencePerformance['begin']> | undefined;
    try {
      // Fetch only the selected image first; full route loading must not block opening imagery.
      // Lines need coordinate resolution; exact image points keep their fast opening path.
      if (nearestToClick && clickPoint && Number.isFinite(clickPoint.lon) && Number.isFinite(clickPoint.lat)) {
        imageTiming?.mark?.('nearest');
        let nearest = await host.nearestCoverageImage(sequenceId, clickPoint, controller.signal);
        if (!current()) return;
        if (!nearest) {
          // Resolve only this location; ordinary clicks never enumerate a route.
          imageTiming?.mark?.('fallback');
          const nearby = await host.getSequencesInBBox(clickPoint.lon, clickPoint.lat, host.accessToken);
          if (!current()) return;
          const candidates = nearby.find(candidate => String(candidate.sequenceId) === String(sequenceId))?.images || [];
          nearest = candidates.reduce((best, image) => !best || image.dist < best.dist ? image : best, undefined as typeof candidates[number] | undefined)?.id;

        }
        if (!nearest) throw new Error("No image coordinates are available for this sequence");
        startImageId = nearest;
        host.selectionRetry = { sequenceId, imageId: startImageId };
      }
      if (shouldSkip(String(startImageId))) {
        guarded = true;
        throw new Error('Capture temporarily unavailable');
      }
      imageTiming?.mark?.('prepare');
      // Seed tracking cheaply so the viewer's image event belongs to this request.
      // No Graph coordinate lookup or sequence restyle may delay moveTo.
      host.liveSequenceFrames.beginSelection(sequenceId);
      const seed = host.liveSequenceFrames.complete || [];
      imageTiming?.mark?.('commit');
      await new Promise<void>(resolve => {
        const cancelled = () => resolve(); controller.signal.addEventListener("abort", cancelled, { once: true });
        host.commit(() => !current() ? null : ({
          sequenceImages: seed, imageId: startImageId, sequenceId,
          selectedSequenceId: sequenceId, hasTimeTravel: false
        }), () => {
          controller.signal.removeEventListener("abort", cancelled); resolve();
        });
      });
      if (!current()) return;
      imageTiming?.mark?.('setup');
      imageTiming?.mark?.(host.viewer ? 'existingViewer' : 'newViewer');
      host.ensureImageViewer(startImageId);
      const viewer = host.viewer;
      if (!viewer) throw new Error("Image viewer is not ready");
      // Separate widget dispatch latency from the SDK's image-opening promise.
      if (clickStartedAt !== undefined) host.sequencePerformance?.begin('click-dispatch', clickStartedAt).finish();
      imageTiming?.mark?.('viewer');
      viewerTiming = host.sequencePerformance?.begin('viewer-open');
      const sameImage = previous?.imageId === startImageId;
      imageTiming?.mark?.(sameImage ? 'getImage' : 'moveTo');
      const token = host.accessToken;
      missingPreview = !!host.missingPreview?.(String(startImageId));
      let openedImage: OpeningImage | null;
      try {
        openedImage = sameImage ? await viewer.getImage() : await viewer.moveTo(startImageId);
      } catch (error) {
        if (sameImage || !isNullPipe(error)) throw error;
        imageTiming?.mark?.('sdkNullPipeDetected');
        const eligible = () => current() && host.viewer === viewer && host.accessToken === token &&
          !host.recoveryBlocked() && (typeof document === 'undefined' || document.visibilityState === 'visible');
        const signal = controller.signal;
        let cancelled = false;
        const guard = () => {
          if (eligible()) return;
          cancelled = true;
          throw error;
        };
        try {
          guard();
          await recoveryWait(signal, undefined, 350);
          guard();
          // A synchronous SDK asset error can clear its observable before
          // cacheAssets$ returns. Reopening that same node repeats the error.
          imageTiming?.mark?.('sdkRecoveryAttempted');
          const showing = await recoveryWait(signal, () => viewer.getImage(), 400);
          guard();
          if (!showing || String(showing.id) !== startImageId) {
            targetAbsent = showing !== undefined;
            if (targetAbsent && missingPreview) host.reportAvailability?.('missingPreviewTargetAbsent');
            imageTiming?.mark?.(showing === undefined ? 'sdkProbeTimeout' : 'sdkTargetAbsent');
            throw error;
          }
          openedImage = showing;
          imageTiming?.mark?.('sdkRecoveryAlreadyOpen');
          imageTiming?.mark?.('sdkRecoverySucceeded');
        } catch (failure) {
          imageTiming?.mark?.(cancelled || !current() || host.viewer !== viewer ? 'sdkRecoveryCancelled' : 'sdkRecoveryFailed');
          if (!current()) return;
          if (host.viewer !== viewer || host.accessToken !== token) {
            imageTiming?.mark?.('viewerReplaced');
            return;
          }
          // Keep the normal failure/rollback path, including status-specific messages.
          throw failure;
        }
      }
      if (!current() || host.viewer !== viewer) {
        if (current()) imageTiming?.mark?.('viewerReplaced');
        return;
      }
      imageTiming?.mark?.('afterViewer');
      viewerTiming?.finish();
      imageOpened = true;
      if (String(openedImage?.id) === String(startImageId)) host.availability?.forget(String(startImageId));
      if (missingPreview && String(openedImage?.id) === String(startImageId)) host.reportAvailability?.('missingPreviewOpened');
      if (panoramaBearing !== undefined && openedImage?.cameraType === 'spherical' && String(openedImage.id) === String(startImageId)) {
        try { host.alignOpeningPanorama?.(viewer, openedImage, panoramaBearing); }
        catch { /* The successfully opened capture remains usable at its SDK heading. */ }
      }
      // Give the confirmed image a visible browser frame before optional cache/metadata work.
      host.commit({ isLoading: false, imageryRepresentative: false });
      if (typeof document !== 'undefined' && document.visibilityState === 'visible' && typeof requestAnimationFrame === 'function') {
        imageTiming?.mark?.('paintStart');
        await host.waitForSequencePaint(controller.signal);
        imageTiming?.mark?.('paintEnd');
      }
      if (!current() || host.viewer !== viewer) {
        if (current()) imageTiming?.mark?.('viewerReplaced');
        return;
      }
      // moveTo resolution alone is not proof that its camera has rendered. Reuse only
      // the SDK image event's identity, after the already-existing presentation wait.
      if (host.profileConfirmedViewer === viewer && host.profileConfirmedImageId === String(startImageId) && String(openedImage?.id) === String(startImageId))
        host.currentImageBearing?.image(viewer, String(startImageId));
      imageTiming?.finish();
      host.imageryOpeningRequest = null;

      host.places?.controller.sync();
      host.backgroundRequests?.setPaused(false);
      host.updateNativeSequenceSelection();
      const location = openedImage?.originalLngLat ?? openedImage?.lngLat;
      const selected = location && Number.isFinite(location.lng) && Number.isFinite(location.lat)
        ? { id: startImageId, lon: location.lng, lat: location.lat, captured_at: openedImage!.capturedAt }
        : await host.getSelectedImageCoords(sequenceId, startImageId, controller.signal);
      if (!current()) return;
      host.liveSequenceFrames.remember(sequenceId, [selected]);
      const updatedSequence = host.liveSequenceFrames.complete || [selected];
      host.commit(() => !current() ? null : ({ sequenceImages: updatedSequence }));
      host.checkForTimeTravel(startImageId, openedImage);
      host.currentGreenGraphic = host.drawPulsingPoint(selected.lon, selected.lat, [0, 255, 0, 1], startImageId);

      if (reuseLoadedRoute) {
        host.localSequenceDeferredRequest = null;
        void host.refreshSequenceMarkerWindow();
        host.commit({ isLoading: false, imageryRepresentative: false });
        if (clickPoint) host.drawPoint(clickPoint.lon, clickPoint.lat);
        if (host.state.isElevationProfileActive) host.updateProfileIndicator();
        const active = host.liveSequenceFrames.current || host.liveSequenceFrames.find(host.state.imageId);
        if (active && String(active.id) === String(host.state.imageId)) host.drawCone(active.lon, active.lat, host.lastBearing || 0, host.coneLengths[host.zoomStepIndex], host.coneSpreads[host.zoomStepIndex]);
        host.lastSuccessfulSelection = { sequenceImages: loadedSequence, imageId: host.state.imageId, sequenceId, selectedSequenceId: sequenceId };
        host.selectionRetry = null;
        return;
      }

      if (previous?.sequenceId && previous.sequenceId !== sequenceId) host.clearActiveSequenceGraphics(previous.sequenceId, true);
      host.clearActiveSequenceLayer();
      host.commit({ isLoading: false });
      const active = host.liveSequenceFrames.current || host.liveSequenceFrames.find(host.state.imageId) || selected;
      if (!host.liveSequenceFrames.current && String(active.id) === String(host.state.imageId)) {
        host.drawPulsingPoint(active.lon, active.lat, [0, 255, 0, 1], active.id);
        host.drawCone(active.lon, active.lat, host.lastBearing || 0, host.coneLengths[host.zoomStepIndex], host.coneSpreads[host.zoomStepIndex]);
      }
      host.lastSuccessfulSelection = { sequenceImages: updatedSequence, imageId: active.id, sequenceId, selectedSequenceId: sequenceId };
      void host.prepareDemandSequence(sequenceId, requestId, controller, jimuMapView.view);
    } catch (err) {
      if (!current()) return;
      const failure = err as { status?: number; retryAt?: number; response?: { status?: number };
        cause?: { status?: number; retryAt?: number; response?: { status?: number } } } | null;
      // Only HTTP statuses control retry policy. SDK numeric error codes can overlap.
      const code = [failure?.status, failure?.response?.status, failure?.cause?.status, failure?.cause?.response?.status]
        .find((v): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 400 && v <= 599);
      if (!imageOpened && missingPreview && code === 404) host.reportAvailability?.('missingPreview404');
      if (targetAbsent && host.availability) {
        host.availability.remember(String(startImageId), 'sdk');
        host.reportAvailability?.('sdkFailureRemembered');
      }
      if (!guarded && imageTiming?.mark && !imageOpened) {
        const name = (err as { name?: string } | null)?.name;
        // Never forward exception messages, URLs, arbitrary names or opaque identifiers.
        const known = ['CancelMapillaryError', 'MapillaryError', 'GraphMapillaryError', 'OAuthMapillaryError',
          'ArgumentMapillaryError', 'AbortError', 'TimeoutError', 'NetworkError', 'TypeError', 'Error'];
        imageTiming.mark('sdkErrorName', name && known.includes(name) ? name : 'unknown');
        const detail = err as { code?: unknown; response?: { status?: unknown }; cause?: {
          name?: string; status?: unknown; response?: { status?: unknown }
        } } | null;
        const cause = detail?.cause;
        if (cause?.name && known.includes(cause.name)) imageTiming.mark('sdkCause', cause.name);
        const status = [code, detail?.response?.status, cause?.status, cause?.response?.status, detail?.code]
          .find((v): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 400 && v <= 599);
        if (status !== undefined)
          imageTiming.mark('sdkStatus', String(status));
        if (name === 'MapillaryError') {
          // Only export a fixed category. Error text may contain signed URLs.
          const message = err instanceof Error ? err.message.slice(0, 512) : '';
          const category = status === 429 || /rate limit|too many requests/i.test(message) ? 'rateLimit'
            : status === 401 || status === 403 || /unauthorized|forbidden/i.test(message) ? 'permission'
            : status === 404 || /not found|does not exist/i.test(message) ? 'missing'
            : /timed? ?out/i.test(message) ? 'timeout'
            : /cancel|abort/i.test(message) ? 'cancelled'
            : /network|failed to fetch/i.test(message) ? 'network' : 'unclassified';
          imageTiming.mark('sdkCategory', category);
        }
        const kind = name === 'MapillaryError' || name === 'Error' ? cause?.name ?? name : name;
        if (![401, 403, 404, 429].includes(code ?? -1)) imageTiming.mark('failureDetail', kind === 'AbortError' ? 'abort' : kind === 'TimeoutError' ? 'timeout'
          : kind === 'NetworkError' ? 'network' : status && status >= 500 ? 'server' : 'other');
      }
      imageTiming?.mark?.(guarded ? 'unavailable' : code === 429 ? 'rateLimited' : code === 401 || code === 403 || code === 404 ? 'unavailable' : 'failed');
      host.localSequenceDeferredRequest = null;
      const retryAt = failure?.retryAt ?? failure?.cause?.retryAt;
      const cooldown = code === 429
        ? { selectionRetryAt: retryAt && Number.isFinite(retryAt) && retryAt > Date.now() ? retryAt : Date.now() + 60000 } : {};
      if (imageOpened) {
        host.commit({ ...cooldown, sequenceRouteLoading: false, selectionImageOpen: true, selectionError: host.translate("Image is open, but map tracking could not load. Retry to refresh its location."), selectionCanRetry: true });
        return;
      }
      host.commit({ sequenceRouteLoading: false });
      host.clearGreenPulse(); host.clearConeGraphics();
      if (previous) {
        if (previous.sequenceId) {
          host.liveSequenceFrames.begin(previous.sequenceId, previous.sequenceImages);
          if (host.sequenceCoordsCache[previous.sequenceId] === previous.sequenceImages) host.liveSequenceFrames.finish(previous.sequenceId, previous.sequenceImages);
        }
        host.commit(previous, () => {
          if (!current()) return;
          const image = previous.sequenceImages.find(p => p.id === previous.imageId);
          if (image) {
            host.drawPulsingPoint(image.lon, image.lat, [0, 255, 0, 1], image.id);
            host.drawCone(image.lon, image.lat, host.lastBearing || 0, host.coneLengths[host.zoomStepIndex], host.coneSpreads[host.zoomStepIndex]);
          }
        });
      }
      if (!previous) { host.lastSuccessfulSelection = null; host.commit({ imageId: null, sequenceImages: [], sequenceId: null, selectedSequenceId: null }); }
      const unavailable = code === 401 || code === 403 || code === 404;
      const selectionError = guarded || unavailable || (targetAbsent && missingPreview)
        ? unavailableMessage()
        : targetAbsent && host.retryImageMessage ? host.retryImageMessage()
        : host.translate("Image could not load. Check your connection, retry, or choose another point.");
      host.commit({ ...cooldown, selectionImageOpen: false, selectionError, selectionCanRetry: !unavailable });
    } finally {
      viewerTiming?.cancel();
      if (requestId !== host.selectionRequestId) imageTiming?.mark?.('superseded');
      else if (host.state.jimuMapView?.view !== jimuMapView.view) imageTiming?.mark?.('viewChanged');
      imageTiming?.cancel();
      if (host.imageSequenceTiming === imageTiming) host.imageSequenceTiming = undefined;
      if (requestId === host.selectionRequestId) {
        host.imageryOpeningRequest = null;
        host.places?.controller.sync();
        host.backgroundRequests?.setPaused(false);
        host.commit({ isLoading: false });
      }
    }
}
