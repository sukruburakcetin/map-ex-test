import {createFormsRenderer,type ObjectForms} from './objectForms';
import {beamVertex,beamFragment} from './fovBeam';
import { scanBasis } from './scanReveal';
import { splatVertex,splatFragment,quadVertex,edlFragment } from './enhancedPointShaders';
import type { PointCloudPoint } from '../../utils/pointCloudUtils';
import type { CloudDisplay } from './pointCloudMapPolicy';

type GL=WebGL2RenderingContext;
type Matrix=Float32Array | number[];
type Frame={
  space?:import('./scanReveal').Space;
  display:CloudDisplay; draw:()=>void; redraw:()=>void;
  position:WebGLBuffer; mask?:WebGLBuffer|null; bytes?:boolean;
  metrics?:WebGLBuffer; clip?:WebGLBuffer; filters?:number[]; limits?:number[];
  rows:readonly PointCloudPoint[]; indices?:Uint32Array;
  projection:Matrix; view:Matrix; model?:Matrix; diameter:number; opacity:number;
};
const identity=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
// Keep the first RGB frame cheap. Use four bytes per point instead of four floats.
export function pointSamples(rows:Frame['rows'],indices?:Uint32Array){
  const values=new Uint8ClampedArray((indices?.length ?? rows.length)*4);
  for(let i=0,j=0;i<values.length/4;i++,j+=4){
    const p=rows[indices ? indices[i] : i];
    values[j]=p.r ?? 160;values[j+1]=p.g ?? 160;values[j+2]=p.b ?? 160;
  }
  return new Uint8Array(values.buffer);
}
function program(g:GL,vert:string,frag:string){
  const p=g.createProgram();
  if(!p) throw Error('Program allocation failed');
  try {
    for(const [type,source] of [[g.VERTEX_SHADER,vert],[g.FRAGMENT_SHADER,frag]] as const){
      const s=g.createShader(type);
      if(!s) throw Error('Shader allocation failed');
      try {
        g.shaderSource(s,source);g.compileShader(s);
        if(!g.getShaderParameter(s,g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(s) || 'Shader compilation failed');
        g.attachShader(p,s);
      } finally {g.deleteShader(s);}
    }
    g.linkProgram(p);
    if(!g.getProgramParameter(p,g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p) || 'Shader link failed');
    return p;
  } catch(error){g.deleteProgram(p);throw error;}
}

// Snapshot state on the shared SDK context. No READ_FRAMEBUFFER or host clears.
function save(g:GL){
  const get=(key:number)=>g.getParameter(key);
  const active=get(g.ACTIVE_TEXTURE), vao=get(g.VERTEX_ARRAY_BINDING), array=get(g.ARRAY_BUFFER_BINDING);
  const target=get(g.DRAW_FRAMEBUFFER_BINDING), shader=get(g.CURRENT_PROGRAM);
  const unpack=get(g.PIXEL_UNPACK_BUFFER_BINDING);
  const viewport=get(g.VIEWPORT),range=get(g.DEPTH_RANGE),mask=get(g.COLOR_WRITEMASK);
  const depth=get(g.DEPTH_WRITEMASK),func=get(g.DEPTH_FUNC);
  const blend=[g.BLEND_SRC_RGB,g.BLEND_DST_RGB,g.BLEND_SRC_ALPHA,g.BLEND_DST_ALPHA,g.BLEND_EQUATION_RGB,g.BLEND_EQUATION_ALPHA].map(get);
  const flags=[g.BLEND,g.CULL_FACE,g.DEPTH_TEST,g.SCISSOR_TEST,g.STENCIL_TEST,g.SAMPLE_ALPHA_TO_COVERAGE,g.SAMPLE_COVERAGE];
  const enabled=flags.map(k=>g.isEnabled(k));
  const units=[0,1].map(i=>{
    g.activeTexture(g.TEXTURE0+i);
    return [get(g.TEXTURE_BINDING_2D),get(g.SAMPLER_BINDING)];
  });
  const host=()=>{
    g.bindFramebuffer(g.DRAW_FRAMEBUFFER,target);
    g.viewport(viewport[0],viewport[1],viewport[2],viewport[3]);
    g.depthRange(range[0],range[1]);
    g.colorMask(mask[0],mask[1],mask[2],mask[3]);
    flags.forEach((k,i)=>enabled[i]?g.enable(k):g.disable(k));
  };
  return {host,viewport,range,func,elements:get(g.ELEMENT_ARRAY_BUFFER_BINDING),restore(){
    host();g.depthMask(depth);g.depthFunc(func);
    g.blendEquationSeparate(blend[4],blend[5]);g.blendFuncSeparate(blend[0],blend[1],blend[2],blend[3]);
    units.forEach(([t,s],i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);g.bindSampler(i,s);});
    g.activeTexture(active);g.useProgram(shader);g.bindVertexArray(vao);
    g.bindBuffer(g.ARRAY_BUFFER,array);g.bindBuffer(g.PIXEL_UNPACK_BUFFER,unpack);
  }};
}

