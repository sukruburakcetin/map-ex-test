import { distanceMeters } from '../../utils/geoUtils';
import { pointCloudCandidates } from '../../utils/pointCloudUtils';
import type { PointCloudPoint, PointCloudResult } from '../../utils/pointCloudUtils';

/** Omitted on legacy state, which keeps independent Street limits. */
export interface CloudArea {
  mode: 'radius' | 'street' | 'all';
  radius: number;
  guides: boolean;
}

/** Horizontal metres before calibration. Allow sub-micrometre coordinate roundoff. */
function insideArea(dx: number, dy: number, sin: number, cos: number, length: number, width: number, area?: CloudArea) {
  if (area?.mode === 'all') return true;
  if (area?.mode === 'radius') return dx * dx + dy * dy <= (area.radius + 1e-7) ** 2;
  return (!(width > 0) || Math.abs(dx * cos - dy * sin) <= width) &&
    (!(length > 0) || Math.abs(dx * sin + dy * cos) <= length);
}

/** Bearing clockwise from north, in shifted WGS84 coordinates. */
export interface PointCloudCorridorBasis { sinB: number; cosB: number; }
/** Precompute street axes once per operation; no per-point basis objects are created. */
export function pointCloudCorridorBasis(bearingDegrees: number): PointCloudCorridorBasis {
  const rad = (bearingDegrees * Math.PI) / 180;
  return { sinB: Math.sin(rad), cosB: Math.cos(rad) };
}

/** Maximum geographic radius in meters, rounded up to 10 m and capped for the UI.
 * This is radial extent, not the along-street crop length. Empty input retains zero.
 */
export function pointCloudLengthExtent(points: readonly PointCloudPoint[], cameraLon: number, cameraLat: number, limitMeters: number): number {
  const extent = points.reduce((max, pt) => {
    const d = distanceMeters(pt.lat, pt.lon, cameraLat, cameraLon);
    return d > max ? d : max;
  }, 0);
  return Math.min(Math.ceil(extent / 10) * 10, limitMeters);
}

/** Maximum absolute cross-street offset in meters, rounded/capped like the existing UI.
 * Uses the existing local 111320 m/degree approximation, without applying calibration.
 */
export function pointCloudWidthExtent(points: readonly PointCloudPoint[], cameraLon: number, cameraLat: number, basis: PointCloudCorridorBasis, limitMeters: number): number {
  const { sinB, cosB } = basis;
  const extent = points.reduce((max, pt) => {
    const dy = (pt.lat - cameraLat) * 111320;
    const dx = (pt.lon - cameraLon) * 111320 * Math.cos((cameraLat * Math.PI) / 180);
    const right = Math.abs(dx * cosB - dy * sinB);
    return right > max ? right : max;
  }, 0);
  return Math.min(Math.ceil(extent / 10) * 10, limitMeters);
}

/** Existing fifth-percentile floor in source altitude units (meters, datum unverified).
 * Use points strictly within 5 m only when there are more than 50; otherwise use all.
 * Only the temporary altitude array is sorted. Empty input retains the legacy undefined
 * array-index result; this extraction does not invent a new floor fallback.
 */
export function estimatePointCloudFloor(points: readonly PointCloudPoint[], cameraLon: number, cameraLat: number): number {
  const nearbyPoints = points.filter(p => distanceMeters(cameraLat, cameraLon, p.lat, p.lon) < 5.0);
  const floorSamplePoints = nearbyPoints.length > 50 ? nearbyPoints : points;
  const sampledAlts = floorSamplePoints.map(p => p.alt).sort((a, b) => a - b);
  return sampledAlts[Math.floor(sampledAlts.length * 0.05)];
}

/** Borrow points into a new viewer array without changing their objects or source order.
 * Length and half-width are meters on each side of the camera; nonpositive values
 * disable that axis. Boundaries are inclusive. Calibration is applied after cropping
 * by each renderer, so nudging cannot move points across this crop.
 */
