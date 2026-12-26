/** Real runtime adapters are compared with pre-extraction scene/GL methods.
 * Recording SDKs and held module promises expose cleanup and replacement races.
 */
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),test=require('node:test'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript'),root=path.resolve(__dirname,'..');
const fixture=JSON.parse(fs.readFileSync(__dirname+'/fixtures/pointCloudMeasurement.baseline.json','utf8'));
const compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
const geo=ts.createSourceFile('geo.ts',fs.readFileSync(root+'/src/utils/geoUtils.ts','utf8'),ts.ScriptTarget.Latest,true);const {distanceMeters}=new Function(compile(geo.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name.text==='distanceMeters').getText(geo).replace(/^export /,'')+';return {distanceMeters};'))();
const modules={};function moduleAt(name){if(modules[name])return modules[name];const m={exports:{}};new Function('require','module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/'+name+'.ts','utf8')))(id=>id.endsWith('/geoUtils')?{distanceMeters}:moduleAt(id.slice(2)),m,m.exports);return modules[name]=m.exports}
const {PointCloudMeasurement}=moduleAt('PointCloudMeasurement');
function methods(kind){const sf=ts.createSourceFile('widget.tsx',kind==='baseline'?fixture.source:fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),cl=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='Widget');return (kind==='baseline'?['updateMeasurementGraphics','updateViewerMeasurementRenderer','addMeasurementRenderer']:['ensureMeasurementOwner','updateMeasurementGraphics','updateViewerMeasurementRenderer']).map(name=>{const n=cl.members.find(n=>n.name?.getText(sf)===name);assert(n,name);return n.getText(sf)}).join('\n')}
function glMock(trace){let id=0;const constants=['ARRAY_BUFFER','DYNAMIC_DRAW','VERTEX_SHADER','FRAGMENT_SHADER','DEPTH_TEST','POINTS','FLOAT','BLEND','SRC_ALPHA','ONE_MINUS_SRC_ALPHA','LINES'];const gl=Object.fromEntries(constants.map((name,i)=>[name,i+1]));for(const name of ['createShader','createProgram','createBuffer','getUniformLocation','getAttribLocation','shaderSource','compileShader','attachShader','linkProgram','bindBuffer','bufferData','deleteProgram','deleteBuffer','useProgram','uniformMatrix4fv','uniform1f','enableVertexAttribArray','vertexAttribPointer','enable','disable','drawArrays','disableVertexAttribArray','blendFunc','lineWidth'])gl[name]=(...args)=>{trace.push([name,...args.map(a=>ArrayBuffer.isView(a)?Array.from(a):a)]);if(name==='getAttribLocation')return args[1]==='aPosition'?0:1;if(name.startsWith('create')||name==='getUniformLocation')return ++id};return gl}
const samples=[{mapLon:10,mapLat:20,mapZ:5,rawLon:1,rawLat:2,alt:3},{mapLon:10.0001,mapLat:20.0001,mapZ:8,rawLon:1.0001,rawLat:2.0001,alt:6}];
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject}},flush=async()=>{for(let i=0;i<20;i++)await Promise.resolve()};
function setup(kind,{hold=false,add=true}={}){
 const trace=[],gltrace=[],enu=[],warnings=[],layers=[],views=[],viewers=[],loads=[];const gl=glMock(gltrace);let w;
 class Graphic{constructor(properties){Object.assign(this,properties)}}
 class Layer{constructor(properties){Object.assign(this,properties);this.idNumber=layers.length;this.graphics=[];layers.push(this);trace.push(['createLayer',properties])}add(g){this.graphics.push(g);trace.push(['graphic',structuredClone(g)])}removeAll(){this.graphics=[];trace.push(['removeAll',this.idNumber])}destroy(){this.destroyed=true;trace.push(['destroy',this.idNumber])}}
 const load=()=>{const held=deferred();loads.push(held);trace.push(['load']);if(!hold)held.resolve([Layer]);return held.promise};
 const toEnu=(...args)=>{enu.push(args);return[(args[0]-args[3])*1000,(args[1]-args[4])*1000,args[2]-args[5]]};const win={devicePixelRatio:1.75};
 const Harness=new Function('PointCloudMeasurement','loadArcGISJSAPIModules','distanceMeters','geodeticToEnu','window','console',compile('class Harness {'+methods(kind)+'};return Harness;'))(PointCloudMeasurement,load,distanceMeters,toEnu,win,{warn:(...args)=>warnings.push(args.map(a=>a instanceof Error?a.message:a))});w=new Harness();
 function view(){const v={destroyed:false,map:{add(layer){trace.push(['addLayer',views.indexOf(v),layer.idNumber])},remove(layer){trace.push(['removeLayer',views.indexOf(v),layer.idNumber])}}};views.push(v);return v}
 function viewer(){const v={reference:{lng:1,lat:2,alt:3},renderer:null,adds:0,removes:0,resizes:0,throwAdd:false,throwRemove:false,addCustomRenderer(r){this.adds++;if(this.throwAdd)throw Error('add failed');this.renderer=r;if(add)r.onAdd(this,this.reference,gl)},removeCustomRenderer(id){this.removes++;if(this.throwRemove)throw Error('remove failed');this.renderer?.onRemove(this,gl);this.renderer=null},resize(){this.resizes++}};viewers.push(v);return v}
 w.state={jimuMapView:{view:view()},measurePoints:samples.slice(0,1)};w.ArcGISModules={Graphic};w._measurement=null;w._measurementRendererActive=false;w._measurementViewerRenderer=null;w._measureLayer=null;w.mapillaryViewer=viewer();w.measureLabelRef={current:{innerText:'',style:{display:'none',left:'',top:''}}};w.viewerContainer={current:{querySelector:()=>({clientWidth:640,clientHeight:480})}};
 return {kind,w,trace,gltrace,enu,warnings,layers,views,viewers,loads,view,viewer,Layer,win,gl,update:()=>w.updateMeasurementGraphics(),sync:()=>w.updateViewerMeasurementRenderer(),callback:()=>w.mapillaryViewer?.renderer,owner:()=>w.ensureMeasurementOwner?.()};
}
async function compare(run,options){const a=setup('baseline',options),b=setup('working',options);await run(a);await run(b);assert.deepEqual(b.trace,a.trace);assert.deepEqual(b.gltrace,a.gltrace);assert.deepEqual(b.enu,a.enu);assert.deepEqual(b.warnings,a.warnings);assert.deepEqual(b.w.measureLabelRef,a.w.measureLabelRef);assert.deepEqual(b.viewers.map(v=>[v.adds,v.removes,v.resizes]),a.viewers.map(v=>[v.adds,v.removes,v.resizes]));return {a,b}}
const identity=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
test('one/two picked samples preserve scene properties, distance/slope text and exact GL/shader stream',async()=>{await compare(async h=>{await h.update();h.w.state.measurePoints=[...samples];await h.update();assert.equal(h.layers[0].graphics.length,4);assert(h.w.measureLabelRef.current.innerText.includes('Slope:'));assert.equal(h.callback().renderPass,3);h.callback().render(h.gl,identity(),identity())})});
test('raw source coordinates/altitude determine metric label; shifted/nudged points determine scene placement',async()=>{await compare(async h=>{h.w.state.measurePoints=[{...samples[0],mapLon:100,mapZ:1000},{...samples[1],mapLon:100.5,mapZ:2000}];await h.update();assert.equal(h.layers[0].graphics[0].geometry.longitude,100);assert(h.w.measureLabelRef.current.innerText.startsWith('16.00m'))})});
test('reference changes keep ENU arguments, dynamic uploads, line/point draws and state restoration',async()=>{await compare(async h=>{h.w.state.measurePoints=[...samples];await h.update();h.callback().onReference(h.w.mapillaryViewer,{lng:1.1,lat:1.9,alt:8});h.callback().render(h.gl,identity(),identity());assert(h.gltrace.some(x=>x[0]==='lineWidth'&&x[1]===3))})});
test('clear after drawing preserves layer reuse, GL deletion list, redraw and label hiding',async()=>{await compare(async h=>{h.w.state.measurePoints=[...samples];await h.update();h.w.state.measurePoints=[];await h.update();await h.update();assert.equal(h.layers.length,1);assert.equal(h.viewers[0].removes,1);assert.equal(h.w.measureLabelRef.current.style.display,'none');h.w.state.measurePoints=samples.slice(0,1);await h.update();assert.equal(h.viewers[0].adds,2)})});
test('label projection preserves visible, offscreen and behind-camera rules and CSS pixel coordinates',async()=>{for(const mode of ['center','outside','behind','canvas-missing'])await compare(async h=>{h.w.state.measurePoints=[{...samples[0],rawLon:0.9999},{...samples[0],rawLon:1.0001}];await h.update();const projection=identity();if(mode==='outside')projection[12]=5;if(mode==='behind')projection[15]=-1;if(mode==='canvas-missing')h.w.viewerContainer.current=null;h.callback().render(h.gl,identity(),projection);if(mode==='center'){assert.equal(h.w.measureLabelRef.current.style.left,'320px');assert.equal(h.w.measureLabelRef.current.style.top,'240px')}if(['outside','behind'].includes(mode))assert.equal(h.w.measureLabelRef.current.style.display,'none')})});
test('pre-onAdd updates remain no-ops until SDK reference/context becomes available',async()=>{await compare(async h=>{await h.update();h.w.state.measurePoints=[...samples];h.sync();assert.equal(h.gltrace.length,0);h.callback().onAdd(h.w.mapillaryViewer,h.w.mapillaryViewer.reference,h.gl);assert.equal(h.callback()._vertexCount,2)},{add:false})});
test('registration failure can retry; removal failure is best effort with original state reset',async()=>{await compare(async h=>{h.w.mapillaryViewer.throwAdd=true;h.sync();h.w.mapillaryViewer.throwAdd=false;h.sync();h.w.mapillaryViewer.throwRemove=true;h.w.state.measurePoints=[];h.sync();h.sync();assert.equal(h.warnings.length,1);assert.equal(h.viewers[0].removes,1)})});
test('new viewer removes old registration and receives active measurement even after reference replacement',()=>{const h=setup('working');h.sync();const old=h.w.mapillaryViewer;h.w.mapillaryViewer=h.viewer();h.sync();assert.equal(old.removes,1);assert.equal(h.viewers[1].adds,1);h.w.mapillaryViewer=null;h.sync();assert.equal(h.viewers[1].removes,1);assert.equal(h.w.measureLabelRef.current.style.display,'none')});
test('concurrent module loads share one acquisition and draw only latest picked samples',async()=>{const h=setup('working',{hold:true}),a=h.update();h.w.state.measurePoints=[...samples];const b=h.update();assert.equal(h.loads.length,1);h.loads[0].resolve([h.Layer]);await Promise.all([a,b]);assert.equal(h.layers.length,1);assert.equal(h.trace.filter(x=>x[0]==='removeAll').length,1);assert.equal(h.layers[0].graphics.length,4)});
test('view replacement destroys/removes from original map, then restores on the new view',async()=>{const h=setup('working');await h.update();const view=h.view();h.owner().onViewChange(view);assert(h.layers[0].destroyed);assert(h.trace.some(x=>x[0]==='removeLayer'&&x[1]===0));h.w.state.jimuMapView={view};await h.update();assert.equal(h.layers.length,2);assert(h.trace.some(x=>x[0]==='addLayer'&&x[1]===1))});
test('late detached layer after disposal or view/map replacement is destroyed without attachment',async()=>{for(const mode of ['dispose','view','map']){const h=setup('working',{hold:true}),p=h.update();if(mode==='dispose')h.owner().dispose();if(mode==='view')h.w.state.jimuMapView={view:h.view()};if(mode==='map')h.w.state.jimuMapView.view.map={add(){throw Error('stale attachment')},remove(){}};h.loads[0].resolve([h.Layer]);await p;assert(h.layers[0].destroyed);assert(!h.trace.some(x=>x[0]==='addLayer'));assert.equal(h.viewers[0].adds,0)}});
test('empty post-clear callbacks cannot recreate invisible scene layers; owner can serve new picks later',async()=>{const h=setup('working');await h.update();h.owner().dispose();h.w.state.measurePoints=[];await h.update();h.owner().dispose();assert.equal(h.loads.length,1);assert.equal(h.trace.filter(x=>x[0]==='destroy').length,1);h.w.state.measurePoints=[...samples];await h.update();assert.equal(h.loads.length,2);assert.equal(h.layers[1].graphics.length,4)});
test('module rejection is contained and retry works; stale failures do not warn',async()=>{for(const stale of [false,true]){const h=setup('working',{hold:true}),p=h.update();if(stale)h.owner().dispose();h.loads[0].reject(Error('SDK unavailable'));await p;assert.equal(h.warnings.length,stale?0:1);const next=h.update();h.loads[1].resolve([h.Layer]);await next;assert.equal(h.layers.length,1)}});
test('missing/destroyed views do not start module loading or viewer registration',async()=>{for(const state of [null,{view:{destroyed:true,map:{}}},{view:{map:null}}]){const h=setup('working');h.w.state.jimuMapView=state;await h.update();assert.equal(h.loads.length,0);assert.equal(h.viewers[0].adds,0)}});
test('vertical and coincident measurements omit undefined slope in both views',async()=>{
 for(const delta of [0,3,-3]){
  const h=setup('working');
  h.w.state.measurePoints=[samples[0],{...samples[0],alt:samples[0].alt+delta}];
  h.w.state.measurementUnit='ft';
  await h.update();
  const label=(Math.abs(delta)/0.3048).toFixed(2)+'ft\nSlope: —';
  assert.equal(h.w.measureLabelRef.current.innerText,label);
  assert.equal(h.layers[0].graphics[3].symbol.text,label);
 }
});
test('older pending load cannot clear or attach over a newer view/map acquisition',async()=>{for(const replacement of ['view','map']){const h=setup('working',{hold:true}),old=h.update();const view=replacement==='view'?h.view():h.w.state.jimuMapView.view;if(replacement==='map')view.map=h.view().map;h.owner().onViewChange(view);h.w.state.jimuMapView={view};const next=h.update();assert.equal(h.loads.length,2);h.loads[0].resolve([h.Layer]);await old;assert(h.layers[0].destroyed);h.loads[1].resolve([h.Layer]);await next;assert.equal(h.layers.length,2);assert(!h.layers[1].destroyed);assert.equal(h.layers[1].graphics.length,1);assert.equal(h.trace.filter(x=>x[0]==='addLayer').length,1)}});
test('externally destroyed scene layer is replaced and current update still draws',async()=>{const h=setup('working');await h.update();h.layers[0].destroyed=true;h.w.state.measurePoints=[...samples];await h.update();assert.equal(h.layers.length,2);assert.equal(h.layers[1].graphics.length,4)});
test('SDK attachment failure destroys detached layer and allows subsequent retry',async()=>{const h=setup('working'),map=h.w.state.jimuMapView.view.map,add=map.add;map.add=()=>{throw Error('map unavailable')};await h.update();assert(h.layers[0].destroyed);assert.equal(h.viewers[0].adds,0);assert.equal(h.warnings.length,1);map.add=add;await h.update();assert.equal(h.layers[1].graphics.length,1)});

