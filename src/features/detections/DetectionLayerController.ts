import { loadScaleSprites } from '../../utils/spriteUtils';
import { DEFAULT_FILTER_LABELS, LAYER_IDS, STYLE_LAYER_IDS, STYLE_SOURCE_IDS } from '../../utils/constants';
import { categoryDisplayStyle, type CategoryDisplayMode, type MapCategoryFilter } from './categorySelection';
import { detectionLabelStyle } from './detectionLabels';

export type DetectionKind = 'signs' | 'objects';
export interface DetectionAppearance {
  scale: number;
  opacity: number;
  reduceOverlap: boolean;
  labels: boolean;
  mode: CategoryDisplayMode;
}
export interface DetectionTileLayer {
  style: any;
  destroyed?: boolean;
  visible: boolean;
  opacity: number;
  load(): Promise<unknown>;
  readonly loaded?: boolean;
  getStyleLayer?(id: string): any;
  setStyleLayer?(style: any, index?: number): void;
  setSpriteSource?(source: __esri.SpriteSourceImageInfo): Promise<__esri.SpriteSource | null | undefined>;
  getLayoutProperties(id: string): any;
  setLayoutProperties(id: string, properties: any): void;
  destroy(): void;
}
export interface DetectionLayerView<L> {
  readonly type?: string;
  destroyed?: boolean;
  map: {
    layers: { includes(layer: L): boolean };
    findLayerById(id: string): unknown;
    add(layer: L): unknown;
    remove(layer: L): unknown;
  };
}
export interface DetectionLayerHost<L extends DetectionTileLayer, V extends DetectionLayerView<L>> {
  view(): V | null;
  disposed(): boolean;
  updating?(layer: L): boolean;
  appearance(kind: DetectionKind): DetectionAppearance;
  selection(kind: DetectionKind): MapCategoryFilter;
  codes(kind: DetectionKind): Iterable<string>;
  source(kind: DetectionKind): { tiles: string; sprite: string };
  create(properties: { id: string; title: string; style: any }): L;
  own(layer: L): void;
  loading(kind: DetectionKind, view: V, layer: L): void;
  clearLoading(kind: DetectionKind): void;
  error(kind: DetectionKind, phase: 'filter' | 'appearance', error: unknown): void;
}

const definitions = {
  signs: { id: LAYER_IDS.TRAFFIC_SIGNS_VT, style: STYLE_LAYER_IDS.TRAFFIC_SIGNS_ICONS,
    source: STYLE_SOURCE_IDS.TRAFFIC_SIGNS, sourceLayer: 'traffic_sign',
    title: 'Mapillary Traffic Signs Coverage', all: DEFAULT_FILTER_LABELS.TRAFFIC_SIGNS },
  objects: { id: LAYER_IDS.OBJECTS_VT, style: STYLE_LAYER_IDS.OBJECTS_ICONS,
    source: STYLE_SOURCE_IDS.OBJECTS, sourceLayer: 'point',
    title: 'Mapillary Objects Coverage', all: DEFAULT_FILTER_LABELS.OBJECTS },
} as const;

// Both atlas densities represent a 32 CSS pixel icon. Let the renderer
// interpolate at fractional zoom levels without rebuilding the layer.
const iconPixels = [16, 18, 20, 24, 28, 32, 36];
function iconSize(scale: number) {
  return { base: 1, stops: iconPixels.map(
    (pixels, index) => [14 + index, pixels * scale / 32]
  ) };
}

/** Owns only detection tiles. UI state, picking and exports remain host-owned. */
export class DetectionLayerController<L extends DetectionTileLayer, V extends DetectionLayerView<L>> {
  private records = new Map<DetectionKind, { layer: L; view: V | null; map: V['map'] | null }>();
  private owned = new WeakSet<L>();
  private resolutions = new WeakMap<L, {
    ratio: 1 | 2;
    pending?: Promise<void>;
    applying?: boolean;
  }>();
  private pngOnly = new Set<DetectionKind>();

