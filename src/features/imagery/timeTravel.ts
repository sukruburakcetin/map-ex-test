import { graphRequest } from '../../services/mapillary/graphJson';
/** Time-travel availability enrichment; viewer navigation stays runtime-owned. */
import { GRAPH_API, BBOX, LIMITS, TIME_TRAVEL as TIME_TRAVEL_THRESHOLDS } from '../../utils/constants';
import { distanceMeters } from '../../utils/geoUtils';

export type BackgroundRunner = <T>(work: (signal: AbortSignal) => Promise<T>, signal?: AbortSignal) => Promise<T>;
const runDirect: BackgroundRunner = (work, signal) => work(signal || new AbortController().signal);

const check = (signal?: AbortSignal): void => {
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
};

// Read only the matching SDK capture. lngLat and compassAngle may fall back
// to original GPS values and cannot establish a reconstruction.
export interface TravelImage {
  id?: string | number;
  sequenceId?: string | null;
  cameraType?: string;
  capturedAt?: number;
  computedLngLat?: { lng: number; lat: number } | null;
  computedCompassAngle?: number | null;
}
function viewerCapture(id: string, image?: TravelImage | null) {
  try {
    if (!image || image.id == null || String(image.id) !== id) return;
    const { sequenceId, cameraType, capturedAt, computedLngLat: point } = image;
    if (!sequenceId || !point || !Number.isFinite(point.lng) || Math.abs(point.lng) > 180 ||
        !Number.isFinite(point.lat) || Math.abs(point.lat) > 90 ||
        !capturedAt || !Number.isFinite(new Date(capturedAt).getTime()) ||
        !['spherical', 'perspective', 'fisheye'].includes(cameraType ?? '')) return;
    const pano = cameraType === 'spherical';
    const angle = pano ? undefined : image.computedCompassAngle;
    if (!pano && !Number.isFinite(angle)) return;
    return { sequence: sequenceId, is_pano: pano, captured_at: capturedAt,
      computed_geometry: { coordinates: [point.lng, point.lat] }, computed_compass_angle: angle };
  } catch { return undefined; } // SDK getters can throw for incomplete images.
}

/** Undefined retains the existing non-OK current-image policy: no UI update. */
async function queryTimeTravelAvailability(currentImageId: string, getToken: () => string, signal?: AbortSignal, run: BackgroundRunner = runDirect,
  capture?: ReturnType<typeof viewerCapture>): Promise<boolean | undefined> {
  check(signal);
  if (!currentImageId) return false;
  const result = capture ? { ok: true, value: capture } : await run(async requestSignal => {
    check(requestSignal);
    const response = await graphRequest('timeTravel',
      `${GRAPH_API.BASE}/${currentImageId}?fields=geometry,computed_geometry,captured_at,
                computed_compass_angle,compass_angle,is_pano,sequence&access_token=${getToken()}`,
      { signal: requestSignal },
    );
    check(requestSignal);
    if (!response.ok) return { ok: false as const, value: undefined };
    const value = await response.json();
    check(requestSignal);
    return { ok: true as const, value };
  }, signal);
  check(signal);
  if (!result.ok) return undefined;
  const current = result.value;
  if (!current.computed_geometry) return false;

  const coordinates = current.computed_geometry.coordinates;
  const angle = current.computed_compass_angle ?? current.compass_angle;
  const time = new Date(current.captured_at).getTime();
  const offset = BBOX.TIME_TRAVEL;
  const bbox = `${coordinates[0] - offset},${coordinates[1] - offset},${coordinates[0] + offset},${coordinates[1] + offset}`;
  const candidatesUrl = `${GRAPH_API.BASE}/images?bbox=${bbox}&fields=id,captured_at,compass_angle,computed_compass_angle,
            is_pano,geometry,computed_geometry,sequence&limit=${LIMITS.TIME_TRAVEL_CANDIDATES}&access_token=${getToken()}`;
  check(signal);
  const candidates = await run(async requestSignal => {
    check(requestSignal);
    const response = await graphRequest('timeTravel', candidatesUrl, { signal: requestSignal });
    if (!response.ok) throw new Error('Time travel candidates unavailable');
    check(requestSignal);
    const value = await response.json();
    check(requestSignal);
    if (!Array.isArray(value?.data)) throw new Error('Invalid time travel candidates');
    return value;
  }, signal);
  check(signal);
  return !!candidates.data?.some((image: any) => {
    if (image.id === currentImageId || image.sequence === current.sequence) return false;
    if (Math.abs(new Date(image.captured_at).getTime() - time) < TIME_TRAVEL_THRESHOLDS.MIN_GAP_MS) return false;
    if (!image.computed_geometry) return false;
    const point = image.computed_geometry.coordinates;
    if (distanceMeters(coordinates[1], coordinates[0], point[1], point[0]) > TIME_TRAVEL_THRESHOLDS.MAX_DISTANCE_M) return false;
    if (current.is_pano || image.is_pano) return true;
    const imageAngle = image.computed_compass_angle ?? image.compass_angle;
    if (angle !== null && imageAngle !== null) {
      const difference = Math.abs(angle - imageAngle) % 360;
      return Math.min(difference, 360 - difference) <= TIME_TRAVEL_THRESHOLDS.MAX_ANGLE_DEG;
    }
    return false;
  });
}

