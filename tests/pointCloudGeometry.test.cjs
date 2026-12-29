const { englishFunction, bindEnglish, feedbackTrace } = require('./helpers/englishFixture.cjs');
/** Baseline comparisons use the real runtime adapters, geographic math and candidate index.
 * Recording scene/viewer adapters expose property values and state/callback order.
 */
const fs=require('fs'),path=require('path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');
const root=path.resolve(__dirname,'..'),fixture=JSON.parse(fs.readFileSync(__dirname+'/fixtures/pointCloudGeometry.baseline.json','utf8'));
const compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,jsxFactory:'jsx'}}).outputText;
function functions(file,names,prefix=''){const sf=ts.createSourceFile(file,fs.readFileSync(root+'/src/utils/'+file,'utf8'),ts.ScriptTarget.Latest,true);return englishFunction(compile(prefix+names.map(name=>sf.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name.text===name).getText(sf).replace(/^export /,'')).join('\n')+';return {'+names.join(',')+'};'))()}
const metric=functions('geoUtils.ts',['distanceMeters']);
const cloud=functions('pointCloudUtils.ts',['pointCloudCandidates','pointCloudNeighbors','pointCloudCorridorCount','summarizePointCloud'],'const corridorIndexes=new WeakMap();\n');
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

const {sourceCameraPath,inspectCameraCenters}=functions('pointCloudUtils.ts',['inspectCameraCenters','rodrigues','extractCameraPose','enuToWgs84','sourceCameraPath']);
const frames209=Array.from({length:7},(_,i)=>({id:String(i),lon:0,lat:i*5/111320}));
const poses209=()=>({refLla:{latitude:0,longitude:0,altitude:0},_rawRec:{shots:Object.fromEntries(
 frames209.map((p,i)=>[p.id,{rotation:[0,0,0],translation:[0,-5*i,-2*i]}]))}});