  usePng(kind: DetectionKind, layer: L): void {
    const record = this.records.get(kind);
    if (this.pngOnly.has(kind) || !record || record.layer !== layer || !this.owned.has(layer) ||
        layer.destroyed || this.host.disposed()) return;
    this.pngOnly.add(kind);
    if (!record.view) { this.reset(kind); return; }
    if (record.view === this.host.view() && record.map?.layers.includes(layer)) this.filter(kind);
  }
  constructor(private readonly host: DetectionLayerHost<L, V>) {}

  layer(kind: DetectionKind): L | null { return this.records.get(kind)?.layer ?? null; }

  /** Click-only tolerance in CSS pixels, following the map's linear size stops. */
  pickRadius(kind: DetectionKind, zoom: number): number {
    const position = Math.max(0, Math.min(iconPixels.length - 1, zoom - 14));
    const lower = Math.floor(position), fraction = position - lower;
    const size = iconPixels[lower] * (1 - fraction) + iconPixels[Math.ceil(position)] * fraction;
    return Math.max(12, Math.min(36, size * this.host.appearance(kind).scale / 2));
  }

  private configuredStyle(kind: DetectionKind, style: any): any {
    const definition = definitions[kind], appearance = this.host.appearance(kind);
    const next = JSON.parse(JSON.stringify(style));
    if (this.pngOnly.has(kind)) delete next['sprite-format'];
    else next['sprite-format'] = 'webp';
    const icons = next.layers.find((layer: any) => layer.id === definition.style);
    if (icons) {
      const display = categoryDisplayStyle(this.host.selection(kind), definition.all, appearance.mode);
      if (display.filter) icons.filter = display.filter;
      else delete icons.filter;
      icons.paint = { ...icons.paint, 'icon-opacity': display.opacity };
      icons.layout = { ...icons.layout, 'icon-size': iconSize(appearance.scale),
        'icon-allow-overlap': !appearance.reduceOverlap, 'icon-ignore-placement': !appearance.reduceOverlap };
    }
    return detectionLabelStyle(next, definition.style, kind, this.host.codes(kind),
      this.host.selection(kind), definition.all, appearance.labels);
  }

  private create(kind: DetectionKind, style: any): L {
    const definition = definitions[kind];
    // A fresh layer starts on ArcGIS's display-density source, even if
    // the user retained a large scale across a label or filter rebuild.
    if (this.host.view()?.type && this.host.appearance(kind).scale >= 1.5 &&
        (typeof window === 'undefined' || (window.devicePixelRatio || 1) <= 1.15)) {
      const icons = style.layers.find((rule: any) => rule.id === definition.style);
      if (icons) icons.layout['icon-size'] = iconSize(1);
    }
    const layer = this.host.create({ id: definition.id, title: definition.title, style });
    this.owned.add(layer);
    this.host.own(layer);
    layer.opacity = this.host.appearance(kind).opacity;
    return layer;
  }

  initialize(kind: DetectionKind): L | null {
    if (this.host.disposed()) return null;
    const definition = definitions[kind], source = this.host.source(kind);
    const style = this.configuredStyle(kind, { version: 8, sprite: source.sprite,
      sources: { [definition.source]: { type: 'vector', tiles: [source.tiles], minzoom: 14, maxzoom: 14 } },
      layers: [{ id: definition.style, source: definition.source, 'source-layer': definition.sourceLayer,
        type: 'symbol', layout: { 'icon-image': ['get', 'value'] } }] });
    const layer = this.create(kind, style);
    this.reset(kind);
    this.records.set(kind, { layer, view: null, map: null });
    return layer;
  }

