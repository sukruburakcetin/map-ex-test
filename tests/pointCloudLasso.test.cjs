/** Compare real runtime adapters and pure projection with the original lasso implementation.
 * Held layer-view promises test ownership independently of the renderer/index recordings.
 */
const fs=require('fs'),path=require('path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript'),root=path.resolve(__dirname,'..');
const compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
const fixture=JSON.parse(fs.readFileSync(__dirname+'/fixtures/pointCloudLasso.baseline.json','utf8'));
function load(name){const m={exports:{}};new Function('module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/'+name+'.ts','utf8')))(m,m.exports);return m.exports}
const {PointCloudLasso}=load('PointCloudLasso'),{selectLassoIndices,suggestLassoDepthRange,filterStrokeDepth}=load('lassoProjection');
function methods(kind){const sf=ts.createSourceFile('widget.tsx',kind==='baseline'?fixture.source:fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),cl=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='Widget');return (kind==='baseline'?['clearLasso','handleLassoStart','handleLassoMove','handleLassoEnd','highlightLassoInArcGIS','pointCloudObjectIds','calculateLassoSelection']:['undoLasso','ensureLassoOwner','clearLasso','handleLassoStart','handleLassoMove','handleLassoEnd','handleLassoCancel','highlightLassoInArcGIS','pointCloudObjectIds','calculateLassoSelection']).map(name=>{const n=cl.members.find(n=>n.name?.getText(sf)===name);assert(n,name);return n.getText(sf)}).join('\n')}
const classes={};for(const kind of ['baseline','working'])classes[kind]=new Function('PointCloudLasso','selectLassoIndices','geodeticToEnu','suggestLassoDepthRange','filterStrokeDepth',compile('class Harness {'+methods(kind)+'};return Harness;'));
const identity=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}},flush=async()=>{for(let i=0;i<10;i++)await Promise.resolve()};
const rectangle=(x=0,y=0,w=200,h=100)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
function setup(kind,{hold=false,batched=false}={}){
 const trace=[],requests=[],enu=[],pending=[],handles=[],views=[];const toEnu=(...args)=>{enu.push(args);return[args[0]-args[3],args[1]-args[4],args[2]-args[5]]};const w=new (classes[kind](PointCloudLasso,selectLassoIndices,toEnu,suggestLassoDepthRange,filterStrokeDepth))();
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

test('height distribution interpolates finite calibrated samples without reordering the selection',()=>{
 const {lassoHeightDistribution:stats}=load('lassoProjection');
 const points=[NaN,5,8,Infinity,7,6].map(alt=>({alt}));
 const indices=[2,1,5,4,3,0];
 const result=stats(points,indices,7,.5);
 assert.equal(result.median,0);
 assert.ok(Math.abs(result.p05+1.35)<1e-10);
 assert.ok(Math.abs(result.p95-1.35)<1e-10);
 assert.ok(Math.abs(result.spread-2.7)<1e-10);
 assert.equal(result.deviation,Math.sqrt(1.25));
 assert.deepEqual(indices,[2,1,5,4,3,0]);
 assert.equal(stats(points,[0,3],0,0),undefined);
 assert.equal(stats(points,[],0,0),undefined);
 assert.deepEqual(stats(points,[1],7,.5),{median:-1.5,p05:-1.5,p95:-1.5,spread:0,deviation:0});
 const flat=Array.from({length:21},()=>({alt:10}));
 flat[20]={alt:1000};
 const robust=stats(flat,flat.map((_,i)=>i),0,0);
 assert.equal(robust.spread,0);
 assert.equal(robust.median,10);
 assert.ok(robust.deviation>0);
});

test('lasso rank selection agrees with sorted heights on ordered, repeated and mixed data',()=>{
 const {lassoHeightDistribution:stats}=load('lassoProjection');
 for(const n of [32,33,34,100,101,1024,12345])for(const f of [i=>i,i=>-i,i=>i%4,i=>Math.sin(i)*100]){
  const points=Array.from({length:n},(_,i)=>({alt:f(i)}));
  const sorted=points.map(p=>p.alt).sort((a,b)=>a-b);
  const result=stats(points,points.map((_,i)=>i),0,0);
  for(const [key,p] of [['p05',5],['median',50],['p95',95]]){
   const r=(n-1)*p/100, k=Math.floor(r);
   assert.equal(result[key],sorted[k]+(sorted[Math.ceil(r)]-sorted[k])*(r-k));
  }
 }
});

test('combined strokes use photo indices before sparse IDs, depth only changes latest stroke and undo restores membership',()=>{
 const h=setup('working'), w=h.w, state=w.state;
 w.lassoSelections=new (load('lassoProjection').LassoSelections)();
 state.isLassoMode=true;
 const draw=(op,x,width)=>{
   state.lassoOperation=op;state.lassoPolygon=rectangle(x,0,width,100);h.calculate();
 };
 const selected=()=>h.trace.filter(t=>t[0]==='viewerLasso').at(-1)[1];
 draw('replace',20,100);assert.deepEqual(selected(),[0,2]);
 draw('add',80,100);assert.deepEqual(selected(),[0,1,2]);
 assert.deepEqual(state.lassoSelectedObjectIds,[701,19]);
 assert.equal(state.lassoSelectionCount,3);
 assert.equal(state.lassoDepth.count,2);
 w.calculateLassoSelection([0,.1]);assert.deepEqual(selected(),[0,2]);
 w.calculateLassoSelection([0,.8]);assert.deepEqual(selected(),[0,1,2]);
 draw('subtract',80,40);assert.deepEqual(selected(),[1,2]);
 draw('intersect',120,60);assert.deepEqual(selected(),[1]);
 assert.deepEqual(state.lassoSelectedObjectIds,[]);
 w.undoLasso();assert.deepEqual(selected(),[1,2]);
 w.undoLasso();assert.deepEqual(selected(),[0,1,2]);
 w.undoLasso('redo');assert.deepEqual(selected(),[1,2]);
 w.undoLasso('redo');assert.deepEqual(selected(),[1]);
 w.undoLasso(w.lassoSelections.history(w._filteredPointCloudPoints)[0].id);
 w.undoLasso();
 assert.equal(state.lassoPolygon.length,0);
 w.undoLasso('redo');
 assert(state.lassoPolygon.length);
 while(w.lassoSelections.redoCount(w._filteredPointCloudPoints)>2) w.undoLasso('redo');
 assert.deepEqual(selected(),[0,1,2]);
 draw('add',80,40);assert.deepEqual(selected(),[0,1,2]);
 w.handleLassoStart(h.event(5,5));w.handleLassoCancel();
 assert.deepEqual(state.lassoPolygon,rectangle(80,0,40,100));
 h.clear();assert.equal(w.lassoSelections.canUndo(w._filteredPointCloudPoints),false);
});

test('lasso masks cross byte boundaries, respect height exclusions and retire on a new crop',()=>{
 const s=new (load('lassoProjection').LassoSelections)();
 const points=Array.from({length:17},(_,alt)=>({alt}));
 s.combine(points,rectangle(),[0,7,8,15,16],'replace');
 const shape=rectangle();
 assert.deepEqual(s.combine(points,shape,[0,8],'subtract'),[7,15,16]);
 assert.deepEqual(s.combine(points,shape,[7],'subtract',{heightMask:z=>z===16}),[0,8,15]);
 assert.deepEqual(s.combine(points,rectangle(),[],'intersect'),[]);
 const replacement=points.slice();
 assert.deepEqual(s.combine(replacement,rectangle(),[4],'add'),[4]);
 assert.equal(s.undo(replacement),undefined);
});

test('ten undo steps stop at the oldest retained lasso without clearing it',()=>{
 const s=new (load('lassoProjection').LassoSelections)(),points=Array(16).fill({alt:1});
 const shapes=points.map(()=>rectangle());
 shapes.forEach((polygon,i)=>s.combine(points,polygon,[i],'replace'));
 for(let i=14;i>=5;i--)assert.equal(s.undo(points),shapes[i]);
 assert.equal(s.canUndo(points),false);
 assert.equal(s.undo(points),undefined);
 assert.equal(s.polygon(points),shapes[5]);
 assert.deepEqual(s.combine(points,rectangle(),[6],'add'),[5,6]);
});

test('completed lasso feedback follows depth refinement, undo and point identity',()=>{
 const {LassoSelections,lassoModes}=load('lassoProjection');
 assert.equal(new Set(Object.values(lassoModes).map(m=>m.color)).size,4);
 const s=new LassoSelections(),p=Array(8).fill({alt:1}),a=rectangle(),b=rectangle();
 s.combine(p,a,[0,1,2],'add');
 assert.deepEqual(s.feedback(p),{mode:'replace',before:0});
 s.combine(p,b,[1,2],'subtract');
 s.combine(p,b,[2],'intersect');
 const done=s.outline(p,b,'add');
 assert.equal(done.completed,true);
 assert.equal(done.outline,lassoModes.subtract.color);
 assert.equal(done.prior.length,1);
 const preview=s.outline(p,rectangle(),'add');
 assert.equal(preview.completed,false);
 assert.equal(preview.outline,lassoModes.add.color);
 assert.equal(preview.prior.length,2);
 assert.deepEqual(s.feedback(p),{mode:'subtract',before:3});
 s.combine(p,rectangle(),[5],'add');
 assert.deepEqual(s.feedback(p),{mode:'add',before:2});
 s.undo(p);
 assert.deepEqual(s.feedback(p),{mode:'subtract',before:3});
 assert.equal(s.feedback(p.slice()),undefined);
 s.reset();
 assert.equal(s.feedback(p),undefined);
});

test('history visibility is independent of masks, preview, refinement and undo',()=>{
 const {LassoSelections,lassoModes}=load('lassoProjection');
 const s=new LassoSelections(),p=Array(10).fill({alt:1}),a=rectangle(),b=rectangle();
 s.combine(p,a,[0,1],'replace');
 const [first]=s.history(p);
 assert(!('mask' in first));
 assert(s.setVisible(p,first.id,false));
 assert(s.outline(p,a).hidden);
 assert.deepEqual(s.combine(p,b,[2],'add'),[0,1,2]);
 assert.equal(s.outline(p,b).prior,undefined);
 assert(s.setVisible(p,first.id,true));
 assert.equal(s.outline(p,b).prior[0].color,lassoModes.replace.color);
 assert.equal(s.outline(p,rectangle()).prior.length,2);
 const second=s.history(p)[1];
 s.setVisible(p,second.id,false);
 assert.deepEqual(s.combine(p,b,[3,4],'subtract'),[0,1,3,4]);
 assert.deepEqual(s.history(p)[1],{...second,visible:false,count:4});
 assert.equal(s.undo(p),a);
 assert.equal(s.history(p).length,1);
 assert(!s.setVisible(p,second.id,true));
 for(let i=0;i<15;i++) s.combine(p,rectangle(),[0],'add');
 assert.equal(s.history(p).length,11);
 assert.deepEqual(s.history(p.slice()),[]);
 s.reset();
 assert.deepEqual(s.history(p),[]);
});

test('bulk outline visibility and restore preserve snapshots until a branch or reset',()=>{
 const s=new (load('lassoProjection').LassoSelections)(),p=Array(8).fill({alt:1});
 const a=rectangle(),b=rectangle(),c=rectangle();
 s.combine(p,a,[0],'replace');
 s.combine(p,b,[1],'add');
 s.combine(p,c,[0],'subtract');
 s.setAllVisible(p,false);
 assert(s.history(p).every(e=>!e.visible));
 const first=s.history(p)[0].id;
 assert.equal(s.restore(p,first),a);
 assert.equal(s.redoCount(p),2);
 assert.equal(s.redo(p.slice()),undefined);
 assert.equal(s.redo(p),b);
 assert.deepEqual(s.combine(p,b,[],'replace'),[0,1]);
 assert.equal(s.redo(p),c);
 assert.deepEqual(s.combine(p,c,[],'replace'),[1]);
 s.setAllVisible(p,true);
 assert(s.history(p).every(e=>e.visible));
 s.undo(p);
 s.combine(p,rectangle(),[3],'add');
 assert.equal(s.redoCount(p),0);
 s.undo(p);
 s.reset();
 assert.equal(s.redo(p),undefined);
});

test('Lasso CSV and GeoJSON export the combined photo samples with calibration and original RGB',async()=>{
 const {buildLassoFile}=load('csvExport');
 const s=new (load('lassoProjection').LassoSelections)();
 const p=[{lon:1,lat:2,alt:10,r:1,g:0.5,b:0,sourceCluster:1},
   {lon:0,lat:0,alt:1},{lon:180,lat:3,alt:12,r:25,g:40,b:55}];
 const a=rectangle(),b=rectangle();
 s.combine(p,a,[0,1,2],'replace');s.combine(p,b,[1],'subtract');
 s.setAllVisible(p,false);
 const ids=s.exportIndices(p,b);
 assert.deepEqual(ids,[0,2]);
 assert.equal(s.exportIndices(p.slice(),b),undefined);
 assert.equal(s.exportIndices(p,a),undefined);
 const file=format=>buildLassoFile(format,p,ids,{east:111320,north:-111320,latitude:0,base:9,up:2},
   [{relation:'capture'},{relation:'component'}],()=>true);
 const csv=(await (await file('csv')).text()).trim().split('\r\n');
 assert.deepEqual(csv.slice(1),['2,1,12,3,255,128,0,2,component','-179,2,14,5,25,40,55,,']);
 const geo=JSON.parse(await (await file('geojson')).text());
 assert.equal(geo.type,'FeatureCollection');
 assert.deepEqual(geo.features.map(f=>f.geometry.coordinates),[[2,1],[-179,2]]);
 assert.equal(geo.features[0].properties.estimated_height_m,3);
 assert.equal(geo.features[1].properties.source_number,null);
 s.undo(p);assert.equal(s.exportIndices(p,a),undefined);
 s.combine(p,a,[],'replace');assert.deepEqual(s.exportIndices(p,a),[0,1,2]);
 s.reset();assert.equal(s.exportIndices(p,a),undefined);
});

test('large Lasso export yields, cancels stale data and preserves chunk boundaries',async()=>{
 const {buildLassoFile}=load('csvExport');
 const exportNow=check=>buildLassoFile('geojson',[{lon:10,lat:20,alt:30}],Array(4097).fill(0),
   {east:0,north:0,latitude:0,up:0,base:0},[],check);
 let checks=0;
 assert.equal(await exportNow(()=>++checks===1),undefined);
 assert.equal(JSON.parse(await (await exportNow(()=>true)).text()).features.length,4097);
});

test('spatial statistics use selected convex footprint, repeated samples and local longitude wrap',async()=>{
 const {lassoSpatialStats}=load('lassoProjection');
 const point=(x,y,alt)=>({lon:x/111320,lat:y/111320,alt});
 const p=[point(0,0,3),point(4,0,5),point(0,3,1),point(1,1,2),point(999,999,999),point(NaN,0,0)];
 const {ring,...stats}=await lassoSpatialStats(p,[0,1,2,3,3,5],()=>false);
 assert.deepEqual(ring,[[0,3/111320],[4/111320,0],[0,0],[0,3/111320]]);
 assert.deepEqual(stats,{width:4,depth:3,area:6,count:5,range:4,density:5/6});
 const wrap=await lassoSpatialStats([{lon:179.99999,lat:60,alt:0},{lon:-179.99999,lat:60,alt:1}],[0,1],()=>false);
 assert(Math.abs(wrap.width-1.1132)<1e-6);
 assert.equal(wrap.density,undefined);
});

test('tiny, collinear and empty selections do not produce spurious density',async()=>{
 const {lassoSpatialStats}=load('lassoProjection');
 const p=[0,1,2,3].map(x=>({lon:x/111320,lat:x/111320,alt:0}));
 const stats=ids=>lassoSpatialStats(p,ids,()=>false);
 assert.equal(await stats([]),undefined);
 for(const ids of [[0],[0,0,0],[0,1,2,3]]) {
   const s=await stats(ids);
   assert.equal(s.area,0);
   assert.deepEqual(s.ring,[]);
   assert.equal(s.density,undefined);
 }
 p[2].lat+=1e-8;
 assert.equal((await stats([0,1,2,3])).density,undefined);
});

test('large spatial report combines block hulls and stops on selection change',async()=>{
 const {lassoSpatialStats}=load('lassoProjection');
 const p=Array.from({length:222582},(_,i)=>({lon:(i%100)/111320,lat:Math.floor(i/100)/111320,alt:4}));
 const ids=p.map((_,i)=>i);
 let calls=0;
 assert.equal(await lassoSpatialStats(p,ids,()=>++calls>1),undefined);
 const s=await lassoSpatialStats(p,ids,()=>false);
 assert.equal(s.count,p.length);
 assert(Math.abs(s.area-(99*2225-9))<1e-6);
});

test('footprint keeps nearby dateline samples together and retires only its owning graphic',async()=>{
 const {lassoSpatialStats}=load('lassoProjection');
 const points=[[179.99999,0],[-179.99999,0],[179.99999,.00001]].map(([lon,lat])=>({lon,lat,alt:5}));
 const {ring}=await lassoSpatialStats(points,[0,1,2],()=>false);
 assert.equal(ring.length,4);
 assert(ring.every(([x])=>Math.abs(x-180)<.00002));
 const source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');
 const W=new Function(compile('return class Widget{'+source.slice(source.indexOf('  private drawFootprint ='),source.indexOf('  private exportingSelection='))+'}'))();
 const added=[],removed=[],view={graphics:{remove:g=>removed.push(g)}};
 const w=Object.assign(new W(),{state:{jimuMapView:{view}},_cameraLat:0,_nudgeX:1,_nudgeY:2,
   ArcGISModules:{Graphic:class {constructor(p){Object.assign(this,p)}}},
   _ownedMapResources:{addGraphic(v,g){assert.equal(v,view);added.push(g)}}});
 const remove=w.drawFootprint(view,ring);
 assert.equal(added.length,1);
 const g=added[0];
 assert.deepEqual(g.geometry.rings[0][0],[ring[0][0]+1/111320,ring[0][1]+2/111320]);
 assert(g.symbol.color[3]>0 && g.symbol.color[3]<1);
 w.state.jimuMapView.view={};
 remove();
 assert.deepEqual(removed,[g]);
 assert.equal(w.drawFootprint(view,ring),undefined);
});

test('scene refinement keeps photo outlines separate, supports undo, redo, export and a new photo stroke',()=>{
 const s=new (load('lassoProjection').LassoSelections)(),p=Array(8).fill({alt:1});
 const a=rectangle(),b=rectangle(),c=rectangle();
 s.combine(p,a,[0,1,2,4],'replace');
 s.refineScene(p,b,[1],'subtract');
 assert.deepEqual(s.combine(p,b,[],'replace'),[0,2,4]);
 s.setAllVisible(p,true);
 assert(s.outline(p,b).hidden);
 assert.equal(s.outline(p,b).prior.length,1);
 s.refineScene(p,c,[2],'intersect');
 assert.deepEqual(s.exportIndices(p,c),[2]);
 assert.equal(s.undo(p),b);
 assert.deepEqual(s.combine(p,b,[],'replace'),[0,2,4]);
 assert.equal(s.redo(p),c);
 assert.deepEqual(s.combine(p,c,[],'add'),[2]);
 assert.deepEqual(s.combine(p,rectangle(),[5],'add'),[2,5]);
 assert.equal(s.outline(p,rectangle()).prior.length,2);
});

test('scene-first replace, mixed add, photo subtract and undo share a single selection',async()=>{
 const s=new (load('lassoProjection').LassoSelections)(),p=Array.from({length:6},(_,sourceCluster)=>({alt:2,sourceCluster}));
 const a=rectangle(),b=rectangle(),c=rectangle();
 const hits=await s.sceneCandidates(p,'replace',undefined,rows=>rows.filter(i=>i%2===0),()=>true,{excluded:new Set([2])});
 s.refineScene(p,a,hits,'replace');
 assert.deepEqual(s.exportIndices(p,a),[0,4]);
 assert(s.outline(p,a).hidden);
 const extra=await s.sceneCandidates(p,'add',hits,rows=>{
   assert.deepEqual(rows,[1,3,5]);
   return [1,5];
 },()=>true,{excluded:new Set([2])});
 s.refineScene(p,b,extra,'add');
 assert.deepEqual(s.exportIndices(p,b),[0,1,4,5]);
 assert.deepEqual(s.combine(p,c,[1,4],'subtract'),[0,5]);
 assert.equal(s.undo(p),b);
 assert.deepEqual(s.combine(p,b,[],'replace'),[0,1,4,5]);
 assert.equal(s.redo(p),c);
 assert.deepEqual(s.combine(p,c,[],'replace'),[0,5]);
});

test('scene search bounds work per batch and cancels without committing partial hits',async()=>{
 const s=new (load('lassoProjection').LassoSelections)(),p=Array(222582).fill({alt:1});
 let batches=0;
 const project=rows=>{assert(rows.length<=8192); batches++;return rows};
 assert.equal(await s.sceneCandidates(p,'replace',undefined,project,()=>batches<1),undefined);
 assert.equal(batches,1);
 assert.equal((await s.sceneCandidates(p,'replace',undefined,project,()=>true)).length,p.length);
 assert.deepEqual(await s.sceneCandidates(p,'subtract',[1,2],project,()=>true),[1,2]);
});

test('spatial candidate rows preserve exclusions, add semantics and empty results',async()=>{
 const owner=new (load('lassoProjection').LassoSelections)();
 const p=Array.from({length:20},(_,sourceCluster)=>({sourceCluster,alt:1}));
 const rows=Uint32Array.of(1,3,5,8,12);
 const run=(mode,subset)=>owner.sceneCandidates(p,mode,[1,4,5],ids=>ids,()=>true,{excluded:new Set([8])},subset);
 assert.deepEqual(await run('replace',rows),[1,3,5,12]);
 assert.deepEqual(await run('add',rows),[3,12]);
 assert.deepEqual(await run('replace',new Uint32Array()),[]);
 assert.deepEqual(await run('subtract',rows),[1,4,5]);
 assert.deepEqual(await run('intersect',rows),[1,4,5]);
});

test('Visible scene strokes filter all four operations before commit and never fall back to Through',async()=>{
 const source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');
 const method=source.slice(source.indexOf('  private startSceneLasso ='),source.indexOf('  private drawFootprint ='));
 const api=load('lassoProjection');
 let stroke;
 const W=new Function('drawSceneStroke','lassoModes',compile('return class Widget{'+method+'}'))(
   (host,width,height,color,finish)=>{stroke=finish;return ()=>{}},api.lassoModes);
 const view={width:100,height:100,stationary:true,camera:{toJSON:()=>({})},container:{}};
 const p=Array(5).fill({alt:3}),result={points:p};
 for(const [operation,expected] of Object.entries({replace:[1,3],add:[0,1,2,3],subtract:[0,2],intersect:[1]})){
   const owner=new api.LassoSelections(),initial=rectangle();
   owner.combine(p,initial,[0,1,2],'replace');
   const node={visibleMask:async()=>Uint8Array.of(0,1,0,1,0),sceneRows:()=>undefined,sceneHits:(cloud,ids)=>ids};
   const w=Object.assign(new W(),{_filteredPointCloudPoints:p,lassoSelections:owner,gpuSession:{view,resident:{result},node},
     _pointCloudAcquisition:{result},state:{lassoPolygon:initial,isLassoMode:true,pointCloudVisible:true,
       cloudDisplay:{target:'both'},jimuMapView:{view}},setState(patch,done){Object.assign(this.state,patch);done()},
     calculateLassoSelection(){},showToast(){},_owned:x=>x});
   w.startSceneLasso(operation,()=>{},true);
   await stroke(rectangle());
   assert.deepEqual(owner.exportIndices(p,w.state.lassoPolygon),expected);
   const saved=w.state.lassoPolygon;
   node.visibleMask=async()=>undefined;
   w.startSceneLasso('replace',()=>{},true);
   await stroke(rectangle());
   assert.equal(w.state.lassoPolygon,saved);
   const wait=deferred();
   node.visibleMask=()=>wait.promise;
   const cancel=w.startSceneLasso('replace',()=>{},true);
   const pending=stroke(rectangle());
   cancel();wait.resolve(Uint8Array.of(1,1,1,1,1));await pending;
   assert.equal(w.state.lassoPolygon,saved);
 }
});

test('scene outlines follow history, original camera and size without leaking pixels into Photo',()=>{
 const {LassoSelections,sceneOutlineLayer}=load('lassoProjection');
 const s=new LassoSelections(),p=[{},{}],a=rectangle(),b=rectangle();
 s.refineScene(p,a,[0],'replace',{camera:'A',width:400,height:300,uid:'v'});
 const id=s.history(p)[0].id;
 assert(s.outline(p,a).hidden);
 s.combine(p,b,[1],'add');
 assert.equal(s.outline(p,b).prior,undefined);
 const element=()=>({style:{},children:[],setAttribute(k,v){this[k]=v},
   appendChild(child){child.parentNode=this;this.children.push(child)},
   remove(){if(this.parentNode)this.parentNode.children=[];this.parentNode=null}});
 const host=element();host.ownerDocument={createElementNS:element};
 const layer=sceneOutlineLayer(host,s.history(p));
 layer.update('A',400,300,'v');
 assert.equal(host.children[0].children[0].fill,'none');
 for(const pose of [['B',400,300,'v'],['A',390,300,'v'],['A',400,300,'other']]){
   layer.update(...pose);assert.equal(host.children.length,0);
   layer.update('A',400,300,'v');assert.equal(host.children.length,1);
 }
 layer.remove();assert.equal(host.children.length,0);
 assert(s.setVisible(p,id,false));
 s.undo(p);assert.equal(s.history(p)[0].visible,false);
 s.setAllVisible(p,true);assert(s.outline(p,a).hidden);
 s.redo(p);s.combine(p,b,[],'add');assert.deepEqual(s.exportIndices(p,b),[0,1]);
 assert.equal(s.history(p)[0].visible,true);
});

test('dashed photo contours separate clusters and follow scene operations, filters and history',async()=>{
 const s=new (load('lassoProjection').LassoSelections)();
 const p=[-.7,.7,0,2].map((rawLon,sourceCluster)=>({rawLon,rawLat:0,alt:0,sourceCluster}));
 const pose={camera:'x',width:90,height:90,uid:'v'};
 const projection={reference:{lng:0,lat:0,alt:0},viewMatrix:identity(),projectionMatrix:identity()};
 const paths=(filters={})=>s.photoContours(p,{...projection,...filters},200,100,(x,y,z)=>[x,y,z],()=>true);
 s.refineScene(p,rectangle(),[0,1,3],'replace',pose);
 const [first]=await paths();
 assert.equal(first.d.split('M').length-1,2);
 assert.equal((await paths({excluded:new Set([1])}))[0].d.split('M').length-1,1);
 assert.deepEqual(await paths({heightMask:()=>true}),[]);
 assert.deepEqual(await paths({focus:new Set()}),[]);
 s.refineScene(p,rectangle(),[2],'add',pose);
 const added=(await paths())[1];
 assert.equal(added.d.split('M').length-1,1);
 s.refineScene(p,rectangle(),[2],'subtract',pose);
 assert.equal((await paths())[2].d,added.d);
 s.refineScene(p,rectangle(),[1],'intersect',pose);
 assert.equal((await paths())[3].d,(await paths({photoSource:1}))[0].d);
 s.undo(p);
 s.setVisible(p,first.id,false);
 assert.equal((await paths()).length,2);
 s.setAllVisible(p,false);
 assert.deepEqual(await paths(),[]);
 s.redo(p);
 assert.equal((await paths()).length,1);
 s.reset();
 assert.deepEqual(await paths(),[]);
});

test('photo contours abandon a superseded projection after one batch',async()=>{
 const s=new (load('lassoProjection').LassoSelections)(),p=Array(9000).fill({rawLon:0,rawLat:0,alt:0});
 s.refineScene(p,rectangle(),p.map((_,i)=>i),'replace',{camera:'x',width:90,height:90,uid:'v'});
 let calls=0;
 const paths=await s.photoContours(p,{reference:{lng:0,lat:0,alt:0},viewMatrix:identity(),projectionMatrix:identity()},
   200,100,()=>{calls++;return [0,0,0]},()=>calls<4096);
 assert.equal(calls,4096);
 assert.deepEqual(paths,[]);
});

test('photo to scene projects affected rows only, including depth edits and mixed history',async()=>{
 const s=new (load('lassoProjection').LassoSelections)(),p=Array.from({length:12},()=>({}));
 const a=rectangle(),b=rectangle();
 const read=async()=>{
   const groups=[];
   const paths=await s.projectContours(p,300,100,false,()=>true,(rows,add)=>{
     groups.push(rows.slice());for(const row of rows)add(row*20,50);return true;
   });
   assert.equal(paths.length,groups.length);
   return groups;
 };
 s.combine(p,a,[1,9],'replace');
 s.combine(p,b,[1,2,10],'add');
 assert.deepEqual(await read(),[[1,9],[2,10]]);
 const revision=s.contourRevision;
 s.combine(p,b,[1,10],'add');
 assert(s.contourRevision>revision);
 s.combine(p,rectangle(),[1,3],'subtract');
 s.combine(p,rectangle(),[1,9],'intersect');
 assert.deepEqual(await read(),[[1,9],[10],[1],[9]]);
 s.refineScene(p,rectangle(),[4],'add',{camera:'A',width:300,height:100,uid:'v'});
 assert.deepEqual(await read(),[[1,9],[10],[1],[9]]);
 s.undo(p);s.undo(p);
 assert.deepEqual(await read(),[[1,9],[10],[1]]);
 s.setAllVisible(p,false);
 assert.deepEqual(await read(),[]);
 s.setAllVisible(p,true);
 assert.deepEqual(await s.projectContours(p,300,100,false,()=>true,()=>false),[]);
});

test('outline modes preserve checkboxes and selection and skip suppressed projection work',async()=>{
 const s=new (load('lassoProjection').LassoSelections)(),p=[{},{}],a=rectangle(),b=rectangle();
 s.combine(p,a,[0],'replace');
 s.refineScene(p,b,[1],'add',{camera:'A',width:200,height:100,uid:'v'});
 const selected=s.exportIndices(p,b);
 const visible=target=>s.displayHistory(p,target).filter(e=>e.visible).map(e=>e.id);
 const [first,last]=s.history(p).map(e=>e.id);
 const work=async()=>{
   const rows=[];
   for(const scene of [true,false]) await s.projectContours(p,200,100,scene,()=>true,
     batch=>{rows.push(...batch);return true});
   return rows;
 };
 assert.deepEqual(await work(),[1,0]);
 s.outlineMode='original';
 assert.deepEqual(visible('photo'),[first]);
 assert.deepEqual(visible('scene'),[last]);
 assert.equal(s.outline(p,b).prior.length,1);
 assert.deepEqual(await work(),[]);
 s.outlineMode='latest';
 assert.deepEqual(visible('photo'),[last]);
 assert.deepEqual(visible('scene'),[last]);
 assert.deepEqual(await work(),[1]);
 assert.equal(s.outline(p,b).prior,undefined);
 s.setVisible(p,last,false);
 assert.deepEqual(await work(),[]);
 s.outlineMode='hidden';
 assert.deepEqual(visible('scene'),[]);
 assert.deepEqual(await work(),[]);
 assert.equal(s.exportIndices(p,b),selected);
 s.outlineMode='both';
 assert.deepEqual(visible('photo'),[first]);
 s.setAllVisible(p,true);
 assert.deepEqual(visible('scene'),[first,last]);
 s.outlineMode='latest';
 s.undo(p);
 assert.deepEqual(visible('photo'),[first]);
 s.outlineMode='hidden';
 assert(s.outline(p,a).hidden);
 assert(!s.outline(p,rectangle()).hidden);
 s.reset();
 assert.equal(s.outlineMode,'hidden');
});

test('temporary hiding accumulates, rejects stale mappings and restores both views',()=>{
 const source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');
 const methods=source.slice(source.indexOf('  private hideLassoPoints ='),source.indexOf('  private clearLasso ='))+
   source.slice(source.indexOf('  private clearPointCloudSceneFocus ='),source.indexOf('  private focusPointCloudScene ='));
 const Widget=new Function(compile('return class Widget{'+methods+'}'))();
 const w=new Widget(),view={},points=[{},{},{}],result={points:[points[2],points[0],points[1]]};
 let rows=[1],mask,focus,clears=0,stale=false;
 const node={originalIndex:i=>stale ? -1 : [1,2,0][i],hideRows:m=>{mask=m;return true},setPhotoIndices:()=>{mask=undefined;return true}};
 Object.assign(w,{state:{isLassoMode:true,jimuMapView:{view}},gpuSession:{view,node,resident:{result}},
   _pointCloudAcquisition:{result},_filteredPointCloudPoints:points,lassoSelections:{exportIndices:()=>rows},
   _pointCloudViewerRenderer:{ready:true,setPhotoFocus:f=>{focus=f;return true}},
   sceneLassoAvailable:()=>true,cancelFocusWait(){},clearLasso(){clears++},redrawPhoto(){},setState(){},
   restoreSourceHeight(){},updatePointCloudDisplay(){},showToast(){},_owned:x=>x});
 w.hideLassoPoints();
 assert.deepEqual([...mask],[1]);assert(!focus.has(points[1]));assert(focus.has(points[0]));
 rows=[2];stale=true;w.hideLassoPoints();
 assert.equal(clears,1);assert(focus.has(points[2]));
 stale=false;w.hideLassoPoints();
 assert.deepEqual([...mask],[1,2]);assert.deepEqual(points.filter(focus.has),[points[0]]);
 let scenePreview,photoPreview;
 node.previewHidden=m=>{scenePreview=m;return true};
 w._pointCloudViewerRenderer.previewHidden=v=>{photoPreview=v;return true};
 w.forceUpdate=()=>{};
 w.previewHiddenPoints(true);
 assert.equal(scenePreview,mask);assert(photoPreview);
 w.previewHiddenPoints(false);
 assert.equal(scenePreview,undefined);assert(!photoPreview);
 assert.equal(clears,2);assert.equal(w.gpuSession.hideHistory.past.length,2);
 const accepted=node.hideRows;
 node.hideRows=()=>false;
 w.undoHide();
 assert.equal(w.gpuSession.hideHistory.past.length,2);
 assert.deepEqual([...mask],[1,2]);
 node.hideRows=accepted;
 w.undoHide();
 assert.deepEqual([...mask],[1]);assert(focus.has(points[2]));
 w.undoHide();
 assert.equal(mask,undefined);assert.equal(focus,undefined);
 w.redoHide();w.redoHide();
 assert.deepEqual([...mask],[1,2]);assert(!focus.has(points[2]));
 w.undoHide();rows=[1,0];w.hideLassoPoints();
 assert.equal(w.gpuSession.hideHistory.future.length,0);
 w.redoHide();assert.deepEqual([...mask],[1,0]);
 w.undoHide();assert.deepEqual([...mask],[1]);
 w._filteredPointCloudPoints=points.slice();w.redoHide();assert.deepEqual([...mask],[1]);
 w._filteredPointCloudPoints=points;
 w.restoreHiddenPoints();
 assert.equal(w.gpuSession.hideHistory,undefined);
 assert.equal(clears,10);assert.equal(mask,undefined);assert.equal(focus,undefined);
 assert.equal(w.gpuSession.hiddenRows,undefined);assert.equal(result.points.length,3);
});

test('indexed crossing test matches exact polygon edges including concave and crossing strokes',()=>{
 const {lassoCrossings}=load('lassoProjection');
 for(const polygon of [rectangle(),[[1,1],[3,7],[4,2],[8,7],[9,1]],[[1,1],[8,8],[8,1],[1,8]],[[1,1],[1,1],[5,5]]]){
   const check=lassoCrossings(polygon);
   const points=Array.from({length:10201},(_,i)=>({rawLon:(i%101)/50-1,rawLat:1-Math.floor(i/101)/50,alt:0}));
   const args=[points,polygon,{reference:{},viewMatrix:identity(),projectionMatrix:identity()},10,10,(x,y,z)=>[x,y,z]];
   assert.deepEqual(selectLassoIndices(...args,undefined,check),selectLassoIndices(...args));
 }
});

test('fallback uses an owned yellow highlight and cleans it up without changing default style',async()=>{
 const styles=[{name:'default',color:'cyan'}],layer={},view={map:{},highlights:{
   length:1,add(s){styles.push(s);return this},find:f=>styles.find(f),remove:s=>styles.splice(styles.indexOf(s),1)}};
 let chosen,removed=false;
 const lasso=new PointCloudLasso({readTarget:()=>({layer,view}),readObjectIds:()=>[3,5],
   whenLayerView:async()=>({highlight(ids,opts){chosen=styles.find(s=>s.name===opts.name);return {remove(){removed=true}}}})});
 lasso.highlight();await flush();
 assert.equal(chosen.color,'#ffe600');
 lasso.clearHighlight();
 assert(removed);assert.deepEqual(styles,[{name:'default',color:'cyan'}]);
});

test('photo drag paints SVG without a widget state update per move',()=>{
 const h=setup('working'),w=h.w;
 let path;
 w.lassoPreviewRef={current:{setAttribute:(name,v)=>{path=v}}};
 w.handleLassoStart(h.event(5,5));
 const polygon=w.state.lassoPolygon;
 w.handleLassoMove(h.event(20,30));
 assert.equal(w.state.lassoPolygon,polygon);
 assert.ok(path?.includes(' '));
});

test('batched photo selection preserves cross-batch IDs and cancels a superseded gesture',async()=>{
 const api=load('lassoProjection');
 let time=0;
 const W=new Function('PointCloudLasso','selectLassoIndices','geodeticToEnu','suggestLassoDepthRange','lassoCrossings','performance',
   compile('return class Widget{'+methods('working')+'}'))(PointCloudLasso,selectLassoIndices,(x,y,z)=>[x,y,z],()=>undefined,api.lassoCrossings,{now:()=>time+=10});
 const h=setup('working'),w=new W();for(const [key,value] of Object.entries(h.w))if(!(key in w))w[key]=value;
 const points=Array.from({length:9000},(_,i)=>({rawLon:i%4096===0?0:2,rawLat:0,alt:0}));
 w._filteredPointCloudPoints=points;
 w.state.isLassoMode=true;
 w.state.lassoPolygon=rectangle();
 const work=w.calculateLassoSelection();
 w.state.lassoPolygon=rectangle();
 await work;
 assert.equal(w.lassoJob,undefined);
 assert.equal(w._lassoDepthSnapshot,undefined);
 const abandoned=w.calculateLassoSelection();
 w.state.lassoPolygon=rectangle();
 const latest=w.calculateLassoSelection();
 const job=w.lassoJob;
 await abandoned;
 assert.ok(job);
 assert.equal(w.lassoJob,job);
 await latest;
 assert.equal(w.lassoJob,undefined);

 assert.deepEqual(w._lassoDepthSnapshot.indices,[0,4096,8192]);
 assert.deepEqual(w._lassoDepthSnapshot.candidates.map(c=>c.index),[0,4096,8192]);
});

test('worker local coordinates match Mapillary WGS84 reference samples',()=>{
 const {photoEnu}=load('lassoProjection');
 for(const [ref,expected] of [
   [[-95.34,29.75,15],[96.72552592298652,221.69749083749528,0.9953978191455377]],
   [[179.999,87,99],[5.8417551474702005,223.38531934585865,0.9960985224785297]],
   [[-20,-57,40],[60.775835060935876,222.72070123335806,0.9958239216169318]]
 ]){
   const enu=photoEnu(...ref)(ref[0]+.001,ref[1]+.002,ref[2]+1);
   assert(enu.every((v,i)=>Math.abs(v-expected[i])<1e-7));
 }
});

test('large lasso consumes worker results, falls back on failure and aborts on clear',async()=>{
 const api=load('lassoProjection');
 let worker,signal,scans=0;
 const W=new Function('PointCloudLasso','selectLassoIndices','geodeticToEnu','suggestLassoDepthRange',
   'lassoCrossings','Worker','workerPhotoLasso',compile('return class Widget{'+methods('working')+'}'))(
     PointCloudLasso,selectLassoIndices,(x,y,z)=>{scans++;return [x,y,z]},()=>undefined,
     api.lassoCrossings,class {},(...args)=>{signal=args[5];return worker()});
 const h=setup('working'),w=new W();
 for(const [key,value] of Object.entries(h.w))if(!(key in w))w[key]=value;
 w._filteredPointCloudPoints=Array.from({length:50000},(_,i)=>({rawLon:i===49999?0:2,rawLat:0,alt:0}));
 w.state.isLassoMode=true;
 worker=async()=>Float64Array.of(49999,0,100,50);
 await w.calculateLassoSelection();
 const hit=w._lassoDepthSnapshot.candidates;
 assert.equal(scans,0);assert.deepEqual(hit,[{index:49999,distance:0,x:100,y:50}]);
 w.state.lassoPolygon=rectangle();
 worker=async()=>undefined;
 await w.calculateLassoSelection();
 assert.equal(scans,50000);assert.deepEqual(w._lassoDepthSnapshot.candidates,hit);
 w.state.lassoPolygon=rectangle();
 worker=()=>new Promise(resolve=>signal.addEventListener('abort',()=>resolve(undefined)));
 const pending=w.calculateLassoSelection();
 w.clearLasso();await pending;
 assert(signal.aborted);assert.equal(scans,50000);assert.equal(w._lassoDepthSnapshot,undefined);
});

test('contour cache follows stroke history, viewport and camera',async()=>{
 const s=new (load('lassoProjection').LassoSelections)(),p=[{},{}];
 let rows=0;
 const read=(camera='A',width=200)=>s.projectContours(p,width,100,false,()=>true,(ids,add)=>{
   rows+=ids.length;
   ids.forEach(i=>add(20+80*i,50));
   return true;
 },[camera]);
 s.combine(p,rectangle(),[0],'replace');
 const first=await read();
 assert.deepEqual(await read(),first);
 assert.equal(rows,1);
 s.combine(p,rectangle(),[1],'add');
 const both=await read();
 assert.equal(rows,2);
 assert.equal(both[0].latest,false);
 s.undo(p);
 assert.deepEqual(await read(),first);
 s.redo(p);
 assert.deepEqual(await read(),both);
 s.setAllVisible(p,false);
 assert.deepEqual(await read(),[]);
 s.setAllVisible(p,true);
 await read();
 assert.equal(rows,2);
 await read('B');
 await read('B',250);
 assert.equal(rows,6);
});

test('photo contours compare camera values and invalidate on filter changes',async()=>{
 const s=new (load('lassoProjection').LassoSelections)(),p=[{rawLon:0,rawLat:0,alt:0}];
 s.refineScene(p,rectangle(),[0],'replace',{camera:'x',width:90,height:90,uid:'v'});
 const proj={reference:{lng:0,lat:0,alt:0},viewMatrix:identity(),projectionMatrix:identity()};
 let calls=0;
 const convert=()=>{calls++;return [0,0,0]};
 const read=()=>s.photoContours(p,proj,200,100,convert,()=>true);
 assert.equal((await read()).length,1);
 proj.viewMatrix=identity();
 await read();
 assert.equal(calls,1);
 proj.viewMatrix[12]=0.2;
 await read();
 assert.equal(calls,2);
 proj.focus=new Set();
 assert.deepEqual(await read(),[]);
});

test('restore area projects only hidden photo rows, respects filters, cancels stale work and supports undo/redo',async()=>{
 const source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');
 const methods=source.slice(source.indexOf('  private hideLassoPoints ='),source.indexOf('  private clearLasso ='));
 let finish,done=0;
 const draw=(host,w,h,color,cb)=>{assert(['#ff3399','#ff806c','#ffe344'].includes(color));finish=cb;return ()=>{}};
 const Widget=new Function('drawSceneStroke','selectLassoIndices','lassoCrossings','geodeticToEnu','brushProbe','filterStrokeDepth',
   compile('return class Widget{'+methods+'}'))(draw,selectLassoIndices,load('lassoProjection').lassoCrossings,(x,y,z)=>[x,y,z],load('lassoProjection').brushProbe,filterStrokeDepth);
 const points=[0,0,0.9,0].map((rawLon,i)=>({rawLon,rawLat:0,alt:0,sourceCluster:i}));
 const result={points},view={},w=new Widget(),node={originalIndex:i=>i,hideRows:()=>true,previewHidden:()=>true,setPhotoIndices:()=>true};
 const projection={reference:{lng:0,lat:0,alt:0},viewMatrix:identity(),projectionMatrix:identity(),excluded:new Set([3])};
 Object.assign(w,{state:{isLassoMode:true,jimuMapView:{view}},gpuSession:{view,node,resident:{result}},
   viewerContainer:{current:{parentElement:{},querySelector:()=>({clientWidth:100,clientHeight:100})}},
   _pointCloudAcquisition:{result},_filteredPointCloudPoints:points,lassoSelections:{exportIndices:()=>[1,2,3]},
   _pointCloudViewerRenderer:{ready:true,getProjection:()=>projection,setPhotoFocus:f=>{projection.focus=f},previewHidden:()=>true},
   sceneLassoAvailable:()=>true,cancelFocusWait(){},clearLasso(){},redrawPhoto(){},forceUpdate(){},showToast(){},_owned:x=>x});
 const polygon=[[40,40],[60,40],[60,60],[40,60]];
 const hidden=()=>[...w.gpuSession.hiddenRows].sort();
 w.hideLassoPoints();
 w.previewHiddenPoints(true);
 const cancel=w.startRestoreArea(false,()=>done++);
 cancel();
 await finish(polygon);
 assert.deepEqual(hidden(),[1,2,3]);
 w.startRestoreArea(false,()=>done++);
 await finish(polygon);
 assert.deepEqual(hidden(),[2,3]);
 assert.equal(done,1);
 assert.equal(w.gpuSession.previewHidden,false);
 w.undoHide();assert.deepEqual(hidden(),[1,2,3]);
 w.redoHide();assert.deepEqual(hidden(),[2,3]);
 w.undoHide();w.undoHide();assert.deepEqual(hidden(),[]);
 w.redoHide();w.redoHide();assert.deepEqual(hidden(),[2,3]);
 w.startRestoreArea(false,()=>done++,8,'hide');
 await finish([[50,50]]);
 assert.deepEqual(hidden(),[0,1,2,3]);
 w.previewHiddenPoints(true);
 w.startRestoreArea(false,()=>done++,8,'restore');
 await finish([[50,50]]);
 assert.deepEqual(hidden(),[2,3]);
 w.lassoSelections=new (load('lassoProjection').LassoSelections)();
 w.setState=state=>Object.assign(w.state,state);
 w.startRestoreArea(false,()=>done++,8,'select');
 await finish([[50,50]]);
 assert.deepEqual(w.lassoSelections.exportIndices(points,w.state.lassoPolygon),[0,1]);
 const picks=[];
 w.pickLassoSeed(false,row=>picks.push(row));
 await finish([[50,50]]);
 w.pickLassoSeed(false,row=>picks.push(row));
 await finish([[95,50]]);
 Object.assign(view,{container:{},width:100,height:100,camera:{toJSON:()=>({})}});
 node.sceneHits=(_cloud,rows,_path,_visit,_restore,probe,capture)=>{
   assert.deepEqual(rows,[0,1]);
   capture(0,10,50,50);capture(1,2,50,50);
   return rows;
 };
 w.pickLassoSeed(true,row=>picks.push(row));
 await finish([[50,50]]);
 const stop=w.pickLassoSeed(true,row=>picks.push(row));
 stop();await finish([[50,50]]);
 assert.deepEqual(picks,[0,undefined,1]);
 assert.deepEqual(w.lassoSelections.exportIndices(points,w.state.lassoPolygon),[0,1]);
 points[1].alt=5;
 w.state.depthChoice={mode:'surface'};
 w.startRestoreArea(false,()=>done++,8,'hide');
 const previews=[],before=done;
 const preview={current:()=>true,show:(dots,count,color)=>previews.push({dots,count,color})};
 await finish([[50,50]],preview);
 assert.equal(done,before);
 assert.deepEqual(hidden(),[2,3]);
 assert.deepEqual(previews,[{dots:[[50,50]],count:1,color:'#ff806c'}]);
 await finish([[50,50]]);
 assert.deepEqual(hidden(),[0,2,3]);
 w.previewHiddenPoints(true);
 w.state.depthChoice={mode:'manual',range:[3,7]};
 w.startRestoreArea(false,()=>done++,8,'restore');
 await finish([[50,50]]);
 assert.deepEqual(hidden(),[0,2,3]);
 w.state.depthChoice={mode:'all'};
 const repeats=[];
 const arm=(scene,action)=>w.startRestoreArea(scene,repeat=>repeats.push(repeat),8,action,true);
 arm(false,'restore');
 await finish([[50,50]]);
 assert.deepEqual(hidden(),[2,3]);
 assert.equal(w.gpuSession.previewHidden,true);
 arm(false,'restore');
 await finish([[95,50]]);
 assert.deepEqual(hidden(),[3]);
 assert.equal(w.gpuSession.previewHidden,true);
 Object.assign(view,{container:{},width:100,height:100,camera:{toJSON:()=>({})}});
 node.sceneHits=(_cloud,rows)=>rows;
 arm(true,'restore');
 await finish([[30,30]]);
 assert.deepEqual(hidden(),[]);
 assert.equal(w.gpuSession.previewHidden,false);
 assert.deepEqual(repeats,[true,true,false]);
 w.undoHide();assert.deepEqual(hidden(),[3]);
 w.undoHide();assert.deepEqual(hidden(),[2,3]);
 w.redoHide();assert.deepEqual(hidden(),[3]);
 arm(true,'hide');
 await finish([[50,50]]);
 assert.deepEqual(hidden(),[0,1,2,3]);
 assert.equal(repeats.at(-1),true);
 arm(true,'hide');
 await finish();
 assert.equal(repeats.at(-1),false);
 w.undoHide();assert.deepEqual(hidden(),[3]);

 const dense=Array(222582).fill(points[0]);
 w._filteredPointCloudPoints=dense;
 w.gpuSession.hiddenRows=new Set();
 let batches=0;
 node.sceneHits=(_cloud,rows,_poly,_visit,_restore,_brush,capture)=>{
   batches++;
   for(const row of rows) capture(row,1,25,25);
   return rows;
 };
 arm(true,'select');
 await finish([[25,25]],preview);
 const large=previews.at(-1);
 assert.equal(large.count,dense.length);
 assert(large.dots.length<=3000 && large.dots.length>0);
 const scans=batches;
 await finish([[25,25]]);
 assert.equal(batches,scans);
 assert.equal(w.lassoSelections.exportIndices(dense,w.state.lassoPolygon).length,dense.length);
 const cancelScan=arm(true,'select');
 const pending=finish([[25,25]],preview);
 cancelScan();
 await pending;
 assert.equal(previews.at(-1),large);

});

test('redrawing a committed photo keeps depth pick and repeated slider refinements live',async()=>{
 const source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');
 const methods=source.slice(source.indexOf('  private redrawPhoto ='),source.indexOf('\n  };',source.indexOf('  private redrawPhoto ='))+5)+
   source.slice(source.indexOf('  private handleLassoDepthPick ='),source.indexOf('  /** Bind measurement SDK'));
 const Patch=new Function('pickLassoDepth','selectLassoIndices','geodeticToEnu','performance',compile('return class Patch{'+methods.replace('handleLassoDepthPick = async','async handleLassoDepthPick =').replace(/(redrawPhoto|handleLassoDepthPick) = (\([^)]*\)) =>/g,'$1$2')+'}'))(load('lassoProjection').pickLassoDepth,selectLassoIndices,(x,y,z)=>[x,y,z],{now:()=>time+=10});
 let time=0;
 const h=setup('working'),w=h.w;
 w.redrawPhoto=Patch.prototype.redrawPhoto; w.handleLassoDepthPick=Patch.prototype.handleLassoDepthPick;
 h.calculate();await flush();
 const snapshot=w._lassoDepthSnapshot;
 w.redrawPhoto();
 assert.equal(w._lassoDepthSnapshot,snapshot);
 const {x,y}=snapshot.candidates[0];
 w.state.lassoDepthPicking=true;
 w.handleLassoDepthPick({button:0,isPrimary:true,clientX:x,clientY:y,preventDefault(){},
   currentTarget:{getBoundingClientRect:()=>({left:0,top:0,width:snapshot.width,height:snapshot.height})}});
 await flush();
 assert.equal(w.state.lassoDepthPicking,false);
 await w.calculateLassoSelection([0.5,0.8]);
 assert.equal(w.state.lassoDepth.count,2);
 w.redrawPhoto();
 await w.calculateLassoSelection(snapshot.bounds);
 assert.equal(w.state.lassoDepth.count,3);
 snapshot.zoomed=true;
 snapshot.indices=Array(9000).fill(snapshot.indices[0]);
 w.state.lassoDepthPicking=true;
 const picks=[];
 w.calculateLassoSelection=range=>picks.push(range);
 const click=()=>w.handleLassoDepthPick({button:0,isPrimary:true,clientX:x,clientY:y,preventDefault(){},
   currentTarget:{isConnected:true,getBoundingClientRect:()=>({left:0,top:0,width:snapshot.width,height:snapshot.height})}});
 const stale=click();
 assert.equal(picks.length,0);
 w.depthPickToken=undefined;
 await stale;
 assert.equal(picks.length,0);
 await Promise.all([click(),click()]);
 assert.equal(picks.length,1);
 w._filteredPointCloudPoints=w._filteredPointCloudPoints.slice();
 w.redrawPhoto();
 assert.equal(w._lassoDepthSnapshot,undefined);

});

