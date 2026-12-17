export interface NativeHighlightLayer { visible: boolean; destroy(): void }
export interface NativeHighlightHost<L> {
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

  private setVisibility(layer: L, visible: boolean, role?: 'hover' | 'selected'): void {
    if (layer.visible !== visible) {
      if (visible && role) this.host.shown?.(role);
      layer.visible = visible;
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

  private showNow(role: 'selected' | 'hover', key: string, sequenceId: string, visible: boolean): void {
    let entry = this.entries.get(key);
    if (entry) this.entries.delete(key);
    else {
      const layers = this.style.layers.filter((layer: any) => layer['source-layer'] === 'sequence'
        || (role === 'selected' && layer['source-layer'] === 'image')).map((layer: any) => ({
          ...layer,
          id: `${layer.id}-${role}`,
          filter: ['all', ...(layer.filter ? [layer.filter] : []),
            ['==', layer['source-layer'] === 'image' ? 'sequence_id' : 'id', sequenceId]],
          paint: { ...layer.paint, ...(role === 'hover' ? { 'line-color': '#00ff88', 'line-width': 6, 'line-opacity': 1 }
            : { [layer.type === 'line' ? 'line-color' : 'circle-color']: '#0000ff' }) },
        }));
      const layer = this.host.create({ ...this.style, layers }, `mapillary-cached-${role}-${sequenceId}`);
      try {
        this.setVisibility(layer, visible);
        if (visible) this.host.shown?.(role);
        this.host.attach(layer);
      } catch (error) { layer.destroy(); throw error; }
      entry = { layer, role };
    }
    this.entries.set(key, entry);
    const roleKeys = [...this.entries].filter(([, entry]) => entry.role === role).map(([key]) => key);
    while (roleKeys.length > 2) {
      const oldest = roleKeys.shift()!, retired = this.entries.get(oldest)!;
      this.entries.delete(oldest); this.host.remove(retired.layer); retired.layer.destroy();
    }
  }
  dispose(): void {
    this.cancelPendingHover();
    for (const { layer } of this.entries.values()) { this.host.remove(layer); layer.destroy(); }
    this.entries.clear();
  }
}
