const fs=require('fs'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;const helpers={exports:{}};new Function('module','exports',compile(fs.readFileSync(__dirname+'/../src/features/imagery/hoverBearingMetadata.ts','utf8')))(helpers,helpers.exports);const targetModule={exports:{}};new Function('module','exports',compile(fs.readFileSync(__dirname+'/../src/features/imagery/hoverBearingTarget.ts','utf8')))(targetModule,targetModule.exports);const src=fs.readFileSync(__dirname+'/../src/runtime/widget.tsx','utf8'),sf=ts.createSourceFile('widget.tsx',src,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),cls=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='Widget'),method=cls.members.find(n=>n.name?.getText(sf)==='updateTurboHover').getText(sf);
// Exercise the production cache contract; Map.has masked the v6.120 runtime crash.
const cacheSource=ts.createSourceFile('turboCoverageUtils.ts',fs.readFileSync(__dirname+'/../src/utils/turboCoverageUtils.ts','utf8'),ts.ScriptTarget.Latest,true);
const cacheClass=cacheSource.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='TurboMetadataCache');
const cacheModule={exports:{}};new Function('module','exports',compile(cacheClass.getText(cacheSource)))(cacheModule,cacheModule.exports);
const {TurboMetadataCache}=cacheModule.exports;
function setup(cached,status=200){
 const timers=[],shows=[],cards=[],urls=[];let calls=0,time=1000,nextTimer=0,pulses=0,respond=async()=>({id:'A',computed_compass_angle:45,is_pano:false});
 const cache=new TurboMetadataCache(32,300000,()=>time);if(cached)cache.set('A',cached);
 const schedule=(fn,delay)=>{const id=++nextTimer;timers.push({id,fn,delay});return id;};
 const cancel=id=>{const timer=timers.find(t=>t.id===id);if(timer)timer.cancelled=true;};
 const Runtime=new Function('performance','clearTimeout','hoverBearingImageId','distanceMeters','needsHoverBearingMetadata','mergeHoverBearingMetadata','hoverPreviewBearing','HoverBearingSector','setTimeout','graphRequest','hasDecodedHoverImage','renderImageryHoverCard','positionImageryHoverCard','GRAPH_API','TURBO_LIMITS','ZOOM',compile('class Runtime{'+method+'}')+';return Runtime')({now:()=>time},cancel,targetModule.exports.hoverBearingImageId,()=>0,helpers.exports.needsHoverBearingMetadata,helpers.exports.mergeHoverBearingMetadata,helpers.exports.hoverPreviewBearing,class{show(...args){shows.push(args)}clear(){}},schedule,async (_,url)=>{urls.push(url);calls++;return{ok:status===200,status,json:()=>respond()}},()=>false,(...args)=>cards.push(args),()=>{},{BASE:'https://example.com'},{hoverDetailsDelayMs:1},{TILE_FETCH:14});
 const w=new Runtime();w._owned=value=>value;w.state={turboModeActive:true,jimuMapView:{view:{container:{getBoundingClientRect:()=>({})}}}};w.accessToken='test';w._liveSequenceFrames={complete:null};w._hoverBearingHints=new targetModule.exports.HoverBearingHintCache();w.getTurboOrganizationId=()=>undefined;w.runSequenceBackground=(fn,signal)=>fn(signal);w.tooltipDiv={};w._turboMetadataCache=cache;w._turboHoverAnchor={};w._lastBearing=287;
 w.clearTurboHoverDetails=()=>{w._turboHoverInfoAbort?.abort();cancel(w._hoverTimeout);w._coverageFrameHoverTarget=null};w.showTurboHover=()=>pulses++;w.highlightSequenceOnVTL=()=>{};w.prepareCoverageFrameHover=()=>{};w._coverageSelectionTargets={hover(){}};w.coverageSelectionContext=()=>({});
 const graphic={attributes:{image_id:'A',turbo_representative:true},geometry:{}};
 return{w,graphic,shows,cards,cache,urls,timers,pulses:()=>pulses,calls:()=>calls,run:async()=>{await Promise.resolve();await Promise.resolve();let timer;while(timers.length){timer=timers.shift();if(!timer.cancelled)break;timer=undefined;}if(timer){time+=timer.delay;await timer.fn();}},response:fn=>respond=fn,advance:ms=>time+=ms};
}

