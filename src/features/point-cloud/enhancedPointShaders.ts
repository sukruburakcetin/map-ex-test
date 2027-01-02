import {semanticGLSL} from './semanticShaders';
// WebGL2 only. Locations are private to the enhanced VAO.
export const splatVertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec4 photoMask;
layout(location=2) in vec4 metrics;
layout(location=3) in vec3 cutoff;
layout(location=4) in vec4 sampleData;
layout(location=7) in float a_confidence;
layout(location=8) in float a_objectId;
uniform float u_hoveredObjectId,u_selectedObjectId;
uniform mat4 projection, view, model;
uniform vec3 limits;
uniform vec4 filters;
uniform float diameter, u_transitionProgress;
uniform bool scene;
uniform bool photoRim;
uniform float u_fovActive,u_fovCosHalf,u_fovMaxDist;
uniform vec3 u_fovOrigin,u_fovDir,u_fovEast,u_fovNorth,u_fovUp;
uniform bool u_isolate;
uniform float u_tomoActive,u_tomoOffset,u_tomoHalfWidth,u_tomoGhostOutside;
uniform vec2 u_tomoOrigin,u_tomoDir;
uniform vec3 u_tomoEast,u_tomoNorth;
uniform float u_tomoOriginZ;
uniform int u_prevColorMode, u_colorMode;
uniform float u_scanActive,u_scanRadius,u_scanRiseWindow,u_scanMaxRadius,u_readyRadius;
uniform vec3 u_scanOrigin,u_scanEast,u_scanNorth,u_scanUp;
flat out float v_scanAlpha,v_scanGlow;
flat out vec3 tint;
flat out float widthPx;

