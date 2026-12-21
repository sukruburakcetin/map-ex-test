export const mobileFullscreenUtilityQuery = "(max-width: 768px), (max-width: 950px) and (max-height: 440px) and (orientation: landscape)";

const zoomSelector = ".mapillary-zoom-container";
const compassSelector = ".mapillary-bearing-indicator-container";
export const navigationSelector = [
  ".mapillary-direction-perspective [class*='mapillary-direction-circle']",
  "[class*='mapillary-direction-turn-circle']",
  ".DirectionsPerspectiveArrow",
].join(", ");
const gap = 8;

type Bounds = Pick<DOMRectReadOnly, "left" | "right" | "top" | "bottom">;

export function bottomClearance(
  right: number,
  width: number,
  height: number,
  maxBottom: number,
  arrows: readonly Bounds[],
) {
  const left = right - width;
  const inColumn = arrows
    .filter(arrow => arrow.right + gap > left && arrow.left - gap < right)
    .sort((a, b) => b.top - a.top);
  let bottom = maxBottom;
  for (const arrow of inColumn) {
    if (bottom > arrow.top - gap && bottom - height < arrow.bottom + gap) {
      bottom = arrow.top - gap;
    }
  }
  return bottom;
}

export function observeFullscreenUtility(dock: HTMLElement) {
  const host = dock.parentElement;
  if (!host) return;
  const fullscreen = !!host.closest(".mly-fullscreen-viewer");
  if (!fullscreen && !host.closest(".mly-viewer-workspace")) return;
  const media = window.matchMedia(mobileFullscreenUtilityQuery);
  const controlSelector = `${zoomSelector}, ${compassSelector}, ${navigationSelector}`;
  let frame = 0;
  const clear = () => {
    dock.style.removeProperty("right");
    dock.style.removeProperty("bottom");
    dock.style.removeProperty("left");
    dock.style.removeProperty("top");
  };
  const update = () => {
    frame = 0;
    // Mobile fullscreen stacks above zoom. Wider layouts align beside the compass.
    const stack = fullscreen && media.matches;
    const viewer = host.getBoundingClientRect();
    const panel = dock.getBoundingClientRect();
    if (!viewer.width || !viewer.height || !panel.width || !panel.height) return;
    const visibleBounds = (selector: string) => Array.from(host.querySelectorAll(selector))
      .filter(element => getComputedStyle(element).visibility === "visible")
      .map(element => element.getBoundingClientRect())
      .filter(bounds => bounds.width > 0 && bounds.height > 0);
    const zoom = visibleBounds(zoomSelector)[0];
    const bearing = visibleBounds(compassSelector)[0];
    const sideAnchor = stack ? undefined : bearing;
    if (!stack && !sideAnchor) return clear();
    const scaleX = viewer.width / host.offsetWidth || 1;
    const scaleY = viewer.height / host.offsetHeight || 1;
    const anchor = zoom ?? bearing;
    const right = sideAnchor
      ? Math.min(sideAnchor.left, zoom?.left ?? sideAnchor.left) - gap * scaleX
      : Math.min(viewer.right - gap, anchor?.right ?? viewer.right - gap);
    const preferredBottom = sideAnchor
      ? Math.min(viewer.bottom, sideAnchor.bottom)
      : Math.min(viewer.bottom, anchor?.top ?? viewer.bottom) - gap;
    const bottom = bottomClearance(right, panel.width, panel.height, preferredBottom, visibleBounds(navigationSelector));
    dock.style.setProperty("top", "auto", "important");
    dock.style.setProperty("left", "auto", "important");
    dock.style.setProperty("right", `${(viewer.right - right) / scaleX}px`, "important");
    dock.style.setProperty("bottom", `${(viewer.bottom - bottom) / scaleY}px`, "important");
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(schedule);
  resize?.observe(host);
  resize?.observe(dock);
  const matches = (node: Node) => node instanceof Element &&
    (node.matches(controlSelector) || node.matches(".mapillary-direction-perspective"));
  const mutations = new MutationObserver(records => {
    if (records.some(record => record.type === "attributes" ? matches(record.target) :
      [...Array.from(record.addedNodes), ...Array.from(record.removedNodes)].some(node =>
        matches(node) || (node instanceof Element && node.querySelector(controlSelector))))) schedule();
  });
  mutations.observe(host, { attributes: true, attributeFilter: ["class", "style"], childList: true, subtree: true });
  media.addEventListener("change", schedule);
  window.addEventListener("resize", schedule);
  update();
  return () => {
    cancelAnimationFrame(frame);
    resize?.disconnect();
    mutations.disconnect();
    media.removeEventListener("change", schedule);
    window.removeEventListener("resize", schedule);
    clear();
  };
}
