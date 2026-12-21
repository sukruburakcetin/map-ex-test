const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,flush}=require('./helpers/mapHoverFixture.cjs');
async function trace(legacy,options={},action=async f=>{f.move();await f.drain();}){const f=fixture(legacy,options);
 // The frozen version predates pending markers. Compare identical capabilities.
 f.w._pendingCoverageHover=null;
 await action(f);await flush();return f.result();}
for(const[name,options]of [
 ['individual imagery',{}],['regional imagery',{zoom:8}],['coverage disabled',{turbo:false}],['no container',{noContainer:true}],
 ['optional detection failure',{featureFailure:true}],['detection owns label',{feature:true}],['POI owns label',{place:true}],
 ['native POI yields to imagery',{native:true}],['native POI after empty coverage',{native:true,emptyCoverage:true}],
 ['busy native POI',{native:true,emptyCoverage:true,busy:true}],['coverage failure',{coverageFailure:true}],
 ['cloud hover',{hits:[{layer:{id:'point-cloud-layer'},graphic:{attributes:{pointIndex:2}}}]}],
 ['cloud ObjectID fallback',{hits:[{layer:{id:'point-cloud-layer'},graphic:{attributes:{ObjectID:4}}}]}],
 ['SDK detection label',{hits:[{layer:{id:'mapillary-objects-fl'},graphic:{attributes:{name:'SDK object'}}}]}],
])test('frozen/current hover: '+name,async()=>assert.deepEqual(await trace(false,options),await trace(true,options)));
test('coverage paints while SDK hit testing is still pending',async()=>{
 const action=async f=>{f.move();const work=f.take();await flush();assert(f.events.some(e=>e[0]==='imagery'));assert(!f.events.some(e=>e[0]==='feature'));f.sdk.resolve({results:[]});await work;};
 assert.deepEqual(await trace(false,{heldSDK:true},action),await trace(true,{heldSDK:true},action));
});
for(const feature of [false,true])test('late coverage cannot replace '+(feature?'detection':'POI')+' label',async()=>{
 const action=async f=>{f.move();await f.take();f.coverage.resolve({attributes:{image_id:'late'}});await flush();assert(!f.events.some(e=>e[0]==='imagery'));};
 assert.deepEqual(await trace(false,{heldCoverage:true,feature,place:!feature},action),await trace(true,{heldCoverage:true,feature,place:!feature},action));
});
for(const change of ['owner','version','source'])test('native hover rejects changed '+change,async()=>{
 const action=async f=>{f.move();const work=f.take();await flush();assert(f.events.some(e=>e[0]==='native'));if(change==='owner')f.w._places={};if(change==='source')f.w._placesVectorLayer=null;if(change==='version')f.w._placesVectorLayer.version++;f.native.resolve({attributes:{gers_id:'old'},geometry:{x:1,y:2}});await work;assert(!f.events.some(e=>e[0]==='mapPlace'));};
 assert.deepEqual(await trace(false,{native:true,emptyCoverage:true,heldNative:true},action),await trace(true,{native:true,emptyCoverage:true,heldNative:true},action));
});
for(const actionName of ['coalesce','leave','cleanup','touch','location'])test('queued pointer ownership: '+actionName,async()=>{
 const action=async f=>{f.move();if(actionName==='coalesce')f.move({x:80,y:80});if(actionName==='leave')f.leave();if(actionName==='cleanup')f.w._turboMapLeaveCleanup();if(actionName==='touch'){f.fire(f.container,'pointerdown',{pointerType:'touch'});f.move();f.fire(f.doc,'pointerup',{pointerType:'touch'});}if(actionName==='location'){f.w._workspaceNoteLocation={active:true};f.move({x:90,y:90});}await f.drain();};
 assert.deepEqual(await trace(false,{},action),await trace(true,{},action));
});
for(const block of ['none','closed','hiddenDocument','movedContainer','dialog','outside','moving','view','layer','revision'])test('readiness replay guard: '+block,async()=>{
 const action=async f=>{f.move();await f.drain();const before=f.events.filter(e=>e[0]==='pointPick').length;
  if(block==='closed')f.w.props.state='CLOSED';if(block==='hiddenDocument')f.doc.visibilityState='hidden';if(block==='movedContainer')f.shift(100);if(block==='dialog')f.top({closest:()=>({})});if(block==='outside')f.top(null);if(block==='moving')f.view.interacting=true;if(block==='view')f.w.state.jimuMapView={view:{}};if(block==='layer')f.view.map.findLayerById=()=>null;
  f.w._coverageHoverResume.ready(f.view,block==='revision'?4:3);await f.drain();assert.equal(f.events.filter(e=>e[0]==='pointPick').length,before+(block==='none'?1:0));};
 assert.deepEqual(await trace(false,{},action),await trace(true,{},action));
});
test('cleanup of an old interaction preserves replacement owner slots',async()=>{
 const action=async f=>{f.move();const touch={},resume={},handler=()=>{};f.w._coverageTouchHover=touch;f.w._coverageHoverResume=resume;f.w._coverageHoverHandler=handler;f.w._turboMapLeaveCleanup();assert.equal(f.w._coverageTouchHover,touch);assert.equal(f.w._coverageHoverResume,resume);assert.equal(f.w._coverageHoverHandler,handler);await f.drain();};
 assert.deepEqual(await trace(false,{},action),await trace(true,{},action));
});

