/** Competing click owners must keep their existing SDK hit-test priority. */
export interface CoverageClickPriority {
  sharedNotes: boolean;
  pointCloud: boolean;
  places: boolean;
  detectionFeatures: boolean;
}

/** An individual point or a resolved visible preview already identifies the image.
 * Skip the broad SDK hit test only when no higher-priority owner needs its results.
 * Unhovered points, unresolved regional lines and competing tools retain the original path.
 */
export function coverageClickHitTest<R extends { results: unknown[] }>(hasResolvedImage: boolean, priority: CoverageClickPriority,
  hitTest: () => Promise<R>): Promise<R | { results: [] }> {
  if (hasResolvedImage && !Object.values(priority).some(Boolean)) return Promise.resolve({ results: [] });
  return hitTest();
}
