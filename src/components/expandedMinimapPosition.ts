const playbackPanels = [
  ".mly-fullscreen-controls",
  ".mapillary-sequence-stepper",
  ".mapillary-sequence-controls",
  ".mapillary-sequence-playback:not(:empty)",
  ".mapillary-sequence-timeline:not(:empty)",
].join(", ");

export function observeExpandedMinimapTop(fullscreen: HTMLElement) {
  let frame = 0;
  const update = () => {
    frame = 0;
    const bounds = fullscreen.getBoundingClientRect();
    if (!bounds.height || !fullscreen.offsetHeight) return;
    let bottom = bounds.top;
    for (const control of fullscreen.querySelectorAll(playbackPanels)) {
      const rect = control.getBoundingClientRect();
      if (rect.width && rect.height && getComputedStyle(control).visibility === "visible") {
        bottom = Math.max(bottom, rect.bottom);
      }
    }
    const top = Math.ceil((bottom - bounds.top) * fullscreen.offsetHeight / bounds.height) + 6;
    fullscreen.style.setProperty("--mly-expanded-minimap-top", `${top}px`);
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(schedule);
  observer?.observe(fullscreen);
  const relevant = (node: Node) => node instanceof Element &&
    (node.matches(playbackPanels) || !!node.querySelector(playbackPanels));
  const mutations = new MutationObserver(records => {
    if (records.some(record => {
      if (record.type === "attributes") return record.target !== fullscreen &&
        record.target instanceof Element && record.target.matches(playbackPanels);
      return (record.target instanceof Element && record.target.matches(".mapillary-sequence-container, .mapillary-sequence-playback, .mapillary-sequence-timeline")) ||
        Array.from(record.addedNodes).some(relevant) || Array.from(record.removedNodes).some(relevant);
    })) schedule();
  });
  mutations.observe(fullscreen, { subtree: true, childList: true, attributes: true, attributeFilter: ["style", "class"] });
  const transitionEnded = (event: TransitionEvent) => {
    if (event.target instanceof Element && event.target.matches(playbackPanels)) schedule();
  };
  fullscreen.addEventListener("transitionend", transitionEnded);
  window.addEventListener("resize", schedule);
  update();
  return () => {
    cancelAnimationFrame(frame);
    observer?.disconnect();
    mutations.disconnect();
    fullscreen.removeEventListener("transitionend", transitionEnded);
    window.removeEventListener("resize", schedule);
    fullscreen.style.removeProperty("--mly-expanded-minimap-top");
  };
}
