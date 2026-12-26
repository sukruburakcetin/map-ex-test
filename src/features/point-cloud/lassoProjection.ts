import type { PointCloudPoint } from '../../utils/pointCloudUtils';
import type { PointCloudProjection } from './PointCloudViewerRenderer';

/** SVG lasso vertices use canvas CSS pixels, not device pixels. */
export type LassoVertex = [number, number];
export interface LassoProjectedPoint { sourceCluster?: number; rawLon: number; rawLat: number; alt: number; }
export type LassoDepthRange = readonly [near: number, far: number];
export interface LassoDepthSummary {
  bounds: LassoDepthRange;
  range: LassoDepthRange;
  bins: number[];
  count: number;
  total: number;
}

export type LassoToEnu = (lon: number, lat: number, altitude: number, referenceLon: number, referenceLat: number, referenceAltitude: number) => number[];

/** Return indices in the filtered viewer array without mutating points, polygon or matrices.
 * Raw WGS84 degrees/source altitude become ENU using the last rendered reference.
 * The existing matrix/ray-casting math, behind-camera test and 1.2 NDC padding are
 * preserved. Map IDs must be resolved separately through confirmed map-owner mappings.
 */
export function selectLassoIndices(points: readonly LassoProjectedPoint[], lassoPolygon: LassoVertex[], projection: PointCloudProjection, width: number, height: number, toEnu: LassoToEnu, onDepth?: (index: number, metres: number, x: number, y: number) => void): number[] {
    const viewMat = projection.viewMatrix;
    const projMat = projection.projectionMatrix;
    const ref = projection.reference;
    const selectedIndices: number[] = [];

    // Manual 4x4 Matrix by 4x1 Vector multiplication (Required for WebGL coordinate projection)
    const transform = (m: Float32Array, v: number[]) => {
      return [
        m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12] * v[3],
        m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13] * v[3],
        m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14] * v[3],
        m[3] * v[0] + m[7] * v[1] + m[11] * v[2] + m[15] * v[3],
      ];
    };

    // Ray-casting algorithm for Point in Polygon check
    const pointInPolygon = (point: number[], vs: [number, number][]) => {
      let x = point[0],
        y = point[1];
      let inside = false;
      for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
        let xi = vs[i][0],
          yi = vs[i][1];
        let xj = vs[j][0],
          yj = vs[j][1];
        let intersect = yi > y != yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
        if (intersect) inside = !inside;
      }
      return inside;
    };

    // Mathematically project all 3D map points back onto the 2D Screen
    points.forEach((p, idx) => {
      if (projection.heightMask?.(p.alt)) return;
      if (projection.excluded?.has(p.sourceCluster ?? -1)) return;
      if (projection.focus && !projection.focus.has(p as PointCloudPoint)) return;
      if (projection.photoSource !== undefined && p.sourceCluster !== projection.photoSource) return;
      // 1. Convert WGS84 to local ENU (East-North-Up) relative to the camera
      const enuCoords = toEnu(p.rawLon, p.rawLat, p.alt, ref.lng, ref.lat, ref.alt);
      if (projection.offset) enuCoords[2] += projection.offset.shift;
      // 2. Project into camera view space
      const vView = transform(viewMat, [enuCoords[0], enuCoords[1], enuCoords[2], 1.0]);
      // 3. Project into clip space
      const vClip = transform(projMat, vView);

      // If W (vClip[3]) is negative, the point is physically behind the camera's FOV
      if (vClip[3] <= 0) return; // Point is behind camera

      // 4. Perspective Divide to get Normalized Device Coordinates (NDC: -1.0 to 1.0)
      const ndcX = vClip[0] / vClip[3];
      const ndcY = vClip[1] / vClip[3];

      // Reject points way off screen (slight padding allowed for edge-drawing)
      if (ndcX < -1.2 || ndcX > 1.2 || ndcY < -1.2 || ndcY > 1.2) return;

      // 5. Convert NDC to actual screen pixels
      const screenX = ((ndcX + 1) * width) / 2;
      const screenY = ((1 - ndcY) * height) / 2;

      // 6. Test if screen pixel is inside the user's drawn shape
      if (pointInPolygon([screenX, screenY], lassoPolygon)) {
        selectedIndices.push(idx);
        if (onDepth) onDepth(idx, Math.hypot(vView[0], vView[1], vView[2]), screenX, screenY);
      }
    });

    return selectedIndices;
}

