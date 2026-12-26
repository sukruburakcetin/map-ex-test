import { distanceMeters } from '../../utils/geoUtils';
import { MeasurementViewerRenderer } from './MeasurementViewerRenderer';
import type { MeasurementPoint, MeasurementViewer, MeasurementViewerDependencies } from './MeasurementViewerRenderer';

/** Direction is first pick to second. Compute in metres before converting for display. */
export function measurementDetails(points: readonly MeasurementPoint[], unit: 'm' | 'ft' = 'm') {
  if (points.length !== 2) return;
  const [a, b] = points;
  const horizontal = distanceMeters(a.rawLat, a.rawLon, b.rawLat, b.rawLon);
  const rise = b.alt - a.alt;
  const distance = Math.hypot(horizontal, rise);
  if (!Number.isFinite(distance)) return;

  // Suppress unstable directions and grades below the centimetre display resolution.
  const hasRun = horizontal >= 0.01;
  const rad = Math.PI / 180;
  const lat1 = a.rawLat * rad, lat2 = b.rawLat * rad, delta = (b.rawLon - a.rawLon) * rad;
  const bearing = Math.atan2(Math.sin(delta) * Math.cos(lat2),
    Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(delta)) / rad;
  const format = (value: number, signed = false, digits = 2) => {
    const fixed = value.toFixed(digits);
    if (Number(fixed) === 0) return (0).toFixed(digits);
    return signed && value > 0 ? '+' + fixed : fixed;
  };
  const length = (m: number, signed = false) => format(unit === 'ft' ? m / 0.3048 : m, signed) + unit;
  const grade = hasRun ? rise / horizontal * 100 : null;
  const inclination = distance < 0.01 ? null : Math.atan2(rise, horizontal) / rad;
  const metrics = { distance_3d_m:distance, horizontal_m:horizontal, vertical_m:rise, grade_pct:grade,
    inclination_deg:inclination, bearing_deg:hasRun ? (bearing + 360) % 360 : null };
  const rows: [string, string][] = [
    ['3D distance', length(distance)],
    ['Horizontal', length(horizontal)],
    ['Vertical', length(rise, true)],
    ['Grade', grade === null ? '—' : format(grade, true) + '%'],
    ['Inclination', inclination === null ? '—' : format(inclination, true) + '°'],
    ['Bearing', hasRun ? ((Math.round(bearing * 100) + 36000) % 36000 / 100).toFixed(2) + '°' : '—']
  ];
  const slope = grade === null ? '—' : format(grade, false, 1) + '%';
  return { rows, metrics, label: length(distance) + '\nSlope: ' + slope };
}

/** Save only complete pairs. Scene z is relative, so GeoJSON geometry stays 2D. */
export interface MeasurementSet {
  version: 1; image: string; saved: string; active: MeasurementPoint[]; kept: MeasurementPoint[][];
}

export function parseMeasurements(text: string, image: string): MeasurementSet {
  const data = JSON.parse(text);
  const valid = (pair: MeasurementPoint[]) => Array.isArray(pair) && pair.length === 2 &&
    pair.every(p => p && [p.mapLon,p.mapLat,p.mapZ,p.rawLon,p.rawLat,p.alt].every(Number.isFinite) &&
      Math.abs(p.mapLon)<=180 && Math.abs(p.rawLon)<=180 && Math.abs(p.mapLat)<=90 && Math.abs(p.rawLat)<=90) &&
    !!measurementDetails(pair);
  if (data?.version !== 1 || !image || data.image !== image || typeof data.saved !== 'string' ||
      !Number.isFinite(Date.parse(data.saved)) || !Array.isArray(data.active) ||
      (data.active.length && !valid(data.active)) || !Array.isArray(data.kept) ||
      data.kept.length > 20 || !data.kept.every(valid) || !(data.active.length || data.kept.length))
    throw Error('Invalid measurement set');
  return data;
}

