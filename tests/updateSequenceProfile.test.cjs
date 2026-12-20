/** Current profile workflow with controlled route/controller completion and live view changes. */
const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');
const root=path.resolve(__dirname,'..'),compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
const source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n'),sf=ts.createSourceFile('widget.tsx',source,99,true,4),widget=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='Widget'),member=name=>widget.members.find(n=>n.name?.getText(sf)===name).getText(sf);

const m={exports:{}};new Function('module','exports',compile(fs.readFileSync(root+'/src/features/elevation/updateSequenceProfile.ts','utf8')))(m,m.exports);
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject}};
const flush=()=>new Promise(r=>setImmediate(r));
const route=[{id:'A',lon:1,lat:2},{id:'B',lon:3,lat:4}];
function fixture({cold=false,holdUpdate=false,enabled=true,state={},images=route,fail=null}={}){
 const trace=[],routeGate=deferred(),updateGate=deferred(),local={sequenceId:'S',isElevationProfileActive:true,jimuMapView:{view:{id:'view-A'}},...state};let complete=cold?null:images,current,flag=enabled;
 const record=(name,...args)=>{trace.push([name,...args]);if(fail===name)throw 'failed '+name};
 const Runtime=new Function('updateSequenceProfile','console',compile('class Runtime{'+(member('_sequenceProfileHost')+'\n'+member('updateElevationProfile'))+'};return Runtime;'))(m.exports.updateSequenceProfile,{warn:(...args)=>record('warn',...args)});
 const w=new Runtime();Object.defineProperty(w,'state',{get(){record('state');return local}});w.props={config:{}};Object.defineProperty(w.props.config,'enableElevationProfile',{get(){record('enabled',flag);return flag}});
 w._liveSequenceFrames={};Object.defineProperty(w._liveSequenceFrames,'complete',{get(){record('complete',complete?.length);return complete}});
 w.ensureFullSequenceRoute=()=>{record('route');return routeGate.promise};w.clearElevationProfile=()=>record('clear');w.setState=patch=>{record('publish',structuredClone(patch));Object.assign(local,patch)};
 w._t=key=>{record('translate',key);return 'translated'};w.showToast=(...args)=>record('toast',...args);
 w.ensureElevationProfileOwner=()=>{record('owner');return{update:(view,images,isCurrent)=>{record('update',view.id,images.map(i=>i.id));assert.equal(images,complete);current=isCurrent;return holdUpdate?updateGate.promise:Promise.resolve()}}};
 w.updateProfileIndicator=()=>record('indicator');
 return{w,trace,local,routeGate,updateGate,run:()=>w.updateElevationProfile(),complete:value=>complete=value,enabled:value=>flag=value,current:()=>current};
}
function effects(f) {
 return f.trace.map(([name])=>name).filter(name=>!['state','enabled'].includes(name));
}
async function exercise(action,options) {
 const f=fixture(options);
 await action(f);
 return f;
}
function unavailable(f) {
 assert.deepEqual(effects(f).slice(-4),['clear','publish','translate','toast']);
 assert.equal(f.local.isElevationProfileActive,false);
 assert.deepEqual(f.trace.at(-2),['translate','appElevationProfileUnavailable']);
 assert.deepEqual(f.trace.at(-1),['toast','translated',4000]);
}
for(const [name,options] of [['disabled',{enabled:false}],['nonboolean config',{enabled:'true'}],['inactive',{state:{isElevationProfileActive:false}}],['no view',{state:{jimuMapView:null}}],['no sequence',{state:{sequenceId:null}}]])test(name+' starts no route or controller work',()=>exercise(async f=>{await f.run();assert(!f.trace.some(e=>['route','owner'].includes(e[0])))},options));
test('warm route is borrowed without enumeration or another route request',()=>exercise(async f=>{await f.run();assert(!f.trace.some(e=>e[0]==='route'));assert.deepEqual(effects(f),['complete','complete','owner','update','indicator'])}));
test('cold route waits before controller creation',()=>exercise(async f=>{const task=f.run();assert(f.trace.some(e=>e[0]==='route'));assert(!f.trace.some(e=>e[0]==='owner'));f.complete(route);f.routeGate.resolve();await task;assert.deepEqual(effects(f),['complete','route','complete','owner','update','indicator']);assert(f.trace.some(e=>e[0]==='update'))},{cold:true}));
test('route completion without a snapshot disables the profile and explains why',()=>exercise(async f=>{const task=f.run();f.routeGate.resolve();await task;unavailable(f);assert(!f.trace.some(e=>e[0]==='owner'))},{cold:true}));
for(const kind of ['sequence','view','active'])test(kind+' change while route loads rejects the stale profile',()=>exercise(async f=>{const task=f.run();if(kind==='sequence')f.local.sequenceId='T';if(kind==='view')f.local.jimuMapView={view:{id:'view-B'}};if(kind==='active')f.local.isElevationProfileActive=false;f.complete(route);f.routeGate.resolve();await task;assert.deepEqual(effects(f),['complete','route']);assert(!f.trace.some(e=>e[0]==='owner'))},{cold:true}));
for(const images of [[],route.slice(0,1)])test('short route clears, disables and notifies: '+images.length,()=>exercise(async f=>{await f.run();assert.equal(f.local.isElevationProfileActive,false);assert.deepEqual(f.trace.filter(e=>['clear','publish','toast'].includes(e[0])).map(e=>e[0]),['clear','publish','toast'])},{images}));
test('disabled config after route loading prevents controller startup',()=>exercise(async f=>{const task=f.run();f.enabled(false);f.complete(route);f.routeGate.resolve();await task;assert.deepEqual(effects(f),['complete','route'])},{cold:true}));
for(const change of ['enabled','active','view','sequence'])test('controller current predicate tracks '+change,()=>exercise(async f=>{await f.run();assert.equal(f.current()(),true);if(change==='enabled')f.enabled(false);if(change==='active')f.local.isElevationProfileActive=false;if(change==='view')f.local.jimuMapView={view:{id:'view-B'}};if(change==='sequence')f.local.sequenceId='T';assert.equal(f.current()(),false)}));
test('indicator publication is cancelled after a view change',()=>exercise(async f=>{const task=f.run();f.local.jimuMapView={view:{id:'view-B'}};f.updateGate.resolve();await task;assert.deepEqual(effects(f),['complete','complete','owner','update'])},{holdUpdate:true}));
test('route failure retains warning and skips controller',()=>exercise(async f=>{const task=f.run();f.routeGate.reject('route failed');await task;assert.equal(effects(f).at(-5),'warn');unavailable(f);assert(!f.trace.some(e=>e[0]==='owner'))},{cold:true}));
test('controller rejection retains warning and skips indicator',()=>exercise(async f=>{const task=f.run();f.updateGate.reject('update failed');await task;assert.equal(effects(f).at(-5),'warn');unavailable(f);assert(!f.trace.some(e=>e[0]==='indicator'))},{holdUpdate:true}));
for(const fail of ['complete','owner','update','indicator'])test(fail+' synchronous failure stays inside the workflow warning boundary',()=>exercise(async f=>{await f.run();assert.equal(effects(f).at(-5),'warn');unavailable(f)},{fail}));
for(const fail of ['clear','publish','translate','toast'])test('short-route '+fail+' failure retains partial state and warning',()=>exercise(async f=>{await f.run();assert.equal(f.trace.at(-1)[0],'warn');assert.equal(effects(f).filter(x=>x===fail).length,1);assert.equal(f.local.isElevationProfileActive,['clear','publish'].includes(fail))},{fail,images:[]}));
for(const fail of ['state','enabled'])test(fail+' initial failure remains outside the warning boundary',()=>exercise(async f=>{await assert.rejects(f.run(),error=>error==='failed '+fail);assert(!f.trace.some(e=>e[0]==='warn'))},{fail}));
test('repeated warm updates retain controller reuse delegation',()=>exercise(async f=>{await f.run();await f.run();assert.equal(f.trace.filter(e=>e[0]==='update').length,2)}));
test('retryable layer startup retries once without requesting the route again',async()=>{
 const f=fixture();
 let calls=0;
 f.w.ensureElevationProfileOwner=()=>({update:async()=>{
   if(++calls===1)throw Object.assign(new Error('pending'),{name:'view:no-layerview-for-layer'});
 }});
 await f.run();
 assert.equal(calls,2);
 assert.deepEqual(effects(f),['complete','complete','indicator']);
});
test('a failed controller result reports unavailable without publishing an indicator',async()=>{
 const f=fixture({holdUpdate:true});
 const task=f.run();
 f.updateGate.resolve(false);
 await task;
 unavailable(f);
 assert(!effects(f).includes('indicator'));
});
test('widget returns the exact workflow promise with a stable host',()=>{const code=member('_sequenceProfileHost')+'\n'+member('updateElevationProfile');let host;const promise=Promise.resolve();const Runtime=new Function('updateSequenceProfile',compile('class Runtime{'+code+'};return Runtime;'))(value=>{if(host)assert.equal(host,value);host=value;return promise});const w=new Runtime();assert.equal(w.updateElevationProfile(),promise);assert.equal(w.updateElevationProfile(),promise)});