test('camera diagnostics separate missing, ambiguous, unmatched and rejected poses',()=>{
 const run=records=>sourceCameraPath(records,frames209,'0',{lon:0,lat:0},0).diagnostics;
 assert.equal(run(undefined).status,'missingRecords');
 assert.equal(run([poses209(),poses209()]).status,'multipleRecords');
 const r=poses209();
 r._rawRec.shots['0'].rotation=null;
 r._rawRec.shots['1'].translation[0]=90;
 const d=run([r]);
 assert.equal(d.status,'anchorRejected');
 assert.equal(d.invalidPose,1);
 assert.equal(d.beyondCamera60m,1);
 r._rawRec.shots={};
 assert.equal(run([r]).status,'emptyShots');
});
test('validated path still requires a corroborating surface',()=>{
 const camera=sourceCameraPath([poses209()],frames209,'0',{lon:0,lat:0},0);
 assert.equal(camera.matched,7);
 assert.equal(camera.diagnostics.status,'consistent');
 const report={support:19,cells:20,camera,source:[22,0]};
 assert.equal(geometry.supportedPitch(report),22);
 assert.equal(geometry.supportedPitch({...report,support:15}),undefined);
});
test('Check tilt reports terrain failures and a pose cache miss independently',()=>{
 const widget=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');
 const body=widget.slice(widget.indexOf('  private inspectSource ='),widget.indexOf('  private previewSourceHeight ='));
 const make=englishFunction('inspectSourceOrientation','sourceCameraPath','supportedPitch',
   compile('class Inspector {'+body+'}\nreturn new Inspector();'));
 const inspector=make((p,i,x,y,b,sample)=>{for(let j=0;j<4;j++)sample(0,0);return {}},sourceCameraPath,geometry.supportedPitch);
 const view={type:'3d',spatialReference:{isWGS84:true}};
 Object.assign(inspector,{state:{jimuMapView:{view},imageId:'0',pointCloudSceneFocus:{clusterKey:'a'},sequenceImages:frames209},
  _pointCloudAcquisition:{result:{imageId:'0',reconstructions:[{key:'a'}],computedImageLocation:{lon:0,lat:0}}},
  _pointCloudCache:new Map(),_nudgeX:0,_nudgeY:0,_cameraLat:0,_cameraLon:0,getStreetBearing:()=>0,ArcGISModules:{Point:class {}}});
 const first=inspector.inspectSource('a').diagnostics;
 assert.equal(first.poseSource,'cacheMiss');
 assert.equal(first.terrain.missingSampler,4);
 let calls=0;
 view.groundView={elevationSampler:{noDataValue:-9999,queryElevation(){
   if(++calls===1)throw Error('offline');
   return {z:[0,0,-9999,NaN,0][calls]};
 }}};
 assert.deepEqual(inspector.inspectSource('a').diagnostics.terrain,{attempted:4,accepted:1,queryFailed:1,noData:1,invalidElevation:1});
 view.spatialReference.wkid=4326;
 view.groundView.elevationSampler={extent:{xmin:-1,ymin:-1,xmax:1,ymax:1,spatialReference:{wkid:4326}},queryElevation:()=>({})};
 const d=inspector.inspectSource('a').diagnostics;
 assert.equal(d.terrain.missingZ,4);
 assert.equal(d.groundInfo.inside,4);
 assert.equal(d.groundInfo.sentinel,'unset');
 view.groundView.elevationSampler.extent.xmin=.5;
 assert.equal(inspector.inspectSource('a').diagnostics.groundInfo.outside,4);
});
test('decorated shot IDs give diagnostic evidence only, even for local centers',()=>{
 const frames=frames209.map((p,i)=>({...p,id:String(12000000+i)}));
 const rec=poses209();
 rec._rawRec.shots=Object.fromEntries(Object.values(rec._rawRec.shots).map((v,i)=>['prefix_'+frames[i].id+'.jpg',v]));
 const r=sourceCameraPath([rec],frames,frames[0].id,{lon:0,lat:0},0);
 assert.equal(r.diagnostics.status,'noMatchingIds');
 assert.equal(r.diagnostics.identity.sequenceTokenCandidates,7);
 assert.equal(r.diagnostics.identity.anchorTokenCandidates,1);
 assert.equal(r.diagnostics.identity.near60m,7);
 assert.ok(r.diagnostics.identity.forwardSpanM>25);
 assert.equal(r.pitch,undefined);
 assert.equal(JSON.stringify(r).includes(frames[0].id),false);
});
test('full supplied sequence overlap is independent of the 65-frame validation window',()=>{
 const frames=Array.from({length:120},(_,i)=>({id:String(i),lon:0,lat:0}));
 const r=sourceCameraPath([poses209()],frames,'80',{lon:0,lat:0},0,{relation:'nearby',imageId:'1'});
 assert.equal(r.diagnostics.identity.sequenceExact,7);
 assert.equal(r.diagnostics.identity.sourceShot,true);
 assert.equal(r.diagnostics.shotMatches,0);
 assert.equal(r.matched,0);
});

