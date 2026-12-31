import type { PointCloudPoint, PointCloudResult } from '../../utils/pointCloudUtils';
import type { MeasurementPoint } from './MeasurementViewerRenderer';

/** Geometry borrowed from the existing point-cloud graphic; coordinates are not reprojected here. */
export interface PointCloudHitGeometry { longitude: number; latitude: number; z: number; }
interface MeasurementSnapshot { points: MeasurementPoint[]; kept: MeasurementPoint[][]; }
interface Hit<G> {
  layer?: { id?: string };
  graphic?: { layer?: { id?: string }; geometry: G; attributes?: {
    originalIndex?: number | null; originalindex?: number | null;
    pointIndex?: number | null; pointindex?: number | null;
    ObjectID?: number | null; objectid?: number | null;
  } };
}
export interface PointCloudHitRoutingDependencies<G extends PointCloudHitGeometry> {
  readState(): { isMeasureMode: boolean; isSightMode: boolean; isViewshedMode: boolean;
    jimuMapView?: unknown; measurePoints: MeasurementPoint[] };
  readResult(): PointCloudResult | null;
  mapUpdating(): boolean;
  setMeasurement(points: MeasurementPoint[], callback: () => void): void;
  updateMeasurement(): void;
  readSight(): { readonly ready: boolean; place(geometry: G): void } | null;
  placeViewshed(geometry: G, originalIndex?:number): Promise<unknown>;
  readRenderer(): { setHighlight(index: number): void; setPinnedPoint?(point: PointCloudPoint | null): void } | null;
  readViewer(): { triggerRerender?(): void; resize(): void; getCenter(): Promise<number[]>; setCenter(center: number[]): void } | null;
  notifyUpdating(): void;
  inspectFeature?(layer:unknown, attrs:Record<string,unknown>):boolean;
  highlightMapSelection?(objectId: number | null): void;
}

/** Dispatch already-tested SDK hits; no hitTest, event listener, navigation or resource ownership.
 * The caller keeps enterprise-note precedence and later image selection. A consumed cloud hit
 * returns true; a miss clears the pinned point then returns false so normal navigation continues.
 */
export class PointCloudHitRouting<G extends PointCloudHitGeometry> {
  constructor(private readonly dependencies: PointCloudHitRoutingDependencies<G>) {}

  // Each tool reset supplies a fresh points array. Key the edit session by that
  // identity so undo cannot revive a cleared tool or an earlier cloud.
  private readonly edits = new WeakMap<MeasurementPoint[], {
    history: MeasurementSnapshot[]; kept: MeasurementPoint[][]; endpoint?: 0 | 1; revision: number;
  }>();

  get retainedMeasurements() {
    return this.edits.get(this.dependencies.readState().measurePoints)?.kept ?? [];
  }

  get measurementEdit() {
    const edit = this.edits.get(this.dependencies.readState().measurePoints);
    return { endpoint: edit?.endpoint, canUndo: !!edit?.history.length, revision: edit?.revision ?? 0 };
  }

  private commit(points: MeasurementPoint[], kept = this.retainedMeasurements,
      mode: 'change' | 'undo' | 'arm' = 'change', endpoint?: 0 | 1) {
    const d = this.dependencies;
    const previous = d.readState().measurePoints;
    const edit = this.edits.get(previous);
    const history = edit?.history ?? [];
    // Never retain a WeakMap key in a snapshot. Completed pairs are immutable.
    const next = mode === 'undo' ? history.slice(0, -1) : mode === 'arm' ? history :
      [...history.slice(-19), { points: previous.slice(), kept: edit?.kept ?? [] }];
    this.edits.set(points, { history: next, kept, endpoint, revision: (edit?.revision ?? 0) + 1 });
    d.setMeasurement(points, () => { if (mode !== 'arm') d.updateMeasurement(); });
  }

  /** Load a validated snapshot as one undoable edit. */
  restoreMeasurements(active: MeasurementPoint[], kept: MeasurementPoint[][]): void {
    if (this.dependencies.readState().isMeasureMode) this.commit(active.slice(), kept.map(pair => pair.slice()));
  }

  measurementAction(action: 0 | 1 | 'undo' | 'clear' | 'keep' | {open: number} | {remove: number}): void {
    const { isMeasureMode, measurePoints: points } = this.dependencies.readState();
    if (!isMeasureMode) return;
    const edit = this.edits.get(points);
    const history = edit?.history ?? [];
    const kept = edit?.kept ?? [];
    if (action === 'undo') {
      const last = history[history.length - 1];
      if (last) this.commit(last.points.slice(), last.kept, 'undo');
    } else if (action === 'clear') {
      if (points.length) this.commit([]);
    } else if (action === 'keep') {
      if (points.length === 2 && kept.length < 20) this.commit([], [...kept, points.slice()]);
    } else if (typeof action === 'object') {
      const index = 'open' in action ? action.open : action.remove;
      if (!Number.isInteger(index) || !kept[index]) return;
      const remaining = kept.slice();
      const [pair] = remaining.splice(index, 1);
      if ('remove' in action) this.commit(points.slice(), remaining);
      else if (points.length !== 1) {
        if (points.length === 2) remaining.splice(index, 0, points.slice());
        this.commit(pair.slice(), remaining);
      }
    } else if (points[action]) {
      this.commit(points.slice(), kept, 'arm', edit?.endpoint === action ? undefined : action);
    }
  }

  private readonly samples = new WeakMap<MeasurementPoint, PointCloudPoint>();

