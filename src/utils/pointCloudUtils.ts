import { graphRequest } from '../services/mapillary/graphJson';
/** Fetch bounded SfM neighborhoods. Completeness is relative to the requested search,
 * not a claim that the Mapillary website uses the same reconstruction selection. */
import { Presentation, englishPresentation } from '../i18n/PresentationText';
import pako from 'pako';
import { readBoundedResponse } from './readBoundedResponse';
import { GRAPH_API, POINT_CLOUD_FETCH_LENGTH } from './constants';
import { distanceMeters } from './geoUtils';

// Types

export interface SfmRawPoint {
    x: number;   // East  offset from reference_lla origin, metres (ENU)
    y: number;   // North offset
    z: number;   // Up    offset
    r: number;   // 0-255
    g: number;
    b: number;
}

export interface ReferenceLla {
    latitude:  number;
    longitude: number;
    altitude:  number;
}

export interface PointCloudPoint {
    lon:    number;   // shifted: for ArcGIS map layer
    lat:    number;
    rawLon: number;   // unshifted: for Mapillary viewer overlay
    rawLat: number;
    alt:    number;
    sourceCluster?: number;
    r: number;
    g: number;
    b: number;
}

export interface PointCloudMeta {
    sfmClusterUrl:  string;
    referenceLla:   ReferenceLla | null;
    imageLocation:  { lon: number; lat: number };
    alignmentShift: { lon: number; lat: number };
    imageKey:       string;
    hasComputedLocation?: boolean;
    mergeCC:        number | null;  // connected-component ID
}

export interface PointCloudResult {
    points:         PointCloudPoint[];
    totalPoints:    number;           // raw count before any culling
    wasDownsampled: boolean;
    referenceLla:   ReferenceLla;
    imageId:        string;
    sfmClusterUrl:  string;           // primary cluster URL (for reference)
    scope?: "capture" | "street" | "nearby" | "area";
    reconstructions?: PointCloudCatalogEntry[];
    diagnosticPoses?: { source: number; records: Pick<ParsedReconstruction, 'refLla' | '_rawRec'>[] };
    captureAltitude?: number;
    captureCenter?: {lon:number; lat:number; alt:number; match:"id"|"position"};
    primaryPoseSample?: { key: string; records: Pick<ParsedReconstruction, 'refLla' | '_rawRec'>[] };
    sourceImageId?: string;
    mapImageLocation?: { lon: number; lat: number };
    diagnostics?: PointCloudDiagnostics;
    clusterCount:   number;           // how many sfm_cluster files were merged
    duplicatesRemoved: number;
    computedImageLocation: { lon: number; lat: number };
}

// Internal: one parsed OpenSfM reconstruction
interface ParsedReconstruction {
    refLla:    ReferenceLla;
    rawPoints: SfmRawPoint[];
    shotIds:   string[];
    sourceCluster?: number;
    _rawRec:   any;   // kept for camera-pose extraction
}

export const POINT_CLOUD_LIMITS = { cacheBytes: 32 * 1024 * 1024, downloads: 2, maxClusters: 64, maxPagesPerBox: 8, maxRawPoints: 1000000, maxDownloadBytes: 64 * 1024 * 1024, maxDecodedBytes: 64 * 1024 * 1024, requestTimeoutMs: 20000 } as const;
export interface PointCloudDiagnostics {
    requestedClusters: number; loadedClusters: number; failedClusters: number; cacheHits: number; uncachedClusters?: number;
    clusterFailureReasons?: string[]; emptyClusters?: number;
    discoveryFailures: number; budgetLimited: boolean; rawPoints: number; retainedPoints: number;
    rejectedByOrigin: number; croppedPoints: number; duplicatesRemoved: number; partial: boolean;
}

/** Conservative retained-data estimate, not an exact JavaScript heap measurement. */
export class PointCloudClusterCache {
    private entries = new Map<string, { data: ParsedReconstruction[]; bytes: number; captureId?:string }>();
    private discovery = new Map<string, { expires: number; value: ClusterDiscovery }>();
    private retainedBytes = 0;
    constructor(readonly maxBytes: number = POINT_CLOUD_LIMITS.cacheBytes) {}
    get bytes(): number { return this.retainedBytes; }
    get size(): number { return this.entries.size; }
    get(url: string, captureId?:string): ParsedReconstruction[] | undefined {
        const key = clusterKey(url), item = this.entries.get(key);
        // Signed paths can be shared. An exact image load requires matching provenance.
        if (!item || (captureId!==undefined && item.captureId!==captureId)) return undefined;
        this.entries.delete(key); this.entries.set(key, item); return item.data;
    }
    put(url: string, data: ParsedReconstruction[], captureId?:string) {
        const key = clusterKey(url);
        const bytes = data.reduce((sum, rec) => sum + rec.rawPoints.length * 160 + rec.shotIds.reduce((size, id) => size + id.length * 2 + 256, 0) + 256, 0);
        const previous = this.entries.get(key); if (previous) { this.retainedBytes -= previous.bytes; this.entries.delete(key); }
        if (bytes > this.maxBytes) return false;
        while (this.retainedBytes + bytes > this.maxBytes && this.entries.size) {
            const oldest = this.entries.keys().next().value as string; this.retainedBytes -= this.entries.get(oldest)!.bytes; this.entries.delete(oldest);
        }
        this.entries.set(key, { data, bytes, captureId }); this.retainedBytes += bytes; return true;
    }
    getDiscovery(key: string): ClusterDiscovery | undefined {
        const item = this.discovery.get(key); return item && item.expires > Date.now() ? { ...item.value, urls: [...item.value.urls] } : undefined;
    }
    putDiscovery(key: string, value: ClusterDiscovery) {
        if (value.discoveryFailures || value.budgetLimited) return;
        if (this.discovery.size >= 32) this.discovery.delete(this.discovery.keys().next().value as string);
        this.discovery.set(key, { expires: Date.now() + 60000, value: { ...value, urls: [...value.urls] } });
    }
    clear() { this.entries.clear(); this.discovery.clear(); this.retainedBytes = 0; }
}

export function clusterKey(url: string): string {
    try { const parsed = new URL(url); return `${parsed.origin}${parsed.pathname}`; } catch (_) { return url.split('?')[0]; }
}
function checkAbort(signal?: AbortSignal) { if (signal?.aborted) throw new DOMException('Point-cloud load cancelled', 'AbortError'); }
async function cloudFetch(url: string, token?: string, signal?: AbortSignal): Promise<{ ok: boolean; status: number; json(): Promise<any>; arrayBuffer(): Promise<ArrayBuffer> }> {
    checkAbort(signal);
    const controller = new AbortController(); const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(abort, POINT_CLOUD_LIMITS.requestTimeoutMs);
    try {
        const response = token
            ? await graphRequest('pointCloud', url, { signal: controller.signal, headers: { Authorization: `OAuth ${token}` } })
            : await fetch(url, { signal: controller.signal });
        // Keep cancellation/timeout live until the response body has finished loading.
        const bytes = await readBoundedResponse(response, POINT_CLOUD_LIMITS.maxDownloadBytes, 'Point-cloud response exceeds the download budget.');
        checkAbort(signal);
        return { ok: response.ok, status: response.status, json: async () => JSON.parse(new TextDecoder().decode(bytes)), arrayBuffer: async () => bytes };
    } catch (error) {
        checkAbort(signal);
        if (controller.signal.aborted) throw new Error('Point-cloud request timed out. Retry when the connection improves.');
        throw error;
    } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
}
export interface PointCloudCatalogEntry {
    key: string;
    imageId?: string;
    relation: "capture" | "component" | "sequence" | "nearby";
    status: "available" | "loaded" | "failed" | "empty" | "deferred";
    reason?: string;
}
interface ClusterDiscovery {
    urls: string[];
    entries?: PointCloudCatalogEntry[];
    maxSearchRadius: number;
    discoveryFailures: number;
    budgetLimited: boolean;
}
function graphPageUrl(next: string): string {
    const url = new URL(next, GRAPH_API.BASE + '/');
    if (url.username || url.password || url.origin !== new URL(GRAPH_API.BASE).origin || url.pathname !== '/images') throw new Error('Unexpected point-cloud pagination destination');
    url.searchParams.delete('access_token'); return url.toString();
}

// Camera pose extracted from an OpenSfM shot
interface CameraPose {
    rotation: number[][];               // 3x3 world-to-camera rotation matrix
    origin:   [number, number, number]; // camera position in ENU metres
}

// Internal helpers

function parseColor(raw: any): [number, number, number] {
    if (!raw) return [160, 160, 160];
    if (Array.isArray(raw) && raw.length >= 3) {
        const [r, g, b] = raw;
        if (r <= 1.0 && g <= 1.0 && b <= 1.0 && (r > 0 || g > 0 || b > 0)) {
            return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
        }
        return [Math.round(r), Math.round(g), Math.round(b)];
    }
    if (typeof raw === 'object' && 'r' in raw) {
        const { r, g, b } = raw;
        if (r <= 1.0 && g <= 1.0 && b <= 1.0) {
            return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
        }
        return [Math.round(r), Math.round(g), Math.round(b)];
    }
    return [160, 160, 160];
}