test('brush covers single taps, long segments and retraced paths without filling loops',()=>{
 const {brushProbe}=load('lassoProjection');
 const tap=brushProbe([[20,20]],5);
 assert(tap(23,24));assert(!tap(26,20));
 const stroke=brushProbe([[0,0],[500,0],[500,500],[0,500],[0,0],[500,0]],8);
 assert(stroke(250,8));assert(stroke(502,501));assert(!stroke(250,250));
});

test('photo lasso defaults to All and can refilter the same candidates without reprojection',async()=>{
 const h=setup('working'),w=h.w;
 w._filteredPointCloudPoints=[2,2.1,2.2,15,30,45].map(alt=>({rawLon:0,rawLat:0,alt}));
 w._pointCloudMapLayer.objectIds=ids=>ids;
 await w.calculateLassoSelection();
 assert.equal(w.state.lassoSelectionCount,6);
 const bounds=w.state.lassoDepth.bounds;
 w._pointCloudViewerRenderer.getProjection=()=>assert.fail('unexpected projection');
 w.state.depthChoice={mode:'auto'};
 await w.calculateLassoSelection();
 assert.equal(w.state.depthReport.total,6);
 assert.equal(w.state.depthReport.count,3);
 assert.equal(w.state.depthReport.mode,'auto');
 w.state.depthChoice={mode:'surface'};
 await w.calculateLassoSelection();
 assert.equal(w.state.lassoSelectionCount,3);
 await w.calculateLassoSelection([14,16]);
 assert.equal(w.state.depthChoice.mode,'manual');
 assert.equal(w.state.lassoSelectionCount,1);
 await w.calculateLassoSelection(bounds);
 assert.equal(w.state.depthChoice.mode,'all');
 assert.equal(w.state.lassoSelectionCount,6);
 assert.equal(w.state.depthReport,undefined);
});