test('photo shift follows existing measurement anchors, line and HTML midpoint without changing map or metrics',async()=>{
 const h=setup('working');
 h.w.state.measurePoints=samples.map(p=>({...p}));
 const raw=JSON.stringify(h.w.state.measurePoints);
 await h.update();
 const label=h.w.measureLabelRef.current, text=label.innerText;
 const graphics=JSON.stringify(h.layers[0].graphics);
 const view=identity();
 // Project local up onto screen Y at 1/16 clip unit per metre.
 view[5]=0;view[9]=1/16;
 const render=(shift,alt)=>{
   h.callback().render(h.gl,view,identity());
   const model=h.gltrace.filter(t=>t[0]==='uniformMatrix4fv').at(-1)[3];
   assert.equal(model[14],shift);
   const positions=h.gltrace.filter(t=>t[0]==='bufferData').at(-2)[2];
   assert.deepEqual([positions[2]+model[14],positions[5]+model[14]],[3-alt+shift,6-alt+shift]);
   assert.equal(label.style.top,((1-(4.5-alt+shift)/16)*240)+'px');
   assert.equal(label.style.display,'block');
   assert.equal(label.innerText,text);
 };
 render(0,3);
 h.w._pointCloudViewerRenderer={photoVerticalShift:-12};
 render(-12,3);
 h.callback().onReference(null,{lng:1,lat:2,alt:4});
 render(-12,4);
 h.w._pointCloudViewerRenderer.photoVerticalShift=0;
 render(0,4);
 assert.equal(JSON.stringify(h.layers[0].graphics),graphics);
 assert.equal(JSON.stringify(h.w.state.measurePoints),raw);
});

