const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require(process.env.MAPILLARY_TYPESCRIPT || 'typescript');
const root = path.resolve(__dirname, '..');
const cache = new Map();
function load(relative) {
  if (cache.has(relative)) return cache.get(relative);
  const module = {exports:{}};
  const result = ts.transpileModule(fs.readFileSync(path.join(root,'src',relative+'.ts'),'utf8'), {
    fileName:relative+'.ts', compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}, reportDiagnostics:true,
  });
  assert.equal(result.diagnostics.filter(d=>d.category===1).length,0);
  new Function('require','module','exports',result.outputText)(id=>load(path.posix.normalize(path.posix.join(path.posix.dirname(relative),id))),module,module.exports);
  cache.set(relative,module.exports);
  return module.exports;
}
const {DetectionLayerController} = load('features/detections/DetectionLayerController');
const {LAYER_IDS,STYLE_LAYER_IDS,STYLE_SOURCE_IDS} = load('utils/constants');
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
function map() {
  const items=[];
  return {items,layers:{includes:l=>items.includes(l)},findLayerById:id=>items.find(l=>l.id===id),
    add(l){items.push(l);},remove(l){const i=items.indexOf(l);if(i>=0)items.splice(i,1);}};
}
class Layer {
  constructor(properties){Object.assign(this,properties);this.opacity=1;this.visible=true;this.destroyed=false;this.writes=[];this.loads=0;}
  async load(){this.loads++;if(this.pending)return await this.pending.promise;}
  getLayoutProperties(id){return this.style.layers.find(l=>l.id===id).layout;}
  setLayoutProperties(id,value){this.writes.push([id,value]);this.style.layers.find(l=>l.id===id).layout=value;}
  destroy(){this.destroyed=true;}
}
function fixture() {
  const settings={signs:{scale:1,opacity:1,reduceOverlap:false,labels:false,mode:'selected'},objects:{scale:1,opacity:1,reduceOverlap:false,labels:false,mode:'selected'}};
  const state={view:{map:map(),destroyed:false},disposed:false,selection:{signs:null,objects:null}};
  const created=[],loading=[],errors=[],cleared=[],owned=[];
  const controller=new DetectionLayerController({view:()=>state.view,disposed:()=>state.disposed,
    appearance:kind=>settings[kind],selection:kind=>state.selection[kind],codes:kind=>kind==='signs'?['regulatory--stop--g1','regulatory--stop--g2','warning--curve--g1']:['construction--flat--flat-driveway'],
    source:kind=>({tiles:`https://tiles.test/${kind}/{z}/{x}/{y}?access_token=fixture`,sprite:`https://widget.test/${kind}`}),
    create:properties=>{const layer=new Layer(properties);created.push(layer);return layer;},own:l=>owned.push(l),
    loading:(...args)=>loading.push(args),clearLoading:kind=>cleared.push(kind),error:(...args)=>errors.push(args)});
  return {controller,state,settings,created,loading,errors,cleared,owned};
}
for(const kind of ['signs','objects']) test(kind+' retains native source, sprites, size and independent settings',async()=>{
  const f=fixture();f.settings[kind].scale=1.5;f.settings[kind].opacity=.6;
  const layer=f.controller.initialize(kind),source=kind==='signs'?STYLE_SOURCE_IDS.TRAFFIC_SIGNS:STYLE_SOURCE_IDS.OBJECTS;
  assert.equal(f.state.view.map.items.length,0);assert(f.owned.includes(layer));
  assert.equal(layer.style.sprite,`https://widget.test/${kind}`);assert.equal(layer.style.sources[source].minzoom,14);assert.equal(layer.style.sources[source].maxzoom,14);
  assert(layer.style.sources[source].tiles[0].includes('access_token=fixture'));assert(!layer.style.sprite.includes('fixture'));
  assert.equal(layer.style.layers[0]['source-layer'],kind==='signs'?'traffic_sign':'point');assert.equal(layer.style.layers[0].layout['icon-size'].stops[0][1],.75);
  f.controller.sync(kind,true);await flush();assert(f.state.view.map.items.includes(layer));assert.equal(layer.opacity,.6);assert.equal(f.loading.at(-1)[2],layer);
  assert.equal(f.controller.layer(kind==='signs'?'objects':'signs'),null);
});
test('filter replacement preserves source data and retires only the old owned renderer',async()=>{
  const f=fixture();f.controller.sync('signs',true);const old=f.controller.layer('signs');old.style.metadata={custom:'preserve'};
  f.state.selection.signs=Object.freeze(['regulatory--stop--g1']);f.settings.signs.mode='highlight';f.settings.signs.labels=true;
  const layer=f.controller.filter('signs');await flush();assert(old.destroyed);assert.deepEqual(f.state.view.map.items,[layer]);assert.deepEqual(layer.style.metadata,{custom:'preserve'});
  assert.equal(layer.style.layers[0].filter,undefined);assert.deepEqual(layer.style.layers[0].paint['icon-opacity'],['case',['==',['get','value'],'regulatory--stop--g1'],1,.2]);
  assert.deepEqual(layer.style.layers[1].filter,['==',['get','value'],'regulatory--stop--g1']);assert.equal(layer.style.layers[1].minzoom,18);
  assert.deepEqual(f.state.selection.signs,['regulatory--stop--g1']);assert.equal(f.errors.length,0);
});
test('All, None and multiple categories remain distinct through toggling and view transfer',()=>{
  const f=fixture();f.controller.sync('objects',true);f.state.selection.objects=[];const none=f.controller.filter('objects');assert.deepEqual(none.style.layers[0].filter,['in',['get','value'],['literal',[]]]);
  f.controller.sync('objects',false);assert.equal(f.state.view.map.items.length,0);f.controller.sync('objects',true);assert.deepEqual(f.controller.layer('objects').style.layers[0].filter,['in',['get','value'],['literal',[]]]);
  f.state.selection.objects=['A','B'];f.controller.filter('objects');const oldMap=f.state.view.map,old=f.controller.layer('objects');f.state.view={map:map(),destroyed:false};f.controller.sync('objects',true);
  assert(old.destroyed);assert.equal(oldMap.items.length,0);assert.deepEqual(f.controller.layer('objects').style.layers[0].filter,['in',['get','value'],['literal',['A','B']]]);
  f.state.selection.objects=null;f.controller.filter('objects');assert.equal(f.controller.layer('objects').style.layers[0].filter,undefined);
});
for(const reason of ['replacement','view','map','reset','disabled','disposed']) test('late appearance work is ignored after '+reason,async()=>{
  const f=fixture(),layer=f.controller.initialize('signs');layer.pending=deferred();const pending=f.controller.applyAppearance('signs');
  if(reason==='replacement')f.controller.initialize('signs');if(reason==='view')f.state.view={map:map()};if(reason==='map')f.state.view.map=map();if(reason==='reset')f.controller.reset('signs');if(reason==='disabled')f.controller.sync('signs',false);if(reason==='disposed')f.state.disposed=true;
  layer.pending.resolve();await pending;assert.equal(layer.writes.length,0);assert.equal(f.errors.length,0);
});
test('appearance reads latest settings after load without rebuilding or touching the other type',async()=>{
  const f=fixture(),sign=f.controller.initialize('signs'),object=f.controller.initialize('objects');sign.pending=deferred();const pending=f.controller.applyAppearance('signs');f.settings.signs.scale=2;f.settings.signs.reduceOverlap=true;f.settings.signs.opacity=.4;f.controller.setOpacity('signs',.4);sign.pending.resolve();await pending;
  assert.equal(sign.opacity,.4);assert.equal(object.opacity,1);assert.equal(object.writes.length,0);assert.equal(f.created.length,2);assert.equal(sign.writes[0][1]['icon-size'].stops[0][1],1);assert.equal(sign.writes[0][1]['icon-allow-overlap'],false);assert.equal(sign.writes[0][1]['icon-ignore-placement'],false);
});
test('clear preserves borrowed layers and supports a fresh reopen',()=>{
  const f=fixture(),borrowed=new Layer({id:LAYER_IDS.TRAFFIC_SIGNS_VT,style:{layers:[]}});f.state.view.map.add(borrowed);f.controller.sync('signs',true);f.controller.sync('objects',true);const own=f.controller.layer('objects');f.controller.clear();assert(!borrowed.destroyed);assert(own.destroyed);assert.deepEqual(f.state.view.map.items,[borrowed]);assert.equal(f.controller.layer('signs'),null);f.state.view.map.remove(borrowed);f.controller.sync('signs',true);assert(f.controller.layer('signs'));assert.notEqual(f.controller.layer('signs'),borrowed);
});
test('failed replacement retains the old layer and reports one error',()=>{
  const f=fixture();f.controller.sync('signs',true);const old=f.controller.layer('signs'),map=f.state.view.map,add=map.add;let failed=false;map.add=function(layer){if(layer!==old&&!failed){failed=true;throw Error('add failed');}return add.call(this,layer);};
  assert.equal(f.controller.filter('signs'),null);assert.equal(f.controller.layer('signs'),old);assert(!old.destroyed);assert.deepEqual(map.items,[old]);assert(f.created.at(-1).destroyed);assert.equal(f.errors.length,1);
});
test('actual widget adapter supplies the correct sprite and native tile source for each kind',async()=>{
  const source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),sf=ts.createSourceFile('widget.tsx',source,99,true,4),widget=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='Widget');
  const names=['_detectionLayers','mapillaryTrafficSignsLayer','mapillaryObjectsLayer','initMapillaryTrafficSignsLayer','initMapillaryObjectsLayer'];
  const members=widget.members.filter(n=>n.name&&names.includes(n.name.getText(sf))).map(n=>n.getText(sf)).join('\n');
  const constants=load('utils/constants'),module={exports:{}};
  new Function('window','resolveSpriteSheet','DetectionLayerController','TILE_URLS','objectNameMap','module','exports',ts.transpileModule('export class Fixture{'+members+'}',{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText)({devicePixelRatio:1},async url=>({url}),DetectionLayerController,constants.TILE_URLS,{},module,module.exports);
  const w=new module.exports.Fixture(),view={map:map()},loading=[];
  Object.assign(w,{syncExplorerLayerControls(){},state:{jimuMapView:{view},signSpriteScale:1.5,objectSpriteScale:.75},ArcGISModules:{VectorTileLayer:Layer},accessToken:'fixture-token',spriteUrls:{TRAFFIC_SIGNS:'https://widget.test/signs',OBJECTS:'https://widget.test/objects'},_mapFeatureFilterCodes:new Map(),_detectionSignCodes:new Set(),_ownedMapResources:{ownLayer(){}},_mapSpriteLoading:{start:(...args)=>loading.push(args),clear(){}},_t:key=>key,showToast:()=>assert.fail('unexpected toast')});
  w.initMapillaryTrafficSignsLayer();w.initMapillaryObjectsLayer();
  assert.equal(w.mapillaryTrafficSignsLayer.style.sprite,w.spriteUrls.TRAFFIC_SIGNS);assert.equal(w.mapillaryObjectsLayer.style.sprite,w.spriteUrls.OBJECTS);
  assert.equal(w.mapillaryTrafficSignsLayer.style.sources[STYLE_SOURCE_IDS.TRAFFIC_SIGNS].tiles[0],constants.TILE_URLS.TRAFFIC_SIGNS+'?access_token=fixture-token');
  assert.equal(w.mapillaryObjectsLayer.style.sources[STYLE_SOURCE_IDS.OBJECTS].tiles[0],constants.TILE_URLS.OBJECTS+'?access_token=fixture-token');
  assert.equal(w.mapillaryTrafficSignsLayer.style.layers[0].layout['icon-size'].stops[0][1],.75);assert.equal(w.mapillaryObjectsLayer.style.layers[0].layout['icon-size'].stops[0][1],.375);
  w._detectionLayers.sync('signs',true);await flush();assert.equal(loading[0][0],'signs');assert.equal(loading[0][1],view);assert.equal(loading[0][2],w.mapillaryTrafficSignsLayer);
});

