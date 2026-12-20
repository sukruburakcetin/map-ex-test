const fs = require('node:fs'), path = require('node:path'), test = require('node:test');
const assert = require('node:assert/strict'), ts = require(process.env.MAPILLARY_TYPESCRIPT || 'typescript');
function compile(file) {
  const fileName = path.join(__dirname,'../src',file);
  const out = ts.transpileModule(fs.readFileSync(fileName,'utf8'), {fileName, reportDiagnostics:true,
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2021,jsx:ts.JsxEmit.React}});
  assert.equal(out.diagnostics.length,0);
  return out.outputText;
}
const prefetch = compile('features/coverage/coverageTilePrefetch.ts');
const diagnostics = compile('features/imagery/SequenceDiagnostics.ts');
function fixture(search) {
  const window = {location:{search}}, timers = [], mod = {};
  new Function('exports','window','setTimeout','clearTimeout',prefetch)(mod,window,
    (fn,ms) => timers.push({fn,ms}), () => {});
  return { p:new mod.CoverageTilePrefetch(), timers, window };
}
test('demand-only default suppresses prediction, planning and timers without allocating production diagnostics',()=>{
  for(const q of ['', '?mlyPrefetch=current', '?mlyPrefetch=conservative', '?mlyPerf=0&mlyPrefetch=current',
    '?mlyPerf=1&mlyPerf=0&mlyPrefetch=current','?mlyPerf=1','?mlyPerf=1&mlyPrefetch=no',
    '?mlyPerf=1&mlyPrefetch=current&mlyPrefetch=disabled']){
    const {p,timers}=fixture(q);
    const view={width:100,height:100};
    assert.equal(p.mode,'disabled');
    assert.equal(p.enabled,false);
    p.sample(view,50,50,10);
    assert.equal(p.target(view,550),undefined);
    p.schedule(assert.fail,assert.fail);
    p.duringUpdate(assert.fail,assert.fail);
    assert.equal(timers.length,0);
    p.resetAudit();
    assert.equal(p.audit?.mode,q.startsWith('?mlyPerf=1') && !q.includes('mlyPerf=0') ? 'disabled' : undefined);
  }
});
test('diagnostic overrides gate both scheduling paths',async()=>{
  for(const mode of ['disabled','current','conservative']){
    const search='?mlyPerf=1&mlyPrefetch='+mode;
    const {p,timers}=fixture(search), view={width:100,height:100};
    p.sample(view,50,50,100);
    assert.equal(p.enabled,mode!=='disabled');
    assert.equal(p.allowPlan(view,599),mode==='current');
    assert.equal(p.allowPlan(view,600),mode!=='disabled');
    assert.equal(p.allowPlan(view,2601),mode==='current');
    const loads=[];
    p.schedule(()=>[[1,2,8],[3,4,14]],async t=>loads.push(t));
    if(mode!=='disabled'){
      assert.equal(timers[0].ms,mode==='current'?150:500);
      await timers.shift().fn();
    }
    assert.equal(loads.length,mode==='current'?2:mode==='disabled'?0:1);
    p.duringUpdate(()=>[1,2,8],async()=>{});
    assert.equal(timers.length,mode==='current'?1:0);
  }
});
test('reports separate layers, cache residency, joins and distinct uses across resets',()=>{
  const {p,window}=fixture('?mlyPerf=1&mlyPrefetch=current'), m={};
  new Function('exports','window',diagnostics)(m,window);
  const a=new ArrayBuffer(10),b=new ArrayBuffer(20),c=new ArrayBuffer(30),d=new ArrayBuffer(40);
  const report=new m.SequenceDiagnostics({snapshot:()=>({}),reset(){},recordLongTask(){},
    resetSchedulerStats:()=>p.resetAudit(),prefetchStats:()=>p.audit.snapshot([['secret',b]])});
  report.sync('test',false,false);
  const old=p.audit;
  for(const bytes of [a,b,c,d]) old.complete(bytes,bytes===d?8:14,0);
  old.use(a,'hover',true,5); old.use(a,'click'); old.use(a,'click'); old.use(d,'click');
  const row=window.mlyPerf()[0].prefetchAudit;
  assert.equal(row.image.completedBytes,60);
  assert.equal(row.image.interactiveBytes,10);
  assert.equal(row.image.joined,1);
  assert.equal(row.image.clickAfterHover,1);
  assert.equal(row.image.unusedResidentBytes,20);
  assert.equal(row.image.unusedOutsideRawCacheBytes,30);
  assert.equal(row.representative.readyBytes,40);
  assert.doesNotMatch(JSON.stringify(row),/secret/);
  window.mlyPerfReset();
  old.complete(new ArrayBuffer(50),14,0);
  p.audit.use(a,'hover');
  assert.equal(window.mlyPerf()[0].prefetchAudit.image.completed,0);
  report.clear('test');
});