${semanticGLSL}
// Smooth cubic interpolation through Viridis samples, equal steps in height.
vec3 viridis(float t) {
  const vec3 ramp[6]=vec3[6](vec3(68,1,84),vec3(65,68,135),vec3(42,120,142),
    vec3(34,168,132),vec3(122,209,81),vec3(253,231,37));
  float u=clamp(t,0.,1.)*5.;
  int i=min(4,int(u));
  float f=u-float(i);
  vec3 a=ramp[max(0,i-1)], b=ramp[i], c=ramp[i+1], d=ramp[min(5,i+2)];
  return clamp((b+0.5*f*((c-a)+f*((2.*a-5.*b+4.*c-d)+f*(3.*(b-c)+d-a))))/255.,0.,1.);
}
vec3 palette(int mode,vec3 rgb,float h) {
  if(mode==5){
    vec3 low=vec3(236.,53.,78.),mid=vec3(240.,158.,12.),high=vec3(0.,147.,132.);
    vec3 warm=mix(low,mid,smoothstep(.20,.30,a_confidence));
    return mix(warm,high,smoothstep(.60,.70,a_confidence))/255.;
  }
  if(mode==3) return viridis((h+.5)/15.5);
  if(mode==4)return turbo(clamp(h/15.,0.,1.));
  if(mode==2)return semantic(int(a_classId),rgb);
  return pow(rgb,vec3(.82));
}
void main(){
  v_scanAlpha=1.;v_scanGlow=0.;
  int id=classified ? int(a_classId) : 0;
  pointAlpha=dimGround && id==1 ? .20 : 1.;
  if(filtered(id) || (scene ? ((filters.x>0. && floor(metrics.z/4.)!=filters.x) ||
    metrics.w>=filters.y || metrics.w<filters.z || metrics.w>filters.w || any(greaterThan(cutoff,limits)))
    : photoMask.a<127.5)) {
    gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; tint=vec3(0.); widthPx=1.; return;
  }
  if(scene && u_fovActive>.5){
    vec3 offset=position-u_fovOrigin;
    vec3 ray=vec3(dot(offset,u_fovEast),dot(offset,u_fovNorth),dot(offset,u_fovUp));
    float distanceM=length(ray);
    float cosine=dot(ray/max(distanceM,.0001),u_fovDir);
    if(u_isolate && (cosine<u_fovCosHalf || distanceM>u_fovMaxDist)){
      gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;v_scanAlpha=0.;return;
    }
    float weight=smoothstep(u_fovCosHalf-.04,u_fovCosHalf+.04,cosine)
      *(1.-smoothstep(.85*u_fovMaxDist,u_fovMaxDist,distanceM));
    if(!u_isolate)pointAlpha*=mix(.18,1.,weight);
  }
  float face=0.;
  bool ghost=false;
  if(u_tomoActive>.5){
    // Convert the relative render position to local metres before projecting.
    vec3 delta=position-vec3(u_tomoOrigin,u_tomoOriginZ);
    vec2 local=vec2(dot(delta,u_tomoEast),dot(delta,u_tomoNorth));
    float dist=abs(dot(local,u_tomoDir)-u_tomoOffset);
    if(dist>u_tomoHalfWidth){
      if(u_tomoGhostOutside<=0.){
        gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;v_scanAlpha=0.;return;
      }
      ghost=true;
      pointAlpha*=u_tomoGhostOutside;
    }else face=1.-smoothstep(0.,.24,u_tomoHalfWidth-dist);
  }
  vec3 pos=position;
  if(u_scanActive>.5){
    vec3 delta=pos-u_scanOrigin;
    float dist=min(u_scanMaxRadius,length(vec2(dot(delta,u_scanEast),dot(delta,u_scanNorth))));
    if(dist>u_scanRadius){
      v_scanAlpha=0.;gl_PointSize=0.;gl_Position=vec4(2.,2.,2.,1.);return;
    }
    float t=clamp((u_scanRadius-dist)/u_scanRiseWindow,0.,1.);
    float q=1.-t;
    // Points already revealed before HAG arrived must never jump down.
    if(scene && classified && dist>=u_readyRadius && a_hag>=0.)
      pos-=u_scanUp*(a_hag*q*q*q);
    v_scanAlpha=smoothstep(0.,scene?.14:.36,t);
    v_scanGlow=(scene?.94:.42)*smoothstep(0.,.09,t)*(1.-smoothstep(.16,.58,t));
  }
  vec4 eye=view*model*vec4(pos,1.);
  gl_Position=projection*eye;
  widthPx=scene ? diameter : max(1.5,diameter*mix(1.65,1.,smoothstep(3.,32.,length(eye.xyz))));
  // Add the rim outside the original color core, in framebuffer pixels.
  if(photoRim)widthPx+=2.;
  gl_PointSize=widthPx;
  vec3 rgb=sampleData.rgb/255.;
  float h=classified ? a_hag : 0.;
  tint=mix(palette(u_prevColorMode,rgb,h),palette(u_colorMode,rgb,h),u_transitionProgress);
  if(ghost){tint=vec3(.54,.58,.60);v_scanGlow=0.;}
  else if(face>0.)tint=mix(tint,vec3(.52,1.,1.),.78*face);
  if(a_objectId>0. && (a_objectId==u_hoveredObjectId || a_objectId==u_selectedObjectId)){
    tint=a_objectId==u_selectedObjectId?vec3(1.,.73,.06):vec3(.02,.94,1.);
    if(!scene && a_objectId==u_selectedObjectId){
      tint=vec3(1.,.79,.055);v_scanGlow=0.;
      widthPx=max(widthPx,photoRim?4.:2.8);
    }
    widthPx*=1.25;gl_PointSize=widthPx;
  }
}`;

export const splatFragment = `#version 300 es
precision highp float;
flat in float v_scanAlpha,v_scanGlow;
flat in vec3 tint;
flat in float pointAlpha;
flat in float widthPx;
uniform bool photoRim;
out vec4 pixel;
void main(){
  if(v_scanAlpha<=.01)discard;
  float r=length(gl_PointCoord-vec2(.5));
  if(r>=.5) discard;
  float coverage=1.-smoothstep(max(.12,.5-.85/widthPx),.5,r);
  if(coverage<.035) discard;
  vec3 rgb=mix(tint,vec3(.05,.96,.80),v_scanGlow);
  if(photoRim){
    float edge=1.-smoothstep(.55,1.45,(.5-r)*widthPx);
    vec3 ink=dot(rgb,vec3(.2126,.7152,.0722))>.48 ? vec3(.035,.06,.09) : vec3(.94,.98,1.);
    rgb=mix(rgb,ink,edge*.76);
  }
  pixel=vec4(rgb,coverage*pointAlpha*v_scanAlpha);
}`;

export const quadVertex = `#version 300 es
void main(){
  vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1);
  gl_Position=vec4(corner*2.-1.,0.,1.);
}`;

export const edlFragment = `#version 300 es
precision highp float;
uniform highp sampler2D cloudColor, cloudDepth;
uniform vec2 viewportOrigin, depthRange;
uniform vec4 depthTerms;
uniform float u_edlStrength, u_edlRadius, opacity;
out vec4 pixel;
uniform bool reverseZ;
uniform float photoShade;
// Distance from the depth clear value. Keep hardware depth for host compositing.
float farGap(float depth){ return reverseZ ? depth : 1.-depth; }
bool emptySample(float alpha,float depth){
  return alpha<.01 || (reverseZ ? depth<=.0001 : depth>=.9999);
}
float logDepth(float depth){
  // Invert the projection about the far endpoint to avoid subtracting
  // nearly equal coefficients at every sample. Works for orthographic too.
  float gap=farGap(depth);
  vec2 terms=depthTerms.xy+gap*depthTerms.zw;
  float eye=abs(terms.x)/max(abs(terms.y),1.e-20);
  return log2(max(eye,.001));
}
void main(){
  if(photoShade>0.){
    gl_FragDepth=0.;
    pixel=vec4(0.,0.,0.,photoShade);
    return;
  }
  ivec2 p=ivec2(gl_FragCoord.xy-viewportOrigin);
  vec4 c=texelFetch(cloudColor,p,0);
  float depth=texelFetch(cloudDepth,p,0).r;
  if(emptySample(c.a,depth)) discard;
  float response=0.,peak=0.;
  if(u_edlStrength>0.){
    float center=logDepth(depth);
    ivec2 extent=textureSize(cloudDepth,0);
    const vec2 dirs[8]=vec2[8](vec2(1,0),vec2(-1,0),vec2(0,1),vec2(0,-1),
      vec2(.707,.707),vec2(-.707,.707),vec2(.707,-.707),vec2(-.707,-.707));
    for(int i=0;i<8;i++){
      ivec2 q=p+ivec2(round(dirs[i]*u_edlRadius));
      if(any(lessThan(q,ivec2(0))) || any(greaterThanEqual(q,extent))) continue;
      float a=texelFetch(cloudColor,q,0).a;
      if(a<.01) continue;
      float neighbor=texelFetch(cloudDepth,q,0).r;
      if(emptySample(a,neighbor) || farGap(neighbor)<=farGap(depth)) continue;
      float delta=clamp(center-logDepth(neighbor),0.,.5);
      // Lift small depth steps while bounding the effect of a single outlier.
      float weight=a*min(.5,delta*3.);
      peak=max(peak,weight);
      response+=weight;
    }
  }
  gl_FragDepth=mix(depthRange.x,depthRange.y,depth);
  float shade=clamp(exp(-u_edlStrength*mix(response/8.,peak,.4)),.35,1.);
  // FBO stores straight RGB. Apply coverage once, after lighting.
  float alpha=c.a*opacity;
  pixel=vec4(c.rgb*shade*alpha,alpha);
}`;
