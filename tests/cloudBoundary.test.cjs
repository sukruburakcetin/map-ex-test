const test=require('node:test'),assert=require('node:assert/strict')
const ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript')
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/features/point-cloud/PointCloudAcquisition.ts'),'utf8')
const api={}
new Function('exports',ts.transpile(source,{module:1,target:7}))(api)
const flush=()=>new Promise(resolve=>setImmediate(resolve))
function fixture(){
 const frames='ABCDEFGHIJK'.split('').map(id=>({id,lon:0,lat:0}))
 const a={view:{type:'3d',map:{}},sequenceImages:frames,imageId:'A',follow:true,visible:true,playing:true}
 const calls=[],commits=[],timers=new Map()
 let owner,sequenceId='one',barrier
 const covers=(r,id)=>r.imageId===id || r.shots.includes(id)
 owner=new api.PointCloudAcquisition({
  read:()=>a,readSequence:()=>({complete:frames,sequenceId}),playing:()=>a.playing,covers,
  anchor:(r,id)=>covers(r,id)?{...r,imageId:id}:undefined,
  loadTransport:s=>new Promise(resolve=>calls.push({s,finish:(shots='')=>resolve({imageId:s.imageId,shots})})),
  onResult:r=>{commits.push(r.imageId);owner.retain(r)},onContext(){},onPrevious(){},onStart(){},onFinish(){},
  waitForMapEdits:()=>barrier,schedule:(fn,n)=>{timers.set(fn,n);return fn},cancelTimer:t=>timers.delete(t)
 })
 owner.retain({imageId:'A',shots:'BC'})
 const frame=id=>{a.imageId=id;owner.onImage(id)}
 return {a,owner,calls,commits,timers,frame,setBarrier:b=>barrier=b,changeSequence:()=>sequenceId='two'}
}
test('prediction is staged until needed and a late result commits to the matching current shot',async()=>{
 const h=fixture()
 h.frame('B');await flush()
 assert.equal(h.calls[0].s.imageId,'E')
 h.calls[0].finish('DF');await flush();assert.deepEqual(h.commits,[])
 h.frame('C');h.frame('D');await flush()
 assert.deepEqual(h.commits,['D']);assert.equal(h.calls.length,1)
})
test('slow transport survives fast image changes with only the latest request queued',async()=>{
 const h=fixture()
 h.frame('D');await flush()
 for(const id of ['E','F','G'])h.frame(id)
 assert.equal(h.calls.length,1);assert.equal(h.calls[0].s.signal.aborted,false)
 h.calls[0].finish();await flush()
 assert.deepEqual(h.calls.map(c=>c.s.imageId),['D','G'])
 h.frame('H');h.calls[1].finish('H');await flush()
 assert.deepEqual(h.commits,['H']);assert.equal(h.timers.size,0)
})
test('new acquisition waits for the map edit barrier',async()=>{
 const h=fixture();let release
 h.setBarrier(new Promise(resolve=>release=resolve))
 h.frame('D');await flush();h.calls[0].finish();await flush()
 h.frame('H');await flush();assert.equal(h.calls.length,1)
 release();await flush();assert.equal(h.calls[1].s.imageId,'H')
})
test('cancel, follow off, automatic pause, new route and viewer replacement reject stale responses',async()=>{
 for(const change of [h=>h.owner.cancel('clear'),h=>h.a.follow=false,h=>h.a.paused=true,h=>h.changeSequence(),h=>h.a.view={} ]){
  const h=fixture();h.frame('D');await flush();change(h);h.calls[0].finish();await flush()
  assert.deepEqual(h.commits,[]);assert.equal(h.timers.size,0)
 }
})
test('a manual pause returns to exact capture acquisition without restarting playback',async()=>{
 const h=fixture();h.frame('D');await flush();h.a.playing=false;h.owner.settlePlayback()
 assert.ok(h.calls[0].s.signal.aborted);h.calls[0].finish();await flush()
 assert.deepEqual([...h.timers.values()],[250]);assert.equal(h.a.playing,false)
})
test('a gap in shot coverage keeps the future frame ready without misprojection',async()=>{
 const h=fixture()
 h.frame('B');await flush();h.calls[0].finish();await flush()
 h.frame('D');await flush();assert.deepEqual(h.commits,[]);assert.equal(h.calls.length,1)
 h.frame('E');await flush();assert.deepEqual(h.commits,['E'])
})
test('backwards playback predicts earlier frames and drops a prediction on reversal',async()=>{
 const h=fixture()
 h.owner.retain({imageId:'H',shots:'GF'})
 h.frame('G');await flush();assert.equal(h.calls[0].s.imageId,'D')
 h.calls[0].finish('I');await flush()
 h.frame('I');await flush();assert.deepEqual(h.commits,[]);assert.equal(h.calls[1].s.imageId,'I')
})
test('pausing on a re-anchored capture schedules the actual source even with matching display ID',async()=>{
 const h=fixture()
 h.frame('B');await flush()
 h.owner.retain({imageId:'B',sourceImageId:'A',shots:'BC'})
 h.a.playing=false;h.owner.settlePlayback()
 h.calls[0].finish();await flush()
 const next=[...h.timers].find(([,ms])=>ms===250)
 assert.ok(next);next[0]();await flush()
 assert.equal(h.calls[1].s.imageId,'B')
 h.calls[1].finish();await flush()
 assert.deepEqual(h.commits,['B'])
})
test('follow restores area coverage after stepping or playing an exact preview',async()=>{
 for(const playing of [false,true]){
  const h=fixture()
  h.a.playing=playing
  h.owner.retain({imageId:'A',scope:'area',shots:''})
  h.frame('D')
  await flush()
  if(playing){
   h.calls[0].finish()
   await flush()
   h.a.playing=false
   h.owner.settlePlayback()
  }
  ;[...h.timers].find(([,ms])=>ms===250)[0]()
  await flush()
  assert.equal(h.calls.at(-1).s.scope,'area')
  h.calls.at(-1).finish()
  await flush()
 }
})
