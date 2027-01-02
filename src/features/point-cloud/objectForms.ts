import type {Classification} from './semanticWorker';
import type {PointCloudPoint} from '../../utils/pointCloudUtils';
import type {Space} from './scanReveal';

type Matrix=ArrayLike<number>;
type Rows=readonly PointCloudPoint[];
type GL=WebGL2RenderingContext;
const stride=12;

export function treeDiagnostics(trace:Classification['treeTrace'],row:number){
  const rows:[string,string][]=[];
  if(!trace || row<0 || row>=trace.geometry.length)return rows;
  if(trace.omitted[row])rows.push(['Catalog','Outside 700-object limit']);
  for(const index of [trace.geometry[row],trace.vegetation[row]]){
    for(const [name,value] of trace.reports[index]){
      rows.push([rows.some(pair=>pair[0]===name)?'Vegetation · '+name:name,value]);
    }
  }
  return rows;
}

const edges=[0,1,2,3,4,5,6,7,0,2,1,3,4,6,5,7,0,4,1,5,2,6,3,7];
export function pickObject(boxes:Float32Array,o:number[],dir:number[],shown?:Uint8Array){
  let best=Infinity,id=0;
  outer:for(let k=0;k<boxes.length;k+=stride){
    if(shown && !shown[k/stride])continue;
    let enter=0,leave=best;
    for(let j=0;j<3;j++){
      const grounded=boxes[k+7]===2 || boxes[k+6]===3;
      const a=(grounded && j===2?Math.min(boxes[k+10],boxes[k+j]):boxes[k+j])-o[j]-.15;
      const b=boxes[k+j+3]-o[j]+.15;
      const d=dir[j];
      if(Math.abs(d)<1e-10){if(a>0 || b<0)continue outer;continue;}
      enter=Math.max(enter,(d>0?a:b)/d);
      leave=Math.min(leave,(d>0?b:a)/d);
      if(leave<enter)continue outer;
    }
    if(enter<best){best=enter;id=1+k/stride;}
  }
  return id;
}
function mul(a:Matrix,b:Matrix){
  const v=new Float64Array(b.length);
  for(let i=0;i<b.length;i++){
    const r=i%4,j=i-r;
    v[i]=a[r]*b[j]+a[r+4]*b[j+1]+a[r+8]*b[j+2]+a[r+12]*b[j+3];
  }
  return v;
}
function inverse(a:Matrix){
  const t=Array.from({length:4},(_,i)=>Array.from({length:8},(_,j)=>j<4?a[4*j+i]:Number(j-4===i)));
  for(let i=0;i<4;i++){
    for(let j=i+1;j<4;j++)if(Math.abs(t[j][i])>Math.abs(t[i][i]))[t[i],t[j]]=[t[j],t[i]];
    const d=t[i][i];if(!d)return;
    for(let j=0;j<8;j++)t[i][j]/=d;
    for(let j=0;j<4;j++)if(j!==i){
      const s=t[j][i];for(let k=0;k<8;k++)t[j][k]-=s*t[i][k];
    }
  }
  return Float64Array.from({length:16},(_,i)=>t[i%4][4+(i>>2)]);
}
type Scene=Extract<Space,{origin:Float64Array}> & {slots?:Uint32Array;clip?:Uint16Array;metrics?:Float32Array};
// The resident GPU origin is row zero, including scene translation and altitude.
function tripod(p:PointCloudPoint,floor:number,s:Scene){
  const x=p.lon,y=p.lat,z=s.offset,src=new Float64Array([x,y,z,x+1/(111320*Math.cos(y*Math.PI/180)),y,z,x,y+1/111320,z,x,y,z+1]);
  const out=new Float64Array(12);
  if(!s.convert(src,out))return;
  const m=new Float64Array(16);
  for(let i=0;i<3;i++){
    for(let j=0;j<3;j++)m[4*j+i]=out[3+j*3+i]-out[i];
    m[12+i]=(floor-p.alt)*m[8+i];
  }
  m[15]=1;return m;
}
export class ObjectForms {
  private rowIds?:Uint16Array;
  private lookup?:Map<PointCloudPoint,number>;
  private remapped=new WeakMap<Rows,Uint16Array>();
  idsFor(rows:Rows){
    if(!this.rowIds || rows===this.rows)return this.rowIds;
    let ids=this.remapped.get(rows);
    if(!ids){
      if(!this.lookup){
        this.lookup=new Map();
        for(let i=0;i<this.rows.length;i++)if(this.rowIds[i])this.lookup.set(this.rows[i],this.rowIds[i]);
      }
      ids=new Uint16Array(rows.length);
      for(let i=0;i<rows.length;i++)ids[i]=this.lookup.get(rows[i])??0;
      this.remapped.set(rows,ids);
    }
    return ids;
  }
  enabled=false;
  hovered=0;
  selected=0;
  private trace?:Classification['treeTrace'];
  private overlap?:{id:number;value:string};
  vegetationStatus?:string;
  private photoSupport(){
    const frame=this.detections,id=this.selected;
    if(this.vegetationStatus)return this.vegetationStatus;
    if(!frame)return 'Detections unavailable';
    if(this.overlap?.id===id)return this.overlap.value;
    const points:PointCloudPoint[]=[];
    if(this.rowIds && frame.vegetation?.length){
      for(let i=0;i<this.rows.length;i++)if(this.rowIds[i]===id)points.push(this.rows[i]);
    }
    const value=vegetationOverlap(frame,points);
    this.overlap={id,value};
    return value;
  }
  diagnostics(){
    const k=(this.selected-1)*stride;
    if(k<0 || k+11>=this.boxes.length)return [];
    const checks=treeDiagnostics(this.trace,this.boxes[k+11]);
    const pole=this.trace?.poleReports?.[this.selected-1];
    if(pole){
      for(const row of checks)if(row[0]==='Geometry pass')row[0]='Canopy geometry';
      checks.unshift(...pole);
      if(this.boxes[k+7]===5)checks.splice(pole.length,0,['Pole corroboration',this.names.has(this.selected)?'Matched':'No match']);
    }
    checks.unshift(['Mapillary vegetation',this.photoSupport()]);
    const name=this.names.get(this.selected);
    if(name)checks.unshift(['Detection label',name]);
    return checks;
  }
  boxes:Float32Array=new Float32Array(0);
  shown:Uint8Array=new Uint8Array(0);
  rows:Rows=[];
  floor=0;
  private inv?:Float64Array;
  private sign=1;
  private badge?:HTMLElement;
  private svg?:SVGSVGElement;
  private frameButton?:HTMLButtonElement;
  frame?:()=>void;
  private last=-Infinity;
  constructor(public available:()=>boolean,private refresh:(ui:boolean)=>void,private mapItems?:()=>Iterable<MapLabelPoint>){}
  get active(){return this.enabled && this.available();}
  cloudMode:'full'|'dim'|'hide'='dim';
  setCloudMode(mode:typeof this.cloudMode){
    if(mode===this.cloudMode)return;
    this.cloudMode=mode;
    this.refresh(true);
  }
  get cloudFactor(){
    return !this.active || this.cloudMode==='full'?1:this.cloudMode==='dim'?.15:0;
  }
  private detections?:DetectionFrame;
  private names=new Map<number,string>();
  private pending?:ReturnType<typeof setTimeout>;
  setDetections(frame?:DetectionFrame){
    if(frame===this.detections)return;
    this.overlap=undefined;
    this.detections=frame;
    if(this.selected)queueMicrotask(()=>this.refresh(true));
    this.scheduleLabels();
  }
  scheduleLabels(){
    clearTimeout(this.pending);
    if(!this.boxes.length)return;
    const frame=this.detections;
    const changed=this.names.size>0;
    this.names.clear();
    if(!changed && !frame && !this.mapItems)return;
    this.pending=setTimeout(()=>{
      if(frame){
        try{this.names=matchDetectionLabels(this.boxes,this.rows,this.floor,frame);}
        catch{ /* An unloaded viewer image may no longer expose its pose. */ }
      }
      if(this.mapItems)matchMapLabels(this.boxes,this.rows,this.mapItems(),this.names);
      if(!changed && !this.names.size)return;
      if(this.badge && this.hovered)this.badge.textContent=this.label(this.hovered);
      if(this.selected)this.refresh(true);
    },0);
  }
  reset(){
    clearTimeout(this.pending);
    this.names.clear();
    this.frameButton?.remove();this.frameButton=undefined;
    this.rowIds=undefined;this.lookup=undefined;this.remapped=new WeakMap();
    this.hovered=this.selected=0;this.inv=undefined;
    this.badge?.remove();this.badge=undefined;this.svg?.remove();this.svg=undefined;
    this.overlap=undefined;this.trace=undefined;this.boxes=new Float32Array(0);this.rows=[];
  }
  toggle(){
    this.enabled=!this.enabled;this.reset();this.refresh(true);
  }
  sync(data:Classification,rows:Rows,matrix:Matrix,reversed:boolean,shown:Uint8Array){
    if(this.boxes!==data.objectCatalog){
      this.reset();this.rows=rows;this.rowIds=data.rowIds??data.objectIds;this.floor=data.floor??0;
      this.trace=data.treeTrace;this.boxes=data.objectCatalog!;
      this.scheduleLabels();
      queueMicrotask(()=>this.refresh(true));
    }
    this.inv=inverse(matrix);this.sign=reversed?1:-1;this.shown=shown;
    if((this.selected && !shown[this.selected-1]) || (this.hovered && !shown[this.hovered-1])){
      if(!shown[this.selected-1])this.selected=0;
      this.hovered=0;this.badge?.remove();this.svg?.remove();this.svg=undefined;
      queueMicrotask(()=>this.refresh(true));
    }
  }
  detectionName(id:number){return this.names.get(id);}
  label(id:number){
    const k=(id-1)*stride,b=this.boxes;
    const kind=b[k+7]===4?'Probable Utility Pole':b[k+7]===2?'Utility Pole':b[k+6]===3?(b[k+7]===0?'Probable Tree':'Tree'):b[k+6]===2?'Structure':b[k+6]===4 || b[k+7]===3?'Street Object':'Structure';
    if(this.names.has(id) && b[k+6]!==3 && b[k+7]!==2)return this.names.get(id)+' · '+b[k+8]+' pts';
    return (this.names.get(id)??kind)+' · '+(b[k+5]-((b[k+7]===2 || b[k+6]===3)?b[k+10]:b[k+2])).toFixed(1)+' m · '+b[k+8]+' pts';
  }
  pointer(host:HTMLElement,x:number,y:number,click=false){
    if(!this.active || !this.inv || !host.clientWidth || !host.clientHeight)return false;
    const now=performance.now();if(!click && now-this.last<40)return !!this.hovered;
    this.last=now;
    const point=(z:number)=>{
      const v=mul(this.inv!,[2*x/host.clientWidth-1,1-2*y/host.clientHeight,z,1]);
      return [v[0]/v[3],v[1]/v[3],v[2]/v[3]];
    };
    const o=point(this.sign),end=point(0);
    const id=pickObject(this.boxes,o,end.map((v,i)=>v-o[i]),this.shown);
    const changed=id!==this.hovered,locked=this.selected;
    this.hovered=id;
    if(click)this.selected=id===locked?0:id;
    if(changed || locked!==this.selected)this.refresh(click);
    if(!id){this.badge?.remove();return click && !!locked;}
    if(!this.badge){
      this.badge=document.createElement('div');
      this.badge.style.cssText='position:absolute;pointer-events:none;z-index:40;background:#102328ee;color:white;padding:5px 9px;border-radius:5px;font:12px system-ui;white-space:nowrap';
    }
    if(this.badge.parentNode!==host){host.appendChild(this.badge);host.addEventListener('pointerleave',this.leave,{once:true});}
    this.badge.textContent=this.label(id);
    this.badge.style.left=Math.max(0,Math.min(x+12,host.clientWidth-this.badge.offsetWidth))+'px';
    this.badge.style.top=Math.max(0,y-32)+'px';
    return true;
  }
  private leave=()=>{this.badge?.remove();if(this.hovered){this.hovered=0;this.refresh(false);}};
  geo(i:number){
    const b=this.boxes,k=(this.selected-1)*stride,p=this.rows[b[k+11]],ref=this.rows[0];
    // Match the scene outline including the pole's ground anchor.
    const value=(j:number)=>{
      const low=j===2 && (b[k+7]===2 || b[k+6]===3)?b[k+10]:b[k+j],high=b[k+j+3];
      const center=(low+high)/2,half=Math.max(j===2?.05:.15,(high-low)/2);
      return i<0?center:center+((i&(1<<j))?half:-half);
    };
    return [ref.lon+p.rawLon-p.lon+value(0)/(111320*Math.cos(ref.lat*Math.PI/180)),
      ref.lat+p.rawLat-p.lat+value(1)/111320,this.floor+value(2)];
  }
  photo(host:HTMLElement|null,project?:(v:number[])=>Float64Array,samples:ArrayLike<number>[]=[]){
    if(!host || !project || !this.selected || !this.active){
      this.frameButton?.remove();this.svg?.remove();this.svg=undefined;return;
    }
    const points=Array.from({length:8},(_,i)=>project(this.geo(i)));
    const [x,y,,w]=project(this.geo(-1));
    if(this.frame && (w<=0 || Math.max(Math.abs(x),Math.abs(y))>.2*w)){
      if(!this.frameButton){
        const button=this.frameButton=document.createElement('button');
        button.type='button';button.textContent='Frame in photo';
        button.style.cssText='position:absolute;top:12px;left:12px;z-index:12;background:#102328ee;color:white;border:1px solid #ffca35;border-radius:5px;padding:7px 10px;cursor:pointer';
        button.onclick=()=>this.frame?.();
      }
      if(this.frameButton.parentNode!==host)host.appendChild(this.frameButton);
    }else this.frameButton?.remove();
    const path=photoBrackets(samples,points,host.clientWidth,host.clientHeight);
    if(!path){this.svg?.remove();this.svg=undefined;return;}
    const ns='http://www.w3.org/2000/svg';
    if(!this.svg){
      const svg=this.svg=document.createElementNS(ns,'svg');
      svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5;overflow:hidden';
      const line=document.createElementNS(ns,'path'),text=document.createElementNS(ns,'text');
      line.style.cssText='fill:none;stroke:#ffca35;stroke-width:1.75;filter:drop-shadow(0 1px 1px #222)';
      text.style.cssText='fill:white;font:bold 12px system-ui;paint-order:stroke;stroke:#132327;stroke-width:3px';
      svg.append(line,text);
    }
    if(this.svg.parentNode!==host)host.appendChild(this.svg);
    this.svg.children[0].setAttribute('d',path.d);
    const label=this.svg.children[1];
    label.textContent=this.label(this.selected);
    label.setAttribute('x',String(Math.max(5,Math.min(host.clientWidth-220,path.x))));
    label.setAttribute('y',String(Math.max(16,path.y-5)));
  }
}
export function photoBrackets(samples:ArrayLike<number>[],corners:Float64Array[],width:number,height:number){
  const xs:number[]=[],ys:number[]=[];
  for(const p of samples){
    const w=p[3];
    if(!(w>0 && Number.isFinite(w) && Math.max(Math.abs(p[0]),Math.abs(p[1]),Math.abs(p[2]))<=w))continue;
    xs.push(width*(1+p[0]/w)/2);
    ys.push(height*(1-p[1]/w)/2);
  }
  function bounds(values:number[]){
    values.sort((a,b)=>a-b);
    const last=values.length-1;
    if(values.length<12)return [values[0],values[last]];
    let lo=Math.ceil(last*.06),hi=last-lo;
    // A one-sided trail may exceed 6% of the visible samples.
    const q1=values[Math.floor(last*.25)],q3=values[Math.ceil(last*.75)];
    const margin=1.5*(q3-q1);
    if(margin>0){
      while(values[lo]<q1-margin)lo++;
      while(values[hi]>q3+margin)hi--;
    }
    return [values[lo],values[hi]];
  }
  let left:number,top:number,right:number,bottom:number;
  if(xs.length<3){
    const fallback=boxPath(corners,width,height);
    if(!fallback)return;
    left=fallback.x;top=fallback.y;right=fallback.right;bottom=fallback.bottom;
  }else{
    [left,right]=bounds(xs);
    [top,bottom]=bounds(ys);
  }
  const x=Math.max(1,left-6),y=Math.max(1,top-6);
  const r=Math.min(width-1,right+6),b=Math.min(height-1,bottom+6);
  const arm=Math.min(18,(r-x)*.32,(b-y)*.32);
  if(!(arm>0))return;
  const d='M'+x+' '+(y+arm)+'v-'+arm+'h'+arm+
    'M'+(r-arm)+' '+y+'h'+arm+'v'+arm+
    'M'+r+' '+(b-arm)+'v'+arm+'h-'+arm+
    'M'+(x+arm)+' '+b+'h-'+arm+'v-'+arm;
  return {x,y,r,b,d};
}
export function boxPath(points:Float64Array[],width:number,height:number){
  let d='',x=Infinity,y=Infinity,right=-Infinity,bottom=-Infinity;
  for(let i=0;i<edges.length;i+=2){
    const a=points[edges[i]],b=points[edges[i+1]];
    let lo=0,hi=1;
    for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
      const u=a[3]+sign*a[axis],v=b[3]+sign*b[axis];
      if(u<0 && v<0)hi=-1;
      else if(u<0)lo=Math.max(lo,u/(u-v));
      else if(v<0)hi=Math.min(hi,u/(u-v));
    }
    if(lo>hi)continue;
    for(const t of [lo,hi]){
      const at=(j:number)=>a[j]+t*(b[j]-a[j]);
      const X=width*(1+at(0)/at(3))/2,Y=height*(1-at(1)/at(3))/2;
      if(!Number.isFinite(X+Y))return;
      d+=(t===lo?'M':'L')+X.toFixed(1)+' '+Y.toFixed(1);x=Math.min(x,X);y=Math.min(y,Y);right=Math.max(right,X);bottom=Math.max(bottom,Y);
    }
  }
  return d?{d,x,y,right,bottom}:undefined;
}
export function clipPoint(view:Matrix,projection:Matrix,v:number[]){
  return mul(projection,mul(view,[...v,1]));
}

