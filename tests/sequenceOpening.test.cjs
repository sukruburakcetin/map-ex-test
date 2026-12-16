const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,flush}=require('./helpers/sequenceOpeningFixture.cjs');
async function compare(work,options){const before=fixture(true,options),after=fixture(false,options);await work(before);await work(after);// The old English fixture has no explicit image-open discriminator.
 const expected=before.result();
 for(const patch of [expected.state,...expected.events.map(e=>e[1])]){
   if(typeof patch?.selectionError==='string')patch.selectionImageOpen=patch.selectionError==='Image is open, but map tracking could not load. Retry to refresh its location.';
 }
 assert.deepEqual(after.result(),expected);return after;}
const names=f=>f.events.map(e=>e[0]);
test('exact-image opening preserves image-first dispatch, state, metrics and route ordering',async()=>{const f=await compare(async f=>{const task=f.open('A','1',{lon:1,lat:2},true,false,10);await flush();assert(f.moves.has('1'));assert(!names(f).includes('route'));assert(!names(f).includes('metadata'));await f.complete();await task});assert.equal(f.w.state.imageId,'1');assert.equal(f.w.state.isLoading,false);assert(names(f).indexOf('move')<names(f).indexOf('route'));});
for(const field of ['originalLngLat','lngLat'])test(field+' supplies coordinates without metadata',async()=>{const f=await compare(async f=>{const p=f.open();await f.complete('1',{id:'1',[field]:{lng:3,lat:4}});await p});assert(!names(f).includes('metadata'));assert.equal(f.w._lastSuccessfulSelection.imageId,'1');});
test('metadata fallback starts after loading clears and retains the new image',async()=>{await compare(async f=>{const p=f.open();await f.complete('1',{id:'1'});assert.equal(f.w.state.isLoading,false);assert(!names(f).includes('route'));f.metadata.resolve({id:'1',lon:7,lat:8});await p;assert(names(f).includes('route'));});});
test('optional metadata failure preserves the opened image and exposes tracking retry',async()=>{const f=await compare(async f=>{const p=f.open();await f.complete('1',{id:'1'});f.metadata.reject(Error('metadata'));await p});assert.equal(f.w.state.imageId,'1');assert.match(f.w.state.selectionError,/Image is open/);assert.equal(f.w.state.selectionCanRetry,true);});
for(const status of [401,403,404,500,undefined])test('opening failure status '+status+' keeps recovery policy',async()=>{const f=await compare(async f=>{const p=f.open();await flush();f.moves.get('1').reject(Object.assign(Error('unavailable'),{status}));await p});assert.equal(f.w.state.imageId,null);assert.equal(f.w.state.selectionCanRetry,![401,403,404].includes(status));});
for(const cached of [false,true])test('failed opening restores prior selection and '+(cached?'completed':'partial')+' frames',async()=>{const f=await compare(async f=>{const route=f.warm();f.w._lastSuccessfulSelection.imageId='2';if(!cached)delete f.w.sequenceCoordsCache.A;const p=f.open('B','3');await flush();assert(f.events.some(e=>e[0]==='native-select'&&e[1]===null));f.moves.get('3').reject(Error('offline'));await p;assert.equal(f.w.state.imageId,'2');assert.equal(f.w._liveSequenceFrames.complete,cached?route:null)});assert.match(f.w.state.selectionError,/could not load/);});
for(const normal of [false,true])test((normal?'GIS overlay':'native')+' warm route reuses identity without route preparation',async()=>{await compare(async f=>{const route=f.warm(normal);f.w.state.isElevationProfileActive=true;const p=f.open('A','2',{lon:4,lat:5});await f.complete('2');await p;assert.equal(f.w._liveSequenceFrames.complete,route);assert(!names(f).includes('route'));assert(names(f).includes('markers'));assert(!names(f).includes('profile-clear'));});});
test('missing GIS overlay prevents route-reuse fast path',async()=>{await compare(async f=>{f.warm(true);f.w._activeSequenceOverlay.layer={};const p=f.open('A','2');await f.complete('2');await p;assert(names(f).includes('route'));});});
test('same image uses getImage instead of moveTo',async()=>{await compare(async f=>{f.warm();f.w._lastSuccessfulSelection.imageId='1';const p=f.open();await p;assert(names(f).includes('get-image'));assert(!names(f).includes('move'));});});
test('line pick resolves nearest locally and seeds the resolved identity',async()=>{await compare(async f=>{const p=f.open('A','representative',{lon:1,lat:2},true,true);await f.complete('resolved');await p;assert.equal(f.w.state.imageId,'resolved');assert(!names(f).includes('bbox'));});});
test('line fallback selects the minimum distance in the requested sequence',async()=>{await compare(async f=>{const p=f.open('A','representative',{lon:1,lat:2},true,true);await f.complete('closest');await p;assert.equal(f.w.state.imageId,'closest')},{nearest:null,candidates:[{sequenceId:'B',images:[{id:'wrong',dist:0}]},{sequenceId:'A',images:[{id:'far',dist:9},{id:'closest',dist:2}]}]});});
test('empty line fallback publishes failure without viewer dispatch',async()=>{const f=await compare(async f=>{await f.open('A','rep',{lon:1,lat:2},false,true)},{nearest:null});assert(!names(f).includes('move'));assert.equal(f.w.state.selectionCanRetry,true);});
test('invalid click coordinates skip nearest resolution and pulse prepublication',async()=>{await compare(async f=>{const p=f.open('A','1',{lon:NaN,lat:2},true,true);await f.complete();await p;assert(!names(f).includes('nearest'));assert.equal(f.events.filter(e=>e[0]==='pulse').length,2);});});
test('superseded SDK opening cannot overwrite the newer image or release its pause',async()=>{await compare(async f=>{const first=f.open();await flush();const second=f.open('B','2');await flush();await f.complete('1');await first;assert.equal(f.w.state.imageId,'2');assert.equal(f.w.state.isLoading,true);assert(!names(f).includes('route'));await f.complete('2');await second;assert.equal(f.events.filter(e=>e[0]==='route').length,1);});});
test('superseded metadata cannot publish an old location',async()=>{await compare(async f=>{const first=f.open();await f.complete('1',{id:'1'});const second=f.open('B','2');await f.complete('2');await second;f.metadata.resolve({id:'1',lon:99,lat:44});await first;assert.equal(f.w.state.imageId,'2');assert.equal(f.events.filter(e=>e[0]==='route').length,1);});});
test('view replacement rejects a completed image result',async()=>{await compare(async f=>{const p=f.open();await flush();f.w.state.jimuMapView={view:{}};await f.complete();await p;assert(!names(f).includes('route'));assert.equal(f.w._lastSuccessfulSelection,undefined);});});
test('viewer replacement rejects a completed image result',async()=>{await compare(async f=>{const p=f.open();await flush();f.w.mapillaryViewer={};await f.complete();await p;assert(!names(f).includes('route'));assert.equal(f.w._lastSuccessfulSelection,undefined);});});
for(const same of [true,false])test((same?'same':'different')+' shared startup selection preserves fly-in cancellation policy',async()=>{const f=await compare(async f=>{f.w._sharedStartupImageId=same?'1':'shared';f.w._sharedStartupBearing=90;f.w._isFlyInActive=true;const p=f.open();await f.complete();await p});assert.equal(names(f).includes('animation-stop'),!same);assert.equal(f.w._sharedStartupImageId,same?'1':null);});
test('no active map retains early cancellation but does not start opening metrics',async()=>{const f=await compare(async f=>{f.w.state.jimuMapView=undefined;await f.open()});assert(names(f).includes('nearby-cancel'));assert(!names(f).includes('move'));assert(!names(f).includes('timing'));});
test('hidden document skips click-image timing and presentation wait',async()=>{const f=await compare(async f=>{const p=f.open();await f.complete();await p},{hidden:true});assert(!names(f).includes('paint'));assert(!f.events.some(e=>e[0]==='timing'&&e[1]==='click-image'));});
test('visible presentation waits before confirming bearing and requesting route',async()=>{await compare(async f=>{const p=f.open();f.w._profileConfirmedViewer=f.viewer;f.w._profileConfirmedImageId='1';await f.complete();assert(names(f).includes('paint'));assert(!names(f).includes('bearing-image'));assert(!names(f).includes('route'));f.paint.resolve();await p;assert(names(f).includes('bearing-image'));assert(names(f).indexOf('paint')<names(f).indexOf('bearing-image'));},{visible:true});});
test('unconfirmed SDK image never publishes confirmed bearing from moveTo alone',async()=>{const f=await compare(async f=>{const p=f.open();await f.complete();f.paint.resolve();await p},{visible:true});assert(!names(f).includes('bearing-image'));});
test('new selection during presentation wait retires the old route publication',async()=>{await compare(async f=>{const first=f.open();await f.complete();const second=f.open('B','2');await f.complete('2');f.paint.resolve();await Promise.all([first,second]);assert.equal(f.events.filter(e=>e[0]==='route').length,1);assert.equal(f.w.state.imageId,'2');},{visible:true});});
test('an abort releases the pending state-commit wait without SDK dispatch',async()=>{await compare(async f=>{const original=f.w.setState;f.w.setState=(patch,after)=>{if(typeof patch==='function'){original(patch);return}return original(patch,after)};const p=f.open();f.w._selectionAbort.abort();await p;assert(!names(f).includes('move'));assert.equal(f.w.state.isLoading,false);});});
test('background route preparation remains fire-and-forget',async()=>{await compare(async f=>{f.w.prepareDemandSequence=()=>{f.log('route-pending');return new Promise(()=>{})};const p=f.open();await f.complete();await p;assert(names(f).includes('route-pending'));assert.equal(f.w.state.isLoading,false);});});