export function filterPointCloudCorridor<P extends { lon: number; lat: number }>(points: readonly P[], cameraLon: number, cameraLat: number, basis: PointCloudCorridorBasis, length: number, halfWidth: number, area?: CloudArea): P[] {
  const { sinB, cosB } = basis;
  return points.filter(p => {
    const dy = (p.lat - cameraLat) * 111320;
    const dx = (p.lon - cameraLon) * 111320 * Math.cos((cameraLat * Math.PI) / 180);
    return insideArea(dx, dy, sinB, cosB, length, halfWidth, area);
  });
}

export interface PointCloudMapGeometryInput {
  includeRole?: boolean;
  cameraLon: number;
  cameraLat: number;
  basis: PointCloudCorridorBasis;
  /** Meter limits on either side; zero disables the corresponding axis. */
  length: number;
  halfWidth: number;
  area?: CloudArea;
  /** Source-altitude floor in meters; map z is relative to this value. */
  baseAltitude: number;
  /** East/north/up calibration in meters; crop membership uses pre-nudge positions. */
  nudgeX: number;
  nudgeY: number;
  nudgeZ: number;
}
export interface PreparedPointCloudFeature {
  geometry: { type: 'point'; longitude: number; latitude: number; z: number; spatialReference: { wkid: 4326 } };
  attributes: {
    cloudRole?: string; cloudSource?: number | null; ObjectID: number; pointIndex: number; originalIndex: number; colorCode: string;
    relativeHeight: number; absoluteAltitude: number; distanceFromCamera: number;
  };
}

/** Prepare plain feature properties, without constructing or editing SDK resources.
 * Candidate enumeration keeps its existing cached envelope and ascending source order;
 * the exact oriented crop follows it. Logical ObjectIDs are originalIndex + 1, while
 * pointIndex is the filtered viewer index. The map owner resolves actual SDK ObjectIDs.
 * Raw SfM degrees determine camera distance; shifted degrees determine map placement.
 * Height rounding, RGB normalization/quantization and color insertion order are retained.
 */
export function preparePointCloudMapGeometry(result: PointCloudResult, input: PointCloudMapGeometryInput): { features: PreparedPointCloudFeature[]; colors: string[] } {
  const { cameraLon, cameraLat, basis: { sinB, cosB }, length: cropLength, halfWidth, baseAltitude, nudgeX, nudgeY, nudgeZ } = input;
  const nudgeLat = nudgeY / 111320;
  const nudgeLon = nudgeX / (111320 * Math.cos((cameraLat * Math.PI) / 180));
  const uniqueColors = new Set<string>();
  const quantize = (val: number) => {
    const q = Math.round(val / 16) * 16;
    return q > 255 ? 255 : q;
  };
  const toHex = (c: number) => c.toString(16).padStart(2, '0');
  const features: PreparedPointCloudFeature[] = [];
  let filteredIndex = 0;
  const area = input.area;
  const envelope = area?.mode === 'radius' ? area.radius : area?.mode === 'all' ? 0 : undefined;
  pointCloudCandidates(result, cameraLon, cameraLat, envelope ?? cropLength, envelope ?? halfWidth).forEach(origIndex => {
    const p = result.points[origIndex];
    const distFromCamera = distanceMeters(result.computedImageLocation.lat, result.computedImageLocation.lon, p.rawLat, p.rawLon);
    const dy = (p.lat - cameraLat) * 111320;
    const dx = (p.lon - cameraLon) * 111320 * Math.cos((cameraLat * Math.PI) / 180);
    if (!insideArea(dx, dy, sinB, cosB, cropLength, halfWidth, area)) return;
    const relativeZ = p.alt - baseAltitude;
    const finalZ = relativeZ + nudgeZ;
    let pr = p.r ?? 160, pg = p.g ?? 160, pb = p.b ?? 160;
    if (pr <= 1 && pg <= 1 && pb <= 1 && (pr > 0 || pg > 0 || pb > 0)) {
      pr = Math.round(pr * 255);
      pg = Math.round(pg * 255);
      pb = Math.round(pb * 255);
    }
    const hexColor = `#${toHex(quantize(pr))}${toHex(quantize(pg))}${toHex(quantize(pb))}`;
    uniqueColors.add(hexColor);
    features.push({
      geometry: { type: 'point', longitude: p.lon + nudgeLon, latitude: p.lat + nudgeLat, z: finalZ, spatialReference: { wkid: 4326 } },
      attributes: {
        ...(input.includeRole ? {
          cloudRole: result.reconstructions?.[p.sourceCluster ?? -1]?.relation ?? 'nearby',
          cloudSource: p.sourceCluster != null && p.sourceCluster >= 0 ? p.sourceCluster + 1 : null
        } : {}),
        ObjectID: origIndex + 1, pointIndex: filteredIndex, originalIndex: origIndex, colorCode: hexColor,
        relativeHeight: parseFloat(finalZ.toFixed(2)), absoluteAltitude: parseFloat(p.alt.toFixed(2)), distanceFromCamera: parseFloat(distFromCamera.toFixed(2)),
      },
    });
    filteredIndex++;
  });
  return { features, colors: Array.from(uniqueColors) };
}

