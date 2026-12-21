import { TILE_URLS, STYLE_SOURCE_IDS, STYLE_LAYER_IDS } from "../../utils/constants";

interface SourceLayer { style: unknown; }
export interface MinimapLayerInput<L> {
  mainLayers: { includes(layer: object): boolean };
  coverage(): SourceLayer | null | undefined;
  trafficSigns(): SourceLayer | null | undefined;
  objects(): SourceLayer | null | undefined;
  accessToken(): string;
  coverageCopies?: L[];
  selection?: { id: string | null; bind(select: (id: string | null) => void): void };
  VectorTileLayer: new (properties: { style: unknown; opacity: number }) => L;
  warn: (...args: unknown[]) => void;
}

/** Copy layer styles only; map insertion and tracking-layer order belong to the caller. */
export function buildMinimapLayers<L>({
  mainLayers, coverage, coverageCopies, selection, trafficSigns, objects, accessToken, VectorTileLayer, warn,
}: MinimapLayerInput<L>): L[] {
  const layersToAdd: L[] = [];
  const isLayerActive = (layer: SourceLayer | null | undefined) => layer && mainLayers.includes(layer);
  for (const read of [coverage, trafficSigns, objects]) {
    if (isLayerActive(read())) {
      try {
        const styleCopy = JSON.parse(JSON.stringify(read()!.style));
        // Undo only the paired filters added by NativeSequenceSelection.
        // A snapshot must not keep highlighting the route from fullscreen entry.
        if (selection && read === coverage && Array.isArray(styleCopy.layers)) {
          const layers: any[] = styleCopy.layers;
          const ids = new Set(layers.map(layer => layer.id));
          styleCopy.layers = layers.filter(layer => !(layer.id?.endsWith('-sequence-blue') && ids.has(layer.id.slice(0, -'-sequence-blue'.length))));
          for (const layer of styleCopy.layers) {
            if (!ids.has(layer.id + '-sequence-blue')) continue;
            const filter = layer.filter;
            if (filter?.[0] === '!in') delete layer.filter;
            else if (filter?.[0] === 'all' && filter[2]?.[0] === '!in') layer.filter = filter[1];
          }
        }
        const copy = new VectorTileLayer({ style: styleCopy, opacity: 0.6 });
        layersToAdd.push(copy);
        if (read === coverage) coverageCopies?.push(copy);
      } catch (e) { }
    }
  }
  // Minimap circles retain full point context independently of main-map visibility settings.
  try {
    const vectorTileSourceUrl = `${TILE_URLS.COVERAGE}?access_token=${accessToken()}`;
    const style = {
      version: 8,
      sources: {
        [STYLE_SOURCE_IDS.MAPILLARY]: { type: "vector", tiles: [vectorTileSourceUrl], minzoom: 0, maxzoom: 14 },
      },
      layers: [
        {
          id: STYLE_LAYER_IDS.SEQUENCE, source: STYLE_SOURCE_IDS.MAPILLARY,
          "source-layer": STYLE_LAYER_IDS.SEQUENCE, type: "line",
          paint: { "line-opacity": 0.6, "line-color": "#35AF6D", "line-width": 1.5 },
        },
        {
          id: STYLE_LAYER_IDS.IMAGE, source: STYLE_SOURCE_IDS.MAPILLARY,
          "source-layer": STYLE_LAYER_IDS.IMAGE, type: "circle",
          paint: { "circle-radius": 2, "circle-color": "#35AF6D", "circle-stroke-color": "#ffffff", "circle-stroke-width": 1, "circle-opacity": 1, "circle-stroke-opacity": 1 },
        },
      ],
    };
    // Use the existing context source so a partial preview cannot leave gaps
    // when playback reaches tiles outside the main map's cached viewport.
    const highlight = (id: string | null) => style.layers.map(base => {
      const line = base.type === 'line';
      return {
        ...base, id: base.id + '-minimap-selected',
        filter: ['in', line ? 'id' : 'sequence_id', id ?? ''],
        paint: line
          ? { ...base.paint, 'line-color': '#0000ff', 'line-width': 2, 'line-opacity': 1 }
          : { ...base.paint, 'circle-color': '#0000ff' },
      };
    });
    const initial = selection?.id ?? null;
    const contextStyle = selection ? { ...style, layers: [...style.layers, ...highlight(initial)] } : style;
    const context = new VectorTileLayer({ style: contextStyle, opacity: 0.8 });
    if (selection) {
      const layer = context as L & {
        readonly destroyed: boolean;
        when(): PromiseLike<unknown>;
        setStyleLayer(style: unknown): void;
      };
      let requested = initial;
      let revision = 0;
      selection.bind(id => {
        if (requested === id || layer.destroyed) return;
        requested = id;
        const ticket = ++revision;
        void Promise.resolve(layer.when()).then(() => {
          if (ticket !== revision || layer.destroyed) return;
          for (const next of highlight(id)) layer.setStyleLayer(next);
        }).catch(error => {
          if (ticket === revision && !layer.destroyed) warn('Minimap selection update failed', error);
        });
      });
    }
    layersToAdd.push(context);
    coverageCopies?.push(context);
  } catch (error) {
    warn("Could not add coverage layer to minimap:", error);
  }
  return layersToAdd;
}
