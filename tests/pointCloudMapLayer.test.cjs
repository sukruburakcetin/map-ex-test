const { englishFunction, bindEnglish, feedbackTrace } = require('./helpers/englishFixture.cjs');
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),test=require('node:test'),ts=require(process.env.MAPILLARY_TYPESCRIPT || 'typescript'),root=path.resolve(__dirname,'..');
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/pointCloudMapLayer.baseline.json'),'utf8'));
const compile=s=>ts.transpileModule(s,{fileName:'fixture.tsx',compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,jsxFactory:'jsx'}}).outputText;
const policy={exports:{}};englishFunction('module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/pointCloudMapPolicy.ts','utf8')))(policy,policy.exports);
const m={exports:{}};englishFunction('require','module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudMapLayer.ts','utf8')))(id=>{assert.equal(id,'./pointCloudMapPolicy');return policy.exports},m,m.exports);const {PointCloudMapLayer}=m.exports;
function methods(folder,names){const source=ts.createSourceFile('widget.tsx',folder==='baseline'?fixture.source:fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),widget=source.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='Widget');return names.map(name=>widget.members.find(n=>n.name?.getText(source)===name).getText(source)).join('\n')}
function util(file,names,prefix=''){const source=ts.createSourceFile(file,fs.readFileSync(root+'/src/utils/'+file,'utf8'),ts.ScriptTarget.Latest,true);const code=names.map(name=>source.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name.text===name).getText(source).replace(/^export /,''));return englishFunction(compile(prefix+code.join('\n')+';return {'+names.join(',')+'};'))()}
const funcs=util('pointCloudUtils.ts',['diffPointCloudFeatures','pointCloudCandidates','summarizePointCloud'],'const corridorIndexes = new WeakMap();\n');const geo=util('geoUtils.ts',['distanceMeters']);
const geometry={exports:{}};englishFunction('require','module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/pointCloudGeometry.ts','utf8')))(id=>id.endsWith('/geoUtils')?geo:funcs,geometry,geometry.exports);
const lifecycle={exports:{}};englishFunction('module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudLifecycle.ts','utf8')))(lifecycle,lifecycle.exports);
const toast={exports:{}};englishFunction('module','exports',compile(fs.readFileSync(root+'/src/features/notifications/ToastNotifications.ts','utf8')))(toast,toast.exports);
const classes={};for(const kind of ['baseline','working'])classes[kind]=englishFunction('PointCloudMapLayer','diffPointCloudFeatures','pointCloudCandidates','summarizePointCloud','distanceMeters','POINT_CLOUD_CONFIG','setTimeout','geometry','policy','PointCloudLifecycle','ToastNotifications',compile('const {preparePointCloudMapGeometry,pointCloudCorridorBasis}=geometry; const {pointCloudMapRenderer}=policy; class Harness {'+methods(kind,kind==='working'?['_toastNotifications','_pointCloudLifecycle','ensurePointCloudMapLayerOwner','renderPointCloudMapLayer','pointCloudObjectIds','clearPointCloud']:['renderPointCloudMapLayer','pointCloudObjectIds','clearPointCloud'])+'};return Harness;'));
const copy=x=>structuredClone(x),tick=()=>new Promise(r=>setImmediate(r));async function until(f){for(let i=0;i<50;i++){if(f())return;await tick()}throw Error('Timed out')}
function setup(kind,{count=12,manual=false,points, state={}}={}){
 const trace=[],layers=[],calls=[],views=[];let h;
 class Layer{constructor(properties){Object.assign(this,properties);this.destroyed=false;this.data=new Map();this.next=1000;this.number=layers.length;layers.push(this);trace.push(['create',copy(properties)])}destroy(){this.destroyed=true;trace.push(['destroy',this.number])}applyEdits(edits){trace.push(['edits',this.number,copy(edits)]);let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});const call={edits,layer:this,resolve,reject,finish:(custom)=>{const results={};for(const [kind,features]of Object.entries(edits)){const confirmations=[];for(let i=0;i<features.length;i++){const f=features[i],confirmation=custom?custom(f,i,kind):{objectId:kind==='addFeatures'?++this.next:f.attributes.ObjectID};confirmations.push(confirmation);if(confirmation&&!confirmation.error&&Number.isFinite(confirmation.objectId)){if(kind==='deleteFeatures')this.data.delete(f.attributes.ObjectID);else this.data.set(confirmation.objectId,{...copy(f),attributes:{...copy(f.attributes),ObjectID:confirmation.objectId}})}}results[kind==='deleteFeatures'?'deleteFeatureResults':kind==='updateFeatures'?'updateFeatureResults':'addFeatureResults']=confirmations}resolve(results)}};calls.push(call);if(!manual)call.finish();return promise}}
 const Harness=classes[kind](PointCloudMapLayer,funcs.diffPointCloudFeatures,funcs.pointCloudCandidates,funcs.summarizePointCloud,geo.distanceMeters,{GROUND_MODE_HEIGHT_M:1.5},(fn,ms)=>{trace.push(['yield',ms]);queueMicrotask(fn);return 1},geometry.exports,policy.exports,lifecycle.exports.PointCloudLifecycle,toast.exports.ToastNotifications);
 function view(){const v={type:'3d',destroyed:false,map:{add(layer){trace.push(['add',views.indexOf(v),layer.number])},remove(layer){trace.push(['remove',views.indexOf(v),layer.number])}}};views.push(v);return v}
 const w=bindEnglish(new Harness());w.highlightPointCloudMapSelection=id=>assert.equal(id,null);const pts=points||Array.from({length:count},(_,i)=>({lon:i/100000,lat:i/200000,rawLon:i/100000+.001,rawLat:i/200000+.001,alt:i/10,r:i%2?.5:80,g:i%2?.25:90,b:i%2?1:100}));
 w.state={jimuMapView:{view:view()},pointCloudLength:0,pointCloudWidth:0,pointCloudActualLength:300,pointCloudColorMode:'rgb',isLassoMode:false,lassoPolygon:[],lassoSelectedObjectIds:[],...state};w._cameraLon=0;w._cameraLat=0;w._nudgeX=0;w._nudgeY=0;w._nudgeZ=0;w._baseAlt=0;w._groundMode=false;w.bearing=30;w.getStreetBearing=()=>w.bearing;w.ArcGISModules={FeatureLayer:Layer};
 w._pointCloudAcquisition={result:null,stopMode(){},cancel(){},releaseResult(){this.result=null}};
 Object.defineProperty(w,'_currentPointCloudResult',{get(){return this._pointCloudAcquisition.result},set(value){this._pointCloudAcquisition.result=value}});
 w._currentPointCloudResult={id:'A',points:pts,computedImageLocation:{lon:.001,lat:.001},clusterCount:2,totalPoints:pts.length};
 w._pointCloudLayer=null;w._pointCloudLayerView=null;w._pointCloudLayerResult=null;w._pointCloudRenderRequest=0;w._pointCloudMapUpdating=false;w._pointCloudEditTask=Promise.resolve();w._pointCloudFeatures=new Map();w._pointCloudIndexByOriginal=new Map();w._pointCloudViewerObjectIds=[];w._pointCloudMapLayer=null;
 w.setState=(p,callback)=>{Object.assign(w.state,p);callback?.();trace.push(['state',copy(p)])};w.updatePointCloudDisplay=()=>trace.push(['adaptive']);w.drawConcentricRings=n=>trace.push(['rings',n]);w.calculateLassoSelection=()=>trace.push(['lasso']);w.highlightLassoInArcGIS=()=>trace.push(['highlightLasso']);w.showToast=(...args)=>trace.push(['toast',...args]);w._pointCloudRequest=0;w._pointCloudAdaptiveDisplay={dispose:()=>trace.push(['disposeAdaptive'])};w.removeViewerPointCloudRenderer=()=>trace.push(['detachViewer']);
 // Test-only bridge for the original ring fixture: keep its teardown assertions
 // while the current runtime delegates to the independently tested ring owner.
 w._rings={layer:null,map:views[0].map,clear(){const layer=this.layer;this.layer=null;if(layer){this.map.remove(layer);layer.destroy()}}};
 Object.defineProperty(w,'_gridLayer',{get(){return this._rings.layer},set(layer){this._rings.layer=layer}});
 h={kind,w,trace,layers,calls,views,view,render:silent=>w.renderPointCloudMapLayer(silent),pending:()=>kind==='working'?w._pointCloudMapLayer?.pending:w._pointCloudEditTask,busy:()=>kind==='working'?!!w._pointCloudMapLayer?.updating:w._pointCloudMapUpdating,layer:()=>kind==='working'?w._pointCloudMapLayer?.layer:w._pointCloudLayer,invalidate:()=>{if(kind==='working')w._pointCloudMapLayer?.invalidate();else ++w._pointCloudRenderRequest},clear:()=>{if(kind==='working')w._pointCloudMapLayer?.clear();else{++w._pointCloudRenderRequest;if(w._pointCloudLayer){w._pointCloudLayerView?.map?.remove(w._pointCloudLayer);w._pointCloudLayer.destroy();w._pointCloudLayer=null}w._pointCloudFeatures.clear();w._pointCloudIndexByOriginal.clear();w._pointCloudViewerObjectIds=[];w._pointCloudMapUpdating=false;w._pointCloudLayerResult=null;w._pointCloudLayerView=null}}};return h;
}
async function compare(run,options){const before=setup('baseline',options),after=setup('working',options);await run(before);await run(after);
 for(const [event,props] of before.trace)if(event==='create')props.popupEnabled=false;
 assert.deepEqual(after.trace,before.trace);assert.deepEqual(after.layers.map(l=>[...l.data]),before.layers.map(l=>[...l.data]));assert.equal(after.busy(),before.busy());return{before,after}}