/** Rodrigues rotation vector -> 3x3 rotation matrix */
function rodrigues([rx, ry, rz]: [number, number, number]): number[][] {
    const theta = Math.sqrt(rx * rx + ry * ry + rz * rz);
    if (theta < 1e-9) return [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const kx = rx / theta, ky = ry / theta, kz = rz / theta;
    const c = Math.cos(theta), s = Math.sin(theta), t = 1 - c;
    return [
        [t*kx*kx + c,      t*kx*ky - s*kz, t*kx*kz + s*ky],
        [t*kx*ky + s*kz,   t*ky*ky + c,    t*ky*kz - s*kx],
        [t*kx*kz - s*ky,   t*ky*kz + s*kx, t*kz*kz + c   ],
    ];
}

function extractCameraPose(rec: any, shotId: string): CameraPose | null {
    const shot = rec?.shots?.[shotId];
    if (!shot) return null;
    const R = rodrigues(shot.rotation ?? [0, 0, 0]);
    const t: [number, number, number] = shot.translation ?? [0, 0, 0];
    // C = -R^T * t  (world position of camera)
    const origin: [number, number, number] = [
        -(R[0][0]*t[0] + R[1][0]*t[1] + R[2][0]*t[2]),
        -(R[0][1]*t[0] + R[1][1]*t[1] + R[2][1]*t[2]),
        -(R[0][2]*t[0] + R[1][2]*t[1] + R[2][2]*t[2]),
    ];
    return { rotation: R, origin };
}

/**
    * View-frustum test in camera space.
    * OpenSfM camera convention: optical axis = +Z in camera space.
*/
function isInFrustum(
    p:          SfmRawPoint,
    pose:       CameraPose,
    hFovDeg   = 100,
    maxDepthM = 100,
): boolean {
    const { rotation: R, origin } = pose;
    const dx = p.x - origin[0];
    const dy = p.y - origin[1];
    const dz = p.z - origin[2];
    const cx = R[0][0]*dx + R[0][1]*dy + R[0][2]*dz;
    const cy = R[1][0]*dx + R[1][1]*dy + R[1][2]*dz;
    const cz = R[2][0]*dx + R[2][1]*dy + R[2][2]*dz;
    if (cz <= 0 || cz > maxDepthM) return false;
    const tanH = Math.tan((hFovDeg / 2) * (Math.PI / 180));
    return Math.abs(cx / cz) <= tanH && Math.abs(cy / cz) <= tanH * 0.75;
}

export function enuToWgs84(
    p:   Pick<SfmRawPoint, "x" | "y" | "z">,
    ref: ReferenceLla
): { lon: number; lat: number; alt: number } {
    const a = 6378137, e2 = 6.6943799901413165e-3;
    const phi = ref.latitude * Math.PI / 180, lambda = ref.longitude * Math.PI / 180;
    const sp = Math.sin(phi), cp = Math.cos(phi), sl = Math.sin(lambda), cl = Math.cos(lambda);
    const n = a / Math.sqrt(1 - e2 * sp * sp), h = ref.altitude || 0;
    const x = (n + h) * cp * cl - sl * p.x - sp * cl * p.y + cp * cl * p.z;
    const y = (n + h) * cp * sl + cl * p.x - sp * sl * p.y + cp * sl * p.z;
    const z = (n * (1 - e2) + h) * sp + cp * p.y + sp * p.z;
    const radius = Math.hypot(x, y);
    let latitude = Math.atan2(z, radius * (1 - e2));
    for (let i = 0; i < 8; i++) {
        const sin = Math.sin(latitude), normal = a / Math.sqrt(1 - e2 * sin * sin);
        latitude = Math.atan2(z + e2 * normal * sin, radius);
    }
    const sin = Math.sin(latitude), normal = a / Math.sqrt(1 - e2 * sin * sin);
    const altitude = Math.abs(Math.cos(latitude)) > 1e-8
        ? radius / Math.cos(latitude) - normal : z / sin - normal * (1 - e2);
    return { lon: Math.atan2(y, x) * 180 / Math.PI, lat: latitude * 180 / Math.PI, alt: altitude };
}

// Step 1a: Fetch primary image metadata (with merge_cc)
export async function fetchPointCloudMeta(
    imageId:     string,
    accessToken: string,
    signal?: AbortSignal, allowMissingCluster = false
): Promise<PointCloudMeta | null> {

    const tryFetch = async (fields: string) =>
        cloudFetch(`${GRAPH_API.BASE}/${imageId}?fields=${fields}`, accessToken, signal);

    let resp = await tryFetch('sfm_cluster,computed_geometry,geometry,merge_cc');
    if (!resp.ok && resp.status === 500)
        resp = await tryFetch('sfm_cluster,geometry,merge_cc');

    if (!resp.ok) {
        if (resp.status === 404) return null;
        throw new Error(`Graph API ${resp.status} for image ${imageId}`);
    }

    const data = await resp.json();
    if (!data.sfm_cluster?.url && !allowMissingCluster) return null;

    const rawGeom = data.geometry?.coordinates;
    if (!rawGeom || !rawGeom.slice(0,2).every(Number.isFinite)) throw new Error(`Image ${imageId} has no geometry`);

    const computed = data.computed_geometry?.coordinates;
    const compGeom = Array.isArray(computed) && computed.length >= 2 && computed.slice(0,2).every(Number.isFinite) ? computed : rawGeom;

    let refLla = data.reference_lla;
    if (!refLla || typeof refLla.latitude !== 'number') refLla = null;

return {
        sfmClusterUrl:  data.sfm_cluster?.url ?? "",
        referenceLla:   refLla,
        imageLocation:  { lon: compGeom[0], lat: compGeom[1] },
        alignmentShift: { lon: rawGeom[0] - compGeom[0], lat: rawGeom[1] - compGeom[1] },
        imageKey:       String(imageId),
        hasComputedLocation: compGeom !== rawGeom,
        mergeCC:        data.merge_cc ?? null,
    };
}

// Step 1b: Discover ALL sfm_cluster URLs sharing the same merge_cc

/**
    * Discover bounded spatial candidates and prioritize the selected component when known.
    * Multiple image records can share one reconstruction. Keep only one URL per cluster.
*/
export async function fetchAllClusterUrls(
    primaryUrl: string, imageLocation: { lon: number; lat: number }, targetMergeCC: number | null,
    accessToken: string, neighborLocations: { lon: number; lat: number }[] = [],
    onProgress?: (status: string) => void, signal?: AbortSignal,
): Promise<ClusterDiscovery> {
    // Neighborhood selection remains spatial: no unverified connected-component restriction.
    const urls = new Map<string, string>();
    const entries = new Map<string, PointCloudCatalogEntry>();
    if (primaryUrl) {
        const key = clusterKey(primaryUrl);
        urls.set(key, primaryUrl);
        entries.set(key, { key, relation: "capture", status: "available" });
    }
    let discoveryFailures = 0, budgetLimited = false;
    const searchDeg = POINT_CLOUD_FETCH_LENGTH / 111320;
    const anchors = [imageLocation, ...neighborLocations.slice(0, 2)];
    for (let anchorIndex = 0; anchorIndex < anchors.length; anchorIndex++) {
        const anchor = anchors[anchorIndex];
        for (const half of [searchDeg * .5, searchDeg]) {
            const lonHalf = Math.min(.04, half / Math.max(.05, Math.cos(anchor.lat * Math.PI / 180)));
            let next = `${GRAPH_API.BASE}/images?fields=id,sfm_cluster,merge_cc&bbox=${anchor.lon-lonHalf},${anchor.lat-half},${anchor.lon+lonHalf},${anchor.lat+half}&limit=1000`;
            const seen = new Set<string>(); let page = 0;
            while (next) {
                checkAbort(signal);
                if (seen.has(next) || page >= POINT_CLOUD_LIMITS.maxPagesPerBox) { budgetLimited = true; break; }
                seen.add(next); page++;
                try {
                    const response = await cloudFetch(next, accessToken, signal);
                    if (!response.ok) throw new Error(`Point-cloud discovery HTTP ${response.status}`);
                    const json = await response.json();
                    if (!Array.isArray(json.data)) throw new Error('Invalid cluster discovery response');
                    for (const image of json.data) {
                        const url = image.sfm_cluster?.url;
                        if (!url) continue;
                        const key = clusterKey(url);
                        if (!urls.has(key) && urls.size >= POINT_CLOUD_LIMITS.maxClusters) { budgetLimited = true; continue; }
                        urls.set(key, url);
                        const previous = entries.get(key);
                        const sameComponent = targetMergeCC != null && image.merge_cc === targetMergeCC;
                        if (!previous || (sameComponent && previous.relation === "nearby")) {
                            entries.set(key, { key, imageId: image.id == null ? undefined : String(image.id),
                                relation: sameComponent ? "component" : "nearby", status: "available" });
                        }
                    }
                    next = json.paging?.next ? graphPageUrl(json.paging.next) : '';
                    onProgress?.(`Scanning nearby coverage · ${urls.size} clusters`);
                } catch (error) { checkAbort(signal); discoveryFailures++; break; }
            }
        }
    }
    const ordered = [...entries.values()].sort((a, b) => {
        const priority = { capture: 0, component: 1, sequence: 2, nearby: 3 };
        return priority[a.relation] - priority[b.relation];
    });
    return { urls: ordered.map(entry => urls.get(entry.key)!), entries: ordered,
        maxSearchRadius: POINT_CLOUD_FETCH_LENGTH, discoveryFailures, budgetLimited };
}

export async function discoverPointCloudCatalog(
    imageId: string, token: string, cache: PointCloudClusterCache, signal: AbortSignal,
): Promise<{ entries: PointCloudCatalogEntry[]; partial: boolean }> {
    const meta = await fetchPointCloudMeta(imageId, token, signal, true);
    if (!meta) return { entries: [], partial: true };
    const key = `area:${imageId}`;
    const discovery = cache.getDiscovery(key) ??
        await fetchAllClusterUrls(meta.sfmClusterUrl, meta.imageLocation, meta.mergeCC, token, [], undefined, signal);
    if (!discovery.discoveryFailures) cache.putDiscovery(key, discovery);
    const entries = discovery.entries ?? [];
    return { entries: entries.map(entry => entry.relation === "capture" ? { ...entry, imageId } : entry),
        partial: !!(discovery.discoveryFailures || discovery.budgetLimited) };
}

// Step 2: Download + decompress a single cluster URL

export async function downloadAndDecompress(
    url: string, signal?: AbortSignal, requirePoints = false
): Promise<ParsedReconstruction[]> {
    const resp = await cloudFetch(url, undefined, signal);
    if (!resp.ok) throw new Error(`Point-cloud download HTTP ${resp.status}`);
    const compressed = await resp.arrayBuffer();
    checkAbort(signal);
    const decoded = await decodeClusterInWorker(compressed, signal, requirePoints);
    if (decoded !== null) return decoded;
    checkAbort(signal);
    let decompressed: string;
    try {
        const inflater = new pako.Inflate();
        const decoder = new TextDecoder('utf-8');
        const parts: string[] = [];
        let decodedBytes = 0;
        inflater.onData = chunk => {
            if (typeof chunk === 'string') throw new Error('Expected binary point-cloud data');
            decodedBytes += chunk.byteLength;
            if (decodedBytes > POINT_CLOUD_LIMITS.maxDecodedBytes) throw new Error('Cluster exceeds the decoded-data budget');
            parts.push(decoder.decode(chunk, { stream: true }));
        };
        let complete = false;
        inflater.onEnd = status => { complete = status === 0; };
        if (!inflater.push(new Uint8Array(compressed), true) || !complete) {
            throw new Error(inflater.msg || 'Incomplete compressed point-cloud data');
        }
        checkAbort(signal);
        parts.push(decoder.decode());
        decompressed = parts.join('');
    } catch (error) {
        checkAbort(signal);
        throw new Error(`Decompress error: ${error instanceof Error ? error.message : error}`);
    }
    checkAbort(signal);
    return parseReconstructionText(decompressed, parseColor, requirePoints);
}

/** Parse/normalize one reconstruction payload. The color parser is explicit so the same
 * function can run in a worker without depending on bundled/minified outer names. */
function parseReconstructionText(decompressed: string, colorParser: typeof parseColor, requirePoints = false): ParsedReconstruction[] {
    let parsed: any;
    try {
        parsed = JSON.parse(decompressed);
    } catch (e) {
        throw new Error(`JSON parse error: ${e instanceof Error ? e.message : e}`);
    }

    const reconstructions: any[] = Array.isArray(parsed) ? parsed : [parsed];
    const results: ParsedReconstruction[] = [];
    let unusableRecords = false;

    for (const rec of reconstructions) {
        if (!rec?.reference_lla || ![rec.reference_lla.latitude, rec.reference_lla.longitude, rec.reference_lla.altitude ?? 0].every(Number.isFinite)) {
            unusableRecords = true;
            continue;
        }

        const refLla: ReferenceLla = {
            latitude:  rec.reference_lla.latitude,
            longitude: rec.reference_lla.longitude,
            altitude:  rec.reference_lla.altitude ?? 0,
        };

        const rawPoints: SfmRawPoint[] = [];

        if (rec.points && !Array.isArray(rec.points)) {
            // Normal OpenSfM object-keyed format
            for (const ptId in rec.points) {
                const p = rec.points[ptId];
                if (!p?.coordinates || p.coordinates.length < 3 || !p.coordinates.slice(0,3).every(Number.isFinite)) continue;
                const [r, g, b] = colorParser(p.color);
                rawPoints.push({ x: p.coordinates[0], y: p.coordinates[1], z: p.coordinates[2], r, g, b });
            }
        } else if (Array.isArray(rec.points)) {
            for (const p of rec.points) {
                if (!p || ![p.x,p.y,p.z].every(Number.isFinite)) continue;
                const [r, g, b] = colorParser(p.color ?? [p.r, p.g, p.b]);
                rawPoints.push({ x: p.x, y: p.y, z: p.z, r, g, b });
            }
        }

        if (!rawPoints.length && (!rec.points || typeof rec.points !== 'object' || Object.keys(rec.points).length > 0)) {
            unusableRecords = true;
        }

        if (rawPoints.length > 0) {
            results.push({ refLla, rawPoints, shotIds: rec.shots ? Object.keys(rec.shots) : [], _rawRec: { shots: Object.fromEntries(Object.entries(rec.shots || {}).map(([id, shot]: [string, any]) => [id, { rotation: shot.rotation, translation: shot.translation }])) } });
        }
    }

    if (requirePoints && !results.length) {
        throw new Error(unusableRecords
            ? 'Reconstruction records could not be used'
            : 'Mapillary returned no reconstruction points');
    }
    return results;
}

/** Native inflate plus JSON/point normalization stays off the UI thread; packed RGB/XYZ
 * buffers avoid a large point-object structured clone back to the caller. No imports or URLs. */
function pointCloudDecodeWorkerSource(): string {
    return `const parseReconstruction = ${parseReconstructionText.toString()};
const colorParser = ${parseColor.toString()};
onmessage = async event => {
    if (typeof DecompressionStream === 'undefined') { postMessage({ unsupported: true }); return; }
    try {
        let text;
        try {
            const header = new Uint8Array(event.data.bytes, 0, Math.min(2, event.data.bytes.byteLength));
            const format = header[0] === 31 && header[1] === 139 ? 'gzip' : 'deflate';
            const stream = new Blob([event.data.bytes]).stream().pipeThrough(new DecompressionStream(format));
            const reader = stream.getReader(), decoder = new TextDecoder('utf-8'), parts = [];
            let size = 0;
            try {
                while (true) {
                    const chunk = await reader.read(); if (chunk.done) break;
                    size += chunk.value.byteLength;
                    if (size > event.data.maxBytes) throw new Error('Cluster exceeds the decoded-data budget');
                    parts.push(decoder.decode(chunk.value, { stream: true }));
                }
                parts.push(decoder.decode()); text = parts.join('');
            } finally { await reader.cancel().catch(() => {}); }
        } catch (error) { throw new Error('Decompress error: ' + (error.message || error)); }
        const records = parseReconstruction(text, colorParser, event.data.requirePoints).map(record => {
            const packed = new Float64Array(record.rawPoints.length * 6);
            record.rawPoints.forEach((point, index) => packed.set([point.x,point.y,point.z,point.r,point.g,point.b], index * 6));
            return { refLla: record.refLla, shotIds: record.shotIds, _rawRec: record._rawRec, packed };
        });
        postMessage({ records }, records.map(record => record.packed.buffer));
    } catch (error) { postMessage({ error: String(error.message || error) }); }
};`;
}

let clusterDecodeWorkerUnavailable = false;
/** Caller abort terminates decoding immediately. Unsupported/CSP-blocked workers use the
 * existing pako path; input bytes remain available for that compatibility fallback.
 * Result materialization yields in bounded batches so Cancel remains actionable. */
async function decodeClusterInWorker(bytes: ArrayBuffer, signal: AbortSignal | undefined, requirePoints: boolean): Promise<ParsedReconstruction[] | null> {
    checkAbort(signal);
    if (clusterDecodeWorkerUnavailable || typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof DecompressionStream === 'undefined') return null;
    let worker: Worker;
    const url = URL.createObjectURL(new Blob([pointCloudDecodeWorkerSource()], { type: 'text/javascript' }));
    try { worker = new Worker(url); }
    catch { URL.revokeObjectURL(url); clusterDecodeWorkerUnavailable = true; return null; }
    return new Promise((resolve, reject) => {
        let settled = false;
        let timer: ReturnType<typeof setTimeout>;
        const finish = (error?: unknown, result: ParsedReconstruction[] | null = null) => {
            if (settled) return; settled = true;
            clearTimeout(timer); signal?.removeEventListener('abort', abort);
            worker.terminate(); URL.revokeObjectURL(url);
            if (error) reject(error); else resolve(result);
        };
        const abort = () => finish(new DOMException('Point-cloud decoding cancelled', 'AbortError'));
        signal?.addEventListener('abort', abort, { once: true });
        timer = setTimeout(() => finish(new Error('Point-cloud cluster decoding timed out. Reduce the range and retry.')), 60000);
        worker.onmessage = async event => {
            if (settled) return;
            if (event.data.unsupported) { clusterDecodeWorkerUnavailable = true; finish(); return; }
            if (event.data.error) { finish(new Error(event.data.error)); return; }
            try {
                const result: ParsedReconstruction[] = [];
                for (const record of event.data.records) {
                    const points: SfmRawPoint[] = [], packed: Float64Array = record.packed;
                    for (let i = 0; i < packed.length; i += 6) {
                        if (i % 49152 === 0) { checkAbort(signal); await new Promise<void>(done => setTimeout(done, 0)); checkAbort(signal); }
                        points.push({ x: packed[i], y: packed[i+1], z: packed[i+2], r: packed[i+3], g: packed[i+4], b: packed[i+5] });
                    }
                    result.push({ refLla: record.refLla, rawPoints: points, shotIds: record.shotIds, _rawRec: record._rawRec });
                }
                checkAbort(signal); finish(undefined, result);
            } catch (error) { finish(error); }
        };
        worker.onerror = () => { if (settled) return; clusterDecodeWorkerUnavailable = true; finish(); };
        try { worker.postMessage({ bytes, maxBytes: POINT_CLOUD_LIMITS.maxDecodedBytes, requirePoints }); if (signal?.aborted) abort(); }
        catch { clusterDecodeWorkerUnavailable = true; finish(); }
    });
}



// Step 3: Merge reconstructions -> PointCloudPoint[]

function buildMergedPoints(
    allRecs:          ParsedReconstruction[],
    meta:             PointCloudMeta,
    useFrustum:       boolean,
    cropRadiusMeters: number | undefined,   // legacy circular crop (unused when axis params set)
    allAnchors:       { lon: number; lat: number }[] = [],
    skipSanity:       boolean = false,
    maxSearchRadius:  number = 0,
    cropLengthMeters: number | undefined = undefined,  // N-S half-extent (y axis); undefined = unlimited
    cropWidthMeters:  number | undefined = undefined,  // E-W half-extent (x axis); undefined = unlimited
): { points: PointCloudPoint[]; duplicatesRemoved: number; rejectedByOrigin: number; croppedPoints: number } {
    const result: PointCloudPoint[] = [];
    const seen = new Set<string>(); let duplicatesRemoved = 0;
    const useAxisCrop = cropLengthMeters !== undefined || cropWidthMeters !== undefined;
    let rejectedByOrigin = 0, croppedPoints = 0;

    for (const rec of allRecs) {
        // A reference origin is not the extent of its points; do not drop a reconstruction solely for a distant origin.
        // Pre-compute the image's position in this reconstruction's ENU frame (metres).
        // Used for axis-based filtering below — avoids a geo round-trip per point.
        const mPerDegLat = 111320;
        const mPerDegLon = 111320 * Math.cos((rec.refLla.latitude * Math.PI) / 180);
        const imgENU_x = (meta.imageLocation.lon - rec.refLla.longitude) * mPerDegLon;
        const imgENU_y = (meta.imageLocation.lat - rec.refLla.latitude)  * mPerDegLat;

        let pose: CameraPose | undefined;
        if (useFrustum) {
            const shotId =
                rec.shotIds.find(id => id === meta.imageKey) ??
                rec.shotIds.find(id => id.endsWith(meta.imageKey)) ??
                rec.shotIds.find(id => meta.imageKey.endsWith(id));
            if (shotId) pose = extractCameraPose(rec._rawRec, shotId) ?? undefined;
        }

        for (const p of rec.rawPoints) {
            if (pose && !isInFrustum(p, pose)) { croppedPoints++; continue; }
            const { lon, lat, alt } = enuToWgs84(p, rec.refLla);

            if (useAxisCrop) {
                // Axis-based rectangular crop in ENU metres — each dimension is independent.
                // x = East-West (width), y = North-South (length).
                // undefined on either axis means that axis is unlimited.
                const dx = p.x - imgENU_x;  // E-W offset from image location (metres)
                const dy = p.y - imgENU_y;  // N-S offset from image location (metres)
                if (cropWidthMeters  !== undefined && Math.abs(dx) > cropWidthMeters) { croppedPoints++; continue; }
                if (cropLengthMeters !== undefined && Math.abs(dy) > cropLengthMeters) { croppedPoints++; continue; }
            } else if (cropRadiusMeters !== undefined) {
                // Legacy circular crop — kept for callers that do not pass axis params.
                const dist = distanceMeters(
                    lat, lon,
                    meta.imageLocation.lat, meta.imageLocation.lon
                );
                if (dist > cropRadiusMeters) { croppedPoints++; continue; }
            }
            const key = `${lon.toFixed(8)},${lat.toFixed(8)},${alt.toFixed(3)}`;
            if (seen.has(key)) { duplicatesRemoved++; continue; }
            seen.add(key);
            result.push({
                lon:    lon + meta.alignmentShift.lon,
                lat:    lat + meta.alignmentShift.lat,
                rawLon: lon,
                rawLat: lat,
                alt,
                r: p.r, g: p.g, b: p.b,
                ...(rec.sourceCluster !== undefined ? { sourceCluster: rec.sourceCluster } : {}),
            });
        }
    }

    return { points: result, duplicatesRemoved, rejectedByOrigin, croppedPoints };

}

/** Worker source uses explicit dependency bindings, independent of bundler export names. */
export function pointCloudWorkerSource(): string {
    return [
        `const enuToWgs84 = ${enuToWgs84.toString()};`,
        `const distanceMeters = ${distanceMeters.toString()};`,
        `const rodrigues = ${rodrigues.toString()};`,
        `const extractCameraPose = ${extractCameraPose.toString()};`,
        `const isInFrustum = ${isInFrustum.toString()};`,
        `const buildMergedPoints = ${buildMergedPoints.toString().replace(/(?:[\w$]+\.)+enuToWgs84/g, 'enuToWgs84').replace(/(?:[\w$]+\.)+distanceMeters/g, 'distanceMeters')};`,
        `onmessage = event => { try { const result = buildMergedPoints(...event.data); const packed = new Float64Array(result.points.length * 9); result.points.forEach((p, i) => packed.set([p.lon,p.lat,p.rawLon,p.rawLat,p.alt,p.r,p.g,p.b,p.sourceCluster ?? -1],i*9)); result.points = []; postMessage({ result, packed }, [packed.buffer]); } catch (error) { postMessage({ error: String(error.message || error) }); } };`
    ].join('\n');
}
async function processMergedPoints(args: Parameters<typeof buildMergedPoints>, signal?: AbortSignal): Promise<ReturnType<typeof buildMergedPoints>> {
    checkAbort(signal);
    if (typeof Worker === 'undefined' || typeof Blob === 'undefined') return buildMergedPoints(...args);
    let worker: Worker;
    const url = URL.createObjectURL(new Blob([pointCloudWorkerSource()], { type: 'text/javascript' }));
    try { worker = new Worker(url); } catch (_) { URL.revokeObjectURL(url); return buildMergedPoints(...args); }
    return new Promise((resolve, reject) => {
        const finish = () => { worker.terminate(); URL.revokeObjectURL(url); signal?.removeEventListener('abort', abort); clearTimeout(timer); };
        const abort = () => { finish(); reject(new DOMException('Point-cloud processing cancelled', 'AbortError')); };
        const timer = setTimeout(() => { finish(); reject(new Error('Point-cloud processing timed out. Reduce the range and retry.')); }, 60000);
        signal?.addEventListener('abort', abort, { once: true });
        worker.onmessage = async event => {
            if (event.data.error) { finish(); reject(new Error(event.data.error)); return; }
            try {
                const packed: Float64Array = event.data.packed, result = event.data.result;
                for (let i = 0; i < packed.length; i += 9) {
                    if (i % (4096 * 9) === 0) { checkAbort(signal); await new Promise<void>(done => setTimeout(done, 0)); }
                    result.points.push({ lon: packed[i], lat: packed[i+1], rawLon: packed[i+2], rawLat: packed[i+3], alt: packed[i+4], r: packed[i+5], g: packed[i+6], b: packed[i+7], ...(packed[i+8] >= 0 ? { sourceCluster: packed[i+8] } : {}) });
                }
                finish(); resolve(result);
            } catch (error) { finish(); reject(error); }
        };
        worker.onerror = () => { finish(); reject(new Error('Point-cloud worker failed. Check worker permissions and retry.')); };
        try { worker.postMessage(args); if (signal?.aborted) abort(); } catch (error) { finish(); reject(error); }
    });
}

// One lazy grid per immutable reconstruction. Crops and nudges never change its source coordinates.
const corridorIndexes = new WeakMap<PointCloudResult, {
    points: PointCloudPoint[]; heads: Map<number, number>; next: Int32Array;
}>();

/** Conservative envelope in pre-nudge map coordinates. Preserve original point order. */
export function pointCloudCandidates(result: PointCloudResult, lon: number, lat: number, length: number, width: number,
    radial = false): number[] {
    const points = result.points;
    const all = () => points.map((_, i) => i);
    if ((!radial && (length <= 0 || width <= 0)) || points.length < 1024) return all();
    const radius = radial ? length : Math.hypot(length, width);
    const dy = (radius + 1e-7) / 110000;
    const dx = dy / Math.abs(Math.cos(lat * Math.PI / 180));
    // 4.45 m latitude cells. A stride larger than the WGS84 latitude span
    // makes the signed numeric key unique and exactly representable.
    const scale = 25000, stride = 5000000;
    const minX = Math.floor((lon - dx) * scale), maxX = Math.floor((lon + dx) * scale);
    const minY = Math.floor((lat - dy) * scale), maxY = Math.floor((lat + dy) * scale);
    const cells = (maxX - minX + 1) * (maxY - minY + 1);
    if (!Number.isFinite(cells) || Math.abs(lon) + dx >= 180 || Math.abs(lat) + dy >= 90 ||
        cells > Math.min(100000, points.length)) return all();

    let index = corridorIndexes.get(result);
    if (!index || index.points !== points || index.next.length !== points.length) {
        const heads = new Map<number, number>(), next = new Int32Array(points.length);
        for (let i = 0; i < points.length; i++) {
            const p = points[i];
            const key = Math.floor(p.lon * scale) * stride + Math.floor(p.lat * scale);
            next[i] = heads.get(key) ?? -1;
            heads.set(key, i);
        }
        index = { points, heads, next };
        corridorIndexes.set(result, index);
    }
    const ids: number[] = [];
    for (let x = minX; x <= maxX; x++) {
        for (let y = minY; y <= maxY; y++) {
            for (let i = index.heads.get(x * stride + y) ?? -1; i >= 0; i = index.next[i]) ids.push(i);
        }
    }
    return ids.sort((a,b) => a-b);
}

/** Original indices in a local metric sphere or horizontal disk. Display filters are caller-owned. */
export function pointCloudNeighbors(result: PointCloudResult, center: Pick<PointCloudPoint,'lon'|'lat'|'alt'>,
    radius: number, horizontal = false): number[] {
    const {lon,lat,alt} = center;
    if (![lon,lat,radius].every(Number.isFinite) || radius < 0 || Math.abs(lat)>90 || Math.abs(lon)>180 ||
        (!horizontal && !Number.isFinite(alt))) return [];
    const east = 111320 * Math.cos(lat * Math.PI / 180);
    return pointCloudCandidates(result,lon,lat,radius,radius,true).filter(i => {
        const p = result.points[i];
        const delta = Math.abs(p.lon - lon);
        const dx = Math.min(delta,360-delta)*east, dy = (p.lat-lat)*111320;
        const dz = horizontal ? 0 : p.alt-alt;
        return dx*dx + dy*dy + dz*dz <= radius*radius;
    });
}

// Public entry point

async function findNearbyCluster(meta: PointCloudMeta, token: string, signal?: AbortSignal) {
    const { lon, lat } = meta.imageLocation;
    const radius = 75;
    const dy = radius / 111320;
    const dx = dy / Math.max(0.05, Math.cos(lat * Math.PI / 180));
    const bbox = [Math.max(-180, lon - dx), Math.max(-90, lat - dy), Math.min(180, lon + dx), Math.min(90, lat + dy)];
    const response = await cloudFetch(`${GRAPH_API.BASE}/images?fields=id,geometry,sfm_cluster&bbox=${bbox.join(',')}&limit=50`, token, signal);
    if (!response.ok) throw new Error(`Nearby 3D imagery search returned HTTP ${response.status}.`);
    const data = await response.json();
    if (!Array.isArray(data.data)) throw new Error('Invalid nearby imagery response.');
    const seen = new Set(meta.sfmClusterUrl ? [clusterKey(meta.sfmClusterUrl)] : []);
    const candidates: Array<{ imageId: string; url: string; distance: number }> = [];
    for (const image of data.data) {
        const xy = image.geometry?.coordinates;
        const url = image.sfm_cluster?.url;
        if (!image.id || String(image.id) === meta.imageKey || !url || !xy || !xy.slice(0, 2).every(Number.isFinite)) continue;
        const distance = distanceMeters(lat, lon, xy[1], xy[0]);
        if (distance <= radius) candidates.push({ imageId: String(image.id), url, distance });
    }
    return candidates.sort((a, b) => a.distance - b.distance).filter(candidate => {
        const key = clusterKey(candidate.url);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    }).slice(0, 3);
}

/**
    * Load a bounded, paginated neighborhood of SfM clusters and report partial results.
    * @param imageId      Mapillary numeric image ID
    * @param accessToken  OAuth token
    * @param options
    *   frustumCrop:       keep only points inside the camera's view frustum.
    *                      false (default) = full reconstruction cloud (most points).
    *                      true            = only what this camera can see.
    *   cropLengthMeters:  N-S half-extent in metres (undefined = unlimited).
    *                      Controls how far along the road the cloud extends.
    *   cropWidthMeters:   E-W half-extent in metres (undefined = unlimited).
    *                      Controls the corridor width perpendicular to the road.
    *   cropRadiusMeters:  Legacy circular crop — ignored when axis params are set.
*/
// Recover the camera in the same datum as the raw vertices, before cache
// eviction. Opaque shot keys require a unique sub-metre computed position.
// A GPS-only location, a neighbouring cluster or a suffix match cannot identify a shot.
export function followCenter(result:PointCloudResult,id:string):PointCloudResult['captureCenter']{
    if(id===result.imageId && result.captureCenter)return result.captureCenter;
    const records=result.primaryPoseSample?.records;
    if(records?.length!==1)return;
    const rec=records[0],shot=rec._rawRec?.shots?.[id];
    if(![shot?.rotation,shot?.translation].every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)))return;
    const pose=extractCameraPose(rec._rawRec,id);
    if(!pose)return;
    const [x,y,z]=pose.origin,center=enuToWgs84({x,y,z},rec.refLla);
    if(Number.isFinite(center.lon+center.lat+center.alt))return {...center,match:'id'};
}

