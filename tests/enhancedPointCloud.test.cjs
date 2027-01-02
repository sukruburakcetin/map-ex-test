const test=require('node:test'),assert=require('node:assert/strict')
const ts=require(process.env.MAPILLARY_TYPESCRIPT || 'typescript')
function load(file){
  const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/features/point-cloud',file+'.ts'),'utf8')
  const out={}
  new Function('exports','require',ts.transpile(source,{module:1,target:7}))(out,load)
  return out
}
const {createEnhancedPass,pointSamples}=load('edlPostProcess')
const rows=[{r:1,g:1,b:1,alt:5},{r:255,g:0,b:9,alt:10,classification:'Tree'}]
test('GPU ordering preserves dark RGB without large float buffers',()=>{
  assert.deepEqual([...pointSamples(rows,new Uint32Array([1,0]))],[255,0,9,0,1,1,1,0])
})
function fixture(){
  const log=[], viewport=[2,3,50,30]
  const values={VIEWPORT:viewport,COLOR_WRITEMASK:[true,true,true,true],DEPTH_RANGE:[0,1],
    CURRENT_PROGRAM:'sdk',VERTEX_ARRAY_BINDING:'host',DRAW_FRAMEBUFFER_BINDING:'scene',DEPTH_FUNC:'LEQUAL'}
  const gl=new Proxy({
    TEXTURE0:100,isContextLost:()=>false,createVertexArray:()=>({}),getParameter:k=>values[k],
    getShaderParameter:()=>true,getProgramParameter:()=>true,isEnabled:()=>false,
    checkFramebufferStatus:()=>'FRAMEBUFFER_COMPLETE',getBufferParameter:()=>8
  },{get(o,k){return o[k] ?? (/^[A-Z]/.test(k)?k:(...args)=>{log.push([k,...args]);return {} })}})
  let draws=0,repaints=0
  const f={display:{enhancedMode:1},draw(){draws++},redraw(){repaints++},rows,position:{},mask:{},
    projection:new Float32Array(16),view:new Float32Array(16),diameter:2,opacity:1}
  return {gl,f,viewport,calls:k=>log.filter(a=>a[0]===k),counts:()=>[draws,repaints]}
}
test('legacy and WebGL1 bypass the pass',()=>{
  const pass=createEnhancedPass()
  assert.equal(pass.render({},{display:{enhancedMode:1}}),false)
  assert.equal(pass.render({},{display:{}}),false)
})
test('isolated depth, restored bindings, reuse, resize, transitions and disposal',()=>{
  const {gl,f,calls,viewport,counts}=fixture(),pass=createEnhancedPass({subscribe:(_,__,done)=>{done({classIds:new Uint8Array(2),hag:new Float32Array(2),confidence:new Uint8Array([0,255])});return ()=>{}}})
  let bytes=0;gl.getBufferParameter=()=>[8,2,8,2][bytes++]
  assert.ok(pass.render(gl,f))
  assert.deepEqual(calls('depthMask').slice(0,2),[['depthMask',true],['depthMask',false]])
  assert.equal(calls('bindFramebuffer').at(-1)[2],'scene')
  assert.equal(calls('useProgram').at(-1)[1],'sdk')
  assert.equal(calls('bindVertexArray').at(-1)[1],'host')
  f.display.enhancedMode=3
  f.metrics={}
  assert.ok(pass.render(gl,f))
  assert.equal(calls('depthMask').at(-2)[1],true)
  assert.deepEqual(counts(),[2,2])
  assert.equal(calls('texImage2D').length,2)
  viewport[2]++
  assert.ok(pass.render(gl,f))
  assert.equal(calls('texImage2D').length,4)
  assert.equal(calls('bufferData').length,4)
  assert.deepEqual(calls('vertexAttribPointer').filter(a=>a[1]===7).at(-1).slice(1),[7,1,'UNSIGNED_BYTE',true,0,0])
  f.display.enhancedMode=5
  assert.ok(pass.render(gl,f))
  assert.equal(calls('bufferData').length,4)
  assert.deepEqual([...calls('bufferData').at(-1)[2]],[0,255])
  pass.dispose()
  assert.equal(calls('deleteTexture').length,2)
})
test('failed allocation falls back without drawing or retrying each frame',()=>{
  const {gl,f,calls,counts}=fixture(),pass=createEnhancedPass()
  gl.checkFramebufferStatus=()=>0
  assert.equal(pass.render(gl,f),false)
  assert.equal(pass.render(gl,f),false)
  assert.deepEqual(counts(),[0,0])
  assert.equal(calls('createFramebuffer').length,1)
  assert.equal(calls('bindFramebuffer').at(-1)[2],'scene')
})
test('EDL projection inversion and premultiplied composite preserve both depth conventions',()=>{
  for (const reversed of [false,true]) {
    const {gl,f,calls}=fixture(),pass=createEnhancedPass()
    const read=gl.getParameter
    gl.getParameter=k=>k==='DEPTH_FUNC' && reversed?'GEQUAL':read(k)
    gl.getUniformLocation=(_,name)=>name
    const sign=reversed?-1:1
    f.projection[10]=-sign
    f.projection[11]=-1
    f.projection[14]=-sign*.25
    assert.ok(pass.render(gl,f))
    const args=calls('uniform4f').find(v=>v[1]==='depthTerms').slice(2)
    for(const gap of [.0002,.25,.9]){
      const [a,b,c,d]=args
      assert.ok(Math.abs((a+c*gap)/(b+d*gap)+.125/gap)<1e-6)
    }
    assert.equal(calls('uniform1i').find(v=>v[1]==='reverseZ')[2],Number(reversed))
    assert.deepEqual(calls('clearBufferfv')[0][3],[0,0,0,0])
    assert.deepEqual(calls('clearBufferfv')[1][3],[Number(!reversed)])
    assert.deepEqual(calls('blendFuncSeparate')[0].slice(1),['ONE','ONE_MINUS_SRC_ALPHA','ONE','ONE_MINUS_SRC_ALPHA'])
    pass.dispose()
  }
})
const {classifyCloud,semanticSource}=load('semanticWorker')
test('worker finds ground, object, tree, structure and isolated sky, including sparse fallback',()=>{
  for(const offset of [16,6000]){
    const positions=new Float32Array([0,0,0,1,0,.01,1,1,1,1,2,4,1,3,7,offset,0,40])
    const colors=new Uint8Array(positions.length).fill(100)
    colors[10]=230
    const result=classifyCloud({positions,colors,trajectoryPoints:new Float32Array([0,0])})
    assert.deepEqual([...result.classIds],[1,1,4,3,2,255])
    assert.equal(result.hag[2],1)
  }
})
test('inline source has no imports and transfers semantic, voxel and object arrays',()=>{
  const self={postMessage:(data,buffers)=>{
    assert.equal(data.classIds[0],1)
    assert.deepEqual(buffers,[data.classIds.buffer,data.hag.buffer,data.confidence.buffer,data.voxels.buffer,data.objectIds.buffer,data.objectCatalog.buffer,data.treeTrace.geometry.buffer,data.treeTrace.vegetation.buffer,data.treeTrace.omitted.buffer])
  }}
  new Function('self',semanticSource())(self)
  self.onmessage({data:{positions:new Float32Array(3),colors:new Uint8Array(3)}})
})
test('one worker serves both point orders and terminates on completion or disposal',async()=>{
  const {SemanticController}=load('semanticController')
  const original=global.Worker
  let workers=0,closed=0
  global.Worker=class {
    constructor(){workers++}
    terminate(){closed++}
    postMessage(data,buffers){
      assert.equal(buffers.length,3)
      if(workers===1)this.onmessage({data:{...classifyCloud(data),confidence:new Uint8Array([27,213]),objectIds:new Uint16Array([2,502])}})
    }
  }
  const c=new SemanticController(()=>[],()=>10)
  const sample=rows.map((p,i)=>({...p,lon:0,lat:0,alt:10+2*i}))
  try{
    const values=await Promise.all([undefined,new Uint32Array([1,0])].map(indices=>
      new Promise(resolve=>c.subscribe(sample,indices,result=>resolve([...result.hag,...result.confidence,...result.objectIds])))))
    assert.deepEqual(values,[[0,2,27,213,2,502],[2,0,213,27,502,2]])
    assert.equal(workers,1);assert.equal(closed,1)
    c.subscribe([...sample],undefined,()=>assert.fail())
    await new Promise(r=>setTimeout(r,15))
    c.dispose()
    assert.equal(closed,2)
  } finally {global.Worker=original}
})
test('shaded canopy gains vegetation without promoting neutral, blue, bright or ground samples',()=>{
  const samples=[[24,27,25],[27,27,27],[23,26,28],[96,108,100],[4,6,6],[24,27,25]]
  const positions=new Float32Array(samples.flatMap((_,i)=>[i*8,0,i===5?0:9]))
  const {classIds}=classifyCloud({positions,colors:new Uint8Array(samples.flat())})
  assert.deepEqual([...classIds],[3,0,0,0,0,1])
})
test('stream crossfade reuses only a matching photo and drops its old textures on movement',()=>{
 const {gl,f,calls}=fixture()
 let time=-Infinity
 const pass=createEnhancedPass(undefined,undefined,undefined,()=>({image:'A',time}))
 f.space={reference:{lng:1,lat:2,alt:3}}
 assert.ok(pass.render(gl,f));time=performance.now()
 assert.ok(pass.render(gl,f));assert.equal(calls('drawArrays').length,3)
 f.view[12]=1;assert.ok(pass.render(gl,f))
 assert.equal(calls('drawArrays').length,4);assert.equal(calls('deleteTexture').length,2)
 pass.dispose()
})
test('beam shares the scene pose, writes no depth and adds no uploads or redraw loop',()=>{
 const {gl,f,calls,counts}=fixture()
 let pose={lon:0,lat:0,height:1.7,dir:[0,1,0],cos:0.8}
 const pass=createEnhancedPass(undefined,undefined,()=>pose)
 const writes=[],depth=gl.depthMask,draw=gl.drawArrays
 let mask
 gl.depthMask=v=>{mask=v;depth(v)}
 gl.drawArrays=(...args)=>{writes.push(mask);draw(...args)}
 gl.getUniformLocation=(_,name)=>name
 f.metrics={}
 f.space={origin:new Float64Array(3),offset:3,convert:(src,dest)=>{
   for(let i=0;i<12;i++)dest[i]=src[i]*(i%3===2?1:111320)
   return true
 }}
 assert.ok(pass.render(gl,f));assert.deepEqual(writes,[true])
 const initial=calls('bufferData').length
 f.display.liveFocus=true
 for(const style of ['spotlight','isolate']){
   f.display.focusStyle=style
   assert.ok(pass.render(gl,f))
   assert.deepEqual(writes.slice(-2),[false,true])
   const values=k=>calls('uniform3fv').filter(a=>a[1]===k).slice(-2).map(a=>Array.from(a[2]))
   assert.deepEqual(values('u_fovDir'),[pose.dir,pose.dir])
   const [a,b]=values('u_fovOrigin');assert.deepEqual(a,b)
   assert.ok(Math.abs(b[2]+calls('uniform1f').find(a=>a[1]==='u_groundDelta')[2]-.08)<1e-5)
   pose.dir=[1,0,0]
 }
 assert.equal(calls('bufferData').length,initial)
 assert.equal(counts()[1],0)
 const n=writes.length
 delete f.metrics;assert.ok(pass.render(gl,f));assert.equal(writes.length,n+1)
 f.metrics={};pose=undefined;assert.ok(pass.render(gl,f));assert.equal(writes.length,n+2)
 f.display.enhancedMode=0;assert.equal(pass.render(gl,f),false);assert.equal(writes.length,n+2)
 pass.dispose();assert.equal(calls('deleteProgram').length,3)
})
test('confidence rewards distributed support and agrees across dense and sparse voxel tables',()=>{
 const points=[]
 for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)
   for(let i=0;i<32;i++)points.push([x*2+.2,y*2+.2,z*2+.2])
 const center=13*32,clump=points.length
 for(let i=0;i<32;i++)points.push([12,0,0])
 points.push([20,0,0],[20,0,35])
 const run=rows=>classifyCloud({positions:new Float32Array(rows.flat()),colors:new Uint8Array(rows.length*3)})
 const {confidence,classIds}=run(points)
 assert.ok(confidence instanceof Uint8Array)
 assert.equal(confidence.byteLength,points.length)
 assert.equal(confidence[center],255)
 assert.ok(confidence[clump]<confidence[center]/2)
 assert.equal(confidence[clump+32],0)
 assert.equal(classIds[clump+33],255)
 assert.equal(confidence[clump+33],0)
 for(const extent of [2000,900000]){
   const sparse=run([...points,[extent,extent,0]])
   assert.deepEqual(sparse.confidence.slice(0,points.length),confidence)
   assert.deepEqual(sparse.classIds.slice(0,points.length),classIds)
 }
})
test('tomography updates uniforms without point uploads in both passes',()=>{
 for(const scene of [false,true]){
   const {gl,f,calls}=fixture()
   gl.getUniformLocation=(_,key)=>key
   if(scene)f.metrics={}
   f.space=scene?{origin:[0,0,0]}:{reference:{}}
   const tomo={active:true,offset:0,thickness:5,ghost:false,sample:()=>({
     basis:{origin:[1,2,3],east:[1,0,0],north:[0,1,0]},dir:[1,0]})}
   const pass=createEnhancedPass(undefined,undefined,undefined,undefined,tomo)
   const last=k=>calls('uniform1f').filter(v=>v[1]===k).at(-1)[2]
   assert.ok(pass.render(gl,f));const uploads=calls('bufferData').length
   assert.equal(last('u_tomoActive'),1);assert.equal(last('u_tomoHalfWidth'),2.5)
   tomo.offset=-7;tomo.ghost=true
   assert.ok(pass.render(gl,f));assert.equal(last('u_tomoOffset'),-7)
   assert.equal(last('u_tomoGhostOutside'),.08)
   tomo.active=false;assert.ok(pass.render(gl,f));assert.equal(last('u_tomoActive'),0)
   assert.equal(calls('bufferData').length,uploads)
   pass.dispose()
 }
})
test('lighting sliders change scene uniforms without uploads and leave photo lighting off',()=>{
  for(const scene of [true,false]){
    const {gl,f,calls}=fixture(),pass=createEnhancedPass()
    gl.getUniformLocation=(_,name)=>name
    if(scene)f.metrics={}
    else delete f.metrics
    const last=k=>calls('uniform1f').filter(v=>v[1]===k).at(-1)[2]
    f.display.enhancedMode=5
    assert.ok(pass.render(gl,f))
    const uploads=calls('bufferData').length
    for(const [edlStrength,edlRadius] of [[0,1],[1.8,3],[4,5]]){
      f.display={...f.display,edlStrength,edlRadius}
      assert.ok(pass.render(gl,f))
      assert.equal(last('u_edlStrength'),scene?edlStrength:0)
      assert.equal(last('u_edlRadius'),edlRadius)
      assert.equal(calls('bufferData').length,uploads)
    }
    pass.dispose()
  }
})
test('widget forwards EDL edits directly and previews enabled scan policies after state commits',()=>{
  const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/runtime/widget.tsx'),'utf8')
  const file=ts.createSourceFile('widget.tsx',src,99,true,ts.ScriptKind.TSX)
  const cls=file.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='Widget')
  const method=cls.members.find(n=>n.name?.getText(file)==='changeCloudDisplay')
  const code=ts.transpile('class Host{'+method.getText(file)+'}',{module:1,target:7})
  const saved=[],host=new Function('saveScanMode',code+';return new Host()')(v=>saved.push(v))
  const previews=[],renders=[]
  host.state={cloudDisplay:{enhancedMode:5,scanMode:'off'},pointCloudColorMode:'rgb'}
  host.setState=(fn,done)=>{host.state={...host.state,...fn(host.state)};done()}
  host.gpuSession={node:{refreshEnhancement:()=>renders.push(host.state.cloudDisplay)}}
  host.cloudScan={cancel(){},replay:()=>previews.push(host.state.cloudDisplay.scanMode)}
  let photoFrames=0
  host.mapillaryViewer={triggerRerender:()=>photoFrames++}
  host.changeCloudDisplay({photoContrast:true})
  host.changeCloudDisplay({photoDim:55})
  assert.equal(photoFrames,2)
  assert.equal(renders.length,0)
  host.changeCloudDisplay({edlRadius:4})
  host.changeCloudDisplay({edlStrength:0})
  assert.deepEqual(renders.map(v=>[v.edlRadius,v.edlStrength]),[[4,undefined],[4,0]])
  host.applyCloudAppearance=host.redrawPhoto=()=>{}
  for(const scanMode of ['load','auto','off'])host.changeCloudDisplay({scanMode})
  assert.deepEqual(saved,['load','auto','off'])
  assert.deepEqual(previews,['load','auto'])
  host.changeCloudDisplay({scanOnModeChange:true})
  host.changeCloudDisplay({enhancedMode:1})
  assert.equal(previews.length,2)
  host.changeCloudDisplay({scanMode:'auto'})
  host.changeCloudDisplay({enhancedMode:2})
  host.changeCloudDisplay({enhancedMode:2})
  assert.equal(previews.length,4)
})
test('photo contrast shades once before compositing, clamps and leaves scene rendering alone',()=>{
  const {gl,f,calls}=fixture(),pass=createEnhancedPass()
  gl.getUniformLocation=(_,name)=>name
  const shade=()=>calls('uniform1f').filter(a=>a[1]==='photoShade').map(a=>a[2])
  const rim=()=>calls('uniform1i').filter(a=>a[1]==='photoRim').at(-1)[2]
  assert.ok(pass.render(gl,f))
  assert.equal(rim(),0)
  const uploads=calls('bufferData').length
  f.display.photoContrast=true
  assert.ok(pass.render(gl,f))
  assert.deepEqual(shade(),[0,.25,0])
  assert.equal(rim(),1)
  f.display.photoDim=0
  assert.ok(pass.render(gl,f))
  assert.equal(rim(),1)
  f.display.photoDim=95
  assert.ok(pass.render(gl,f))
  assert.deepEqual(shade().slice(-3),[0,.7,0])
  assert.equal(calls('bufferData').length,uploads)
  f.metrics={}
  const draws=calls('drawArrays').length
  assert.ok(pass.render(gl,f))
  assert.equal(calls('drawArrays').length,draws+1)
  assert.equal(rim(),0)
  assert.equal(shade().at(-1),0)
  pass.dispose()
})

