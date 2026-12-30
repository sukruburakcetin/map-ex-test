const { englishFunction, bindEnglish, feedbackTrace } = require('./helpers/englishFixture.cjs');
/** Compare frozen original cloud-hit branch with actual runtime routing and recording tool owners.
 * A navigation sentinel proves which hits consume the click; held centers expose live-viewer refresh.
 */
const fs=require('fs'),path=require('path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript'),root=path.resolve(__dirname,'..');
const compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
const m={exports:{}};englishFunction('module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudHitRouting.ts','utf8')))(m,m.exports);
const fixture=JSON.parse(fs.readFileSync(__dirname+'/fixtures/pointCloudHitRouting.baseline.json','utf8'));const source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),sf=ts.createSourceFile('widget.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),cl=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='Widget');const adapter=cl.members.find(n=>n.name?.getText(sf)==='_pointCloudHits').getText(sf);
const call='if (this._pointCloudHits.route(response.results)) return;';assert.equal(fs.readFileSync(root+'/src/features/navigation/mapClickDispatch.ts','utf8').split('if (host.cloudHits.route(response.results)) return;').length,2);assert(source.includes('get cloudHits() { return widget._pointCloudHits; }'));
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject}},flush=async()=>{for(let i=0;i<12;i++)await Promise.resolve()};
const geom=()=>({longitude:10,latitude:20,z:30});const hit=(attributes={pointIndex:2,originalIndex:0},geometry=geom())=>({layer:{id:'point-cloud-layer'},graphic:{attributes,geometry}});
function setup(kind,{hold=false,batched=false}={}){
 const trace=[],pending=[],center=deferred();const code='class Widget{'+(kind==='working'?adapter:'')+' handle(response:any){'+(kind==='baseline'?fixture.branch:call)+'this.navigate();}};return Widget;';const Harness=englishFunction('PointCloudHitRouting',compile(code))(m.exports.PointCloudHitRouting);const w=bindEnglish(new Harness());
 w.state={isMeasureMode:false,isSightMode:false,isViewshedMode:false,jimuMapView:{},measurePoints:[]};const points=[{rawLon:1,rawLat:2,lon:3,lat:4,alt:5},{rawLon:6,rawLat:7,lon:8,lat:9,alt:10},{rawLon:11,rawLat:12,lon:13,lat:14,alt:15}];w._pointCloudAcquisition={result:{points}};w._pointCloudMapLayer={updating:false};w._sight={ready:true,place:g=>trace.push(['sight',g])};w.ensureViewshedOwner=()=>({place:g=>{trace.push(['viewshed',g]);return Promise.resolve()}});w._pointCloudViewerRenderer={setHighlight:index=>trace.push(['highlight',index])};
 let throwResize=false;const viewer={resize:()=>{trace.push(['resize']);if(throwResize)throw Error('resize failed')},getCenter:()=>{trace.push(['getCenter']);return hold?center.promise:Promise.resolve([.2,.8])},setCenter:c=>trace.push(['setCenter','original',c])};w.mapillaryViewer=viewer;w.showToast=(...args)=>trace.push(['toast',...args]);w.setState=(patch,cb)=>{trace.push(['state',structuredClone(patch)]);const run=()=>{Object.assign(w.state,patch);cb?.()};if(batched)pending.push(run);else run()};w.updateMeasurementGraphics=()=>trace.push(['measurement']);w.navigate=()=>trace.push(['navigate']);
 return{w,trace,center,points,viewer,click:results=>w.handle({results}),flushState:()=>pending.splice(0).forEach(fn=>fn()),throwResize:()=>throwResize=true};
}
async function compare(run,options){const a=setup('baseline',options),b=setup('working',options);await run(a);await run(b);assert.deepEqual(feedbackTrace(b.trace),feedbackTrace(a.trace));assert.deepEqual(b.w.state,a.w.state);return b}
test('normal cloud hit highlights filtered index, refreshes center and consumes navigation',async()=>{await compare(async h=>{h.click([hit()]);await flush();assert.deepEqual(h.trace.map(x=>x[0]),['highlight','resize','getCenter','setCenter']);assert.equal(h.trace[0][1],2)})});
test('missing cloud hit clears highlight/resizes before continuing navigation',async()=>{await compare(async h=>{h.click([{layer:{id:'other'},graphic:{geometry:geom()}}]);await flush();assert.deepEqual(h.trace,[['highlight',-1],['resize'],['navigate']])})});
test('first matching layer and layer-versus-graphic-layer precedence remain unchanged',async()=>{await compare(async h=>{h.click([{layer:{id:'other'},graphic:{layer:{id:'point-cloud-layer'},geometry:geom()}},{graphic:{layer:{id:'point-cloud-layer'},geometry:geom(),attributes:{pointIndex:1}}},hit()]);await flush();assert.equal(h.trace[0][1],1)})});
test('first matching result without graphic retains miss behavior even if later graphic matches',async()=>{await compare(async h=>{h.click([{layer:{id:'point-cloud-layer'}},hit()]);await flush();assert(h.trace.some(x=>x[0]==='navigate'))})});
test('updating map consumes cloud click with exact feedback and no tool/highlight work',async()=>{await compare(async h=>{h.w._pointCloudMapLayer.updating=true;h.w.state.isMeasureMode=true;h.click([hit()]);await flush();assert.deepEqual(h.trace,[['toast','Updating point-cloud display. Select the point again in a moment.',2000]])})});
test('mixed-case/nullish attributes and ObjectID fallback retain original indices',async()=>{for(const attrs of [{pointIndex:0,pointindex:2},{pointindex:1,originalindex:0},{ObjectID:3},{objectid:2},{ObjectID:0},{},{pointIndex:null,pointindex:1},{pointIndex:null,pointindex:null}])await compare(async h=>{h.click([hit(attrs)]);await flush()})});
test('measurement uses original source index and map geometry rather than filtered viewer index',async()=>{await compare(async h=>{h.w.state.isMeasureMode=true;const geometry=geom();h.click([hit({pointIndex:2,originalIndex:1},geometry)]);await flush();assert.deepEqual(h.w.state.measurePoints,[{mapLon:10,mapLat:20,mapZ:30,rawLon:6,rawLat:7,alt:10}]);assert(!h.trace.some(x=>['highlight','navigate'].includes(x[0])))})});
test('third measurement starts a new pair; queued measurement graphics stay in state callback',async()=>{await compare(async h=>{h.w.state.isMeasureMode=true;h.w.state.measurePoints=[{old:1},{old:2}];h.click([hit()]);assert(!h.trace.some(x=>x[0]==='measurement'));h.flushState();assert.equal(h.w.state.measurePoints.length,1);assert.equal(h.trace.at(-1)[0],'measurement')},{batched:true})});
test('raw zero fallback and missing measurement point retain consume behavior',async()=>{for(const missing of [false,true])await compare(async h=>{h.w.state.isMeasureMode=true;h.points[0].rawLon=0;h.points[0].rawLat=0;if(missing)h.w._pointCloudAcquisition.result=null;h.click([hit()]);await flush();assert(!h.trace.some(x=>x[0]==='navigate'));if(!missing)assert.equal(h.w.state.measurePoints[0].rawLon,3);else assert.equal(h.trace.length,0)})});
test('measurement then ready sight then viewshed precedence matches all tool flag combinations',async()=>{for(let flags=0;flags<8;flags++)for(const ready of [false,true])await compare(async h=>{h.w.state.isMeasureMode=!!(flags&1);h.w.state.isSightMode=!!(flags&2);h.w.state.isViewshedMode=!!(flags&4);h.w._sight.ready=ready;const geometry=geom();h.click([hit(undefined,geometry)]);await flush();if(h.trace.some(x=>x[0]==='sight'))assert.strictEqual(h.trace.find(x=>x[0]==='sight')[1],geometry)})});
test('sight readiness and map-view presence preserve fallthrough to highlight',async()=>{await compare(async h=>{h.w.state.isSightMode=true;h.w._sight=null;h.w.state.isViewshedMode=true;h.w.state.jimuMapView=null;h.click([hit()]);await flush();assert.equal(h.trace[0][0],'highlight')})});
test('missing renderer or viewer preserves hit consumption and miss navigation',async()=>{for(const missing of ['renderer','viewer'])await compare(async h=>{if(missing==='renderer')h.w._pointCloudViewerRenderer=null;else h.w.mapillaryViewer=null;h.click([hit()]);await flush();assert(!h.trace.some(x=>x[0]==='navigate'));h.click([]);assert.equal(h.trace.at(-1)[0],'navigate')})});
test('center completion reads replacement viewer and contains cleared-viewer errors',async()=>{for(const clear of [false,true])await compare(async h=>{h.click([hit()]);h.w.mapillaryViewer=clear?null:{setCenter:c=>h.trace.push(['setCenter','replacement',c])};h.center.resolve([.3,.7]);await flush();assert.equal(h.trace.some(x=>x[0]==='setCenter'),!clear)},{hold:true})});
test('center rejection stays silent and synchronous resize failure retains outer-handler propagation',async()=>{await compare(async h=>{h.click([hit()]);h.center.reject(Error('viewer offline'));await flush();assert.equal(h.trace.length,3)},{hold:true});await compare(async h=>{h.throwResize();assert.throws(()=>h.click([hit()]),{message:'resize failed'});await flush();assert(!h.trace.some(x=>x[0]==='navigate'))})});
test('measurement state callback retains live update target and borrowed point data stays unmodified',async()=>{await compare(async h=>{h.w.state.isMeasureMode=true;const before=structuredClone(h.points);h.points.forEach(Object.freeze);h.click([hit()]);h.w.updateMeasurementGraphics=()=>h.trace.push(['replacementMeasurement']);h.flushState();assert.equal(h.trace.at(-1)[0],'replacementMeasurement');assert.deepEqual(h.points,before)},{batched:true})});