for (const kind of ['signs','objects']) test('native '+kind+' stops retain all manual scales across filters and appearance changes', async()=>{
  const f=fixture();
  f.controller.sync(kind,true);
  for(const scale of [.75,1,1.25,1.5,2]){
    f.settings[kind].scale=scale;
    await f.controller.applyAppearance(kind);
    const expected={base:1,stops:[16,18,20,24,28,32,36].map((px,i)=>[14+i,px*scale/32])};
    const size=()=>f.controller.layer(kind).style.layers[0].layout['icon-size'];
    assert.deepEqual(size(),expected);
    f.controller.filter(kind);
    assert.deepEqual(size(),expected);
  }
});

for(const kind of ['objects','signs']) test(kind+' falls back once and ignores obsolete failures',async()=>{
  const f=fixture();
  f.controller.sync(kind,true);
  const initial=f.controller.layer(kind);
  assert.equal(initial.style['sprite-format'],'webp');
  f.state.selection[kind]=['example'];
  f.settings[kind].opacity=.6;
  const current=f.controller.filter(kind);
  f.controller.usePng(kind,initial);
  assert.equal(f.controller.layer(kind),current);
  f.controller.usePng(kind,current);
  await flush();
  const fallback=f.controller.layer(kind);
  assert.notEqual(fallback,current);
  assert.equal(fallback.style['sprite-format'],undefined);
  assert.deepEqual(fallback.style.layers,current.style.layers);
  assert.equal(fallback.opacity,.6);
  f.controller.usePng(kind,fallback);
  assert.equal(f.controller.layer(kind),fallback);
  assert.equal(f.controller.filter(kind).style['sprite-format'],undefined);
  assert.equal(f.controller.initialize(kind==='signs'?'objects':'signs').style['sprite-format'],'webp');
});

