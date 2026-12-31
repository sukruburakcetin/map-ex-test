import type { CloudColor } from './pointCloudMapPolicy';
import type { CloudArea, PointCloudCorridorBasis } from './pointCloudGeometry';
import type { PointCloudResult, PointCloudFeature } from '../../utils/pointCloudUtils';

export interface ResidentCloud {
  result: PointCloudResult;
  lon: number; lat: number; basis: PointCloudCorridorBasis;
  base: number; east: number; north: number; up: number;
  distance: (lat: number, lon: number, rawLat: number, rawLon: number) => number;
}

// Preserve the committed WGS84 coordinates. Subtract a local origin in double
// precision before converting to floats so street details survive globe scale.
export function trialBuffers(features: Iterable<PointCloudFeature>, count: number, offset: number,
  convert: (src: Float64Array, dest: Float64Array) => unknown, resident?: ResidentCloud) {
  return projectStage(stagePoints(features,count,offset,resident),offset,convert);
}

// Self-contained for Blob workers. Both execution paths use identical math.
function stagePoints(features:Iterable<PointCloudFeature>,count:number,offset:number,
    resident?:ResidentCloud,packed?:Float64Array) {
  const src = new Float64Array(count * 3);
  // Compute the adaptive prefix layout once, then write directly into GPU order.
  const colors = new Uint8Array(count * 3);
  const metrics = new Float32Array(count * 4);
  const residues = [0,4,2,6,1,5,3,7];
  const starts = new Uint32Array(8);
  let first = 0;
  for (const residue of residues) {
    starts[residue] = first;
    first += Math.ceil((count - residue) / 8);
  }
  const indices=new Uint32Array(count), slots=new Uint32Array(count);
  const clip = resident ? new Uint16Array(count * 3) : undefined;
  let i = 0;
  if (resident && clip) {
    // Stage from retained data directly. Creating a Graphic or a feature object
    // per point here would make a small initial crop pay for the whole SDK layer.
    const {result,lon,lat,basis:{sinB,cosB},base,east,north,up,distance} = resident;
    const camera = result.computedImageLocation;
    const scale = Math.cos(lat * Math.PI / 180);
    const shiftLon = east / (111320 * scale), shiftLat = north / 111320;
    // Stable counting sort by adaptive tier, then Morton cell. Reuse slots as
    // scratch keys. Four 64x64 grids require 64 KiB regardless of cloud size.
    const spatial=count>=32768;
    if (spatial) {
      let west=Infinity,south=Infinity,eastEdge=-Infinity,northEdge=-Infinity;
      for (let row=0;row<count;row++) {
        const x=packed ? packed[row*9] : result.points[row].lon;
        const y=packed ? packed[row*9+1] : result.points[row].lat;
        west=Math.min(west,x); eastEdge=Math.max(eastEdge,x);
        south=Math.min(south,y); northEdge=Math.max(northEdge,y);
      }
      const sx=64/(eastEdge-west || 1), sy=64/(northEdge-south || 1);
      const spread=(n:number)=>{
        n=(n|(n<<4))&0x0f0f;
        n=(n|(n<<2))&0x3333;
        return (n|(n<<1))&0x5555;
      };
      const bins=new Uint32Array(4*4096);
      for (let row=0;row<count;row++) {
        const x=packed ? packed[row*9] : result.points[row].lon;
        const y=packed ? packed[row*9+1] : result.points[row].lat;
        const tier=row&1 ? 3 : row&2 ? 2 : row&4 ? 1 : 0;
        const key=(tier<<12) | spread(Math.min(63,(x-west)*sx)|0) |
          (spread(Math.min(63,(y-south)*sy)|0)<<1);
        slots[row]=key;
        bins[key]++;
      }
      let cursor=0;
      for (let cell=0;cell<bins.length;cell++) {
        const size=bins[cell];
        bins[cell]=cursor;
        cursor+=size;
      }
      // Retain the previous ordering for coincident points within each cell.
      for (const residue of residues) {
        for (let row=residue;row<count;row+=8) slots[row]=bins[slots[row]]++;
      }
    }
    const channel = (v:number) => Math.min(255,Math.round(v/16)*16);
    for (let row=0; row<count; row++) {
      const j=row*9;
      const p=packed ? {lon:packed[j],lat:packed[j+1],rawLon:packed[j+2],rawLat:packed[j+3],
        alt:packed[j+4],r:packed[j+5],g:packed[j+6],b:packed[j+7],sourceCluster:packed[j+8]} : result.points[row];
      const index = i / 3, slot = spatial ? slots[index] : starts[index % 8]++, k = slot * 3;
      indices[slot] = index;
      slots[index] = slot;
      const z = p.alt - base + up;
      src[i++] = p.lon + shiftLon;
      src[i++] = p.lat + shiftLat;
      src[i++] = z + offset;
      const role = result.reconstructions?.[p.sourceCluster ?? -1]?.relation;
      // Round before Float32 conversion, exactly like the photo height mask.
      const m = slot * 4;
      metrics[m] = z;
      metrics[m+3] = Number((z).toFixed(2));
      metrics[m+1] = Number(distance(camera.lat,camera.lon,p.rawLat,p.rawLon).toFixed(2));
      metrics[m+2] = role === 'capture' ? 0 : role === 'sequence' ? 1 : role === 'component' ? 2 : 3;
      // Low two bits hold the color role. Source numbers are one-based, zero is unknown.
      if (p.sourceCluster != null && p.sourceCluster>=0) metrics[m+2] += 4*(p.sourceCluster+1);
      const r = p.r ?? 160, g = p.g ?? 160, b = p.b ?? 160;
      const normalized = r <= 1 && g <= 1 && b <= 1 && (r > 0 || g > 0 || b > 0);
      colors[k] = channel(normalized ? Math.round(r*255) : r);
      colors[k+1] = channel(normalized ? Math.round(g*255) : g);
      colors[k+2] = channel(normalized ? Math.round(b*255) : b);

      // The controls use whole metres. Encode the smallest inclusive limit in
      // double precision before projection, avoiding float32 boundary drift.
      const dx = (p.lon-lon)*111320*scale, dy = (p.lat-lat)*111320;
      const squared = dx*dx+dy*dy, whole = Math.floor(Math.sqrt(squared));
      clip[k] = Math.min(65535,squared <= (whole+1e-7)**2 ? whole : whole+1);
      clip[k+1] = Math.min(65535,Math.ceil(Math.abs(dx*sinB+dy*cosB)));
      clip[k+2] = Math.min(65535,Math.ceil(Math.abs(dx*cosB-dy*sinB)));
    }
  } else {
    for (const {geometry:g, attributes:a} of features) {
      if (!g || !Number.isFinite(g.longitude) || !Number.isFinite(g.latitude) ||
          !Number.isFinite(g.z) || !/^#[0-9a-f]{6}$/i.test(a.colorCode)) throw Error('Invalid cloud point');
      const original = i / 3;
      const slot = starts[original % 8]++;
      const index = a.pointIndex ?? original;
      indices[slot] = index;
      slots[index] = slot;
      const offset3 = slot * 3;
      // Round before Float32 conversion, exactly like the photo height mask.
      const m = slot * 4;
      metrics[m] = g.z;
      metrics[m+3] = Number((g.z).toFixed(2));
      metrics[m+1] = a.distanceFromCamera ?? 0;
      metrics[m+2] = a.cloudRole === 'capture' ? 0 : a.cloudRole === 'sequence' ? 1 :
        a.cloudRole === 'component' ? 2 : 3;
      metrics[m+2] += 4*(a.cloudSource ?? 0);
      src[i] = g.longitude;
      src[i+1] = g.latitude;
      src[i+2] = g.z + offset;
      const rgb = parseInt(a.colorCode.slice(1), 16);
      colors[offset3] = rgb >> 16;
      colors[offset3+1] = rgb >> 8;
      colors[offset3+2] = rgb;
      i += 3;
    }
  }
  if (!count || i!==src.length) throw Error('Incomplete cloud');
  return {src,colors,metrics,indices,slots,clip};
}

type Stage=ReturnType<typeof stagePoints>;
function projectStage(stage:Stage,offset:number,convert:(src:Float64Array,dest:Float64Array)=>unknown) {
  const {src,colors,metrics,indices,slots,clip}=stage;
  const i=src.length, dest=new Float64Array(i);
  const residues=[0,4,2,6,1,5,3,7];
  if (!convert(src,dest)) throw Error('Cloud projection unavailable');
  const origin = dest.slice(0,3);
  const positions = new Float32Array(i);
  // Resident indices map GPU slots to projection rows. SDK feature IDs may
  // differ from their input rows, so keep the original SDK traversal.
  let out=0;
  const write=(j:number)=>{
    for (let axis=0;axis<3;axis++) {
      positions[out]=dest[j+axis]-origin[axis];
      if (!Number.isFinite(positions[out])) throw Error('Invalid render coordinates');
      out++;
    }
  };
  if (clip) {
    for (let slot=0;slot<indices.length;slot++) write(indices[slot]*3);
  } else {
    for (const start of residues) {
      for (let j=start*3;j<i;j+=24) write(j);
    }
  }
  return {positions,colors,metrics,origin,indices,slots,clip,convert,offset};
}

// Transfer only a disposable snapshot. The viewer and acquisition owners retain
// their original point objects, including when a worker is cancelled or blocked.
async function workerStage(cloud:ResidentCloud,offset:number,signal:AbortSignal):Promise<Stage | undefined> {
  if (signal.aborted || typeof Worker==='undefined') return;
  const {result,distance,basis,lon,lat,east,north,up,base}=cloud;
  const count=result.points.length;
  const script=`
    const stage=${stagePoints.toString()};
    const distance=${distance.toString()};
    onmessage=({data})=>{
      const output=stage([],data.packed.length/9,data.offset,{...data.cloud,distance},data.packed);
      postMessage(output,Object.values(output).map(array=>array.buffer));
    };`;
  let url:string | undefined, worker:Worker | undefined;
  try {
    url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));
    const packed=new Float64Array(count*9);
    for (let start=0;start<count;start+=16384) {
      if (start) await new Promise<void>(resolve=>setTimeout(resolve,0));
      if (signal.aborted) return;
      const end=Math.min(start+16384,count);
      for (let i=start;i<end;i++) {
        const p=result.points[i], j=i*9;
        packed[j]=p.lon; packed[j+1]=p.lat; packed[j+2]=p.rawLon; packed[j+3]=p.rawLat;
        packed[j+4]=p.alt; packed[j+5]=p.r ?? 160; packed[j+6]=p.g ?? 160;
        packed[j+7]=p.b ?? 160; packed[j+8]=p.sourceCluster ?? -1;
      }
    }
    const cloudData={lon,lat,east,north,up,base,basis:{sinB:basis.sinB,cosB:basis.cosB},
      result:{computedImageLocation:{lat:result.computedImageLocation.lat,lon:result.computedImageLocation.lon},
        reconstructions:result.reconstructions?.map(r=>({relation:r.relation}))}};
    const active=worker=new Worker(url);
    return await new Promise<Stage | undefined>(resolve=>{
      const finish=(data?:Stage)=>{
        clearTimeout(timer);
        signal.removeEventListener('abort',cancel);
        resolve(data);
      };
      const cancel=()=>finish();
      const timer=setTimeout(cancel,3500);
      signal.addEventListener('abort',cancel,{once:true});
      active.onerror=event=>{event.preventDefault();cancel();};
      active.onmessageerror=cancel;
      active.onmessage=({data})=>finish(data?.src?.length===count*3 && data.clip?.length===count*3 &&
        data.colors?.length===count*3 && data.metrics?.length===count*4 &&
        data.indices?.length===count && data.slots?.length===count ? data : undefined);
      try { active.postMessage({cloud:cloudData,offset,packed},[packed.buffer]); }
      catch { cancel(); }
    });
  } catch { return; }
  finally {
    worker?.terminate();
    if (url) URL.revokeObjectURL(url);
  }
}