export function measurementFile(data: MeasurementSet, format: 'csv' | 'geojson') {
  const pairs = data.active.length ? [...data.kept, data.active] : data.kept;
  const features = pairs.map((pair, i) => {
    const [a,b] = pair;
    const properties = {
      image: data.image, snapshot_utc: data.saved, pair: i+1, role: i<data.kept.length ? 'kept' : 'active',
      approximate: true, ...measurementDetails(pair)!.metrics,
      start_lon:a.mapLon, start_lat:a.mapLat, start_relative_z_m:a.mapZ,
      end_lon:b.mapLon, end_lat:b.mapLat, end_relative_z_m:b.mapZ,
      start_raw_lon:a.rawLon, start_raw_lat:a.rawLat, start_source_alt_m:a.alt,
      end_raw_lon:b.rawLon, end_raw_lat:b.rawLat, end_source_alt_m:b.alt
    };
    return { type:'Feature', properties, geometry:{type:'LineString', coordinates:pair.map(p=>[p.mapLon,p.mapLat])} };
  });
  if (format === 'geojson') return JSON.stringify({type:'FeatureCollection',features});
  const cell = (value: unknown) => {
    if (typeof value !== 'string') return String(value ?? '');
    const safe = /^[\s]*[=+@-]/.test(value) ? "'" + value : value;
    return '"' + safe.replace(/"/g,'""') + '"';
  };
  return [Object.keys(features[0].properties).join(','),
    ...features.map(f=>Object.values(f.properties).map(cell).join(','))].join('\r\n') + '\r\n';
}

export interface MeasurementLayer<G> { destroyed?: boolean; add(graphic: G): unknown; removeAll(): void; destroy(): void; }
export interface MeasurementMap<L> { add(layer: L): unknown; remove(layer: L): unknown; }
export interface MeasurementView<L> { type?: string; destroyed?: boolean; map?: MeasurementMap<L> | null; }
export interface PointCloudMeasurementDependencies<L, G, V> extends MeasurementViewerDependencies {
  readUnit?(): 'm' | 'ft';
  readView(): V | null | undefined;
  readViewer(): MeasurementViewer | null;
  createLayer(properties: Record<string, unknown>): Promise<L>;
  createGraphic(properties: Record<string, unknown>): G;
}

/** Owns measurement scene/viewer resources, not tool intent or picked samples.
 * Runtime retains React state, picking and tool exclusion. Map loading has one
 * shared pending task, with generation/view/map guards before attachment or drawing.
 */
export class PointCloudMeasurement<G, L extends MeasurementLayer<G>, V extends MeasurementView<L>> {
  private layer: L | null = null;
  private view: V | null = null;
  private map: MeasurementMap<L> | null = null;
  private generation = 0;
  private request = 0;
  private pending: { view: V; map: MeasurementMap<L>; promise: Promise<L | null> } | null = null;
  private readonly viewer: MeasurementViewerRenderer;
  /** Bind adapters without starting SDK loads, timers or rendering. */
  constructor(private readonly dependencies: PointCloudMeasurementDependencies<L, G, V>) {
    this.viewer = new MeasurementViewerRenderer(dependencies);
  }

  /** Rebind/release only the viewer registration; fullscreen retains the scene overlay. */
  syncViewer(): void { this.viewer.sync(this.dependencies.readViewer()); }
  /** Release before host viewer removal; no resize during destruction. */
  detachViewer(): void { this.viewer.detach(false); }

  /** Release a previous view's scene resource before the host commits the next view. */
  onViewChange(view: V): void {
    if ((this.view && (this.view !== view || this.map !== view.map)) || (this.pending && (this.pending.view !== view || this.pending.map !== view.map))) this.clearMap();
  }

  /** Remove/destroy from the creating map and invalidate late module-load completions.
   * This is reusable: the next real pick may acquire resources again. Empty callbacks
   * after clear do not recreate an invisible layer during widget/view teardown.
   */
  dispose(): void { this.clearMap(); this.detachViewer(); }
  /** Invalidate pending/drawing generations before releasing the original map resource. */
  private clearMap(): void {
    ++this.generation; ++this.request; this.pending = null;
    const layer = this.layer, map = this.map;
    this.layer = null; this.map = null; this.view = null;
    if (layer) {
      try { map?.remove(layer); } catch (error) { this.dependencies.warn('Could not remove measurement layer:', error); }
      try { layer.destroy(); } catch (error) { this.dependencies.warn('Could not destroy measurement layer:', error); }
    }
  }

  /** Share layer loading; stale detached layers are destroyed instead of attached to a new map. */
  private ensureLayer(view: V, map: MeasurementMap<L>): Promise<L | null> {
    if (this.pending?.view === view && this.pending.map === map) return this.pending.promise;
    const generation = this.generation;
    const promise = this.dependencies.createLayer({ id: 'pc-measure-layer', title: 'Point Cloud Measurements', elevationInfo: { mode: 'relative-to-ground', offset: 0.5 } }).then(layer => {
      if (generation !== this.generation || this.dependencies.readView() !== view || view.destroyed || view.map !== map) { layer.destroy(); return null; }
      this.layer = layer; this.view = view; this.map = map;
      try { map.add(layer); } catch (error) { this.layer = null; this.view = null; this.map = null; layer.destroy(); throw error; }
      return layer;
    });
    const pending = { view, map, promise }; this.pending = pending;
    void promise.finally(() => { if (this.pending === pending) this.pending = null; }).catch(() => {});
    return promise;
  }

  /** Preserve synchronous redraw once a layer exists, and the original viewer/label order.
   * Read picked samples after module loading. Only the newest waiting update may draw.
   * Expected teardown races are ignored; current SDK failures are reported locally.
   */
  async updateMap(): Promise<void> {
    const view = this.dependencies.readView();
    if (!view?.map || view.destroyed) return;
    this.onViewChange(view);
    if (this.layer?.destroyed) this.clearMap();
    const request = ++this.request, generation = this.generation, map = view.map;
    try {
      if (!this.layer && !this.dependencies.readPoints().length && !this.dependencies.readKept?.().length) { this.syncViewer(); const label = this.dependencies.readLabel(); if (label) label.style.display = 'none'; return; }
      const layer = this.layer || await this.ensureLayer(view, map);
      if (!layer || request !== this.request || generation !== this.generation || this.dependencies.readView() !== view || view.destroyed || view.map !== map) return;
      layer.removeAll();
      const kept = this.dependencies.readKept?.();
      if (kept?.length) {
        layer.add(this.dependencies.createGraphic({
          geometry: { type: 'polyline', hasZ: true, spatialReference: { wkid: 4326 },
            paths: kept.map(pair => pair.map(p => [p.mapLon, p.mapLat, p.mapZ])) },
          symbol: { type: 'line-3d', symbolLayers: [
            { type: 'line', material: { color: [255, 221, 84, 1] }, size: 2 }
          ] }
        }));
      }
      const pts = this.dependencies.readPoints();
      this.syncViewer();
      if (!pts.length) { const label = this.dependencies.readLabel(); if (label) label.style.display = 'none'; return; }
      this.draw(layer, pts);
    } catch (error) {
      if (request === this.request && this.dependencies.readView() === view && !view.destroyed && view.map === map) this.dependencies.warn('Could not update measurement graphics:', error);
    }
  }

  /** Draw shifted map anchors/line/text; distance/slope use raw degrees and source altitude.
   * Point order, colors, text rounding and map-relative height policy are unchanged.
   */
  private draw(layer: L, pts: readonly MeasurementPoint[]): void {
    const label = this.dependencies.readLabel();
    // 2. Draw the clicked anchor points (Cyan for start, Magenta for end)
    pts.forEach((pt, i) => {
      const g = this.dependencies.createGraphic({
        geometry: { type: "point", longitude: pt.mapLon, latitude: pt.mapLat, z: pt.mapZ, hasZ: true, spatialReference: { wkid: 4326 } },
        symbol: {
          type: "point-3d",
          symbolLayers: [
            {
              type: "icon",
              resource: { primitive: "circle" },
              material: { color: i === 0 ? [0, 255, 255, 1] : [255, 0, 255, 1] },
              size: 6,
              outline: { color: [255, 255, 255, 1], size: 1.5 },
            },
          ],
        },
      });
      layer.add(g);
    });

    // 3. Draw the Line & Calculate Distance if we have 2 points
    if (pts.length === 2) {
      const p1 = pts[0];
      const p2 = pts[1];

      // Draw a bright yellow line connecting them
      const line = this.dependencies.createGraphic({
        geometry: {
          type: "polyline",
          paths: [
            [
              [p1.mapLon, p1.mapLat, p1.mapZ],
              [p2.mapLon, p2.mapLat, p2.mapZ],
            ],
          ],
          hasZ: true,
          spatialReference: { wkid: 4326 },
        },
        symbol: {
          type: "line-3d",
          symbolLayers: [
            {
              type: "line",
              material: { color: [255, 255, 0, 1] },
              size: 4,
            },
          ],
        },
      });
      layer.add(line);

      const labelText = measurementDetails(pts, this.dependencies.readUnit?.())?.label ?? '—';

      // Update our floating HTML label text
      if (label) {
        label.innerText = labelText;
      }

      // Find the midpoint to place the label on the ArcGIS 3D Map
      const midLon = (p1.mapLon + p2.mapLon) / 2;
      const midLat = (p1.mapLat + p2.mapLat) / 2;
      const midZ = (p1.mapZ + p2.mapZ) / 2;

      // SceneView manages its own camera and symbol placement in screen units.
      const scene=this.view?.type==='3d';
      const text = this.dependencies.createGraphic({
        geometry: { type: "point", longitude: midLon, latitude: midLat, z: scene ? midZ : midZ + 0.5, hasZ: true, spatialReference: { wkid: 4326 } },
        symbol: scene ? {
          type: "point-3d",
          symbolLayers: [{type:"text",text:labelText,size:10,material:{color:"white"},
            halo:{color:[0,0,0,0.85],size:1.5},font:{weight:"bold"}}],
          verticalOffset:{screenLength:32},
          callout:{type:"line",color:[255,235,80,1],size:1,border:{color:[0,0,0,0.6]}},
        } : {
          type: "text",
          text: labelText,
          color: [255, 255, 255, 1],
          haloColor: [0, 0, 0, 0.8],
          haloSize: 1.5,
          font: { size: 12, weight: "bold" },
        },
      });
      layer.add(text);
    } else {
      // Hide the HTML label if they clear the measurement
      if (label) {
        label.style.display = "none";
      }
    }

    // Sync the 3D measurement to the Mapillary Panoramic Viewer!
    this.syncViewer();
  }
}
