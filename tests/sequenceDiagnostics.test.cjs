const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');
const root=path.resolve(__dirname,'..'),compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
const originalMethods="  private clearSequenceDiagnostics() {\n    this._sequenceLongTaskObserver?.disconnect(); this._sequenceLongTaskObserver = null;\n    const registry = typeof window === 'undefined' ? undefined : (window as any).__mapillarySequencePerformance;\n    if (registry && registry[this.props.id] === this._sequenceDiagnosticsEntry) delete registry[this.props.id];\n    this._sequenceDiagnosticsEntry = null;\n  }\n\n  private syncSequenceDiagnostics() {\n    this.clearSequenceDiagnostics();\n    if (!this.props.config.debugMode || this.props.state === 'CLOSED' || typeof window === 'undefined') return;\n    const registry = (window as any).__mapillarySequencePerformance ??= Object.create(null);\n    const entry = { snapshot: () => this.sequenceDiagnosticsSnapshot(), reset: () => { this._sequencePerformance.reset(); this._nearbyDiscovery?.resetStats(); } };\n    registry[this.props.id] = entry; this._sequenceDiagnosticsEntry = entry;\n    if (typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes?.includes('longtask')) {\n      this._sequenceLongTaskObserver = new PerformanceObserver(list => {\n        for (const task of list.getEntries()) this._sequencePerformance.recordLongTask(task.duration);\n      });\n      this._sequenceLongTaskObserver.observe({ type: 'longtask', buffered: false });\n    }\n  }\n";
const moduleSource=fs.readFileSync(root+'/src/features/imagery/SequenceDiagnostics.ts','utf8');
function fixture(kind,options={}){
 const trace=[],observers=[],browser=options.noWindow?undefined:{};let value=1;
 class Observer {static supportedEntryTypes=options.noSupport?['resource']:options.noTypes?undefined:['longtask'];constructor(callback){this.callback=callback;this.number=observers.length;observers.push(this);trace.push(['create',this.number]);}observe(options){trace.push(['observe',this.number,options]);}disconnect(){trace.push(['disconnect',this.number]);}}
 const host={snapshot:()=>{trace.push(['snapshot',value]);return {value};},reset:()=>{trace.push(['reset',value]);value++;},recordLongTask:duration=>trace.push(['longtask',duration])};
 const observerType=options.noObserver?undefined:Observer;
 const m={exports:{}};new Function('module','exports','window','PerformanceObserver',compile(moduleSource))(m,m.exports,browser,observerType);
 let runtime;
 if(kind==='original'){
  const Runtime=new Function('window','PerformanceObserver',compile('class Runtime{'+originalMethods+'};return Runtime;'))(browser,observerType);runtime=new Runtime();runtime._sequenceDiagnosticsEntry=null;runtime._sequenceLongTaskObserver=null;runtime.props={id:'A',config:{debugMode:true}};runtime.sequenceDiagnosticsSnapshot=host.snapshot;runtime._sequencePerformance={reset:host.reset,recordLongTask:host.recordLongTask};
 }else runtime=new m.exports.SequenceDiagnostics(host);
 const sync=(enabled=true,closed=false,id='A')=>{if(kind==='original'){runtime.props={id,config:{debugMode:enabled},state:closed?'CLOSED':'OPENED'};runtime.syncSequenceDiagnostics();}else runtime.sync(id,enabled,closed);};
 const clear=(id='A')=>{if(kind==='original'){runtime.props.id=id;runtime.clearSequenceDiagnostics();}else runtime.clear(id);};
 return {trace,browser,observers,sync,clear,host,owner:m.exports.SequenceDiagnostics,registry:()=>browser?.__mapillarySequencePerformance,state:()=>({trace:structuredClone(trace),keys:Object.keys(browser?.__mapillarySequencePerformance||{}),nullPrototype:browser?.__mapillarySequencePerformance?Object.getPrototypeOf(browser.__mapillarySequencePerformance)===null:null}),emit:(index,durations)=>observers[index].callback({getEntries:()=>durations.map(duration=>({duration}))})};
}
const scenarios={
 enabled:f=>{f.sync();assert.equal(f.observers.length,1);assert.equal(Object.getPrototypeOf(f.registry()),null);},
 disabled:f=>{f.sync(false);assert.equal(f.registry(),undefined);},
 closed:f=>{f.sync(true,true);assert.equal(f.registry(),undefined);},
 noWindow:f=>{f.sync();assert.equal(f.observers.length,0);},
 noObserver:f=>{f.sync();assert(f.registry().A);assert.equal(f.observers.length,0);},
 noSupport:f=>{f.sync();assert(f.registry().A);assert.equal(f.observers.length,0);},
 noTypes:f=>{f.sync();assert(f.registry().A);assert.equal(f.observers.length,0);},
 callbacks:f=>{f.sync();assert.deepEqual(f.registry().A.snapshot(),{value:1});f.registry().A.reset();assert.deepEqual(f.registry().A.snapshot(),{value:2});},
 longtasks:f=>{f.sync();f.emit(0,[10,75,120]);},
 emptyLongtasks:f=>{f.sync();f.emit(0,[]);},
 clear:f=>{f.sync();f.clear();assert(!f.registry().A);},
 clearTwice:f=>{f.sync();f.clear();f.clear();assert.equal(f.trace.filter(x=>x[0]==='disconnect').length,1);},
 resync:f=>{f.sync();const first=f.registry().A;f.sync();assert.notEqual(f.registry().A,first);assert.equal(f.observers.length,2);},
 disableAfterEnable:f=>{f.sync();f.sync(false);assert(!f.registry().A);},
 closeAfterEnable:f=>{f.sync();f.sync(true,true);assert(!f.registry().A);},
 preserveReplacement:f=>{f.sync();const replacement={sentinel:true};f.registry().A=replacement;f.clear();assert.equal(f.registry().A,replacement);},
 preserveOtherWidget:f=>{f.sync();f.registry().B={sentinel:true};f.clear();assert.deepEqual(f.registry().B,{sentinel:true});},
 preserveExistingRegistry:f=>{f.browser.__mapillarySequencePerformance={B:{sentinel:true}};f.sync();assert(f.registry().B.sentinel);f.clear();},
};
for(const [name,scenario] of Object.entries(scenarios))test('unchanged diagnostic lifecycle: '+name,()=>{
 const results=[];for(const kind of ['original','extracted']){const options={};if(['noWindow','noObserver','noSupport','noTypes'].includes(name))options[name]=true;const f=fixture(kind,options);scenario(f);results.push(f.state());}assert.deepEqual(results[1],results[0]);
});
test('widget delegates current gates and keeps snapshot/reset callbacks live',()=>{
 const f=fixture('extracted'),source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),sf=ts.createSourceFile('widget.tsx',source,99,true,4),widget=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='Widget');
 const names=['_sequenceDiagnostics','clearSequenceDiagnostics','syncSequenceDiagnostics'],members=widget.members.filter(n=>n.name&&names.includes(n.name.getText(sf))).map(n=>n.getText(sf)).join('\n');
 let graphResets=0;const Runtime=new Function('SequenceDiagnostics','resetGraphStats',compile('class Runtime{'+members+'};return Runtime;'))(f.owner,()=>graphResets++),w=new Runtime();let snapshot=1,resets=0,nearbyResets=0;w.props={id:'A',config:{debugMode:false},state:'OPENED'};w.sequenceDiagnosticsSnapshot=()=>({snapshot});w._sequencePerformance={reset:()=>resets++,recordLongTask:f.host.recordLongTask};w.syncSequenceDiagnostics();assert(!f.registry());w.props.config.debugMode=true;w.syncSequenceDiagnostics();assert.deepEqual(f.registry().A.snapshot(),{snapshot:1});snapshot=2;assert.deepEqual(f.registry().A.snapshot(),{snapshot:2});f.registry().A.reset();assert.equal(resets,1);w._nearbyDiscovery={resetStats:()=>nearbyResets++};f.registry().A.reset();assert.equal(nearbyResets,1);assert.equal(graphResets,2);w.props.state='CLOSED';w.syncSequenceDiagnostics();assert(!f.registry().A);w.clearSequenceDiagnostics();
});