export async function prepareResident(cloud:ResidentCloud,offset:number,
    convert:(src:Float64Array,dest:Float64Array)=>unknown,signal:AbortSignal) {
  const staged=await workerStage(cloud,offset,signal);
  if (signal.aborted) return;
  const data=staged ? projectStage(staged,offset,convert)
    : trialBuffers([],cloud.result.points.length,offset,convert,cloud);
  return {data,worker:!!staged};
}

// Stable GPU slots map to dense photo indices only when the gesture commits.
// The same three comparisons run in the vertex shader for every pass.
export function clipMapping(data: ReturnType<typeof trialBuffers>) {
  const {clip,slots} = data;
  const photo = new Int32Array(slots.length);
  const gpu = new Uint32Array(slots.length);
  let count = 0;
  return {
    update(radius:number, length:number, width:number) {
      if (!clip) throw Error('Missing resident clip data');
      count = 0;
      for (let original=0; original<slots.length; original++) {
        const slot=slots[original], k=slot*3;
        if (clip[k]>radius || clip[k+1]>length || clip[k+2]>width) {
          photo[slot]=-1;
        } else {
          gpu[count]=slot;
          photo[slot]=count++;
        }
      }
      return count;
    },
    photoIndex: (slot:number) => photo[slot] ?? -1,
    gpuSlot: (index:number) => index>=0 && index<count ? gpu[index] : -1
  };
}

export function localView(matrix: readonly number[], origin: Float64Array, result=new Float32Array(16)) {
  result.set(matrix);
  for (let i=0; i<4; i++) {
    result[12+i] = matrix[12+i] + matrix[i]*origin[0] + matrix[i+4]*origin[1] + matrix[i+8]*origin[2];
  }
  return result;
}

// Projected rotation and translation per second, independent of refresh rate.
// The three nested prefixes keep points stable when crossing a speed threshold.
// Choose the density tier from the committed area, but draw a prefix of
// the entire buffer. A tiny crop must retain detail even in a large cloud.
export function gpuDensity(count:number, areaCount=count, onReduction?:()=>void) {
  const limit=areaCount>40000 ? 8 : areaCount>15000 ? 4 : 2;
  let pressure=2, slow=0, quick=0, continuous=false, motionStride=1;
  let previous=0, speed=0, stride=1, lastMotion=0;
  const prior=new Float64Array(12);
  return (camera:__esri.RenderCamera, moving:boolean, now:number) => {
    if (areaCount<5000) return count;
    if (moving) {
      const {eye,center,viewMatrix:m}=camera;
      const dt=now-previous;
      const distance=Math.max(1,Math.hypot(eye[0]-center[0],eye[1]-center[1],eye[2]-center[2]));
      let delta=0;
      for (let i=0;i<12;i++) {
        const value=i<3 ? eye[i] : m[Math.floor((i-3)/3)*4+(i-3)%3];
        delta+=((value-prior[i])/(i<3 ? distance : Math.SQRT2))**2;
        prior[i]=value;
      }
      previous=lastMotion=now;
      const rate=Math.sqrt(delta)*1000/Math.max(dt,1);
      // Use scene draw intervals. Ignore pauses, duplicate timestamps and idle recovery.
      if (!continuous || dt>350 || dt<=0) {
        pressure=2;
        slow=quick=speed=0;
        motionStride=1;
      } else {
        speed=Math.max(rate,speed*Math.exp(-dt/180));
        slow=dt>38 ? slow+1 : 0;
        quick=dt<27 ? quick+1 : 0;
        if (slow>=3) {
          pressure=Math.min(limit,pressure*2);
          slow=0;
        } else if (quick>=10) {
          pressure=Math.max(2,pressure/2);
          quick=0;
        }
      }
      continuous=true;
      // Keep speed hysteresis independent of the frame-time adjustment.
      const fast=speed>(motionStride===8 ? 0.9 : 1.2);
      const normal=speed>(motionStride>=4 ? 0.18 : 0.28);
      motionStride=Math.min(limit,fast ? 8 : normal ? 4 : 2);
      stride=Math.max(motionStride,pressure);
      if (stride>motionStride) onReduction?.();
    } else if (stride>1) {
      continuous=false;
      const elapsed=now-lastMotion;
      if (elapsed>=240) stride=1;
      else if (elapsed>=160) stride=2;
      else if (elapsed>=80) stride=Math.min(4,stride);
    }
    return Math.ceil(count/stride);
  };
}

type PickRequest = {
  region?:{left:number;right:number;top:number;bottom:number;consume:(pixels:Uint8Array)=>void};
  current?:()=>boolean; cancel?:()=>void; pin:boolean; x:number; y:number; radius:number; finish:(index:number)=>void };

export function nearestSlot(pixels:Uint8Array,width:number,x:number,y:number,radius:number,count:number) {
  let best=-1, distance=radius*radius;
  for (let i=0;i<pixels.length;i+=4) {
    const id=pixels[i]+256*pixels[i+1]+65536*pixels[i+2];
    // A partially covered multisample edge mixes the encoded ID with zero.
    if (pixels[i+3]!==255 || !id || id>count) continue;
    const d=(i/4%width+.5-x)**2+(Math.floor(i/4/width)+.5-y)**2;
    if (d<=distance) { best=id-1; distance=d; }
  }
  return best;
}