const vertex=`#version 300 es
layout(location=0) in vec3 vertex;
layout(location=1) in vec3 center;
layout(location=2) in vec3 extent;
layout(location=3) in float id;
uniform mat4 mvp,eye;
uniform float form,hovered,selected;
out vec4 color;
out vec3 normal,ray;
out float height;
void main(){
  vec4 p=vec4(center+vertex*extent,1.);
  gl_Position=mvp*p;
  normal=mat3(eye)*(vertex/extent);
  ray=(eye*p).xyz;
  height=vertex.z;
  color=form==1.?vec4(.04,.76,.46,.25):form==2.?vec4(1.,.64,.08,.7):vec4(.04,.68,.95,.45);
  if(id==selected || id==hovered)color=vec4(id==selected?vec3(1.,.72,.03):vec3(.01,.92,1.),form==1.?.38:.9);
}`;
const fragment=`#version 300 es
precision highp float;
in vec4 color;
in vec3 normal,ray;
in float height;
uniform float form,opacity;
out vec4 pixel;
void main(){
  vec4 c=color;
  if(form==1.){
    float facing=dot(normalize(normal),normalize(-ray));
    if(facing<0.)discard;
    c.rgb*=.58+.52*smoothstep(-.75,.95,height);
    c.rgb+=.28*pow(1.-clamp(facing,0.,1.),3.);
  }
  if(form==2. && height>.94)c=vec4(1.,.94,.56,.98);
  pixel=vec4(c.rgb,1.)*(c.a*opacity);
}`;
export function geometry(form:number){
  const v:number[]=[],idx:number[]=[];
  if(form===3){
    for(let i=0;i<8;i++)v.push(i&1?1:-1,i&2?1:-1,i&4?1:-1);
    idx.push(...edges);
  }else{
    const rings=form===1?9:1,n=form===1?16:12;
    for(let j=0;j<=rings;j++){
      const angle=Math.PI*(j/rings-.5),r=form===1?Math.cos(angle):1;
      for(let i=0;i<n;i++){
        v.push(r*Math.cos(i*2*Math.PI/n),r*Math.sin(i*2*Math.PI/n),Math.sin(angle));
        const a=j*n+i,b=j*n+(i+1)%n;
        if(j<rings){
          if(form!==1 || j>0)idx.push(a,b,a+n);
          if(form!==1 || j+1<rings)idx.push(b,b+n,a+n);
        }
        if(form===2 && j===1 && i>0 && i<n-1)idx.push(n,a,b);
      }
    }
  }
  return {vertices:new Float32Array(v),indices:new Uint16Array(idx)};
}
export function createFormsRenderer(g:GL,compile:(g:GL,v:string,f:string)=>WebGLProgram){
  const shader=compile(g,vertex,fragment);
  const batches=[1,2,3].map(form=>{
    const vao=g.createVertexArray(),v=g.createBuffer(),e=g.createBuffer(),instances=g.createBuffer();
    if(!vao || !v || !e || !instances)throw Error('Object buffers unavailable');
    const mesh=geometry(form);
    g.bindVertexArray(vao);
    g.bindBuffer(g.ARRAY_BUFFER,v);g.bufferData(g.ARRAY_BUFFER,mesh.vertices,g.STATIC_DRAW);
    g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,0,0);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,e);g.bufferData(g.ELEMENT_ARRAY_BUFFER,mesh.indices,g.STATIC_DRAW);
    g.bindBuffer(g.ARRAY_BUFFER,instances);
    for(let i=1;i<=3;i++){
      g.enableVertexAttribArray(i);g.vertexAttribPointer(i,i===3?1:3,g.FLOAT,false,28,(i-1)*12);
      g.vertexAttribDivisor(i,1);
    }
    return {form,vao,v,e,instances,count:mesh.indices.length,values:new Float32Array(700*7),size:0};
  });
  let cached:Float32Array|undefined,origin:Float64Array|undefined,model:Float64Array|undefined;
  let shown=new Uint8Array(0),lastKey='',wireKey=-1;
  const loc=(s:string)=>g.getUniformLocation(shader,s);
  const u={eye:loc('eye'),mvp:loc('mvp'),form:loc('form'),hovered:loc('hovered'),selected:loc('selected'),opacity:loc('opacity')};
  return {
    dispose(){
      for(const b of batches){g.deleteVertexArray(b.vao);for(const v of [b.v,b.e,b.instances])g.deleteBuffer(v);}
      g.deleteProgram(shader);
    },
    draw(controller:ObjectForms,data:Classification,rows:Rows,s:Scene,view:Matrix,projection:Matrix,reversed:boolean,
      opacity:number,key:string,accept:(k:number,model:Float64Array)=>boolean){
      const boxes=data.objectCatalog!;
      if(origin!==s.origin || cached!==boxes){
        origin=s.origin;cached=boxes;model=tripod(rows[0],data.floor??0,s);
        shown=new Uint8Array(boxes.length/stride);lastKey='';
      }
      if(!model)return;
      if(lastKey!==key){
        lastKey=key;wireKey=-1;shown.fill(0);
        for(const b of batches)b.size=0;
        for(let k=0;k<boxes.length;k+=stride){
          if(boxes[k+6]!==3 || !accept(k,model))continue;
          shown[k/stride]=1;
          const form=boxes[k+7];if(form!==1)continue;
          const b=batches[0],z=boxes[k+2];
          b.values.set([(boxes[k]+boxes[k+3])/2,(boxes[k+1]+boxes[k+4])/2,(z+boxes[k+5])/2,
            Math.min(6,Math.max(.05,(boxes[k+3]-boxes[k])/2)),
            Math.min(6,Math.max(.05,(boxes[k+4]-boxes[k+1])/2)),
            Math.max(.05,(boxes[k+5]-z)/2),k/stride+1],7*b.size++);
        }
        for(const b of batches)if(b.size){
          g.bindBuffer(g.ARRAY_BUFFER,b.instances);
          g.bufferData(g.ARRAY_BUFFER,b.values.subarray(0,b.size*7),g.DYNAMIC_DRAW);
        }
      }
      const eye=mul(view,model),mvp=mul(projection,eye);
      controller.sync(data,rows,mvp,reversed,shown);
      // The third batch holds at most two outlines. Pointer changes never
      // rebuild the canopy or pole buffers.
      const wire=batches[2],lock=controller.selected,hover=controller.hovered;
      if(wireKey!==lock*1024+hover){
        wireKey=lock*1024+hover;wire.size=0;
        for(const id of [lock,hover===lock?0:hover]){
          if(!id || !shown[id-1])continue;
          const k=(id-1)*stride;
          const z=boxes[k+7]===2 || boxes[k+6]===3?boxes[k+10]:boxes[k+2];
          wire.values.set([(boxes[k]+boxes[k+3])/2,(boxes[k+1]+boxes[k+4])/2,(z+boxes[k+5])/2,
            Math.max(.15,(boxes[k+3]-boxes[k])/2),Math.max(.15,(boxes[k+4]-boxes[k+1])/2),
            Math.max(.05,(boxes[k+5]-z)/2),id],wire.size++*7);
        }
        if(wire.size){
          g.bindBuffer(g.ARRAY_BUFFER,wire.instances);
          g.bufferData(g.ARRAY_BUFFER,wire.values.subarray(0,wire.size*7),g.DYNAMIC_DRAW);
        }
      }
      g.useProgram(shader);g.enable(g.DEPTH_TEST);g.depthMask(false);
      g.uniformMatrix4fv(u.mvp,false,new Float32Array(mvp));g.uniformMatrix4fv(u.eye,false,new Float32Array(eye));
      g.uniform1f(u.hovered,controller.hovered);g.uniform1f(u.selected,controller.selected);g.uniform1f(u.opacity,opacity);
      for(const b of batches)if(b.size){
        g.bindVertexArray(b.vao);g.uniform1f(u.form,b.form);
        g.drawElementsInstanced(b.form===3?g.LINES:g.TRIANGLES,b.count,g.UNSIGNED_SHORT,0,b.size);
      }
    }
  };
}

