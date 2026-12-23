const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),test=require('node:test'),ts=require(process.env.MAPILLARY_TYPESCRIPT || 'typescript'),root=path.resolve(__dirname,'..');
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/pointCloudViewerRenderer.baseline.json'),'utf8'));
const compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
const m={exports:{}};new Function('module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudViewerRenderer.ts','utf8')))(m,m.exports);const {PointCloudViewerRenderer}=m.exports;
function runtimeMethods(folder,names){const source=ts.createSourceFile('widget.tsx',folder==='baseline'?fixture.source:fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),widget=source.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='Widget');return names.map(name=>widget.members.find(n=>n.name?.getText(source)===name).getText(source)).join('\n')}
const adapters={};for(const kind of ['baseline','working'])adapters[kind]=new Function('PointCloudViewerRenderer','RenderPass','POINT_CLOUD_CONFIG','geodeticToEnu','window',compile('class Harness {'+runtimeMethods(kind,['addViewerPointCloudRenderer','removeViewerPointCloudRenderer'])+'}; return Harness;'));
function glMock(trace){let id=0;const constants=['ARRAY_BUFFER','STATIC_DRAW','DYNAMIC_DRAW','VERTEX_SHADER','FRAGMENT_SHADER','DEPTH_TEST','POINTS','FLOAT'];const gl=Object.fromEntries(constants.map((n,i)=>[n,i+1]));const normalize=x=>ArrayBuffer.isView(x)?Array.from(x):x;
 for(const name of ['createShader','createProgram','createBuffer','getUniformLocation','getAttribLocation','shaderSource','compileShader','attachShader','linkProgram','bindBuffer','bufferData','deleteProgram','deleteBuffer','useProgram','uniformMatrix4fv','uniform1f','enableVertexAttribArray','vertexAttribPointer','enable','disable','depthMask','drawArrays','disableVertexAttribArray','vertexAttrib4f'])gl[name]=(...args)=>{trace.push([name,...args.map(normalize)]);if(name==='getAttribLocation')return args[1]==='aLasso'?-1:args[1]==='aPosition'?0:1;if(name.startsWith('create')||name==='getUniformLocation')return ++id};return gl}