test('depth filters preserve crop IDs, separate foreground cells and honor GPU visibility',()=>{
 const points=[2,2.4,14,30].map((distance,i)=>({index:i+3,x:i===3?25:1,y:2,distance}));
 const filter=(mode,mask)=>filterStrokeDepth(points,rectangle(),{mode},mask);
 assert.deepEqual(filter('surface').indices,[3,4,6]);
 assert.deepEqual(filter('surface',Uint8Array.of(0,0,0,0,1,0,1)).indices,[4,6]);
 assert.deepEqual(filter('surface',new Uint8Array(7)).indices,[]);
 assert.equal(filter('auto').report.mode,'all');
 assert.deepEqual(filterStrokeDepth(points,rectangle(),{mode:'manual',range:[2.4,14]}).indices,[4,5]);
});

test('noise scan counts other full-cloud points in 3D and preserves crop order',async()=>{
 const {isolatedCloudRows:scan}=load('lassoProjection');
 const cloud=[0,0.5,4,10,10.1,10.2,NaN].map(alt=>({alt,lon:0,lat:0}));
 const run=min=>scan(cloud,[0,1,2,3],i=>[3,2,0,6][i],0.5,min,()=>true);
 assert.deepEqual(await run(1),[1]);
 assert.deepEqual(await run(2),[1,2]);
 assert.deepEqual(await run(3),[0,1,2]);
 assert.equal(await scan(cloud,[0],()=>-1,1,1,()=>true),undefined);
 assert.equal(await scan(cloud,[0],()=>0,1,1,()=>false),undefined);
 const wrap=[179.999999,-179.999999].map(lon=>({lon,lat:0,alt:0}));
 assert.deepEqual(await scan(wrap,[1],i=>i,0.5,1,()=>true),[]);
});

