export interface ZoomTargetPoint { longitude: number; latitude: number; }
export interface ZoomTargetView<Point> {
  width: number; height: number; zoom: number; center: Point | null;
  toMap(pixel: { x: number; y: number }): Point | null;
  toScreen(point: Point): { x: number; y: number } | null;
}
interface TargetGeometry<Point> { geometry?: Point | { type: string }; }
export interface ZoomToImagesHost<Point, View> {
  imageId(): unknown;
  anchor?(imageId: string): Point | null | undefined;
  images(): readonly { id: unknown; lon: number; lat: number }[] | undefined;
  fallbackImages(): readonly { id: unknown; lon: number; lat: number }[] | undefined;
  graphic(): (TargetGeometry<Point> & { attributes?: { image_id?: unknown } }) | null | undefined;
  hasCoverage(): boolean;
  pick(pixel: { x: number; y: number }, view: View, signal: AbortSignal, radius: number): Promise<TargetGeometry<Point> | null>;
}

/** Use current coverage or imagery coordinates without starting a representative lookup. */
export function selectedImageZoomTarget<Point extends ZoomTargetPoint & { type: string }, View>(
  host: ZoomToImagesHost<Point, View>,
): number[] | Point | null {
  const id = host.imageId();
  if (!id) return null;
  const anchor = host.anchor?.(String(id));
  if (anchor) return anchor;
  const selected = host.images()?.find(image => String(image.id) === String(id)) || host.fallbackImages()?.find(image => String(image.id) === String(id));
  if (selected && Number.isFinite(selected.lon) && Number.isFinite(selected.lat) && Math.abs(selected.lon) <= 180 && Math.abs(selected.lat) <= 90) return [selected.lon, selected.lat];
  const graphic = host.graphic();
  return String(graphic?.attributes?.image_id) === String(id) && graphic?.geometry?.type === "point" ? graphic.geometry as Point : null;
}

/** Existing selected-image, looked-at ground and low-zoom coverage target precedence. */
export async function zoomToImagesTarget<Point extends ZoomTargetPoint & { type: string }, View extends ZoomTargetView<Point>>(view: View, signal: AbortSignal, host: ZoomToImagesHost<Point, View>, requireCoverage = false): Promise<number[] | Point | null> {
  const selected = selectedImageZoomTarget(host);
  if (selected) return selected;
  // In a tilted globe view the screen center can be sky; sample lower ground before falling back to view.center.
  let ground: Point | null = null;
  for (const fraction of [0.5, 0.65, 0.8]) {
    try { ground = view.toMap({ x: view.width / 2, y: view.height * fraction }) as Point; } catch (_) { ground = null; }
    if (ground && Number.isFinite(ground.longitude) && Number.isFinite(ground.latitude)) break;
    ground = null;
  }
  ground = ground || view.center;
  if (!ground) return null;
  if ((requireCoverage || view.zoom < 14) && host.hasCoverage() && !signal.aborted) {
    const radius = Math.min(160, Math.max(32, Math.min(view.width, view.height) * 0.15));
    try {
      const pixel = view.toScreen(ground);
      if (pixel) {
        const nearby = await host.pick(pixel, view, signal, radius);
        if ((!requireCoverage || !signal.aborted) && nearby?.geometry?.type === "point") return nearby.geometry as Point;
      }
    } catch (_) { /* Try another visible part of the map in coverage-only mode. */ }
    if (requireCoverage) {
      for (const [x, y] of [[0.25, 0.55], [0.75, 0.55], [0.5, 0.8]]) {
        if (signal.aborted) break;
        try {
          const pixel = { x: view.width * x, y: view.height * y };
          const sample = view.toMap(pixel);
          if (!sample || !Number.isFinite(sample.longitude) || !Number.isFinite(sample.latitude)) continue;
          const nearby = await host.pick(pixel, view, signal, radius);
          if (!signal.aborted && nearby?.geometry?.type === "point") return nearby.geometry as Point;
        } catch (_) { /* Skip sky rays and unavailable coverage tiles. */ }
      }
    }
  }
  return requireCoverage ? null : ground;
}
