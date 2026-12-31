import type { PointCloudPoint } from '../../utils/pointCloudUtils';
import type { PointCloudProjection } from './PointCloudViewerRenderer';

/** SVG lasso vertices use canvas CSS pixels, not device pixels. */
export type LassoVertex = [number, number];
export interface LassoProjectedPoint { sourceCluster?: number; rawLon: number; rawLat: number; alt: number; }
export type LassoDepthRange = readonly [near: number, far: number];
export type DepthChoice={mode:'all'|'auto'|'surface'} | {mode:'manual';range:LassoDepthRange};
export type DepthReport={mode:DepthChoice['mode'];count:number;total:number;range?:LassoDepthRange};
export interface LassoDepthSummary {
  mode?:DepthChoice['mode'];
  bounds: LassoDepthRange;
  range: LassoDepthRange;
  bins: number[];
  count: number;
  total: number;
}

export type LassoToEnu = (lon: number, lat: number, altitude: number, referenceLon: number, referenceLat: number, referenceAltitude: number) => number[];

// Index the exact crossing edges by Y. Keep the original even-odd boundary rule.
export function lassoCrossings(vertices:LassoVertex[]) {
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for (const [x,y] of vertices) {
    left=Math.min(left,x); right=Math.max(right,x);
    top=Math.min(top,y); bottom=Math.max(bottom,y);
  }
  const scale=64/Math.max(1,bottom-top);
  const bucket=(y:number)=>Math.min(63,Math.floor((y-top)*scale));
  const bands=Array.from({length:64},()=>[] as number[]);
  for (let i=0,j=vertices.length-1;i<vertices.length;j=i++) {
    const a=vertices[i][1],b=vertices[j][1];
    if (a===b) continue;
    const end=bucket(Math.max(a,b));
    for (let k=bucket(Math.min(a,b));k<=end;k++) bands[k].push(i);
  }
  return (x:number,y:number)=>{
    if (!(x>=left && x<=right && y>=top && y<=bottom)) return false;
    let inside=false;
    for (const i of bands[bucket(y)]) {
      const [xi,yi]=vertices[i],[xj,yj]=vertices[i?i-1:vertices.length-1];
      if ((yi>y)!==(yj>y) && x<(xj-xi)*(y-yi)/(yj-yi)+xi) inside=!inside;
    }
    return inside;
  };
}

/** Return indices in the filtered viewer array without mutating points, polygon or matrices.
 * Raw WGS84 degrees/source altitude become ENU using the last rendered reference.
 * The existing matrix/ray-casting math, behind-camera test and 1.2 NDC padding are
 * preserved. Map IDs must be resolved separately through confirmed map-owner mappings.
 */
