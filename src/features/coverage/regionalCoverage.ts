import { STREET_COVERAGE_CONFIG } from '../../utils/constants';
import { classifyCoverageAsync, type RoadSegment } from '../../utils/geoUtils';
import type { TurboBbox, TurboPoint } from '../../utils/turboCoverageUtils';

export interface RegionalCoverageTile {
  bbox: TurboBbox;
  status: 'pending' | 'complete' | 'failed';
  failure?: string;
}

export const maxRegionalTileSegments = 200_000;
export const maxRegionalSegments = 500_000;

export function isRegionalCapacityFailure(reason?: string): boolean {
  return reason?.startsWith('Regional segment limit:') === true || reason === 'Regional segment limit reached.';
}

export function canRetryRegionalTile(tile: RegionalCoverageTile): boolean {
  return tile.status === 'failed' && !isRegionalCapacityFailure(tile.failure);
}

export function regionalTileFailure(error: unknown): string {
  if (!(error instanceof Error)) return 'Road data could not be read.';
  if (error.name === 'RegionalImageryLimitError') return 'Too many imagery points.';
  if (error.name === 'RegionalImageryError') return 'Imagery could not be loaded.';
  if (error.name === 'RegionalClassificationError') return 'Road classification failed.';
  if (/^(?:Tile|Regional) segment limit: \d+ \/ \d+\.$/.test(error.message)) return error.message;
  if (error.name === 'RegionalDisplayLimitError') return 'Regional segment limit reached.';
  if (error.name === 'AbortError') return 'Road reader stopped before this tile finished.';
  if (error.message === 'Overture road lookup timed out.') return 'Road request timed out.';
  if (error.message === 'Overture reads exceeded the download budget.') return 'Road download budget reached.';
  if (error.message === 'Overture row scan limit reached.') return 'Road row scan limit reached.';
  if (error.message === 'Overture road geometry count limit reached.') return 'Too many road geometries.';
  if (error.message === 'Overture road vertex limit reached.') return 'Too many road vertices.';
  if (error.name === 'OvertureAreaLimitError') return 'Too much road data in this tile.';
  return 'Road data could not be read.';
}

export function regionalCoverageTiles(bbox: TurboBbox): RegionalCoverageTile[] {
  const [west, south, east, north] = bbox;
  if (!bbox.every(Number.isFinite) || west < -180 || south < -90 || east > 180 || north > 90 ||
      west >= east || south >= north) throw new Error('Regional coverage requires a valid geographic viewport.');
  const left = Math.floor(west * 10 + 1e-9), right = Math.ceil(east * 10 - 1e-9);
  const bottom = Math.floor(south * 10 + 1e-9), top = Math.ceil(north * 10 - 1e-9);
  if ((right - left) * (top - bottom) > 49) {
    throw Object.assign(new Error('This view exceeds the 49-tile regional limit.'), { name: 'OvertureAreaLimitError' });
  }
  const tiles: RegionalCoverageTile[] = [];
  for (let y = bottom; y < top; y++) {
    for (let x = left; x < right; x++) {
      tiles.push({
        bbox: [Math.max(west, x / 10), Math.max(south, y / 10), Math.min(east, (x + 1) / 10), Math.min(north, (y + 1) / 10)],
        status: 'pending',
      });
    }
  }
  const distance = ([w, s, e, n]: TurboBbox) => Math.hypot(w + e - west - east, s + n - south - north);
  return tiles.sort((a, b) => distance(a.bbox) - distance(b.bbox));
}

type Classification = Awaited<ReturnType<typeof classifyCoverageAsync>>;
export type RegionalTileResult = Pick<Classification, 'segmentDates' | 'segmentTiers'> & { segments: RoadSegment[] };

