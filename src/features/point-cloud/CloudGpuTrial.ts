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
  const src = new Float64Array(count * 3), dest = new Float64Array(count * 3);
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
    const channel = (v:number) => Math.min(255,Math.round(v/16)*16);
    for (const p of result.points) {
      const index = i / 3, slot = starts[index % 8]++, k = slot * 3;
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
  if (!count || i !== src.length || !convert(src,dest)) throw Error('Cloud projection unavailable');
  const origin = dest.slice(0,3);
  const positions = new Float32Array(i);
  // Interleave every eighth point first, then every fourth, then every second.
  // Only GPU staging order changes. Each prefix spans the whole source array.
  let out=0;
  for (const start of residues) {
    for (let j=start*3; j<i; j+=24) {
      for (let axis=0;axis<3;axis++) {
        positions[out]=dest[j+axis]-origin[axis];
        if (!Number.isFinite(positions[out])) throw Error('Invalid render coordinates');
        out++;
      }
    }
  }
  return {positions,colors,metrics,origin,indices,slots,clip};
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

export function localView(matrix: readonly number[], origin: Float64Array) {
  const result = new Float32Array(matrix);
  for (let i=0; i<4; i++) {
    result[12+i] = matrix[12+i] + matrix[i]*origin[0] + matrix[i+4]*origin[1] + matrix[i+8]*origin[2];
  }
  return result;
}

// Projected rotation and translation per second, independent of refresh rate.
// The three nested prefixes keep points stable when crossing a speed threshold.
// Choose the density tier from the committed area, but draw a prefix of
// the entire buffer. A tiny crop must retain detail even in a large cloud.
export function gpuDensity(count:number, areaCount=count) {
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
      speed=dt>350 || stride===1 ? 0 : Math.max(rate,speed*Math.exp(-dt/180));
      const fast=speed>(stride===8 ? 0.9 : 1.2);
      const normal=speed>(stride>=4 ? 0.18 : 0.28);
      stride=fast && areaCount>40000 ? 8 : normal && areaCount>15000 ? 4 : 2;
    } else if (stride>1) {
      const elapsed=now-lastMotion;
      if (elapsed>=240) stride=1;
      else if (elapsed>=160) stride=2;
      else if (elapsed>=80) stride=Math.min(4,stride);
    }
    return Math.ceil(count/stride);
  };
}

type PickRequest = { pin:boolean; x:number; y:number; radius:number; finish:(index:number)=>void };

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
function idTarget(gl:WebGL2RenderingContext) {
  const ids=gl.createFramebuffer(), color=gl.createRenderbuffer();
  const resolve=gl.createFramebuffer(), single=gl.createRenderbuffer();
  let key='';
  return {
    destroy() {
      gl.deleteFramebuffer(ids); gl.deleteFramebuffer(resolve);
      gl.deleteRenderbuffer(color); gl.deleteRenderbuffer(single);
    },
    read(request:PickRequest,view:__esri.SceneView,count:number,draw:()=>void) {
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
      const left=Math.max(vx,Math.floor(x)-radius),bottom=Math.max(vy,Math.floor(y)-radius);
      const width=Math.min(vx+w,Math.ceil(x)+radius)-left,height=Math.min(vy+h,Math.ceil(y)+radius)-bottom;
      if (width<=0 || height<=0) return -1;
      const func=gl.getParameter(gl.DEPTH_FUNC), dither=gl.isEnabled(gl.DITHER);
      const scissor=gl.isEnabled(gl.SCISSOR_TEST), box=gl.getParameter(gl.SCISSOR_BOX);
      const pack=gl.getParameter(gl.PACK_ALIGNMENT);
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
        gl.clearBufferfv(gl.COLOR,0,new Float32Array(4));
        draw();
        if (samples) {
          gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,resolve);
          gl.blitFramebuffer(left,bottom,left+width,bottom+height,left,bottom,left+width,bottom+height,gl.COLOR_BUFFER_BIT,gl.NEAREST);
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER,resolve);
        }
        const pixels=new Uint8Array(width*height*4);
        gl.pixelStorei(gl.PACK_ALIGNMENT,1);
        gl.readPixels(left,bottom,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        return nearestSlot(pixels,width,x-left,y-bottom,radius,count);
      } finally {
        gl.bindFramebuffer(gl.FRAMEBUFFER,ids);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,null);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,scene); gl.bindFramebuffer(gl.READ_FRAMEBUFFER,read);
        gl.bindRenderbuffer(gl.RENDERBUFFER,rb);
        gl.pixelStorei(gl.PACK_ALIGNMENT,pack);
        gl.depthMask(true); gl.depthFunc(func);
        if (dither) gl.enable(gl.DITHER);
        gl.scissor(box[0],box[1],box[2],box[3]);
        if (!scissor) gl.disable(gl.SCISSOR_TEST);
      }
    }
  };
}

