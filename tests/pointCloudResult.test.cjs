const { englishFunction, bindEnglish, feedbackTrace } = require('./helpers/englishFixture.cjs');
/** Frozen original result/progress handlers versus actual runtime adapters and real feature math.
 * Recording state/viewer callbacks expose synchronous retention, calibration and feedback ordering.
 */
const fs=require('fs'),path=require('path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript'),root=path.resolve(__dirname,'..');
const compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,jsxFactory:'jsx'}}).outputText;
function functions(file,names,prefix=''){const sf=ts.createSourceFile(file,fs.readFileSync(root+'/src/utils/'+file,'utf8'),ts.ScriptTarget.Latest,true);return englishFunction(compile(prefix+names.map(name=>sf.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name.text===name).getText(sf).replace(/^export /,'')).join('\n')+';return {'+names.join(',')+'};'))()}
const metric=functions('geoUtils.ts',['distanceMeters']);const cloud=functions('pointCloudUtils.ts',['pointCloudCandidates','pointCloudCorridorCount','summarizePointCloud'],'const corridorIndexes=new WeakMap();\n');
function load(file,require){const m={exports:{}};englishFunction('require','module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/'+file,'utf8')))(require,m,m.exports);return m.exports}
const geometry=load('pointCloudGeometry.ts',id=>id.endsWith('/geoUtils')?metric:cloud),application=load('PointCloudResultApplication.ts',id=>id==='./pointCloudGeometry'?geometry:cloud);
const jsx=(tag,props,...children)=>({tag,props:props||{},children});const Icons={Check:'check'};const feedback=load('PointCloudResultFeedback.tsx',id=>id==='jimu-core'?{jsx}:Icons);
const config={FETCH_LENGTH:300,FETCH_WIDTH:30,LENGTH_MAX:300};const fixture=JSON.parse(fs.readFileSync(__dirname+'/fixtures/pointCloudResult.baseline.json','utf8'));
const sf=ts.createSourceFile('widget.tsx',fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),cl=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='Widget');const actual=['_pointCloudResult','acceptPointCloudResult','showPointCloudProgress'].map(name=>cl.members.find(n=>n.name?.getText(sf)===name).getText(sf)).join('\n');
const globals={...geometry,...cloud,...application,...feedback,POINT_CLOUD_CONFIG:config,jsx,Icons};const classes={};for(const kind of ['baseline','working'])classes[kind]=englishFunction(...Object.keys(globals),compile('class Widget{'+(kind==='baseline'?fixture.handlers:actual)+'};return Widget;'))(...Object.values(globals));
const point=(x=0,y=0,alt=12)=>({lon:x/111320,lat:y/111320,rawLon:x/111320,rawLat:y/111320,alt,r:100,g:150,b:200});
function setup(kind,{batched=false}={}){
 const w=bindEnglish(new classes[kind]()),trace=[],pending=[],points=[point(),point(5,10),point(100,100)],result={imageId:'A',points,totalPoints:3,wasDownsampled:false,sfmClusterUrl:'cluster?new',clusterCount:2,duplicatesRemoved:4,computedImageLocation:{lon:0,lat:0},mapImageLocation:{lon:0,lat:0}};
 w.state={pointCloudFollowImages:false,pointCloudLength:20,pointCloudWidth:10,pointCloudActualLength:75,isLassoMode:false};w._cameraLon=0;w._cameraLat=0;w._nudgeX=1;w._nudgeY=-2;w._nudgeZ=3;w._baseAlt=0;w.bearing=30;
 w._pointCloudAcquisition={result:{sfmClusterUrl:'cluster?old'},retain:r=>{trace.push(['retain',r]);w._pointCloudAcquisition.result=r},resetFailures:()=>trace.push(['resetFailures'])};
 let onMap=()=>{};w.highlightPointCloudMapSelection=id=>assert.equal(id,null);w.setState=patch=>{trace.push(['state',structuredClone(patch)]);const run=()=>Object.assign(w.state,patch);if(batched)pending.push(run);else run()};w.getStreetBearing=()=>{trace.push(['bearing',w.bearing]);return w.bearing};w.clearLasso=()=>trace.push(['lasso']);w.recordPointCloudIssue=(...args)=>trace.push(['issue',...args]);w.showToast=(...args)=>trace.push(['toast',...args]);w.renderPointCloudMapLayer=silent=>{trace.push(['map',silent]);onMap()};w.drawConcentricRings=radius=>trace.push(['rings',radius]);w._filteredPointCloudPoints=[];
 w._pointCloudViewerRenderer={ready:true,setHighlight:i=>trace.push(['highlight',i]),updatePoints:p=>{assert.strictEqual(p,w._filteredPointCloudPoints);trace.push(['points',p])}};w.mapillaryViewer={resize:()=>trace.push(['resize'])};w.addViewerPointCloudRenderer=(r,id)=>trace.push(['attach',r,id]);
 const session={imageId:'A',sequenceImages:[{id:'A',lon:0,lat:0}],automatic:false,finishProgress:()=>trace.push(['finish'])};
 return{w,trace,points,result,session,apply:()=>w.acceptPointCloudResult(result,session),flush:()=>pending.splice(0).forEach(fn=>fn()),onMap:fn=>onMap=fn};
}
function compare(run,options){const a=setup('baseline',options),b=setup('working',options);run(a);run(b);const expected=feedbackTrace(a.trace);
for(const event of expected){
 if(event[0]==='toast' && event[2]===6000){
   const titleAndCounts=event[1].children;
   const [heading,total,visible]=titleAndCounts;
   const actual=feedbackTrace(b.trace)[expected.indexOf(event)];
   assert.equal(actual[2],3000);
   const [icon,body]=actual[1].children;
   assert.deepEqual(icon,heading.children[0]);
   assert.equal(body.children[0].children[0],'Point cloud loaded:');
   const counts=body.children[1];
   assert.equal(counts.props.className,'mly-cloud-counts');
   assert.equal(counts.children[0],visible.children[0]);
   assert.equal(counts.children[1].children[0],'· '+total.children[0].split(' pts total')[0]+' pts total');
   event[1]=actual[1];event[2]=3000;
 }
 const spinner=event[0]==='toast' && event[3]==='point-cloud-progress' && event[1].children[0];
 if(spinner){
   const body=event[1],caption=body.children[1],title=caption.children[0];
   body.props.style.gap='5px';
   caption.props.style={minWidth:0};
   title.props.style={display:'block'};
   title.children[0]=title.children[0].replace(/:$/,'');
   caption.children[1]={tag:'span',props:{style:{opacity:0.8}},children:[caption.children[1]]};
   spinner.tag='span';spinner.props['aria-hidden']='true';
   delete spinner.props.style.width;
   Object.assign(spinner.props.style,{height:'8px',flex:'0 0 8px'});
 }
}
assert.deepEqual(feedbackTrace(b.trace),expected);assert.deepEqual(b.w.state,a.w.state);assert.deepEqual([b.w._cameraLon,b.w._cameraLat,b.w._baseAlt,b.w._nudgeX,b.w._nudgeY,b.w._nudgeZ],[a.w._cameraLon,a.w._cameraLat,a.w._baseAlt,a.w._nudgeX,a.w._nudgeY,a.w._nudgeZ]);return b}
test('null result reports unavailable and does not mutate retained cloud or render',()=>{compare(h=>{h.w.acceptPointCloudResult(null,h.session);assert.deepEqual(h.trace,[['issue','Cloud unavailable for this image. Try the next image or retry.',false]])})});
test('ready renderer retains full result and ordered subset, clears highlight then uploads/resizes',()=>{compare(h=>{h.apply();assert.strictEqual(h.w._pointCloudAcquisition.result,h.result);assert.strictEqual(h.result.points,h.points);const names=h.trace.map(x=>x[0]);assert(names.indexOf('retain')<names.indexOf('map'));assert.deepEqual(names.slice(names.indexOf('highlight'),names.indexOf('highlight')+3),['highlight','points','resize']);assert(names.indexOf('finish')<names.indexOf('toast'))})});
test('unready/absent renderer attaches a shallow result with borrowed subset points',()=>{for(const missing of ['unready','absent'])compare(h=>{if(missing==='absent')h.w._pointCloudViewerRenderer=null;else h.w._pointCloudViewerRenderer.ready=false;h.apply();const attached=h.trace.find(x=>x[0]==='attach')[1];assert.notStrictEqual(attached,h.result);assert.strictEqual(attached.points,h.w._filteredPointCloudPoints);assert.strictEqual(h.w._pointCloudAcquisition.result.points,h.points)})});
test('automatic same-cluster query changes retain offsets; manual/changed clusters reset',()=>{for(const automatic of [false,true])for(const same of [false,true])compare(h=>{h.session.automatic=automatic;if(!same)h.w._pointCloudAcquisition.result.sfmClusterUrl='other';h.apply();assert.equal(h.w._nudgeX,automatic&&same?1:0)})});
test('existing lasso clears before retaining replacement, but not without prior result',()=>{for(const previous of [false,true])compare(h=>{h.w.state.isLassoMode=true;if(!previous)h.w._pointCloudAcquisition.result=null;h.apply();assert.equal(h.trace.some(x=>x[0]==='lasso'),previous);if(previous)assert(h.trace.findIndex(x=>x[0]==='lasso')<h.trace.findIndex(x=>x[0]==='retain'))})});
test('automatic followed corridor rejects only above 100000 before retention/render',()=>{for(const count of [100000,100001])compare(h=>{h.session.automatic=true;h.w.state.pointCloudFollowImages=true;h.result.points=Array(count).fill(point());h.apply();assert.equal(h.trace.some(x=>x[0]==='retain'),count===100000);if(count>100000)assert(!h.trace.some(x=>['map','finish','toast'].includes(x[0])))})});
test('manual and non-follow loads bypass automatic corridor rejection',()=>{for(const automatic of [false,true])compare(h=>{h.session.automatic=automatic;h.w.state.pointCloudFollowImages=false;h.apply();assert(h.trace.some(x=>x[0]==='retain'))})});
test('camera uses strict frame ID equality, then map location, then computed fallback',()=>{for(const mode of ['frame','numeric','map','computed'])compare(h=>{h.session.sequenceImages=mode==='frame'?[{id:'A',lon:.001,lat:.002}]:mode==='numeric'?[{id:1,lon:1,lat:2}]:[];if(mode==='numeric')h.session.imageId='1';if(mode==='computed')delete h.result.mapImageLocation;h.apply();assert.equal(h.w._cameraLon,mode==='frame'?.001:0)})});
test('initial bearing basis stays captured while post-map dimensions/camera remain live',()=>{compare(h=>{h.onMap(()=>{h.w.bearing=90;h.w.state.pointCloudLength=5;h.w.state.pointCloudWidth=3;h.w._cameraLon=2/111320});h.apply();assert.equal(h.trace.filter(x=>x[0]==='bearing').length,1);assert(h.trace.some(x=>x[0]==='rings'&&x[1]===5))})});
test('partial result reports after success feedback without resetting failure history',()=>{compare(h=>{h.result.diagnostics={partial:true};h.apply();assert(!h.trace.some(x=>x[0]==='resetFailures'));assert(h.trace.findIndex(x=>x[0]==='toast')<h.trace.findIndex(x=>x[0]==='issue'));assert.equal(h.w.state.pointCloudIncomplete,true)})});
test('complete result resets failure history after finish/success and clears pause',()=>{compare(h=>{h.apply();assert.deepEqual(h.trace.slice(-2).map(x=>x[0]),['resetFailures','state']);assert.equal(h.w.state.pointCloudAutoPaused,false)})});
test('batched state preserves synchronous retention, map/viewer and old-state reads',()=>{compare(h=>{h.w.state.pointCloudLength=0;h.apply();assert.strictEqual(h.w._pointCloudAcquisition.result,h.result);assert(h.trace.some(x=>x[0]==='rings'&&x[1]===75));h.flush();assert.equal(h.w.state.pointCloudVisible,true)},{batched:true})});
test('progress text/duration/owner match for manual and automatic loads',()=>{for(const automatic of [false,true])compare(h=>{h.session.automatic=automatic;h.w.showPointCloudProgress('700 / 10000',h.session);assert.equal(h.trace[0][2],15000);assert.equal(h.trace[0][3],'point-cloud-progress')})});
test('compact success shows visible and total counts for 3000ms',()=>{for(const count of [1,2])for(const duplicates of [0,4])compare(h=>{h.result.clusterCount=count;h.result.duplicatesRemoved=duplicates;h.apply();assert(h.trace.some(x=>x[0]==='toast'))})});
test('empty/frozen source retains original floor behavior and never mutates point order',()=>{for(const empty of [false,true])compare(h=>{if(empty)h.result.points=[];const points=h.result.points;const before=structuredClone(points);points.forEach(Object.freeze);Object.freeze(points);h.apply();assert.deepEqual(points,before);if(empty)assert.equal(h.w._baseAlt,undefined)})});

