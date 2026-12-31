import {obstacleKey} from './semanticWorker';
import type {SemanticController} from './semanticController';

type XYZ=[number,number,number];
type Grid=Map<number,number>;
type Hit={distance:number;source:string};
const observerClearance=.8;
const sources=['SfM Dense Structure','','SfM Structure','SfM Tree','SfM Street Object'];

// Amanatides–Woo traversal. Step all tied axes at corners to avoid phantom side hits.
export function firstObstacle(grid:Grid,a:XYZ,b:XYZ,objects=false):Hit|undefined {
  const length=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  if(!Number.isFinite(length)||length<=observerClearance||!grid.size)return;
  const cell=[0,0,0],step=[0,0,0],delta=[0,0,0],next=[0,0,0];
  let t=observerClearance;
  for(let i=0;i<3;i++){
    const v=(b[i]-a[i])/length, p=a[i]+t*v;
    cell[i]=v<0?Math.ceil(p)-1:Math.floor(p);
    step[i]=Math.sign(v);
    delta[i]=1/Math.abs(v);
    next[i]=v?t+(cell[i]+(v>0?1:0)-p)/v:Infinity;
  }
  while(t<length){
    const c=grid.get(obstacleKey(cell[0],cell[1],cell[2]));
    if(c!==undefined && (objects||c!==4))return {distance:t,source:sources[c]};
    t=Math.min(next[0],next[1],next[2]);
    for(let i=0;i<3;i++)if(next[i]<=t+1e-9){cell[i]+=step[i];next[i]+=delta[i];}
  }
}
// Bound lookups to the observer footprint. Each column holds up to 13 height bits.
export function flatColumns(a:XYZ,endZ:number,range:number){
  const width=2*Math.ceil(range)+1;
  return {width,x:Math.floor(a[0])-Math.ceil(range),y:Math.floor(a[1])-Math.ceil(range),
    z:Math.floor(Math.min(a[2],endZ)),bits:new Uint16Array(width*width)};
}
export function addColumns(columns:ReturnType<typeof flatColumns>,packed:Int32Array,objects:boolean,from:number,end:number){
  const {width,bits}=columns;
  for(let i=from;i<end;i+=4){
    if(!objects && packed[i+3]===4)continue;
    const x=packed[i]-columns.x,y=packed[i+1]-columns.y,z=packed[i+2]-columns.z;
    if(x>=0 && x<width && y>=0 && y<width && z>=0 && z<16)bits[x+y*width]|=1<<z;
  }
}
// All flat-ground targets on an azimuth share the same horizontal path.
// Intersect each occupied cell's height interval with the target rays in that column.
export function groundRay(grid:Grid,a:XYZ,dx:number,dy:number,endZ:number,range:number,objects:boolean,mask:Uint8Array,columns?:ReturnType<typeof flatColumns>){
  mask.fill(0);
  const dz=endZ-a[2],bottom=Math.floor(Math.min(a[2],endZ)),top=Math.floor(Math.max(a[2],endZ));
  let x=Math.floor(a[0]),y=Math.floor(a[1]),entry=0;
  const sx=Math.sign(dx),sy=Math.sign(dy);
  let nx=dx?(x+(dx>0?1:0)-a[0])/dx:Infinity,ny=dy?(y+(dy>0?1:0)-a[1])/dy:Infinity;
  while(entry<range){
    const exit=Math.min(nx,ny,range);
    const bits=columns?columns.bits[(x-columns.x)+(y-columns.y)*columns.width]:65535;
    for(let z=bottom;bits && z<=top;z++){
      if(columns){
        if(!(bits & (1<<(z-bottom))))continue;
      }else{
        const c=grid.get(obstacleKey(x,y,z));
        if(c===undefined || (c===4&&!objects))continue;
      }
      const lo=dz?Math.max(0,(z+(dz<0?1:0)-a[2])/dz):0;
      const hi=dz?Math.min(1,(z+(dz<0?0:1)-a[2])/dz):1;
      if(hi<=lo)continue;
      const stop=lo?Math.min(range,exit/lo):range;
      for(let r=1+2*Math.floor(entry/hi/2);r<=stop;r+=2){
        if(Math.max(entry/r,lo,observerClearance/Math.hypot(r,dz))<Math.min(exit/r,hi))mask[r]=1;
      }
    }
    entry=exit;
    if(nx<=entry+1e-9){x+=sx;nx+=1/Math.abs(dx);}
    if(ny<=entry+1e-9){y+=sy;ny+=1/Math.abs(dy);}
  }
}
export function closest(scene?:Hit,cloud?:Hit){
  return !scene || (cloud && cloud.distance<scene.distance)?cloud:scene;
}
type Input={
  radius?:number;
  view:__esri.SceneView; model?:__esri.LineOfSightViewModel|null;
  shed?:__esri.ViewshedAnalysis|null; rows:Parameters<SemanticController['subscribe']>[0];
  classifier?:SemanticController; floor:number; east:number; north:number; offset:number;
  ground:(lon:number,lat:number)=>number|undefined;
};
type Modules=[typeof __esri.GraphicsLayer,typeof __esri.Graphic,typeof __esri.Point,typeof __esri.reactiveUtils,(typeof __esri.LineOfSightAnalysis)?];
export type ViewshedWork={started:number;first:number;latest:number;done:number;total:number};
export class ObstacleAnalysis {
  progress?:ViewshedWork;
  visiblePercent?:number;
  groundCoverage?:number;
  enabled=true;
  objects=false;
  message='';
  private unsubscribe?:()=>void;
  private rows?:Input['rows'];
  private worker?:SemanticController;
  private grid?:Grid;
  private packed?:Int32Array;
  private floor=0;
  private frame:unknown[]=[];
  private partial=false;
  private previous:unknown[]=[];
  private release?:()=>void;
  private cancelIndex?:()=>void;
  constructor(private load:()=>Promise<Modules>,private notify:()=>void){}
  private report(text:string){
    this.progress=undefined;
    if(text!==this.message){this.message=text;this.notify();}
  }
  dispose(){
    this.release?.();this.release=undefined;
    this.cancelIndex?.();this.cancelIndex=undefined;
    this.unsubscribe?.();this.unsubscribe=undefined;
    this.packed=undefined;this.grid=undefined;this.rows=undefined;this.worker=undefined;this.previous=[];this.frame=[];this.partial=false;
    this.progress=undefined;this.visiblePercent=undefined;this.groundCoverage=undefined;this.message='';
  }
  sync(input?:Input){
    if(!input){this.dispose();return;}
    const {view,model,shed,rows,classifier}=input;
    const worker=this.enabled?classifier:undefined;
    const frame=[view,view.map,input.east,input.north,worker?.generation];
    const origin=rows[0],scale=111320*Math.cos(origin.lat*Math.PI/180);
    const lon=origin.lon+input.east,lat=origin.lat+input.north;
    if(this.rows!==rows || this.worker!==worker || frame.some((v,i)=>v!==this.frame[i])){
      this.dispose();this.rows=rows;this.worker=worker;this.frame=frame;
      if(worker)this.unsubscribe=worker.subscribe(rows,undefined,data=>{
        const packed=data.voxels;
        if(!packed)return;
        const grid:Grid=new Map();
        let i=0,id:ReturnType<typeof setTimeout>;
        const batch=()=>{
          // Rebase relative-to-ground cells into a shared vertical frame on slopes.
          const deadline=performance.now()+3;
          do{
            const end=Math.min(packed.length,i+1024);
            for(;i<end;i+=4){
              const x=packed[i],y=packed[i+1];
              const ground=input.ground(lon+(x+.5)/scale,lat+(y+.5)/111320);
              if(ground==null){this.partial=true;continue;}
              const k=obstacleKey(x,y,packed[i+2]+Math.round(ground));
              if(k>=0)grid.set(k,packed[i+3]);
            }
          }while(i<packed.length && performance.now()<deadline);
          if(i<packed.length)id=setTimeout(batch,0);
          else {this.packed=packed;this.grid=grid;this.floor=data.floor??input.floor;this.notify();}
        };
        this.cancelIndex=()=>clearTimeout(id);
        id=setTimeout(batch,0);
      });
    }
    const target=model?.targets.length;
    const failed=worker?.failed?.(rows);
    const key=[input.radius,failed,view,view.map,model,model?.observer,target,shed,this.grid,this.enabled,this.objects,input.floor,input.east,input.north,input.offset];
    if(key.every((v,i)=>v===this.previous[i]))return;
    const preparing=this.previous[6]===shed && this.previous[0]===input.radius && !this.previous[7] && this.grid;
    const started=preparing && this.progress?this.progress.started:performance.now();
    this.progress=undefined;this.visiblePercent=undefined;this.groundCoverage=undefined;this.previous=key;this.release?.();this.release=undefined;
    if(shed){
      this.progress={started,first:0,latest:0,done:0,total:0};
      this.message='Sampling ground visibility…';
      this.notify();
    }else this.report(failed?'Esri only · SfM unavailable':worker&&!this.grid?'Esri only · Preparing SfM':this.enabled&&!worker?'Esri only · SfM unavailable':'');
    if(worker && !failed && !this.grid)return;
    if(!(model?.observer && target) && !shed)return;
    let disposed=false;
    const cleanup:Array<()=>void>=[];
    this.release=()=>{disposed=true;for(const stop of cleanup.reverse())try{stop();}catch{/* SDK view destroyed */}};
    const grid=this.grid,objects=this.objects;
    this.load().then(async ([Layer,Graphic,Point,reactive,SceneLOS])=>{
      if(disposed)return;
      const map=view.map;
      if(!map)return;

      const local=(p:__esri.Point):XYZ=>[(p.longitude!-lon)*scale,(p.latitude!-lat)*111320,p.z!];
      const world=([x,y,z]:XYZ)=>[lon+x/scale,lat+y/111320,z];
      const sr={wkid:4326};
      const layer=new Layer({listMode:'hide',elevationInfo:{mode:shed?'on-the-ground':'absolute-height'}});
      cleanup.push(()=>{map.remove(layer);layer.destroy();});
      map.add(layer);
      const obs=model?.observer??shed?.viewsheds.getItemAt(0)?.observer;
      if(!obs)return;
      const a=local(obs);
      if(!a.every(Number.isFinite)){this.report('Esri only · Missing coordinates');return;}
      const ground=input.ground(obs.longitude!,obs.latitude!);
      if(ground==null && grid){this.report('Esri only · Terrain unavailable');return;}
      const lift=input.offset;
      // Worker z = altitude - packing floor. Picks use the current shifted map z.
      const voxel=(p:XYZ):XYZ=>[p[0],p[1],p[2]-lift+input.floor-this.floor];
      if(model){
        const av=await view.whenAnalysisView(model.analysis);
        if(disposed)return;
        const original=av.visible;
        const combined=!!grid;
        let committed='';
        const stable=new WeakMap<__esri.LineOfSightTarget,{endpoint:string;scene?:Hit}>();
        cleanup.push(()=>{if(combined && av.visible!==original)av.visible=original;});
        const draw=()=>{
          if(disposed)return;
          const items=model.targets.toArray();
          const results:Array<{b:XYZ;len:number;hit?:Hit}>=[];
          for(const t of items){
            if(!t.location || t.visible==null || (!t.visible&&!t.intersectedLocation)){
              if(!committed)this.report('Checking Esri scene…');
              return;
            }
            const b=local(t.location!),distance=(v:XYZ)=>Math.hypot(v[0]-a[0],v[1]-a[1],v[2]-a[2]);
            const len=distance(b);
            if(!Number.isFinite(len)||!len)return;
            const endpoint=b.join(',');
            const type=t.intersectedGraphic?.layer?.type;
            let scene:Hit|undefined=!t.visible && t.intersectedLocation?{distance:distance(local(t.intersectedLocation)),
              source:type==='building-scene'?'Esri 3D Building':type?'Esri 3D Scene':'Esri terrain / scene'}:undefined;
            // An observer contact is inconclusive. Never promote it to a clear ray.
            if(combined && scene && (t.intersectedGraphic?.layer===layer || !Number.isFinite(scene.distance) ||
                scene.distance<observerClearance || scene.distance>len)){
              const previous=stable.get(t);
              if(previous?.endpoint!==endpoint){
                this.report('Esri hit unresolved · Reposition observer');
                return;
              }
              scene=previous.scene;
            }else stable.set(t,{endpoint,scene});
            const cloud=grid?firstObstacle(grid,voxel(a),voxel(b),objects):undefined;
            results.push({b,len,hit:closest(scene,cloud)});
          }
          if(!results.length)return;
          const signature=JSON.stringify(results);
          if(signature===committed)return;
          const graphics:__esri.Graphic[]=[];
          if(combined)for(const {b,len,hit} of results){
            const h=hit?a.map((x,i)=>x+(b[i]-x)*Math.min(1,hit.distance/len)) as XYZ:b;
            const segment=(p:XYZ,q:XYZ,color:string)=>graphics.push(new Graphic({
              geometry:{type:'polyline',spatialReference:sr,hasZ:true,paths:[[world(p),world(q)]]},
              symbol:{type:'simple-line',color,width:3}}));
            segment(a,h,'#10be72');
            if(hit){
              segment(h,b,'#ee4248');
              const [longitude,latitude,z]=world(h);
              graphics.push(new Graphic({geometry:new Point({longitude,latitude,z,spatialReference:sr}),
                symbol:{type:'simple-marker',size:8,color:'#ffb020',outline:{color:'white',width:1}}}));
            }
          }
          // The combined layer owns every segment regardless of which source won.
          // Mutate visibility once, never in response to a change of blocker.
          const first=!committed;
          committed=signature;
          if(combined){
            layer.graphics.splice(0,layer.graphics.length,...graphics);
            if(first && original)av.visible=false;
          }
          const {hit,len}=results[results.length-1];
          this.report((hit?'Blocked at '+hit.distance.toFixed(1)+' m · '+hit.source:
            'Clear line of sight ('+len.toFixed(1)+' m)')+(this.enabled&&!grid?' · Esri only':this.partial?' · Partial SfM':''));
        };
        const handle=reactive.watch(()=>model.targets.toArray().map(t=>[t.visible,t.intersectedLocation,t.intersectedGraphic,t.location]),draw);
        cleanup.push(()=>handle.remove());draw();
      }else if(shed){
        const radius=input.radius??80;
        const beacon=new Layer({listMode:'hide',elevationInfo:{mode:'absolute-height'}});
        cleanup.push(()=>{map.remove(beacon);beacon.destroy();});
        map.add(beacon);
        const tip=world(a),foot=[tip[0],tip[1],tip[2]-1.5];
        beacon.add(new Graphic({geometry:{type:'polyline',spatialReference:sr,hasZ:true,paths:[[foot,tip]]},
          symbol:{type:'simple-line',width:2,color:'#05bfd4'}}));
        for(const [size,color] of [[23,[0,212,239,.26]],[11,'#00bcd4']] as const){
          beacon.add(new Graphic({geometry:obs,symbol:{type:'simple-marker',size,color:typeof color==='string'?color:[...color],
            outline:{color:'#ffffff',width:size===11?2:1}}}));
        }
        const start=voxel(a),angle=Math.PI/180;
        const flatZ=input.floor-this.floor-input.offset;
        const mask=grid && map.ground?.layers?.length===0 && Math.abs(start[2]-flatZ)<12 ? new Uint8Array(radius+3):undefined;
        const packed=this.packed;
        const columns=packed && mask?flatColumns(start,flatZ,radius):undefined;
        const cells=new Uint8Array(360*radius/2); // 0 unknown, 1 visible, 2 blind
        let j=0,frame=0,cursor=0;
        cleanup.push(()=>cancelAnimationFrame(frame));
        const abort=new AbortController();
        cleanup.push(()=>abort.abort());
        const position=(theta:number,r:number)=>[lon+(a[0]+r*Math.cos(theta))/scale,lat+(a[1]+r*Math.sin(theta))/111320];
        const work=this.progress!;
        const batch=(done:number,total:number)=>{
          if(disposed || this.progress!==work)return;
          work.latest=performance.now();
          if(done===1)work.first=work.latest;
          work.done=done;work.total=total;
        };
        const scene=SceneLOS && view.analyses
          ? sceneSamples(view,SceneLOS,Point,reactive,obs,radius,position,input.ground,abort.signal,batch)
          : Promise.resolve(undefined);
        const finish=async()=>{
          const esri=await scene;
          if(disposed)return;
          const buckets=new Map<number,number[][][]>();
          // Positive voxel hits can support a shadow even without SceneView.
          // Empty voxels alone never establish visibility.
          const fallback=!!grid?.size && !esri?.some(v=>v!=null);
          let blind=0,known=0;
          for(let k=0;k<360;k++){
            const theta=k*angle;
            let last=-1,from=0;
            for(let r=1;r<=radius+1;r+=2){
              let code=-1;
              if(r<=radius){
                const state=cells[(k*radius+r-1)/2];
                const sample=esri?.[Math.floor(k/4)*Math.ceil(radius/10)+Math.floor(r/10)];
                // Use one area mask for both the overlay and its legend.
                if((sample!=null && state!==0) || (fallback && state===2)){
                  const blocked=state===2 || (sample!=null && r>=sample);
                  // Annular area is proportional to the cell's midpoint radius.
                  known+=r;if(blocked)blind+=r;
                  code=(blocked?10:0)+Math.min(7,Math.floor(Math.max(0,r/radius-.8)*40));
                }
              }
              if(code===last)continue;
              if(last>=0){
                const lo=theta-angle/2,hi=theta+angle/2,to=r-1;
                const rings=buckets.get(last)??[];
                rings.push([position(lo,from),position(hi,from),position(hi,to),position(lo,to),position(lo,from)]);
                buckets.set(last,rings);
              }
              from=r-1;last=code;
            }
          }
          for(const [code,rings] of buckets){
            const fade=1-(code%10)/8;
            const color=code>=10?[224,62,79,.32*fade]:[16,184,137,.12*fade];
            layer.add(new Graphic({geometry:{type:'polygon',rings,spatialReference:sr},
              symbol:{type:'simple-fill',color,outline:null}}));
          }
          const full=360*(radius/2)**2;
          this.groundCoverage=100*known/full;
          this.visiblePercent=!fallback && known>=full/2 && esri ? Math.round(100*(known-blind)/known):undefined;
          this.report(fallback && known?'SfM only · Estimated shadows · Visibility unknown':
            !esri?'Scene sampling unavailable · No visibility estimate':
            !known?'No resolved ground sightlines':
            known<full/2?'Below 50% coverage · Visibility estimates hidden':this.partial?'Partial SfM coverage':
            this.enabled&&!grid?'Esri ground samples only':'');
        };
        const sample=()=>{
          if(disposed)return;
          const deadline=performance.now()+3;
          if(columns && packed){
            while(cursor<packed.length){
              const end=Math.min(cursor+8192,packed.length);
              addColumns(columns,packed,objects,cursor,end);
              cursor=end;
              if(performance.now()>=deadline){frame=requestAnimationFrame(sample);return;}
            }
          }
          do{
            const theta=j*angle,dx=Math.cos(theta),dy=Math.sin(theta);
            if(mask && grid)groundRay(grid,start,dx,dy,flatZ,radius,objects,mask,columns);
            for(let r=1;r<=radius;r+=2){
              const x=a[0]+r*dx,y=a[1]+r*dy;
              const z=input.ground(lon+x/scale,lat+y/111320);
              if(z==null)continue;
              const blocked=mask?mask[r]:grid && firstObstacle(grid,start,voxel([x,y,z]),objects);
              cells[(j*radius+r-1)/2]=blocked?2:1;
            }
            j++;
          }while(j<360 && performance.now()<deadline);
          if(j<360){frame=requestAnimationFrame(sample);return;}
          void finish().catch(error=>{if(!disposed){this.report('Ground overlay unavailable');console.warn(error);}});
        };
        frame=requestAnimationFrame(sample);
      }
    }).catch(error=>{
      if(disposed)return;
      this.release?.();this.report(shed?'Ground overlay unavailable':'Esri only · SfM unavailable');console.warn('Obstacle analysis unavailable',error);
    });
  }
}

