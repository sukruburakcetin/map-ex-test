/** Compare actual runtime ring adapter/owner with the original loader and drawing method.
 * Exact graphics/ordering are recorded; held module promises control lifetime races.
 */
const fs=require('fs'),path=require('path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript'),root=path.resolve(__dirname,'..');
const compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
const fixture=JSON.parse(fs.readFileSync(__dirname+'/fixtures/pointCloudRings.baseline.json','utf8'));
const m={exports:{}};new Function('module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudRings.ts','utf8')))(m,m.exports);const {PointCloudRings}=m.exports;
function methods(kind){const sf=ts.createSourceFile('widget.tsx',kind==='baseline'?fixture.source:fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),cl=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='Widget');return (kind==='baseline'?['ensureGridLayer','drawConcentricRings']:['ensureRingsOwner','drawConcentricRings']).map(name=>{const n=cl.members.find(n=>n.name?.getText(sf)===name);assert(n,name);return n.getText(sf)}).join('\n')}
const classes={};for(const kind of ['baseline','working'])classes[kind]=new Function('PointCloudRings','loadArcGISJSAPIModules','console',compile('class Harness{'+methods(kind)+'};return Harness;'));
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject}},flush=async()=>{for(let i=0;i<20;i++)await Promise.resolve()};
function setup(kind,{hold=false,state={}}={}){
 const trace=[],layers=[],views=[],loads=[],warnings=[];let throwGraphic=false;
 class Graphic{constructor(properties){if(throwGraphic)throw Error('graphic failed');Object.assign(this,properties)}}
 class Layer{constructor(properties){Object.assign(this,properties);this.idNumber=layers.length;this.graphics=[];layers.push(this);trace.push(['create',structuredClone(properties)])}add(g){this.graphics.push(g);trace.push(['graphic',structuredClone(g)])}removeAll(){this.graphics=[];trace.push(['removeAll',this.idNumber])}destroy(){this.destroyed=true;trace.push(['destroy',this.idNumber])}}
 const load=names=>{trace.push(['load',names]);const d=deferred();loads.push(d);if(!hold)d.resolve([Layer]);return d.promise};const Harness=classes[kind](PointCloudRings,load,{warn:(...args)=>warnings.push(args.map(x=>x instanceof Error?x.message:x))});const w=new Harness();
 function view(){const v={type:'3d',destroyed:false};const items=[];v.map={layers:{includes:layer=>items.includes(layer)},add(layer){items.push(layer);trace.push(['add',views.indexOf(v),layer.idNumber])},remove(layer){const i=items.indexOf(layer);if(i>=0)items.splice(i,1);trace.push(['remove',views.indexOf(v),layer.idNumber])}};views.push(v);return v}
 w.state={jimuMapView:{view:view()},pointCloudWidth:20,pointCloudActualLength:100,pointCloudActualWidth:30,...state};w._pointCloudAcquisition={result:{imageId:'A'}};w.ArcGISModules={Graphic};w._cameraLon=10;w._cameraLat=20;w._nudgeX=1.2;w._nudgeY=-2.3;w.bearing=30;w._gridLayer=null;w._gridLayerReady=null;w._ringGeneration=0;w._rings=null;w.getStreetBearing=()=>{trace.push(['bearing',w.bearing]);return w.bearing};
 return{kind,w,trace,layers,views,loads,warnings,view,Layer,draw:radius=>w.drawConcentricRings(radius),owner:()=>w.ensureRingsOwner(),setGraphicFailure:value=>{throwGraphic=value}};
}
// Geometry remains identical. Labels now show forward distance and full width.
function geometryTrace(h) {
 return h.trace.flatMap(event=>{
   if(event[0]!=='graphic')return [event];
   return event[1].geometry.type==='polyline' ? [['ring',event[1].geometry]] : [];
 });
}
async function compare(run,options){
 const a=setup('baseline',options),b=setup('working',options);
 await run(a);await run(b);
 assert.deepEqual(geometryTrace(b),geometryTrace(a));
 assert.deepEqual(b.warnings,a.warnings);
 for(const layer of b.layers){
   const rings=layer.graphics.filter(g=>g.geometry.type==='polyline');
   const labels=layer.graphics.filter(g=>g.symbol.type==='text');
   rings.forEach((ring,i)=>{
     const outer=i===rings.length-1;
     assert.deepEqual(ring.symbol,{type:'simple-line',style:'solid',width:outer?2:1,
       color:outer?[174,113,36,0.9]:[73,108,125,0.48]});
   });
   for(const {geometry,symbol} of labels){
     const width=symbol.text.startsWith('↔');
     const index=width?30:0;
     const matches=ring=>ring.geometry.paths[0][index][0]===geometry.longitude &&
       ring.geometry.paths[0][index][1]===geometry.latitude;
     assert.ok(rings.some(matches));
     if(width)assert.ok(matches(rings.at(-1)));
     assert.deepEqual(symbol.haloColor,[255,255,255,0.95]);
     assert.deepEqual(symbol.color,symbol.font.weight==='bold'?[117,72,23,1]:[48,73,86,1]);
   }
 }
 return {a,b};
}
test('100 m corridor shows forward distances and one full-width label',async()=>{
 const {b}=await compare(async h=>{await h.draw(100);assert.equal(h.layers.length,1);
   assert(h.layers[0].graphics.filter(g=>g.geometry.type==='polyline').every(g=>g.geometry.paths[0].length===122))});
 assert.deepEqual(b.layers[0].graphics.filter(g=>g.symbol.type==='text').map(g=>g.symbol.text),
   ['20 m','25 m','50 m','75 m','100 m','↔ 40 m']);
});
test('dimensions, interval steps and boundary/label colors match across narrow, equal and large corridors',async()=>{for(const [length,width]of [[5,5],[20,20],[100,25],[25,100],[1000,30],[5000,5000],[0,0]])await compare(async h=>{await h.draw(length);assert(h.layers[0].graphics.every(g=>g.geometry.spatialReference.wkid===4326))},{state:{pointCloudWidth:width}})});
test('nonpositive dimensions use actual extents; nullish extents keep 100-meter fallback',async()=>{for(const extents of [[123,47],[0,0],[null,undefined]])await compare(async h=>{await h.draw(0)},{state:{pointCloudWidth:0,pointCloudActualLength:extents[0],pointCloudActualWidth:extents[1]}})});
test('negative/positive coordinates, rotated bearing and calibration retain exact label/vertex precision',async()=>{for(const latitude of [-75,0,67,85])for(const bearing of [0,90,180,359.9])await compare(async h=>{h.w._cameraLat=latitude;h.w._cameraLon=-170;h.w._nudgeX=-4.2;h.w._nudgeY=3.1;h.w.bearing=bearing;await h.draw(60)})});
test('existing layer reuses readiness and remains asynchronous while newest duplicate draw wins',async()=>{await compare(async h=>{await h.draw(100);const before=h.trace.filter(x=>x[0]==='removeAll').length;const a=h.draw(50),b=h.draw(75);assert.equal(h.trace.filter(x=>x[0]==='removeAll').length,before);await Promise.all([a,b]);assert.equal(h.layers.length,1);assert.equal(h.trace.filter(x=>x[0]==='removeAll').length,before+1)})});
test('concurrent first draws share loading and use latest dimensions/bearing after readiness',async()=>{await compare(async h=>{const a=h.draw(100),b=h.draw(200);assert.equal(h.loads.length,1);h.w._cameraLon=12;h.w.state.pointCloudWidth=40;h.w.bearing=90;h.loads[0].resolve([h.Layer]);await Promise.all([a,b]);assert.equal(h.layers.length,1);assert.equal(h.trace.filter(x=>x[0]==='removeAll').length,1)},{hold:true})});
test('missing view, cloud or SDK readiness does not load or draw rings',async()=>{for(const missing of ['view','result','sdk','map','destroyed'])await compare(async h=>{if(missing==='view')h.w.state.jimuMapView=null;if(missing==='result')h.w._pointCloudAcquisition.result=null;if(missing==='sdk')h.w.ArcGISModules=null;if(missing==='map')h.w.state.jimuMapView.view.map=null;if(missing==='destroyed')h.w.state.jimuMapView.view.destroyed=true;await h.draw(100);assert.equal(h.loads.length,0)})});
test('clear during loading prevents layer construction and stale drawing',async()=>{const h=setup('working',{hold:true}),p=h.draw(100);h.owner().clear();h.loads[0].resolve([h.Layer]);await p;assert.equal(h.layers.length,0)});
test('view/map/result/SDK changes during loading reject old construction before attachment',async()=>{for(const change of ['view','map','result','sdk','destroyed']){const h=setup('working',{hold:true}),p=h.draw(100);if(change==='view')h.w.state.jimuMapView={view:h.view()};if(change==='map')h.w.state.jimuMapView.view.map=h.view().map;if(change==='result')h.w._pointCloudAcquisition.result={imageId:'B'};if(change==='sdk')h.w.ArcGISModules=null;if(change==='destroyed')h.w.state.jimuMapView.view.destroyed=true;h.loads[0].resolve([h.Layer]);await p;assert.equal(h.layers.length,0)}});
test('clear removes/destroys on the original map after host reference replacement, once',async()=>{const h=setup('working');await h.draw(100);h.w.state.jimuMapView={view:h.view()};h.owner().clear();h.owner().clear();assert(h.layers[0].destroyed);assert(h.trace.some(x=>x[0]==='remove'&&x[1]===0));assert(!h.trace.some(x=>x[0]==='remove'&&x[1]===1));assert.equal(h.trace.filter(x=>x[0]==='destroy').length,1)});
test('new view/result load survives older pending completion and attaches only its current layer',async()=>{for(const change of ['view','result']){const h=setup('working',{hold:true}),old=h.draw(100);if(change==='view'){const v=h.view();h.owner().onViewChange(v);h.w.state.jimuMapView={view:v}}else h.w._pointCloudAcquisition.result={imageId:'B'};const next=h.draw(200);assert.equal(h.loads.length,2);h.loads[0].resolve([h.Layer]);await old;h.loads[1].resolve([h.Layer]);await next;assert.equal(h.layers.length,1);assert.equal(h.trace.filter(x=>x[0]==='removeAll').length,1)}});
test('module rejection is contained/retryable and stale rejection after clear remains silent',async()=>{for(const stale of [false,true]){const h=setup('working',{hold:true}),p=h.draw(100);if(stale)h.owner().clear();h.loads[0].reject(Error('SDK load failed'));await p;assert.equal(h.warnings.length,stale?0:1);const next=h.draw(100);h.loads[1].resolve([h.Layer]);await next;assert.equal(h.layers.length,1)}});
test('partial attachment failure removes/destroys new layer; subsequent draw retries',async()=>{const h=setup('working'),map=h.views[0].map,add=map.add;map.add=function(layer){add.call(this,layer);throw Error('map add failed')};await h.draw(100);assert(h.layers[0].destroyed);assert.equal(h.warnings.length,1);map.add=add;await h.draw(100);assert(h.layers[1].graphics.length>0)});
test('failed removal does not skip destruction or break reusable clear',async()=>{const h=setup('working');await h.draw(100);h.views[0].map.remove=()=>{throw Error('view disposed')};h.owner().clear();h.owner().clear();assert(h.layers[0].destroyed);assert.equal(h.warnings.length,1)});
test('externally destroyed layer and temporarily failing graphic factory recover on subsequent draw',async()=>{const h=setup('working');await h.draw(100);h.layers[0].destroyed=true;await h.draw(80);assert.equal(h.layers.length,2);h.setGraphicFailure(true);await h.draw(60);assert.equal(h.warnings.length,1);h.setGraphicFailure(false);await h.draw(40);assert(h.layers[1].graphics.length>0)});
test('constructor failure retries and constructor-triggered replacement destroys detached layer',async()=>{for(const mode of ['throw','switch']){const h=setup('working',{hold:true}),p=h.draw(100);class Layer extends h.Layer{constructor(properties){if(mode==='throw')throw Error('constructor failed');super(properties);h.w.state.jimuMapView={view:h.view()}}}h.loads[0].resolve([Layer]);await p;if(mode==='switch'){assert(h.layers[0].destroyed);assert(!h.trace.some(x=>x[0]==='add'))}else assert.equal(h.warnings.length,1);const next=h.draw(100);h.loads[1].resolve([h.Layer]);await next;assert(h.layers.at(-1).graphics.length>0)}});

