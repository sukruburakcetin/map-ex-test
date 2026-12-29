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
test('GPU ordering preserves dark RGB, missing labels and semantic data',()=>{
  assert.deepEqual([...pointSamples(rows,new Uint32Array([1,0]))],[0xff0009,10,1,0,0x10101,5,0,0])
})
function fixture(){
  const log=[], viewport=[2,3,50,30]
  const values={VIEWPORT:viewport,COLOR_WRITEMASK:[true,true,true,true],DEPTH_RANGE:[0,1],
    CURRENT_PROGRAM:'sdk',VERTEX_ARRAY_BINDING:'host',DRAW_FRAMEBUFFER_BINDING:'scene',DEPTH_FUNC:'LEQUAL'}
  const gl=new Proxy({
    TEXTURE0:100,isContextLost:()=>false,createVertexArray:()=>({}),getParameter:k=>values[k],
    getShaderParameter:()=>true,getProgramParameter:()=>true,isEnabled:()=>false,
    checkFramebufferStatus:()=>'FRAMEBUFFER_COMPLETE',getBufferParameter:()=>32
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
  const {gl,f,calls,viewport,counts}=fixture(),pass=createEnhancedPass()
  assert.ok(pass.render(gl,f))
  assert.deepEqual(calls('depthMask').slice(0,2),[['depthMask',true],['depthMask',false]])
  assert.equal(calls('bindFramebuffer').at(-1)[2],'scene')
  assert.equal(calls('useProgram').at(-1)[1],'sdk')
  assert.equal(calls('bindVertexArray').at(-1)[1],'host')
  f.display.enhancedMode=3
  f.metrics={}
  assert.ok(pass.render(gl,f))
  assert.equal(calls('depthMask').at(-2)[1],true)
  assert.deepEqual(counts(),[2,1])
  assert.equal(calls('texImage2D').length,2)
  viewport[2]++
  assert.ok(pass.render(gl,f))
  assert.equal(calls('texImage2D').length,4)
  assert.equal(calls('bufferData').length,1)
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