export function selectLassoIndices(points: readonly LassoProjectedPoint[], lassoPolygon: LassoVertex[], projection: PointCloudProjection, width: number, height: number, toEnu: LassoToEnu, onDepth?: (index: number, metres: number, x: number, y: number) => void, crossings?: (x:number,y:number)=>boolean, originalRow?:(index:number)=>number): number[] {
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
      if (projection.nearMask?.(originalRow ? originalRow(idx) : idx) || projection.heightMask?.(p.alt)) return;
      if (projection.excluded?.has(p.sourceCluster ?? -1)) return;
      if (projection.focus && !projection.focus.has(p as PointCloudPoint)) return;
      if (projection.photoSource !== undefined && p.sourceCluster !== projection.photoSource) return;
      // 1. Convert WGS84 to local ENU (East-North-Up) relative to the camera
      const enuCoords = toEnu(p.rawLon, p.rawLat, p.alt, ref.lng, ref.lat, ref.alt);
      if (projection.offset) {
        enuCoords[0] += projection.offset.east ?? 0;
        enuCoords[1] += projection.offset.north ?? 0;
        enuCoords[2] += projection.offset.shift;
      }
      // 2. Project into camera view space
      const vView = transform(viewMat, [enuCoords[0], enuCoords[1], enuCoords[2], 1.0]);
      // 3. Project into clip space
      const vClip = transform(projMat, vView);

      // If W (vClip[3]) is negative, the point is physically behind the camera's FOV
      if (vClip[3] <= 0) return; // Point is behind camera

      // Match the SDK perspective near/far clip used by GL and photoHover.
      if (projMat[15] === 0 && Math.abs(vClip[2]) > vClip[3]) return;
      // 4. Perspective Divide to get Normalized Device Coordinates (NDC: -1.0 to 1.0)
      const ndcX = vClip[0] / vClip[3];
      const ndcY = vClip[1] / vClip[3];

      // Reject points way off screen (slight padding allowed for edge-drawing)
      if (ndcX < -1.2 || ndcX > 1.2 || ndcY < -1.2 || ndcY > 1.2) return;

      // 5. Convert NDC to actual screen pixels
      const screenX = ((ndcX + 1) * width) / 2;
      const screenY = ((1 - ndcY) * height) / 2;

      // 6. Test if screen pixel is inside the user's drawn shape
      if (crossings ? crossings(screenX,screenY) : pointInPolygon([screenX, screenY], lassoPolygon)) {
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

/** Keep crop order. For a photo or hidden preview there is no GPU visibility pass.
 * Use the closest sample in each six-pixel cell with 0.6 m of surface tolerance. */
export function filterStrokeDepth(samples:readonly LassoDepthCandidate[],polygon:readonly LassoVertex[],
    choice:DepthChoice,visible?:Uint8Array) {
  let near=Infinity,far=-Infinity;
  for (const p of samples) {near=Math.min(near,p.distance);far=Math.max(far,p.distance);}
  const bounds:LassoDepthRange=[Math.floor(near*10)/10,Math.ceil(far*10)/10];
  const band=choice.mode==='manual' ? choice.range : choice.mode==='auto'
    ? suggestLassoDepthRange(samples,polygon,bounds) : undefined;
  const key=(p:LassoDepthCandidate)=>Math.floor(p.y/6)*65536+Math.floor(p.x/6);
  const front=new Map<number,number>();
  if (choice.mode==='surface' && !visible) for (const p of samples) {
    const cell=key(p);
    if (p.distance<(front.get(cell) ?? Infinity)) front.set(cell,p.distance);
  }
  const indices:number[]=[];
  let low=Infinity,high=-Infinity;
  for (const p of samples) {
    if (band && (p.distance<band[0] || p.distance>band[1])) continue;
    if (choice.mode==='surface' && (visible ? !visible[p.index] : p.distance>front.get(key(p))!+0.6)) continue;
    indices.push(p.index);
    low=Math.min(low,p.distance); high=Math.max(high,p.distance);
  }
  const report:DepthReport={mode:choice.mode==='auto' && !band?'all':choice.mode,
    total:samples.length,count:indices.length,range:band ?? (indices.length ? [low,high] : undefined)};
  return {indices,report,band};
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
/** Scan isolated rows against the full cloud or group only the selected rows.
 * Earth-centred metres keep nearby points together across the date line. Hash collisions
 * are harmless because each bucket is visited once and every distance is checked. */
export async function isolatedCloudRows(cloud:readonly Pick<PointCloudPoint,'lon'|'lat'|'alt'>[],
    rows:readonly number[],original:(row:number)=>number,radius:number,minimum:number,current:()=>boolean,connected=false,seedRow?:number,groups?:number[][]) {
  if (!current() || !rows.length || !cloud.length || !Number.isFinite(radius) || radius<=0 ||
      !Number.isInteger(minimum) || minimum<1) return;
  const n=connected ? rows.length : cloud.length, size=2**Math.ceil(Math.log2(Math.max(64,2*n)));
  const xyz=new Float64Array(3*n),next=new Int32Array(n),head=new Int32Array(size);
  const hash=(x:number,y:number,z:number)=>
    (Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791)) & (size-1);
  const rad=Math.PI/180;
  let start=performance.now();
  const pause=async()=>{
    await new Promise<void>(resolve=>setTimeout(resolve,0));
    start=performance.now();
    return current();
  };
  for (let i=0;i<n;i++) {
    if (!(i%2048) && performance.now()-start>=6 && !await pause()) return;
    const id=connected ? original(rows[i]) : i;
    if (!Number.isInteger(id) || id<0 || id>=cloud.length) return;
    const p=cloud[id],k=i*3;
    if (!p || !Number.isFinite(p.lon) || !Number.isFinite(p.lat) || !Number.isFinite(p.alt) ||
        Math.abs(p.lat)>90 || Math.abs(p.lon)>180) { xyz[k]=NaN;continue; }
    const r=6378137+p.alt, horizontal=r*Math.cos(p.lat*rad);
    const x=xyz[k]=horizontal*Math.cos(p.lon*rad),y=xyz[k+1]=horizontal*Math.sin(p.lon*rad),
      z=xyz[k+2]=r*Math.sin(p.lat*rad);
    const h=hash(Math.floor(x/radius),Math.floor(y/radius),Math.floor(z/radius));
    next[i]=head[h];head[h]=i+1;
  }
  const isolated:number[]=[],limit=radius*radius,seen=new Int32Array(27);
  let checked=0;
  if (connected) {
    // Flood each component once. Unlink discovered neighbours immediately so a
    // dense patch of coincident samples does not require all pairwise checks.
    const group=new Int32Array(n),queue=new Int32Array(n);
    const members=groups && seedRow===undefined ? new Map<number,number[]>() : undefined;
    let largest=0,best=1,visited=0;
    const first=seedRow===undefined ? 0 : rows.indexOf(seedRow);
    if (first<0 || (seedRow!==undefined && !Number.isFinite(xyz[first*3]))) return;
    // A picked seed only needs its own flood, even when it is a singleton.
    for (let seed=first;seed<(seedRow===undefined ? n : first+1);seed++) {
      if (!(seed%1024) && performance.now()-start>=6 && !await pause()) return;
      if (group[seed] || !Number.isFinite(xyz[3*seed])) continue;
      const label=seed+1;
      group[seed]=label;
      queue[0]=seed;
      let count=1;
      for (let q=0;q<count;q++) {
        if (!(++visited%512) && performance.now()-start>=6 && !await pause()) return;
        const k=3*queue[q],x=Math.floor(xyz[k]/radius),y=Math.floor(xyz[k+1]/radius),z=Math.floor(xyz[k+2]/radius);
        for (let dx=-1;dx<=1;dx++) for (let dy=-1;dy<=1;dy++) for (let dz=-1;dz<=1;dz++) {
          const h=hash(x+dx,y+dy,z+dz);
          let previous=-1;
          for (let j=head[h]-1;j>=0;j=next[j]-1) {
            if (!(++checked%8192) && performance.now()-start>=6 && !await pause()) return;
            if (!group[j]) {
              const t=3*j;
              if ((xyz[k]-xyz[t])**2+(xyz[k+1]-xyz[t+1])**2+(xyz[k+2]-xyz[t+2])**2>limit+1e-8) {
                previous=j;
                continue;
              }
              group[j]=label;
              queue[count++]=j;
            }
            if (previous<0) head[h]=next[j];
            else next[previous]=next[j];
          }
        }
      }
      if (count>1) members?.set(label,[]);
      if (seedRow!==undefined || count>best) {best=count;largest=label;}
    }
    // Keep crop order for brush merging and avoid picking an arbitrary singleton.
    const kept:number[]=[];
    if (largest) for (let i=0;i<n;i++) {
      if (!(i%4096) && performance.now()-start>=6 && !await pause()) return;
      if (members) members.get(group[i])?.push(rows[i]);
      else if (group[i]===largest) kept.push(rows[i]);
    }
    if (!current()) return;
    if (members && groups) {
      // Stable ties follow the first selected crop row. Publish only complete scans.
      const ranked=Array.from(members.values()).sort((a,b)=>b.length-a.length);
      for (const rows of ranked) groups.push(rows);
      return ranked[0] ?? [];
    }
    return kept;
  }
  for (let i=0;i<rows.length;i++) {
    if (!(i%256) && performance.now()-start>=6 && !await pause()) return;
    const row=rows[i],id=original(row),k=id*3;
    if (!Number.isInteger(id) || id<0 || id>=n) return;
    if (!Number.isFinite(xyz[k])) continue;
    const x=Math.floor(xyz[k]/radius),y=Math.floor(xyz[k+1]/radius),z=Math.floor(xyz[k+2]/radius);
    let support=0,used=0;
    cells: for (let dx=-1;dx<=1;dx++) for (let dy=-1;dy<=1;dy++) for (let dz=-1;dz<=1;dz++) {
      const h=hash(x+dx,y+dy,z+dz);
      if (!head[h]) continue;
      let duplicate=false;
      for (let j=0;j<used;j++) if (seen[j]===h) {duplicate=true;break;}
      if (duplicate) continue;
      seen[used++]=h;
      for (let j=head[h]-1;j>=0;j=next[j]-1) {
        if (!(++checked%8192) && performance.now()-start>=6 && !await pause()) return;
        if (j===id) continue;
        const t=3*j;
        if ((xyz[k]-xyz[t])**2+(xyz[k+1]-xyz[t+1])**2+(xyz[k+2]-xyz[t+2])**2<=limit+1e-8 &&
            ++support>=minimum) break cells;
      }
    }
    if (support<minimum) isolated.push(row);
  }
  return current() ? isolated : undefined;
}

async function measureSelection(points:readonly Pick<PointCloudPoint,'lon'|'lat'|'alt'>[],
    indices:readonly number[],cancelled:()=>boolean,calibration?:{base:number;up:number;oriented:boolean}) {
  let sum=0,count=0, lon=0, lat=0, eastScale=0;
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
      if (calibration) sum+=p.alt-calibration.base+calibration.up;
      if (!calibration || calibration.oriented) block.push([x,y]);
      count++;
    }
    if (block.length) for (const vertex of horizontalHull(block)) candidates.push(vertex);
  }
  if (!count) return;
  return {count,width:east-west,depth:north-south,range:high-low,mean:sum/count,lon,lat,eastScale,candidates};
}