export type PhotoComparison = NonNullable<ReturnType<import('./PointCloudViewerRenderer').PointCloudViewerRenderer['inspectProjection']>['comparison']>;
// One deterministic neighbourhood per retained cloud. Display cropping, source
// density elsewhere and viewer movement must not change the camera fit.
const photoSamples = new WeakMap<readonly PointCloudPoint[], {key:string; points:PointCloudPoint[]}>();
export function photoAnchorSample(points:readonly PointCloudPoint[], source:number, lon:number, lat:number, bearing:number) {
  const key = [source,lon,lat,bearing].join('/');
  const cached = photoSamples.get(points);
  if (cached?.key === key) return cached.points;
  const {sinB,cosB} = pointCloudCorridorBasis(bearing);
  const scale = 111320*Math.cos(lat*Math.PI/180);
  const sample:PointCloudPoint[] = [];
  let count=0, seed=12345;
  for (const p of points) {
    if (p.sourceCluster !== source || !Number.isFinite(p.alt)) continue;
    const east = (p.lon-lon)*scale, north = (p.lat-lat)*111320;
    if (!(Math.abs(east*sinB+north*cosB)<=40 && Math.abs(east*cosB-north*sinB)<=20)) continue;
    // Reservoir sampling caps memory even for a dense single reconstruction.
    const slot = ++count <= 2048 ? count-1 :
      Math.floor(((seed = (Math.imul(seed,1664525)+1013904223) >>> 0)/4294967296)*count);
    if (slot < 2048) sample[slot] = p;
  }
  photoSamples.set(points,{key,points:sample});
  return sample;
}

export interface SourceOrientation {
  photoCheck?: {match?:"id"|"position"; horizontal?:number; peerSupport?: [number,number]; samples:number; clearance?:number; pitch?:number; strong:boolean; activeShift?:number};
  range: number;
  cells: number;
  support: number;
  source?: number[];
  scene?: number[];
  matchedSource?: number[];
  terrainCells?: number;
  camera?: { matched: number; pitch?: number; consistent: boolean };
  diagnostics?: {
    surfaceDeg?: number;
    viewer?: ReturnType<import('./PointCloudViewerRenderer').PointCloudViewerRenderer['inspectProjection']>;
    retainedCameraFit?: ReturnType<typeof import('../../utils/pointCloudUtils').sourceCameraPath>['diagnostics']['centerFit'];
    retainedPoses?: number;
    poseSource: string;
    sequenceSource: string;
    camera: ReturnType<typeof import('../../utils/pointCloudUtils').sourceCameraPath>['diagnostics'];
    terrain: Record<string, number>;
    groundInfo: Record<string, string | number | boolean | null>;
  };
  photoVisibility?: { hidden: boolean; difference?: number; toggle: () => boolean | undefined };
  photoPreview?: { cameraPath?:boolean; shift: number; active?: boolean; comparison?: PhotoComparison; restore?: () => void; start: (onCompare?: (result: PhotoComparison) => void) => (() => void) | undefined };
  eligiblePitch?: number;
}