  filter(kind: DetectionKind): L | null {
    const record = this.records.get(kind), view = this.host.view();
    if (!record || !view || view.destroyed || this.host.disposed()) return null;
    let replacement: L | null = null;
    try {
      const layer = record.layer;
      const style = this.configuredStyle(kind, layer.style);
      // A loaded 2D layer owns its sprite source. Changing its single icon
      // rule preserves that source and the current manual density override.
      // Label layers and format transitions still require full replacement.
      if (view.type === '2d' && record.view === view && record.map === view.map &&
          this.owned.has(layer) && layer.loaded && !layer.destroyed &&
          view.map.layers.includes(layer) && layer.getStyleLayer && layer.setStyleLayer &&
          layer.style.layers.length === 1 && style.layers.length === 1 &&
          style.layers[0].id === definitions[kind].style &&
          style['sprite-format'] === layer.style['sprite-format']) {
        const next = style.layers[0];
        try {
          const current = layer.getStyleLayer(next.id);
          if (current?.type === 'symbol' && current.source === next.source &&
              current['source-layer'] === next['source-layer']) {
            // A filter can change while the larger sheet is downloading.
            // Keep the displayed size until applyAppearance releases it.
            if (this.resolutions.get(layer)?.pending && current.layout?.['icon-size']) {
              next.layout['icon-size'] = current.layout['icon-size'];
            }
            if (JSON.stringify(current) !== JSON.stringify(next)) layer.setStyleLayer(next, 0);
            void this.applyAppearance(kind);
            return layer;
          }
        } catch {
          // Older SDK implementations may reject a style edit. Rebuild below.
        }
      }
      replacement = this.create(kind, style);
      // Keep native layer replacement order; retire the old renderer only after add succeeds.
      if (record.map?.layers.includes(record.layer)) record.map.remove(record.layer);
      view.map.add(replacement);
      this.records.set(kind, { layer: replacement, view, map: view.map });
      this.release(record);
      this.host.loading(kind, view, replacement);
      void this.applyAppearance(kind);
      return replacement;
    } catch (error) {
      if (replacement && this.records.get(kind)?.layer !== replacement) {
        if (view.map.layers.includes(replacement)) view.map.remove(replacement);
        replacement.destroy();
      }
      if (this.records.get(kind) === record && record.map && !record.layer.destroyed && !record.map.layers.includes(record.layer)) record.map.add(record.layer);
      this.host.error(kind, 'filter', error);
      return null;
    }
  }

  sync(kind: DetectionKind, active: boolean): void {
    const view = this.host.view();
    if (!view || view.destroyed || this.host.disposed()) { this.host.clearLoading(kind); return; }
    const record = this.records.get(kind);
    if (!active) {
      this.host.clearLoading(kind);
      if (record && this.owned.has(record.layer)) {
        if (record.map?.layers.includes(record.layer)) record.map.remove(record.layer);
        this.records.set(kind, {layer:record.layer,view:null,map:null});
      } else this.records.delete(kind);
      return;
    }
    const existing = view.map.findLayerById(definitions[kind].id) as L | undefined;
    let layer = existing && !existing.destroyed ? existing : null;
    if (layer && record?.layer !== layer) {
      if (record) this.release(record);
      this.records.set(kind, { layer, view, map: view.map });
    } else if (!layer) {
      layer = record && !record.layer.destroyed && (!record.map || record.map === view.map)
        ? record.layer : this.initialize(kind);
      if (!layer) return;
      view.map.add(layer);
      this.records.set(kind, { layer, view, map: view.map });
    } else this.records.set(kind, { layer, view, map: view.map });
    layer.visible = true;
    const appearance = this.host.appearance(kind);
    if (this.host.selection(kind) || appearance.labels) this.filter(kind);
    else {
      void this.applyAppearance(kind);
      this.host.loading(kind, view, layer);
    }
  }

  setOpacity(kind: DetectionKind, opacity: number): void {
    const layer = this.layer(kind);
    if (layer && !layer.destroyed) layer.opacity = opacity;
  }