test('frame context is opt-in, bounded and anchored to browser timestamps',()=>{
 let now=0, tick;
 const callbacks={},browser={location:{search:''},requestAnimationFrame:fn=>{tick=fn;return 1},cancelAnimationFrame(){}};
 class Observer {
   static supportedEntryTypes=['longtask','long-animation-frame'];
   constructor(fn){this.fn=fn}
   observe({type}){callbacks[type]=entries=>this.fn({getEntries:()=>entries})}
   disconnect(){}
 }
 const m={exports:{}};
 new Function('module','exports','window','document','performance','PerformanceObserver',compile(moduleSource))(
   m,m.exports,browser,{hidden:false,addEventListener(){},removeEventListener(){}},{now:()=>now},Observer);
 const owner=new m.exports.SequenceDiagnostics({view:()=> '2d',snapshot:()=>({}),reset(){},recordLongTask(){}});
 owner.sync('A',true,false);
 assert.equal(owner.frameAction,undefined);
 browser.location.search='?mlyPerf=1';
 owner.sync('A',false,false);
 const mark=owner.frameAction;
 now=99;mark('coverageBusy');
 now=100;mark('indexBuild');
 now=600;tick(now);mark('hoverGraphics',12);
 now=650;mark('hoverGraphics',2);mark('private-image-id');
 now=750;mark('coverageReady');tick(now);
 const span={startTime:600,duration:150};
 callbacks.longtask([span]);
 callbacks['long-animation-frame']([{...span,blockingDuration:100,scripts:[]}]);
 for(let i=0;i<520;i++)mark('navigationEnd');
 callbacks.longtask([{startTime:700,duration:120}]);
 const report=browser.mlyPerf()[0];
 assert.equal(report.frameDiagnostics.actionCounts.navigationEnd,520);
 assert.equal(report.longestPageTasks[1].widgetContext.truncated,true);
 for(const row of [report.longestFrameGaps[0],report.longestPageTasks[0],report.slowAnimationFrames[0]]){
   assert.deepEqual(row.widgetContext,{truncated:false,actions:[
     {action:'hoverGraphics',mode:'2d',before:0,during:2,lastOffsetMs:50,graphics:14},
     {action:'indexBuild',mode:'2d',before:1,during:0,lastOffsetMs:-500}
   ]});
 }
 assert(!JSON.stringify(report).includes('private-image-id'));
 browser.mlyPerfReset();mark('coverageBusy');
 assert.deepEqual(browser.mlyPerf()[0].frameDiagnostics.actionCounts,{});
 owner.clear('A');
});

