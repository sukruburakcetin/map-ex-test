import { pointCloudMapLayerProperties } from './pointCloudMapPolicy';
import type { PointCloudFeature } from '../../utils/pointCloudUtils';

/** Minimal scene-layer surface. The runtime binds the actual ArcGIS SDK factory. */
export interface PointCloudMapResource {
  destroyed?: boolean;
  visible?: boolean;
  legendEnabled?: boolean;
  renderer: unknown;
  destroy(): void;
}
export interface PointCloudMapView<L> {
  destroyed?: boolean;
  map?: { add(layer: L): unknown; remove(layer: L): unknown } | null;
}
export interface PointCloudEditConfirmation { objectId?: number | null; error?: unknown; }
export interface PointCloudEditResults {
  deleteFeatureResults?: PointCloudEditConfirmation[];
  updateFeatureResults?: PointCloudEditConfirmation[];
  addFeatureResults?: PointCloudEditConfirmation[];
}
export interface PointCloudMapEdits {
  deleteFeatures?: PointCloudFeature[];
  updateFeatures?: PointCloudFeature[];
  addFeatures?: PointCloudFeature[];
}
export interface PointCloudMapUpdate<V, R> {
  request: number;
  view: V;
  result: R;
  features: PointCloudFeature[];
  renderer: unknown;
  definitionExpression: string;
  silent: boolean;
}
export interface PointCloudMapDependencies<L, V, R> {
  createHoverMarker?(view: V, layer: L): {
    show(geometry: PointCloudFeature['geometry']): void;
    hide(): void;
    destroy(): void;
  };
  createLayer(properties: Record<string, unknown>): L;
  attachLayer?(map: NonNullable<V['map']>, layer: L): void;
  detachLayer?(map: NonNullable<V['map']>, layer: L): void;
  applyEdits(layer: L, edits: PointCloudMapEdits): PromiseLike<PointCloudEditResults>;
  readView(): V | null | undefined;
  diff(previous: Map<number, PointCloudFeature>, next: PointCloudFeature[]): Required<PointCloudMapEdits>;
  onSummary(result: R, count: number): void;
  onLayerReady(): void;
  onSettled(): void;
  onToast(count: number): void;
  onError(error: unknown): void;
  yieldEdits(): Promise<void>;
}

/** Owns scene-layer identity, serialized SDK edits and confirmed point-ID maps.
 * Geometry and display policy are prepared by separate feature helpers. Adaptive,
 * ring, acquisition and viewer resources have independent owners. This owner adds no requests or
 * independent scheduling: the existing zero-delay yield remains one per edit chunk.
 */
export class PointCloudMapLayer<L extends PointCloudMapResource, V extends PointCloudMapView<L>, R> {
  private currentLayer: L | null = null;
  private currentView: V | null = null;
  private currentMap: V['map'] = null;
  private request = 0;
  private editing = false;
  private task: Promise<void> = Promise.resolve();
  private features = new Map<number, PointCloudFeature>();
  private indexByOriginal = new Map<number, number>();
  private viewerObjectIds: number[] = [];

  private marker?: ReturnType<NonNullable<PointCloudMapDependencies<L, V, R>['createHoverMarker']>>;
  private hoverId: number | null = null;
  private pinnedId: number | null = null;

  setSelectedObjectId(id: number | null): void {
    this.pinnedId = id;
    if (id === this.hoverId) this.clearHover();
  }

  clearHover(): void {
    if (this.hoverId === null) return;
    this.hoverId = null;
    this.marker?.hide();
  }

  private releaseMarker(): void {
    this.hoverId = this.pinnedId = null;
    this.marker?.destroy();
    this.marker = undefined;
  }

  showHover(index: number, attrs?: Record<string, unknown>, hitGeometry?: PointCloudFeature['geometry']): void {
    const view = this.currentView, layer = this.currentLayer;
    const id = this.viewerObjectIds[index];
    if (!view || view.destroyed || view.map !== this.currentMap || this.dependencies.readView() !== view ||
        !layer || layer.destroyed || layer.visible === false || this.editing || !Number.isFinite(id) ||
        id === this.pinnedId) return this.clearHover();
    if (this.hoverId === id) return;
    const original = attrs?.originalIndex ?? attrs?.originalindex;
    const geometry = typeof original === 'number' ? this.features.get(original + 1)?.geometry : hitGeometry;
    if (!geometry) return this.clearHover();
    try {
      this.marker ??= this.dependencies.createHoverMarker?.(view, layer);
      if (!this.marker) return;
      this.marker.show(geometry);
      this.hoverId = id;
    } catch {
      // An unavailable scene overlay must never interrupt photo hover.
      this.clearHover();
    }
  }

  /** Bind live host readers and SDK operations once; do not pass the Widget itself. */
  constructor(private readonly dependencies: PointCloudMapDependencies<L, V, R>) {}

  /** Current SDK layer and its creating view are borrowed for hit tests/adaptive display. */
  get layer(): L | null { return this.currentLayer; }
  /** Creating view for original-map cleanup and adaptive-display ownership checks. */
  get view(): V | null { return this.currentView; }