for(const kind of ['signs','objects']) test(kind+' changes artwork only across manual size thresholds',async t=>{
  const utils=load('utils/spriteUtils'), requests=[], applied=[];
  t.mock.method(utils,'loadScaleSprites',async(base,ratio,png)=>{requests.push([base,ratio,png]);return {ratio};});
  const f=fixture(), layer=f.controller.initialize(kind);
  layer.setSpriteSource=async source=>{applied.push(source.spriteSource1x.ratio);return {};};
  f.controller.sync(kind,true);await flush();
  for(const scale of [.75,1,1.25,1.5,2,1.5,1.25,1]){
    f.settings[kind].scale=scale;
    await f.controller.applyAppearance(kind);
  }
  assert.deepEqual(requests,[2,1].map(r=>['https://widget.test/'+kind,r,false]));
  assert.deepEqual(applied,[2,1]);
  assert.deepEqual(f.state.view.map.items,[layer]);
});

test('rapid changes discard stale artwork and failed downloads leave the layer intact',async t=>{
  const pending=deferred(), applied=[], f=fixture(), layer=f.controller.initialize('signs');
  const mock=t.mock.method(load('utils/spriteUtils'),'loadScaleSprites',()=>pending.promise);
  t.mock.method(console,'warn',()=>{});
  layer.setSpriteSource=async source=>{applied.push(source);return {};};
  f.controller.sync('signs',true);await flush();
  f.settings.signs.scale=2;
  const first=f.controller.applyAppearance('signs');await flush();
  f.settings.signs.scale=1;await f.controller.applyAppearance('signs');
  pending.resolve({});await first;
  assert.equal(mock.mock.callCount(),1);
  mock.mock.mockImplementation(async()=>{throw Error('offline');});
  f.settings.signs.scale=2;await f.controller.applyAppearance('signs');
  assert.equal(mock.mock.callCount(),2);
  assert.deepEqual(applied,[]);
  assert.deepEqual(f.state.view.map.items,[layer]);
});