/** Diagnostic only. Sample the lower envelope of occupied cells, never adjust geometry.
 * Report forward/right grades as angles. A coherent plane can also be a roof or wall.
 */
export function inspectSourceOrientation(points: readonly PointCloudPoint[], source: number,
  lon: number, lat: number, bearing: number, terrain: (lon: number, lat: number) => number | undefined
): SourceOrientation | undefined {
  const { sinB, cosB } = pointCloudCorridorBasis(bearing);
  const eastScale = 111320 * Math.cos(lat * Math.PI / 180);
  type Sample = { x: number; y: number; z: number; lon: number; lat: number };
  const sample: Sample[] = [];
  let count = 0, low = Infinity, high = -Infinity, seed = 12345;
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  for (const p of points) {
    if (p.sourceCluster !== source || !Number.isFinite(p.alt) || !Number.isFinite(p.lon) || !Number.isFinite(p.lat)) continue;
    low = Math.min(low, p.alt); high = Math.max(high, p.alt);
    const index = ++count <= 2048 ? count - 1 : Math.floor(random() * count);
    if (index >= 2048) continue;
    const east = (p.lon - lon) * eastScale, north = (p.lat - lat) * 111320;
    sample[index] = { x: east * sinB + north * cosB, y: east * cosB - north * sinB, z: p.alt, lon: p.lon, lat: p.lat };
  }
  if (!count) return;
  const bins = new Map<number, Sample[]>();
  const xs = sample.map(p => p.x), ys = sample.map(p => p.y);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  const dx = Math.max(1, (Math.max(...xs) - x0) / 12), dy = Math.max(1, (Math.max(...ys) - y0) / 8);
  for (const p of sample) {
    const cell = Math.min(11, Math.floor((p.x - x0) / dx)) * 8 + Math.min(7, Math.floor((p.y - y0) / dy));
    if (!bins.has(cell)) bins.set(cell, []);
    bins.get(cell)!.push(p);
  }
  const cells = Array.from(bins.values(), bin => bin.sort((a,b) => a.z - b.z)[Math.floor(bin.length * .15)]);
  const report: SourceOrientation = { range: high - low, cells: cells.length, support: 0 };
  if (cells.length < 10 || count < 30) return report;
  // Bounded deterministic plane consensus with a 0.75 m vertical tolerance.
  const pick = () => cells[Math.floor(random() * cells.length)];
  let best: Sample[] = [];
  for (let trial = 0; trial < 128; trial++) {
    const a = pick(), b = pick(), c = pick();
    const u = b.x-a.x, v = b.y-a.y, w = c.x-a.x, t = c.y-a.y;
    const det = u*t-v*w;
    if (Math.abs(det) < 2) continue;
    const m = ((b.z-a.z)*t-(c.z-a.z)*v)/det, n = ((c.z-a.z)*u-(b.z-a.z)*w)/det;
    const group = cells.filter(p => Math.abs(p.z-a.z-m*(p.x-a.x)-n*(p.y-a.y)) <= .75);
    if (group.length > best.length) best = group;
  }
  report.support = best.length;
  if (best.length < 8 || best.length < cells.length * .55) return report;
  function angles(z: number[], subset = best) {
    const meanX = subset.reduce((s,p) => s+p.x,0)/subset.length;
    const meanY = subset.reduce((s,p) => s+p.y,0)/subset.length;
    let xx=0, xy=0, yy=0, xz=0, yz=0;
    subset.forEach((p,i) => {
      const x = p.x-meanX, y = p.y-meanY;
      xx+=x*x; xy+=x*y; yy+=y*y; xz+=x*z[i]; yz+=y*z[i];
    });
    const d = xx*yy-xy*xy;
    // Reject narrow or collinear support with inadequate cross-axis spread.
    if (d <= subset.length * (xx + yy)) return;
    return [(xz*yy-yz*xy)/d, (yz*xx-xz*xy)/d].map(s => Math.atan(s)*180/Math.PI);
  }
  report.source = angles(best.map(p => p.z));
  if (!report.source) return report;
  // Compare identical, spatially distributed cells when terrain coverage is partial.
  const covered: Sample[] = [], combined: number[] = [];
  for (const p of best) {
    const ground = terrain(p.lon,p.lat);
    if (ground === undefined || !Number.isFinite(ground)) continue;
    covered.push(p);
    combined.push(p.z + ground);
  }
  report.terrainCells = covered.length;
  if (covered.length >= 8 && covered.length >= best.length * .6) {
    report.scene = angles(combined, covered);
    if (report.scene) report.matchedSource = angles(covered.map(p=>p.z), covered);
  }
  return report;
}