function captureCenter(records: ParsedReconstruction[], meta: PointCloudMeta): PointCloudResult['captureCenter'] {
    if (records.length !== 1) return;
    const record = records[0], shots = record._rawRec?.shots;
    if (!shots) return;
    const exact = Object.prototype.hasOwnProperty.call(shots, meta.imageKey);
    if (!exact && (!meta.hasComputedLocation || record.shotIds.length > 4096)) return;
    let match: PointCloudResult['captureCenter'];
    for (const id of exact ? [meta.imageKey] : record.shotIds) {
        const shot = shots[id];
        if (![shot?.rotation, shot?.translation].every(v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite))) continue;
        const pose = extractCameraPose(record._rawRec, id);
        if (!pose) continue;
        const [x,y,z] = pose.origin;
        const center = enuToWgs84({x,y,z},record.refLla);
        if (![center.lon,center.lat,center.alt].every(Number.isFinite)) continue;
        const distance = distanceMeters(center.lat,center.lon,meta.imageLocation.lat,meta.imageLocation.lon);
        if (!Number.isFinite(distance) || distance > (exact ? (meta.hasComputedLocation ? 1 : 10) : .25)) continue;
        if (match) return;
        match = {...center,match:exact ? "id" : "position"};
    }
    return match;
}

// Keep a bounded copy independent of cache eviction and opaque shot names.
// Diagnostics only. Never supply these synthetic keys to alignment decisions.
function sampleViewerPoses(records: ParsedReconstruction[], source: number): PointCloudResult['diagnosticPoses'] {
    if (source < 0 || records.length !== 1) return;
    const rec = records[0], shots = Object.create(null);
    const ids = rec.shotIds ?? [];
    let kept = 0;
    for (let i=0; i<Math.min(ids.length,128); i++) {
        const id = ids[Math.floor(i*ids.length/Math.min(ids.length,128))];
        const shot = rec._rawRec?.shots?.[id];
        if (![shot?.rotation,shot?.translation].every(v=>Array.isArray(v) && v.length===3 && v.every(Number.isFinite))) continue;
        shots['sample_'+kept++] = {rotation:[...shot.rotation], translation:[...shot.translation]};
    }
    if (kept) return {source, records:[{refLla:{...rec.refLla},_rawRec:{shots}}]};
}