test('high-density screens keep native 2x artwork',async t=>{
  const previous=global.window;
  global.window={devicePixelRatio:1.25};
  t.after(()=>{if(previous===undefined)delete global.window;else global.window=previous;});
  const mock=t.mock.method(load('utils/spriteUtils'),'loadScaleSprites',async()=>({}));
  const f=fixture(),layer=f.controller.initialize('objects');
  layer.setSpriteSource=async()=>({});
  f.controller.sync('objects',true);await flush();
  f.settings.objects.scale=2;await f.controller.applyAppearance('objects');
  assert.equal(mock.mock.callCount(),0);
});

for(const kind of ['signs','objects']) test(kind+' only writes changed layouts and repairs drift',async()=>{
  const f=fixture(),a=f.controller.initialize(kind);
  f.controller.sync(kind,true);await flush();
  await f.controller.applyAppearance(kind);
  assert.equal(a.writes.length,0);
  f.settings[kind].scale=1.5;await f.controller.applyAppearance(kind);
  await f.controller.applyAppearance(kind);
  assert.equal(a.writes.length,1);
  f.settings[kind].reduceOverlap=true;await f.controller.applyAppearance(kind);
  assert.equal(a.writes.length,2);
  const b=f.controller.filter(kind);await flush();
  f.controller.sync(kind,false);f.controller.sync(kind,true);await flush();
  assert.equal(b.writes.length,0);
  const layout=b.style.layers[0].layout;
  layout['icon-size'].stops[2][1]=99;
  layout['icon-offset']=[3,4];
  await f.controller.applyAppearance(kind);
  assert.equal(b.writes.length,1);
  assert.equal(b.writes[0][1]['icon-size'].stops[2][1],20*1.5/32);
  assert.deepEqual(b.writes[0][1]['icon-offset'],[3,4]);
});