const road211=Array.from({length:21},(_,i)=>{
 const forward=4*(i-10);
 return {forward,right:.1*(i%3),z:50+forward*Math.tan(-27*Math.PI/180)};
});
test('unordered camera fit rejects outliers and reports agreement without fitting to the surface',()=>{
 const data=[...road211,{forward:9,right:1,z:200},{forward:12,right:15,z:20}].reverse();
 const fit=inspectCameraCenters(data,-27.3);
 assert.equal(fit.inliers,21);
 assert.ok(Math.abs(fit.estimatedAnchorAltitude-50)<1e-8);
 assert.equal(fit.confidence,'strong');
 assert.equal(fit.pitchDeg,-27);
 assert.equal(fit.differenceDeg,.3);
 assert.equal(fit.within4deg,true);
 assert.equal(inspectCameraCenters(data,10).within4deg,false);
 assert.equal(inspectCameraCenters(data).differenceDeg,null);
});
test('ambiguous, off-axis, sparse and short paths withhold pitch',()=>{
 for(const data of [road211.slice(0,5),road211.map(p=>({...p,right:7})),
  road211.map(p=>({...p,forward:p.forward/8})),
  [...road211,...road211.map(p=>({...p,right:p.right+6,z:p.z+8}))],
  road211.map((p,i)=>({...p,z:p.z+(i%2?5:-5)}))]){
   assert.equal(inspectCameraCenters(data).pitchDeg,null);
 }
});
test('unmatched IDs yield geometry evidence only and cannot unlock pitch',()=>{
 const shots=Object.fromEntries(road211.map((p,i)=>['shot-'+i,{rotation:[0,0,0],translation:[-p.right,-p.forward,-p.z]}]));
 const camera=sourceCameraPath([{refLla:{latitude:0,longitude:0,altitude:0},_rawRec:{shots}}],
   frames209,'0',{lon:0,lat:0},0,undefined,-27.3);
 assert.equal(camera.diagnostics.status,'noMatchingIds');
 assert.equal(camera.diagnostics.centerFit.within4deg,true);
 assert.equal(camera.pitch,undefined);
 assert.equal(geometry.supportedPitch({camera,source:[-27.3,0],cells:73,support:65}),undefined);
});
test('strong center fit permits only an isolated anchor capture with no matching IDs',()=>{
 const shots=Object.fromEntries(road211.map((p,i)=>['pose-'+i,{rotation:[0,0,0],translation:[-p.right,-p.forward,-p.z]}]));
 const camera=sourceCameraPath([{refLla:{latitude:0,longitude:0,altitude:0},_rawRec:{shots}}],
   frames209,'0',{lon:0,lat:0},0,{relation:'capture',imageId:'0'},-27.3);
 const report={camera,diagnostics:{camera:camera.diagnostics},source:[-27.3,-3.9],cells:73,support:65};
 assert.equal(geometry.supportedPitch(report),-27.3);
 assert.equal(geometry.supportedPitch({...report,support:58}),undefined);
 assert.equal(geometry.supportedPitch({...report,camera:{matched:8,pitch:12,consistent:true}}),undefined);
 camera.diagnostics.identity.relation='nearby';
 assert.equal(geometry.supportedPitch(report),undefined);
});
test('center preview thresholds use full precision',()=>{
 assert.equal(inspectCameraCenters(road211,-28.001).passesPreviewLimits,false);
 assert.equal(inspectCameraCenters(road211.slice(0,19),-27).passesPreviewLimits,false);
 assert.equal(inspectCameraCenters(road211.map(p=>({...p,forward:p.forward*.6249,z:p.z*.6249})),-27).passesPreviewLimits,false);
});
test('preview rotation preserves local distances and original points',()=>{
 const point={longitude:3/111320,latitude:20/111320,z:30+20*Math.tan(-27.3*Math.PI/180)};
 const copy={...point}, r=geometry.pitchTransform(0,0,30,0,-27.3)(point);
 assert.ok(Math.abs(r.z-30)<1e-9);
 assert.ok(Math.abs(r.latitude*111320-Math.hypot(20,point.z-30))<1e-9);
 assert.equal(r.longitude,point.longitude);
 assert.deepEqual(point,copy);
});

test('diagnostic pose sample survives source disposal without raw point or ID retention',()=>{
 const {sampleViewerPoses}=functions('pointCloudUtils.ts',['sampleViewerPoses']);
 const shotIds=Array.from({length:300},(_,i)=>'private_'+i);
 const shot={rotation:[0,1,2],translation:[1,2,3]};
 const record={shotIds,rawPoints:[{large:true}],refLla:{latitude:1},_rawRec:{shots:Object.fromEntries(shotIds.map(k=>[k,shot]))}};
 const sample=sampleViewerPoses([record],2);
 shot.rotation[0]=9;
 assert.equal(sample.source,2);
 const shots=sample.records[0]._rawRec.shots;
 assert.equal(Object.keys(shots).length,128);
 assert.equal(shots.sample_0.rotation[0],0);
 assert.doesNotMatch(JSON.stringify(sample),/private_|rawPoints/);
 assert.equal(sampleViewerPoses([record,record],0),undefined);
});