test('Near-ground shares local heights and changes only uniforms in Photo and Scene',()=>{
 for(const scene of [false,true]){
   const {gl,f,calls}=fixture();
   if(scene)f.metrics={};
   gl.getUniformLocation=(_,key)=>key;
   let bytes=0;
   gl.getBufferParameter=()=>[8,2,8,2][bytes++];
   const hag=new Float32Array([1.49,1.5]);
   const pass=createEnhancedPass({subscribe:(_,__,done)=>{
     done({classIds:new Uint8Array(2),hag,confidence:new Uint8Array(2)});
     return ()=>{};
   }});
   f.display.hagRange=[1,4];
   assert(pass.render(gl,f));
   const uploads=calls('bufferData').length;
   for(const enabled of [true,false]){
     f.display.nearGround=enabled;
     assert(pass.render(gl,f));
     assert.equal(calls('uniform1i').filter(a=>a[1]==='u_nearGround').at(-1)[2],Number(enabled));
     assert.equal(calls('uniform1f').filter(a=>a[1]==='u_maxHag').at(-1)[2],4);
     assert.equal(pass.localHag,hag);
     assert.equal(calls('bufferData').length,uploads);
   }
   pass.dispose();assert.equal(pass.localHag,undefined);
 }
});

const {obstacleKey,occupied}=load('semanticWorker')
const {firstObstacle,closest,ObstacleAnalysis}=load('obstacleAnalysis')
test('occupied voxels reject isolated, sky, ground and low points and retain dominant class',()=>{
  const codes=[3,2,3,255,1,4,2,0,0,4,4]
  const positions=new Float32Array(codes.flatMap((_,i)=>[i<3?-1.1:i<7?2:i<9?3:4,0,1]))
  const hag=new Float32Array(codes.length).fill(1);hag[5]=.44
  assert.deepEqual([...occupied(positions,Uint8Array.from(codes),hag)],[-2,0,1,3,3,0,1,0,4,0,1,4])
})
test('DDA attributes nearest structure, vegetation, optional parked cars and dense unknown cells',()=>{
  const grid=new Map([[0,2],[2,4],[4,3],[6,2],[8,0]].map(([x,c])=>[obstacleKey(x,0,0),c]))
  const a=[.25,.5,.5], b=[10,.5,.5]
  const tree=firstObstacle(grid,a,b)
  assert.deepEqual(tree,{distance:3.75,source:'SfM Tree'})
  assert.equal(firstObstacle(grid,a,b,true).source,'SfM Street Object')
  assert.equal(firstObstacle(grid,[5,.5,.5],b).source,'SfM Structure')
  assert.equal(firstObstacle(grid,b,a).source,'SfM Dense Structure')
  assert.equal(firstObstacle(grid,a,[2,.5,.5]),undefined)
  assert.equal(firstObstacle(grid,a,a),undefined)
  assert.equal(firstObstacle(grid,[0,1,0],[10,1,0]),undefined)
  const scene={distance:2,source:'Esri terrain'}
  assert.equal(closest(scene,tree),scene)
  assert.equal(closest({...scene,distance:8},tree),tree)
  assert.equal(closest(undefined,undefined),undefined)
})
test('vertical and diagonal rays skip cells touched only at corners',()=>{
  const grid=new Map([[obstacleKey(0,0,-2),3],[obstacleKey(1,0,0),2]])
  assert.equal(firstObstacle(grid,[0,0,1],[0,0,-5]).distance,2)
  assert.equal(firstObstacle(grid,[0,0,0],[5,5,0]),undefined)
  grid.set(obstacleKey(2,2,0),3)
  assert.equal(firstObstacle(grid,[0,0,0],[5,5,0]).distance,Math.sqrt(8))
})
test('combined sight restores native visibility and removes graphics and watches when disabled',async()=>{
  const layers=new Set()
  class Layer{
    graphics=[]

    destroy(){}
  }
  class Record{constructor(spec){Object.assign(this,spec)}}
  const writes=[]
  const av={get visible(){return writes.at(-1)??true},set visible(value){writes.push(value)}}
  let watchers=0, callback
  const reactive={watch:(_,fn)=>{callback=fn;watchers++;return {remove:()=>watchers--}}}
  const view={map:{add:l=>layers.add(l),remove:l=>layers.delete(l)},whenAnalysisView:async()=>av}
  const point=x=>({longitude:x/111320,latitude:0,z:11.2})
  const target={location:point(40.1),visible:false,intersectedLocation:point(.2)}
  const model={observer:point(.1),targets:[target]}
  model.targets.toArray=()=>[target]
  const input={view,model,rows:[{lon:0,lat:0}],floor:20,east:0,north:0,offset:0,ground:()=>10,
    classifier:{subscribe:(_,idx,receive)=>{receive({voxels:new Int32Array([18,0,1,3]),floor:20});return ()=>{}}}}
  const owner=new ObstacleAnalysis(async()=>[Layer,Record,Record,reactive],()=>{})
  owner.sync(input)
  await new Promise(r=>setTimeout(r,10))
  owner.sync(input)
  await new Promise(r=>setImmediate(r))
  assert.match(owner.message,/unresolved/)
  assert.deepEqual(writes,[])
  target.visible=true;target.intersectedLocation=null;callback()
  assert.equal(av.visible,false)
  assert.equal([...layers][0].graphics.length,3)
  assert.equal(owner.message,'Blocked at 17.9 m · SfM Tree')
  const graphics=[...layers][0].graphics
  const first=graphics[0]
  for(const d of [.1,.2,null,.2,.1]){
    target.visible=d===null?null:false
    target.intersectedLocation=d===null?null:point(.1+d)
    callback()
    assert.equal(owner.message,'Blocked at 17.9 m · SfM Tree')
    assert.equal(graphics[0],first)
  }
  target.visible=true;callback()
  assert.equal(graphics[0],first)
  assert.deepEqual(writes,[false])
  target.visible=false;target.intersectedLocation=point(2.1);callback()
  assert.equal(av.visible,false);assert.match(owner.message,/2.0 m · Esri/)
  assert.notEqual(graphics[0],first)
  target.intersectedLocation=point(.3);callback()
  assert.match(owner.message,/2.0 m · Esri/)
  assert.deepEqual(writes,[false])
  owner.enabled=false;owner.sync(input)
  await new Promise(r=>setImmediate(r))
  assert.equal(av.visible,true)
  owner.dispose()
  assert.equal(watchers,0);assert.equal(layers.size,0)
})
test('local viewshed handles terrain, buildings, missing ground, SfM and cancellation',async()=>{
  const saved=[global.requestAnimationFrame,global.cancelAnimationFrame]
  const frames=new Map(),layers=new Set(),analyses=new Set()
  let id=0
  global.requestAnimationFrame=fn=>{frames.set(++id,fn);return id}
  global.cancelAnimationFrame=i=>frames.delete(i)
  class Layer{items=[];add(g){this.items.push(g)}destroy(){}}
  class Graphic{constructor(opts){Object.assign(this,opts)}}
  Graphic.prototype.set=function(key,value){this[key]=value}
  const footprints=[]
  const view={map:{add:l=>layers.add(l),remove:l=>layers.delete(l),allLayers:{toArray:()=>footprints}}}
  class Mesh extends Graphic{type='mesh'}
  const owner=new ObstacleAnalysis(async()=>[Layer,Graphic,Graphic,{},Mesh],()=>{})
  const settle=async()=>{
    await new Promise(r=>setImmediate(r))
    while(frames.size){const [key,run]=frames.entries().next().value;frames.delete(key);run()}
    await new Promise(r=>setImmediate(r))
  }
  try{
    const sampleClasses=new Uint8Array([255])
    const input={view,shed:{viewsheds:{getItemAt:()=>({observer:{longitude:0,latitude:0,z:1.5}})}},
      rows:[{lon:0,lat:0}],floor:0,offset:0,east:0,north:0,ground:()=>0,
      classifier:{subscribe:(_,idx,receive)=>{receive({classIds:sampleClasses,voxels:new Int32Array([2,0,1,3])});return ()=>{}}}}
    owner.sync(input)
    await new Promise(r=>setTimeout(r,10))
    owner.sync(input)
    const work=owner.progress
    assert.equal(work.done,0)
    await settle()
    assert.equal(work.done,360)
    assert.equal(work.total,360)
    assert.equal(owner.progress,undefined)
    assert(owner.visiblePercent<100 && owner.visiblePercent>85)
    const polygons=()=>[...layers][0].items.filter(g=>g.geometry.type==='polygon')
    const boundary=()=>[...layers][0].items.find(g=>g.geometry.type==='polyline').geometry.paths[0]
    const first=JSON.stringify(polygons())
    assert(boundary().every(p=>Math.abs(111320*Math.hypot(...p)-80)<1e-6))
    assert.equal([...layers][1].items.length,3)
    const opacity=polygons().map(g=>g.symbol.color[3])
    assert(opacity.includes(.11)&&opacity.includes(.32)&&Math.min(...opacity)<.05)
    const before=owner.visiblePercent,geometry=polygons().map(g=>g.geometry)
    assert(owner.hasCoverage)
    owner.setCoverageMode(true)
    assert(polygons().every(g=>g.symbol.color[0]===94))
    assert(polygons().every((g,i)=>g.geometry===geometry[i]))
    assert.equal(owner.visiblePercent,before)
    assert.equal(frames.size,0)
    owner.setCoverageMode(false)
    assert.equal(JSON.stringify(polygons()),first)
    owner.camera(0,10)
    const guide=[...layers][0].items.find(g=>g.geometry.paths?.length===3)
    const arrow=guide.geometry.paths[1]
    assert.deepEqual(guide.geometry.paths[2][1],arrow[1])
    assert.equal(arrow.length,3)
    assert(arrow[1][0]>arrow[0][0] && arrow[1][1]===0)
    assert.equal(owner.visibleGapPercent,100)
    assert.equal(owner.sector[4],100)
    const east=owner.sector
    owner.camera(180,15)
    assert(owner.sector[0]>east[0])
    assert.equal(frames.size,0)
    owner.camera()
    assert.equal(owner.sector,undefined)
    owner.sync({...input,targetHeight:1.5});await settle()
    assert.notEqual(JSON.stringify(polygons()),first)
    owner.sync(input);await settle()
    assert.equal(JSON.stringify(polygons()),first)
    let calls=0
    input.ground=()=>{calls++;return 0}
    owner.enabled=false;owner.sync(input);await settle()
    assert.equal(owner.visiblePercent,100)
    assert.equal(owner.groundCoverage,100)
    assert.equal(calls,1)
    owner.enabled=true;owner.sync(input);await settle()
    assert.equal(JSON.stringify(polygons()),first)
    owner.retry();owner.sync(input);await settle()
    assert.equal(JSON.stringify(polygons()),first)
    const originalGround=input.ground
    input.ground=(x,y)=>Math.abs(x*111320-2.5)<1e-5 && Math.abs(y*111320-.5)<1e-5 ? undefined : 0
    owner.retry();owner.sync(input);await settle()
    assert.equal(owner.visiblePercent,100)
    input.ground=originalGround
    owner.retry();owner.sync(input);await settle()
    assert.equal(owner.visiblePercent,before)
    sampleClasses[0]=1
    owner.retry();owner.sync(input);await settle()
    assert(owner.visibleGapPercent>0 && owner.visibleGapPercent<100)
    assert.equal(owner.visiblePercent,before)
    assert(polygons().some(g=>g.symbol.color[0]===16 && g.symbol.color[3]===.16))
    assert(polygons().some(g=>g.symbol.color[0]===76 && g.symbol.color[3]===.11))
    owner.setCoverageMode(true)
    assert.deepEqual(new Set(polygons().map(g=>g.symbol.color[0])),new Set([0,94]))
    owner.enabled=false
    for(const radius of [50,80,120,80]){
      owner.sync({...input,radius});await settle()
      assert.equal(owner.visiblePercent,100)
      assert(!owner.hasCoverage && !owner.coverageMode)
      assert(boundary().every(p=>Math.abs(111320*Math.hypot(...p)-radius)<1e-6))
    }
    const run=async ground=>{
      input.ground=ground;owner.retry();owner.sync(input);await settle()
    }
    // A circular ridge 10 m out hides every target beyond the first 10 m.
    await run((x,y)=>Math.abs(Math.hypot(x,y)*111320-10)<.1?4:0)
    assert.equal(owner.groundCoverage,100)
    assert.equal(owner.visiblePercent,100/64)
    await run((x,y)=>Math.abs(Math.hypot(x,y)*111320-10)<.1?undefined:0)
    assert.equal(owner.groundCoverage,100/64)
    assert.equal(owner.visiblePercent,100/64)
    await run(()=>undefined)
    assert.equal(owner.groundCoverage,0)
    assert.equal(owner.visiblePercent,undefined)
    assert.equal(polygons().length,0)
    await run(()=>2)
    assert.equal(owner.groundCoverage,0)
    footprints.push({type:'feature',title:'Buildings',visible:true,geometryType:'polygon',
      fields:[{name:'height_m'}],createQuery:()=>({}),queryFeatures:async()=>({features:[
        {attributes:{height_m:6},geometry:{rings:[[[5,-5],[10,-5],[10,5],[5,5],[5,-5]].map(p=>p.map(x=>x/111320))]}}
      ]})})
    await run(()=>0)
    assert(owner.visiblePercent>65 && owner.visiblePercent<80)
    assert.match(owner.message,/building footprints/)
    footprints[0].queryFeatures=async()=>{throw Error('offline')}
    await run(()=>0)
    assert.equal(owner.visiblePercent,undefined)
    assert.match(owner.message,/unavailable/)
    view.map.ground={layers:[]}
    footprints.length=0
    await run(()=>0)
    assert.equal(polygons().length,0)
    assert.equal(owner.visiblePercent,undefined)
    assert.match(owner.message,/Insufficient obstacle data/)
    const layer={type:'scene',geometryType:'mesh',visible:true}
    footprints.push(layer)
    let queries=0
    const source={layer,visible:true,createQuery:()=>({}),queryObjectIds:async()=>[12],
      queryExtent:async q=>{
        queries++
        assert.deepEqual(q.objectIds,[12])
        return {count:1,extent:{spatialReference:{isWGS84:true},xmin:5/111320,xmax:10/111320,
          ymin:-5/111320,ymax:5/111320,zmin:10,zmax:16}}
      }}
    view.allLayerViews=[source]
    await run(()=>0)
    assert(owner.visiblePercent>65 && owner.visiblePercent<80)
    assert.match(owner.message,/approximate 3D bounds/)
    const boxVisible=owner.visiblePercent,boxArea=owner.buildingPercent
    assert(boxArea>0 && 100-boxVisible-boxArea>0)
    const withBuildings=JSON.stringify(polygons())
    owner.enabled=true;owner.sync(input);await settle()
    owner.enabled=false;owner.sync(input);await settle()
    assert.equal(JSON.stringify(polygons()),withBuildings)
    assert.equal(queries,1)
    layer.visible=false
    owner.sync(input);await settle()
    assert.equal(owner.visiblePercent,undefined)
    assert.equal(polygons().length,0)
    layer.visible=true;layer.type='building-scene'
    view.allLayerViews=[{layer,visible:true,sublayerViews:{toArray:()=>[{...source,sublayer:{visible:true}}]}}]
    await run(()=>0)
    assert.equal(JSON.stringify(polygons()),withBuildings)
    // Inspection uses the same cached mask. Two separate wings leave an open path.
    owner.inspect=true;owner.sync(input);await settle()
    const overlay=()=>[...layers][1].items.find(g=>g.geometry.type==='mesh')
    assert.equal(overlay().symbol.symbolLayers[0].material.color[0],251)
    assert.equal(owner.visiblePercent,boxVisible)
    layer.type='scene'
    view.allLayerViews=[source]
    const vertices=[]
    for(const y of [-5,3]){
      for(const [x,n,h] of [[5,y,6],[10,y,6],[10,y+2,6],[5,y,6],[10,y+2,6],[5,y+2,6],
        [5,y,0],[5,y,6],[5,y+2,6]])vertices.push(x/111320,n/111320,h)
    }
    source.queryFeatures=async()=>({features:[{geometry:{type:'mesh',load:async()=>{},
      spatialReference:{isWGS84:true},vertexSpace:{type:'georeferenced'},vertexAttributes:{position:vertices}}}]})
    await run(()=>0)
    assert.match(owner.message,/projected 3D surfaces/)
    assert(owner.visiblePercent>boxVisible && owner.buildingPercent>0 && owner.buildingPercent<boxArea)
    const wingVisible=owner.visiblePercent
    assert.equal(overlay().symbol.symbolLayers[0].material.color[0],153)
    assert.equal(overlay().symbol.type,'mesh-3d')
    const pos=overlay().geometry.vertexAttributes.position
    assert(pos.every((v,i)=>i%3!==1 || Math.abs(v*111320)>1))
    assert(pos.every((v,i)=>i%3!==2 || v===0 || Math.abs(v-6.03)<1e-6))
    layer.elevationInfo={mode:'absolute-height',offset:2}
    await run(()=>0)
    assert.equal(owner.visiblePercent,wingVisible)
    assert(Math.abs(Math.max(...overlay().geometry.vertexAttributes.position)-8.03)<1e-6)
    const highlighted=[]
    const styles=[{name:'default'}]
    styles.add=s=>styles.push(s)
    styles.remove=s=>styles.splice(styles.indexOf(s),1)
    view.highlights=styles
    source.highlight=(ids,style)=>{assert.equal(style.name,styles[1].name);highlighted.push(ids);return {remove:()=>highlighted.pop()}}
    await run(()=>0)
    assert.deepEqual(highlighted,[[12]])
    assert.equal(overlay(),undefined)
    assert.equal(owner.visiblePercent,wingVisible)
    owner.inspect=false;owner.sync(input);await settle()
    assert.deepEqual(highlighted,[])
    assert.equal(styles.length,1);assert.equal(styles[0].name,"default")
    source.highlight=()=>{throw Error('unsupported layer')}
    owner.inspect=true;owner.sync(input);await settle()
    assert.equal(overlay().geometry.type,'mesh')
    owner.inspect=false;owner.sync(input);await settle()
    assert.equal(overlay(),undefined)
    assert.equal(owner.visiblePercent,wingVisible)
    // A second layer containing the same object's bounds must not fill the gap.
    const duplicate={...layer}
    footprints.push(duplicate)
    view.allLayerViews.push({...source,layer:duplicate,queryFeatures:undefined})
    await run(()=>0)
    assert.equal(owner.visiblePercent,wingVisible)
    assert.doesNotMatch(owner.message,/approximate 3D bounds/)
    owner.sync({...input,radius:120});await new Promise(r=>setImmediate(r))
    assert.equal(frames.size,1)
    owner.dispose()
    assert.equal(owner.progress,undefined)
    assert.equal(frames.size,0);assert.equal(layers.size,0)
    assert.equal(owner.visiblePercent,undefined)
  }finally{owner.dispose();[global.requestAnimationFrame,global.cancelAnimationFrame]=saved}
})
test('observer pin follows ENU offsets and clips behind or outside photo',()=>{
  const {observerScreen}=load('PointCloudViewshed')
  const matrix=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])
  const frame={viewMatrix:matrix,projectionMatrix:matrix.slice(),offset:{east:.5,shift:0}}
  assert.deepEqual(observerScreen(frame,[0,.5,0]),[75,25])
  assert.equal(observerScreen(frame,[.75,0,0]),undefined)
  frame.projectionMatrix[15]=-1
  assert.equal(observerScreen(frame,[0,0,0]),undefined)
})
test('flat viewshed shares the DDA result over all radial samples',()=>{
  const {groundRay,addColumns,flatColumns}=load('obstacleAnalysis')
  const grid=new Map(),mask=new Uint8Array(153),a=[.23,-.65,3.21]
  const packed=[],columns=flatColumns(a,-.5,150)
  for(let x=-20;x<=20;x++)for(let y=-20;y<=20;y++)
    if((x*13+y*17)%11===0){
      const z=(x*x+y*y)%5-1
      grid.set(obstacleKey(x,y,z),3);packed.push(x,y,z,3)
    }
  addColumns(columns,new Int32Array(packed),false,0,packed.length)
  for(let j=0;j<36;j++){
    const dx=Math.cos(j),dy=Math.sin(j)
    groundRay(grid,a,dx,dy,-.5,150,false,mask,columns)
    for(let r=1;r<=150;r+=2)
      assert.equal(!!mask[r],!!firstObstacle(grid,a,[a[0]+dx*r,a[1]+dy*r,-.5]))
  }
})
test('ground presentation does not attach native Viewshed or keep a stale photo pin',async()=>{
  const {PointCloudViewshed}=load('PointCloudViewshed')
  const calls=[]
  const view={type:'3d',map:{},analyses:{add:()=>calls.push('add'),remove:()=>calls.push('remove')}}
  const owner=new PointCloudViewshed({read:()=>({enabled:true,view}),
    loadFactory:async()=>spec=>({spec,destroy:()=>calls.push('destroy')}),
    groundOverlay:()=>calls.push('overlay'),warn:assert.fail})
  const source={rawLat:2,rawLon:3,alt:10}
  await owner.place({longitude:3,latitude:2,z:5},source)
  assert.equal(owner.sdkAnalysis.spec.observer.z,6.5)
  assert.equal(owner.source,source)
  owner.clear()
  assert.equal(owner.source,undefined)
  assert.deepEqual(calls,['overlay','destroy'])
})