  /** Full-cloud check, independent of screen resolution, crop and snap mode. */
  endpointSupport(result: PointCloudResult, neighbors: (result: PointCloudResult, p: PointCloudPoint, radius: number) => number[]) {
    const rows = result.points;
    return this.dependencies.readState().measurePoints.map(endpoint => {
      let sample = this.samples.get(endpoint);
      if (!sample) {
        // Saved pairs predate sample IDs. Never substitute a nearby point for a missing sample.
        for (const p of rows) {
          if (p.alt !== endpoint.alt || (p.rawLon || p.lon) !== endpoint.rawLon ||
              (p.rawLat || p.lat) !== endpoint.rawLat) continue;
          if (sample) return null;
          sample = p;
        }
        if (!sample) return null;
      }
      let found = false, close = 0, total = 0, nearest = Infinity;
      const east = 111320 * Math.cos(sample.lat * Math.PI / 180);
      for (const i of neighbors(result, sample, 1)) {
        const p = rows[i];
        if (p === sample) { found = true; continue; }
        if (p.sourceCluster !== sample.sourceCluster) continue;
        const delta = Math.abs(p.lon - sample.lon);
        const d = Math.hypot(Math.min(delta, 360 - delta) * east, (p.lat - sample.lat) * 111320, p.alt - sample.alt);
        if (d === 0) continue;
        nearest = Math.min(nearest, d);
        if (d <= 0.2) close++;
        total++;
      }
      return found ? {close, total, nearest: total ? nearest : null, source:sample.sourceCluster} : null;
    });
  }

  /** Both pickers supply calibrated scene anchors without the display offset.
   * Distance and slope use the retained sample, independent of scene nudges. */
  measurePoint(p:PointCloudPoint,geom:PointCloudHitGeometry):void {
    const d=this.dependencies;
    const newPt:MeasurementPoint={
      mapLon:geom.longitude, mapLat:geom.latitude, mapZ:geom.z,
      rawLon:p.rawLon || p.lon, rawLat:p.rawLat || p.lat, alt:p.alt,
    };
    this.samples.set(newPt,p);
    const previous=d.readState().measurePoints;
    const edit = this.edits.get(previous);
    const endpoint = edit?.endpoint;
    const points = endpoint !== undefined
      ? previous.map((point, i) => i === endpoint ? newPt : point)
      : previous.length >= 2 ? [newPt] : [...previous, newPt];
    this.commit(points);
  }

  /** Preserve first matching layer, mixed-case attributes and existing fallback index rules.
   * originalIndex addresses retained full-cloud points; pointIndex addresses the filtered viewer.
   * Tool precedence remains measurement → ready sight → viewshed with map view → highlight.
   * Hit result shape is asserted only at this SDK boundary, matching the existing layer-ID branch.
   */
  route(results: readonly unknown[]): boolean {
    const d = this.dependencies;
    const hit = results.find(result => {
      const r = result as Hit<G>;
      const layer = r.layer || (r.graphic && r.graphic.layer);
      return layer && layer.id === 'point-cloud-layer';
    }) as Hit<G> | undefined;
    if (hit && hit.graphic) {
      if (d.mapUpdating()) { d.notifyUpdating(); return true; }
      const attrs = hit.graphic.attributes || {};
      const geom = hit.graphic.geometry;
      const rawOriginal = attrs.originalIndex ?? attrs.originalindex;
      const rawPointIdx = attrs.pointIndex ?? attrs.pointindex;
      const rawObjectId = attrs.ObjectID ?? attrs.objectid;
      const idx = (rawPointIdx !== undefined ? rawPointIdx : (rawObjectId || 1) - 1) as number;
      const originalIdx = (rawOriginal !== undefined ? rawOriginal : idx) as number;
      if (d.readState().isMeasureMode) {
        const p = d.readResult()?.points[originalIdx];
        if (p) this.measurePoint(p,geom);
        return true;
      }
      if (d.readState().isSightMode && d.readSight()?.ready) {
        d.readSight()!.place(geom); return true;
      }
      if (d.readState().isViewshedMode && d.readState().jimuMapView) {
        void d.placeViewshed(geom,originalIdx); return true;
      }
      // Only ordinary scene clicks reach inspection. Tool owners consume their
      // own endpoints above. A handled stale hit must not navigate the viewer.
      if (d.inspectFeature?.(hit.graphic.layer ?? hit.layer, attrs)) return true;
      d.highlightMapSelection?.(typeof rawObjectId === "number" && Number.isFinite(rawObjectId) ? rawObjectId : null);
      const renderer = d.readRenderer();
      if (renderer) {
        if (renderer.setPinnedPoint) renderer.setPinnedPoint(d.readResult()?.points[originalIdx] ?? null);
        else renderer.setHighlight(idx);
        const viewer = d.readViewer();
        if (viewer?.triggerRerender) viewer.triggerRerender();
        else if (viewer) {
          d.readViewer()!.resize();
          d.readViewer()!.getCenter().then(c => {
            // Keep the original live-viewer read and swallowed refresh failure after getCenter.
            d.readViewer()!.setCenter([c[0], c[1]]);
          }).catch(() => {});
        }
      }
      return true;
    }
    d.highlightMapSelection?.(null);
    const renderer = d.readRenderer();
    if (renderer) {
      renderer.setPinnedPoint?.(null);
      renderer.setHighlight(-1);
      const viewer = d.readViewer();
      if (viewer?.triggerRerender) viewer.triggerRerender();
      else viewer?.resize();
    }
    return false;
  }
}
