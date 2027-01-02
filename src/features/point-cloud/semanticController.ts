import {semanticSource,type Classification} from './semanticWorker';
import type {PointCloudPoint} from '../../utils/pointCloudUtils';

type Rows=readonly PointCloudPoint[];
type Path=readonly {lon:number;lat:number}[];
type Job={failed?:boolean;stop:()=>void;listeners:Set<(result:Classification)=>void>;result?:Classification};
export class SemanticController {
  generation=0;
  private jobs=new Map<Rows,Job>();
  constructor(private path:()=>Path,private floor:()=>number,private ready?:()=>void,private unavailable?:()=>void){}
  cached(rows:Rows){return this.jobs.get(rows)?.result;}
  failed(rows:Rows){return !!this.jobs.get(rows)?.failed;}
  dispose(){
    this.generation++;
    this.jobs.forEach(job=>{job.stop();job.listeners.clear();});
    this.jobs.clear();
  }
  subscribe(rows:Rows,indices:Uint32Array|undefined,receive:(data:Classification)=>void){
    let job=this.jobs.get(rows);
    if(!job){
      job={stop:()=>{},listeners:new Set()};
      this.jobs.set(rows,job);
      this.start(rows,job);
    }
    const current=job;
    let timer:ReturnType<typeof setTimeout>|undefined;
    const deliver=(data:Classification)=>{
      clearTimeout(timer);
      if(!indices){receive(data);return;}
      const classIds=new Uint8Array(indices.length),hag=new Float32Array(indices.length),confidence=new Uint8Array(indices.length);
      const objectIds=data.objectIds && new Uint16Array(indices.length);
      let i=0;
      const reorder=()=>{
        if(!current.listeners.has(deliver) || current.result!==data)return;
        const end=Math.min(indices.length,i+65536);
        for(;i<end;i++){if(objectIds)objectIds[i]=data.objectIds![indices[i]];classIds[i]=data.classIds[indices[i]];hag[i]=data.hag[indices[i]];confidence[i]=data.confidence[indices[i]];}
        if(i<indices.length)timer=setTimeout(reorder,0);
        else receive({...data,classIds,hag,confidence,rowIds:data.objectIds,objectIds});
      };
      timer=setTimeout(reorder,0);
    };
    current.listeners.add(deliver);
    if(current.result)deliver(current.result);
    return ()=>{
      clearTimeout(timer);current.listeners.delete(deliver);
      if(!current.listeners.size){
        current.stop();
        if(this.jobs.get(rows)===current)this.jobs.delete(rows);
      }
    };
  }
  private start(rows:Rows,job:Job){
    if(!rows.length)return;
    if(typeof Worker==='undefined'){job.failed=true;this.unavailable?.();return;}
    let worker:Worker|undefined,timer:ReturnType<typeof setTimeout>|undefined;
    job.stop=()=>{clearTimeout(timer);worker?.terminate();worker=undefined;};
    const fail=(e:unknown)=>{if(this.jobs.get(rows)!==job)return;job.stop();job.failed=true;this.unavailable?.();console.warn('Classification unavailable. Keeping RGB.',e);};
    // Defer construction and pack in short slices after the first RGB draw.
    timer=setTimeout(()=>{
      try {
        const url=URL.createObjectURL(new Blob([semanticSource()],{type:'text/javascript'}));
        try {worker=new Worker(url);} finally {URL.revokeObjectURL(url);}
        worker.onerror=fail;worker.onmessageerror=fail;
        worker.onmessage=({data}:MessageEvent<Classification>)=>{
          if(!worker)return;
          job.stop();data.floor=floor;job.result=data;
          job.listeners.forEach(listener=>listener(data));
          this.ready?.();
        };
        const origin=rows[0],floor=this.floor(),path=this.path();
        const scale=111320*Math.cos(origin.lat*Math.PI/180);
        const positions=new Float32Array(rows.length*3),colors=new Uint8ClampedArray(positions.length);
        const trajectoryPoints=new Float32Array(path.length*2);
        let i=0;
        const pack=()=>{
          try {
            const deadline=performance.now()+3;
            do {
              const end=Math.min(rows.length+path.length,i+4096);
              for(;i<end;i++){
                if(i<rows.length){
                  const p=rows[i],j=i*3;
                  positions[j]=(p.lon-origin.lon)*scale;positions[j+1]=(p.lat-origin.lat)*111320;positions[j+2]=p.alt-floor;
                  colors[j]=p.r;colors[j+1]=p.g;colors[j+2]=p.b;
                } else {
                  const j=i-rows.length,p=path[j];
                  trajectoryPoints[j*2]=(p.lon-origin.lon)*scale;trajectoryPoints[j*2+1]=(p.lat-origin.lat)*111320;
                }
              }
            }while(i<rows.length+path.length && performance.now()<deadline);
            if(i<rows.length+path.length)timer=setTimeout(pack,0);
            else worker?.postMessage({positions,colors:new Uint8Array(colors.buffer),trajectoryPoints},
              [positions.buffer,colors.buffer,trajectoryPoints.buffer]);
          } catch(e){fail(e);}
        };
        pack();
      }catch(e){fail(e);}
    },0);
  }
}