function autoFrame(){
 const h=setup('working')
 h.w.state.cloudDisplay={enhancedMode:1}
 h.w.state.pointCloudFollowImages=true
 h.session.automatic=true
 h.result.mapImageLocation={lon:0,lat:0}
 return h
}
const patchAt=(x,z,n)=>Array.from({length:n},(_,i)=>point(x,i%4,z))
test('Auto rejects a low tail as ground and keeps a nearby same-cluster shot on the road',()=>{
 const h=autoFrame()
 h.result.points=patchAt(0,17,60)
 h.apply()
 const previous=h.w._pointCloudAcquisition.result
 const next={...previous,imageId:'B',sfmClusterUrl:'cluster?renewed',
   points:[...patchAt(10,-23,15),...patchAt(10,17.2,85)]}
 h.w.acceptPointCloudResult(next,{...h.session,imageId:'B',sequenceImages:[{id:'B',...point(10)}]})
 assert.equal(h.w._baseAlt,17.2)
 assert.equal(h.w._pointCloudAcquisition.result,next)
 const other={...next,imageId:'C',sfmClusterUrl:'different',points:patchAt(10,90,60)}
 h.w.acceptPointCloudResult(other,{...h.session,imageId:'C',sequenceImages:[{id:'C',...point(10)}]})
 assert.equal(h.w._baseAlt,90)
})
test('Auto uses the exact shot and local road instead of distant low elevations',()=>{
 const h=autoFrame()
 h.result.captureCenter={match:'id',alt:19}
 h.result.points=[...patchAt(0,-40,60),...patchAt(9,17,35),...patchAt(80,-80,500)]
 h.apply()
 assert.equal(h.w._baseAlt,17)
 assert.equal(h.w._pointCloudAcquisition.result,h.result)
})
test('Auto skips uncertain elevations before replacing the map, photo, camera or selection',()=>{
 for(const points of [patchAt(0,12,5),[...patchAt(0,-30,60),...patchAt(9,12,500)],
    [...patchAt(0,-30,10),...patchAt(0,12,90)]]){
   const h=autoFrame(),old=h.w._pointCloudAcquisition.result
   h.w._cameraLon=1
   h.result.points=points
   h.apply()
   assert.equal(h.w._pointCloudAcquisition.result,old)
   assert.equal(h.w._cameraLon,1)
   assert.deepEqual(h.trace.map(x=>x[0]),['bearing','issue'])
 }
})
test('Legacy keeps the original floor policy during follow',()=>{
 const h=autoFrame()
 h.w.state.cloudDisplay.enhancedMode=0
 h.result.points=[...patchAt(0,17,40),...patchAt(80,-80,500)]
 h.apply()
 assert.equal(h.w._baseAlt,-80)
})