test('native redraw keeps camera unchanged for point selection and clear',()=>{
 const h=setup('working');let frames=0;
 h.viewer.triggerRerender=()=>frames++;
 h.click([hit()]);h.click([]);
 assert.equal(frames,2);
 assert.ok(!h.trace.some(e=>['resize','getCenter','setCenter'].includes(e[0])));
});

function sceneFixture(){
 const h=setup('working'),seen=[],marks=[],pins=[],layer={id:'point-cloud-layer',visible:true,popupEnabled:false};
 const w=h.w; w.state.pointCloudVisible=true;
 w.state.imageId=w._pointCloudAcquisition.result.imageId='A';
 w._filteredPointCloudPoints=[h.points[2],h.points[0]];
 w._pointCloudMapLayer={layer,view:w.state.jimuMapView.view,
   resolveHoverIndex:a=>(a.objectid??a.ObjectID)===145 ? 0 : -1,objectIds:()=>[145]};
 w.describeCloudPoint=p=>seen.push(p);
 w.highlightPointCloudMapSelection=id=>marks.push(id);
 w._pointCloudViewerRenderer.setPinnedPoint=p=>pins.push(p);
 w.redrawPhoto=()=>h.trace.push(['redraw']);
 const click=(attrs={objectid:145,originalindex:2})=>h.click([{...hit(attrs),layer}]);
 return {...h,click,seen,marks,pins};
}
test('FeatureLayer picks use the same original point for the card and photo, and the assigned map ID',()=>{
 const h=sceneFixture();h.click();
 assert.equal(h.seen[0],h.points[2]);assert.equal(h.pins[0],h.seen[0]);
 assert.deepEqual(h.marks,[145]);assert.deepEqual(h.trace,[['redraw']]);
 h.w.state.isMeasureMode=true;h.click({ObjectID:145,originalIndex:2});
 assert.equal(h.seen.length,1);assert.equal(h.w.state.measurePoints.length,1);
});
test('stale ObjectIDs, replaced crops, lasso and previous clouds do not inspect or navigate',()=>{
 const h=sceneFixture();h.click({ObjectID:99,originalIndex:2});
 h.click({ObjectID:145,originalIndex:1});
 h.w.state.isLassoMode=true;h.click();h.w.state.isLassoMode=false;
 h.w.state.pointCloudPrevious=true;h.click();
 assert.deepEqual([h.seen,h.marks,h.pins,h.trace],[[],[],[],[]]);
});
test('scene-only inspection works without a photo renderer',()=>{
 const h=sceneFixture();h.w._pointCloudViewerRenderer=null;
 h.w.state.cloudDisplay={target:'scene'};h.click();
 assert.deepEqual(h.marks,[145]);assert.equal(h.seen[0],h.points[2]);
});
test('scene popup reads either field casing and keeps coordinate copy',()=>{
 const methods=['cloudSourceLabel','pointCloudPopupContent'].map(key=>cl.members.find(n=>n.name?.getText(sf)===key).getText(sf)).join('\n');
 const doc={createElement:tag=>({tag,style:{},children:[],append(...items){this.children.push(...items)},addEventListener(_,fn){this.click=fn}})};
 const W=new Function('document',compile('return class Widget{'+methods+'}'))(doc);
 const w=new W();let coords;
 Object.assign(w,{_t:k=>k,_owned:k=>k,_presentation:{number:String},copyImageCoordinates:(...a)=>{coords=a}});
 for(const attrs of [{cloudsource:3,cloudrole:'nearby'},{cloudSource:3,cloudRole:'nearby'}]){
   const popup=w.pointCloudPopupContent({graphic:{attributes:{...attrs,relativeheight:0,distancefromcamera:3,absolutealtitude:11},geometry:{latitude:1,longitude:2}}});
   assert.equal(popup.children[0].children[1],'#3 · Nearby capture');
   assert.ok(JSON.stringify(popup).includes('cloudEstimatedRelative'));
   popup.children.at(-1).click();assert.deepEqual(coords,[1,2]);
 }
 assert.equal(w.pointCloudPopupContent({graphic:{attributes:{cloudrole:'nearby',cloudsource:null}}}).children.length,0);
});

