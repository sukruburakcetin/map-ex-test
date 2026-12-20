const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');
const source=fs.readFileSync(path.join(__dirname,'../src/runtime/widget.tsx'),'utf8'),sf=ts.createSourceFile('widget.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),widget=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='Widget'),method=widget.members.find(m=>m.name?.getText(sf)==='enableTurboCoverageLayer').getText(sf);const code=ts.transpileModule('class Runtime{'+method+'}\nreturn Runtime;',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;const Runtime=new Function('LAYER_IDS',code)({COVERAGE_VT:'coverage'});
function deferred(){let resolve;const promise=new Promise(r=>resolve=r);return{promise,resolve};}const tick=()=>new Promise(r=>setImmediate(r));
function fixture(){const w=new Runtime(),layer={destroyed:false},view={map:{findLayerById:()=>layer},destroyed:false};Object.assign(w,{state:{turboModeActive:true,jimuMapView:{view},turboFilterUsername:'',turboColorByDate:false},props:{config:{}},accessToken:'test',_turboRequestCount:0,_turboLoadTask:Promise.resolve(),turboCoverageLayer:layer,filters:{},calls:[],finishes:0,helps:0,canInitializeCoverage:()=>true,getTurboFilters(){return this.filters;},clearTurboHoverDetails(){},beginTurboLoading(){},finishTurboLoading(){this.finishes++;},showTurboInteractionHelp(){this.helps++;},updateTurboPickWarning(){},loadTurboCoverageLayer(username,id,controller){const d=deferred();this.calls.push({username,id,controller,...d});return d.promise;}});return w;}
test('cold startup and repeated stationary events share one pending load without aborting it',async()=>{const w=fixture(),first=w.enableTurboCoverageLayer();await tick();const others=Array.from({length:20},()=>w.enableTurboCoverageLayer());await tick();assert.equal(w.calls.length,1);assert.equal(w._turboRequestCount,1);assert.equal(w.calls[0].controller.signal.aborted,false);w.calls[0].resolve();await Promise.all([first,...others]);assert.equal(w.finishes,1);assert.equal(w.helps,1);assert.equal(w._turboCoveragePending,null);});
test('changed filters cancel the old task and retain the newer pending owner',async()=>{const w=fixture(),a=w.enableTurboCoverageLayer();await tick();w.filters={isPano:true};const b=w.enableTurboCoverageLayer();assert(w.calls[0].controller.signal.aborted);const newer=w._turboCoveragePending;w.calls[0].resolve();await a;await tick();assert.equal(w._turboCoveragePending,newer);assert.equal(w.calls.length,2);w.calls[1].resolve();await b;assert.equal(w.finishes,1);assert.equal(w._turboCoveragePending,null);});
test('resolving the creator ID does not change the input identity of a pending task',async()=>{const w=fixture();w.state.turboFilterUsername='user';const a=w.enableTurboCoverageLayer();await tick();w.filters={creatorId:42};const b=w.enableTurboCoverageLayer('user');assert.equal(w._turboRequestCount,1);w.calls[0].resolve();await Promise.all([a,b]);});
for(const kind of ['username','color','token','view','map','aborted'])test(`${kind} change starts a distinct task`,async()=>{const w=fixture(),a=w.enableTurboCoverageLayer();await tick();if(kind==='username')w.state.turboFilterUsername='other';if(kind==='color')w.state.turboColorByDate=true;if(kind==='token')w.accessToken='replacement';if(kind==='view')w.state.jimuMapView={view:{...w.state.jimuMapView.view}};if(kind==='map')w.state.jimuMapView.view.map={findLayerById:()=>w.turboCoverageLayer};if(kind==='aborted')w._turboAbortController.abort();const b=w.enableTurboCoverageLayer();assert.equal(w._turboRequestCount,2);w.calls[0].resolve();await a;await tick();assert.equal(w.calls.length,2);w.calls[1].resolve();await b;});
test('settled loads can be retried rather than remaining permanently memoized',async()=>{const w=fixture(),a=w.enableTurboCoverageLayer();await tick();w.calls[0].resolve();await a;const b=w.enableTurboCoverageLayer();await tick();assert.equal(w.calls.length,2);w.calls[1].resolve();await b;});

function creatorResolver(fetch) {
  const code = fs.readFileSync(path.join(__dirname, '../src/features/coverage/creatorLookup.ts'), 'utf8');
  const graph={};
 new Function('exports','fetch',ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src/services/mapillary/graphJson.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(graph,fetch);
 const mod = {};
  new Function('exports','require','fetch',ts.transpileModule(code, {
    compilerOptions: {target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}
  }).outputText)(mod, id => id.endsWith('graphJson') ? graph : ({GRAPH_API:{BASE:'https://fixture.invalid'}}), fetch);
  return mod.resolveCreatorId;
}
test('creator lookup joins within a widget and stale token completions cannot overwrite cache', async () => {
  const requests = [], cache = new Map();
  const resolve = creatorResolver(() => {
    const task = deferred();
    requests.push(task);
    return task.promise;
  });
  const response = id => ({ok:true,json:async()=>({data:[{creator:{id}}]})});
  const old = resolve('demo','old',cache), joined = resolve('demo','old',cache);
  const next = resolve('demo','new',cache);
  assert.equal(requests.length,2);
  requests[1].resolve(response(2));
  assert.equal(await next,2);
  requests[0].resolve(response(1));
  assert.deepEqual(await Promise.all([old,joined]),[1,1]);
  assert.equal(await resolve('demo','new',cache),2);
  assert.equal(requests.length,2);
});
test('failed creator transport releases the pending slot and negative responses stay cached', async () => {
  let count = 0;
  const cache = new Map();
  const resolve = creatorResolver(async () => {
    if (++count === 1) throw Error('offline');
    return {ok:false};
  });
  for (let i=0;i<3;i++) assert.equal(await resolve('demo','token',cache),null);
  assert.equal(count,2);
});
