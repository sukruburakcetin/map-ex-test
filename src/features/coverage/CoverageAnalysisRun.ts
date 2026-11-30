import type { CoverageAnalysisMeter } from './coverageAnalysisMeter';
import { OVERPASS_ROAD_QUERY, STREET_COVERAGE_CONFIG } from '../../utils/constants';
import { classifyCoverageAsync, coverageAnalysisDelay, insetBbox, parseOverpassRoads, segmentMidpointInBbox, type RoadSegment, type CoverageDisplayTier } from '../../utils/geoUtils';
import type { TurboBbox, TurboFilters, TurboPoint } from '../../utils/turboCoverageUtils';
import type { LocaleValue } from '../../i18n/WidgetLocale';
import { fetchFeatureLayerRoads, isRoadFeatureLayer } from './fetchFeatureLayerRoads';
import { fetchCoverageRoads, type RoadCooldownReason } from './fetchCoverageRoads';

import { classifyRegionalTile, regionalCoverageTiles, regionalTileFailure, canRetryRegionalTile, maxRegionalSegments, summarizeRegionalCoverage, type RegionalCoverageTile, type RegionalTileResult, type RegionalCoverageDetail } from './regionalCoverage';

interface Extent { xmin: number; ymin: number; xmax: number; ymax: number }
interface AnalysisView { extent?: Extent | null; destroyed?: boolean; width?: number; height?: number; rotation?: number }
interface AnalysisStatus { coverageAnalysisOfferRegion?: boolean; coverageAnalysisOfferSmallerArea?: boolean; coverageAnalysisLoading?: boolean; coverageAnalysisProgress?: string; coverageAnalysisMeter?: CoverageAnalysisMeter }
type Coverage = Awaited<ReturnType<typeof classifyCoverageAsync>> & { roadSource?: 'overture'; regionalTiles?: RegionalCoverageTile[] };

export interface CoverageAnalysisHost<View extends AnalysisView> {
  map(): { view: View } | null;
  loading(): boolean;
  coverageReady(): boolean;
  filters(): TurboFilters;
  username(): string;
  configuredUsername(): string | undefined;
  roadEndpoint?(): string | undefined;
  overtureRoads?(): ((bbox: TurboBbox, signal: AbortSignal, walking: boolean) => Promise<RoadSegment[]>) | undefined;
  regionalRoads?(signal: AbortSignal, walking: boolean): {
    read(bbox: TurboBbox): Promise<RoadSegment[]>;
    close(): void;
  };
  token(): string;
  turboActive(): boolean;
  watchExtent(view: View, callback: () => void): { remove(): void };
  geographic(view: View): Extent;
  visitCoverage(bbox: TurboBbox, filters: TurboFilters, signal: AbortSignal, visit: (point: TurboPoint) => void): Promise<void>;
  translate: LocaleValue['t'];
  owned(message: string): string;
  formatNumber(value: number): string;
  showToast(message: string, duration?: number): void;
  showCooldown(seconds: number): void;
  update(patch: AnalysisStatus): void;
  preview?(bbox: TurboBbox, segments: RoadSegment[], tiers: CoverageDisplayTier[], signal: AbortSignal, tiles?: RegionalCoverageTile[]): void;
  publish(bbox: TurboBbox, innerBbox: TurboBbox, segments: RoadSegment[], coverage: Coverage, details?: RegionalCoverageDetail[]): void;
  log(message: string): void;
}

/** Owns coverage analysis from road fetch through guarded result publication. */
export class CoverageAnalysisRun<View extends AnalysisView> {
  private retryAt = 0;
  private cooldownReason: RoadCooldownReason = "rate-limit";
  private capacityFailures = 0;
  private roadCache?: { view: View; area: string; walking: boolean; expires: number; segments: RoadSegment[] };
  private lastRoadSource: string | undefined;
  private controller: AbortController | null = null;
  private revision = 0;
  private current: (() => boolean) | null = null;
  private keepRegionalResult?: () => void;
  private retryRegion?: {
    view: View;
    scope: string;
    bbox: TurboBbox;
    tiles: RegionalCoverageTile[];
    completed: Map<number, RegionalTileResult>;
    now: number;
  };
  private readonly regionalCache = new Map<string, { result: RegionalTileResult; expires: number }>();

