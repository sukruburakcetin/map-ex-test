const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),test=require('node:test'),ts=require(process.env.MAPILLARY_TYPESCRIPT || 'typescript'),root=path.resolve(__dirname,'..');
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/pointCloudViewerRenderer.baseline.json'),'utf8'));
const compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
const m={exports:{}};new Function('module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudViewerRenderer.ts','utf8')))(m,m.exports);const {PointCloudViewerRenderer}=m.exports;
function runtimeMethods(folder,names){const source=ts.createSourceFile('widget.tsx',folder==='baseline'?fixture.source:fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),widget=source.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='Widget');return names.map(name=>widget.members.find(n=>n.name?.getText(source)===name).getText(source)).join('\n')}
const adapters={};for(const kind of ['baseline','working'])adapters[kind]=new Function('PointCloudViewerRenderer','RenderPass','POINT_CLOUD_CONFIG','geodeticToEnu','window',compile('class Harness {'+runtimeMethods(kind,['addViewerPointCloudRenderer','removeViewerPointCloudRenderer'])+'}; return Harness;'));
function glMock(trace,lassoLocation=-1){let id=0;const constants=['ARRAY_BUFFER','STATIC_DRAW','DYNAMIC_DRAW','VERTEX_SHADER','FRAGMENT_SHADER','DEPTH_TEST','POINTS','FLOAT','UNSIGNED_BYTE'];const gl=Object.fromEntries(constants.map((n,i)=>[n,i+1]));const normalize=x=>ArrayBuffer.isView(x)?Array.from(x):x;
 for(const name of ['createShader','createProgram','createBuffer','getUniformLocation','getAttribLocation','shaderSource','compileShader','attachShader','linkProgram','bindBuffer','bufferData','deleteProgram','deleteBuffer','useProgram','uniformMatrix4fv','uniform1f','enableVertexAttribArray','vertexAttribPointer','enable','disable','depthMask','drawArrays','disableVertexAttribArray','vertexAttrib4f'])gl[name]=(...args)=>{trace.push([name,...args.map(normalize)]);if(name==='getAttribLocation')return args[1]==='aLasso'?lassoLocation:args[1]==='aPosition'?0:1;if(name.startsWith('create')||name==='getUniformLocation')return ++id};return gl}
const points=[-1,-.5,0,1,2.5,4,7,10,15,20].map((alt,i)=>({rawLon:1+i/1000,rawLat:2-i/1000,lon:99+i,lat:88+i,alt,r:i===0?undefined:25+i,g:50+i,b:100+i}));
function setup(kind,{add=true,groundHeight=1.5,lassoLocation=-1}={}){const trace=[],warnings=[],calls=[],gl=glMock(trace,lassoLocation);const toEnu=(...a)=>{calls.push(a);return[(a[0]-a[3])*1000,(a[1]-a[4])*1000,a[2]-a[5]]};const win={devicePixelRatio:1.75};const Harness=adapters[kind](PointCloudViewerRenderer,{Opaque:1},{GROUND_MODE_HEIGHT_M:groundHeight},toEnu,win),w=new Harness();w.state={pointCloudColorMode:'rgb'};w._baseAlt=0;w._nudgeZ=0;w._groundMode=false;w._pointCloudRendererActive=false;w._pointCloudViewerRenderer=null;const viewers=[];function viewer(){const v={renderer:null,adds:0,removes:0,resizeCount:0,throwAdd:false,throwRemove:false,reference:{lng:1,lat:2,alt:3},addCustomRenderer(r){this.adds++;if(this.throwAdd)throw Error('add failed');this.renderer=r;if(add)r.onAdd(this,this.reference,gl)},removeCustomRenderer(id){this.removes++;if(this.throwRemove)throw Error('remove failed');const flags=this.renderer?._lassoBuffer;this.renderer?.onRemove(this,gl);
 // Include the cleanup missing in the legacy fixture when comparing active attributes.
 if(kind==='baseline' && flags)gl.deleteBuffer(flags);
 this.renderer=null},resize(){this.resizeCount++}};viewers.push(v);return v}w.mapillaryViewer=viewer();const oldWarn=console.warn;return{kind,w,trace,warnings,calls,gl,win,viewers,viewer,run(fn){console.warn=(...a)=>warnings.push(a.map(x=>x instanceof Error?x.message:x));try{return fn()}finally{console.warn=oldWarn}},get callback(){return w.mapillaryViewer.renderer},get owner(){return w._pointCloudViewerRenderer},ready(){return kind==='working'?this.owner?.ready:!!(w._pointCloudRendererActive&&this.owner?._gl&&this.owner?._currentReference)},projection(){return kind==='working'?this.owner?.getProjection():this.owner?._lastViewMatrix&&{viewMatrix:this.owner._lastViewMatrix,projectionMatrix:this.owner._lastProjMatrix,reference:this.owner._currentReference}},selected(){return kind==='working'?this.owner?.selectedIndex:this.owner?._selectedIndex}}}