test('initial geometry, layer schema with cloud popups disabled, renderer, operation order and assigned ObjectIDs match baseline',async()=>{await compare(async h=>{h.render();assert(h.busy());assert.deepEqual(h.w.pointCloudObjectIds([0,1,2]),[]);await h.pending();assert(!h.busy());assert.deepEqual(h.w.pointCloudObjectIds([0,1,2]),[1001,1002,1003]);assert.equal(h.layer().source.length,0)})});
test('crop/calibration/color changes reuse layer and preserve delete/update/add order and stable IDs',async()=>{await compare(async h=>{h.render(true);await h.pending();h.w.state.pointCloudLength=5;h.w.state.pointCloudWidth=3;h.w._nudgeX=.4;h.w._nudgeY=-.3;h.w._nudgeZ=1.2;h.w.state.pointCloudColorMode='elevation';h.w.state.lassoSelectedObjectIds=[1001];h.render();await h.pending();assert.equal(h.layers.length,1);h.w.state.pointCloudLength=0;h.w.state.pointCloudWidth=0;h.render(true);await h.pending();const kinds=h.calls.map(c=>Object.keys(c.edits)[0]);assert(kinds.includes('deleteFeatures'));assert(kinds.includes('updateFeatures'));assert(kinds.lastIndexOf('addFeatures')>kinds.indexOf('deleteFeatures'))})});
test('empty and ground-mode layers retain expressions, summaries, no-edit settle and lasso ordering',async()=>{await compare(async h=>{h.w._groundMode=true;h.w.state.isLassoMode=true;h.w.state.lassoPolygon=[[0,0],[1,0],[1,1]];h.render();await h.pending();assert.equal(h.calls.length,0);assert.equal(h.layer().definitionExpression,'relativeHeight < 1.5');assert(h.trace.find(x=>x[0]==='lasso'))},{count:0})});
test('12,001 features keep 5,000 edit chunks and one zero-delay yield per chunk',async()=>{await compare(async h=>{h.render(true);await h.pending();assert.deepEqual(h.calls.map(c=>Object.values(c.edits)[0].length),[5000,5000,2001]);assert.equal(h.trace.filter(x=>x[0]==='yield').length,3)},{count:12001})});
test('queued same-view supersession reconciles in-flight confirmations before the latest diff',async()=>{await compare(async h=>{h.render();await until(()=>h.calls.length===1);h.w._nudgeZ=2;h.render();h.calls[0].finish();await until(()=>h.calls.length===2);assert.deepEqual(h.w.pointCloudObjectIds([0,1]),[1001,1002]);assert.equal(Object.keys(h.calls[1].edits)[0],'updateFeatures');h.calls[1].finish();await h.pending();assert.equal(h.trace.filter(x=>x[0]==='toast').length,1)},{manual:true})});
test('superseded jobs which have not started do no SDK edits',async()=>{await compare(async h=>{h.render();h.w._nudgeZ=2;h.render(true);await h.pending();assert.equal(h.calls.length,1);assert.equal(h.calls[0].edits.addFeatures[0].attributes.relativeHeight,2);assert.equal(h.trace.filter(x=>x[0]==='toast').length,0)})});
test('view transfer drops stale confirmations while keeping the cross-layer queue barrier',async()=>{await compare(async h=>{h.render();await until(()=>h.calls.length===1);h.invalidate();h.w.state.jimuMapView={view:h.view()};h.render(true);assert.equal(h.calls.length,1);h.calls[0].finish();await until(()=>h.calls.length===2);h.calls[1].finish();await h.pending();assert.equal(h.layers[0].destroyed,true);assert.equal(h.layers.length,2);assert.deepEqual(h.w.pointCloudObjectIds([0,1]),[1001,1002]);assert.equal(h.trace.filter(x=>x[0]==='toast').length,0)},{manual:true})});
test('clear rejects late SDK results and empties confirmed ID maps without dropping pending work',async()=>{await compare(async h=>{h.render();await until(()=>h.calls.length===1);const barrier=h.pending();h.clear();assert.equal(h.layer(),null);assert.deepEqual(h.w.pointCloudObjectIds([0,1]),[]);assert.equal(h.pending(),barrier);h.calls[0].finish();await barrier;assert.equal(h.trace.filter(x=>x[0]==='toast').length,0);assert(!h.busy())},{manual:true})});
test('partial confirmations retain successful assigned IDs and retry only missing features',async()=>{await compare(async h=>{h.render();await until(()=>h.calls.length===1);h.calls[0].finish((f,i)=>i===1?{error:{message:'bad'}}:{objectId:2000+i});await h.pending();assert.equal(h.w.state.pointCloudIncomplete,true);assert.deepEqual(h.w.pointCloudObjectIds([0,1,2]),[2000,2002]);h.render(true);await until(()=>h.calls.length===2);assert.equal(h.calls[1].edits.addFeatures.length,1);assert.equal(h.calls[1].edits.addFeatures[0].attributes.originalIndex,1);h.calls[1].finish();await h.pending();assert.deepEqual(h.w.pointCloudObjectIds([0,1,2]),[2000,1001,2002])},{manual:true,count:3})});
test('SDK rejection is contained, clears latest busy state, and subsequent jobs still run',async()=>{await compare(async h=>{h.render();await until(()=>h.calls.length===1);h.calls[0].reject(Error('SDK offline'));await h.pending();assert(!h.busy());assert.equal(h.w.state.pointCloudSummary,'SDK offline');h.render(true);await until(()=>h.calls.length===2);h.calls[1].finish();await h.pending();assert.equal(h.w.pointCloudObjectIds([0]).length,1)},{manual:true})});
test('replacement cloud reuses the hidden layer and updates its geometry on the same view',async()=>{
 const h=setup('working');
 h.render(true);await h.pending();
 const layer=h.layer(), prior=h.w._currentPointCloudResult;
 layer.visible=false;
 const points=prior.points.map(point=>({...point,alt:point.alt+5}));
 h.w._currentPointCloudResult={...prior,id:'B',points};
 const start=h.calls.length;
 h.render(true);await h.pending();
 assert.equal(h.layers.length,1);
 assert.equal(h.layer(),layer);
 assert(!layer.destroyed);
 assert.equal(layer.visible,false);
 const edits=h.calls.slice(start).flatMap(c=>c.edits.updateFeatures||[]);
 assert.equal(edits.length,points.length);
 assert.equal(edits[0].geometry.z,points[0].alt);
 assert.deepEqual(h.w.pointCloudObjectIds([0]),[1001]);
});
test('destroyed or missing host views do not start map work',async()=>{await compare(async h=>{h.w.state.jimuMapView.view.destroyed=true;h.render();assert.equal(h.layers.length,0);assert(!h.busy())})});
test('actual runtime clear preserves reset flags and original-map ring/layer teardown ordering',async()=>{for(const reset of [true,false])await compare(async h=>{h.render(true);await h.pending();h.w._gridLayer={number:'rings',destroy:()=>h.trace.push(['destroyRings'])};h.w._ringGeneration=0;h.w.state.jimuMapView={view:h.view()};h.w.clearPointCloud(reset);assert.equal(h.layer(),null);assert.deepEqual(h.w.pointCloudObjectIds([0]),[]);assert(h.trace.find(x=>x[0]==='remove'&&x[1]===0&&x[2]==='rings'));assert.equal(h.w._currentPointCloudResult,null);if(reset)assert.equal(h.w.state.pointCloudVisible,false)})});
test('supersession between chunks cancels remaining old chunks while latest diff uses confirmed IDs',async()=>{await compare(async h=>{h.render(true);await until(()=>h.calls.length===1);h.w._nudgeZ=1;h.render(true);h.calls[0].finish();await until(()=>h.calls.length===2);assert.equal(Object.keys(h.calls[1].edits)[0],'updateFeatures');assert.equal(h.calls[1].edits.updateFeatures.length,5000);h.calls[1].finish();await until(()=>h.calls.length===3);assert.equal(h.calls[2].edits.addFeatures.length,1001);h.calls[2].finish();await h.pending();assert.equal(h.calls.length,3);assert.deepEqual(h.w.pointCloudObjectIds([0,6000]),[1001,7001])},{count:6001,manual:true})});
test('null ObjectID and absent confirmations report failure while preserving independently confirmed points',async()=>{for(const nullId of [true,false])await compare(async h=>{h.render();await until(()=>h.calls.length===1);if(nullId)h.calls[0].finish((f,i)=>i===0?{objectId:null}:{objectId:50+i});else h.calls[0].resolve({});await h.pending();assert.equal(h.w.state.pointCloudIncomplete,true);assert(!h.busy());assert.deepEqual(h.w.pointCloudObjectIds([0,1,2]),nullId?[51,52]:[])},{manual:true,count:3})});