const points=[-1,-.5,0,1,2.5,4,7,10,15,20].map((alt,i)=>({rawLon:1+i/1000,rawLat:2-i/1000,lon:99+i,lat:88+i,alt,r:i===0?undefined:25+i,g:50+i,b:100+i}));
function setup(kind,{add=true,groundHeight=1.5}={}){const trace=[],warnings=[],calls=[],gl=glMock(trace);const toEnu=(...a)=>{calls.push(a);return[(a[0]-a[3])*1000,(a[1]-a[4])*1000,a[2]-a[5]]};const win={devicePixelRatio:1.75};const Harness=adapters[kind](PointCloudViewerRenderer,{Opaque:1},{GROUND_MODE_HEIGHT_M:groundHeight},toEnu,win),w=new Harness();w.state={pointCloudColorMode:'rgb'};w._baseAlt=0;w._nudgeZ=0;w._groundMode=false;w._pointCloudRendererActive=false;w._pointCloudViewerRenderer=null;const viewers=[];function viewer(){const v={renderer:null,adds:0,removes:0,resizeCount:0,throwAdd:false,throwRemove:false,reference:{lng:1,lat:2,alt:3},addCustomRenderer(r){this.adds++;if(this.throwAdd)throw Error('add failed');this.renderer=r;if(add)r.onAdd(this,this.reference,gl)},removeCustomRenderer(id){this.removes++;if(this.throwRemove)throw Error('remove failed');this.renderer?.onRemove(this,gl);this.renderer=null},resize(){this.resizeCount++}};viewers.push(v);return v}w.mapillaryViewer=viewer();const oldWarn=console.warn;return{kind,w,trace,warnings,calls,gl,win,viewers,viewer,run(fn){console.warn=(...a)=>warnings.push(a.map(x=>x instanceof Error?x.message:x));try{return fn()}finally{console.warn=oldWarn}},get callback(){return w.mapillaryViewer.renderer},get owner(){return w._pointCloudViewerRenderer},ready(){return kind==='working'?this.owner?.ready:!!(w._pointCloudRendererActive&&this.owner?._gl&&this.owner?._currentReference)},projection(){return kind==='working'?this.owner?.getProjection():this.owner?._lastViewMatrix&&{viewMatrix:this.owner._lastViewMatrix,projectionMatrix:this.owner._lastProjMatrix,reference:this.owner._currentReference}},selected(){return kind==='working'?this.owner?.selectedIndex:this.owner?._selectedIndex}}}
// Check the revised hover and pinned marker shaders separately from GL ordering.
const shaderHashes=['c5c9af67e539c0e61d770a15995c0d45c2fcba0aaa1f70190338cb564d0f40af', 'c276a3d3d86f1469f3dd2398a7adf90fd7601eb62c204c456855c3b99751daed'];
function operations(trace,current){
 let index=0;
 return trace.map(event=>{
   if(event[0]!=='shaderSource')return event;
   if(current)assert.equal(require('node:crypto').createHash('sha256').update(event[2].replace(/\r\n/g,'\n')).digest('hex'),shaderHashes[index++%2]);
   return event.slice(0,2);
 });
}
function compare(run,options){const old=setup('baseline',options),next=setup('working',options);old.run(()=>run(old));next.run(()=>run(next));assert.deepEqual(operations(next.trace,true),operations(old.trace,false));assert.deepEqual(next.calls,old.calls);assert.deepEqual(next.warnings,old.warnings);assert.equal(next.viewers[0].resizeCount,old.viewers[0].resizeCount);return{old,next}}
test('registration, revised shaders, initial ENU/RGBA uploads and GL operation order match baseline',()=>{const {old,next}=compare(h=>h.w.addViewerPointCloudRenderer({points},'image'));assert(next.ready());assert.equal(next.viewers[0].adds,1);assert.equal(next.viewers[0].resizeCount,0);assert.equal(next.callback._points,points);assert.equal(next.calls[0][0],points[0].rawLon);assert.equal(old.trace.filter(x=>x[0]==='shaderSource').length,2)});
test('color bands, ground threshold and live height/calibration inputs retain every upload',()=>{for(const groundHeight of [0,1.5,3])compare(h=>{h.w.addViewerPointCloudRenderer({points},'image');h.w.state.pointCloudColorMode='elevation';h.owner.updateColors();h.w._baseAlt=2;h.w._nudgeZ=.25;h.w._groundMode=true;h.owner.updateColors();h.w.state.pointCloudColorMode='rgb';h.owner.updateColors()},{groundHeight})});
test('highlight, invalid indices, lasso flags and crop-reset buffers preserve point index space',()=>{compare(h=>{h.w.addViewerPointCloudRenderer({points},'image');h.owner.setHighlight(3);assert.equal(h.selected(),3);h.owner.updateLasso([0,3,-1,100]);h.owner.updatePoints(points.slice(2,5));h.owner.setHighlight(99);h.owner.setHighlight(-1);h.owner.updateLasso([])})});
test('reference changes and camera renders preserve matrices, draw ordering and highlighting',()=>{compare(h=>{h.w.addViewerPointCloudRenderer({points},'image');h.owner.setHighlight(2);h.callback.onReference(h.w.mapillaryViewer,{lng:-5,lat:7,alt:8});const view=new Float32Array(16).fill(2),projection=new Float32Array(16).fill(3);h.callback.render(h.gl,view,projection);const snapshot=h.projection();assert.equal(snapshot.viewMatrix[0],2);view.fill(99);projection.fill(99);assert.equal(snapshot.viewMatrix[0],2);assert.equal(snapshot.projectionMatrix[0],3);assert.equal(snapshot.reference.alt,8)})});
test('hover before SDK onAdd uploads the selected ENU point on first draw',()=>{
 const h=setup('working',{add:false});
 h.run(()=>{
   h.w.addViewerPointCloudRenderer({points},'image');
   assert.equal(h.ready(),false);
   h.owner.updatePoints(points.slice(0,1));
   h.owner.updateColors();h.owner.updateLasso([0]);h.owner.setHighlight(1);
   h.callback.onAdd(h.w.mapillaryViewer,h.w.mapillaryViewer.reference,h.gl);
   assert.equal(h.callback._vertexCount,points.length);
   assert.equal(h.calls.length,points.length+1);
   assert.deepEqual(h.calls.at(-1).slice(0,3),[points[1].rawLon,points[1].rawLat,points[1].alt]);
   h.owner.setHighlight(points.length);
   assert.equal(h.selected(),-1);
 });
});
test('empty cloud render path preserves matrix snapshots and skips drawing',()=>{compare(h=>{h.w.addViewerPointCloudRenderer({points:[]},'image');h.callback.render(h.gl,new Float32Array(16),new Float32Array(16));assert(h.projection());assert.equal(h.trace.filter(x=>x[0]==='drawArrays').length,0)})});
test('same-view replacement and repeated detach preserve original GL cleanup and warning behavior',()=>{compare(h=>{h.w.addViewerPointCloudRenderer({points},'image');h.w.addViewerPointCloudRenderer({points:points.slice(0,2)},'image2');h.w.removeViewerPointCloudRenderer();h.w.removeViewerPointCloudRenderer();assert.equal(h.viewers[0].adds,2);assert.equal(h.viewers[0].removes,2);assert.equal(h.ready(),false)})});
test('add failure does not claim active registration; removal failure remains best effort',()=>{compare(h=>{h.w.mapillaryViewer.throwAdd=true;h.w.addViewerPointCloudRenderer({points},'image');assert.equal(h.owner,null);h.w.mapillaryViewer.throwAdd=false;h.w.addViewerPointCloudRenderer({points},'image');h.w.mapillaryViewer.throwRemove=true;h.w.removeViewerPointCloudRenderer();h.w.removeViewerPointCloudRenderer();assert.equal(h.ready(),false)})});
test('owner removes the registration from its creating viewer when host reference changes/disappears',()=>{for(const replacement of ['other','missing']){const h=setup('working');h.run(()=>{h.w.addViewerPointCloudRenderer({points},'image');const original=h.w.mapillaryViewer;h.w.mapillaryViewer=replacement==='other'?h.viewer():null;h.w.removeViewerPointCloudRenderer();assert.equal(original.removes,1);assert.equal(original.renderer,null);assert.equal(h.owner.ready,false);assert.equal(h.w.mapillaryViewer?.removes||0,0)})}});
test('runtime retains typed renderer access, lasso projection math and depth capture',()=>{
 const after=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');assert(!after.includes('_pointCloudRendererActive'));assert(!/renderer\._|_pointCloudViewerRenderer\?*\._/.test(after));
 const old=runtimeMethods('baseline',['calculateLassoSelection']),next=runtimeMethods('working',['calculateLassoSelection']);
 const projection=fs.readFileSync(root+'/src/features/point-cloud/lassoProjection.ts','utf8');
 const tokens=s=>{const scan=ts.createScanner(ts.ScriptTarget.Latest,true,ts.LanguageVariant.Standard,s),out=[];while(scan.scan()!==ts.SyntaxKind.EndOfFileToken)out.push(scan.getTokenText());return out};
 const core=s=>s.slice(s.indexOf('    const selectedIndices: number[] ='),s.indexOf('    // Stable IDs belong')).replaceAll('this._filteredPointCloudPoints','points').replaceAll('geodeticToEnu(', 'toEnu(');
 const moved=projection.slice(projection.indexOf('    const selectedIndices: number[] ='),projection.indexOf('    return selectedIndices;'));
 const capture='if (onDepth) onDepth(idx, Math.hypot(vView[0], vView[1], vView[2]), screenX, screenY);';
 assert.equal(moved.split(capture).length,2);
 assert.deepEqual(tokens(moved.replace(capture,'').replace('if (projection.focus && !projection.focus.has(p as PointCloudPoint)) return;', '').replace('if (projection.offset && p.sourceCluster === projection.offset.source) enuCoords[2] += projection.offset.shift;', '').replace('if (projection.photoSource !== undefined && p.sourceCluster !== projection.photoSource) return;', '')),tokens(core(old)));
 const api={};
 new Function('exports',compile(projection))(api);
 const W=new Function('selectLassoIndices','geodeticToEnu','suggestLassoDepthRange',
   compile('return class Widget{'+next+'}'))(api.selectLassoIndices,(x,y,z)=>[x,y,z],api.suggestLassoDepthRange);
 const w=new W(),matrix=Float32Array.from({length:16},(_,i)=>Number(i%5===0));
 const published=[];
 Object.assign(w,{
   state:{lassoPolygon:[[30,30],[70,30],[70,70],[30,70]]},
   _filteredPointCloudPoints:[{rawLon:0,rawLat:0,alt:2},{rawLon:1,rawLat:0,alt:3},{rawLon:0,rawLat:0,alt:5}],
   viewerContainer:{current:{querySelector:()=>({clientWidth:100,clientHeight:100})}},
   _pointCloudViewerRenderer:{getProjection:()=>({viewMatrix:matrix,projectionMatrix:matrix,reference:{lng:0,lat:0,alt:0}}),updateLasso:ids=>published.push(ids)},
   pointCloudObjectIds:ids=>ids.map(i=>100+i),setState(p,done){Object.assign(this.state,p);done()},highlightLassoInArcGIS(){}
 });
 w.calculateLassoSelection();
 assert.deepEqual(w.state.lassoSelectedObjectIds,[100,102]);
 assert.deepEqual(w.state.lassoDepth.bounds,[2,5]);
 w.calculateLassoSelection([4,5]);
 assert.deepEqual(w.state.lassoSelectedObjectIds,[102]);
 w._filteredPointCloudPoints=[];
 w.calculateLassoSelection([2,3]);
 assert.deepEqual(published,[[0,2],[2]]);
 assert(after.includes('private _pointCloudViewerRenderer: PointCloudViewerRenderer | null'));
});

