import { Presentation, englishPresentation } from '../../i18n/PresentationText';
import { ProfileFrameChart } from './profileIndicator';
import { ProfileFlowDock, useFlowProfile } from './ProfileFlowDock';
import type { ElevationIndicatorWidget } from './profileIndicator';
import { frameDistanceIndex, sameProfileInput } from './profileTracking';
import type { ElevationIndicatorImage } from './profileTracking';

/** Minimal host boundary; constructors are supplied by the Experience Builder SDK loader. */
export interface ElevationProfileView {
  type: string;
  container?: HTMLElement | string | null;
  destroyed?: boolean;
  when?(): PromiseLike<unknown>;
  map?: { ground?: { layers?: { length: number } } } | null;
  ui: { add(widget: any, position: string): unknown; remove(widget: any): unknown; move?(widget: any, position: string): unknown };
}
type ProfileModel = ElevationIndicatorWidget['viewModel'] & {
  profiles: ElevationIndicatorWidget['profiles'];
  view: ElevationProfileView | null;
  input: any;
  highlightEnabled: boolean;
  destroy(): void;
};
type SDKConstructor = new (properties: any) => any;

/** Generate profiles and the frame index from one immutable route snapshot.
 * Confirmed frame changes only update the chart needle; queries are route-owned.
 * SDK sample inspection cannot replace or move the active-image map marker.
 */
export class ElevationProfileController {
  private model: ProfileModel | null = null;
  private terrainSource: { destroy(): void } | null = null;
  private revision = 0;
  private view: ElevationProfileView | null = null;
  private images: readonly ElevationIndicatorImage[] | null = null;
  private pendingImages: readonly ElevationIndicatorImage[] | null = null;
  private chart: ProfileFrameChart | null = null;
  private chartWatch: { remove(): void } | null = null;
  private confirmedImageId: string | null = null;
  private mobileExpanded = false;
  private dock: ProfileFlowDock | null = null;
  constructor(private readonly loadModules: (ids: string[]) => Promise<any[]>, private readonly getGraphic: () => SDKConstructor,
    private readonly getFlowHost: () => HTMLElement | null = () => null, private readonly l10n: Presentation = englishPresentation) {}

  refreshLocale(): void {
    for(const line of this.model?.profiles.toArray() || []) if(line.title) line.title=this.l10n.text(line.title);
    this.chart?.refresh();
  }
  refreshLayout(): void { this.chart?.refreshLayout(); }

  track(imageId: string | null): void {
    this.confirmedImageId = imageId;
    this.chart?.setFrame(imageId);
  }