export interface LassoDepthCandidate {
  index: number;
  distance: number;
  x: number;
  y: number;
}

export function suggestLassoDepthRange(candidates: readonly LassoDepthCandidate[], polygon: readonly LassoVertex[], bounds: LassoDepthRange): LassoDepthRange | undefined {
  if (candidates.length < 4 || !polygon.length || bounds[0] === bounds[1]) return;
  const xs = polygon.map(point => point[0]);
  const ys = polygon.map(point => point[1]);
  const left = Math.min(...xs), right = Math.max(...xs);
  const top = Math.min(...ys), bottom = Math.max(...ys);
  const ordered = [...candidates].sort((a, b) => a.distance - b.distance);
  const groups: { near: number; far: number; count: number; weight: number }[] = [];
  for (const point of ordered) {
    let group = groups[groups.length - 1];
    if (!group || point.distance - group.far > 0.6) {
      group = { near: point.distance, far: point.distance, count: 0, weight: 0 };
      groups.push(group);
    }
    const x = (point.x - (left + right) / 2) / Math.max(1, (right - left) / 2);
    const y = (point.y - (top + bottom) / 2) / Math.max(1, (bottom - top) / 2);
    group.far = point.distance;
    group.count++;
    group.weight += 1 / (1 + 4 * (x * x + y * y));
  }
  const score = (group: typeof groups[number]) =>
    (group.weight / group.count) * Math.log2(1 + group.count) / Math.sqrt(1 + (group.near - bounds[0]) / 3);
  const minimumSupport = Math.max(3, Math.ceil(candidates.length * 0.02));
  const maximumWidth = (bounds[1] - bounds[0]) * 0.65;
  const best = groups
    .filter(group => group.count >= minimumSupport && group.count <= candidates.length * 0.8
      && group.far - group.near + 0.2 <= maximumWidth)
    .sort((a, b) => score(b) - score(a) || a.near - b.near)[0];
  if (best) return lassoDepthBand(best.near - 0.1, best.far + 0.1, bounds);
}

export function lassoDepthBand(near: number, far: number, bounds: LassoDepthRange): LassoDepthRange {
  return [Math.max(bounds[0], Math.floor(near * 10) / 10), Math.min(bounds[1], Math.ceil(far * 10) / 10)];
}

export function pickLassoDepth(candidates: readonly LassoDepthCandidate[], x: number, y: number, bounds: LassoDepthRange): LassoDepthRange | undefined {
  const maxOffset = 12;
  let closest: LassoDepthCandidate | undefined;
  let closestOffset = maxOffset;
  for (const point of candidates) {
    const offset = Math.hypot(point.x - x, point.y - y);
    if (offset < closestOffset || (closest && offset === closestOffset && point.distance < closest.distance)) {
      closest = point;
      closestOffset = offset;
    }
  }
  if (closest) return lassoDepthBand(closest.distance - 0.6, closest.distance + 0.6, bounds);
}

type XY = [number,number];

function horizontalHull(samples:XY[]):XY[] {
  if (samples.length<3) return samples;
  samples.sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
  const hull:XY[]=[];
  const append=(p:XY,start:number)=>{
    while (hull.length>=start+2) {
      const a=hull[hull.length-2], b=hull[hull.length-1];
      if ((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0])) break;
      hull.pop();
    }
    hull.push(p);
  };
  for (const p of samples) append(p,0);
  const end=hull.length-1;
  for (let i=samples.length-2;i>=0;i--) append(samples[i],end);
  hull.pop();
  return hull;
}

/** Local horizontal spans and convex envelope of selected samples.
 * Interior points of each block cannot be vertices of the final hull.
 */