test('existing card without bearing is enriched once and cone reuses cached result',async()=>{const x=setup({id:'A',thumb_256_url:'thumb'});x.w.updateTurboHover(x.graphic,0,0);await x.run();assert.equal(x.calls(),1);assert.equal(x.shows[0][1],45);assert.equal(x.cache.get('A').thumb_256_url,'thumb');x.w._currentHoveredFeatureId=null;x.w.updateTurboHover(x.graphic,0,0);await x.run();assert.equal(x.calls(),1)});
test('bearing received after pointer leave cannot create cone or update metadata cache',async()=>{const x=setup({id:'A'});let release;x.response(()=>new Promise(resolve=>release=resolve));x.w.updateTurboHover(x.graphic,0,0);const pending=x.run();await new Promise(r=>setImmediate(r));assert.equal(typeof release,'function');x.w._turboHoverInfoAbort.abort();release({id:'A',compass_angle:30});await pending;assert.equal(x.shows.length,0);assert.equal(x.cache.get('A').__hoverBearingLoaded,undefined)});
test('panorama with missing metadata has no invented heading and makes no request',async()=>{const x=setup({id:'A',is_pano:true,computed_compass_angle:null,compass_angle:null});x.w.updateTurboHover(x.graphic,0,0);await x.run();assert.equal(x.calls(),0);assert.equal(x.shows.length,0);assert.equal(x.cards.at(-1)[1].is_pano,true)});

for(const [type,zoom]of [['2d',7],['3d',8]])test(`${type} zoom ${zoom} uses the clicked nearby frame bearing instead of the line representative`,async()=>{const x=setup({id:'A',computed_compass_angle:10});x.w.state.jimuMapView.view.zoom=zoom;x.w.state.jimuMapView.view.type=type;x.graphic.attributes.sequence_id='sequence';x.graphic.geometry={longitude:-85.766008,latitude:37.606740};const target={key:'line',location:{lon:-85.766008,lat:37.606740}};x.w.prepareCoverageFrameHover=()=>x.w._coverageFrameHoverTarget=target;let lookups=0;x.w.ensureCoverageFrameLookup=()=>({resolve:async()=>{lookups++;return 'B'}});x.response(async()=>({id:'B',compass_angle:170,is_pano:false}));x.w.updateTurboHover(x.graphic,0,0);await x.run();assert.equal(lookups,1);assert(x.urls[0].includes('/B?'));assert.equal(x.shows[0][1],170);assert.equal(x.cache.get('A').computed_compass_angle,10);assert.equal(x.cache.get('B').compass_angle,170);assert.equal(x.w._currentHoveredFeatureId,'A')});
test('moving along one representative invalidates only old metadata while keeping its pulse identity',async()=>{const x=setup();x.w.state.jimuMapView.view.zoom=8;x.graphic.attributes.sequence_id='sequence';x.graphic.geometry={longitude:0,latitude:0};let release,key=0;const hints=['B','C'];x.w.prepareCoverageFrameHover=()=>x.w._coverageFrameHoverTarget={key:String(++key),location:{lon:key,lat:0}};x.w.ensureCoverageFrameLookup=()=>({resolve:async(_v,_s,p)=>p.lon===1?new Promise(r=>release=r):hints[1]});x.response(async()=>({id:'C',computed_compass_angle:210,is_pano:false}));x.w.updateTurboHover(x.graphic,0,0);const first=x.run();await new Promise(r=>setImmediate(r));assert.equal(typeof release,'function');x.w.updateTurboHover(x.graphic,1,0);await x.run();release('B');await first;assert.equal(x.calls(),1);assert(x.urls[0].includes('/C?'));assert.equal(x.shows.length,1);assert.equal(x.shows[0][1],210);assert.equal(x.w._currentHoveredFeatureId,'A')});

