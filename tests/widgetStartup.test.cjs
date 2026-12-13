const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,deferred,flush}=require('./helpers/widgetStartupFixture.cjs');
async function compare(work,config){const before=fixture(true,config),after=fixture(false,config);await work(before);await work(after);assert.deepEqual(after.result(),before.result());return after;}
const names=f=>f.events.map(e=>e[0]);
test('mount retains complete resource, layer, listener and state trace',async()=>{const f=await compare(async f=>{await f.w.componentDidMount()});assert.equal(f.nodes.length,2);assert.equal(f.observers.length,1);assert.equal(f.timers.size,1);assert.deepEqual([...f.timers.values()].map(t=>t.delay),[500]);assert(names(f).indexOf('initMapillaryLayer')<names(f).indexOf('state'));});
test('creator/date/panorama presets precede coverage and remain false when configured false',async()=>{const f=await compare(async f=>{await f.w.componentDidMount()},{turboCreator:'creator',turboDefaultStartDate:'2024-01-01',turboDefaultEndDate:'2025-01-01',turboDefaultIsPano:false,turboDefaultColorByDate:false});assert.deepEqual(f.events.find(e=>e[0]==='initMapillaryLayer'),['initMapillaryLayer',42,'2024-01-01','2025-01-01',false,false]);assert(names(f).indexOf('creator')<names(f).indexOf('initMapillaryLayer'));assert.equal(f.w.state.turboFilterUsername,'creator');});
test('enabled color/panorama presets remain enabled',async()=>{const f=await compare(async f=>{await f.w.componentDidMount()},{turboDefaultIsPano:true,turboDefaultColorByDate:true});assert.equal(f.w.state.turboFilterIsPano,true);assert.equal(f.w.state.turboColorByDate,true);});
for (const id of [0, undefined, null]) test('unresolved creator ' + id + ' cannot display unrelated coverage', async () => {
  const before = fixture(true, {turboCreator:'creator'});
  const after = fixture(false, {turboCreator:'creator'});
  for (const f of [before,after]) {
    f.w.getUserIdFromUsername = async () => id;
    await f.w.componentDidMount();
  }
  const expected = before.result();
  expected.events.find(e => e[0] === 'initMapillaryLayer')[1] = -1;
  assert.deepEqual(after.result(),expected);
  assert(!names(after).includes('log'));
});
for(const boundary of ['modules','creator'])test('failure during '+boundary+' reports then continues the existing remaining startup steps',async()=>{const f=await compare(async f=>{f.w[boundary==='modules'?'ensureArcGISModules':'getUserIdFromUsername']=async()=>{throw Error(boundary)};await f.w.componentDidMount()},boundary==='creator'?{turboCreator:'creator'}:{});assert(names(f).includes('error'));assert(names(f).includes('restoreSequenceCache'));assert(!names(f).includes('initMapillaryLayer'));});
for(const boundary of ['modules','creator'])test('dispose while '+boundary+' is pending prevents late attachments',async()=>{const f=await compare(async f=>{const gate=deferred();f.w[boundary==='modules'?'ensureArcGISModules':'getUserIdFromUsername']=()=>gate.promise;const mounting=f.w.componentDidMount();await flush();f.w.disposeStartupResources();gate.resolve(42);await mounting},boundary==='creator'?{turboCreator:'creator'}:{});assert.equal(f.nodes.length,0);assert.equal(f.observers.length,0);assert(!names(f).includes('restoreSequenceCache'));assert(f.w._startupAbort.signal.aborted);});
test('a stale rejection after disposal remains silent',async()=>{const f=await compare(async f=>{const gate=deferred();f.w.ensureArcGISModules=()=>gate.promise;const task=f.w.componentDidMount();f.w.disposeStartupResources();gate.reject(Error('late'));await task});assert(!names(f).includes('error'));assert.equal(f.nodes.length,0);});
test('overlapping mounts reject the old revision before attaching resources',async()=>{await compare(async f=>{const first=deferred(),second=deferred();let calls=0;f.w.ensureArcGISModules=()=>++calls===1?first.promise:second.promise;const a=f.w.componentDidMount(),b=f.w.componentDidMount();first.resolve();await a;assert.equal(f.nodes.length,0);second.resolve();await b;assert.equal(f.observers.length,1);assert.equal(f.nodes.length,2);});});
test('a remount after disposal replaces the abort controller before startup resumes',async()=>{await compare(async f=>{await f.w.componentDidMount();const old=f.w._startupAbort;f.w.disposeStartupResources();await f.w.componentDidMount();assert.notEqual(f.w._startupAbort,old);assert.equal(old.signal.aborted,true);assert.equal(f.w._startupAbort.signal.aborted,false);assert.equal(f.w._startupDisposed,false);});});
test('repeated mount without disposal retains the original attachment behavior',async()=>{await compare(async f=>{await f.w.componentDidMount();await f.w.componentDidMount();assert.equal(f.nodes.length,4);assert.equal(f.observers.length,2);});});
test('deferred sprites preload signs before objects and clear the shared timer slot',async()=>{const f=await compare(async f=>{await f.w.componentDidMount();const timer=f.timers.get(f.w._spritePreloadTimer);timer.work();assert.equal(f.w._spritePreloadTimer,null)});assert(names(f).indexOf('preloadTrafficSignOptions')<names(f).indexOf('preloadObjectOptions'));});
test('cancelled deferred callback cannot start catalog work',async()=>{const f=await compare(async f=>{await f.w.componentDidMount();const late=f.timers.get(f.w._spritePreloadTimer).work;f.w.disposeStartupResources();late()});assert(!names(f).includes('preloadTrafficSignOptions'));assert(!names(f).includes('preloadObjectOptions'));});
test('older preload callback remains revision-guarded after another mount',async()=>{const f=await compare(async f=>{await f.w.componentDidMount();const old=f.timers.get(f.w._spritePreloadTimer).work;await f.w.componentDidMount();old()});assert(!names(f).includes('preloadTrafficSignOptions'));});
test('resize callback follows the live viewer and tolerates viewer removal',async()=>{await compare(async f=>{await f.w.componentDidMount();f.observers[0].callback();f.w.mapillaryViewer={resize:()=>f.log('resize','replacement')};f.observers[0].callback();f.w.mapillaryViewer=null;f.observers[0].callback();assert.equal(f.events.filter(e=>e[0]==='resize').length,2);});});
test('absent container creates the observer without observing a target',async()=>{const f=await compare(async f=>{f.w.viewerContainer.current=null;await f.w.componentDidMount()});assert(!names(f).includes('observe'));assert.equal(f.observers.length,1);});
test('container replacement during module wait is used by observer attachment',async()=>{await compare(async f=>{const gate=deferred();f.w.ensureArcGISModules=()=>gate.promise;const task=f.w.componentDidMount();f.w.viewerContainer.current={key:'new-container'};gate.resolve();await task;assert.deepEqual(f.events.find(e=>e[0]==='observe'),['observe','new-container']);});});
test('live creator configuration after lookup retains original snapshot boundaries',async()=>{await compare(async f=>{const gate=deferred();f.w.getUserIdFromUsername=()=>gate.promise;const task=f.w.componentDidMount();await flush();f.w.props.config={turboCreator:'changed',turboDefaultStartDate:'later'};gate.resolve(42);await task;assert.equal(f.w.state.turboFilterUsername,'changed');assert.equal(f.w.state.turboFilterStartDate,'earlier');},{turboCreator:'initial',turboDefaultStartDate:'earlier'});});
test('startup disposal clears both timers and only its own stylesheet, retaining non-startup resources',async()=>{await compare(async f=>{await f.w.componentDidMount();f.w._introDismissTimer=f.platform.setTimeout(()=>{},500);const foreign={tag:'style',style:{},innerText:'foreign'};f.nodes.push(foreign);const tooltip=f.w.tooltipDiv;f.w.disposeStartupResources();assert(f.nodes.includes(foreign));assert(f.nodes.includes(tooltip));assert.equal(f.w.resizeObserver,f.observers[0]);assert.equal(f.timers.size,0);assert.equal(f.w._overrideStyleSheet,null);});});
test('repeated disposal preserves revision and idempotent resource-removal policy',async()=>{await compare(async f=>{await f.w.componentDidMount();f.w.disposeStartupResources();f.w.disposeStartupResources();assert.equal(f.w._startupRevision,3);assert.equal(f.events.filter(e=>e[0]==='remove').length,1);});});