export async function lassoSpatialStats(points:readonly Pick<PointCloudPoint,'lon'|'lat'|'alt'>[],
    indices:readonly number[],cancelled:()=>boolean) {
  let count=0, lon=0, lat=0, eastScale=0;
  let west=Infinity,east=-Infinity,south=Infinity,north=-Infinity,low=Infinity,high=-Infinity;
  const candidates:XY[]=[];
  for (let start=0;start<indices.length;start+=8192) {
    if (start) await new Promise<void>(resolve=>setTimeout(resolve,0));
    if (cancelled()) return;
    const block:XY[]=[];
    const end=Math.min(start+8192,indices.length);
    for (let i=start;i<end;i++) {
      const p=points[indices[i]];
      if (!p || !Number.isFinite(p.lon) || !Number.isFinite(p.lat) || Math.abs(p.lat)>90 ||
          !Number.isFinite(p.alt)) continue;
      if (!count) {
        lon=p.lon;
        lat=p.lat;
        eastScale=111320*Math.cos(lat*Math.PI/180);
      }
      const delta=p.lon-lon;
      const x=(delta-360*Math.round(delta/360))*eastScale, y=(p.lat-lat)*111320;
      west=Math.min(west,x); east=Math.max(east,x);
      south=Math.min(south,y); north=Math.max(north,y);
      low=Math.min(low,p.alt); high=Math.max(high,p.alt);
      block.push([x,y]);
      count++;
    }
    for (const vertex of horizontalHull(block)) candidates.push(vertex);
  }
  if (!count) return;
  const hull=horizontalHull(candidates);
  let twiceArea=0;
  for (let i=0;i<hull.length;i++) {
    const a=hull[i], b=hull[(i+1)%hull.length];
    twiceArea+=a[0]*b[1]-a[1]*b[0];
  }
  const width=east-west, depth=north-south;
  const area=Math.abs(twiceArea)/2;
  // Suppress unstable ratios for tiny or effectively linear footprints.
  const reliable=area>=0.01 && area>=0.01*Math.max(width,depth);
  // ArcGIS exterior rings run clockwise. Preserve continuous longitudes across 180°.
  const ring:XY[]=[];
  if (reliable && hull.length>=3) {
    for (let i=hull.length-1;i>=0;i--) {
      const [x,y]=hull[i];
      ring.push([lon+x/eastScale,lat+y/111320]);
    }
    ring.push([...ring[0]]);
  }
  return {count,width,depth,range:high-low,area,density:reliable ? count/area : undefined,ring};
}

export interface LassoHeightSummary {
  spatial: (cancelled:()=>boolean)=>ReturnType<typeof lassoSpatialStats>;
  count: number;
  min: number;
  max: number;
  mean: number;
  distribution: () => ReturnType<typeof lassoHeightDistribution>;
}

/** Selection order also drives highlighting. Partition a private numeric buffer only on demand. */
export function lassoHeightDistribution(points: readonly {alt:number}[], indices: readonly number[],
    base: number, up: number) {
  const values = new Float64Array(indices.length);
  let n = 0, mean = 0, m2 = 0;
  for (const index of indices) {
    const h = points[index].alt - base + up;
    if (!Number.isFinite(h)) continue;
    values[n++] = h;
    const delta = h - mean;
    mean += delta / n;
    m2 += delta * (h - mean);
  }
  if (!n) return undefined;
  // Three-way partition handles flat surfaces with many equal heights.
  // Bound the scanned work for pathological inputs before using native sort.
  let budget = 16 * n;
  const select = (k: number, left: number, right: number) => {
    while (right - left > 32 && budget > 0) {
      budget -= right - left + 1;
      const pivot = values[Math.floor((left + right) / 2)];
      let lo = left, hi = right, i = left;
      while (i <= hi) {
        const v = values[i];
        if (v < pivot) { values[i++] = values[lo]; values[lo++] = v; }
        else if (v > pivot) { values[i] = values[hi]; values[hi--] = v; }
        else i++;
      }
      if (k < lo) right = lo - 1;
      else if (k > hi) left = hi + 1;
      else return pivot;
    }
    values.subarray(left, right + 1).sort();
    return values[k];
  };
  const percentile = (percent: number, left: number, right: number) => {
    const rank = (n - 1) * percent / 100;
    const lower = Math.floor(rank);
    const value = select(lower, left, right);
    if (rank === lower) return value;
    // The next order statistic is the least value in the upper partition.
    let next = values[lower + 1];
    for (let i = lower + 2; i <= right; i++) if (values[i] < next) next = values[i];
    return value + (next - value) * (rank - lower);
  };
  // Reuse the median partition. Include its boundary for small interpolated sets.
  const mid = Math.floor((n - 1) / 2);
  const median = percentile(50, 0, n - 1);
  const p05 = percentile(5, 0, Math.max(mid, Math.min(1, n - 1)));
  const p95 = percentile(95, mid, n - 1);
  return { p05, median, p95, spread: p95 - p05, deviation: Math.sqrt(Math.max(0,m2 / n)) };
}