  /** True while the newest requested map update is pending or preparing geometry. */
  get updating(): boolean { return this.editing; }

  /** Queue barrier used by acquisition to wait for outstanding SDK edits, including after clear. */
  get pending(): Promise<void> { return this.task; }

  /** Mark the scene busy before synchronous feature preparation, preserving hover gating. */
  beginUpdate(): number { this.clearHover(); this.editing = true; return ++this.request; }

  /** Reject queued work on view transfer without changing layer/index identity yet.
   * In-flight applyEdits cannot be aborted; confirmation reconciliation still uses
   * the live layer/result/view predicate, exactly as before this extraction.
   */
  invalidate(): void { this.originalHeights = undefined; this.releaseMarker(); ++this.request; }

  /** Resolve filtered viewer indices to confirmed SDK ObjectIDs; omit unconfirmed points.
   * originalIndex + 1 is a logical ID, while an assigned ObjectID may differ.
   */
  objectIds(indices: readonly number[]): number[] {
    return indices.map(index => this.viewerObjectIds[index]).filter(Number.isFinite);
  }

  /** ObjectIDs are assigned by ArcGIS. A filtered index can change during an edit. */
  resolveHoverIndex(attrs: Record<string, unknown>): number {
    if (this.editing) return -1;
    const original = attrs.originalIndex ?? attrs.originalindex;
    const objectId = attrs.ObjectID ?? attrs.objectid ?? attrs.OBJECTID;
    const filtered = attrs.pointIndex ?? attrs.pointindex;
    let index: number;
    if (typeof original === 'number') index = this.indexByOriginal.get(original + 1) ?? -1;
    else if (typeof filtered === 'number') index = filtered;
    else if (typeof objectId === 'number') index = this.viewerObjectIds.indexOf(objectId);
    else return -1;
    const confirmed = this.viewerObjectIds[index];
    return Number.isInteger(index) && Number.isFinite(confirmed) &&
      (objectId == null || objectId === confirmed) ? index : -1;
  }

  private originalHeights?: PointCloudFeature[];

  /** Apply a reversible scene-only translation through the same serialized edits as a crop.
   * Only confirmed IDs in the isolated source participate. Keep unrounded original geometry.
   */
  previewHeight(ids?: ReadonlySet<number>, shift = 0, rotate?: (geometry: PointCloudFeature['geometry']) => PointCloudFeature['geometry']): Promise<boolean> {
    const layer = this.currentLayer, view = this.currentView;
    if (!layer || !view || layer.destroyed || view.destroyed || this.dependencies.readView() !== view ||
        view.map !== this.currentMap || !Number.isFinite(shift)) return Promise.resolve(false);
    if (ids) {
      if (this.editing || !ids.size) return Promise.resolve(false);
      if (this.originalHeights && (this.originalHeights.length !== ids.size ||
          !this.originalHeights.every(p => ids.has(p.attributes.ObjectID)))) return Promise.resolve(false);
    }
    if (ids && !this.originalHeights) {
      const originals: PointCloudFeature[] = [];
      for (const feature of this.features.values()) {
        if (ids.has(feature.attributes.ObjectID) && Number.isFinite(feature.geometry?.z)) originals.push(feature);
      }
      if (originals.length !== ids.size) return Promise.resolve(false);
      this.originalHeights = originals;
    }
    const originals = this.originalHeights;
    if (!originals) return Promise.resolve(false);
    const request = this.beginUpdate();
    const live = () => this.currentLayer === layer && !layer.destroyed && !view.destroyed &&
      this.currentView === view && view.map === this.currentMap && this.dependencies.readView() === view;
    const current = () => request === this.request && live();
    const write = async (delta: number, transform = false) => {
      for (let start = 0; start < originals.length; start += 5000) {
        if (!current()) return false;
        const chunk = originals.slice(start, start + 5000).map(point => {
          if (!transform) return point;
          const geometry = rotate ? rotate(point.geometry) : point.geometry;
          return { ...point, geometry: { ...geometry, z: geometry.z + delta } };
        });
        const { updateFeatureResults } = await this.dependencies.applyEdits(layer, { updateFeatures: chunk });
        if (!live()) return false;
        let failed = false;
        chunk.forEach((point, index) => {
          const ack = updateFeatureResults?.[index];
          if (!ack || ack.error || ack.objectId !== point.attributes.ObjectID) failed = true;
          else this.features.set(point.attributes.originalIndex + 1, point);
        });
        if (failed) throw new Error('Incomplete height preview edit');
        if (start + chunk.length < originals.length) await this.dependencies.yieldEdits();
      }
      return current();
    };
    const job = this.task.catch(() => {}).then(async () => {
      try {
        const ok = await write(shift, !!ids);
        if (ok && !ids) this.originalHeights = undefined;
        return ok;
      } catch {
        // A partial SDK response can contain both successful and rejected edits.
        if (current()) {
          try { if (await write(0)) this.originalHeights = undefined; }
          catch { if (current()) this.dependencies.onError(new Error('Some point features could not be updated. Retry the cloud display.')); }
        }
        return false;
      } finally {
        if (current()) this.editing = false;
      }
    });
    this.task = job.then(() => {});
    return job;
  }