// Convert the selected center from reconstruction ENU to Mapillary basic coordinates.
type CameraPose={
  rotation:number[];width:number;height:number;cameraType:string;
  cameraParameters:number[];exifOrientation:number;
};

export function frameCenter(image:CameraPose,v:number[]){
  const uv=[0,0];
  return projector(image,true)?.(v[0],v[1],v[2],uv)?uv:undefined;
}

// Prepare the rotation once per photo. Reuse output storage across catalog entries.
function projector(image:CameraPose,framing=false){
  const {rotation,width,height,cameraType,exifOrientation:o}=image;
  if(!rotation || !width || !height)return;
  const t=Math.hypot(...rotation),[a,b,c]=rotation.map(n=>n/(t||1));
  const co=Math.cos(t),si=Math.sin(t),span=Math.max(width,height);
  const [f,k1=0,k2=0]=image.cameraParameters??[];
  return (east:number,north:number,up:number,out:number[])=>{
    const q=(a*east+b*north+c*up)*(1-co);
    const x=east*co+(b*up-c*north)*si+a*q;
    const y=north*co+(c*east-a*up)*si+b*q;
    const z=up*co+(a*north-b*east)*si+c*q;
    let u:number,w:number;
    if(cameraType==='spherical'){
      u=Math.atan2(x,z)/(2*Math.PI);
      // Keep the existing viewer framing convention. Detection latitude uses the XZ plane.
      w=Math.atan2(y,Math.hypot(x,framing?y:z))/(2*Math.PI);
    }else{
      if(z<=0)return false;
      const r=Math.sqrt(x*x+y*y);
      const d=cameraType==='fisheye'?Math.atan2(r,z):r/z;
      const d2=d*d,scale=f*d*(1+k1*d2+k2*d2*d2)/(r||1);
      u=x*scale;w=y*scale;
    }
    u=.5+u*span/width;w=.5+w*span/height;
    out[0]=o===3?1-u:o===6?1-w:o===8?w:u;
    out[1]=o===3?1-w:o===6?u:o===8?1-u:w;
    return u>=0 && u<=1 && w>=0 && w<=1;
  };
}