test('noise review is explicit, undoable and cannot apply stale scans',async()=>{
 const api=load('lassoProjection'),source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');
 const method=source.slice(source.indexOf('  private scanLassoNoise ='),source.indexOf('  private toggleLassoMode ='));
 const W=new Function('isolatedCloudRows',compile('return class W{'+method+'}'))(api.isolatedCloudRows);
 const points=[0,1,1.2,4].map(alt=>({lon:0,lat:0,alt})),result={points},polygon=rectangle();
 const owner=new api.LassoSelections();
 owner.combine(points,polygon,[0,1,3],'replace');
 const w=Object.assign(new W(),{lassoSelections:owner,state:{lassoPolygon:polygon,isLassoMode:true},
   gpuSession:{resident:{result},node:{originalIndex:i=>i}},_pointCloudAcquisition:{result},
   _filteredPointCloudPoints:points,sceneLassoAvailable:()=>true,calculateLassoSelection(){},
   setState(p,done){Object.assign(this.state,p);done()}});
 const review=await w.scanLassoNoise(.5,1,()=>false);
 assert.equal(review.count,2);
 assert.deepEqual(owner.exportIndices(points,polygon),[0,1,3]);
 assert(review.select());
 assert.deepEqual(owner.exportIndices(points,w.state.lassoPolygon),[0,3]);
 assert(!review.select());
 w.state.lassoPolygon=owner.undo(points);
 owner.combine(points,w.state.lassoPolygon,[],'replace');
 assert.deepEqual(owner.exportIndices(points,w.state.lassoPolygon),[0,1,3]);
 const linked=await w.scanLassoNoise(1.1,1,()=>false,true);
 assert.equal(linked.count,2);
 const previews=[];
 const previewGroup=group=>{previews.push([...group]);return ()=>previews.pop()};
 w.gpuSession.node.previewGroup=previewGroup;
 w._pointCloudViewerRenderer={previewGroup};
 const release=linked.preview();
 assert.deepEqual(previews,[[0,1],[0,1]]);
 assert.deepEqual(owner.exportIndices(points,polygon),[0,1,3]);
 release();
 assert.deepEqual(previews,[]);
 assert.deepEqual(owner.exportIndices(points,w.state.lassoPolygon),[0,1,3]);
 assert(linked.select());
 assert.deepEqual(owner.exportIndices(points,w.state.lassoPolygon),[0,1]);
 w.state.lassoPolygon=owner.undo(points);
 owner.combine(points,w.state.lassoPolygon,[],'replace');
 assert.deepEqual(owner.exportIndices(points,w.state.lassoPolygon),[0,1,3]);
 const small=await w.scanLassoNoise(1.1,1,()=>false,true,3);
 assert.equal(small.count,1);
 assert.deepEqual(owner.exportIndices(points,w.state.lassoPolygon),[0,1,3]);
 assert(small.select());
 assert.deepEqual(owner.exportIndices(points,w.state.lassoPolygon),[3]);
 w.state.lassoPolygon=owner.undo(points);
 owner.combine(points,w.state.lassoPolygon,[],'replace');
 const stale=await w.scanLassoNoise(1.1,1,()=>false,true,3);
 w._filteredPointCloudPoints=points.slice();
 assert.equal(stale.preview(),undefined);
 assert(!stale.select());
});

