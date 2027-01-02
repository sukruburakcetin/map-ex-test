// Self-contained for Blob workers. Coordinates are local east/north/up metres.
export type SemanticInput={positions:Float32Array;colors:Uint8Array;trajectoryPoints?:Float32Array};
export function classifyCloud(input:SemanticInput){
  const p=input.positions,c=input.colors,path=input.trajectoryPoints,n=p.length/3;
  const hag=new Float32Array(n),classIds=new Uint8Array(n),confidence=new Uint8Array(n);
  // Exact integer packing for local reconstruction coordinates (±1,000 km).
  // Direct integer addressing for compact clouds, sparse hashes for large extents.
  let ax=Infinity,ay=Infinity,az=Infinity,bx=-Infinity,by=-Infinity,bz=-Infinity;
  for(let j=0;j<p.length;j+=3){
    const x=p[j],y=p[j+1],z=p[j+2];
    ax=Math.min(ax,x);ay=Math.min(ay,y);az=Math.min(az,z);
    bx=Math.max(bx,x);by=Math.max(by,y);bz=Math.max(bz,z);
  }
  const X0=Math.floor(ax/4)*2-4,Y0=Math.floor(ay/4)*2-4,Z0=Math.floor(az/2)-2;
  const width=Math.floor(bx/2)-X0+5,height=Math.floor(by/2)-Y0+5,depth=Math.floor(bz/2)-Z0+3;
  const dense=width*height*depth<=Math.min(4000000,n*16);
  const Y=dense?width:1048576,Z=dense?width*height:Y*Y;
  // Sparse extents often still fit integer keys. Keep the ground grid and
  // trajectory coordinates unchanged, but avoid huge double keys in hot probes.
  const compact=!dense && width*height*depth<0x3fffffff;
  const rowStep=compact?width:Y,plane=compact?width*height:Z;
  const bins=new Uint32Array(dense?Z*depth:0),grid=new Uint32Array(dense?Z:0);
  const keys=new Float64Array(n);
  let used=0;
  const cells=new Map<number,number>(),voxels=new Map<number,number>();
  const cell=new Uint32Array(n),voxel=new Float64Array(n);
  const count=new Uint32Array(n),low=new Float32Array(n),second=new Float32Array(n);
  const third=new Float32Array(n),top=new Float32Array(n),ground=new Float32Array(n);
  const roads=new Set<number>();
  if(path) for(let j=0;j<path.length;j+=2){
    const x=path[j],y=path[j+1];
    if(!Number.isFinite(x+y)) continue;
    // Sample short segments too, without bridging gaps in a sequence.
    const dx=j?path[j-2]-x:0,dy=j?path[j-1]-y:0,len=Math.hypot(dx,dy);
    const steps=len>2 && len<=40 ? Math.ceil(len/2):1;
    for(let s=0;s<steps;s++){
      const a=Math.floor((x+s*dx/steps)/2)-(dense?X0:0),b=Math.floor((y+s*dy/steps)/2)-(dense?Y0:0);
      if(dense && (a<0 || b<0 || a>=width || b>=height))continue;
      for(let u=-4;u<=4;u++) for(let v=-4;v<=4;v++)
        if(u*u+v*v<=16) roads.add(a+u+(b+v)*Y);
    }
  }
  for(let i=0,j=0;i<n;i++,j+=3){
    const x=Math.floor(p[j]/2)-(dense?X0:0),y=Math.floor(p[j+1]/2)-(dense?Y0:0),z=p[j+2];
    if(!Number.isFinite(x+y+z)||(!dense && (Math.abs(x)>=Y/2||Math.abs(y)>=Y/2))||Math.abs(z)>8000){
      classIds[i]=255;continue;
    }
    const key=(x>>1)+(y>>1)*Y;
    let k=dense ? grid[key]-1 : cells.get(key);
    if(k===undefined || k<0){
      k=used++;keys[k]=key;if(dense)grid[key]=k+1;else cells.set(key,k);
      low[k]=second[k]=third[k]=Infinity;top[k]=z;
    }
    cell[i]=k;count[k]++;top[k]=Math.max(top[k],z);
    if(z<low[k]){third[k]=second[k];second[k]=low[k];low[k]=z;}
    else if(z<second[k]){third[k]=second[k];second[k]=z;}
    else if(z<third[k])third[k]=z;
    const id=compact ? x-X0+(y-Y0)*rowStep+(Math.floor(z/2)-Z0)*plane :
      x+y*Y+(Math.floor(z/2)-(dense?Z0:0))*Z;
    voxel[i]=id;if(dense)bins[id]++;else voxels.set(id,(voxels.get(id)??0)+1);
  }
  // Filter isolated low matches. Unsupported elevated cells fall back to
  // the reconstruction floor (z=0) instead of treating a roof as road.
  for(let k=0;k<used;k++){
    if(count[k]>=3 && second[k]-low[k]>.35){
      low[k]=second[k];
      if(count[k]>=5 && third[k]-low[k]>.35) low[k]=third[k];
    }
  }
  for(let k=0;k<used;k++){
    const key=keys[k];
    let sum=0,w=0;
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
      const b=dense ? grid[key+u+v*Y]-1 : cells.get(key+u+v*Y);
      if(b===undefined || b<0 || count[b]<2 || Math.abs(low[b])>5)continue;
      const weight=b===k?4:1;
      sum+=weight*low[b];w+=weight;
    }
    ground[k]=w?sum/w:0;
  }
  const variance=new Float32Array(used),support=new Uint32Array(used);
  for(let i=0;i<n;i++){
    if(classIds[i])continue;
    const k=cell[i],h=hag[i]=p[3*i+2]-ground[k];
    if(Math.abs(h)<.6){variance[k]+=h*h;support[k]++;}
  }
  for(let i=0,j=0;i<n;i++,j+=3){
    if(classIds[i])continue;
    const k=cell[i],h=hag[i],id=voxel[i];
    // Counts fit in 22 bits (1M input limit). Cache a byte plus one and
    // the existing sky test in the spare bits. No second spatial index.
    const mask=0x3fffff,packed=dense?bins[id]:voxels.get(id)??0;
    const density=packed&mask;
    let code=packed>>>22;
    if(!code){
      let near=0,occupied=0;
      if(dense){
        for(let row=id-plane-rowStep;row<=id+plane-rowStep;row+=plane){
          for(let v=row;v<=row+2*rowStep;v+=rowStep){
            const a=bins[v-1]&mask,b=bins[v]&mask,c=bins[v+1]&mask;
            near+=a+b+c;
            occupied+=Number(a>0)+Number(b>0)+Number(c>0);
          }
        }
      }else{
        for(let w=-1;w<=1;w++)for(let v=-1;v<=1;v++){
          const row=id+w*plane+v*rowStep;
          for(let u=-1;u<=1;u++){
            const total=(voxels.get(row+u)??0)&mask;
            near+=total;
            if(total)occupied++;
          }
        }
      }
      // Log support saturates at 32 samples locally / 128 nearby.
      // A dense but disconnected clump has little spatial corroboration.
      const strength=.35*Math.min(1,Math.log2(density)/5)+.65*Math.min(1,Math.log2(near)/7);
      const continuity=.38+.62*Math.min(1,(occupied-1)/6);
      code=(1+Math.round(255*strength*continuity)) | (near<4?512:0);
      const value=(density | (code<<22))>>>0;
      if(dense)bins[id]=value;else voxels.set(id,value);
    }
    if(h>28 && (code&512)){classIds[i]=255;continue;}
    confidence[i]=(code&511)-1;
    if(h<.35){
      if(h>=-.45 && variance[k]<=.09*support[k])classIds[i]=1;
      continue;
    }
    const r=c[j],g=c[j+1],b=c[j+2],green=(2*g-r-b)/(r+g+b+1);
    const span=top[k]-low[k];
    // Relax ExG only for shaded green pixels. Avoid single-channel noise near black.
    const shaded=g>=10 && g<=80 && g>=r+2 && g>=b && green>.045;
    if(shaded || green>.16 || (green>.07 && span>2 && (dense ? bins[id+Z]+bins[id-Z]>0 : voxels.has(id+plane)||voxels.has(id-plane)))){
      classIds[i]=3;continue;
    }
    const street=roads.size>0 && h<=2.4 && roads.has(Math.floor(p[j]/2)-(dense?X0:0)+(Math.floor(p[j+1]/2)-(dense?Y0:0))*Y);
    if(street && (span<4 || density<4) && density<100)classIds[i]=4;
    else if(h>2.2 && (span>2.2 || density>=4))classIds[i]=2;
    else if(h<=2.4)classIds[i]=span>4?2:4;
  }
  return {classIds,hag,confidence};
}
export type Classification=ReturnType<typeof classifyCloud> & {voxels?:Int32Array;floor?:number;rowIds?:Uint16Array;objectIds?:Uint16Array;treeScores?:Uint8Array;treeTrace?:ReturnType<typeof clusterObjects>["treeTrace"];objectCatalog?:Float32Array};
export function semanticSource(){
  return `
  const run=(${classifyCloud.toString()});
  const obstacleKey=${obstacleKey.toString()};
  const occupied=${occupied.toString()};
  const cluster=(${clusterObjects.toString()});
  self.onmessage=function({data}){
    const r=run(data);
    r.voxels=occupied(data.positions,r.classIds,r.hag,obstacleKey);
    // Publish only tree candidates. Raw semantic classes remain available.
    Object.assign(r,cluster(data.positions,r.classIds,r.hag,r.confidence,data.colors,true,true));
    self.postMessage(r,[r.classIds.buffer,r.hag.buffer,r.confidence.buffer,r.voxels.buffer,
      r.objectIds.buffer,r.objectCatalog.buffer,r.treeTrace.geometry.buffer,
      r.treeTrace.vegetation.buffer,r.treeTrace.omitted.buffer]);
  }\n`;
}
// 17 bits per horizontal axis and 14 vertical. Reject overflow instead of wrapping.
export function obstacleKey(x:number,y:number,z:number){
  return x>=-65536 && x<65536 && y>=-65536 && y<65536 && z>=-8192 && z<8192
    ? ((x+65536)*131072+y+65536)*16384+z+8192 : -1;
}
export function occupied(p:Float32Array,classes:Uint8Array,hag:Float32Array,key=obstacleKey){
  const cells=new Map<number,number>();
  const counts=new Uint32Array(classes.length*4);
  let size=0;
  for(let i=0;i<classes.length;i++){
    const c=classes[i];
    if(!(hag[i]>=.45) || (c!==0 && c!==2 && c!==3 && c!==4))continue;
    const k=key(Math.floor(p[3*i]),Math.floor(p[3*i+1]),Math.floor(p[3*i+2]));
    if(!(k>=0))continue;
    let j=cells.get(k);
    if(j===undefined){j=cells.size*4;cells.set(k,j);}
    counts[j+(c===0?0:c-1)]++;
    if(counts[j]+counts[j+1]+counts[j+2]+counts[j+3]===2)size++;
  }
  const out=new Int32Array(size*4);
  let n=0;
  cells.forEach((j,k)=>{
    if(counts[j]+counts[j+1]+counts[j+2]+counts[j+3]<2)return;
    let best=0;
    for(let b=1;b<4;b++)if(counts[j+b]>=counts[j+best])best=b;
    out[n++]=Math.floor(k/2147483648)-65536;
    out[n++]=Math.floor(k/16384)%131072-65536;
    out[n++]=k%16384-8192;
    out[n++]=best===0?0:best+1;
  });
  return out;
}

