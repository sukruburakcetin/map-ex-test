import type {PointCloudResult} from '../../utils/pointCloudUtils';
type Center=NonNullable<PointCloudResult['captureCenter']>;
type Matrix=number[]|Float32Array;
type Ref={lng:number;lat:number;alt:number};
type Convert=(lon:number,lat:number,alt:number,lng:number,y:number,z:number)=>number[];
export interface LivePose {lon:number;lat:number;height:number;dir:number[];cos:number}
export function cameraFrame(v:Matrix,p:Matrix,ref:Ref){
  const dot=(a:number,b:number)=>v[a]*v[b]+v[a+1]*v[b+1]+v[a+2]*v[b+2];
  if(v.length!==16 || ![0,4,8].every(i=>Math.abs(dot(i,i)-1)<.001) ||
    ![dot(0,4),dot(0,8),dot(4,8),v[3],v[7],v[11],v[15]-1].every(n=>Math.abs(n)<.001))return;
  const eye=[-dot(0,12),-dot(4,12),-dot(8,12)],dir=[-v[2],-v[6],-v[10]];
  const len=Math.hypot(...dir);
  if(!eye.every(Number.isFinite)||!Number.isFinite(ref.alt)||!len||!p[0]||!p[5])return;
  // The horizontal lens angle drives both the ground guide and point mask.
  const tan=Math.abs(1/p[0]);
  return {eye,dir:dir.map(x=>x/len),cos:1/Math.hypot(1,tan)};
}

// Translate V, never rewrite the point array. The same snapshot goes to drawing and picking.
export function alignedView(v:Matrix,eye:number[],anchor:number[],match:Center['match'],alt:number,ref:Ref){
  const dx=eye[0]-anchor[0],dy=eye[1]-anchor[1],dz=eye[2]-anchor[2];
  if(!Number.isFinite(dx+dy+dz)||Math.hypot(dx,dy)>(match==='id'?10:2)||
    (Math.abs(dz)>30 && (Math.abs(ref.alt+eye[2])>10 || alt< -500 || alt>9000)))return;
  const out=new Float32Array(v);
  for(let i=0;i<3;i++)out[12+i]=-(v[i]*anchor[0]+v[i+4]*anchor[1]+v[i+8]*anchor[2]);
  return out;
}

export class FollowPoses {
  private generation=0;
  private result?:PointCloudResult;
  private id?:string;
  private centers=new Map<string,Center|undefined>();
  private ref?:Ref;
  private anchors=new Map<string,number[]>();
  constructor(private resolve:(r:PointCloudResult,id:string)=>Center|undefined,private convert:Convert){}
  clear(){++this.generation;this.id=undefined;this.result=undefined;this.ref=undefined;this.centers.clear();this.anchors.clear();}
  read(r:PointCloudResult,id:string,ref:Ref,sequence:readonly {id:string}[]){
    if(this.result!==r){this.clear();this.result=r;}
    if(!this.ref || this.ref.lng!==ref.lng || this.ref.lat!==ref.lat || this.ref.alt!==ref.alt){
      this.ref={...ref};this.anchors.clear();this.id=undefined;
    }
    const get=(key:string)=>{
      if(!this.centers.has(key))this.centers.set(key,this.resolve(r,key));
      const center=this.centers.get(key);
      if(!center)return;
      if(!this.anchors.has(key))this.anchors.set(key,this.convert(center.lon,center.lat,center.alt,ref.lng,ref.lat,ref.alt));
      return {center,anchor:this.anchors.get(key)!};
    };
    if(id!==this.id){
      this.id=id;const revision=++this.generation;
      if(this.centers.size>16){this.centers.clear();this.anchors.clear();}
      queueMicrotask(()=>{
        if(revision!==this.generation)return;
        const i=sequence.findIndex(frame=>String(frame.id)===id);
        if(i<0)return;
        for(let j=1;j<=3;j++)for(const k of [i+j,i-j])if(sequence[k])get(String(sequence[k].id));
      });
    }
    return get(id);
  }
}

export class ChaseCamera {
  private raf?:number;
  private watch?:{remove():void};
  private view?:__esri.SceneView;
  private target?:LivePose;
  private last=0;
  stop(){
    if(this.raf!==undefined)cancelAnimationFrame(this.raf);
    this.raf=undefined;this.watch?.remove();this.watch=undefined;this.view=undefined;this.target=undefined;this.last=0;
  }
  follow(view:__esri.SceneView,pose:LivePose,pause:()=>void){
    if(this.view!==view){
      this.stop();this.view=view;
      this.watch=view.watch('interacting',value=>{if(value){this.stop();pause();}});
    }
    if(view.interacting){this.stop();pause();return;}
    this.target=pose;
    if(this.raf!==undefined)return;
    const tick=(now:number)=>{
      this.raf=undefined;
      if(view!==this.view||view.destroyed||!this.target)return;
      if(view.interacting){this.stop();pause();return;}
      const {lon,lat,height,dir}=this.target,cam=view.camera.clone(),pos=cam.position;
      const a=Math.atan2(dir[0],dir[1]),scale=111320*Math.max(.001,Math.cos(lat*Math.PI/180));
      const dx=lon-30*Math.sin(a)/scale-pos.longitude!,dy=lat-30*Math.cos(a)/111320-pos.latitude!;
      const dz=height+17-(pos.z??0),dh=((a*180/Math.PI-cam.heading+540)%360)-180;
      const dt=Math.max(20,Math.min(88,65+Math.asin(Math.max(-1,Math.min(1,dir[2])))*180/Math.PI))-cam.tilt;
      if(!Number.isFinite(dx+dy+dz+dh+dt)){this.stop();return;}
      const done=Math.hypot(dx*scale,dy*111320,dz,dh,dt)<.03 || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const k=done?1:1-Math.exp(-Math.min(64,this.last?now-this.last:16)/145);
      pos.longitude=pos.longitude!+dx*k;pos.latitude=pos.latitude!+dy*k;pos.z=(pos.z??0)+dz*k;
      cam.heading+=dh*k;cam.tilt+=dt*k;view.camera=cam;
      this.last=now;
      if(!done)this.raf=requestAnimationFrame(tick);
    };
    this.raf=requestAnimationFrame(tick);
  }
}

// Compass bearings increase clockwise from north. Rays run CCW from east.
export function sectorHeading(fallback:number,bearing?:number){
  if(bearing==null || !Number.isFinite(bearing))return fallback;
  const angle=(90-bearing)%360;
  return angle< -180?angle+360:angle>180?angle-360:angle;
}