  async update(view: ElevationProfileView, sequenceImages: readonly ElevationIndicatorImage[], isCurrent: () => boolean): Promise<void | false> {
    if (!view.map || view.destroyed || !isCurrent()) return;
    const map = view.map;
    if (this.view === view && this.images && sameProfileInput(this.images, sequenceImages)) { this.track(this.confirmedImageId); this.refreshLayout(); return; }
    if (this.view === view && this.pendingImages && sameProfileInput(this.pendingImages, sequenceImages)) return;
    const confirmed = this.confirmedImageId;
    this.clear(); this.confirmedImageId = confirmed;
    this.view = view;
    if (sequenceImages.length < 2) return;
    const snapshot = sequenceImages.map(image => ({ id: String(image.id), lon: image.lon, lat: image.lat, computedAltitude: image.computedAltitude, reportedAltitude: image.reportedAltitude }));
    this.pendingImages = snapshot;
    const request = ++this.revision;
    const current = () => request === this.revision && this.view === view && view.map === map && !view.destroyed && isCurrent();
    let stage = "map readiness";
    try {
      await view.when?.();
      if (!current()) return;
      const needsTerrainSource = !map.ground?.layers?.length;
      stage = "SDK modules";
      const [ElevationProfileViewModel, Polyline, geodesicUtils, reactiveUtils, ElevationLayer] = await this.loadModules([
        'esri/widgets/ElevationProfile/ElevationProfileViewModel', 'esri/geometry/Polyline', 'esri/geometry/support/geodesicUtils', 'esri/core/reactiveUtils',
        ...(needsTerrainSource ? ['esri/layers/ElevationLayer'] : []),
      ]);
      if (!current()) return;
      stage = "route geometry";
      const lengths: number[] = [];
      // The SDK uses ellipsoidal geodesic distances for geographic profile input.
      // Build once, in bounded batches; never scan the route during frame playback.
      for (let start = 1; start < snapshot.length; start += 256) {
        if (!current()) return;
        const segments = snapshot.slice(start, start + 256).map((image, offset) => {
          const previous = snapshot[start + offset - 1];
          return new Polyline({ paths: [[[previous.lon, previous.lat], [image.lon, image.lat]]], spatialReference: { wkid: 4326 } });
        });
        lengths.push(...geodesicUtils.geodesicLengths(segments, 'meters'));
        if (start + 256 < snapshot.length) await new Promise(resolve => setTimeout(resolve, 0));
      }
      if (!current()) return;
      const index = frameDistanceIndex(snapshot, lengths);
      if (!(index.total > 0)) return false;
      const Graphic = this.getGraphic();
      // Camera curves use explicit per-frame metadata in the renderer. Native
      // terrain/infrastructure queries share the horizontal path, without fake Zs.
      const polyline = new Polyline({ paths: [snapshot.map(image => [image.lon, image.lat])], hasZ: false, spatialReference: { wkid: 4326 } });
      const inputGraphic = new Graphic({ geometry: polyline });
      if (needsTerrainSource) this.terrainSource = new ElevationLayer({ url: 'https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer' });
      const profiles: any[] = [needsTerrainSource
        ? { type: 'query', source: this.terrainSource, title: this.l10n.text('Terrain Surface'), color: '#2ecc71', viewVisualizationEnabled: false }
        : { type: 'ground', title: this.l10n.text('Terrain Surface'), color: '#2ecc71', viewVisualizationEnabled: false }];
      if (view.type === '3d') profiles.push({ type: 'view', title: this.l10n.text('3D Infrastructure'), color: '#3498db', viewVisualizationEnabled: false });
      const doc = this.getFlowHost()?.ownerDocument ||
        (typeof view.container === 'object' ? view.container?.ownerDocument : null) ||
        (typeof document !== 'undefined' ? document : null);
      if (!doc) return false;
      const renderContainer = doc.createElement('div');
      renderContainer.className = 'mly-elevation-profile-panel';
      stage = "sampling model";
      // SceneView can read updating immediately when the model registers.
      // Finish SDK construction before assigning the view so the sketch tool exists.
      const model: ProfileModel = new ElevationProfileViewModel({ profiles, unit: 'meters', unitOptions: ['meters'] });
      this.model = model;
      model.view = view;
      let samplingFailed = false;
      const presentation = {
        container: renderContainer,
        get profiles() { return model.profiles; },
        viewModel: {
          get progress() { return samplingFailed ? 1 : model.progress; },
          get hoveredChartPosition() { return model.hoveredChartPosition; },
          set hoveredChartPosition(value) { model.hoveredChartPosition = value; },
        },
      };
      stage = "chart mount";
      const container = typeof view.container === 'string' ? doc.getElementById(view.container) : view.container || null;
      this.dock = new ProfileFlowDock(view, presentation, this.getFlowHost);
      const win = doc.defaultView;
      this.dock.place(win ? useFlowProfile(container, this.getFlowHost(), win) : false);
      this.chart = new ProfileFrameChart(presentation, index, {
        container,
        getDock: this.getFlowHost,
        getExpanded: () => this.mobileExpanded,
        setExpanded: expanded => { this.mobileExpanded = expanded; },
        move: mobile => {
          if (view.destroyed || this.model !== model) return;
          try { this.dock?.place(mobile); }
          catch (error) { if (!view.destroyed) console.warn('[Mapillary profile] Could not reposition profile:', error); }
        },
      }, this.l10n);
      this.chart.setFrame(this.confirmedImageId);
      this.images = snapshot;
      const startSampling = () => {
        model.highlightEnabled = false;
        if (!this.chartWatch) this.chartWatch = reactiveUtils.watch(() => [model.progress,
          ...model.profiles.toArray().flatMap(line => [line.visible, line.samples])], () => this.chart?.refresh());
        model.input = inputGraphic;
      };
      try { startSampling(); }
      catch (error) {
        console.warn('[Mapillary profile] sampling setup; retrying:', error);
        setTimeout(() => {
          // The workflow finishes once the panel mounts. The chart owner,
          // rather than that short-lived workflow token, owns sampling.
          if (request !== this.revision || this.model !== model || view.map !== map || view.destroyed) return;
          try { startSampling(); }
          catch (retryError) {
            samplingFailed = true;
            this.chart?.refresh();
            console.warn('[Mapillary profile] sampling setup failed:', retryError);
          }
        }, 250);
      }
    } catch (error) {
      if (request !== this.revision || this.view !== view) return;
      const stillCurrent = current();
      this.clear(view, true);
      if (stillCurrent) throw Object.assign(new Error(`Elevation profile ${stage} failed`), { cause: error });
    } finally {
      if (request === this.revision) this.pendingImages = null;
    }
  }

  /** Always remove from the creating view, including a 2D/3D transfer. */
  clear(_view?: ElevationProfileView, transferring = false): void {
    ++this.revision;
    this.chartWatch?.remove(); this.chartWatch = null;
    this.chart?.dispose(); this.chart = null;
    const model = this.model, dock = this.dock;
    this.dock = null;
    this.model = null; this.view = null; this.images = null; this.pendingImages = null; this.confirmedImageId = null;
    try {
      try { dock?.dispose(); } finally { model?.destroy(); }
    } catch (error) { if (!transferring) throw error; }
    finally { this.terrainSource?.destroy(); this.terrainSource = null; }
  }
}