function regional(x){x.w.state.jimuMapView.view.zoom=8;x.graphic.attributes.sequence_id='sequence';x.graphic.geometry={longitude:1,latitude:2};const target={key:'line',location:{lon:1,lat:2}};x.w.prepareCoverageFrameHover=()=>x.w._coverageFrameHoverTarget=target;return target;}
test('ready regional card and bearing appear synchronously without a timer, lookup or request',()=>{const x=setup({id:'A',compass_angle:10});regional(x);x.cache.set('B',{id:'B',compass_angle:170,thumb_256_url:'thumb-B'});x.w._coverageFrameLookup={peek:()=> 'B'};x.w.ensureCoverageFrameLookup=()=>{throw Error('must not resolve a completed hint again')};x.w.updateTurboHover(x.graphic,0,0);assert.equal(x.pulses(),1);assert.equal(x.shows[0][1],170);assert.equal(x.cards.at(-1)[1].id,'B');assert.equal(x.timers.length,0);assert.equal(x.calls(),0)});
test('partial cached card is immediate but only missing metadata waits for dwell',async()=>{const x=setup();regional(x);x.cache.set('B',{id:'B',thumb_256_url:'thumb-B'});x.w._coverageFrameLookup={peek:()=> 'B'};x.response(async()=>({id:'B',compass_angle:190}));x.w.updateTurboHover(x.graphic,0,0);assert.equal(x.cards[0][1].id,'B');assert.equal(x.shows.length,0);assert.equal(x.calls(),0);assert.equal(x.timers[0].delay,150);await x.run();assert.equal(x.calls(),1);assert.equal(x.shows[0][1],190)});
test('cold regional targets keep the immediate pulse and one dwell before resolving',async()=>{const x=setup({id:'A',compass_angle:10});regional(x);let lookups=0;x.w.ensureCoverageFrameLookup=()=>({resolve:async()=>{lookups++;return 'B'}});x.response(async()=>({id:'B',compass_angle:170}));x.w.updateTurboHover(x.graphic,0,0);assert.equal(x.pulses(),1);assert.equal(x.calls(),0);assert.equal(lookups,0);assert.equal(x.shows.length,0);assert.equal(x.timers[0].delay,150);await x.run();assert.equal(lookups,1);assert.equal(x.calls(),1);assert.equal(x.timers.length,0);assert.equal(x.shows[0][1],170)});
test('leaving during partial enrichment cancels its timer without a request',async()=>{const x=setup();regional(x);x.cache.set('B',{id:'B',thumb_256_url:'thumb-B'});x.w._coverageFrameLookup={peek:()=> 'B'};x.w.updateTurboHover(x.graphic,0,0);x.w.clearTurboHoverDetails();await x.run();assert.equal(x.calls(),0);assert.equal(x.shows.length,0)});
test('local-route cached hints bypass scans but unrelated tile hints cannot replace their policy',()=>{const x=setup();regional(x);const frames=[{id:'B',lon:1,lat:2}];x.w.state.sequenceId='sequence';x.w.state.sequenceImages=frames;x.w._liveSequenceFrames.complete=frames;x.cache.set('B',{id:'B',compass_angle:170});x.w._coverageFrameLookup={peek(){throw Error('tile hint must not replace active route policy')}};x.w._hoverBearingHints.remember(x.w.state.jimuMapView.view,frames,JSON.stringify(['sequence',1,2]),'B');x.w.updateTurboHover(x.graphic,0,0);assert.equal(x.shows[0][1],170);assert.equal(x.timers.length,0);assert.equal(x.calls(),0)});

