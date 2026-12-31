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
export type Classification=ReturnType<typeof classifyCloud> & {voxels?:Int32Array;floor?:number};
export function semanticSource(){
  return 'const run=('+classifyCloud.toString()+');const obstacleKey='+obstacleKey.toString()+';const occupied='+occupied.toString()+';self.onmessage=function(e){const r=run(e.data);r.voxels=occupied(e.data.positions,r.classIds,r.hag,obstacleKey);self.postMessage(r,[r.classIds.buffer,r.hag.buffer,r.confidence.buffer,r.voxels.buffer])}';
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