test('scene edits preserve direction, support cancel, undo clear and reset with tool state',()=>{
 const h=setup('working'), state=h.w.state, hits=h.w._pointCloudHits;
 state.isMeasureMode=true;
 const pick=i=>h.click([hit({pointIndex:i,originalIndex:i},geom())]);
 const action=a=>hits.measurementAction(a);
 const ids=()=>state.measurePoints.map(p=>p.rawLon);
 pick(0);pick(1);
 action(0);pick(2);
 assert.deepEqual(ids(),[11,6]);
 action(1);pick(0);
 assert.deepEqual(ids(),[11,1]);
 action('undo');action('undo');
 assert.deepEqual(ids(),[1,6]);
 action(1);action(1);
 assert.equal(hits.measurementEdit.endpoint,undefined);
 pick(2);
 assert.deepEqual(ids(),[11]);
 action('undo');action('clear');
 assert.deepEqual(ids(),[]);
 action('undo');
 assert.deepEqual(ids(),[1,6]);
 for(let i=0;i<25;i++)pick(i%3);
 for(let i=0;i<20;i++){assert.ok(hits.measurementEdit.canUndo);action('undo')}
 assert.equal(hits.measurementEdit.canUndo,false);
 pick(1);action(0);
 state.measurePoints=[];
 action('undo');
 assert.deepEqual(ids(),[]);
 assert.equal(hits.measurementEdit.endpoint,undefined);
});