test('Houston photo alignment works without source focus and restores independently of scene geometry',()=>{
 const widget=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');
 const body=widget.slice(widget.indexOf('  private photoPending ='),widget.indexOf('  private previewSourceHeight ='));
 const make=englishFunction('inspectSourceOrientation','sourceCameraPath','supportedPitch',
   compile('class Inspector {'+body.replaceAll('photoAnchorSample(', 'this.localSample(')+'}\nreturn new Inspector();'));
 const calls=[],fit={status:'estimated',confidence:'strong',estimatedAnchorAltitude:14.12,differenceDeg:.23};
 const inspector=make(()=>({source:[.26,.4],cells:91,support:87}),()=>({diagnostics:{identity:{relation:'capture',sourceIsAnchor:true},centerFit:null}}),()=>undefined);
 const view={type:'3d'},sample={status:'sampled',eyeAltitudeApprox:2,eyeAboveFloorApprox:-8.83,sources:[{inspected:true,sampled:855,aboveEye05:8.87}]};
 Object.assign(inspector,{localSample:geometry.photoAnchorSample,state:{jimuMapView:{view},imageId:'0',pointCloudSceneFocus:{clusterKey:'a'},sequenceImages:frames209},
  _pointCloudAcquisition:{result:{imageId:'0',points:Array.from({length:100},()=>({sourceCluster:0,alt:10.83,lon:0,lat:0})),reconstructions:[{key:'a'}],computedImageLocation:{lon:0,lat:0}}},
  _pointCloudCache:new Map(),_nudgeX:0,_nudgeY:0,_cameraLat:0,_cameraLon:0,_baseAlt:10.83,getStreetBearing:()=>0,
  _pointCloudViewerRenderer:{inspectProjection:()=>sample,previewPhoto:(i,z)=>{calls.push([i,z]);return ()=>calls.push('restore')}}});
 assert.equal(inspector.inspectSource('a').photoPreview,undefined);
 const withFit=make(()=>({source:[.26,.4],cells:91,support:87}),(records)=>({diagnostics:{identity:{relation:'capture',sourceIsAnchor:true},centerFit:records?fit:null}}),()=>undefined);
 Object.assign(withFit,Object.fromEntries(Object.entries(inspector).filter(([k])=>!['inspectSource','alignPhoto','redrawPhoto'].includes(k))));
 withFit._pointCloudAcquisition.result.diagnosticPoses={source:0,records:[poses209()]};
 const report=withFit.inspectSource('a');
 assert.equal(report.diagnostics.poseSource,'cacheMiss');
 assert.equal(report.diagnostics.retainedCameraFit,fit);
 assert.equal(calls.length,0);
 const stop=report.photoPreview.start();
 assert.equal(calls[0][0],0);assert.ok(Math.abs(calls[0][1]+12.12)<1e-6);
 stop();stop();assert.deepEqual(calls.slice(1),['restore']);
 const r=withFit._pointCloudViewerRenderer;
 Object.assign(r,{ready:true,getProjection:()=>({reference:{alt:2},viewMatrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}),
   setPhotoOffset(offset){this.photoOffset=offset;return true}});
 withFit._pointCloudAcquisition.result.reconstructions[0].relation='capture';
 delete withFit.state.pointCloudSceneFocus;
 withFit.alignPhoto();
 assert.equal(r.photoOffset.source,0);
 assert.ok(Math.abs(r.photoOffset.shift+12.12)<1e-6);
 withFit.state.pointCloudSceneFocus={clusterKey:'a'};
 const active=withFit.inspectSource('a').photoPreview;
 assert.ok(active.active);
 active.restore();
 assert.equal(r.photoOffset,undefined);
 sample.eyeAboveFloorApprox=1.5;
 withFit.alignPhoto();
 assert.equal(r.photoOffset,undefined);
 assert.equal(withFit.inspectSource('a').photoPreview,undefined);
});