// Catalog stride 12: min xyz, max xyz, class, form, count, mean confidence,
// local ground Z and representative row. Row zero in the ID buffer means no object.
export function clusterObjects(p:Float32Array,classes:Uint8Array,hag:Float32Array,confidence:Uint8Array,colors?:Uint8Array,hybrid=false,treesOnly=false){
  const n=classes.length,objectIds=new Uint16Array(n),next=new Int32Array(n);
  const cells=new Map<number,number>();
  // Four disjoint 51-bit grids. Leave a margin so neighbours cannot wrap.
  const stride=131072,plane=stride*stride;
  const key=(i:number,combined=false)=>{
    const c=combined?3:classes[i],s=c===3?1.05:.75;
    const x=Math.floor(p[i*3]/s),y=Math.floor(p[i*3+1]/s),z=Math.floor(p[i*3+2]/s);
    if(!(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))<65535))return -1;
    return (((c===0?0:c-1)*stride+z+65536)*stride+y+65536)*stride+x+65536;
  };
  const groups:{score?:number;box:number[];members:number[]}[]=[];
  // Rank one-metre columns by support and height. Suppress weaker peaks
  // within seven metres, then assign samples to the nearest retained peak.
  function crowns(ids:number[],axis:number,mid:number){
    type Peak={x:number;y:number;score:number;points:number[]};
    const columns=new Map<number,Peak>(),seeds=new Map<number,Peak>();
    const hash=(x:number,y:number)=>x*524288+y;
    for(const i of ids){
      const x=Math.floor(p[3*i]),y=Math.floor(p[3*i+1]),k=hash(x,y);
      let cell=columns.get(k);
      if(!cell){cell={x:x+.5,y:y+.5,score:0,points:[]};columns.set(k,cell);}
      cell.score+=1+Math.min(12,hag[i])/6;
    }
    function nearest(x:number,y:number){
      const a=Math.floor(x/4),b=Math.floor(y/4);
      let best:Peak|undefined,d=64;
      for(let u=a-2;u<=a+2;u++)for(let v=b-2;v<=b+2;v++){
        const seed=seeds.get(hash(u,v));if(!seed)continue;
        const r=(seed.x-x)**2+(seed.y-y)**2;
        if(r<d){best=seed;d=r;}
      }
      return {best,d};
    }
    for(const cell of Array.from(columns.values()).sort((a,b)=>b.score-a.score || a.x-b.x || a.y-b.y)){
      if(nearest(cell.x,cell.y).d>=49)seeds.set(hash(Math.floor(cell.x/4),Math.floor(cell.y/4)),cell);
    }
    if(seeds.size===1){
      // A central peak can suppress both ends of a 12–14 m crown.

      return [ids.filter(i=>p[3*i+axis]<mid),ids.filter(i=>p[3*i+axis]>=mid)];
    }
    for(const i of ids)nearest(p[i*3],p[i*3+1]).best!.points.push(i);
    return Array.from(seeds.values(),s=>s.points);
  }
  const minPolePoints=28,minObjectPoints=25;
  function continuousTrunk(heights:Float32Array,ground:number):boolean{
    // Reuse sorted Z values. Include the exact top edge in the last metre.
    const bins=Math.ceil(heights[heights.length-1]-ground-1e-6);
    let previous=ground,lastBin=-1,occupied=0;
    for(let i=0;i<heights.length;i++){
      const z=heights[i];
      if(z-previous>2.5+1e-6)return false;
      previous=z;
      const bin=Math.min(bins-1,Math.floor(z-ground+1e-6));
      if(bin>lastBin){occupied++;lastBin=bin;}
    }
    return occupied>=4 && occupied*100>=55*bins;
  }
  function greenReturn(i:number):boolean{
    if(!colors)return false;
    const j=3*i,r=colors[j],g=colors[j+1],b=colors[j+2];
    const exg=(2*g-r-b)/(r+g+b+1);
    return exg>.07 || (g>=10 && g<=80 && g>=r+2 && g>=b && exg>.045);
  }
  // Report indices refer to original worker rows, never display slots.
  // Share one report across a component and reuse small-component reasons.
  type Report=[string,string][];
  const reports:Report[]=[[]],geometry=new Uint32Array(n),vegetation=new Uint32Array(n);
  const poleReports:Report[]=[];
  const treeTrace={reports,geometry,vegetation,poleReports};
  const failures=new Uint8Array(n);
  const reasons=['No qualifying mid-shaft','Core wider than 1.4 m','Size or support failed','Base above 2.2 m','Interrupted shaft','Surrounding surface'];
  function rejectPole(ids:number[],code:number){for(const i of ids)failures[i]=code;}
  const shared=new Map<string,number>();
  function trace(ids:number[],mixed:boolean,reason:string,details?:Report){
    const key=mixed?'Geometry pass':'Vegetation pass';
    let index=details?undefined:shared.get(key+reason);
    if(index===undefined){
      index=reports.length;
      reports.push([[key,reason],...(details??[])]);
      if(!details)shared.set(key+reason,index);
    }
    const target=mixed?geometry:vegetation;
    for(const i of ids)target[i]=index;
  }
  // Evaluate elevated components across semantic boundaries. XY covariance
  // rejects lines, residual Z variance rejects even tilted planar roofs.
  function crownScore(ids:number[],bottom:number,top:number,details:Report,metrics:{geometry:number}){
    let x=0,y=0,z=0,green=0,high=0;
    for(const i of ids){
      x+=p[i*3];y+=p[i*3+1];z+=p[i*3+2];
      if(greenReturn(i))green++;
      if(hag[i]>=1.8)high++;
    }
    const size=ids.length;
    x/=size;y/=size;z/=size;
    let xx=0,yy=0,zz=0,xy=0,xz=0,yz=0,lower=0,upper=0,nl=0,nu=0;
    const bands=[0,0,0,0],sectors=new Set<number>();
    for(const i of ids){
      const a=p[i*3]-x,b=p[i*3+1]-y,c=p[i*3+2]-z;
      xx+=a*a;yy+=b*b;zz+=c*c;xy+=a*b;xz+=a*c;yz+=b*c;
      const t=(p[i*3+2]-bottom)/(top-bottom),r=a*a+b*b;
      bands[Math.max(0,Math.min(3,Math.floor(t*4)))]++;
      if(t<.2){lower+=r;nl++;}
      else{
        upper+=r;nu++;
        if(r>.16)sectors.add(Math.floor(Math.atan2(b,a)*4/Math.PI)&7);
      }
    }
    const sum=xx+yy,delta=Math.hypot(xx-yy,2*xy),det=xx*yy-xy*xy;
    const minor=Math.sqrt(Math.max(0,sum-delta)/(2*size));
    details.push(['Short-axis spread',minor.toFixed(2)+' m'],
      ['Roundness',sum>0?Math.round(100*Math.sqrt(Math.max(0,sum-delta)/(sum+delta)))+'%':'—'],
      ['Angular sectors',sectors.size+'/8'],['Vertical bands',bands.join(' · ')]);
    const fail=(why:string)=>{details.push(['Shape check',why]);return 0;};
    if(det<=0 || sum-delta<.32*size)return fail('Thin or narrow footprint');
    if(sectors.size<6)return fail('Fewer than 6 sectors');
    if(!nl || !nu)return fail('Missing upper or lower points');
    const roundness=Math.sqrt((sum-delta)/(sum+delta));
    const residual=zz-(yy*xz*xz+xx*yz*yz-2*xy*xz*yz)/det;
    if(hybrid){
      // Test thickness perpendicular to the best horizontal axis after
      // removing its linear trend with height. Tilted panels can have a broad global footprint.
      const angle=Math.atan2(2*xy,xx-yy)/2;
      const dx=-Math.sin(angle),dy=Math.cos(angle);
      let vz=0;
      for(const i of ids){
        const cross=dx*(p[3*i]-x)+dy*(p[3*i+1]-y);
        vz+=cross*(p[3*i+2]-z);
      }
      const depth=Math.sqrt(Math.max(0,minor*minor-vz*vz/(size*Math.max(zz,1e-9))));
      let core=0,rim=0,nc=0,nr=0;
      for(const i of ids){
        const r=(p[3*i]-x)**2+(p[3*i+1]-y)**2;
        if(r*size<sum){core+=hag[i];nc++;}else{rim+=hag[i];nr++;}
      }
      const drop=nc && nr?core/nc-rim/nr:0;
      details.push(['Surface depth',depth.toFixed(2)+' m'],['Center minus edge',drop.toFixed(2)+' m']);
      if(depth<.45)return fail('Thin surface');
      if(drop<-.65)return fail('Hollow center');
    }
    if(roundness<(hybrid ? .40:.5))return fail('Elongated footprint');
    if(residual<.22*size)return fail('Nearly planar surface');
    if(bands.some(n=>n<2))return fail('Sparse vertical band');
    const spread=Math.min(1,Math.sqrt(upper*nl/(nu*Math.max(.001,lower)))/1.5);
    const density=Math.min(1,high/size/.85)*Math.min(1,nu/(4*Math.PI*upper/nu));
    const vertical=Math.min(1,Math.min(...bands)/(.12*size));
    metrics.geometry=25*Math.min(1,roundness/.85)+25*density+20*vertical+10*spread;
    const total=Math.round(25*Math.min(1,roundness/.85)+25*density+20*vertical+20*green/size+10*spread);
    details.push(['Shape check',total+'/100'+(total<60?' · below 60':'')]);
    return total;
  }
  function record(members:number[],c:number,shaft?:{x:number;y:number},streetCore=false,combined=false):void{
    const count=members.length;
    if(count>2500 || count<(shaft?minPolePoints:c===3?10:minObjectPoints)){
      if(c===3)trace(members,combined,count>2500?'Over 2,500 points':'Under 25 points');
      return;
    }
    let x=Infinity,y=x,X=-x,Y=-x,sum=0,ground=0,tall=0;
    const heights=new Float32Array(count);
    for(let j=0;j<count;j++){
      const i=members[j],a=p[3*i],b=p[3*i+1],z=p[3*i+2];
      x=Math.min(x,a);X=Math.max(X,a);y=Math.min(y,b);Y=Math.max(Y,b);
      if(hag[i]>=Math.fround(1.8))tall++;
      heights[j]=z;ground+=z-hag[i];sum+=confidence[i];
    }
    if(X-x>10 || Y-y>10){
      if(c===3)trace(members,combined,'Span exceeds 10 m');
      return;
    }
    ground/=count;
    heights.sort();
    const percentile=(q:number)=>{
      const t=q*(count-1),j=Math.floor(t);
      return heights[j]+(heights[Math.ceil(t)]-heights[j])*(t-j);
    };
    // Keep the measured span of pole candidates.
    const robust=!shaft && (c===3 || count>=20);
    const z=robust?percentile(.05):heights[0],Z=robust?percentile(.95):heights[count-1];
    const h=Z-z,w=Math.max(X-x,Y-y),quality=sum/count;
    // Class 3 with form 0 is selectable vegetation without a permanent dome.
    const sparse=c===3 && count<45;
    let score=0;
    let green=0;
    if(sparse && colors)for(const i of members)if(greenReturn(i))green++;
    let tree=c===3 && (combined || !sparse || (count>=25 && green*100>=65*count)) && Z-ground>=2.2 && Z-ground<=19 && z-ground<=5 &&
      tall*5>=count*2 && h>=2.2 && (z+Z)/2>=ground+1.8;
    if(tree){
      for(let i=1;i<count;i++){
        if(heights[i]-heights[i-1]>4){tree=false;break;}
      }
    }
    if(c===3){
      if(count<25)trace(members,combined,'Under 25 points');
      else{
        if(!sparse && colors)for(const i of members)if(greenReturn(i))green++;
        const details:Report=[['Candidate points',String(count)],['At least 1.8 m',String(tall)],
          ['Green RGB',colors?Math.round(100*green/count)+'%':'Unavailable'],
          ['Horizontal span',w.toFixed(2)+' m'],['Base / top HAG',(z-ground).toFixed(2)+' / '+(Z-ground).toFixed(2)+' m']];
        if(!tree){
          const why=!combined && sparse && green*100<65*count?'Green support below 65%':
            Z-ground<2.2?'Top below 2.2 m':Z-ground>19?'Top above 19 m':z-ground>5?'Base above 5 m':
            tall*5<count*2?'Under 40% elevated':h<2.2?'Crown shorter than 2.2 m':
            (z+Z)/2<ground+1.8?'Center below 1.8 m':'Vertical gap over 4 m';
          trace(members,combined,why,details);
        }else{
          // The vegetation path does not gate on shape in 4.33.
          const metrics={geometry:0};
          const check=crownScore(members,z,Z,details,metrics);
          if(combined)score=check;
          // RGB is measured over the entire grown crown, including non-vegetation rows.
          // At low support require strong geometry without counting the RGB bonus.
          if(hybrid && score>=60){
            const geometryOnly=metrics.geometry;
            details.push(['Without RGB bonus',geometryOnly.toFixed(1)+'/80']);
            const weak=colors && green*100<15*count;
            const borderline=!colors || green*100<30*count;
            if(weak || (borderline && geometryOnly<65)){
              trace(members,true,weak?'Green support below 15%':'Needs stronger geometry',details);
              return;
            }
          }
          trace(members,combined,combined?(score<60?'Rejected by shape':'Passed'):
            'Passed · shape advisory only',details);
        }
      }
    }
    if(combined && (!tree || score<60))return;
    if(tree){
      // Reuse the Z scratch buffer after measuring the crown. Keep actual
      // samples inside the percentile limits and reject long one-sided tails.
      const bounds=(axis:number)=>{
        for(let i=0;i<count;i++)heights[i]=p[3*members[i]+axis];
        heights.sort();
        const q1=percentile(.25),q3=percentile(.75),margin=1.5*(q3-q1);
        let lo=Math.ceil(.05*(count-1)),hi=count-1-lo;
        if(margin>0){
          while(heights[lo]<q1-margin)lo++;
          while(heights[hi]>q3+margin)hi--;
        }
        return [heights[lo],heights[hi]];
      };
      [x,X]=bounds(0);
      [y,Y]=bounds(1);
    }
    if(c===3 && !tree){
      // IDs are assigned only after ranking. Recompute bounds and membership on the core alone.
      const core=members.filter(i=>hag[i]>=1);
      if(!treesOnly && core.length>=minObjectPoints){
        // Only a predominantly non-green core can fall back to street furniture.
        if(colors && core.reduce((n,i)=>n+Number(greenReturn(i)),0)*2>=core.length)return;
        record(core,4,undefined,true);
      }
      return;
    }
    const pole=!!shaft;
    if(shaft){
      const reason=h<3?2:percentile(.05)-ground>2.2+1e-6?3:!continuousTrunk(heights,ground)?4:
        !freestanding(shaft.x,shaft.y,Z-ground)?5:0;
      if(reason){rejectPole(members,reason);return;}
    }
    // Form 0 is also selectable. Gate every non-tree, non-pole entry here.
    if(!shaft && !tree && Math.min(h,Z-ground)<1.2-1e-6)return;
    const compact=streetCore || c!==3 && quality>=.3*255 && w<=4.5 && h>=1.3;
    groups.push({score,box:[x,y,z,X,Y,Z,c,tree?((hybrid ? score<70 : sparse || (combined && score<80))?0:1):pole?2:compact?3:0,count,quality,ground,members[0]],members});
  }
  // Find non-vegetation shafts before semantic components can absorb them.
  // Neighbouring bins let a narrow shaft cross a grid boundary or a Z gap.
  const shafts=new Uint8Array(n);
  const bins=new Map<number,number[]>(),step=.45;
  const hash=(x:number,y:number)=>x*1048576+y;
  for(let i=0;i<n;i++){
    const j=3*i;
    if(classes[i]===1 || classes[i]===255 || !(hag[i]>=.5) || key(i)<0)continue;
    if(colors?greenReturn(i):classes[i]===3)continue;
    const k=hash(Math.floor(p[j]/step),Math.floor(p[j+1]/step));
    const bin=bins.get(k);
    if(bin)bin.push(i);else bins.set(k,[i]);
  }
  // Estimate the top across adjacent cells so a sparse trunk does not need
  // to contain its own tip. Only mid-band returns contribute to connectivity.
  const tops=new Map<number,number>();
  for(const [k,bin] of bins){
    let top=0;
    for(const i of bin)top=Math.max(top,hag[i]);
    tops.set(k,top);
  }
  const cores=new Map<number,{x:number;y:number;mid:number[]}>();
  for(const [k,bin] of bins){
    if(tops.get(k)!<2.2)continue;
    let top=0;
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)
      top=Math.max(top,tops.get(k+hash(a,b))??0);
    const mid=bin.filter(i=>hag[i]>=2.2 && hag[i]<=.72*top+1e-6);
    if(!mid.length)continue;
    let x=0,y=0;
    for(const i of mid){x+=p[3*i];y+=p[3*i+1];}
    cores.set(k,{x:x/mid.length,y:y/mid.length,mid});
  }

  function freestanding(x:number,y:number,topHAG:number){
    const occupied=new Set<string>();
    const center=hash(Math.floor(x/step),Math.floor(y/step));
    const reach=Math.ceil(3.2/step);
    for(let a=-reach;a<=reach;a++)for(let b=-reach;b<=reach;b++){
      const bin=bins.get(center+hash(a,b));
      if(!bin)continue;
      for(const i of bin){
        const h=hag[i];
        if(h<2.2 || h>.72*topHAG+1e-6)continue;
        const dx=p[3*i]-x,dy=p[3*i+1]-y,r2=dx*dx+dy*dy;
        if(r2<1.2**2-1e-6 || r2>3.2**2+1e-6)continue;
        occupied.add(Math.floor(p[3*i])+','+Math.floor(p[3*i+1])+','+Math.floor(h));
        if(occupied.size>=4)return false;
      }
    }
    return true;
  }

  // Keep the original bins intact for ring queries regardless of traversal order.
  const visited=new Set<number>();
  for(const start of cores.keys()){
    if(visited.has(start))continue;
    const pending=[start],joined:number[]=[];
    visited.add(start);
    let x=Infinity,y=x,X=-x,Y=-x;
    while(pending.length){
      const k=pending.pop()!,cell=cores.get(k)!;
      for(const i of cell.mid){
        joined.push(i);
        x=Math.min(x,p[3*i]);X=Math.max(X,p[3*i]);
        y=Math.min(y,p[3*i+1]);Y=Math.max(Y,p[3*i+1]);
      }
      for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
        const key=k+hash(a,b),other=cores.get(key);
        if(!other || visited.has(key))continue;
        if((other.x-cell.x)**2+(other.y-cell.y)**2>.85**2+1e-6)continue;
        visited.add(key);pending.push(key);
      }
    }
    if(Math.max(X-x,Y-y)>1.4+1e-6){rejectPole(joined,1);continue;}
    const cx=(x+X)/2,cy=(y+Y)/2,center=hash(Math.floor(cx/step),Math.floor(cy/step));
    const ids:number[]=[];
    let low=Infinity,high=-Infinity;
    for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
      const bin=bins.get(center+hash(a,b));
      if(!bin)continue;
      for(const i of bin){
        if(shafts[i] || (p[3*i]-cx)**2+(p[3*i+1]-cy)**2>1.15**2+1e-6)continue;
        ids.push(i);
        low=Math.min(low,p[3*i+2]);high=Math.max(high,p[3*i+2]);
      }
    }
    if(ids.length<minPolePoints || ids.length>2500 || high-low<3 ||
       !ids.some(i=>p[i*3+2]>=low+.75 && p[i*3+2]<=high-.75)){rejectPole(ids,2);continue;}
    const before=groups.length;
    record(ids,4,{x:cx,y:cy});
    if(groups.length>before)for(const i of ids)shafts[i]=1;
  }
  // Sparse canopy height model. Work above curb level across semantic
  // boundaries. Poles have first claim and never seed a crown.
  function canopy(){
    type Cell={x:number;y:number;ids:number[];top:number;owner:number};
    const grid=new Map<number,Cell>(),ordered:Cell[]=[];
    for(let i=0;i<n;i++){
      if(shafts[i] || classes[i]===1 || classes[i]>4 || !(hag[i]>=.85 && hag[i]<=19))continue;
      const x=Math.floor(2*p[i*3]),y=Math.floor(2*p[i*3+1]),k=hash(x,y);
      let cell=grid.get(k);
      if(!cell){
        cell={x,y,ids:[],top:0,owner:0};
        grid.set(k,cell);ordered.push(cell);
      }
      cell.ids.push(i);
    }
    for(const cell of ordered){
      cell.ids.sort((a,b)=>hag[a]-hag[b]);
      cell.top=hag[cell.ids[Math.ceil(.9*cell.ids.length)-1]];
    }
    ordered.sort((a,b)=>b.top-a.top || a.x-b.x || a.y-b.y);
    const seeds:Cell[]=[];
    // Reserve supported maxima before growth so neighboring peaks compete.
    for(const cell of ordered){
      if(cell.top<2.2)break;
      let support=0,near=false;
      for(let x=-7;x<=7 && !near;x++)for(let y=-7;y<=7;y++){
        const r=x*x+y*y;
        if(r>49)continue;
        const other=grid.get(hash(cell.x+x,cell.y+y));
        if(!other)continue;
        if(other.owner){near=true;break;}
        if(r<=9 && other.top>=cell.top-1.5)support++;
      }
      if(!near && support>=3)cell.owner=seeds.push(cell);
    }
    const queue=seeds.slice(),parts=seeds.map(()=>[] as number[]);
    for(let j=0;j<queue.length;j++){
      const cell=queue[j],seed=seeds[cell.owner-1],ids=parts[cell.owner-1];
      const floor=Math.max(1.8,seed.top*.46);
      for(const i of cell.ids)if(hag[i]>=floor && hag[i]<=seed.top+1.5)ids.push(i);
      for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++){
        const a=cell.x+x,b=cell.y+y;
        if((a-seed.x)**2+(b-seed.y)**2>81)continue;
        const other=grid.get(hash(a,b));
        if(!other || other.owner || other.top<floor || other.top>cell.top+1.5)continue;
        other.owner=cell.owner;queue.push(other);
      }
    }
    for(const ids of parts){
      if(!ids.length)continue;
      const before=groups.length;
      record(ids,3,undefined,false,true);
      if(groups.length>before)for(const i of ids)shafts[i]=1;
    }
  }
  // Keep the shaft exclusion mask for canopy detection, without publishing poles.
  if(treesOnly)groups.length=0;
  if(hybrid)canopy();
  // Reserve accepted crowns after poles. Unclaimed rows still follow the
  // original per-class clustering, including RGB trees and street objects.
  for(const combined of treesOnly?[]:hybrid?[false]:[true,false]){
    for(let i=0;i<n;i++){
      if((hybrid && classes[i]===3) || shafts[i] || (combined && !(hag[i]>=.85 && hag[i]<=19)) || ![0,2,3,4].includes(classes[i]) || !(hag[i]>=(classes[i]===3 ? .85 : .45)))continue;
      const k=key(i,combined);if(k<0)continue;
      next[i]=cells.get(k)??-1;cells.set(k,i);
    }
    const stack:number[]=[];
    for(const start of cells.keys()){
      const members:number[]=[],first=cells.get(start)!,c=classes[first];
      let x=Infinity,y=x,X=-x,Y=X;
      stack.push(start);
      while(stack.length){
        const k=stack.pop()!,head=cells.get(k);
        if(head===undefined)continue;
        cells.delete(k);
        for(let i=head;i>=0;i=next[i]){
          const a=p[3*i],b=p[3*i+1];
          x=Math.min(x,a);y=Math.min(y,b);
          X=Math.max(X,a);Y=Math.max(Y,b);
          members.push(i);
        }
        for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let d=-1;d<=1;d++){
          const near=k+a+b*stride+d*plane;
          if(cells.has(near))stack.push(near);
        }
      }
      if(combined){
        if(members.length<25 || members.length>2500 || Math.max(X-x,Y-y)>10){
          trace(members,true,members.length<25?'Under 25 points':members.length>2500?'Over 2,500 points':'Span exceeds 10 m');
          continue;
        }
        if(!members.some(i=>classes[i]!==3)){
          trace(members,true,'Vegetation pass only');
          continue;
        }
        const before=groups.length;
        record(members,3,undefined,false,true);
        if(groups.length>before)for(const i of members)shafts[i]=1;
        continue;
      }
      if(c===3 && Math.max(X-x,Y-y)>11){
        const horizontal=X-x>=Y-y;
        for(const part of crowns(members,horizontal?0:1,horizontal?(x+X)/2:(y+Y)/2))record(part,c);
      }else record(members,c);
    }
  }
  // Only inspect residual structures. Never steal rows from trees or extend
  // a fragment to the ground. Forms 4 and 5 are selection-only wireframes.
  function inspectPole(ids:number[],box:number[]):Report{
    const counts=new Uint32Array(reasons.length);
    let reason=0;
    for(const i of ids){
      const r=failures[i];
      if(r && ++counts[r]>counts[reason])reason=r;
    }
    const report:Report=[['Primary pole check',reasons[reason]]];
    function finish(message:string){report.push(['Partial pole check',message]);return report;}
    if(ids.length<28 || ids.length>2500)return finish('Outside 28–2,500 points');
    if(box[5]-box[2]<3.5 || box[5]-box[10]<6)return finish('Insufficient vertical extent');
    // Prefer vertical coverage to density so a crowded crossarm cannot win.
    const columns=new Map<number,{x:number;y:number;n:number;levels:Set<number>}>();
    let best:ReturnType<typeof columns.get>;
    for(const i of ids){
      if(greenReturn(i) || hag[i]<.5)continue;
      const x=p[3*i],y=p[3*i+1],k=hash(Math.round(x/.5),Math.round(y/.5));
      let c=columns.get(k);
      if(!c){c={x:0,y:0,n:0,levels:new Set<number>()};columns.set(k,c);}
      c.x+=x;c.y+=y;c.n++;c.levels.add(Math.floor(hag[i]));
      if(!best || c.levels.size>best.levels.size || (c.levels.size===best.levels.size && c.n>best.n))best=c;
    }
    if(!best || best.levels.size<4)return finish('No vertical column');
    const x=best.x/best.n,y=best.y/best.n;
    const radius=(i:number)=>Math.hypot(p[3*i]-x,p[3*i+1]-y);
    const core=ids.filter(i=>!greenReturn(i) && hag[i]>=.5 && radius(i)<=.36).sort((a,b)=>hag[a]-hag[b]);
    report.push(['Shaft points',String(core.length)]);
    if(core.length<28)return finish('Under 28 shaft points');
    const trim=Math.floor(core.length*.05),segment=core.slice(trim,core.length-trim);
    const z=Float32Array.from(segment,i=>hag[i]),low=z[0],high=z[z.length-1];
    report.push(['Shaft base / top HAG',low.toFixed(2)+' / '+high.toFixed(2)+' m']);
    if(high-low<3.5 || !continuousTrunk(z,low))return finish('Short or interrupted shaft');
    let dx=0,dy=0;
    const quarter=Math.floor(segment.length/4);
    for(let j=0;j<quarter;j++){
      const a=3*segment[j],b=3*segment[segment.length-1-j];
      dx+=p[a]-p[b];dy+=p[a+1]-p[b+1];
    }
    if(Math.hypot(dx,dy)>.28*quarter)return finish('Shaft axis drifts');
    if(!freestanding(x,y,high))return finish('Surrounding surface');
    const arms=new Map<number,number[]>(),sides=new Set<number>();
    let paired=false;
    for(const i of ids){
      const r=radius(i),h=hag[i];
      if(r<.5 || r>2.5 || greenReturn(i))continue;
      if(h>=low && h<low+.6*(high-low))sides.add(Math.floor(h));
      if(h<low+.6*(high-low) || h>high+1 || r<.65)continue;
      const band=Math.round(h*2),dir=Math.round(Math.atan2(p[3*i+1]-y,p[3*i]-x)*4/Math.PI)&7;
      const bins=arms.get(band)??Array(8).fill(0);
      arms.set(band,bins);
      if(++bins[dir]>=2 && bins[(dir+4)&7]>=2)paired=true;
    }
    if(sides.size>=3)return finish('Broad lower surface');
    if(!paired)return finish('No opposing crossarms');
    box[7]=low>=3.5?5:4;
    return finish(box[7]===5?'Elevated · requires pole detection':'Aligned shaft and crossarms');
  }
  // Counting buckets keep selection linear even for many small components.
  const buckets=new Map<number,typeof groups>();
  let max=0;
  for(const group of groups){
    // Reserve priority for confirmed poles when the 700-entry catalog fills.
    const rank=(group.box[7]===2?2501:0)+Math.round(group.members.length*(.5+group.box[9]/510));
    if(!buckets.has(rank))buckets.set(rank,[]);
    buckets.get(rank)!.push(group);max=Math.max(max,rank);
  }
  const objectCatalog=new Float32Array(Math.min(groups.length,700)*12);
  const treeScores=new Uint8Array(objectCatalog.length/12);
  let id=0;
  for(let rank=max;rank>=0 && id<700;rank--){
    const bucket=buckets.get(rank);if(!bucket)continue;
    for(const group of bucket){
      if(group.box[7]===2)poleReports[id]=[['Primary pole check','Passed']];
      else if(group.box[6]===2)poleReports[id]=inspectPole(group.members,group.box);
      treeScores[id]=group.score??0;
      objectCatalog.set(group.box,id++*12);
      for(const i of group.members)objectIds[i]=id;
      if(id===700)break;
    }
  }
  const omitted=new Uint8Array(groups.length>700?n:0);
  if(groups.length>700)for(const group of groups){
    if(!objectIds[group.members[0]])for(const i of group.members)omitted[i]=1;
  }
  return {objectIds,objectCatalog,treeScores,treeTrace:{...treeTrace,omitted}};
}
