interface CoverageLayerView {
  updating: boolean;
  watch(property: "updating", callback: (updating: boolean) => void): { remove(): void };
}

/** Minimal layer-view contract; the widget supplies the actual ArcGIS view/layer. */
export interface CoverageReadinessView<Layer> {
  whenLayerView(layer: Layer): Promise<CoverageLayerView>;
}

/** The main coverage layer can accept picks once attached. Paint measurements still wait for idle. */
export async function waitForCoverageReady<Layer>(
  view: CoverageReadinessView<Layer>, layer: Layer, signal: AbortSignal, readiness: 'attached' | 'idle' = 'idle',
  onAttached?: (layerView: CoverageLayerView) => void,
): Promise<void> {
  const cancelled = () => new DOMException("Cancelled", "AbortError");
  if (signal.aborted) throw cancelled();
  await new Promise<void>((resolve, reject) => {
    let handle: { remove(): void } | undefined;
    let settled = false;
    let deadline: ReturnType<typeof setTimeout> | undefined;
    const finish = (error?: unknown) => {
      if (settled) return;
      settled = true; if (deadline) clearTimeout(deadline); handle?.remove(); signal.removeEventListener("abort", abort);
      if (error) reject(error); else resolve();
    };
    const abort = () => finish(cancelled());
    signal.addEventListener("abort", abort, { once: true });
    // SceneView can keep updating at globe scale. Do not leave UX pending forever.
    deadline = setTimeout(() => finish(new Error("Coverage readiness timed out")), 15000);
    view.whenLayerView(layer).then(layerView => {
      if (settled) return;
      if (readiness === 'attached') { onAttached?.(layerView); finish(); return; }
      handle = layerView.watch("updating", updating => { if (!updating) finish(); });
      if (!layerView.updating) finish();
    }).catch(error => finish(error));
  });
}

/** Report longer viewport updates independently of whether coverage is usable. */
export function watchCoverageTileUpdates(
  layerView: CoverageLayerView, signal: AbortSignal, changed: (visible: boolean) => void, onIdle?: () => void,
  onActivity?: (updating: boolean) => void,
): void {
  if (signal.aborted) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let visible = false;
  let active = false;
  const update = (updating: boolean) => {
    // Scheduling follows the raw signal, independently of the debounced toolbar.
    if (!signal.aborted && active !== updating) {
      active = updating;
      onActivity?.(active);
    }
    if (signal.aborted || !updating) {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
      if (visible) { visible = false; changed(false); }
      if (!signal.aborted) onIdle?.();
    } else if (!visible && timer === undefined) {
      timer = setTimeout(() => {
        timer = undefined;
        if (signal.aborted || !layerView.updating) return;
        visible = true;
        changed(true);
      }, 300);
    }
  };
  const handle = layerView.watch("updating", update);
  signal.addEventListener("abort", () => { handle.remove(); update(false); }, { once: true });
  update(layerView.updating);
}