test('distance guides follow the area and never close an unlimited street axis', async () => {
  const area = {mode:'radius',radius:50,guides:true};
  const h = setup('working',{state:{cloudArea:area,pointCloudLength:40}});
  const lines = () => h.layers[0].graphics.filter(g=>g.geometry.type==='polyline');
  await h.draw(40);
  assert.equal(lines().length,3);
  const circle = lines()[0].geometry.paths[0];
  await h.owner().draw(40,{axis:'length',metres:100});
  assert.equal(lines().length,1);
  assert.equal(lines()[0].symbol.width,2.5);
  assert.equal(area.radius,50);
  h.w.state.jimuMapView.view.toScreen=()=>({x:40,y:40});
  await h.draw(40);
  assert.equal(h.layers[0].graphics.filter(g=>g.symbol.type==='text').length,1);
  assert.deepEqual(circle[0],circle.at(-1));
  area.mode='street';
  for (const [length,width,count] of [[40,20,4],[0,20,2],[40,0,2],[0,0,0]]) {
    Object.assign(h.w.state,{pointCloudLength:length,pointCloudWidth:width});
    await h.draw(length);
    assert.equal(lines()[0]?.geometry.paths.length ?? 0,count);
  }
  area.mode='all';
  await h.draw(40);
  assert.equal(h.layers[0].graphics.length,0);
  area.mode='radius'; area.guides=false;
  await h.draw(40);
  assert.equal(h.layers[0].graphics.length,0);
  assert.deepEqual(h.warnings,[]);
});

test('viewshed subdues distance guides and restores them on exit',async()=>{
 const h=setup('working',{state:{isViewshedMode:true}})
 await h.draw(50)
 assert.equal(h.layers[0].opacity,.45)
 h.owner().setSubdued(false)
 assert.equal(h.layers[0].opacity,1)
 h.owner().setSubdued(true)
 assert.equal(h.layers[0].opacity,.45)
})