// An individual point must reach preview scheduling at every interactive zoom,
// even when no metadata exists yet. Warm revisits must not introduce another dwell.
for(const type of ['2d','3d'])for(const zoom of [16.2,19.9])test(`${type} zoom ${zoom}: real metadata cache permits cold hover and immediate warm revisit`,async()=>{
 const x=setup();x.w.state.jimuMapView.view.type=type;x.w.state.jimuMapView.view.zoom=zoom;
 x.graphic.attributes.turbo_representative=false;
 assert.equal(typeof x.cache.has,'undefined');
 assert.doesNotThrow(()=>x.w.updateTurboHover(x.graphic,100,100));
 assert.equal(x.pulses(),1);assert.equal(x.calls(),0);assert.equal(x.timers.length,1);
 await x.run();assert.equal(x.calls(),1);assert.equal(x.shows[0][1],45);
 x.w._currentHoveredFeatureId=null;
 x.w.updateTurboHover(x.graphic,100,100);
 assert.equal(x.timers.length,0);assert.equal(x.shows.length,2);assert.equal(x.calls(),1);
});
test('expired production metadata is refreshed instead of treated as a warm hover',async()=>{
 const x=setup({id:'A',compass_angle:10});x.graphic.attributes.turbo_representative=false;
 x.advance(300001);x.w.updateTurboHover(x.graphic,0,0);
 assert.equal(x.shows.length,0);assert.equal(x.timers.length,1);
 await x.run();assert.equal(x.calls(),1);assert.equal(x.shows[0][1],45);
});

for (const type of ['2d', '3d']) for (const zoom of [3, 8, 13.99]) {
 test(`${type} zoom ${zoom}: overview panorama keeps its card without a bearing arrow`, () => {
  const x = setup({ id: 'A', is_pano: true, computed_compass_angle: 132 });
  Object.assign(x.w.state.jimuMapView.view, { type, zoom });
  x.w.mapillaryViewer = {};
  x.w._currentImageBearing = { read() { assert.fail('No heading read for a low-zoom panorama'); } };
  x.w.updateTurboHover(x.graphic, 0, 0);
  assert.equal(x.shows.length, 0);
  assert.equal(x.cards.at(-1)[1].is_pano, true);
  assert.equal(x.pulses(), 1);
  assert.equal(x.calls(), 0);
  assert.equal(x.timers.length, 0);
 });
}
test('cold panorama metadata keeps the existing single dwell and request at low zoom', async () => {
 const x = setup();
 Object.assign(x.w.state.jimuMapView.view, { type: '2d', zoom: 3 });
 x.response(async () => ({ id: 'A', is_pano: true, computed_compass_angle: 201 }));
 x.w.updateTurboHover(x.graphic, 0, 0);
 assert.equal(x.calls(), 0);
 assert.equal(x.timers.length, 1);
 await x.run();
 assert.equal(x.calls(), 1);
 assert.equal(x.shows.length, 0);
 assert.equal(x.cards.at(-1)[1].computed_compass_angle, 201);
});
test('a close panorama response arriving after zoom-out cannot show an arrow', async () => {
 const x = setup();
 x.w.state.jimuMapView.view.zoom = 14;
 x.graphic.attributes.turbo_representative = false;
 let release;
 x.response(() => new Promise(resolve => { release = resolve; }));
 x.w.updateTurboHover(x.graphic, 0, 0);
 const pending = x.run();
 while (!release) await new Promise(resolve => setImmediate(resolve));
 x.w.state.jimuMapView.view.zoom = 13.99;
 release({ id: 'A', is_pano: true, computed_compass_angle: 201 });
 await pending;
 assert.equal(x.shows.length, 0);
 assert.equal(x.cards.at(-1)[1].is_pano, true);
});
test('ordinary photo hover keeps its low-zoom bearing policy', () => {
 const x = setup({ id: 'A', is_pano: false, compass_angle: 70 });
 x.w.state.jimuMapView.view.zoom = 3;
 x.w.updateTurboHover(x.graphic, 0, 0);
 assert.deepEqual(x.shows[0].slice(1), [70, undefined, undefined]);
});