// Capture scope is the default for Follow images. Keep only real sequence
// shots, independently of the LRU lifetime of the decoded point arrays.
function captureShots(records:ParsedReconstruction[],frames:{id:string}[],id:string,url:string):PointCloudResult['primaryPoseSample']{
    if(records.length!==1)return;
    const {refLla,_rawRec}=records[0],index=frames.findIndex(frame=>String(frame.id)===id);
    if(index<0 || !_rawRec?.shots?.[id])return;
    const shots=Object.create(null);
    for(const frame of frames.slice(Math.max(0,index-32),index+33)){
        const shot=_rawRec.shots[frame.id];
        if(shot)shots[frame.id]=shot;
    }
    return {key:clusterKey(url),records:[{refLla,_rawRec:{shots}}]};
}

export async function loadPointCloud(
    imageId:     string,
    accessToken: string,
    options: {
        signal?: AbortSignal, cache?: PointCloudClusterCache, forceDiscovery?: boolean,
        scope?: PointCloudResult["scope"],
        source?: Pick<PointCloudCatalogEntry, "key" | "imageId" | "relation">,
        frustumCrop?:       boolean,
        cropRadiusMeters?:  number,   // legacy; ignored when axis params are set
        cropLengthMeters?:  number,   // N-S half-extent; undefined = unlimited
        cropWidthMeters?:   number,   // E-W half-extent; undefined = unlimited
        onProgress?: (status: string) => void,
        sequenceImages?:   { id: string; lon: number; lat: number }[],
    } = {}
): Promise<PointCloudResult | null> {
    const { frustumCrop = false, cropRadiusMeters, cropLengthMeters, cropWidthMeters, onProgress, sequenceImages = [], signal, cache, forceDiscovery = false, scope } = options;

    onProgress?.("Initializing...");
    const meta = await fetchPointCloudMeta(imageId, accessToken, signal, scope === "nearby" || scope === "area");
    if (!meta) return null;

    if (scope === "capture" || scope === "nearby") {
        if (scope === "capture" && !meta.sfmClusterUrl) return null;
        if (scope === "nearby") onProgress?.("Looking for nearby 3D…");
        // Keep the displayed capture as the coordinate anchor. Never fetch a catalog key
        // directly (it has no signature) or silently substitute another nearby cluster.
        const target = options.source;
        let sources: { imageId: string; url: string }[];
        if (target) {
            const capture = target.relation === "capture";
            const id = capture ? imageId : target.imageId;
            let url = capture ? meta.sfmClusterUrl :
                cache?.getDiscovery("area:" + imageId)?.urls.find(value => clusterKey(value) === target.key);
            if (!url && id) url = (await fetchPointCloudMeta(id, accessToken, signal))?.sfmClusterUrl;
            if (!url || clusterKey(url) !== target.key) throw new Error("Source changed. Refresh the source list.");
            sources = [{ imageId: id ?? "", url }];
        } else sources = scope === "capture" ? [{ imageId, url: meta.sfmClusterUrl }] : await findNearbyCluster(meta, accessToken, signal);
        let lastError: unknown;
        for (const source of sources) {
            checkAbort(signal);
            onProgress?.("Loading capture reconstruction…");
            try {
                const captureId=scope==='capture'?imageId:undefined;
                let records = forceDiscovery && captureId ? undefined : cache?.get(source.url,captureId);
                if (!records) {
                    records = await downloadAndDecompress(source.url, signal, true);
                    cache?.put(source.url, records,captureId);
                }
                const totalPoints = records.reduce((sum, record) => sum + record.rawPoints.length, 0);
                if (totalPoints > POINT_CLOUD_LIMITS.maxRawPoints) throw new Error('Capture reconstruction exceeds the point budget.');
                const merged = await processMergedPoints([
                    records.map(record => ({ ...record, sourceCluster: 0 })), meta, frustumCrop, cropRadiusMeters,
                    [], false, 0, cropLengthMeters, cropWidthMeters,
                ], signal);
                if (!merged.points.length) {
                    if (target) throw new Error("No points from this reconstruction in the current corridor.");
                    continue;
                }
                const center = source.imageId === imageId && source.url === meta.sfmClusterUrl ? captureCenter(records,meta) : undefined;
                return {
                    captureCenter: center, captureAltitude: center?.alt,
                    ...(scope==='capture' && source.imageId===imageId && source.url===meta.sfmClusterUrl
                      ? {primaryPoseSample:captureShots(records,sequenceImages,imageId,source.url)} : {}),
                    diagnosticPoses: sampleViewerPoses(records,0),
                    points: merged.points, totalPoints, wasDownsampled: false, referenceLla: records[0].refLla,
                    imageId, scope, sourceImageId: source.imageId, sfmClusterUrl: source.url, clusterCount: 1,
                    reconstructions: [{ key: clusterKey(source.url), imageId: source.imageId,
                        relation: target?.relation ?? (scope === "capture" ? "capture" : "nearby"), status: "loaded" }],
                    duplicatesRemoved: merged.duplicatesRemoved,
                    mapImageLocation: { lon: meta.imageLocation.lon + meta.alignmentShift.lon, lat: meta.imageLocation.lat + meta.alignmentShift.lat },
                    computedImageLocation: meta.imageLocation,
                };
            } catch (error) {
                checkAbort(signal);
                if (!(error instanceof Error) || error.message !== 'Mapillary returned no reconstruction points') lastError = error;
            }
        }
        if (lastError) throw lastError;
        return null;
    }

    // Check 1: If the image itself has no cluster metadata
    if (!meta.sfmClusterUrl && scope !== "area") {
        throw new Error("No 3D metadata exists for this image.");
    }

    // 1. Collect far anchors for the BBOX search (to expand the physical boundaries)
    const bboxAnchors: { lon: number; lat: number }[] =[];
    const currentIdx = sequenceImages.findIndex(img => String(img.id) === String(imageId));

    if (currentIdx >= 0) {
        for (let i = currentIdx - 1; i >= 0; i--) {
            const img = sequenceImages[i];
            if (distanceMeters(img.lat, img.lon, meta.imageLocation.lat, meta.imageLocation.lon) > 150) {
                bboxAnchors.push({ lon: img.lon, lat: img.lat }); break;
            }
        }
        for (let i = currentIdx + 1; i < sequenceImages.length; i++) {
            const img = sequenceImages[i];
            if (distanceMeters(img.lat, img.lon, meta.imageLocation.lat, meta.imageLocation.lon) > 150) {
                bboxAnchors.push({ lon: img.lon, lat: img.lat }); break;
            }
        }
    }

    let discovery: ClusterDiscovery = { urls: meta.sfmClusterUrl ? [meta.sfmClusterUrl] : [], maxSearchRadius: 0, budgetLimited: false, discoveryFailures: 0 };
    if (scope !== "street") {
        onProgress?.("Searching clusters...");
        const discoveryKey = `${Math.round(meta.imageLocation.lon*1000000)},${Math.round(meta.imageLocation.lat*1000000)}:${bboxAnchors.map(a=>`${Math.round(a.lon*1000000)},${Math.round(a.lat*1000000)}`).join(';')}`;
        const searchKey = scope === "area" ? `area:${imageId}` : discoveryKey;
        const cached = !forceDiscovery ? cache?.getDiscovery(searchKey) : undefined;
        discovery = cached ?? await fetchAllClusterUrls(meta.sfmClusterUrl, meta.imageLocation, meta.mergeCC, accessToken, scope === "area" ? [] : bboxAnchors, onProgress, signal);
        if (!cached && !discovery.discoveryFailures) cache?.putDiscovery(searchKey, discovery);
    }
    const { urls: clusterUrls, maxSearchRadius } = discovery;

    onProgress?.("Mapping nearby images...");

    const primaryKey = clusterKey(meta.sfmClusterUrl);
    const allClusterUrls = new Map<string, string>();
    const entries = new Map<string, PointCloudCatalogEntry>((discovery.entries ?? []).map(entry => [entry.key, { ...entry }]));
    if (meta.sfmClusterUrl) {
        allClusterUrls.set(primaryKey, meta.sfmClusterUrl);
        entries.set(primaryKey, { key: primaryKey, imageId, relation: "capture", status: "available" });
    }
    if (scope === "area") {
        for (const url of clusterUrls) {
            const key = clusterKey(url);
            if (entries.get(key)?.relation === "component") allClusterUrls.set(key, url);
        }
    }
    let budgetLimited = discovery.budgetLimited;
    let discoveryFailures = discovery.discoveryFailures;

    // Sample nearby sequence images so their clusters get priority over the broad search.
    const denseNeighborIds = new Set<string>();
    if (currentIdx >= 0) {
        let lastDist = 0;
        // Walk backward up to 200m
        for (let i = currentIdx - 1; i >= 0; i--) {
            const img = sequenceImages[i];
            const d = distanceMeters(img.lat, img.lon, meta.imageLocation.lat, meta.imageLocation.lon);
            if (d - lastDist > 20) { denseNeighborIds.add(img.id); lastDist = d; }
            if (d > 200) break;
        }
        lastDist = 0;
        // Walk forward up to 200m
        for (let i = currentIdx + 1; i < sequenceImages.length; i++) {
            const img = sequenceImages[i];
            const d = distanceMeters(img.lat, img.lon, meta.imageLocation.lat, meta.imageLocation.lon);
            if (d - lastDist > 20) { denseNeighborIds.add(img.id); lastDist = d; }
            if (d > 200) break;
        }
    }

    // Fetch current download URLs for the local sequence candidates.
    const idsArray = Array.from(denseNeighborIds);
    if (idsArray.length > 0) {
        onProgress?.("Fetching local dense clusters...");
        try {
            // Mapillary API allows requesting multiple IDs by comma separation
            const resp = await cloudFetch(`${GRAPH_API.BASE}/?ids=${idsArray.join(',')}&fields=sfm_cluster`, accessToken, signal);
            if (!resp.ok) throw new Error(`Neighbor metadata HTTP ${resp.status}`);
            const data = await resp.json();
            for (const id of idsArray) {
                if (data?.[id]?.error) { discoveryFailures++; continue; }
                const url = data?.[id]?.sfm_cluster?.url;
                if (!url) continue;
                const key = clusterKey(url);
                if (key === primaryKey) continue;
                if (allClusterUrls.has(key) || allClusterUrls.size < POINT_CLOUD_LIMITS.maxClusters) {
                    allClusterUrls.set(key, url);
                    if (entries.get(key)?.relation !== "component") entries.set(key, { key, imageId: id, relation: "sequence", status: "available" });
                } else budgetLimited = true;
            }
        } catch (error) {
            checkAbort(signal); discoveryFailures++;
        }
    }

    const localCount = allClusterUrls.size;
    for (const url of clusterUrls) {
        const key = clusterKey(url);
        if (allClusterUrls.has(key)) continue;
        if (allClusterUrls.size >= POINT_CLOUD_LIMITS.maxClusters) { budgetLimited = true; break; }
        allClusterUrls.set(key, url);
    }
    const finalUrls = [...allClusterUrls.values()];
    const orderedEntries = finalUrls.map(url => entries.get(clusterKey(url)) ??
        ({key: clusterKey(url), relation: "nearby", status: "available"} as PointCloudCatalogEntry));
    const allRecs: ParsedReconstruction[] = [];
    // Pin this batch's existing entries before new downloads can evict them.
    const cachedBatch = new Map(finalUrls.map(url => [clusterKey(url), cache?.get(url)]));
    let nextIndex = 0, completed = 0, failedClusters = 0, loadedClusters = 0, cacheHits = 0, uncachedClusters = 0, rawPoints = 0;
    const clusterFailureReasons = new Set<string>();
    let emptyClusters = 0;
    const loadOne = async (url: string, sourceCluster: number) => {
            checkAbort(signal);
            const entry = orderedEntries[sourceCluster];
            try {
                let recs = cachedBatch.get(clusterKey(url)); cachedBatch.delete(clusterKey(url));
                if (recs) cacheHits++;
                else { recs = await downloadAndDecompress(url, signal, true); if (recs.length && cache?.put(url, recs) === false) uncachedClusters++; }
                checkAbort(signal);
                if (!recs.length) throw new Error('Mapillary returned no reconstruction points');
                const count = recs.reduce((sum, rec) => sum + rec.rawPoints.length, 0);
                if (rawPoints + count > POINT_CLOUD_LIMITS.maxRawPoints) { budgetLimited = true; entry.status = "deferred"; entry.reason = "Point budget reached"; return; }
                entry.status = "loaded";
                rawPoints += count; allRecs.push(...recs.map(rec => ({ ...rec, sourceCluster }))); loadedClusters++;
            } catch (error) {
                checkAbort(signal);
                const message = error instanceof Error ? error.message : '';
                if (message === 'Mapillary returned no reconstruction points') {
                    emptyClusters++;
                    entry.status = "empty";
                    return;
                }
                failedClusters++;
                entry.status = "failed";
                const status = /^Point-cloud download HTTP ([1-5]\d{2})$/.exec(message)?.[1];
                entry.reason = status ? `HTTP ${status}` : message.includes('budget') ? "Data budget reached"
                    : message.startsWith("Point-cloud request timed out") ? "Download timed out" : "Download or decoding failed";
                if (status) clusterFailureReasons.add(`HTTP ${status}`);
                else if (message.includes('budget')) {
                    budgetLimited = true;
                    clusterFailureReasons.add('Cluster exceeded the data budget');
                } else if (message.startsWith('Point-cloud request timed out')) clusterFailureReasons.add('Download timed out');
                else if (message === 'Reconstruction records could not be used') {
                    clusterFailureReasons.add(message);
                }
                else if (/^(Decompress error|JSON parse error):|^Point-cloud cluster decoding timed out/.test(message)) clusterFailureReasons.add('Cluster decoding failed');
                else clusterFailureReasons.add('Download or processing failed');
            }
            finally { completed++; onProgress?.(`Clusters ${completed}/${finalUrls.length} ${cacheHits ? `· ${cacheHits} cached clusters` : ""}`); }
    };
    const loadThrough = async (end: number) => {
        const worker = async () => {
            while (nextIndex < end) { checkAbort(signal); const index = nextIndex++; await loadOne(finalUrls[index], index); }
        };
        await Promise.all(Array.from({ length: Math.min(POINT_CLOUD_LIMITS.downloads, end - nextIndex) }, worker));
    };
    // Reserve the point budget for the selected frame and its sequence before broad neighbors.
    await loadThrough(Math.min(1, finalUrls.length));
    await loadThrough(Math.max(nextIndex, localCount));
    await loadThrough(finalUrls.length);
    checkAbort(signal);
    if (!allRecs.length) throw new Error('No point-cloud clusters could be loaded within the data budget. Check access/connection and retry.');

    onProgress?.("Processing points...");
    let { points, duplicatesRemoved, rejectedByOrigin, croppedPoints } = await processMergedPoints([
        allRecs, meta, frustumCrop, cropRadiusMeters, bboxAnchors, false, maxSearchRadius, cropLengthMeters, cropWidthMeters
    ], signal);

    if (frustumCrop && points.length === 0) {
        ({ points, duplicatesRemoved } = await processMergedPoints([
            allRecs, meta, false, cropRadiusMeters, bboxAnchors, false, maxSearchRadius, cropLengthMeters, cropWidthMeters
        ], signal));
    }

    if (points.length === 0) throw new Error('The loaded clusters contain no points in the requested corridor. Retry or adjust the range.');

    // A large area load can evict the selected cluster. Retain only up to 65
    // sequence poses, never a reference to its raw point arrays or signed URL.
    let center: PointCloudResult['captureCenter'];
    let primaryPoseSample: PointCloudResult['primaryPoseSample'];
    let diagnosticPoses: PointCloudResult['diagnosticPoses'];
    if (meta.sfmClusterUrl) {
        const key = clusterKey(meta.sfmClusterUrl);
        const index = orderedEntries.findIndex(entry => entry.key === key);
        const primary = allRecs.filter(record => record.sourceCluster === index);
        if (index >= 0) center = captureCenter(primary,meta);
        diagnosticPoses = sampleViewerPoses(primary,index);
        if (currentIdx >= 0 && index >= 0 && primary.length === 1) {
            const {refLla, _rawRec} = primary[0];
            const shots = Object.create(null);
            for (const frame of sequenceImages.slice(Math.max(0,currentIdx-32),currentIdx+33)) {
                const shot = _rawRec?.shots?.[frame.id];
                if (shot) shots[frame.id] = shot;
            }
            if (shots[imageId]) primaryPoseSample = { key, records: [{refLla, _rawRec: {shots}}] };
        }
    }
    return {
        captureCenter: center, captureAltitude: center?.alt,
        ...(diagnosticPoses ? {diagnosticPoses} : {}),
        ...(primaryPoseSample ? { primaryPoseSample } : {}),
        points,
        totalPoints: allRecs.reduce((s, r) => s + r.rawPoints.length, 0),
        wasDownsampled: false,
        referenceLla: allRecs[0].refLla,
        imageId,
        sfmClusterUrl: meta.sfmClusterUrl || finalUrls[0],
        clusterCount: loadedClusters,
        ...(scope === "street" || scope === "area" ? { scope, sourceImageId: imageId,
            reconstructions: [...orderedEntries, ...[...entries.values()].filter(entry => !allClusterUrls.has(entry.key))
                .map(entry => ({ ...entry, status: "deferred" as const, reason: "Cluster count limit reached" }))] } : {}),
        diagnostics: { requestedClusters: finalUrls.length, loadedClusters, failedClusters, cacheHits, uncachedClusters,
            ...(emptyClusters ? { emptyClusters } : {}),
            ...(clusterFailureReasons.size ? { clusterFailureReasons: [...clusterFailureReasons].sort() } : {}),
            discoveryFailures, budgetLimited, rawPoints, retainedPoints: points.length, rejectedByOrigin, croppedPoints, duplicatesRemoved, partial: !!(failedClusters || discoveryFailures || budgetLimited) },
        duplicatesRemoved,
        mapImageLocation: { lon: meta.imageLocation.lon + meta.alignmentShift.lon, lat: meta.imageLocation.lat + meta.alignmentShift.lat },
        computedImageLocation: meta.imageLocation
    };
}
export interface PointCloudFeature { attributes: Record<string, any>; geometry?: any; }
/** Stable ObjectIDs identify the original point; filtered pointIndex remains aligned with viewer picking. */
export function diffPointCloudFeatures(previous: Map<number, PointCloudFeature>, next: PointCloudFeature[]) {
    const logicalId = (feature: PointCloudFeature) => Number.isFinite(feature.attributes.originalIndex) ? feature.attributes.originalIndex + 1 : feature.attributes.ObjectID;
    const ids = new Set(next.map(logicalId));
    const addFeatures: PointCloudFeature[] = [], updateFeatures: PointCloudFeature[] = [], deleteFeatures: PointCloudFeature[] = [];
    for (const [id, feature] of previous) if (!ids.has(id)) deleteFeatures.push({ attributes: { ObjectID: feature.attributes.ObjectID, originalIndex: feature.attributes.originalIndex } });
    for (const feature of next) {
        const old = previous.get(logicalId(feature));
        if (!old) addFeatures.push(feature);
        else {
            // Client-side adds generate ObjectIDs. Preserve their confirmed IDs on updates/deletes.
            const update = { ...feature, attributes: { ...feature.attributes, ObjectID: old.attributes.ObjectID } };
            if (JSON.stringify(old.geometry) !== JSON.stringify(update.geometry) || JSON.stringify(old.attributes) !== JSON.stringify(update.attributes)) updateFeatures.push(update);
        }
    }
    return { addFeatures, updateFeatures, deleteFeatures };
}