test('conservative vegetation fills one bracketed cell without changing measured data',()=>{
 const {groundRay,obstacleAt,sectorShares}=load('obstacleAnalysis')
 const grid=new Map([[obstacleKey(3,-1,1),3],[obstacleKey(3,1,1),3]])
 const a=[0,.5,1.5],b=[9,.5,1.5],mask=new Uint8Array(13)
 assert.equal(firstObstacle(grid,a,b),undefined)
 assert.equal(firstObstacle(grid,a,b,false,true).source,'SfM Tree')
 groundRay(grid,a,1,0,1.5,10,false,mask,undefined,true)
 assert.equal(mask[9],1)
 groundRay(grid,a,1,0,.12,10,false,mask,undefined,true)
 assert.equal(mask[5],0)
 assert.equal(grid.size,2)
 assert.equal(obstacleAt(grid,3,2,1,true),undefined)
 const weights=new Float64Array(1440)
 weights[359*4]=weights[1]=1
 assert.deepEqual(sectorShares(weights,-.5,1),[50,50,0,0])
 assert.deepEqual(sectorShares(weights,359.5,1),[50,50,0,0])
 weights[2]=1;weights[3]=2
 assert.deepEqual(sectorShares(weights,0,.5),[0,25,25,50])
 weights[1]=0;weights[2]=0
 assert.deepEqual(sectorShares(weights,0,.5),[0,0,0,100])
})