test('Full cloud alignment uses the same local surface regardless of far geometry and nearby source density',()=>{
 const anchor=Array.from({length:855},(_,i)=>({sourceCluster:0,lon:(i%19-9)*2/111320,lat:(Math.floor(i/19)-22)*1.7/111320,alt:10.83}));
 const full=anchor.concat(Array(250000).fill({sourceCluster:1,lon:0,lat:0,alt:28}),
   Array(6564).fill({sourceCluster:0,lon:0,lat:200/111320,alt:99}));
 const local=geometry.photoAnchorSample(full,0,0,0,0);
 assert.equal(full.length,257419);
 assert.deepEqual(local,anchor);
 assert.equal(local,geometry.photoAnchorSample(full,0,0,0,0));
 const report=geometry.inspectSourceOrientation(local,0,0,0,0,()=>undefined);
 assert.equal(report.support,report.cells);
 assert.ok(report.support>=16 && Math.abs(report.source[0])<.01);
 assert.equal(geometry.photoAnchorSample(full,1,0,0,0).length,2048);
 assert.equal(geometry.photoAnchorSample(full,2,0,0,0).length,0);
});

test('151203340295245: retained poses and component agreement recover missing plane without bypassing contradictions',()=>{
 const widget=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');
 const body=widget.slice(widget.indexOf('  private photoPending ='),widget.indexOf('  private previewSourceHeight ='));
 const make=englishFunction('inspectSourceOrientation','sourceCameraPath','supportedPitch','photoAnchorSample',
   compile('class Inspector {'+body+'}\nreturn new Inspector();'));
 const id='151203340295245',fit={status:'estimated',confidence:'strong',estimatedAnchorAltitude:14.14463888519837,
   inliers:20,corridor:20,spanM:74.9,bins10m:8,consistentPct:100,lateralRmsM:.63,pitchDeg:.03,differenceDeg:null};
 const report={cells:52,support:21};
 const source={inspected:true,sampled:143,aboveEye05:8.31,altitude05:10.31};
 const peers=[[152,11.07],[214,10.23],[253,10.93],[30,11.02],[13,10.77],[131,10.88],[5,10.97],[113,11.08],[200,11.08],[12,11.06],[36,11.19],[30,8.87]].map(([sampled,altitude05])=>({sampled,altitude05,aboveEye05:altitude05-2,relation:'component'}));
 const sample={status:'sampled',eyeAltitudeApprox:2,eyeAboveFloorApprox:-8.87,sources:[source,...peers,{relation:'nearby',sampled:102,altitude05:-9.31},{relation:'nearby',sampled:89,altitude05:-16.21}]};
 const inspector=make(()=>({...report}),records=>({diagnostics:{identity:{relation:'capture',sourceIsAnchor:true},centerFit:records?fit:null}}),()=>undefined,geometry.photoAnchorSample);
 const renderer={ready:true,getProjection:()=>({reference:{alt:2},viewMatrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}),inspectProjection:()=>sample,setPhotoOffset(offset){this.photoOffset=offset;return true}};
 const result={imageId:id,points:Array(143).fill({sourceCluster:0,lon:0,lat:0,alt:10.31}),reconstructions:[{key:'a',relation:'capture'}],diagnosticPoses:{source:0,records:[{_rawRec:{shots:{}}}]}};
 Object.assign(inspector,{state:{imageId:id,jimuMapView:{view:{type:'3d'}},pointCloudSceneFocus:{clusterKey:'a'}},_pointCloudAcquisition:{result},_pointCloudCache:new Map(),_cameraLon:0,_cameraLat:0,_baseAlt:10.87,getStreetBearing:()=>0,_pointCloudViewerRenderer:renderer});
 inspector.alignPhoto();
 assert.equal(renderer.photoOffset.shift,2-fit.estimatedAnchorAltitude);
 const check=inspector.inspectSource('a',true,false,true);
 assert.equal(check.photoPreview.cameraPath,true);
 assert.deepEqual(check.photoCheck.peerSupport,[8,9]);
 check.photoPreview.restore();
 for(const patch of [{inliers:19},{pitchDeg:3},{consistentPct:90},{spanM:30},{confidence:'moderate'}]){
   const saved={...fit}; Object.assign(fit,patch); inspector.alignPhoto();assert.equal(renderer.photoOffset,undefined);Object.assign(fit,saved);
 }
 report.source=[9,0];inspector.alignPhoto();assert.equal(renderer.photoOffset,undefined);
 delete report.source;sample.sources=[source,...peers.slice(0,2)];inspector.alignPhoto();assert.equal(renderer.photoOffset,undefined);
});