export function createEnhancedPass(controller?:import('./semanticController').SemanticController,scan?:import('./scanReveal').ScanReveal,
  readFocus?:()=>import('./livePhotoFocus').LivePose|undefined,
  readSwap?:()=>{image:string|null|undefined;time:number}|undefined,
  tomo?:import('./tomography').Tomography, nearUnavailable?:()=>void,forms?:ObjectForms){
  let renderer:ReturnType<typeof createFormsRenderer>|undefined,formsFailed=false;
  let objects:import('./semanticWorker').Classification|undefined,ids:WebGLBuffer|null=null;
  let sceneOwner=false,photoIds:Uint16Array|undefined;
  // Reduce per-point filters once on upload. Repainting or moving the pointer
  // must never walk the cloud. Each row holds HAG, source and crop extrema.
  let bounds:Float32Array|undefined;
  let history:{color:WebGLTexture;depth:WebGLTexture}|undefined;
  let lastSwap=-Infinity,fadeStart=-Infinity,lastPhoto:string|null|undefined,lastRef:unknown;
  const matrices=new Float64Array(48);
  let basis:ReturnType<typeof scanBasis>,lastOrigin:Float64Array|undefined,lastLon=NaN,lastLat=NaN;
  let sweep=-1,readyRadius=0;
  let unsubscribe:(()=>void)|undefined, pending:import('./semanticWorker').Classification|undefined;
  let labels:WebGLBuffer|null=null, heights:WebGLBuffer|null=null, confidence:WebGLBuffer|null=null, ready=false;
  let gl:GL|undefined, failed=false;
  let points:WebGLProgram|null=null,quad:WebGLProgram|null=null,vao:WebGLVertexArrayObject|null=null;
  let beam:WebGLProgram|null=null,beamFailed=false;
  const beamLocations=new Map<string,WebGLUniformLocation|null>();
  const eye=new Float32Array(3);
  let target:WebGLFramebuffer|null=null,color:WebGLTexture|null=null,depth:WebGLTexture|null=null,extra:WebGLBuffer|null=null;
  let width=0,height=0,rows:Frame['rows']|undefined,indices:Frame['indices'];
  let mode=0,previous=0,start=0,generation=controller?.generation;
  const locations=new Map<string,WebGLUniformLocation|null>();
  let localHag:Float32Array|undefined;
  function dispose(){
    if(sceneOwner && forms?.boxes===objects?.objectCatalog)forms?.reset();
    renderer?.dispose();renderer=undefined;formsFailed=false;
    if(ids)gl?.deleteBuffer(ids);
    ids=null;photoIds=undefined;objects=undefined;bounds=undefined;
    unsubscribe?.();unsubscribe=undefined;pending=undefined;localHag=undefined;ready=false;
    if(gl){
      if(history){gl.deleteTexture(history.color);gl.deleteTexture(history.depth);history=undefined;}
      lastRef=undefined;
      if(labels)gl.deleteBuffer(labels);
      if(heights)gl.deleteBuffer(heights);
      if(confidence)gl.deleteBuffer(confidence);
      labels=heights=confidence=null;
      if(beam)gl.deleteProgram(beam);
      gl.deleteProgram(points);gl.deleteProgram(quad);gl.deleteFramebuffer(target);
      gl.deleteTexture(color);gl.deleteTexture(depth);gl.deleteVertexArray(vao);gl.deleteBuffer(extra);
    }
    beam=null;beamFailed=false;beamLocations.clear();
    points=quad=null;target=null;color=depth=null;vao=null;extra=null;
    gl=undefined;rows=undefined;indices=undefined;locations.clear();width=height=mode=previous=0;
  }
  function render(context:WebGLRenderingContext|GL,f:Frame){
    if(!f.display.enhancedMode || failed || !('createVertexArray' in context) || context.isContextLost()){
      if(f.display.nearGround)nearUnavailable?.();
      return false;
    }
    const g=context;
    if(gl && gl!==g) dispose();
    gl=g;
    const state=save(g);
    try {
      const [x,y,w,h]=state.viewport;
      if(!w || !h)return false;
      if(w*h>10000000){if(f.display.nearGround)nearUnavailable?.();return false;}
      if(!points){
        points=program(g,splatVertex,splatFragment);quad=program(g,quadVertex,edlFragment);
        vao=g.createVertexArray();target=g.createFramebuffer();color=g.createTexture();depth=g.createTexture();extra=g.createBuffer();
        if(!vao||!target||!color||!depth||!extra) throw Error('EDL allocation failed');
      }
      const uniform=(name:string,post=false)=>{
        const id=Number(post)+name;
        if(!locations.has(id)) locations.set(id,g.getUniformLocation((post?quad:points)!,name));
        return locations.get(id)!;
      };
      g.bindFramebuffer(g.DRAW_FRAMEBUFFER,target);
      g.bindBuffer(g.PIXEL_UNPACK_BUFFER,null);
      let resize=w!==width||h!==height;
      // Only reuse pixels when the photo, ENU reference and all matrices
      // match. Moving cameras fade in fresh points, never a stale silhouette.
      const stamp=tomo?.active ? undefined : readSwap?.(),nowMs=performance.now();
      const reference=f.space && 'reference' in f.space ? f.space.reference : undefined;
      const same=!f.display.nearGround && !!reference && lastPhoto===stamp?.image && lastRef===reference &&
        matrices.every((n,i)=>n===(i<16?f.view[i]:i<32?f.projection[i-16]:(f.model ?? identity)[i-32]));
      const begin=stamp && stamp.time!==lastSwap && nowMs-stamp.time<240 &&
        !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if(stamp)lastSwap=stamp.time;
      if(tomo?.active)fadeStart=-Infinity;
      if(begin)fadeStart=nowMs;
      const blend=Math.min(1,(nowMs-fadeStart)/160);
      if(history && (resize || begin || !same || blend>=1)){
        g.deleteTexture(history.color);g.deleteTexture(history.depth);history=undefined;
      }
      if(begin && same && !resize && color && depth && w*h<=2500000){
        const c=g.createTexture(),z=g.createTexture();
        if(c && z){
          history={color,depth};resize=true;color=c;depth=z;
        }else{g.deleteTexture(c);g.deleteTexture(z);}
      }
      if(reference && stamp){
        matrices.set(f.view);matrices.set(f.projection,16);matrices.set(f.model ?? identity,32);
        lastPhoto=stamp.image;lastRef=reference;
      }else lastRef=undefined;

      for(let i=0;i<2;i++){
        const tex=i?depth:color;
        g.activeTexture(g.TEXTURE0+i);g.bindSampler(i,null);g.bindTexture(g.TEXTURE_2D,tex);
        if(resize){
          for(const key of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D,key,g.NEAREST);
          g.texImage2D(g.TEXTURE_2D,0,i?g.DEPTH_COMPONENT24:g.RGBA8,w,h,0,i?g.DEPTH_COMPONENT:g.RGBA,i?g.UNSIGNED_INT:g.UNSIGNED_BYTE,null);
          g.framebufferTexture2D(g.DRAW_FRAMEBUFFER,i?g.DEPTH_ATTACHMENT:g.COLOR_ATTACHMENT0,g.TEXTURE_2D,tex,0);
        }
      }
      if(resize && g.checkFramebufferStatus(g.DRAW_FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE) throw Error('Incomplete cloud framebuffer');
      width=w;height=h;
      g.viewport(0,0,w,h);g.depthRange(0,1);
      for(const k of [g.BLEND,g.CULL_FACE,g.SCISSOR_TEST,g.STENCIL_TEST,g.SAMPLE_ALPHA_TO_COVERAGE,g.SAMPLE_COVERAGE]) g.disable(k);
      const reversed=state.func===g.GREATER || state.func===g.GEQUAL;
      g.colorMask(true,true,true,true);g.enable(g.DEPTH_TEST);g.depthMask(true);
      g.depthFunc(reversed?g.GREATER:g.LESS);
      g.clearBufferfv(g.COLOR,0,[0,0,0,0]);g.clearBufferfv(g.DEPTH,0,[reversed?0:1]);
      g.bindVertexArray(vao);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,state.elements);
      const attr=(i:number,b:WebGLBuffer|null|undefined,n:number,type:number,normalized=false)=>{
        if(!b){g.disableVertexAttribArray(i);return;}
        g.bindBuffer(g.ARRAY_BUFFER,b);g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,type,normalized,0,0);
      };
      attr(0,f.position,3,g.FLOAT);attr(1,f.mask,4,f.bytes?g.UNSIGNED_BYTE:g.FLOAT);
      attr(2,f.metrics,4,g.FLOAT);attr(3,f.clip,3,g.UNSIGNED_SHORT);attr(4,extra,4,g.UNSIGNED_BYTE);
      if(rows!==f.rows || indices!==f.indices || generation!==controller?.generation){
        generation=controller?.generation;
        const data=pointSamples(f.rows,f.indices);
        g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);
        if(g.getBufferParameter(g.ARRAY_BUFFER,g.BUFFER_SIZE)!==data.byteLength) throw Error('Incomplete point attributes');
        if(sceneOwner && forms?.boxes===objects?.objectCatalog)forms?.reset();
        sceneOwner=!!f.metrics;objects=undefined;bounds=undefined;
        rows=f.rows;indices=f.indices;
        unsubscribe?.();pending=undefined;localHag=undefined;ready=false;mode=0;
        const redraw=f.redraw;
        unsubscribe=controller?.subscribe(rows,indices,data=>{pending=data;redraw();});
      }
      if(pending){
        labels ??=g.createBuffer();heights ??=g.createBuffer();confidence ??=g.createBuffer();
        if(!labels || !heights || !confidence)throw Error('Semantic buffer allocation failed');
        for(const [buffer,values] of [[labels,pending.classIds],[heights,pending.hag],[confidence,pending.confidence]] as const){
          g.bindBuffer(g.ARRAY_BUFFER,buffer);g.bufferData(g.ARRAY_BUFFER,values,g.STATIC_DRAW);
          if(g.getBufferParameter(g.ARRAY_BUFFER,g.BUFFER_SIZE)!==values.byteLength)throw Error('Incomplete semantic upload');
        }
        if(pending.objectIds && forms){
          ids??=g.createBuffer();
          if(ids){
            g.bindBuffer(g.ARRAY_BUFFER,ids);g.bufferData(g.ARRAY_BUFFER,pending.objectIds,g.STATIC_DRAW);
            if(g.getBufferParameter(g.ARRAY_BUFFER,g.BUFFER_SIZE)===pending.objectIds.byteLength)objects=pending;
            photoIds=pending.objectIds;
          }
        }
        if(f.metrics && objects?.objectCatalog && objects.objectIds && f.space && 'origin' in f.space){
          const space=f.space as typeof f.space & {clip?:Uint16Array;metrics?:Float32Array};
          bounds=new Float32Array(objects.objectCatalog.length/12*7);
          for(let i=0;i<bounds.length;i+=7)bounds[i]=bounds[i+2]=Infinity;
          for(let i=0;i<objects.objectIds.length;i++){
            const id:number=objects.objectIds[i];if(!id)continue;
            const k=(id-1)*7,h=objects.hag[i];
            bounds[k]=Math.min(bounds[k],h);bounds[k+1]=Math.max(bounds[k+1],h);
            const source=space.metrics?Math.floor(space.metrics[i*4+2]/4):0;
            bounds[k+2]=Math.min(bounds[k+2],source);bounds[k+3]=Math.max(bounds[k+3],source);
            if(space.clip)for(let j=0;j<3;j++)bounds[k+4+j]=Math.max(bounds[k+4+j],space.clip[3*i+j]);
          }
        }
        localHag=pending.hag;pending=undefined;ready=true;
      }
      attr(5,ready?labels:null,1,g.UNSIGNED_BYTE);attr(6,ready?heights:null,1,g.FLOAT);
      attr(7,ready?confidence:null,1,g.UNSIGNED_BYTE,true);
      const mapped=!f.metrics && forms?.active && objects ? forms.idsFor(f.rows):undefined;
      if(mapped && ids && mapped!==photoIds){
        g.bindBuffer(g.ARRAY_BUFFER,ids);g.bufferData(g.ARRAY_BUFFER,mapped,g.STATIC_DRAW);
        photoIds=mapped;
      }
      attr(8,objects?ids:null,1,g.UNSIGNED_SHORT);
      g.useProgram(points);
      const linked=forms?.active && objects && (mapped || objects.objectCatalog===forms.boxes);
      g.uniform1f(uniform('u_selectedObjectId'),linked?forms!.selected:0);
      g.uniform1f(uniform('u_hoveredObjectId'),linked?forms!.hovered:0);
      const pose=f.metrics && f.display.liveFocus ? readFocus?.() : undefined;
      if(pose && f.space && 'origin' in f.space){
        const {lon,lat}=pose;
        if(lastOrigin!==f.space.origin || lastLon!==lon || lastLat!==lat){
          lastOrigin=f.space.origin;lastLon=lon;lastLat=lat;
          basis=scanBasis({lon,lat,rawLon:lon,rawLat:lat,max:150,scale:111320*Math.cos(lat*Math.PI/180)},f.space);
        }
        if(basis){
          const {up,origin}=basis,scale=1/(up[0]*up[0]+up[1]*up[1]+up[2]*up[2]);
          eye[0]=origin[0]+up[0]*pose.height;
          eye[1]=origin[1]+up[1]*pose.height;
          eye[2]=origin[2]+up[2]*pose.height;
          g.uniform3fv(uniform('u_fovOrigin'),eye);
          g.uniform3fv(uniform('u_fovEast'),basis.east);g.uniform3fv(uniform('u_fovNorth'),basis.north);
          g.uniform3f(uniform('u_fovUp'),up[0]*scale,up[1]*scale,up[2]*scale);
          g.uniform3fv(uniform('u_fovDir'),pose.dir);
          g.uniform1f(uniform('u_fovCosHalf'),pose.cos);g.uniform1f(uniform('u_fovMaxDist'),150);
          g.uniform1i(uniform('u_isolate'),Number(f.display.focusStyle==='isolate'));
        }
      }
      g.uniform1f(uniform('u_fovActive'),pose && basis ? 1:0);
      const slice=tomo?.active && f.space ? tomo.sample(f.space) : undefined;
      g.uniform1f(uniform('u_tomoActive'),slice?1:0);
      if(slice && tomo){
        const {origin,east,north}=slice.basis;
        g.uniform2f(uniform('u_tomoOrigin'),origin[0],origin[1]);
        g.uniform1f(uniform('u_tomoOriginZ'),origin[2]);
        g.uniform3fv(uniform('u_tomoEast'),east);
        g.uniform3fv(uniform('u_tomoNorth'),north);
        g.uniform2fv(uniform('u_tomoDir'),slice.dir);
        g.uniform1f(uniform('u_tomoOffset'),tomo.offset);
        g.uniform1f(uniform('u_tomoHalfWidth'),tomo.thickness*.5);
        g.uniform1f(uniform('u_tomoGhostOutside'),tomo.ghost ? .08 : 0);
      }
      const wave=scan && f.space ? scan.sample(f.space,ready) : undefined;
      g.uniform1f(uniform('u_scanActive'),wave?1:0);
      if(wave){
        if(wave.start!==sweep){sweep=wave.start;readyRadius=ready?0:-1;}
        if(ready && readyRadius<0)readyRadius=wave.radius;
        g.uniform1f(uniform('u_readyRadius'),readyRadius);
        g.uniform1f(uniform('u_scanMaxRadius'),wave.max);
        g.uniform1f(uniform('u_scanRadius'),wave.radius);
        g.uniform1f(uniform('u_scanRiseWindow'),wave.rise);
        g.uniform3fv(uniform('u_scanOrigin'),wave.basis.origin);
        g.uniform3fv(uniform('u_scanEast'),wave.basis.east);
        g.uniform3fv(uniform('u_scanNorth'),wave.basis.north);
        g.uniform3fv(uniform('u_scanUp'),wave.basis.up);
      }
      g.uniform1i(uniform('u_nearGround'),Number(!!f.display.nearGround));
      g.uniform1i(uniform('classified'),Number(ready));
      g.uniform1i(uniform('hiddenClasses'),f.display.hiddenClasses ?? 0);
      g.uniform1i(uniform('hideSky'),Number(f.display.hideSky!==false));
      g.uniform1i(uniform('dimGround'),Number(!!f.display.dimGround));
      g.uniform1f(uniform('u_minHag'),f.display.hagRange?.[0] ?? -1e10);
      g.uniform1f(uniform('u_maxHag'),f.display.hagRange?.[1] ?? 1e10);
      g.uniformMatrix4fv(uniform('projection'),false,f.projection);
      g.uniformMatrix4fv(uniform('view'),false,f.view);
      g.uniformMatrix4fv(uniform('model'),false,f.model ?? identity);
      const contrast=!f.metrics && f.display.target!=='scene' && !f.display.comparing && !!f.display.photoContrast;
      g.uniform1i(uniform('photoRim'),Number(contrast));
      g.uniform1f(uniform('diameter'),f.diameter);
      g.uniform1i(uniform('scene'),Number(!!f.metrics));
      g.uniform4fv(uniform('filters'),f.filters ?? [0,0,0,0]);g.uniform3fv(uniform('limits'),f.limits ?? [0,0,0]);
      const now=performance.now(),next=ready ? f.display.enhancedMode : 1;
      if(mode!==next){previous=mode||next;mode=next;start=now;}
      const progress=previous===mode || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 1 : Math.min(1,(now-start)/250);
      g.uniform1i(uniform('u_prevColorMode'),previous);g.uniform1i(uniform('u_colorMode'),mode);
      g.uniform1f(uniform('u_transitionProgress'),progress*progress*(3-2*progress));
      f.draw();
      state.host();g.disable(g.CULL_FACE);g.enable(g.DEPTH_TEST);g.depthFunc(state.func);
      g.depthMask(!!f.metrics);g.enable(g.BLEND);g.blendEquation(g.FUNC_ADD);
      g.disable(g.SAMPLE_ALPHA_TO_COVERAGE);
      g.blendFuncSeparate(g.ONE,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA);
      // Behind the point composite, depth-tested against the existing scene.
      // No geometry uploads, React state, extra clock or framebuffer.
      if(pose && basis && f.space && 'origin' in f.space && !beamFailed &&
         Math.hypot(pose.dir[0],pose.dir[1])>.001 && Number.isFinite(pose.height+pose.cos)){
        try{
          beam ??= program(g,beamVertex,beamFragment);
          const loc=(key:string)=>{
            if(!beamLocations.has(key))beamLocations.set(key,g.getUniformLocation(beam!,key));
            return beamLocations.get(key)!;
          };
          g.useProgram(beam);
          g.depthMask(false);
          g.uniformMatrix4fv(loc('projection'),false,f.projection);
          g.uniformMatrix4fv(loc('view'),false,f.view);
          g.uniform3fv(loc('u_fovOrigin'),eye);
          g.uniform3fv(loc('u_fovDir'),pose.dir);
          g.uniform1f(loc('u_fovCosHalf'),pose.cos);
          g.uniform3fv(loc('u_fovEast'),basis.east);
          g.uniform3fv(loc('u_fovNorth'),basis.north);
          g.uniform3fv(loc('u_groundUp'),basis.up);
          g.uniform1f(loc('u_groundDelta'),.08-f.space.offset-pose.height);
          g.drawArrays(g.TRIANGLE_STRIP,0,4);
        }catch(error){
          beamFailed=true;
          console.warn('Live focus beam unavailable',error);
        }finally{g.depthMask(!!f.metrics);}
      }
      g.useProgram(quad);
      const u=(s:string)=>uniform(s,true),p=f.projection;
      g.uniform1i(u('cloudColor'),0);g.uniform1i(u('cloudDepth'),1);
      // The scene owns the crowns. Photo classification may use a different row set.
      const hasCrowns=f.metrics ? objects?.objectCatalog?.length && f.space && 'origin' in f.space && !formsFailed
        : forms?.boxes.length;
      const factor=forms?.active && hasCrowns && !wave ? forms.cloudFactor : 1;
      // Shade the photograph once, before either cloud in a stream crossfade.
      const dim=contrast ? Math.max(0,Math.min(70,f.display.photoDim ?? 25))*factor : 0;
      if(dim>0){
        g.disable(g.DEPTH_TEST);
        g.uniform1f(u('photoShade'),dim/100);
        g.drawArrays(g.TRIANGLE_STRIP,0,4);
        g.enable(g.DEPTH_TEST);
      }
      g.uniform1f(u('photoShade'),0);
      g.uniform2f(u('viewportOrigin'),x,y);g.uniform2fv(u('depthRange'),state.range);
      // zNDC = sign*(1 - 2*gap). Expand (P14-zNDC*P15)/(zNDC*P11-P10)
      // in JS double precision before uploading to the fragment shader.
      const sign=reversed ? -1 : 1;
      g.uniform1i(u('reverseZ'),Number(reversed));
      g.uniform4f(u('depthTerms'),p[14]-sign*p[15],sign*p[11]-p[10],2*sign*p[15],-2*sign*p[11]);
      const pointOpacity=f.opacity*factor;
      if(factor<1)g.depthMask(false);
      if(factor>0){
        if(history){
          g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,history.color);
          g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,history.depth);
          g.uniform1f(u('opacity'),pointOpacity*(1-blend));
          g.uniform1f(u('u_edlStrength'),0);
          g.drawArrays(g.TRIANGLE_STRIP,0,4);
          g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,color);
          g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,depth);
        }
        g.uniform1f(u('opacity'),pointOpacity*(history?blend:0.55+0.45*blend));
        g.uniform1f(u('u_edlStrength'),f.metrics ? (f.display.edlStrength ?? 1.5) : 0);
        g.uniform1f(u('u_edlRadius'),f.display.edlRadius ?? 2);
        g.drawArrays(g.TRIANGLE_STRIP,0,4);
      }
      if(f.metrics && forms?.active && objects?.objectCatalog && f.space && 'origin' in f.space && !wave && !formsFailed){
        const space=f.space,extrema=bounds;
        const boxes=objects.objectCatalog,display=f.display;
        const key=[display.hiddenClasses,display.nearGround,display.hagRange,f.filters,f.limits,
          slice?.dir,slice?.basis.origin,tomo?.offset,tomo?.thickness,pose?.dir,pose?.cos,eye,display.focusStyle].join('|');
        try{
          renderer??=createFormsRenderer(g,program);
          renderer.draw(forms,objects,f.rows,space,f.view,f.projection,reversed,f.opacity,key,(k,m)=>{
            const c=boxes[k+6],z=boxes[k+2],top=boxes[k+5],ground=boxes[k+10];
            const index=k/12*7,filters=f.filters;
            if((display.hiddenClasses??0)&(1<<c))return false;
            if(extrema){
              if(display.nearGround && extrema[index+1]>=1.5)return false;
              if(display.hagRange && (extrema[index]<display.hagRange[0] || extrema[index+1]>display.hagRange[1]))return false;
              if(filters?.[0] && (extrema[index+2]!==filters[0] || extrema[index+3]!==filters[0]))return false;
              if(f.limits?.some((limit,j)=>extrema[index+4+j]>limit))return false;
            }
            if(filters && (top>=filters[1] || z<filters[2] || top>filters[3]))return false;
            if(!slice && !(pose && basis && display.focusStyle==='isolate'))return true;
            // Suppress a proxy if a clipping plane cuts its volume.
            const dot=(a:ArrayLike<number>,b:ArrayLike<number>)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
            for(let i=0;i<8;i++){
              const x=boxes[k+(i&1?3:0)],y=boxes[k+(i&2?4:1)],h=i&4?top:boxes[k+7]===2?ground:z;
              const pos=[0,1,2].map(j=>m[j]*x+m[4+j]*y+m[8+j]*h+m[12+j]);
              if(slice && tomo){
                const b=slice.basis,v=pos.map((n,j)=>n-b.origin[j]);
                if(Math.abs(dot(v,b.east)*slice.dir[0]+dot(v,b.north)*slice.dir[1]-tomo.offset)>tomo.thickness*.5)return false;
              }
              if(pose && basis && display.focusStyle==='isolate'){
                const v=pos.map((n,j)=>n-eye[j]),b=basis;
                const ray=[dot(v,b.east),dot(v,b.north),dot(v,b.up)/dot(b.up,b.up)];
                const length=Math.hypot(...ray);
                if(length>150 || dot(ray,pose.dir)<length*pose.cos)return false;
              }
            }
            return true;
          });
        }catch(error){formsFailed=true;forms.reset();console.warn('Object forms unavailable',error);}
      }
      if(progress>=1)previous=mode;
      if(progress<1 || blend<1)f.redraw();
      return true;
    } catch(error){
      if(f.display.nearGround)nearUnavailable?.();
      failed=true;console.warn('Enhanced cloud unavailable. Using original renderer.',error);dispose();return false;
    } finally {state.restore();}
  }
  return {render,dispose,
    get localHag(){return localHag;},
    get heightBuffer(){return ready ? heights : null;}
  };
}
export type EnhancedPass=ReturnType<typeof createEnhancedPass>;