for(const result of ['opened','absent','404','other ID','429','network'])test('preview availability and exact selection '+result,async()=>{
 const f=fixture(),events=[];
 f.w._turboMetadataCache={get:()=>({id:result==='other ID'?'2':'1',__hoverBearingLoaded:true})};
 f.w._sequenceDiagnostics={reportPick:event=>events.push(event)};
 f.w._t=key=>key;
 const host=f.w.sequenceOpeningHost();
 f.w.sequenceOpeningHost=()=>Object.assign(host,{recoveryBlocked:()=>false});
 f.viewer.getImage=async()=>({id:'2'});
 const p=f.open();await flush();
 const retryAt=Date.now()+30000;
 if(result==='opened')await f.complete();
 else f.moves.get('1').reject(result==='absent'?new TypeError("Cannot read properties of null (reading 'pipe')"):
   {cause:{response:{status:result==='429'?429:result==='network'?503:404},retryAt}});
 await p;
 assert.deepEqual(f.events.filter(e=>e[0]==='move'),[['move','1']]);
 assert.deepEqual(events,({opened:['missingPreviewOpened'],absent:['missingPreviewTargetAbsent'],404:['missingPreview404']})[result]||[]);
 if(result==='429')assert.equal(f.w.state.selectionRetryAt,retryAt);
 if(result==='absent')assert.equal(f.w.state.selectionError,'This image is unavailable. Choose another point.');
 if(result!=='opened')assert.equal(f.w.state.selectionCanRetry,['absent','429','network'].includes(result));
});

