import { CoverageHoverResume, type HoverPointerSnapshot } from '../coverage/CoverageHoverResume';
import { CoverageTouchHover } from '../coverage/CoverageTouchHover';
import type { PendingCoverageHover } from '../coverage/PendingCoverageHover';
import type { DelayedHoverStatus } from '../imagery/DelayedHoverStatus';
import { renderMapFeatureHoverLabel } from '../imagery/hoverCard';
import type { PlacesCoordinator } from '../places/PlacesCoordinator';
import type { PlacesVectorLayer } from '../places/PlacesVectorLayer';
import { tilePlace } from '../places/tilePlace';
import { LAYER_IDS } from '../../utils/constants';
import { TURBO_LIMITS } from '../../utils/turboCoverageUtils';
import type { MessageKey } from '../../i18n/messages';

type HoverView = __esri.MapView | __esri.SceneView;
export interface MapHoverPointer extends HoverPointerSnapshot {
  pointerType?: string;
  native?: { clientX?: number; clientY?: number; buttons?: number; pointerType?: string; timeStamp?: number };
}
type Places = Pick<PlacesCoordinator, 'hit' | 'setHover' | 'setMapHover' | 'hoverLabel'>;

/** Live hover-only capabilities; no widget state/props or transport ownership is transferred. */
export interface MapHoverHost {
  hoverForms?(x:number,y:number):boolean;
  readonly suppressScenePointer?: boolean;
  readonly suppressMapPointer?: boolean;
  readonly currentView: HoverView | undefined;
  readonly closed: boolean;
  readonly turboModeActive: boolean;
  touchHover: CoverageTouchHover | null;
  readonly workspaceLocation: { readonly active: boolean } | null;
  hoverResume: CoverageHoverResume | null;
  hoverHandler: ((pointer: MapHoverPointer) => void) | null;
  readonly alignment: { pointer(view: HoverView, point: { x: number; y: number }): void } | null;
  hoverAbort: AbortController | null;
  readonly hoveredScreen: { x: number; y: number } | null;
  leaveCleanup: (() => void) | null;
  readonly places: Places | null;
  readonly tilePlaces: Pick<PlacesVectorLayer, 'version' | 'resolveHover' | 'cancelHover'> | null;
  readonly tooltip: HTMLElement | null;
  detailsTimer: ReturnType<typeof setTimeout> | null;
  hoveredId: string | null;
  samplePointer?(x: number, y: number, at: number): void;
  forgetPointer?(): void;
  readonly reportHover?: (event: string) => void;
  readonly coverageRevision: number;
  readonly coverageLayer: __esri.VectorTileLayer | null;
  readonly previewStatus: Pick<DelayedHoverStatus, 'begin'> | null;
  readonly nerfHover?: { pick(point: { x: number; y: number }, signal: AbortSignal): Promise<boolean> };
  readonly pendingHover: Pick<PendingCoverageHover<HoverView>, 'begin'> | null;
  readonly gpuHover?: (x:number,y:number,radius:number,current:()=>boolean,pin:boolean)=>Promise<boolean>;
  clearGpuHover?():void;
  readonly cloudMap: {
    readonly updating: boolean;
    readonly pending?: Promise<void>;
    clearHover?(): void;
    showHover?(index: number, attrs?: Record<string, unknown>, geometry?: any): void;
    resolveHoverIndex?(attrs: Record<string, unknown>): number;
  } | null;
  readonly cloudRenderer: { readonly selectedIndex: number; setHighlight(index: number): void } | null;
  readonly viewer: { resize(): void; triggerRerender?(): void } | null;
  readonly tilePlacesOwner: Places | null;
  clearTurboHoverDetails(): void;
  clearTurboHover(): void;
  highlightSequenceOnVTL(id: string | null): void;
  pickTurboRepresentative(point: { x: number; y: number }, view: HoverView, signal: AbortSignal, preview: boolean): Promise<__esri.Graphic | null>;
  pickTurboGraphic(point: { x: number; y: number }, view: HoverView, signal: AbortSignal, radius: number): Promise<__esri.Graphic | null>;
  updateTurboHover(graphic: __esri.Graphic, x: number, y: number, dwellMs?: number, pointerAt?: number): void;
  hitTestHoverLayers(view: HoverView, point: { x: number; y: number }): Promise<{ results: any[] }>;
  pickMapFeature(point: { x: number; y: number }, view: HoverView, signal: AbortSignal): Promise<unknown>;
  log(message: string): void;
  placesBusy(): boolean;
  updateTurboPickWarning(message: string, action: 'retry'): void;
  text(key: MessageKey): string;
}