// One feature per polygon set. Even-odd filling preserves holes and disjoint
// rings. Different detections are unioned so duplicate masks cannot add votes.
type Mask=number[][][];
function insideMask(mask:Mask,x:number,y:number){
  let inside=false;
  for(const ring of mask){
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [a,b]=ring[j],[c,d]=ring[i];
      if((b>y)!==(d>y) && x<a+(y-b)*(c-a)/(d-b))inside=!inside;
    }
  }
  return inside;
}

export function vegetationOverlap(frame:DetectionFrame,points:Rows){
  const masks=frame.vegetation;
  if(!masks?.length){
    if(frame.vegetationCount)return 'No usable geometry · '+frame.vegetationCount+' vegetation labels';
    if(frame.detectionCount===0)return 'No detections returned';
    if(frame.detectionCount)return 'No vegetation label in '+frame.detectionCount+' detections';
    return 'No vegetation polygons';
  }
  const image=frame.image,project=projector(image);
  if(!project || !image.computedLngLat || !Number.isFinite(image.computedAltitude) ||
    (image.cameraType!=='spherical' && !image.cameraParameters?.length))return 'Pose unavailable';
  const {lng,lat}=image.computedLngLat,scale=111320*Math.cos(lat*Math.PI/180);
  const uv=[0,0];
  let total=0,hits=0;
  for(const p of points){
    if(!Number.isFinite(p.alt) || !project((p.rawLon-lng)*scale,(p.rawLat-lat)*111320,p.alt-image.computedAltitude,uv))continue;
    total++;
    if(masks.some(mask=>insideMask(mask,uv[0],uv[1])))hits++;
  }
  return total?Math.round(100*hits/total)+'% · '+hits+'/'+total:'No projected points';
}