// Share the opaque pass's depth attachment read-only. A point must match
// the depth it just wrote. No camera movement, scene readback or depth clear.
function idTarget(gl:WebGL2RenderingContext,readDepth:()=>number) {
  const ids=gl.createFramebuffer(), color=gl.createRenderbuffer();
  const resolve=gl.createFramebuffer(), single=gl.createRenderbuffer();
  let key='';
  let transfer:WebGLBuffer|null=null, asyncEnabled=true;
  // Radius is capped at 48 device pixels plus a fractional center.
  const scratch=new Uint8Array(97*97*4);
  const clearColor=new Float32Array(4);
  return {
    destroy() {
      if (transfer) gl.deleteBuffer(transfer);
      gl.deleteFramebuffer(ids); gl.deleteFramebuffer(resolve);
      gl.deleteRenderbuffer(color); gl.deleteRenderbuffer(single);
    },
    read(request:PickRequest,view:__esri.SceneView,count:number,draw:()=>void,complete:(slot:number)=>void) {
      const scene=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
      if (!scene || !ids || !color || !resolve || !single || !view.width || !view.height) return -1;
      const read=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
      const rb=gl.getParameter(gl.RENDERBUFFER_BINDING);
      const [vx,vy,w,h]=gl.getParameter(gl.VIEWPORT);
      const samples=gl.getParameter(gl.SAMPLES);
      const depth=(p:number)=>gl.getFramebufferAttachmentParameter(gl.DRAW_FRAMEBUFFER,gl.DEPTH_ATTACHMENT,p);
      const kind=depth(gl.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE);
      if (kind!==gl.TEXTURE && kind!==gl.RENDERBUFFER) return -1;
      const resource=depth(gl.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME);
      const level=kind===gl.TEXTURE ? depth(gl.FRAMEBUFFER_ATTACHMENT_TEXTURE_LEVEL) : 0;
      const x=vx+request.x*w/view.width,y=vy+h-request.y*h/view.height;
      const radius=Math.min(48,Math.ceil(request.radius*w/view.width));
      const region=request.region;
      const left=Math.max(vx,region ? vx+Math.floor(region.left*w/view.width) : Math.floor(x)-radius);
      const bottom=Math.max(vy,region ? vy+h-Math.ceil(region.bottom*h/view.height) : Math.floor(y)-radius);
      const width=Math.min(vx+w,region ? vx+Math.ceil(region.right*w/view.width) : Math.ceil(x)+radius)-left;
      const height=Math.min(vy+h,region ? vy+h-Math.floor(region.top*h/view.height) : Math.ceil(y)+radius)-bottom;
      if (width<=0 || height<=0) return -1;
      const func=readDepth(), dither=gl.isEnabled(gl.DITHER);
      const scissor=gl.isEnabled(gl.SCISSOR_TEST), box=gl.getParameter(gl.SCISSOR_BOX);
      const pack=gl.getParameter(gl.PACK_ALIGNMENT);
      const rowLength=gl.getParameter(gl.PACK_ROW_LENGTH);
      const skipRows=gl.getParameter(gl.PACK_SKIP_ROWS);
      const skipPixels=gl.getParameter(gl.PACK_SKIP_PIXELS);
      const previousPack=gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
      const storage=(target:WebGLFramebuffer,buffer:WebGLRenderbuffer,n:number)=>{
        gl.bindFramebuffer(gl.FRAMEBUFFER,target);
        gl.bindRenderbuffer(gl.RENDERBUFFER,buffer);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.RGBA8,vx+w,vy+h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,buffer);
      };
      try {
        const next=[vx+w,vy+h,samples].join('/');
        if (key!==next) {
          if (samples) storage(resolve,single,0);
          storage(ids,color,samples);
          key=next;
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER,ids);
        if (kind===gl.TEXTURE) gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,resource,level);
        else gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,resource);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) return -1;
        gl.enable(gl.SCISSOR_TEST); gl.scissor(left,bottom,width,height);
        gl.disable(gl.DITHER);
        gl.depthMask(false); gl.depthFunc(gl.EQUAL);
        gl.clearBufferfv(gl.COLOR,0,clearColor);
        draw();
        if (samples) {
          gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,resolve);
          gl.blitFramebuffer(left,bottom,left+width,bottom+height,left,bottom,left+width,bottom+height,gl.COLOR_BUFFER_BIT,gl.NEAREST);
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER,resolve);
        }
        const pixels=region ? new Uint8Array(width*height*4) : scratch.subarray(0,width*height*4);
        const decode=()=>{
          if (!region) return nearestSlot(pixels,width,x-left,y-bottom,radius,count);
          region.consume(pixels);
          return -1;
        };
        gl.pixelStorei(gl.PACK_ALIGNMENT,1);
        if (rowLength) gl.pixelStorei(gl.PACK_ROW_LENGTH,0);
        if (skipRows) gl.pixelStorei(gl.PACK_SKIP_ROWS,0);
        if (skipPixels) gl.pixelStorei(gl.PACK_SKIP_PIXELS,0);
        if ((region || !request.pin) && asyncEnabled && gl.fenceSync && gl.getBufferSubData) {
          const allocate=!transfer;
          transfer ??= gl.createBuffer();
          if (transfer) {
            gl.bindBuffer(gl.PIXEL_PACK_BUFFER,transfer);
            if (allocate || region) {
              const bytes=Math.max(scratch.byteLength,pixels.byteLength);
              gl.bufferData(gl.PIXEL_PACK_BUFFER,bytes,gl.STREAM_READ);
              asyncEnabled=gl.getBufferParameter(gl.PIXEL_PACK_BUFFER,gl.BUFFER_SIZE)===bytes;
            }
            if (asyncEnabled) {
              gl.readPixels(left,bottom,width,height,gl.RGBA,gl.UNSIGNED_BYTE,0);
              const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
              if (fence) {
                gl.flush();
                let timer:ReturnType<typeof setTimeout>;
                request.cancel=()=>{
                  clearTimeout(timer); gl.deleteSync(fence);
                  if (region && transfer) { gl.deleteBuffer(transfer); transfer=null; }
                };
                const poll=()=>{
                  if (gl.isContextLost() || view.stationary===false || request.current?.()===false) return complete(-1);
                  try {
                    const status=gl.clientWaitSync(fence,0,0);
                    if (status===gl.TIMEOUT_EXPIRED) { timer=setTimeout(poll,4); return; }
                    if (status===gl.WAIT_FAILED) { asyncEnabled=false; return complete(-1); }
                    // ArcGIS may have changed bindings since the render pass.
                    const prior=gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
                    try {
                      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,transfer);
                      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,pixels);
                    } finally { gl.bindBuffer(gl.PIXEL_PACK_BUFFER,prior); }
                    complete(decode());
                  } catch { asyncEnabled=false; complete(-1); }
                };
                timer=setTimeout(poll,0);
                return undefined;
              }
              asyncEnabled=false;
            }
          }
        }
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
        gl.readPixels(left,bottom,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        return decode();
      } finally {
        gl.bindFramebuffer(gl.FRAMEBUFFER,ids);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,null);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,scene); gl.bindFramebuffer(gl.READ_FRAMEBUFFER,read);
        gl.bindRenderbuffer(gl.RENDERBUFFER,rb);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER,previousPack);
        gl.pixelStorei(gl.PACK_ALIGNMENT,pack);
        if (rowLength) gl.pixelStorei(gl.PACK_ROW_LENGTH,rowLength);
        if (skipRows) gl.pixelStorei(gl.PACK_SKIP_ROWS,skipRows);
        if (skipPixels) gl.pixelStorei(gl.PACK_SKIP_PIXELS,skipPixels);
        gl.depthMask(true); gl.depthFunc(func);
        if (dither) gl.enable(gl.DITHER);
        gl.scissor(box[0],box[1],box[2],box[3]);
        if (!scissor) gl.disable(gl.SCISSOR_TEST);
      }
    }
  };
}

// Bound contiguous GPU slots so adaptive prefixes, depth ties and gl_VertexID stay intact.
const blockSize=2048;
const lassoBlockSize=blockSize/8;
export function cloudBlockBounds(positions:Float32Array,size=blockSize) {
  const bounds=new Float64Array(Math.ceil(positions.length/(3*size))*6);
  for (let start=0,b=0;start<positions.length;start+=3*size,b+=6) {
    const end=Math.min(positions.length,start+3*size);
    let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
    for (let i=start;i<end;i+=3) {
      x=Math.min(x,positions[i]); X=Math.max(X,positions[i]);
      y=Math.min(y,positions[i+1]); Y=Math.max(Y,positions[i+1]);
      z=Math.min(z,positions[i+2]); Z=Math.max(Z,positions[i+2]);
    }
    bounds[b]=x; bounds[b+1]=y; bounds[b+2]=z;
    bounds[b+3]=X; bounds[b+4]=Y; bounds[b+5]=Z;
  }
  return bounds;
}

/** Conservative screen rectangle test in homogeneous coordinates. A block can
 * be rejected only if all eight corners lie outside the same half-space. */
export function lassoBlocks(bounds:Float64Array,model:Float32Array,p:Float32Array,
    width:number,height:number,polygon:readonly [number,number][]) {
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for (const [x,y] of polygon) {
    left=Math.min(left,x); right=Math.max(right,x);
    top=Math.min(top,y); bottom=Math.max(bottom,y);
  }
  // Expand by one CSS pixel. Exact testing still uses the original polygon.
  const l=2*(left-1)/width-1,r=2*(right+1)/width-1;
  const t=1-2*(top-1)/height,b=1-2*(bottom+1)/height;
  const m=model, keep:number[]=[];
  for (let i=0;i<bounds.length;i+=6) {
    let outside=63;
    for (let j=0;j<8 && outside;j++) {
      const x=bounds[i+(j&1 ? 3 : 0)],y=bounds[i+(j&2 ? 4 : 1)],z=bounds[i+(j&4 ? 5 : 2)];
      const u=m[0]*x+m[4]*y+m[8]*z+m[12],v=m[1]*x+m[5]*y+m[9]*z+m[13],
        a=m[2]*x+m[6]*y+m[10]*z+m[14],d=m[3]*x+m[7]*y+m[11]*z+m[15];
      const X=p[0]*u+p[4]*v+p[8]*a+p[12]*d,Y=p[1]*u+p[5]*v+p[9]*a+p[13]*d,
        Z=p[2]*u+p[6]*v+p[10]*a+p[14]*d,W=p[3]*u+p[7]*v+p[11]*a+p[15]*d;
      const pad=1e-5*(1+Math.abs(W)+Math.abs(Z));
      outside &= (X<l*W-pad?1:0) | (X>r*W+pad?2:0) | (Y<b*W-pad?4:0) |
        (Y>t*W+pad?8:0) | (Z< -W-pad?16:0) | (Z>W+pad?32:0);
    }
    if (!outside) keep.push(i/6);
  }
  return keep;
}

function parentBounds(child:Float64Array) {
  const parent=new Float64Array(Math.ceil(child.length/48)*6);
  for (let i=0,b=0;i<child.length;i+=48,b+=6) {
    parent.set(child.subarray(i,i+6),b);
    for (let j=i+6;j<Math.min(i+48,child.length);j+=6) {
      for (let axis=0;axis<3;axis++) {
        parent[b+axis]=Math.min(parent[b+axis],child[j+axis]);
        parent[b+3+axis]=Math.max(parent[b+3+axis],child[j+3+axis]);
      }
    }
  }
  return parent;
}

export function cloudRanges(bounds:Float64Array) {
  const ranges=new Uint32Array(16);
  const planes=new Float64Array(48);
  // Each parent spans up to eight consecutive children. The original leaf
  // order is also draw order, so traversal needs no sorting or GPU buffers.
  const levels=[bounds];
  while (levels[levels.length-1].length>6) {
    const child=levels[levels.length-1];
    levels.push(parentBounds(child));
  }
  let n=0, skipped=0, tests=0;
  function visit(level:number,index:number,start:number,end:number,span:number,mask:number):boolean {
    const box=levels[level], b=index*6;
    const x=box[b],y=box[b+1],z=box[b+2];
    const X=box[b+3],Y=box[b+4],Z=box[b+5];
    tests++;
    for (let i=0,bit=1;i<48;i+=8,bit<<=1) {
      if (!(mask&bit)) continue;
      const a=planes[i],d=planes[i+1],e=planes[i+2];
      const max=a*(a>0?X:x)+d*(d>0?Y:y)+e*(e>0?Z:z)+planes[i+3];
      if (max<0) {
        const scale=planes[i+4]*Math.max(-x,X)+planes[i+5]*Math.max(-y,Y)+
          planes[i+6]*Math.max(-z,Z)+planes[i+7];
        if (max < -1e-5*(1+scale)) {
          skipped+=end-start;
          return true;
        }
      } else if (level && a*(a>0?x:X)+d*(d>0?y:Y)+e*(e>0?z:Z)+planes[i+3]>=0) {
        // No descendant can be rejected by this plane.
        mask &= ~bit;
      }
    }
    if (level && mask) {
      const step=span/8;
      for (let pos=start,j=index*8;pos<end;pos+=step,j++) {
        if (!visit(level-1,j,pos,Math.min(end,pos+step),step,mask)) return false;
      }
    } else if (n && ranges[n-1]===start) ranges[n-1]=end;
    else {
      if (n===ranges.length) return false;
      ranges[n++]=start; ranges[n++]=end;
    }
    return true;
  }
  // The renderer rewrites both uniform arrays in place. Snapshot their exact
  // Float32 values. The ranges belong to this immutable set of block bounds.
  const previousProjection=new Float32Array(16), previousView=new Float32Array(16);
  let previousCount=-1;
  function matches(p:Float32Array,v:Float32Array) {
    for (let i=0;i<16;i++) {
      if (v[i]!==previousView[i] || p[i]!==previousProjection[i]) return false;
    }
    return true;
  }
  return {ranges, length:0, skipped:0, tests:0, reused:false,
    update(p:Float32Array,v:Float32Array,count:number) {
      this.tests=0;
      this.reused=count===previousCount && matches(p,v);
      if (this.reused) return;
      this.length=this.skipped=0;
      previousCount=-1;
      if (count<32768) return;
      previousProjection.set(p);
      previousView.set(v);
      previousCount=count;
      // Clip inequalities w +/- axis >= 0 in local coordinates. Carry absolute
      // products separately for a conservative float32 cancellation allowance.
      for (let plane=0;plane<6;plane++) {
        const axis=plane>>1, sign=plane%2 ? -1 : 1;
        for (let c=0;c<4;c++) {
          let sum=0, scale=0;
          for (let k=0;k<4;k++) {
            const w=p[4*k+3]*v[4*c+k], a=p[4*k+axis]*v[4*c+k];
            sum+=w+sign*a;
            scale+=Math.abs(w)+Math.abs(a);
          }
          planes[8*plane+c]=sum;
          planes[8*plane+4+c]=scale;
        }
      }
      n=skipped=tests=0;
      // Start at the smallest parent covering the current adaptive prefix.
      let level=0, span=blockSize;
      while (span<count) { span*=8; level++; }
      const fits=visit(level,0,0,count,span,63);
      this.tests=tests;
      if (!fits) return;
      // Avoid fragmenting one cheap draw for marginal savings.
      if (skipped*5<count) return;
      this.length=n;
      this.skipped=skipped;
    }
  };
}

