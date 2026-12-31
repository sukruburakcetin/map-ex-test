const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript'),root=path.resolve(__dirname,'..');
function compile(source,deps={}){const m={exports:{}};new Function(...Object.keys(deps),'module','exports',ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,jsxFactory:'jsx'}}).outputText)(...Object.values(deps),m,m.exports);return m.exports;}
const constants=compile(fs.readFileSync(root+'/src/utils/constants.ts','utf8')),urls=compile(fs.readFileSync(root+'/src/utils/widgetSpriteUrls.ts','utf8'),{require:()=>constants}).widgetSpriteUrls;
const assetRoot=root+'/src/runtime/assets',release=path.dirname(path.dirname(constants.SPRITE_ASSET_PATHS.TRAFFIC_SIGNS.replace('dist/runtime/assets/',''))),snapshotRoot=path.join(assetRoot,release),snapshot=JSON.parse(fs.readFileSync(snapshotRoot+'/SNAPSHOT.json','utf8'));
test('bundled normal/retina sprites match release hashes, PNG dimensions and every metadata rectangle',()=>{assert.equal(snapshot.commit,'9aa64280d622e90e92cfcb29f0e68567a0ab1e54');assert.equal(snapshot.files.length,12);assert.equal(new Set(snapshot.files.map(f=>f.path)).size,12);for(const entry of snapshot.files){const data=fs.readFileSync(path.join(snapshotRoot,entry.path));assert.equal(data.length,entry.bytes);assert.equal(crypto.createHash('sha256').update(data).digest('hex'),entry.sha256);if(entry.path.endsWith('.json')){const png=fs.readFileSync(path.join(snapshotRoot,entry.path.replace(/\.json$/,'.png')));assert(png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));const width=png.readUInt32BE(16),height=png.readUInt32BE(20),metadata=JSON.parse(data);assert.equal(Object.keys(metadata).length,entry.path.includes('package_signs/')?1543:51);for(const icon of Object.values(metadata)){for(const k of ['x','y','width','height'])assert(Number.isSafeInteger(icon[k]));assert(icon.x>=0&&icon.y>=0&&icon.width>0&&icon.height>0);assert(icon.x+icon.width<=width&&icon.y+icon.height<=height);if(icon.pixelRatio!=null)assert(icon.pixelRatio>0);}}}assert(fs.readFileSync(snapshotRoot+'/LICENSE','utf8').includes('MIT License'));assert(fs.readFileSync(snapshotRoot+'/NOTICE.md','utf8').includes('Mapillary'));});
test('assets resolve against widget context for nested, root-relative and cross-origin deployments',()=>{for(const [folder,page,expected]of [['widgets/map-ex/','https://app.test/portal/apps/experience/index.html','https://app.test/portal/apps/experience/widgets/map-ex/'],['/widgets/map-ex/','https://app.test/experience/?id=A','https://app.test/widgets/map-ex/'],['https://cdn.test/widgets/map-ex',undefined,'https://cdn.test/widgets/map-ex/'],['https://cdn.test/a%20b/widget/',undefined,'https://cdn.test/a%20b/widget/']]){const value=urls(folder,page);for(const kind of ['TRAFFIC_SIGNS','OBJECTS'])assert.equal(value[kind],expected+constants.SPRITE_ASSET_PATHS[kind]);assert(!JSON.stringify(value).includes('githubusercontent'));assert(!JSON.stringify(value).includes('access_token'));}for(const bad of [undefined,'','data:text/plain,test','https://user:password@cdn.test/widget/','https://cdn.test/widget/?token=secret'])assert.throws(()=>urls(bad,'https://app.test/'));});
const source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8'),sf=ts.createSourceFile('widget.tsx',source,99,true,4),cls=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='Widget');const selected=['spriteUrls','preloadTrafficSignOptions','preloadObjectOptions','preloadDetectionOptions','_detectionThumbnails','loadDetectionThumbnails'];const members=cls.members.filter(n=>n.name&&selected.includes(n.name.getText(sf))).map(n=>n.getText(sf)).join('\n');
for (const ratio of [1,1.15,1.25,2]) test('deferred thumbnails share map suffix at DPR '+ratio, async () => {
 const suffix=ratio>1.15?'@2x':'';
 const requests = [], images = [];
 const fetch = async url => {
  requests.push(url);
  assert(url.startsWith('https://widget.test/'));
  const relative = new URL(url).pathname.split('/dist/runtime/assets/')[1];
  return {ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(assetRoot,relative),'utf8'))};
 };
 const globals = {
  ...constants, window:{devicePixelRatio:ratio}, widgetSpriteUrls: urls,
  loadSpriteMetadata: compile(fs.readFileSync(root+'/src/utils/spriteUtils.ts','utf8'), {fetch}).loadSpriteMetadata,
  deferredSpriteThumbnails: url => async codes => {
   images.push(url);
   return new Map(codes.map(code => [code, 'data:image/png;base64,fixture']));
  },
  formatTrafficSignName: code => 'label:'+code, objectNameMap: {},
 };
 const Runtime=compile('export class Fixture{'+members+'}',globals).Fixture, w=new Runtime();
 w.props={context:{folderUrl:'https://widget.test/custom/map-ex/'}};
 w.state={};
 w.checkFiltersLoaded=()=>{};
 w.setState=(patch,callback)=>{Object.assign(w.state,patch);callback?.();};
 await w.preloadTrafficSignOptions();
 await w.preloadObjectOptions();
 assert.equal(requests.length,2);
 assert(requests.every(url=>url.includes('/dist/runtime/assets/sprites/mapillary-9aa64280d622/')&&url.endsWith(suffix+'.json')));
 assert.deepEqual(images,[]);
 assert.equal(w.state.trafficSignsOptions.length,1544);
 assert.equal(w.state.objectsOptions.length,52);
 assert.equal(w._detectionSignCodes.size,1543);
 assert.equal(w._detectionObjectCodes.size,51);
 assert(w.state.trafficSignsOptions.every(option=>option.iconUrl===null));
 assert.equal((await w.loadDetectionThumbnails('signs',['regulatory--stop--g1'],new AbortController().signal)).size,1);
 assert.equal((await w.loadDetectionThumbnails('objects',['test'],new AbortController().signal)).size,1);
 assert.deepEqual(images,[w.spriteUrls.TRAFFIC_SIGNS+suffix+'.webp',w.spriteUrls.OBJECTS+suffix+'.webp']);
});
test('selection callbacks resolve names with bundled metadata, with no GitHub fallback',async()=>{const callbacks={};function visit(n){if(ts.isJsxAttribute(n)&&['onTrafficSignsFilterChange','onObjectsFilterChange'].includes(n.name.getText(sf)))callbacks[n.name.getText(sf)]=n.initializer.expression.getText(sf);ts.forEachChild(n,visit);}visit(sf);assert.equal(Object.keys(callbacks).length,2);for(const [name,callback]of Object.entries(callbacks)){const requests=[],waits=[];const Fixture=compile('export class Fixture { handler='+callback+'; }',{DEFAULT_FILTER_LABELS:constants.DEFAULT_FILTER_LABELS,formatTrafficSignName:()=> 'Friendly',objectNameMap:{code:'Friendly'},loadSpriteMetadata:async url=>{requests.push(url);return {code:{x:0,y:0,width:32,height:32}};}}).Fixture,w=new Fixture();w.spriteUrls=urls('https://widget.test/widgets/map-ex/');w.state={jimuMapView:{}};w.setState=(patch,fn)=>{Object.assign(w.state,patch);waits.push(fn());};let code;w.filterTrafficSignsVTLayer=w.filterObjectsVTLayer=value=>code=value;await w.handler({value:'Friendly'});await Promise.all(waits);assert.equal(code,'code');assert.equal(requests.length,1);assert.equal(requests[0],(name==='onTrafficSignsFilterChange'?w.spriteUrls.TRAFFIC_SIGNS:w.spriteUrls.OBJECTS)+'.json');}assert(!source.includes('SPRITE_URLS'));assert(!fs.readFileSync(root+'/src/utils/constants.ts','utf8').includes('raw.githubusercontent.com'));});