test('SDK attribution protects script identity and captures synchronous work only',()=>{
 let now=0,deliver;
 const browser={location:{search:''}};
 class Observer {
   static supportedEntryTypes=['long-animation-frame'];
   constructor(fn){deliver=entries=>fn({getEntries:()=>entries})}
   observe(){} disconnect(){}
 }
 const m={exports:{}};
 new Function('module','exports','window','performance','PerformanceObserver',compile(moduleSource))(
   m,m.exports,browser,{now:()=>now},Observer);
 const owner=new m.exports.SequenceDiagnostics({view:()=> '2d',snapshot:()=>({}),reset(){},recordLongTask(){}});
 owner.sync('id',true,false);
 assert.equal(owner.measureSync,undefined);
 browser.location.search='?mlyPerf=1';
 owner.sync('id',false,false);
 const run=owner.measureSync, pending=new Promise(()=>{});
 now=90;
 assert.equal(run('clickHitTest',()=>{now=120;return pending}),pending);
 const error=Error('secret');
 assert.throws(()=>run('orderLayers',()=>{now=125;throw error}),e=>e===error);
 const frame=(file,token,startTime,duration)=>({startTime,duration,blockingDuration:100,
   scripts:[{startTime:startTime+1,duration:99,sourceURL:'https://secret.invalid/private/esri/views/'+file+'.js?token='+token,
     sourceFunctionName:'privateHandler',sourceCharPosition:78174,invokerType:'event-listener'}]});
 now=1200;
 deliver([frame('MapView','secret',100,700),frame('MapView','different',810,160),frame('privateChunk','secret',980,140)]);
 const report=browser.mlyPerf()[0];
 assert.deepEqual(report.sdkDiagnostics.syncCalls.clickHitTest,{count:1,over16ms:1,maxMs:30});
 const [a,b,c]=report.slowAnimationFrames;
 assert.equal(a.sdk.moduleName,'MapView');assert.deepEqual(a.sdk,b.sdk);
 assert.equal(c.sdk.moduleName,'other');assert.notEqual(a.sdk.scriptKey,c.sdk.scriptKey);
 assert.equal(a.scriptOffset,78174);assert.equal(a.scriptStartMs,1);
 assert.equal(a.syncCalls[0].overlapMs,20);assert.equal(a.syncCalls[1].durationMs,5);
 assert.deepEqual(b.syncCalls,[]);
 assert.doesNotMatch(JSON.stringify(report),/secret|private|token=|https:/);
 deliver(Array.from({length:150},(_,i)=>frame('MapView','secret',1200+i*110,105)));
 assert.equal(browser.mlyPerf()[0].slowAnimationFrames[0].durationMs,700);
 browser.mlyPerfReset();
 assert.deepEqual(browser.mlyPerf()[0].sdkDiagnostics.syncCalls,{});
 owner.clear('id');
});