test('visible area preserves photo, pick, count and scene identity at the circle and through mode changes', () => {
  const lon = -95.36, lat = 29.76;
  const points = Object.freeze([[0,0],[40,40],[-30,-40],[50,0],[0,-50.001],[0,50],[-19,39]]
    .map(([x,y]) => Object.freeze(at(x,y,12,{},lon,lat))));
  const data = result(points,lon,lat);
  function check(mode, length, width, expected, bearing=0) {
    const area = {mode,radius:50,guides:true};
    const basis = geometry.pointCloudCorridorBasis(bearing);
    const photo = geometry.filterPointCloudCorridor(points,lon,lat,basis,length,width,area);
    const {features} = geometry.preparePointCloudMapGeometry(data,{
      cameraLon:lon,cameraLat:lat,basis,length,halfWidth:width,area,baseAltitude:10,nudgeX:1,nudgeY:-2,nudgeZ:3
    });
    assert.deepEqual(features.map(f=>f.attributes.originalIndex),expected);
    assert.equal(cloud.pointCloudCorridorCount(data,lon,lat,bearing,length,width,Infinity,area),expected.length);
    assert.equal(photo.length,expected.length);
    features.forEach(({attributes:a},i)=>{
      assert.equal(a.ObjectID,expected[i]+1);
      assert.equal(a.pointIndex,i);
      assert.equal(photo[i],points[expected[i]]);
    });
  }
  check('radius',40,20,[0,2,3,5,6],137);
  check('street',40,20,[0,6]);
  check('street',0,20,[0,4,5,6]);
  check('street',10,0,[0,3]);
  check('all',40,20,[0,1,2,3,4,5,6]);
  check('radius',40,20,[0,2,3,5,6]);
});

test('resident cloud matches calibrated scene positions, RGB, roles, distances and photo order',()=>{
  const gpu={exports:{}};
  new Function('module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/CloudGpuTrial.ts','utf8')))(gpu,gpu.exports);
  const lon=-95.36,lat=29.76;
  const points=[[0,0],[30,40],[-30,-40],[50,0],[50.00001,0],[0,-51],[40,40],[-9,4],[200,150],[0,0.0001]]
    .map(([x,y],i)=>at(x,y,12+i,{r:i === 1 ? 0.5 : 218,g:0,b:1,sourceCluster:i%4},lon,lat));
  const data=result(points,lon,lat);
  data.reconstructions=['capture','sequence','component','nearby'].map(relation=>({relation}));
  for (const bearing of [0,31,90,179,270]) {
    const basis=geometry.pointCloudCorridorBasis(bearing);
    const scene=geometry.preparePointCloudMapGeometry(data,{cameraLon:lon,cameraLat:lat,basis,
      length:0,halfWidth:0,baseAltitude:11,nudgeX:1,nudgeY:-2,nudgeZ:0.25,includeRole:true});
    const project=(src,dest)=>{dest.set(src);return dest;};
    const baseline=gpu.exports.trialBuffers(scene.features,points.length,.5,project);
    const staged=gpu.exports.trialBuffers([],points.length,.5,project,{
      result:data,lon,lat,basis,base:11,east:1,north:-2,up:.25,distance:metric.distanceMeters
    });
    for(const name of ['origin','positions','metrics','colors','indices','slots']) assert.deepEqual(staged[name],baseline[name]);
    const map=gpu.exports.clipMapping(staged);
    for(const [mode,radius,length,width] of [['radius',50,0,0],['radius',10,0,0],['street',0,40,20],
        ['street',0,0,20],['street',0,40,0],['street',0,0,0],['all',0,40,20]]) {
      const photo=geometry.filterPointCloudCorridor(points,lon,lat,basis,length,width,{mode,radius});
      assert.equal(map.update(radius||65535,mode==='street'&&length||65535,mode==='street'&&width||65535),photo.length);
      points.forEach((p,i)=>{
        const index=photo.indexOf(p);
        assert.equal(map.photoIndex(staged.slots[i]),index);
        if(index>=0)assert.equal(map.gpuSlot(index),staged.slots[i]);
      });
      assert.equal(map.gpuSlot(photo.length),-1);
    }
  }
});