// Benchmark only. Keep at most one elapsed-time query outstanding and never
// wait for results or nest a query inside another renderer's timer.
export function cloudDrawProfile(gl:WebGL2RenderingContext) {
  const cpu:number[]=[], gpu:number[]=[];
  let ext:{TIME_ELAPSED_EXT:number; GPU_DISJOINT_EXT:number}|null=null;
  let query:WebGLQuery|null=null, active=false, stopped=false, start=0;
  let disjoint=0, busy=0, status='unsupported';
  try {
    ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
    if (ext) status='available';
  } catch { ext=null; }
  function release() {
    if (query) {
      try { gl.deleteQuery(query); } catch { /* context gone */ }
      query=null;
    }
  }
  function disable() {
    release();
    ext=null;
    status='unavailable';
  }
  function poll() {
    if (!query || !ext) return;
    if (gl.getParameter(ext.GPU_DISJOINT_EXT)) {
      disjoint++;
      release();
    } else if (gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)) {
      const ns=gl.getQueryParameter(query,gl.QUERY_RESULT);
      if (Number.isFinite(ns) && ns>=0) gpu.push(ns/1e6);
      release();
    }
  }
  function summary(values:number[]) {
    values.sort((a,b)=>a-b);
    const at=(fraction:number)=>values.length ?
      Math.round(values[Math.ceil(values.length*fraction)-1]*1000)/1000 : null;
    return {samples:values.length,p50:at(.5),p95:at(.95)};
  }
  return {
    begin(moving:boolean) {
      if (stopped) return;
      try {
        poll();
        if (moving && ext && !query) {
          if (gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)) busy++;
          else {
            query=gl.createQuery();
            if (!query) disable();
            else {
              gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
              active=true;
            }
          }
        }
      } catch { disable(); }
      if (moving) start=performance.now();
    },
    end(moving:boolean) {
      if (stopped) return;
      if (moving) cpu.push(performance.now()-start);
      if (active && ext) {
        active=false;
        try { gl.endQuery(ext.TIME_ELAPSED_EXT); } catch { disable(); }
      }
    },
    stop(lost=false) {
      if (stopped) return;
      stopped=true;
      if (lost) status='contextLost';
      else try { poll(); } catch { disable(); }
      release();
    },
    report:()=>({cpuSubmitMs:summary(cpu),gpuElapsedMs:summary(gpu),timer:status,disjoint,busy})
  };
}