test('building shell removes shared walls and only exposes the upper step',()=>{
 const {buildingShells}=load('obstacleAnalysis')
 const grid=new Float32Array(241**2),kind=new Uint8Array(grid.length),roof=new Float64Array(grid.length).fill(NaN)
 const i=120*241+120
 grid[i]=grid[i+1]=6;kind[i]=kind[i+1]=2
 const shell=()=>buildingShells({grid,kind,roof},50,0,0,1,()=>10)[0]
 assert.equal(shell().faces.length,7*6) // one roof and six exterior panels
 grid[i+1]=9
 const {position,faces}=shell()
 assert.equal(faces.length,9*6)
 const seam=[]
 for(let a=0;a<position.length;a+=12){
   const quad=position.slice(a,a+12)
   if(quad.every((v,k)=>k%3!==0 || v===.5))seam.push(quad.filter((v,k)=>k%3===2))
 }
 assert.deepEqual(seam,[[16.03,16.03,19.03,19.03]])
})

test('camera sample gaps use only visible area across the angle seam',()=>{
 const {sectorShares}=load('obstacleAnalysis')
 const weights=new Float64Array(1440),gaps=new Float64Array(360)
 weights.set([3,4,2,1],359*4)
 weights.set([1,2,1,6])
 gaps[359]=2
 assert.deepEqual(sectorShares(weights,359.5,1,gaps),[20,30,15,35,50])
 assert.deepEqual(sectorShares(weights,0,.5,gaps),[10,20,10,60,0])
 weights.set([0,3,1,6])
 assert.deepEqual(sectorShares(weights,0,.5,gaps),[0,30,10,60])
})