test('cold regional lookup shows an honest placeholder before awaiting frame identity',async()=>{const x=setup();regional(x);let release;x.w.ensureCoverageFrameLookup=()=>({resolve:()=>new Promise(r=>release=r)});x.response(async()=>({id:'B',compass_angle:170}));x.w.updateTurboHover(x.graphic,0,0);const work=x.run();await new Promise(r=>setImmediate(r));assert.equal(typeof release,'function');assert.equal(x.cards[0][1],null);assert.equal(x.cards[0][3],true);assert.equal(x.calls(),0);assert.equal(x.shows.length,0);release('B');await work;assert.equal(x.calls(),1);assert.equal(x.shows[0][1],170);});
test('failed regional identity resolution settles the placeholder as unavailable',async()=>{const x=setup();regional(x);x.w.ensureCoverageFrameLookup=()=>({resolve:async()=>undefined});x.w.updateTurboHover(x.graphic,0,0);await x.run();assert.equal(x.cards[0][3],true);assert.equal(x.cards.at(-1)[3],false);assert.equal(x.calls(),0);assert.equal(x.shows.length,0);});
test('hover enrichment explicitly uses interactive queue priority',async()=>{const x=setup();let priority;x.w.runSequenceBackground=(work,signal,p)=>{priority=p;return work(signal);};x.w.updateTurboHover(x.graphic,0,0);await x.run();assert.equal(priority,'hover');assert.equal(x.calls(),1);});

test('matching open panorama uses its current confirmed heading and shared override', () => {
 const x = setup({ id: 'A', is_pano: true, computed_compass_angle: 87.38 });
 x.w.state.jimuMapView.view.zoom = 14;
 x.graphic.attributes.turbo_representative = false;
 x.w.state.imageId = 'A';
 const viewer = x.w.mapillaryViewer = {};
 let heading;
 x.w._currentImageBearing = { read: (candidate, id) => candidate === viewer && id === 'A' ? heading : undefined };
 x.w.updateTurboHover(x.graphic, 0, 0);
 const [, capture, minimumZoom, read] = x.shows[0];
 assert.equal(capture, 87.38);
 assert.equal(minimumZoom, 14);
 assert.equal(read(), undefined);
 heading = 262.4;
 assert.equal(read(), 262.4);
 x.w._sharedStartupBearing = 0;
 assert.equal(read(), 0);
 x.w.state.imageId = 'B';
 assert.equal(read(), undefined);
 x.w.state.imageId = 'A';
 x.w.mapillaryViewer = {};
 assert.equal(read(), undefined);
 assert.equal(x.calls(), 0);
});

test('regional bearing does not draw a panorama arrow at another frame’s anchor',()=>{
 const x=setup();regional(x);
 x.cache.set('B',{id:'B',is_pano:true,computed_compass_angle:170});
 x.w._coverageFrameLookup={peek:()=> 'B'};
 x.w.updateTurboHover(x.graphic,0,0);
 assert.equal(x.shows.length,0);
 assert.equal(x.cards.at(-1)[1].id,'B');
 assert.equal(x.calls(),0);
});

test('nearby pixels can start before complete metadata, while panorama and sequence still resolve',async()=>{
 const x=setup();x.w.state.jimuMapView.view.zoom=16;x.graphic.attributes.turbo_representative=false;
 x.w._nearbyDiscovery={preview:id=>({id,thumb_256_url:'https://example.test/a',compass_angle:100})};
 let finish;x.response(()=>new Promise(r=>{finish=r}));
 x.w.updateTurboHover(x.graphic,0,0);
 assert.equal(x.cards.length,0);
 const task=x.run();await new Promise(r=>setImmediate(r));
 assert.equal(x.cards.at(-1)?.[1]?.thumb_256_url,'https://example.test/a');
 assert.equal(x.shows.length,0);
 finish({id:'A',is_pano:false,computed_compass_angle:45,sequence:'S'});await task;
 assert.equal(x.calls(),1);assert.equal(x.cache.get('A').sequence,'S');
 assert.equal(x.shows.length,1);
});