export function summarizePointCloud(result: PointCloudResult, visible: number, l10n: Presentation = englishPresentation): string {
    const d = result.diagnostics;
    const reasons = d?.clusterFailureReasons?.map(reason => /^HTTP [1-5]\d{2}$/.test(reason) ? reason : l10n.text(reason));
    if (result.scope === "capture" || result.scope === "nearby") {
        return l10n.text("{value0} reconstructed points · {value1} visible", {
            value0: l10n.number(result.points.length), value1: l10n.number(visible),
        });
    }
    const loaded = l10n.number(d?.loadedClusters ?? result.clusterCount);
    const requested = l10n.number(d?.requestedClusters ?? result.clusterCount);
    const template = d?.emptyClusters
        ? "{value0} of {value1} clusters loaded · {empty} empty · {value2} raw · {value3} retained · {value4} visible{value5}{value6}{value7}"
        : "{value0}/{value1} clusters · {value2} raw · {value3} retained · {value4} visible{value5}{value6}{value7}";
    const summary = l10n.text(template,{value0:String(loaded),value1:String(requested),empty:String(l10n.number(d?.emptyClusters ?? 0)),value2:String(l10n.number((d?.rawPoints ?? result.totalPoints))),value3:String(l10n.number(result.points.length)),value4:String(l10n.number(visible)),value5:String(d?.cacheHits ? l10n.text(" · {count} cached clusters",{count:l10n.number(d.cacheHits)}) : ""),value6:String(d?.uncachedClusters ? l10n.text(" · {count} oversized clusters not cached",{count:l10n.number(d.uncachedClusters)}) : ""),value7:String(d?.partial ? l10n.text(" · Partial: {failed} failed, {search} search failures{budget}",{failed:l10n.number(d.failedClusters),search:l10n.number(d.discoveryFailures),budget:d.budgetLimited ? l10n.text(", data budget reached") : ""}) : d?.emptyClusters ? "" : l10n.text(" · bounded search loaded"))});
    return reasons?.length ? summary + l10n.text(" · Cluster errors: {value0}", { value0: reasons.join(", ") }) : summary;
}

