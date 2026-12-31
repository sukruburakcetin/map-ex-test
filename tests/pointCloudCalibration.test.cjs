const { englishFunction, bindEnglish, feedbackTrace } = require('./helpers/englishFixture.cjs');
/** Run original and extracted runtime handlers with identical input and a controlled trailing timer.
 * Compare offsets, feedback elements and side-effect ordering, including intentionally deferred work.
 */
const fs=require('fs'),path=require('path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript'),root=path.resolve(__dirname,'..');
const compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React}}).outputText;
const feedbackStyles = {};
new Function('exports', compile(fs.readFileSync(root+'/src/styles/navigationFeedback.ts','utf8')))(feedbackStyles);
const fixture=JSON.parse(fs.readFileSync(__dirname+'/fixtures/pointCloudCalibration.baseline.json','utf8'));
const m={exports:{}};englishFunction('module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudCalibration.ts','utf8')))(m,m.exports);
class Input{}class Textarea{}
const keyboard={exports:{}};
new Function('module','exports','HTMLInputElement','HTMLTextAreaElement',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudKeyboard.ts','utf8')))(keyboard,keyboard.exports,Input,Textarea);
const sf=ts.createSourceFile('widget.tsx',fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),cl=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='Widget');
const names=['pointCloudKeyboard','toggleKeyboardGroundMode','toggleKeyboardCloudColor','showKeyboardCalibrationOffset','_pointCloudCalibration','handleNudgeKeyDown','handleNudgeKeyUp','toggleCalibrationPanel','handleJoystickNudge','resetCalibration','_debouncedNudgeRender'];
const current=names.map(name=>{const n=cl.members.find(n=>n.name?.getText(sf)===name);assert(n,name);return n.getText(sf)}).join('\n');
function setup(kind){
 const trace=[],timers=[];const debounce=(fn,delay)=>{const f=()=>{trace.push(['schedule',delay]);f.pending=true};f.cancel=()=>{trace.push(['cancel']);f.pending=false};f.flush=()=>{if(f.pending){f.pending=false;fn()}};timers.push(f);return f};
 const React={createElement:(type,props,...children)=>({type:typeof type==='string'?type:'icon',props,children})};const Icons={Crosshair:()=>{},GroundGrid:()=>{}};
 const Harness=englishFunction('PointCloudKeyboard','PointCloudCalibration','debounceUtil','React','Icons','HTMLInputElement','HTMLTextAreaElement','POINT_CLOUD_CONFIG','navigationFeedbackStyle',compile('class Widget{'+(kind==='baseline'?fixture.handlers+fixture.debounce:current)+'};return Widget;'))(keyboard.exports.PointCloudKeyboard,m.exports.PointCloudCalibration,debounce,React,Icons,Input,Textarea,{GROUND_MODE_HEIGHT_M:1.5},feedbackStyles.navigationFeedbackStyle);
 const w=bindEnglish(new Harness());w.state={pointCloudVisible:true,nudgeStep:.5,pointCloudLength:50,pointCloudActualLength:75,pointCloudColorMode:'rgb',showCalibrationPanel:false};w._pointCloudAcquisition={result:{id:'A'}};w._nudgeX=1.25;w._nudgeY=-2.75;w._nudgeZ=.3;w._lastBearing=30;w._groundMode=false;w._pointCloudMapLayer={layer:{}};w.showToast=(...args)=>trace.push(['toast',...args]);w.renderPointCloudMapLayer=()=>trace.push(['map',w._nudgeX,w._nudgeY,w._nudgeZ]);w.drawConcentricRings=n=>trace.push(['rings',n]);w.updatePointCloudDisplay=()=>trace.push(['display']);w._pointCloudViewerRenderer={updateColors:()=>trace.push(['colors'])};w.mapillaryViewer={resize:()=>trace.push(['resize']),getCenter:()=>Promise.resolve([.5,.5]),setCenter:c=>trace.push(['center',c])};w.setState=(updater,cb)=>{Object.assign(w.state,typeof updater==='function'?updater(w.state):updater);trace.push(['state',structuredClone(w.state)]);cb?.()};
 return {w,trace,timers,event:(key,extra={})=>({key,shiftKey:false,target:null,preventDefault:()=>trace.push(['prevent']),...extra}),flush:()=>timers[0].flush(),offset:()=>[w._nudgeX,w._nudgeY,w._nudgeZ]};
}
// Localization intentionally changed legacy compact units ("1.3m E") to SI spacing
// ("1.3 m E") and spaced XYZ labels. Adapt only this historical text; numbers, directions, markup,
// duration and all movement/rendering events remain exact comparisons.
function legacyCalibrationText(text){
 const xyz=/^X:(-?[0-9.]+)m, Y:(-?[0-9.]+)m, Z:(-?[0-9.]+)m$/.exec(text);
 return xyz?`X: ${xyz[1]} m, Y: ${xyz[2]} m, Z: ${xyz[3]} m`:text.replace(/(-?\d+(?:\.\d+)?)m (E|W|N|S|Up|Dn)/g,'$1 m $2');
}
function baselineFeedback(trace){return feedbackTrace(trace).map(event=>{
 if(event[0]!=='toast'||!event[1]?.children)return event;
 return [event[0],{...event[1],children:event[1].children.map(child=>typeof child==='string'?legacyCalibrationText(child):child)},...event.slice(2)];
});}
async function compare(run){const a=setup('baseline'),b=setup('working');await run(a);await run(b);assert.deepEqual(b.offset(),a.offset());if(a.w._groundMode && a.w.state.pointCloudGroundMode===undefined){
 a.w.state.pointCloudGroundMode=true;
 a.trace.unshift(['state',{...a.w.state}]);
}
assert.deepEqual(feedbackTrace(b.trace),baselineFeedback(a.trace));assert.deepEqual(b.w.state,a.w.state);return b}
test('all keyboard directions, case variants, Shift steps and bearings match exact baseline offsets/toasts',async()=>{for(const bearing of [-180,0,30,90,359.9])for(const key of ['t','g','f','h','r','v','T','H'])for(const shiftKey of [false,true])await compare(h=>{h.w._lastBearing=bearing;h.w.handleNudgeKeyDown(h.event(key,{shiftKey}));assert(!h.trace.some(x=>x[0]==='schedule'||x[0]==='map'))})});
test('repeated keydown accumulates but renders only after release and controlled debounce',async()=>{await compare(h=>{for(let i=0;i<20;i++)h.w.handleNudgeKeyDown(h.event('t'));h.w.handleNudgeKeyUp(h.event('t'));assert.equal(h.trace.at(-1)[0],'schedule');h.flush();assert.deepEqual(h.trace.slice(-4).map(x=>x[0]),['map','rings','colors','resize'])})});
test('two movement releases retain 150 ms trailing coalescing',async()=>{await compare(h=>{h.w.handleNudgeKeyDown(h.event('t'));h.w.handleNudgeKeyDown(h.event('h'));h.w.handleNudgeKeyUp(h.event('t'));h.w.handleNudgeKeyUp(h.event('h'));assert.equal(h.trace.filter(x=>x[0]==='schedule'&&x[1]===150).length,2);h.flush();h.flush();assert.equal(h.trace.filter(x=>x[0]==='map').length,1)})});
test('unrelated and color/ground key releases do not schedule movement renders',async()=>{for(const key of ['q','x','c','Shift','ArrowUp'])await compare(h=>{h.w.handleNudgeKeyUp(h.event(key));assert.equal(h.trace.length,0)})});
test('unrecognized keydown leaves offsets, feedback and scheduling untouched',async()=>{await compare(h=>{h.w.handleNudgeKeyDown(h.event('q'));assert.equal(h.trace.length,0)})});
test('typing in input or textarea suppresses keyboard down/up',async()=>{for(const target of [new Input(),new Textarea()])await compare(h=>{h.w.handleNudgeKeyDown(h.event('t',{target}));h.w.handleNudgeKeyUp(h.event('t',{target}));assert.equal(h.trace.length,0)})});
test('hidden or unavailable cloud guards all movement adapters',async()=>{for(const missing of ['visible','result'])await compare(h=>{if(missing==='visible')h.w.state.pointCloudVisible=false;else h.w._pointCloudAcquisition.result=null;h.w.handleNudgeKeyDown(h.event('t'));h.w.handleNudgeKeyUp(h.event('t'));h.w.handleJoystickNudge('x',1);assert.equal(h.trace.length,0)})});
test('every joystick axis/direction uses selected step and live bearing exactly',async()=>{for(const axis of ['x','y','z'])for(const direction of [-1,1])for(const bearing of [0,45,180,300])for(const step of [.1,.5,2])await compare(h=>{h.w._lastBearing=bearing;h.w.state.nudgeStep=step;h.w.handleJoystickNudge(axis,direction);assert.deepEqual(h.trace.map(x=>x[0]),['toast','schedule']);h.flush()})});
test('bearing and step changes are read on each input',async()=>{await compare(h=>{h.w.handleJoystickNudge('y',1);h.w._lastBearing=140;h.w.state.nudgeStep=3;h.w.handleJoystickNudge('x',-1);h.w.handleNudgeKeyDown(h.event('f'));h.flush()})});
test('reset zeroes offsets before feedback and immediately rebuilds map only',async()=>{await compare(h=>{h.w.resetCalibration();assert.deepEqual(h.offset(),[0,0,0]);assert.deepEqual(h.trace.map(x=>x[0]),['toast','map'])})});
test('reset retains original pending debounce and later reads reset offsets',async()=>{await compare(h=>{h.w.handleJoystickNudge('z',1);h.w.resetCalibration();h.flush();assert.deepEqual(h.trace.filter(x=>x[0]==='map').map(x=>x.slice(1)),[[0,0,0],[0,0,0]])})});
test('cancelled pending debounce performs no map/ring/viewer work',async()=>{await compare(h=>{h.w.handleJoystickNudge('x',1);h.timers[0].cancel();h.flush();assert(!h.trace.some(x=>x[0]==='map'))})});
test('commit uses live corridor extent and viewer availability at timer execution',async()=>{for(const mode of ['actual','no-renderer','no-viewer'])await compare(h=>{h.w.handleJoystickNudge('z',1);h.w.state.pointCloudLength=0;h.w.state.pointCloudActualLength=123;if(mode==='no-renderer')h.w._pointCloudViewerRenderer=null;if(mode==='no-viewer')h.w.mapillaryViewer=null;h.flush();assert(h.trace.some(x=>x[0]==='rings'&&x[1]===123))})});
test('color shortcut updates the renderer after the toast without replacing geometry',()=>{
 const h=setup('working');
 h.w.applyCloudAppearance=(style,color)=>h.trace.push(['appearance',style,color]);
 for(const key of ['c','C']){
  h.w.handleNudgeKeyDown(h.event(key));
  assert.equal(h.w.state.pointCloudColorMode,key==='c'?'elevation':'rgb');
  const appearance=h.trace.findLastIndex(e=>e[0]==='appearance');
  const toast=h.trace.findLastIndex(e=>e[0]==='toast');
  assert.ok(toast>=0 && appearance>toast);
  assert.deepEqual(h.trace[appearance],['appearance',true,true]);
 }
 assert.ok(!h.trace.some(e=>e[0]==='map'));
});
test('ground shortcut keeps color updates, asynchronous viewer refresh and preventDefault',async()=>{await compare(async h=>{h.w.handleNudgeKeyDown(h.event('x'));await Promise.resolve();assert.equal(h.w._groundMode,true)})});
test('calibration panel remains a state-only toggle',async()=>{await compare(h=>{h.w.toggleCalibrationPanel();h.w.toggleCalibrationPanel();assert.equal(h.w.state.showCalibrationPanel,false)})});