test('startup applies either classified travel preset and leaves legacy Any unfiltered', async () => {
 for (const preset of [true, false, null, undefined]) {
  const f = fixture(false, { turboDefaultOnFoot: preset });
  await f.w.componentDidMount();
  assert.equal(f.w.state.turboFilterOnFoot, preset ?? undefined);
 }
});

test('creator lookup overlaps the SDK but cannot create layers ahead of it', async () => {
  const f = fixture(false, { turboCreator: 'demo' });
  const sdk = deferred();
  f.w.ensureArcGISModules = () => sdk.promise;
  let requested = false;
  f.w.getUserIdFromUsername = async () => { requested = true; return 42; };
  const task = f.w.componentDidMount();
  await flush();
  assert.equal(requested, true);
  assert(!names(f).includes('initMapillaryLayer'));
  sdk.resolve();
  await task;
  assert(names(f).includes('initMapillaryLayer'));
});
test('a changed creator during SDK startup uses the replacement preset', async () => {
  const f = fixture(false, {turboCreator:'old'});
  const sdk = deferred(), old = deferred();
  f.w.ensureArcGISModules = () => sdk.promise;
  f.w.getUserIdFromUsername = async name => name === 'old' ? old.promise : 24;
  let applied;
  f.w.initMapillaryLayer = id => { applied = id; };
  const task = f.w.componentDidMount();
  f.w.props.config = {turboCreator:'new'};
  sdk.resolve();
  await task;
  old.resolve(42);
  await flush();
  assert.equal(applied,24);
});