test('resolve filtered points by confirmed identity and reject stale hits',()=>{
 const owner=new PointCloudMapLayer({});
 owner.indexByOriginal=new Map([[8,1],[3,0]]);
 owner.viewerObjectIds=[102,801];
 assert.equal(owner.resolveHoverIndex({originalindex:7,pointindex:0,objectid:801}),1);
 assert.equal(owner.resolveHoverIndex({ObjectID:102}),0);
 assert.equal(owner.resolveHoverIndex({originalIndex:2,ObjectID:801}),-1);
 assert.equal(owner.resolveHoverIndex({pointIndex:42}),-1);
 assert.equal(owner.resolveHoverIndex({originalIndex:9}),-1);
});

test('scene hover reuses one marker, yields to pinned selection and releases on transfer',()=>{
 const events=[],view={map:{}};
 const owner=new PointCloudMapLayer({readView:()=>view,createHoverMarker:()=>{
   events.push('create');
   return {show:g=>events.push(g.z),hide:()=>events.push('hide'),destroy:()=>events.push('destroy')};
 }});
 owner.currentView=view;owner.currentMap=view.map;owner.currentLayer={};
 owner.viewerObjectIds=[101,102];
 owner.features=new Map([[8,{geometry:{z:3}}],[10,{geometry:{z:4}}]]);
 const first=()=>owner.showHover(0,{originalIndex:7});
 first();first();owner.setSelectedObjectId(101);first();
 owner.showHover(1,{originalindex:9});first();
 owner.showHover(1,{originalindex:9});owner.beginUpdate();first();owner.invalidate();
 assert.deepEqual(events,['create',3,'hide',4,'hide',4,'hide','destroy']);
});
test('pitch and height previews recompute from originals and restore all coordinates',async()=>{
 const view={map:{}}, owner=new PointCloudMapLayer({readView:()=>view,
 applyEdits:async()=>({updateFeatureResults:[{objectId:9}]})});
 owner.currentLayer={};owner.currentView=view;owner.currentMap=view.map;
 const pt={longitude:1,latitude:2,z:10}, ids=new Set([9]);
 owner.features.set(1,{attributes:{ObjectID:9,originalIndex:0},geometry:pt});
 const rotate=p=>({...p,latitude:p.latitude+1,z:p.z+2});
 for(const [shift,fn,y,z] of [[-5,rotate,3,7],[0,rotate,3,12],[-5,undefined,2,5]]){
   assert.ok(await owner.previewHeight(ids,shift,fn));
   assert.deepEqual(owner.features.get(1).geometry,{longitude:1,latitude:y,z});
 }
 assert.ok(await owner.previewHeight());
 assert.deepEqual(owner.features.get(1).geometry,{longitude:1,latitude:2,z:10});
});

