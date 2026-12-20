const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict');
const ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript'),root=path.resolve(__dirname,'..'),m={exports:{}};
const compile=text=>ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
new Function('exports',compile(fs.readFileSync(path.join(root,'src/features/imagery/DelayedHoverStatus.ts'),'utf8')))(m.exports);
const {DelayedHoverStatus}=m.exports;
function setup(){let now=0,id=0;const tasks=new Map(),events=[];const schedule=(fn,delay)=>{tasks.set(++id,{fn,at:now+delay});return id},cancel=id=>tasks.delete(id);const owner=new DelayedHoverStatus(value=>events.push(value),250,schedule,cancel);return{owner,events,tasks,advance(ms){now+=ms;for(const [id,task]of [...tasks])if(task.at<=now){tasks.delete(id);task.fn()}}}}
test('fast cached work never publishes or leaves a timer',()=>{const h=setup(),finish=h.owner.begin(new AbortController().signal);h.advance(249);finish();h.advance(1000);assert.deepEqual(h.events,[]);assert.equal(h.tasks.size,0)});
test('pick-to-metadata handoff retains one 250ms delay and ends after the thumbnail settles',()=>{const h=setup(),pick=h.owner.begin(new AbortController().signal);h.advance(200);const metadata=h.owner.begin(new AbortController().signal);pick();h.advance(49);assert.deepEqual(h.events,[]);h.advance(1);assert.deepEqual(h.events,[true]);metadata();metadata();assert.deepEqual(h.events,[true,false]);assert.equal(h.tasks.size,0)});
test('aborting an old target cannot clear a newer pending target',()=>{const h=setup(),a=new AbortController(),b=new AbortController();const old=h.owner.begin(a.signal);h.advance(250);const newer=h.owner.begin(b.signal);a.abort();old();assert.deepEqual(h.events,[true]);newer();assert.deepEqual(h.events,[true,false])});
test('leave or cancellation clears either a pending or visible state immediately',()=>{for(const delay of [100,300]){const h=setup(),a=new AbortController();h.owner.begin(a.signal);h.advance(delay);a.abort();h.advance(1000);assert.equal(h.tasks.size,0);assert.deepEqual(h.events,delay<250?[]:[true,false])}});
test('view changes clear ownership; late completion cannot touch a new view; dispose never publishes',()=>{const h=setup(),old=h.owner.begin(new AbortController().signal);h.advance(250);h.owner.clear();const newer=h.owner.begin(new AbortController().signal);old();h.advance(250);assert.deepEqual(h.events,[true,false,true]);h.owner.dispose();newer();h.owner.begin(new AbortController().signal);h.advance(500);assert.deepEqual(h.events,[true,false,true]);assert.equal(h.tasks.size,0)});
test('pre-aborted work cannot start a timer',()=>{const h=setup(),a=new AbortController();a.abort();h.owner.begin(a.signal)();h.advance(500);assert.deepEqual(h.events,[]);assert.equal(h.tasks.size,0)});
const source=fs.readFileSync(path.join(root,'src/runtime/widget.tsx'),'utf8'),sf=ts.createSourceFile('widget.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),widget=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='Widget');
const method=widget.members.find(n=>n.name?.getText(sf)==='getCoverageBarPresentation').getText(sf);
const exportsObject={};new Function('exports',compile('class Runtime{'+method+'};exports.Runtime=Runtime;'))(exportsObject);
test('actual coverage bar uses localized hover status but prioritizes foreground imagery and coverage work',()=>{const w=new exportsObject.Runtime();w._t=key=>key;w._owned=text=>text;w.getTurboOrganizationId=()=>undefined;w.state={turboModeActive:true,hoverPreviewLoading:true,jimuMapView:{view:{zoom:4}}};assert.deepEqual(w.getCoverageBarPresentation(),{text:'uiFindingPreview',busy:true});w.state.isLoading=true;assert.equal(w.getCoverageBarPresentation().text,'appOpeningImage');w.state.isLoading=false;w.state.coverageFrameResolving=true;assert.equal(w.getCoverageBarPresentation().text,'appFindingNearbyImage');w.state.coverageFrameResolving=false;w.state.turboLoading=true;assert.equal(w.getCoverageBarPresentation().text,'appLoadingCoverage · uiFindingPreview');w.state.hoverPreviewLoading=false;assert.equal(w.getCoverageBarPresentation().text,'appLoadingCoverage')});

test('coverage retry stays reachable before regional, organization and detection zoom advice',()=>{
 const w=new exportsObject.Runtime();
 w._t=w._owned=k=>k;
 w.shouldShowCoverageNotice=()=>true;
 w.getTurboOrganizationId=()=>42;
 w.state={turboModeActive:true,zoomWarningMessage:'offline',turboWarningAction:'retry',trafficSignsActive:true};
 for(const zoom of [4,9,13.8,17]){
   w.state.jimuMapView={view:{zoom}};
   assert.equal(w.getCoverageBarPresentation().action,'retry');
 }
 w.state.isLoading=true;
 assert.equal(w.getCoverageBarPresentation().text,'appOpeningImage');
 w.state.isLoading=false;w.state.trafficSignsActive=false;w.state.turboModeActive=false;
 assert.equal(w.getCoverageBarPresentation().action,undefined);
});
test('translated tracking failures preserve the open image status',()=>{
 const w=new exportsObject.Runtime();
 w._t=w._owned=k=>k;w.getTurboOrganizationId=()=>undefined;
 w.state={imageId:'1',selectionError:'Görüntü açık',selectionImageOpen:true};
 assert.equal(w.getCoverageBarPresentation().text,'uiImageReadyNoSequence');
 w.state.selectionImageOpen=false;
 assert.equal(w.getCoverageBarPresentation().text,'uiImageCouldNotLoad');
});
test('first-use tips distinguish dots, lines, points and recovery',()=>{
 const hint=widget.members.find(n=>n.name?.getText(sf)==='getCoverageBarHint').getText(sf);
 const W=new Function(compile('class W{'+hint+'}')+';return W')();
 const w=new W();w._t=w._owned=k=>k;w.getTurboOrganizationId=()=>undefined;
 const view={zoom:5};w.state={jimuMapView:{view}};
 for(const touch of [true,false]){
   view.zoom=5;assert.equal(w.getCoverageBarHint(touch),'uiOpenOverviewPoint');
   view.zoom=6;assert.match(w.getCoverageBarHint(touch),/coverage line/);
   view.zoom=14;assert.match(w.getCoverageBarHint(touch),/point|Hover/);
   assert.match(w.getCoverageBarHint(touch,{action:'retry'}),/CheckYourConnection/);
 }
});
