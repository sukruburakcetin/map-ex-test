const { englishFunction, bindEnglish, feedbackTrace } = require('./helpers/englishFixture.cjs');
/** Compare extracted runtime adapters/owner with the immutable acquisition baseline.
 * The recording clock/transport controls races without network, SDK or browser dependencies.
 */
const fs=require('fs'),path=require('path'),test=require('node:test'),assert=require('node:assert/strict');
const ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript'),root=path.resolve(__dirname,'..');
const compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,jsxFactory:'jsx'}}).outputText;
const mod={exports:{}};englishFunction('module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudAcquisition.ts','utf8')))(mod,mod.exports);
const {PointCloudAcquisition}=mod.exports,fixture=JSON.parse(fs.readFileSync(__dirname+'/fixtures/pointCloudAcquisition.baseline.json','utf8'));
function members(kind){const sf=ts.createSourceFile('widget.tsx',kind==='baseline'?fixture.source:fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),cl=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='Widget');return (kind==='baseline'?['loadPointCloudLayer','performPointCloudLoad','checkAndLoadNextPointCloud','recordPointCloudIssue']:['_pointCloudResult','_pointCloudAcquisition','loadPointCloudLayer','acceptPointCloudResult','showPointCloudProgress','checkAndLoadNextPointCloud','recordPointCloudIssue']).map(name=>{const m=cl.members.find(n=>n.name?.getText(sf)===name);assert(m,name);return m.getText(sf)}).join('\n')}
// Bind the same distance dependency as the baseline recording harness; map preparation
// is covered by the map/geometry suites, so acquisition only needs the pure crop/floor API.
const loadGeometry=englishFunction('require','module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/pointCloudGeometry.ts','utf8')));
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
const flush=async()=>{for(let i=0;i<20;i++)await Promise.resolve()};
const point=id=>({id,lon:1,lat:2}),result=(id='A',extra={})=>({imageId:id,points:[{lon:1,lat:2,alt:3},{lon:1.0001,lat:2,alt:5}],computedImageLocation:{lon:1,lat:2},sfmClusterUrl:'cluster?token=1',clusterCount:1,duplicatesRemoved:0,...extra});
function setup(kind,{state={},complete=null,nearby,barrier,holdNearby=false}={}){
 const context=deferred();
 const trace=[],calls=[],timers=new Map();let time=0,next=0;
 const schedule=(fn,ms)=>{const id=++next;timers.set(id,{fn,at:time+ms});trace.push(['timer',ms]);return id},cancel=id=>{timers.delete(id);trace.push(['cancelTimer',id])};
 const jsx=(tag,props,...children)=>({tag,props:props||{},children});
 const load=(id,token,options)=>{const d=deferred();calls.push({id,token,options,...d});trace.push(['transport',id,token,options.forceDiscovery,options.frustumCrop,options.cropLengthMeters,options.cropWidthMeters,options.sequenceImages]);return d.promise};
 const metric=(a,b,c,d)=>Math.hypot(a-c,b-d)*111320;
 const geometry={exports:{}};loadGeometry(id=>id.endsWith('/geoUtils')?{distanceMeters:metric}:{},geometry,geometry.exports);
 const application={exports:{}};englishFunction('require','module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudResultApplication.ts','utf8')))(id=>id==='./pointCloudGeometry'?geometry.exports:{pointCloudCorridorCount:r=>r.count||0,summarizePointCloud:(r,n)=>'summary '+n},application,application.exports);
 const feedback={exports:{}};englishFunction('require','module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudResultFeedback.tsx','utf8')))(id=>id==='jimu-core'?{jsx}:{Check:'check'},feedback,feedback.exports);
 const Harness=englishFunction('PointCloudAcquisition','loadPointCloud','POINT_CLOUD_CONFIG','distanceMeters','pointCloudCorridorCount','summarizePointCloud','setTimeout','clearTimeout','jsx','Icons','console','geometry','application','feedback',compile('const {PointCloudResultApplication}=application; const {showPointCloudLoadedFeedback,showPointCloudProgressFeedback}=feedback; const {pointCloudCorridorBasis,pointCloudLengthExtent,pointCloudWidthExtent,estimatePointCloudFloor,filterPointCloudCorridor}=geometry; class Harness {'+members(kind)+'};return Harness;'))(PointCloudAcquisition,load,{FETCH_LENGTH:300,FETCH_WIDTH:30,LENGTH_MAX:300},metric,r=>r.count||0,(r,n)=>'summary '+n,schedule,cancel,jsx,{Check:'check'},{warn:(...args)=>trace.push(['warn',...args.map(x=>x instanceof Error?x.message:x)])},geometry.exports,application.exports,feedback.exports);
 const w=bindEnglish(new Harness()),view={type:'3d',map:{},destroyed:false};
 w.state={jimuMapView:{view},imageId:'A',sequenceId:'S',sequenceImages:[point('A')],isFullscreen:false,pointCloudVisible:false,pointCloudLoading:false,pointCloudFollowImages:true,pointCloudAutoPaused:false,pointCloudLength:0,pointCloudWidth:0,...state};
 Object.assign(w,{_currentPointCloudResult:null,_pointCloudRequest:0,_pointCloudQueueVersion:0,_pointCloudModeActive:false,_pointCloudAutoFailures:0,_pointCloudCache:{},_liveSequenceFrames:{complete},accessToken:'token',_nudgeX:1,_nudgeY:2,_nudgeZ:3});
 w._sequenceDemand={corridor:(...args)=>{trace.push(['nearby',...args.slice(0,2)]);return holdNearby?context.promise:nearby?nearby(...args):Promise.resolve([point('A'),point('B')])}};
 w.highlightPointCloudMapSelection=id=>assert.equal(id,null);w.setState=p=>{Object.assign(w.state,p);trace.push(['state',p])};w.showToast=(...args)=>trace.push(['toast',...args]);w.getStreetBearing=()=>45;w.clearLasso=()=>trace.push(['clearLasso']);w.renderPointCloudMapLayer=silent=>trace.push(['renderMap',silent]);w.drawConcentricRings=n=>trace.push(['rings',n]);w.addViewerPointCloudRenderer=(r,id)=>trace.push(['viewer',r,id]);
 if(barrier)w._pointCloudMapLayer={pending:barrier.promise};
 const h={kind,w,trace,calls,timers,nearby:context,load:(auto,force,scope='street')=>w.loadPointCloudLayer(auto,force,scope),retained:()=>kind==='baseline'?w._currentPointCloudResult:w._pointCloudAcquisition.result,retain:r=>{if(kind==='baseline')w._currentPointCloudResult=r;else w._pointCloudAcquisition.retain(r)},active:()=>kind==='baseline'?w._pointCloudModeActive:w._pointCloudAcquisition.active,
  cancel:reason=>{if(kind!=='baseline'){w._pointCloudAcquisition.cancel(reason);return}if(reason==='clear')w._pointCloudQueueVersion++;w._pointCloudAbort?.abort();if(['clear','view-transfer'].includes(reason))w._pointCloudAbort=null;++w._pointCloudRequest;if(reason==='fullscreen')w._pointCloudQueueVersion++;if(w._pointCloudAutoTimer)cancel(w._pointCloudAutoTimer);w._pointCloudAutoTimer=null},
  advance:async ms=>{time+=ms;for(const[id,t]of [...timers])if(t.at<=time){timers.delete(id);t.fn()}await flush()},frame:id=>{w.state.imageId=id;w.checkAndLoadNextPointCloud(id)}};
 w.clearPointCloud=reset=>{trace.push(['clear',reset]);h.cancel('clear');if(kind==='baseline'){w._pointCloudModeActive=false;w._pointCloudAutoFailures=0;w._currentPointCloudResult=null}else{w._pointCloudAcquisition.stopMode();w._pointCloudAcquisition.releaseResult()}};
 return h;
}
// Compare progress content and delivery even when the spinner markup changes.
function acquisitionTrace(trace, baseline=false) {
 const content=node=>typeof node==='string'?node:(node.children||[]).map(content).join(' ');
 return feedbackTrace(trace).map(event=>{
  if(event[0]==='toast' && content(event[1]).includes('Point cloud loaded:')){
    assert.equal(event[2],baseline?6000:3000);
    return ['toast','loaded']; // Counts and dimensions checked in pointCloudResult.
  }
  if(baseline && event[0]==='toast' && event[2]===5000)
    return ['toast',event[1],content(event[1]).includes('Auto-follow paused')?6000:8000];
  if(event[0]!=='toast'||event[3]!=='point-cloud-progress')return event;
  const text=content(event[1]).trim().replace(/: /,' ');
  assert.equal(text,'Downloading 3D Point Cloud decoding');
  return ['toast',text,...event.slice(2)];
 });
}
test('default capture starts directly without a corridor request or context', async()=>{
 const h=setup('working',{holdNearby:true});
 const pending=h.w.loadPointCloudLayer();
 await flush();
 assert.equal(h.calls.length,1);
 assert.equal(h.calls[0].options.scope,'capture');
 assert.equal(h.trace.some(([name])=>name==='nearby'),false);
 assert.equal(h.w._pointCloudSequenceContext,undefined);
 const cloud=result();
 h.calls[0].resolve(cloud);
 await pending;
 assert.equal(h.retained(),cloud);
 assert.equal(h.timers.size,0);
});
// The original acquisition contract used street scope for manual loads.
async function compare(run,options){const a=setup('baseline',options),b=setup('working',options);await run(a);await run(b);assert.deepEqual(acquisitionTrace(b.trace),acquisitionTrace(a.trace,true));assert.deepEqual(b.w.state,a.w.state);assert.deepEqual(b.retained(),a.retained());assert.equal(b.active(),a.active());return {a,b}}
test('manual success preserves request options, progress, geometry commits, UI order and full result identity',async()=>{await compare(async h=>{const p=h.load(false,true);await flush();assert.equal(h.calls.length,1);h.calls[0].options.onProgress('decoding');const r=result();h.calls[0].resolve(r);await p;assert.equal(h.retained(),r);assert.equal(h.w._nudgeX,0);const n=h.trace.length;h.calls[0].options.onProgress('late');assert.equal(h.trace.length,n);assert.equal(h.timers.size,0)})});
test('automatic same-cluster commit retains calibration and clears old lasso before replacing points',async()=>{await compare(async h=>{h.retain(result());h.w.state.isLassoMode=true;const p=h.load(true);await flush();h.calls[0].resolve(result('A',{sfmClusterUrl:'cluster?token=2'}));await p;assert.equal(h.w._nudgeX,1);assert(h.trace.some(x=>x[0]==='clearLasso'))})});
test('ready viewer is updated in place with cropped points and existing highlight/resize order',async()=>{await compare(async h=>{h.w._pointCloudViewerRenderer={ready:true,setHighlight:i=>h.trace.push(['highlight',i]),updatePoints:p=>h.trace.push(['points',p])};h.w.mapillaryViewer={resize:()=>h.trace.push(['resize'])};h.w.state.pointCloudWidth=1;const p=h.load();await flush();h.calls[0].resolve(result());await p;assert(h.trace.some(x=>x[0]==='resize'))})});
test('complete sequence bypasses nearby fetch; empty nearby response preserves captured local positions',async()=>{for(const complete of [[],[point('C')],null])await compare(async h=>{const p=h.load();await flush();h.calls[0].resolve(result());await p;assert.equal(h.trace.filter(x=>x[0]==='nearby').length,complete?0:1)},{complete,nearby:()=>Promise.resolve([])})});
test('nearby failure warns and continues using known positions',async()=>{await compare(async h=>{const p=h.load();await flush();assert.equal(h.calls.length,1);h.calls[0].resolve(result());await p;assert(h.trace.some(x=>x[0]==='warn'))},{nearby:()=>Promise.reject(Error('context offline'))})});
test('cancelled nearby work cannot start transport or publish context',async()=>{await compare(async h=>{const p=h.load();await flush();h.cancel('view-transfer');h.w.state.imageId='B';assert.equal(h.calls.length,0);h.nearby.resolve([point('A')]);await p;assert.equal(h.calls.length,0);assert.equal(h.w._pointCloudSequenceContext,undefined)},{holdNearby:true})});
test('late transport results, progress and errors cannot commit after image replacement or view transfer',async()=>{for(const reject of [false,true])await compare(async h=>{const p=h.load();await flush();h.cancel('view-transfer');h.w.state.jimuMapView={view:{type:'3d',map:{}}};const n=h.trace.length;h.calls[0].options.onProgress('late');if(reject)h.calls[0].reject(Error('cancelled'));else h.calls[0].resolve(result());await p;assert.equal(h.retained()||null,null);assert.equal(h.trace.slice(n).filter(x=>['toast','state'].includes(x[0])).length,0)})});
test('current 90-second timeout reports cancellation while stale cancellation stays silent',async()=>{await compare(async h=>{const p=h.load();await flush();await h.advance(89999);assert(!h.calls[0].options.signal.aborted);await h.advance(1);assert(h.calls[0].options.signal.aborted);h.calls[0].reject(Error('Aborted'));await p;assert(h.w.state.pointCloudSummary.includes('timed out'));assert.equal(h.timers.size,0)})});
test('missing imagery, missing/destroyed map and 2D do not start transport',async()=>{for(const change of [w=>w.state.imageId=null,w=>w.state.jimuMapView=null,w=>w.state.jimuMapView.view.destroyed=true,w=>w.state.jimuMapView.view.map=null,w=>w.state.jimuMapView.view.type='2d'])await compare(async h=>{change(h.w);await h.load();assert.equal(h.calls.length,0)})});
test('three automatic problem images pause follow and preserve the previously displayed result',async()=>{await compare(async h=>{const old=result('old');h.retain(old);for(let i=0;i<3;i++){const p=h.load(true);await flush();h.calls[i].resolve(null);await p;assert.equal(h.w.state.pointCloudAutoPaused,i===2)}assert.equal(h.retained(),old);assert.equal(h.w.state.pointCloudVisible,true)})});
test('partial loads and corridor capacity failure preserve issue/recovery policies',async()=>{for(const extra of [{diagnostics:{partial:true}},{count:100001}])await compare(async h=>{const old=result('old');h.retain(old);const p=h.load(true);await flush();const r=result('A',extra);h.calls[0].resolve(r);await p;assert(h.w.state.pointCloudIncomplete);assert.equal(h.retained(),extra.count?old:r)})});
test('manual failures do not increment automatic count; complete success resets it',async()=>{await compare(async h=>{for(const [i,auto,r]of [[0,true,null],[1,false,null],[2,true,result()],[3,true,null]]){const p=h.load(auto);await flush();h.calls[i].resolve(r);await p;assert(!h.w.state.pointCloudAutoPaused)}})});
test('follow without sequence data starts only the newest capture directly',async()=>{
 const h=setup('working',{holdNearby:true,state:{pointCloudVisible:true}});
 h.retain(result());
 h.frame('B'); await h.advance(200); h.frame('C'); await h.advance(249);
 assert.equal(h.calls.length,0);
 await h.advance(1);
 assert.deepEqual(h.calls.map(c=>[c.id,c.options.scope]),[['C','capture']]);
 assert.equal(h.trace.some(([name])=>name==='nearby'),false);
 h.calls[0].resolve(result('C')); await flush();
 assert.equal(h.retained().imageId,'C');
 assert.equal(h.timers.size,0);
});
test('follow coalesces rapid frame changes at 250 ms and follows only newest image',async()=>{await compare(async h=>{h.w.state.pointCloudVisible=true;h.retain(result());h.frame('B');await h.advance(200);h.frame('C');await h.advance(249);assert.equal(h.calls.length,0);await h.advance(1);assert.equal(h.calls.length,1);assert.equal(h.calls[0].id,'C');h.calls[0].resolve(result('C'));await flush();assert.equal(h.retained().imageId,'C')},{complete:[point('C')]})});
test('fullscreen, paused and disabled-follow browsing retain established flag/close behavior',async()=>{for(const state of [{isFullscreen:true},{pointCloudAutoPaused:true},{pointCloudFollowImages:false},{}])await compare(async h=>{h.retain(result());h.frame('B');await h.advance(250);assert.equal(h.calls.length,0)},{state})});
test('follow timer rechecks fullscreen, pause, follow and current image before starting',async()=>{for(const change of [w=>w.state.isFullscreen=true,w=>w.state.pointCloudAutoPaused=true,w=>w.state.pointCloudFollowImages=false,w=>w.state.imageId='C'])await compare(async h=>{h.w.state.pointCloudVisible=true;h.frame('B');change(h.w);await h.advance(250);assert.equal(h.calls.length,0)})});
test('multiple queued replacements abort current work and only newest starts after settlement',async()=>{await compare(async h=>{const first=h.load();await flush();const second=h.load();const third=h.load(false,true);assert(h.calls[0].options.signal.aborted);h.calls[0].reject(Error('Aborted'));await flush();assert.equal(h.calls.length,2);assert(h.calls[1].options.forceDiscovery);h.calls[1].resolve(result());await Promise.all([first,second,third])})});
test('map edit promise remains a serialization barrier after successful acquisition',async()=>{for(const kind of ['baseline','working']){const barrier=deferred(),h=setup(kind,{barrier});const p=h.load();await flush();h.calls[0].resolve(result());await flush();const next=h.load();await flush();assert.equal(h.calls.length,1);barrier.resolve();await flush();assert.equal(h.calls.length,2);h.calls[1].resolve(result());await Promise.all([p,next])}});
test('clear/fullscreen invalidate queued starts; cleanup/view transfer preserve old queue scope',async()=>{for(const reason of ['clear','fullscreen','cleanup','view-transfer'])await compare(async h=>{const p=h.load();await flush();const next=h.load();h.cancel(reason);h.calls[0].resolve(result());await flush();if(['clear','fullscreen'].includes(reason))assert.equal(h.calls.length,1);else{assert.equal(h.calls.length,2);h.calls[1].resolve(result())}await Promise.all([p,next])})});
test('image change while waiting for prior load drops queued work',async()=>{await compare(async h=>{const p=h.load();await flush();const queued=h.load();h.w.state.imageId='B';h.calls[0].resolve(result());await Promise.all([p,queued]);assert.equal(h.calls.length,1);assert.equal(h.retained()||null,null)})});