/** Display-only filter. Original indices and stored geometry are never changed. */
export function pointCloudDisplayExpression(count: number, adaptive: boolean, moving: boolean, toolsActive: boolean, groundHeight?: number): string {
    const ground = groundHeight === undefined ? '1=1' : `relativeHeight < ${groundHeight}`;
    if (!adaptive || !moving || toolsActive || count < 5000) return ground;
    if (count > 40000 && count <= 100000) return `(${ground}) AND MOD(originalIndex, 20) < 3`;
    const stride = count <= 15000 ? 2 : count <= 40000 ? 4 : 10;
    return stride > 1 ? `(${ground}) AND MOD(originalIndex, ${stride}) = 0` : ground;
}

export function pointCloudCorridorCount(result: PointCloudResult, lon: number, lat: number, bearing: number, length: number, width: number, stopAfter = Infinity, area?: import('../features/point-cloud/pointCloudGeometry').CloudArea): number {
    const rad = bearing * Math.PI / 180, sin = Math.sin(rad), cos = Math.cos(rad), metresLon = 111320 * Math.cos(lat * Math.PI / 180);
    let count = 0;
    for (const p of result.points) {
        const dx = (p.lon - lon) * metresLon, dy = (p.lat - lat) * 111320;
        if (area?.mode === 'radius') {
            if (dx * dx + dy * dy > (area.radius + 1e-7) ** 2) continue;
        } else if (area?.mode !== 'all') {
            if (width > 0 && Math.abs(dx * cos - dy * sin) > width) continue;
            if (length > 0 && Math.abs(dx * sin + dy * cos) > length) continue;
        }
        if (++count > stopAfter) break;
    }
    return count;
}

