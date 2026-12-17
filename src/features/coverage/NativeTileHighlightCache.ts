export interface NativeHighlightLayer { visible: boolean; destroy(): void }
export interface NativeHighlightHost<L> {
  readonly measureHighlight?: <T>(role: 'hover' | 'selected', stage: string, run: () => T) => T;
  readonly deferHoverDestroy?: boolean;
  openingImage?(): boolean;
  deferredHover?(): void;
  shown?(role: 'hover' | 'selected'): void;
  create(style: any, id: string): L;
  attach(layer: L): void;
  remove(layer: L): void;
}

/** SceneView rasterizes tile symbols onto terrain, including their scale and softness.
 * Keep that renderer for highlight fidelity, but never restyle it or the base coverage.
 * Two fixed-style layers per role bound GPU resources and make recent targets reusable.
 */
export class NativeTileHighlightCache<L extends NativeHighlightLayer> {
  private entries = new Map<string, { layer: L; role: 'selected' | 'hover' }>();
  private selectedKey: string | null = null;
  private selectedVisible = true;

  setSelectedVisible(visible: boolean): void {
    this.selectedVisible = visible;
    for (const [key, entry] of this.entries) {
      if (entry.role === 'selected') this.setVisibility(entry.layer, visible && key === this.selectedKey, entry.role);
    }
  }

  private setVisibility(layer: L, visible: boolean, role?: 'hover' | 'selected', timingRole = role): void {
    if (layer.visible !== visible) {
      if (visible && role) this.host.shown?.(role);
      const measure = this.host.measureHighlight;
      if (timingRole && measure) measure(timingRole, 'visibility', () => { layer.visible = visible; });
      else layer.visible = visible;
    }
  }

  get hasPendingHover(): boolean { return this.pendingHover !== null; }

  private pendingHover: { key: string; work: Promise<void>; timer: ReturnType<typeof setTimeout>; resolve: () => void } | null = null;

  constructor(private host: NativeHighlightHost<L>, private style: any, private coldHoverDelay = 0) {}

  private cancelPendingHover(): void {
    if (!this.pendingHover) return;
    clearTimeout(this.pendingHover.timer);
    this.pendingHover.resolve();
    this.pendingHover = null;
  }

  show(role: 'selected' | 'hover', sequenceId: string | null): void | Promise<void> {
    const key = sequenceId ? `${role}:${sequenceId}` : null;
    if (role === 'hover' && this.pendingHover?.key === key) return this.pendingHover.work;
    if (role === 'selected') this.selectedKey = key;
    const visible = role === 'hover' || this.selectedVisible;
    for (const [entryKey, entry] of this.entries) if (entry.role === role) this.setVisibility(entry.layer, visible && entryKey === key, role);
    if (role === 'hover') {
      this.cancelPendingHover();
      // Avoid attaching native layers for sequences briefly crossed by the pointer.
      if (key && sequenceId && this.coldHoverDelay > 0 && !this.entries.has(key)) {
        let resolve!: () => void;
        let reject!: (error: unknown) => void;
        const work = new Promise<void>((done, fail) => { resolve = done; reject = fail; });
        // Keep pointer churn from attaching a new terrain layer during image
        // opening. Only a cold hover waits, with a bounded grace period.
        const deadline = performance.now() + this.coldHoverDelay + 160;
        let deferred = false;
        const attach = () => {
          if (this.pendingHover?.work !== work) return;
          try {
            const left = deadline - performance.now();
            if (left > 0 && this.host.openingImage?.()) {
              if (!deferred) this.host.deferredHover?.();
              deferred = true;
              this.pendingHover.timer = setTimeout(attach, Math.min(40, Math.ceil(left)));
              return;
            }
            this.pendingHover = null;
            this.showNow(role, key, sequenceId, visible);
            resolve();
          } catch (error) { this.pendingHover = null; reject(error); }
        };
        const timer = setTimeout(attach, this.coldHoverDelay);
        this.pendingHover = { key, work, timer, resolve };
        return work;
      }
    }
    if (key && sequenceId) this.showNow(role, key, sequenceId, visible);
  }

  private retired?: { layer: L; timer: ReturnType<typeof setTimeout> };

  private flushRetired(): void {
    const item = this.retired;
    if (!item) return;
    this.retired = undefined;
    clearTimeout(item.timer);
    const measure = this.host.measureHighlight;
    try {
      if (measure) measure('hover', 'deferredDestroy', () => item.layer.destroy());
      else item.layer.destroy();
    } catch { console.warn('[Mapillary] Detached hover layer cleanup failed'); }
  }

  private showNow(role: 'selected' | 'hover', key: string, sequenceId: string, visible: boolean): void {
    let entry = this.entries.get(key);
    if (entry) this.entries.delete(key);
    else {
      const measure = this.host.measureHighlight;
      const split = role === 'hover' && this.host.deferHoverDestroy === true;
      const started = split ? performance.now() : 0;
      const buildStyle = () => {
        const layers = this.style.layers.filter((layer: any) => layer['source-layer'] === 'sequence'
          || (role === 'selected' && layer['source-layer'] === 'image')).map((layer: any) => ({
            ...layer,
            id: `${layer.id}-${role}`,
            filter: ['all', ...(layer.filter ? [layer.filter] : []),
              ['==', layer['source-layer'] === 'image' ? 'sequence_id' : 'id', sequenceId]],
            paint: { ...layer.paint, ...(role === 'hover' ? { 'line-color': '#00ff88', 'line-width': 6, 'line-opacity': 1 }
              : { [layer.type === 'line' ? 'line-color' : 'circle-color']: '#0000ff' }) },
          }));
        return { ...this.style, layers };
      };
      const style = measure ? measure(role, 'style', buildStyle) : buildStyle();
      const id = `mapillary-cached-${role}-${sequenceId}`;
      const layer = measure ? measure(role, 'create', () => this.host.create(style, id)) : this.host.create(style, id);
      try {
        this.setVisibility(layer, visible, undefined, role);
        if (visible) this.host.shown?.(role);
        if (measure) measure(role, 'attach', () => this.host.attach(layer));
        else this.host.attach(layer);
      } catch (error) { layer.destroy(); throw error; }
      entry = { layer, role };
      this.entries.set(key, entry);
      const roleKeys = [...this.entries].filter(([, item]) => item.role === role).map(([id]) => id);
      if (roleKeys.length > 2) {
        const oldest = roleKeys[0], retired = this.entries.get(oldest)!;
        this.entries.delete(oldest);
        if (measure) measure(role, 'remove', () => this.host.remove(retired.layer));
        else this.host.remove(retired.layer);
        // Only detached hover layers qualify. Bound extra retention to one layer.
        if (split && !this.retired && performance.now() - started >= 8) {
          this.retired = { layer: retired.layer, timer: setTimeout(() => this.flushRetired(), 0) };
        } else if (measure) measure(role, 'destroy', () => retired.layer.destroy());
        else retired.layer.destroy();
      }
      return;
    }
    this.entries.set(key, entry);
  }
  dispose(): void {
    this.flushRetired();
    this.cancelPendingHover();
    for (const { layer } of this.entries.values()) { this.host.remove(layer); layer.destroy(); }
    this.entries.clear();
  }
}
