const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),test=require('node:test');
const ts=require(process.env.MAPILLARY_TYPESCRIPT || 'typescript');
const source=fs.readFileSync(path.join(__dirname,'../src/features/imagery/SequenceDiagnostics.ts'),'utf8');
const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2021,module:ts.ModuleKind.CommonJS}}).outputText;
function setup(){
  const window={location:{search:'?mlyPerf=1&mly2D=normal'}}, exports={}, events={};
  class Observer{
    static supportedEntryTypes=['long-animation-frame','resource'];
    constructor(fn){this.fn=fn}
    observe({type}){events[type]=rows=>this.fn({getEntries:()=>rows})}
    disconnect(){}
  }
  new Function('exports','window','PerformanceObserver',js)(exports,window,Observer);
  return {window,events,...exports};
}
test('requires explicit trial and disallows interfering experiments',()=>{
 const {readFreezeTrial:read}=setup();
 for(const mode of ['normal','nativeOff','hoverOff','mapOnly'])
   assert.equal(read('?mlyScene=normal&mlyPerf=1&mly2D='+mode),mode);
 for(const q of ['?mly2D=mapOnly','?mlyPerf=1&mly2D=typo','?mlyPerf=1&mly2D=hoverOff&mlyScene=lineOff',
   '?mlyPerf=1&mly2D=normal&mly2D=nativeOff','?mlyPerf=1&mly2D=normal&mlyPrefetch=current'])
   assert.equal(read(q),undefined);
});
test('native trial restores visible layer views and preserves hidden ones',()=>{
 const {hideTrialCoverage}=setup();
 for(const visible of [true,false]){
  const target={visible}, c=new AbortController();
  assert.equal(hideTrialCoverage(target,c.signal)().hidden,true);
  c.abort();assert.equal(target.visible,visible);
 }
 assert.equal(hideTrialCoverage(Object.freeze({visible:true}),new AbortController().signal)().hidden,false);
});
test('reports only observed SDK offsets with bounded sanitized response timing, then resets',()=>{
 const {window,events,SequenceDiagnostics}=setup();
 const d=new SequenceDiagnostics({freezeMode:'normal',view:()=> '2d',snapshot:()=>({}),reset(){},recordLongTask(){}});
 d.sync('A',false,false);
 const start=performance.now()+100;
 const scripts=[78174,139892,33].map(sourceCharPosition=>({startTime:start,duration:60,sourceURL:'https://js.arcgis.com/5.2/core.js',sourceCharPosition}));
 events['long-animation-frame']([{startTime:start,duration:200,scripts}]);
 events.resource([{name:'https://tiles.mapillary.com/maps/vtp/mly1_public/2/14/1/2?access_token=secret',startTime:start-30,responseEnd:start-7,initiatorType:'fetch'}]);
 const r=window.mlyPerf()[0].freeze2D;
 assert.equal(r.response,1);assert.equal(r.scheduler,1);assert.equal(r.eventRows,2);
 assert.equal(r.events[0].closest[0].kind,'coverage');assert.equal(r.events[0].closest[0].deltaMs,-7);
 assert.doesNotMatch(JSON.stringify(r),/secret|mapillary.com/);
 assert.equal(window.mlyPerfReset()[0].freeze2D.response,0);d.clear('A');
});
