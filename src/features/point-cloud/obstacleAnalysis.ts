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
type Modules=[typeof __esri.GraphicsLayer,typeof __esri.Graphic,typeof __esri.Point,typeof __esri.reactiveUtils];
export type ViewshedWork={started:number;first:number;latest:number;done:number;total:number};
export class ObstacleAnalysis {
  progress?:ViewshedWork;
  visiblePercent?:number;
  groundCoverage?:number;
  buildingPercent=0;
  inspect=false;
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
  // Compare obstacle settings against one completed scene and terrain sample.
  private baseline?:{key:unknown[];buildings:Buildings;heights:Float64Array;range:number};
  retry(){
    this.baseline=undefined;
    this.previous=[];
    this.notify();
  }
  private previous:unknown[]=[];
  private release?:()=>void;
  private cancelIndex?:()=>void;
  constructor(private load:()=>Promise<Modules>,private notify:()=>void){}
  private report(text:string){
    this.progress=undefined;
    if(text!==this.message){this.message=text;this.notify();}
  }
  dispose(){
    this.baseline=undefined;
    this.release?.();this.release=undefined;
    this.cancelIndex?.();this.cancelIndex=undefined;
    this.unsubscribe?.();this.unsubscribe=undefined;
    this.packed=undefined;this.grid=undefined;this.rows=undefined;this.worker=undefined;this.previous=[];this.frame=[];this.partial=false;
    this.progress=undefined;this.visiblePercent=undefined;this.buildingPercent=0;this.groundCoverage=undefined;this.message='';
  }
  sync(input?:Input){
    if(!input){this.dispose();return;}
    const {view,model,shed,rows,classifier}=input;
    const observer=shed?.viewsheds.getItemAt(0)?.observer;
    const layers=shed?view.map?.allLayers?.toArray().filter(l=>l.visible &&
      ['scene','building-scene','feature','integrated-mesh','integrated-mesh-3dtiles'].includes(l.type))??[]:[];
    const sceneKey=[shed,view,view.map,rows,view.map?.ground,observer?.longitude,observer?.latitude,observer?.z,
      input.floor,input.east,input.north,input.offset,view.map?.ground?.layers?.length,...layers];
    const saved=shed && this.baseline?.key.length===sceneKey.length && this.baseline.key.every((v,i)=>v===sceneKey[i])?this.baseline:undefined;
    this.baseline=saved;
    const worker=this.enabled || (shed && this.worker===classifier)?classifier:undefined;
    const frame=[view,view.map,input.east,input.north,worker?.generation];
    const origin=rows[0],scale=111320*Math.cos(origin.lat*Math.PI/180);
    const lon=origin.lon+input.east,lat=origin.lat+input.north;
    if(this.rows!==rows || this.worker!==worker || frame.some((v,i)=>v!==this.frame[i])){
      this.dispose();this.baseline=saved;this.rows=rows;this.worker=worker;this.frame=frame;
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
    const key=[input.radius,failed,view,view.map,model,model?.observer,target,shed,this.grid,this.enabled,this.objects,input.floor,input.east,input.north,input.offset,this.inspect,...sceneKey.slice(4,8),view.map?.ground?.layers?.length,...layers];
    if(key.length===this.previous.length && key.every((v,i)=>v===this.previous[i]))return;
    const preparing=this.previous[6]===shed && this.previous[0]===input.radius && !this.previous[7] && this.grid;
    const started=preparing && this.progress?this.progress.started:performance.now();
    this.progress=undefined;this.visiblePercent=undefined;this.buildingPercent=0;this.groundCoverage=undefined;this.previous=key;this.release?.();this.release=undefined;
    if(shed){
      this.progress={started,first:0,latest:0,done:0,total:0};
      this.message='Sampling ground visibility…';
      this.notify();
    }else this.report(failed?'Esri only · SfM unavailable':worker&&!this.grid?'Esri only · Preparing SfM':this.enabled&&!worker?'Esri only · SfM unavailable':'');
    if(this.enabled && worker && !failed && !this.grid)return;
    if(!(model?.observer && target) && !shed)return;
    let disposed=false;
    const cleanup:Array<()=>void>=[];
    this.release=()=>{disposed=true;for(const stop of cleanup.reverse())try{stop();}catch{/* SDK view destroyed */}};
    const grid=this.enabled?this.grid:undefined,objects=this.objects;
    this.load().then(async ([Layer,Graphic,Point,reactive])=>{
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
      if(model && ground==null && grid){this.report('Esri only · Terrain unavailable');return;}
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
        const flatZ=input.floor-this.floor-input.offset+.12;
        const mask=grid && map.ground?.layers?.length===0 && Math.abs(start[2]-flatZ)<12 ? new Uint8Array(radius+3):undefined;
        const packed=this.packed;
        const columns=packed && mask?flatColumns(start,flatZ,radius):undefined;
        const cells=new Uint8Array(360*radius/2); // 0 unknown, 1 visible, 2 blind
        let j=0,frame=0,cursor=0;
        cleanup.push(()=>cancelAnimationFrame(frame));
        const abort=new AbortController();
        cleanup.push(()=>abort.abort());
        const position=(theta:number,r:number)=>[lon+(a[0]+r*Math.cos(theta))/scale,lat+(a[1]+r*Math.sin(theta))/111320];
        // Independent of the point-cloud acquisition guides.
        const perimeter=Array.from({length:181},(_,i)=>position(i*2*angle,radius));
        layer.add(new Graphic({geometry:{type:'polyline',paths:[perimeter],spatialReference:sr},
          symbol:{type:'simple-line',style:'dash',width:2,color:'#007fba'}}));
        const work=this.progress!;
        const batch=(done:number,total:number)=>{
          if(disposed || this.progress!==work)return;
          work.latest=performance.now();
          if(done===1)work.first=work.latest;
          work.done=done;work.total=total;
        };
        // One metre radial samples. Keep the inner terrain unchanged when expanding.
        const heights=saved?.heights.slice()??new Float64Array(360*121).fill(NaN);
        const buildings=saved?.buildings??await buildingGrid(view,obs,scale,abort.signal);
        if(disposed)return;
        // Draw the actual one-metre mask, including any holes, over the roofs.
        if(this.inspect){
          for(const kind of [1,2]){
            const rings:number[][][]=[];
            for(let y=-radius;y<=radius;y++){
              const edge=Math.floor(Math.sqrt(radius*radius-y*y));
              for(let x=-edge;x<=edge;){
                const i=x+120+241*(y+120);
                if(buildings.kind[i]!==kind){x++;continue;}
                const start=x;
                let top=-Infinity;
                while(x<=edge && buildings.kind[x+120+241*(y+120)]===kind){
                  const ground=input.ground(obs.longitude!+x/scale,obs.latitude!+y/111320);
                  if(ground!=null)top=Math.max(top,ground+buildings.grid[x+120+241*(y+120)]);
                  x++;
                }
                if(!Number.isFinite(top))continue;
                const point=(east:number,north:number)=>[obs.longitude!+east/scale,obs.latitude!+north/111320,top+.5];
                const l=start-.5,h=x-.5;
                rings.push([point(l,y-.5),point(l,y+.5),point(h,y+.5),point(h,y-.5),point(l,y-.5)]);
              }
            }
            if(rings.length)beacon.add(new Graphic({geometry:{type:'polygon',hasZ:true,rings,spatialReference:sr},
              symbol:{type:'simple-fill',color:kind===1?[251,154,26,.7]:[126,80,235,.7],outline:null}}));
          }
        }
        work.total=360;
        const finish=async()=>{
          const buckets=new Map<number,number[][][]>();
          this.baseline={key:sceneKey,buildings,heights,range:Math.max(radius,saved?.range??0)};
          let blind=0,known=0,interior=0;
          for(let k=0;k<360;k++){
            const theta=k*angle;
            let last=-1,from=0;
            for(let r=1;r<=radius+1;r+=2){
              let code=-1;
              if(r<=radius){
                const state=cells[(k*radius+r-1)/2];
                if(state===3)interior+=r;
                else if(state!==0){
                  const blocked=state===2;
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
          const flat=map.ground?.layers?.length===0;
          // No evidence for a clear view from an assumed plane alone.
          if(!blind && !interior && (flat || (buildings.partial && !grid?.size))){
            this.visiblePercent=undefined;
            this.groundCoverage=0;
            this.report((flat?'Flat ground assumed. ':'')+'Insufficient obstacle data. '+
              (buildings.partial?'Some 3D geometry was unavailable. ':'')+
              (this.enabled?'Refresh after buildings load.':'Enable SfM or refresh after buildings load.'));
            return;
          }
          for(const [code,rings] of buckets){
            const fade=1-(code%10)/8;
            const color=code>=10?[224,62,79,.32*fade]:[16,184,137,.12*fade];
            layer.add(new Graphic({geometry:{type:'polygon',rings,spatialReference:sr},
              symbol:{type:'simple-fill',color,outline:null}}));
          }
          const full=360*(radius/2)**2;
          this.buildingPercent=100*interior/full;
          this.groundCoverage=100*(known+interior)/full;
          this.visiblePercent=known?100*(known-blind)/full:undefined;
          const terrain=flat?'Flat ground assumed':'Terrain';
          const cloud=grid?.size?(this.partial?'partial point cloud':'point cloud'):'';
          const sources=[terrain,cloud,buildings.meshes?'projected 3D surfaces':'',buildings.boxes?'approximate 3D bounds':'',buildings.count?'building footprints':''].filter(Boolean).join(' + ');
          this.report(!known?'No usable terrain paths. Check elevation and observer height.':
            sources+'. '+(this.enabled && !grid?.size?'No point-cloud obstacles included. ':'')+(buildings.partial?'Some building data unavailable. ':
              buildings.count || buildings.meshes || buildings.boxes?'':'No building geometry included. ')+
            'Unmodeled obstacles may block the view.');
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
            let horizon=-Infinity;
            for(let r=0;r<=radius;r++){
              const x=a[0]+r*dx,y=a[1]+r*dy;
              const slot=j*121+r;
              if(!saved || r>saved.range)heights[slot]=input.ground(lon+x/scale,lat+y/111320)??NaN;
              const z=heights[slot];
              // Never infer clear views behind missing terrain.
              if(!Number.isFinite(z) || (!r && a[2]<=z))break;
              if(!r)continue;
              const roof=buildings.grid[Math.round(r*dx)+120+241*(Math.round(r*dy)+120)];
              // Compare the target with earlier terrain only, then extend the horizon.
              if(r%2){
                const target=z+.12;
                const blocked=(target-a[2])/r<=horizon ||
                  (mask?mask[r]:grid && firstObstacle(grid,start,voxel([x,y,target]),objects));
                cells[(j*radius+r-1)/2]=roof>0?3:blocked?2:1;
              }
              horizon=Math.max(horizon,(z+roof-a[2])/r);
            }
            batch(++j,360);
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


// Optional extruded footprints. Query the full supported range once per observer.
// Only explicit metric heights above ground are safe to interpret here.
type Buildings={grid:Float32Array;kind:Uint8Array;meshes:number;boxes:number;count:number;partial:boolean};
async function buildingGrid(view:__esri.SceneView,obs:__esri.Point,scale:number,signal:AbortSignal){
  const result:Buildings={grid:new Float32Array(241*241),kind:new Uint8Array(241*241),meshes:0,boxes:0,count:0,partial:false};
  const lon=obs.longitude!,lat=obs.latitude!;
  const layers=view.map?.allLayers?.toArray()??[];
  const controller=new AbortController();
  const cancel=()=>controller.abort();
  signal.addEventListener('abort',cancel);
  const timer=setTimeout(cancel,5000);
  const area={type:'extent',xmin:lon-121/scale,xmax:lon+121/scale,
    ymin:lat-121/111320,ymax:lat+121/111320,spatialReference:{wkid:4326}} as __esri.Extent;
  const boxes:{left:number;right:number;bottom:number;top:number;height:number}[]=[];
  // Loaded I3S objects expose indexed or unindexed georeferenced triangles.
  // Project their upper envelope instead of extruding the object's entire extent.
  const projectMesh=async(mesh:__esri.Mesh)=>{
    if(mesh?.type!=='mesh')return false;
    await mesh.load({signal:controller.signal});
    const sr=mesh.spatialReference,p=mesh.vertexAttributes.position;
    if(!p || !p.length || mesh.vertexSpace.type!=='georeferenced' || mesh.transform ||
      !(sr.isWGS84 || sr.isWebMercator) || controller.signal.aborted)return false;
    let base=Infinity;
    const local=new Float64Array(p.length);
    for(let i=0;i<p.length;i+=3){
      local[i]=((sr.isWebMercator?p[i]/6378137*180/Math.PI:p[i])-lon)*scale;
      local[i+1]=((sr.isWebMercator?Math.atan(Math.sinh(p[i+1]/6378137))*180/Math.PI:p[i+1])-lat)*111320;
      local[i+2]=p[i+2];
      base=Math.min(base,p[i+2]);
    }
    const components=mesh.components;
    const parts=components?.length?components.map(c=>c.faces):[null];
    let used=false;
    for(const faces of parts){
      const length=faces?.length??p.length/3;
      for(let i=0;i+2<length;i+=3){
        const a=3*(faces?.[i]??i),b=3*(faces?.[i+1]??i+1),c=3*(faces?.[i+2]??i+2);
        const ax=local[a],ay=local[a+1],bx=local[b],by=local[b+1],cx=local[c],cy=local[c+1];
        const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
        if(Math.abs(det)<1e-8)continue;
        const right=Math.min(120,Math.max(ax,bx,cx)),top=Math.min(120,Math.max(ay,by,cy));
        for(let y=Math.max(-120,Math.ceil(Math.min(ay,by,cy)));y<=top;y++){
          for(let x=Math.max(-120,Math.ceil(Math.min(ax,bx,cx)));x<=right;x++){
            const u=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/det;
            const v=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/det;
            if(u< -1e-7 || v< -1e-7 || u+v>1.0000001)continue;
            const z=(1-u-v)*local[a+2]+u*local[b+2]+v*local[c+2]-base;
            if(!(z>.1 && z<1500))continue;
            const index=x+120+241*(y+120);
            result.grid[index]=Math.max(result.grid[index],z);
            result.kind[index]=2;
            used=true;
          }
        }
      }
    }
    return used;
  };
  // LayerView queries use loaded objects. A union extent would fill streets
  // between separate buildings, so request each object's bounds independently.
  const readScene=async(item:__esri.Layer)=>{
    const lv=view.allLayerViews?.find(v=>v.layer===item);
    if(!lv || lv.suspended || !lv.visible){result.partial=true;return;}
    const sources=item.type==='building-scene'?
      (lv as __esri.BuildingSceneLayerView).sublayerViews.toArray().filter(v=>!v.suspended && v.sublayer.visible):
      [lv as __esri.SceneLayerView];
    if(!sources.length)result.partial=true;
    let remaining=256;
    for(const source of sources){
      if(controller.signal.aborted || remaining===0){result.partial=true;break;}
      if(source.updating)result.partial=true;
      const query=source.createQuery();
      query.geometry=area;
      const options={signal:controller.signal};
      const ids=await source.queryObjectIds(query,options);
      if(!ids.length || ids.length>remaining)result.partial=true;
      for(const id of ids.slice(0,remaining)){
        if(controller.signal.aborted){result.partial=true;return;}
        remaining--;
        try{
          const one=source.createQuery();
          one.objectIds=[id];
          if(source.queryFeatures){
            try{
              one.returnGeometry=true;
              const data=await source.queryFeatures(one,options);
              if(data.features.length===1 && await projectMesh(data.features[0].geometry as __esri.Mesh)){
                result.meshes++;
                continue;
              }
            }catch{/* Fall back to this object's bounds only. */}
            one.returnGeometry=false;
          }
          const response=await source.queryExtent(one,options);
          const e=response?.extent as __esri.Extent|undefined;
          if(!e || response.count!==1 || e.zmin==null || e.zmax==null ||
            !(e.spatialReference?.isWGS84 || e.spatialReference?.isWebMercator)){
            result.partial=true;continue;
          }
          const height=e.zmax-e.zmin;
          const merc=e.spatialReference.isWebMercator;
          const x=(v:number)=>((merc?v/6378137*180/Math.PI:v)-lon)*scale;
          const y=(v:number)=>((merc?Math.atan(Math.sinh(v/6378137))*180/Math.PI:v)-lat)*111320;
          const left=Math.max(-120,Math.ceil(x(e.xmin))),right=Math.min(120,Math.floor(x(e.xmax)));
          const bottom=Math.max(-120,Math.ceil(y(e.ymin))),top=Math.min(120,Math.floor(y(e.ymax)));
          if(!(height>0 && height<1500 && left<=right && bottom<=top) ||
            (left<=0 && right>=0 && bottom<=0 && top>=0)){
            result.partial=true;continue;
          }
          boxes.push({left,right,bottom,top,height});
        }catch{result.partial=true;}
      }
    }
  };
  try{
    await Promise.all(layers.map(async item=>{
      if(!item.visible)return;
      if(item.type==='building-scene' || (item.type==='scene' && (item as __esri.SceneLayer).geometryType==='mesh')){
        try{await readScene(item);}catch{result.partial=true;}
        return;
      }
      if(item.type==='integrated-mesh' || item.type==='integrated-mesh-3dtiles')result.partial=true;
      const layer=item as __esri.FeatureLayer;
      if(layer.type!=='feature' || !layer.visible || layer.geometryType!=='polygon' ||
        !/building|bina|footprint/i.test(layer.title??''))return;
      const field=layer.fields?.find(f=>/^(height_m|height_meters|height_metres|building_height_m|hgt_m)$/i.test(f.name));
      if(!field){result.partial=true;return;}
      try{
        const query=layer.createQuery();
        query.geometry=area;
        query.outSpatialReference={wkid:4326} as __esri.SpatialReference;
        query.outFields=[field.name];query.returnGeometry=true;
        const data=await layer.queryFeatures(query,{signal:controller.signal});
        if(controller.signal.aborted){result.partial=true;return;}
        if(data.exceededTransferLimit)result.partial=true;
        for(const feature of data.features){
          const height=Number(feature.attributes[field.name]);
          const polygon=feature.geometry as __esri.Polygon;
          if(!polygon?.rings || (polygon.spatialReference && !polygon.spatialReference.isWGS84) || !(height>0 && height<1500)){result.partial=true;continue;}
          // Even-odd scan conversion preserves courtyards and multipart footprints.
          const edges:number[][][]=polygon.rings.map(ring=>ring.map(([x,y])=>[(x-lon)*scale,(y-lat)*111320]));
          for(let y=-120;y<=120;y++){
            const crossings:number[]=[];
            for(const ring of edges){
              for(let i=0,k=ring.length-1;i<ring.length;k=i++){
                const [x1,y1]=ring[k],[x2,y2]=ring[i];
                if((y1>y)!==(y2>y))crossings.push(x1+(y-y1)*(x2-x1)/(y2-y1));
              }
            }
            crossings.sort((a,b)=>a-b);
            for(let i=1;i<crossings.length;i+=2){
              for(let x=Math.max(-120,Math.ceil(crossings[i-1]));x<=120 && x<crossings[i];x++){
                const index=x+120+241*(y+120);
                result.grid[index]=Math.max(result.grid[index],height);
                result.kind[index]=2;
              }
            }
          }
          result.count++;
        }
      }catch{result.partial=true;}
    }));
  }finally{clearTimeout(timer);signal.removeEventListener('abort',cancel);}
  // Defer bounds until all layers finish so a duplicate rectangle cannot
  // fill a mapped courtyard. Overlap is a heuristic across independent layers.
  for(const {left,right,bottom,top,height} of boxes){
    let overlap=0;
    for(let y=bottom;y<=top;y++)for(let x=left;x<=right;x++)
      if(result.kind[x+120+241*(y+120)]===2)overlap++;
    if(overlap>=.25*(right-left+1)*(top-bottom+1))continue;
    for(let y=bottom;y<=top;y++)for(let x=left;x<=right;x++){
      const index=x+120+241*(y+120);
      if(result.kind[index]===2)continue;
      result.grid[index]=Math.max(result.grid[index],height);
      result.kind[index]=1;
    }
    result.boxes++;
  }
  return result;
}