/** Opt-in per-tab measurements. Browser frames are a proxy for presentation,
 * not a GPU frame counter. No pointer coordinates or map content are logged. */
function panDiagnostics(view: HoverView) {
  let mode: string | null;
  try { mode = window.sessionStorage.getItem('mapillaryPan'); } catch { return; }
  if (mode !== 'baseline' && mode !== 'guarded') return;
  let frame = 0, start = 0, last = 0, running = false;
  const empty = () => ({ frames: 0, maxFrameGapMs: 0, longTasks: 0, longTaskMs: 0,
    updatingFrames: 0, pointers: 0, skipped: 0, coverageStarts: 0, coverageDone: 0,
    coverageTotalMs: 0, hoverChecks: 0, peakPendingChecks: 0 });
  let stats = empty(), pending = 0;
  const collect = (entries: PerformanceEntry[]) => {
    for (const entry of entries) if (running && entry.startTime >= start) {
      stats.longTasks++;
      stats.longTaskMs += entry.duration;
    }
  };
  const observer = typeof PerformanceObserver !== 'undefined' &&
    PerformanceObserver.supportedEntryTypes?.includes('longtask')
    ? new PerformanceObserver(list => collect(list.getEntries())) : null;
  const tick = () => {
    const now = performance.now();
    stats.frames++;
    if (view.updating) stats.updatingFrames++;
    stats.maxFrameGapMs = Math.max(stats.maxFrameGapMs, now - last);
    last = now;
    frame = requestAnimationFrame(tick);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    observer?.disconnect();
    running = false;
  };
  return {
    baseline: mode === 'baseline',
    stop,
    transition(stationary: boolean) {
      if (!stationary && !running) {
        stats = empty();
        start = last = performance.now();
        running = true;
        observer?.observe({ entryTypes: ['longtask'] });
        frame = requestAnimationFrame(tick);
      } else if (stationary && running) {
        const now = performance.now(), durationMs = Math.round(now - start);
        collect(observer?.takeRecords() ?? []);
        stop();
        console.info('[Mapillary pan]', { mode, durationMs, ...stats,
          maxFrameGapMs: Math.round(Math.max(stats.maxFrameGapMs, now - last)),
          browserFps: Math.round(1000 * stats.frames / Math.max(1, durationMs)),
          longTasksSupported: !!observer });
      }
    },
    pointer(skip: boolean) {
      if (running) { stats.pointers++; if (skip) stats.skipped++; }
    },
    coverage(work: Promise<unknown>, since: number) {
      if (!running) return;
      const current = stats;
      current.coverageStarts++;
      const done = () => {
        current.coverageDone++;
        current.coverageTotalMs += Math.round(performance.now() - since);
      };
      void work.then(done, done);
    },
    check(work: Promise<unknown>) {
      pending++;
      if (running) {
        stats.hoverChecks++;
        stats.peakPendingChecks = Math.max(stats.peakPendingChecks, pending);
      }
      const done = () => { pending--; };
      void work.then(done, done);
    }
  };
}

/** Bind map-leave/touch/replay cleanup and return the coalesced pointer dispatcher.
 * Coverage starts independently of SDK/detection latency; existing owners retain all requests and status tokens.
 * The caller installs the returned pointer callback after its click handler, preserving listener order.
 */
