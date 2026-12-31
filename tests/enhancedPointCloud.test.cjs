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
test('inline source has no imports and transfers all four outputs',()=>{
  const self={postMessage:(data,buffers)=>{
    assert.equal(data.classIds[0],1)
    assert.deepEqual(buffers,[data.classIds.buffer,data.hag.buffer,data.confidence.buffer,data.voxels.buffer])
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
      if(workers===1)this.onmessage({data:{...classifyCloud(data),confidence:new Uint8Array([27,213])}})
    }
  }
  const c=new SemanticController(()=>[],()=>10)
  const sample=rows.map((p,i)=>({...p,lon:0,lat:0,alt:10+2*i}))
  try{
    const values=await Promise.all([undefined,new Uint32Array([1,0])].map(indices=>
      new Promise(resolve=>c.subscribe(sample,indices,result=>resolve([...result.hag,...result.confidence])))))
    assert.deepEqual(values,[[0,2,27,213],[2,0,213,27]])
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
  const footprints=[]
  const view={map:{add:l=>layers.add(l),remove:l=>layers.delete(l),allLayers:{toArray:()=>footprints}}}
  const owner=new ObstacleAnalysis(async()=>[Layer,Graphic,Graphic,{}],()=>{})
  const settle=async()=>{
    await new Promise(r=>setImmediate(r))
    while(frames.size){const [key,run]=frames.entries().next().value;frames.delete(key);run()}
    await new Promise(r=>setImmediate(r))
  }
  try{
    const input={view,shed:{viewsheds:{getItemAt:()=>({observer:{longitude:0,latitude:0,z:1.5}})}},
      rows:[{lon:0,lat:0}],floor:0,offset:0,east:0,north:0,ground:()=>0,
      classifier:{subscribe:(_,idx,receive)=>{receive({voxels:new Int32Array([2,0,1,3])});return ()=>{}}}}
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
    assert(opacity.includes(.12)&&opacity.includes(.32)&&Math.min(...opacity)<.05)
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
    owner.enabled=false
    for(const radius of [50,80,120,80]){
      owner.sync({...input,radius});await settle()
      assert.equal(owner.visiblePercent,100)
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
    const overlay=()=>[...layers][1].items.find(g=>g.geometry.type==='polygon')
    assert.equal(overlay().symbol.color[0],251)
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
    assert.equal(overlay().symbol.color[0],126)
    assert(overlay().geometry.rings.every(ring=>ring.every(p=>Math.abs(p[1]*111320)>1)))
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
