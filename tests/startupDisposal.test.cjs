const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),sf=ts.createSourceFile('widget.tsx',source,99,true,4),widget=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='Widget');
const names=['componentDidMount','disposeStartupResources','preloadTrafficSignOptions','preloadObjectOptions','preloadDetectionOptions','_detectionThumbnails','checkFiltersLoaded'];const members=widget.members.filter(n=>n.name&&names.includes(n.name.getText(sf))).map(n=>n.getText(sf)).join('\n');
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};const flush=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
function fixture(){const timers=new Map(),events=[],nodes=[],listeners=[],abort=new AbortController();let id=0;
 const document={addEventListener:(...args)=>listeners.push(args),head:{appendChild:n=>nodes.push(n)},body:{appendChild:n=>nodes.push(n)},createElement:tag=>({tag,style:{},remove(){const i=nodes.indexOf(this);if(i>=0)nodes.splice(i,1);}})};
 const data=deferred();
 const context={AbortController,document,window:{addEventListener:(...args)=>listeners.push(args)},ResizeObserver:class{constructor(){events.push('observer');}observe(){}},overrideStyles:'test',setTimeout:fn=>{timers.set(++id,fn);return id;},clearTimeout:key=>timers.delete(key),loadSpriteMetadata:()=>data.promise,deferredSpriteThumbnails:()=>{events.push('thumbnail factory');return async()=>new Map();}};
 const code=ts.transpileModule('class Fixture{'+members+'};return Fixture;',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;const Fixture=new Function(...Object.keys(context),code)(...Object.values(context)),w=require('./helpers/widgetStartupSource.cjs').install(new Fixture(),context);
 Object.assign(w,{_startupDisposed:false,_startupRevision:0,_startupAbort:abort,_spritePreloadTimer:null,_introDismissTimer:null,_overrideStyleSheet:null,props:{config:{}},state:{},viewerContainer:{current:null},spriteUrls:{TRAFFIC_SIGNS:'local/signs',OBJECTS:'local/objects'}});
 for(const name of ['syncSequenceDiagnostics','updateOrganizationName','installCoverageAlignmentDiagnostic','initializePlacesLifecycle','initMapillaryLayer','initMapillaryTrafficSignsLayer','initMapillaryObjectsLayer','restoreSequenceCache','loadFieldNotesFromStorage','syncSharedFieldNotes','ensureAlwaysOnCoverageLayer','syncMapLegendLayer'])w[name]=()=>events.push(name);
 w.ensureArcGISModules=async()=>{};w.setState=patch=>{events.push('state');Object.assign(w.state,patch);};return {w,timers,events,nodes,listeners,data};}
for(const wait of ['modules','username'])test('unmount during '+wait+' wait prevents later resources from attaching',async()=>{const f=fixture(),pending=deferred();if(wait==='modules')f.w.ensureArcGISModules=()=>pending.promise;else{f.w.props.config.turboCreator='someone';f.w.getUserIdFromUsername=()=>pending.promise;}const mounting=f.w.componentDidMount();await flush();const before={events:f.events.length,listeners:f.listeners.length};f.w.disposeStartupResources();pending.resolve(123);await mounting;assert.equal(f.events.length,before.events);assert.equal(f.listeners.length,before.listeners);assert.equal(f.nodes.length,0);assert.equal(f.timers.size,0);assert(f.w._startupAbort.signal.aborted);});
test('dispose cancels deferred preload and removes only this instance stylesheet',async()=>{const f=fixture();await f.w.componentDidMount();assert.equal(f.timers.size,1);const sheet=f.w._overrideStyleSheet,foreign={tag:'style'};f.nodes.push(foreign);assert(f.nodes.includes(sheet));f.w.disposeStartupResources();assert(!f.nodes.includes(sheet));assert(f.nodes.includes(foreign));assert.equal(f.timers.size,0);assert.equal(f.w._overrideStyleSheet,null);f.w.disposeStartupResources();});
for(const name of ['preloadTrafficSignOptions','preloadObjectOptions'])test(name+' ignores late metadata after disposal',async()=>{const f=fixture(),pending=f.w[name]();f.w.disposeStartupResources();f.data.resolve({code:{}});await pending;assert(!f.events.includes('thumbnail factory'));assert(!f.events.includes('state'));});
test('intro dismissal is cancelled and cannot update disposed widget',()=>{const f=fixture();f.w.state={trafficSignsOptions:[{},{}],objectsOptions:[{},{}]};f.w.checkFiltersLoaded();assert.equal(f.timers.size,1);const late=[...f.timers.values()][0],before=f.events.length;f.w.disposeStartupResources();assert.equal(f.timers.size,0);late();assert.equal(f.events.length,before);});
test('unmount invalidates startup before the rest of its teardown',()=>{const unmount=widget.members.find(n=>n.name?.getText(sf)==='componentWillUnmount');const calls=unmount.body.statements.map(s=>s.getText(sf));
 const dispose=calls.indexOf('this.disposeStartupResources();');
 assert.ok(dispose>=0);
 assert.ok(calls.findIndex(s=>s.startsWith('unmountWidget('))>dispose);
 assert.deepEqual(calls.slice(0,dispose),['this.obstacleAnalysis?.dispose();','this.poses?.clear();','this.chase?.stop();','this.tomography?.reset();','this.cloudScan?.reset();','this.semanticController?.dispose();','this.lassoJob?.abort?.();','this.lassoJob=undefined;','this.syncLassoPopup(true);','this.photoOutlineWatch?.remove();','this.sceneOutlines?.remove();','this.sceneOutlines=undefined;','this.stopGpu?.();','if (this.compareTimer !== undefined) clearTimeout(this.compareTimer);','this._fullscreenTransition = undefined;','this._turboTileCache.clear();','this._tileWorker?.clear();',"if (this._sceneTrial === 'sceneOnly') { this.clearSequenceDiagnostics(); return; }"]);});
function spriteUtils(){const timers=[],m={exports:{}},code=ts.transpileModule(fs.readFileSync(root+'/src/utils/spriteUtils.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;new Function('module','exports','setTimeout',code)(m,m.exports,fn=>{timers.push(fn);return timers.length;});return {...m.exports,timers};}
test('sprite chunk cancellation stops before the first crop',async()=>{const utils=spriteUtils(),abort=new AbortController(),seen=[];abort.abort();utils.processInChunks([1,2],1,item=>seen.push(item),()=>seen.push('done'),abort.signal);await flush();assert.deepEqual(seen,[]);assert.equal(utils.timers.length,0);});
test('sprite cancellation during a pending crop prevents continuation and completion',async()=>{const utils=spriteUtils(),abort=new AbortController(),gate=deferred(),seen=[];utils.processInChunks([1,2],1,item=>{seen.push(item);return gate.promise;},()=>seen.push('done'),abort.signal);abort.abort();gate.resolve('cropped');await flush();assert.deepEqual(seen,[1]);assert.equal(utils.timers.length,0);});
test('sprite cancellation between chunks leaves remaining crops and completion untouched',async()=>{const utils=spriteUtils(),abort=new AbortController(),seen=[];utils.processInChunks([1,2],1,item=>{seen.push(item);return item;},()=>seen.push('done'),abort.signal);await flush();assert.equal(utils.timers.length,1);abort.abort();await utils.timers.shift()();assert.deepEqual(seen,[1]);});
test('normal chunk processing retains ordering and exactly one completion',async()=>{const utils=spriteUtils(),seen=[];utils.processInChunks([1,2,3],2,item=>item*2,items=>seen.push(items));await flush();while(utils.timers.length){await utils.timers.shift()();await flush();}assert.deepEqual(seen,[[2,4,6]]);});

test('a development remount starts fresh and stale first-mount work cannot attach later',async()=>{const f=fixture(),first=deferred();let calls=0;f.w.ensureArcGISModules=()=>++calls===1?first.promise:Promise.resolve();const old=f.w.componentDidMount();await flush();const oldSignal=f.w._startupAbort.signal;f.w.disposeStartupResources();await f.w.componentDidMount();assert.notEqual(f.w._startupAbort.signal,oldSignal);assert(oldSignal.aborted);const before={events:f.events.length,nodes:f.nodes.length,listeners:f.listeners.length,timers:f.timers.size};first.resolve();await old;assert.equal(f.events.length,before.events);assert.equal(f.nodes.length,before.nodes);assert.equal(f.listeners.length,before.listeners);assert.equal(f.timers.size,before.timers);f.w.disposeStartupResources();});

test('an attached layer releases the intro while both catalogs are empty', async () => {
  const {w} = fixture();
  w.state.showIntro = true;
  w._introCoverageAttached = () => true;
  await w.componentDidMount();
  assert.equal(w.state.filtersLoaded, true);
  w.disposeStartupResources();
});
test('missing layer fallback dismisses without reporting readiness', () => {
  const {w,timers} = fixture();
  w.state.showIntro = true;
  w.tooltipDiv = {};
  w._introCoverageAttached = () => false;
  w.checkFiltersLoaded();
  assert.equal(w.state.showIntro, true);
  timers.get(w._introDismissTimer)();
  assert.equal(w.state.showIntro, false);
  assert(!w.state.filtersLoaded);
});