test('hover and pinned markers draw separately unless they target the same point',()=>{
 const h=setup('working');
 h.run(()=>{
   h.w.addViewerPointCloudRenderer({points},'image');
   const draw=()=>{
     const start=h.trace.length;
     h.callback.render(h.gl,new Float32Array(16),new Float32Array(16));
     return h.trace.slice(start).filter(e=>e[0]==='drawArrays').map(e=>e[3]);
   };
   h.owner.setHighlight(1);
   h.owner.setPinnedPoint(points[2]);
   assert.deepEqual(draw(),[points.length,1,1]);
   h.owner.setHighlight(2);
   assert.deepEqual(draw(),[points.length,1]);
   h.owner.setPinnedPoint(null);
   h.owner.setHighlight(-1);
   assert.deepEqual(draw(),[points.length]);
 });
});

test('manual projection separates reference from eye, groups sources and rejects hidden points',()=>{
 const owner=new PointCloudViewerRenderer({toEnu:(x,y,z)=>[x,y,z-100],readAppearance:()=>({baseAltitude:100,nudgeZ:0,groundMode:true}),groundHeightMeters:3});
 const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 const view=I.slice();view[14]=-2;
 owner.active=true;
 owner.renderer={_gl:{},_currentReference:{lat:0,lng:0,alt:100},_lastViewMatrix:view,_lastProjMatrix:I,
  _points:[[.4,102,0],[-.2,102,1],[0,103,1],[2,102,0]].map(([rawLat,alt,sourceCluster])=>({rawLat,rawLon:0,alt,sourceCluster}))};
 const d=owner.inspectProjection(0,[{relation:'capture'},{relation:'nearby'}]);
 assert.equal(d.eyeAltitudeApprox,102);
 assert.equal(d.eyeAboveFloorApprox,2);
 assert.equal(d.sources[0].inFrame,1);
 assert.equal(d.sources[0].upperHalf,1);
 assert.equal(d.sources[1].upperHalf,0);
 assert.equal(d.sources[1].masked,1);
 owner.renderer._points=Array(6000).fill(owner.renderer._points[0]);
 assert.equal(owner.inspectProjection(0).sampled,2048);
 owner.active=false;
 assert.equal(owner.inspectProjection(0).status,'viewerNotReady');
});

