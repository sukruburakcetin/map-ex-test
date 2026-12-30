// One procedural strip on the flat SceneView ground. Coordinates are metres
// across and along the photo heading, interpolated perspective-correctly.
export const beamVertex=`#version 300 es
precision highp float;
uniform mat4 projection,view;
uniform vec3 u_fovOrigin,u_fovDir,u_fovEast,u_fovNorth,u_groundUp;
uniform float u_fovCosHalf,u_groundDelta;
out vec2 local;
void main(){
  vec2 forward=normalize(u_fovDir.xy);
  vec2 right=vec2(forward.y,-forward.x);
  float span=50.*sqrt(max(0.,1.-u_fovCosHalf*u_fovCosHalf))+1.;
  local=vec2((gl_VertexID%2==0 ? -span : span),gl_VertexID<2 ? 0. : 50.);
  vec2 xy=right*local.x+forward*local.y;
  // The focus shader has the inverse ENU rows. Recover the two world
  // axes tangent to ground, including the SDK's local scale and rotation.
  vec3 normal=cross(u_fovEast,u_fovNorth);
  vec3 tangent=cross(normal,xy.y*u_fovEast-xy.x*u_fovNorth)/dot(normal,normal);
  vec3 pos=u_fovOrigin+u_groundUp*u_groundDelta+tangent;
  gl_Position=projection*view*vec4(pos,1.);
}`;
export const beamFragment=`#version 300 es
precision highp float;
in vec2 local;
uniform float u_fovCosHalf;
out vec4 color;
void main(){
  float r=length(local);
  float s=sqrt(max(0.,1.-u_fovCosHalf*u_fovCosHalf));
  float edge=local.y*s-abs(local.x)*u_fovCosHalf;
  float px=max(0.0001,length(vec2(dFdx(edge),dFdy(edge))));
  float ray=.38*(1.-smoothstep(.24,1.12,abs(edge)/px))*(1.-smoothstep(0.,50.,r));
  float fill=.13*(1.-smoothstep(0.,38.,r))*smoothstep(0.,max(.25,px*1.5),edge);
  float alpha=max(ray,fill);
  if(alpha<.001)discard;
  color=vec4(vec3(245.,158.,11.)*(alpha/255.),alpha);
}`;