export type LassoOperation = 'replace' | 'add' | 'subtract' | 'intersect';
export type OutlineMode='both'|'original'|'latest'|'hidden';
export const lassoModes = {
  replace: {label:'Replace', symbol:'=', color:'#40eaff'},
  add: {label:'Add', symbol:'+', color:'#56f39a'},
  subtract: {label:'Subtract', symbol:'−', color:'#ff887b'},
  intersect: {label:'Intersect', symbol:'∩', color:'#cda4ff'}
} as const;
export interface LassoHistoryEntry {
  id:number;
  mode:LassoOperation;
  before:number;
  count:number;
  visible:boolean;
  path:string;
  scene?:{camera:string;width:number;height:number;uid:string;path:string};
}
type LassoStep = LassoHistoryEntry & {polygon:LassoVertex[]; mask:Uint8Array; affected?:Uint8Array};

/** Combine photo indices before resolving potentially sparse scene IDs.
 * One bit per point per completed stroke. Slider updates always reuse the same base.
 */
export class LassoSelections {
  private points?: PointCloudPoint[];
  // Only retain the live indices. Historical steps keep their compact masks.
  private selected?:number[];

  exportIndices(points:PointCloudPoint[],polygon:LassoVertex[]):readonly number[] | undefined {
    return this.polygon(points)===polygon ? this.selected : undefined;
  }

  private future:LassoStep[] = [];
  private previous: LassoStep[] = [];
  private current?: LassoStep;
  private base?: Uint8Array;
  private operation: LassoOperation = 'replace';
  private frozen = false;
  private truncated = false;
  private nextId = 1;
  // Display preference survives Clear. Individual history choices stay independent.
  outlineMode:OutlineMode='both';

  private shown(step:LassoHistoryEntry,projected:boolean) {
    return step.visible && this.outlineMode!=='hidden' &&
      (!projected || this.outlineMode!=='original') &&
      (this.outlineMode!=='latest' || step.id===this.current?.id);
  }

  displayHistory(points:PointCloudPoint[],target:'scene'|'photo') {
    if (this.outlineMode==='hidden') return [];
    return this.history(points).map(step=>({
      ...step, visible:this.shown(step,!!step.scene!==(target==='scene'))
    }));
  }

  private revision=0;
  get contourRevision() { return this.revision; }

  reset() {
    this.points = this.current = this.base = undefined;
    this.selected=undefined;
    this.previous = [];
    this.future = [];
    this.truncated = false;
    this.frozen = false;
  }

  polygon(points: PointCloudPoint[]) {
    return this.points === points ? this.current?.polygon : undefined;
  }

  // Keep point masks private. Cache SVG coordinates once per completed stroke.
  history(points:PointCloudPoint[]):LassoHistoryEntry[] {
    if (!this.current || this.points!==points) return [];
    return [...this.previous,this.current].map(({id,mode,before,count,visible,path,scene})=>
      ({id,mode,before,count,visible,path,...(scene ? {scene} : {})}));
  }

  setVisible(points:PointCloudPoint[],id:number,visible:boolean) {
    if (points!==this.points) return false;
    const step=this.current?.id===id ? this.current : this.previous.find(item=>item.id===id);
    if ((!step?.path && !step?.scene) || step.visible===visible) return false;
    step.visible=visible;
    return true;
  }