// Check the revised hover, pinned marker and group preview shaders separately from GL ordering.
const shaderHashes=['b7725a14e3631d160b1d6595d651d7d9f647237425304936138750ce1650ffab', 'c989117641522f715e6aaadbe26ae906658f47814775efa5d16f00a291a0580e'];
function operations(trace,current){
 let index=0;
 return trace.map(event=>{
   // Integer fixture colors now use unnormalized bytes. Compare all other GL arguments.
   if(event[0]==='vertexAttribPointer' && event[2]===4){
     assert.equal(event[3],current?9:8);
     return [...event.slice(0,3),...event.slice(4)];
   }
   if(event[0]!=='shaderSource')return event;
   if(current)assert.equal(require('node:crypto').createHash('sha256').update(event[2].replace(/\r\n/g,'\n')).digest('hex'),shaderHashes[index++%2]);
   return event.slice(0,2);
 });
}
test('inactive lasso attribute skips creation, flag updates and per-crop resets',()=>{
 const h=setup('working');
 h.w.addViewerPointCloudRenderer({points},'image');
 assert.equal(h.callback._aLassoLoc,-1);
 assert.equal(h.callback._lassoBuffer,null);
 const start=h.trace.length;
 h.owner.updateLasso([0,2]);
 h.owner.updateLasso([]);
 assert.equal(h.trace.length,start);
 h.owner.updatePoints(points.slice(1,5));
 assert.deepEqual(h.trace.slice(start).filter(x=>x[0]==='bufferData').map(x=>x[2].length),[12,16]);
 h.owner.detach();
});
test('active lasso buffer is deleted on detach',()=>{
 const h=setup('working',{lassoLocation:2});
 h.w.addViewerPointCloudRenderer({points},'image');
 const flags=h.callback._lassoBuffer;
 assert.ok(flags);
 h.owner.detach();
 assert.equal(h.trace.filter(x=>x[0]==='deleteBuffer'&&x[1]===flags).length,1);
});
// Exercise the legacy active-attribute path against the original GL traces.
function compare(run,options){options={lassoLocation:2,...options};const old=setup('baseline',options),next=setup('working',options);old.run(()=>run(old));next.run(()=>run(next));assert.deepEqual(operations(next.trace,true),operations(old.trace,false));assert.deepEqual(next.calls,old.calls);assert.deepEqual(next.warnings,old.warnings);assert.equal(next.viewers[0].resizeCount,old.viewers[0].resizeCount);return{old,next}}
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
test('add failure does not claim active registration; removal failure remains best effort',()=>{compare(h=>{h.w.mapillaryViewer.throwAdd=true;h.w.addViewerPointCloudRenderer({points},'image');assert.equal(h.owner,null);h.w.mapillaryViewer.throwAdd=false;h.w.addViewerPointCloudRenderer({points},'image');h.w.mapillaryViewer.throwRemove=true;h.w.removeViewerPointCloudRenderer();h.w.removeViewerPointCloudRenderer();assert.equal(h.ready(),false)
 // Compare fallback deletion with a successful SDK cleanup in the legacy fixture.
 if(h.kind==='baseline'){
   h.w.mapillaryViewer.throwRemove=false;
   h.w.mapillaryViewer.removeCustomRenderer();
 }
})});
test('owner removes the registration from its creating viewer when host reference changes/disappears',()=>{for(const replacement of ['other','missing']){const h=setup('working');h.run(()=>{h.w.addViewerPointCloudRenderer({points},'image');const original=h.w.mapillaryViewer;h.w.mapillaryViewer=replacement==='other'?h.viewer():null;h.w.removeViewerPointCloudRenderer();assert.equal(original.removes,1);assert.equal(original.renderer,null);assert.equal(h.owner.ready,false);assert.equal(h.w.mapillaryViewer?.removes||0,0)})}});
test('runtime retains typed renderer access, lasso projection math and depth capture',async()=>{
 const after=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');assert(!after.includes('_pointCloudRendererActive'));assert(!/renderer\._|_pointCloudViewerRenderer\?*\._/.test(after));
 const old=runtimeMethods('baseline',['calculateLassoSelection']),next=runtimeMethods('working',['calculateLassoSelection']);
 const projection=fs.readFileSync(root+'/src/features/point-cloud/lassoProjection.ts','utf8');
 const tokens=s=>{const scan=ts.createScanner(ts.ScriptTarget.Latest,true,ts.LanguageVariant.Standard,s),out=[];while(scan.scan()!==ts.SyntaxKind.EndOfFileToken)out.push(scan.getTokenText());return out};
 const core=s=>s.slice(s.indexOf('    const selectedIndices: number[] ='),s.indexOf('    // Stable IDs belong')).replaceAll('this._filteredPointCloudPoints','points').replaceAll('geodeticToEnu(', 'toEnu(');
 const moved=projection.slice(projection.indexOf('    const selectedIndices: number[] ='),projection.indexOf('    return selectedIndices;'));
 const capture='if (onDepth) onDepth(idx, Math.hypot(vView[0], vView[1], vView[2]), screenX, screenY);';
 assert.equal(moved.split(capture).length,2);
 assert.deepEqual(tokens(moved.replace('if (projMat[15] === 0 && Math.abs(vClip[2]) > vClip[3]) return;', '').replace('crossings ? crossings(screenX,screenY) : ','').replace(capture,'').replace('if (projection.nearMask?.(originalRow ? originalRow(idx) : idx) || projection.heightMask?.(p.alt)) return;', '').replace('if (projection.focus && !projection.focus.has(p as PointCloudPoint)) return;', '').replace('if (projection.excluded?.has(p.sourceCluster ?? -1)) return;', '').replace('if (projection.offset) {\n        enuCoords[0] += projection.offset.east ?? 0;\n        enuCoords[1] += projection.offset.north ?? 0;\n        enuCoords[2] += projection.offset.shift;\n      }', '').replace('if (projection.photoSource !== undefined && p.sourceCluster !== projection.photoSource) return;', '')),tokens(core(old)));
 const api={};
 new Function('exports',compile(projection))(api);
 const W=new Function('selectLassoIndices','geodeticToEnu','suggestLassoDepthRange','lassoHeightDistribution','lassoSpatialStats',
   compile('return class Widget{'+next+'}'))(api.selectLassoIndices,(x,y,z)=>[x,y,z],api.suggestLassoDepthRange,api.lassoHeightDistribution,api.lassoSpatialStats);
 const w=new W(),matrix=Float32Array.from({length:16},(_,i)=>Number(i%5===0));
 const mixed=[0,1,undefined].map(sourceCluster=>({sourceCluster,rawLon:0,rawLat:0,alt:12}));
 const view=matrix.slice(); view[6]=1;view[5]=0;view[9]=1;view[10]=0;
 const projected={viewMatrix:view,projectionMatrix:matrix,reference:{lng:0,lat:0,alt:0},offset:{source:0,shift:-12}};
 const select=excluded=>api.selectLassoIndices(mixed,[[30,30],[70,30],[70,70],[30,70]],{...projected,excluded},100,100,(x,y,z)=>[x,y,z]);
 assert.deepEqual(select(),[0,1,2]);
 projected.nearMask=i=>i===1;
 assert.deepEqual(select(),[0,2]);
 assert.deepEqual(api.selectLassoIndices(mixed,[[30,30],[70,30],[70,70],[30,70]],projected,
   100,100,(x,y,z)=>[x,y,z],undefined,undefined,i=>[1,2,0][i]),[1,2]);
 delete projected.nearMask;
 projected.heightMask=alt=>alt===12;
 assert.deepEqual(select(),[]);
 delete projected.heightMask;
 assert.deepEqual(select(new Set([1])),[0,2]);
 const published=[];
 Object.assign(w,{
   _baseAlt:2,_nudgeZ:0.5,state:{lassoPolygon:[[30,30],[70,30],[70,70],[30,70]]},
   _filteredPointCloudPoints:[{lon:0,lat:0,rawLon:0,rawLat:0,alt:2},{lon:0,lat:0,rawLon:1,rawLat:0,alt:3},{lon:0,lat:0,rawLon:0,rawLat:0,alt:5}],
   viewerContainer:{current:{querySelector:()=>({clientWidth:100,clientHeight:100})}},
   _pointCloudViewerRenderer:{getProjection:()=>({viewMatrix:matrix,projectionMatrix:matrix,reference:{lng:0,lat:0,alt:0}}),updateLasso:ids=>published.push(ids)},
   pointCloudObjectIds:ids=>ids.map(i=>100+i),setState(p,done){Object.assign(this.state,p);done()},highlightLassoInArcGIS(){}
 });
 w.calculateLassoSelection();
 assert.deepEqual(w.state.lassoSelectedObjectIds,[100,102]);
 assert.deepEqual(w.state.lassoDepth.bounds,[2,5]);
 const {distribution,spatial,...summary}=w.state.lassoHeights;
 assert.equal((await spatial(()=>false)).range,3);
 assert.equal(distribution().median,2);
 assert.equal(distribution().deviation,1.5);
 assert.deepEqual(summary,{count:2,min:0.5,max:3.5,mean:2});
 w.calculateLassoSelection([4,5]);
 assert.deepEqual(w.state.lassoSelectedObjectIds,[102]);
 const {distribution:filtered,spatial:spatialFiltered,...remaining}=w.state.lassoHeights;
 assert.equal((await spatialFiltered(()=>false)).range,0);
 assert.equal(filtered().median,3.5);
 assert.equal(filtered().deviation,0);
 assert.deepEqual(remaining,{count:1,min:3.5,max:3.5,mean:3.5});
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
 assert.equal(h.owner.photoVerticalShift,Math.fround(-12.12));
 assert.equal(h.projection().photoSource,0);
 assert.ok(Math.abs(h.projection().viewMatrix[14]+12.12)<1e-5);
 assert.equal(h.owner.getProjection(false).viewMatrix[14],0);
 const draws=()=>h.trace.filter(x=>x[0]==='drawArrays').length;
 h.owner.setPinnedPoint(rows[1]);h.owner.setHighlight(3);
 const n=draws();h.callback.render(h.gl,I,I);assert.equal(draws()-n,1);
 h.owner.setHighlight(2);h.callback.render(h.gl,I,I);assert.equal(draws()-n,3);
 restore();restore();
 assert.equal(h.owner.photoVerticalShift,0);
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

test('automatic photo correction follows all sources through crop and reference changes',async()=>{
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
 assert.equal(h.owner.photoVerticalShift,-12.12);
 const positions=n=>h.trace.filter(e=>e[0]==='bufferData'&&e[2].length===n*3).at(-1)[2];
 assert.ok(Math.abs(positions(10)[2]+16.12)<1e-5);
 assert.ok(Math.abs(positions(10)[5]+15.62)<1e-5);
 h.owner.updatePoints(rows.slice(0,2));
 h.callback.onReference(null,{lng:1,lat:2,alt:0});
 assert.ok(Math.abs(positions(2)[2]+13.12)<1e-5);
 assert.ok(Math.abs(positions(2)[5]+12.62)<1e-5);
 h.owner.setHighlight(0);
 assert.ok(Math.abs(positions(1)[2]+13.12)<1e-5);
 h.owner.setPhotoOffset(undefined);
 assert.equal(h.owner.photoVerticalShift,0);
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
 state.heightRange=[-1,2.5];owner.update();
 assert.match(layer.definitionExpression,/ObjectID IN.*relativeHeight >= -1.*relativeHeight <= 2.5/);
 state.heightRange=[null,0];state.groundHeight=1.5;owner.update();
 assert.match(layer.definitionExpression,/relativeHeight < 1.5.*relativeHeight <= 0/);
 state.heightRange=undefined;state.groundHeight=undefined;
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
 const w=new W(),rows=[12,0,12].map((alt,i)=>({rawLon:0,rawLat:0,alt,sourceCluster:i+1}));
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
 const snapshots=[],result={};
 w._pointCloudAcquisition={result};
 w.state.cloudGpu=true;
 w.gpuSession={view,resident:{result},preparationMs:0,node:{
   setPhotoIndices:indices=>{snapshots.push(indices);return true},setSource(){}}};
 w._pointCloudMapLayer={};
 w.focusPointCloudScene('photo');
 assert.deepEqual([...projection.focus],[rows[1]]);
 assert.equal(w.state.pointCloudSceneFocus.pending,false);
 matrix[13]=0;
 w.focusPointCloudScene('photo');
 assert.deepEqual([...projection.focus],[rows[0],rows[2]]);
 w.clearPointCloudSceneFocus();
 assert.deepEqual(snapshots,[[1],[0,2],undefined]);
 assert.equal(projection.focus,undefined);
 assert.equal(w.state.pointCloudSceneFocus,undefined);
});

test('coverage feedback reports unchanged street counts, actual area gains and ignores stale results',async()=>{
 const body=runtimeMethods('working',['coverageRequest','coverageFeedback','changeCoverage']);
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
 assert.deepEqual(messages[1],['cloudCoverageResult',{total:'8021',delta:'+1512',sources:'2'}]);
 const pending=w.changeCoverage('street');
 w.state.imageId='another';await pending;
 assert.equal(messages.length,2);
});

const styling={};
new Function('exports',compile(fs.readFileSync(root+'/src/features/point-cloud/pointCloudMapPolicy.ts','utf8')))(styling);
test('photo and scene use the same source palette and distance stops',()=>{
 const methods=runtimeMethods('working',['photoColor']);
 const W=new Function('cloudRoles','distanceColor','distanceMeters',compile('return class W{'+methods+'}'))(styling.cloudRoles,styling.distanceColor,()=>20);
 const w=new W(),roles=Object.keys(styling.cloudRoles);
 w._pointCloudAcquisition={result:{computedImageLocation:{lat:1,lon:1},reconstructions:roles.map(relation=>({relation}))}};
 w.state={pointCloudColorMode:'source'};
 const rgb=hex=>[1,3,5].map(k=>parseInt(hex.slice(k,k+2),16));
 const style=styling.styledCloudRenderer('source',[],3);
 assert.equal(style.field,'cloudRole');
 style.uniqueValueInfos.forEach(({value,symbol},sourceCluster)=>{
  assert.equal(value,roles[sourceCluster]);
  assert.deepEqual(w.photoColor()({sourceCluster}),rgb(symbol.symbolLayers[0].material.color));
  assert.equal(symbol.symbolLayers[0].size,6);
 });
 w.state.pointCloudColorMode='distance';
 const distance=styling.styledCloudRenderer('distance',[],1);
 for(const stop of distance.visualVariables[0].stops)assert.deepEqual(styling.distanceColor(stop.value),rgb(stop.color));
 assert.deepEqual(w.photoColor()({}),rgb('#419aff'));
 w.state.pointCloudColorMode='mono';
 assert.deepEqual(w.photoColor()({}),rgb(styling.styledCloudRenderer('mono',[],1).symbol.symbolLayers[0].material.color));
});
test('visibility and temporary comparison suppress photo draws without losing the projection',()=>{
 const h=setup('working'),I=Float32Array.from({length:16},(_,i)=>+(i%5===0));
 h.w.addViewerPointCloudRenderer({points},'image');
 const draws=()=>h.trace.filter(e=>e[0]==='drawArrays').length;
 for(const patch of [{target:'scene'},{comparing:true},{target:'photo',size:3}]){
  h.w.state.cloudDisplay={...styling.CLOUD_DEFAULT,...patch};
  h.callback.render(h.gl,I,I);
  assert(h.projection());
  assert.equal(draws(),patch.target==='photo'?1:0);
 }
 assert.ok(h.trace.some(e=>e[0]==='uniform1f'&&e[2]===5.25));
});
test('cloud display changes do not edit points and temporary hiding restores the earlier target',()=>{
 const methods=runtimeMethods('working',['applyCloudAppearance','changeCloudDisplay']);
 let finish; const layer={};
 const W=new Function('styledCloudRenderer','setTimeout','clearTimeout',compile('return class W{'+methods+'}'))(styling.styledCloudRenderer,(fn,ms)=>{assert.equal(ms,3000);finish=fn;return 1},()=>{});
 const w=new W();let colors=0;
 Object.assign(w,{_pointCloudMapLayer:{layer,clearHover(){}},_pointCloudViewerRenderer:{updateColors:()=>colors++},
 state:{cloudDisplay:styling.CLOUD_DEFAULT,pointCloudColorMode:'rgb'},redrawPhoto(){},setState(update,cb){this.state={...this.state,...update(this.state)};cb()}});
 w.changeCloudDisplay({target:'scene',opacity:65});
 w.changeCloudDisplay({comparing:true});assert.equal(layer.visible,false);
 finish();assert.equal(layer.visible,true);assert.equal(layer.opacity,.65);
 assert.equal(w.state.cloudDisplay.target,'scene');assert.equal(colors,0);
 w.changeCloudDisplay({size:2},'mono');assert.equal(layer.renderer.symbol.symbolLayers[0].size,4);assert.equal(colors,1);
 w.changeCloudDisplay({target:'photo'});assert.equal(layer.visible,false);
});

test('translucent photo draw restores the host blend settings and leaves the original position buffer intact',()=>{
 const h=setup('working'),I=Float32Array.from({length:16},(_,i)=>+(i%5===0));
 h.w.addViewerPointCloudRenderer({points},'image');
 const gl=h.gl,events=[];
 Object.assign(gl,{BLEND:20,BLEND_COLOR:21,BLEND_SRC_RGB:22,BLEND_DST_RGB:23,BLEND_SRC_ALPHA:24,BLEND_DST_ALPHA:25,
   CONSTANT_ALPHA:26,ONE_MINUS_CONSTANT_ALPHA:27,ZERO:0,ONE:1,
   getParameter:k=>k===21?[.1,.2,.3,.4]:k,isEnabled:()=>false,
   blendColor:(...args)=>events.push(args),blendFuncSeparate:(...args)=>events.push(args)});
 const start=h.trace.length;
 h.w.state.cloudDisplay={...styling.CLOUD_DEFAULT,opacity:65};
 h.callback.render(gl,I,I);
 assert.deepEqual(events,[[0,0,0,.65],[26,27,0,1],[22,23,24,25],[.1,.2,.3,.4]]);
 assert.ok(h.trace.slice(start).some(e=>e[0]==='disable'&&e[1]===gl.BLEND));
 assert.ok(!h.trace.slice(start).some(e=>e[0]==='bufferData'));
});

test('frame cloud fits the current extent with padding and ignores a stale result',async()=>{
 const methods=runtimeMethods('working',['frameRequest','frameCloud','resumeCloudGpu']);
 const W=new Function(compile('return class W{'+methods+'}'));
 const w=new (W())(),moves=[];
 const view={type:'3d',goTo:async arg=>moves.push(arg)};
 const layer={visible:true,queryExtent:async()=>({count:10,extent:{width:20,expand:n=>n}})};
 Object.assign(w,{state:{jimuMapView:{view}},_pointCloudAcquisition:{result:{}},_pointCloudMapLayer:{view,layer}});
 await w.frameCloud();assert.deepEqual(moves,[1.25]);
 const stale=w.frameCloud();w._pointCloudAcquisition.result={};await stale;
 assert.deepEqual(moves,[1.25]);
});

test('photo preview recolors only masked points and leaves projection exclusions active',()=>{
 const h=setup('working'),rows=points.map((p,i)=>({...p,sourceCluster:i%2,alt:0}));
 const I=Float32Array.from({length:16},(_,i)=>+(i%5===0));
 h.w.addViewerPointCloudRenderer({points:rows},'image');
 h.callback.render(h.gl,I,I);
 const rgba=()=>h.trace.filter(e=>e[0]==='bufferData'&&e[2].length===40).at(-1)[2];
 h.owner.setPhotoFocus({has:p=>p!==rows[0] && p!==rows[1]});
 h.owner.togglePhotoSource(1);
 assert.equal(rgba()[3],0);
 assert(h.owner.previewHidden(true));
 assert.deepEqual(rgba().slice(0,4),[255,51,153,255]);
 assert.equal(rgba()[7],0);
 assert(!h.projection().focus.has(rows[0]));
 h.owner.previewHidden(false);
 assert.equal(rgba()[3],0);
 h.owner.previewHidden(true);
 h.owner.setPhotoFocus(undefined);
 assert.equal(rgba()[3],255);
 assert(!h.owner.previewHidden(true));
});

test('photo exclusions preserve altitude colors, ignore hidden markers and reset on replacement',()=>{
 const h=setup('working'),rows=points.map((p,i)=>({...p,sourceCluster:i%2,alt:0}));
 const I=Float32Array.from({length:16},(_,i)=>+(i%5===0));
 h.w.state.pointCloudColorMode='elevation';
 h.w.addViewerPointCloudRenderer({points:rows},'image');
 h.callback.render(h.gl,I,I);
 h.owner.setPhotoOffset({source:0,shift:-12});
 h.owner.setPinnedPoint(rows[1]);h.owner.setHighlight(3);
 assert.equal(h.owner.togglePhotoSource(1),true);
 assert.ok(h.projection().excluded.has(1));
 const rgba=()=>h.trace.filter(e=>e[0]==='bufferData'&&e[2].length===40).at(-1)[2];
 assert.deepEqual(rgba().slice(0,8),[0,255,255,255,0,255,255,0]);
 const n=h.trace.length;
 h.callback.render(h.gl,I,I);
 assert.equal(h.trace.slice(n).filter(e=>e[0]==='drawArrays').length,1);
 assert.equal(h.owner.togglePhotoSource(1),false);
 assert.equal(rgba()[7],255);
 h.owner.togglePhotoSource(1);
 h.owner.prepareReplacement(()=>{});
 assert.equal(h.projection().excluded,undefined);
 assert.equal(h.projection().offset,undefined);
});

test('inspect one aligned photo point, respecting masks, ground and scene ID confirmations',()=>{
 const api={};
 new Function('exports',compile(fs.readFileSync(root+'/src/features/point-cloud/lassoProjection.ts','utf8')))(api);
 const W=new Function('selectLassoIndices','geodeticToEnu','POINT_CLOUD_CONFIG',compile('return class W{'+runtimeMethods('working',['inspectPhotoPoint'])+'}'))(api.selectLassoIndices,(x,y,z)=>[x,y,z],{GROUND_MODE_HEIGHT_M:1.5});
 const w=new W(),rows=[12,12,12,12.1,13].map((alt,i)=>({alt,rawLon:i===2?.08:0,rawLat:0,sourceCluster:i}));
 const I=Float32Array.from({length:16},(_,i)=>+(i%5===0)),v=I.slice();
 v[6]=1;v[5]=0;v[9]=1;v[10]=0;
 const projection={reference:{lng:0,lat:0,alt:0},offset:{source:0,shift:-12},viewMatrix:v,projectionMatrix:I,excluded:new Set([0]),focus:new Set(rows.slice(2))};
 const picks=[],ids=[],miss=[];
 Object.assign(w,{state:{imageId:'a',pointCloudVisible:true,cloudDisplay:{target:'both'}},_pointCloudAcquisition:{result:{imageId:'a'}},
 _filteredPointCloudPoints:rows,_pointCloudViewerRenderer:{ready:true,getProjection:()=>projection,setPinnedPoint:p=>picks.push(p)},
 _pointCloudMapLayer:{confirmedIndex:i=>i===2},pointCloudObjectIds:()=>[77],highlightPointCloudMapSelection:id=>ids.push(id),
 _groundMode:true,_baseAlt:11,_nudgeZ:0,redrawPhoto(){},describeCloudPoint:p=>assert.equal(p,picks.at(-1)),_t:s=>s,showToast:t=>miss.push(t)});
 const tap=(x,y)=>w.inspectPhotoPoint(x,y,100,100,10);
 tap(50,50);tap(50,45);tap(50,0);
 projection.focus=undefined;tap(50,50);
 w.state.cloudDisplay.target='scene';tap(50,50);
 assert.deepEqual(picks,[rows[2],rows[3],rows[1]]);
 assert.deepEqual(ids,[77,null,null]);
 assert.deepEqual(miss,['cloudPickMiss']);
});

test('height range uses scene precision, masks pins, respects calibration and clears without rebuilding geometry',()=>{
 const h=setup('working'),I=Float32Array.from({length:16},(_,i)=>+(i%5===0));
 h.w.state.cloudDisplay={...styling.CLOUD_DEFAULT,heightRange:[0,1]};
 const rows=points.map((p,i)=>({...p,alt:i===3?1.004:p.alt}));
 h.w.addViewerPointCloudRenderer({points:rows},'image');h.callback.render(h.gl,I,I);
 const alpha=()=>h.trace.filter(e=>e[0]==='bufferData'&&e[2].length===40).at(-1)[2].filter((_,i)=>i%4===3);
 assert.deepEqual(alpha(),[0,0,255,255,0,0,0,0,0,0]);
 h.owner.setPinnedPoint(rows[1]);h.owner.setHighlight(4);
 const n=h.trace.length;h.callback.render(h.gl,I,I);
 assert.equal(h.trace.slice(n).filter(e=>e[0]==='drawArrays').length,1);
 h.owner.setPhotoOffset({source:0,shift:-12});
 assert.equal(h.projection().heightMask(1.004),false);
 assert.equal(h.projection().heightMask(1.01),true);
 h.w._nudgeZ=1;h.w.state.cloudDisplay.heightRange=[null,0];h.owner.updateColors();
 assert.deepEqual(alpha(),[255,0,0,0,0,0,0,0,0,0]);
 const count=h.calls.length;
 h.w.state.cloudDisplay=styling.CLOUD_DEFAULT;h.owner.updateColors();
 assert.equal(h.calls.length,count);assert.ok(alpha().every(a=>a===255));
 assert.equal(h.projection().heightMask,undefined);
});

test('257419 points cannot dilute selected capture evidence below the 20 sample gate',()=>{
 const owner=new PointCloudViewerRenderer({toEnu:(x,y,z)=>[x,y,z-2],readAppearance:()=>({baseAltitude:10.83,nudgeZ:0,groundMode:false})});
 const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 const selected=Array(855).fill({sourceCluster:0,rawLat:0,rawLon:0,alt:10.83});
 const full=selected.concat(Array(257419-855).fill({...selected[0],sourceCluster:1}));
 owner.active=true;
 owner.renderer={_gl:{},_currentReference:{lat:0,lng:0,alt:2},_lastViewMatrix:I,_lastProjMatrix:I,_points:full};
 assert.equal(owner.inspectProjection(0).sources[0].sampled,7);
 const check=owner.inspectProjection(0,[],undefined,selected);
 assert.equal(check.sources[0].sampled,855);
 assert.equal(check.sources[0].aboveEye05,8.83);
 assert.equal(owner.renderer._points,full);
});

test('max coverage and restore reuse area data and roll back failed expansion',async()=>{
 const body=runtimeMethods('working',['coverageRequest','coverageBusy','coverageFeedback','toggleMaxCoverage']);
 const W=new Function(compile('return class W{'+body+'}'))(),w=new W(),calls=[];
 const cloud=scope=>({scope,imageId:'a',reconstructions:[]});
 Object.assign(w,{state:{imageId:'a',pointCloudLength:40,pointCloudWidth:20},_pointCloudAcquisition:{result:cloud('street')},
   _filteredPointCloudPoints:[],_presentation:{number:String},_t:k=>k,showToast(){},
   setState(p,cb){Object.assign(this.state,p);cb?.()},
   _pointCloudCrop:{changeLength:n=>calls.push(n)},
   loadPointCloudLayer:async(_,force,scope)=>{calls.push(scope);w._pointCloudAcquisition.result=cloud(scope)}});
 const limits=()=>[w.state.pointCloudLength,w.state.pointCloudWidth];
 await w.toggleMaxCoverage();assert.deepEqual(limits(),[0,0]);
 await w.toggleMaxCoverage();assert.deepEqual(limits(),[40,20]);assert.deepEqual(calls,['area','street']);
 w.loadPointCloudLayer=async()=>{};await w.toggleMaxCoverage();assert.deepEqual(limits(),[40,20]);assert.equal(w.state.coverageRestore,undefined);
 w._pointCloudAcquisition.result=cloud('area');await w.toggleMaxCoverage();await w.toggleMaxCoverage();
 assert.deepEqual(limits(),[40,20]);assert.deepEqual(calls,['area','street',0,40]);
 const original={mode:'radius',radius:65,guides:false};
 w.state.cloudArea=original;
 await w.toggleMaxCoverage();
 assert.equal(w.state.cloudArea.mode,'all');
 assert.deepEqual(limits(),[40,20]);
 await w.toggleMaxCoverage();
 assert.deepEqual(w.state.cloudArea,original);
 assert.deepEqual(calls,['area','street',0,40,40,40]);
 w._pointCloudAcquisition.result=cloud('street');
 await w.toggleMaxCoverage();
 assert.deepEqual(w.state.cloudArea,original);
 assert.equal(w.state.coverageRestore,undefined);
 w._pointCloudAcquisition.result=cloud('area')
 w.state.pointCloudCatalog={entries:[{status:'failed'}]}
 const retries=[]
 w.loadPointCloudLayer=async(_,force,scope)=>{retries.push([force,scope])}
 await w.toggleMaxCoverage()
 assert.deepEqual(w.state.cloudArea,original)
 assert.equal(w.state.coverageRestore,undefined)
 w.loadPointCloudLayer=async(_,force,scope)=>{retries.push([force,scope]);w._pointCloudAcquisition.result=cloud(scope)}
 await w.toggleMaxCoverage()
 assert.equal(w.state.cloudArea.mode,'all')
 await w.toggleMaxCoverage()
 assert.deepEqual(w.state.cloudArea,original)
 assert.deepEqual(retries,[[true,'area'],[true,'area']])
});

test('motion probe reads browser intervals and settles without changing camera, layer or source',()=>{
 let next,visibility;
 const doc={addEventListener:(_,fn)=>visibility=fn,removeEventListener:()=>visibility=null};
 const W=new Function('document','requestAnimationFrame','cancelAnimationFrame',compile('return class W{'+runtimeMethods('working',['sampleCloudMotion'])+'}'))(doc,fn=>{next=fn;return 1},()=>next=null);
 const w=new W(),layer={visible:true,definitionExpression:'MOD(originalIndex, 10)=0'},view={type:'3d',stationary:false,camera:Object.freeze({tilt:68,heading:15})};
 const state={jimuMapView:{view},pointCloudAdaptive:true,cloudDisplay:{target:'both'}};
 Object.assign(w,{state,_pointCloudMapLayer:{view,layer},cloudTiming:{points:257419,geometryMs:35,queueMs:490},_t:k=>k});
 let result;
 w.sampleCloudMotion(v=>result=JSON.parse(v));
 for(let i=1;i<=401;i++)next(20*i);
 assert.equal(layer.definitionExpression,'MOD(originalIndex, 10)=0');
 view.stationary=true;next(8040);layer.definitionExpression='1=1';next(8460);next(12020);
 assert.equal(result.scene.filterChanges,1);assert.equal(result.scene.suspendedFrames,null);
 assert.equal(result.p95Ms,20);assert.equal(result.recoveryMs,420);
 assert.equal(result.samplingObserved,true);assert.equal(result.points,257419);
 assert.equal(next,null);assert.equal(visibility,null);
 const lv={layer,visible:true,updating:true,suspended:false,maximumNumberOfFeaturesExceeded:false};
 view.allLayerViews=[lv];view.stationary=false;view.updating=true;state.pointCloudAdaptive=false;
 w.sampleCloudMotion(v=>result=JSON.parse(v));
 for(let i=1;i<=15;i++)next(i*20);
 layer.visible=false;lv.suspended=true;lv.maximumNumberOfFeaturesExceeded=true;next(320);
 layer.visible=true;lv.suspended=false;view.stationary=true;next(340);next(12020);
 assert.equal(result.scene.hiddenFrames,1);assert.equal(result.scene.suspendedFrames,1);
 assert.equal(result.scene.featureLimitObserved,true);assert.equal(result.scene.filterChanges,0);
 assert.equal(result.recoveryPending,'cloudUpdating');assert.equal(result.recoveryMs,null);
 const cancel=w.sampleCloudMotion(()=>assert.fail());cancel();assert.equal(next,null);
 w.sampleCloudMotion(v=>result=v);w.state={...state,imageId:'changed'};next(1);
 assert.equal(result,'cloudRepeatBench');assert.equal(visibility,null);
});

const gpuTrial={exports:{}};
new Function('module','exports',compile(fs.readFileSync(root+'/src/features/point-cloud/CloudGpuTrial.ts','utf8')))(gpuTrial,gpuTrial.exports);
test('GPU trial preserves corrected lon/lat, offset and centimetre separation on a globe',()=>{
 const {trialBuffers,localView}=gpuTrial.exports;
 const point=Object.freeze({geometry:Object.freeze({longitude:-95.3,latitude:29.7,z:2}),attributes:{colorCode:'#12abff'}});
 const data=trialBuffers([point,point],2,.5,(src,dest)=>{
   assert.deepEqual([...src],[-95.3,29.7,2.5,-95.3,29.7,2.5]);
   dest.set([6000000,20,30,6000000.01,20,30]);return dest;
 });
 assert.deepEqual([...data.colors],[18,171,255,18,171,255]);
 assert.ok(Math.abs(data.positions[3]-.01)<1e-6);
 const view=localView([1,0,0,0,0,1,0,0,0,0,1,0,-6000000.25,-20,-30,1],data.origin);
 assert.equal(view[12],-.25);
 assert.throws(()=>trialBuffers([point],1,.5,()=>null));
 assert.throws(()=>trialBuffers([point],2,.5,()=>true));
});

test('persistent GPU survives benchmark completion and hidden cancellation, releases on fallback',async()=>{
 let next,ready,destroyed=0,result,visible=true,draws=4,profiles=0,stops=0;
 const W=new Function('document','requestAnimationFrame','cancelAnimationFrame','loadArcGISJSAPIModules','trialBuffers','startTrial',
   compile('return class W{'+runtimeMethods('working',['sampleCloudMotion','startGpu','stopGpu','gpuExpressionSupported','gpuSupported','changeCloudGpu'])+'}'))(
   {addEventListener(){},removeEventListener(){}},fn=>{next=fn;return 1},()=>next=null,async()=>[{}, {}, {}],()=>({}),
   (_,view,data,size,fn)=>{ready=fn;return {destroy(){destroyed++},draws:()=>draws,setVisible:v=>visible=v,
     beginProfile(){profiles++;return {stop(){stops++},report:()=>({stops})}}}});
 const layer={visible:true,opacity:1,elevationInfo:{mode:'relative-to-ground',offset:.5}},view={type:'3d',map:{ground:{layers:Object.assign([],{on:()=>undefined})}}};
 const w=Object.assign(new W(),{state:{jimuMapView:{view},cloudDisplay:{target:'both',size:1,opacity:100},pointCloudColorMode:'rgb'},
   _pointCloudMapLayer:{view,layer,trialPoints:()=>[]},cloudTiming:{points:1},_t:k=>k,
   applyCloudAppearance:()=>layer.visible=true,setState(p,cb){Object.assign(this.state,p);cb?.()},showToast:v=>result=v});
 w.changeCloudGpu(true);await Promise.resolve();assert.equal(layer.visible,true);ready();assert.equal(layer.visible,false);
 const cancel=w.sampleCloudMotion(v=>result=v,true);assert.equal(visible,false);cancel();assert.equal(visible,true);
 w.sampleCloudMotion(v=>result=v);draws+=15;
 for(let i=1;i<=20;i++)next(i*20);
 view.stationary=true;next(12020);
 assert.equal(JSON.parse(result).renderer,'gpu');assert.equal(JSON.parse(result).gpuDraws,15);
 assert.equal(profiles,1);assert.equal(JSON.parse(result).gpuProfile.stops,1);
 assert.equal(layer.visible,false);assert.equal(destroyed,0);
 w.changeCloudGpu(false);assert.equal(layer.visible,true);assert.equal(destroyed,1);
 const restore=w.sampleCloudMotion(v=>result=v,true);assert.equal(layer.visible,false);restore();assert.equal(layer.visible,true);
 w.changeCloudGpu(true);w.changeCloudGpu(false);await Promise.resolve();assert.equal(w.gpuSession,undefined);
 view.map.ground.layers.push({});
 w.changeCloudGpu(true);assert.equal(result,'cloudGpuUnavailable');assert.equal(layer.visible,true);
});

test('GPU crop forwards the prepared geometry without a layer edit',()=>{
 const features=[{geometry:{longitude:-95,latitude:29,z:0.75}}];
 const W=new Function('preparePointCloudMapGeometry','pointCloudCorridorBasis',
  compile('return class W{'+runtimeMethods('working',['renderPointCloudMapLayer'])+'}'))(()=>({features,colors:[]}),()=>({}));
 const view={type:'3d',map:{}};
 let cleared=0,submitted;
 const w=Object.assign(new W(),{state:{jimuMapView:{view},cloudGpu:true,pointCloudLength:40},
   _pointCloudAcquisition:{result:{}},ensurePointCloudMapLayerOwner:()=>({clear:()=>cleared++,summarize(){},beginUpdate:()=>assert.fail()}),
   getStreetBearing:()=>0,gpuSupported:()=>true,startGpu:(v,f,z)=>submitted=[v,f,z],drawConcentricRings(){},cloudSummary(){}});
 w.renderPointCloudMapLayer();
 assert.equal(cleared,1);assert.equal(submitted[1],features);assert.equal(submitted[2],.5);assert.equal(w.cloudTiming.bypassed,true);
});

test('RenderNode trial uploads once, draws each frame and disposes buffers',async()=>{
 let render,ready=0,uploads=0,deleted=0,draws=0,bytes,submitted;
 const node={createSubclass:spec=>{render=spec.render;return class {destroy(){} requestRender(){}}}};
 const gl=new Proxy({
   isContextLost:()=>false,getShaderParameter:()=>true,getProgramParameter:()=>true,
   bufferData:(_,data)=>{uploads++;bytes=data.byteLength},getBufferParameter:()=>bytes,
   drawArrays:(_,start,count)=>{submitted=count;draws++},deleteBuffer:()=>deleted++
 },{get:(obj,k)=>obj[k]??(()=>({}))});
 const ctx={gl,bindRenderTarget:()=>1,resetWebGLState(){},camera:{eye:[0,0,10],center:[0,0,0],viewMatrix:Array(16).fill(0),projectionMatrix:Array(16).fill(0),pixelRatio:1}};
 const trial=gpuTrial.exports.startTrial(node,{stationary:false},{
   origin:new Float64Array(3),positions:new Float32Array(18000),colors:new Uint8Array(18000),metrics:new Float32Array(18000)
 },1,()=>ready++,()=>assert.fail());
 assert.equal(render.call(ctx),1);render.call(ctx);await Promise.resolve();
 assert.deepEqual([uploads,draws,ready],[3,2,1]);
 assert.equal(trial.clipStats().stagingBytesReleased,90000);
 assert.equal(submitted,6000);
 trial.setAdaptive(true);render.call(ctx);
 assert.equal(submitted,3000);assert.equal(trial.reducedDraws(),1);
 trial.setAdaptive(false);render.call(ctx);
 assert.equal(submitted,6000);assert.equal(uploads,3);
 for(const color of ['elevation','distance','source','mono','rgb']){
   trial.setAppearance(color,50);render.call(ctx);
   trial.setAppearance(color,100);render.call(ctx);
 }
 assert.equal(uploads,3);
 assert.equal(ready,1);
 trial.destroy();trial.destroy();assert.equal(deleted,3);
});

test('Auto starts directly on GPU, honours manual layer choice and avoids retries on GPU startup failure',async()=>{
 const features=[{geometry:{longitude:-95,latitude:29,z:.75}}];
 let loads=0,edits=0;
 const W=new Function('preparePointCloudMapGeometry','pointCloudCorridorBasis','styledCloudRenderer','loadArcGISJSAPIModules','console',
   compile('return class W{'+runtimeMethods('working',['renderPointCloudMapLayer','selectCloudRenderer','changeCloudGpu','startGpu','stopGpu','gpuExpressionSupported','gpuSupported'])+'}'))(
   ()=>({features,colors:[]}),()=>({}),()=>({}),async()=>{loads++;throw Error('Unavailable')},{warn(){}});
 const view={type:'3d',map:{ground:{layers:Object.assign([],{on:()=>({remove(){}})})}}};
 const owner={view,beginUpdate:()=>1,update:({features:f})=>{assert.equal(f,features);edits++},clear(){},summarize(){}};
 const w=Object.assign(new W(),{state:{jimuMapView:{view},cloudAuto:true,pointCloudAdaptive:true,cloudDisplay:{opacity:100,size:1},pointCloudVisible:true,pointCloudColorMode:'rgb'},
   _pointCloudAcquisition:{result:{}},_pointCloudMapLayer:owner,ensurePointCloudMapLayerOwner:()=>owner,
   getStreetBearing:()=>0,drawConcentricRings(){},setState(p,cb){Object.assign(this.state,p);cb?.()},showToast(){},_t:k=>k});
 view.map.ground.layers.push({});
 w.renderPointCloudMapLayer();assert.equal(edits,1);assert.equal(loads,0);
 view.map.ground.layers.pop();
 w.selectCloudRenderer('layer');w.renderPointCloudMapLayer();assert.equal(edits,2);assert.equal(loads,0);
 w.state.cloudAuto=true;
 w.renderPointCloudMapLayer();assert.equal(edits,2);assert.equal(loads,1);assert.equal(w.cloudTiming.bypassed,true);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(edits,3);assert.equal(w.gpuSession,undefined);assert.equal(w.state.cloudAuto,true);
 w.renderPointCloudMapLayer();assert.equal(loads,1);assert.equal(edits,4);
 w._pointCloudAcquisition.result={};
 w.renderPointCloudMapLayer();assert.equal(loads,2);
 await new Promise(resolve=>setImmediate(resolve));
});

test('adaptive GPU preserves position/color pairs and nested samples across the whole cloud',()=>{
 const {trialBuffers}=gpuTrial.exports;
 const points=Array.from({length:35},(_,i)=>({geometry:{longitude:i,latitude:0,z:0},attributes:{colorCode:'#'+i.toString(16).padStart(6,'0')}}));
 const {positions,colors}=trialBuffers(points,35,.5,(src,dest)=>{dest.set(src);return dest});
 for(const stride of [8,4,2,1]){
   const sample=Array.from({length:Math.ceil(35/stride)},(_,i)=>{
     assert.equal(colors[i*3+2],positions[i*3]);return positions[i*3];
   });
   assert.deepEqual(sample.sort((a,b)=>a-b),sample.map((_,i)=>i*stride));
 }
});

test('adaptive GPU follows motion speed and restores the entire Houston cloud in stages',()=>{
 const {gpuDensity}=gpuTrial.exports;
 const density=gpuDensity(257419);
 const small=gpuDensity(257419,4999);
 assert.equal(small({},true,10),257419);
 const camera=x=>({eye:[x,0,100],center:[x,0,0],viewMatrix:Array(16).fill(0)});
 assert.equal(density(camera(0),false,10),257419);
 assert.equal(density(camera(0),true,50),128710);
 assert.equal(density(camera(2),true,100),64355);
 assert.equal(density(camera(12),true,150),32178);
 assert.equal(density(camera(12),false,240),64355);
 assert.equal(density(camera(12),false,320),128710);
 assert.equal(density(camera(12),false,400),257419);
 for (const [count,min] of [[4999,4999],[6509,3255],[40000,10000]]) {
   const next=gpuDensity(count);next(camera(0),true,10);assert.equal(next(camera(50),true,40),min);
 }
});

test('GPU hit IDs map both ways through arbitrary feature order and adaptive prefixes',()=>{
 const {trialBuffers,nearestSlot}=gpuTrial.exports;
 const order=[6,2,3,4,1,5,0,8,7];
 const points=order.map(pointIndex=>({geometry:{longitude:pointIndex,latitude:0,z:0},attributes:{pointIndex,colorCode:'#123456'}}));
 const result=trialBuffers(points,9,0,(src,dest)=>{dest.set(src);return dest});
 assert.deepEqual([...result.indices].slice(0,2),[6,7]);
 for(const index of order){
   const slot=result.slots[index];
   assert.equal(result.indices[slot],index);
   assert.equal(result.positions[3*slot]+result.origin[0],index);
 }
 const pixels=new Uint8Array([1,0,0,255,2,0,0,255,3,0,0,125]);
 assert.equal(nearestSlot(pixels,3,1.5,.5,2,9),1);
 assert.equal(nearestSlot(pixels,3,1.5,.5,2,1),0);
 assert.equal(nearestSlot(pixels,3,2.5,.5,.6,9),-1);
});

test('photo hover uses aligned positions and excludes masked or clipped points',()=>{
 const m=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
 const r={_hoverPositions:new Float32Array([0,0,.6,0,0,.2,0,0,-2,.5,.5,0]),_lastViewMatrix:m,_lastProjMatrix:m,
   _modelMatrix:m.slice(),_points:[0,1,2,3].map(sourceCluster=>({sourceCluster}))};
 const pick=(x,y)=>PointCloudViewerRenderer.prototype.photoHover.call({renderer:r,ready:true},x,y,100,100);
 assert.equal(pick(50,50),1);r._excluded=new Set([1]);assert.equal(pick(50,50),0);
 assert.equal(pick(75,25),3);assert.equal(pick(25,75),-1);
 r._modelMatrix[14]=.75;assert.equal(pick(50,50),-1);
});

test('GPU scene picks pin the photo point and discard stale hover requests',async()=>{
 const W=new Function(compile('return class W{'+runtimeMethods('working',['gpuPick','markGpuPoint'])+'}'))();
 const marks=[],pins=[],tips=[],view={},points=[{alt:10},{alt:22}];
 const w=Object.assign(new W(),{state:{cloudDisplay:{target:'both'},pointCloudVisible:true,jimuMapView:{view}},
   gpuSession:{view,node:{pick:async()=>1,mark:(...a)=>marks.push(a)}},_filteredPointCloudPoints:points,
   _pointCloudViewerRenderer:{setHighlight:i=>pins.push(i),setPinnedPoint:p=>pins.push(p)},
   redrawPhoto(){},describeCloudPoint:p=>tips.push(p)});
 await w.gpuPick(3,3,5,()=>true,false);await w.gpuPick(3,3,12,()=>true,true);
 assert.deepEqual(marks,[[1],[1,true]]);assert.deepEqual(pins,[1,points[1]]);assert.equal(tips[0],points[1]);
 const work=w.gpuPick(3,3,5,()=>true,false);w._filteredPointCloudPoints=[];
 assert.equal(await work,false);assert.equal(marks.length,2);
});

test('inspection card persists, replaces picks, copies scene coordinates and clears both pins',()=>{
 const body=ts.transpileModule('return class W{'+runtimeMethods('working',['describeCloudPoint','dismissCloudPoint','renderCloudPointCard'])+'}',
   {fileName:'card.tsx',compilerOptions:{jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2020}}).outputText;
 const W=new Function('React','PointDetailsCard','distanceMeters',body)(
 {createElement:(_,props)=>props},()=>{},()=>34);
 const calls=[],view={type:'3d',scale:900,camera:{heading:20,tilt:50},goTo:async o=>calls.push(o)};
 const w=Object.assign(new W(),{state:{imageId:'a',pointCloudVisible:true,jimuMapView:{view}},setState(p){Object.assign(this.state,p)},
  _pointCloudAcquisition:{result:{imageId:'a',computedImageLocation:{},reconstructions:[{key:'one'},{key:'two'}]}},
  _pointCloudViewerRenderer:{setPinnedPoint:p=>calls.push(p)},gpuSession:{node:{mark:(...p)=>calls.push(p)}},
  _presentation:{number:String},_owned:s=>s,cloudSourceLabel:()=>'Nearby',_cameraLat:0,_nudgeX:111.32,_nudgeY:222.64,_nudgeZ:.5,_baseAlt:10,
  copyImageCoordinates:(...p)=>calls.push(p),highlightPointCloudMapSelection:p=>calls.push(p),redrawPhoto(){},isolateLoadedCluster:k=>calls.push(k)});
 const point={lat:20,lon:30,alt:12,sourceCluster:1};
 w.describeCloudPoint(point);let card=w.renderCloudPointCard();
 assert.equal(card.height,'2.5');assert.equal(card.source,'#2 · Nearby');card.copy();card.locate();
 assert.deepEqual(calls[0],[20.002,30.001]);assert.deepEqual(calls[1].target,[30.001,20.002]);
 w.state.cloudDisplay={enhancedMode:1}
 Object.assign(point,{r:30,g:60,b:30})
 w._pointCloudAcquisition.result.points=[point]
 w._filteredPointCloudPoints=[]
 w.semanticController={cached:rows=>rows.length?{classIds:[2],hag:[6.5],objectIds:[1],
   objectCatalog:[0,0,2,3,3,7,3,0,38,180,0,0],treeScores:[72]}:undefined}
 const details=Object.fromEntries(w.renderCloudPointCard().details)
 assert.equal(details['Point class'],'Buildings')
 assert.equal(details.Object,'Probable Tree')
 assert.equal(details['Crown score'],'72/100')
 assert.equal(details['Original RGB'],'30, 60, 30')
 assert.equal(details['Local height'],'6.5')
 w.describeCloudPoint({...point,alt:15});card=w.renderCloudPointCard()
 assert.equal(Object.fromEntries(card.details).Object,undefined);assert.equal(card.height,'5.5');
 card.isolate();assert.deepEqual(calls.slice(2),[[-1,true],null,null,'two']);assert.equal(w.renderCloudPointCard(),null);
 w.state.pointCloudLoading=true;w.describeCloudPoint(point);assert.equal(w.state.cloudInspection,undefined);
});

test('GPU metrics follow point identity and adaptive prefixes even with reordered SDK features',()=>{
 for(const count of [1,2,7,8,9,35,257419]){
   const roles=['capture','sequence','component','nearby'];
   const input=function*(){
     for(let i=count-1;i>=0;i--) yield {geometry:{longitude:i,latitude:0,z:i-2},
       attributes:{pointIndex:i,colorCode:'#00ff00',distanceFromCamera:i*2,cloudRole:roles[i%4]}};
   };
   const data=gpuTrial.exports.trialBuffers(input(),count,.5,(src,dest)=>{dest.set(src);return dest});
   for(let i=0;i<count;i++){
     const slot=data.slots[i], k=slot*3;
     assert.equal(data.indices[slot],i);
     assert.equal(data.metrics[slot*4],i-2);
     assert.equal(data.metrics[slot*4+1],i*2);
     assert.equal(data.metrics[slot*4+2],i%4);
     assert.equal(data.positions[k],i-(count-1));
   }
 }
});

test('Auto resumes only on a settled compatible layer and all display styles stay on GPU',()=>{
 const methods=runtimeMethods('working',['gpuExpressionSupported','gpuSupported','resumeCloudGpu','applyCloudAppearance']);
 const W=new Function('POINT_CLOUD_CONFIG',compile('return class W{'+methods+'}'))({GROUND_MODE_HEIGHT_M:1.5});
 const view={type:'3d',map:{ground:{layers:[]}}};
 const layer={visible:true,elevationInfo:{mode:'relative-to-ground'},definitionExpression:'1=1'};
 const owner={view,layer,clearHover(){}}, changes=[],styles=[];
 const state={jimuMapView:{view},cloudAuto:true,pointCloudVisible:true,cloudDisplay:{target:'both',size:1,opacity:100}};
 const w=Object.assign(new W(),{state,_pointCloudMapLayer:owner,cloudTiming:{points:10},
   changeCloudGpu:v=>changes.push(v),redrawPhoto(){}});
 for(const key of ['isLassoMode','isMeasureMode','isSightMode','isViewshedMode','pointCloudSceneFocus']){
   state[key]=true;assert.equal(w.gpuSupported(),false);w.resumeCloudGpu();state[key]=false;
 }
 state.pointCloudGroundMode=w._groundMode=true;
 assert.equal(w.gpuSupported(),true);
 layer.definitionExpression='relativeHeight < 1.5';
 w.resumeCloudGpu();assert.deepEqual(changes.splice(0),[true]);
 state.cloudDisplay.heightRange=[0,1];
 assert(w.gpuExpressionSupported('((relativeHeight < 1.5) AND relativeHeight >= 0) AND relativeHeight <= 1'));
 assert(!w.gpuExpressionSupported('relativeHeight < 3'));
 state.pointCloudGroundMode=w._groundMode=false;
 assert.equal(w.gpuSupported(),true);
 layer.definitionExpression='((1=1) AND relativeHeight >= 0) AND relativeHeight <= 1';
 w.resumeCloudGpu();assert.deepEqual(changes.splice(0),[true]);
 layer.definitionExpression='cloudSource = 4';w.resumeCloudGpu();
 layer.definitionExpression='1=1';delete state.cloudDisplay.heightRange;
 state.cloudAuto=false;w.resumeCloudGpu();state.cloudAuto=true;
 owner.updating=true;w.resumeCloudGpu();owner.updating=false;
 assert.deepEqual(changes,[]);
 w.resumeCloudGpu();assert.deepEqual(changes,[true]);
 w.gpuSession={preparationMs:0,node:{setSize(){},setVisible(){},setAppearance:(...args)=>styles.push(args)}};
 for(const mode of ['rgb','elevation','distance','source','mono','rgb']){
   state.pointCloudColorMode=mode;state.cloudDisplay.opacity=35;
   assert(w.gpuSupported());w.applyCloudAppearance(true,true);
   assert.deepEqual(styles.at(-1),[mode,35]);
   Object.assign(state,{dimLasso:true,isLassoMode:true,lassoSelectedObjectIds:[1]});
   w.applyCloudAppearance(false,false);
   assert.deepEqual(styles.at(-1),[mode,8.75]);
   assert.equal(state.cloudDisplay.opacity,35);
   state.pointCloudSceneFocus={mode:'selection'};
   w.applyCloudAppearance(false,false);
   assert.deepEqual(styles.at(-1),[mode,35]);
   Object.assign(state,{dimLasso:false,isLassoMode:false,pointCloudSceneFocus:undefined});
   assert.equal(layer.visible,false);assert.equal(layer.renderer,undefined);
 }
});

test('area commits reuse the resident upload and reject stale view, calibration and street axes',()=>{
 const methods=runtimeMethods('working',['renderPointCloudMapLayer','commitGpuArea','gpuExpressionSupported','gpuSupported']);
 const basis=b=>({sinB:b,cosB:1});
 const W=new Function('pointCloudCorridorBasis',compile('return class W{'+methods+'}'))(basis);
 const result={points:Array(257419)},view={type:'3d',map:{ground:{layers:[]}}};
 let builds=0,clears=0,commits=0;
 const owner={clear(){clears++},beginUpdate(){assert.fail('Unexpected FeatureLayer edit')}};
 const w=Object.assign(new W(),{_pointCloudAcquisition:{result},_cameraLon:1,_cameraLat:2,_baseAlt:3,
   _nudgeX:4,_nudgeY:5,_nudgeZ:6,getStreetBearing:()=>0,drawConcentricRings(){},
   state:{jimuMapView:{view},cloudAuto:true,cloudGpu:true,cloudDisplay:{},pointCloudLength:40,
     pointCloudWidth:20,cloudArea:{mode:'radius',radius:50,guides:true}},
   ensurePointCloudMapLayerOwner:()=>owner,startGpu(v,features){
     assert.equal(features.length,0);builds++;
     this.gpuSession={view:v,resident:{result,lon:1,lat:2,base:3,east:4,north:5,up:6,basis:basis(0)},
       node:{mark(){},setArea(){commits++}}};
   }});
 w.renderPointCloudMapLayer();
 for(const mode of ['radius','street','all','radius']){
   w.state.cloudArea.mode=mode;
   assert(w.commitGpuArea());
 }
 assert.deepEqual([builds,clears,commits],[1,1,4]);
 assert(w.gpuSession.cropChanged);
 w.state.cloudArea.mode='street';w.getStreetBearing=()=>90;assert(!w.commitGpuArea());
 w.getStreetBearing=()=>0;w._nudgeX=9;assert(!w.commitGpuArea());
 w._nudgeX=4;w.state.jimuMapView.view={...view};assert(!w.commitGpuArea());
 w.state.jimuMapView.view=view;w._pointCloudAcquisition.result={...result};assert(!w.commitGpuArea());
});

test('height limits use photo centimetres before float conversion and preserve elevation colors',()=>{
 const heights=[1.005,-1.005,2.504,2.506,-0.004,0,4.999,1.335,-2.675];
 const features=heights.map((z,pointIndex)=>({geometry:{longitude:0,latitude:0,z},
   attributes:{pointIndex,colorCode:'#123456'}}));
 const data=gpuTrial.exports.trialBuffers(features,features.length,1.5,(src,dest)=>{dest.set(src);return dest});
 heights.forEach((z,i)=>{
   const m=data.slots[i]*4;
   assert.equal(data.metrics[m],Math.fround(z));
   assert.equal(data.metrics[m+3],Math.fround(Number(z.toFixed(2))));
 });
});

test('Nonresident GPU source isolation uses reconstruction numbers, preserves focus for alignment and rejects stale previews',()=>{
 const methods=runtimeMethods('working',['isolateLoadedCluster','clearPointCloudSceneFocus','gpuSupported','previewSourceHeight']);
 const W=new Function(compile('return class W{'+methods+'}'))();
 const view={type:'3d',map:{ground:{layers:[]}}};
 const state={cloudGpu:true,imageId:'capture',jimuMapView:{view},cloudDisplay:{}};
 const result={imageId:'capture',reconstructions:[{key:'a'},{key:'b'},{key:'empty'}]};
 const points=Array.from({length:60},(_,i)=>({sourceCluster:i%2,alt:i}));
 const calls=[],preview=[];
 const node={setSource:id=>calls.push(id)};
 const w=Object.assign(new W(),{state,_pointCloudAcquisition:{result},_filteredPointCloudPoints:points,
   gpuSession:{view,node},_baseAlt:0,_nudgeZ:0,restoreSourceHeight(){},
   setState:patch=>Object.assign(state,patch),cancelFocusWait(){},updatePointCloudDisplay(){},
   _owned:s=>s,showToast(){},changeCloudGpu:(enabled,after)=>{assert.equal(enabled,false);preview.push(after)}});
 w.isolateLoadedCluster('b');
 assert.equal(state.pointCloudSceneFocus.count,30);
 assert.equal(state.pointCloudSceneFocus.lowHeight,3);
 assert.equal(w._pointCloudFocusExpression,'cloudSource = 2');
 assert(w.gpuSupported());
 w.previewSourceHeight();
 w.isolateLoadedCluster('empty');
 w.isolateLoadedCluster('a');
 preview.shift()();
 assert.equal(preview.length,0);
 w.previewSourceHeight();
 w.gpuSession=undefined;
 state.cloudGpu=false;
 const focus=state.pointCloudSceneFocus;
 w.previewSourceHeight=(...args)=>calls.push(args);
 preview.shift()();
 assert.equal(state.pointCloudSceneFocus,focus);
 assert.deepEqual(calls,[2,1,[false,false,false]]);
 w.gpuSession={view,node,sourceNumber:1};
 w.clearPointCloudSceneFocus();
 assert.equal(calls.at(-1),undefined);
 assert.equal(state.pointCloudSceneFocus,undefined);
 assert.equal(w._pointCloudFocusExpression,undefined);
});

test('resident framing keeps the session, pads extents, handles one point, empty and superseded requests',async()=>{
 const methods=runtimeMethods('working',['frameRequest','frameCloud']);
 const moves=[],messages=[];
 class Extent {
   constructor(b){assert.equal(b.spatialReference.wkid,4326);this.width=b.xmax-b.xmin;this.height=b.ymax-b.ymin;this.center=[b.xmin,b.ymin]}
   expand(n){return n}
 }
 const W=new Function('loadArcGISJSAPIModules',compile('return class W{'+methods+'}'))(async()=>[Extent]);
 const view={goTo:async arg=>moves.push(arg)}, result={},resident={result};
 let bounds={xmin:1,ymin:2,xmax:3,ymax:2};
 const session={resident,view,preparationMs:0,node:{frameBounds:r=>{assert.equal(r,resident);return bounds}}};
 const w=Object.assign(new W(),{gpuSession:session,_pointCloudAcquisition:{result},
   state:{cloudGpu:true,pointCloudVisible:true,cloudDisplay:{target:'both'},jimuMapView:{view}},
   _owned:v=>v,showToast:v=>messages.push(v)});
 const ids=[1,3];
 Object.assign(w.state,{isLassoMode:true,lassoSelectedObjectIds:ids});
 await w.frameCloud(ids);
 assert.deepEqual(moves.splice(0),[1.25]);
 await w.frameCloud([2],()=>true);
 assert.deepEqual(moves.splice(0),[1.25]);
 let live=true;
 const cancelled=w.frameCloud([2],()=>live);
 live=false;await cancelled;
 assert.deepEqual(moves,[]);
 const pending=w.frameCloud(ids);
 w.state.lassoSelectedObjectIds=[];
 await pending;
 assert.deepEqual(moves,[]);
 await Promise.all([w.frameCloud(),w.frameCloud()]);
 bounds.xmax=1;await w.frameCloud();
 bounds=undefined;await w.frameCloud();
 const stale=w.frameCloud();w._pointCloudAcquisition.result={};await stale;
 assert.deepEqual(moves,[1.25,{target:[1,2],zoom:19}]);
 assert.deepEqual(messages,['Unavailable']);
 assert.equal(w.gpuSession,session);
});

test('resident lasso translates crop indices to stable scene IDs and rejects stale points',()=>{
 const methods=runtimeMethods('working',['gpuSupported','pointCloudObjectIds','highlightLassoInArcGIS','clearLasso']);
 const W=new Function(compile('return class W{'+methods+'}'))();
 const view={type:'3d',map:{ground:{layers:[]}}}, points=[{},{},{},{}],result={points},updates=[];
 const node={originalIndex:i=>[1,3][i]??-1,setSelection:ids=>updates.push(ids)};
 const state={isLassoMode:true,cloudGpu:true,jimuMapView:{view},cloudDisplay:{}};
 const w=Object.assign(new W(),{state,gpuSession:{view,resident:{result},node},_pointCloudAcquisition:{result},
   _filteredPointCloudPoints:[points[1],points[3]],setState:p=>Object.assign(state,p)});
 assert(w.gpuSupported());
 state.lassoSelectedObjectIds=w.pointCloudObjectIds([1,0,99]);
 w.highlightLassoInArcGIS();
 w.clearLasso();
 assert.deepEqual(updates,[[4,2],[]]);
 w._filteredPointCloudPoints=[points[0]];
 assert.deepEqual(w.pointCloudObjectIds([0]),[]);
 w._pointCloudAcquisition.result={points};
 assert(!w.gpuSupported());
 assert.deepEqual(w.pointCloudObjectIds([1]),[]);
});

test('resident handoff releases only the original layer after GPU readiness',async()=>{
 let ready,released=0;
 const W=new Function('loadArcGISJSAPIModules','trialBuffers','startTrial','pointCloudCorridorBasis','distanceMeters',
   compile('return class W{'+runtimeMethods('working',['startGpu','stopGpu'])+'}'))(
   async()=>[{}, {}, {}],()=>({}),(_,view,data,size,fn)=>{
     ready=fn;return {destroy(){},setArea:()=>1,setVisible(){}};
   },()=>({}),()=>0);
 const view={map:{}}, original={visible:true}, owner={layer:original,summarize(){},
   releaseForGpu(v,l){assert.equal(v,view);assert.equal(l,original);released++;this.layer=null;return true}};
 const w=Object.assign(new W(),{state:{jimuMapView:{view},cloudArea:{mode:'all'},cloudDisplay:{}},
   _pointCloudAcquisition:{result:{points:[{}]}},_pointCloudMapLayer:owner,
   getStreetBearing:()=>0,gpuSupported:()=>true});
 w.startGpu(view,[],0);await Promise.resolve();
 assert.equal(original.visible,true);
 owner.layer={visible:true};ready();
 assert.equal(owner.layer.visible,true);assert.equal(released,0);
 owner.layer=original;
 w.startGpu(view,[],0);await Promise.resolve();
 assert.equal(released,0);ready();
 assert.equal(released,1);assert.equal(w.gpuSession.layerReleased,true);
 w.stopGpu();
});

test('adaptive scene intervals reduce detail under sustained load and recover conservatively',()=>{
 const camera={eye:[0,0,10],center:[0,0,0],viewMatrix:Array(16).fill(0)};
 let limited=0,now=0;
 const density=gpuTrial.exports.gpuDensity(222582,222582,()=>limited++);
 const step=(dt,moving=true)=>density(camera,moving,now+=dt);
 assert.equal(step(1),111291);
 for(const dt of [67,33,50,50]) assert.equal(step(dt),111291);
 assert.equal(step(50),55646);
 assert.equal(limited,1);
 for(let i=0;i<3;i++) step(45);
 assert.equal(step(33),27823);
 for(let i=0;i<9;i++) assert.equal(step(16),27823);
 assert.equal(step(16),55646);
 for(let i=0;i<9;i++) step(20);
 assert.equal(step(20),111291);
 for(let i=0;i<6;i++) step(60);
 assert.equal(step(80,false),55646);
 assert.equal(step(80,false),111291);
 assert.equal(step(80,false),222582);
 assert.equal(step(50),111291);
 for(let i=0;i<6;i++) step(60);
 assert.equal(step(400),111291);
 for(const [area,stride] of [[4999,1],[15000,2],[40000,4],[40001,8]]){
   const crop=gpuTrial.exports.gpuDensity(222582,area);
   for(let i=0;i<7;i++) crop(camera,true,i*50);
   assert.equal(crop(camera,true,350),Math.ceil(222582/stride));
 }
});

test('GPU context loss falls back once and ignores restoration after disposal',async()=>{
 for(const resident of [false,true]){
   let render,failures=0,rebuilds=0,requests=0,finish,bytes;
   const canvas=new EventTarget();
   const gl=new Proxy({canvas,isContextLost:()=>false,getShaderParameter:()=>true,getProgramParameter:()=>true,
     bufferData:(_,data)=>bytes=data.byteLength,getBufferParameter:()=>bytes
   },{get:(obj,key)=>obj[key]??(()=>({}))});
   const node={createSubclass:spec=>{render=spec.render;return class{destroy(){} requestRender(){requests++}}}};
   const data={origin:new Float64Array(3),positions:new Float32Array(3),colors:new Uint8Array(3),
     metrics:new Float32Array(4),indices:new Uint32Array(1)};
   const trial=gpuTrial.exports.startTrial(node,{stationary:true},data,1,()=>{},()=>failures++,
     resident ? ()=>{rebuilds++;return new Promise(resolve=>finish=resolve)} : undefined);
   render.call({gl,bindRenderTarget(){},resetWebGLState(){},camera:{viewMatrix:Array(16).fill(0),projectionMatrix:Array(16).fill(0),pixelRatio:1}});
   await Promise.resolve();
   const pick=trial.pick(0,0,1);
   canvas.dispatchEvent(new Event('webglcontextlost'));
   canvas.dispatchEvent(new Event('webglcontextlost'));
   assert.equal(await pick,-1);
   assert.equal(await trial.pick(0,0,1),-1);
   canvas.dispatchEvent(new Event('webglcontextrestored'));
   trial.destroy();
   finish?.(data);
   await Promise.resolve();
   canvas.dispatchEvent(new Event('webglcontextlost'));
   canvas.dispatchEvent(new Event('webglcontextrestored'));
   assert.equal(failures,resident?0:1);
   assert.equal(rebuilds,resident?1:0);
   assert.equal(requests,1);
 }
});

test('GPU batches redraw requests, defers hidden changes and still draws host frames',()=>{
 let render,requests=0,bytes,passes=0;
 const node={createSubclass:spec=>{render=spec.render;return class{destroy(){} requestRender(){requests++}}}};
 const gl=new Proxy({isContextLost:()=>false,getShaderParameter:()=>true,getProgramParameter:()=>true,
   bufferData:(_,data)=>bytes=data.byteLength,getBufferParameter:()=>bytes,drawArrays:()=>passes++
 },{get:(obj,key)=>obj[key]??(()=>({}))});
 const trial=gpuTrial.exports.startTrial(node,{stationary:true},{
   origin:new Float64Array(3),positions:new Float32Array(3),colors:new Uint8Array(3),metrics:new Float32Array(4)
 },1,()=>{},()=>assert.fail());
 const frame=()=>render.call({gl,bindRenderTarget(){},resetWebGLState(){},camera:{viewMatrix:Array(16).fill(0),projectionMatrix:Array(16).fill(0),pixelRatio:1}});
 trial.setSize(3);trial.setAppearance('mono',100);trial.setHeightRange([0,3]);
 assert.equal(requests,1);assert.equal(trial.clipStats().mergedRequests,2);
 frame();frame();
 assert.equal(passes,2);
 trial.setVisible(false);frame();
 trial.setSize(2);trial.setAppearance('rgb',50);
 assert.equal(requests,2);assert.equal(passes,2);
 trial.setVisible(true);frame();
 assert.equal(requests,3);assert.equal(passes,4);
 assert.equal(trial.clipStats().pointPasses,4);
 trial.destroy();
});

test('cloud bounds preserve partial prefixes, clip edges, camera changes and original slot order',()=>{
 const {cloudRanges,cloudBlockBounds}=gpuTrial.exports;
 const positions=new Float32Array(3*40960);
 for(let i=0;i<positions.length;i+=3) positions[i]=4;
 positions[3*8192]=1;
 positions[3*32768]=-1;
 const plan=cloudRanges(cloudBlockBounds(positions));
 const matrix=Float32Array.from([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
 const camera=matrix.slice();
 plan.update(matrix,camera,33000);
 assert.deepEqual([...plan.ranges.slice(0,plan.length)],[8192,10240,32768,33000]);
 assert.equal(plan.skipped,30720);
 camera[12]=-4;
 plan.update(matrix,camera,40960);
 assert.equal(plan.skipped,0);
 camera[12]=8;
 plan.update(matrix,camera,40960);
 assert.equal(plan.skipped,40960);
 assert.equal(plan.length,0);
 plan.update(matrix,camera,32767);
 assert.equal(plan.skipped,0);
 for(let i=0;i<40960;i+=4096) positions[3*i]=0;
 const fragmented=cloudRanges(cloudBlockBounds(positions));
 fragmented.update(matrix,matrix,40960);
 assert.equal(fragmented.skipped,0);
});

test('perspective frustum retains every visible point across rotated camera views',()=>{
 const {cloudRanges,cloudBlockBounds}=gpuTrial.exports;
 const points=new Float32Array(65536*3);
 for(let i=0;i<65536;i++){
   points[i*3]=Math.floor(i/2048)-16;
   points[i*3+1]=(i%31)/10-1;
   points[i*3+2]=(i%11)/10-6;
 }
 const plan=cloudRanges(cloudBlockBounds(points));
 const p=Float32Array.from([1.5,0,0,0,0,2,0,0,0,0,-1.01,-1,0,0,-.2,0]);
 for(const angle of [0,.3,-.7,1.2,3]){
   const c=Math.cos(angle),s=Math.sin(angle);
   const v=Float32Array.from([c,0,s,0,0,1,0,0,-s,0,c,0,1,0,-1,1]);
   plan.update(p,v,65536);
   assert.ok(plan.skipped>0);
   for(let i=0;i<65536;i++){
     const x=points[i*3],y=points[i*3+1],z=points[i*3+2];
     const w=1-s*x-c*z;
     if(Math.abs(1.5*(c*x-s*z+1))>w || Math.abs(y*2)>w || Math.abs(1.01*w-.2)>w) continue;
     let kept=false;
     for(let j=0;j<plan.length;j+=2) if(i>=plan.ranges[j] && i<plan.ranges[j+1]) kept=true;
     assert.ok(kept);
   }
 }
});

test('resident spatial order preserves adaptive membership, original IDs and attributes on uneven tiers',()=>{
 const api=gpuTrial.exports, n=65539;
 const points=Array.from({length:n},(_,i)=>({
   lon:((i*7919)%n)/1e6,lat:((i*827)%n)/1e6,rawLat:i,rawLon:0,alt:i%27,r:16*(i%15),g:32,b:48
 }));
 const cloud={result:{points,computedImageLocation:{lon:0,lat:0}},
   lon:0,lat:0,base:0,east:0,north:0,up:0,basis:{sinB:0,cosB:1},distance:(_a,_b,c)=>c};
 const data=api.trialBuffers([],n,0,(src,dest)=>{dest.set(src);return true},cloud);
 const map=api.clipMapping(data);
 map.update(65535,65535,65535);
 for(let i=0;i<n;i++){
   const slot=data.slots[i],p=points[i];
   assert.equal(data.indices[slot],i);
   assert.equal(map.photoIndex(slot),i);
   assert.equal(map.gpuSlot(i),slot);
   assert.equal(data.positions[3*slot],Math.fround(p.lon));
   assert.equal(data.positions[3*slot+1],Math.fround(p.lat));
   assert.equal(data.positions[3*slot+2],p.alt);
   assert.equal(data.colors[3*slot],p.r);
   assert.equal(data.metrics[4*slot+1],i);
   assert.equal(data.clip[3*slot+1],Math.ceil(p.lat*111320));
   for(const stride of [2,4,8]) assert.equal(slot<Math.ceil(n/stride),i%stride===0);
 }
});

test('hierarchical culling accepts and rejects whole clouds and clips partial adaptive tails',()=>{
 const {cloudRanges,cloudBlockBounds}=gpuTrial.exports;
 const n=222582, points=new Float32Array(n*3);
 const I=Float32Array.of(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1);
 const view=I.slice();
 const plan=cloudRanges(cloudBlockBounds(points));
 plan.update(I,view,n);
 assert.deepEqual([plan.tests,plan.skipped],[1,0]);
 view[12]=5;
 plan.update(I,view,n);
 assert.deepEqual([plan.tests,plan.skipped],[1,n]);
 for(let i=65536;i<n;i++) points[i*3]=5;
 const partial=cloudRanges(cloudBlockBounds(points));
 for(const count of [n,111291,99999]){
   partial.update(I,I,count);
   assert.equal(partial.skipped,count-65536);
   assert.deepEqual([...partial.ranges.slice(0,partial.length)],[0,65536]);
   assert.ok(partial.tests<Math.ceil(count/2048));
 }
 partial.update(I,I,16384);
 assert.deepEqual([partial.tests,partial.length,partial.skipped],[0,0,0]);
});

test('visibility cache snapshots mutable uniforms, adaptive count and full-draw fallback',()=>{
 const {cloudRanges,cloudBlockBounds}=gpuTrial.exports;
 const n=65536, points=new Float32Array(n*3);
 for(let i=32768;i<n;i++) points[i*3]=4;
 const plan=cloudRanges(cloudBlockBounds(points));
 const p=Float32Array.of(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),v=p.slice();
 function check(count,skipped,expected){
   plan.update(p,v,count);
   assert.equal(plan.reused,false);
   if(count>=32768) assert.ok(plan.tests>0);
   for(let i=0;i<2;i++){
     assert.equal(plan.skipped,skipped);
     assert.deepEqual([...plan.ranges.slice(0,plan.length)],expected);
     plan.update(p.slice(),v.slice(),count);
     assert.equal(plan.reused,count>=32768);
     assert.equal(plan.tests,0);
   }
 }
 check(n,32768,[0,32768]);
 v[12]=-4;
 check(n,32768,[32768,n]);
 p[0]=.1;
 check(n,0,[]);
 p[0]=1;
 check(32768,32768,[]);
 check(16384,0,[]);
 check(32768,32768,[]);
 v[12]+=2**-22;
 check(32768,32768,[]);
 check(n,32768,[32768,n]);
});

test('GPU uniform cache tracks actual writes and reads shared depth state once per frame',()=>{
 let render,bytes,depth=513,reads=0;
 const calls=[];
 const node={createSubclass:spec=>{render=spec.render;return class{destroy(){} requestRender(){}}}};
 const record=(name,value)=>calls.push([name,value]);
 const gl=new Proxy({isContextLost:()=>false,getShaderParameter:()=>true,getProgramParameter:()=>true,
   bufferData:(_,data)=>bytes=data.byteLength,getBufferParameter:()=>bytes,
   getUniformLocation:(_,name)=>name,uniform1i:record,uniform1f:record,uniform3f:record,uniformMatrix4fv:record,
   DEPTH_FUNC:2932,GREATER:516,GEQUAL:518,LEQUAL:515,EQUAL:514,
   getParameter:key=>{assert.equal(key,2932);reads++;return depth},depthFunc:value=>depth=value
 },{get:(obj,key)=>obj[key]??(()=>({}))});
 const trial=gpuTrial.exports.startTrial(node,{stationary:true},{
   origin:new Float64Array(3),positions:new Float32Array(3),colors:new Uint8Array(3),
   metrics:new Float32Array(4),slots:new Uint32Array(1)
 },3,()=>{},()=>assert.fail());
 const camera={viewMatrix:Array(16).fill(0),projectionMatrix:Array(16).fill(0),pixelRatio:1};
 const frame=()=>render.call({gl,bindRenderTarget(){},resetWebGLState(){},camera});
 frame();
 assert.equal(calls.length,11);
 frame();
 assert.equal(calls.length,11);assert.equal(reads,0);
 camera.viewMatrix[12]=1;
 frame();assert.equal(calls.at(-1)[0],'modelView');assert.equal(calls.length,12);
 camera.projectionMatrix[0]=2;camera.pixelRatio=2;
 frame();assert.deepEqual(calls.slice(12).map(c=>c[0]),['projection','diameter']);
 trial.setAppearance('mono',50);trial.mark(0);
 frame();assert.equal(reads,1);assert.equal(depth,513);
 depth=516;
 trial.mark(-1);
 frame();assert.equal(reads,2);assert.equal(depth,516);
 assert.deepEqual(calls.slice(-2),[['mode',0],['diameter',16]]);
 assert.equal(trial.clipStats().uniformWrites,calls.length);
 assert.equal(trial.clipStats().uniformSkips,6*11+2-calls.length);
 trial.destroy();
});

test('motion profiler never waits, respects existing timers and discards disjoint samples',()=>{
 const api=gpuTrial.exports;
 let busy=true,available=false,disjoint=false,started=0,ended=0,deleted=0,read=0;
 const gl={getExtension:()=>({TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2}),
   CURRENT_QUERY:3,QUERY_RESULT_AVAILABLE:4,QUERY_RESULT:5,getQuery:()=>busy?{}:null,
   createQuery:()=>({}),beginQuery(){started++},endQuery(){ended++},deleteQuery(){deleted++},
   getParameter:()=>disjoint,getQueryParameter(_,key){if(key===4)return available;read++;return 2500000}};
 const sample=api.cloudDrawProfile(gl);
 const frame=(moving=true)=>{sample.begin(moving);sample.end(moving)};
 frame();busy=false;frame();frame();
 assert.deepEqual([started,ended,read],[1,1,0]);
 available=true;frame(false);
 frame();disjoint=true;frame(false);disjoint=false;
 available=false;frame();sample.stop();sample.stop();
 const report=sample.report();
 assert.deepEqual(report.gpuElapsedMs,{samples:1,p50:2.5,p95:2.5});
 assert.equal(report.cpuSubmitMs.samples,5);
 assert.deepEqual([report.busy,report.disjoint,started,ended,deleted,read],[1,1,3,3,3,1]);
 const fallback=api.cloudDrawProfile({getExtension:()=>null});
 fallback.begin(true);fallback.end(true);fallback.stop();
 assert.equal(fallback.report().cpuSubmitMs.samples,1);
 assert.deepEqual(fallback.report().gpuElapsedMs,{samples:0,p50:null,p95:null});
});

test('resident lasso isolation, empty depth interval and reset keep the GPU session',()=>{
 const methods=runtimeMethods('working',['focusPointCloudScene','gpuSupported','clearPointCloudSceneFocus',
   'calculateLassoSelection','pointCloudObjectIds','highlightLassoInArcGIS']);
 const W=new Function(compile('return class W{'+methods+'}'))();
 const points=[{alt:1},{alt:2}],result={points},view={type:'3d',map:{ground:{layers:[]}}};
 const masks=[], highlights=[],polygon=[[0,0],[1,0],[1,1]];
 const node={setSelectionFocus:ids=>{masks.push(ids);return true},setPhotoIndices:()=>masks.push(null),
   setSource(){},originalIndex:i=>i,setSelection:ids=>highlights.push(ids)};
 const session={view,node,resident:{result},preparationMs:10};
 const w=Object.assign(new W(),{gpuSession:session,_pointCloudAcquisition:{result},_filteredPointCloudPoints:points,
   _pointCloudMapLayer:{},_baseAlt:0,_nudgeZ:0,state:{cloudGpu:true,jimuMapView:{view},isLassoMode:true,
     lassoSelectedObjectIds:[1,2],lassoPolygon:polygon},
   _lassoDepthSnapshot:{points,polygon,indices:[0,1],bounds:[1,3],range:[1,3],bins:[],
     candidates:[{index:0,distance:1},{index:1,distance:3}]},
   setState(p,done){Object.assign(this.state,p);done?.()},cancelFocusWait(){},restoreSourceHeight(){},
   updatePointCloudDisplay(){},changeCloudGpu(){assert.fail('Unexpected layer fallback')}});
 w.focusPointCloudScene('selection');
 assert.equal(w.gpuSupported(),true);
 assert.equal(w.state.pointCloudSceneFocus.count,2);
 w.calculateLassoSelection([1.5,2]);
 assert.equal(w.state.pointCloudSceneFocus.count,0);
 w.calculateLassoSelection([2,3]);
 assert.equal(w.state.pointCloudSceneFocus.count,1);
 assert.equal(w._pointCloudFocusExpression,undefined);
 w.clearPointCloudSceneFocus();
 assert.deepEqual(masks,[[1,2],[],[2],null]);
 assert.deepEqual(highlights,[[2]]);
 assert.equal(w.state.pointCloudSceneFocus,undefined);
 assert.equal(w.gpuSession,session);
});

test('resident GPU measurement uses crop identity, calibrated anchors and the same samples as FeatureLayer',async()=>{
 const api={};
 new Function('exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudHitRouting.ts','utf8')))(api);
 const W=new Function(compile('return class W{'+runtimeMethods('working',['gpuPick','gpuSupported','updatePointCloudDisplay'])+'}'))();
 const view={type:'3d',map:{ground:{layers:[]}}};
 const rows=[0,1,2].map(i=>({lon:20+i,lat:40+i,rawLon:10+i,rawLat:30+i,alt:120+i}));
 const result={points:rows}, cloud={result,lat:60,east:2,north:-3,base:100,up:.75};
 const state={jimuMapView:{view},isMeasureMode:true,pointCloudVisible:true,measurePoints:[],
   cloudDisplay:{target:'both'},pointCloudAdaptive:true};
 const adaptive=[], updates=[];
 let index=0,original=2;
 const session={view,resident:cloud,node:{pick:async()=>index,originalIndex:()=>original,
   setAdaptive:v=>adaptive.push(v)}};
 const hits=new api.PointCloudHitRouting({readState:()=>state,readResult:()=>result,mapUpdating:()=>false,
   setMeasurement:(points,done)=>{state.measurePoints=points;done()},updateMeasurement:()=>updates.push(state.measurePoints)});
 const w=Object.assign(new W(),{state,gpuSession:session,_pointCloudAcquisition:{result},
   _filteredPointCloudPoints:[rows[2],rows[0]],_pointCloudHits:hits});
 const click=()=>w.gpuPick(15,20,6,()=>true,true);
 assert.equal(w.gpuSupported(),true);w.updatePointCloudDisplay();
 assert.equal(await click(),true);
 const first={mapLon:22+2/(111320*Math.cos(60*Math.PI/180)),mapLat:42-3/111320,mapZ:22.75,
   rawLon:12,rawLat:32,alt:122};
 assert.deepEqual(state.measurePoints,[first]);
 index=1;original=0;assert.equal(await click(),true);
 assert.equal(state.measurePoints.length,2);
 assert.equal(state.measurePoints[1].alt,120);
 index=0;original=2;await click();assert.deepEqual(state.measurePoints,[first]);
 state.measurePoints=[];
 hits.route([{layer:{id:'point-cloud-layer'},graphic:{geometry:{longitude:first.mapLon,latitude:first.mapLat,z:first.mapZ},
   attributes:{originalIndex:2,pointIndex:0}}}]);
 assert.deepEqual(state.measurePoints,[first]);
 original=1;assert.equal(await click(),false);
 original=2;const cleared=click();state.measurePoints=[];assert.equal(await cleared,false);
 const stale=click();state.isMeasureMode=false;assert.equal(await stale,false);
 w.updatePointCloudDisplay();assert.deepEqual(adaptive,[false,true]);
 assert.equal(updates.length,4);assert.equal(w.gpuSession,session);
 state.isMeasureMode=true;w.sourceHeightPreview={gpu:true};assert.equal(w.gpuSupported(),false);
 w.sourceHeightPreview=undefined;w._pointCloudAcquisition.result={};assert.equal(w.gpuSupported(),false);
});

test('resident GPU Sight passes calibrated endpoints to the SDK and rejects picks after clear',async()=>{
 const api={};
 new Function('exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudSight.ts','utf8')))(api);
 const W=new Function(compile('return class W{'+runtimeMethods('working',['gpuPick','gpuSupported'])+'}'))();
 const view={type:'3d',map:{ground:{layers:[]}}};
 const p={lon:20,lat:40,alt:121},result={points:[{},p]};
 const state={jimuMapView:{view},isSightMode:true,pointCloudVisible:true,cloudDisplay:{target:'both'},
   sightObserver:null,sightTargets:[]};
 const placed=[];
 class Point {constructor(props){Object.assign(this,props)}}
 const sight=new api.PointCloudSight({
   read:()=>({view,enabled:state.isSightMode,observer:state.sightObserver,targets:state.sightTargets}),
   loadFactory:async()=>()=>({clear(){},destroy(){}}),
   onObserver:q=>state.sightObserver=q,onTarget:q=>state.sightTargets.push(q),
   setObserver:(_,q)=>placed.push(q),addTarget:(_,q)=>placed.push(q),warn:assert.fail
 });
 const node={pick:async()=>0,originalIndex:()=>1};
 const w=Object.assign(new W(),{state,_sight:sight,ArcGISModules:{Point},_filteredPointCloudPoints:[p],
   _pointCloudAcquisition:{result},gpuSession:{view,node,resident:{result,lat:0,east:2,north:-3,base:100,up:.75}}});
 const click=()=>w.gpuPick(1,2,6,()=>true,true);
 assert.equal(w.gpuSupported(),true);
 assert.equal(await click(),true);
 assert.equal(placed.length,0);
 await sight.activate();
 const delayed=click();
 sight.clear();
 assert.equal(await delayed,false);
 assert.equal(placed.length,0);
 await click();
 assert.deepEqual(state.sightObserver,new Point({longitude:20+2/111320,latitude:40-3/111320,z:21.75,spatialReference:{wkid:4326}}));
 await click();
 assert.deepEqual(placed,[state.sightObserver,...state.sightTargets]);
 assert.equal(placed.length,2);
 node.originalIndex=()=>0;
 assert.equal(await click(),false);
 w.sourceHeightPreview={gpu:true};
 assert.equal(w.gpuSupported(),false);
 w.sourceHeightPreview=null;
 state.isViewshedMode=true;
 assert.equal(w.gpuSupported(),false);
});