/** Only offer a reversible hypothesis when the camera path corroborates a steep surface.
 * Neither estimate independently proves that the actual road is level. */
export function supportedPitch(report: SourceOrientation): number | undefined {
  const pitch = report.source?.[0], path = report.camera;
  if (!path || pitch === undefined || !Number.isFinite(pitch) ||
      !(report.cells >= report.support && report.support >= 16) ||
      Math.abs(pitch)<10 || Math.abs(pitch)>55) return;
  if (path.consistent && path.pitch !== undefined && report.support >= .75*report.cells &&
      Math.abs(path.pitch-pitch)<=4) return pitch;

  // Only fill an ID gap. A conflicting matched trajectory always blocks fallback.
  const d = report.diagnostics?.camera;
  const fit = d?.centerFit;
  if (d?.status === "noMatchingIds" && d.shotMatches === 0 && path.matched === 0 &&
      path.pitch === undefined && d.identity.relation === "capture" && d.identity.sourceIsAnchor &&
      report.support >= .8*report.cells && fit?.status === "estimated" &&
      fit.passesPreviewLimits && fit.surfaceDeg === +pitch.toFixed(2)) return pitch;
}

/** Rigid rotation in the local forward/up plane. Right coordinate is unchanged.
 * The pivot is the original low-height plane at the calibrated camera position. */
export function pitchTransform(lon: number, lat: number, pivot: number, bearing: number, pitch: number) {
  const { sinB, cosB } = pointCloudCorridorBasis(bearing);
  const scale = 111320*Math.cos(lat*Math.PI/180);
  const angle = pitch*Math.PI/180, c=Math.cos(angle), s=Math.sin(angle);
  return (point: { longitude: number; latitude: number; z: number }) => {
    const x = (point.longitude-lon)*scale, y=(point.latitude-lat)*111320;
    const f=x*sinB+y*cosB, up=point.z-pivot;
    const delta = f*(c-1)+up*s;
    const longitude=point.longitude+delta*sinB/scale, latitude=point.latitude+delta*cosB/111320;
    const z=pivot+up*c-f*s;
    if (![longitude,latitude,z].every(Number.isFinite)) throw new Error('Invalid local rotation');
    return {...point,longitude,latitude,z};
  };
}

// One surface per reconstruction, shared by photo, scene and inspector. Cropping
// and display nudges must never change the reference under an existing point.
type GroundCell = {i:number;j:number;x:number;y:number;z:number;count:number;connected:boolean};
type GroundPlane = {x:number;y:number;z:number;a:number;b:number};
const groundModels = new WeakMap<PointCloudResult,(point:PointCloudPoint)=>number | undefined>();