// ViewshedAnalysisView3D exposes no result raster. Sample public Esri sightlines
// to ground in 4° sectors and 10 m bands, with a bounded number of active targets.
async function sceneSamples(view:__esri.SceneView,LOS:typeof __esri.LineOfSightAnalysis,
  Point:typeof __esri.Point,reactive:typeof __esri.reactiveUtils,observer:__esri.Point,radius:number,
  position:(theta:number,r:number)=>number[],ground:Input['ground'],signal:AbortSignal,batch:(done:number,total:number)=>void){
  const analyses=view.analyses;
  const analysis=new LOS({observer:{position:observer,elevationInfo:{mode:"absolute-height"}}});
  const bands=Math.ceil(radius/10);
  const hits:Array<number|undefined>=new Array(90*bands);
  let timer:ReturnType<typeof setTimeout>|undefined;
  const stop=new AbortController();
  const cancel=()=>stop.abort();
  signal.addEventListener('abort',cancel);
  try{
    analyses.add(analysis);
    timer=setTimeout(cancel,20000);
    const av=await Promise.race([view.whenAnalysisView(analysis),new Promise<never>((_,reject)=>{
      stop.signal.addEventListener('abort',()=>reject(new Error('Viewshed sampling cancelled')),{once:true});
    })]);
    if(stop.signal.aborted)return;
    av.visible=false;
    // Visit every azimuth before moving to the next ring. The coprime
    // stride distributes even the first 60 targets around the observer.
    const order=Array.from({length:hits.length},(_,i)=>
      ((i*37)%90)*bands+Math.floor(i/90));
    const initial=Math.ceil(order.length/60);
    let pending=order;
    for(let pass=0;pass<2 && pending.length;pass++){
      const total=(pass?initial:0)+Math.ceil(pending.length/60);
      for(let first=0;first<pending.length;first+=60){
        if(stop.signal.aborted)return signal.aborted?undefined:hits;
        const indices:number[]=[],targets:__esri.LineOfSightAnalysisTargetProperties[]=[];
        for(const k of pending.slice(first,first+60)){
          const [longitude,latitude]=position((4*Math.floor(k/bands)+1.5)*Math.PI/180,Math.min(radius,10*(k%bands)+10));
          const z=ground(longitude,latitude);
          if(z==null)continue;
          indices.push(k);
          targets.push({elevationInfo:{mode:'absolute-height'},position:new Point({longitude,latitude,z:z+.12,spatialReference:{wkid:4326}})});
        }
        if(targets.length){
          analysis.targets=targets;
          const current=analysis.targets.toArray();
          const read=()=>{
            const results=av.results;
            for(let i=0;i<results.length;i++){
              const result=results.getItemAt(i);
              if(!result)continue;
              const slot=current.findIndex(target=>target===result.target);
              if(slot<0 || slot>=indices.length)continue;
              const key=indices[slot];
              if(result.visible===true){hits[key]=Infinity;continue;}
              const p=result.intersectedLocation;
              if(result.visible!==false || !p)continue;
              const d=Math.hypot((p.longitude!-observer.longitude!)*111320*Math.cos(observer.latitude!*Math.PI/180),
                (p.latitude!-observer.latitude!)*111320);
              if(Number.isFinite(d) && Math.hypot(d,(p.z??observer.z!)-observer.z!)>=observerClearance)
                hits[key]=d;
            }
            return indices.every(k=>hits[k]!=null);
          };
          // A stalled sector must not consume the entire 20 s scene budget.
          const wait=new AbortController();
          const interrupt=()=>wait.abort();
          stop.signal.addEventListener('abort',interrupt);
          const timeout=setTimeout(interrupt,pass?350:600);
          try{
            await reactive.whenOnce(read,{signal:wait.signal});
          }catch(error){
            if(!wait.signal.aborted)throw error;
          }finally{
            clearTimeout(timeout);
            stop.signal.removeEventListener('abort',interrupt);
          }
          if(signal.aborted)return;
          read();
        }
        batch((pass?initial:0)+1+first/60,total);
      }
      pending=pending.filter(k=>hits[k]==null);
    }
    return hits;
  }catch(error){
    if(!signal.aborted)console.warn('Scene visibility sampling incomplete',error);
    return hits.some(v=>v!=null)?hits:undefined;
  }finally{
    clearTimeout(timer);signal.removeEventListener('abort',cancel);
    analyses.remove(analysis);analysis.destroy();
  }
}
