const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');
function load(){const m={exports:{}};new Function('module','exports',ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src/features/coverage/CoverageHoverResume.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(m,m.exports);return m.exports.CoverageHoverResume;}const CoverageHoverResume=load();
function setup(){const view={},jobs=new Map(),calls=[];let id=0,available=true;const owner=new CoverageHoverResume(view,()=>available,p=>calls.push(p),{request:fn=>{jobs.set(++id,fn);return id},cancel:key=>jobs.delete(key)});return{view,owner,calls,jobs,available:v=>available=v,flush(){const work=[...jobs.values()];jobs.clear();work.forEach(fn=>fn())}};}
test('one successful ready revision replays the latest pointer exactly once',()=>{const x=setup();x.owner.move({x:1,y:2});x.owner.move({x:3,y:4});x.owner.ready(x.view,1);x.owner.ready(x.view,1);assert.equal(x.jobs.size,1);x.flush();assert.deepEqual(x.calls,[{x:3,y:4,native:undefined}]);x.owner.ready(x.view,1);x.flush();assert.equal(x.calls.length,1)});
test('a new real pointer event cancels the queued replay',()=>{const x=setup();x.owner.move({x:1,y:2});x.owner.ready(x.view,1);x.owner.move({x:5,y:6});x.flush();assert.equal(x.calls.length,0);x.owner.ready(x.view,2);x.flush();assert.equal(x.calls[0].x,5)});
test('leaving or clicking forgets the position; disposal prevents later replay',()=>{for(const action of ['leave','dispose']){const x=setup();x.owner.move({x:1,y:2});x.owner.ready(x.view,1);x.owner[action]();x.flush();x.owner.ready(x.view,2);x.flush();assert.equal(x.calls.length,0);assert.equal(x.jobs.size,0)}});
test('wrong views and superseded readiness notifications cannot replace a current replay',()=>{const x=setup();x.owner.move({x:1,y:2});x.owner.ready({},1);assert.equal(x.jobs.size,0);x.owner.ready(x.view,3);x.owner.ready(x.view,2);x.flush();assert.equal(x.calls.length,1)});
test('current readiness is checked when the queued work runs, without polling',()=>{const x=setup();x.owner.move({x:1,y:2});x.owner.ready(x.view,1);x.available(false);x.flush();assert.equal(x.calls.length,0);assert.equal(x.jobs.size,0);x.available(true);x.owner.ready(x.view,1);x.flush();assert.equal(x.calls.length,0);x.owner.ready(x.view,2);x.flush();assert.equal(x.calls.length,1)});
test('stored pointer coordinates are snapshots and do not retain the native event',()=>{const x=setup(),native={clientX:11,clientY:22,target:{private:'node'},buttons:1},point={x:1,y:2,native};x.owner.move(point);point.x=100;native.clientX=100;x.owner.ready(x.view,1);x.flush();assert.equal(x.calls[0].x,1);assert.equal(x.calls[0].native.clientX,11);assert.equal(x.calls[0].native.target,undefined)});
test('readiness without a pointer and invalid coordinates schedule nothing',()=>{const x=setup();x.owner.ready(x.view,1);x.owner.move({x:NaN,y:2});x.owner.ready(x.view,2);assert.equal(x.jobs.size,0)});

test('mouse velocity requires fresh contiguous samples and ignores replays, touch and drag',()=>{
 const {owner}=setup();
 const move=(x,timeStamp,pointerType='mouse',buttons=0)=>owner.move({x,y:0,native:{pointerType,buttons,timeStamp}},true);
 assert.equal(move(1,10),undefined);
 assert.equal(move(2,26),120);
 assert.equal(move(3,42),70);
 assert.equal(move(10,58),120);
 assert.equal(move(30,74),200);
 assert.equal(move(50,174),undefined);
 assert.equal(move(70,190,'touch'),undefined);
 assert.equal(move(90,206),undefined);
 assert.equal(move(110,222,'mouse',1),undefined);
 assert.equal(move(130,238),undefined);
 assert.equal(move(150,238),undefined);
 assert.equal(owner.move({x:130,y:10},true),undefined);
 assert.equal(move(170,254),undefined);
 owner.leave();assert.equal(move(190,270),undefined);
});