export type DetectionFrame={
  vegetation?:Mask[];
  detectionCount?:number;
  vegetationCount?:number;
  image:CameraPose & {computedLngLat:{lng:number;lat:number};computedAltitude:number};
  items:{value:string;x:number;y:number;width:number;height:number}[];
};

function utilityEvidence(value:string){
  return /^(object )?(support )?utility pole$/.test(value.toLowerCase().replace(/[-_]+/g,' '));
}

function detectionLabel(value:string){
  const text=value.toLowerCase().replace(/[-_]+/g,' ').replace(/^object /,'');
  const structure=/^(?:construction )?(?:(?:structure|barrier) )?(building|wall|fence|guard rail|bridge|tunnel)$/.exec(text);
  if(structure){
    const kind=structure[1];
    return {pole:false,structure:true,name:kind[0].toUpperCase()+kind.slice(1)+' (AI)'};
  }
  if(/^(marking|construction|nature|human|void) /.test(text))return;
  if(/^street ?light$/.test(text))return {pole:true,name:'Street light'};
  if(/^(support )?(utility )?pole$/.test(text))return {pole:true,name:'Utility pole (AI)'};
  if(/^(tall sign|sign support|support traffic sign frame)$/.test(text))return {pole:true,name:'Sign support'};
  if(!/\b(warning|regulatory|information|complementary|sign|crossing|box|mailbox|bench|vehicle|car|truck|bus|bicycle|motorcycle|hydrant|traffic light|traffic cone|parking meter|trash can)\b/.test(text))return;
  const short=text.replace(/^vehicle /,'').replace(/^traffic light .*/,'traffic light').replace(/\bg\d+$/g,m=>m.toUpperCase());
  const name=short.replace(/^(warning )?./,m=>m.replace(/\b\w/g,c=>c.toUpperCase()));
  return {pole:false,name};
}