test('photo preview translates overlay and lasso, masks other sources and restores matrices',()=>{
 const h=setup('working'), rows=points.map((p,i)=>({...p,sourceCluster:i%2})), saved=JSON.stringify(rows);
 h.w.addViewerPointCloudRenderer({points:rows},'image');
 const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 h.callback.render(h.gl,I,I);
 const restore=h.owner.previewPhoto(0,-12.12);
 assert.ok(restore);
 assert.equal(h.projection().photoSource,0);
 assert.ok(Math.abs(h.projection().viewMatrix[14]+12.12)<1e-5);
 assert.equal(h.owner.getProjection(false).viewMatrix[14],0);
 const draws=()=>h.trace.filter(x=>x[0]==='drawArrays').length;
 h.owner.setPinnedPoint(rows[1]);h.owner.setHighlight(3);
 const n=draws();h.callback.render(h.gl,I,I);assert.equal(draws()-n,1);
 h.owner.setHighlight(2);h.callback.render(h.gl,I,I);assert.equal(draws()-n,3);
 restore();restore();
 assert.equal(h.projection().viewMatrix[14],0);
 assert.equal(h.projection().photoSource,undefined);
 assert.equal(JSON.stringify(rows),saved);
});

test('paired projections share a frozen camera and source, count frame transitions and skip masked points',()=>{
 let conversions=0;
 const owner=new PointCloudViewerRenderer({toEnu:(x,y,z)=>{conversions++;return [x,y,z-2]},readAppearance:()=>({baseAltitude:10.83,nudgeZ:0,groundMode:true}),groundHeightMeters:10});
 const v=[1,0,0,0,0,0,-1,0,0,1,0,0,0,0,0,1];
 const p=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 owner.active=true;
 owner.renderer={_gl:{},_currentReference:{lat:0,lng:0,alt:2},_lastViewMatrix:v,_lastProjMatrix:p,
  _points:[[2.5,0],[3.5,0],[1.5,0],[21,0],[2.7,1]].map(([alt,sourceCluster])=>({rawLat:0,rawLon:0,alt,sourceCluster}))};
 const result=owner.inspectProjection(0,[],-1).comparison;
 assert.equal(conversions,5);
 assert.deepEqual([result.tested,result.masked,result.both,result.entered,result.exited],[3,1,1,1,1]);
 assert.equal(result.original.inFrame,2);
 assert.equal(result.preview.inFrame,2);
 assert.equal(result.preview.lowerPct,50);
 const houston=owner.inspectProjection(0,[],-12.12).comparison;
 assert.equal(houston.original.eyeAboveFloorM,-8.83);
 assert.equal(houston.preview.eyeAboveFloorM,3.29);
 assert.equal(houston.preview.inFrame,0);
 assert.equal(houston.preview.upperPct,null);
 assert.equal(owner.inspectProjection(0).comparison,undefined);
 const shift=owner.inspectProjection(0,[],-.75).comparison;
 assert.equal(shift.original.upperPct,50);
 assert.equal(shift.preview.lowerHalf,1);
 assert.equal(owner.inspectProjection(1,[],-.9).comparison.preview.lowerPct,100);
 assert.equal(owner.renderer._photoSource,undefined);
});