  // Manual scale changes only. Map zoom continues to use native style stops.
  private async syncResolution(kind: DetectionKind, layer: L): Promise<void> {
    if (!this.owned.has(layer) || !layer.setSpriteSource) return;
    const active = () => {
      const record = this.records.get(kind);
      return record?.layer === layer && !!record.view && !record.view.destroyed &&
        record.view === this.host.view() && record.map === record.view.map &&
        record.map?.layers.includes(layer) && !this.host.disposed() && !layer.destroyed;
    };
    if (!active()) return;
    const density = () => typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
    const desired = () => density() > 1.15 || this.host.appearance(kind).scale >= 1.5 ? 2 : 1;
    let state = this.resolutions.get(layer);
    if (!state) {
      state = { ratio: density() > 1.15 ? 2 : 1 };
      this.resolutions.set(layer, state);
    }
    const target = desired();
    if (target === state.ratio && !state.applying) return;
    if (state.pending) return state.pending;

    // Share one deadline across rapid scale changes. After two seconds allow
    // the requested size on the current artwork, keeping the upgrade alive.
    const transition = state;
    let release!: () => void;
    const ready = new Promise<void>(resolve => { release = resolve; });
    transition.pending = ready;
    const timer = setTimeout(release, 2000);
    const wanted = () => active() && desired() === target;
    const commit = async () => {
      const pair = await loadScaleSprites(this.host.source(kind).sprite, target, this.pngOnly.has(kind));
      if (!wanted()) return;
      // Give an earlier style/tile pass time to finish before sending the
      // sprite event. Never block indefinitely on an updating layer view.
      for (let i = 0; i < 10 && this.host.updating?.(layer); i++) {
        await new Promise<void>(resolve => setTimeout(resolve, 40));
        if (!wanted()) return;
      }
      transition.applying = true;
      const result = await layer.setSpriteSource!({ type: 'image', spriteUrl: this.host.source(kind).sprite,
        pixelRatio: density(), spriteSource1x: pair, spriteSource2x: pair });
      // Verify the SDK's accepted cell dimensions when available. The
      // public API does not expose the GPU's final presented frame.
      const sample = pair.json && Object.keys(pair.json)[0];
      const info = sample && result?.getSpriteInfo?.(sample);
      if (!result || result.loadStatus === 'failed' ||
          (sample && (!info || info.width !== 32 * target || info.pixelRatio !== target))) {
        throw new Error('ArcGIS could not load the sprite source.');
      }
      transition.ratio = target;
    };
    void commit().catch(error => {
      if (wanted()) console.warn('Keeping the current sprite artwork.', error);
    }).finally(() => {
      clearTimeout(timer);
      transition.pending = undefined;
      transition.applying = false;
      release();
      // An SDK call already in progress cannot be cancelled. Correct it if
      // the user crossed the density threshold again during that call.
      if (active() && desired() !== target && desired() !== transition.ratio) {
        void this.applyAppearance(kind);
      }
    });
    return ready;
  }

  async applyAppearance(kind: DetectionKind): Promise<void> {
    const record = this.records.get(kind), layer = record?.layer, view = this.host.view(), map = view?.map;
    if (!layer || layer.destroyed || this.host.disposed()) return;
    layer.opacity = this.host.appearance(kind).opacity;
    const current = () => !this.host.disposed() && !layer.destroyed && this.records.get(kind) === record &&
      this.host.view() === view && view?.map === map && !view?.destroyed;
    try {
      await layer.load();
      if (!current()) return;
      await this.syncResolution(kind, layer);
      if (!current()) return;
      const appearance = this.host.appearance(kind), id = definitions[kind].style;
      // ArcGIS emits layout-change even for identical writes. Compare the live
      // style so a reset or an externally modified layer can still be repaired.
      const layout = layer.getLayoutProperties(id);
      const size = iconSize(appearance.scale), currentSize = layout?.['icon-size'];
      const overlap = !appearance.reduceOverlap;
      const sameSize = currentSize?.base === size.base && Array.isArray(currentSize.stops) &&
        currentSize.stops.length === size.stops.length && size.stops.every(([zoom, value], i) =>
          currentSize.stops[i]?.[0] === zoom && currentSize.stops[i]?.[1] === value);
      if (!sameSize || layout['icon-allow-overlap'] !== overlap || layout['icon-ignore-placement'] !== overlap) {
        layer.setLayoutProperties(id, { ...layout, 'icon-size': size,
          'icon-allow-overlap': overlap, 'icon-ignore-placement': overlap });
      }
    } catch (error) { if (current()) this.host.error(kind, 'appearance', error); }
  }

  private release(record: { layer: L; map: V['map'] | null }): void {
    if (this.owned.has(record.layer) && record.map?.layers.includes(record.layer)) record.map.remove(record.layer);
    if (this.owned.has(record.layer) && !record.layer.destroyed) record.layer.destroy();
  }

  reset(kind: DetectionKind): void {
    const record = this.records.get(kind);
    this.records.delete(kind);
    this.host.clearLoading(kind);
    if (record) this.release(record);
  }

  clear(): void { this.reset('signs'); this.reset('objects'); }
}