test('unchanged layout still retries a failed artwork upgrade',async t=>{
  const f=fixture(),a=f.controller.initialize('signs');
  let attempts=0,applied=0;
  t.mock.method(console,'warn',()=>{});
  t.mock.method(load('utils/spriteUtils'),'loadScaleSprites',async()=>{
    if(++attempts===1)throw Error('offline');
    return {};
  });
  a.setSpriteSource=async()=>{applied++;return {};};
  f.controller.sync('signs',true);await flush();
  f.settings.signs.scale=2;
  await f.controller.applyAppearance('signs');
  await f.controller.applyAppearance('signs');
  assert.equal(attempts,2);assert.equal(applied,1);assert.equal(a.writes.length,1);
});

function editable(kind){
  const f=fixture();f.state.view.type='2d';
  f.controller.sync(kind,true);
  const layer=f.controller.layer(kind),edits=[];
  let live=structuredClone(layer.style.layers[0]);
  layer.loaded=true;
  layer.getStyleLayer=()=>structuredClone(live);
  layer.setStyleLayer=(next,index)=>{assert.equal(index,0);edits.push(next);live=structuredClone(next);};
  return {f,layer,edits};
}
for(const kind of ['signs','objects'])test(kind+' reuses the loaded 2D sprite through six filter states',async t=>{
  const {f,layer,edits}=editable(kind);
  const loadPair=t.mock.method(load('utils/spriteUtils'),'loadScaleSprites',async()=>({}));
  layer.setSpriteSource=async()=>({});
  f.settings[kind].scale=2;await flush();
  for(const codes of [['alpha'],['alpha','beta'],[],null,['gamma'],null]){
    f.state.selection[kind]=codes;
    assert.equal(f.controller.filter(kind),layer);await flush();
    const style=layer.getStyleLayer();
    if(codes===null)assert.equal(style.filter,undefined);
    else if(codes.length===1)assert.deepEqual(style.filter,['==',['get','value'],codes[0]]);
    else assert.deepEqual(style.filter,['in',['get','value'],['literal',codes]]);
  }
  assert.equal(edits.length,6);
  f.controller.filter(kind);await flush();assert.equal(edits.length,6);
  f.settings[kind].mode='highlight';f.state.selection[kind]=['gamma'];
  f.controller.filter(kind);await flush();
  assert.equal(layer.getStyleLayer().paint['icon-opacity'][0],'case');
  assert.equal(f.created.length,1);assert.equal(f.loading.length,1);
  assert.equal(loadPair.mock.callCount(),1);assert.equal(layer.destroyed,false);
});
for(const reason of ['3d','labels','loading','png','reject'])test('filter replacement fallback for '+reason,async()=>{
  const {f,layer}=editable('signs');await flush();
  f.state.selection.signs=['alpha'];
  if(reason==='3d')f.state.view.type='3d';
  if(reason==='labels')f.settings.signs.labels=true;
  if(reason==='loading')layer.loaded=false;
  if(reason==='reject')layer.setStyleLayer=()=>{throw Error('unsupported');};
  if(reason==='png')f.controller.usePng('signs',layer);else f.controller.filter('signs');
  const replacement=f.controller.layer('signs');
  assert.notEqual(replacement,layer);assert(layer.destroyed);
  assert.deepEqual(replacement.style.layers[0].filter,['==',['get','value'],'alpha']);
  if(reason==='png')assert.equal(replacement.style['sprite-format'],undefined);
  if(reason==='labels')assert.equal(replacement.style.layers.length,2);
});

