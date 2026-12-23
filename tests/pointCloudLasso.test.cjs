/** Compare real runtime adapters and pure projection with the original lasso implementation.
 * Held layer-view promises test ownership independently of the renderer/index recordings.
 */
const fs=require('fs'),path=require('path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript'),root=path.resolve(__dirname,'..');
const compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
const fixture=JSON.parse(fs.readFileSync(__dirname+'/fixtures/pointCloudLasso.baseline.json','utf8'));
function load(name){const m={exports:{}};new Function('module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/'+name+'.ts','utf8')))(m,m.exports);return m.exports}
const {PointCloudLasso}=load('PointCloudLasso'),{selectLassoIndices,suggestLassoDepthRange}=load('lassoProjection');
function methods(kind){const sf=ts.createSourceFile('widget.tsx',kind==='baseline'?fixture.source:fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),cl=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='Widget');return (kind==='baseline'?['clearLasso','handleLassoStart','handleLassoMove','handleLassoEnd','highlightLassoInArcGIS','pointCloudObjectIds','calculateLassoSelection']:['ensureLassoOwner','clearLasso','handleLassoStart','handleLassoMove','handleLassoEnd','handleLassoCancel','highlightLassoInArcGIS','pointCloudObjectIds','calculateLassoSelection']).map(name=>{const n=cl.members.find(n=>n.name?.getText(sf)===name);assert(n,name);return n.getText(sf)}).join('\n')}
const classes={};for(const kind of ['baseline','working'])classes[kind]=new Function('PointCloudLasso','selectLassoIndices','geodeticToEnu','suggestLassoDepthRange',compile('class Harness {'+methods(kind)+'};return Harness;'));
const identity=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}},flush=async()=>{for(let i=0;i<10;i++)await Promise.resolve()};
const rectangle=(x=0,y=0,w=200,h=100)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
function setup(kind,{hold=false,batched=false}={}){
 const trace=[],requests=[],enu=[],pending=[],handles=[],views=[];const toEnu=(...args)=>{enu.push(args);return[args[0]-args[3],args[1]-args[4],args[2]-args[5]]};const w=new (classes[kind](PointCloudLasso,selectLassoIndices,toEnu,suggestLassoDepthRange))();
 const layerView={highlight(ids){const h={id:handles.length,remove(){trace.push(['removeHighlight',this.id])}};handles.push(h);trace.push(['highlight',ids.slice(),h.id]);return h}};
 function view(){const v={map:{},destroyed:false,whenLayerView(layer){const d=deferred();requests.push({...d,view:v,layer});trace.push(['whenLayerView',views.indexOf(v),layer.id]);if(!hold)d.resolve(layerView);return d.promise}};views.push(v);return v}
 const v=view();w.state={jimuMapView:{view:v},lassoPolygon:rectangle(),lassoSelectedObjectIds:[]};w._lasso=null;w._isDrawingLasso=false;w._lassoHighlightHandle=null;
 w.projection={viewMatrix:identity(),projectionMatrix:identity(),reference:{lng:0,lat:0,alt:0}};w._filteredPointCloudPoints=[{rawLon:0,rawLat:0,alt:0},{rawLon:.5,rawLat:.5,alt:0},{rawLon:-.5,rawLat:-.5,alt:0},{rawLon:2,rawLat:0,alt:0}];
 w._pointCloudMapLayer={view:v,layer:{id:'A',destroyed:false},objectIds:indices=>{trace.push(['objectIds',indices.slice()]);return indices.map(i=>[701,undefined,19,440][i]).filter(Number.isFinite)}};
 w._pointCloudViewerRenderer={getProjection:()=>w.projection,updateLasso:indices=>trace.push(['viewerLasso',indices.slice()])};w.mapillaryViewer={resize:()=>trace.push(['resize'])};w.viewerContainer={current:{querySelector:()=>({clientWidth:200,clientHeight:100})}};
 w.setState=(update,callback)=>{const run=()=>{const patch=typeof update==='function'?update(w.state):update;Object.assign(w.state,patch);trace.push(['state',structuredClone(patch)]);callback?.()};if(batched)pending.push(run);else run()};w.flush=()=>{while(pending.length)pending.shift()()};
 const captured=new Set(),target={getBoundingClientRect:()=>({left:10,top:20}),setPointerCapture(id){captured.add(id);trace.push(['capture',id])},hasPointerCapture:id=>captured.has(id),releasePointerCapture(id){captured.delete(id);trace.push(['release',id])}};
 const event=(x,y,pointerId=1)=>({currentTarget:target,clientX:x+10,clientY:y+20,pointerId,buttons:0,preventDefault(){trace.push(['preventDefault'])}});
 return {kind,w,trace,requests,handles,layerView,view,views,enu,target,captured,event,calculate:()=>w.calculateLassoSelection(),highlight:()=>w.highlightLassoInArcGIS(),clear:()=>w.clearLasso(),owner:()=>w.ensureLassoOwner()};
}
// The legacy trace establishes the selected indices and publication order.
// These fixtures use identity or rotation view matrices, so ENU length gives
// an independent check on the distance distribution for the same points.
function expectedTrace(h){
 let polygon,indices;
 return h.trace.flatMap(event=>{
   const [name,value]=event;
   if(name==='release')return [event,['state',{lassoPolygon:polygon}]];
   if(name==='objectIds')indices=value;
   if(name!=='state')return [event];
   const patch={...value};
   if(patch.lassoPolygon){
     polygon=patch.lassoPolygon;
     if(polygon.length<=1)Object.assign(patch,{lassoDepth:undefined,lassoSelectionCount:undefined,lassoHeights:undefined});
     if(!polygon.length)patch.lassoDepthPicking=false;
   }else if(patch.lassoSelectedObjectIds){
     const distances=indices.map(i=>{
       const [x,y,z,a,b,c]=h.enu[i];
       return Math.hypot(x-a,y-b,z-c);
     });
     const count=indices.length;
     patch.lassoSelectionCount=count;
     patch.lassoHeights=undefined; // This baseline fixture has no calibrated altitude.
     patch.lassoDepth=undefined;
     const near=Math.floor(Math.min(...distances)*10)/10;
     const far=Math.ceil(Math.max(...distances)*10)/10;
     if(far>near){
       const bins=Array(16).fill(0);
       for(const d of distances)bins[Math.min(15,Math.floor(16*(d-near)/(far-near)))]++;
       patch.lassoDepth={bounds:[near,far],range:[near,far],count,total:count,bins};
     }
   }
   return [['state',patch]];
 });
}
async function compare(run,options){const a=setup('baseline',options),b=setup('working',options);await run(a);await run(b);await flush();assert.deepEqual(b.trace,expectedTrace(a));assert.deepEqual(b.enu,a.enu);assert.deepEqual([b.w.state.lassoPolygon,b.w.state.lassoSelectedObjectIds],[a.w.state.lassoPolygon,a.w.state.lassoSelectedObjectIds]);return{a,b}}
test('projection preserves selected viewer indices, confirmed sparse SDK IDs and feedback order',async()=>{await compare(async h=>{h.calculate();await flush();assert.deepEqual(h.w.state.lassoSelectedObjectIds,[701,19]);assert.deepEqual(h.trace.find(x=>x[0]==='viewerLasso')[1],[0,1,2])})});
test('pointer/touch path uses SVG-local CSS pixels, sample order and release-before-selection',async()=>{await compare(async h=>{h.w.handleLassoStart(h.event(0,0));h.w.handleLassoMove(h.event(200,0));h.w.handleLassoMove(h.event(200,100));h.w.handleLassoMove(h.event(0,100));h.w.handleLassoEnd(h.event(0,100));h.w.handleLassoEnd(h.event(0,100));await flush();assert(!h.captured.size);assert.equal(h.trace.filter(x=>x[0]==='objectIds').length,1)})});
test('batched updates commit the final polygon before selection',async()=>{await compare(async h=>{h.w.handleLassoStart(h.event(0,0));h.w.flush();h.w.handleLassoMove(h.event(200,0));h.w.handleLassoMove(h.event(200,100));h.w.handleLassoMove(h.event(0,100));h.w.flush();h.w.handleLassoEnd(h.event(0,100));h.w.flush();await flush()},{batched:true})});
test('small/concave/reversed polygons preserve ray-casting and source-order indices',async()=>{for(const polygon of [rectangle(80,20,50,60),[[0,0],[200,0],[100,30],[200,100],[0,100]],rectangle().reverse(),[[0,0],[100,0],[100,100]]])await compare(async h=>{h.w.state.lassoPolygon=polygon;h.calculate();await flush()})});
test('perspective divide, behind-camera rejection and padded NDC edges match baseline',async()=>{for(const mode of ['behind','perspective','padding','rotated'])await compare(async h=>{h.w.state.lassoPolygon=rectangle(-40,-20,280,140);if(mode==='behind')h.w.projection.projectionMatrix[15]=-1;if(mode==='perspective')h.w.projection.projectionMatrix[15]=2;if(mode==='padding')h.w._filteredPointCloudPoints=[{rawLon:1.19,rawLat:0,alt:0},{rawLon:1.21,rawLat:0,alt:0}];if(mode==='rotated'){h.w.projection.viewMatrix[0]=0;h.w.projection.viewMatrix[1]=1;h.w.projection.viewMatrix[4]=-1;h.w.projection.viewMatrix[5]=0}h.calculate();await flush()})});
test('missing polygon/projection/canvas gates do not overwrite existing selection',async()=>{for(const gate of ['polygon','projection','canvas'])await compare(async h=>{h.w.state.lassoSelectedObjectIds=[99];if(gate==='polygon')h.w.state.lassoPolygon=[[0,0],[1,1]];if(gate==='projection')h.w.projection=null;if(gate==='canvas')h.w.viewerContainer.current=null;h.calculate();assert.deepEqual(h.w.state.lassoSelectedObjectIds,[99]);assert.equal(h.trace.length,0)})});
test('raw coordinates and captured renderer reference determine ENU; shifted positions do not',async()=>{await compare(async h=>{h.w._filteredPointCloudPoints=h.w._filteredPointCloudPoints.map(p=>({...p,lon:999,lat:-999}));h.w.projection.reference={lng:.1,lat:.2,alt:.3};h.calculate();await flush();assert.deepEqual(h.enu[0],[0,0,0,.1,.2,.3])})});
test('ordinary clear releases the current map handle and resets viewer flags with one redraw',async()=>{await compare(async h=>{h.calculate();await flush();h.clear();await flush();assert.deepEqual(h.w.state.lassoPolygon,[]);assert.deepEqual(h.w.state.lassoSelectedObjectIds,[]);assert.equal(h.trace.filter(x=>x[0]==='removeHighlight').length,1)})});
test('clear invalidates pending highlight and pointer capture without allowing gesture completion',async()=>{const h=setup('working',{hold:true});h.w.handleLassoStart(h.event(0,0));h.w.state.lassoSelectedObjectIds=[19];h.highlight();h.clear();h.requests[0].resolve(h.layerView);h.w.handleLassoMove(h.event(100,100));h.w.handleLassoEnd(h.event(100,100));await flush();assert.equal(h.handles.length,0);assert(!h.captured.size);assert(!h.trace.some(x=>x[0]==='objectIds'))});
test('only latest layer-view request may replace current highlight when promises settle out of order',async()=>{const h=setup('working',{hold:true});h.w.state.lassoSelectedObjectIds=[701];h.highlight();h.w.state.lassoSelectedObjectIds=[19];h.highlight();h.requests[1].resolve(h.layerView);await flush();h.requests[0].resolve(h.layerView);await flush();assert.equal(h.handles.length,1);assert(!h.trace.some(x=>x[0]==='removeHighlight'));assert.deepEqual(h.trace.find(x=>x[0]==='highlight')[1],[19])});
test('view/layer/map replacement and destroyed targets reject stale layer-view results',async()=>{for(const mode of ['view','layer','map','view-destroyed','layer-destroyed']){const h=setup('working',{hold:true});h.w.state.lassoSelectedObjectIds=[701];h.highlight();if(mode==='view'){const v=h.view();h.w.state.jimuMapView={view:v};h.w._pointCloudMapLayer.view=v}if(mode==='layer')h.w._pointCloudMapLayer.layer={id:'B'};if(mode==='map')h.w.state.jimuMapView.view.map={};if(mode==='view-destroyed')h.w.state.jimuMapView.view.destroyed=true;if(mode==='layer-destroyed')h.w._pointCloudMapLayer.layer.destroyed=true;h.requests[0].resolve(h.layerView);await flush();assert.equal(h.handles.length,0)}});
test('new selection is read at layer-view completion; empty selection removes prior handle',async()=>{await compare(async h=>{h.w.state.lassoSelectedObjectIds=[701];h.highlight();h.requests[0].resolve(h.layerView);await flush();h.highlight();h.w.state.lassoSelectedObjectIds=[];h.requests[1].resolve(h.layerView);await flush();assert.equal(h.handles.length,1);assert.equal(h.trace.filter(x=>x[0]==='removeHighlight').length,1)},{hold:true})});
test('cancellation, duplicate end and unrelated pointer cannot append or finish an active gesture',()=>{const h=setup('working');h.w.handleLassoStart(h.event(0,0));h.w.handleLassoMove(h.event(100,100,2));h.w.handleLassoEnd(h.event(100,100,2));assert(h.captured.has(1));h.w.handleLassoCancel();h.w.handleLassoEnd(h.event(0,0));assert(!h.captured.size);assert.deepEqual(h.w.state.lassoPolygon,[[0,0]]);assert(!h.trace.some(x=>x[0]==='objectIds'))});
test('layer-view rejection and synchronous host teardown errors are contained; subsequent calls retry',async()=>{const h=setup('working',{hold:true});h.highlight();h.requests[0].reject(Error('cancelled'));await flush();const v=h.w.state.jimuMapView.view,original=v.whenLayerView;v.whenLayerView=()=>{throw Error('destroyed')};h.highlight();v.whenLayerView=original;h.w.state.lassoSelectedObjectIds=[19];h.highlight();h.requests[1].resolve(h.layerView);await flush();assert.equal(h.handles.length,1)});
test('capture/highlight removal failures cannot prevent reusable cleanup',async()=>{const h=setup('working');h.w.state.lassoSelectedObjectIds=[19];h.highlight();await flush();h.handles[0].remove=()=>{throw Error('already destroyed')};h.w.handleLassoStart(h.event(0,0));h.target.hasPointerCapture=()=>{throw Error('detached SVG')};h.owner().clear();h.owner().clear();h.w.handleLassoEnd(h.event(10,10));assert(!h.trace.some(x=>x[0]==='objectIds'))});