test('automatic photo correction follows the capture through crop and reference changes only',async()=>{
 const h=setup('working'),rows=points.map((p,i)=>({...p,sourceCluster:i%2}));
 const saved=JSON.stringify(rows), I=Float32Array.from({length:16},(_,i)=>+(i%5===0));
 let calls=0;
 h.w.alignPhoto=()=>{calls++; h.owner.setPhotoOffset({source:0,shift:-12.12})};
 h.w.addViewerPointCloudRenderer({points:rows},'image');
 h.callback.render(h.gl,I,I);
 h.callback.render(h.gl,I,I);
 await Promise.resolve();
 assert.equal(calls,1);
 assert.equal(h.projection().photoSource,undefined);
 assert.equal(h.owner.getProjection(false).offset,undefined);
 assert.equal(h.projection().offset.shift,-12.12);
 const positions=n=>h.trace.filter(e=>e[0]==='bufferData'&&e[2].length===n*3).at(-1)[2];
 assert.ok(Math.abs(positions(10)[2]+16.12)<1e-5);
 assert.equal(positions(10)[5],-3.5);
 h.owner.updatePoints(rows.slice(0,2));
 h.callback.onReference(null,{lng:1,lat:2,alt:0});
 assert.ok(Math.abs(positions(2)[2]+13.12)<1e-5);
 assert.equal(positions(2)[5],-.5);
 h.owner.setHighlight(0);
 assert.ok(Math.abs(positions(1)[2]+13.12)<1e-5);
 h.owner.setPhotoOffset(undefined);
 assert.equal(positions(2)[2],-1);
 assert.equal(JSON.stringify(rows),saved);
 h.owner.prepareReplacement(h.w.alignPhoto);
 h.callback.render(h.gl,I,I);
 h.owner.detach();
 await Promise.resolve();
 assert.equal(calls,1);
});

