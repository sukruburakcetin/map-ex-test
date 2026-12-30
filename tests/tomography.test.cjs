const test=require('node:test'),assert=require('node:assert/strict')
const ts=require(process.env.MAPILLARY_TYPESCRIPT || 'typescript')
function setup(){
 const queue=new Map()
 let id=0,now=0,bearings=0
 function load(name){
   const out={},src=require('fs').readFileSync(require('path').join(__dirname,'../src/features/point-cloud',name+'.ts'),'utf8')
   new Function('exports','require','requestAnimationFrame','cancelAnimationFrame','performance',
     ts.transpile(src,{target:7,module:1}))(out,load,cb=>{queue.set(++id,cb);return id},n=>queue.delete(n),{now:()=>now})
   return out
 }
 const {Tomography}=load('tomography')
 const source={cloud:{},image:'a',lon:0,lat:0,east:1,north:0,shiftLon:0,shiftLat:0,bearing:()=>{bearings++;return 90}}
 const control=new Tomography(()=>source.cloud?source:undefined,()=>{})
 return {control,source,queue,bearings:()=>bearings,tick(ms){
   assert.equal(queue.size,1)
   const [key,callback]=queue.entries().next().value
   queue.delete(key);callback(now+=ms)
 }}
}
test('sweep ends, replays, pauses and cancels on scrub, disable, teardown or source loss',()=>{
 const {control:c,tick,queue,source}=setup()
 c.sweep();assert.equal(queue.size,0)
 c.toggle();assert.equal(c.offset,0);assert.equal(c.thickness,5)
 c.sweep();tick(1000);assert.equal(c.offset,10)
 tick(7100);assert.equal(c.offset,80);assert.equal(queue.size,0)
 c.sweep();assert.equal(c.offset,-80);c.sweep();assert.equal(queue.size,0)
 c.sweep();c.scrub(-100);assert.equal(c.offset,-80);assert.equal(queue.size,0)
 c.sweep();c.toggle();assert.equal(queue.size,0)
 c.toggle();c.sweep();c.reset();assert.equal(queue.size,0)
 c.toggle();c.sweep();source.cloud=null;tick(1);assert.equal(queue.size,0);assert.equal(c.active,false)
})
test('photo and rotated scaled scene share street axis, cached until camera changes',()=>{
 const {control:c,source,bearings}=setup()
 const photo={reference:{alt:0},toEnu:(x,y)=>[x*111320,y*111320,0]}
 const scene={origin:[0,0,0],offset:0,convert:(src,out)=>{
   for(let i=0;i<12;i+=3)out.set([src[i+2],src[i]*222640,src[i+1]*111320],i)
   return true
 }}
 assert.equal(c.sample(photo),undefined)
 c.toggle()
 const p=c.sample(photo),s=c.sample(scene)
 assert.ok(Math.abs(p.basis.origin[0]+1)<1e-6)
 assert.equal(p.dir[0],1);assert.equal(s.dir,p.dir)
 assert.ok(Math.abs(s.basis.east[1]-.5)<1e-6)
 c.scrub(15);assert.equal(c.sample(scene),s);assert.equal(bearings(),1)
 source.image='b';source.lon=.001;assert.notEqual(c.sample(photo),p);assert.equal(bearings(),2)
})
test('slice readout debounces, excludes ghosts and honors height, class and sky filters',async()=>{
 const {control:c,source}=setup()
 const rows=[-1,0,1,2,-1,0].map(x=>({lon:x/111320,lat:0}))
 const display={hagRange:[0,15],hiddenClasses:1<<1}
 let calls=0
 source.summary=()=>{
   calls++
   return {rows,display,classes:{classIds:[1,2,3,3,255,3],hag:[1,12,5,2,4,24]}}
 }
 c.toggle();c.toggleGhost()
 const stats=[]
 const stop=c.watchSummary(v=>{if(v)stats.push(v)})
 c.scrub(1);c.scrub(0)
 assert.equal(calls,0)
 await new Promise(resolve=>setTimeout(resolve,160))
 assert.deepEqual(stats,[{count:2,trees:1,buildings:1,max:12,classified:true}])
 c.sweep()
 await new Promise(resolve=>setTimeout(resolve,150))
 assert.equal(calls,1)
 c.sweep();stop()
 await new Promise(resolve=>setTimeout(resolve,150))
 assert.equal(calls,1)
})
test('summary uses resident indices and falls back to count while waiting for classification',async()=>{
 const {control:c,source}=setup()
 const data={rows:[{lon:0,lat:0}],display:{},index:()=>1}
 source.summary=()=>data
 c.toggle()
 const results=[]
 const stop=c.watchSummary(v=>{if(v)results.push(v)})
 await new Promise(resolve=>setTimeout(resolve,150))
 assert.equal(results[0].classified,false);assert.equal(results[0].count,1)
 data.classes={classIds:[2,3],hag:[12,7]}
 c.classificationReady()
 await new Promise(resolve=>setTimeout(resolve,150))
 assert.equal(results[1].trees,1);assert.equal(results[1].max,7)
 stop()
})
