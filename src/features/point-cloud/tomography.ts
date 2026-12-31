import {scanBasis,type Space} from './scanReveal';

type SliceStats={count:number;trees:number;buildings:number;max:number;classified:boolean};
type Source={
  summary?:()=>{rows:readonly {lon:number;lat:number}[];display:import('./pointCloudMapPolicy').CloudDisplay;
    classes?:import('./semanticWorker').Classification;index?:(i:number)=>number};
  cloud:object; image:string; lon:number;lat:number; east:number;north:number;
  shiftLon:number;shiftLat:number; route:unknown; bearing:()=>number;
};
type Frame={basis:NonNullable<ReturnType<typeof scanBasis>>;dir:number[]};

// One clock per widget. Slider readouts subscribe independently of the renderers.
export class Tomography {
  active=false;
  offset=0;
  thickness=5;
  ghost=false;
  private raf?:number;
  private listeners=new Set<()=>void>();
  private anchor?:Source;
  private dir=[0,1];
  private frames=new WeakMap<object,Frame>();
  constructor(private source:()=>Source|undefined,private redraw:()=>void){}
  get running(){return this.raf!==undefined;}
  subscribe(fn:()=>void){
    this.listeners.add(fn);
    return ()=>{this.listeners.delete(fn);};
  }
  private notify(){this.listeners.forEach(fn=>fn());}
  private cancel(){
    if(this.raf!==undefined)cancelAnimationFrame(this.raf);
    this.raf=undefined;
  }
  reset(){
    this.cancel();this.active=false;this.offset=0;
    this.anchor=undefined;this.frames=new WeakMap();
    this.notify();
  }
  toggle(){
    if(this.active)this.reset();
    else if(this.source()){this.active=true;this.offset=0;this.notify();}
    this.redraw();
  }
  scrub(m:number){
    if(!this.active || !Number.isFinite(m))return;
    this.cancel();this.offset=Math.max(-80,Math.min(80,m));this.notify();this.redraw();
  }
  setThickness(m:number){
    if(m!==3 && m!==5 && m!==8)return;
    this.thickness=m;this.notify();this.redraw();
  }
  toggleGhost(){this.ghost=!this.ghost;this.notify();this.redraw();}
  sweep(){
    if(!this.active)return;
    if(this.running){this.cancel();this.notify();return;}
    const start=performance.now(),from=this.offset>=80?-80:this.offset;
    const tick=(now:number)=>{
      if(!this.active || !this.source()){this.reset();this.redraw();return;}
      this.offset=Math.min(80,from+Math.max(0,now-start)*.01);
      this.raf=this.offset<80?requestAnimationFrame(tick):undefined;
      this.notify();this.redraw();
    };
    this.offset=from;this.raf=requestAnimationFrame(tick);this.notify();this.redraw();
  }
  // Only the mounted Tools readout subscribes. No point visits while sweeping.
  watchSummary(receive:(value:SliceStats|undefined)=>void){
    let timer:ReturnType<typeof setTimeout>|undefined;
    let moving=false;
    const update=()=>{
      if(this.running && moving)return;
      moving=this.running;
      clearTimeout(timer);
      receive(undefined);
      if(!this.active || moving)return;
      timer=setTimeout(()=>{
        const s=this.source(),data=s?.summary?.();
        if(!s || !data || !this.active || this.running)return;
        const {rows,display,classes,index}=data;
        if(display.nearGround && !classes)return;
        const angle=s.bearing()*Math.PI/180;
        const shift=s.east*Math.sin(angle)+s.north*Math.cos(angle);
        const dx=111320*Math.cos(s.lat*Math.PI/180)*Math.sin(angle),dy=111320*Math.cos(angle);
        if(!Number.isFinite(dx+dy+s.lon+s.lat))return;
        let count=0,trees=0,buildings=0,max=-Infinity,i=0;
        const step=()=>{
          const deadline=performance.now()+3;
          do {
            const end=Math.min(i+2048,rows.length);
            for(;i<end;i++){
              const p=rows[i],along=(p.lon-s.lon)*dx+(p.lat-s.lat)*dy+shift;
              if(!Number.isFinite(along) || Math.abs(along-this.offset)>this.thickness/2)continue;
              if(classes){
                const j=index?index(i):i,id=classes.classIds[j],h=classes.hag[j];
                if(id===255 && display.hideSky!==false)continue;
                if(id>=1 && id<=4 && ((display.hiddenClasses??0)&(1<<id)))continue;
                if(display.nearGround && !(h<1.5))continue;
                if(display.hagRange && (h<display.hagRange[0] || h>display.hagRange[1]))continue;
                if(id===3)trees++;
                if(id===2)buildings++;
                if(Number.isFinite(h))max=Math.max(max,h);
              }
              count++;
            }
          }while(i<rows.length && performance.now()<deadline);
          if(i<rows.length)timer=setTimeout(step,0);
          else receive({count,trees,buildings,max,classified:!!classes});
        };
        step();
      },120);
    };
    const off=this.subscribe(update);
    update();
    return ()=>{off();clearTimeout(timer);};
  }
  classificationReady(){if(this.active && !this.running)this.notify();}
  sample(space:Space){
    if(!this.active)return;
    const s=this.source();
    if(!s || !Number.isFinite(s.lon+s.lat+s.east+s.north+s.shiftLon+s.shiftLat))return;
    const a=this.anchor;
    if(!a || a.cloud!==s.cloud || a.image!==s.image || a.route!==s.route ||
       a.shiftLon!==s.shiftLon || a.shiftLat!==s.shiftLat || a.lon!==s.lon || a.lat!==s.lat || a.east!==s.east || a.north!==s.north){
      const angle=s.bearing()*Math.PI/180;
      if(!Number.isFinite(angle))return;
      this.dir=[Math.sin(angle),Math.cos(angle)];
      this.anchor={...s};this.frames=new WeakMap();
    }
    const key='reference' in space?space.reference:space.origin;
    const existing=this.frames.get(key);
    if(existing)return existing;
    const {lon,lat}=s,scale=Math.max(.001,111320*Math.cos(lat*Math.PI/180));
    const basis=scanBasis({lon,lat,scale,max:80,
      rawLon:lon+s.shiftLon-s.east/scale,rawLat:lat+s.shiftLat-s.north/111320},space);
    if(!basis)return;
    const frame={basis,dir:this.dir};
    this.frames.set(key,frame);
    return frame;
  }
}