/** Existing rules and error fallbacks, with optional cancellation for both requests.
 * Aborted work never applies a value, including the normal error fallback.
 */
export async function checkTimeTravelAvailability(currentImageId: string, getToken: () => string,
  applyAvailable: (available: boolean) => void, signal?: AbortSignal, run: BackgroundRunner = runDirect): Promise<void> {
  try {
    const available = await queryTimeTravelAvailability(currentImageId, getToken, signal, run);
    if (!signal?.aborted && available !== undefined) applyAvailable(available);
  } catch {
    if (!signal?.aborted) applyAvailable(false);
  }
}

type AvailabilityEntry = {
  imageId: string;
  token: string;
  controller: AbortController;
  promise: Promise<void>;
  capture?: ReturnType<typeof viewerCapture>;
  value?: boolean;
  expires?: number;
};

/** One latest-image task and up to 32 successful results for two minutes. Duplicate click/viewer callers share work and successful
 * results; a different image or token cancels the previous request chain. Failed
 * requests are not cached. clear() invalidates callbacks on view/widget teardown.
 */
export class TimeTravelAvailability {
  private entry: AvailabilityEntry | null = null;
  private readonly recent = new Map<string, { value: boolean; expires: number }>();
  private cacheToken?: string;
  private nextQueryAt = 0;
  readonly diagnostics = { viewerUsed: 0, graphFallback: 0 };
  constructor(private readonly getToken: () => string,
    private readonly applyAvailable: (imageId: string, available: boolean) => void,
    private readonly run: BackgroundRunner = runDirect, private readonly dwellMs = 0,
    private readonly minIntervalMs = 0) {}

  update(imageId: string, image?: TravelImage | null): Promise<void> {
    const token = this.getToken(), previous = this.entry;
    if (this.cacheToken !== token) { this.recent.clear(); this.nextQueryAt = 0; this.cacheToken = token; }
    if (previous && (previous.expires === undefined || previous.expires > Date.now()) && previous.imageId === imageId && previous.token === token && !previous.controller.signal.aborted) {
      if (previous.value === undefined && !previous.capture) previous.capture = viewerCapture(imageId, image);
      if (previous.value !== undefined) this.applyAvailable(imageId, previous.value);
      return previous.promise;
    }
    this.cancel();
    const entry: AvailabilityEntry = { imageId, token, controller: new AbortController(), promise: Promise.resolve() };
    this.entry = entry;
    const current = () => this.entry === entry && !entry.controller.signal.aborted && this.getToken() === token;
    const cached = this.recent.get(imageId);
    if (cached && cached.expires > Date.now()) {
      Object.assign(entry, cached);
      this.applyAvailable(imageId, cached.value);
      return entry.promise;
    }
    entry.capture = viewerCapture(imageId, image);
    const query = async () => {
      // Wait outside the background queue. Rapid navigation consumes no slots.
      const delay = Math.max(this.dwellMs, this.nextQueryAt - Date.now());
      if (delay > 0) await new Promise<void>(resolve => {
        const finish = () => {
          clearTimeout(timer);
          entry.controller.signal.removeEventListener('abort', finish);
          resolve();
        };
        const timer = setTimeout(finish, delay);
        entry.controller.signal.addEventListener('abort', finish, { once: true });
      });
      if (!current()) return undefined;
      this.nextQueryAt = Date.now() + this.minIntervalMs;
      if (entry.capture) this.diagnostics.viewerUsed++;
      else this.diagnostics.graphFallback++;
      return queryTimeTravelAvailability(imageId, () => token, entry.controller.signal, this.run, entry.capture);
    };
    entry.promise = query().then(available => {
      if (!current()) return;
      if (available === undefined) { this.entry = null; return; }
      entry.value = available;
      entry.expires = Date.now() + 120000;
      this.recent.delete(imageId);
      if (this.recent.size >= 32) this.recent.delete(this.recent.keys().next().value!);
      this.recent.set(imageId, { value: available, expires: entry.expires });
      this.applyAvailable(imageId, available);
    }).catch(() => {
      if (!current()) return;
      this.entry = null;
      this.applyAvailable(imageId, false);
    });
    return entry.promise;
  }

  /** Cancel obsolete enrichment as soon as playback confirms another image,
   * without starting the replacement request before its scheduled detail work.
   */
  cancelUnless(imageId: string): void {
    const entry = this.entry;
    if (entry && (entry.imageId !== imageId || entry.token !== this.getToken())) this.cancel();
  }

  private cancel(): void { this.entry?.controller.abort(); this.entry = null; }
  clear(): void { this.cancel(); this.recent.clear(); this.cacheToken = undefined; }
}