export function startTrial(RenderNode: any, view: __esri.SceneView, data: ReturnType<typeof trialBuffers>,
  size: number, ready: () => void, fail: () => void,
  rebuild?:()=>Promise<ReturnType<typeof trialBuffers> | undefined>, recovery?:(active:boolean)=>void, localHeight?:(index:number)=>number|undefined,
  enhancement?:{
    create:()=>import('./edlPostProcess').EnhancedPass;
    rows:readonly import('../../utils/pointCloudUtils').PointCloudPoint[];
    display:()=>import('./pointCloudMapPolicy').CloudDisplay | undefined;
  }) {
  let nearHeights:Float32Array|undefined;
  let release = () => {};
  let draw: ((camera: __esri.RenderCamera) => void) | undefined;
  // Own the staging references so releasing them leaves the caller's buffers intact.
  data={...data};
  let sceneBounds:Float64Array|undefined;
  const contourOwner={};
  let sceneFrame:{model:Float32Array;projection:Float32Array}|undefined;
  let stagingBytesReleased=0;
  const total=data.colors.length/3;
  let frameLimitedDraws=0;
  const makeDensity=(area:number)=>gpuDensity(total,area,()=>{frameLimitedDraws++;});
  let density=makeDensity(total), adaptive=false, submitted=total, reducedDraws=0;
  let lastGesture=-Infinity;
  let restore:ReturnType<typeof setTimeout>|undefined;
  let renderRequests=0, mergedRequests=0, emptyFrames=0, pointPasses=0;
  let requestedAt=-Infinity;
  function requestFrame(visibilityChange=false) {
    if (disposed || failed || lost || rebuilding || (!visible && !visibilityChange)) return;
    const now=performance.now();
    // A suspended host may drop a request. Allow a later update to retry.
    if (now-requestedAt<100) { mergedRequests++; return; }
    requestedAt=now;
    renderRequests++;
    node.requestRender();
  }
  let asyncHoverReads=0;
  let pending:PickRequest|undefined, targetBuffer:ReturnType<typeof idTarget>|undefined;
  const styles: Record<CloudColor,number> = {rgb:0,elevation:1,distance:2,source:3,mono:4,local:5};
  let style = 0, opacity = 1;
  const mapping = data.clip ? clipMapping(data) : undefined;
  mapping?.update(65535,65535,65535);
  let limits = [65535,65535,65535], committed = limits;
  let previewing = false, visibleCount = total;
  let uploads = 0, clipChanges = 0, previews = 0;
  let profile:ReturnType<typeof cloudDrawProfile> | undefined;
  let uniformWrites=0, uniformSkips=0;
  let visibilityCacheHits=0, visibilityCacheMisses=0;
  let indexUploads=0, submittedPoints=0, culledPoints=0, culledFrames=0, boundsTests=0;
  let sourceNumber=0, indexRevision=0;
  let focusMask:Uint8Array | undefined;
  let focusCount=0;
  let selection:Uint32Array | undefined;
  let groupPreview:{slots:Uint32Array;split:number;isolate:boolean}|undefined;
  let hiddenPreview:Uint32Array | undefined;
  let selectionUploads=0, alignmentUploads=0;
  type Location={longitude:number;latitude:number;z:number};
  let alignment:{positions:Float32Array; transform:(p:Location)=>Location} | undefined;
  let originalShown=false;
  let minHeight=-3e38, maxHeight=3e38, groundLimit=3e38;
  let hover=-1, pin=-1;
  let visible = true;
  let disposed = false, failed = false, draws = 0;
  let context:WebGL2RenderingContext | undefined;
  let recoveryTimer:ReturnType<typeof setTimeout> | undefined;
  let lost=false, rebuilding=false, awaitingDraw=false, contextLosses=0, contextRecoveries=0;
  function fallback() {
    if (failed || disposed) return;
    failed=true;
    clearTimeout(recoveryTimer);
    pending?.finish(-1);
    queueMicrotask(()=>{ if (!disposed) fail(); });
  }
  function onLost() {
    // ArcGIS owns the shared canvas and decides whether to restore it.
    if (disposed || failed || lost) return;
    requestedAt=-Infinity;
    lost=true;
    contextLosses++;
    queueMicrotask(()=>{if (!disposed && !failed) recovery?.(true);});
    profile?.stop(true);
    profile=undefined;
    clearTimeout(restore);
    pending?.finish(-1);
    draw=undefined;
    release=()=>{};
    targetBuffer=undefined;
    if (!rebuild || rebuilding || awaitingDraw) return fallback();
    recoveryTimer=setTimeout(fallback,8000);
  }
  async function onRestored() {
    if (!lost || disposed || failed || !rebuild) return;
    lost=false;
    rebuilding=true;
    try {
      const fresh=await rebuild();
      if (disposed || failed) return;
      // The surviving crop, alignment and selection refer to this exact layout.
      if (!fresh || fresh.positions.length!==total*3 || fresh.colors.length!==total*3 ||
          fresh.origin.some((n,i)=>n!==data.origin[i]) ||
          fresh.indices.some((n,i)=>n!==data.indices[i])) return fallback();
      data.positions=fresh.positions;
      data.colors=fresh.colors;
      rebuilding=false;
      awaitingDraw=true;
      density=makeDensity(visibleCount);
      clearTimeout(recoveryTimer);
      if (visible) recoveryTimer=setTimeout(fallback,8000);
      requestFrame();
    } catch { fallback(); }
  }
  function setup(gl: WebGL2RenderingContext) {
    const program = gl.createProgram(), vao = gl.createVertexArray();
    const buffers: WebGLBuffer[] = [];
    let previewBuffer:WebGLBuffer | null=null;
    let uploaded:typeof alignment;
    let usingPreview=false, localReady=false;
    let enhanced:import('./edlPostProcess').EnhancedPass|undefined;
    release = () => {
      nearHeights=undefined;
      enhanced?.dispose();
      enhanced=undefined;
      if (previewBuffer) gl.deleteBuffer(previewBuffer);
      targetBuffer?.destroy();
      buffers.forEach(b => gl.deleteBuffer(b));
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    };
    if (!program || !vao) throw Error('WebGL2 unavailable');
    function shader(type: number, source: string) {
      const s = gl.createShader(type);
      if (!s) throw Error('Shader unavailable');
      try {
        gl.shaderSource(s,source);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error('Shader compile failed');
        gl.attachShader(program!,s);
      } finally { gl.deleteShader(s); }
    }
    shader(gl.VERTEX_SHADER, `#version 300 es
      layout(location=0) in vec3 position;
      layout(location=1) in vec3 color;
      layout(location=2) in vec4 metrics;
      uniform float sourceNumber, minHeight, maxHeight, groundLimit;
      layout(location=3) in vec3 cutoff;
      layout(location=4) in float localZ;
      layout(location=5) in float pickHag;
      uniform int nearFilter;
      uniform vec3 limits;
      uniform mat4 projection, modelView;
      uniform int style;
      // Same stops as the photo and FeatureLayer. Never use projected globe Z.
      vec3 appearance() {
        if (style == 1 || style == 5) {
          if (style == 5 && isnan(localZ)) return vec3(145,151,162)/255.0;
          float h = style == 5 ? localZ : metrics.x;
          return vec3(clamp((h-2.5)/4.5,0.0,1.0),
                      min(clamp((h+0.5)*2.0,0.0,1.0),clamp((15.0-h)/8.0,0.0,1.0)),
                      clamp(1.0-h/2.5,0.0,1.0));
        }
        if (style == 2) {
          float d = clamp(metrics.y,0.0,100.0);
          vec3 a = vec3(60,242,210), b = vec3(65,154,255);
          vec3 c = vec3(255,177,68), e = vec3(239,73,126);
          return (d <= 20.0 ? mix(a,b,d/20.0) :
                  d <= 50.0 ? mix(b,c,(d-20.0)/30.0) : mix(c,e,(d-50.0)/50.0))/255.0;
        }
        if (style == 3) {
          float role = mod(metrics.z,4.0);
          return (role == 0.0 ? vec3(34,207,131) : role == 1.0 ? vec3(70,167,255) :
                  role == 2.0 ? vec3(255,173,66) : vec3(204,131,255))/255.0;
        }
        if (style == 4) return vec3(255,244,206)/255.0;
        return color;
      }
      uniform float diameter;
      uniform float mode;
      flat out vec3 rgb;
      void main(){
        if (nearFilter==2 || (nearFilter==1 && !(pickHag<1.5)) || (sourceNumber > 0.0 && floor(metrics.z/4.0) != sourceNumber) ||
            metrics.w >= groundLimit || metrics.w < minHeight || metrics.w > maxHeight || any(greaterThan(cutoff,limits))) {
          gl_Position=vec4(2.0,2.0,2.0,1.0);
          gl_PointSize=1.0;
          rgb=vec3(0.0);
          return;
        }
        gl_Position=projection*modelView*vec4(position,1.0); gl_PointSize=diameter;
        int id=gl_VertexID+1;
        rgb=mode==1.0 ? vec3(id&255,(id>>8)&255,(id>>16)&255)/255.0 : appearance(); }`);
    shader(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float;
      uniform float mode;
      uniform float opacity;
      flat in vec3 rgb;
      out vec4 pixel;
      void main(){ if(distance(gl_PointCoord,vec2(0.5))>0.5) discard; if(mode==4.0 || mode==5.0 || mode==6.0) {
          pixel=vec4(distance(gl_PointCoord,vec2(0.5))>0.36 ? vec3(0.07,0.09,0.10) : (mode==6.0 ? vec3(0.0,1.0,1.0) : mode==5.0 ? vec3(1.0,0.2,0.6) : vec3(1.0,0.902,0.0)),1.0);
          return;
        } if(mode>1.5){
          float r=distance(gl_PointCoord,vec2(0.5));
          if(r<0.29) discard;
          pixel=vec4(r>0.44 ? vec3(0.12) : (mode==2.0 ? vec3(1.0,0.74,0.12) : vec3(0.15,0.9,1.0)),1.0);
        } else pixel=vec4(rgb,mode==0.0 ? opacity : 1.0); }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Shader link failed');
    gl.bindVertexArray(vao);
    [data.positions,data.colors,data.metrics,data.clip].forEach((values,index) => {
      if (!values) return;
      const buffer = gl.createBuffer();
      if (!buffer) throw Error('Buffer unavailable');
      buffers.push(buffer);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW);
      if (gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE)!==values.byteLength) throw Error('Incomplete upload');
      uploads++;
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index,index===2 ? 4 : 3,index===1 ? gl.UNSIGNED_BYTE : index===3 ? gl.UNSIGNED_SHORT : gl.FLOAT,index===1,0,0);
    });
    // Picking and alignment still need metrics, clipping and the slot mapping.
    // One position scan. Eight fine selection boxes form one existing draw block.
    sceneBounds=mapping && total>=32768 ? cloudBlockBounds(data.positions,lassoBlockSize) : undefined;
    const blocks=total<32768 ? undefined : cloudRanges(sceneBounds ? parentBounds(sceneBounds) : cloudBlockBounds(data.positions));
    stagingBytesReleased=data.positions.byteLength+data.colors.byteLength;
    data.positions=new Float32Array(0);
    data.colors=new Uint8Array(0);
    let selectionBuffer:WebGLBuffer | null=null;
    let uploadedSelection:Uint32Array | undefined;
    let hiddenIndexBuffer:WebGLBuffer | null=null, uploadedPreview:Uint32Array | undefined;
    let elements: WebGLBuffer | null = null;
    let slots = new Uint32Array(0), indexedRevision = -1;
    // Uniform values belong to this linked program and survive host program
    // switches. Recreating the program also recreates every cached value.
    function scalar(name:string,integer=false) {
      const location=gl.getUniformLocation(program!,name);
      let last=NaN;
      return (value:number)=>{
        if (value===last) { uniformSkips++; return; }
        if (integer) gl.uniform1i(location,value);
        else gl.uniform1f(location,value);
        last=value;
        uniformWrites++;
      };
    }
    function matrix(name:string) {
      const location=gl.getUniformLocation(program!,name);
      const last=new Float32Array(16).fill(NaN);
      return (value:Float32Array)=>{
        for (let i=0;i<16;i++) {
          if (last[i]===value[i]) continue;
          gl.uniformMatrix4fv(location,false,value);
          last.set(value);
          uniformWrites++;
          return;
        }
        uniformSkips++;
      };
    }
    const setProjection=matrix('projection'), setView=matrix('modelView');
    let nearEnabled=false;
    const setNearFilter=scalar('nearFilter',true);
    let boundHeight:WebGLBuffer|null=null;
    const setSourceNumber=scalar('sourceNumber'), setGround=scalar('groundLimit');
    const setLower=scalar('minHeight'), setUpper=scalar('maxHeight');
    const setStyle=scalar('style',true), setOpacity=scalar('opacity');
    const setMode=scalar('mode'), setDiameter=scalar('diameter');
    const clipLocation=gl.getUniformLocation(program,'limits');
    let radius=NaN, lengthLimit=NaN, widthLimit=NaN;
    // All passes restore the incoming depth function. Read it lazily once
    // per render, since the shared context can change between host frames.
    let depthFunc:number | undefined;
    const readDepth=():number=>depthFunc ??= gl.getParameter(gl.DEPTH_FUNC);
    const projectionValues=new Float32Array(16), viewValues=new Float32Array(16);
    const frameMatrices={projection:projectionValues,model:viewValues};
    return (camera: __esri.RenderCamera) => {
      culledPoints=boundsTests=0;
      if (!visibleCount && !previewing) {
        // A preview may expand outside the committed crop.
        clearTimeout(restore);
        submitted=total;
        submittedPoints=0;
        emptyFrames++;
        pending?.finish(-1);
        return;
      }
      depthFunc=undefined;
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      if (style===5 && !localReady) {
        const values=new Float32Array(total);
        for (let slot=0;slot<total;slot++) values[slot]=localHeight?.(data.indices[slot]) ?? NaN;
        const buffer=gl.createBuffer();
        if (!buffer) throw Error('Local height buffer unavailable');
        buffers.push(buffer);
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW);
        if (gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE)!==values.byteLength) throw Error('Incomplete local height upload');
        gl.enableVertexAttribArray(4);
        gl.vertexAttribPointer(4,1,gl.FLOAT,false,0,0);
        localReady=true;
        uploads++;
      }
      const preview=!!alignment && !originalShown;
      if (alignment && uploaded!==alignment) {
        previewBuffer ??= gl.createBuffer();
        if (!previewBuffer) throw Error('Preview buffer unavailable');
        gl.bindBuffer(gl.ARRAY_BUFFER,previewBuffer);
        gl.bufferData(gl.ARRAY_BUFFER,alignment.positions,gl.DYNAMIC_DRAW);
        if (gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE)!==alignment.positions.byteLength)
          throw Error('Incomplete preview upload');
        uploaded=alignment;
        alignmentUploads++;
      }
      if (usingPreview!==preview) {
        gl.bindBuffer(gl.ARRAY_BUFFER,preview ? previewBuffer : buffers[0]);
        gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
        usingPreview=preview;
      }
      if (!alignment && previewBuffer) {
        gl.deleteBuffer(previewBuffer);
        previewBuffer=null;
        uploaded=undefined;
      }
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      projectionValues.set(camera.projectionMatrix);
      setProjection(projectionValues);
      setView(localView(camera.viewMatrix,data.origin,viewValues));
      sceneFrame=frameMatrices;
      setSourceNumber(sourceNumber);
      setGround(groundLimit);
      setLower(minHeight);
      setUpper(maxHeight);
      if (radius!==limits[0] || lengthLimit!==limits[1] || widthLimit!==limits[2]) {
        [radius,lengthLimit,widthLimit]=limits;
        gl.uniform3f(clipLocation,radius,lengthLimit,widthLimit);
        uniformWrites++;
      } else uniformSkips++;
      setStyle(style);
      setOpacity(opacity);
      setMode(0);
      setDiameter(size * 8/3 * camera.pixelRatio);
      const isolated=groupPreview?.isolate ? groupPreview.slots.subarray(groupPreview.split) : undefined;
      const display=enhancement?.display();
      const nowMs=performance.now();
      const movingNow=view.interacting || view.animating || view.stationary===false;
      if(movingNow)lastGesture=nowMs;
      const reduce=adaptive && !isolated && !pending?.region && !sourceNumber && !focusMask;
      const motion=reduce && display?.enhancedMode && total>=5000 && nowMs-lastGesture<150;
      const count=!reduce ? total : display?.enhancedMode ? (motion ? Math.ceil(total*.375) : total)
        : density(camera,view.stationary===false,nowMs);
      // Retain the original slot order for depth ties and adaptive prefixes.
      // Preview must be able to expand beyond the last committed crop.
      const indexed = mapping && (isolated || focusMask || (!previewing && visibleCount <= total / 2));
      const indexCount = isolated?.length ?? (focusMask ? focusCount : visibleCount);
      submittedPoints = count;
      if (indexed) {
        if (indexedRevision !== indexRevision) {
          if (indexCount) {
            if (!elements) {
              elements = gl.createBuffer();
              if (!elements) throw Error('Index buffer unavailable');
              buffers.push(elements);
              gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
            }
            if (slots.length < indexCount) slots = new Uint32Array(indexCount);
            let n=0;
            if (isolated) {
              // All isolated points are submitted, so no adaptive prefix sort is needed.
              slots.set(isolated);
              n=isolated.length;
            } else for (let slot=0; slot<total; slot++) {
              if (focusMask ? focusMask[slot] : mapping.photoIndex(slot)>=0) slots[n++]=slot;
            }
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,slots.subarray(0,n),gl.DYNAMIC_DRAW);
            if (gl.getBufferParameter(gl.ELEMENT_ARRAY_BUFFER,gl.BUFFER_SIZE)!==n*4)
              throw Error('Incomplete index upload');
            indexUploads++;
          }
          indexedRevision = indexRevision;
        }
        let low=0, high=indexCount;
        while (low<high) {
          const mid=(low+high)>>>1;
          if (slots[mid]<count) low=mid+1;
          else high=mid;
        }
        submittedPoints=low;
      }
      if (blocks && !indexed && !preview) {
        blocks.update(projectionValues,viewValues,count);
        boundsTests=blocks.tests;
        if (blocks.reused) visibilityCacheHits++;
        else if (boundsTests) visibilityCacheMisses++;
        culledPoints=blocks.skipped;
        submittedPoints-=culledPoints;
        if (culledPoints) culledFrames++;
      }
      const drawPoints = () => {
        if (!submittedPoints) return;
        if (culledPoints && blocks) {
          for (let i=0;i<blocks.length;i+=2) {
            pointPasses++;
            const first=blocks.ranges[i];
            gl.drawArrays(gl.POINTS,first,blocks.ranges[i+1]-first);
          }
          return;
        }
        pointPasses++;
        if (indexed) gl.drawElements(gl.POINTS,submittedPoints,gl.UNSIGNED_INT,0);
        else gl.drawArrays(gl.POINTS,0,count);
      };
      if (!display?.enhancedMode && enhanced) { enhanced.dispose(); enhanced=undefined; }
      if (display?.enhancedMode && !enhanced) enhanced=enhancement?.create();
      const handled=enhancement && display?.enhancedMode && enhanced?.render(gl,{
        display,space:data,rows:enhancement.rows,indices:data.indices,draw:drawPoints,redraw:()=>requestFrame(),
        position:preview ? previewBuffer! : buffers[0],metrics:buffers[2],clip:data.clip ? buffers[3] : undefined,
        limits:[radius,lengthLimit,widthLimit],filters:[sourceNumber,groundLimit,minHeight,maxHeight],
        projection:projectionValues,view:viewValues,diameter:size*8/3*camera.pixelRatio*(motion?1.25:1),opacity
      });
      // Share the enhanced buffer with the ID and selection passes. No new upload.
      nearHeights=handled && display?.nearGround ? enhanced?.localHag : undefined;
      const height=nearHeights ? enhanced?.heightBuffer ?? null : null;
      if(height!==boundHeight){
        if(height){
          gl.bindBuffer(gl.ARRAY_BUFFER,height);
          gl.vertexAttribPointer(5,1,gl.FLOAT,false,0,0);
          gl.enableVertexAttribArray(5);
        }else gl.disableVertexAttribArray(5);
        boundHeight=height;
      }
      if(handled && display?.nearGround){
        setNearFilter(height ? 1 : 2);
        nearEnabled=true;
      }else if(nearEnabled){
        setNearFilter(0);
        nearEnabled=false;
      }
      if (handled) {
        // The composite wrote scene depth for the original ID and marker passes.
      } else if (opacity === 1) {
        drawPoints();
      } else {
        // Resolve nearest depth before blending so opacity is independent of
        // adaptive buffer order. Leave depth intact for the ID pass.
        const func = readDepth();
        gl.colorMask(false,false,false,false);
        drawPoints();
        gl.colorMask(true,true,true,true);
        gl.depthFunc(gl.EQUAL);
        gl.depthMask(false);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
        drawPoints();
        gl.disable(gl.BLEND);
        gl.depthMask(true);
        gl.depthFunc(func);
      }
      submitted=count;
      if (pending && !pending.cancel) {
        const request=pending;
        const complete=(slot:number)=>request.finish(slot<0 ? -1 :
          mapping ? mapping.photoIndex(slot) : data.indices[slot]);
        try {
          if (!submittedPoints || view.stationary===false || total>0xffffff || request.current?.()===false) complete(-1);
          else {
            targetBuffer ??= idTarget(gl,readDepth);
            setMode(1);
            const slot=targetBuffer.read(request,view,count,drawPoints,complete);
            if (slot===undefined) { if (!request.region) asyncHoverReads++; }
            else complete(slot);
          }
        } catch (error) { complete(-1); console.warn('GPU point pick unavailable',error); }
      }
      // Highlight only visible fragments. Keep the color, depth and picking
      // passes unchanged and restore the crop element binding on our VAO.
      const decorate=(rows:Uint32Array,kind:4|5)=>{
        let buffer=kind===4 ? selectionBuffer : hiddenIndexBuffer;
        if (!buffer) {
          buffer=gl.createBuffer();
          if (!buffer) throw Error('Overlay buffer unavailable');
          buffers.push(buffer);
          if (kind===4) selectionBuffer=buffer;
          else hiddenIndexBuffer=buffer;
        }
        const func=readDepth();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffer);
        try {
          if ((kind===4 ? uploadedSelection : uploadedPreview)!==rows) {
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,rows,gl.DYNAMIC_DRAW);
            if (gl.getBufferParameter(gl.ELEMENT_ARRAY_BUFFER,gl.BUFFER_SIZE)!==rows.byteLength)
              throw Error('Incomplete overlay upload');
            if (kind===4) { uploadedSelection=rows; selectionUploads++; }
            else uploadedPreview=rows;
          }
          gl.depthMask(false);
          gl.depthFunc(func===gl.GREATER || func===gl.GEQUAL ? gl.GEQUAL : gl.LEQUAL);
          setDiameter(Math.max(3,10-2.25*Math.log10(Math.max(1,rows.length/10)))*camera.pixelRatio);
          setMode(kind);
          const split=kind===4 && groupPreview ? groupPreview.split : rows.length;
          if (split) gl.drawElements(gl.POINTS,split,gl.UNSIGNED_INT,0);
          if (split<rows.length) {
            setMode(6);
            gl.drawElements(gl.POINTS,rows.length-split,gl.UNSIGNED_INT,split*4);
          }
        } finally {
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
          gl.depthFunc(func);
          gl.depthMask(true);
        }
      };
      if (hiddenPreview?.length && !previewing && !isolated) decorate(hiddenPreview,5);
      else if (!hiddenPreview) uploadedPreview=undefined;
      if (selection?.length && !previewing && !isolated) decorate(groupPreview?.slots ?? selection,4);
      else if (!selection) uploadedSelection=undefined;
      if (!isolated && (hover>=0 || pin>=0)) {
        const func=readDepth();
        gl.depthMask(false);
        gl.depthFunc(func===gl.GREATER || func===gl.GEQUAL ? gl.GEQUAL : gl.LEQUAL);
        const ring=(index:number,kind:number)=>{
          if (index<0 || index>=visibleCount || previewing) return;
          const slot=mapping ? mapping.gpuSlot(index) : data.slots[index];
          if (slot<0 || (focusMask && !focusMask[slot])) return;
          setMode(kind);
          setDiameter((kind===2 ? 16 : 20)*camera.pixelRatio);
          gl.drawArrays(gl.POINTS,slot,1);
        };
        if (hover!==pin) ring(hover,2);
        ring(pin,3);
        gl.depthFunc(func); gl.depthMask(true);
      }
      clearTimeout(restore);
      if (count<total) {
        reducedDraws++;
        // ArcGIS may stop issuing frames as soon as the gesture ends.
        restore=setTimeout(()=>{
          if (!disposed && !failed && visible && adaptive) requestFrame();
        },motion ? Math.max(1,Math.ceil(151-(nowMs-lastGesture))) : 85);
      }
    };
  }
  const Node = RenderNode.createSubclass({
    render(this: __esri.RenderNode) {
      requestedAt=-Infinity;
      const target = this.bindRenderTarget();
      if (!visible || disposed || failed) return target;
      const gl = this.gl;
      try {
        if (!context) {
          context=gl;
          gl.canvas?.addEventListener?.('webglcontextlost',onLost);
          gl.canvas?.addEventListener?.('webglcontextrestored',onRestored);
        }
        if (context!==gl) { fallback(); return target; }
        if (gl.isContextLost()) { onLost(); return target; }
        if (lost || rebuilding) return target;
        draw ??= setup(gl);
        if (profile) {
          const sample=profile, moving=view.stationary===false;
          sample.begin(moving);
          try { draw(this.camera); } finally { sample.end(moving); }
        } else draw(this.camera);
        if (gl.isContextLost()) { onLost(); return target; }
        if (awaitingDraw) {
          clearTimeout(recoveryTimer);
          awaitingDraw=false;
          contextRecoveries++;
          queueMicrotask(()=>{if (!disposed && !failed) recovery?.(false);});
        }
        if (++draws === 1) queueMicrotask(() => { if (!disposed) ready(); });
      } catch (error) {
        if (gl.isContextLost()) onLost();
        else { console.warn('Point cloud GPU trial',error); fallback(); }
      } finally {
        if (!gl.isContextLost()) {
          gl.bindVertexArray(null);
          gl.bindBuffer(gl.ARRAY_BUFFER,null);
          this.resetWebGLState();
        }
      }
      return target;
    }
  });
  const node = new Node({view, consumes:{required:['opaque-color']}, produces:'opaque-color'});
  // Photo indices are crop-relative. Lasso IDs are one-based original rows.
  // Build the replacement before touching the active mask or pending picks.
  function setFocus(values:Iterable<number>|undefined,kind:'photo'|'selection'|'hide') {
    if (!mapping || disposed || failed || (values && previewing)) return false;
    if (!values && !focusMask) return true;
    const mask=values ? new Uint8Array(total) : undefined;
    let count=0;
    if (values && mask) {
      for (const value of values) {
        if (!Number.isInteger(value)) return false;
        const slot=kind==='selection' ? data.slots[value-1] : mapping.gpuSlot(value);
        if (slot===undefined || slot<0 || slot>=total || mapping.photoIndex(slot)<0) return false;
        if (!mask[slot]) { mask[slot]=1; count++; }
      }
      if (kind==='hide') {
        // Complement only crop members, never bring back rows outside the area.
        for (let i=0;i<visibleCount;i++) mask[mapping.gpuSlot(i)]^=1;
        count=visibleCount-count;
      }
      // An empty depth interval must hide every point until the user widens it.
      if (!count && kind==='photo') return false;
    }
    pending?.finish(-1);
    hover=pin=-1;
    selection=undefined;groupPreview=undefined;
    hiddenPreview=undefined;
    focusMask=mask;
    density=makeDensity(visibleCount);
    focusCount=count;
    indexRevision++;
    requestFrame();
    return true;
  }
  return {draws:()=>draws,
    beginProfile() {
      if (!context || lost || rebuilding || failed || disposed) return;
      profile?.stop();
      const sample=profile=cloudDrawProfile(context);
      return {
        stop() {
          sample.stop();
          if (profile===sample) profile=undefined;
        },
        report:sample.report
      };
    },
    clipStats: () => ({uploads, focusedPoints:focusMask ? focusCount : null, uniformWrites, uniformSkips, spatialOrder:!!data.clip && total>=32768, culledPoints, culledFrames, boundsTests, visibilityCacheHits, visibilityCacheMisses, renderRequests, mergedRequests, emptyFrames, pointPasses, asyncHoverReads, contextLosses, contextRecoveries, frameLimitedDraws, stagingBytesReleased, clipChanges, previews, indexUploads, selectionUploads, alignmentUploads, submittedPoints}),
    // Project only the isolated source through the same SDK conversion as the
    // original upload. All draw passes share attribute zero and stable slot IDs.
    setAlignment(cloud?:ResidentCloud, transform?:(p:Location)=>Location) {
      if (disposed || failed) return false;
      if (cloud && transform) {
        if (!mapping || !sourceNumber || cloud.result.points.length!==total) return false;
        const rows=cloud.result.points;
        const dx=cloud.east/(111320*Math.cos(cloud.lat*Math.PI/180)), dy=cloud.north/111320;
        let count=0;
        for (const point of rows) if (point.sourceCluster===sourceNumber-1) count++;
        if (!count) return false;
        const src=new Float64Array(count*3), dest=new Float64Array(src.length);
        let k=0;
        for (const point of rows) {
          if (point.sourceCluster!==sourceNumber-1) continue;
          const p=transform({longitude:point.lon+dx,latitude:point.lat+dy,z:point.alt-cloud.base+cloud.up});
          src[k++]=p.longitude;
          src[k++]=p.latitude;
          src[k++]=p.z+data.offset;
        }
        if (!data.convert(src,dest)) return false;
        const positions=new Float32Array(total*3);
        k=0;
        for (let i=0;i<total;i++) {
          if (rows[i].sourceCluster!==sourceNumber-1) continue;
          const slot=data.slots[i]*3;
          for (let axis=0;axis<3;axis++) {
            positions[slot+axis]=dest[k++]-data.origin[axis];
            if (!Number.isFinite(positions[slot+axis])) return false;
          }
        }
        alignment={positions,transform};
      } else alignment=undefined;
      originalShown=false;
      pending?.finish(-1);
      requestFrame();
      return true;
    },
    compareAlignment(original:boolean) {
      if (!alignment || disposed || failed) return false;
      if (originalShown===original) return true;
      originalShown=original;
      pending?.finish(-1);
      requestFrame();
      return true;
    },
    // Frame the committed area at full detail, independently of the motion prefix.
    // Use the staged Float32 values so equality at height limits matches WebGL.
    /** Return sorted crop indices, or undefined to use the ordinary batched scan. */
    sceneRows(polygon:readonly [number,number][]) {
      if (!mapping || !sceneBounds || !sceneFrame || visibleCount<8192 || alignment ||
          previewing || lost || rebuilding || disposed || failed || !visible || view.stationary===false ||
          !view.width || !view.height || polygon.length<3) return;
      const blocks=lassoBlocks(sceneBounds,sceneFrame.model,sceneFrame.projection,view.width,view.height,polygon);
      // Broad strokes and small crops cost less to scan than to remap and sort.
      const capacity=blocks.length*lassoBlockSize;
      if (capacity>visibleCount/2) return;
      const rows=new Uint32Array(capacity);
      let n=0;
      for (const block of blocks) {
        const end=Math.min(total,(block+1)*lassoBlockSize);
        for (let slot=block*lassoBlockSize;slot<end;slot++) {
          const row=mapping.photoIndex(slot);
          if (row>=0) rows[n++]=row;
        }
      }
      return rows.subarray(0,n).sort();
    },
    // A token identifies this node without retaining its buffers in lasso history.
    contourCamera() {
      if (!sceneFrame || disposed || failed || lost || rebuilding || previewing || alignment) return;
      return [contourOwner,indexRevision,minHeight,maxHeight,groundLimit,Number(!!nearHeights),sourceNumber,data.offset,
        ...Array.from(sceneFrame.model),...Array.from(sceneFrame.projection)];
    },
    /** Project a batch of crop rows using the latest rendered camera. */
    sceneHits(cloud:ResidentCloud, selected:readonly number[], polygon:readonly [number,number][],
        visitPixel?:(x:number,y:number)=>void,restore=false,brush?:(x:number,y:number)=>boolean,
        capture?:(index:number,distance:number,x:number,y:number)=>void) {
      if (!mapping || disposed || failed || !visible || lost || rebuilding || previewing || alignment ||
          view.stationary===false || !view.width || !view.height || !sceneFrame ||
          cloud.result.points.length!==total || (!brush && !visitPixel && polygon.length<3) || !selected.length) return;
      const {model,projection}=sceneFrame;
      const dx=cloud.east/(111320*Math.cos(cloud.lat*Math.PI/180)),dy=cloud.north/111320;
      const src=new Float64Array(selected.length*3),dest=new Float64Array(src.length);
      const rows:number[]=[];
      const min=Math.fround(minHeight),max=Math.fround(maxHeight),ground=Math.fround(groundLimit);
      let n=0;
      for (const index of selected) {
        if (index<0 || index>=visibleCount) return;
        const slot=mapping.gpuSlot(index),m=slot*4,h=data.metrics[m+3];
        if ((restore ? !hiddenPreview || !focusMask || !!focusMask[slot] : focusMask && !focusMask[slot]) || h<min || h>max || h>=ground || (nearHeights && !(nearHeights[slot]<1.5)) ||
            (sourceNumber && Math.floor(data.metrics[m+2]/4)!==sourceNumber)) continue;
        rows.push(index);
        const point=cloud.result.points[data.indices[slot]];
        src[n++]=point.lon+dx;
        src[n++]=point.lat+dy;
        src[n++]=point.alt-cloud.base+cloud.up+data.offset;
      }
      if (!n) return [];
      if (!data.convert(src.subarray(0,n),dest.subarray(0,n))) return;
      let left=visitPixel||brush?0:Infinity,right=visitPixel||brush?view.width:-Infinity;
      let top=visitPixel||brush?0:Infinity,bottom=visitPixel||brush?view.height:-Infinity;
      for (const [x,y] of polygon) {
        left=Math.min(left,x); right=Math.max(right,x);
        top=Math.min(top,y); bottom=Math.max(bottom,y);
      }
      const hits:number[]=[];
      // Match the vertex shader's projection * localView * localPosition.
      const m=model,p=projection;
      for (let i=0;i<rows.length;i++) {
        const x=Math.fround(dest[i*3]-data.origin[0]),y=Math.fround(dest[i*3+1]-data.origin[1]),
          z=Math.fround(dest[i*3+2]-data.origin[2]);
        const a=m[0]*x+m[4]*y+m[8]*z+m[12], b=m[1]*x+m[5]*y+m[9]*z+m[13],
          c=m[2]*x+m[6]*y+m[10]*z+m[14], d=m[3]*x+m[7]*y+m[11]*z+m[15];
        const w=p[3]*a+p[7]*b+p[11]*c+p[15]*d;
        if (!Number.isFinite(w)) return;
        if (w<=0 || Math.abs(p[2]*a+p[6]*b+p[10]*c+p[14]*d)>w) continue;
        const sx=(1+(p[0]*a+p[4]*b+p[8]*c+p[12]*d)/w)*view.width/2;
        const sy=(1-(p[1]*a+p[5]*b+p[9]*c+p[13]*d)/w)*view.height/2;
        if (sx<left || sx>right || sy<top || sy>bottom || sx<0 || sy<0 || sx>view.width || sy>view.height) continue;
        if (visitPixel) { visitPixel(sx,sy); continue; }
        let inside=brush ? brush(sx,sy) : false;
        if (!brush) for (let j=0,k=polygon.length-1;j<polygon.length;k=j++) {
          const u=polygon[j],v=polygon[k];
          if ((u[1]>sy)!==(v[1]>sy) && sx<(v[0]-u[0])*(sy-u[1])/(v[1]-u[1])+u[0]) inside=!inside;
        }
        if (inside) {
          hits.push(rows[i]);
          capture?.(rows[i],Math.hypot(a,b,c),sx,sy);
        }
      }
      return hits;
    },
    frameBounds(cloud:ResidentCloud, ids?:readonly number[]) {
      const points=cloud.result.points;
      if (!mapping || disposed || failed || !visible || previewing || points.length!==total) return;
      const min=Math.fround(minHeight), max=Math.fround(maxHeight), ground=Math.fround(groundLimit);
      const dx=cloud.east/(111320*Math.cos(cloud.lat*Math.PI/180)), dy=cloud.north/111320;
      let xmin=Infinity, ymin=Infinity, xmax=-Infinity, ymax=-Infinity;
      for (let i=0; i<(ids?.length ?? visibleCount); i++) {
        const slot=ids ? data.slots[ids[i]-1] : mapping.gpuSlot(i);
        if (ids && (slot===undefined || mapping.photoIndex(slot)<0)) continue;
        const m=slot*4, h=data.metrics[m+3];
        if ((focusMask && !focusMask[slot]) || h<min || h>max || h>=ground || (nearHeights && !(nearHeights[slot]<1.5)) ||
            (sourceNumber && Math.floor(data.metrics[m+2]/4)!==sourceNumber)) continue;
        const point=points[data.indices[slot]];
        // Keep nearby points together across the antimeridian.
        const aligned=alignment && !originalShown ? alignment.transform({
          longitude:point.lon+dx,latitude:point.lat+dy,z:point.alt-cloud.base+cloud.up
        }) : undefined;
        const lon=aligned?.longitude ?? point.lon+dx;
        const x=lon+360*Math.round((cloud.lon-lon)/360);
        const y=aligned?.latitude ?? point.lat+dy;
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        xmin=Math.min(xmin,x); xmax=Math.max(xmax,x);
        ymin=Math.min(ymin,y); ymax=Math.max(ymax,y);
      }
      if (xmin<=xmax) return {xmin,ymin,xmax,ymax};
    },
    get groupIsolated() { return !!groupPreview?.isolate; },
    previewGroup(group:ReadonlySet<number>,isolate=false) {
      if (!mapping || !selection || disposed || failed) return;
      const slots=new Uint32Array(selection.length);
      let split=0,end=slots.length;
      for (const slot of selection) {
        if (group.has(mapping.photoIndex(slot))) slots[--end]=slot;
        else slots[split++]=slot;
      }
      if (split===slots.length) return;
      if (isolate || groupPreview?.isolate) indexRevision++;
      const preview=groupPreview={slots,split,isolate};
      requestFrame();
      return ()=>{
        if (groupPreview!==preview) return;
        if (isolate) indexRevision++;
        groupPreview=undefined;
        if (!disposed && !failed) requestFrame();
      };
    },
    setSelection(objectIds:readonly number[]) {
      if (!mapping || disposed || failed) return;
      const slots=new Uint32Array(objectIds.length);
      let n=0;
      for (const id of objectIds) {
        if (!Number.isInteger(id) || id<1 || id>total) continue;
        const slot=data.slots[id-1];
        if (mapping.photoIndex(slot)>=0 && (!focusMask || focusMask[slot])) slots[n++]=slot;
      }
      if (!n && !selection) return;
      if (selection && selection.length===n && selection.every((slot,i)=>slot===slots[i])) return;
      if (groupPreview?.isolate) indexRevision++;
      groupPreview=undefined;
      selection=n ? slots.subarray(0,n) : undefined;
      requestFrame();
    },
    originalIndex(photoIndex:number):number {
      if (!mapping || disposed || failed || photoIndex<0 || photoIndex>=visibleCount) return -1;
      return data.indices[mapping.gpuSlot(photoIndex)] ?? -1;
    },
    subset<T>(points:readonly T[]): T[] | undefined {
      if (!mapping || disposed || failed || points.length !== total) return undefined;
      const output = new Array<T>(visibleCount);
      for (let i=0; i<visibleCount; i++) output[i]=points[data.indices[mapping.gpuSlot(i)]];
      return output;
    },
    setArea(area:CloudArea, length:number, width:number, preview=false) {
      if (!mapping || disposed || failed) return visibleCount;
      const street = area.mode === 'street';
      const next = [area.mode === 'radius' ? area.radius : 65535,
        street && length>0 ? length : 65535, street && width>0 ? width : 65535];
      const changed = next.some((value,i)=>value!==committed[i]);
      if (!preview && !changed && !previewing) return visibleCount;
      if (preview && previewing && next.every((value,i)=>value===limits[i])) return visibleCount;
      pending?.finish(-1);
      limits=next;
      previewing=preview;
      if (preview) previews++;
      if (!preview && changed) {
        selection=undefined;groupPreview=undefined;
        clipChanges++;
        indexRevision++;
        hiddenPreview=undefined;
        focusMask=undefined;
        committed=next;
        visibleCount=mapping.update(next[0],next[1],next[2]);
        density=makeDensity(visibleCount);
        hover=pin=-1;
      }
      requestFrame();
      return visibleCount;
    },
    /** Read frontmost cloud IDs before selection/hover decorations. The mask
     * uses crop indices so every operation tests against the entire scene. */
    visibleMask(polygon:readonly [number,number][],current:()=>boolean):Promise<Uint8Array|undefined> {
      if (!mapping || lost || rebuilding || previewing || alignment || disposed || failed ||
          !visible || view.stationary===false || polygon.length<3 || !current()) return Promise.resolve(undefined);
      let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
      for (const [x,y] of polygon) {
        left=Math.min(left,x);right=Math.max(right,x);
        top=Math.min(top,y);bottom=Math.max(bottom,y);
      }
      pending?.finish(-1);
      return new Promise(resolve=>{
        let mask:Uint8Array|undefined;
        const timer=setTimeout(()=>request.finish(-1),2500);
        const request:PickRequest={pin:true,x:0,y:0,radius:0,current,
          region:{left,right,top,bottom,consume(pixels) {
            const result=new Uint8Array(visibleCount);
            for (let i=0;i<pixels.length;i+=4) {
              if (pixels[i+3]!==255) continue;
              const slot=pixels[i]+256*pixels[i+1]+65536*pixels[i+2]-1;
              if (slot<0 || slot>=total) continue;
              const row=mapping.photoIndex(slot);
              if (row>=0) result[row]=1;
            }
            mask=result;
          }},
          finish() {
            if (pending!==request) return;
            clearTimeout(timer); request.cancel?.(); pending=undefined;
            resolve(mask);
          }
        };
        pending=request;
        requestFrame();
      });
    },
    pick(x:number,y:number,radius:number,pin=false,current?:()=>boolean) {
      if (lost || rebuilding || previewing || pending?.region || (pending?.pin && !pin) || disposed || failed || !visible || view.stationary===false) return Promise.resolve(-1);
      pending?.finish(-1);
      return new Promise<number>(resolve=>{
        const timer=setTimeout(()=>request.finish(-1),400);
        const request:PickRequest={x,y,radius,pin,current,finish(index) {
          if (pending!==request) return;
          clearTimeout(timer); request.cancel?.(); pending=undefined; resolve(index);
        }};
        pending=request;
        requestFrame();
      });
    },
    mark(index:number,pinned=false) {
      if (disposed || (pinned ? pin : hover)===index) return;
      if (pinned) pin=index;
      else hover=index;
      requestFrame();
    },
    reducedDraws:()=>reducedDraws,
    submitted:()=>submitted,
    // FeatureLayer uses a strict cutoff on the centimetre-rounded attribute.
    setGroundLimit(limit=3e38) {
      if (disposed || failed || limit===groundLimit) return;
      pending?.finish(-1);
      hover=pin=-1;
      groundLimit=limit;
      requestFrame();
    },
    previewHidden(rows?:ReadonlySet<number>) {
      if (disposed || failed) return false;
      if (rows) {
        if (!mapping || !focusMask || previewing || !rows.size) return false;
        const slots=new Uint32Array(rows.size);
        let i=0;
        for (const row of rows) {
          if (row<0 || row>=visibleCount) return false;
          const slot=mapping.gpuSlot(row);
          if (slot<0 || slot>=total || focusMask[slot]) return false;
          slots[i++]=slot;
        }
        hiddenPreview=slots;
      } else hiddenPreview=undefined;
      requestFrame();
      return true;
    },
    hideRows(rows:ReadonlySet<number>) {
      return setFocus(rows,'hide');
    },
    setPhotoIndices(indices?:readonly number[]) {
      return setFocus(indices,'photo');
    },
    setSelectionFocus(ids:readonly number[]) {
      return setFocus(ids,'selection');
    },
    setSource(value=0) {
      if (disposed || failed || value===sourceNumber) return;
      pending?.finish(-1);
      hover=pin=-1;
      alignment=undefined;
      sourceNumber=value;
      density=makeDensity(visibleCount);
      requestFrame();
    },
    setHeightRange(range?: readonly [number | null, number | null]) {
      const min=range?.[0] ?? -3e38, max=range?.[1] ?? 3e38;
      if (disposed || failed || (min===minHeight && max===maxHeight)) return;
      pending?.finish(-1);
      hover=pin=-1;
      minHeight=min;
      maxHeight=max;
      requestFrame();
    },
    setAdaptive(value:boolean) {
      if (disposed || adaptive===value) return;
      adaptive=value;
      density=makeDensity(visibleCount);
      clearTimeout(restore);
      requestFrame();
    },
    setVisible(value:boolean) {
      if (disposed || visible===value) return;
      if (!value) { pending?.finish(-1);hover=-1; }
      visible=value;
      if (awaitingDraw) {
        clearTimeout(recoveryTimer);
        if (visible) recoveryTimer=setTimeout(fallback,8000);
      }
      density=makeDensity(visibleCount);
      requestFrame(true);
    },
    refreshEnhancement(){ requestFrame(); },
    setAppearance(color:CloudColor, percent:number) {
      const next = styles[color], alpha = percent / 100;
      if (disposed || failed || (style === next && opacity === alpha)) return;
      style = next;
      opacity = alpha;
      requestFrame();
    },
    setSize(value:number) {
      if (disposed || value===size) return;
      size=value;
      requestFrame();
    },
    destroy:()=>{
    if (disposed) return;
    pending?.finish(-1);
    disposed = true;
    profile?.stop();
    profile=undefined;
    clearTimeout(recoveryTimer);
    context?.canvas?.removeEventListener?.('webglcontextlost',onLost);
    context?.canvas?.removeEventListener?.('webglcontextrestored',onRestored);
    clearTimeout(restore);
    try { node.destroy(); } finally { release(); }
  }};
}
