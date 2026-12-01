import { Presentation, englishPresentation } from '../../i18n/PresentationText';

export interface SymbolLegendLayer { destroy(): void; }
export interface SymbolLegendView<L> {
  map?: { add(layer: L): unknown; remove(layer: L): unknown } | null;
}

const marker = (color: string, style = 'circle') => ({
  type: 'simple-marker', style, color, size: 8, outline: { color: 'white', width: 1 },
});
const path = (color: string, geometry: string, outline = color) => ({
  type: 'simple-marker', style: 'path', path: geometry, color, size: 13, outline: { color: outline, width: 1 },
});
const line = (color: string) => path(color, 'M0 0 L16 0 L16 2 L0 2 Z');
const symbols = [
  { value: 'coverage-sequence', label: 'Coverage Sequences', symbol: line('#35AF6D') },
  { value: 'coverage-image', label: 'Image Points', symbol: marker('#35AF6D') },
  { value: 'selected-sequence', label: 'Selected Sequence', symbol: line('#0000ff') },
  { value: 'selected-frame', label: 'Selected Frames', symbol: marker('#0000ff') },
  { value: 'active', label: 'Current View', symbol: marker('#00ff00') },
  { value: 'direction', label: 'Viewing Direction', symbol: path('#ffb300', 'M8 14 L1 2 Q8 -2 15 2 Z', '#ff9800') },
];

/** Renderer-only client-side layers. The host legend reads their symbols without copying any map features. */
export class MapSymbolLegend<L extends SymbolLegendLayer, V extends SymbolLegendView<L>> {
  layer: L | null = null;
  private notesLayer: L | null = null;
  private communityCategories: readonly {name:string;color:string}[] = [];
  private workspaceName = '';
  private map: NonNullable<SymbolLegendView<L>['map']> | null = null;

  constructor(private createLayer: (properties: any) => L, private readonly l10n: Presentation = englishPresentation) {}

  sync(view: V, widgetId: string | null | undefined): void {
    const map = view?.map;
    if (!map) { this.clear(); return; }
    if (this.map !== map) this.clear();
    if (this.layer) return;
    const create = (suffix: string, title: string, infos: ReturnType<typeof this.noteSymbols>) => this.createLayer({
      id: `mapillary-symbol-legend-${widgetId || 'explorer'}${suffix}`, title,
      source: [], fields: [{ name: 'OBJECTID', type: 'oid' }, { name: 'symbol_role', type: 'string' }],
      objectIdField: 'OBJECTID', geometryType: 'point', spatialReference: { wkid: 4326 },
      listMode: 'hide', popupEnabled: false, legendEnabled: true,
      renderer: { type: 'unique-value', field: 'symbol_role', defaultSymbol: null, uniqueValueInfos: infos },
    });
    this.map = map;
    try {
      this.notesLayer = create('-notes', this.l10n.text('Field Notes'), this.noteSymbols());
      map.add(this.notesLayer);
      this.layer = create('', 'Mapillary', this.mapSymbols());
      map.add(this.layer);
    } catch (error) {
      this.clear();
      throw error;
    }
  }

  private mapSymbols() {
    return symbols.map(entry => ({ ...entry, label: this.l10n.text(entry.label) }));
  }

  private noteSymbols() {
    return [
      { value: 'note', label: this.l10n.text('Field Note'), symbol: marker('#f5a623', 'diamond') },
      ...this.communityCategories.map(category => ({
        value: 'community:' + category.name,
        label: `${this.l10n.text('Workspace contributions')} · ${this.workspaceName} · ${category.name}`,
        symbol: marker(category.color, 'diamond'),
      })),
    ];
  }

  setCommunityCategories(categories: readonly {name:string;color:string}[], workspaceName: string): void {
    if (this.workspaceName === workspaceName && categories.length === this.communityCategories.length &&
      categories.every(({ name, color }, index) => name === this.communityCategories[index].name &&
        color === this.communityCategories[index].color)) return;
    this.communityCategories = categories;
    this.workspaceName = workspaceName;
    this.updateRenderer(this.notesLayer, this.noteSymbols());
  }

  private updateRenderer(target: L | null, infos: ReturnType<typeof this.noteSymbols>): void {
    const layer = target as any;
    const renderer = layer?.renderer?.clone?.() || layer?.renderer;
    if (!renderer) return;
    renderer.uniqueValueInfos = infos;
    layer.renderer = renderer;
  }

  refreshLocale(): void {
    if (this.notesLayer) (this.notesLayer as any).title = this.l10n.text('Field Notes');
    this.updateRenderer(this.layer, this.mapSymbols());
    this.updateRenderer(this.notesLayer, this.noteSymbols());
  }

  clear(): void {
    const layers = [this.layer, this.notesLayer], map = this.map;
    this.layer = null; this.notesLayer = null; this.map = null;
    for (const layer of layers) {
      if (layer) {
        try { map?.remove(layer); }
        finally { layer.destroy(); }
      }
    }
  }
}