test('combined preview grounds the rotated street in either order and restores originals',async()=>{
 const angle=-27.3*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
 for(const heightFirst of [true,false]){
  const view={map:{}},owner=new PointCloudMapLayer({readView:()=>view,
   applyEdits:async(_,edits)=>({updateFeatureResults:edits.updateFeatures.map(f=>({objectId:f.attributes.ObjectID}))})});
  owner.currentLayer={elevationInfo:{offset:.5}};owner.currentView=view;owner.currentMap=view.map;
  const ids=new Set(),original=[];
  for(let i=0;i<101;i++){
   const y=i-50,z=60+y*Math.tan(angle)+(i===3?-10:i===4?8:0);
   const geometry={y,z};original.push({...geometry});ids.add(i+1);
   owner.features.set(i+1,{geometry,attributes:{originalIndex:i,ObjectID:i+1}});
  }
  const low=original.map(p=>p.z).sort((a,b)=>a-b)[5];
  const rotate=({y,z})=>({y:y*c+(z-low)*s,z:low+(z-low)*c-y*s});
  assert.ok(rotate(original[50]).z-low>15);
  assert.ok(await owner.previewHeight(ids,heightFirst?-low:0,heightFirst?undefined:rotate));
  for(let repeat=0;repeat<2;repeat++){
   assert.ok(await owner.previewHeight(ids,'groundAfterPitch',rotate));
   assert.ok(Math.abs(owner.features.get(51).geometry.z+.5)<1e-8);
   assert.ok(Math.abs(owner.features.get(5).geometry.z+.5-8*c)<1e-8);
   assert.ok(await owner.previewHeight(ids,0,rotate));
   assert.deepEqual(owner.features.get(51).geometry,rotate(original[50]));
  }
  assert.ok(await owner.previewHeight());
  assert.deepEqual([...owner.features.values()].map(f=>f.geometry),original);
 }
});