test('Keep, swap, edit, remove and undo preserve the other pairs and respect session limits',()=>{
 const h=setup('working'), state=h.w.state, hits=h.w._pointCloudHits;
 state.isMeasureMode=true;
 const pick=i=>h.click([hit({pointIndex:i,originalIndex:i},geom())]);
 const act=a=>hits.measurementAction(a);
 pick(0); pick(1);
 const a=state.measurePoints;
 act('keep');
 assert.deepEqual(state.measurePoints,[]);
 pick(2); act({open:0});
 assert.equal(state.measurePoints.length,1);
 pick(1);
 const b=state.measurePoints;
 act({open:0});
 assert.deepEqual(state.measurePoints,a);
 assert.deepEqual(hits.retainedMeasurements,[b]);
 act(1);pick(2);
 const edited=state.measurePoints;
 act('keep');
 act({remove:0});
 assert.deepEqual(hits.retainedMeasurements,[edited]);
 act('undo');
 assert.deepEqual(hits.retainedMeasurements,[b,edited]);
 act({open:1});
 assert.deepEqual(state.measurePoints,edited);
 act('clear');
 assert.deepEqual(hits.retainedMeasurements,[b]);
 for(let i=0;i<20;i++){pick(0);pick(2);act('keep')}
 assert.equal(hits.retainedMeasurements.length,20);
 assert.equal(state.measurePoints.length,2);
 state.measurePoints=[];
 assert.deepEqual(hits.retainedMeasurements,[]);
});

test('restore replaces active and kept pairs together and undo restores the previous set',()=>{
 const h=setup('working'), state=h.w.state, hits=h.w._pointCloudHits;
 state.isMeasureMode=true;
 h.click([hit()]);h.click([hit()]);
 const a=state.measurePoints;
 hits.measurementAction('keep');
 h.click([hit()]);
 const draft=state.measurePoints;
 hits.restoreMeasurements(a,[]);
 assert.deepEqual(state.measurePoints,a);
 assert.deepEqual(hits.retainedMeasurements,[]);
 hits.measurementAction('undo');
 assert.deepEqual(state.measurePoints,draft);
 assert.deepEqual(hits.retainedMeasurements,[a]);
});

test('endpoint support excludes the anchor, duplicates and other sources, and handles restored samples',()=>{
 const h=setup('working'), hits=h.w._pointCloudHits;
 h.w.state.isMeasureMode=true;
 h.points[0].sourceCluster=1;
 h.points[1].sourceCluster=2;
 h.click([hit()]);h.click([hit({pointIndex:1,originalIndex:1})]);
 const a=h.points[0],b=h.points[1];
 const result={points:[a,b,{...a},{...a,alt:a.alt+.125},{...a,alt:a.alt-.125},{...a,alt:a.alt+.5},{...a,alt:a.alt+.1,sourceCluster:2}]};
 const nearby=(r,p)=>r.points.flatMap((q,i)=>p.lon===q.lon?[i]:[]);
 const check=()=>hits.endpointSupport(result,nearby);
 assert.deepEqual(check(),[{close:2,total:3,nearest:.125,source:1},{close:0,total:0,nearest:null,source:2}]);
 hits.restoreMeasurements(structuredClone(h.w.state.measurePoints),[]);
 assert.equal(check()[0],null);
 assert.equal(check()[1].source,2);
 result.points.splice(2,1);
 assert.equal(check()[0].close,2);
});