const {clusterObjects}=load('semanticWorker')
const {pickObject,geometry,boxPath,frameCenter}=load('objectForms')
test('class aware linking preserves a narrow pole beside a canopy and rejects noise',()=>{
  const samples=[]
  function add(c,n,x,step){for(let i=0;i<n;i++)samples.push([x,0,(c===3 ? .9 : .5)+i*step,c])}
  add(3,45,0,.15);add(4,28,.1,.2);add(4,5,6,.5);add(1,15,3,.2);add(255,15,4,.1)
  add(0,25,-3,.09);add(2,25,-3,.09)
  const {objectIds:ids,objectCatalog:b}=clusterObjects(Float32Array.from(samples.flatMap(p=>p.slice(0,3))),
    Uint8Array.from(samples,p=>p[3]),Float32Array.from(samples,p=>p[2]),new Uint8Array(samples.length).fill(170))
  assert.equal(b.length,48)
  assert.equal(ids[0],ids[44]);assert.equal(ids[45],ids[72])
  assert.deepEqual([0,45,108,133].map(i=>b[(ids[i]-1)*12+7]),[1,2,3,3])
  assert.notEqual(ids[108],ids[133]);assert(ids.slice(73,108).every(x=>!x))
})
test('catalog picking handles parallel axes, hidden and behind-camera boxes and nearest hit',()=>{
  const b=Float32Array.from([1,1,7,2,2,8,4,3,15,100,0,0,1,1,2,2,2,3,4,3,15,100,0,1])
  const o=[1.5,1.5,0],dir=[0,0,1]
  assert.equal(pickObject(b,o,dir),2)
  assert.equal(pickObject(b,o,dir,new Uint8Array([1,0])),1)
  assert.equal(pickObject(b,[0,0,0],dir),0)
  assert.equal(pickObject(b,o,[0,0,-1]),0)
})
test('proxy indices and photo edges are bounded and panorama can turn behind',()=>{
  for(const form of [1,2,3]){
    const {vertices,indices}=geometry(form)
    assert(indices.every(i=>i*3<vertices.length))
    if(form===3)assert.equal(indices.length,24)
  }
  const corners=Array.from({length:8},(_,i)=>[i&1?2:-.5,i&2?.5:-.5,i&4?.5:-.5,1])
  assert.match(boxPath(corners,100,100).d,/100.0 /)
  assert.equal(boxPath(corners.map(p=>[...p.slice(0,3),-1]),100,100),undefined)
  assert.deepEqual(frameCenter({width:200,height:100,rotation:[0,0,0],cameraType:'spherical'},[0,0,-1]),[1,.5])
})
function classifyForm(points,c){
  return clusterObjects(Float32Array.from(points.flat()),new Uint8Array(points.length).fill(c),
    Float32Array.from(points,p=>p[2]),new Uint8Array(points.length).fill(200))
}
test('connected crowns split at supported peaks and reject high outliers',()=>{
  const p=[]
  for(let x=0;x<=24;x+=8){
    for(let i=0;i<100;i++)p.push([x,i%2,2+i%5])
    for(let z=7;z<=10;z++)p.push([x,0,z])
  }
  for(let x=0;x<=24;x++)p.push([x,0,4])
  const {objectCatalog:b,objectIds:ids}=classifyForm(p,3)
  assert.equal(new Set(ids).size,4)
  assert.equal(b.length,48)
  for(let k=0;k<b.length;k+=12){
    assert.equal(b[k+7],1);assert(b[k+5]<=6);assert(b[k+3]-b[k]<=11)
  }
  assert.equal(geometry(1).indices.length/3,256)
})
test('elevated rejected cores and bounded fragments stay selectable without permanent forms',()=>{
  const {ObjectForms}=load('objectForms')
  const controller=new ObjectForms(()=>true,()=>{})
  for(const [c,step,label,form] of [[3,.06,'Street Object',3],[2,.05,'Structure',0],[4,.06,'Street Object',3],[4,.23,'Utility Pole',2]]){
    controller.boxes=classifyForm(Array.from({length:28},(_,i)=>[0,0,(c===3?1:.55)+i*step]),c).objectCatalog
    assert.equal(controller.boxes[7],form)
    assert.equal(controller.label(1).split(' · ')[0],label)
  }
})
test('click locks a cluster, shows a photo box, and offers framing only off center',()=>{
  const {ObjectForms}=load('objectForms'),{JSDOM}=require('jsdom')
  const dom=new JSDOM('<div id="map"></div><div id="photo"></div>')
  const previous=global.document
  global.document=dom.window.document
  try{
    const map=document.getElementById('map'),photo=document.getElementById('photo')
    for(const el of [map,photo])Object.defineProperties(el,{clientWidth:{value:400},clientHeight:{value:300}})
    const forms=new ObjectForms(()=>true,()=>{})
    forms.enabled=true
    const objectCatalog=Float32Array.from([-.2,-.2,-.2,.2,.2,.2,4,0,18,200,0,0])
    forms.sync({objectCatalog},[{lon:0,lat:0,rawLon:0,rawLat:0,alt:0}],
      [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],false,[1])
    let offset=.6
    forms.frame=()=>{offset=0}
    const project=([x,y,z])=>[x*111320+offset,y*111320,z,1]
    assert(forms.pointer(map,200,150,true))
    map.dispatchEvent(new dom.window.Event('pointerleave'))
    assert.equal(forms.selected,1)
    forms.photo(photo,project)
    assert.match(photo.textContent,/Street Object/)
    assert.equal(photo.querySelector('path').getAttribute('d').split('M').length-1,4)
    photo.querySelector('button').click()
    forms.photo(photo,project)
    assert.equal(photo.querySelector('button'),null)
    forms.reset()
    assert.equal(photo.children.length,0)
  }finally{global.document=previous;dom.window.close()}
})
test('dense neutral shaft points split from nearby green canopy across bins',()=>{
  const xyz=[],rgb=[],classes=[]
  for(let i=0;i<30;i++){
    xyz.push(.44+.02*(i%2),0,.5+i*.22);rgb.push(80,80,80);classes.push(i%2?3:4)
  }
  for(let i=0;i<45;i++){
    xyz.push(.65,.1,3+i*.09);rgb.push(20,80,32);classes.push(3)
  }
  const run=()=>clusterObjects(Float32Array.from(xyz),Uint8Array.from(classes),Float32Array.from(xyz.filter((_,i)=>i%3===2)),new Uint8Array(classes.length).fill(190),Uint8Array.from(rgb))
  const {objectIds:ids,objectCatalog:b}=run()
  assert.equal(b.length,24)
  assert.equal(b[(ids[0]-1)*12+7],2)
  assert.equal(b[(ids[30]-1)*12+7],1)
  assert(ids.slice(0,30).every(i=>i===ids[0]))
  for(let i=0;i<30;i++)xyz[i*3+2]=i<15?.5:6
  assert.equal(run().objectCatalog.length,12)
})
test('photo brackets use visible samples, padding and clipped 3D fallback',()=>{
  const {photoBrackets}=load('objectForms')
  const corners=Array.from({length:8},(_,i)=>[i&1?.8:-.8,i&2?.8:-.8,i&4?.5:-.5,1])
  const samples=[[0,0,0,1],[.25,0,0,1],[0,.25,0,1],[0,0,0,-1],[3,0,0,1],[0,0,2,1]]
  const b=photoBrackets(samples,corners,400,200)
  assert.deepEqual([b.x,b.y,b.r,b.b],[194,69,256,106])
  assert.equal(b.d.split('M').length,5)
  assert(photoBrackets(samples.slice(0,2),corners,400,200).x<40)
})
test('tree box and height start at ground without moving crown, IDs follow cropped rows',()=>{
  const {ObjectForms}=load('objectForms'),f=new ObjectForms(()=>true,()=>{})
  const rows=[0,1,2].map(i=>({lon:0,lat:0,rawLon:0,rawLat:0}))
  const objectCatalog=Float32Array.from([0,0,4,2,2,7,3,1,55,130,1,0])
  f.sync({objectCatalog,rowIds:new Uint16Array([1,0,1])},rows,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],false,[1])
  f.selected=1
  assert.equal(f.geo(0)[2],1)
  assert.equal(f.label(1),'Tree · 6.0 m · 55 pts')
  assert.equal(objectCatalog[2],4)
  assert.deepEqual([...f.idsFor([rows[1],rows[0]])],[0,1])
})

test('curb grass cannot bridge sign fragments into a tree and high returns must reach 40 percent',()=>{
  const grass=Array.from({length:50},(_,i)=>[0,0,.5+i*.007])
  const sign=Array.from({length:8},(_,i)=>[0,0,1+i*.5])
  const {objectIds,objectCatalog}=classifyForm([...grass,...sign],3)
  assert(objectIds.every(id=>!id))
  assert.equal(objectCatalog.length,0)
  const shrub=n=>classifyForm(Array.from({length:50},(_,i)=>[0,0,i<n?1.8+i*.16:.85]),3)
  assert.equal(shrub(19).objectCatalog.length,0)
  assert(shrub(19).objectIds.every(id=>id===0))
  assert.equal(shrub(20).objectCatalog[7],1)
  assert.equal(shrub(20).objectCatalog[10],0)
})

