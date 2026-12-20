const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');
const source=name=>fs.readFileSync(path.join(__dirname,'../src',name),'utf8');
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2021}}).outputText;
function load(file,window) {
 const e={};new Function('exports','window',compile(source(file)))(e,window);return e;
}
function setup(search='?mlyPerf=1&mlyOwners=1'){
 const window={location:{search}};
 const {SequenceDiagnostics}=load('features/imagery/SequenceDiagnostics.ts',window);
 const d=new SequenceDiagnostics({snapshot:()=>({}),reset(){},view:()=> '2d',recordLongTask(){}});
 d.sync('main',false,false);
 return {d,window,read:()=>window.mlyPerf()[0].tileOwners};
}
test('requires mlyPerf and explicit owner opt-in',()=>{
 for(const q of ['?mlyOwners=1','?mlyPerf=1','?mlyPerf=1&mlyOwners=0']){
  const {d}=setup(q);assert.equal(d.tileOwners,undefined);d.clear('main');
 }
});
test('widget shares one producer, records roles and cache hits without exposing keys',async()=>{
 const {d,read}=setup();
 const {SharedTileRequests}=load('features/coverage/SharedTileRequests.ts',{});
 const src=ts.createSourceFile('widget.tsx',source('runtime/widget.tsx'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 assert.equal(src.parseDiagnostics.length,0);
 const w=src.statements.find(t=>ts.isClassDeclaration(t)&&t.name.text==='Widget');
 const method=w.members.find(m=>m.name?.getText(src)==='getTurboTileBuffer').getText(src);
 const Runtime=new Function(compile('class Runtime{'+method+'}')+'; return Runtime;')();
 const r=Object.assign(new Runtime(),{_sequenceDiagnostics:d,accessToken:'secret',_tileRequestToken:null,
   _sharedTileRequests:new SharedTileRequests(),_turboTileCache:new Map(),_turboIndexCache:new Map()});
 let finish;
 r.fetchTurboTileBuffer=()=>new Promise(resolve=>finish=resolve);
 const get=owner=>r.getTurboTileBuffer([4321,1234,12],new AbortController().signal,false,undefined,false,false,owner);
 const a=get('selectedHighlight'),b=get('hoverHighlight');
 await new Promise(resolve=>setImmediate(resolve));
 const bytes=new ArrayBuffer(24);finish(bytes);
 await Promise.all([a,b]);r._turboTileCache.set('12/4321/1234',bytes);await get('hoverHighlight');
 const t=read().tiles;
 assert.equal(t['selectedHighlight.regional'].starts,1);
 assert.equal(t['selectedHighlight.regional'].bytes,24);
 assert.equal(t['hoverHighlight.regional'].joined,1);
 assert.equal(t['hoverHighlight.regional'].cached,1);
 assert.equal(t['hoverHighlight.regional'].starts,0);
 assert.doesNotMatch(JSON.stringify(read()),/secret|4321|1234/);
 d.clear('main');
});
test('distinguishes aborted, repeated, moving and late work, resets per session',async()=>{
 const {d,read,window}=setup(),o=d.tileOwners,c=new AbortController();
 const k='14/20/31',name='pointPick';
 o.watch(name,k,c.signal,new Promise(()=>{}));d.frameAction('navigationStart');c.abort();
 const next=new AbortController();
 o.watch(name,k,next.signal,Promise.resolve(new ArrayBuffer(100)));
 o.index(name,true,false,next.signal,Promise.resolve());
 d.frameAction('navigationEnd');d.frameAction('navigationStart');
 for(const action of ['layerOrder','layerOrder','layerReorder','layerReorder'])d.frameAction(action);
 await Promise.resolve();
 const r=read(),t=r.tiles['pointPick.image'];
 assert.equal(t.aborted,1);assert.equal(t.abortedAcrossNavigation,1);
 assert.equal(t.afterAbortWithin5s,1);assert.equal(t.startedMoving,1);
 assert.equal(t.completedAcrossNavigation,1);assert.equal(t.repeatBytes,100);
 assert.equal(r.indexes.pointPick.readyAcrossNavigation,1);
 assert.deepEqual(r.layerOrder,{checks:2,changed:1,calls:2});
 window.mlyPerfReset();o.demand(name,k,true);
 assert.deepEqual(read().tiles,{});d.clear('main');
});