/** Binary PLY, local metric ENU; source height datum is deliberately not asserted. */
export async function buildPointCloudPly(points: PointCloudPoint[], nudgeX = 0, nudgeY = 0, nudgeZ = 0, cameraLatitude?: number): Promise<Blob> {
    if (!points.length) throw new Error('No points to export');
    const radians = Math.PI / 180, latitude = cameraLatitude ?? points[0].lat;
    const dLat = nudgeY / 111320, dLon = nudgeX / (111320 * Math.max(1e-8, Math.abs(Math.cos(latitude * radians))));
    const origin = { lon: points[0].lon + dLon, lat: points[0].lat + dLat, alt: points[0].alt + nudgeZ };
    const ecef = (lon: number, lat: number, height: number) => { const phi=lat*radians, lambda=lon*radians, n=6378137/Math.sqrt(1-6.6943799901413165e-3*Math.sin(phi)**2); return [(n+height)*Math.cos(phi)*Math.cos(lambda),(n+height)*Math.cos(phi)*Math.sin(lambda),(n*(1-6.6943799901413165e-3)+height)*Math.sin(phi)]; };
    const base=ecef(origin.lon,origin.lat,origin.alt), phi=origin.lat*radians, lambda=origin.lon*radians;
    const buffer=new ArrayBuffer(points.length*27), data=new DataView(buffer);
    for(let i=0;i<points.length;i++) {
        if(i && i%4096===0) await new Promise<void>(resolve=>setTimeout(resolve,0));
        const p=points[i], xyz=ecef(p.lon+dLon,p.lat+dLat,p.alt+nudgeZ), dx=xyz[0]-base[0],dy=xyz[1]-base[1],dz=xyz[2]-base[2],offset=i*27;
        data.setFloat64(offset,-Math.sin(lambda)*dx+Math.cos(lambda)*dy,true);
        data.setFloat64(offset+8,-Math.sin(phi)*Math.cos(lambda)*dx-Math.sin(phi)*Math.sin(lambda)*dy+Math.cos(phi)*dz,true);
        data.setFloat64(offset+16,Math.cos(phi)*Math.cos(lambda)*dx+Math.cos(phi)*Math.sin(lambda)*dy+Math.sin(phi)*dz,true);
        const colors=[p.r??160,p.g??160,p.b??160],scale=colors.every(c=>c<=1)&&colors.some(c=>c>0)?255:1;
        colors.forEach((c,j)=>data.setUint8(offset+24+j,Math.max(0,Math.min(255,Math.round(c*scale)))));
    }
    const header=`ply\nformat binary_little_endian 1.0\ncomment coordinate_frame local_ENU_meters\ncomment geographic_origin ${origin.lon} ${origin.lat} ${origin.alt}\ncomment horizontal_reference WGS84\ncomment altitude_reference source_SfM_datum_not_verified\ncomment includes_alignment_and_nudge_not_terrain_drape\nelement vertex ${points.length}\nproperty double x\nproperty double y\nproperty double z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nend_header\n`;
    return new Blob([header,buffer],{type:'application/octet-stream'});
}

/** LAS 1.2 / format 2: projected WGS84 UTM, RGB, millimeter quantization.
 * Heights retain the source SfM datum; no vertical CRS is asserted.
 */
export async function buildPointCloudLas(points: PointCloudPoint[], nudgeX = 0, nudgeY = 0, nudgeZ = 0, cameraLatitude?: number): Promise<Blob> {
    if (!points.length || points.length > 0xffffffff) throw new Error('Invalid LAS point count');
    const rad = Math.PI / 180, latitude = cameraLatitude ?? points[0].lat;
    const dLat = nudgeY / 111320, dLon = nudgeX / (111320 * Math.max(1e-8, Math.abs(Math.cos(latitude * rad))));
    const originLon = points[0].lon + dLon, originLat = points[0].lat + dLat;
    let zone = Math.max(1, Math.min(60, Math.floor((originLon + 180) / 6) + 1));
    if (originLat >= 56 && originLat < 64 && originLon >= 3 && originLon < 12) zone = 32;
    if (originLat >= 72 && originLat < 84 && originLon >= 0 && originLon < 42) zone = originLon < 9 ? 31 : originLon < 21 ? 33 : originLon < 33 ? 35 : 37;
    const north = originLat >= 0, epsg = (north ? 32600 : 32700) + zone;
    const project = (p: PointCloudPoint): number[] => {
        const lon = p.lon + dLon, lat = p.lat + dLat, height = p.alt + nudgeZ;
        if (![lon, lat, height].every(Number.isFinite) || lat < -80 || lat >= 84 || lon < -180 || lon > 180) throw new Error('Points outside UTM coverage');
        const phi = lat * rad, delta = (lon - (zone * 6 - 183)) * rad;
        if (Math.abs(delta) > 12 * rad) throw new Error('Cloud spans too many UTM zones');
        const e2 = 6.6943799901413165e-3, ep2 = e2 / (1 - e2), sin = Math.sin(phi), cos = Math.cos(phi), tan = Math.tan(phi);
        const n = 6378137 / Math.sqrt(1 - e2 * sin * sin), t = tan * tan, c = ep2 * cos * cos, a = cos * delta;
        const m = 6378137 * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * phi
            - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * phi)
            + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * phi) - 35 * e2 ** 3 / 3072 * Math.sin(6 * phi));
        return [500000 + 0.9996 * n * (a + (1 - t + c) * a ** 3 / 6 + (5 - 18 * t + t * t + 72 * c - 58 * ep2) * a ** 5 / 120),
            (north ? 0 : 10000000) + 0.9996 * (m + n * tan * (a * a / 2 + (5 - t + 9 * c + 4 * c * c) * a ** 4 / 24 + (61 - 58 * t + t * t + 600 * c - 330 * ep2) * a ** 6 / 720)), height];
    };
    const offsets = project(points[0]).map(Math.floor), scale = 0.001;
    const metadata = new TextEncoder().encode('Source SfM height datum unverified; alignment and nudge included; no terrain drape or vertical CRS.\0');
    const pointOffset = 227 + 54 + 40 + 54 + metadata.length;
    const buffer = new ArrayBuffer(pointOffset + points.length * 26), data = new DataView(buffer);
    const ascii = (offset: number, text: string, length: number) => { for (let i = 0; i < Math.min(text.length, length); i++) data.setUint8(offset + i, text.charCodeAt(i)); };
    ascii(0, 'LASF', 4); data.setUint8(24, 1); data.setUint8(25, 2);
    ascii(26, 'Mapillary Explorer', 32); ascii(58, 'Mapillary Explorer LAS export', 32);
    data.setUint16(94, 227, true); data.setUint32(96, pointOffset, true); data.setUint32(100, 2, true);
    data.setUint8(104, 2); data.setUint16(105, 26, true); data.setUint32(107, points.length, true); data.setUint32(111, points.length, true);
    for (let axis = 0; axis < 3; axis++) { data.setFloat64(131 + axis * 8, scale, true); data.setFloat64(155 + axis * 8, offsets[axis], true); }
    // GeoTIFF key directory VLR, standard LAS CRS encoding for versions 1.0–1.3.
    ascii(229, 'LASF_Projection', 16); data.setUint16(245, 34735, true); data.setUint16(247, 40, true); ascii(249, 'WGS84 UTM horizontal CRS', 32);
    const keys = [1, 1, 0, 4, 1024, 0, 1, 1, 1025, 0, 1, 1, 2048, 0, 1, 4326, 3072, 0, 1, epsg];
    keys.forEach((value, index) => data.setUint16(281 + index * 2, value, true));
    const second = 321; ascii(second + 2, 'Mapillary', 16); data.setUint16(second + 18, 65000, true); data.setUint16(second + 20, metadata.length, true); ascii(second + 22, 'Source height and alignment', 32);
    new Uint8Array(buffer, second + 54, metadata.length).set(metadata);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < points.length; i++) {
        if (i && i % 4096 === 0) await new Promise<void>(resolve => setTimeout(resolve, 0));
        const p = points[i], xyz = project(p), offset = pointOffset + i * 26;
        for (let axis = 0; axis < 3; axis++) {
            const integer = Math.round((xyz[axis] - offsets[axis]) / scale);
            if (integer < -2147483648 || integer > 2147483647) throw new Error('LAS coordinate exceeds millimeter range');
            data.setInt32(offset + axis * 4, integer, true);
            const value = integer * scale + offsets[axis]; min[axis] = Math.min(min[axis], value); max[axis] = Math.max(max[axis], value);
        }
        data.setUint8(offset + 14, 9); // First and only return.
        data.setUint8(offset + 15, 1); // Unclassified reconstructed point, not ground.
        const colors = [p.r ?? 160, p.g ?? 160, p.b ?? 160], factor = colors.every(c => c <= 1) && colors.some(c => c > 0) ? 255 : 1;
        colors.forEach((value, channel) => data.setUint16(offset + 20 + channel * 2, Math.max(0, Math.min(255, Math.round(value * factor))) * 257, true));
    }
    for (let axis = 0; axis < 3; axis++) { data.setFloat64(179 + axis * 16, max[axis], true); data.setFloat64(187 + axis * 16, min[axis], true); }
    return new Blob([buffer], { type: 'application/octet-stream' });
}

type LocalCenter = { forward: number; right: number; z: number };

/** Diagnostic only. Fit unordered centers along the supplied street bearing.
 * Limits below are experimental screening rules, not statistical confidence.
 * Never use the surface to choose inliers. Compare only after fitting.
 */