test('cleaned crop downloads retain original RGB and exclude hidden rows across all four writers',async()=>{
 const source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');
 const methods=source.slice(source.indexOf('  private exportingSelection='),source.indexOf('  private undoLasso ='));
 const utils=fs.readFileSync(root+'/src/utils/pointCloudUtils.ts','utf8');
 const writers={};
 new Function('exports',compile(utils.slice(utils.indexOf('export async function buildPointCloudPly'),utils.indexOf('type LocalCenter ='))))(writers);
 const downloads=[];
 const document={body:{appendChild(){}},createElement:()=>({remove(){},click(){downloads.push(this)}})};
 const Widget=new Function('buildLassoFile','buildPointCloudPly','buildPointCloudLas','document','URL','setTimeout',
   compile('return class Widget{'+methods+'}'))(load('csvExport').buildLassoFile,writers.buildPointCloudPly,
   writers.buildPointCloudLas,document,{createObjectURL:b=>b,revokeObjectURL(){}},f=>f());
 const all=[10,20,30,40].map(r=>({r,g:55,b:66,alt:r,lon:-95,lat:29}));
 const points=[all[2],all[0],all[1]],result={points:all,imageId:'a/b'},selected=[2];
 const session={resident:{result},node:{originalIndex:i=>[2,0,1][i]},indexedFocus:'hide',
   hiddenRows:new Set([1]),hideHistory:{points},previewHidden:true};
 const w=Object.assign(new Widget(),{gpuSession:session,_filteredPointCloudPoints:points,_pointCloudAcquisition:{result},
   state:{imageId:result.imageId,isLassoMode:true,pointCloudVisible:true,lassoSelectionCount:1},
   _cameraLat:29,_baseAlt:5,_nudgeX:0,_nudgeY:0,_nudgeZ:2,sceneLassoAvailable:()=>true,
   lassoSelections:{exportIndices:()=>selected},setState(p){Object.assign(this.state,p)},showToast(){},_owned:x=>x,_t:x=>x});
 for(const format of ['csv','geojson','ply','las']) {
   await w.exportCleanCrop(format);
   const link=downloads.pop();
   assert.equal(link?.download,'mapillary_clean_crop_a_b_2.'+format);
   const file=link.href;
   if(format==='csv') assert.deepEqual((await file.text()).trim().split('\n').slice(1).map(l=>+l.split(',')[4]),[30,20]);
   if(format==='geojson') assert.deepEqual(JSON.parse(await file.text()).features.map(f=>f.properties.altitude_m),[32,22]);
   if(format==='ply'){
     const bytes=Buffer.from(await file.arrayBuffer()),offset=bytes.indexOf('end_header\n')+11;
     assert.match(bytes.subarray(0,offset).toString(),/element vertex 2/);
     assert.deepEqual([bytes[offset+24],bytes[offset+51]],[30,20]);
   }
   if(format==='las'){
     const v=new DataView(await file.arrayBuffer()),offset=v.getUint32(96,true);
     assert.equal(v.getUint32(107,true),2);
     assert.deepEqual([v.getUint16(offset+20,true),v.getUint16(offset+46,true)],[30*257,20*257]);
   }
 }
 await w.exportLasso('csv');
 assert.equal(downloads.pop().download,'mapillary_lasso_a_b_1.csv');
 const pending=w.exportCleanCrop('ply');
 session.hiddenRows=new Set([0]);
 await pending;
 assert.equal(downloads.length,0);
 await w.exportCleanCrop('geojson');
 assert.deepEqual(JSON.parse(await downloads.pop().href.text()).features.map(f=>f.properties.r),[10,20]);
 session.hiddenRows=new Set([0,1,2]);
 await w.exportCleanCrop('las');
 assert.equal(downloads.length,0);
 session.hiddenRows=new Set([1]);session.node.originalIndex=()=>-1;
 await w.exportCleanCrop('csv');
 assert.equal(downloads.length,0);
 assert.equal(w.state.exportingLasso,false);
 assert.deepEqual(all.map(p=>p.alt),[10,20,30,40]);
});

