import { getSunPosition } from '../../utils/geoUtils';
import type { SolarLayer, SolarMapOverlay, SolarMapView } from './SolarMapOverlay';

interface SolarImage { id: string; lon: number; lat: number; captured_at?: number; }
type SolarPosition = ReturnType<typeof getSunPosition>;
type Constructor<T> = new (properties: any) => T;

/** Bind live context and the existing resource owners; construction starts no SDK work. */
export interface SolarModelHost<Layer extends SolarLayer, View extends SolarMapView<Layer> & { type: string }> {
  enabled(): boolean;
  state(): { isSolarMode: boolean; imageId: string | null; jimuMapView?: { view: View } | null; sequenceImages: readonly SolarImage[] };
  overlay(): SolarMapOverlay<Layer, View>;
  notify(reason: 'missing-timestamp' | 'below-horizon'): void;
  clearPhotoSun(): void;
  currentPhoto?(id: string): SolarImage | undefined;
  loadModules(ids: string[]): Promise<Constructor<Layer>[]>;
  graphic(): Constructor<unknown>;
  viewerSun(sun: SolarPosition): void;
  sceneLighting(view: View, date: Date | null, current: () => boolean): void;
}

/** Compute the photo's solar model and delegate rendering with the original lazy-load guards.
 * Existing owners retain geometry, viewer resources and delayed lighting cancellation.
 */
export async function updateSolarModel<Layer extends SolarLayer, View extends SolarMapView<Layer> & { type: string }>(host: SolarModelHost<Layer, View>): Promise<void> {
  const state = host.state(), solarView = state.jimuMapView?.view;
  if (!host.enabled() || !state.isSolarMode || !solarView) return;
  const imageId = state.imageId;
  const overlay = host.overlay();
  const request = ++overlay.revision;
  const current = () => request === overlay.revision && host.enabled() &&
    host.state().isSolarMode && host.state().jimuMapView?.view === solarView &&
    host.state().imageId === imageId;

  const currentImg = imageId ? host.currentPhoto?.(imageId) ??
    state.sequenceImages.find(image => String(image.id) === String(imageId)) : undefined;
  const stamp = currentImg?.captured_at;
  const photoDate = typeof stamp === 'number' && stamp > 0 && Number.isFinite(stamp) && Number.isFinite(new Date(stamp).getTime()) ? new Date(stamp) : null;
  const sun = currentImg && photoDate ? getSunPosition(photoDate.getTime(), currentImg.lat, currentImg.lon) : null;
  const usableSun = !!sun && sun.altitude > 0;
  if (!usableSun) {
    if (imageId) host.notify(photoDate ? 'below-horizon' : 'missing-timestamp');
    overlay.layer?.removeAll();
    host.clearPhotoSun();
  }

  // ShadowCast is a separate SceneView tool. Open it even when the current
  // image cannot supply a daylight overlay or the imagery renderer is unavailable.
  if (solarView.type === '3d' && current()) host.sceneLighting(solarView, photoDate, current);
  if (!usableSun || !currentImg || !sun || !current()) return;
  const map = solarView.map;
  if (!map) return;
  if (!overlay.layer) {
    const [GraphicsLayer] = await host.loadModules(['esri/layers/GraphicsLayer']);
    if (!current() || solarView.map !== map) return;
    overlay.create(solarView, properties => new GraphicsLayer(properties));
  }
  overlay.prepare(map);
  const Graphic = host.graphic();
  overlay.renderVectors(currentImg, sun, properties => new Graphic(properties));
  host.viewerSun(sun);
}