test('photo labels arrive after local classification, respect geometry and revert without detections',async()=>{
  const {ObjectForms,matchDetectionLabels}=load('objectForms')
  const forms=new ObjectForms(()=>true,()=>{})
  const image={width:1000,height:1000,rotation:[Math.PI/2,0,0],cameraType:'perspective',
    cameraParameters:[1],computedLngLat:{lat:0,lng:0},computedAltitude:0}
  const item={value:'object--street-light',x:.45,y:.1,width:.1,height:.4}
  const sign={...item,value:'warning--railroad-crossing--g1'}
  const frame={image,items:[item,sign]}
  const points=[{lat:0,lon:0,rawLat:0,rawLon:0}]
  const catalog=Float32Array.from([[3,1],[4,2],[4,3],[2,0]].flatMap(([c,f])=>[-.5,10,0,.5,10,4,c,f,42,200,0,0]))
  const copy=catalog.slice()
  const one=items=>matchDetectionLabels(catalog,points,0,{image,items})
  assert.deepEqual([...one([sign])],[[3,'Warning Railroad crossing G1']])
  assert.deepEqual([...one([item])],[[2,'Street light']])
  assert.equal(one([{...item,x:.1}]).size,0)
  assert.equal(one([]).size,0)
  assert.equal(one([{...item,value:'marking--discrete--text--bus'}]).size,0)
  assert.equal(one([{...item,value:'object--support--traffic-sign-frame'}]).get(2),'Sign support')
  assert.equal(one([{...item,value:'object--support--utility-pole'}]).get(2),'Utility pole (AI)')
  forms.rows=points;forms.boxes=catalog
  forms.setDetections(frame)
  assert.match(forms.label(2),/^Utility Pole/)
  const tick=()=>new Promise(resolve=>setTimeout(resolve,5))
  await tick()
  assert.equal(forms.label(2),'Street light · 4.0 m · 42 pts')
  assert.match(forms.label(1),/^Tree/)
  assert.match(forms.label(3),/^Warning Railroad crossing G1/)
  assert.match(forms.label(4),/^Structure/)
  assert.deepEqual(catalog,copy)
  forms.setDetections({image,items:[]})
  assert.match(forms.label(3),/^Street Object/)
  forms.setDetections(frame)
  forms.setDetections(undefined)
  await tick()
  assert.match(forms.label(2),/^Utility Pole/)
})

test('detections cached before the catalog apply on sync and are cancelled on reset',async()=>{
  const {ObjectForms}=load('objectForms')
  const forms=new ObjectForms(()=>true,()=>{})
  const frame={image:{width:200,height:100,rotation:[Math.PI/2,0,0],cameraType:'spherical',
    computedLngLat:{lat:0,lng:0},computedAltitude:0},
    items:[{value:'object--bench',x:.48,y:.38,width:.04,height:.12}]}
  const sync=()=>forms.sync({objectCatalog:Float32Array.from([-1,10,0,1,10,4,4,3,42,200,0,0])},
    [{lat:0,lon:0,rawLat:0,rawLon:0}],new Float32Array(16),false,new Uint8Array([1]))
  forms.setDetections(frame)
  sync()
  assert.match(forms.label(1),/^Street Object/)
  await new Promise(resolve=>setTimeout(resolve,5))
  assert.match(forms.label(1),/^Bench/)
  sync()
  forms.reset()
  await new Promise(resolve=>setTimeout(resolve,5))
  assert.equal(forms.boxes.length,0)
  assert.equal(forms.names.size,0)
})

test('rejected trees never emit Tree IDs and only elevated cores retain Street Object membership',()=>{
  const {ObjectForms}=load('objectForms')
  const forms=new ObjectForms(()=>true,()=>{})
  const grass=Array.from({length:89},(_,i)=>[.5,0,i<40?.7:.9])
  const core=Array.from({length:25},(_,i)=>[0,0,1+i*.18])
  for(const n of [24,25]){
    const points=grass.concat(core.slice(0,n))
    const classes=new Uint8Array(points.length).fill(3)
    const {objectCatalog:b,objectIds:ids}=clusterObjects(Float32Array.from(points.flat()),classes,
      Float32Array.from(points,p=>p[2]),new Uint8Array(points.length).fill(200))
    assert(classes.every(c=>c===3))
    assert(ids.slice(0,89).every(id=>id===0))
    if(n===24){assert.equal(b.length,0);assert(ids.every(id=>!id));continue}
    assert.equal(b.length,12)
    assert.deepEqual([...b.slice(6,9)],[4,3,25])
    assert.equal(b[3],0)
    assert(Math.abs(b[2]-1.216)<1e-6)
    assert(ids.slice(89).every(id=>id===1))
    forms.boxes=b
    assert.match(forms.label(1),/^Street Object · /)
  }
  assert.equal(classifyForm(Array.from({length:20},()=>[0,0,.9]),3).objectCatalog.length,0)
})

test('oversize clusters have no catalog entries or pick IDs, inclusive limits remain selectable',()=>{
  for(const [n,span,accepted] of [[33153,3,false],[2501,2,false],[2500,10,true],[100,10.1,false]]){
    const data=classifyForm(Array.from({length:n},(_,i)=>[span*i/(n-1),0,1+i%3*.65]),2)
    assert.equal(data.objectCatalog.length,accepted?12:0)
    assert(data.objectIds.every(id=>id===Number(accepted)))
  }
})

test('loaded map labels use aligned XY edges, a 4 m circle and compatible nearest objects',()=>{
  const {matchMapLabels}=load('objectForms')
  const origin=[{lon:-95,lat:30,rawLon:10,rawLat:10}]
  const feature=(x,y,value='warning--railroad-crossing--g1')=>({
    lon:-95+x/(111320*Math.cos(Math.PI/6)),lat:30+y/111320,value})
  const boxes=Float32Array.from([[3,1,9],[4,2,9],[4,0,0],[4,3,17]].flatMap(([cls,form,x])=>
    [x,0,0,x+(x===0?8:1),2,4,cls,form,109,150,0,0]))
  const match=(p,names)=>matchMapLabels(boxes,origin,[p],names)
  assert.deepEqual([...match(feature(12,1))],[[3,'Warning Railroad crossing G1']])
  assert.equal(match(feature(11,5)).size,0)
  assert.equal(match(feature(8,6.01)).size,0)
  assert.equal(match(feature(14,1)).get(4),'Warning Railroad crossing G1')
  assert.equal(match(feature(9,1,'object--street-light')).get(2),'Street light')
  assert.equal(match(feature(7,1),new Map([[3,'Photo label']])).get(3),'Photo label')
})

test('SDK icon responses and widget pick tiles feed the same deferred map-label reader',async()=>{
  const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/runtime/widget.tsx'),'utf8')
  const methods=src.slice(src.indexOf('  private iconTiles='),src.indexOf('  private _mapFeatureTiles ='))
  const hooks=[]
  class Cache extends Map {constructor(v){super(Array.isArray(v)?v:[])} snapshot(){return [...this]}}
  class Tile {
    constructor(){
      const layer=value=>({length:1,feature:()=>({properties:{value},extent:4096,loadGeometry:()=>[[{x:2048,y:2048}]]})})
      this.layers={point:layer('object--street-light'),traffic_sign:layer('warning--railroad-crossing--g1')}
    }
  }
  const Runtime=new Function('TurboTileCache','VectorTile','Pbf','loadArcGISJSAPIModules',
    ts.transpile('class Runtime{'+methods+'};return Runtime',{target:7}))(Cache,Tile,class {},async()=>[{request:{interceptors:hooks}}])
  const w=new Runtime()
  let updates=0
  w.accessToken='demo'
  w.objectForms={scheduleLabels:()=>updates++,rows:[{lon:0,lat:0}],boxes:new Float32Array(12)}
  w._mapFeatureTiles=new Cache([['objects:0/0/0',new ArrayBuffer(2)]])
  w.observeIconTiles()
  await new Promise(setImmediate)
  const response={url:'https://tiles.mapillary.com/maps/vtp/mly_map_feature_traffic_sign/2/0/0/0?access_token=demo',data:new ArrayBuffer(4)}
  hooks[0].after(response)
  assert.equal(updates,1)
  assert.notEqual(w.iconTiles.get('signs:0/0/0'),response.data)
  assert.deepEqual([...w.loadedMapLabels()].map(p=>[p.lon,p.lat,p.value]),[[0,0,'object--street-light'],[0,0,'warning--railroad-crossing--g1']])
  w.releaseIconObserver()
  assert.equal(hooks.length,0)
})

test('pole isolation merges trunk slices and rejects warehouse walls and rooftop fittings',()=>{
  // Nonzero ground makes the test sensitive to absolute Z vs local HAG.
  const column=(x,base=.5,c=4)=>Array.from({length:41},(_,i)=>[x,base+i*.25,c])
  function poles(points,rgb=true){
    const classes=Uint8Array.from(points,p=>p[2]),before=classes.slice()
    const {objectCatalog:b}=clusterObjects(
      Float32Array.from(points.flatMap(([x,h])=>[x,0,17+h])),classes,
      Float32Array.from(points,p=>p[1]),new Uint8Array(points.length).fill(180),
      rgb?Uint8Array.from(points.flatMap(p=>p[3]?[20,90,30]:[90,90,90])):undefined)
    assert.deepEqual(classes,before)
    return b.filter((v,i)=>i%12===7 && v===2).length
  }
  const wall=Array.from({length:32},(_,i)=>column(i*.45,.5,i%2?0:2)).flat()
  for(const rgb of [true,false]){
    assert.equal(poles(wall,rgb),0)
    assert.equal(poles(column(0,9.4),rgb),0)
    assert.equal(poles(column(0,9.4).concat([[0,.5,4]]),rgb),0)
    assert.equal(poles(column(0,3.5,2),rgb),0)
    assert.equal(poles(column(0,.5,2),rgb),1)
    for(const x of [.5,.85])assert.equal(poles(column(0).concat(column(x)),rgb),1)
    for(const x of [1.5,2.2])assert.equal(poles(column(0).concat(column(x)),rgb),0)
    assert.equal(poles(column(0,1.7),rgb),1)
    assert.equal(poles(column(0,1.71),rgb),0)
    const ring=[2.3,3.3,4.3,5.3].map(h=>[2.5,h,2])
    assert.equal(poles(column(0).concat(ring.slice(0,3)),rgb),1)
    assert.equal(poles(column(0).concat(ring),rgb),0)
    assert.equal(poles(column(0).concat(ring.map(()=>[2.5,3.3,2])),rgb),1)
  }
  assert.equal(poles(column(0).concat([[1,3,2,true]])),1)
})

test('12 m class-2 pole across cells survives crossarms and a low fence as one Utility Pole',()=>{
  const {ObjectForms}=load('objectForms')
  const trunk=Array.from({length:41},(_,i)=>[i%2?.1:.8,0,1.6+i*.26])
  const extras=Array.from({length:8},(_,i)=>[1.8+i*.2,0,i%2?1.5:11])
  const points=trunk.concat(extras)
  const classes=new Uint8Array(points.length).fill(2)
  const {objectCatalog,objectIds}=clusterObjects(Float32Array.from(points.flat()),classes,
    Float32Array.from(points,p=>p[2]),new Uint8Array(points.length).fill(190),new Uint8Array(points.length*3).fill(90))
  assert(classes.every(c=>c===2))
  assert(objectIds.slice(0,41).every(id=>id===1))
  assert.equal(objectCatalog[7],2)
  const forms=new ObjectForms(()=>true,()=>{})
  forms.boxes=objectCatalog
  assert.equal(forms.label(1),'Utility Pole · 12.0 m · 41 pts')
})