test('photo focus masks colors and markers, retains aligned projection and clears without changing points',()=>{
 const h=setup('working'),rows=points.map((p,i)=>({...p,sourceCluster:i%2}));
 const I=Float32Array.from({length:16},(_,i)=>+(i%5===0));
 h.w.addViewerPointCloudRenderer({points:rows},'image');
 h.callback.render(h.gl,I,I);
 h.owner.setPhotoOffset({source:0,shift:-12});
 const alpha=()=>h.trace.filter(e=>e[0]==='bufferData'&&e[2].length===40).at(-1)[2].filter((_,i)=>i%4===3);
 h.owner.setPhotoFocus(new Set([rows[0]]));
 assert.deepEqual(alpha(),rows.map((_,i)=>i===0?255:0));
 h.owner.setPinnedPoint(rows[1]);h.owner.setHighlight(2);
 const n=h.trace.length;
 h.callback.render(h.gl,I,I);
 assert.equal(h.trace.slice(n).filter(e=>e[0]==='drawArrays').length,1);
 assert.equal(h.projection().offset.shift,-12);
 assert.equal(h.projection().focus.has(rows[0]),true);
 h.owner.setPhotoFocus(new Set([rows[1]]));
 assert.equal(alpha()[1],255);
 h.owner.setPhotoFocus(undefined);
 assert.ok(alpha().every(a=>a===255));
 assert.equal(h.projection().offset.shift,-12);
});

test('adaptive display watches once, samples during movement, respects focus and restores detail',async()=>{
 const api={};
 new Function('exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudAdaptiveDisplay.ts','utf8')))(api);
 const source=fs.readFileSync(root+'/src/utils/pointCloudUtils.ts','utf8');
 new Function('exports',compile(source.match(/export function pointCloudDisplayExpression[^]*?\n}/)[0]))(api);
 const view={stationary:true},layer={},state={view,ownerView:view,layer,adaptive:true,count:45000,toolsActive:false};
 let change,removed=0;
 const owner=new api.PointCloudAdaptiveDisplay(()=>state,api.pointCloudDisplayExpression,(_,fn)=>{change=fn;return {remove:()=>removed++}});
 owner.update();change(false);assert.match(layer.definitionExpression,/MOD\(originalIndex, 20\) < 3/);
 state.focusExpression='ObjectID IN (1,2)';owner.update();assert.doesNotMatch(layer.definitionExpression,/MOD/);
 state.focusExpression=undefined;state.toolsActive=true;owner.update();assert.equal(layer.definitionExpression,'1=1');
 state.toolsActive=false;owner.update();change(true);
 await new Promise(resolve=>setTimeout(resolve,430));assert.equal(layer.definitionExpression,'1=1');
 for(const [n,divisor] of [[5000,2],[6509,2],[15000,2],[15001,4],[40000,4],[100000,20],[100001,10]]) {
   state.count=n;change(false);assert.ok(layer.definitionExpression.includes('MOD(originalIndex, '+divisor+')'));
 }
 state.count=4999;change(false);assert.equal(layer.definitionExpression,'1=1');
 state.adaptive=false;owner.update();assert.equal(removed,1);
});