  async sceneCandidates(points:PointCloudPoint[],mode:LassoOperation,selected:readonly number[] | undefined,
      project:(rows:readonly number[])=>number[]|undefined,current:()=>boolean,photo?:PointCloudProjection | null,
      spatialRows?:Uint32Array) {
    const limited=mode==='subtract' || mode==='intersect';
    const count=limited ? selected?.length ?? 0 : spatialRows?.length ?? points.length;
    const skip=mode==='add' && selected ? new Uint8Array(points.length) : undefined;
    if (skip && selected) for (const row of selected) skip[row]=1;
    const hits:number[]=[];
    for (let start=0;start<count;start+=8192) {
      if (start) await new Promise<void>(resolve=>setTimeout(resolve,0));
      if (!current()) return;
      const batch:number[]=[];
      for (let i=start;i<Math.min(count,start+8192);i++) {
        const row=limited ? selected![i] : spatialRows ? spatialRows[i] : i;
        if (skip?.[row]) continue;
        const point=points[row];
        if (photo && (photo.heightMask?.(point.alt) || photo.excluded?.has(point.sourceCluster ?? -1) ||
            (photo.focus && !photo.focus.has(point)) ||
            (photo.photoSource!==undefined && photo.photoSource!==point.sourceCluster))) continue;
        batch.push(row);
      }
      if (!batch.length) continue;
      const found=project(batch);
      if (!found) throw Error('Scene projection unavailable');
      for (const row of found) hits.push(row);
    }
    return hits;
  }

  refineScene(points:PointCloudPoint[], polygon:LassoVertex[], hits:number[], mode:LassoOperation,
      pose?:Omit<NonNullable<LassoHistoryEntry['scene']>,'path'>) {
    const previous=this.points===points ? this.selected : undefined;
    if (!previous && (mode==='subtract' || mode==='intersect')) return;
    let kept=hits;
    if (mode==='subtract') {
      const removed=new Set(hits);
      kept=previous!.filter(i=>!removed.has(i));
    } else if (mode==='add' && previous) {
      // Both lists are in crop order. Merge without sorting the whole selection.
      kept=[];
      let i=0,j=0;
      while (i<previous.length || j<hits.length) {
        const x=previous[i] ?? Infinity,y=hits[j] ?? Infinity;
        kept.push(Math.min(x,y));
        if (x<=y) i++;
        if (y<=x) j++;
      }
    }
    // Store the result as a frozen snapshot. Scene pixels cannot be drawn on a photo.
    this.combine(points,polygon,kept,'replace');
    if (!this.current) return;
    this.current.mode=previous ? mode : 'replace';
    if (pose) {
      this.current.scene={...pose,path:this.current.path};
      // Replace and Intersect already store exactly the stroke hits.
      const mask=this.current.mask;
      if (kept===hits) this.current.affected=mask;
      else {
        const affected=new Uint8Array(mask.length);
        for (const row of hits) affected[row>>3]|=1<<(row&7);
        this.current.affected=affected;
      }
    }
    this.current.path='';
    this.current.visible=!!pose;
    this.frozen=true;
  }

  photoContours(points:PointCloudPoint[], projection:PointCloudProjection,
      width:number,height:number,toEnu:LassoToEnu,current:()=>boolean) {
    return this.projectContours(points,width,height,true,current,(rows,add)=>{
      selectLassoIndices(rows.map(i=>points[i]),[[0,0],[width,0],[width,height],[0,height]],
        projection,width,height,toEnu,(_row,_depth,x,y)=>add(x,y));
      return true;
    });
  }

  async projectContours(points:PointCloudPoint[],width:number,height:number,fromScene:boolean,
      current:()=>boolean,project:(rows:number[],add:(x:number,y:number)=>void)=>boolean) {
    const paths:{id:number;color:string;latest:boolean;d:string}[]=[];
    if (this.points!==points || !this.current) return paths;
    for (const step of [...this.previous,this.current]) {
      if (!this.shown(step,true) || !!step.scene!==fromScene || !step.affected) continue;
      const grid=contourGrid(width,height);
      const batch:number[]=[];
      for (let i=0;i<step.affected.length;i++) {
        let byte=step.affected[i];
        while (byte) {
          const bit=31-Math.clz32(byte & -byte);
          batch.push(i*8+bit);
          byte&=byte-1;
          if (batch.length===4096) {
            if (!current() || !project(batch,grid.add)) return [];
            batch.length=0;
            await new Promise<void>(resolve=>setTimeout(resolve,0));
            if (!current()) return [];
          }
        }
      }
      if (!current()) return [];
      if (batch.length && !project(batch,grid.add)) return [];
      const d=grid.path();
      if (d) paths.push({id:step.id,color:lassoModes[step.mode].color,latest:step===this.current,d});
    }
    return paths;
  }

