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
test('inline source has no imports and transfers all three outputs',()=>{
  const self={postMessage:(data,buffers)=>{
    assert.equal(data.classIds[0],1)
    assert.deepEqual(buffers,[data.classIds.buffer,data.hag.buffer,data.confidence.buffer])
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
