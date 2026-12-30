const test=require('node:test'),assert=require('node:assert/strict')
const ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript')
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/runtime/widget.tsx'),'utf8')
const tree=ts.createSourceFile('widget.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
const methods=tree.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='Widget').members
const names=['enableLiveFocus','rendererHealth','gpuSupported','changeCloudDisplay','applyCloudAppearance','selectCloudRenderer','changeCloudGpu']
const body=names.map(name=>methods.find(n=>n.name?.getText(tree)===name).getText(tree)).join('\n')
const Host=new Function(ts.transpile('class Host{'+body+'}',{target:7})+';return Host')()
function fixture(){
 const h=new Host(),view={type:'3d',map:{ground:{layers:[]}}}
 const layer={visible:false,elevationInfo:{mode:'relative-to-ground'}}
 h.state={cloudDisplay:{target:'photo',enhancedMode:0,size:1,opacity:100},jimuMapView:{view},cloudAuto:true}
 h._pointCloudMapLayer={view,layer,trialPoints:()=>[]}
 h._pointCloudAcquisition={result:{}}
 h.cloudTiming={points:10}
 h.gpuExpressionSupported=()=>true
 h.setState=(patch,done)=>{h.state={...h.state,...(typeof patch==='function'?patch(h.state):patch)};done?.()}
 h.redrawPhoto=()=>{}
 h.startGpu=()=>{assert.equal(layer.visible,true);h.starts=(h.starts||0)+1}
 return h
}
test('one click exposes the hidden photo-only layer before GPU launch',()=>{
 const h=fixture()
 h.enableLiveFocus()
 assert.equal(h.state.cloudDisplay.target,'both')
 assert.equal(h.state.cloudDisplay.enhancedMode,1)
 assert.ok(h.state.cloudDisplay.liveFocus && h.state.cloudGpu)
 assert.equal(h.starts,1)
})
test('preserve the active enhanced palette, 3D target and existing automatic GPU',()=>{
 const h=fixture()
 h.state.cloudGpu=true
 Object.assign(h.state.cloudDisplay,{target:'scene',enhancedMode:4})
 h.enableLiveFocus()
 assert.ok(h.state.cloudAuto && h.state.cloudDisplay.liveFocus)
 assert.equal(h.state.cloudDisplay.target,'scene')
 assert.equal(h.state.cloudDisplay.enhancedMode,4)
 assert.equal(h.starts,undefined)
})
test('terrain, a hidden layer with incompatible filters and active tools keep the original settings',()=>{
 for(const [setup,message] of [
   [h=>h.state.jimuMapView.view.map.ground.layers.push({}),/elevation layers/],
   [h=>h.gpuExpressionSupported=()=>false,/filter/],
   [h=>h.state.isMeasureMode=true,/analysis tool/]
 ]){
  const h=fixture();setup(h)
  assert.match(h.rendererHealth().liveBlocker,message)
  const original=h.state
  h.enableLiveFocus()
  assert.equal(h.state,original);assert.equal(h.starts,undefined)
 }
})