test('adaptive callouts clear endpoint circles near screen edges and resist zoom jitter',()=>{
 const {measurementTier,measurementLayout}=moduleAt('MeasurementViewerRenderer');
 assert.deepEqual([0,29,30,79,80,160,161].map(v=>measurementTier(v)),[0,0,1,1,2,3,3]);
 for(const [tier,limit] of [[0,30],[1,80],[2,160]]){
   assert.equal(measurementTier(limit+2,tier),tier);
   assert.equal(measurementTier(limit-2,tier+1),tier+1);
 }
 for(const [ax,ay,bx,by] of [[6,6,16,14],[390,6,395,5],[8,294,80,294],[380,282,394,292],
   [200,150,200,150],[200,40,200,260],[140,70,230,220],[180,150,220,150],[40,150,360,150]]){
   const a={x:ax,y:ay},b={x:bx,y:by},tier=measurementTier(Math.hypot(ax-bx,ay-by));
   const pos=measurementLayout(a,b,400,300,90,40,tier);
   assert.ok(pos && pos.x>=51 && pos.x<=349 && pos.y>=26 && pos.y<=274);
   for(const pt of [a,b]) assert.ok(Math.abs(pos.x-pt.x)>=56 || Math.abs(pos.y-pt.y)>=31);
   assert.equal(pos.leader>0,tier<2);
 }
});