for(const order of ['pending','complete','cancelled'])test('regional fallback shares one exact-ID request when '+order,async()=>{
 const x=setup();regional(x);x.graphic.attributes.image_id='123';
 let frame,respond;
 x.w.ensureCoverageFrameLookup=()=>({resolve:()=>new Promise(r=>{frame=r})});
 x.response(()=>new Promise(r=>{respond=r}));
 const flush=()=>new Promise(r=>setImmediate(r));
 x.w.updateTurboHover(x.graphic,0,0);
 const main=x.run();await flush();
 assert.equal(x.timers[0].delay,1150);
 const fallback=x.run();await flush();
 assert.equal(x.calls(),1);
 const data={id:'123',thumb_256_url:'https://example.test/a',sequence:'sequence',computed_compass_angle:13};
 if(order==='complete'){respond(data);await fallback;}
 frame('123');await flush();
 if(order==='cancelled')x.w.clearTurboHoverDetails();
 respond(data);await Promise.all([main,fallback]);
 assert.equal(x.calls(),1);
 if(order==='cancelled'){assert.equal(x.cache.get('123'),undefined);assert.equal(x.shows.length,0);}
 else {assert.equal(x.cache.get('123').sequence,'sequence');assert.equal(x.shows.length,1);}
});

for(const delay of [70,120,200])test('point hover applies '+delay+' ms only to uncached details',async()=>{
 const x=setup();x.w.state.jimuMapView.view.zoom=16;x.graphic.attributes.turbo_representative=false;
 x.w.updateTurboHover(x.graphic,1,1,delay);
 assert.equal(x.timers.length,1);assert.equal(x.timers[0].delay,delay);
 assert.equal(x.pulses(),1);assert.equal(x.calls(),0);
 await x.run();assert.equal(x.calls(),1);
 const warm=setup({id:'A',compass_angle:12,thumb_256_url:'a'});
 warm.w.state.jimuMapView.view.zoom=16;warm.graphic.attributes.turbo_representative=false;
 warm.w.updateTurboHover(warm.graphic,1,1,delay);
 assert.equal(warm.timers.length,0);assert.equal(warm.calls(),0);assert.equal(warm.cards.length,1);
 const cancelled=setup();cancelled.w.state.jimuMapView.view.zoom=16;cancelled.graphic.attributes.turbo_representative=false;
 cancelled.w.updateTurboHover(cancelled.graphic,1,1,delay);
 cancelled.w.clearTurboHoverDetails();await cancelled.run();assert.equal(cancelled.calls(),0);
});

test('a warmed regional identity releases a complete cached card before dwell without another request',async()=>{
 const x=setup();const target=regional(x);target.lookup=Promise.resolve('B');
 x.cache.set('B',{id:'B',thumb_256_url:'b',compass_angle:32});
 x.w.updateTurboHover(x.graphic,0,0);await new Promise(r=>setImmediate(r));
 assert.equal(x.cards.at(-1)?.[1]?.id,'B');assert.equal(x.calls(),0);
 await x.run();assert.equal(x.shows.length,1);assert.equal(x.calls(),0);
});
for(const reason of ['cold','wrong','leave','changed','rejected','partial'])test('early frame guard '+reason,async()=>{
 const x=setup();const target=regional(x);
 target.lookup=reason==='rejected'?Promise.reject(Error('offline')):Promise.resolve('B');
 if(reason!=='cold')x.cache.set('B',{id:reason==='wrong'?'C':'B',thumb_256_url:'b',compass_angle:reason==='partial'?undefined:15});
 x.w.updateTurboHover(x.graphic,0,0);
 if(reason==='leave')x.w.clearTurboHoverDetails();
 if(reason==='changed')x.w._coverageFrameHoverTarget={};
 await new Promise(r=>setImmediate(r));assert.equal(x.cards.length,0);assert.equal(x.calls(),0);
 if(reason==='cold'){x.response(async()=>({id:'B',thumb_256_url:'b',compass_angle:32}));await x.run();assert.equal(x.calls(),1);}
});