  /** Replace/reuse a layer, then serialize delete/update/add edits in 5,000-point chunks.
   * Confirmation records from a superseded update still reconcile into the same
   * live layer before the newest queued diff runs. Only the newest request may
   * clear busy state, restore lasso feedback, notify errors or show a toast.
   */
  update(input: PointCloudMapUpdate<V, R>): void {
    this.originalHeights = undefined; // Full updates diff against confirmed (possibly translated) Z values.
    const { view, result, features, renderer: activeRenderer, request: renderRequest, silent } = input;
    // 1. Initialize layer completely EMPTY to prevent UI lockup
    const map = view.map!;
    const reuse = this.currentLayer && !this.currentLayer.destroyed && this.currentView === view && this.currentMap === map;
    const layer: L = reuse ? this.currentLayer as L : this.dependencies.createLayer(pointCloudMapLayerProperties(activeRenderer, input.definitionExpression, this.currentLayer?.visible));

    layer.legendEnabled = false;
    this.dependencies.onSummary(result, features.length);
    if (!reuse) {
      this.releaseMarker();
      if (this.currentLayer) { this.detachLayer(this.currentLayer); this.currentLayer.destroy(); }
      if (this.dependencies.attachLayer) this.dependencies.attachLayer(map, layer);
      else map.add(layer);
      this.currentLayer = layer; this.currentView = view; this.currentMap = map;
      this.features = new Map();
    }
    this.dependencies.onLayerReady();
    this.indexByOriginal = new Map(features.map(feature => [feature.attributes.originalIndex + 1, feature.attributes.pointIndex]));
    this.viewerObjectIds = features.map(feature => this.features.get(feature.attributes.originalIndex + 1)?.attributes.ObjectID ?? NaN);
    const current = () => this.currentLayer === layer && view.map === map && this.dependencies.readView() === view && !view.destroyed && !layer.destroyed;
    this.task = this.task.catch(() => {}).then(async () => {
      if (!current() || renderRequest !== this.request) return;
      layer.renderer = activeRenderer;
      const changes = this.dependencies.diff(this.features, features);
      for (const [kind, edits] of [["deleteFeatures", changes.deleteFeatures], ["updateFeatures", changes.updateFeatures], ["addFeatures", changes.addFeatures]] as const) {
        for (let offset = 0; offset < edits.length; offset += 5000) {
          if (!current() || renderRequest !== this.request) return;
          const chunk = edits.slice(offset, offset + 5000);
          const edited = await this.dependencies.applyEdits(layer, { [kind]: chunk });
          const confirmations = kind === "deleteFeatures" ? edited.deleteFeatureResults : kind === "updateFeatures" ? edited.updateFeatureResults : edited.addFeatureResults;
          let failed = false;
          chunk.forEach((feature, index) => {
            if (!confirmations?.[index] || confirmations[index].error) { failed = true; return; }
            if (!current()) return;
            const id = feature.attributes.originalIndex + 1;
            if (kind === "deleteFeatures") this.features.delete(id);
            else {
              const assignedId = confirmations[index].objectId;
              if (!Number.isFinite(assignedId)) { failed = true; return; }
              this.features.set(id, { ...feature, attributes: { ...feature.attributes, ObjectID: assignedId } });
            }
            const viewerIndex = this.indexByOriginal.get(id);
            if (viewerIndex !== undefined) this.viewerObjectIds[viewerIndex] = this.features.get(id)?.attributes.ObjectID ?? NaN;
          });
          if (failed) throw new Error("Some point features could not be updated. Retry the cloud display.");
          await this.dependencies.yieldEdits();
        }
      }
      if (current() && renderRequest === this.request) {
        this.editing = false;
        this.dependencies.onSettled();
      }
      if (current() && renderRequest === this.request && !silent) this.dependencies.onToast(features.length);
    }).catch((error: unknown) => {
      if (current() && renderRequest === this.request) { this.editing = false; this.dependencies.onError(error); }
    });
  }

  private detachLayer(layer: L): void {
    if (!this.currentMap) return;
    if (this.dependencies.detachLayer) this.dependencies.detachLayer(this.currentMap, layer);
    else this.currentMap.remove(layer);
  }

  /** Invalidate edits, remove/destroy the creating view's layer and clear ID maps.
   * Keep the pending promise as a queue barrier: SDK edits already in flight must
   * settle before later layer jobs, even when their stale confirmations are ignored.
   * Adaptive watchers, ring layers and viewer rendering have separate owners.
   */
  clear(): void {
    this.invalidate();
    if (this.currentLayer) {
      this.detachLayer(this.currentLayer);
      this.currentLayer.destroy(); this.currentLayer = null;
    }
    this.features.clear(); this.indexByOriginal.clear(); this.viewerObjectIds = [];
    this.editing = false; this.currentMap = null; this.currentView = null;
  }
}