test('pointer up before the next preview frame commits every sample exactly once',async t=>{
 const frames=new Map();
 const saved=['requestAnimationFrame','cancelAnimationFrame'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]);
 t.after(()=>{
   for(const [key,descriptor] of saved){
     if(descriptor)Object.defineProperty(globalThis,key,descriptor);
     else delete globalThis[key];
   }
 });
 let scheduled=0;
 globalThis.requestAnimationFrame=callback=>{frames.set(++scheduled,callback);return scheduled};
 globalThis.cancelAnimationFrame=id=>frames.delete(id);
 const h=setup('working',{batched:true});
 h.w.handleLassoStart(h.event(0,0));
 for(const [x,y] of rectangle().slice(1))h.w.handleLassoMove(h.event(x,y));
 assert.equal(scheduled,1);
 const stale=frames.get(1);
 h.w.handleLassoEnd(h.event(0,100));
 assert.equal(frames.size,0);
 assert.equal(h.enu.length,0);
 h.w.flush();await flush();
 assert.deepEqual(h.w.state.lassoPolygon,rectangle());
 assert.deepEqual(h.w.state.lassoSelectedObjectIds,[701,19]);
 assert.equal(h.w.state.lassoSelectionCount,3);
 const events=h.trace.length;
 stale();h.w.flush();await flush();
 assert.equal(h.trace.length,events);
 assert.equal(h.enu.length,4);
});