test('403 class-2 samples with 3 m base and 2 m crossarms recover a narrow 12 m pole',()=>{
  const trunk=Array.from({length:201},(_,i)=>[i%2?.35:-.35,0,.5+11.5*i/200])
  const base=Array.from({length:101},(_,i)=>[-1.5+.03*i,0,.55+i%6*.19])
  const arms=Array.from({length:101},(_,i)=>[-1+.02*i,0,10.5+i%5*.27])
  const points=trunk.concat(base,arms)
  const classes=new Uint8Array(403).fill(2)
  const {objectCatalog:b,objectIds:ids}=clusterObjects(Float32Array.from(points.flat()),classes,
    Float32Array.from(points,p=>p[2]),new Uint8Array(403).fill(200),new Uint8Array(1209).fill(95))
  const {ObjectForms}=load('objectForms'),forms=new ObjectForms(()=>true,()=>{})
  forms.boxes=b
  assert.equal(b.length,12)
  assert.equal(b[7],2)
  assert.match(forms.label(1),/^Utility Pole · 12.0 m/)
  points.forEach(([x],i)=>assert.equal(ids[i],Math.abs(x)<=1.15?1:0))
  assert(classes.every(c=>c===2))
})

test('low road noise and undersized objects never get selectable IDs',()=>{
  for(const c of [0,2,4]){
    for(const [n,top] of [[14,.9],[30,.9],[24,2],[25,1.8],[25,2]]){
      const {objectCatalog:b,objectIds:ids}=classifyForm(Array.from({length:n},(_,i)=>[0,0,.5+(top-.5)*i/(n-1)]),c)
      const valid=n>=25 && (top-.5)*.9>=1.2
      assert.equal(b.length,valid?12:0)
      assert(ids.every(id=>id===Number(valid)))
    }
  }
  assert.equal(classifyForm(Array.from({length:5},(_,i)=>[0,0,.5+i]),2).objectCatalog.length,0)
})

test('pole density, occupied metres and actual trunk gaps are independent gates',()=>{
  const pole=zs=>classifyForm(zs.map(z=>[0,0,z]),2).objectCatalog.some((v,i)=>i%12===7 && v===2)
  const line=(n,a,b)=>Array.from({length:n},(_,i)=>a+(b-a)*i/(n-1))
  for(const n of [7,8,15,27,28])assert.equal(pole(line(n,.5,12)),n===28)
  // Grass and overhead wires. Eight of twelve bins occupied, but a 5 m gap.
  assert.equal(pole([...line(20,.5,3.5),...line(20,8.5,12)]),false)
  const repeat=zs=>zs.flatMap(z=>Array(10).fill(z))
  assert.equal(pole(repeat([.5,2.5,4.5,6.5,8.5,10.5])),false)
  assert.equal(pole(repeat([.5,2.5,3.5])),false)
  for(const gap of [2.5,2.51]){
    assert.equal(pole([...line(20,.5,4),...line(20,4+gap,12)]),gap===2.5)
  }
})

test('object forms start off and can be toggled back off',()=>{
  const {ObjectForms}=load('objectForms')
  const forms=new ObjectForms(()=>true,()=>{})
  assert.equal(forms.enabled,false)
  forms.toggle()
  assert.equal(forms.enabled,true)
  forms.toggle()
  assert.equal(forms.enabled,false)
})

test('tree XY bounds and photo brackets resist a one-sided fringe on both axes',()=>{
  const {photoBrackets}=load('objectForms')
  for(const n of [3,10]){
    const core=Array.from({length:96-n},(_,i)=>[(i%3)*.25,(i%4)*.25,1+i%5])
    const fringe=Array.from({length:n},(_,i)=>[1.98,2,2+i%3])
    const points=core.concat(fringe)
    const {objectCatalog:b,objectIds}=classifyForm(points,3)
    assert.equal(b[7],1)
    assert(objectIds.every(id=>id===1))
    assert.deepEqual([b[0],b[1],b[3],b[4]],[0,0,.5,.75])
    const project=rows=>photoBrackets(rows.map(([x,y])=>[x/2,y/2,0,1]),[],400,200)
    assert.deepEqual(project(points),project(core))
  }
})

test('tree qualification requires 45 samples, a low crown base and a bounded top',()=>{
  const tree=(n,base,top)=>classifyForm(Array.from({length:n},(_,i)=>[0,0,base+(top-base)*i/(n-1)]),3).objectCatalog[7]===1
  assert(tree(45,1,6))
  assert(!tree(44,1,6))
  assert(!tree(60,6,10))
  assert(!tree(60,1,22))
  const points=Array.from({length:60},(_,i)=>[0,0,i<30?1:6])
  assert(!classifyForm(points,3).objectCatalog.some((v,i)=>i%12===7 && v===1))
})

test('sparse RGB crowns keep vegetation semantics without a dome or sign label',()=>{
  const {ObjectForms,matchMapLabels}=load('objectForms')
  const forms=new ObjectForms(()=>true,()=>{})
  function run(n,green,base=1){
    const points=Array.from({length:n},(_,i)=>[i%3*.4,i%4*.25,base+i%5])
    const classes=new Uint8Array(n).fill(3)
    const rgb=Uint8Array.from(points.flatMap((_,i)=>i<green?[30,34,33]:[80,80,80]))
    const result=clusterObjects(Float32Array.from(points.flat()),classes,Float32Array.from(points,p=>p[2]),new Uint8Array(n).fill(180),rgb)
    assert(classes.every(c=>c===3))
    return result.objectCatalog
  }
  for(const [n,green] of [[25,17],[38,25],[40,26],[44,44]]){
    forms.boxes=run(n,green)
    assert.deepEqual([...forms.boxes.slice(6,9)],[3,0,n])
    assert.equal(forms.label(1),'Probable Tree · 5.0 m · '+n+' pts')
    assert.equal(matchMapLabels(forms.boxes,[{lon:0,lat:0}],[{lon:0,lat:0,value:'warning--railroad-crossing--g1'}]).size,0)
  }
  assert.equal(run(40,25).length,0)
  assert.equal(run(24,24).length,0)
  assert.equal(run(38,38,6).length,0)
  assert.equal(run(45,45)[7],1)
  assert.equal(run(38,15)[7],3)
})

test('dark mixed-class crowns use geometry while roofs, wires and facades stay out',()=>{
  const sample=(shape,n=96)=>{
    const pts=Array.from({length:n},(_,i)=>{
      const angle=i*2.39996,t=i/(n-1),radius=(.45+.55*((i*17)%23)/22)*(t<.2?.65:1.8)
      const x=radius*Math.cos(angle),y=radius*Math.sin(angle),z=2+4*t
      return shape(x,y,z)
    })
    const cls=Uint8Array.from(pts,(_,i)=>i%2?2:4),before=cls.slice()
    const result=clusterObjects(Float32Array.from(pts.flat()),cls,Float32Array.from(pts,p=>p[2]),
      new Uint8Array(n).fill(180),new Uint8Array(n*3).fill(45))
    assert.deepEqual(cls,before)
    return result
  }
  const crown=(x,y,z)=>[x,y,z]
  for(const n of [38,96]){
    const {objectCatalog:b,treeScores,objectIds}=sample(crown,n)
    assert.equal(b[6],3)
    assert.equal(b[7],n===38?0:1)
    assert(treeScores[0]>=60)
    assert(objectIds.every(id=>id===1))
  }
  for(const shape of [(x,y,z)=>[x,x*.5,z],(x,y,z)=>[x,y,4+x+y],(x,y)=>[x,y,4],(x,y,z)=>[x,y*.1,z]]){
    assert(!sample(shape).objectCatalog.some((v,i)=>i%12===6 && v===3))
  }
})

test('thin green board exposes advisory shape failure without changing the 4.33 label',()=>{
  const {ObjectForms}=load('objectForms')
  const points=Array.from({length:89},(_,i)=>[(i%5)*.2,0,1+Math.floor(i/5)*.28])
  const data=clusterObjects(Float32Array.from(points.flat()),new Uint8Array(89).fill(3),
    Float32Array.from(points,p=>p[2]),new Uint8Array(89).fill(180),Uint8Array.from(points.flatMap(()=>[30,80,30])))
  assert.equal(data.objectCatalog[7],1)
  const forms=new ObjectForms(()=>true,()=>{})
  forms.sync(data,points,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],false,[1])
  forms.selected=1
  const checks=Object.fromEntries(forms.diagnostics())
  assert.equal(checks['Green RGB'],'100%')
  assert.equal(checks['Vegetation pass'],'Passed · shape advisory only')
  assert.equal(checks['Shape check'],'Thin or narrow footprint')
  forms.reset()
  assert.deepEqual(forms.diagnostics(),[])
})
test('unassigned vegetation point retains reason despite no catalog entry',()=>{
  const {treeDiagnostics}=load('objectForms')
  const data=classifyForm(Array.from({length:9},(_,i)=>[0,0,1+i*.45]),3)
  assert.equal(data.objectIds[0],0)
  assert.equal(Object.fromEntries(treeDiagnostics(data.treeTrace,0))['Vegetation pass'],'Under 25 points')
})

function peakSamples(n,offset=0){
  return Array.from({length:n},(_,i)=>{
    const t=i*2.4,r=.7+1.1*(i%7)/6
    return [offset+r*Math.cos(t),r*Math.sin(t),3.1+(i%9)*.36]
  })
}
function peakResult(points){
  return clusterObjects(Float32Array.from(points.flat()),Uint8Array.from(points,(_,i)=>i%3?3:2),
    Float32Array.from(points,p=>p[2]),new Uint8Array(points.length).fill(180),
    Uint8Array.from(points.flatMap((_,i)=>i%3?[25,80,35]:[70,70,70])),true)
}
test('experimental peaks grow sparse mixed-class crowns separately above connected clutter',()=>{
  const low=Array.from({length:2600},(_,i)=>[i%100*.08,Math.floor(i/100)*.1,1])
  const data=peakResult([...peakSamples(38),...peakSamples(89,6),...low])
  const trees=Array.from(data.objectCatalog).filter((v,i)=>i%12===6 && v===3)
  assert.equal(trees.length,2,JSON.stringify(data.treeTrace.reports.slice(0,4)))
  assert.ok(data.objectIds[0] && data.objectIds[38] && data.objectIds[0]!==data.objectIds[38])
})
test('experimental peaks reject vertical green panel, planar roof and wire',()=>{
  for(const sample of [
    Array.from({length:89},(_,i)=>[i%6*.35,0,2+Math.floor(i/6)*.28]),
    peakSamples(100).map(([x,y])=>[x,y,5+x]),
    peakSamples(100).map(([x])=>[x,0,7])
  ]){
    const {objectCatalog:b}=peakResult(sample)
    for(let i=6;i<b.length;i+=12)assert.notEqual(b[i],3)
  }
})
test('experimental RGB gate rejects low-green clutter while preserving canopy geometry',()=>{
  const points=peakSamples(37)
  function run(green){
    const data=clusterObjects(Float32Array.from(points.flat()),new Uint8Array(37).fill(2),
      Float32Array.from(points,p=>p[2]),new Uint8Array(37).fill(180),
      Uint8Array.from(points.flatMap((_,i)=>i<green?[25,80,35]:[70,70,70])),true)
    return {tree:data.objectCatalog[6]===3,reports:data.treeTrace.reports.flat()}
  }
  const sign=run(1)
  assert.equal(sign.tree,false)
  assert.ok(sign.reports.some(([,value])=>value==='Green support below 15%'))
  assert.ok(run(21).tree)
  const mixed=run(8)
  const score=parseFloat(mixed.reports.find(([name])=>name==='Without RGB bonus')[1])
  assert.equal(mixed.tree,score>=65)
})