test('local edit masks reject changed geometry, row order, damaged data and stale jobs',async()=>{
 const {cloudEditSnapshot:snapshot}=load('lassoProjection');
 const points=Array.from({length:13},(_,i)=>({lon:1,lat:2,alt:i,sourceCluster:1,rawLon:1,rawLat:2}));
 const read=(input,id=i=>i)=>snapshot('image',points,id,()=>true,input);
 const saved=await read({hidden:new Set([0,4,12]),selected:[1,3,11]});
 const restored=await read(saved.text);
 assert.deepEqual([...restored.hidden],[0,4,12]);
 assert.deepEqual(restored.selected,[1,3,11]);
 assert.equal(await read(saved.text,i=>12-i),undefined);
 points[6].alt+=1;
 assert.equal(await read(saved.text),undefined);
 points[6].alt-=1;
 assert.equal(await read(JSON.stringify({...JSON.parse(saved.text),digest:'bad'})),undefined);
 assert.equal(await read({hidden:new Set([3]),selected:[3]}),undefined);
 assert.equal(await snapshot('image',points,i=>i,()=>false,saved.text),undefined);
});

test('session restore recovers both masks in reordered crop and leaves live edits alone on mismatch',async()=>{
 const api=load('lassoProjection'),source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');
 const methods=source.slice(source.indexOf('  private editSessionBusy='),source.indexOf('  private exportingSelection='));
 const store=new Map(),win={location:{pathname:'/app'},confirm:()=>true,localStorage:{
   getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}};
 const W=new Function('cloudEditSnapshot','window',compile('return class W{'+methods+'}'))(api.cloudEditSnapshot,win);
 const points=[1,2,3].map(alt=>({lon:1,lat:2,alt})),result={imageId:'A',points:points.slice().reverse()};
 const view={},polygon=rectangle(),owner=new api.LassoSelections();
 owner.combine(points,polygon,[0,2],'replace');
 let mask,focus;
 const session={view,resident:{result},hiddenRows:new Set([1]),hideHistory:{points},
   node:{originalIndex:i=>2-i,hideRows:m=>{mask=m;return true}}};
 const w=Object.assign(new W(),{props:{id:'test'},state:{isLassoMode:true,imageId:'A',jimuMapView:{view},lassoPolygon:polygon},
   _pointCloudAcquisition:{result},gpuSession:session,lassoSelections:owner,_filteredPointCloudPoints:points,
   _pointCloudViewerRenderer:{ready:true,setPhotoFocus:f=>focus=f},sceneLassoAvailable:()=>true,
   setState(p,cb){Object.assign(this.state,p);cb()},_owned:x=>x,showToast(){},cancelFocusWait(){},
   clearLasso(){owner.reset()},redrawPhoto(){},calculateLassoSelection(){}});
 await w.editSession('save');assert.equal(store.size,1);
 owner.reset();session.hiddenRows=undefined;session.hideHistory=undefined;
 points[0].alt=20;
 await w.editSession('restore');assert.equal(mask,undefined);
 points[0].alt=1;
 await w.editSession('restore');
 assert.deepEqual([...mask],[1]);assert(!focus.has(points[1]));assert(focus.has(points[0]));
 assert.deepEqual(owner.exportIndices(points,w.state.lassoPolygon),[0,2]);
 assert.deepEqual([...session.hideHistory.past[0]],[1]);
 await w.editSession('delete');assert.equal(store.size,0);
 assert.deepEqual([...session.hiddenRows],[1]);
});