// Match in normalized photo space once per catalog/image pair. No point scans.
export function matchDetectionLabels(b:Float32Array,rows:Rows,floor:number,frame:DetectionFrame){
  const names=new Map<number,string>(),ref=rows[0],{image,items}=frame;
  if(!ref || !items.length || !image?.computedLngLat)return names;
  const project=projector(image);
  if(!project || (image.cameraType!=='spherical' && !image.cameraParameters?.length))return names;
  const {lng,lat}=image.computedLngLat,scale=111320*Math.cos(ref.lat*Math.PI/180);
  const dz=floor-image.computedAltitude;
  type Candidate=DetectionFrame['items'][number] & {name:string;score:number;id:number;structure?:boolean};
  const poles:Candidate[]=[],others:Candidate[]=[];
  for(const item of items){
    const label=detectionLabel(item.value);
    if(!label || !(item.width>0 && item.height>0))continue;
    const group=label.pole?poles:others;
    group.push({structure:label.structure,value:item.value,x:item.x,y:item.y,width:item.width,height:item.height,name:label.name,score:.12,id:0});
  }
  const uv=[0,0];
  objects:for(let k=0;k<b.length;k+=stride){
    const form=b[k+7],cls=b[k+6],pole=form===2 || form>=4;
    if(form===1 || cls===3 || (!pole && form!==3 && cls!==2))continue;
    const group=pole?poles:others,p=rows[b[k+11]];
    if(!group.length || !p)continue;
    // Same reconstruction offset as geo(). Project opposite edges facing the camera.
    const x=(ref.lon+p.rawLon-p.lon-lng)*scale+(b[k]+b[k+3])/2;
    const y=(ref.lat+p.rawLat-p.lat-lat)*111320+(b[k+1]+b[k+4])/2;
    const radius=Math.max(.15,(b[k+3]-b[k])/2,(b[k+4]-b[k+1])/2);
    const distance=Math.sqrt(x*x+y*y);
    if(!(distance>radius))continue;
    const dx=y*radius/distance,dy=-x*radius/distance;
    const base=dz+(form===2?b[k+10]:b[k+2]),tip=dz+b[k+5];
    let left=1,right=0,top=1,bottom=0;
    for(let j=0;j<4;j++){
      if(!project(x+(j&1?dx:-dx),y+(j&1?dy:-dy),j&2?tip:base,uv))continue objects;
      left=Math.min(left,uv[0]);right=Math.max(right,uv[0]);
      top=Math.min(top,uv[1]);bottom=Math.max(bottom,uv[1]);
    }
    if(right-left>.5)continue; // ambiguous panorama seam or oversized structure
    for(const d of group){
      if(d.structure && cls!==2)continue;
      const w=Math.min(right,d.x+d.width)-Math.max(left,d.x);
      const h=Math.min(bottom,d.y+d.height)-Math.max(top,d.y);
      if(w<=0 || h<=0)continue;
      const area=w*h,score=area/((right-left)*(bottom-top)+d.width*d.height-area);
      if(form>=4 && (!utilityEvidence(d.value) || score<.20))continue;
      if(score>d.score){d.score=score;d.id=k/stride+1;}
    }
  }
  for(const d of poles.concat(others).sort((a,b)=>b.score-a.score))
    if(d.id && !names.has(d.id))names.set(d.id,b[(d.id-1)*stride+7]>=4?'Probable Utility Pole (AI)':d.name);
  return names;
}