test('3D measurement uses a native screen offset and leader at the calibrated midpoint',async()=>{
 const h=setup('working');
 h.w.state.jimuMapView.view.type='3d';
 h.w.state.measurePoints=[...samples];
 await h.update();
 const g=h.layers[0].graphics[3];
 assert.equal(g.geometry.z,6.5);
 assert.equal(g.symbol.type,'point-3d');
 assert.equal(g.symbol.symbolLayers[0].text,h.w.measureLabelRef.current.innerText);
 assert.equal(g.symbol.verticalOffset.screenLength,32);
 assert.equal(g.symbol.callout.type,'line');
});

test('signed measurement details use raw coordinates, true bearing and display-only units',()=>{
 const {measurementDetails}=moduleAt('PointCloudMeasurement');
 const a={...samples[0],rawLat:0,rawLon:0}, b={...a,rawLon:4/6371000*180/Math.PI,alt:6};
 const rows=(end,unit)=>Object.fromEntries(measurementDetails([a,end],unit).rows);
 assert.deepEqual(rows(b),{'3D distance':'5.00m',Horizontal:'4.00m',Vertical:'+3.00m',Grade:'+75.00%',Inclination:'+36.87°',Bearing:'90.00°'});
 assert.equal(rows(b,'ft')['3D distance'],'16.40ft');
 const reverse=measurementDetails([b,a]);
 assert.equal(reverse.label,'5.00m\nSlope: -75.0%');
 assert.equal(Object.fromEntries(reverse.rows).Bearing,'270.00°');
 assert.equal(rows(a).Inclination,'—');
 assert.equal(rows({...a,alt:0}).Inclination,'-90.00°');
 assert.equal(rows({...b,rawLon:1e-10}).Grade,'—');
 assert.equal(rows({...b,rawLon:1e-10}).Bearing,'—');
 assert.equal(measurementDetails([a]),undefined);
});