const compiler=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');
const compiled={};
new Function('exports',compiler.transpileModule(require('./helpers/sequenceOpeningSource.cjs').source,
 {compilerOptions:{module:compiler.ModuleKind.CommonJS,target:compiler.ScriptTarget.ES2020}}).outputText)(compiled);
const {CaptureAvailability}=compiled;
const missing={id:'1',is_pano:false,thumb_256_url:null,thumb_1024_url:null};

test('availability requires explicit evidence for the exact standard capture, expires and stays bounded',()=>{
 let now=0;
 const a=new CaptureAvailability(()=>now);
 for(const patch of [{id:'2'},{error:{}},{is_pano:true},{is_pano:undefined},{thumb_256_url:'ok'},{thumb_1024_url:'full'},{thumb_1024_url:undefined}]){
   a.observe('1',{...missing,...patch});assert.equal(a.reason('1'),undefined);
 }
 a.observe('1',missing);assert.equal(a.reason('1'),'metadata');
 now=29999;assert.equal(a.reason('1'),'metadata');
 now++;assert.equal(a.reason('1'),undefined);
 for(let i=0;i<65;i++)a.remember(String(i),'sdk');
 assert.equal(a.reason('0'),undefined);assert.equal(a.reason('1'),'sdk');
 a.observe('1',{...missing,thumb_1024_url:'restored'});assert.equal(a.reason('1'),undefined);
 a.clear();assert.equal(a.reason('64'),undefined);
});

