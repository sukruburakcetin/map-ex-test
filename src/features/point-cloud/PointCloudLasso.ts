import type { LassoVertex } from './lassoProjection';

let highlightId=0;
export interface LassoPointerTarget {
  getBoundingClientRect(): { left: number; top: number };
  setPointerCapture?(pointerId: number): void;
  hasPointerCapture?(pointerId: number): boolean;
  releasePointerCapture?(pointerId: number): void;
}
export interface LassoPointerEvent {
  currentTarget: LassoPointerTarget;
  pointerId: number;
  clientX: number;
  clientY: number;
  preventDefault(): void;
}
export interface LassoHighlightHandle { remove(): void; }
interface LassoLayerView {
  highlight(ids: number[],options?:{name:string}): LassoHighlightHandle;
  updating?: boolean;
  watch?(property: 'updating', callback: (updating: boolean) => void): LassoHighlightHandle;
}
export interface LassoView { destroyed?: boolean; map?: unknown; }
export interface LassoLayer { destroyed?: boolean; }
export interface PointCloudLassoDependencies<L, V> {
  startPolygon(point: LassoVertex): void;
  previewPolygon(points: LassoVertex[]): void;
  complete(points: LassoVertex[]): void;
  readTarget(): { layer: L; view: V } | null;
  readObjectIds(): number[];
  whenLayerView(view: V, layer: L): PromiseLike<LassoLayerView>;
}

/** Owns an SVG pointer gesture and one asynchronous map highlight, without React state,
 * GL state or point-array copies. Polygon/selection state and viewer feedback stay in
 * the runtime adapters; numerical projection has its own pure feature entry point.
 */
export class PointCloudLasso<L extends LassoLayer, V extends LassoView> {
  private frame: number | null = null;
  private gesture: { points: LassoVertex[]; target: LassoPointerTarget; pointerId: number } | null = null;
  get drawing():boolean { return !!this.gesture; }
  private handle: LassoHighlightHandle | null = null;
  private revision = 0;
  private highlightWatch: LassoHighlightHandle | null = null;
  /** Bind live readers/SDK operations once; construction performs no work. */
  constructor(private readonly dependencies: PointCloudLassoDependencies<L, V>) {}

  /** Begin a pointer gesture in SVG CSS pixels; touch does not depend on e.buttons. */
  start(event: LassoPointerEvent): void {
    event.preventDefault();
    this.cancelGesture();
    const rect = event.currentTarget.getBoundingClientRect();
    const point: LassoVertex = [event.clientX - rect.left, event.clientY - rect.top];
    this.gesture = { target: event.currentTarget, pointerId: event.pointerId, points: [point] };
    this.dependencies.startPolygon(point);
    try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch (_) {}
  }

  /** Keep all CSS-pixel samples but publish at most one immutable preview per frame. */
  move(event: LassoPointerEvent): void {
    if (!this.gesture || this.gesture.pointerId !== event.pointerId || this.gesture.target !== event.currentTarget) return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    const gesture = this.gesture;
    gesture.points.push([event.clientX - rect.left, event.clientY - rect.top]);
    if (this.frame !== null) return;
    if (typeof requestAnimationFrame !== "function") {
      this.dependencies.previewPolygon(gesture.points.slice());
      return;
    }
    this.frame = requestAnimationFrame(() => {
      if (this.gesture !== gesture) return;
      this.frame = null;
      this.dependencies.previewPolygon(gesture.points.slice());
    });
  }

  /** Release capture before computing selection. Duplicate/up-leave events cannot complete twice. */
  end(event: LassoPointerEvent): void {
    if (!this.gesture || this.gesture.pointerId !== event.pointerId || this.gesture.target !== event.currentTarget) return;
    // Publish the full gesture at pointer-up priority, even if a preview is still queued.
    const points = this.gesture.points;
    this.cancelGesture();
    this.dependencies.complete(points);
  }

  /** Cancel on clear/viewer replacement/teardown without committing an unfinished polygon. */
  cancelGesture(): void {
    const gesture = this.gesture; this.gesture = null;
    if (this.frame !== null) {
      cancelAnimationFrame(this.frame);
      this.frame = null;
    }
    if (!gesture) return;
    try {
      if (gesture.target.hasPointerCapture?.(gesture.pointerId)) gesture.target.releasePointerCapture?.(gesture.pointerId);
    } catch (_) {}
  }

  /** Release the previous handle once; view destruction may already have removed it. */
  private releaseHighlight(): void {
    const handle = this.handle; this.handle = null;
    try { handle?.remove(); } catch (_) {}
  }

  /** Apply current confirmed SDK ObjectIDs after layer-view readiness.
   * New requests/clear/dispose invalidate pending callbacks. View, map and layer identity
   * checks reject replacements; a stale promise cannot remove newer feedback.
   */
  private stopHighlightWatch(): void {
    const watch = this.highlightWatch;
    this.highlightWatch = null;
    try { watch?.remove(); } catch (_) {}
  }

  highlight(): void {
    this.stopHighlightWatch();
    const revision = ++this.revision;
    const target = this.dependencies.readTarget();
    if (!target || target.view.destroyed || target.layer.destroyed || !target.view.map) { this.releaseHighlight(); return; }
    const { view, layer } = target, map = view.map;
    try {
      void Promise.resolve(this.dependencies.whenLayerView(view, layer)).then(layerView => {
        const apply = () => {
          const live = this.dependencies.readTarget();
          if (revision !== this.revision || !live || live.view !== view || live.layer !== layer ||
            view.destroyed || layer.destroyed || view.map !== map) return;
          this.releaseHighlight();
          const ids = this.dependencies.readObjectIds();
          if (!ids.length) return;
          // Named highlight styles are scoped to this selection. Never recolor the map default.
          const styles=(view as {highlights?:{length:number;add(style:object):unknown;find?:(fn:(style:{name:string})=>boolean)=>unknown;remove(item:unknown):void}}).highlights;
          if (styles && styles.length<6) {
            const name='cloud-lasso-'+(++highlightId);
            let style:unknown;
            try {
              style=styles.add({name,color:'#ffe600',haloOpacity:1,fillOpacity:1});
              style=styles.find?.(item=>item.name===name) ?? style;
              const handle=layerView.highlight(ids,{name});
              this.handle={remove:()=>{try {handle.remove();} finally {styles.remove(style);}}};
              return;
            } catch (_) { if (style) styles.remove(style); }
          }
          this.handle=layerView.highlight(ids);
        };
        if (revision !== this.revision) return;
        if (layerView.updating && layerView.watch && this.dependencies.readObjectIds().length) {
          try {
            this.highlightWatch = layerView.watch('updating', updating => {
              if (updating || revision !== this.revision) return;
              this.stopHighlightWatch();
              try { apply(); } catch (_) {}
            });
          } catch (_) { /* The immediate highlight can still be attempted. */ }
        }
        apply();
      }).catch(() => {});
    } catch (_) { /* Host view/layer may be destroyed before whenLayerView starts. */ }
  }

  clearHighlight():void {
    ++this.revision;
    this.stopHighlightWatch();
    this.releaseHighlight();
  }

  /** Reusable clear invalidates pending highlight before removing its current handle. */
  clear(): void { ++this.revision; this.cancelGesture(); this.stopHighlightWatch(); this.releaseHighlight(); }
}