test('zoom hides stale photo paths and preserves membership and the next stroke',()=>{
 const s=new (load('lassoProjection').LassoSelections)(),p=[{},{}],a=rectangle(),b=rectangle();
 s.combine(p,a,[0],'replace');
 s.zoomPhoto();
 assert(s.outline(p,a).hidden);
 assert.deepEqual(s.exportIndices(p,a),[0]);
 s.combine(p,b,[1],'add');
 assert(!s.outline(p,b).hidden);
 assert(!s.outline(p,b).prior);
 assert.deepEqual(s.exportIndices(p,b),[0,1]);
});

test('camera changes reproject only displaced originals and keep separate photo and scene caches',async()=>{
 const {LassoSelections,sceneStrokeMoved}=load('lassoProjection');
 const s=new LassoSelections(),p=[-.6,.6].map(rawLon=>({rawLon,rawLat:0,alt:0}));
 const a=rectangle(),b=rectangle(),pose={camera:'home',uid:'v',width:200,height:100};
 const projection={reference:{lng:0,lat:0,alt:0},viewMatrix:identity(),projectionMatrix:identity()};
 let photos=0,scenes=0;
 const convert=(x,y,z)=>{photos++;return [x,y,z]};
 const photo=()=>s.photoContours(p,projection,200,100,convert,()=>true);
 const scene=(camera)=>s.projectContours(p,200,100,false,()=>true,(rows,add)=>{
   scenes++;for(const i of rows)add(40+i*90,50);return true;
 },[camera],entry=>sceneStrokeMoved(entry,camera,200,100,'v'));
 s.combine(p,a,[0],'replace');
 assert.equal((await photo()).length,0);
 s.zoomPhoto();
 assert.equal((await photo()).length,1);
 s.refineScene(p,b,[1],'add',pose);
 assert.equal((await scene('home')).length,1);
 assert.equal((await scene('orbit')).length,2);
 assert.equal((await photo()).length,2);
 const counts=[photos,scenes];
 await scene('orbit');await photo();
 assert.deepEqual([photos,scenes],counts);
 assert.equal((await scene('home')).length,1);
 assert(sceneStrokeMoved(s.history(p).at(-1),'home',201,100,'v'));
 s.outlineMode='latest';
 assert.equal((await photo()).length,1);
 s.outlineMode='original';
 assert.deepEqual(await photo(),[]);
 assert.deepEqual(await scene('orbit'),[]);
 assert.deepEqual(s.exportIndices(p,b),[0,1]);
});