  outline(points:PointCloudPoint[], polygon:LassoVertex[], next:LassoOperation='replace') {
    const step=this.points===points ? this.current : undefined;
    const completed=!!step && step.polygon===polygon;
    const mode=step ? (completed ? step.mode : next) : 'replace';
    const entries=this.displayHistory(points,'photo');
    if (completed) entries.pop();
    const prior=entries.filter(entry=>entry.visible && entry.path).map(entry=>({
      id:entry.id,path:entry.path,color:lassoModes[entry.mode].color
    }));
    return {completed,outline:lassoModes[mode].color,
      ...(prior.length ? {prior} : {}),
      ...(completed && (!this.shown(step,false) || !step.path) ? {hidden:true} : {})};

  }

  feedback(points:PointCloudPoint[]) {
    const step=this.current;
    if (this.points !== points || !step) return;
    return {mode:step.mode, before:step.before};
  }

  setAllVisible(points:PointCloudPoint[],visible:boolean) {
    if (this.points!==points || !this.current) return;
    for (const step of this.previous) if (step.path || step.scene) step.visible=visible;
    if (this.current.path || this.current.scene) this.current.visible=visible;
  }

  redoCount(points:PointCloudPoint[]) {
    return this.points===points ? this.future.length : 0;
  }

  redo(points:PointCloudPoint[]) {
    if (!this.redoCount(points)) return;
    if (this.current) this.previous.push(this.current);
    this.selected=undefined;
    this.current=this.future.pop()!;
    this.base=undefined;
    this.frozen=true;
    return this.current.polygon;
  }

  // Traverse snapshots without recalculating intermediate selections.
  restore(points:PointCloudPoint[],id:number) {
    if (this.points!==points || !this.previous.some(step=>step.id===id)) return;
    while (this.current && this.current.id!==id) this.undo(points);
    return this.current?.polygon;
  }

  canUndo(points: PointCloudPoint[]) {
    return this.points === points && !!this.current && (!this.truncated || this.previous.length > 0);
  }

  undo(points: PointCloudPoint[]) {
    if (!this.canUndo(points)) return;
    this.selected=undefined;
    this.future.push(this.current!);
    this.current = this.previous.pop();
    this.base = undefined;
    this.frozen = true;
    return this.current?.polygon;
  }

  combine(points: PointCloudPoint[], polygon: LassoVertex[], stroke: number[], mode: LassoOperation,
      projection?: PointCloudProjection) {
    if (this.points !== points) { this.reset(); this.points = points; }
    if (this.current?.polygon !== polygon) {
      this.future = [];
      this.base = this.current?.mask;
      if (this.current) {
        this.previous.push(this.current);
        if (this.previous.length >= 10) this.truncated = true;
        if (this.previous.length > 10) this.previous.shift();
      }
      this.operation = this.base ? mode : 'replace';
      this.frozen = false;
    }
    const size = Math.ceil(points.length / 8);
    const mask = this.frozen ? this.current!.mask : new Uint8Array(size);
    if (!this.frozen) {
      for (const i of stroke) mask[i >> 3] |= 1 << (i & 7);
      this.revision++;
      // The history result includes previous strokes. Only outline this operation's delta.
      const affected=this.base && (this.operation==='add' || this.operation==='subtract')
        ? new Uint8Array(size) : mask;
      if (this.base && this.operation !== 'replace') {
        for (let i = 0; i < size; i++) {
          const a = this.base[i], b = mask[i];
          mask[i] = this.operation === 'add' ? a | b : this.operation === 'subtract' ? a & ~b : a & b;
          if (affected!==mask) affected[i]=a^mask[i];
        }
      }
      const before=this.current?.polygon===polygon ? this.current.before : this.current?.count ?? 0;
      const same=this.current?.polygon===polygon ? this.current : undefined;
      this.current = { polygon, mask, affected, mode:this.operation, before, count:stroke.length,
        id:same?.id ?? this.nextId++, visible:same?.visible ?? true,
        path:same?.path ?? polygon.map(([x,y])=>x+','+y).join(' ') };
      if (this.operation === 'replace') {
        this.selected=stroke;
        return stroke;
      }
    }
    if (this.frozen && this.selected && !this.current!.path) return this.selected;
    const indices: number[] = [];
    for (let i = 0; i < points.length; i++) {
      if (!(mask[i >> 3] & (1 << (i & 7)))) continue;
      const p = points[i];
      if (projection?.heightMask?.(p.alt) || projection?.excluded?.has(p.sourceCluster ?? -1) ||
          (projection?.focus && !projection.focus.has(p)) ||
          (projection?.photoSource !== undefined && projection.photoSource !== p.sourceCluster)) continue;
      indices.push(i);
    }
    this.selected=indices;
    this.current!.count=indices.length;
    return indices;
  }