test('depth refinement reuses the projection and clear retires the snapshot',async()=>{
 const h=setup('working');
 h.calculate();await flush();
 h.w._pointCloudViewerRenderer.getProjection=()=>assert.fail('unexpected reprojection');
 h.w.calculateLassoSelection([0.5,0.8]);await flush();
 assert.deepEqual(h.w.state.lassoSelectedObjectIds,[19]);
 assert.equal(h.w.state.lassoDepth.count,2);
 assert.equal(h.w.state.lassoDepth.total,3);
 assert.deepEqual(h.trace.filter(e=>e[0]==='viewerLasso').at(-1)[1],[1,2]);
 h.clear();
 h.w.calculateLassoSelection([0,0.8]);await flush();
 assert.equal(h.w._lassoDepthSnapshot,undefined);
 assert.equal(h.w.state.lassoDepth,undefined);
 assert.deepEqual(h.w.state.lassoSelectedObjectIds,[]);
});

test('photo lasso skips hidden sources and retains original indices',()=>{
 const I=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
 const projection={viewMatrix:I,projectionMatrix:I,reference:{lng:0,lat:0,alt:0},photoSource:0};
 const points=[2,0,1,0].map(sourceCluster=>({sourceCluster,rawLon:0,rawLat:0,alt:0}));
 assert.deepEqual(selectLassoIndices(points,[[0,0],[100,0],[100,100],[0,100]],projection,100,100,()=>[0,0,0]),[1,3]);
});