  constructor(private readonly host: CoverageAnalysisHost<View>) {}

  get currentCheck(): (() => boolean) | null { return this.current; }

  cancel(keepCompletedTiles = false): void {
    if (keepCompletedTiles) this.keepRegionalResult?.();
    this.keepRegionalResult = undefined;
    ++this.revision;
    this.current = null;
    this.controller?.abort();
    this.controller = null;
    const meter: CoverageAnalysisMeter | undefined = this.retryAt > Date.now()
      ? { kind: 'cooldown', at: this.retryAt } : undefined;
    this.host.update({ coverageAnalysisOfferRegion: false, coverageAnalysisOfferSmallerArea: false, coverageAnalysisLoading: false, coverageAnalysisProgress: undefined, coverageAnalysisMeter: meter });
  }

  async run(smallerArea = false, forceRegional = false, retryFailed = false) {
    const host = this.host;
    const map = host.map();
    if (host.loading() || this.controller) return;
    if (!map || !host.coverageReady()) {
      host.showToast(host.translate('appCoverageIsStillLoadingTryAgainWhenItIs'), 4000);
      return;
    }
    const view = map.view;
    const extentKey = () => view.extent ? [view.extent.xmin, view.extent.ymin, view.extent.xmax, view.extent.ymax, view.width, view.height, view.rotation].join('/') : '';
    const area = extentKey();
    const roadEndpoint = host.roadEndpoint?.();
    const overture = roadEndpoint ? undefined : host.overtureRoads?.();
    if ((smallerArea || forceRegional) && !overture) {
      host.update({ coverageAnalysisOfferRegion: false, coverageAnalysisOfferSmallerArea: false });
      return;
    }
    const roadSource = overture ? 'overture' : roadEndpoint;
    const filters = host.filters();
    const walking = !!overture && filters.onFoot === true;
    if (this.lastRoadSource !== roadSource) {
      this.retryAt = 0;
      this.capacityFailures = 0;
      this.roadCache = undefined;
      this.lastRoadSource = roadSource;
    }
    const cacheArea = smallerArea ? area + "/center" : area;
    const cached = this.roadCache;
    const cachedSegments = cached && cached.view === view && cached.area === cacheArea && cached.walking === walking && cached.expires > Date.now()
      ? cached.segments : undefined;
    if (!cachedSegments && Date.now() < this.retryAt) {
      const seconds = Math.ceil((this.retryAt - Date.now()) / 1000);
      host.update({ coverageAnalysisMeter: { kind: 'cooldown', at: this.retryAt } });
      if (this.cooldownReason === "capacity") {
        host.showToast(host.translate('appRoadBusyRetry', { seconds: host.formatNumber(seconds) }), 5000);
      } else {
        host.showCooldown(seconds);
      }
      return;
    }

    this.cancel();
    const revision = this.revision;
    const controller = new AbortController();
    this.controller = controller;
    const signal = controller.signal;
    const inputKey = () => JSON.stringify({
      filters: host.filters(), username: host.username(),
      configuredUsername: host.configuredUsername(), roadEndpoint: host.roadEndpoint?.(), overture: !!host.overtureRoads?.(), token: host.token()
    });
    const key = inputKey();
    const saved = retryFailed ? this.retryRegion : undefined;
    if (retryFailed && (!saved || saved.view !== view || saved.scope !== key)) {
      this.cancel();
      host.showToast(host.translate('appCoverageRetryContextChanged'));
      return;
    }
    const current = () => !signal.aborted && revision === this.revision && !view.destroyed &&
      host.map()?.view === view && host.turboActive() && key === inputKey() && area === extentKey();
    this.current = current;
    const areaWatch = host.watchExtent(view, () => {
      if (!signal.aborted && !current()) {
        this.cancel();
        host.showToast(host.translate('appAnalysisStoppedBecauseTheMapAreaChangedRunIt'), 5000);
      }
    });
    const progress = (message: string, meter?: CoverageAnalysisMeter) => {
      if (current()) host.update({ coverageAnalysisProgress: message, coverageAnalysisMeter: meter });
    };
    const elapsed = (): CoverageAnalysisMeter => ({ kind: 'elapsed', at: Date.now() });
    host.update({ coverageAnalysisLoading: true, coverageAnalysisProgress: host.translate('appFetchingStreets'), coverageAnalysisMeter: elapsed() });
    let cooldown: CoverageAnalysisMeter | undefined;
    let stage: "roads" | "imagery" | "classification" = "roads";
    let wantsRegion = false;

    try {
      // 1. Current View Bounding Box
      const geo = host.geographic(map.view);
      const { xmin: west, ymin: south, xmax: east, ymax: north } = geo;

      const centerLon = (west + east) / 2;
      const centerLat = (south + north) / 2;
      const halfWidth = Math.min((east - west) / 4, 0.025);
      const halfHeight = Math.min((north - south) / 4, 0.025);
      const bbox: TurboBbox = saved?.bbox ?? (smallerArea
        ? [centerLon - halfWidth, centerLat - halfHeight, centerLon + halfWidth, centerLat + halfHeight]
        : [west, south, east, north]);
      wantsRegion = !!overture && !smallerArea && !!host.regionalRoads &&
        (forceRegional || east - west > 0.20 + 1e-9 || north - south > 0.20 + 1e-9);
      if (wantsRegion) {
        await this.runRegion(bbox, filters, walking, signal, current, progress, key, view, saved);
        return;
      }
      let points: [number, number][] = [];
      let pointTimestamps: (number | null)[] = [];
      const collectImagery = () => host.visitCoverage(bbox, filters, signal, point => {
        points.push([point.lon, point.lat]);
        pointTimestamps.push(point.capturedAt);
        if (stage === 'imagery' && points.length % 25000 === 0) {
          progress(host.translate('appLoadingCoveragePointCount', { count: host.formatNumber(points.length) }));
        }
      });
      // Handle early rejection while roads are still loading.
      const imagery = overture ? Promise.resolve().then(collectImagery).then(
        () => ({ ok: true as const }), error => ({ ok: false as const, error }),
      ) : undefined;

      let segments = cachedSegments;
      if (!segments) {
        if (overture) {
          segments = await overture(bbox, signal, walking);
          if (!current()) return;
        } else if (roadEndpoint && isRoadFeatureLayer(roadEndpoint)) {
          segments = await fetchFeatureLayerRoads(roadEndpoint, [west, south, east, north], signal);
          if (!current()) return;
        } else {
          // 2. Fetch OSM Road Network (with Overpass retry mechanism)
          const query = OVERPASS_ROAD_QUERY(south, west, north, east);
          const midLatitude = (north + south) / 2;
          const midLongitude = (east + west) / 2;
          const splitQueries: [string, string] = (east - west) * Math.cos(midLatitude * Math.PI / 180) >= north - south
            ? [OVERPASS_ROAD_QUERY(south, west, north, midLongitude, 12), OVERPASS_ROAD_QUERY(south, midLongitude, north, east, 12)]
            : [OVERPASS_ROAD_QUERY(south, west, midLatitude, east, 12), OVERPASS_ROAD_QUERY(midLatitude, west, north, east, 12)];
          const osmData = await fetchCoverageRoads(query, signal, {
            splitQueries,
            fetch: (url, options) => fetch(url, options), delay: coverageAnalysisDelay, endpoint: roadEndpoint,
            capacityBackoffMs: 15_000 * 2 ** this.capacityFailures,
            onRateLimit: (retryAt, reason) => {
              if (!current()) return;
              this.retryAt = retryAt;
              cooldown = { kind: 'cooldown', at: retryAt };
              this.cooldownReason = reason;
              if (reason === "capacity") this.capacityFailures = Math.min(this.capacityFailures + 1, 2);
            },
          });
          if (!current()) return;
          if (!osmData || osmData.remark || !Array.isArray(osmData.elements)) throw new Error("Road server returned incomplete data. Please retry later; previous results are preserved.");
          this.capacityFailures = 0;
          this.retryAt = 0;
          cooldown = undefined;
          segments = parseOverpassRoads(osmData);
        }
        if (segments.length && segments.length <= 100_000) {
          this.roadCache = { view, area: cacheArea, walking, expires: Date.now() + 10 * 60_000, segments };
        }
      }
      if (!segments.length) {
        host.showToast(host.translate('appNoRoadNetworkFoundInThisArea'));
        return;
      }

      // 3. Inset Inner Bounding Box (Edge Truncation Filter)
      const innerBbox = insetBbox(bbox, STREET_COVERAGE_CONFIG.ANALYSIS_INSET_METERS);
      let innerSegments = segments.filter((seg) => segmentMidpointInBbox(seg, innerBbox));
      if (overture && !smallerArea) {
        // Keep nearby road segments together as the classifier processes the viewport.
        const groups = new Map<number, RoadSegment[]>();
        for (const segment of innerSegments) {
          const [lon, lat] = segment.start;
          const key = Math.floor((lat + 90) * 100) * 36000 + Math.floor((lon + 180) * 100);
          const group = groups.get(key);
          if (group) group.push(segment);
          else groups.set(key, [segment]);
        }
        innerSegments = Array.from(groups.entries()).sort(([a], [b]) => a - b).flatMap(([, group]) => group);
      }
      if (!innerSegments.length) {
        host.showToast(host.translate('appAnalysisAreaTooSmallAfterEdgeFilteringZoomOut'));
        return;
      }

      host.log(`Coverage analysis: ${segments.length} total segments → ${innerSegments.length} inner segments (${segments.length - innerSegments.length} edge segments excluded)`);

      stage = "imagery";
      progress(host.translate('appLoadingCoverageImagery'));

      if (imagery) {
        const outcome = await imagery;
        if (outcome.ok === false) throw outcome.error;
      } else {
        await collectImagery();
      }
      if (!current()) return;
      if (!points.length) {
        host.showToast(host.translate('appNoCoveragePointsFoundForThisAreaAndThe'));
        return;
      }

      // 6. Snap Points to Road Segments & Classify Tiers
      stage = "classification";
      progress(host.translate('appClassifyingRoads'));
      const coverage = await classifyCoverageAsync(
        points,
        innerSegments,
        STREET_COVERAGE_CONFIG.SNAP_THRESHOLD_METERS,
        STREET_COVERAGE_CONFIG.MIN_POINTS_PER_SEGMENT,
        STREET_COVERAGE_CONFIG.HIGHWAY_THRESHOLDS,
        pointTimestamps,
        {
          signal, onProgress: (completed, total) => {
            if (completed === 0 || total <= 0) progress(host.translate('appIndexingCoverageImagery'));
            else progress(host.translate(overture && !smallerArea ? 'appClassifyingPendingRoads' : 'appClassifyingRoads'), {
              kind: 'classification', percent: Math.min(100, Math.floor(100 * completed / total)),
            });
          },
          onBatch: overture && !smallerArea && host.preview ? (start, tiers) => {
            if (current()) host.preview?.(innerBbox, innerSegments.slice(start, start + tiers.length), tiers, signal);
          } : undefined,
          onTransferred: () => { points = []; pointTimestamps = []; }
        },
      );
      if (!current()) return;

      // 7. Store Results in State
      this.retryRegion = undefined;
      host.publish(bbox, innerBbox, innerSegments, overture ? { ...coverage, roadSource: 'overture' } : coverage);
      host.log(`Coverage: ${coverage.percentCovered}% covered; fresh:${coverage.freshCount} aging:${coverage.agingCount} stale:${coverage.staleCount} none:${coverage.noneCount}`);
    } catch (err) {
      if (!current()) return;
      if (overture && !smallerArea && stage === 'roads' && err instanceof Error && err.name === 'OvertureAreaLimitError') {
        host.update({ coverageAnalysisOfferSmallerArea: true, coverageAnalysisOfferRegion: !!host.regionalRoads && !wantsRegion });
        return;
      }
      console.error("Coverage analysis failed:", err);

      const detail = err instanceof Error ? err.message : "";
      let message: string;
      if ((err instanceof DOMException && err.name === "AbortError") || /timed out/i.test(detail)) {
        message = host.translate('appRoadTimedOut');
      } else if (/^Road service is at capacity/.test(detail)) {
        const seconds = Math.ceil((this.retryAt - Date.now()) / 1000);
        message = seconds > 0 ? host.translate('appRoadBusyRetry', { seconds: host.formatNumber(seconds) }) : host.translate('appRoadBusy');
      } else if (/too large|too many|exceeds the download budget/i.test(detail)) {
        message = host.translate('appRoadResponseTooLarge');
      } else if (/^Road (?:server is rate-limited|server is temporarily unavailable|request failed|server returned incomplete data)/.test(detail)) {
        message = host.owned(detail);
      } else {
        message = host.translate('appCoverageAnalysisFailed');
      }
      host.showToast(message, 5000);
    } finally {
      controller.abort();
      areaWatch.remove();
      if (revision === this.revision) {
        this.controller = null;
        this.current = null;
        this.keepRegionalResult = undefined;
        host.update({ coverageAnalysisLoading: false, coverageAnalysisProgress: undefined, coverageAnalysisMeter: cooldown });
      }
    }
  }