test('photo snapshot projects the aligned frame and refocus can recover hidden points while scene updates',async()=>{
 const api={};
 for(const file of ['lassoProjection','pointCloudSceneFocus'])new Function('exports',compile(fs.readFileSync(root+'/src/features/point-cloud/'+file+'.ts','utf8')))(api);
 const methods=runtimeMethods('working',['focusRevision','focusPointCloudScene','applyPointCloudSceneFocus','pointCloudObjectIds','clearPointCloudSceneFocus','cancelFocusWait','trackPhotoFocus']);
 const W=new Function('selectLassoIndices','geodeticToEnu','pointCloudFocusExpression',compile('return class W{'+methods+'}'))(api.selectLassoIndices,(x,y,z)=>[x,y,z],api.pointCloudFocusExpression);
 const notices=[];
 const w=new W(),rows=[12,0,12].map(alt=>({rawLon:0,rawLat:0,alt,sourceCluster:0}));
 const matrix=Float32Array.from({length:16},(_,i)=>+(i%5===0));
 matrix[10]=0;matrix[6]=1;matrix[5]=0;matrix[9]=1;
 const layer={},lv={layer,updating:true},view={whenLayerView:async()=>lv};
 const projection={reference:{lng:0,lat:0,alt:0},offset:{source:0,shift:-12},viewMatrix:matrix,projectionMatrix:Float32Array.from({length:16},(_,i)=>+(i%5===0))};
 Object.assign(w,{state:{jimuMapView:{view}},_filteredPointCloudPoints:rows,
   _pointCloudMapLayer:{view,layer,confirmedIndex:i=>i!==2,objectIds:indices=>indices.map(i=>42+i)},
   _pointCloudViewerRenderer:{ready:true,getProjection:()=>projection,setPhotoFocus:f=>{projection.focus=f;return true}},
   viewerContainer:{current:null},
   setState(p){Object.assign(this.state,typeof p==='function'?p(this.state):p)},
   _toastNotifications:{show:(m,d,o)=>notices.push(o),dismiss:o=>{if(notices.at(-1)===o)notices.pop()}},
   _owned:s=>s,_t:s=>s,redrawPhoto(){},restoreSourceHeight(){},updatePointCloudDisplay(){}});
 w._pointCloudViewerRenderer.ready=false;
 w.focusPointCloudScene('photo');
 assert.deepEqual(notices,['photo-focus']);
 w._pointCloudViewerRenderer.ready=true;
 await new Promise(resolve=>setTimeout(resolve,160));
 assert.deepEqual([...projection.focus],[rows[0]]);
 assert.match(w._pointCloudFocusExpression,/42/);
 assert.ok(w.state.pointCloudSceneFocus.pending);
 assert.deepEqual(notices,[]);
 await new Promise(resolve=>setTimeout(resolve,400));
 assert.deepEqual(notices,['photo-focus']);
 matrix[13]=12;
 w.focusPointCloudScene('photo');
 assert.deepEqual([...projection.focus],[rows[1]]);
 assert.match(w._pointCloudFocusExpression,/43/);
 assert.deepEqual(notices,[]);
 lv.updating=false;
 await new Promise(resolve=>setTimeout(resolve,200));
 assert.equal(w.state.pointCloudSceneFocus.pending,false);
 w.clearPointCloudSceneFocus();
 assert.equal(projection.focus,undefined);
 assert.equal(w._pointCloudFocusExpression,undefined);
});

test('coverage feedback reports unchanged street counts, actual area gains and ignores stale results',async()=>{
 const body=runtimeMethods('working',['coverageRequest','changeCoverage']);
 const W=new Function(compile('return class W{'+body+'}'))(),w=new W(),messages=[];
 const cloud=(scope,keys)=>({imageId:'h',scope,reconstructions:keys.map(key=>({key,status:'loaded'}))});
 Object.assign(w,{state:{imageId:'h'},_pointCloudAcquisition:{result:cloud('capture',['a'])},
  _filteredPointCloudPoints:{length:6509},_presentation:{number:String},_t:(key,args)=>[key,args],
  showToast:m=>messages.push(m),loadPointCloudLayer:async(_,force,scope)=>{
   w._pointCloudAcquisition.result=cloud(scope,scope==='street'?['a']:['a','b']);
   w._filteredPointCloudPoints.length=scope==='street'?6509:8021;
  }});
 await w.changeCoverage('street');
 assert.equal(messages[0][0],'cloudNoGain');
 await w.changeCoverage('area');
 assert.deepEqual(messages[1],['cloudDelta',{points:'+1512',sources:'1'}]);
 const pending=w.changeCoverage('street');
 w.state.imageId='another';await pending;
 assert.equal(messages.length,2);
});
