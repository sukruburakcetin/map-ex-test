/** Keep the panel open only for the connected view. Navigation controls may
 * retarget focus and pointer events through a shadow root. */
export function isMapInteraction(event: Event, view?: __esri.MapView | __esri.SceneView): boolean {
  const container = view?.container;
  if (!container || view.destroyed) return false;
  const path = event.composedPath();
  const root = typeof container === 'string'
    ? (event.target as Node | null)?.ownerDocument?.getElementById(container)
    : container;
  if (!root || !path.includes(root)) return false;

  // Experience Builder can mount filter triggers and portals inside a fullscreen view.
  for (const node of path) {
    if (node === root) break;
    if (node instanceof Element && node.matches(
      '.mly-filter-group,.mly-category-menu,.mly-detection-display-menu,[role="dialog"],.widget-renderer'
    )) return false;
  }
  return true;
}
