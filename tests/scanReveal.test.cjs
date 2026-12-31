const test=require('node:test'),assert=require('node:assert/strict')
const ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript')
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/features/point-cloud/scanReveal.ts'),'utf8')
const frames=new Map(),events=new Set(),api={}
let now=0,id=0
const media={matches:false,addEventListener:(_,cb)=>events.add(cb),removeEventListener:(_,cb)=>events.delete(cb)}
new Function('exports','performance','globalThis','requestAnimationFrame','cancelAnimationFrame',ts.transpile(source,{module:1,target:7}))(
 api,{now:()=>now},{matchMedia:()=>media},cb=>{frames.set(++id,cb);return id},key=>frames.delete(key))
function step(ms){now=ms;const queued=[...frames.values()];frames.clear();queued.forEach(cb=>cb())}
const rows=[[0,0],[6,8]].map(([x,y])=>({lon:x/111320,lat:y/111320,rawLon:x/111320,rawLat:y/111320}))
const src={key:{},rows,marker:{lon:0,lat:0},east:0,north:0}
const space={reference:{lat:0,lng:0,alt:0},toEnu:()=>[0,0,0]}
test('centroid and far corner, rotated scaled scene and scene-origin subtraction',()=>{
 const b=api.footprint(src)
 assert.equal(b.max,10)
 assert.ok(Math.abs(api.footprint({...src,marker:undefined}).max-5)<1e-6)
 const frame=api.scanBasis(b,{origin:[999999,2000000,3000000],offset:4,convert:(v,d)=>{
   for(let i=0;i<12;i+=3){d[i]=1000000+v[i+2];d[i+1]=2000000+222640*v[i];d[i+2]=3000000+111320*v[i+1]}
   return d
 }})
 assert.deepEqual(frame.origin,[5,0,0]);assert.deepEqual(frame.up,[1,0,0])
 assert.equal(frame.east[1],.5);assert.equal(frame.north[2],1)
})
test('one clock, no idle frames, replay, cancellation, reduced motion and unmount',()=>{
 let draws=0,current=src
 const scan=new api.ScanReveal(()=>current,()=>draws++)
 assert.equal(scan.sample(space).radius,0)
 scan.sample(space);assert.equal(frames.size,1)
 step(800);assert.equal(scan.sample(space).radius,5)
 step(1600);assert.equal(scan.sample(space).radius,10)
 step(2400);assert.equal(scan.sample(space),undefined)
 assert.equal(frames.size,0);assert.equal(events.size,0)
 step(3600);assert.equal(draws,3)
 scan.replay();scan.sample(space);assert.equal(frames.size,1)
 media.matches=true;events.forEach(cb=>cb());assert.equal(frames.size,0)
 scan.replay();scan.sample(space);assert.equal(frames.size,0)
 media.matches=false;scan.replay();scan.sample(space);current=undefined
 step(3700);assert.equal(frames.size,0)
 current={...src,key:{}};scan.sample(space);assert.equal(frames.size,1)
 scan.reset();assert.equal(frames.size+events.size,0)
})
test('Off allows manual replay, On load skips Legacy and repeated clouds, playback cancels',()=>{
 const s={...src,key:{},mode:'off'}
 const scan=new api.ScanReveal(()=>s,()=>{})
 assert.equal(scan.sample(space),undefined)
 scan.replay();assert.ok(scan.sample(space))
 scan.cancel();s.mode='load';assert.equal(scan.sample(space),undefined)
 scan.reset();assert.equal(scan.sample(space),undefined)
 s.key={};s.loadedInLegacy=true;assert.equal(scan.sample(space),undefined)
 s.key={};s.loadedInLegacy=false;assert.ok(scan.sample(space))
 s.blocked=true;step(now+10);assert.equal(frames.size,0)
 scan.replay();assert.equal(scan.sample(space),undefined)
 s.key={};scan.sample(space);s.blocked=false
 assert.equal(scan.sample(space),undefined)
 scan.reset();s.mode='auto';s.loadedInLegacy=true;assert.ok(scan.sample(space))
 scan.reset();assert.equal(frames.size,0)
})
test('scan preference persists, invalid or blocked storage defaults to automatic',()=>{
 const scope={},m={}
 const values=new Map()
 scope.localStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}
 new Function('exports','globalThis',ts.transpile(source,{module:1,target:7}))(m,scope)
 assert.equal(m.readScanMode(),'auto')
 for(const v of ['off','load','auto','unknown']){
   m.saveScanMode(v);assert.equal(m.readScanMode(),v==='unknown'?'auto':v)
 }
 Object.defineProperty(scope,'localStorage',{get(){throw Error('denied')}})
 m.saveScanMode('load');assert.equal(m.readScanMode(),'auto')
})
test('initial scan waits for both uploads and limits a slow startup frame',()=>{
 media.matches=false;frames.clear();events.clear();now=0
 const data={...src,key:{},target:'both'},scan=new api.ScanReveal(()=>data,()=>{})
 assert.equal(scan.sample(space,false).radius,0)
 now=300;scan.sample(space,true);assert.equal(frames.size,0)
 scan.sample({origin:[0,0,0],offset:0,convert:(v,d)=>{d.set(v);return d}},true)
 assert.equal(frames.size,1)
 step(400);assert.equal(scan.sample(space,true).radius,0)
 step(600);assert.equal(scan.sample(space,true).radius,15*50/2400)
 step(3200);assert.equal(frames.size,0);assert.equal(events.size,0)
 scan.reset();scan.sample(space,false);scan.reset();assert.equal(events.size,0)
})