for (const change of ['same','different','sequence','revision','token','unknown','leave']) {
 test('regional request ownership on '+change, async()=>{
  const x=setup();regional(x);
  let hint='B', next=0, release;
  x.w._turboRequestCount=1;
  x.w._coverageFrameLookup={peek:()=>hint};
  x.w.prepareCoverageFrameHover=()=>x.w._coverageFrameHoverTarget={
    key:String(++next), sequenceId:x.graphic.attributes.sequence_id, location:{lon:next/100000,lat:1}
  };
  x.response(()=>new Promise(r=>{release=r}));
  x.w.updateTurboHover(x.graphic,1,1);
  const first=x.run();await new Promise(r=>setImmediate(r));
  const owner=x.w._turboHoverInfoAbort;
  if(change==='different')hint='C';
  if(change==='sequence')x.graphic.attributes.sequence_id='other';
  if(change==='revision')x.w._turboRequestCount++;
  if(change==='token')x.w.accessToken='replacement';
  if(change==='unknown')hint=undefined;
  x.w.updateTurboHover(x.graphic,2,1);
  if(change==='leave')x.w.clearTurboHoverDetails();
  assert.equal(owner.signal.aborted,change!=='same');
  release({id:'B',compass_angle:21,thumb_256_url:'b'});await first;
  assert.equal(x.calls(),1);
  assert.equal(x.shows.length,change==='same'?1:0);
  assert.equal(x.w._regionalMetadata,undefined);
  assert.equal(!!x.cache.get('B'),change==='same');
 });
}

test('HTTP 400 retains numeric Graph codes only',async()=>{
 const x=setup({id:'A',captured_at:100},400);
 x.w.state.jimuMapView.view.zoom=16;x.graphic.attributes.turbo_representative=false;
 x.response(async()=>({error:{code:100,error_subcode:33,message:'private'}}));
 const warn=console.warn,logs=[];
 try{
  console.warn=msg=>logs.push(msg);
  x.w.updateTurboHover(x.graphic,1,1,120);await x.run();
 }finally{console.warn=warn}
 assert.deepEqual(logs,['[Mapillary] Hover preview: image details HTTP 400 code=100 subcode=33']);
 assert.equal(x.calls(),1);
});

test('cached regional fallback keeps its 250 ms deadline without fetching',async()=>{
 const x=setup();regional(x);x.graphic.attributes.image_id='123';
 x.cache.set('123',{id:'123',thumb_256_url:'cached'});
 let frame;
 x.w.ensureCoverageFrameLookup=()=>({resolve:()=>new Promise(r=>{frame=r})});
 x.w.updateTurboHover(x.graphic,0,0);
 const main=x.run();await new Promise(r=>setImmediate(r));
 assert.equal(x.timers[0].delay,100);
 await x.run();assert.equal(x.calls(),0);
 assert.equal(x.cards.at(-1)[1].id,'123');
 x.w.clearTurboHoverDetails();frame('B');await main;
});

test('missing artwork expires independently and rechecks only on another hover',async()=>{
 const x=setup();
 const visit=async()=>{x.w._currentHoveredFeatureId=null;x.w.updateTurboHover(x.graphic,0,0);await x.run()};
 await visit();assert.equal(x.calls(),1);
 x.advance(29000);await visit();assert.equal(x.calls(),1);
 x.advance(2000);assert.equal(x.calls(),1);
 x.response(async()=>({id:'A',thumb_1024_url:'restored'}));
 await visit();assert.equal(x.calls(),2);assert.equal(x.cache.get('A').thumb_256_url,'restored');
 x.advance(31000);await visit();assert.equal(x.calls(),2);
});

test('a current missing standard preview forwards exact evidence with no extra Graph request',async()=>{
 const x=setup(),observations=[];
 x.w._captureAvailability={observe:(...args)=>observations.push(args),reason:()=> 'metadata'};
 const data={id:'A',is_pano:false,thumb_256_url:null,thumb_1024_url:null};
 x.response(async()=>data);x.w.updateTurboHover(x.graphic,0,0);await x.run();
 assert.equal(x.calls(),1);assert.deepEqual(observations,[['A',data]]);
 assert.equal(x.cards.at(-1)[10],true);
});
