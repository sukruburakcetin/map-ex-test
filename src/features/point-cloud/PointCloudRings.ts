export interface RingGeometryInput {
  /** Shifted WGS84 degrees, before east/north calibration. */
  cameraLon: number; cameraLat: number;
  /** Calibration offsets in meters; ring z remains zero on its relative-to-ground layer. */
  nudgeX: number; nudgeY: number;
  /** Meter half-width; nonpositive selects the actual-width fallback. */
  halfWidth: number;
  actualLength: number | null | undefined;
  actualWidth: number | null | undefined;
}
export interface RingLayer<G> { destroyed?: boolean; add(graphic: G): unknown; removeAll(): void; destroy(): void; }
export interface RingMap<L> { layers: { includes(layer: L): boolean }; add(layer: L): unknown; remove(layer: L): unknown; }
export interface RingView<L> { destroyed?: boolean; map?: RingMap<L> | null; }
export interface PointCloudRingsDependencies<G, L, V extends RingView<L>, R> {
  readContext(): { view: V | null | undefined; result: R | null; graphicsReady: boolean };
  readGeometry(): RingGeometryInput;
  /** Read once per radius, at the same point in graphic emission as the original draw. */
  readBearing(): number;
  loadFactory(): Promise<(properties: Record<string, unknown>) => L>;
  createGraphic(properties: Record<string, unknown>): G;
  attachLayer?(map: NonNullable<V['map']>, layer: L): void;
  detachLayer?(map: NonNullable<V['map']>, layer: L): void;
  warn(...args: unknown[]): void;
}

/** Owns distance-ring layer/view/map, shared loading and newest-draw generations.
 * Geometry stays with this feature; the runtime supplies live dimensions/calibration.
 * No point-cloud copy, independent timer, watcher or animation loop is introduced.
 */
export class PointCloudRings<G, L extends RingLayer<G>, V extends RingView<L>, R> {
  private layer: L | null = null;
  private view: V | null = null;
  private map: NonNullable<V['map']> | null = null;
  private revision = 0;
  private drawRevision = 0;
  private pending: { view: V; map: RingMap<L>; result: R; promise: Promise<L | null> } | null = null;
  /** Bind live state/SDK readers lazily, without loading modules or drawing. */
  constructor(private readonly dependencies: PointCloudRingsDependencies<G, L, V, R>) {}

  /** Invalidate old work before removing from the original map and destroying the layer. */
  clear(): void {
    ++this.revision; ++this.drawRevision; this.pending = null;
    const layer = this.layer, map = this.map;
    this.layer = null; this.view = null; this.map = null;
    if (!layer) return;
    try {
      if (map && this.dependencies.detachLayer) this.dependencies.detachLayer(map, layer);
      else map?.remove(layer);
    } catch (error) { this.dependencies.warn('Could not remove point-cloud rings:', error); }
    try { layer.destroy(); } catch (error) { this.dependencies.warn('Could not destroy point-cloud rings:', error); }
  }

  /** Release an attached/pending layer when its creating view or map is replaced. */
  onViewChange(view: V): void {
    if ((this.view && (this.view !== view || this.map !== view.map)) || (this.pending && (this.pending.view !== view || this.pending.map !== view.map))) this.clear();
  }

  /** Share same-context readiness; stale constructor loads never attach to another map.
   * Keep readiness asynchronous for existing layers too, so repeated caller redraws coalesce.
   */
  private async ensureLayer(view: V, map: NonNullable<V['map']>, result: R): Promise<L | null> {
    if (this.pending?.view === view && this.pending.map === map && this.pending.result === result) return await this.pending.promise;
    const revision = this.revision;
    const current = () => {
      const live = this.dependencies.readContext();
      return revision === this.revision && live.graphicsReady && live.view === view && live.result === result && !view.destroyed && view.map === map;
    };
    const promise = (async () => {
      let created: L | null = null;
      try {
        if (!this.layer) {
          const factory = await this.dependencies.loadFactory();
          if (!current()) return null;
          created = factory({ id: 'pc-grid-layer', title: 'Point Cloud Distance Rings', elevationInfo: { mode: 'relative-to-ground', offset: 0.5 } });
          if (!current()) { created.destroy(); return null; }
          this.layer = created; this.view = view; this.map = map;
        }
        if (!current()) return null;
        const layer = this.layer;
        if (layer && this.dependencies.attachLayer) this.dependencies.attachLayer(map, layer);
        else if (layer && !map.layers.includes(layer)) map.add(layer);
        return layer;
      } catch (error) {
        const report = current();
        if (created && this.layer === created) this.clear();
        if (report) this.dependencies.warn('Could not prepare point-cloud rings:', error);
        return null;
      }
    })();
    const pending = { view, map, result, promise }; this.pending = pending;
    try { return await promise; } finally { if (this.pending === pending) this.pending = null; }
  }