test('unit switches refresh the same scene and photo anchors',async()=>{
 const h=setup('working');
 h.w.state.measurePoints=[...samples];
 await h.update();
 const before=h.layers[0].graphics.map(g=>g.geometry);
 assert.match(h.w.measureLabelRef.current.innerText,/16.00m/);
 h.w.state.measurementUnit='ft';
 await h.update();
 const graphics=h.layers[0].graphics;
 assert.deepEqual(graphics.map(g=>g.geometry),before);
 assert.match(graphics[3].symbol.text,/ft/);
 assert.equal(h.w.measureLabelRef.current.innerText,graphics[3].symbol.text);
});

test('retained pairs batch as independent photo lines and scene paths without an active label',async()=>{
 const h=setup('working');
 h.w._pointCloudHits={retainedMeasurements:[samples,[samples[1],samples[0]]]};
 h.w.state.measurePoints=[];
 await h.update();
 const graphics=h.layers[0].graphics;
 assert.equal(graphics.length,1);
 assert.deepEqual(graphics[0].geometry.paths[0],samples.map(p=>[p.mapLon,p.mapLat,p.mapZ]));
 assert.equal(graphics[0].geometry.paths.length,2);
 h.callback().render(h.gl,identity(),identity());
 assert.ok(h.gltrace.some(t=>t[0]==='drawArrays' && t[1]===h.gl.LINES && t[2]===0 && t[3]===4));
 assert.equal(h.w.measureLabelRef.current.style.display,'none');
 h.w.state.measurePoints=[...samples];
 await h.update();
 h.callback().render(h.gl,identity(),identity());
 assert.ok(h.gltrace.some(t=>t[0]==='drawArrays' && t[1]===h.gl.LINES && t[2]===2 && t[3]===4));
 assert.equal(h.layers[0].graphics.length,5);
});