test('shared grid matches full scans across signed cells, stacked levels and replaced arrays',()=>{
 const points=Array.from({length:12000},(_,i)=>({lon:-95+(i%120-60)/111320,lat:30+(Math.floor(i/120)-50)/111320,alt:i%7}));
 const result={points};
 for(const horizontal of [true,false])for(const center of [points[0],points[5643],points.at(-1)])for(const radius of [0,1,12,30]){
   const expected=[];
   points.forEach((p,i)=>{
    const dx=(p.lon-center.lon)*(111320*Math.cos(center.lat*Math.PI/180)),dy=(p.lat-center.lat)*111320,dz=horizontal?0:p.alt-center.alt;
    if(dx*dx+dy*dy+dz*dz<=radius*radius)expected.push(i);
   });
   assert.deepEqual(cloud.pointCloudNeighbors(result,center,radius,horizontal),expected);
 }
 result.points=points.slice().reverse();
 assert.deepEqual(cloud.pointCloudNeighbors(result,points[0],0),[11999]);
 result.points.push(points[0]);
 assert.deepEqual(cloud.pointCloudNeighbors(result,points[0],0),[11999,12000]);
 assert.deepEqual(cloud.pointCloudNeighbors(result,points[0],-1),[]);
 assert.deepEqual(cloud.pointCloudNeighbors(result,points[0],NaN),[]);
});

test('wrapped neighborhoods and polar fallback retain boundary samples',()=>{
 const points=Array.from({length:1200},()=>({lon:0,lat:0,alt:0}));
 points.push({lon:179.999999,lat:0,alt:0},{lon:-179.999999,lat:0,alt:0},{lon:0,lat:90,alt:4},{lon:90,lat:90,alt:4});
 assert.deepEqual(cloud.pointCloudNeighbors({points},points[1200],1),[1200,1201]);
 assert.deepEqual(cloud.pointCloudNeighbors({points},points[1202],1),[1202,1203]);
});

test('photo altitude uses a verified capture pose, including opaque keys, without trusting GPS neighbours',()=>{
 const {captureCenter}=functions('pointCloudUtils.ts',['rodrigues','extractCameraPose','enuToWgs84','captureCenter'],'const distanceMeters='+metric.distanceMeters.toString()+';');
 const meta={imageKey:'123',imageLocation:{lat:29,lon:-95},hasComputedLocation:true};
 const shot={rotation:[Math.PI/2,0,0],translation:[0,4,0]};
 const record={refLla:{latitude:29,longitude:-95,altitude:10},shotIds:['other'],_rawRec:{shots:{other:shot}}};
 const read=()=>captureCenter([record],meta)?.alt;
 assert.equal(captureCenter([record],meta).match,"position");
 assert.ok(Math.abs(read()-14)<1e-6);
 meta.hasComputedLocation=false;assert.equal(read(),undefined);
 record._rawRec.shots['123']=shot;assert.ok(Math.abs(read()-14)<1e-6);
 meta.hasComputedLocation=true;meta.imageKey='456';record.shotIds.push('123');
 assert.equal(read(),undefined);
 meta.imageKey='123';meta.imageLocation.lat+=.01;assert.equal(read(),undefined);
 meta.imageLocation.lat=29;shot.translation[0]=NaN;assert.equal(read(),undefined);
});