test('known unavailable image preserves the displayed selection and never opens a substitute',async()=>{
 const f=fixture(),a=f.w._captureAvailability=new CaptureAvailability();
 f.warm();a.observe('1',missing);
 const old=f.w.state.imageId;
 await f.open('B','1');
 assert.equal(f.w.state.imageId,old);assert.equal(f.w.state.sequenceId,'A');
 assert.equal(f.w._selectionRetry.imageId,'1');assert.equal(f.w.state.selectionCanRetry,true);
 assert(!names(f).includes('move'));assert(!names(f).includes('metadata'));
 const p=f.open('B','2');await f.complete('2');await p;
 assert.equal(f.w.state.imageId,'2');assert.equal(f.w.state.selectionError,undefined);
});

test('only confirmed absent SDK targets suppress repeats and expiry allows recovery',async()=>{
 let now=1;
 const f=fixture(),a=f.w._captureAvailability=new CaptureAvailability(()=>now);
 f.w._t=k=>k;
 const host=f.w.sequenceOpeningHost();
 f.w.sequenceOpeningHost=()=>Object.assign(host,{recoveryBlocked:()=>false});
 f.viewer.getImage=async()=>({id:'other'});
 const p=f.open();await flush();
 f.moves.get('1').reject(new TypeError("Cannot read properties of null (reading 'pipe')"));await p;
 assert.equal(a.reason('1'),'sdk');await f.open();
 assert.equal(names(f).filter(x=>x==='move').length,1);
 now+=30001;
 const next=f.open();await f.complete();await next;
 assert.equal(f.w.state.imageId,'1');assert.equal(a.reason('1'),undefined);
});

test('nearest lookup checks the resolved image, preserving the exact retry target',async()=>{
 const f=fixture(),a=f.w._captureAvailability=new CaptureAvailability();
 a.remember('resolved','sdk');
 await f.open('A','rep',{lon:1,lat:2},true,true);
 assert(!names(f).includes('move'));assert.equal(f.w._selectionRetry.imageId,'resolved');
 assert.equal(f.w.state.isLoading,false);assert.equal(f.w.state.selectionCanRetry,true);
});

test('a failed opening never masks a rate limit or transport error as missing artwork',async()=>{
 for(const status of [401,403,429,503]){
  const f=fixture(),a=f.w._captureAvailability=new CaptureAvailability();
  const p=f.open();await flush();f.moves.get('1').reject({status});await p;
  assert.equal(a.reason('1'),undefined);
  if(status===429)assert(f.w.state.selectionRetryAt>Date.now());
 }
});

test('Retry image bypasses only the selected hint and dispatches the original ID',async()=>{
 const f=fixture(),a=f.w._captureAvailability=new CaptureAvailability();
 a.observe('1',missing);a.remember('2','sdk');
 await f.open('A','1');
 const source=require('node:fs').readFileSync(__dirname+'/../src/runtime/widget.tsx','utf8');
 const sf=compiler.createSourceFile('widget.tsx',source,99,true,4);
 const member=sf.statements.find(n=>compiler.isClassDeclaration(n)&&n.name?.text==='Widget')
   .members.find(n=>n.name?.getText(sf)==='retrySelectedImage');
 const code=compiler.transpileModule('class Handler{'+member.getText(sf)+'}',{compilerOptions:{target:compiler.ScriptTarget.ES2020}}).outputText;
 const retry=new Function(code+';return Handler.prototype.retrySelectedImage')();
 const p=retry.call(f.w);await f.complete('1');await p;
 assert.deepEqual(f.events.filter(e=>e[0]==='move'),[['move','1']]);
 assert.equal(a.reason('1'),undefined);assert.equal(a.reason('2'),'sdk');
 assert.equal(f.w.state.selectionError,undefined);
});
