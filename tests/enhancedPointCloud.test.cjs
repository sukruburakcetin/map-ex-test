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
  const {gl,f,calls,viewport,counts}=fixture(),pass=createEnhancedPass({subscribe:(_,__,done)=>{done({classIds:new Uint8Array(2),hag:new Float32Array(2)});return ()=>{}}})
  let bytes=0;gl.getBufferParameter=()=>[8,2,8][bytes++]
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
  assert.equal(calls('bufferData').length,3)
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
test('inline source has no imports and transfers both outputs',()=>{
  const self={postMessage:(data,buffers)=>{
    assert.equal(data.classIds[0],1)
    assert.deepEqual(buffers,[data.classIds.buffer,data.hag.buffer])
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
      if(workers===1)this.onmessage({data:classifyCloud(data)})
    }
  }
  const c=new SemanticController(()=>[],()=>10)
  const sample=rows.map((p,i)=>({...p,lon:0,lat:0,alt:10+2*i}))
  try{
    const values=await Promise.all([undefined,new Uint32Array([1,0])].map(indices=>
      new Promise(resolve=>c.subscribe(sample,indices,result=>resolve([...result.hag])))))
    assert.deepEqual(values,[[0,2],[2,0]])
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