test('pointer bursts during navigation skip work and resume after settling',async()=>{
 for(const state of ['buttons','interacting','stationary']){
  const f=fixture(false);
  if(state==='interacting')f.view.interacting=true;
  if(state==='stationary')f.view.stationary=false;
  for(let i=0;i<120;i++){
   f.move({x:i,y:45,native:{buttons:state==='buttons'?1:0}});
   await f.drain();
  }
  assert.equal(f.events.filter(e=>['timer','sdk','pointPick','feature'].includes(e[0])).length,0);
  f.view.stationary=true;f.view.interacting=false;
  f.move();await f.drain();
  assert.equal(f.events.filter(e=>e[0]==='pointPick').length,1);
 }
});
test('motion between pointer and timer prevents a queued pick',async()=>{
 const f=fixture(false);f.move();f.view.stationary=false;await f.drain();
 assert(!f.events.some(e=>e[0]==='sdk'||e[0]==='pointPick'));
});
test('motion without another pointer event aborts late results and releases the watcher',async()=>{
 const watchers=new Map(),removed=[];
 const f=fixture(false,{heldSDK:true,watch:(name,fn)=>{
  watchers.set(name,fn);return {remove(){removed.push(name);}};
 }});
 f.move();const work=f.take();await flush();
 f.view.stationary=false;watchers.get('stationary')(false);
 assert(f.w._turboHoverPickAbort.signal.aborted);
 f.sdk.resolve({results:[{layer:{id:'mapillary-objects-fl'},graphic:{attributes:{name:'stale'}}}]});
 await work;assert(!f.events.some(e=>e[0]==='label'));
 f.w._turboMapLeaveCleanup();assert.deepEqual(removed.sort(),['interacting','stationary']);
});

test('opt-in comparison measures moving hover checks and stops frame sampling',async()=>{
 for(const mode of ['baseline','guarded']){
  let change,report,tick,now=0,frames=0;
  const globals={window:{sessionStorage:{getItem:()=>mode}},performance:{now:()=>now},
   PerformanceObserver:undefined,console:{info:(_,data)=>{report=data;}},
   requestAnimationFrame:fn=>{tick=fn;return ++frames;},cancelAnimationFrame:()=>{tick=null;}};
  const f=fixture(false,{globals,watch:(_,fn)=>{change=fn;return {remove(){}};}});
  f.view.stationary=false;change(false);
  for(let i=0;i<120;i++){
   now+=16;tick();f.move({x:i,y:30,native:{buttons:1}});await f.drain();
  }
  f.view.stationary=true;change(true);
  assert.equal(tick,null);
  assert.equal(report.frames,120);
  assert.equal(report.pointers,120);
  assert.equal(report.skipped,mode==='baseline'?0:120);
  assert.equal(report.coverageStarts,mode==='baseline'?120:0);
  assert.equal(report.hoverChecks,mode==='baseline'?120:0);
  f.w._turboMapLeaveCleanup();
 }
});

test('pending feedback brackets a successful point pick before the card renders',async()=>{
 const f=fixture(false);
 f.move();await f.drain();await flush();
 const events=f.events.map(e=>e[0]);
 assert(events.includes('pendingBegin'));
 assert(events.indexOf('pendingBegin')<events.indexOf('pointPick'));
 assert(events.indexOf('pendingEnd')>events.indexOf('pointPick'));
 assert(events.indexOf('imagery')>events.indexOf('pendingEnd'));
});

function recoveryMap(zoom, options={}) {
  let stationary;
  const f=fixture(false,{zoom,...options,watch:(key,fn)=>{
    if(key==='stationary')stationary=fn;
    return {remove(){}};
  }});
  return Object.assign(f,{
    motion(value){f.view.stationary=value;stationary(value);},
    ready(){f.w._coverageHoverResume.ready(f.view,f.w._turboRequestCount);},
    count(name){return f.events.filter(e=>e[0]===name).length;},
    async settle(){
      // The resume helper uses a zero-delay timer. The dispatcher uses the fixture clock.
      await new Promise(resolve=>setTimeout(resolve,0));
      await f.drain();await flush();
    }
  });
}
for(const zoom of [13.8,16])for(const kind of [
  'waiting','ready after motion','ready during motion','motion after ready','interrupted','left'
])test('stationary recovery '+zoom+' '+kind,async()=>{
  const f=recoveryMap(zoom,{heldCoverage:true});
  if(!kind.startsWith('ready '))f.ready();
  if(kind.includes('motion'))f.motion(false);
  f.move();
  const pending=f.take();
  await flush();
  if(kind==='ready during motion'){f.ready();await f.settle();}
  if(kind==='interrupted')f.motion(false);
  if(kind==='left')f.leave();
  f.motion(true);
  if(kind==='ready after motion')f.ready();
  f.motion(true);
  f.coverage.resolve({attributes:{image_id:'one'}});
  await pending;await f.settle();
  assert.equal(f.count(zoom<14?'linePick':'pointPick'),kind==='interrupted'?2:1);
  assert.equal(f.count('imagery'),kind==='left'?0:1);
  f.motion(true);f.ready();await f.settle();
  assert.equal(f.count('imagery'),kind==='left'?0:1);
});

