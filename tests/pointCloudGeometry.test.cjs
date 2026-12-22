const { englishFunction, bindEnglish, feedbackTrace } = require('./helpers/englishFixture.cjs');
/** Baseline comparisons use the real runtime adapters, geographic math and candidate index.
 * Recording scene/viewer adapters expose property values and state/callback order.
 */
const fs=require('fs'),path=require('path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');
const root=path.resolve(__dirname,'..'),fixture=JSON.parse(fs.readFileSync(__dirname+'/fixtures/pointCloudGeometry.baseline.json','utf8'));
const compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,jsxFactory:'jsx'}}).outputText;
function functions(file,names,prefix=''){const sf=ts.createSourceFile(file,fs.readFileSync(root+'/src/utils/'+file,'utf8'),ts.ScriptTarget.Latest,true);return englishFunction(compile(prefix+names.map(name=>sf.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name.text===name).getText(sf).replace(/^export /,'')).join('\n')+';return {'+names.join(',')+'};'))()}
const metric=functions('geoUtils.ts',['distanceMeters']);
const cloud=functions('pointCloudUtils.ts',['pointCloudCandidates','pointCloudCorridorCount','summarizePointCloud'],'const corridorIndexes=new WeakMap();\n');
// The count helper also needs the same distance-independent candidate envelope.
const m={exports:{}};englishFunction('require','module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/pointCloudGeometry.ts','utf8')))(id=>id.endsWith('/geoUtils')?metric:cloud,m,m.exports);const geometry=m.exports;
function methods(kind){const sf=ts.createSourceFile('widget.tsx',kind==='baseline'?fixture.source:fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),cl=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='Widget');return [...(kind==='working'?['_pointCloudCrop','_pointCloudResult']:[]),'acceptPointCloudResult','renderPointCloudMapLayer','handlePointCloudLengthChange','handlePointCloudWidthChange'].map(name=>{const n=cl.members.find(m=>m.name?.getText(sf)===name);assert(n,name);return n.getText(sf)}).join('\n')}
const policy={exports:{}};englishFunction('module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/pointCloudMapPolicy.ts','utf8')))(policy,policy.exports);
const crop={exports:{}};englishFunction('require','module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudCrop.ts','utf8')))(()=>geometry,crop,crop.exports);
const application={exports:{}};englishFunction('require','module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudResultApplication.ts','utf8')))(id=>id==='./pointCloudGeometry'?geometry:cloud,application,application.exports);
const feedback={exports:{}};englishFunction('require','module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudResultFeedback.tsx','utf8')))(id=>id==='jimu-core'?{jsx:(tag,props,...children)=>({tag,props:props||{},children})}:{Check:'check'},feedback,feedback.exports);
const globals={...feedback.exports,...application.exports,...crop.exports,...policy.exports,...geometry,...metric,...cloud,POINT_CLOUD_CONFIG:{FETCH_LENGTH:300,FETCH_WIDTH:30,LENGTH_MAX:300,WIDTH_MAX:80,GROUND_MODE_HEIGHT_M:1.5},jsx:(tag,props,...children)=>({tag,props:props||{},children}),Icons:{Check:'check'}};
const Harness={};for(const kind of ['baseline','working'])Harness[kind]=englishFunction(...Object.keys(globals),compile('class Harness {'+methods(kind)+'};return Harness;'))(...Object.values(globals));
const clone=x=>structuredClone(x);
function at(east,north,alt=12,extra={},lon=0,lat=0){return {lon:lon+east/(111320*Math.cos(lat*Math.PI/180)),lat:lat+north/111320,rawLon:lon+.0001+east/(111320*Math.cos(lat*Math.PI/180)),rawLat:lat-.0001+north/111320,alt,r:100,g:150,b:200,...extra}}
function result(points,lon=0,lat=0){return {imageId:'A',points,computedImageLocation:{lon,lat},mapImageLocation:{lon,lat},sfmClusterUrl:'cluster',clusterCount:2,totalPoints:points.length,wasDownsampled:false,duplicatesRemoved:0}}
function setup(kind,{points=[at(0,0),at(8,12)],lon=0,lat=0,state={},batched=false}={}){
 const w=bindEnglish(new Harness[kind]()),trace=[],pending=[],r=result(clone(points),lon,lat);
 w.state={imageId:'A',sequenceImages:[{id:'A',lon,lat}],jimuMapView:{view:{type:'3d',map:{},destroyed:false}},pointCloudLength:0,pointCloudWidth:0,pointCloudActualLength:300,pointCloudMaxLength:300,pointCloudColorMode:'rgb',pointCloudVisible:true,...state};
 w._pointCloudAcquisition={result:r,retain(next){this.result=next;trace.push(['retain',next])},resetFailures(){trace.push(['resetFailures'])}};
 Object.assign(w,{_cameraLon:lon,_cameraLat:lat,_nudgeX:1.2,_nudgeY:-2.3,_nudgeZ:.4,_baseAlt:10,_groundMode:false,bearing:30});
 w.setState=(p,callback)=>{trace.push(['setState',clone(p)]);const run=()=>{Object.assign(w.state,p);callback?.()};if(batched)pending.push(run);else run()};w.flush=()=>{while(pending.length)pending.shift()()};
 w.getStreetBearing=()=>{trace.push(['bearing',w.bearing]);return w.bearing};w.clearLasso=()=>trace.push(['clearLasso']);w.showToast=(...args)=>trace.push(['toast',...args]);w.recordPointCloudIssue=(...args)=>trace.push(['issue',...args]);w.drawConcentricRings=n=>trace.push(['rings',n]);
 w._pointCloudViewerRenderer={ready:true,setHighlight:i=>trace.push(['highlight',i]),updatePoints:pts=>trace.push(['viewerPoints',pts])};w.mapillaryViewer={resize:()=>trace.push(['resize'])};w.addViewerPointCloudRenderer=(r,id)=>trace.push(['attachViewer',r,id]);
 w.ensurePointCloudMapLayerOwner=()=>({beginUpdate(){trace.push(['beginUpdate']);return 1},update(properties){trace.push(['mapUpdate',properties]);w.lastMap=properties}});
 return {kind,w,r,trace,render:()=>w.renderPointCloudMapLayer(true),commit:(automatic=false,next=r)=>w.acceptPointCloudResult(next,{imageId:'A',sequenceImages:w.state.sequenceImages,automatic,finishProgress:()=>trace.push(['finishProgress'])})};
}
// Compare ordering and the crop text against the original detailed notification.
function geometryTrace(trace, baseline) {
 return feedbackTrace(trace).map(event=>{
   if(event[0]!=='toast')return event;
   assert.equal(event[2],baseline?6000:3000);
   const rows=event[1].children;
   return ['toast',baseline?rows[2].children[0]:rows[1].children[1].children[0]];
 });
}
function compare(run,options){const a=setup('baseline',options),b=setup('working',options);run(a);run(b);assert.deepEqual(geometryTrace(b.trace,false),geometryTrace(a.trace,true));assert.deepEqual(b.w.state,a.w.state);assert.equal(b.w._baseAlt,a.w._baseAlt);return {a,b}}
test('map features preserve RGB/elevation properties, raw distance, shifted placement and stable indices',()=>{for(const pointCloudColorMode of ['rgb','elevation'])compare(h=>{h.render();const f=h.w.lastMap.features;assert.equal(f[0].attributes.originalIndex,0);assert.notEqual(f[0].attributes.distanceFromCamera,0);assert.equal(f[0].geometry.z,2.4)},{state:{pointCloudColorMode}})});
test('initial commit preserves extents, floor, calibration retention, map/viewer order and result identity',()=>{for(const automatic of [false,true])compare(h=>{const p=h.r.points;h.commit(automatic);assert.equal(h.w._pointCloudAcquisition.result,h.r);assert.equal(h.r.points,p);assert.equal(h.w._filteredPointCloudPoints[0],p[0]);assert.equal(h.w._nudgeX,automatic?1.2:0)})});
test('initial camera fallback uses map position then computed position when frame is absent',()=>{for(const fallback of ['map','computed'])compare(h=>{h.w.state.sequenceImages=[];if(fallback==='computed')delete h.r.mapImageLocation;h.commit();assert.equal(h.w._cameraLon,0);assert.equal(h.w._cameraLat,0)})});
test('length and width controls preserve clamps, rings, map edits and viewer array order',()=>{for(const size of [-5,0,2,5,17,1000])compare(h=>{h.w.handlePointCloudLengthChange(size);h.w.handlePointCloudWidthChange(size);const ids=h.w._filteredPointCloudPoints.map(p=>h.r.points.indexOf(p));assert.deepEqual(ids,[...ids].sort((a,b)=>a-b));assert.equal(h.w.state.pointCloudLength,size<=0?0:Math.min(size,300));assert.equal(h.w.state.pointCloudWidth,size<=0?0:Math.max(5,Math.min(size,80)))})});
test('batched length callback retains pre-update bearing/width but reads current camera position',()=>{compare(h=>{h.w.handlePointCloudLengthChange(10);h.w.bearing=90;h.w.state.pointCloudWidth=3;h.w._cameraLon=.00001;h.w.flush();assert(h.trace.some(x=>x[0]==='bearing'&&x[1]===30));assert(h.trace.some(x=>x[0]==='bearing'&&x[1]===90))},{batched:true,state:{pointCloudWidth:8}})});
test('batched width callback captures bearing after map/ring updates and uses current length',()=>{compare(h=>{h.w.handlePointCloudWidthChange(10);h.w.bearing=90;h.w.state.pointCloudLength=7;h.w.flush();const bearings=h.trace.filter(x=>x[0]==='bearing');assert(bearings.every(x=>x[1]===90))},{batched:true})});
test('size controls retain missing cloud, hidden cloud and absent viewer gates',()=>{for(const gate of ['cloud','hidden','viewer'])compare(h=>{if(gate==='cloud')h.w._pointCloudAcquisition.result=null;if(gate==='hidden')h.w.state.pointCloudVisible=false;if(gate==='viewer')h.w._pointCloudViewerRenderer=null;h.w.handlePointCloudLengthChange(10);h.w.handlePointCloudWidthChange(10);assert(!h.trace.some(x=>x[0]==='viewerPoints'))})});
test('corridor boundaries include edges and exclude just-outside points on either side',()=>{compare(h=>{h.w.bearing=0;h.render();assert.deepEqual(h.w.lastMap.features.map(f=>f.attributes.originalIndex),[0,1,2,3,4])},{points:[at(0,0),at(5,0),at(-5,0),at(0,10),at(0,-10),at(5.001,0),at(0,10.001)],state:{pointCloudLength:10,pointCloudWidth:5}})});
test('full length keeps width crop; full width keeps symmetric forward/backward crop',()=>{for(const [length,width]of [[0,5],[10,0],[0,0],[-1,-1],[NaN,NaN]])compare(h=>{h.w.bearing=0;h.render();h.w.handlePointCloudLengthChange(length);assert(h.w.lastMap.features.length<=h.r.points.length)},{points:[at(0,0),at(20,0),at(0,-20),at(-20,20)],state:{pointCloudLength:length,pointCloudWidth:width}})});
test('rotations and nonzero WGS84 origins retain exact numeric map/renderer outputs',()=>{for(const lat of [-75,0,67,85])for(const bearing of [0,90,180,270,359.9])compare(h=>{h.w.bearing=bearing;h.render()},{lon:179.7,lat,points:[at(0,0,17,{},179.7,lat),at(7,-12,2,{},179.7,lat),at(-25,30,-8,{},179.7,lat)],state:{pointCloudLength:20,pointCloudWidth:10}})});
test('candidate grid reuses identity and leaves gaps in logical IDs while viewer indices stay dense',()=>{compare(h=>{h.w.bearing=0;h.render();const f=h.w.lastMap.features;assert.deepEqual(f.map(x=>[x.attributes.ObjectID,x.attributes.pointIndex]),[[1,0],[3,1]]);h.render()},{points:[at(1,1),at(200,200),at(-1,-1)],state:{pointCloudLength:5,pointCloudWidth:5}})});
test('RGB defaults, normalized channels, black, rounding and color insertion order match baseline',()=>{compare(h=>{h.render();const f=h.w.lastMap.features;assert.equal(f[0].attributes.colorCode,'#000000');assert.equal(f[1].attributes.colorCode,'#8040ff');assert.equal(f[2].attributes.colorCode,'#a0a0a0');assert.equal(h.w.lastMap.renderer.uniqueValueInfos.length,4)},{points:[at(0,0,1,{r:0,g:0,b:0}),at(1,0,1,{r:.5,g:.25,b:1}),at(2,0,1,{r:undefined,g:undefined,b:undefined}),at(3,0,1,{r:256,g:128,b:16}),at(4,0,1,{r:.5,g:.25,b:1})]})});
test('floor switches to nearby sample only above 50 points and never mutates source order',()=>{for(const nearCount of [50,51])compare(h=>{const ids=[...h.r.points];Object.freeze(h.r.points);for(const p of h.r.points)Object.freeze(p);h.commit();assert.equal(h.w._baseAlt,nearCount===50?0:100);assert.deepEqual(h.r.points,ids)},{points:[...Array.from({length:nearCount},()=>at(0,0,100)),...Array.from({length:100},()=>at(30,0,0))]})});
test('empty cloud retains zero extents, undefined floor and empty feature/viewer arrays',()=>{compare(h=>{h.commit();assert.equal(h.w.state.pointCloudActualLength,0);assert.equal(h.w.state.pointCloudActualWidth,0);assert.equal(h.w._baseAlt,undefined);assert.deepEqual(h.w._filteredPointCloudPoints,[])},{points:[]})});
test('extent caps, 10-meter extent rounding and source-height precision remain unchanged',()=>{compare(h=>{h.commit();assert.equal(h.w.state.pointCloudActualLength,300);assert.equal(h.w.state.pointCloudActualWidth,30);h.w._baseAlt=12.345;h.w._nudgeZ=.006;h.render()},{points:[at(0,0,-12.346),at(1000,1000,123.456)]})});
test('geometry borrows input points without copying/mutating them or source order',()=>{const points=[at(0,0),at(100,100)],r=result(points);const basis=Object.freeze(geometry.pointCloudCorridorBasis(0));const filtered=geometry.filterPointCloudCorridor(Object.freeze(points),0,0,basis,5,5);assert.notEqual(filtered,points);assert.equal(filtered[0],points[0]);assert.equal(filtered.length,1);const before=clone(r);geometry.preparePointCloudMapGeometry(r,{cameraLon:0,cameraLat:0,basis,length:5,halfWidth:5,baseAltitude:10,nudgeX:1,nudgeY:2,nudgeZ:3});assert.deepEqual(r,before)});

test('a 2D view skips scene geometry and the same result renders after switching to 3D', () => {
 const h=setup('working');
 const view=h.w.state.jimuMapView.view;
 view.type='2d';
 h.render();
 assert.deepEqual(h.trace,[]);
 view.type='3d';
 h.render();
 assert.equal(h.w.lastMap.result,h.r);
 assert.equal(h.w.lastMap.features.length,2);
});