test('Viewshed can rebuild Max coverage and re-pin without accepting old cloud picks',async()=>{
 const W=new Function(compile('return class W{'+runtimeMethods('working',['gpuPick','gpuSupported'])+'}'))();
 const view={type:'3d',map:{ground:{layers:[]}},analyses:{}};
 const state={jimuMapView:{view},pointCloudVisible:true,isViewshedMode:true,cloudDisplay:{target:'both'},
   cloudArea:{mode:'all',radius:80},pointCloudLength:0,pointCloudWidth:0};
 const pins=[],owner={place:(_,point)=>pins.push(point)};
 const old={points:[{lon:1,lat:2,alt:3}]},next={points:[{lon:2,lat:3,alt:4},{lon:3,lat:4,alt:5}]};
 const w=Object.assign(new W(),{state,ensureViewshedOwner:()=>owner,_pointCloudAcquisition:{result:old},
   _filteredPointCloudPoints:old.points,gpuSession:{view,resident:{result:old},node:{pick:async()=>0,originalIndex:i=>i}}});
 const click=()=>w.gpuPick(1,2,6,()=>true,true);
 const pending=click();
 w._pointCloudAcquisition.result=next;
 assert.equal(w.gpuSupported(true),true);
 assert.equal(w.gpuSupported(),false);
 assert.equal(await pending,false);
 w.gpuSession=undefined;
 assert.equal(w.gpuSupported(),true);
 w.gpuSession={view,resident:{result:next,lat:0,east:0,north:0,base:0,up:0}};
 assert.equal(w.gpuSupported(),true);
 assert.equal(await click(),false);
 w._filteredPointCloudPoints=next.points;
 w.gpuSession.node={pick:async()=>pins.length,originalIndex:i=>i};
 assert.equal(await click(),true);
 assert.equal(await click(),true);
 assert.deepEqual(pins,next.points);
 view.map.ground.layers.push({});
 assert.equal(w.gpuSupported(true),false);
});