test('current English calibration feedback retains SI spacing, signed values and timeout',()=>{
 const h=setup('working');h.w.handleJoystickNudge('z',1);
 const toast=feedbackTrace(h.trace).find(event=>event[0]==='toast');
 assert.equal(toast[2],1000);
 assert.equal(toast[1].children.filter(child=>typeof child==='string').join(''),'X: 1.3 m, Y: -2.8 m, Z: 0.8 m');
});

test('C and Shift+C wrap enhanced modes without changing other display settings',()=>{
 const {w,event}=setup('working');
 const labels=[], modes=[];
 w.state.cloudDisplay={enhancedMode:1,liveFocus:true,scanMode:'auto',size:2,opacity:75,hagRange:[2,5]};
 w._owned=label=>label;
 w.showToast=label=>labels.push(label);
 w.changeCloudDisplay=(patch,color,done)=>{
   assert.deepEqual(Object.keys(patch),['enhancedMode']);
   assert.equal(color,undefined);
   modes.push(patch.enhancedMode);
   Object.assign(w.state.cloudDisplay,patch);
   done();
 };
 for(const extra of [{ctrlKey:true},{metaKey:true},{altKey:true},{repeat:true},{isComposing:true},{target:new Input()}])
   w.handleNudgeKeyDown(event('c',extra));
 for(let i=0;i<5;i++)w.handleNudgeKeyDown(event('c'));
 for(let i=0;i<5;i++)w.handleNudgeKeyDown(event('C',{shiftKey:true}));
 assert.deepEqual(modes,[2,3,4,5,1,5,4,3,2,1]);
 assert.deepEqual(labels.slice(0,5),['Semantic · EDL','Elevation · Viridis','Elevation · Turbo','Quality · Confidence','True RGB · EDL']);
 w.state.cloudDisplay.enhancedMode=0;
 w.applyCloudAppearance=(...flags)=>assert.deepEqual(flags,[true,true,true]);
 w.handleNudgeKeyDown(event('c'));
 assert.equal(w.state.pointCloudColorMode,'elevation');
 w.handleNudgeKeyDown(event('C',{shiftKey:true}));
 assert.equal(w.state.pointCloudColorMode,'rgb');
 assert.equal(modes.length,10);
});

test('X is an independent enhanced filter and keeps slices and camera unchanged',()=>{
 const {w,event,trace}=setup('working');
 const initial={target:'both',enhancedMode:2,hagRange:[1,4],heightRange:[-2,7],liveFocus:true};
 w.state.cloudDisplay={...initial};
 w._owned=text=>text;
 w.semanticController={cached:()=>({})};
 const changes=[];
 w.changeCloudDisplay=(patch,color,done)=>{
   changes.push(patch);
   Object.assign(w.state.cloudDisplay,patch);
   done();
 };
 const press=()=>w.handleNudgeKeyDown(event('x'));
 press();
 assert.equal(changes.length,0);
 w.state.cloudGpu=true;
 press();press();
 assert.deepEqual(changes,[{nearGround:true},{nearGround:false}]);
 assert.deepEqual(w.state.cloudDisplay,{...initial,nearGround:false});
 assert(!trace.some(([name])=>['colors','center','display'].includes(name)));
 w.state.cloudGpu=false;w.state.cloudDisplay.target='photo';
 press();assert.equal(w.state.cloudDisplay.nearGround,true);
});