test('comparison uses paired original geometry, scene offset, bounded sampling and reversible shifts',async()=>{
 const view={map:{}},owner=new PointCloudMapLayer({readView:()=>view,
   applyEdits:async(_,edits)=>({updateFeatureResults:edits.updateFeatures.map(f=>({objectId:f.attributes.ObjectID}))})});
 owner.currentLayer={elevationInfo:{offset:.5}};owner.currentView=view;owner.currentMap=view.map;
 const ids=new Set();
 for(let i=0;i<4096;i++){
  ids.add(i+1);
  owner.features.set(i+1,{attributes:{originalIndex:i,ObjectID:i+1},geometry:{longitude:0,latitude:0,z:20}});
 }
 const rotate=p=>({...p,longitude:6/111320});
 for(let i=0;i<2;i++){
  assert.ok(await owner.previewHeight(ids,'groundAfterPitch',rotate));
  const stats=owner.previewComparison();
  assert.equal(stats.samples,2048);
  assert.equal(stats.floorBefore,20.5);
  assert.equal(stats.floorAfter,0);
  assert.ok(Math.abs(stats.horizontal95-6)<1e-8);
  assert.equal(stats.vertical95,20.5);
  assert.equal(stats.large,true);
  assert.ok(await owner.previewHeight(ids,0));
  assert.equal(owner.previewComparison().large,false);
  assert.equal(owner.previewComparison().horizontal95,0);
 }
 assert.ok(await owner.previewHeight());
 assert.equal(owner.previewComparison(),undefined);
});