for(const reason of ['leave','drag','hidden','new revision','dispose','click','new pointer','detection'])
test('queued recovery respects '+reason,async()=>{
  const f=recoveryMap(16,{feature:reason==='detection'});
  f.ready();f.motion(false);f.move();f.motion(true);
  if(reason==='leave')f.leave();
  if(reason==='drag')f.move({x:30,y:35,native:{buttons:1}});
  if(reason==='hidden')f.w.turboCoverageLayer.visible=false;
  if(reason==='new revision')f.w._turboRequestCount++;
  if(reason==='dispose')f.w._coverageHoverResume.dispose();
  if(reason==='click')f.w._coverageHoverResume.leave();
  if(reason==='new pointer')f.move({x:50,y:60,native:{clientX:50,clientY:60}});
  await f.settle();
  if(reason==='detection')assert.equal(f.count('label'),1);
  else if(reason==='new pointer')assert.deepEqual(f.events.filter(e=>e[0]==='imagery'),[['imagery',50,60]]);
  else assert.equal(f.count('pointPick'),0);
});

for(const [zoom,step,expected] of [[16,1,70],[16,6,120],[16,10,undefined],[16,20,200],[13.8,1,undefined]])
 test('mouse hover timing follows the winning pick at zoom '+zoom+' and step '+step,async()=>{
  const f=fixture(false,{zoom}),delays=[];
  f.w.updateTurboHover=(_g,_x,_y,delay)=>delays.push(delay);
  for(let i=0;i<3;i++)f.move({x:10+i*step,y:40,native:{clientX:10+i*step,clientY:40,pointerType:'mouse',timeStamp:100+i*16}});
  await f.drain();await flush();
  assert.deepEqual(delays,[expected]);
 });

const cloudHit={layer:{id:'point-cloud-layer'},graphic:{attributes:{originalIndex:7,pointIndex:2,ObjectID:801}}};
test('cloud hover uses confirmed point and one native redraw per change',async()=>{
 const hits=[cloudHit],f=fixture(false,{hits});let draws=0;
 f.w.mapillaryViewer.triggerRerender=()=>draws++;
 f.w._pointCloudMapLayer.resolveHoverIndex=()=>4;
 for(let i=0;i<2;i++){f.move();await f.drain();}
 assert.equal(f.w._pointCloudViewerRenderer.selectedIndex,4);
 assert.equal(draws,1);
 hits.length=0;f.move();await f.drain();
 assert.equal(draws,2);
 assert.equal(f.events.filter(e=>e[0]==='resize').length,0);
});
for(const superseded of [false,true])test('cloud edit replay respects pointer ownership '+superseded,async()=>{
 const f=fixture(false,{hits:[]}), layer=f.w._pointCloudMapLayer;
 let resolve;
 layer.updating=true;
 layer.pending=new Promise(r=>resolve=r);
 f.move();await f.drain();
 if(superseded)f.w._turboHoverPickAbort.abort();
 let retries=0;
 f.w.hitTestHoverLayers=async()=>{retries++;return {results:[cloudHit]};};
 layer.updating=false;resolve();await flush();
 assert.equal(retries,superseded?0:1);
 assert.equal(f.w._pointCloudViewerRenderer.selectedIndex,superseded?-1:2);
});
test('edit settlement during the original SDK hit requires a fresh cloud hit',async()=>{
 const f=fixture(false,{heldSDK:true}),layer=f.w._pointCloudMapLayer;
 layer.updating=true;layer.pending=Promise.resolve();
 f.move();const work=f.take();await flush();
 layer.updating=false;
 let retries=0;
 f.w.hitTestHoverLayers=async()=>{retries++;return {results:[cloudHit]};};
 f.sdk.resolve({results:[]});await work;await flush();
 assert.equal(retries,1);
 assert.equal(f.w._pointCloudViewerRenderer.selectedIndex,2);
});

test('3D ring follows the existing hit and clears on leave without changing selection',async()=>{
 const f=fixture(false,{hits:[cloudHit]}), events=[];
 f.view.type='3d';
 f.w._pointCloudMapLayer.showHover=i=>events.push(i);
 f.w._pointCloudMapLayer.clearHover=()=>events.push('clear');
 f.move();await f.drain();
 f.container.dispatchEvent(new Event('mouseleave'));
 assert.deepEqual(events,[2,'clear']);
});
