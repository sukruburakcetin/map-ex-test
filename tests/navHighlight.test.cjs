const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');
function load(rel){const m={exports:{}};new Function('require','module','exports',ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src',rel+'.ts'),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText)(id=>load(path.posix.normalize(path.posix.join(path.posix.dirname(rel),id))),m,m.exports);return m.exports}
const {TileSequenceHighlights,matchesTileFilter,clipTilePath}=load('features/coverage/TileSequenceHighlights');
const {turboTileStyle}=load('utils/turboCoverageUtils');
const style=(filters={})=>turboTileStyle('test',filters,false,[],[]).layers;
const feature=(id,source,coords,extra={})=>({extent:4096,properties:{[source==='image'?'sequence_id':'id']:id,captured_at:Date.UTC(2024,0,1),...extra},loadGeometry:()=>coords});
function setup(options={}){
 const state={selected:[],hover:[],loads:0,decodes:0,created:0,disposed:0,warnings:[],commits:[],tiles:[[8192,8192,14]],zoom:18};
 const features={sequence:[feature('A','sequence',[[{x:100,y:100},{x:200,y:200}]]),feature('B','sequence',[[{x:300,y:100},{x:400,y:200}]])],image:[feature('A','image',[[{x:100,y:100}]]),feature('B','image',[[{x:300,y:100}]]),feature('A','image',[[{x:-1,y:100}]])]};
 const owner=new TileSequenceHighlights();const host={styles:options.styles||style(),tiles:()=>state.tiles,zoom:()=>state.zoom,load:async(tile,signal)=>{state.loads++;return options.load?options.load(tile,signal):new ArrayBuffer(1)},decode:()=>{state.decodes++;return{layers:Object.fromEntries(Object.entries(features).map(([key,f])=>[key,{length:f.length,feature:i=>f[i]}]))}},create:p=>{state.created++;return p},replace:(role,g)=>{state[role]=g.slice();state.commits.push({role,graphics:g.slice()})},dispose:()=>state.disposed++,warn:e=>state.warnings.push(e)};owner.bind(host);return{owner,state,features,host};
}
function trial(t,options={}) {
  t.mock.timers.enable({apis:['setTimeout']})
  const f=setup(options)
  let moving=false,notify,checks=0,id='A'
  f.host.selectedNavigation={
    moving:()=>moving,
    watch:fn=>{notify=fn;return ()=>{notify=null}},
    reconcile:()=>{checks++;void f.owner.select(id)}
  }
  f.owner.bind(f.host)
  return {...f,move:v=>{moving=v;notify()},checks:()=>checks,watching:()=>!!notify}
}
test('keep graphics and hover during motion, reconcile final viewport once',async t=>{
  const {owner,state,move,checks}=trial(t)
  await owner.select('A')
  const old=state.selected[0]
  move(true)
  for(let i=1;i<=20;i++){state.tiles=[[8192+i,8192,14]];await owner.refresh('selected')}
  assert.equal(state.loads,1)
  assert.equal(state.selected[0],old)
  await owner.hover('B')
  assert.equal(state.hover.length,1)
  move(false);t.mock.timers.tick(100);move(true);t.mock.timers.tick(200)
  assert.equal(checks(),0)
  move(false);await owner.select('A');t.mock.timers.tick(124)
  assert.equal(state.loads,2)
  t.mock.timers.tick(1);await owner.refresh('selected')
  assert.equal(checks(),1);assert.equal(state.loads,3)
  assert.notEqual(state.selected[0],old)
})
test('clear, new target and teardown invalidate scheduled work',async t=>{
  const {owner,state,move,checks,watching}=trial(t)
  await owner.select('A');move(true);move(false);await owner.select('B')
  assert.equal(state.selected[0].attributes.sequenceId,'B')
  t.mock.timers.tick(200);assert.equal(checks(),0)
  move(true);move(false);await owner.select(null);t.mock.timers.tick(200)
  assert.equal(checks(),0);assert.equal(state.selected.length,0)
  await owner.select('A');move(true);move(false);owner.detach()
  t.mock.timers.tick(200);assert.equal(checks(),0);assert.equal(watching(),false)
})
test('movement interrupts the pending scan and skips remaining tiles',async t=>{
  let resume,signal
  const {owner,state,move}=trial(t,{load:(_,s)=>new Promise(r=>{signal=s;resume=r})})
  state.tiles.push([8193,8192,14])
  const task=owner.select('A');move(true)
  assert.ok(signal.aborted);resume(new ArrayBuffer(1));await task
  assert.equal(state.loads,1);assert.equal(state.selected.length,0)
})