test('Show original retains both options and Show preview revalidates pitch',async()=>{
 const widget=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');
 const body=widget.slice(widget.indexOf('  private previewSourceHeight ='),widget.indexOf('  private clearPointCloudSceneFocus ='));
 const w=englishFunction('pitchTransform',compile('class W {'+body+'}\nreturn new W();'))(()=>p=>p);
 const calls=[],view={},focus={mode:'cluster',count:1,clusterKey:'x',lowHeight:8,preview:true,heightPreview:true,pitchPreview:true};
 let checks=0;
 Object.assign(w,{state:{pointCloudSceneFocus:focus,imageId:'i',jimuMapView:{view}},sourceHeightPreview:{focus:'x'},
  setState(p){Object.assign(this.state,p)},_filteredPointCloudPoints:[{sourceCluster:0}],getStreetBearing:()=>0,
  inspectSource:()=>{checks++;return {eligiblePitch:-27}},_pointCloudAcquisition:{result:{imageId:'i',reconstructions:[{key:'x'}]}},
  _pointCloudMapLayer:{layer:{},view,objectIds:()=>[9],previewComparison:()=>({large:true}),
   previewHeight:async(ids,shift,rotate)=>{calls.push([shift,!!rotate]);return true}}});
 for(const expected of [true,false]){
  w.previewSourceHeight(false,false,true);await Promise.resolve();
  assert.equal(w.state.pointCloudSceneFocus.showingOriginal,expected);
  assert.ok(w.state.pointCloudSceneFocus.pitchPreview && w.state.pointCloudSceneFocus.heightPreview);
 }
 assert.equal(checks,1);
 assert.deepEqual(calls,[[0,false],['groundAfterPitch',true]]);
});