export async function classifyRegionalTile(
  tile: TurboBbox, read: (bbox: TurboBbox) => Promise<RoadSegment[]>,
  visit: (bbox: TurboBbox, collect: (point: TurboPoint) => void) => Promise<void>,
  signal: AbortSignal, now: number,
): Promise<RegionalTileResult> {
  const [w, s, e, n] = tile;
  // Only imagery needs an overlap. Roads belong to the tile containing their midpoint.
  const candidates = await read(tile);
  const segments = candidates.filter(segment => {
    const x = (segment.start[0] + segment.end[0]) / 2;
    const y = (segment.start[1] + segment.end[1]) / 2;
    return x >= w && x < e && y >= s && y < n;
  });
  if (!segments.length) return { segments, segmentDates: [], segmentTiers: [] };

  // Include imagery on both sides of seams, including at the ends of owned road edges.
  const imageryBox: TurboBbox = [...tile];
  for (const { start, end } of segments) {
    imageryBox[0] = Math.min(imageryBox[0], start[0], end[0]);
    imageryBox[1] = Math.min(imageryBox[1], start[1], end[1]);
    imageryBox[2] = Math.max(imageryBox[2], start[0], end[0]);
    imageryBox[3] = Math.max(imageryBox[3], start[1], end[1]);
  }
  const margin = 0.001;
  const [west, south, east, north] = imageryBox;
  const points: [number, number][] = [];
  const dates: (number | null)[] = [];
  try {
    await visit([Math.max(-180, west - margin), Math.max(-90, south - margin),
      Math.min(180, east + margin), Math.min(90, north + margin)], point => {
      if (points.length >= 500_000) {
        throw Object.assign(new Error('Too many imagery points in this regional tile.'), { name: 'RegionalImageryLimitError' });
      }
      points.push([point.lon, point.lat]);
      dates.push(point.capturedAt);
    });
  } catch (error) {
    if (signal.aborted || (error instanceof Error && error.name === 'RegionalImageryLimitError')) throw error;
    throw Object.assign(new Error(String(error)), { name: 'RegionalImageryError' });
  }
  try {
    const { segmentDates, segmentTiers } = await classifyCoverageAsync(
      points, segments, STREET_COVERAGE_CONFIG.SNAP_THRESHOLD_METERS, STREET_COVERAGE_CONFIG.MIN_POINTS_PER_SEGMENT,
      STREET_COVERAGE_CONFIG.HIGHWAY_THRESHOLDS, dates, { signal, now },
    );
    return { segments, segmentDates, segmentTiers };
  } catch (error) {
    if (signal.aborted) throw error;
    throw Object.assign(new Error(String(error)), { name: 'RegionalClassificationError' });
  }
}

export interface RegionalCoverageDetail {
  bounds: TurboBbox;
  segments: RoadSegment[];
  segmentTiers: RegionalTileResult['segmentTiers'];
}

export function summarizeRegionalCoverage(results: RegionalTileResult[]) {
  const segments = results.flatMap(tile => tile.segments);
  const segmentDates = results.flatMap(tile => tile.segmentDates);
  const segmentTiers = results.flatMap(tile => tile.segmentTiers);
  const count = { fresh: 0, aging: 0, stale: 0, none: 0 };
  const km = { fresh: 0, aging: 0, stale: 0, none: 0 };
  const details: RegionalCoverageDetail[] = [];
  for (const tile of results) {
    if (!tile.segments.length) continue;
    const bounds: TurboBbox = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [i, segment] of tile.segments.entries()) {
      const tier = tile.segmentTiers[i];
      count[tier]++;
      km[tier] += segment.lengthMeters / 1000;
      bounds[0] = Math.min(bounds[0], segment.start[0], segment.end[0]);
      bounds[1] = Math.min(bounds[1], segment.start[1], segment.end[1]);
      bounds[2] = Math.max(bounds[2], segment.start[0], segment.end[0]);
      bounds[3] = Math.max(bounds[3], segment.start[1], segment.end[1]);
    }
    details.push({ bounds, segments: tile.segments, segmentTiers: tile.segmentTiers });
  }
  const totalCount = segments.length;
  const coveredCount = totalCount - count.none;
  const round = (value: number) => Math.round(value * 100) / 100;
  return { segments, details, coverage: {
    segmentDates, segmentTiers, totalCount, coveredCount,
    percentCovered: totalCount ? Math.round(100 * coveredCount / totalCount) : 0,
    coveredKm: round(km.fresh + km.aging + km.stale), remainingKm: round(km.none),
    freshCount: count.fresh, freshKm: round(km.fresh), agingCount: count.aging, agingKm: round(km.aging),
    staleCount: count.stale, staleKm: round(km.stale), noneCount: count.none, noneKm: round(km.none),
  } };
}
