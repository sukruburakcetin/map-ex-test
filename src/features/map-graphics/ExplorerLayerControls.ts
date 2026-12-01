/** Layer List switches leave render layers in their existing map order. */
type RenderLayerRole = 'coverage' | 'signs' | 'objects';
export type ExplorerLayerRole = RenderLayerRole | 'sequence' | 'currentView';

const titles: Record<ExplorerLayerRole, string> = {
  objects: 'Objects',
  signs: 'Traffic signs',
  currentView: 'Current View',
  sequence: 'Selected Sequence',
  coverage: 'Coverage',
};

interface ToggleLayer {
  title: string;
  listMode: string;
  visible: boolean;
  watch(property: 'visible', callback: () => void): { remove(): void };
  destroy(): void;
}
interface ControlGroup extends ToggleLayer {
  add(layer: ToggleLayer): unknown;
}
interface ControlMap {
  add(layer: ControlGroup): unknown;
  remove(layer: ControlGroup): unknown;
}
interface RenderLayer {
  listMode: string;
  visible: boolean;
  destroyed?: boolean;
}

export class ExplorerLayerControls {
  private map: ControlMap | null = null;
  private group: ControlGroup | null = null;
  private controls = new Map<ExplorerLayerRole, ToggleLayer>();
  private handles: { remove(): void }[] = [];
  private effective: Record<ExplorerLayerRole, boolean> = { coverage: true, sequence: true, currentView: true, signs: true, objects: true };
  private renderLayers = new Map<RenderLayerRole, { layer: RenderLayer; listMode: string }>();

  constructor(private createLayer: (properties: any) => ToggleLayer, private createGroup: (properties: any) => ControlGroup,
    private text: (source: string) => string, private changed: (role: ExplorerLayerRole, visible: boolean) => void) {}

  sync(map: ControlMap, widgetId: string, coverageVisible = true): void {
    if (map === this.map) return;
    this.clear();
    const group = this.createGroup({ id: `mapillary-visibility-${widgetId}`, title: 'Mapillary', visibilityMode: 'independent' });
    this.map = map;
    this.group = group;
    this.handles.push(group.watch('visible', () => {
      for (const role of this.controls.keys()) this.update(role);
    }));
    for (const role of Object.keys(titles) as ExplorerLayerRole[]) {
      const layer = this.createLayer({ id: `mapillary-visibility-${widgetId}-${role}`, title: this.text(titles[role]), listMode: role === 'signs' || role === 'objects' ? 'hide' : 'show', visible: role !== 'coverage' || coverageVisible });
      this.controls.set(role, layer);
      this.handles.push(layer.watch('visible', () => this.update(role)));
      group.add(layer);
    }
    this.effective.coverage = coverageVisible;
    map.add(group);
  }

  bindLayer(role: RenderLayerRole, layer: RenderLayer | null): void {
    if (!this.group) return;
    const previous = this.renderLayers.get(role);
    if (previous?.layer !== layer) {
      this.restoreLayer(role);
      this.renderLayers.delete(role);
      if (layer) {
        this.renderLayers.set(role, { layer, listMode: layer.listMode });
        layer.listMode = 'hide';
      }
    }
    if (role !== 'coverage') this.controls.get(role)!.listMode = layer ? 'show' : 'hide';
    if (layer && layer.visible !== this.visible(role)) layer.visible = this.visible(role);
  }

  visible(role: ExplorerLayerRole): boolean {
    return this.effective[role];
  }

  private update(role: ExplorerLayerRole): void {
    const visible = this.group?.visible !== false && this.controls.get(role)?.visible !== false;
    if (visible === this.effective[role]) return;
    this.effective[role] = visible;
    if (role === 'coverage' || role === 'signs' || role === 'objects') {
      const layer = this.renderLayers.get(role)?.layer;
      if (layer && !layer.destroyed) layer.visible = visible;
    }
    this.changed(role, visible);
  }

  refreshLocale(): void {
    for (const [role, layer] of this.controls) layer.title = this.text(titles[role]);
  }

  private restoreLayer(role: RenderLayerRole): void {
    const previous = this.renderLayers.get(role);
    if (previous && !previous.layer.destroyed) previous.layer.listMode = previous.listMode;
  }

  clear(): void {
    this.handles.forEach(handle => handle.remove());
    this.handles = [];
    for (const role of this.renderLayers.keys()) this.restoreLayer(role);
    this.renderLayers.clear();
    if (this.group) {
      this.map?.remove(this.group);
      this.group.destroy();
    }
    this.group = null;
    this.map = null;
    this.controls.clear();
    this.effective = { coverage: true, sequence: true, currentView: true, signs: true, objects: true };
  }
}