  private async runRegion(
    bbox: TurboBbox, filters: TurboFilters, walking: boolean, signal: AbortSignal,
    current: () => boolean, progress: (message: string, meter?: CoverageAnalysisMeter) => void, scope: string,
    view: View, saved?: CoverageAnalysisRun<View>['retryRegion'],
  ) {
    const host = this.host;
    if (!host.regionalRoads) return;
    const innerBbox = insetBbox(bbox, STREET_COVERAGE_CONFIG.ANALYSIS_INSET_METERS);
    const tiles = saved ? saved.tiles.map(tile => canRetryRegionalTile(tile)
      ? { bbox: tile.bbox, status: 'pending' as const } : { ...tile }) : regionalCoverageTiles(innerBbox);
    const reader = host.regionalRoads(signal, walking);
    const now = saved?.now ?? Date.now();
    const retryStarted = Date.now();
    const results = new Map(saved?.completed);
    let segmentCount = Array.from(results.values()).reduce((count, tile) => count + tile.segments.length, 0);
    let completed = results.size;
    const publish = () => {
      if (!current()) return;
      const { segments, coverage, details } = summarizeRegionalCoverage(Array.from(results.values()));
      const regionalTiles = tiles.map((tile, index) =>
        tile.status === 'pending' && saved?.tiles[index].status === 'failed' ? { ...saved.tiles[index] } : { ...tile });
      this.retryRegion = regionalTiles.some(tile => tile.status !== 'complete')
        ? { view, scope, bbox, tiles: regionalTiles, completed: new Map(results), now } : undefined;
      host.publish(bbox, innerBbox, segments, { ...coverage, roadSource: 'overture', regionalTiles }, details);
    };
    this.keepRegionalResult = () => { if (completed) publish(); };
    try {
      host.preview?.(innerBbox, [], [], signal, tiles);
      for (const result of results.values()) host.preview?.(innerBbox, result.segments, result.segmentTiers, signal);
      for (const [index, tile] of tiles.entries()) {
        if (!current()) return;
        if (tile.status === 'complete' || (saved && !canRetryRegionalTile(saved.tiles[index]))) continue;
        progress(host.translate('appAnalyzingRegionalTiles'), {
          kind: 'classification', percent: Math.floor(100 * completed / tiles.length),
        });
        const cacheKey = scope + '/' + tile.bbox.join('/');
        let result: RegionalTileResult;
        try {
          const cached = this.regionalCache.get(cacheKey);
          const classifyTile = async (area: TurboBbox, depth: number, splitFirst = false): Promise<RegionalTileResult> => {
            if (!splitFirst) {
              try {
                return await classifyRegionalTile(
                  area, reader.read, (box, collect) => host.visitCoverage(box, filters, signal, collect), signal, now,
                );
              } catch (error) {
                const reason = regionalTileFailure(error);
                const canSplit = reason.startsWith('Tile segment limit:') || [
                  'Too much road data in this tile.', 'Too many imagery points.', 'Too many road geometries.',
                  'Too many road vertices.', 'Road row scan limit reached.',
                ].includes(reason);
                if (!saved || depth >= 3 || !current() || !canSplit) throw error;
              }
            }
            progress(host.translate('appAnalyzingTileSections'), { kind: 'elapsed', at: retryStarted });
            const [w, s, e, n] = area;
            const x = (w + e) / 2;
            const y = (s + n) / 2;
            const parts: TurboBbox[] = [[w, s, x, y], [x, s, e, y], [w, y, x, n], [x, y, e, n]];
            const chunks: RegionalTileResult[] = [];
            let retained = segmentCount;
            for (const part of parts) {
              const chunk = await classifyTile(part, depth + 1);
              retained += chunk.segments.length;
              if (retained > maxRegionalSegments) {
                throw new Error(`Regional segment limit: ${retained} / ${maxRegionalSegments}.`);
              }
              chunks.push(chunk);
            }
            return {
              segments: chunks.flatMap(chunk => chunk.segments),
              segmentDates: chunks.flatMap(chunk => chunk.segmentDates),
              segmentTiers: chunks.flatMap(chunk => chunk.segmentTiers),
            };
          };
          const splitFirst = saved?.tiles[index].failure === 'Too many road vertices.';
          result = cached && cached.expires > Date.now() ? cached.result : await classifyTile(tile.bbox, 0, splitFirst);
          if (!current()) return;
          if (segmentCount + result.segments.length > maxRegionalSegments) {
            throw new Error(`Regional segment limit: ${segmentCount + result.segments.length} / ${maxRegionalSegments}.`);
          }
        } catch (error) {
          if (!current()) return;
          tile.status = 'failed';
          tile.failure = regionalTileFailure(error);
          host.log('Regional coverage tile failed: ' + String(error));
          host.preview?.(innerBbox, [], [], signal, tiles);
          continue;
        }
        if (result.segments.length <= 5_000) {
          const expires = this.regionalCache.get(cacheKey)?.expires ?? 0;
          this.regionalCache.delete(cacheKey);
          this.regionalCache.set(cacheKey, { result, expires: expires > Date.now() ? expires : Date.now() + 10 * 60_000 });
          if (this.regionalCache.size > 12) this.regionalCache.delete(this.regionalCache.keys().next().value!);
        }
        results.set(index, result);
        segmentCount += result.segments.length;
        tile.status = 'complete';
        completed++;
        host.preview?.(innerBbox, result.segments, result.segmentTiers, signal, tiles);
      }
      publish();
      if (tiles.some(tile => tile.status === 'failed')) host.update({ coverageAnalysisOfferSmallerArea: true });
    } finally {
      reader.close();
    }
  }

}
