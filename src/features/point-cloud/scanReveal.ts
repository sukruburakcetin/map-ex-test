import type {PointCloudPoint} from '../../utils/pointCloudUtils';
export type ScanMode='off'|'load'|'auto';
const preferenceKey='mapillary-explorer.scan-mode.v1';
export function readScanMode():ScanMode{
  try {
    const value=globalThis.localStorage?.getItem(preferenceKey);
    if(value==='off'||value==='load')return value;
  }catch{/* Browser storage may be restricted. */}
  return 'auto';
}
export function saveScanMode(mode:ScanMode){
  try{globalThis.localStorage?.setItem(preferenceKey,mode);}catch{/* Keep the in-session selection. */}
}
type XY={lon:number;lat:number};
type Source={target?:'photo'|'scene'|'both';mode?:ScanMode;blocked?:boolean;loadedInLegacy?:boolean;key:object;rows:readonly PointCloudPoint[];marker?:XY;east:number;north:number};
type Scene={origin:Float64Array;offset:number;convert:(src:Float64Array,out:Float64Array)=>unknown};
type Photo={reference:{lng:number;lat:number;alt:number};toEnu:(...values:number[])=>number[]};
export type Space=Scene|Photo;
type Basis={origin:number[];east:number[];north:number[];up:number[]};
const duration=2400;
export function footprint(s:Source){
  let west=Infinity,east=-Infinity,south=Infinity,north=-Infinity,x=0,y=0,n=0;
  const marker=s.marker;
  const latitude=marker?.lat ?? s.rows[0].lat;
  const scale=Math.max(.001,111320*Math.cos(latitude*Math.PI/180));
  for(let i=0;i<s.rows.length;i++){
    const p=s.rows[i];
    if(!Number.isFinite(p.lon+p.lat))continue;
    x+=p.lon;y+=p.lat;n++;
    west=Math.min(west,p.lon);east=Math.max(east,p.lon);
    south=Math.min(south,p.lat);north=Math.max(north,p.lat);
  }
  if(!n)return;
  const lon=marker?.lon ?? (x/n+s.east/scale),lat=marker?.lat ?? (y/n+s.north/111320);
  const dx=Math.max(Math.abs((west-lon)*scale+s.east),Math.abs((east-lon)*scale+s.east));
  const dy=Math.max(Math.abs((south-lat)*111320+s.north),Math.abs((north-lat)*111320+s.north));
  // Same metric frame as the worker. Account for the map-to-reconstruction translation.
  const p=s.rows[0];
  return {lon,lat,scale,max:Math.max(.1,Math.hypot(dx,dy)),rawLon:lon+p.rawLon-p.lon-s.east/scale,
    rawLat:lat+p.rawLat-p.lat-s.north/111320};
}
type Bounds=NonNullable<ReturnType<typeof footprint>>;
export function scanBasis(b:Bounds,space:Space):Basis|undefined{
  if('reference' in space){
    const r=space.reference;
    return {origin:space.toEnu(b.rawLon,b.rawLat,r.alt,r.lng,r.lat,r.alt),
      east:[1,0,0],north:[0,1,0],up:[0,0,1]};
  }
  // Project a metre tripod through the same SDK transform as the GPU positions.
  // The first two rows of its inverse recover metres even in a scaled local scene.
  const {lon:x,lat:y}=b,z=space.offset;
  const src=new Float64Array([x,y,z,x+1/b.scale,y,z,x,y+1/111320,z,x,y,z+1]);
  const out=new Float64Array(12);
  if(!space.convert(src,out))return;
  const axis=(i:number)=>[out[i]-out[0],out[i+1]-out[1],out[i+2]-out[2]];
  const E=axis(3),N=axis(6),U=axis(9);
  const cross=(a:number[],c:number[])=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]];
  const east=cross(N,U),north=cross(U,E),det=E[0]*east[0]+E[1]*east[1]+E[2]*east[2];
  if(!Number.isFinite(det)||Math.abs(det)<1e-16)return;
  return {origin:[0,1,2].map(i=>out[i]-space.origin[i]),east:east.map(v=>v/det),north:north.map(v=>v/det),up:U};
}