test('GPU Viewshed uses calibrated crop coordinates, offsets once and cancels stale picks',async()=>{
 const api={};
 new Function('exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudViewshed.ts','utf8')))(api);
 const W=new Function(compile('return class W{'+runtimeMethods('working',['gpuPick','gpuSupported'])+'}'))();
 const added=[],removed=[];
 const view={type:'3d',map:{ground:{layers:[]}},analyses:{add:a=>added.push(a),remove:a=>removed.push(a)}};
 const state={jimuMapView:{view},pointCloudVisible:true,isViewshedMode:true,cloudDisplay:{target:'both'}};
 const owner=new api.PointCloudViewshed({read:()=>({view,enabled:state.isViewshedMode}),
   loadFactory:async()=>spec=>({spec,destroy(){}}),warn:assert.fail});
 const p={lon:20,lat:40,alt:121},result={points:[{},p]};
 const node={pick:async()=>0,originalIndex:()=>1};
 const w=Object.assign(new W(),{state,ensureViewshedOwner:()=>owner,_filteredPointCloudPoints:[p],
   _pointCloudAcquisition:{result},gpuSession:{view,node,resident:{result,lat:0,east:2,north:-3,base:100,up:.75}}});
 const click=()=>w.gpuPick(1,2,6,()=>true,true);
 assert.equal(w.gpuSupported(),true);
 const pending=click();
 owner.clear();
 assert.equal(await pending,false);
 assert.equal(added.length,0);
 assert.equal(await click(),true);
 assert.deepEqual(added[0].spec.observer,{longitude:20+2/111320,latitude:40-3/111320,z:23.25,spatialReference:{wkid:4326}});
 assert.equal(added[0].spec.farDistance,150);
 await click();
 assert.deepEqual(removed,[added[0]]);
 assert.equal(added.length,2);
 const stale=click();
 view.map={ground:{layers:[]}};
 assert.equal(await stale,false);
 node.originalIndex=()=>0;
 assert.equal(await click(),false);
 assert.equal(added.length,2);
 w.sourceHeightPreview={gpu:true};
 assert.equal(w.gpuSupported(),false);
});