// Rotating calipers on the counterclockwise hull. Each support vertex
// advances around the hull at most once after the first edge.
function orientedBounds(hull:XY[]) {
  const n=hull.length;
  let area=Infinity,length=0,width=0,angle=0;
  const support=[0,0,0,0];
  const extent=(axis:number,x:number,y:number)=>{
    const dot=(i:number)=>hull[i][0]*x+hull[i][1]*y;
    let j=support[axis];
    if (!Number.isFinite(area)) {
      for (let k=1;k<n;k++) if (dot(k)>dot(j)) j=k;
    } else {
      while (dot((j+1)%n)>dot(j)) j=(j+1)%n;
    }
    support[axis]=j;
    return dot(j);
  };
  for (let i=0;i<n;i++) {
    const a=hull[i],b=hull[(i+1)%n];
    const dx=b[0]-a[0],dy=b[1]-a[1],norm=Math.hypot(dx,dy);
    if (!norm) continue;
    const x=dx/norm,y=dy/norm;
    const u=extent(0,x,y)+extent(1,-x,-y);
    const v=extent(2,-y,x)+extent(3,y,-x);
    if (u*v>=area) continue;
    area=u*v;
    length=Math.max(u,v);
    width=Math.min(u,v);
    angle=Math.atan2(x,y)*180/Math.PI+(v>u ? 90 : 0);
  }
  // An axis has no forward direction. Avoid unstable bearings for near squares.
  const bearing=length>=0.01 && width<length*0.95 ?
    Math.round((angle+360)*100)%18000/100 : undefined;
  return {length,width,bearing};
}