test('chronological undo and redo cross hide and restore boundaries without replaying projections',()=>{
 const {LassoSelections}=load('lassoProjection');
 const future=[],s=new LassoSelections(()=>{future.length=0}),p=[{},{},{}];
 const a=rectangle(),b=rectangle(),hide=Uint32Array.of(0),restore=Uint32Array.of(0);
 s.combine(p,a,[0],'replace');
 s.crossVisibility(p,hide,'hide');
 assert.equal(s.polygon(p),undefined);
 s.refineScene(p,b,[1,2],'replace');
 s.crossVisibility(p,restore,'restore');
 const back=delta=>{future.push(delta);return s.crossVisibility(p,delta,'undo')};
 const forward=()=>s.crossVisibility(p,future.pop(),'redo');
 assert.equal(back(restore),b);
 assert.deepEqual(s.combine(p,b,[],'replace'),[1,2]);
 assert.equal(s.undo(p),undefined);
 assert.equal(back(hide),a);
 assert.deepEqual(s.combine(p,a,[],'replace'),[0]);
 assert.equal(s.visibilityRedoCount(future),3);
 s.undo(p);
 assert.equal(s.redo(p),a);
 forward();
 assert.equal(s.redo(p),b);
 assert.deepEqual(s.combine(p,b,[],'replace'),[1,2]);
 forward();
 assert.equal(s.polygon(p),undefined);
 assert.equal(back(restore),b);
 s.combine(p,rectangle(),[0],'replace');
 assert.equal(future.length,0);
});

test('connected groups use selected links, preserve crop order and stop on cancellation',async()=>{
 const {isolatedCloudRows:scan}=load('lassoProjection');
 const cloud=[0,.4,.8,1.2,5,5.4,NaN].map(alt=>({lon:0,lat:0,alt}));
 const run=(indices,radius=.5)=>scan(cloud,indices.map((_,i)=>i),i=>indices[i],radius,1,()=>true,true);
 assert.deepEqual(await run([4,0,2,5,3,1]),[1,2,4,5]);
 assert.deepEqual(await run([4,0,2,5,3]),[0,3]);
 assert.deepEqual(await run([0,2,4,6]),[]);
 assert.equal(await run([1,-1]),undefined);
 const wrap=[179.999999,-179.999999].map(lon=>({lon,lat:0,alt:0}));
 assert.deepEqual(await scan(wrap,[0,1],i=>i,.5,1,()=>true,true),[0,1]);
 const dense=Array(222582).fill(cloud[0]),rows=Array.from(dense.keys());
 let ticks=0;
 const timer=setInterval(()=>ticks++,1);
 try {
   const result=await scan(dense,rows,i=>i,.5,1,()=>true,true);
   assert.equal(result.length,rows.length);
   assert.ok(ticks>0);
   let current=true;
   setTimeout(()=>{current=false},0);
   assert.equal(await scan(dense,rows,i=>i,.5,1,()=>current,true),undefined);
 } finally {clearInterval(timer)}
});

test('picked group follows the crop seed across reordered IDs and ignores larger groups',async()=>{
 const {isolatedCloudRows:scan}=load('lassoProjection');
 const cloud=[0,.3,.6,8,8.2,8.4,8.6,NaN].map(alt=>({lon:0,lat:0,alt}));
 const rows=[0,2,3,4,5,6,7,8],ids=[2,-1,3,1,4,5,0,6,7];
 const pick=seed=>scan(cloud,rows,i=>ids[i],.31,1,()=>true,true,seed);
 assert.deepEqual(await pick(0),[0,3,6]);
 assert.deepEqual(await pick(7),[2,4,5,7]);
 assert.equal(await pick(1),undefined);
 assert.equal(await pick(8),undefined);
});

test('connected navigation ranks once, previews pinned groups and commits one ordered undo step',async()=>{
 const api=load('lassoProjection'),source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');
 const method=source.slice(source.indexOf('  private scanLassoNoise ='),source.indexOf('  private toggleLassoMode ='));
 let scans=0;
 const W=new Function('isolatedCloudRows','groupStats',compile('return class W{'+method+'}'))((...args)=>{scans++;return api.isolatedCloudRows(...args)},api.groupStats);
 const points=[0,10,20,.2,10.2,20.2,10.4,40].map(alt=>({lon:0,lat:0,alt}));
 const result={points},polygon=rectangle(),all=Array.from(points.keys()),owner=new api.LassoSelections();
 owner.combine(points,polygon,all,'replace');
 let preview;
 const node={originalIndex:i=>i,previewGroup:group=>{preview=group;return ()=>{preview=undefined}}};
 const w=Object.assign(new W(),{lassoSelections:owner,state:{lassoPolygon:polygon,isLassoMode:true},
   gpuSession:{resident:{result},node},_pointCloudAcquisition:{result},
   _filteredPointCloudPoints:points,sceneLassoAvailable:()=>true,calculateLassoSelection(){},
   setState(p,done){Object.assign(this.state,p);done()}});
 const review=await w.scanLassoNoise(.3,1,()=>false,true);
 assert.deepEqual(review.sizes,[3,2,2]);
 w._baseAlt=10;w._nudgeZ=1;
 const combined=await review.stats([2,0,2],()=>false);
 assert.equal(combined.count,5);
 const oriented=await review.stats([2,0],()=>false,true);
 assert.equal(oriented.box.length,0);
 assert.equal(oriented.range,combined.range);
 assert.ok(Math.abs(combined.mean-5.16)<1e-6);
 assert.ok(Math.abs(combined.range-10.2)<1e-6);
 assert.equal((await review.stats([1],()=>false)).count,2);
 assert.equal(await review.stats([1],()=>true),undefined);
 const clear=review.preview([1]);
 assert.deepEqual([...preview],[0,3]);
 clear();assert.equal(preview,undefined);
 let framed,syncs=0;
 w.syncSceneOutlines=()=>syncs++;
 w.frameCloud=(ids,valid)=>{framed={ids,valid}};
 const stop=review.preview([2,0],true);
 assert.deepEqual(framed.ids,[3,6,2,5,7]);
 assert(framed.valid());
 assert.deepEqual(preview,new Set([1,2,4,5,6]));
 stop();assert(!framed.valid());assert.equal(syncs,2);
 assert.deepEqual(owner.exportIndices(points,polygon),all);
 assert(!review.select([]));
 assert(review.select([2,0]));
 assert.equal(await review.stats([1],()=>false),undefined);
 assert.deepEqual(owner.exportIndices(points,w.state.lassoPolygon),[1,2,4,5,6]);
 assert(!review.select([1]));
 assert.equal(scans,1);
 assert.equal(owner.undo(points),polygon);
 assert.deepEqual(owner.combine(points,polygon,[],'replace'),all);
});

test('group stats agree with Inspect across the date line and cancel between chunks',async()=>{
 const {groupStats,lassoSpatialStats}=load('lassoProjection');
 const p=[{lon:179.99999,lat:60,alt:10},{lon:-179.99999,lat:60.00001,alt:12}];
 const spatial=await lassoSpatialStats(p,[0,1],()=>false);
 const {width,depth,range,count}=spatial;
 assert.deepEqual(await groupStats(p,[0,1],15,2,()=>false),{count,width,depth,range,mean:-2});
 assert.deepEqual(await groupStats(p,[1],NaN,2,()=>false),{count:1,width:0,depth:0,range:0,mean:undefined});
 let checks=0;
 assert.equal(await groupStats(p,Array(222582).fill(0),0,0,()=>++checks>1),undefined);
});

test('oriented group dimensions follow the long axis and suppress ambiguous bearings',async()=>{
 const {groupStats}=load('lassoProjection');
 const box=async(angle,length,width)=>{
   const t=angle*Math.PI/180;
   const points=[[0,0],[length,width],[0,width],[length,0],[length/2,width/2],[0,0]].map(([x,y],alt)=>({
     lon:(x*Math.sin(t)+y*Math.cos(t))/111320,lat:(x*Math.cos(t)-y*Math.sin(t))/111320,alt
   }));
   const v=await groupStats(points,[0,1,2,3,4,5],1,2,()=>false,true);
   assert.equal(v.range,5);
   assert.equal(v.mean,3.5);
   assert(Math.abs(v.box.length-length)<1e-6);
   assert(Math.abs(v.box.width-width)<1e-6);
   return v.box.bearing;
 };
 for(const angle of [0,30,45,90,123.45,179,210]) assert.equal(await box(angle,12,3),angle%180);
 assert.equal(await box(70,12,0),70);
 assert.equal(await box(15,5,4.9),undefined);
 assert.equal(await box(45,0,0),undefined);
});

test('oriented group area agrees with exhaustive edge projections on irregular clouds',async()=>{
 const {groupStats}=load('lassoProjection');
 let seed=123;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)*30;
 for(let trial=0;trial<40;trial++){
   const xy=[[0,0],...Array.from({length:16},()=>[random(),random()])];
   const points=xy.map(([x,y])=>({lon:x/111320,lat:y/111320,alt:0}));
   const {box}=await groupStats(points,[...points.keys()],0,0,()=>false,true);
   let best=Infinity;
   for(const [x,y] of xy)for(const [u,v] of xy){
     if(x===u && y===v)continue;
     const t=Math.atan2(y-v,x-u);
     const span=a=>{
       const d=xy.map(([i,j])=>i*Math.cos(a)+j*Math.sin(a));
       return Math.max(...d)-Math.min(...d);
     };
     best=Math.min(best,span(t)*span(t+Math.PI/2));
   }
   assert(Math.abs(box.length*box.width-best)<1e-6);
 }
});
