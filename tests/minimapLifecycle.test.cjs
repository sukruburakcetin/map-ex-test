const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');
const basemapModule={exports:{}};new Function('module','exports',ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src/features/minimap/minimapBasemap.ts'),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText)(basemapModule,basemapModule.exports);
const {resolveMinimapBasemap}=basemapModule.exports;
const layerModule={exports:{}};new Function('require','module','exports',ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src/features/minimap/minimapLayers.ts'),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText)(()=>({TILE_URLS:{COVERAGE:'tile'},STYLE_SOURCE_IDS:{MAPILLARY:'mapillary'},STYLE_LAYER_IDS:{SEQUENCE:'sequence',IMAGE:'image'}}),layerModule,layerModule.exports);
const {buildMinimapLayers}=layerModule.exports;
const selectionModule={exports:{}};new Function('require','module','exports',ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src/features/minimap/minimapSelection.ts'),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText)(()=>({distanceMeters:()=>0}),selectionModule,selectionModule.exports);
const {nearestMinimapSequenceImage,nearestMinimapDiscoveryImage,createMinimapClickHandler}=selectionModule.exports;
const optionsModule={exports:{}};new Function('module','exports',ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src/features/minimap/minimapViewOptions.ts'),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText)(optionsModule,optionsModule.exports);
const {buildMinimapViewOptions}=optionsModule.exports;
const source=fs.readFileSync(path.join(__dirname,'../src/runtime/widget.tsx'),'utf8'),ast=ts.createSourceFile('widget.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);let members;function scan(n){if(ts.isClassDeclaration(n)&&n.name?.text==='Widget')members=n.members;ts.forEachChild(n,scan);}scan(ast);const methods=['syncMinimapOrientation','syncMinimapMount','createMinimap','destroyMinimap','updateMinimapTracking'].map(name=>members.find(m=>m.name?.getText(ast)===name).getText(ast)).join('\n');
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject};}
function fixture(){const modules=deferred(),ready=deferred(),views=[];let loads=0;class Graphics{constructor(){this.graphics={reorder(){}};}removeAll(){}destroy(){}add(){}remove(){}}class Map{constructor(o){Object.assign(this,o);}addMany(){}remove(){}add(){}}class View{constructor(o){Object.assign(this,o);this.ready=false;this.destroyed=false;this.goCalls=0;views.push(this);}when(){return ready.promise.then(()=>{this.ready=true;});}on(name,handler){this.handlers??={};this.handlers[name]=handler;}goTo(){assert(this.ready&&!this.destroyed);this.goCalls++;return Promise.resolve();}destroy(){this.destroyed=true;}}class Graphic{constructor(o){Object.assign(this,o);}}const code=ts.transpileModule('class Harness{'+methods+'}\nreturn Harness;',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;const Harness=new Function('loadArcGISJSAPIModules','LAYER_IDS','ZOOM','TILE_URLS','STYLE_SOURCE_IDS','STYLE_LAYER_IDS','createConeGeometry','distanceMeters','resolveMinimapBasemap','buildMinimapLayers','nearestMinimapSequenceImage','nearestMinimapDiscoveryImage','createMinimapClickHandler','buildMinimapViewOptions',code)(()=>{loads++;return modules.promise;},{MINIMAP_TRACKING:'tracking'},{MINIMAP_OFFSET:2},{COVERAGE:'tile'},{MAPILLARY:'mapillary'},{SEQUENCE:'sequence',IMAGE:'image'},()=>({}),()=>0,resolveMinimapBasemap,buildMinimapLayers,nearestMinimapSequenceImage,nearestMinimapDiscoveryImage,createMinimapClickHandler,buildMinimapViewOptions);const w=new Harness();Object.assign(w,{_minimapRevision:0,_minimapReady:false,state:{isFullscreen:true,jimuMapView:{view:{map:{basemap:{id:'topo-vector'},layers:[]},center:[0,0],zoom:15}},sequenceId:null,sequenceImages:[{id:'a',lon:1,lat:2}],imageId:'a'},minimapContainer:{current:{innerHTML:''}},ArcGISModules:{VectorTileLayer:class{},Graphic},_liveSequenceFrames:{current:{id:'a',lon:1,lat:2},complete:true},setState(o){Object.assign(this.state,o);},log(){}});return{w,modules,ready,views,get loads(){return loads;},load(){modules.resolve([View,Map,Graphics,{fromJSON(){}}]);}};}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('tracking does not navigate or consume the frame before readiness; ready startup tracks once',async()=>{const f=fixture(),task=f.w.createMinimap();f.load();await tick();assert.equal(f.views.length,1);f.w.updateMinimapTracking();assert.equal(f.views[0].goCalls,0);assert.equal(f.w._minimapFrameId,null);f.ready.resolve();await task;assert.equal(f.views[0].goCalls,1);f.w.updateMinimapTracking();assert.equal(f.views[0].goCalls,1);});
test('exit while modules load cannot create a detached MapView',async()=>{const f=fixture(),task=f.w.createMinimap();f.w.state.isFullscreen=false;f.w.destroyMinimap();f.load();await task;assert.equal(f.views.length,0);});
test('exit while MapView initializes cannot resume tracking',async()=>{const f=fixture(),task=f.w.createMinimap();f.load();await tick();f.w.destroyMinimap();f.ready.resolve();await task;assert.equal(f.views[0].destroyed,true);assert.equal(f.views[0].goCalls,0);assert.equal(f.w._minimapReady,false);});
test('a stale initialization rejection cannot destroy a newer ready minimap',async()=>{const f=fixture(),old=f.w.createMinimap();f.load();await tick();const fresh={ready:true,destroyed:false};f.w.destroyMinimap();f.w.minimapView=fresh;f.w._minimapReady=true;f.ready.reject(Error('old startup failed'));await old;assert.equal(f.w.minimapView,fresh);assert.equal(f.w._minimapReady,true);});
test('delayed creation after leaving fullscreen is a no-op',async()=>{const f=fixture();f.w.state.isFullscreen=false;await f.w.createMinimap();assert.equal(f.loads,0);});
test('SDK readiness guard blocks navigation even if the owner flag remains set',()=>{const f=fixture();f.w._minimapReady=true;f.w.minimapView={ready:false,destroyed:false,goTo(){throw Error('must not navigate');}};f.w.minimapGraphicsLayer={};f.w.updateMinimapTracking();assert.equal(f.w._minimapFrameId,undefined);});
async function readyFixture(){const f=fixture(),task=f.w.createMinimap();f.load();f.ready.resolve();await task;return f;}
test('minimap click jumps to another nearby image within the active sequence',async()=>{
 const f=await readyFixture(),calls=[];f.w.state.sequenceId='active';f.w.state.sequenceImages=[{id:'b',lon:1,lat:2}];f.w.loadSequenceById=async(...args)=>calls.push(args);f.w.getSequencesInBBox=()=>{throw Error('unexpected discovery');};await f.views[0].handlers.click({mapPoint:{longitude:3,latitude:4}});assert.deepEqual(calls,[['active','b']]);
});
test('minimap discovery click loads its nearest result and clears loading/overlay state',async()=>{
 const f=await readyFixture(),calls=[];f.w.getSequencesInBBox=async(...args)=>{calls.push(['discover',...args]);return [{sequenceId:'found',images:[{id:'target',lon:3,lat:4}]}];};f.w.loadSequenceById=async(...args)=>calls.push(['load',...args]);await f.views[0].handlers.click({mapPoint:{longitude:3,latitude:4}});assert.equal(calls[1][0],'load');assert.deepEqual(calls[1].slice(1),['found','target',{lon:3,lat:4}]);assert.equal(f.w.state.isLoading,false);assert.deepEqual(f.w.state.availableSequences,[]);
});
test('empty minimap discovery retains no-image feedback',async()=>{const f=await readyFixture();let feedback=0;f.w.getSequencesInBBox=async()=>[];f.w.showNoImageMessage=()=>feedback++;await f.views[0].handlers.click({mapPoint:{longitude:3,latitude:4}});assert.equal(feedback,1);assert.equal(f.w.state.isLoading,false);});
test('minimap discovery failure retains loading reset',async t=>{const f=await readyFixture();let errors=0;t.mock.method(console,'error',()=>errors++);f.w.getSequencesInBBox=async()=>{throw Error('controlled discovery failure');};await f.views[0].handlers.click({mapPoint:{longitude:3,latitude:4}});assert.equal(errors,1);assert.equal(f.w.state.isLoading,false);});

test('cold fullscreen waits for the host, modules and viewport and starts once',async()=>{
  const f=fixture(), w=f.w;
  const {jimuMapView}=w.state, modules=w.ArcGISModules, container=w.minimapContainer.current;
  w.state.showMinimap=true;
  w.state.jimuMapView=null;
  w.ArcGISModules=null;
  w.minimapContainer.current=null;
  w.syncMinimapMount();
  w.state.jimuMapView=jimuMapView;
  w.syncMinimapMount();
  w.ArcGISModules=modules;
  w.syncMinimapMount();
  assert.equal(f.loads,0);
  w.minimapContainer.current=container;
  w.syncMinimapMount();
  w.syncMinimapMount();
  assert.equal(f.loads,1);
  f.load();
  await tick();
  w.syncMinimapMount();
  f.ready.resolve();
  await tick();
  w.syncMinimapMount();
  assert.equal(f.views.length,1);
  assert.ok(w._minimapReady);
});

test('hidden minimap defers initial setup and a replaced portal gets its own view',async()=>{
  const f=fixture(), w=f.w;
  w.state.showMinimap=false;
  w.syncMinimapMount();
  assert.equal(f.loads,0);
  w.state.showMinimap=true;
  w.syncMinimapMount();
  f.load();
  await tick();
  w.minimapContainer.current={innerHTML:''};
  w.syncMinimapMount();
  f.ready.resolve();
  await tick();
  assert.equal(f.views.length,2);
  assert.ok(f.views[0].destroyed);
  assert.equal(w.minimapView,f.views[1]);
  assert.ok(w._minimapReady);
});

test('final teardown releases the view without publishing React state',async()=>{
  const f=fixture(), w=f.w;
  const pending=w.createMinimap();
  f.load();
  await tick();
  let writes=0;
  w.setState=()=>writes++;
  w.destroyMinimap(false);
  f.ready.resolve();
  await pending;
  assert.equal(writes,0);
  assert.ok(f.views[0].destroyed);
  assert.equal(w.minimapView,null);
  assert.equal(w._minimapMount,undefined);
});

for(const paused of [true,false]) test('20 minimap hide/show cycles reuse the view, paused='+paused,async()=>{
  const f=fixture(), w=f.w;
  w.state.showMinimap=true;
  const pending=w.createMinimap();
  f.load();
  f.ready.resolve();
  await pending;
  const view=w.minimapView;
  view.zoom=12;
  w.state.minimapPaused=paused;
  let detached=0, synced=0;
  w._directionHighlight={detachMinimap(){detached++;},syncMinimap(){synced++;}};
  for(let i=1;i<=20;i++){
    w.state.showMinimap=false;
    w.syncMinimapMount(true);
    w.state.imageId=String(i);
    w._liveSequenceFrames.current={id:String(i),lon:i,lat:1};
    w.updateMinimapTracking();
    assert.equal(view.goCalls,paused?1:i);
    w.state.showMinimap=true;
    w.syncMinimapMount(false);
    assert.equal(w._minimapFrameId,String(i));
    assert.equal(view.goCalls,paused?1:i+1);
  }
  assert.equal(detached,20);
  assert.equal(synced,20);
  assert.equal(f.loads,1);
  assert.equal(w.minimapView,view);
  assert.equal(view.zoom,12);
  assert.equal(w.state.minimapPaused,paused);
});

test('heading crosses north, suppresses small changes and pauses while hidden',()=>{
  const {w}=fixture();
  w._minimapReady=true;
  const view=w.minimapView={ready:true,rotation:359.98};
  w.state.minimapHeadingUp=true;
  w.state.showMinimap=true;
  w._lastBearing=359.98;
  w.syncMinimapOrientation();
  assert.equal(view.rotation,359.98);
  w._lastBearing=359;
  w.syncMinimapOrientation();
  assert.equal(view.rotation,1);
  w.state.showMinimap=false;
  w._lastBearing=90;
  w.syncMinimapOrientation();
  assert.equal(view.rotation,1);
  w.state.showMinimap=true;
  w.syncMinimapOrientation();
  assert.equal(view.rotation,270);
});