test('pivot comparison predicts explicit rotations without editing the scene',()=>{
 const owner=new PointCloudMapLayer({});
 owner.currentLayer={elevationInfo:{offset:.5}};
 const angle=-27.3*Math.PI/180,s=Math.sin(angle),c=Math.cos(angle);
 const points=Array.from({length:41},(_,i)=>({longitude:0,latitude:(i-20)/111320,z:30+(i-20)*Math.tan(angle)}));
 const feature=(geometry,i)=>({geometry,attributes:{ObjectID:i+1,originalIndex:i}});
 const rotate=(p,h)=>({...p,latitude:p.latitude*c+(p.z-h)*s/111320,z:h+(p.z-h)*c-p.latitude*111320*s});
 owner.originalHeights=points.map(feature);
 owner.features=new Map(points.map((p,i)=>[i+1,feature(rotate(p,10),i)]));
 const original=JSON.stringify([...owner.features]);
 const options={latitude:0,bearing:0,pitch:-27.3,low:10,camera:32,grounded:false};
 const {pivots}=owner.previewComparison(options);
 for(const [key,h] of [['current',10],['camera',32],['minimum',30]]){
  const row=pivots[key];
  const distances=points.map(p=>Math.abs(rotate(p,h).latitude-p.latitude)*111320).sort((a,b)=>a-b);
  assert.ok(Math.abs(row.horizontal95-distances[38])<1e-8);
  assert.ok(Math.abs(row.horizontalMedian-distances[20])<1e-8);
  assert.ok(Math.abs(row.horizontalMax-distances[40])<1e-8);
  assert.ok(Math.abs(row.floor05-rotate(points[0],h).z-.5)<1e-8);
  assert.equal(row.lateralMean,0);
 }
 assert.equal(pivots.camera.anchorHorizontal,0);
 assert.equal(pivots.minimum.forwardMean,0);
 const grounded=owner.previewComparison({...options,grounded:true,camera:undefined}).pivots;
 assert.equal(grounded.current.floor05,grounded.minimum.floor05);
 assert.equal(grounded.camera,undefined);
 assert.equal(JSON.stringify([...owner.features]),original);
});

test('guarded camera pivot reuses originals, keeps ground and retains baseline diagnostics',async()=>{
 const view={map:{}},writes=[];
 const owner=new PointCloudMapLayer({readView:()=>view,applyEdits:async(_,edits)=>{
   writes.push(edits.updateFeatures.length);
   return {updateFeatureResults:edits.updateFeatures.map(p=>({objectId:p.attributes.ObjectID}))};
 }});
 owner.currentLayer={elevationInfo:{offset:.5}};owner.currentView=view;owner.currentMap=view.map;
 const pitch=-27.3,s=Math.sin(pitch*Math.PI/180),c=Math.cos(pitch*Math.PI/180);
 const ids=new Set(),originals=[];
 for(let i=0;i<101;i++){
  const y=i-50,geometry={latitude:y/111320,longitude:0,z:60+y*s/c};
  ids.add(i+1);originals.push({...geometry});
  owner.features.set(i+1,{geometry,attributes:{originalIndex:i,ObjectID:i+1}});
 }
 const rotate=h=>p=>({...p,latitude:p.latitude*c+(p.z-h)*s/111320,z:h+(p.z-h)*c-p.latitude*111320*s});
 const input={bearing:0,latitude:0,pitch,low:42,camera:60,grounded:true};
 for(let k=0;k<2;k++){
  assert.ok(await owner.previewHeight(ids,'groundAfterPitch',rotate(42),{input,cameraRotate:rotate(60)}));
  const stats=owner.previewComparison(input);
  const gpu=owner.planAlignment(originals,.5,'groundAfterPitch',rotate(42),{input,cameraRotate:rotate(60)});
  assert.deepEqual(gpu.comparison,stats);
  originals.forEach((p,i)=>assert.deepEqual(gpu.transform(p),owner.features.get(i+1).geometry));
  assert.equal(stats.choice.applied,'camera');
  assert.equal(stats.pivots.camera.anchorHorizontal,0);
  assert.equal(stats.horizontal95,stats.pivots.camera.horizontal95);
  assert.ok(stats.horizontal95<stats.pivots.current.horizontal95-5);
  assert.ok(Math.abs(stats.floorAfter)<1e-8);
  assert.equal(stats.large,true);
  assert.ok(await owner.previewHeight(ids,0));
 }
 assert.ok(await owner.previewHeight(ids,'groundAfterPitch',rotate(42),{input}));
 const fallback=owner.previewComparison(input);
 assert.equal(fallback.choice.reason,'unverifiedCamera');
 assert.equal(fallback.horizontal95,fallback.pivots.current.horizontal95);
 assert.ok(await owner.previewHeight());
 assert.equal(writes.length,6);
 assert.deepEqual([...owner.features.values()].map(f=>f.geometry),originals);
});
test('camera gate rejects disagreement, marginal benefit and a worse worst case',()=>{
 const owner=new PointCloudMapLayer({});
 const decide=(values,shift)=>owner.choosePivot(values.map(v=>({geometry:{latitude:0,longitude:0,v}})),
  {bearing:0,latitude:0,pitch:-30,low:0,camera:2*shift},p=>({...p,latitude:p.v/111320})).reason;
 assert.equal(decide(Array(30).fill(-8),6),'pivotDisagreement');
 assert.equal(decide(Array(30).fill(-.3),.3),'smallGain');
 assert.equal(decide([...Array(39).fill(-8),8],8),'largerMaximum');
 assert.equal(decide(Array(30).fill(-8.1),8.18),'passed');
});