test('missing metadata is reported as HTTP failure without parsing a Not Found body or retrying another host',async()=>{let requests=0,parses=0;const utils=fs.readFileSync(root+'/src/utils/spriteUtils.ts','utf8');const missing=compile(utils,{fetch:async()=>{requests++;return {ok:false,status:404,json:async()=>{parses++;throw new SyntaxError('Not Found');}};}}).loadSpriteMetadata;await assert.rejects(missing('https://widget.test/missing.json'),/HTTP 404/);assert.equal(requests,1);assert.equal(parses,0);const html=compile(utils,{fetch:async()=>({ok:true,json:async()=>{throw new SyntaxError('HTML');}})}).loadSpriteMetadata;await assert.rejects(html('https://widget.test/app.json'),/Invalid JSON sprite metadata/);for(const data of [null,[],42]){const invalid=compile(utils,{fetch:async()=>({ok:true,json:async()=>data})}).loadSpriteMetadata;await assert.rejects(invalid('https://widget.test/invalid.json'),/Invalid sprite metadata object/);}});

test('normal and retina catalogs preserve codes and 32 pixel logical sizes',()=>{
  for(const name of ['package_signs','package_objects']){
    const read=suffix=>JSON.parse(fs.readFileSync(path.join(snapshotRoot,name,name+suffix+'.json'),'utf8'));
    const normal=read(''), retina=read('@2x');
    assert.deepEqual(Object.keys(normal).sort(),Object.keys(retina).sort());
    for(const code of Object.keys(normal)){
      for(const [icon,ratio] of [[normal[code],1],[retina[code],2]]){
        assert.equal(icon.pixelRatio,ratio);
        assert.equal(icon.width,32*ratio);
        assert.equal(icon.height,32*ratio);
      }
    }
  }
});