export class ScanReveal {
  private key?:object;
  private manual?:object;
  private seen=new WeakSet<object>();
  private cached?:{rows:Source['rows'];bounds:Bounds;east:number;north:number};
  private bounds?:Bounds;
  private bases=new WeakMap<object,Basis>();
  private frame?:number;
  private start=0;
  private waiting=0;
  private timeout?:ReturnType<typeof setTimeout>;
  private settling=false;
  private lastTick=0;
  private elapsed=0;
  private paced=false;
  private launch=()=>{
    clearTimeout(this.timeout);this.timeout=undefined;
    this.waiting=0;
    this.settling=true;
    this.frame=requestAnimationFrame(this.tick);
  };
  private motion?:MediaQueryList;
  private cancelMotion=()=>{if(this.motion?.matches){this.stop();this.redraw();}};
  constructor(private source:()=>Source|undefined,private redraw:()=>void){}
  stop(){
    clearTimeout(this.timeout);this.timeout=undefined;
    this.waiting=0;this.settling=false;this.paced=false;
    if(this.frame!==undefined)cancelAnimationFrame(this.frame);
    this.frame=undefined;
    this.motion?.removeEventListener?.('change',this.cancelMotion);
    this.motion=undefined;
  }
  reset(){this.manual=undefined;this.stop();this.key=undefined;this.bounds=undefined;this.cached=undefined;}
  replay(){
    const s=this.source();
    if(!s || s.blocked || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    this.stop();this.manual=s.key;this.key=undefined;this.redraw();
  }
  cancel(){this.stop();this.manual=undefined;}
  private tick=()=>{
    this.frame=undefined;
    const s=this.source();
    const now=performance.now();
    if(this.settling){
      // Start after the upload frame. Neither shader compilation nor data packing
      // consumes any of the visible sweep.
      this.settling=false;
      this.elapsed=0;
    }else if(this.paced){
      const delta=now-this.lastTick;
      this.elapsed+=delta<500?Math.min(delta,50):delta;
    }
    this.lastTick=now;
    if(!s || s.blocked || s.key!==this.key || (this.paced?this.elapsed:now-this.start)>=duration || this.motion?.matches)this.stop();
    else this.frame=requestAnimationFrame(this.tick);
    this.redraw();
  };
  sample(space:Space,ready?:boolean){
    const s=this.source();
    if(!s || !s.rows.length){this.stop();return;}
    if(s.blocked){
      this.cancel();this.key=s.key;this.seen.add(s.key);return;
    }
    if(s.key!==this.key){
      const requested=this.manual===s.key;
      this.manual=undefined;
      const skip=s.mode==='off'||(s.mode==='load' && (s.loadedInLegacy || this.seen.has(s.key)));
      this.seen.add(s.key);
      this.stop();this.key=s.key;
      if(!requested && skip)return;
      if(typeof requestAnimationFrame!=='function')return;
      this.motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
      if(this.motion?.matches)return;
      const marker=s.marker,prev=this.cached;
      this.bounds=prev && prev.rows===s.rows && prev.east===s.east && prev.north===s.north &&
        marker && marker.lon===prev.bounds.lon && marker.lat===prev.bounds.lat ? prev.bounds : footprint(s);
      this.cached=undefined;
      if(!this.bounds)return;
      this.cached={rows:s.rows,bounds:this.bounds,east:s.east,north:s.north};
      this.bases=new WeakMap();
      this.start=performance.now();
      this.motion?.addEventListener?.('change',this.cancelMotion);
      if(ready!==undefined && !requested){
        this.paced=true;
        this.waiting=s.target==='both'?3:s.target==='scene'?2:s.target==='photo'?1:('reference' in space?1:2);
        // A missing renderer or an unavailable worker must not hide the cloud indefinitely.
        this.timeout=setTimeout(this.launch,900);
      }else this.frame=requestAnimationFrame(this.tick);
    }
    if(this.waiting && ready){
      this.waiting &= ~('reference' in space ? 1 : 2);
      if(!this.waiting)this.launch();
    }
    if((this.frame===undefined && !this.waiting) || !this.bounds)return;
    const progress=this.waiting || this.settling ? 0 :
      (this.paced?this.elapsed:performance.now()-this.start)/duration;
    if(progress>=1)return;
    const id='reference' in space?space.reference:space.origin;
    let basis=this.bases.get(id);
    if(!basis){
      basis=scanBasis(this.bounds,space);
      if(!basis)return;
      this.bases.set(id,basis);
    }
    const max=this.bounds.max,rise=max*.5;
    return {basis,max,rise,radius:progress*(max+rise),start:this.start};
  }
}