test('resident alignment controls preserve original geometry, compare and reset without a layer',()=>{
 const body=methods('working',['restoreSourceHeight','previewSourceHeight']);
 const w=englishFunction('pitchTransform',compile('class W {'+body+'}\nreturn new W();'))(geometry.exports.pitchTransform);
 const points=Array.from({length:30},(_,i)=>({lon:0,lat:i/111320,alt:10,sourceCluster:0}));
 const result={imageId:'scene',points,reconstructions:[{key:'one'}]},view={};
 const resident={result,lat:0,east:0,north:0,base:8,up:0};
 const calls=[];
 const node={setAlignment:(cloud,fn)=>{calls.push(fn?.({longitude:0,latitude:0,z:2}) ?? 'reset');return true},
   compareAlignment:original=>{calls.push(original);return true}};
 Object.assign(w,{state:{imageId:'scene',jimuMapView:{view},pointCloudSceneFocus:{
   mode:'cluster',clusterKey:'one',count:30,lowHeight:2}},
   _pointCloudMapLayer:new PointCloudMapLayer({}),_pointCloudAcquisition:{result},
   _filteredPointCloudPoints:points,gpuSession:{resident,node,view,sourceNumber:1,offset:.5},
   _cameraLat:0,_cameraLon:0,_nudgeX:0,_nudgeY:0,_nudgeZ:0,_baseAlt:8,
   getStreetBearing:()=>0,inspectSource:()=>({eligiblePitch:15}),
   setState:patch=>Object.assign(w.state,patch)});
 w.previewSourceHeight();
 assert.equal(calls[0].z,0);
 assert.equal(w.state.pointCloudSceneFocus.comparison.floorAfter,.5);
 w.previewSourceHeight(false,true);
 assert.equal(w.state.pointCloudSceneFocus.pitchPreview,true);
 assert.ok(Math.abs(w.state.pointCloudSceneFocus.comparison.floorAfter)<1e-9);
 w.previewSourceHeight(false,false,true);
 w.previewSourceHeight(false,false,true);
 w.previewSourceHeight(true);
 assert.deepEqual(calls.slice(2),[true,false,'reset']);
 assert.equal(w.state.pointCloudSceneFocus.preview,false);
 assert.ok(points.every(p=>p.alt===10));
});

test('GPU retirement requires the settled layer and its creating view',async()=>{
 const h=setup('working',{manual:true});
 h.render(true);await until(()=>h.calls.length===1);
 const owner=h.w._pointCloudMapLayer, layer=h.layer(), view=owner.view;
 assert.equal(owner.releaseForGpu(view,layer),false);
 h.calls[0].finish();await h.pending();
 assert.equal(owner.releaseForGpu({},layer),false);
 assert.equal(owner.releaseForGpu(view,{}),false);
 assert.equal(owner.releaseForGpu(view,layer),true);
 assert.equal(layer.destroyed,true);
 assert.equal(owner.layer,null);
 assert.equal(owner.releaseForGpu(view,layer),false);
 assert.deepEqual([...owner.trialPoints()],[]);
});
