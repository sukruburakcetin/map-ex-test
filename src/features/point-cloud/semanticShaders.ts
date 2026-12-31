export const semanticGLSL=`
layout(location=5) in float a_classId;
layout(location=6) in float a_hag;
uniform bool u_nearGround, classified, hideSky, dimGround;
uniform int hiddenClasses;
uniform float u_minHag,u_maxHag;
flat out float pointAlpha;
bool filtered(int id){
  // Wait for local HAG instead of substituting the cloud-wide floor.
  if(u_nearGround && (!classified || !(a_hag < 1.5)))return true;
  if(!classified)return false;
  if(a_hag<u_minHag || a_hag>u_maxHag)return true;
  if(id==255)return hideSky;
  return id>=1 && id<=4 && (hiddenClasses & (1<<id))!=0;
}
vec3 semantic(int id,vec3 rgb){
  if(id==1)return vec3(.47,.54,.61);
  if(id==2)return vec3(74.,101.,131.)/255.;
  if(id==3)return vec3(.08,.62,.39);
  if(id==4)return vec3(.99,.57,.17);
  return rgb;
}
// Fifth-order Turbo approximation.
vec3 turbo(float x){
  vec4 k=vec4(1.,x,x*x,x*x*x);
  vec2 t=k.zw*k.z;
  return clamp(vec3(
    dot(k,vec4(.13572138,4.6153926,-42.66032258,132.13108234))+dot(t,vec2(-152.94239396,59.28637943)),
    dot(k,vec4(.09140261,2.19418839,4.84296658,-14.18503333))+dot(t,vec2(4.27729857,2.82956604)),
    dot(k,vec4(.10667330,12.64194608,-60.58204836,110.36276771))+dot(t,vec2(-89.90310912,27.34824973))
  ),0.,1.);
}
`;