  /** Draw only the newest request using live geometry after layer readiness.
   * Radius is the caller's captured meter half-length; nonpositive uses actual length.
   * The original intervals, ellipses and calibration offsets are retained.
   */
  async draw(currentRadius: number): Promise<void> {
    const { view, result, graphicsReady } = this.dependencies.readContext();
    if (!view || !graphicsReady) return;
    this.onViewChange(view);
    if (this.layer?.destroyed) this.clear();
    const drawRevision = ++this.drawRevision;
    if (!view.map || view.destroyed || !result) return;
    const map = view.map;
    const layer = await this.ensureLayer(view, map, result);
    const live = this.dependencies.readContext();
    if (!layer || !live.graphicsReady || drawRevision !== this.drawRevision || live.view !== view || live.result !== result || view.destroyed || view.map !== map) return;
    try { layer.removeAll(); this.drawGeometry(layer, currentRadius); }
    catch (error) { this.dependencies.warn('Could not draw point-cloud rings:', error); }
  }

  /** Emit the existing ring and label graphics in order, using WGS84 degree positions.
   * Meter-to-degree conversion remains 111320 with latitude cosine. Bearing is clockwise
   * from north; z=0 and layer offset 0.5 m retain the existing map-relative height policy.
   */
  private drawGeometry(layer: L, currentRadius: number): void {
    const geometry = this.dependencies.readGeometry();

    const nudgeLat = geometry.nudgeY / 111320;
    const nudgeLon = geometry.nudgeX / (111320 * Math.cos((geometry.cameraLat * Math.PI) / 180));
    const centerLon = geometry.cameraLon + nudgeLon;
    const centerLat = geometry.cameraLat + nudgeLat;
    const mPerDegLat = 111320;
    const mPerDegLon = 111320 * Math.cos((centerLat * Math.PI) / 180);

    const halfWidth = geometry.halfWidth;

    const effectiveLength = currentRadius > 0 ? currentRadius : (geometry.actualLength ?? 100);
    const effectiveWidth = halfWidth > 0 ? halfWidth : (geometry.actualWidth ?? 100);
    const effectiveMax = Math.max(effectiveLength, effectiveWidth);

    // Base step on the LARGER dimension so long corridors don't get flooded with rings.
    // Then clamp to a minimum of 10m so we never draw rings every 5m.
    const rawStep = effectiveMax / 6;
    const niceSteps = [10, 25, 50, 100, 200, 500];
    const step = Math.max(niceSteps.find((s) => s >= rawStep) ?? niceSteps[niceSteps.length - 1], 10);

    const allIntervals = new Set<number>();
    for (let r = step; r < effectiveMax; r += step) allIntervals.add(Math.round(r));
    allIntervals.add(effectiveLength);
    allIntervals.add(effectiveWidth);

    const sortedIntervals = Array.from(allIntervals).sort((a, b) => a - b);

    sortedIntervals.forEach((radius) => {
      const isOuterRing = radius === effectiveMax;
      const bearing = this.dependencies.readBearing();
      const radB = (bearing * Math.PI) / 180;
      const sinB = Math.sin(radB);
      const cosB = Math.cos(radB);

      const ringCoords: number[][] = [];

      // Draw as a true ellipse scaled to the corridor proportions.
      // Each ring's semi-axis = radius scaled by how far the corridor
      // extends in that direction, capped at the corridor boundary.
      const semiForward = Math.min(radius, effectiveLength);
      const semiRight = Math.min(radius, effectiveWidth);

      for (let i = 0; i <= 360; i += 3) {
        const rad = (i * Math.PI) / 180;
        const forward = semiForward * Math.cos(rad);
        const right = semiRight * Math.sin(rad);

        // Project back to lat/lon
        const finalDx = right * cosB + forward * sinB;
        const finalDy = -right * sinB + forward * cosB;

        ringCoords.push([centerLon + finalDx / mPerDegLon, centerLat + finalDy / mPerDegLat, 0]);
      }

      // Draw as a closed loop (connecting end back to start)
      const ringGraphic = this.dependencies.createGraphic({
        geometry: {
          type: "polyline",
          paths: [[...ringCoords, ringCoords[0]]],
          hasZ: true,
          spatialReference: { wkid: 4326 },
        },
        symbol: {
          type: "simple-line",
          color: isOuterRing ? [174, 113, 36, 0.9] : [73, 108, 125, 0.48],
          width: isOuterRing ? 2 : 1,
          style: "solid",
        },
      });
      layer.add(ringGraphic);

      const drawLabel = (pt: number[], text: string, boundary: boolean) => {
        layer.add(this.dependencies.createGraphic({
          geometry: { type: "point", longitude: pt[0], latitude: pt[1], z: 0, hasZ: true, spatialReference: { wkid: 4326 } },
          symbol: {
            type: "text",
            text,
            color: boundary ? [117, 72, 23, 1] : [48, 73, 86, 1],
            haloColor: [255, 255, 255, 0.95],
            haloSize: 1,
            font: { size: 9, weight: boundary ? "bold" : "normal" },
          },
        }));
      };

      // The ring starts straight ahead, with the rightmost point a quarter turn later.
      if (radius <= effectiveLength && semiForward > 0) {
        drawLabel(ringCoords[0], `${Math.round(semiForward)} m`, isOuterRing);
      }
      if (isOuterRing && effectiveWidth > 0) {
        drawLabel(ringCoords[30], `↔ ${Math.round(2 * effectiveWidth)} m`, true);
      }
    });
  }
}