export function createMapHoverHandler(view: HoverView, host: MapHoverHost): (pointer: MapHoverPointer) => void {
  // Share the queued pointer task with map-leave and touch cleanup.
  let hoverHitTestTimeout: ReturnType<typeof setTimeout> | null = null;

  const diagnostics = panDiagnostics(view);
  let disposed = false;
  let suspended = false;
  const suspend = () => {
    host.cloudMap?.clearHover?.(); host.clearGpuHover?.();
    if (suspended) return;
    suspended = true;
    if (hoverHitTestTimeout !== null) clearTimeout(hoverHitTestTimeout);
    hoverHitTestTimeout = null;
    host.hoverAbort?.abort();
    host.tilePlaces?.cancelHover();
    host.places?.setHover(null);
    host.clearTurboHoverDetails();
  };

  // Hide turbo hover tooltip when mouse leaves the map container
  host.leaveCleanup?.();
  host.leaveCleanup = null;
  const mapContainer = view.container as HTMLElement;
  const hoverResume = new CoverageHoverResume(view, (revision, pointer) => {
    const block = (reason: string) => { host.reportHover?.(reason); return false; };
    if (host.currentView !== view || view.destroyed || !mapContainer || mapContainer.isConnected === false)
      return block('replayViewGone');
    if (host.closed || !host.turboModeActive || host.workspaceLocation?.active) return block('replayInactive');
    if (revision !== host.coverageRevision) return block('replayRevisionChanged');
    if (view.stationary === false || view.interacting) {
      // Readiness may race the motion watcher. Let the final settle event
      // consume the saved pointer, even when the start event was missed.
      suspended = true;
      return block(view.interacting ? 'replayInteracting' : 'replayMoving');
    }
    if (!host.coverageLayer || host.coverageLayer.visible === false ||
        view.map?.findLayerById(LAYER_IDS.COVERAGE_VT) !== host.coverageLayer) return block('replayLayerUnavailable');
    if (mapContainer.ownerDocument?.visibilityState === 'hidden') return block('replayHidden');
    if (pointer.x < 0 || pointer.y < 0 || pointer.x > view.width || pointer.y > view.height)
      return block('replayOutside');
    // Do not revive map hover under an overlaid form, popup or a different container.
    const x = pointer.native?.clientX, y = pointer.native?.clientY;
    if (Number.isFinite(x) && Number.isFinite(y) && typeof mapContainer.ownerDocument?.elementFromPoint === 'function') {
      const bounds = mapContainer.getBoundingClientRect();
      if (Math.abs(x! - bounds.left - pointer.x) > 1 || Math.abs(y! - bounds.top - pointer.y) > 1) return block('replayLayoutChanged');
      const element = mapContainer.ownerDocument.elementFromPoint(x!, y!);
      if (!element || !mapContainer.contains(element)) {
        const kind = !element ? 'occlusionNoElement' :
          element.closest?.('button,input,select,textarea,[role="dialog"],[role="menu"],.esri-popup') ? 'occlusionControl' :
          element.closest?.('.esri-view,.esri-ui,.esri-widget') ? 'occlusionEsri' :
          element.closest?.('iframe,canvas,video') ? 'occlusionMedia' : 'occlusionOther';
        host.reportHover?.(kind);
        return block('replayOccluded');
      }
      if (element.closest('button,input,select,textarea,[role="dialog"],.esri-popup')) return block('replayControl');
    }
    return true;
  }, pointer => host.hoverHandler?.(pointer));
  hoverResume.report = event => host.reportHover?.(event);
  host.hoverResume = hoverResume;
  if (mapContainer) {
    const onMapLeave = () => {
      host.cloudMap?.clearHover?.(); host.clearGpuHover?.();
      host.forgetPointer?.();
      hoverResume.leave();
      host.places?.setHover(null);
      host.tilePlaces?.cancelHover();
      host.hoverAbort?.abort();
      host.clearTurboHoverDetails();
      if (hoverHitTestTimeout) {
        clearTimeout(hoverHitTestTimeout);
        hoverHitTestTimeout = null;
      }
      // Clear tooltip
      if (host.tooltip) {
        host.tooltip.style.display = "none";
      }
      // Clear hover animation
      host.clearTurboHover();

      host.highlightSequenceOnVTL(null);
      // Clear pending tooltip fetch
      if (host.detailsTimer) {
        clearTimeout(host.detailsTimer);
        host.detailsTimer = null;
      }
      host.hoveredId = null;
    };
    const touchHover = new CoverageTouchHover(mapContainer, onMapLeave);
    host.touchHover = touchHover;
    mapContainer.addEventListener("mouseleave", onMapLeave);
    // ArcGIS may release interaction after the stationary transition.
    // Whichever clears last consumes the suspension once.
    const interaction = view.watch?.('interacting', (active: boolean) => {
      if (diagnostics?.baseline || host.currentView !== view) return;
      if (active) suspend();
      else if (suspended && view.stationary !== false) {
        suspended = false;
        hoverResume.settled(view, host.coverageRevision);
      }
    });
    const movement = view.watch?.('stationary', (stationary: boolean) => {
      diagnostics?.transition(stationary);
      if (diagnostics?.baseline || host.currentView !== view) return;
      if (!stationary) {
        suspend();
      } else if (suspended && !view.interacting) {
        // A real pointer move clears suspension and cancels any queued replay.
        suspended = false;
        hoverResume.settled(view, host.coverageRevision);
      }
    });
    host.leaveCleanup = () => {
      host.forgetPointer?.();
      interaction?.remove();
      disposed = true;
      if (host.currentView === view) { host.cloudMap?.clearHover?.(); host.clearGpuHover?.(); }
      movement?.remove();
      diagnostics?.stop();
      touchHover.dispose();
      if (host.touchHover === touchHover) host.touchHover = null;
      hoverResume.dispose();
      if (host.hoverResume === hoverResume) { host.hoverResume = null; host.hoverHandler = null; }
      mapContainer.removeEventListener("mouseleave", onMapLeave);
      if (hoverHitTestTimeout) clearTimeout(hoverHitTestTimeout);
    };
  }

  // Keep lifecycle cleanup and map navigation intact in the comparison.
  if ((host.suppressScenePointer && view.type === '3d') || (host.suppressMapPointer && view.type === '2d'))
    return () => host.reportHover?.('scenePointerSkipped');
  return (evt) => {
    if (host.touchHover?.shouldIgnore(evt)) return;
    if (host.workspaceLocation?.active) return;
    const pointerAt = performance.now();
    const pressed = !!evt.native?.buttons;
    if (pressed) host.forgetPointer?.();
    else if (host.turboModeActive && view.zoom >= 6 && view.zoom < 14 && evt.native?.pointerType === 'mouse')
      host.samplePointer?.(evt.x, evt.y, pointerAt);
    const blocked = !diagnostics?.baseline && (pressed || view.interacting || view.stationary === false);
    diagnostics?.pointer(!!blocked);
    if (blocked) {
      suspend();
      // A drag position is not a hover target. Preserve unpressed pointers
      // for the existing guarded coverage-ready replay after wheel navigation.
      if (pressed) host.hoverResume?.leave();
      else host.hoverResume?.move(evt);
      return;
    }
    const dwellMs = host.hoverResume?.move(evt, !suspended && view.zoom >= 14 && host.turboModeActive);
    suspended = false;
    host.alignment?.pointer(view, { x: evt.x, y: evt.y });
    // Publish the successor first. Only pointer replacement can hand an in-flight
    // detection tile to the next pick. Leave, pan and shutdown still cancel.
    const previous = host.hoverAbort;
    const hoverController = new AbortController();
    host.hoverAbort = hoverController;
    previous?.abort();
    if (host.hoveredScreen && (evt.x - host.hoveredScreen.x) ** 2 + (evt.y - host.hoveredScreen.y) ** 2 > (view.zoom < 14 ? TURBO_LIMITS.pickRadiusPx : TURBO_LIMITS.hoverRadiusPx) ** 2) {
      host.clearTurboHoverDetails();
    }
    if (hoverHitTestTimeout) {
      clearTimeout(hoverHitTestTimeout);
    }

    if(host.hoverForms?.(evt.x,evt.y))return;

    // Capture exact screen coordinates for the deferred hitTest
    const rect = evt.native?.clientX != null && evt.native?.clientY != null ? undefined : (view.container as HTMLElement)?.getBoundingClientRect();
    const globalX = evt.native?.clientX ?? ((rect?.left || 0) + evt.x);
    const globalY = evt.native?.clientY ?? ((rect?.top || 0) + evt.y);
    const screenPoint = { x: evt.x, y: evt.y };

    // Coalesce queued pointer events without waiting for the pointer to stop.
    // Coverage picking runs independently of SDK/object hit-test latency.
    hoverHitTestTimeout = setTimeout(async () => {
      try {
        if (hoverController.signal.aborted || host.currentView !== view) return;
        if (!diagnostics?.baseline && (view.interacting || view.stationary === false)) {
          suspend();
          return;
        }
        const nerfHover = host.nerfHover;
        if (nerfHover) {
          const ownsHover = await nerfHover.pick(screenPoint, hoverController.signal);
          if (hoverController.signal.aborted || host.currentView !== view) return;
          if (ownsHover) {
            host.cloudMap?.clearHover?.(); host.clearGpuHover?.();
            host.clearTurboHoverDetails();
            host.places?.setHover(null);
            host.tilePlaces?.cancelHover();
            return;
          }
        }
        const finishCoveragePreview = host.turboModeActive && host.coverageLayer
          ? host.previewStatus?.begin(hoverController.signal, view.zoom < 14 ? 100 : undefined) : undefined;
        const finishPending = host.turboModeActive && host.coverageLayer
          ? host.pendingHover?.begin(view, screenPoint, hoverController.signal, pointerAt) : undefined;
        const since = diagnostics ? performance.now() : 0;
        const coverage = host.turboModeActive && host.coverageLayer
          ? (view.zoom < 14
            ? host.pickTurboRepresentative(screenPoint, view, hoverController.signal, true)
            : host.pickTurboGraphic(screenPoint, view, hoverController.signal, TURBO_LIMITS.hoverRadiusPx))
          : Promise.resolve(null);
        if (diagnostics && host.turboModeActive && host.coverageLayer) diagnostics.coverage(coverage, since);
        let featureOwnsHover = false;
        const coverageFeedback = coverage.then(picked => {
          finishPending?.();
          if (hoverController.signal.aborted || featureOwnsHover || host.currentView !== view) return;
          if (picked) host.updateTurboHover(picked, globalX, globalY, dwellMs, pointerAt);
          else host.clearTurboHoverDetails();
        }).catch(() => { if (!hoverController.signal.aborted && !featureOwnsHover) host.clearTurboHoverDetails(); }).finally(() => { finishPending?.(); finishCoveragePreview?.(); });
        const gpu=host.gpuHover;
        if (gpu) void gpu(screenPoint.x,screenPoint.y,5,
          ()=>!disposed && !hoverController.signal.aborted && host.currentView===view,false);
        const startingCloud = host.cloudMap;
        const startingTask = startingCloud?.pending;
        const editingAtPick = startingCloud?.updating;
        const check = host.hitTestHoverLayers(view, screenPoint);
        diagnostics?.check(check);
        const hit = await check;
        if (hoverController.signal.aborted || host.currentView !== view) return;

        // 1. POINT CLOUD HOVER SYNC (Dual-Hover Feature)
        const cloud = host.cloudMap;
        const syncCloud = (results: any[]) => {
          const renderer = host.cloudRenderer;
          if (disposed || (!renderer && !cloud?.showHover)) return;
          const point = results.find(r => (r.layer || r.graphic?.layer)?.id === "point-cloud-layer");
          const attrs = point?.graphic?.attributes;
          const idx = !attrs || cloud?.updating ? -1 : cloud?.resolveHoverIndex
            ? cloud.resolveHoverIndex(attrs)
            : attrs.pointIndex ?? attrs.pointindex ?? ((attrs.ObjectID ?? attrs.objectid ?? 0) - 1);
          if (view.type === "3d") cloud?.showHover?.(idx, attrs, point?.graphic?.geometry);
          if (!renderer || renderer.selectedIndex === idx) return;
          renderer.setHighlight(idx);
          const viewer = host.viewer;
          if (viewer?.triggerRerender) viewer.triggerRerender();
          else viewer?.resize();
        };
        const stale = cloud !== startingCloud || editingAtPick || cloud?.pending !== startingTask;
        if (!gpu && !host.gpuHover) syncCloud(stale ? [] : hit.results);
        // Only retry the SDK hit, without restarting coverage, card or detection work.
        if (!gpu && cloud?.pending && (stale || cloud.updating) && host.cloudRenderer) {
          const current = () => !hoverController.signal.aborted && host.currentView === view &&
            host.cloudMap === cloud;
          const pending = cloud.pending;
          void pending.then(async () => {
            if (!current()) return;
            // A second filter edit can supersede the first while the pointer rests.
            const latest = cloud.pending;
            if (latest !== pending) await latest;
            if (!current() || cloud.updating || latest !== cloud.pending) return;
            const replay = await host.hitTestHoverLayers(view, screenPoint);
            if (current() && !cloud.updating && latest === cloud.pending) syncCloud(replay.results);
          }).catch(() => { /* Optional hover feedback must not interrupt exploration. */ });
        }

        // 2. STANDARD OBJECT / TRAFFIC SIGN HOVER LOGIC
        const obj = hit.results.find((r: any) => {
          const l = r.layer || (r.graphic && r.graphic.layer);
          return l && (l.id === LAYER_IDS.OBJECTS_FL || l.id === LAYER_IDS.TRAFFIC_SIGNS_FL);
        });

        // Optional detection failures must not dismiss independently successful
        // imagery hover. A successful feature still owns the tooltip below.
        const mapFeature = obj || await host.pickMapFeature(screenPoint, view, hoverController.signal).catch(() => {
          if (!hoverController.signal.aborted && host.currentView === view)
            host.log("[Hover] Optional feature lookup failed; imagery hover remains available.");
          return null;
        });
        if (hoverController.signal.aborted || host.currentView !== view) return;
        if (mapFeature && (mapFeature as any).graphic) {
          host.places?.setHover(null);
          featureOwnsHover = true;
          host.clearTurboHoverDetails();
          const attrs = (mapFeature as any).graphic.attributes || {};
          if (host.tooltip) {
            const bounds = view.container?.getBoundingClientRect() || { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
            renderMapFeatureHoverLabel(host.tooltip, attrs.name || attrs.value || "Map feature", bounds, globalX, globalY);
          }
          return; // Stop here, don't trigger Turbo hover
        }

        let place = host.places?.hit(hit.results);
        let nativeNearbyCount = 0;
        const nativeHoverSource = host.tilePlaces, nativeHoverOwner = host.places;
        const nativeHoverVersion = nativeHoverSource?.version;
        const nativeHoverCurrent = () => !hoverController.signal.aborted && host.currentView === view &&
          host.tilePlaces === nativeHoverSource && host.places === nativeHoverOwner && nativeHoverSource?.version === nativeHoverVersion;
        if (!place && nativeHoverSource && nativeHoverOwner === host.tilePlacesOwner && !host.placesBusy()) {
          // Keep existing image-dot hover responsive and authoritative.
          const coverageHit = await coverage.catch(() => null);
          if (!nativeHoverCurrent()) return;
          if (!coverageHit) {
            const nativeHit = await nativeHoverSource.resolveHover(screenPoint, hoverController.signal);
            if (!nativeHoverCurrent()) return;
            place = nativeHit ? tilePlace(nativeHit.attributes, nativeHit.geometry) : null;
            nativeNearbyCount = nativeHit?.candidates?.length || 0;
            nativeHoverOwner?.setMapHover(place);
          }
        }
        if (place && !hoverController.signal.aborted) {
          featureOwnsHover = true;
          host.clearTurboHoverDetails();
          host.places?.setHover(place.id);
          if (host.tooltip) {
            const bounds = view.container?.getBoundingClientRect() || { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
            renderMapFeatureHoverLabel(host.tooltip, host.places?.hoverLabel(place, nativeNearbyCount) || place.name, bounds, globalX, globalY);
          }
          return;
        }
        host.places?.setHover(null);
        await coverageFeedback;
      } catch (err) {
        if (!hoverController.signal.aborted) {
          host.places?.setHover(null);
          host.clearTurboHoverDetails();
          if (host.turboModeActive && host.currentView === view) host.updateTurboPickWarning(host.text('appImageLookupCouldNotLoadCheckYourConnectionAnd'), "retry");
        }
      }
    }, 0); // Process the latest queued pointer position.
  };

}