test('photo and scene measurements share calibrated anchors, raw identity and endpoint order',async()=>{
 const api={};
 new Function('exports',compile(fs.readFileSync(root+'/src/features/point-cloud/PointCloudHitRouting.ts','utf8')))(api);
 const W=new Function('POINT_CLOUD_CONFIG',compile('return class W{'+runtimeMethods('working',['measurePhotoPoint','gpuPick'])+'}'))({GROUND_MODE_HEIGHT_M:1.5});
 const m=Float32Array.from({length:16},(_,i)=>+(i%5===0));
 const rows=[0,1].map(i=>({lon:20+i,lat:40+i,rawLon:10+i,rawLat:30+i,alt:100+i*4}));
 const result={points:rows,imageId:'a'},view={},state={jimuMapView:{view},imageId:'a',isMeasureMode:true,
   pointCloudVisible:true,measurePoints:[],cloudDisplay:{target:'both'}};
 const r={_points:rows,_hoverPositions:new Float32Array([0,0,.5,0,0,.1]),_lastViewMatrix:m,_lastProjMatrix:m,_modelMatrix:m.slice()};
 const renderer={ready:true,renderer:r,photoHover:PointCloudViewerRenderer.prototype.photoHover};
 const hits=new api.PointCloudHitRouting({readState:()=>state,setMeasurement:(p,done)=>{state.measurePoints=p;done()},updateMeasurement(){}});
 const cloud={result,lat:0,east:2,north:-3,base:100,up:.75};
 const w=Object.assign(new W(),{state,_pointCloudHits:hits,_pointCloudViewerRenderer:renderer,
  _pointCloudAcquisition:{result},_filteredPointCloudPoints:rows,_groundMode:true,_cameraLat:0,
  _nudgeX:2,_nudgeY:-3,_nudgeZ:.75,_baseAlt:100,showToast(){},_t:k=>k,
  gpuSession:{view,resident:cloud,node:{pick:async()=>1,originalIndex:i=>i}}});
 const photo=(x=50)=>w.measurePhotoPoint(x,50,100,100,10);
 const scene=()=>w.gpuPick(1,2,6,()=>true,true);
 photo();
 assert.deepEqual(state.measurePoints,[{rawLon:10,rawLat:30,alt:100,mapLon:20+2/111320,mapLat:40-3/111320,mapZ:.75}]);
 w._groundMode=false;
 await scene();
 const pair=state.measurePoints;
 const pending=scene();
 hits.measurementAction(0);
 assert.equal(await pending,false);
 photo(0);
 assert.equal(hits.measurementEdit.endpoint,0);
 photo();
 assert.deepEqual(state.measurePoints,[pair[1],pair[1]]);
 hits.measurementAction('undo');
 assert.deepEqual(state.measurePoints,pair);
 hits.measurementAction(0);
 await scene();
 assert.deepEqual(state.measurePoints,[pair[1],pair[1]]);
 hits.measurementAction('undo');
 await scene();
 r._excluded=undefined;
 r._focus=new Set([rows[0]]);
 photo();
 assert.deepEqual(state.measurePoints,[pair[1],pair[0]]);
 w.gpuSession=undefined;
 state.cloudDisplay.target='photo';
 photo();
 assert.deepEqual(state.measurePoints,[pair[0]]);
 r._focus=undefined;
 photo();
 assert.deepEqual(state.measurePoints,pair);
 photo(0);
 state.imageId='b';photo();
 state.imageId='a';w.sourceHeightPreview={gpu:true};photo();
 w.sourceHeightPreview=undefined;r._points=rows.map(p=>({...p}));photo();
 assert.deepEqual(state.measurePoints,pair);
});