  restored(points: PointCloudPoint[], polygon: LassoVertex[]) {
    return this.frozen && this.polygon(points) === polygon;
  }
}

/** One stroke only. The ArcGIS view keeps its original navigation settings. */
export function drawSceneStroke(host:HTMLElement,width:number,height:number,color:string,
    finish:(polygon?:LassoVertex[])=>void) {
  const doc=host.ownerDocument, win=doc.defaultView!;
  const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:1000;touch-action:none;cursor:crosshair;pointer-events:auto';
  svg.setAttribute('viewBox','0 0 '+width+' '+height);
  svg.setAttribute('preserveAspectRatio','none');
  const shape=doc.createElementNS(svg.namespaceURI!,'polygon');
  shape.setAttribute('stroke',color);
  shape.setAttribute('fill',color);
  shape.setAttribute('fill-opacity','0.08');
  shape.setAttribute('stroke-width','2');
  svg.appendChild(shape);
  const vertices:LassoVertex[]=[];
  let pointer:number|undefined,closed=false;
  function close() {
    if (closed) return;
    closed=true;
    win.removeEventListener('keydown',key,true);
    win.removeEventListener('blur',cancel);
    win.removeEventListener('resize',cancel);
    svg.remove();
  }
  function cancel() { if (!closed) {close();finish();} }
  function key(e:KeyboardEvent) {
    if (e.key==='Escape') {e.preventDefault();e.stopPropagation();cancel();}
  }
  function sample(e:PointerEvent) {
    const r=svg.getBoundingClientRect();
    const x=(e.clientX-r.left)*width/r.width,y=(e.clientY-r.top)*height/r.height;
    const last=vertices[vertices.length-1];
    if (last && Math.hypot(x-last[0],y-last[1])<3) return;
    vertices.push([x,y]);
    shape.setAttribute('points',vertices.join(' '));
  }
  svg.onpointerdown=e=>{
    e.stopPropagation();e.preventDefault();
    if (pointer!==undefined || e.button!==0) return cancel();
    pointer=e.pointerId;
    svg.setPointerCapture(pointer);
    sample(e);
  };
  svg.onpointermove=e=>{e.stopPropagation();if (e.pointerId===pointer) sample(e);};
  svg.onpointerup=e=>{
    e.stopPropagation();
    if (closed || pointer!==e.pointerId) return;
    sample(e);
    close();
    const [a,b]=vertices;
    const valid=vertices.length>=3 && vertices.some(v=>Math.abs((b[0]-a[0])*(v[1]-a[1])-(b[1]-a[1])*(v[0]-a[0]))>6);
    finish(valid ? vertices : undefined);
  };
  svg.onpointercancel=svg.onlostpointercapture=cancel;
  svg.onwheel=e=>{e.preventDefault();e.stopPropagation();};
  svg.oncontextmenu=e=>{e.preventDefault();cancel();};
  host.appendChild(svg);
  win.addEventListener('keydown',key,true);
  win.addEventListener('blur',cancel);
  win.addEventListener('resize',cancel);
  return close;
}