test('twelve atlas files and the two sign variant directories ship',()=>{
  for(const name of ['package_objects','package_signs']){
    const dir=path.join(snapshotRoot,name);
    const names=snapshot.files.filter(f=>f.path.startsWith(name+'/')).map(f=>path.basename(f.path));
    if(name==='package_signs')names.push('flat','3d');
    assert.deepEqual(fs.readdirSync(dir).sort(),names.sort());
  }
});

test('CSS thumbnail coordinates cover both atlases, share pending requests and allow retry', async()=>{
  for(const name of ['package_signs','package_objects']){
    const base=path.join(snapshotRoot,name,name+'@2x');
    const metadata=JSON.parse(fs.readFileSync(base+'.json','utf8'));
    const png=fs.readFileSync(base+'.png'), width=png.readUInt32BE(16), height=png.readUInt32BE(20);
    const codes=Object.keys(metadata), images=[];
    class Image {
      constructor(){this.naturalWidth=width;this.naturalHeight=height;images.push(this);}
    }
    const {deferredSpriteThumbnails}=compile(fs.readFileSync(root+'/src/utils/spriteUtils.ts','utf8'),{Image});
    const load=deferredSpriteThumbnails(base+'.png',{...metadata,bad:{x:width,y:0,width:64,height:64}});
    const first=new AbortController(), second=new AbortController();
    assert.equal((await load(['unknown'],first.signal)).size,0);
    assert.equal(images.length,0);
    const failed=load(codes,first.signal);
    images[0].onerror(new Error('offline'));
    await assert.rejects(failed,/offline/);
    const stale=load(codes,first.signal), current=load([...codes,'bad'],second.signal);
    first.abort();
    assert.equal(images.length,2);
    images[1].onload();
    assert.equal((await stale).size,0);
    const result=await current;
    assert.equal(result.size,codes.length);
    for(const [code,icon] of result){
      const {x,y}=metadata[code];
      assert.deepEqual(icon,{url:base+'.png',column:x/64,row:y/64,columns:width/64,rows:height/64});
    }
    await load(codes.slice(0,40),second.signal);
    assert.equal(images.length,2);
  }
});

test('failed WebP resolves a shared PNG for map validation and CSS thumbnails', async()=>{
  const images=[];
  class Image {constructor(){this.naturalWidth=1024;this.naturalHeight=64;images.push(this)}}
  const api=compile(fs.readFileSync(root+'/src/utils/spriteUtils.ts','utf8'),{Image});
  const url='https://example.org/icons.webp';
  const load=api.deferredSpriteThumbnails(url,{a:{x:0,y:0,width:32,height:32}});
  const map=api.resolveSpriteSheet(url), css=load(['a'],new AbortController().signal);
  assert.equal(images.length,1);
  images[0].onerror(new Error('404'));
  await Promise.resolve();
  assert.equal(images[1].src,'https://example.org/icons.png');
  images[1].onload();
  assert.equal((await map).url,images[1].src);
  assert.equal((await css).get('a').url,images[1].src);
  assert.equal(images.length,2);
});