test('photo snap magnifier previews the actual supported sample and falls back on sparse or hidden points',()=>{
 const m=Float32Array.from({length:16},(_,i)=>+(i%5===0));
 const r={_hoverPositions:new Float32Array([0,0,0,.02,0,0,.03,0,0,.04,0,0]),_lastViewMatrix:m,_lastProjMatrix:m,
  _modelMatrix:m.slice(),_points:[0,.36,.37,.38].map(alt=>({lon:20,lat:40,alt,sourceCluster:1}))};
 const pick=opts=>PointCloudViewerRenderer.prototype.photoHover.call({renderer:r,ready:true},50,50,100,100,10,()=>true,opts);
 assert.equal(pick(),0);
 const outcomes=[], outcome=value=>outcomes.push(value);
 const preview=[];
 assert.equal(pick({smart:true,outcome,preview:(x,y,selected)=>{if(selected)preview.push(Math.round(x))}}),1);
 assert.deepEqual(preview,[1]);
 assert.equal(pick({smart:true}),1);
 r._points[3].sourceCluster=2;
 assert.equal(pick({smart:true}),0);
 r._points[3].sourceCluster=1;
 r._heightMask=alt=>alt>.375;
 assert.equal(pick({smart:true,outcome}),0);
 r._heightMask=undefined;
 r._points[0].alt=.35;
 assert.equal(pick({smart:true,outcome}),0);
 assert.deepEqual(outcomes,['moved','fallback','confirmed']);
});