test('production worker clusters once with hybrid crowns, preserving semantic and voxel data',()=>{
  const points=peakSamples(38)
  for(let i=0;i<100;i++)points.push([(i%10)-5,Math.floor(i/10)-5,0])
  const input={positions:Float32Array.from(points.flat()),colors:Uint8Array.from(points.flatMap(p=>p[2]?[25,90,30]:[70,70,70]))}
  const self={calls:0,postMessage:(r,buffers)=>self.result=structuredClone(r,{transfer:buffers})}
  new Function('self',semanticSource().replace('const cluster=(', 'const cluster=(...args)=>{self.calls++;return (').replace(');\n  self.onmessage',')(...args)};\n  self.onmessage'))(self)
  self.onmessage({data:input})
  assert.equal(self.calls,1)
  const data=self.result,raw=classifyCloud(input)
  for(const key of ['classIds','hag','confidence'])assert.deepEqual(data[key],raw[key])
  assert.deepEqual(data.voxels,occupied(input.positions,raw.classIds,raw.hag))
  const expected=clusterObjects(input.positions,raw.classIds,raw.hag,raw.confidence,input.colors,true)
  assert.deepEqual(data.objectCatalog,expected.objectCatalog)
  assert.deepEqual(data.objectIds,expected.objectIds)
  assert.equal(data.objectCatalog[7],1)
  assert.equal(data.treeTrace.comparison,undefined)
  const {ObjectForms}=load('objectForms'),forms=new ObjectForms(()=>true,()=>{})
  assert.equal(forms.enabled,false)
  forms.sync(data,points,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],false,[1])
  forms.selected=1
  assert.equal(Object.fromEntries(forms.diagnostics())['Geometry pass'],'Passed')
})
test('a building-class crown can become a tree without changing raw point classes',()=>{
  const points=peakSamples(48),classes=new Uint8Array(48).fill(2)
  const result=clusterObjects(Float32Array.from(points.flat()),classes,Float32Array.from(points,p=>p[2]),
    new Uint8Array(48).fill(180),Uint8Array.from(points.flatMap(()=>[25,80,35])),true)
  assert.equal(result.objectCatalog[7],1)
  assert.ok(classes.every(c=>c===2))
})
test('matched wall and fence labels only enrich structures and leave 3D forms intact',()=>{
  const {matchMapLabels}=load('objectForms')
  const rows=[{lon:0,lat:0}]
  const catalog=Float32Array.from([[3,1],[4,3],[2,0]].flatMap(([cls,form])=>[0,0,1,3,2,6,cls,form,40,180,0,0]))
  const copy=catalog.slice()
  for(const [value,label] of [['construction--barrier--fence','Fence (AI)'],['construction--structure--building','Building (AI)'],['wall','Wall (AI)']]){
    assert.deepEqual([...matchMapLabels(catalog,rows,[{lon:0,lat:0,value}])],[[3,label]])
  }
  assert.deepEqual(catalog,copy)
})

test('partial poles require an isolated shaft, paired arms and corroboration at high bases',()=>{
  const {matchMapLabels,ObjectForms}=load('objectForms')
  function scan(points){
    return clusterObjects(Float32Array.from(points.flat()),new Uint8Array(points.length).fill(2),
      Float32Array.from(points,p=>p[2]),new Uint8Array(points.length).fill(190),
      new Uint8Array(points.length*3).fill(90),true)
  }
  const shaft=base=>Array.from({length:61},(_,i)=>[i%2?.04:-.04,0,base+i*.1])
  const arm=z=>Array.from({length:17},(_,i)=>[(i-8)*.22,0,z])
  const near=scan([...shaft(2.5),...arm(8)])
  assert.equal(near.objectCatalog[7],4)
  const data=scan([...shaft(7.5),...arm(13)]),b=data.objectCatalog
  assert.equal(b[7],5)
  const forms=new ObjectForms(()=>true,()=>{})
  forms.boxes=b
  forms.trace=data.treeTrace
  forms.selected=1
  assert.match(forms.label(1),/^Structure/)
  assert.match(Object.fromEntries(forms.diagnostics())['Partial pole check'],/Elevated/)
  const label=(lon,value='object--support--utility-pole')=>matchMapLabels(b,[{lon:0,lat:0}],[{lon,lat:0,value}]).get(1)
  assert.equal(label(0),'Probable Utility Pole (AI)')
  assert.equal(label(.000025),undefined)
  assert.equal(label(0,'wall'),undefined)
  assert.equal(label(0,'object--support--pole'),undefined)
  forms.boxes=near.objectCatalog
  assert.match(forms.label(1),/^Probable Utility Pole/)
  for(const points of [shaft(7.5),arm(13),Array.from({length:13},(_,i)=>arm(7+i*.5)).flat(),
    Array.from({length:12},(_,i)=>arm(9).map(([x,,z])=>[x,i*.25,z])).flat(),
    [...shaft(7.5).filter(p=>p[2]<9 || p[2]>12),...arm(13)]]){
    const boxes=scan(points).objectCatalog
    for(let i=7;i<boxes.length;i+=12)assert.ok(![2,4,5].includes(boxes[i]))
  }
})

test('Mapillary vegetation uses projected member points, polygon holes and a union across detections',()=>{
  const {ObjectForms,vegetationOverlap}=load('objectForms')
  const image={width:1000,height:1000,rotation:[Math.PI/2,0,0],cameraType:'perspective',
    cameraParameters:[1],computedLngLat:{lat:0,lng:0},computedAltitude:10}
  const points=[-2,0,2,7,-1].map(x=>({rawLon:x/111320,rawLat:10/111320,alt:10,lat:1,lon:1}))
  const square=r=>[[.5-r,.5-r],[.5+r,.5-r],[.5+r,.5+r],[.5-r,.5+r]]
  const mask=[square(.3),square(.05)]
  const frame={image,items:[],vegetation:[mask,mask]}
  const forms=new ObjectForms(()=>true,()=>{})
  forms.rows=points
  forms.rowIds=Uint16Array.of(1,1,1,1,2)
  forms.boxes=Float32Array.from([0,0,0,2,2,6,3,1,4,180,0,0])
  forms.selected=1
  const read=()=>Object.fromEntries(forms.diagnostics())['Mapillary vegetation']
  const label=forms.label(1)
  forms.setDetections(frame)
  assert.equal(read(),'67% · 2/3')
  assert.equal(vegetationOverlap(frame,[points[3]]),'No projected points')
  forms.setDetections({...frame,vegetation:[[square(.01)]]})
  assert.equal(read(),'33% · 1/3')
  forms.setDetections({...frame,vegetation:[]})
  assert.equal(read(),'No vegetation polygons')
  forms.setDetections(undefined)
  assert.equal(read(),'Detections unavailable')
  assert.equal(forms.label(1),label)
})
test('tree-only catalog omits street structures while retaining canopy membership',()=>{
 const points=peakSamples(48)
 for(let i=0;i<90;i++)points.push([12+(i%3)*.05,0,i*.1])
 const args=[Float32Array.from(points.flat()),Uint8Array.from(points.map((_,i)=>i<48?3:4)),
   Float32Array.from(points.map(p=>p[2])),new Uint8Array(points.length).fill(220),
   Uint8Array.from(points.flatMap((_,i)=>i<48?[25,90,30]:[80,80,80])),true]
 const mixed=clusterObjects(...args),trees=clusterObjects(...args,true)
 assert.ok(mixed.objectIds.slice(48).some(Boolean))
 assert.ok(trees.objectIds.slice(0,48).some(Boolean))
 assert.equal(trees.objectIds.slice(48).some(Boolean),false)
 assert.equal(trees.objectCatalog.length,12)
 assert.equal(trees.objectCatalog[6],3)
})
test('tree visibility changes the shared cloud multiplier and retains selection',()=>{
 const {ObjectForms}=load('objectForms')
 let available=true,updates=0
 const forms=new ObjectForms(()=>available,()=>updates++)
 assert.equal(forms.cloudFactor,1)
 forms.toggle()
 forms.selected=7
 assert.equal(forms.cloudFactor,.15)
 forms.setCloudMode('hide')
 assert.equal(forms.cloudFactor,0)
 assert.equal(forms.selected,7)
 available=false
 assert.equal(forms.cloudFactor,1)
 available=true
 forms.setCloudMode('full')
 assert.equal(forms.cloudFactor,1)
 forms.setCloudMode('dim')
 assert.equal(updates,4)
 forms.toggle()
 assert.equal(forms.cloudFactor,1)
})
test('photo cloud follows crown visibility and restores contrast without changing photo settings',()=>{
 const {ObjectForms}=load('objectForms'),forms=new ObjectForms(()=>true,()=>{})
 const {gl,f,calls}=fixture(),pass=createEnhancedPass(undefined,undefined,undefined,undefined,undefined,undefined,forms)
 gl.getUniformLocation=(_,name)=>name
 forms.enabled=true
 forms.boxes=new Float32Array(12)
 f.display.photoContrast=true
 f.display.photoDim=40
 const opacity=()=>calls('uniform1f').filter(a=>a[1]==='opacity').at(-1)[2]
 forms.setCloudMode('full')
 assert.ok(pass.render(gl,f))
 const full=opacity()
 forms.setCloudMode('dim')
 assert.ok(pass.render(gl,f))
 assert.ok(Math.abs(opacity()-full*.15)<1e-6)
 const draws=calls('drawArrays').length
 forms.setCloudMode('hide')
 assert.ok(pass.render(gl,f))
 assert.equal(calls('drawArrays').length,draws)
 forms.enabled=false
 assert.ok(pass.render(gl,f))
 assert.equal(opacity(),full)
 assert.equal(f.display.photoDim,40)
 assert.equal(calls('drawArrays').length,draws+2)
})
