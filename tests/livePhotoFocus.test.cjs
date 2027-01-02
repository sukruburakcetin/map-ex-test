const test=require('node:test'),assert=require('node:assert/strict')
const ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript')
const file=require('node:path').join(__dirname,'../src/features/point-cloud/livePhotoFocus.ts')
const api={},frames=new Map()
let token=0
new Function('exports','requestAnimationFrame','cancelAnimationFrame',ts.transpile(require('node:fs').readFileSync(file,'utf8'),{module:1,target:7}))(api,cb=>{frames.set(++token,cb);return token},id=>frames.delete(id))
const ref={lng:0,lat:0,alt:0},v=[1,0,0,0,0,0,-1,0,0,1,0,0,-2,-3,-1,1]
test('rigid camera frame updates orientation and zoom, rejects stale or invalid poses',()=>{
 const p=new Float32Array(16);p[0]=p[5]=1
 const a=api.cameraFrame(v,p,ref)
 assert.ok(Math.abs(a.cos-Math.SQRT1_2)<1e-6)
 assert.equal(a.dir[1],1);assert.deepEqual(a.eye,[2,-1,3])
 p[0]=p[5]=2;assert.ok(api.cameraFrame(v,p,ref).cos>a.cos)
 assert.equal(api.cameraFrame(v.map(n=>n*2),p,ref),undefined)
 const corrected=api.alignedView(v,a.eye,[1,-2,15],'id',15,ref)
 assert.deepEqual([...corrected.slice(0,12)],v.slice(0,12))
 assert.equal(corrected[13],-15);assert.equal(v[13],-3)
 assert.equal(api.alignedView(v,a.eye,[45,10,15],'id',15,ref),undefined)
})
test('lookahead caches three frames and stale work cannot populate a replacement reconstruction',async()=>{
 const keys=[],sequence=Array.from('abcdefg',id=>({id})),r={}
 const cache=new api.FollowPoses((r,id)=>{keys.push(id);return {lon:0,lat:0,alt:2}},(...v)=>v.slice(0,3))
 cache.read(r,'a',ref,sequence);await Promise.resolve()
 assert.deepEqual(keys,['a','b','c','d'])
 cache.read(r,'b',ref,sequence);cache.clear();await Promise.resolve()
 assert.equal(keys.length,4)
 cache.read({},'a',ref,sequence);cache.clear();await Promise.resolve()
 assert.equal(keys.length,5)
})
test('chase moves behind and above marker and releases control immediately on interaction',()=>{
 let onChange,removed=0,paused=0
 const view={camera:{position:{longitude:0,latitude:0,z:0},heading:0,tilt:0,clone(){return {...this,position:{...this.position}}}},
   watch(name,fn){assert.equal(name,'interacting');onChange=fn;return {remove(){removed++}}}}
 const chase=new api.ChaseCamera()
 chase.follow(view,{lon:0,lat:0,height:0,dir:[0,1,0]},()=>paused++)
 let t=0
 while(frames.size && t<4000){const [i,cb]=frames.entries().next().value;frames.delete(i);cb(t+=16)}
 assert.equal(frames.size,0);assert.ok(Math.abs(view.camera.position.latitude*111320+30)<.01)
 assert.equal(view.camera.position.z,17)
 chase.follow(view,{lon:1,lat:0,height:0,dir:[1,0,0]},()=>paused++)
 onChange(true);assert.equal(frames.size,0);assert.equal(removed,1);assert.equal(paused,1)
})
test('Follow commits only matched retained frames while live focus tracks the current marker',()=>{
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/runtime/widget.tsx'),'utf8')
 const body=source.slice(source.indexOf('  private poses?:FollowPoses;'),source.indexOf('  private photoPending ='))
 const Widget=new Function('FollowPoses','followCenter','geodeticToEnu','cameraFrame','alignedView',
   ts.transpile('class Widget{'+body+'}',{target:7})+';return Widget')(api.FollowPoses,
    (_,id)=>id==='b'?{lon:2,lat:-1,alt:1,match:'id'}:undefined,(x,y,z)=>[x,y,z],api.cameraFrame,api.alignedView)
 const w=new Widget(),p=new Float32Array(16);p[0]=p[5]=1
 w._pointCloudAcquisition={result:{imageId:'a',captureAltitude:1}}
 w._baseAlt=w._nudgeZ=0
 w.state={imageId:'b',pointCloudFollowImages:true,cloudGpu:true,cloudDisplay:{enhancedMode:1,liveFocus:true}}
 const aligned=w.syncPhotoFrame(v,p,ref)
 assert.equal(aligned[13],-1);assert.equal(v[13],-3)
 w.state.imageId='c'
 w.currentGreenGraphic={attributes:{image_id:'c'},geometry:{longitude:4,latitude:5}}
 assert.equal(w.syncPhotoFrame(v,p,ref),null)
 assert.equal(w.livePose.lon,4)
})
test('portrait projection uses horizontal lens angle for the beam and focus',()=>{
 const p=new Float32Array(16);p[0]=2;p[5]=1
 assert.ok(Math.abs(api.cameraFrame(v,p,ref).cos-2/Math.sqrt(5))<1e-6)
})

test('photo heading follows the confirmed marker compass across north and west',()=>{
 assert.deepEqual([0,90,180,270,359].map(b=>api.sectorHeading(17,b)),[90,0,-90,-180,91])
 assert.equal(api.sectorHeading(17,undefined),17)
})
