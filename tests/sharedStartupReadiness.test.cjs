const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),test=require('node:test'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');
const root=path.join(__dirname,'..'),compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,m={exports:{}};new Function('module','exports',compile(fs.readFileSync(root+'/src/features/navigation/sharedLinkRestoration.ts','utf8')))(m,m.exports);const {restoreSharedMapCamera,restoreSharedViewerBearing,sharedMapFlightDuration,switchSharedMapView}=m.exports;
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve}};const tick=()=>new Promise(r=>setImmediate(r));
test('long flights get more time than nearby moves and duration remains bounded',()=>{const near={type:'3d',zoom:19,center:{longitude:1,latitude:2}},far={type:'3d',zoom:2,center:{longitude:-90,latitude:40}};assert(sharedMapFlightDuration(far,[1,2],23)>sharedMapFlightDuration(near,[1,2],19));assert(sharedMapFlightDuration(far,[1,2],23)<=5000);assert(sharedMapFlightDuration(near,[1,2],19)>=2000)});
test('camera waits for view readiness and cancelled work cannot initiate a flight',async()=>{const ready=deferred(),calls=[],view={type:'3d',when:()=>ready.promise,goTo:(...args)=>{calls.push(args);return Promise.resolve()}};let current=true;const pending=restoreSharedMapCamera(view,[1,2],{heading:45},19,p=>p,()=>current);assert.equal(calls.length,0);current=false;ready.resolve();await pending;assert.equal(calls.length,0)});
test('bearing is applied immediately after requested image readiness, without a post-flight timer',async()=>{const image=deferred(),events=[],viewer={getImage:()=>image.promise,setCenter:point=>events.push(['center',point])},host={getViewer:()=>viewer,onBearing:b=>events.push(['bearing',b]),updateUrl:()=>events.push(['url']),warn:()=>assert.fail('warning')};const pending=restoreSharedViewerBearing('A',[1,2],90,host);assert.equal(events.length,0);image.resolve({id:'A',compassAngle:0});assert.equal(await pending,true);assert.deepEqual(events,[['center',[.75,.5]],['bearing',90],['url']])});
for(const kind of ['cancel','viewer','image'])test('late bearing read is ignored after '+kind+' replacement',async()=>{const image=deferred(),events=[],viewer={getImage:()=>image.promise,setCenter:()=>events.push('center')};let live=viewer,current=true;const pending=restoreSharedViewerBearing('A',[1,2],90,{getViewer:()=>live,onBearing:()=>events.push('bearing'),updateUrl:()=>events.push('url'),warn:()=>{}},()=>current);if(kind==='cancel')current=false;if(kind==='viewer')live={};image.resolve({id:kind==='image'?'B':'A',compassAngle:0});assert.equal(await pending,false);assert.deepEqual(events,[])});
const source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),sf=ts.createSourceFile('widget.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),widget=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='Widget'),method=widget.members.find(n=>n.name?.getText(sf)==='checkUrlForSharedState').getText(sf);
const graph={};
new Function('exports','fetch',compile(fs.readFileSync(root+'/src/services/mapillary/graphJson.ts','utf8')))(graph,async(url,options)=>{
 assert.equal(options.priority,'high');
 assert.equal(options.headers.Authorization,'OAuth fixture-token');
 assert.match(url,/^https:\/\/fixture\.invalid\/A\?fields=sequence,geometry$/);
 return {ok:true,json:async()=>({sequence:'S',geometry:{coordinates:[1,2]}})};
});
function runtime(mapGroup){const flight=deferred(),events=[],view={type:'3d',map:{},zoom:2,center:{longitude:0,latitude:0},when:()=>Promise.resolve(),goTo:()=>{events.push('flight');return flight.promise}};const Harness=new Function('graphRequest','GRAPH_API','SHARE_PARAMS','restoreSharedMapCamera','restoreSharedViewerBearing','readSharedLinkParameters','MapViewManager','switchSharedMapView',compile('class Harness{'+method+'};return Harness;'))(graph.graphRequest,{BASE:'https://fixture.invalid'},{IMAGE_ID:'pKey',BEARING:'b',ZOOM:'z',MAP_TYPE:'mt',LAT:'lat',LON:'lng',MAP_HEADING:'mh',MAP_TILT:'mtl',MAP_CAMERA:'mc',MAP_ROTATION:'mr'},restoreSharedMapCamera,restoreSharedViewerBearing,()=>new URLSearchParams(),{getInstance:()=>({getJimuMapViewGroup:()=>mapGroup})},(getGroup,type,current)=>switchSharedMapView(getGroup,type,current,async()=>{}));const w=new Harness();w.accessToken="fixture-token";w.state={jimuMapView:{view,mapWidgetId:"fixture-map"},turboModeActive:false};w.props={};w._mapClickRevision=0;w._startupUrlParameters=new URLSearchParams('pKey=A&b=90&z=19');w.log=()=>{};w.setState=patch=>Object.assign(w.state,patch);w.loadSequenceById=async()=>{events.push(['open',w._lastBearing]);w.state.imageId='A'};w._sharedViewerBearingHost={getViewer:()=>({getImage:async()=>({id:'A',compassAngle:0})})};const viewer={getImage:async()=>({id:'A',compassAngle:0}),setCenter:()=>events.push('center')};w._sharedViewerBearingHost={getViewer:()=>viewer,onBearing:b=>{w._lastBearing=b;events.push('bearing')},updateUrl:()=>{},warn:()=>assert.fail('warning')};w.ArcGISModules={Point:function(p){return p}};w.refreshActivePulseAnchor=()=>events.push('anchor');w.requestConeRedraw=()=>events.push('redraw');w.syncMapLegendLayer=w.ensureAlwaysOnCoverageLayer=w.updateUrlWithCurrentImage=()=>{};return {w,view,flight,events}}
test('actual startup pins saved bearing before opening, centers before flight, and unlocks on camera completion',async()=>{const x=runtime(),pending=x.w.checkUrlForSharedState();await tick();assert.deepEqual(x.events.slice(0,3),[['open',90],'center','bearing']);assert(x.events.includes('flight'));assert.equal(x.w._isFlyInActive,true);assert.equal(x.w._sharedStartupBearing,90);x.flight.resolve();await pending;assert.equal(x.w._isFlyInActive,false);assert.equal(x.w._sharedStartupBearing,null);assert.equal(x.w._sharedStateRestoreComplete,true);assert(x.events.includes('redraw'));assert(!method.includes('setTimeout'))});
test('user selection while opening prevents late saved bearing and camera writes',async()=>{const x=runtime(),opening=deferred();x.w.loadSequenceById=()=>opening.promise;const pending=x.w.checkUrlForSharedState();await tick();x.w._mapClickRevision++;x.w.state.imageId='B';x.w._sharedStartupBearing=null;x.w._isFlyInActive=false;opening.resolve();await pending;assert(!x.events.includes('center'));assert(!x.events.includes('flight'));assert.equal(x.w.state.imageId,'B')});

test('aborted camera flight releases the saved heading and tracking lock',async()=>{const x=runtime();x.view.goTo=()=>Promise.reject(Object.assign(new Error('interrupted'),{name:'AbortError'}));await x.w.checkUrlForSharedState();assert.equal(x.w._isFlyInActive,false);assert.equal(x.w._sharedStartupBearing,null);assert.equal(x.w._sharedStartupImageId,null)});

test('shared photo restores the saved globe center and camera independently of photo bearing', async () => {
  const { w, view, events } = runtime();
  const targets = [];
  view.camera = { heading: 12, tilt: 24 };
  view.goTo = async target => targets.push(target);
  w._startupUrlParameters = new URLSearchParams('pKey=A&lat=34.375249&lng=-93.342323&z=3.9&b=146.3&mh=0&mtl=0');
  await w.checkUrlForSharedState();
  assert.deepEqual(targets, [{
    target: {longitude: -93.342323, latitude: 34.375249, spatialReference: {wkid: 4326}},
    zoom: 3.9, heading: 0, tilt: 0
  }]);
  assert(events.includes('bearing'));
  assert.equal(w._lastBearing, 146.3);
});

test('older links inherit the globe orientation, and 2D links restore only rotation', async () => {
  const targets = [];
  const view = {
    type: '3d', camera: { heading: 12, tilt: 24 }, rotation: 8,
    when: async () => {}, goTo: async target => targets.push(target),
  };
  const point = () => 'point';
  await restoreSharedMapCamera(view, [1, 2], {}, 4, point);
  view.type = '2d';
  await restoreSharedMapCamera(view, [1, 2], { heading: 80, tilt: 60, rotation: 0 }, 4, point);
  assert.deepEqual(targets, [
    { target: 'point', zoom: 4, heading: 12, tilt: 24 },
    { target: 'point', zoom: 4, rotation: 0 },
  ]);
});

test('URL sync replaces 3D angles with 2D rotation and preserves the photo bearing', () => {
  const load = (filename, loadDependency) => {
    const module = { exports: {} };
    new Function('module', 'exports', 'require', compile(fs.readFileSync(path.join(root, filename), 'utf8')))(
      module, module.exports, loadDependency,
    );
    return module.exports;
  };
  const constants = load('src/utils/constants.ts');
  const {syncBrowserUrl} = load('src/features/navigation/browserUrlState.ts', () => constants);
  const browser = {
    location: {href: 'https://example.test/?draft=true'},
    history: {replaceState: (_state, _title, href) => { browser.location.href = href; }},
  };
  const view = {
    type: '3d', zoom: 3.9, camera: {heading: 0, tilt: 35,
      position: {x: -97.123456789, y: 25.987654321, z: 1234567.125, spatialReference: {wkid: 4326}}},
    center: {latitude: 25.394930, longitude: -97.012797, spatialReference: {isWGS84: true}},
  };
  const host = {getView: () => view, getWindow: () => browser, getBearing: () => 146.3, warn: assert.fail};
  const saved = new URLSearchParams('lat=25.394902&lng=-97.012799');
  syncBrowserUrl('A', host, saved);
  syncBrowserUrl('A', host);
  let params = new URL(browser.location.href).searchParams;
  assert.equal(params.get('lat'), '25.394902');
  assert.equal(params.get('lng'), '-97.012799');
  assert.equal(params.get('mh'), '0.0');
  assert.equal(params.get('mtl'), '35.0');
  assert.equal(params.get('mc'), '4326,-97.123456789,25.987654321,1234567.125,0,35');
  view.center.latitude = 34;
  view.center.longitude = -93;
  syncBrowserUrl('A', host);
  assert.equal(new URL(browser.location.href).searchParams.get('lat'), '34.000000');
  view.type = '2d';
  view.rotation = 25;
  syncBrowserUrl('A', host);
  params = new URL(browser.location.href).searchParams;
  assert.equal(params.get('mt'), '2d');
  assert.equal(params.get('lat'), '34.000000');
  assert.equal(params.get('lng'), '-93.000000');
  assert.equal(params.get('mr'), '25.0');
  assert.equal(params.has('mh'), false);
  assert.equal(params.has('mtl'), false);
  assert.equal(params.has('mc'), false);
  assert.equal(params.get('b'), '146.3');
  assert.equal(params.get('pKey'), 'A');
  assert.equal(params.get('draft'), 'true');
});

test('a 2D link switches to the configured map before restoring the bookmark', async () => {
  const group = {jimuMapViews: {}};
  const {w, view, events} = runtime(group);
  const targets = [];
  const map = {...view, type: '2d', goTo: async target => targets.push(target)};
  group.jimuMapViews = {scene: {view}, map: {view: map}};
  group.switchMap = async () => { w.state.jimuMapView = {view: map}; };
  w._startupUrlParameters = new URLSearchParams('mt=2d&lat=34&lng=-93&z=5&mr=25&pKey=A&b=146.3');
  await w.checkUrlForSharedState();
  assert.deepEqual(events, []);
  await w.checkUrlForSharedState();
  assert.equal(targets[0].rotation, 25);
  assert.equal(targets[0].zoom, 5);
  assert(events.includes('bearing'));
});

test('a 2D link opens shared imagery in the current scene when 2D is unavailable', async () => {
  const group = {jimuMapViews: {}, switchMap: () => assert.fail('no 2D map available')};
  const {w, view, events} = runtime(group);
  group.jimuMapViews.scene = {view};
  view.camera = {heading: 12, tilt: 24};
  const targets = [];
  view.goTo = async target => targets.push(target);
  w._startupUrlParameters = new URLSearchParams('mt=2d&lat=34&lng=-93&z=5&mr=25&pKey=A&b=146.3');
  await w.checkUrlForSharedState();
  assert.equal(targets[0].heading, 12);
  assert.equal(targets[0].tilt, 24);
  assert(events.includes('bearing'));
});

test('3D startup uses the saved camera position and altitude without a center/zoom fit', async () => {
  const {w, view} = runtime();
  const targets = [];
  const initialCamera = {heading: 15, tilt: 25, position: null};
  view.camera = {...initialCamera, clone: () => ({...initialCamera})};
  view.goTo = async target => targets.push(target);
  w._startupUrlParameters = new URLSearchParams(
    'mt=3d&lat=30.736099&lng=-83.636494&z=5.3&mh=359.9&mtl=0.2&mc=4326,-83.63,30.74,1049235.125,359.9123,0.2145&pKey=A&b=4.4',
  );
  await w.checkUrlForSharedState();
  assert.deepEqual(targets, [{
    position: {x: -83.63, y: 30.74, z: 1049235.125, spatialReference: {wkid: 4326}},
    heading: 359.9123, tilt: 0.2145,
  }]);
  assert.equal(view.camera.heading, 15);
  assert.equal(w._lastBearing, 4.4);
});

test('unusable saved camera poses fall back to center, zoom and legacy orientation', async () => {
  const targets = [];
  const view = {
    type: '3d', camera: {clone: () => ({})},
    when: async () => {},
    goTo: async target => {
      targets.push(target);
      if (target.position) throw new Error('Spatial reference unavailable');
    },
  };
  for (const cameraPose of ['4326,-83,30,,0,0', '3857,-83,30,400,0,0']) {
    await restoreSharedMapCamera(view, [1, 2], {heading: 0, tilt: 0, cameraPose}, 5, point => point);
  }
  assert.equal(targets.length, 3);
  assert.equal(targets[1].position.spatialReference.wkid, 3857);
  for (const fallback of [targets[0], targets[2]]) {
    assert.equal(fallback.target.longitude, 1);
    assert.equal(fallback.zoom, 5);
    assert.equal(fallback.heading, 0);
  }
});

test('switch waits for 2D view registration and a deferred active-view notification', async () => {
  const group = { jimuMapViews: {}, switchMap: () => { switches++; } };
  let active = true;
  let waits = 0;
  let switches = 0;
  await switchSharedMapView(() => group, '2d', () => active, async () => {
    waits++;
    if (waits === 2) group.jimuMapViews.map = { view: { type: '2d' } };
    if (waits === 4) active = false;
  });
  assert.equal(switches, 1);
  assert.equal(waits, 4);
});

test('a switch that leaves the original view active can fall back to shared imagery', async () => {
  const group = { jimuMapViews: { map: { view: { type: '2d' } } }, switchMap: () => {} };
  const {w, view, events} = runtime(group);
  view.goTo = async () => {};
  w._startupUrlParameters = new URLSearchParams('mt=2d&lat=34&lng=-93&z=5&pKey=A&b=146.3');
  await w.checkUrlForSharedState();
  assert.equal(w._sharedStateRestoreComplete, true);
  assert(events.includes('bearing'));
});

test('a saved 2D viewpoint and the photo start independently, then a pan owns the URL', async () => {
  const {w,view,events,flight}=runtime(), photo=deferred(), moves=[];
  view.type='2d';
  let interact, removed=false, bookmark;
  view.watch=(key,callback)=>{assert.equal(key,'interacting');interact=callback;return {remove(){removed=true;}}};
  view.goTo=(target,options)=>{moves.push([target,options]);return flight.promise};
  w._startupUrlParameters=new URLSearchParams('pKey=A&lat=41&lng=29&z=13.8&mr=18&b=90');
  w.loadSequenceById=async()=>{events.push('opening');await photo.promise;w.state.imageId='A'};
  w.updateUrlWithCurrentImage=(...args)=>{bookmark=args};
  const pending=w.checkUrlForSharedState();
  await tick();
  assert(events.includes('opening'));
  assert.equal(moves.length,1);
  assert.equal(moves[0][0].rotation,18);
  assert.equal(moves[0][0].zoom,13.8);
  assert.equal(moves[0][1].animate,false);
  flight.resolve();await tick();
  interact(true);interact(false);
  photo.resolve();await pending;
  assert(events.includes('bearing'));
  assert.equal(bookmark[3],undefined);
  assert.equal(moves.length,1);
  assert(removed);
});
test('a matching 2D bookmark skips goTo but differing rotation is restored',async()=>{
  const {w,view}=runtime(),moves=[];
  Object.assign(view,{type:'2d',rotation:0,goTo:async target=>moves.push(target)});
  w._startupUrlParameters=new URLSearchParams('lat=0&lng=0&z=2&mr=0');
  await w.checkUrlForSharedState();
  assert.equal(moves.length,0);
  w._startupUrlParameters.set('mr','20');
  await w.checkUrlForSharedState();
  assert.equal(moves[0].rotation,20);
});
test('a photo-only link cannot pull the user back after a pan during loading',async()=>{
  const {w,view,events}=runtime(), photo=deferred();
  let interact;
  view.watch=(_,cb)=>{interact=cb;return {remove(){}}};
  w.loadSequenceById=async()=>{await photo.promise;w.state.imageId='A'};
  const pending=w.checkUrlForSharedState();await tick();
  interact(true);interact(false);photo.resolve();await pending;
  assert(!events.includes('flight'));
  assert.equal(w._isFlyInActive,false);
  assert.equal(w._sharedStateRestoreComplete,true);
});
test('saved 3D pose applies immediately and camera interruption does not cancel the photo',async()=>{
  const {w,view,events}=runtime();
  view.camera={clone:()=>({})};
  w._startupUrlParameters=new URLSearchParams('mt=3d&pKey=A&lat=1&lng=2&mc=4326,2,1,200,30,45');
  const moves=[];
  view.goTo=async (target,options)=>{moves.push([target,options]);throw Object.assign(Error('stop'),{name:'AbortError'})};
  await w.checkUrlForSharedState();
  assert.equal(moves.length,1);
  assert.equal(moves[0][0].position.z,200);
  assert.equal(moves[0][0].heading,30);
  assert.equal(moves[0][0].tilt,45);
  assert.equal(moves[0][1].animate,false);
  assert(events.includes('bearing'));
  assert.equal(w._isFlyInActive,false);
});
