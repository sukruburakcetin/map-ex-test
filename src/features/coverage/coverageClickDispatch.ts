/** Competing click owners must keep their existing SDK hit-test priority. */
export interface CoverageClickPriority {
  activeRoute?: boolean;
  sharedNotes: boolean;
  pointCloud: boolean;
  places: boolean;
  detectionFeatures: boolean;
}

/** A validated point or regional preview already identifies the coverage target.
 * Skip the broad SDK hit test only when no higher-priority owner needs its results.
 * Unhovered points, unresolved regional lines and competing tools retain the original path.
 */
export function coverageClickHitTest<R extends { results: unknown[] }>(hasCoverageTarget: boolean, priority: CoverageClickPriority,
  hitTest: () => Promise<R>): Promise<R | { results: [] }> {
  if (hasCoverageTarget && !Object.values(priority).some(Boolean)) return Promise.resolve({ results: [] });
  return hitTest();
}