test('measurement snapshots validate image, size, raw samples and scene coordinates',()=>{
 const {parseMeasurements,measurementFile}=moduleAt('PointCloudMeasurement');
 const vertical=[samples[0],{...samples[0],alt:1,mapZ:3}];
 const data={version:1,image:'12345',saved:new Date().toISOString(),active:samples,kept:[vertical]};
 const read=(patch={})=>parseMeasurements(JSON.stringify({...data,...patch}),'12345');
 assert.deepEqual(read(),data);
 for(const patch of [{image:'54321'},{version:2},{active:[samples[0]]},{kept:Array(21).fill(samples)},
   {active:[samples[0],{...samples[1],mapLat:96}]},{active:[samples[0],{...samples[1],alt:Infinity}]}])
   assert.throws(()=>read(patch));
 const geo=JSON.parse(measurementFile(data,'geojson'));
 assert.equal(geo.features.length,2);
 const [first,last]=geo.features;
 assert.equal(first.properties.grade_pct,null);
 assert.equal(first.properties.bearing_deg,null);
 assert.equal(first.properties.vertical_m,-2);
 assert.equal(first.properties.inclination_deg,-90);
 assert.equal(last.properties.role,'active');
 assert.equal(last.properties.start_raw_lon,1);
 assert.deepEqual(last.geometry.coordinates,samples.map(p=>[p.mapLon,p.mapLat]));
 const [header,row,active]=measurementFile(data,'csv').trim().split('\r\n');
 const col=key=>header.split(',').indexOf(key);
 assert.equal(row.split(',')[col('grade_pct')],'');
 assert.equal(+active.split(',')[col('distance_3d_m')],last.properties.distance_3d_m);
 assert.equal(active.split(',').length,header.split(',').length);
});

test('measurement file controls isolate images, respect confirmation and export without storage',async()=>{
 const {parseMeasurements,measurementFile}=moduleAt('PointCloudMeasurement');
 const source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');
 const method=source.slice(source.indexOf('  private measurementFileAction ='),source.indexOf('  private clearMeasurement ='));
 const storage=new Map(), restored=[],messages=[],downloads=[];
 const win={location:{pathname:'/test'},confirm:()=>false,localStorage:{
   getItem:key=>storage.get(key)??null,setItem:(key,val)=>storage.set(key,val),removeItem:key=>storage.delete(key)}};
 const doc={body:{appendChild(){}},createElement:()=>({click(){downloads.push(this.download)},remove(){}})};
 const blobs=[];
 const W=new Function('parseMeasurements','measurementFile','window','document','URL','setTimeout',
  compile('return class W{'+method+'}'))(parseMeasurements,measurementFile,win,doc,
   {createObjectURL:b=>{blobs.push(b);return 'blob:test'},revokeObjectURL(){}},fn=>fn());
 const result={imageId:'123'}, state={isMeasureMode:true,imageId:'123',measurePoints:samples};
 const w=Object.assign(new W(),{state,props:{id:'widget'},_owned:s=>s,showToast:s=>messages.push(s),
  _pointCloudAcquisition:{result},_pointCloudHits:{retainedMeasurements:[],restoreMeasurements:(...args)=>restored.push(args)}});
 const act=w.measurementFileAction;
 act('save');assert.equal(storage.size,1);
 state.measurePoints=[...samples].reverse();
 act('save');act('delete');act('restore');
 assert.deepEqual(restored,[[samples,[]]]);
 state.imageId=result.imageId='456';act('restore');assert.equal(restored.length,1);
 state.imageId=result.imageId='123';win.confirm=()=>true;act('delete');assert.equal(storage.size,0);
 win.localStorage=null;
 act('save');assert.match(messages.at(-1),/storage/);
 act('csv');act('geojson');
 assert.deepEqual(downloads,['mapillary_measurements_123.csv','mapillary_measurements_123.geojson']);
 assert.equal(JSON.parse(await blobs[1].text()).features.length,1);
});