test('photo alignment follows settled camera height in both directions and ignores stale results',async()=>{
 const widget=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');
 const body=widget.slice(widget.indexOf('  private photoPending ='),widget.indexOf('  private inspectSource ='));
 const w=new Function(compile('class Inspector {'+body+'}\nreturn new Inspector();'))();
 const result={imageId:'a',captureAltitude:14,reconstructions:[{relation:'capture'}]};
 const projection={reference:{alt:2},viewMatrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]};
 const shifts=[];
 Object.assign(w,{state:{imageId:'a'},_pointCloudAcquisition:{result},_pointCloudViewerRenderer:{
   ready:true,getProjection:()=>projection,setPhotoOffset(offset){this.photoOffset=offset;shifts.push(offset?.shift);return true}
 }});
 w.alignPhoto();w.alignPhoto();w.photoCameraMoved(2.01);assert.deepEqual(shifts,[-12]);
 projection.reference.alt=15;w.photoCameraMoved(15);
 await new Promise(resolve=>setTimeout(resolve,150));assert.deepEqual(shifts,[-12,1]);
 projection.reference.alt=14;w.alignPhoto();assert.deepEqual(shifts,[-12,1,undefined]);
 projection.reference.alt=10;w.photoCameraMoved(10);w._pointCloudAcquisition.result={...result,imageId:'b'};
 await new Promise(resolve=>setTimeout(resolve,150));assert.equal(shifts.length,3);
 w._pointCloudAcquisition.result={...result,captureAltitude:1612};
 projection.reference.alt=2;w.alignPhoto();assert.equal(shifts.at(-1),-1610);
 projection.reference.alt=1612;w.alignPhoto();assert.equal(shifts.at(-1),undefined);
});

test('local ground follows a sloped road and preserves signed deviations, object heights and source data',()=>{
 const point=(x,y,h=0)=>({rawLon:x/111320,rawLat:y/111320,alt:100+x*.12+y*.03+h});
 const points=[];
 for(let i=-12;i<=12;i++) for(let j=-3;j<=3;j++) points.push(point(i*3,j*3),point(i*3,j*3,5));
 points.push(point(0,0,-4));
 const saved=JSON.stringify(points),result={computedImageLocation:{lon:0,lat:0},points};
 const height=geometry.localGroundModel(result,100);
 assert.equal(height,geometry.localGroundModel(result,100));
 for(const x of [-27,0,27]){
   assert.equal(height(point(x,0)),0);
   assert.equal(height(point(x,0,.14)),.14);
   assert.equal(height(point(x,0,-.2)),-.2);
   assert.equal(height(point(x,0,7)),7);
 }
 assert.equal(height(point(200,0)),undefined);
 assert.equal(JSON.stringify(points),saved);
 assert.deepEqual(geometry.localGroundColor(undefined),[145,151,162]);
 assert.deepEqual(geometry.localGroundColor(0),[0,255,255]);
 assert.deepEqual(geometry.localGroundColor(.14),[0,255,241]);
});
test('local ground rejects sparse, collinear and isolated elevated surfaces',()=>{
 const origin={lon:0,lat:0};
 for(const n of [1,10]){
   const points=[];
   for(let i=-n;i<n;i++) for(let j=-n;j<n;j++){
     const p={rawLon:i*3/111320,rawLat:j*3/111320,alt:j===0?100:107};points.push(p,{...p});
   }
   const height=geometry.localGroundModel({points,computedImageLocation:origin},100);
   assert.equal(height({rawLon:0,rawLat:0,alt:100}),undefined);
 }
});