for(const kind of ['signs','objects']) test(kind+' waits for source acceptance and uses the last requested scale',async t=>{
  const pair=deferred(),accepted=deferred(),f=fixture(),layer=f.controller.initialize(kind);
  const loader=t.mock.method(load('utils/spriteUtils'),'loadScaleSprites',()=>pair.promise);
  layer.setSpriteSource=()=>accepted.promise;
  f.controller.sync(kind,true);await flush();
  f.settings[kind].scale=1.5;
  const first=f.controller.applyAppearance(kind);await flush();
  f.settings[kind].scale=2;
  const second=f.controller.applyAppearance(kind);await flush();
  assert.equal(loader.mock.callCount(),1);assert.equal(layer.writes.length,0);
  pair.resolve({});await flush();assert.equal(layer.writes.length,0);
  accepted.resolve({});await Promise.all([first,second]);
  assert.equal(layer.writes.length,1);
  assert.equal(layer.writes[0][1]['icon-size'].stops.at(-1)[1],72/32);
});

test('two second deadline allows sizing and a late source still upgrades without a second layout',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const pair=deferred(),f=fixture(),layer=f.controller.initialize('signs');
  t.mock.method(load('utils/spriteUtils'),'loadScaleSprites',()=>pair.promise);
  let accepted=0;
  layer.setSpriteSource=async()=>{accepted++;return {};};
  f.controller.sync('signs',true);await flush();
  f.settings.signs.scale=2;const work=f.controller.applyAppearance('signs');await flush();
  t.mock.timers.tick(1999);await flush();assert.equal(layer.writes.length,0);
  t.mock.timers.tick(1);await work;assert.equal(layer.writes.length,1);
  pair.resolve({});await flush();assert.equal(accepted,1);assert.equal(layer.writes.length,1);
});

test('closing during an upgrade defers the new size until reopening',async t=>{
  const pair=deferred(),f=fixture(),layer=f.controller.initialize('objects');
  t.mock.method(load('utils/spriteUtils'),'loadScaleSprites',()=>pair.promise);
  let accepted=0;layer.setSpriteSource=async()=>{accepted++;return {};};
  f.controller.sync('objects',true);await flush();
  f.settings.objects.scale=2;const work=f.controller.applyAppearance('objects');await flush();
  f.controller.sync('objects',false);pair.resolve({});await work;
  assert.equal(accepted,0);assert.equal(layer.writes.length,0);
  f.controller.sync('objects',true);await flush();await flush();
  assert.equal(accepted,1);assert.equal(layer.writes.length,1);
});

test('a busy layer view gets a bounded settle period before the source switch',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const f=fixture(),layer=f.controller.initialize('signs');
  f.controller.host.updating=()=>true;
  t.mock.method(load('utils/spriteUtils'),'loadScaleSprites',async()=>({}));
  let applied=0;layer.setSpriteSource=async()=>{applied++;return {};};
  f.controller.sync('signs',true);await flush();
  f.settings.signs.scale=2;const work=f.controller.applyAppearance('signs');await flush();
  for(let i=0;i<10;i++){assert.equal(applied,0);t.mock.timers.tick(40);await flush();}
  await work;assert.equal(applied,1);assert.equal(layer.writes.length,1);
});

test('click tolerance follows independent native icon curves and stays bounded',()=>{
  const f=fixture();
  f.settings.signs.scale=2;
  assert.equal(f.controller.pickRadius('signs',18.5),30);
  assert.equal(f.controller.pickRadius('signs',22),36);
  assert.equal(f.controller.pickRadius('objects',18.5),15);
  assert.equal(f.controller.pickRadius('objects',14),12);
});