export type MapLabelPoint={lon:number;lat:number;value:string};

// The map uses aligned positions, unlike the raw reconstruction used for photo projection.
export function matchMapLabels(b:Float32Array,rows:Rows,items:Iterable<MapLabelPoint>,names=new Map<number,string>()){
  const origin=rows[0];
  if(!origin)return names;
  const scale=111320*Math.cos(origin.lat*Math.PI/180);
  const cells=new Map<string,number[]>();
  for(let k=0;k<b.length;k+=stride){
    const form=b[k+7],cls=b[k+6];
    if(form===1 || cls===3 || !(form===2 || form===3 || cls===4 || cls===2) || names.has(k/stride+1))continue;
    for(let x=Math.floor((b[k]-4)/16);x<=Math.floor((b[k+3]+4)/16);x++)
      for(let y=Math.floor((b[k+1]-4)/16);y<=Math.floor((b[k+4]+4)/16);y++){
        const key=x+','+y,cell=cells.get(key);
        if(cell)cell.push(k);else cells.set(key,[k]);
      }
  }
  if(!cells.size)return names;
  const best=new Map<number,{distance:number;name:string}>();
  for(const item of items){
    const x=(item.lon-origin.lon)*scale,y=(item.lat-origin.lat)*111320;
    const candidates=cells.get(Math.floor(x/16)+','+Math.floor(y/16));
    if(!candidates)continue;
    const label=detectionLabel(item.value);
    if(!label)continue;
    let id=0,distance=Infinity,center=Infinity;
    for(const k of candidates){
      if((label.structure && b[k+6]!==2) || label.pole!==(b[k+7]===2 || b[k+7]>=4))continue;
      const dx=Math.max(0,b[k]-x,x-b[k+3]),dy=Math.max(0,b[k+1]-y,y-b[k+4]);
      const d=dx*dx+dy*dy;
      if(d>16.00000001 || d>distance)continue;
      const tie=(2*x-b[k]-b[k+3])**2+(2*y-b[k+1]-b[k+4])**2;
      if(b[k+7]>=4 && (!utilityEvidence(item.value) || tie>9))continue;
      if(d===distance && tie>=center)continue;
      id=k/stride+1;distance=d;center=tie;
    }
    if(id && distance<(best.get(id)?.distance??Infinity))best.set(id,{distance,name:b[(id-1)*stride+7]>=4?'Probable Utility Pole (AI)':label.name});
  }
  for(const [id,match] of best)names.set(id,match.name);
  return names;
}
