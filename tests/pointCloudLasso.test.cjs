/** Compare real runtime adapters and pure projection with the original lasso implementation.
 * Held layer-view promises test ownership independently of the renderer/index recordings.
 */
const fs=require('fs'),path=require('path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript'),root=path.resolve(__dirname,'..');
const compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
const fixture=JSON.parse(fs.readFileSync(__dirname+'/fixtures/pointCloudLasso.baseline.json','utf8'));
function load(name){const m={exports:{}};new Function('module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/'+name+'.ts','utf8')))(m,m.exports);return m.exports}
const {PointCloudLasso}=load('PointCloudLasso'),{selectLassoIndices,suggestLassoDepthRange}=load('lassoProjection');
function methods(kind){const sf=ts.createSourceFile('widget.tsx',kind==='baseline'?fixture.source:fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),cl=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='Widget');return (kind==='baseline'?['clearLasso','handleLassoStart','handleLassoMove','handleLassoEnd','highlightLassoInArcGIS','pointCloudObjectIds','calculateLassoSelection']:['undoLasso','ensureLassoOwner','clearLasso','handleLassoStart','handleLassoMove','handleLassoEnd','handleLassoCancel','highlightLassoInArcGIS','pointCloudObjectIds','calculateLassoSelection']).map(name=>{const n=cl.members.find(n=>n.name?.getText(sf)===name);assert(n,name);return n.getText(sf)}).join('\n')}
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
 const node={originalIndex:i=>stale ? -1 : [1,2,0][i],hideRows:m=>{mask=m;return true},setPhotoIndices:()=>{mask=undefined}};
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
 w.restoreHiddenPoints();
 assert.equal(clears,3);assert.equal(mask,undefined);assert.equal(focus,undefined);
 assert.equal(w.gpuSession.hiddenRows,undefined);assert.equal(result.points.length,3);
});