// Screen strokes have no single world depth. Only replay at the capture pose.
export function sceneOutlineLayer(host:HTMLElement, entries:LassoHistoryEntry[]) {
  const svg=host.ownerDocument.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:999;pointer-events:none';
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('preserveAspectRatio','none');
  const shapes=entries.flatMap(({scene,visible,mode},i)=>{
    if (!scene || !visible) return [];
    const latest=i===entries.length-1;
    const shape=host.ownerDocument.createElementNS('http://www.w3.org/2000/svg','polygon');
    shape.setAttribute('points',scene.path);
    shape.setAttribute('stroke',lassoModes[mode].color);
    shape.setAttribute('stroke-width',latest?'2':'1.5');
    shape.setAttribute('opacity',latest?'1':'0.65');
    shape.setAttribute('fill',latest?lassoModes[mode].color:'none');
    shape.setAttribute('fill-opacity','0.08');
    svg.appendChild(shape);
    return [{scene,shape}];
  });
  return {
    update(camera:string,width:number,height:number,uid:string,
        contours:readonly {d:string;color:string;latest:boolean}[]=[]) {
      svg.querySelectorAll?.('path').forEach(path=>path.remove());
      for (const {d,color,latest} of contours) {
        const path=host.ownerDocument.createElementNS('http://www.w3.org/2000/svg','path');
        path.setAttribute('d',d);
        path.setAttribute('stroke',color);
        path.setAttribute('fill','none');
        path.setAttribute('stroke-width',latest?'2':'1.5');
        path.setAttribute('stroke-dasharray','5 3');
        path.setAttribute('stroke-linejoin','round');
        path.setAttribute('opacity',latest?'1':'0.78');
        path.style.filter='drop-shadow(0 0 1px #00181c)';
        svg.appendChild(path);
      }
      let any=false;
      for (const {scene,shape} of shapes) {
        const show=scene.uid===uid && scene.camera===camera && scene.width===width && scene.height===height;
        shape.style.display=show?'':'none';
        any ||= show;
      }
      if (!any && !contours.length) return svg.remove();
      svg.setAttribute('viewBox','0 0 '+width+' '+height);
      if (!svg.parentNode) host.appendChild(svg);
    },
    remove:()=>svg.remove()
  };
}


// Trace occupied cells individually around gaps. A hull would span empty streets.
function contourGrid(width:number,height:number) {
  const size=Math.max(4,Math.ceil(Math.max(width,height)/384));
  const stride=Math.ceil(width/size)+4, rows=Math.ceil(height/size)+4;
  const cells=new Uint8Array(stride*rows);
  // Sparse strokes only need the occupied interval of each scanline.
  const left=new Uint16Array(rows).fill(stride), right=new Uint16Array(rows);
  return {
    add(x:number,y:number) {
      if (!(x>=0 && x<width && y>=0 && y<height)) return;
      const at=(Math.floor(y/size)+2)*stride+Math.floor(x/size)+2;
      if (cells[at]===2) return;
      cells[at]=2;
      const col=at%stride,row=Math.floor(at/stride);
      for (let y=row-1;y<=row+1;y++) {
        left[y]=Math.min(left[y],col-1);
        right[y]=Math.max(right[y],col+1);
        for (let dx=-1;dx<=1;dx++) cells[y*stride+col+dx] ||= 1;
      }
    },
    path() {
      // Clockwise edges, right turns first at diagonal contacts.
      const edges=new Map<number,number>();
      const edge=(v:number,d:number)=>edges.set(v,(edges.get(v)??0)|(1<<d));
      for (let y=1;y<rows-1;y++) for (let i=y*stride+left[y],end=y*stride+right[y];i<=end;i++) if (cells[i]) {
        if (!cells[i-stride]) edge(i,0);
        if (!cells[i+1]) edge(i+1,1);
        if (!cells[i+stride]) edge(i+stride+1,2);
        if (!cells[i-1]) edge(i+stride,3);
      }
      const delta=[1,stride,-1,-stride];
      const xy=(v:number)=>((v%stride-2)*size)+' '+((Math.floor(v/stride)-2)*size);
      let d='';
      while (edges.size) {
        const start=edges.keys().next().value!;
        let v=start,dir=0;
        d+='M'+xy(v);
        do {
          const choices=edges.get(v)!;
          const next=[(dir+1)%4,dir,(dir+3)%4,(dir+2)%4].find(k=>choices&(1<<k))!;
          const rest=choices&~(1<<next);
          if (rest) edges.set(v,rest); else edges.delete(v);
          if (v!==start && next!==dir) d+='L'+xy(v);
          dir=next;
          v+=delta[dir];
        } while (v!==start);
        d+='Z';
      }
      return d;
    }
  };
}
