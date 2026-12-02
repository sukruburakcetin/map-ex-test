import { SolarSettingsPanel, type SolarShadowModel } from './SolarSettingsPanel';
import type { ExposureView, ScreenPoint } from './SunExposure';

/** Native scene-lighting snapshot and ShadowCast widget owner; solar position stays runtime-owned. */
export interface SolarLightingView extends Partial<ExposureView> {
  type: string;
  environment: { lighting: any };
  container?: HTMLElement | string | null;
  ui: { add(widget: any, position: string): unknown; remove(widget: any): unknown };
}
type ShadowModelConstructor = new (properties: { view: SolarLightingView }) => SolarShadowModel;

export class SolarSceneLighting {
  private originalLighting: any = null;
  private ownerView: SolarLightingView | null = null;
  private model: SolarShadowModel | null = null;
  private panel: SolarSettingsPanel | null = null;
  private detachPanel: (() => void) | null = null;

  constructor(private readonly loadModel: () => Promise<ShadowModelConstructor[]>,
    private readonly reportError: (error: unknown) => void, private readonly text: (source: string) => string = source => source) {}

  /** Save native lighting once and apply the photo date without awaiting the optional widget.
   * The caller's live revision/view/mode predicate rejects late module results; the widget guard
   * also prevents duplicate creation when multiple module requests complete together.
   */
  update(view: SolarLightingView, photoDate: Date | null, isCurrent: () => boolean): void {
    if (this.ownerView && this.ownerView !== view) this.restore(this.ownerView);
    this.ownerView = view;
    if (photoDate) {
      if (!this.originalLighting && view.environment?.lighting) this.originalLighting = view.environment.lighting.clone();
      view.environment.lighting = { type: 'sun', date: photoDate, directShadowsEnabled: true };
    } else if (this.originalLighting) {
      view.environment.lighting = this.originalLighting;
      this.originalLighting = null;
    }
    if (this.model) {
      if (photoDate) {
        this.model.date = photoDate;
        this.panel?.setDate(this.model.date);
      }
      return;
    }
    this.loadModel().then(([ShadowCastViewModel]) => {
      if (this.ownerView !== view || !isCurrent() || this.model) return;
      let model: SolarShadowModel | undefined;
      let panel: SolarSettingsPanel | undefined;
      try {
        model = new ShadowCastViewModel({ view });
        model.visualizationType = 'discrete';
        if (photoDate) model.date = photoDate;
        const doc = typeof view.container === 'object' && view.container?.ownerDocument ||
          (typeof document !== 'undefined' ? document : null);
        if (doc) {
          panel = new SolarSettingsPanel(doc, model, this.text,
            view.on && view.toMap ? view as ExposureView : undefined);
          this.detachPanel = this.mountPanel(view, doc, panel.element);
        }
        model.start();
        this.model = model;
        this.panel = panel ?? null;
      } catch (error) {
        this.detachPanel?.(); this.detachPanel = null;
        panel?.dispose();
        panel?.element.remove();
        model?.destroy();
        this.reportError(error);
      }
    }, error => { if (this.ownerView === view && isCurrent()) this.reportError(error); });
  }

  /** Move the settings node at the compact breakpoint without recreating ShadowCast. */
  private mountPanel(view: SolarLightingView, doc: Document, element: HTMLElement): () => void {
    const container = typeof view.container === 'string' ? doc.getElementById(view.container) : view.container;
    const surface = container?.querySelector<HTMLElement>('.esri-view-root') ?? container;
    const win = doc.defaultView;
    let placement: 'compact' | 'desktop' | undefined;
    const updateLayout = () => {
      const width = container?.clientWidth ?? 0;
      const compact = !!surface && (width > 0 && width <= 420 || !!win?.matchMedia('(max-width: 600px)').matches);
      const next = compact ? 'compact' : 'desktop';
      if (placement === next) return;
      if (!placement) {
        const advanced = element.querySelector<HTMLDetailsElement>('.mly-shadow-advanced');
        if (advanced) advanced.open = !compact;
      }
      if (placement === 'desktop') view.ui.remove(element);
      element.classList.toggle('is-compact', compact);
      if (compact) surface.append(element);
      else {
        element.remove();
        view.ui.add(element, 'top-right');
      }
      placement = next;
    };
    updateLayout();
    const observer = container && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateLayout) : null;
    if (observer && container) observer.observe(container);
    win?.addEventListener('resize', updateLayout);
    return () => {
      observer?.disconnect();
      win?.removeEventListener('resize', updateLayout);
      try { if (placement === 'desktop') view.ui.remove(element); }
      finally { element.remove(); }
    };
  }

  showSettings(trigger?: HTMLElement): void { this.panel?.show(trigger); }

  pickExposure(view: SolarLightingView, point: ScreenPoint): boolean {
    return this.ownerView === view && (this.panel?.pickExposure(point) ?? false);
  }

  /** Restore the supplied original scene's lighting and remove its widget after update invalidation.
   * The runtime invalidates the solar map revision before calling this operation.
   */
  restore(ownerView: { type: string } | undefined): void {
    const view = this.ownerView || (ownerView?.type === '3d' ? ownerView as SolarLightingView : null);
    this.ownerView = null;
    if (view) {
      if (this.originalLighting) { view.environment.lighting = this.originalLighting; this.originalLighting = null; }
      const model = this.model, panel = this.panel;
      const detachPanel = this.detachPanel;
      this.model = null; this.panel = null; this.detachPanel = null;
      try { detachPanel?.(); }
      finally { panel?.dispose(); model?.destroy(); }
    }
  }
}