export function localGroundModel(result:PointCloudResult, base:number) {
  const existing=groundModels.get(result);
  if (existing) return existing;
  const origin=result.computedImageLocation;
  const scale=111320*Math.cos(origin.lat*Math.PI/180);
  const cells=new Map<number,GroundCell>();
  const key=(i:number,j:number)=>i*65536+j;
  // Bound work and memory even for large regional reconstructions. The low
  // envelope is only a candidate. Isolated lows cannot establish a surface.
  for (const p of result.points) {
    const x=(p.rawLon-origin.lon)*scale,y=(p.rawLat-origin.lat)*111320;
    if (!(Math.abs(x)<=300 && Math.abs(y)<=300 && Number.isFinite(p.alt))) continue;
    const i=Math.round(x/3),j=Math.round(y/3),k=key(i,j);
    const c=cells.get(k);
    if (!c) cells.set(k,{i,j,x,y,z:p.alt,count:1,connected:false});
    else {
      c.count++;
      if (p.alt<c.z) { c.x=x; c.y=y; c.z=p.alt; }
    }
  }
  const queue:GroundCell[]=[];
  const connect=(c:GroundCell)=>{c.connected=true;queue.push(c);};
  for (const c of cells.values()) {
    if (c.count>=2 && Math.hypot(c.x,c.y)<=10 && Math.abs(c.z-base)<=1.2) connect(c);
  }
  // Reject disconnected roofs, canopy and sharp steps before fitting.
  for (let n=0;n<queue.length;n++) {
    const c=queue[n];
    for (let i=c.i-1;i<=c.i+1;i++) for (let j=c.j-1;j<=c.j+1;j++) {
      const q=cells.get(key(i,j));
      if (q && !q.connected && Math.abs(q.z-c.z)<=.16+.24*Math.hypot(q.x-c.x,q.y-c.y)) connect(q);
    }
  }
  function fit(rows:GroundCell[]):GroundPlane|undefined {
    if (rows.length<6) return;
    let x=0,y=0,z=0;
    for (const r of rows) {x+=r.x;y+=r.y;z+=r.z;}
    x/=rows.length;y/=rows.length;z/=rows.length;
    let xx=0,yy=0,xy=0,xz=0,yz=0;
    for (const r of rows) {
      const u=r.x-x,v=r.y-y,w=r.z-z;
      xx+=u*u;yy+=v*v;xy+=u*v;xz+=u*w;yz+=v*w;
    }
    const det=xx*yy-xy*xy;
    if (det<rows.length*(xx+yy) || det<=0) return;
    const a=(xz*yy-yz*xy)/det,b=(yz*xx-xz*xy)/det;
    if (Math.hypot(a,b)>.25) return;
    return {x,y,z,a,b};
  }
  const at=(p:GroundPlane,x:number,y:number)=>p.z+p.a*(x-p.x)+p.b*(y-p.y);
  function surface(i:number,j:number) {
    const rows:GroundCell[]=[];
    for (let u=i-2;u<=i+2;u++) for (let v=j-2;v<=j+2;v++) {
      const c=cells.get(key(u,v));
      if (c?.connected) rows.push(c);
    }
    const plane=fit(rows);
    if (!plane) return;
    const support=rows.filter(r=>Math.abs(at(plane,r.x,r.y)-r.z)<=.25);
    if (support.length<.7*rows.length || !support.some(r=>Math.hypot(r.x-i*3,r.y-j*3)<=4)) return;
    const refined=fit(support);
    if (refined && Math.hypot(refined.x-i*3,refined.y-j*3)<=4) return refined;
  }
  const planes=new Map<number,GroundPlane|undefined>();
  const height=(p:PointCloudPoint)=>{
    const x=(p.rawLon-origin.lon)*scale,y=(p.rawLat-origin.lat)*111320;
    if (!(Math.abs(x)<=300 && Math.abs(y)<=300 && Number.isFinite(p.alt))) return;
    const i=Math.round(x/3),j=Math.round(y/3),k=key(i,j);
    if (!planes.has(k)) planes.set(k,surface(i,j));
    const plane=planes.get(k);
    if (plane) return Math.round((p.alt-at(plane,x,y))*100)/100 || 0;
  };
  groundModels.set(result,height);
  return height;
}

export function localGroundColor(h:number|undefined):number[] {
  if (h==null) return [145,151,162];
  const byte=(v:number)=>Math.round(255*Math.max(0,Math.min(1,v)));
  return [byte((h-2.5)/4.5),byte(Math.min((h+.5)*2,(15-h)/8)),byte(1-h/2.5)];
}