test('manual Max and street keep the current photo floor when extra sources bias the fifth percentile',()=>{
 for(const scope of ['area','street']){
  const h=setup('working')
  h.w.state.cloudDisplay={enhancedMode:1}
  h.result.scope='capture'
  h.result.points=patchAt(0,17,70)
  h.apply()
  const rows=Array.from({length:29},(_,i)=>patchAt(0,i<3?-24:17.3,30).map(p=>({...p,sourceCluster:i}))).flat()
  const expanded={...h.result,scope,points:rows,sfmClusterUrl:'cluster?renewed',clusterCount:29}
  h.w.acceptPointCloudResult(expanded,h.session)
  assert.equal(h.w._pointCloudAcquisition.result,expanded)
  assert.equal(h.w._baseAlt,17)
  assert.equal(rows[0].alt,-24)
 }
})

test('direct area uses the capture catalog index even when the first source is lower',()=>{
 const h=setup('working')
 h.w.state.cloudDisplay={enhancedMode:1}
 Object.assign(h.result,{scope:'area',reconstructions:[{relation:'nearby'},{relation:'capture'}],
   points:[...patchAt(0,-20,40).map(p=>({...p,sourceCluster:0})),...patchAt(0,19,70).map(p=>({...p,sourceCluster:1}))]})
 h.apply()
 assert.equal(h.w._baseAlt,19)
})

test('Max with a detached neighborhood retains current photo before render',()=>{
 for(const z of [-30,55]){
  const h=setup('working')
  h.w.state.cloudDisplay={enhancedMode:1}
  h.result.scope='capture'
  h.result.points=patchAt(0,17,60)
  h.apply()
  h.trace.length=0
  h.w.acceptPointCloudResult({...h.result,scope:'area',points:h.result.points.concat(patchAt(80,z,500))},h.session)
  assert.equal(h.w._pointCloudAcquisition.result,h.result)
  assert.deepEqual(h.trace.map(x=>x[0]),['issue'])
 }
})
test('only stationary enhanced GPU follow accepts an exact capture over 100k',()=>{
 for(const scope of ['capture','area','street'])for(const [playing,source,expected] of [[false,'A',true],[true,'A',false],[false,'B',false]]){
  const h=setup('working')
  Object.assign(h.w.state,{pointCloudFollowImages:true,cloudGpu:true,cloudDisplay:{enhancedMode:1},imagePlaybackActive:playing})
  h.session.automatic=true
  Object.assign(h.result,{scope,sourceImageId:source,points:Array(100001).fill(point())})
  h.apply()
  assert.equal(h.trace.some(x=>x[0]==='retain'),expected)
 }
})