function inspectCameraCenters(centers: LocalCenter[], surface?: number) {
    const result = {
        estimatedAnchorAltitude: null as number | null, passesPreviewLimits: false, status: "tooFewCenters", confidence: "insufficient", nearby: centers.length,
        corridor: 0, inliers: 0, spanM: 0, bins10m: 0, lateralRmsM: null as number | null,
        consistentPct: null as number | null, pitchDeg: null as number | null,
        surfaceDeg: surface != null && Number.isFinite(surface) ? +surface.toFixed(2) : null,
        differenceDeg: null as number | null, within4deg: null as boolean | null
    };
    const rows = centers.filter(p => Math.abs(p.right) <= 10);
    result.corridor = rows.length;
    if (rows.length < 8) return result;

    function median(values: number[]) {
        values.sort((a,b) => a-b);
        const mid = values.length >> 1;
        return values.length % 2 ? values[mid] : (values[mid-1]+values[mid])/2;
    }
    // The caller supplies at most 128 centers. Short pairs amplify pose noise.
    function fit(points: LocalCenter[]) {
        const grades: number[] = [], lateral: number[] = [];
        for (let i=0; i<points.length; i++) for (let j=i+1; j<points.length; j++) {
            const a = points[i], b = points[j], dx = b.forward-a.forward;
            if (Math.abs(dx) < 10) continue;
            grades.push((b.z-a.z)/dx);
            lateral.push((b.right-a.right)/dx);
        }
        if (grades.length < 12) return;
        const grade = median(grades), drift = median(lateral);
        const base = median(points.map(p => p.z-grade*p.forward));
        const offset = median(points.map(p => p.right-drift*p.forward));
        return { base, grade, drift, offset, grades,
            lateralError: (p: LocalCenter) => p.right-drift*p.forward-offset,
            verticalError: (p: LocalCenter) => p.z-grade*p.forward-base };
    }
    result.status = "shortBaseline";
    const initial = fit(rows);
    if (!initial) return result;
    const used = rows.filter(p => Math.abs(initial.lateralError(p)) <= 2.5 &&
        Math.abs(initial.verticalError(p)) <= 1.5);
    result.inliers = used.length;
    if (used.length < 8 || used.length < .75*rows.length) {
        result.status = "mixedOrScattered";
        return result;
    }
    const xs = used.map(p => p.forward);
    const min = Math.min(...xs), max = Math.max(...xs);
    result.spanM = +(max-min).toFixed(1);
    result.bins10m = new Set(xs.map(x => Math.floor((x-min)/10))).size;
    const model = fit(used);
    if (!model || max-min < 25 || result.bins10m < 3) return result;
    const rms = Math.sqrt(used.reduce((s,p) => s+model.lateralError(p)**2,0)/used.length);
    result.lateralRmsM = +rms.toFixed(2);
    if (Math.abs(model.offset)>5 || Math.abs(model.drift)>.25 || !xs.some(x=>Math.abs(x)<=10)) {
        result.status = "offAxis";
        return result;
    }
    const degrees = (slope: number) => Math.atan(slope)*180/Math.PI;
    const pitch = degrees(model.grade);
    const fraction = model.grades.filter(g => Math.abs(degrees(g)-pitch)<=3).length/model.grades.length;
    result.consistentPct = Math.round(fraction*100);
    if (fraction < .8 || rms > 1.5) {
        result.status = "inconsistent";
        return result;
    }
    result.estimatedAnchorAltitude = model.base;
    result.status = "estimated";
    result.confidence = used.length >= 16 && max-min >= 40 && fraction >= .9 && rms <= 1 ? "strong" : "moderate";
    result.pitchDeg = +pitch.toFixed(2);
    if (surface != null && Number.isFinite(surface)) {
        const difference = Math.abs(pitch-surface);
        result.differenceDeg = +difference.toFixed(2);
        result.within4deg = difference <= 4;
        // Compare unrounded measurements. Display rounding must never unlock a preview.
        result.passesPreviewLimits = result.confidence === "strong" && used.length >= 20 &&
            max-min >= 50 && fraction >= .95 && rms <= 1 && difference <= 1;
    }
    return result;
}

/** Use only exact sequence shot IDs from one cached reconstruction. C = -Rᵀt.
 * Compare local ENU camera centres with their sequence locations, without assuming
 * a vertical datum or treating a missing rotation as the identity. */
export function sourceCameraPath(records: readonly Pick<ParsedReconstruction, "refLla" | "_rawRec">[] | undefined,
  sequence: readonly { id: string | number; lon: number; lat: number }[], imageId: string,
  location: { lon: number; lat: number }, bearing: number, entry?: Pick<PointCloudCatalogEntry, "relation" | "imageId">, surface?: number) {
    const identity = {
        relation: entry?.relation ?? "unknown", sourceIsAnchor: entry?.imageId ? entry.imageId === imageId : null,
        sourceShot: null as boolean | null, shots: 0, numeric: 0, decorated: 0, other: 0,
        sequenceExact: 0, sequenceTokenCandidates: 0, anchorTokenCandidates: 0,
        posesChecked: 0, posesUsable: 0, near60m: 0, forwardSpanM: null as number | null
    };
    // Bounded to the same 65-frame window. Never expose IDs, URLs or coordinates.
    const diagnostics = { centerFit: null as ReturnType<typeof inspectCameraCenters> | null, identity, records: records?.length ?? 0, frames: sequence.length,
        anchorInSequence: false, anchorShot: false, anchorAccepted: false,
        checked: 0, shotMatches: 0, invalidPose: 0, invalidCoordinates: 0,
        beyondCamera60m: 0, beyondMap80m: 0, pairs: 0, spanMeters: 0, status: "missingRecords" };
    const output = { matched: 0, pitch: undefined as number | undefined, consistent: false, diagnostics };
    const stop = (status: string) => { diagnostics.status = status; return output; };
    const anchor = sequence.findIndex(p => String(p.id) === imageId);
    diagnostics.anchorInSequence = anchor >= 0;
    if (!records?.length) return output;
    if (records.length !== 1) return stop("multipleRecords");

    const rec = records[0], shots = rec._rawRec?.shots;
    if (!shots) return stop("missingShots");
    diagnostics.anchorShot = !!shots[imageId];
    identity.sourceShot = entry?.imageId ? !!shots[entry.imageId] : null;
    // Compare the complete supplied sequence. Numeric tokens are evidence only.
    const ids = new Set(sequence.map(frame => String(frame.id)));
    const candidates = new Set<string>();
    const sample: string[] = [];
    for (const key in shots) {
        if (!Object.prototype.hasOwnProperty.call(shots, key)) continue;
        identity.shots++;
        if (sample.length < 128) sample.push(key);
        if (ids.has(key)) identity.sequenceExact++;
        if (/^\d+$/.test(key)) identity.numeric++;
        else {
            const tokens = key.match(/\d{6,}/g);
            if (!tokens) { identity.other++; continue; }
            identity.decorated++;
            if (tokens.includes(imageId)) identity.anchorTokenCandidates++;
            for (const token of tokens) if (ids.has(token) && !shots[token]) candidates.add(token);
        }
    }
    identity.sequenceTokenCandidates = candidates.size;
    if (!identity.shots) return stop("emptyShots");
    const centers: LocalCenter[] = [];
    if (!rec.refLla || ![rec.refLla.latitude, rec.refLla.longitude, location?.lon, location?.lat, bearing].every(Number.isFinite))
        return stop("invalidReference");
    const angle = bearing*Math.PI/180, sin = Math.sin(angle), cos = Math.cos(angle);
    const scale = 111320*Math.cos(location.lat*Math.PI/180);
    const path: { forward: number; right: number; z: number; mapForward: number }[] = [];
    // Unordered centers can establish local coverage, never direction or road grade.
    let low = Infinity, high = -Infinity;
    for (const key of sample) {
        identity.posesChecked++;
        const shot = shots[key];
        if (![shot?.rotation, shot?.translation].every(v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite))) continue;
        const pose = extractCameraPose(rec._rawRec, key);
        if (!pose) continue;
        const [x,y,z] = pose.origin;
        const center = enuToWgs84({x,y,z},rec.refLla);
        const east = (center.lon-location.lon)*scale, north = (center.lat-location.lat)*111320;
        if (![east,north,center.alt].every(Number.isFinite)) continue;
        identity.posesUsable++;
        if (Math.hypot(east,north) > 60) continue;
        identity.near60m++;
        const forward = east*sin+north*cos;
        centers.push({forward, right:east*cos-north*sin, z:center.alt});
        low = Math.min(low,forward);
        high = Math.max(high,forward);
    }
    if (identity.near60m > 1) identity.forwardSpanM = Math.round((high-low)*10)/10;
    diagnostics.centerFit = inspectCameraCenters(centers, surface);
    if (anchor < 0) return stop("missingSequenceAnchor");
    let hasAnchor = false;
    const seen = new Set<string>();
    for (let i=Math.max(0,anchor-32); i<=Math.min(sequence.length-1,anchor+32); i++) {
        const point = sequence[i], id = String(point.id), shot = shots?.[id];
        if (seen.has(id)) continue;
        diagnostics.checked++;
        if (!shot) continue;
        diagnostics.shotMatches++;
        if (![shot.rotation,shot.translation].every(v =>
            Array.isArray(v) && v.length === 3 && v.every(Number.isFinite))) { diagnostics.invalidPose++; continue; }
        seen.add(id);
        const pose = extractCameraPose(rec._rawRec,id);
        if (!pose) { diagnostics.invalidPose++; continue; }
        const [x,y,z] = pose.origin;
        const camera = enuToWgs84({x,y,z},rec.refLla);
        const east = (camera.lon-location.lon)*scale, north = (camera.lat-location.lat)*111320;
        if (![east,north,camera.alt,point.lon,point.lat].every(Number.isFinite)) { diagnostics.invalidCoordinates++; continue; }
        if (Math.hypot(east,north) > 60) { diagnostics.beyondCamera60m++; continue; }
        if (Math.hypot((point.lon-location.lon)*scale,(point.lat-location.lat)*111320) > 80) { diagnostics.beyondMap80m++; continue; }
        if (i === anchor) hasAnchor = true;
        path.push({forward:east*sin+north*cos, right:east*cos-north*sin, z:camera.alt,
          mapForward:(point.lon-location.lon)*scale*sin+(point.lat-location.lat)*111320*cos});
    }
    output.matched = path.length;
    diagnostics.anchorAccepted = hasAnchor;
    if (!diagnostics.shotMatches) return stop("noMatchingIds");
    if (!hasAnchor) return stop(diagnostics.anchorShot ? "anchorRejected" : "missingAnchorShot");
    if (path.length < 5) return stop("tooFewPoses");
    const slopes: number[] = [];
    let span = 0;
    for (let i=0;i<path.length;i++) for (let j=i+1;j<path.length;j++) {
        const a=path[i], b=path[j], forward=b.forward-a.forward;
        const ratio = (b.mapForward-a.mapForward)/forward;
        if (ratio < .5 || ratio > 2) continue;
        if (Math.abs(forward)<5 || Math.abs(b.right-a.right)>.35*Math.abs(forward)) continue;
        span=Math.max(span,Math.abs(forward));
        slopes.push(Math.atan((b.z-a.z)/forward)*180/Math.PI);
    }
    diagnostics.pairs = slopes.length;
    diagnostics.spanMeters = Math.round(span * 100) / 100;
    if (span<15 || slopes.length<6) return stop("insufficientBaseline");
    slopes.sort((a,b)=>a-b);
    const pitch=slopes[Math.floor(slopes.length/2)];
    output.pitch=pitch;
    output.consistent=slopes.filter(a=>Math.abs(a-pitch)<=3).length >= slopes.length*.8;
    diagnostics.status = output.consistent ? "consistent" : "inconsistent";
    return output;
}
