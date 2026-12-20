import type { ElevationIndicatorImage } from './profileTracking';

/** Live widget context; route acquisition and profile resources retain their existing owners. */
export interface SequenceProfileHost<View> {
  state(): { jimuMapView?: { view: View } | null; sequenceId: string | null; isElevationProfileActive: boolean };
  enabled(): boolean;
  complete(): readonly ElevationIndicatorImage[] | null;
  ensureRoute(): Promise<unknown>;
  clear(): void;
  disable(): void;
  notifyInsufficientRoute(): void;
  notifyUnavailable(): void;
  update(view: View, images: readonly ElevationIndicatorImage[], current: () => boolean): Promise<void | false>;
  indicator(): void;
  warn(error: unknown): void;
}

function retryableProfileStartup(error: unknown): boolean {
  const name = (error as { name?: string } | null)?.name;
  return name === 'view:no-layerview-for-layer' || name === 'AbortError';
}

/** Resolve the selected route and report failures only for the active view and sequence. */
export async function updateSequenceProfile<View>(host: SequenceProfileHost<View>): Promise<void> {
  const { jimuMapView, sequenceId, isElevationProfileActive } = host.state();
  if (!host.enabled() || !isElevationProfileActive || !jimuMapView || !sequenceId) return;
  const view = jimuMapView.view;
  const current = () => host.enabled() && host.state().isElevationProfileActive &&
    host.state().jimuMapView?.view === view && host.state().sequenceId === sequenceId;
  // Cleanup can fail too. Never re-enter it from the startup failure handler.
  const unavailable = (shortRoute = false) => {
    try {
      host.clear();
      host.disable();
      if (shortRoute) host.notifyInsufficientRoute();
      else host.notifyUnavailable();
    } catch (error) {
      host.warn(error);
    }
  };
  try {
    if (!host.complete()) await host.ensureRoute();
    if (!current()) return;
    const sequenceImages = host.complete();
    if (!sequenceImages) { unavailable(); return; }
    if (sequenceImages.length < 2) {
      unavailable(true); return;
    }
    let created: void | false;
    try {
      created = await host.update(view, sequenceImages, current);
    } catch (error) {
      if (!retryableProfileStartup(error) || !current()) throw error;
      // The route is already available. Let ArcGIS finish its layer-view
      // transition, then retry only the profile initialization once.
      await new Promise<void>(resolve => setTimeout(resolve, 150));
      if (!current()) return;
      created = await host.update(view, sequenceImages, current);
    }
    if (!current()) return;
    if (created === false) { unavailable(); return; }
    host.indicator();
  } catch (error) {
    if (!current()) return;
    host.warn(error);
    unavailable();
  }
}
