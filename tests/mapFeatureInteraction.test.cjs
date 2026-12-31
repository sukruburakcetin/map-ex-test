const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');
const root=path.resolve(__dirname,'..'),compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
function load(rel){const m={exports:{}};new Function('require','module','exports',compile(fs.readFileSync(path.join(root,'src',rel+'.ts'),'utf8')))(id=>load(path.posix.normalize(path.posix.join(path.posix.dirname(rel),id))),m,m.exports);return m.exports;}
const {ZOOM,TILE_URLS,DEFAULT_FILTER_LABELS}=load('utils/constants'),{turboTiles,turboFootprintBboxes}=load('utils/turboCoverageUtils'),{lonLatToWebMercator}=load('utils/geoUtils');
const {categoryMatcher}=load('features/detections/categorySelection');
const {renderMapFeatureHoverLabel,renderImageryHoverCard,positionImageryHoverCard}=load('features/imagery/hoverCard');
const source=fs.readFileSync(path.join(root,'src/runtime/widget.tsx'),'utf8'),sf=ts.createSourceFile('widget.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),widget=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='Widget'),method=widget.members.find(n=>n.name?.getText(sf)==='pickMapFeature').getText(sf);
let reads=0;const feature={extent:4096,properties:{id:'feature-1',value:'object--support--utility-pole'},loadGeometry:()=>[[{x:0,y:0}]]};
const Runtime=new Function('ZOOM','TILE_URLS','DEFAULT_FILTER_LABELS','turboTiles','turboFootprintBboxes','lonLatToWebMercator','VectorTile','Pbf','TurboSpatialIndex','formatTrafficSignName','objectNameMap','categoryMatcher',compile('class Runtime{'+method+'}')+';return Runtime;')(ZOOM,TILE_URLS,DEFAULT_FILTER_LABELS,turboTiles,turboFootprintBboxes,lonLatToWebMercator,class{constructor(){const layer={length:1,feature:()=>{reads++;return feature;}};this.layers={traffic_sign:layer,point:layer};}},class{},class{static bytes(){return 0;}},v=>'Sign '+v,{},categoryMatcher);
for(const type of ['2d','3d'])for(const kind of ['signs','objects'])for(const zoom of [13.999,13.99999,14,16])test(`${type} ${kind}: native feature picking at map zoom ${zoom}`,async()=>{
 reads=0;const w=new Runtime(),layer={visible:true},view={type,zoom,stationary:true,map:{layers:{includes:l=>l===layer}},toMap:()=>({longitude:0,latitude:0,z:100}),toScreen:()=>({x:100,y:100})};
 w.state={jimuMapView:{view},trafficSignsActive:kind==='signs',objectsActive:kind==='objects'};w.mapillaryTrafficSignsLayer=kind==='signs'?layer:null;w.mapillaryObjectsLayer=kind==='objects'?layer:null;w._mapFeatureFilterCodes=new Map();w._mapFeatureTiles={get:()=>new ArrayBuffer(1)};w._mapFeatureIndexes={get:()=>undefined,reserve:()=>false};w.ArcGISModules={Point:class{constructor(p){Object.assign(this,p);}},Graphic:class{constructor(p){Object.assign(this,p);}}};
 const result=await w.pickMapFeature({x:100,y:100},view,new AbortController().signal);
 if(zoom<13.9999){assert.equal(result,null);assert.equal(reads,0);}else{assert.equal(result.graphic.attributes.id,'feature-1');assert.equal(result.layer,layer);assert.equal(reads,1);}
});
test('cancelled or moving views cannot pick a source-zoom-14 feature',async()=>{
 const w=new Runtime(),view={zoom:14,stationary:false};w.state={jimuMapView:{view}};assert.equal(await w.pickMapFeature({x:0,y:0},view,new AbortController().signal),null);view.stationary=true;const controller=new AbortController();controller.abort();assert.equal(await w.pickMapFeature({x:0,y:0},view,controller.signal),null);
});

function documentHost(){
 const doc={defaultView:{innerWidth:500,innerHeight:300},fullscreenElement:null,createElement:tag=>node(tag)};
 function node(tag){return{tag,style:{},children:[],textContent:'',ownerDocument:doc,parentNode:null,attributes:{},setAttribute(k,v){this.attributes[k]=v;},appendChild(child){this.children.push(child);child.parentNode=this;}};}
 doc.body=node('body');const host=node('div');doc.body.appendChild(host);host.measures=0;host.getBoundingClientRect=()=>{host.measures++;const width=Math.min(host.textContent.length*6+26,parseFloat(host.style.maxWidth)||500);return{width,height:Math.ceil((host.textContent.length*6+26)/width)*18+26};};return{doc,host};
}
test('a short feature label replaces the old 240px imagery width and safely displays literal text',()=>{
 const {host}=documentHost();host.style.width='240px';host.style.maxHeight='200px';renderMapFeatureHoverLabel(host,'Pole',{left:0,right:500,top:0,bottom:300},40,40);assert.equal(host.style.width,'max-content');assert.equal(host.textContent,'Pole');assert(host.getBoundingClientRect().width<100);assert.equal(host.attributes.role,'tooltip');
 renderMapFeatureHoverLabel(host,'<img src=x onerror=alert(1)>',{left:0,right:500,top:0,bottom:300},40,40);assert.equal(host.children.length,0);assert.equal(host.textContent,'<img src=x onerror=alert(1)>');
});
test('same label reuses its measurement after pointer clearing; longer labels and narrower maps remeasure and clamp',()=>{
 const {host}=documentHost(),bounds={left:0,right:500,top:0,bottom:300};renderMapFeatureHoverLabel(host,'Pole',bounds,450,270);const firstWidth=parseFloat(host.style.left);assert(firstWidth<450);assert(parseFloat(host.style.top)<270);host.textContent='';host.style.display='none';renderMapFeatureHoverLabel(host,'Pole',bounds,200,100);assert.equal(host.measures,1);
 renderMapFeatureHoverLabel(host,'Warning School-zone G2',bounds,200,100);assert.equal(host.measures,2);renderMapFeatureHoverLabel(host,'Warning School-zone G2',{...bounds,right:150},140,270);assert.equal(host.measures,3);assert.equal(host.style.maxWidth,'142px');assert(parseFloat(host.style.left)>=8);assert.equal(host.style.overflowWrap,'anywhere');renderMapFeatureHoverLabel(host,'Warning School-zone G2',{...bounds,right:150,bottom:150},140,140);assert.equal(host.measures,4);assert.equal(host.style.maxHeight,'142px');
});
test('switching from a feature label back to imagery restores preview dimensions and invalidates label measurement',()=>{
 const {host}=documentHost(),bounds={left:0,right:500,top:0,bottom:300};renderMapFeatureHoverLabel(host,'Pole',bounds,40,40);positionImageryHoverCard(host,bounds,40,40);renderImageryHoverCard(host,{creator:{username:'Example'},captured_at:1700000000000});assert.equal(host.style.width,'240px');assert.equal(host.children.length,2);assert.equal(host.children[1].children.length,3);assert.equal(host.children[1].children[1].textContent,'Example');host.children=[];renderMapFeatureHoverLabel(host,'Pole',bounds,40,40);assert.equal(host.style.width,'max-content');assert.equal(host.measures,2);
});

for(const [selection,expected] of [[null,true],[[],false],[['other'],false],[['other','object--support--utility-pole'],true]])test('map picking respects multi-selection '+JSON.stringify(selection),async()=>{const w=new Runtime(),layer={visible:true},view={type:'2d',zoom:14,stationary:true,map:{layers:{includes:l=>l===layer}},toMap:()=>({longitude:0,latitude:0,z:0}),toScreen:()=>({x:100,y:100})};w.state={jimuMapView:{view},trafficSignsActive:false,objectsActive:true};w.mapillaryTrafficSignsLayer=null;w.mapillaryObjectsLayer=layer;w._mapFeatureFilterCodes=new Map([['objects',selection]]);w._mapFeatureTiles={get:()=>new ArrayBuffer(1)};w._mapFeatureIndexes={get:()=>undefined,reserve:()=>false};w.ArcGISModules={Point:class{constructor(p){Object.assign(this,p);}},Graphic:class{constructor(p){Object.assign(this,p);}}};const result=await w.pickMapFeature({x:100,y:100},view,new AbortController().signal);assert.equal(!!result,expected);});

function fractional(kind='signs') {
 const w=new Runtime(),layer={visible:true,opacity:1};
 const geometry={type:'point',x:5,y:9};
 const hit={type:'graphic',layer,graphic:{geometry,attributes:{id:123,value:'example'}}};
 const view={type:'2d',zoom:13.8,stationary:true,map:{layers:{includes:l=>l===layer}},
  hitTest:async(p,{include})=>{assert.deepEqual(include,[layer]);return {results:[hit]};}};
 w.state={jimuMapView:{view},trafficSignsActive:kind==='signs',objectsActive:kind==='objects'};
 w.mapillaryTrafficSignsLayer=kind==='signs'?layer:null;
 w.mapillaryObjectsLayer=kind==='objects'?layer:null;
 w._mapFeatureFilterCodes=new Map();
 w.ArcGISModules={Graphic:class{constructor(p){Object.assign(this,p);}}};
 const pick=(controller=new AbortController())=>w.pickMapFeature({x:35,y:42},view,controller.signal);
 return {w,view,hit,geometry,layer,pick};
}
for(const kind of ['signs','objects'])test('13.8 rendered '+kind+' use native point and ID without fetching source tiles',async()=>{
 const {pick,geometry,layer}=fractional(kind), result=await pick();
 assert.equal(result.graphic.geometry,geometry);assert.equal(result.layer,layer);
 assert.equal(result.graphic.attributes.id,'123');
 assert.equal(result.graphic.attributes.name,kind==='signs'?'Sign example':'example');
});
test('13.8 misses, disabled layers, category mismatches and navigation yield to imagery',async()=>{
 for(const change of ['disabled','hidden','pan','filter','miss','stale','error','replacement']){
  const {pick,w,view,hit,layer}=fractional();let calls=0;
  view.hitTest=async()=>{calls++;if(change==='stale')view.zoom=14;if(change==='error')throw Error('SDK');
   if(change==='replacement')w.mapillaryTrafficSignsLayer=null;
   return {results:change==='miss'?[]:[hit]};};
  if(change==='disabled')w.state.trafficSignsActive=false;
  if(change==='hidden')layer.visible=false;
  if(change==='pan')view.interacting=true;
  if(change==='filter')w._mapFeatureFilterCodes.set('signs',['different']);
  assert.equal(await pick(),null,change);
  assert.equal(calls,['disabled','hidden','pan'].includes(change)?0:1);
 }
});
test('13.8 rapid hover skips superseded requests and keeps a single SDK query in flight',async()=>{
 const {pick,view,hit}=fractional();let finish,calls=0;
 view.hitTest=async()=>{if(++calls===1)await new Promise(resolve=>{finish=resolve;});return {results:[hit]};};
 const a=new AbortController(),b=new AbortController();
 const first=pick(a);a.abort();const second=pick(b);b.abort();const third=pick();
 assert.equal(calls,1);finish();assert.equal(await first,null);assert.equal(await second,null);
 assert.equal((await third).graphic.attributes.id,'123');assert.equal(calls,2);
});

test('fractional clicks return distinct classifications and IDs while hover returns one',async()=>{
 const {w,view,hit}=fractional();
 const second={...hit,graphic:{...hit.graphic,attributes:{id:124,value:'example'}}};
 view.hitTest=async()=>({results:[hit,hit,second]});
 const signal=new AbortController().signal;
 const hover=await w.pickMapFeature({x:100,y:100},view,signal);
 assert.equal(hover.choices,undefined);
 const clicked=await w.pickMapFeature({x:100,y:100},view,signal,true);
 assert.deepEqual(clicked.choices.map(h=>h.graphic.attributes.id),['123','124']);
 assert.equal(clicked.signal,signal);
 view.hitTest=async()=>({results:[hit,hit]});
 assert.equal((await w.pickMapFeature({x:100,y:100},view,signal,true)).choices,undefined);
});
for(const type of ['2d','3d'])test(type+' click groups both catalogs, preserves coordinates and respects category filters',async()=>{
 const {w,view,layer}=fractional();
 const other={visible:true};
 w.state.objectsActive=true;w.mapillaryObjectsLayer=other;
 Object.assign(view,{zoom:16,type,map:{layers:[layer,other]},toMap:()=>({latitude:0,longitude:0,z:22}),toScreen:()=>({x:100,y:100})});
 w._mapFeatureTiles={get:()=>new ArrayBuffer(1)};
 w._mapFeatureIndexes={get:()=>undefined,reserve:()=>false};
 w.ArcGISModules.Point=class{constructor(data){Object.assign(this,data);}};
 const pick=()=>w.pickMapFeature({x:100,y:100},view,new AbortController().signal,true);
 const hit=await pick();
 assert.deepEqual(hit.choices.map(x=>x.kind),['signs','objects']);
 assert.equal(hit.choices[1].layer,other);
 assert.equal(hit.choices[1].graphic.geometry.z,type==='3d'?22:undefined);
 w._mapFeatureFilterCodes.set('signs',[]);
 const single=await pick();assert.equal(single.layer,other);assert.equal(single.choices,undefined);
});

test('inactive detection catalogs skip all ground projections',async()=>{
 const {w,view,pick}=fractional();
 view.zoom=16;w.state.trafficSignsActive=false;
 view.toMap=()=>assert.fail('inactive layer projection');
 assert.equal(await pick(),null);
});
test('parsed layers are identity-bound, limited to two and released with indexes',()=>{
 const {TurboIndexCache,TurboSpatialIndex}=load('utils/turboCoverageUtils');
 const pool=new TurboIndexCache(), layer={length:1,feature:()=>feature};
 const add=(k,n=5)=>{
  const i=new TurboSpatialIndex(new ArrayBuffer(n),[0,0,14],1);
  pool.set(k,i);pool.remember(k,i,layer);return i;
 };
 const a=add('a'),b=add('b'),c=add('c');
 assert.equal(pool.reader(a),undefined);
 assert.equal(pool.reader(b),layer);
 assert.equal(pool.reader(c),layer);
 const d=add('c');
 assert.equal(pool.reader(c),undefined);
 pool.remember('c',c,layer);
 assert.equal(pool.reader(c),undefined);
 assert.equal(pool.reader(add('big',131073)),undefined);
 pool.clear();assert.equal(pool.reader(d),undefined);
});
for(const kind of ['signs','objects'])test(kind+' tile handoff keeps only latest result and aborts on leave',async t=>{
 const {w,view,pick,layer}=fractional(kind);
 Object.assign(view,{zoom:16,map:{layers:[layer]},toMap:()=>({latitude:0,longitude:0}),toScreen:()=>({x:35,y:42})});
 w._mapFeatureTiles=new Map();w._mapFeatureIndexes={get:()=>undefined,reserve:()=>false};
 w.ArcGISModules.Point=class{};
 w._mapFeatureRequests=new (load('features/coverage/SharedTileRequests').SharedTileRequests)();
 const pending=[];
 t.mock.method(globalThis,'fetch',(_,opts)=>new Promise((resolve,reject)=>{pending.push({resolve,signal:opts.signal});opts.signal.addEventListener('abort',()=>reject(new DOMException('Cancelled','AbortError')))} ));
 const a=w._turboHoverPickAbort=new AbortController();
 const first=pick(a);await Promise.resolve();
 const b=w._turboHoverPickAbort=new AbortController();
 a.abort();const second=pick(b);
 await assert.rejects(first,{name:'AbortError'});
 assert.equal(pending.length,1);assert(!pending[0].signal.aborted);
 pending[0].resolve({ok:true,status:200,arrayBuffer:async()=>new ArrayBuffer(1)});
 assert.equal((await second).graphic.attributes.id,'feature-1');
 w._mapFeatureTiles.clear();
 const c=w._turboHoverPickAbort=new AbortController(),left=pick(c);
 await Promise.resolve();c.abort();
 await assert.rejects(left,{name:'AbortError'});
 assert(pending[1].signal.aborted);assert.equal(w._mapFeatureRequests.stats.active,0);
});
test('direction arrow deduplicates, rejects obsolete A-B-A and cancels on cleanup',async()=>{
 const {DirectionHoverDiscovery}=load('features/imagery/DirectionHoverDiscovery');
 const requests=[],draws=[];
 const owner=new DirectionHoverDiscovery({getState:()=>({sequenceImages:[]}),getToken:()=>'test',hasMarker:()=>false,
   clearMarker(){},drawMarker:image=>draws.push(image.lon),log(){},
   fetch:(_,opts)=>new Promise(resolve=>requests.push({signal:opts.signal,finish:lon=>resolve({ok:true,json:async()=>({geometry:{coordinates:[lon,0]}})})}))});
 for(const id of ['A','A','B','A'])owner.handle(id);
 assert.equal(requests.length,3);assert(requests[0].signal.aborted && requests[1].signal.aborted);
 requests[2].finish(3);requests[1].finish(2);requests[0].finish(1);
 await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(draws,[3]);
 owner.handle(null);owner.handle('A');assert.deepEqual(draws,[3,3]);
 owner.handle('C');owner.cancel();assert(requests.at(-1).signal.aborted);
});
