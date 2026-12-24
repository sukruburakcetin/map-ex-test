import type { PointCloudFeature } from '../../utils/pointCloudUtils';

// Preserve the committed WGS84 coordinates. Subtract a local origin in double
// precision before converting to floats so street details survive globe scale.
export function trialBuffers(features: Iterable<PointCloudFeature>, count: number, offset: number,
  convert: (src: Float64Array, dest: Float64Array) => unknown) {
  const src = new Float64Array(count * 3), dest = new Float64Array(count * 3);
  const colors = new Uint8Array(count * 3);
  const indices=new Uint32Array(count), slots=new Uint32Array(count);
  let i = 0;
  for (const {geometry:g, attributes:a} of features) {
    if (!g || !Number.isFinite(g.longitude) || !Number.isFinite(g.latitude) ||
        !Number.isFinite(g.z) || !/^#[0-9a-f]{6}$/i.test(a.colorCode)) throw Error('Invalid cloud point');
    indices[i/3]=a.pointIndex ?? i/3;
    src[i] = g.longitude;
    src[i+1] = g.latitude;
    src[i+2] = g.z + offset;
    const rgb = parseInt(a.colorCode.slice(1), 16);
    colors[i++] = rgb >> 16;
    colors[i++] = rgb >> 8;
    colors[i++] = rgb;
  }
  if (!count || i !== src.length || !convert(src,dest)) throw Error('Cloud projection unavailable');
  const origin = dest.slice(0,3);
  const positions = new Float32Array(i);
  // Interleave every eighth point first, then every fourth, then every second.
  // Only GPU staging order changes. Each prefix spans the whole source array.
  const orderedColors = new Uint8Array(i);
  let out=0;
  for (const start of [0,4,2,6,1,5,3,7]) {
    for (let j=start*3; j<i; j+=24) {
      slots[indices[j/3]]=out/3;
      for (let axis=0;axis<3;axis++) {
        positions[out]=dest[j+axis]-origin[axis];
        if (!Number.isFinite(positions[out])) throw Error('Invalid render coordinates');
        orderedColors[out++]=colors[j+axis];
      }
    }
  }
  for (let index=0;index<count;index++) indices[slots[index]]=index;
  return {positions,colors:orderedColors,origin,indices,slots};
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
export function gpuDensity(count:number) {
  let previous=0, speed=0, stride=1, lastMotion=0;
  const prior=new Float64Array(12);
  return (camera:__esri.RenderCamera, moving:boolean, now:number) => {
    if (count<5000) return count;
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
      stride=fast && count>40000 ? 8 : normal && count>15000 ? 4 : 2;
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
      uniform mat4 projection, modelView;
      uniform float diameter;
      uniform float mode;
      flat out vec3 rgb;
      void main(){ gl_Position=projection*modelView*vec4(position,1.0); gl_PointSize=diameter;
        int id=gl_VertexID+1;
        rgb=mode==1.0 ? vec3(id&255,(id>>8)&255,(id>>16)&255)/255.0 : color; }`);
    shader(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float;
      uniform float mode;
      flat in vec3 rgb;
      out vec4 pixel;
      void main(){ if(distance(gl_PointCoord,vec2(0.5))>0.5) discard; if(mode>1.5){
          float r=distance(gl_PointCoord,vec2(0.5));
          if(r<0.29) discard;
          pixel=vec4(r>0.44 ? vec3(0.12) : (mode==2.0 ? vec3(1.0,0.74,0.12) : vec3(0.15,0.9,1.0)),1.0);
        } else pixel=vec4(rgb,1.0); }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Shader link failed');
    gl.bindVertexArray(vao);
    [data.positions,data.colors].forEach((values,index) => {
      const buffer = gl.createBuffer();
      if (!buffer) throw Error('Buffer unavailable');
      buffers.push(buffer);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW);
      if (gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE)!==values.byteLength) throw Error('Incomplete upload');
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index,3,index ? gl.UNSIGNED_BYTE : gl.FLOAT,!!index,0,0);
    });
    const projection = gl.getUniformLocation(program,'projection');
    const modelView = gl.getUniformLocation(program,'modelView');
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
      gl.uniform1f(mode,0);
      gl.uniform1f(diameter,size * 8/3 * camera.pixelRatio);
      const count=adaptive ? density(camera,view.stationary===false,performance.now()) : total;
      gl.drawArrays(gl.POINTS,0,count);
      submitted=count;
      if (pending) {
        const request=pending;
        let index=-1;
        try {
          if (view.stationary!==false && total<=0xffffff) {
            targetBuffer ??= idTarget(gl);
            gl.uniform1f(mode,1);
            const slot=targetBuffer.read(request,view,count,()=>gl.drawArrays(gl.POINTS,0,count));
            if (slot>=0) index=data.indices[slot];
          }
        } catch (error) { console.warn('GPU point pick unavailable',error); }
        request.finish(index);
      }
      if (hover>=0 || pin>=0) {
        const func=gl.getParameter(gl.DEPTH_FUNC);
        gl.depthMask(false);
        gl.depthFunc(func===gl.GREATER || func===gl.GEQUAL ? gl.GEQUAL : gl.LEQUAL);
        const ring=(index:number,kind:number)=>{
          if (index<0 || index>=total) return;
          gl.uniform1f(mode,kind);
          gl.uniform1f(diameter,(kind===2 ? 16 : 20)*camera.pixelRatio);
          gl.drawArrays(gl.POINTS,data.slots[index],1);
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
    pick(x:number,y:number,radius:number,pin=false) {
      if ((pending?.pin && !pin) || disposed || failed || !visible || view.stationary===false) return Promise.resolve(-1);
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
    setAdaptive(value:boolean) {
      if (disposed || adaptive===value) return;
      adaptive=value;
      density=gpuDensity(total);
      clearTimeout(restore);
      node.requestRender();
    },
    setVisible(value:boolean) {
      if (disposed || visible===value) return;
      if (!value) { pending?.finish(-1);hover=-1; }
      visible=value;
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
