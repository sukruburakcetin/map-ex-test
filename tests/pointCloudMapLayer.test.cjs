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
async function compare(run,options){const before=setup('baseline',options),after=setup('working',options);await run(before);await run(after);assert.deepEqual(after.trace,before.trace);assert.deepEqual(after.layers.map(l=>[...l.data]),before.layers.map(l=>[...l.data]));assert.equal(after.busy(),before.busy());return{before,after}}
test('initial geometry, layer schema/popups, renderer, operation order and assigned ObjectIDs match baseline',async()=>{await compare(async h=>{h.render();assert(h.busy());assert.deepEqual(h.w.pointCloudObjectIds([0,1,2]),[]);await h.pending();assert(!h.busy());assert.deepEqual(h.w.pointCloudObjectIds([0,1,2]),[1001,1002,1003]);assert.equal(h.layer().source.length,0)})});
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