export function startTrial(RenderNode: any, view: __esri.SceneView, data: ReturnType<typeof trialBuffers>,
  size: number, ready: () => void, fail: () => void) {
  let release = () => {};
  let draw: ((camera: __esri.RenderCamera) => void) | undefined;
  const total=data.colors.length/3;
  let density=gpuDensity(total), adaptive=false, submitted=total, reducedDraws=0;
  let restore:ReturnType<typeof setTimeout>|undefined;
  let pending:PickRequest|undefined, targetBuffer:ReturnType<typeof idTarget>|undefined;
  const styles: Record<CloudColor,number> = {rgb:0,elevation:1,distance:2,source:3,mono:4};
  let style = 0, opacity = 1;
  const mapping = data.clip ? clipMapping(data) : undefined;
  mapping?.update(65535,65535,65535);
  let limits = [65535,65535,65535], committed = limits;
  let previewing = false, visibleCount = total;
  let uploads = 0, clipChanges = 0, previews = 0;
  let indexUploads=0, submittedPoints=0;
  let sourceNumber=0, indexRevision=0;
  let photoMask:Uint8Array | undefined;
  let photoCount=0;
  let minHeight=-3e38, maxHeight=3e38, groundLimit=3e38;
  let hover=-1, pin=-1;
  let visible = true;
  let disposed = false, failed = false, draws = 0;
  function setup(gl: WebGL2RenderingContext) {
    const program = gl.createProgram(), vao = gl.createVertexArray();
    const buffers: WebGLBuffer[] = [];
    release = () => {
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
      uniform vec3 limits;
      uniform mat4 projection, modelView;
      uniform int style;
      // Same stops as the photo and FeatureLayer. Never use projected globe Z.
      vec3 appearance() {
        if (style == 1) {
          float h = metrics.x;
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
        if ((sourceNumber > 0.0 && floor(metrics.z/4.0) != sourceNumber) ||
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
      void main(){ if(distance(gl_PointCoord,vec2(0.5))>0.5) discard; if(mode>1.5){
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
    let elements: WebGLBuffer | null = null;
    let slots = new Uint32Array(0), indexedRevision = -1;
    const sourceLocation = gl.getUniformLocation(program,'sourceNumber');
    const ground = gl.getUniformLocation(program,'groundLimit');
    const lower = gl.getUniformLocation(program,'minHeight');
    const upper = gl.getUniformLocation(program,'maxHeight');
    const clipLocation = gl.getUniformLocation(program,'limits');
    const projection = gl.getUniformLocation(program,'projection');
    const modelView = gl.getUniformLocation(program,'modelView');
    const styleLocation = gl.getUniformLocation(program,'style');
    const opacityLocation = gl.getUniformLocation(program,'opacity');
    const mode=gl.getUniformLocation(program,'mode');
    const diameter = gl.getUniformLocation(program,'diameter');
    return (camera: __esri.RenderCamera) => {
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.uniformMatrix4fv(projection,false,new Float32Array(camera.projectionMatrix));
      gl.uniformMatrix4fv(modelView,false,localView(camera.viewMatrix,data.origin));
      gl.uniform1f(sourceLocation,sourceNumber);
      gl.uniform1f(ground,groundLimit);
      gl.uniform1f(lower,minHeight);
      gl.uniform1f(upper,maxHeight);
      gl.uniform3f(clipLocation,limits[0],limits[1],limits[2]);
      gl.uniform1i(styleLocation,style);
      gl.uniform1f(opacityLocation,opacity);
      gl.uniform1f(mode,0);
      gl.uniform1f(diameter,size * 8/3 * camera.pixelRatio);
      const count=adaptive && !sourceNumber && !photoMask ? density(camera,view.stationary===false,performance.now()) : total;
      // Retain the original slot order for depth ties and adaptive prefixes.
      // Preview must be able to expand beyond the last committed crop.
      const indexed = mapping && (photoMask || (!previewing && visibleCount <= total / 2));
      const indexCount = photoMask ? photoCount : visibleCount;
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
            for (let slot=0; slot<total; slot++) {
              if (photoMask ? photoMask[slot] : mapping.photoIndex(slot)>=0) slots[n++]=slot;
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
      const drawPoints = () => {
        if (!submittedPoints) return;
        if (indexed) gl.drawElements(gl.POINTS,submittedPoints,gl.UNSIGNED_INT,0);
        else gl.drawArrays(gl.POINTS,0,count);
      };
      if (opacity === 1) {
        drawPoints();
      } else {
        // Resolve nearest depth before blending so opacity is independent of
        // adaptive buffer order. Leave depth intact for the ID pass.
        const func = gl.getParameter(gl.DEPTH_FUNC);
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
      if (pending) {
        const request=pending;
        let index=-1;
        try {
          if (view.stationary!==false && total<=0xffffff) {
            targetBuffer ??= idTarget(gl);
            gl.uniform1f(mode,1);
            const slot=targetBuffer.read(request,view,count,drawPoints);
            if (slot>=0) index=mapping ? mapping.photoIndex(slot) : data.indices[slot];
          }
        } catch (error) { console.warn('GPU point pick unavailable',error); }
        request.finish(index);
      }
      if (hover>=0 || pin>=0) {
        const func=gl.getParameter(gl.DEPTH_FUNC);
        gl.depthMask(false);
        gl.depthFunc(func===gl.GREATER || func===gl.GEQUAL ? gl.GEQUAL : gl.LEQUAL);
        const ring=(index:number,kind:number)=>{
          if (index<0 || index>=visibleCount || previewing) return;
          const slot=mapping ? mapping.gpuSlot(index) : data.slots[index];
          if (slot<0 || (photoMask && !photoMask[slot])) return;
          gl.uniform1f(mode,kind);
          gl.uniform1f(diameter,(kind===2 ? 16 : 20)*camera.pixelRatio);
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
          if (!disposed && !failed && visible && adaptive) node.requestRender();
        },85);
      }
    };
  }
  const Node = RenderNode.createSubclass({
    render(this: __esri.RenderNode) {
      const target = this.bindRenderTarget();
      if (!visible || disposed || failed) return target;
      const gl = this.gl;
      try {
        if (gl.isContextLost()) throw Error('Context lost');
        draw ??= setup(gl);
        draw(this.camera);
        if (++draws === 1) queueMicrotask(() => { if (!disposed) ready(); });
      } catch (error) {
        failed = true;
        console.warn('Point cloud GPU trial',error);
        queueMicrotask(() => { if (!disposed) fail(); });
      } finally {
        gl.bindVertexArray(null);
        gl.bindBuffer(gl.ARRAY_BUFFER,null);
        this.resetWebGLState();
      }
      return target;
    }
  });
  const node = new Node({view, consumes:{required:['opaque-color']}, produces:'opaque-color'});
  return {draws:()=>draws,
    clipStats: () => ({uploads, clipChanges, previews, indexUploads, submittedPoints}),
    // Frame the committed area at full detail, independently of the motion prefix.
    // Use the staged Float32 values so equality at height limits matches WebGL.
    frameBounds(cloud:ResidentCloud) {
      const points=cloud.result.points;
      if (!mapping || disposed || failed || !visible || previewing || points.length!==total) return;
      const min=Math.fround(minHeight), max=Math.fround(maxHeight), ground=Math.fround(groundLimit);
      const dx=cloud.east/(111320*Math.cos(cloud.lat*Math.PI/180)), dy=cloud.north/111320;
      let xmin=Infinity, ymin=Infinity, xmax=-Infinity, ymax=-Infinity;
      for (let i=0; i<visibleCount; i++) {
        const slot=mapping.gpuSlot(i), m=slot*4, h=data.metrics[m+3];
        if ((photoMask && !photoMask[slot]) || h<min || h>max || h>=ground ||
            (sourceNumber && Math.floor(data.metrics[m+2]/4)!==sourceNumber)) continue;
        const point=points[data.indices[slot]];
        // Keep nearby points together across the antimeridian.
        const x=point.lon+dx+360*Math.round((cloud.lon-point.lon)/360);
        const y=point.lat+dy;
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        xmin=Math.min(xmin,x); xmax=Math.max(xmax,x);
        ymin=Math.min(ymin,y); ymax=Math.max(ymax,y);
      }
      if (xmin<=xmax) return {xmin,ymin,xmax,ymax};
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
      pending?.finish(-1);
      limits=next;
      previewing=preview;
      if (preview) previews++;
      if (!preview && changed) {
        clipChanges++;
        indexRevision++;
        photoMask=undefined;
        committed=next;
        visibleCount=mapping.update(next[0],next[1],next[2]);
        density=gpuDensity(total,visibleCount);
        hover=pin=-1;
      }
      node.requestRender();
      return visibleCount;
    },
    pick(x:number,y:number,radius:number,pin=false) {
      if (previewing || (pending?.pin && !pin) || disposed || failed || !visible || view.stationary===false) return Promise.resolve(-1);
      pending?.finish(-1);
      return new Promise<number>(resolve=>{
        const timer=setTimeout(()=>request.finish(-1),400);
        const request:PickRequest={x,y,radius,pin,finish(index) {
          if (pending!==request) return;
          clearTimeout(timer); pending=undefined; resolve(index);
        }};
        pending=request;
        node.requestRender();
      });
    },
    mark(index:number,pinned=false) {
      if (disposed || (pinned ? pin : hover)===index) return;
      if (pinned) pin=index;
      else hover=index;
      node.requestRender();
    },
    reducedDraws:()=>reducedDraws,
    submitted:()=>submitted,
    // FeatureLayer uses a strict cutoff on the centimetre-rounded attribute.
    setGroundLimit(limit=3e38) {
      if (disposed || failed || limit===groundLimit) return;
      pending?.finish(-1);
      hover=pin=-1;
      groundLimit=limit;
      node.requestRender();
    },
    // Map the photo snapshot to stable draw slots. Keep the crop mapping intact
    // so a refocus can recover points outside the previous photo frame.
    setPhotoIndices(indices?:readonly number[]) {
      if (!mapping || disposed || failed || (indices && previewing)) return false;
      if (!indices && !photoMask) return true;
      const mask=indices ? new Uint8Array(total) : undefined;
      let count=0;
      if (indices && mask) {
        for (const index of indices) {
          const slot=mapping.gpuSlot(index);
          if (!Number.isInteger(slot) || slot<0 || slot>=total) return false;
          if (!mask[slot]) { mask[slot]=1; count++; }
        }
        if (!count) return false;
      }
      pending?.finish(-1);
      hover=pin=-1;
      photoMask=mask;
      photoCount=count;
      indexRevision++;
      node.requestRender();
      return true;
    },
    setSource(value=0) {
      if (disposed || failed || value===sourceNumber) return;
      pending?.finish(-1);
      hover=pin=-1;
      sourceNumber=value;
      node.requestRender();
    },
    setHeightRange(range?: readonly [number | null, number | null]) {
      const min=range?.[0] ?? -3e38, max=range?.[1] ?? 3e38;
      if (disposed || failed || (min===minHeight && max===maxHeight)) return;
      pending?.finish(-1);
      hover=pin=-1;
      minHeight=min;
      maxHeight=max;
      node.requestRender();
    },
    setAdaptive(value:boolean) {
      if (disposed || adaptive===value) return;
      adaptive=value;
      density=gpuDensity(total,visibleCount);
      clearTimeout(restore);
      node.requestRender();
    },
    setVisible(value:boolean) {
      if (disposed || visible===value) return;
      if (!value) { pending?.finish(-1);hover=-1; }
      visible=value;
      node.requestRender();
    },
    setAppearance(color:CloudColor, percent:number) {
      const next = styles[color], alpha = percent / 100;
      if (disposed || failed || (style === next && opacity === alpha)) return;
      style = next;
      opacity = alpha;
      node.requestRender();
    },
    setSize(value:number) {
      if (disposed || value===size) return;
      size=value;
      node.requestRender();
    },
    destroy:()=>{
    if (disposed) return;
    pending?.finish(-1);
    disposed = true;
    clearTimeout(restore);
    try { node.destroy(); } finally { release(); }
  }};
}