test('scene lasso spatial blocks retain every projected point in rotated perspective views',()=>{
 const {cloudBlockBounds,lassoBlocks}=gpuTrial.exports;
 const n=65543,points=new Float32Array(n*3);
 for(let i=0;i<n;i++){
   points[i*3]=Math.floor(i/256)/10-12;
   points[i*3+1]=(i%31)/10-1;
   points[i*3+2]=(i%11)/10-6;
 }
 const boxes=cloudBlockBounds(points,256);
 assert.equal(boxes.length,6*Math.ceil(n/256));
 const p=Float32Array.from([1.5,0,0,0,0,2,0,0,0,0,-1.01,-1,0,0,-.2,0]);
 let tested=0;
 for(const angle of [0,.3,-.7,1.2,3]){
   const v=Float32Array.from([Math.cos(angle),0,Math.sin(angle),0,0,1,0,0,-Math.sin(angle),0,Math.cos(angle),0,1,0,-1,1]);
   const kept=new Set(lassoBlocks(boxes,v,p,800,400,[[200,130],[540,130],[540,260],[200,260]]));
   assert(kept.size<n/256);
   for(let i=0;i<n;i++){
     const x=points[i*3],y=points[i*3+1],z=points[i*3+2];
     const w=1-v[2]*x-v[10]*z;
     if(w<=0 || Math.abs(-p[10]*w+p[14])>w) continue;
     const sx=400*(1+1.5*(v[0]*x+v[8]*z+1)/w),sy=200*(1-2*y/w);
     if(sx<200 || sx>540 || sy<130 || sy>260) continue;
     tested++;
     assert(kept.has(Math.floor(i/256)));
   }
 }
 assert(tested>100);
});

