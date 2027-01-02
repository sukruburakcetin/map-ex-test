const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');
const src=fs.readFileSync(path.join(__dirname,'../src/runtime/widget.tsx'),'utf8'),sf=ts.createSourceFile('widget.tsx',src,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),widget=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='Widget');
const constantsModule={exports:{}};new Function('module','exports',ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src/utils/constants.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(constantsModule,constantsModule.exports);
const policyModule={exports:{}};new Function('require','module','exports',ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src/features/detections/detectionExploration.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(()=>constantsModule.exports,policyModule,policyModule.exports);const policy=policyModule.exports;
const methods=['objectDetections','syncVegetationRequest','rememberObjectDetections','objectDetectionFrame','syncObjectDetections','loadDetections','clearDetectionOverlays','toggleAiTags','getDetectionValueFromTagId'].map(name=>widget.members.find(n=>n.name?.getText(sf)===name).getText(sf)).join('\n');
function fixture(cameraType='spherical'){
 const created=[];class Geometry{constructor(polygon){this.polygon=polygon}getPoleOfInaccessibility2d(){return[.4,.5]}}
 class Tag{constructor(id,geometry,options){Object.assign(this,{id,geometry,...options})}}
 class Labels{constructor(viewer,container,labels,visible){Object.assign(this,{viewer,container,labels,visible,disposed:false});created.push(this)}dispose(){this.disposed=true}setVisible(value){this.visible=value}setActive(ids){this.ids=ids}}
 const fetch=async()=>({ok:true,json:async()=>({data:[{id:'pole',value:'object--utility-pole',geometry:'fixture'}]})});
 const graph={};
 new Function('exports','fetch',ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src/services/mapillary/graphJson.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(graph,fetch);
 const Runtime=new Function('detectionThumbnailBounds','GRAPH_API','graphRequest','DETECTION_HIDDEN_RAW','DETECTION_HIDDEN_CATEGORIES','decodeAndNormalizeGeometry','PolygonGeometry','OutlineTag','getDetectionColor','PanoramaDetectionLabels','detectionGroup','showDetection',ts.transpileModule('class Runtime{'+methods+'};return Runtime;',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText)(()=>({x:.3,y:.4,width:.2,height:.2}),{BASE:'https://fixture.invalid'},graph.graphRequest,[],[],()=>[[.3,.4],[.5,.4],[.5,.6]],Geometry,Tag,()=>0xff00,Labels,policy.detectionGroup,policy.showDetection);
 const w=new Runtime(),component={removeAll(){},add(){}};Object.assign(w,{cancelDetectionNoteLocation(){},state:{detectionExplorer:{...policy.defaultDetectionExplorer},imageId:'A',detectionsActive:true,trafficSignsActive:false,objectsActive:true,showAiTags:true},_detectionSignCodes:new Set(),_detectionObjectCodes:new Set(['object--utility-pole']),_mapFeatureFilterCodes:new Map(),viewerContainer:{current:{}},_detectionLoadRequest:0,detectionTagMap:new Map(),mapillaryViewer:{getImage:async()=>({id:'A',cameraType}),getComponent:()=>component},runSequenceBackground:fn=>fn(new AbortController().signal),setupDetectionHover(){},log(){},setState(update,callback){Object.assign(this.state,typeof update==='function'?update(this.state):update);callback?.()}});return{w,created};
}
test('spherical detections create projected labels and honor off/on plus overlay cleanup',async()=>{const {w,created}=fixture();await w.loadDetections('A');assert.equal(created.length,1);assert.equal(created[0].labels[0].text,'Object Utility pole');assert.deepEqual(created[0].labels[0].point,[.4,.5]);w.toggleAiTags();assert.equal(created[0].visible,false);w.toggleAiTags();assert.equal(created[0].visible,true);w.clearDetectionOverlays();assert.equal(created[0].disposed,true);assert.equal(w._panoramaDetectionLabels,null)});
test('ordinary photos keep SDK-only labels without a duplicate text layer',async()=>{const {w,created}=fixture('perspective');await w.loadDetections('A');assert.equal(created.length,0)});
test('replacement disposes prior text and a stale image response creates no text',async()=>{const {w,created}=fixture();await w.loadDetections('A');await w.loadDetections('A');assert.equal(created[0].disposed,true);assert.equal(created.length,2);w.mapillaryViewer.getImage=async()=>({id:'B',cameraType:'spherical'});await w.loadDetections('A');assert.equal(created.length,2);w.clearDetectionOverlays()});

test('category and label changes reuse loaded data without requesting detections again',async()=>{const {w,created}=fixture();let requests=0;w.runSequenceBackground=fn=>{requests++;return fn(new AbortController().signal)};await w.loadDetections('A');w.state.detectionExplorer={...policy.defaultDetectionExplorer,mode:'explore',groups:[]};await w.loadDetections('A');assert.equal(w.state.detectionSummary.shown,0);assert.equal(w.state.detectionSummary.total,1);w.state.detectionExplorer={...policy.defaultDetectionExplorer,labelMode:'all'};await w.loadDetections('A');assert.equal(w.state.detectionSummary.shown,1);assert.equal(requests,1);w.clearDetectionOverlays()});
test('standard restores image objects even when only signs are enabled and sprite codes do not match',async()=>{const {w,created}=fixture();w.state.trafficSignsActive=true;w.state.objectsActive=false;w._detectionObjectCodes.clear();w._mapFeatureFilterCodes.set('signs','regulatory--yield--g1');const values=['object--support--utility-pole','object--street-light','object--fire-hydrant','object--sign--advertisement','regulatory--stop--g1','object--support--utility-pole','object--street-light','object--fire-hydrant','object--sign--advertisement','object--support--pole'];w.runSequenceBackground=async()=>({data:values.map((value,index)=>({id:String(index),value,geometry:'fixture'}))});await w.loadDetections('A');assert.equal(w.state.detectionSummary.total,10);assert.equal(w.state.detectionSummary.shown,10);assert.equal(created[0].labels.length,10);assert.equal(created[0].visible,true);w.clearDetectionOverlays()});

test('cached detections survive hidden tags and overlay cleanup only for the matching photo and viewer',async()=>{
  const {w}=fixture()
  let frame,requests=0
  w.objectForms={active:true,setDetections:value=>{frame=value}}
  w.state.showAiTags=false
  w.state.detectionExplorer={...policy.defaultDetectionExplorer,mode:'explore',groups:[]}
  w.runSequenceBackground=fn=>{requests++;return fn(new AbortController().signal)}
  await w.loadDetections('A')
  assert.equal(w.state.detectionSummary.shown,0)
  w.state.detectionsActive=false
  w.clearDetectionOverlays()
  w.syncObjectDetections()
  assert.equal(frame.items[0].value,'object--utility-pole')
  w.state.imageId='B'
  w.syncObjectDetections()
  assert.equal(frame,undefined)
  w.state.imageId='A'
  w.syncObjectDetections()
  assert.equal(frame.items.length,1)
  w.mapillaryViewer={...w.mapillaryViewer}
  w.syncObjectDetections()
  assert.equal(frame,undefined)
  assert.equal(requests,1)
})
test('alternate capture polygons use only the current viewer pose, including after a delayed image change',async()=>{
  const {w}=fixture()
  let frame,resolve
  w.objectForms={active:true,setDetections:value=>{frame=value}}
  w.state.detectionsActive=false
  w.mapillaryViewer.getImage=()=>new Promise(done=>{resolve=done})
  w.rememberObjectDetections('A',w.mapillaryViewer,[{geometry:'fixture',value:'warning--railroad-crossing--g1'}])
  w.state.imageId='B'
  w.syncObjectDetections()
  resolve({id:'A'})
  await new Promise(setImmediate)
  assert.equal(frame,undefined)
  w.state.imageId='A'
  w.syncObjectDetections()
  resolve({id:'A'})
  await new Promise(setImmediate)
  assert.equal(frame.items[0].value,'warning--railroad-crossing--g1')
})
test('selected object loads hidden detections once and ignores stale frames',async()=>{
 const {w,created}=fixture(),calls=[]
 w.state.detectionsActive=false
 w.accessToken='fixture';w.forceUpdate=()=>{}
 w.objectForms={active:true,selected:1,setDetections(f){this.frame=f}}
 w.fetchMapillaryJson=url=>new Promise(resolve=>calls.push({url,resolve}))
 w.syncObjectDetections();w.syncObjectDetections()
 assert.equal(calls.length,1)
 w.state.imageId='B';w.mapillaryViewer.getImage=async()=>({id:'B'})
 w.syncObjectDetections()
 assert.equal(calls.length,2)
 calls[0].resolve({data:[]});calls[1].resolve({data:[]})
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(w.objectDetections.has('A'),false)
 assert.equal(w.objectForms.frame.image.id,'B')
 assert.equal(created.length,0)
 w.syncObjectDetections();assert.equal(calls.length,2)
})
test('failed vegetation lookup leaves the local classification visible and retries on reselect',async()=>{
 const {w}=fixture()
 w.state.detectionsActive=false
 w.objectFormsRevision=0
 w.accessToken='fixture';w.forceUpdate=()=>{}
 w.objectForms={active:true,selected:1,setDetections(){}}
 let calls=0
 w.fetchMapillaryJson=async()=>{calls++;throw Error('offline')}
 w.syncObjectDetections()
 await new Promise(resolve=>setImmediate(resolve))
 assert.match(w.objectForms.vegetationStatus,/failed/)
 assert.ok(w.objectFormsRevision>0)
 w.syncObjectDetections();assert.equal(calls,1)
 w.objectForms.selected=0;w.syncObjectDetections()
 w.objectForms.selected=1;w.syncObjectDetections()
 assert.equal(calls,2)
})

test('vegetation check reads later pages with an encoded cursor on the original graph host',async()=>{
 const {w}=fixture(),urls=[]
 w.state.detectionsActive=false
 w.accessToken='fixture';w.forceUpdate=()=>{}
 w.objectForms={active:true,selected:1,setDetections(f){this.frame=f}}
 w.fetchMapillaryJson=async url=>{
  urls.push(url)
  return urls.length===1?{data:[{value:'sky'}],paging:{next:'https://elsewhere.invalid/?after=a%26b'}}:
    {data:[{value:'nature--vegetation'}]}
 }
 w.rememberObjectDetections("A",w.mapillaryViewer,[{value:"sky"}],{id:"A"},true)
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(urls.length,2)
 assert.equal(new URL(urls[1]).host,'fixture.invalid')
 assert.equal(new URL(urls[1]).searchParams.get('after'),'a&b')
 assert.equal(w.objectForms.frame.vegetationCount,1)
 assert.equal(w.objectForms.frame.detectionCount,2)
})