export async function groupStats(points:readonly Pick<PointCloudPoint,'lon'|'lat'|'alt'>[],
    indices:readonly number[],base:number,up:number,cancelled:()=>boolean,oriented=false) {
  const values=await measureSelection(points,indices,cancelled,{base,up,oriented});
  if (!values || cancelled()) return;
  const {count,width,depth,range,mean}=values;
  return {count,width,depth,range,mean:Number.isFinite(mean) ? mean : undefined,
    ...(oriented ? {box:orientedBounds(horizontalHull(values.candidates))} : {})};
}

export async function lassoSpatialStats(points:readonly Pick<PointCloudPoint,'lon'|'lat'|'alt'>[],
    indices:readonly number[],cancelled:()=>boolean) {
  const values=await measureSelection(points,indices,cancelled);
  if (!values) return;
  const {count,width,depth,range,lon,lat,eastScale,candidates}=values;
  const hull=horizontalHull(candidates);
  let twiceArea=0;
  for (let i=0;i<hull.length;i++) {
    const a=hull[i], b=hull[(i+1)%hull.length];
    twiceArea+=a[0]*b[1]-a[1]*b[0];
  }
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
  return {count,width,depth,range,area,density:reliable ? count/area : undefined,ring};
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

  containsRow(points:PointCloudPoint[],index:number) {
    return this.points===points && !!this.current && !!(this.current.mask[index>>3] & (1<<(index&7)));
  }

  exportIndices(points:PointCloudPoint[],polygon:LassoVertex[]):readonly number[] | undefined {
    return this.polygon(points)===polygon ? this.selected : undefined;
  }

  constructor(private readonly onNewStroke?:()=>void) {}

  // Each visibility delta separates two selection histories. Keep immutable
  // masks by reference and let discarded deltas release their strokes.
  private boundaries=new WeakMap<Uint32Array,{before:LassoStep[];truncated:boolean;after:LassoStep[]}>();

  crossVisibility(points:PointCloudPoint[],delta:Uint32Array,action:'hide'|'restore'|'undo'|'redo') {
    let entry=this.boundaries.get(delta);
    if (action==='hide' || action==='restore') {
      const before=this.points===points && this.current ? [...this.previous,this.current] : [];
      entry={before,truncated:this.truncated,after:[]};
      this.boundaries.set(delta,entry);
    } else if (action==='undo') {
      // Imported visibility masks have no preceding selection.
      if (!entry) {
        entry={before:[],truncated:false,after:[]};
        this.boundaries.set(delta,entry);
      }
      entry.after=this.points===points ? this.future : [];
    }
    this.reset();
    this.points=points;
    this.revision++;
    this.frozen=true;
    if (action==='undo' && entry?.before.length) {
      this.previous=entry.before.slice(0,-1);
      this.current=entry.before[entry.before.length-1];
      this.truncated=entry.truncated;
      // The camera may have moved while these photo strokes were hidden.
      this.zoomPhoto();
    } else if (action==='redo' && entry) {
      this.future=entry.after;
      entry.after=[];
      this.zoomPhoto();
    }
    return this.current?.polygon;
  }

  visibilityRedoCount(deltas:Uint32Array[]) {
    return deltas.reduce((count,delta)=>count+1+(this.boundaries.get(delta)?.after.length ?? 0),0);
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

  // Cache each destination independently. Replacing a
  // depth mask or retiring a history entry also retires its projected path.
  // Compare filter identities without keeping obsolete point sets alive in history.
  private filterIds=new WeakMap<object,number>();
  private nextFilterId=0;
  private filterId(filter?:object | null) {
    if (!filter) return 0;
    let id=this.filterIds.get(filter);
    if (!id) this.filterIds.set(filter,id=++this.nextFilterId);
    return id;
  }
  private contours=[0,1].map(()=>new WeakMap<Uint8Array,{signature:readonly unknown[];d:string}>());
  private revision=0;
  get contourRevision() { return this.revision; }

  reset() {
    this.contours=this.contours.map(()=>new WeakMap());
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
        if (photo && (photo.nearMask?.(row) || photo.heightMask?.(point.alt) || photo.excluded?.has(point.sourceCluster ?? -1) ||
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
    const {reference,offset,heightMask,excluded,focus,photoSource}=projection;
    const signature=[toEnu,reference.lng,reference.lat,reference.alt,offset?.shift,offset?.east,offset?.north,photoSource,
      this.filterId(projection.nearMask),this.filterId(heightMask),this.filterId(excluded),this.filterId(focus),...Array.from(projection.viewMatrix),...Array.from(projection.projectionMatrix)];
    return this.projectContours(points,width,height,true,current,(rows,add)=>{
      selectLassoIndices(rows.map(i=>points[i]),[[0,0],[width,0],[width,height],[0,height]],
        projection,width,height,toEnu,(_row,_depth,x,y)=>add(x,y));
      return true;
    },signature,step=>!!step.path && step.id<this.photoFrameStart);
  }

  async projectContours(points:PointCloudPoint[],width:number,height:number,fromScene:boolean,
      current:()=>boolean,project:(rows:number[],add:(x:number,y:number)=>void)=>boolean,
      camera?:readonly unknown[],sameView?:(step:LassoHistoryEntry)=>boolean) {
    const cache=this.contours[Number(fromScene)];
    const paths:{id:number;color:string;latest:boolean;d:string}[]=[];
    if (this.points!==points || !this.current || !current()) return paths;
    const signature=camera && [width,height,...camera];
    for (const step of [...this.previous,this.current]) {
      if (!this.shown(step,true) || !step.affected || (!!step.scene!==fromScene && !sameView?.(step))) continue;
      const cached=signature && cache.get(step.affected);
      const append=(d:string)=>{
        if (d) paths.push({id:step.id,color:lassoModes[step.mode].color,latest:step===this.current,d});
      };
      if (signature && cached && signature.length===cached.signature.length &&
          signature.every((value,i)=>value===cached.signature[i])) {
        append(cached.d);
        continue;
      }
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
      if (!current()) return [];
      if (signature) cache.set(step.affected,{signature,d});
      append(d);
    }
    return paths;
  }

  private photoFrameStart=0;
  zoomPhoto() {
    if (this.photoFrameStart===this.nextId) return false;
    this.photoFrameStart=this.nextId;
    return !!this.current;
  }

  outline(points:PointCloudPoint[], polygon:LassoVertex[], next:LassoOperation='replace') {
    const step=this.points===points ? this.current : undefined;
    const completed=!!step && step.polygon===polygon;
    const mode=step ? (completed ? step.mode : next) : 'replace';
    const entries=this.displayHistory(points,'photo');
    if (completed) entries.pop();
    const prior=entries.filter(entry=>entry.id>=this.photoFrameStart && entry.visible && entry.path).map(entry=>({
      id:entry.id,path:entry.path,color:lassoModes[entry.mode].color
    }));
    return {completed,outline:lassoModes[mode].color,
      ...(prior.length ? {prior} : {}),
      ...(completed && (step.id<this.photoFrameStart || !this.shown(step,false) || !step.path) ? {hidden:true} : {})};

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
      this.onNewStroke?.();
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
      if (projection?.nearMask?.(i) || projection?.heightMask?.(p.alt) || projection?.excluded?.has(p.sourceCluster ?? -1) ||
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
// Index the swept disk by screen cell once per stroke. Retracing never cancels a hit.
export function brushProbe(path:LassoVertex[],radius:number) {
  const cell=radius*2, bins=new Map<number,number[]>();
  for (let i=0;i<path.length;i++) {
    const [x,y]=path[i], [a,b]=path[i-1] ?? path[i];
    const steps=Math.max(1,Math.ceil(Math.hypot(x-a,y-b)/radius));
    for (let j=0;j<=steps;j++) {
      const u=Math.floor((a+(x-a)*j/steps)/cell),v=Math.floor((b+(y-b)*j/steps)/cell);
      for(let dx=-1;dx<=1;dx++) for(let dy=-1;dy<=1;dy++) {
        const key=(v+dy)*65536+u+dx;
        let list=bins.get(key);
        if (!list) bins.set(key,list=[]);
        if (list[list.length-1]!==i) list.push(i);
      }
    }
  }
  return (x:number,y:number)=>{
    const list=bins.get(Math.floor(y/cell)*65536+Math.floor(x/cell));
    if (!list) return false;
    for (const i of list) {
      const [a,b]=path[i-1] ?? path[i],dx=path[i][0]-a,dy=path[i][1]-b;
      const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy || 1)));
      if ((x-a-t*dx)**2+(y-b-t*dy)**2<=radius*radius) return true;
    }
    return false;
  };
}

/** Keep native wheel targeting (including trackpads) on the SDK canvas. Only redirect
 * primary pointer starts. The SVG then owns pointer capture through release. */
export function bindCloudDrawing(host:HTMLElement,svg:SVGSVGElement,reset:()=>void) {
  const cursor=host.style.cursor,touch=host.style.touchAction;
  host.style.cursor='crosshair';
  host.style.touchAction='none';
  svg.style.pointerEvents='none';
  const down=(e:PointerEvent)=>{
    if (svg.contains(e.target as Node) || e.button!==0 || !e.isPrimary ||
        (e.target as Element)?.closest?.('button,input,select,a,[role="button"],.mly-info-panel')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    svg.dispatchEvent(new PointerEvent('pointerdown',e));
  };
  const wheel=(e:WheelEvent)=>{if (e.deltaY) reset();};
  host.addEventListener('pointerdown',down,true);
  host.addEventListener('wheel',wheel,{capture:true,passive:true});
  return ()=>{
    host.removeEventListener('pointerdown',down,true);
    host.removeEventListener('wheel',wheel,true);
    host.style.cursor=cursor;
    host.style.touchAction=touch;
  };
}

export interface BrushPreview {
  current:()=>boolean;
  show:(dots:LassoVertex[],count:number,color:string)=>void;
}

export function drawSceneStroke(host:HTMLElement,width:number,height:number,color:string,
    finish:(polygon?:LassoVertex[],preview?:BrushPreview)=>void,radius=0,begin?:()=>boolean,previewEnabled=false) {
  const doc=host.ownerDocument, win=doc.defaultView!;
  const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:1000;touch-action:none;cursor:crosshair;pointer-events:auto';
  svg.setAttribute('viewBox','0 0 '+width+' '+height);
  svg.setAttribute('preserveAspectRatio','none');
  const shape=doc.createElementNS(svg.namespaceURI!,radius?'polyline':'polygon');
  shape.setAttribute('stroke',color);
  shape.setAttribute('fill',color);
  shape.setAttribute('fill-opacity','0.08');
  shape.setAttribute('stroke-width','2');
  const cursor=doc.createElementNS(svg.namespaceURI!,'circle');
  if (radius) {
    shape.setAttribute('fill','none');
    shape.setAttribute('stroke-width',String(2*radius));
    shape.setAttribute('stroke-linecap','round');
    shape.setAttribute('stroke-linejoin','round');
    shape.setAttribute('opacity','0.4');
    cursor.setAttribute('r',String(radius));
    cursor.setAttribute('fill','none');
    cursor.setAttribute('stroke',color);
    cursor.setAttribute('visibility','hidden');
    svg.appendChild(cursor);
  }
  svg.appendChild(shape);
  const vertices:LassoVertex[]=[];
  let pointer:number|undefined,closed=false;
  let generation=0,timer:ReturnType<typeof setTimeout>|undefined;
  let overlay:SVGGElement|undefined;
  function invalidate() {
    ++generation;
    clearTimeout(timer);
    overlay?.remove();
    overlay=undefined;
  }
  function schedule(x:number,y:number) {
    invalidate();
    const token=generation;
    const current=()=>!closed && token===generation && pointer!==undefined;
    timer=setTimeout(()=>{
      if (!current()) return;
      finish(vertices.slice(),{current,show(dots,count,ink){
        if (!current()) return;
        const group=overlay=doc.createElementNS('http://www.w3.org/2000/svg','g');
        group.setAttribute('pointer-events','none');
        const path=doc.createElementNS('http://www.w3.org/2000/svg','path');
        path.setAttribute('d',dots.map(([u,v])=>'M'+Math.round(u)+' '+Math.round(v)+'h.1').join(''));
        path.setAttribute('stroke-linecap','round');
        path.setAttribute('stroke','#102520');
        path.setAttribute('stroke-width','6');
        const centers=path.cloneNode() as SVGPathElement;
        centers.setAttribute('stroke',ink);
        centers.setAttribute('stroke-width','4');
        const label=doc.createElementNS('http://www.w3.org/2000/svg','text');
        label.setAttribute('x',String(Math.min(width-30,Math.max(30,x))));
        label.setAttribute('y',String(Math.min(height-5,y>radius+22 ? y-radius-7 : y+radius+16)));
        label.setAttribute('text-anchor','middle');
        label.setAttribute('fill',ink);
        label.setAttribute('stroke','#102520');
        label.setAttribute('stroke-width','4');
        label.setAttribute('paint-order','stroke');
        label.style.font='bold 13px sans-serif';
        label.textContent=String(count);
        group.append(path,centers,label);
        svg.appendChild(group);
      }});
    },180);
  }
  function close() {
    if (closed) return;
    closed=true;
    invalidate();
    unbind();
    host.removeEventListener('pointermove',hover,true);
    host.removeEventListener('contextmenu',context,true);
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
    if (radius) {
      cursor.setAttribute('cx',String(x));cursor.setAttribute('cy',String(y));
      cursor.setAttribute('visibility','visible');
      if (pointer===undefined) return;
    }
    const last=vertices[vertices.length-1];
    if (last && Math.hypot(x-last[0],y-last[1])<3) return;
    vertices.push([x,y]);
    if (previewEnabled && radius) schedule(x,y);
    shape.setAttribute('points',vertices.join(' '));
  }
  svg.onpointerdown=e=>{
    e.stopPropagation();e.preventDefault();
    if (pointer!==undefined || e.button!==0) return cancel();
    if (begin && !begin()) return;
    pointer=e.pointerId;
    svg.setPointerCapture(pointer);
    sample(e);
  };
  svg.onpointermove=e=>{e.stopPropagation();if (e.pointerId===pointer || (radius && pointer===undefined)) sample(e);};
  svg.onpointerup=e=>{
    e.stopPropagation();
    if (closed || pointer!==e.pointerId) return;
    sample(e);
    close();
    const [a,b]=vertices;
    const valid=vertices.length>=3 && vertices.some(v=>Math.abs((b[0]-a[0])*(v[1]-a[1])-(b[1]-a[1])*(v[0]-a[0]))>6);
    finish(valid || radius ? vertices : undefined);
  };
  svg.onpointercancel=svg.onlostpointercapture=()=>{if (pointer!==undefined) cancel();};
  const context=(e:MouseEvent)=>{e.preventDefault();cancel();};
  const hover=(e:PointerEvent)=>{if (radius && pointer===undefined) sample(e);};
  host.appendChild(svg);
  host.addEventListener('pointermove',hover,true);
  host.addEventListener('contextmenu',context,true);
  const unbind=bindCloudDrawing(host,svg,()=>{
    invalidate();
    const id=pointer;
    pointer=undefined;
    if (id!==undefined && svg.hasPointerCapture(id)) svg.releasePointerCapture(id);
    vertices.length=0;
    shape.removeAttribute('points');
    cursor.setAttribute('visibility','hidden');
  });
  win.addEventListener('keydown',key,true);
  win.addEventListener('blur',cancel);
  win.addEventListener('resize',cancel);
  return close;
}


// Screen strokes have no single world depth. Only replay at the capture pose.
export function sceneStrokeMoved(entry:LassoHistoryEntry,camera:string,width:number,height:number,uid:string) {
  const scene=entry.scene;
  return !!scene && (scene.uid!==uid || scene.camera!==camera || scene.width!==width || scene.height!==height);
}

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

// WGS84 local tangent frame. Precompute the fixed photo reference once per job.
// This function is serialized into a worker, so it must stay dependency-free.
export function photoEnu(lng:number,lat:number,alt:number):LassoToEnu {
  const rad=Math.PI/180, a2=6378137**2, b2=6356752.31424518**2;
  const earth=(lon:number,latitude:number,h:number)=>{
    const c=Math.cos(latitude*rad), s=Math.sin(latitude*rad);
    const scale=1/Math.sqrt(a2*c*c+b2*s*s);
    const radius=(a2*scale+h)*c;
    return [radius*Math.cos(lon*rad),radius*Math.sin(lon*rad),(b2*scale+h)*s];
  };
  const origin=earth(lng,lat,alt);
  const u=Math.cos(lng*rad),v=Math.sin(lng*rad),c=Math.cos(lat*rad),s=Math.sin(lat*rad);
  return (lon,latitude,h)=>{
    const pos=earth(lon,latitude,h);
    const x=pos[0]-origin[0],y=pos[1]-origin[1],z=pos[2]-origin[2];
    return [-v*x+u*y,-s*u*x-s*v*y+c*z,c*u*x+c*v*y+s*z];
  };
}

/** Transfer a private buffer, never detach viewer arrays. Each input tuple
 * [crop row, longitude, latitude, altitude] becomes [crop row, depth, x, y].
 * Hits are compacted in source order without overwriting unread rows. */
export async function workerPhotoLasso(points:PointCloudPoint[],polygon:LassoVertex[],
    projection:PointCloudProjection,width:number,height:number,signal:AbortSignal,current:()=>boolean) {
  if (typeof Worker==='undefined' || signal.aborted || !current()) return;
  let worker:Worker|undefined,url:string|undefined;
  try {
    const source=`
      const select=${selectLassoIndices.toString()};
      const crossings=${lassoCrossings.toString()};
      const frame=${photoEnu.toString()};
      onmessage=({data:{packed,length,projection,polygon,width,height}})=>{
        const {lng,lat,alt}=projection.reference;
        const convert=frame(lng,lat,alt), inside=crossings(polygon);
        let written=0;
        const chunk=[];
        for(let start=0;start<length;start+=4096) {
          chunk.length=0;
          for(let i=start;i<Math.min(length,start+4096);i++){
            const k=i*4;
            chunk.push({rawLon:packed[k+1],rawLat:packed[k+2],alt:packed[k+3]});
          }
          select(chunk,polygon,projection,width,height,convert,(i,depth,x,y)=>{
            packed[written]=packed[(start+i)*4];
            packed[written+1]=depth;
            packed[written+2]=x;
            packed[written+3]=y;
            written+=4;
          },inside);
        }
        postMessage(packed.subarray(0,written),[packed.buffer]);
      };`;
    url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
    const packed=new Float64Array(points.length*4);
    const {reference,viewMatrix,projectionMatrix,offset,heightMask,excluded,focus,photoSource}=projection;
    let length=0,started=performance.now();
    for (let i=0;i<points.length;i++) {
      if (i%4096===0 && performance.now()-started>=5) {
        await new Promise<void>(resolve=>setTimeout(resolve,0));
        if (signal.aborted || !current()) return;
        started=performance.now();
      }
      const p=points[i];
      if (projection.nearMask?.(i) || heightMask?.(p.alt) || excluded?.has(p.sourceCluster??-1) || (focus && !focus.has(p)) ||
          (photoSource!==undefined && photoSource!==p.sourceCluster)) continue;
      const j=4*length++;
      packed[j]=i; packed[j+1]=p.rawLon; packed[j+2]=p.rawLat; packed[j+3]=p.alt;
    }
    if (signal.aborted || !current()) return;
    const active=worker=new Worker(url);
    return await new Promise<Float64Array|undefined>(resolve=>{
      const finish=(data?:Float64Array)=>{
        clearTimeout(timeout);
        signal.removeEventListener('abort',cancel);
        resolve(data);
      };
      const cancel=()=>finish();
      const timeout=setTimeout(cancel,5000);
      signal.addEventListener('abort',cancel,{once:true});
      active.onerror=e=>{e.preventDefault();cancel();};
      active.onmessageerror=cancel;
      active.onmessage=({data})=>finish(data instanceof Float64Array && data.length%4===0 &&
        data.length<=4*length && current() ? data : undefined);
      try {
        active.postMessage({packed,length,polygon,width,height,
          projection:{viewMatrix,projectionMatrix,reference:{lng:reference.lng,lat:reference.lat,alt:reference.alt},offset}},
          [packed.buffer]);
      } catch { cancel(); }
    });
  } catch { return; }
  finally {
    worker?.terminate();
    if (url) URL.revokeObjectURL(url);
  }
}

// Two bits per crop row. Bind the mask to ordered geometry, source slots and image.
// Only the mask and digest are persisted. The reconstruction stays in memory.
export async function cloudEditSnapshot(image:string,points:readonly PointCloudPoint[],
    original:(row:number)=>number,current:()=>boolean,
    input:string | {hidden?:ReadonlySet<number>;selected?:readonly number[]}) {
  if (!points.length || !current()) return;
  const size=Math.ceil(points.length/4);
  const mask=new Uint8Array(size);
  let saved:string|undefined;
  if (typeof input==='string') {
    const data=JSON.parse(input);
    if (data?.version!==1 || data.count!==points.length || typeof data.digest!=='string' ||
        typeof data.mask!=='string' || data.mask.length!==4*Math.ceil(size/3)) return;
    const raw=atob(data.mask);
    if (raw.length!==size) return;
    for (let i=0;i<size;i++) mask[i]=raw.charCodeAt(i);
    saved=data.digest;
  } else {
    const mark=(row:number,flag:number)=>{
      if (!Number.isInteger(row) || row<0 || row>=points.length) throw Error('Invalid crop row');
      mask[row>>2]|=flag<<((row&3)*2);
    };
    input.hidden?.forEach(row=>mark(row,1));
    input.selected?.forEach(row=>mark(row,2));
  }
  const hidden=new Set<number>(),selected:number[]=[];
  const bytes=new Uint8Array(48*points.length),view=new DataView(bytes.buffer);
  for (let i=0;i<points.length;i++) {
    if (i && i%32768===0) {
      await new Promise<void>(resolve=>setTimeout(resolve,0));
      if (!current()) return;
    }
    const p=points[i],id=original(i),k=i*48;
    if (!p || !Number.isInteger(id) || id<0) return;
    view.setUint32(k,id);
    view.setInt32(k+4,p.sourceCluster ?? -1);
    view.setFloat64(k+8,p.lon);view.setFloat64(k+16,p.lat);view.setFloat64(k+24,p.alt);
    view.setFloat64(k+32,p.rawLon);view.setFloat64(k+40,p.rawLat);
    const flag=(mask[i>>2]>>((i&3)*2))&3;
    if (flag===3) return;
    if (flag===1) hidden.add(i);
    if (flag===2) selected.push(i);
  }
  if (!hidden.size && !selected.length) return;
  const geometry=await crypto.subtle.digest('SHA-256',bytes);
  let raw='';
  for (let i=0;i<size;i+=8192) raw+=String.fromCharCode(...mask.subarray(i,i+8192));
  const encoded=btoa(raw);
  const payload=JSON.stringify([image,points.length,Array.from(new Uint8Array(geometry)),encoded]);
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload));
  const digest=btoa(String.fromCharCode(...new Uint8Array(hash)));
  if (!current() || (saved!==undefined && digest!==saved)) return;
  return {hidden,selected,text:JSON.stringify({version:1,count:points.length,mask:encoded,digest})};
}