test('Auto lasso admits initial GPU preparation and rejects stale resident clouds or terrain',()=>{
 const W=new Function(compile('return class W{'+runtimeMethods('working',['gpuSupported','syncLassoPopup'])+'}'))();
 const result={points:[{}]},layer={popupEnabled:true},view={type:'3d',map:{ground:{layers:[]}},
   popup:{selectedFeature:{layer}},closePopup(){this.closed=true}};
 const w=Object.assign(new W(),{state:{isLassoMode:true,cloudArea:{radius:50},pointCloudLength:10,pointCloudWidth:10,
   jimuMapView:{view}},_pointCloudMapLayer:{layer},_pointCloudAcquisition:{result}});
 assert(w.gpuSupported());
 w.gpuSession={resident:{result}};assert(w.gpuSupported());
 w.syncLassoPopup();assert(view.closed);assert.equal(layer.popupEnabled,false);
 w.gpuSession.resident.result={};assert(!w.gpuSupported());
 w.gpuSession.resident.result=result;view.map.ground.layers.push({});assert(!w.gpuSupported());
 w.state.isLassoMode=false;w.syncLassoPopup();assert(layer.popupEnabled);
});

test('GPU diagnostics wait for layer settlement, retry once and respect renderer choice and cloud replacement',async()=>{
 const methods=runtimeMethods('working',['gpuRetried','rendererHealth','retryCloudGpu','scheduleGpuRetry',
   'selectCloudRenderer','changeCloudGpu','startGpu','stopGpu','gpuSupported','gpuExpressionSupported']);
 const timers=new Map();let next=0,loads=0;
 const W=new Function('setTimeout','clearTimeout','loadArcGISJSAPIModules','console',compile('return class W{'+methods+'}'))(
   (fn,ms)=>{timers.set(++next,{fn,ms});return next},id=>timers.delete(id),
   async()=>{loads++;throw Error('Unavailable')},{warn(){}});
 const view={type:'3d',map:{ground:{layers:Object.assign([],{on:()=>({remove(){}})})}}};
 const result={points:[{},{}]},layer={visible:true,elevationInfo:{mode:'relative-to-ground'}};
 let settle;
 const owner={view,layer,pending:new Promise(resolve=>{settle=resolve}),trialPoints:()=>[]};
 const w=Object.assign(new W(),{state:{cloudAuto:true,cloudGpu:false,pointCloudVisible:true,jimuMapView:{view},cloudDisplay:{}},
   _pointCloudMapLayer:owner,_pointCloudAcquisition:{result},_filteredPointCloudPoints:result.points,
   cloudTiming:{points:2},setState(p,cb){Object.assign(this.state,p);cb?.()},applyCloudAppearance(){},
   forceUpdate(){},showToast(){},_t:k=>k});
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 w.changeCloudGpu(true);assert.equal(w.rendererHealth().status,'Preparing GPU');
 await flush();assert.equal(timers.size,0);assert.equal(w.rendererHealth().reason,'GPU module loading failed');
 settle();await flush();
 assert.equal(w.rendererHealth().status,'Retry scheduled');
 const fire=()=>{const [id,t]=[...timers][0];assert.equal(t.ms,2000);timers.delete(id);t.fn()};
 fire();await flush();
 assert.equal(loads,2);assert.equal(timers.size,0);assert.equal(w.rendererHealth().status,'Fallback');
 view.map.ground.layers.push({});assert.equal(w.rendererHealth().retry,undefined);
 assert.equal(w.rendererHealth().blocker,'Requires flat ground');view.map.ground.layers.pop();
 w.rendererHealth().retry();await flush();assert.equal(loads,3);assert.equal(timers.size,0);
 w._pointCloudAcquisition.result={};w.changeCloudGpu(true);await flush();
 assert.equal(timers.size,1);w.selectCloudRenderer('layer');
 assert.equal(timers.size,0);assert.equal(w.rendererHealth().status,'Manual');
 w.state.cloudAuto=true;w._pointCloudAcquisition.result={};w.changeCloudGpu(true);await flush();
 w._pointCloudAcquisition.result={};fire();await flush();assert.equal(loads,5);
 w.gpuSession={node:{},resident:{},preparationMs:0};w.state.cloudGpu=true;
 assert.equal(w.rendererHealth().status,'Ready');assert(w.rendererHealth().resident);
 w.gpuSession.recovering=true;assert.equal(w.rendererHealth().status,'Recovering WebGL');
 assert(!w.rendererHealth().resident);
});

test('unchanged camera frames reuse snapshots without scheduling another contour update',()=>{
 const h=setup('working');
 h.run(()=>{
   h.w.addViewerPointCloudRenderer({points},'image');
   let notifications=0;
   h.owner.dependencies.projectionChanged=()=>notifications++;
   const m=Float32Array.from({length:16},(_,i)=>+(i%5===0));
   h.callback.render(h.gl,m,m);
   const first=h.projection();
   h.callback.render(h.gl,m.slice(),m.slice());
   assert.equal(notifications,1);
   assert.equal(h.projection().viewMatrix,first.viewMatrix);
   m[12]=1;
   h.callback.render(h.gl,m,first.projectionMatrix);
   assert.equal(first.viewMatrix[12],0);
   assert.equal(notifications,2);
 });
});

test('repeated photo cloud replacements release buffers even without SDK removal callbacks',()=>{
 const h=setup('working',{lassoLocation:2});
 const viewer=h.w.mapillaryViewer;
 viewer.removeCustomRenderer=()=>{};
 for(let i=0;i<25;i++){
   h.w.addViewerPointCloudRenderer({points},'image');
   const r=h.callback;
   h.owner.setPinnedPoint(points[0]);
   const buffers=[r._positionBuffer,r._colorBuffer,r._highlightBuffer,r._lassoBuffer,r._pinnedBuffer];
   const program=r._program;
   h.owner.detach();
   assert.equal(r._points.length,0);
   assert.equal(r._hoverPositions,undefined);
   assert.equal(r._gl,null);
   const end=h.trace.length;
   r.onRemove(viewer,h.gl);
   r.onAdd(viewer,viewer.reference,h.gl);
   r.render(h.gl,[],[]);
   assert.equal(h.trace.length,end);
   for(const b of buffers)assert.equal(h.trace.filter(x=>x[0]==='deleteBuffer'&&x[1]===b).length,1);
   assert.equal(h.trace.filter(x=>x[0]==='deleteProgram'&&x[1]===program).length,1);
 }
});

test('SDK context replacement keeps point data and ignores late removal for old context',()=>{
 const h=setup('working'), other=setup('working'), v=h.w.mapillaryViewer;
 h.w.addViewerPointCloudRenderer({points},'image');
 const r=h.callback, old=r._positionBuffer;
 r.onAdd(v,v.reference,other.gl);
 assert.equal(h.trace.filter(x=>x[0]==='deleteBuffer'&&x[1]===old).length,1);
 r.onRemove(v,h.gl);
 assert.equal(r._gl,other.gl);
 assert.equal(r._points,points);
 h.owner.detach();
 assert.equal(r._gl,null);
});

test('rotated photo camera puts a known road point at the same pixel for hover, lasso and depth',()=>{
 const api={};
 new Function('exports',compile(fs.readFileSync(root+'/src/features/point-cloud/lassoProjection.ts','utf8')))(api);
 const code=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');
 const methods=code.slice(code.indexOf('  private photoPending ='),code.indexOf('  private inspectSource ='));
 const enu=(x,y,z,lng,lat,alt)=>[(x-lng)*1000,(y-lat)*1000,z-alt];
 const inspector=new Function('geodeticToEnu',compile('class Inspector {'+methods+'}\nreturn new Inspector();'))(enu);
 const h=setup('working');
 // East, north, up. Capture (1,-2,15), SDK eye (2,-1,3), looking north.
 const point={...points[0],rawLon:1.001,rawLat:2.008,alt:16,sourceCluster:0};
 const rows=[point,{...point,rawLat:2.198,alt:-22}];
 const original=JSON.stringify(rows);
 const result={imageId:'a',captureAltitude:18,captureCenter:{lon:1.001,lat:1.998,alt:18,match:'id'},reconstructions:[{relation:'capture'}],points:rows};
 h.w.addViewerPointCloudRenderer(result,'a');
 const v=[1,0,0,0, 0,0,-1,0, 0,1,0,0, -2,-3,-1,1];
 const p=[1,0,0,0, 0,1,0,0, 0,0,-101/99,-1, 0,0,-200/99,0];
 h.callback.render(h.gl,v,p);
 Object.assign(inspector,{state:{imageId:'a'},_pointCloudAcquisition:{result},_pointCloudViewerRenderer:h.owner});
 inspector.alignPhoto();
 assert.ok(Math.abs(h.owner.photoOffset.east-1)<1e-6);
 assert.ok(Math.abs(h.owner.photoOffset.north-1)<1e-6);
 assert.equal(h.owner.photoOffset.shift,-12);
 const poly=[[49,59],[51,59],[51,61],[49,61]];
 const samples=[];
 assert.deepEqual(api.selectLassoIndices(rows,poly,h.projection(),100,100,enu,(...args)=>samples.push(args)),[0]);
 assert.ok(Math.abs(samples[0][1]-Math.sqrt(104))<1e-6);
 assert.equal(h.owner.photoHover(50,60,100,100,1),0);
 h.w._groundMode=true; h.owner.updateColors();
 assert.equal(h.owner.photoHover(50,60,100,100,1),-1);
 assert.deepEqual(api.selectLassoIndices(rows,poly,h.projection(),100,100,enu),[]);
 assert.equal(JSON.stringify(rows),original);
 h.owner.setPhotoOffset(undefined);
 assert.equal(h.callback._modelMatrix[12],0);
 assert.equal(h.callback._modelMatrix[13],0);
});

test('local height upload respects GPU slot order, missing data, mode changes and release',()=>{
 let render,deleted=0,values,uploads=0;
 const node={createSubclass:spec=>{render=spec.render;return class {destroy(){} requestRender(){}}}};
 const gl=new Proxy({
   isContextLost:()=>false,getShaderParameter:()=>true,getProgramParameter:()=>true,
   bufferData:(_,data)=>{uploads++;values=data},getBufferParameter:()=>values.byteLength,
   deleteBuffer:()=>deleted++
 },{get:(obj,k)=>obj[k]??(()=>({}))});
 const ctx={gl,bindRenderTarget:()=>1,resetWebGLState(){},camera:{eye:[0,0,10],center:[0,0,0],viewMatrix:Array(16).fill(0),projectionMatrix:Array(16).fill(0),pixelRatio:1}};
 const trial=gpuTrial.exports.startTrial(node,{stationary:true},{
   origin:new Float64Array(3),positions:new Float32Array(9),colors:new Uint8Array(9),metrics:new Float32Array(12),indices:new Uint32Array([2,0,1])
 },1,()=>{},()=>assert.fail(),undefined,undefined,i=>[undefined,3,-.5][i]);
 render.call(ctx);assert.equal(uploads,3);
 trial.setAppearance('local',100);render.call(ctx);
 assert.deepEqual([...values],[-.5,NaN,3]);
 trial.setAppearance('rgb',100);render.call(ctx);
 trial.setAppearance('local',100);render.call(ctx);assert.equal(uploads,4);
 trial.destroy();assert.equal(deleted,4);
});

test('image observer uses selected marker, terrain and eye height without cloud lift',()=>{
 const W=new Function('selectedImageZoomTarget',compile('return class W{'+runtimeMethods('working',['useImageObserver','analysisPoint','syncInitialObserver','clearViewshed'])+'}'))(h=>h.target)
 const host={target:[-95,29]},pins=[],warnings=[]
 const w=Object.assign(new W(),{state:{isViewshedMode:true},_zoomToImagesTargetHost:host,
   obstacleOffset:()=>.5,obstacleGround:()=>12,ensureViewshedOwner:()=>({place:async p=>{pins.push(p)}}),
   _owned:s=>s,showToast:s=>warnings.push(s)})
 Object.assign(w.state,{imageId:'a',jimuMapView:{view:{type:'3d'}},pointCloudLoading:true})
 w.syncInitialObserver(false)
 assert.equal(pins.length,0)
 w.clearViewshed()
 w.state.pointCloudLoading=false
 w.syncInitialObserver(true)
 assert.equal(pins.length,0)
 w.syncInitialObserver(false)
 w.state.imageId='b'
 w.syncInitialObserver(true)
 assert.equal(pins.length,1)
 assert.deepEqual(pins[0],{longitude:-95,latitude:29,z:-.5})
 assert.equal(w.analysisPoint({...pins[0],z:pins[0].z+1.5,clone:()=>({})}).z,13.5)
 host.target={longitude:0,latitude:0}
 w.useImageObserver()
 assert.equal(pins[1].longitude,0)
 w.obstacleGround=()=>undefined
 w.useImageObserver()
 host.target=null
 w.useImageObserver()
 assert.equal(warnings.length,2)
 assert.equal(pins.length,2)
})

test('viewshed tracks a late native marker only for the matched image and view',async()=>{
 const W=new Function('selectedImageZoomTarget',compile('return class W{'+runtimeMethods('working',['useImageObserver','refreshMarkerObserver'])+'}'))(h=>h.target)
 const view={},pins=[],owner={place:async(p,source,id)=>{
   pins.push(p)
   await Promise.resolve()
   owner.markerImageId=id
   owner.sdkAnalysis={viewsheds:{getItemAt:()=>({observer:p})}}
 }}
 const marker={attributes:{image_id:'a'},geometry:{type:'point',longitude:-95,latitude:29}}
 const w=Object.assign(new W(),{state:{isViewshedMode:true,imageId:'a',jimuMapView:{view}},
   _selectionPulse:{view},currentGreenGraphic:marker,_viewshed:owner,
   _zoomToImagesTargetHost:{target:[-90,20]},obstacleGround:()=>0,obstacleOffset:()=>0,
   ensureViewshedOwner:()=>owner})
 w.useImageObserver()
 marker.geometry.longitude=-95.01
 w.refreshMarkerObserver('a')
 await new Promise(r=>setImmediate(r))
 assert.deepEqual(pins.map(p=>p.longitude),[-95,-95.01])
 w.refreshMarkerObserver('a')
 owner.markerImageId=undefined
 marker.geometry.longitude=-95.02
 w.refreshMarkerObserver('a')
 assert.equal(pins.length,2)
 w._selectionPulse.view={}
 w.useImageObserver()
 assert.equal(pins[2].longitude,-90)
 await new Promise(r=>setImmediate(r))
 w.state.imageId='b'
 w.refreshMarkerObserver('a')
 assert.equal(pins.length,3)
})
