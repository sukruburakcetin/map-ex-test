// Run from the widget root with esbuild, Playwright, pbf and @mapbox/vector-tile available.
const {chromium}=require(process.env.MAPILLARY_PLAYWRIGHT||'playwright')
const esbuild=require('esbuild')
const assert=require('node:assert/strict')
const run=async()=>{
 const {outputFiles}=await esbuild.build({stdin:{resolveDir:process.cwd(),contents:`
 import {RepresentativeWorker} from './src/features/coverage/RepresentativeWorker'
 import {RepresentativePickCache} from './src/features/coverage/RepresentativePickCache'
 import {PbfReader,PbfWriter} from 'pbf'
 import {VectorTile} from '@mapbox/vector-tile'
 window.deps={RepresentativeWorker,RepresentativePickCache,PbfReader,PbfWriter,VectorTile}
 `},bundle:true,minify:true,write:false,target:'es2020',nodePaths:(process.env.NODE_PATH||'').split(require('path').delimiter)})
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:process.getuid?.()===0?['--no-sandbox']:[]})
 try{
 const page=await browser.newPage()
 await page.addScriptTag({content:outputFiles[0].text})
 const results=await page.evaluate(async()=>{
  const {RepresentativeWorker,RepresentativePickCache,PbfReader,PbfWriter,VectorTile}=window.deps
  const check=(v,m)=>{if(!v)throw Error(m)}
  const tile=(n,extent)=>{
   const out=new PbfWriter()
   out.writeMessage(3,(_,p)=>{p.writeStringField(1,'other');p.writeVarintField(15,2)},null)
   out.writeMessage(3,(_,p)=>{
    p.writeStringField(1,'sequence');p.writeVarintField(15,2)
    const zz=x=>x>=0?x*2:-2*x-1
    const feature=(i,p)=>{
      p.writeVarintField(1,i)
      p.writePackedVarint(2,[0,i+7,1,i%7])
      p.writeVarintField(3,2)
      const x=(i*1777)%(extent+64)-32,y=(i*3877)%(extent+64)-32
      p.writePackedVarint(4,[9,zz(x),zz(y),18,zz(i%149===0?extent:15),zz(-6),zz(-3),zz(10),9,0,0,10,4,4])
    }
    for(let i=0;i<n;i++)p.writeMessage(2,feature,i)
    p.writeStringField(3,'image_id');p.writeStringField(3,'value')
    const fields=['String','Float','Double','Varint','Varint','SVarint','Boolean']
    fields.forEach((type,i)=>p.writeMessage(4,(_,v)=>v['write'+type+'Field'](i+1,['çağrı',1.25,2.135,10000,1234,-36,true][i]),null))
    for(let i=0;i<n;i++)p.writeMessage(4,(i,v)=>v.writeStringField(1,'string-id-longer-than-safe-integer-'+i),i)
    p.writeVarintField(5,extent)
   },null)
   return out.finish().slice().buffer
  }
  const signal=new AbortController().signal, pool=new RepresentativeWorker(), results=[]
  const now=()=>performance.now()
  const measure=async(buffer,worker)=>{
    const cache=new RepresentativePickCache()
    let decode=0,maxSlice=0
    const start=now()
    const source=await cache.get('tile',async()=>{
     if(worker){
      const prepared=await pool.build(buffer,signal)
      check(prepared,'worker did not return index '+JSON.stringify(pool.snapshot()))
      return prepared
     }
     const begin=now(), layer=new VectorTile(new PbfReader(buffer)).layers.sequence
     decode=now()-begin
     return {buffer,length:layer.length,feature:i=>layer.feature(i)}
    },signal,undefined,undefined,undefined,undefined,(_,at)=>{maxSlice=Math.max(maxSlice,now()-at)})
    check(cache.byteLength<=32*1024*1024,'LRU budget exceeded')
    return {source,decode,maxSlice,total:now()-start,retained:cache.byteLength}
  }
  const query=(source,x,y,r)=>{
    const lat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI
    const box=[(x-r)*360-180,lat(y+r),(x+r)*360-180,lat(y-r)]
    const layer=source.query([box,box],[0,0,0])
    return Array.from({length:layer.length},(_,i)=>{
      const f=layer.feature(i)
      return [f.properties,f.extent,f.loadGeometry().map(line=>line.map(p=>[p.x,p.y]))]
    })
  }
  let last
  for(const [n,extent] of [[60000,4096],[120000,4096],[120000,4096],[120000,4096],[170000,10000],[260000,4096]]){
    const buffer=last=tile(n,extent),bytes=buffer.byteLength
    const base=await measure(buffer,false);pool.resetStats()
    const result=await measure(buffer,true)
    check(buffer.byteLength===bytes,'detached shared bytes')
    let hits=0,queryMs=0,baseQueryMs=0
    for(let i=0;i<36;i++){
      const args=[(i*31%37)/36,(i*17%37)/36,i===0?0.032:0.004]
      const t=now(),a=query(base.source,...args),m=now(),b=query(result.source,...args)
      queryMs+=now()-m;baseQueryMs+=m-t
      check(JSON.stringify(a)===JSON.stringify(b),'candidate mismatch '+i)
      hits+=a.length
    }
    check(hits>50,'insufficient hits')
    results.push({bytes,n,hits,decode:base.decode,baseMs:base.total,workerMs:result.total,baseQueryMs,queryMs,retained:result.retained,...pool.snapshot()})
  }
  check(!await pool.build(new ArrayBuffer(512),signal),'small tile')
  const controller=new AbortController()
  const run=pool.build(last,controller.signal), next=pool.build(last,signal), overflow=pool.build(last,signal)
  controller.abort()
  check(!(await run)&&!!(await next)&&!(await overflow),'abort/queue')
  const pending=pool.build(last,signal);pool.clear();check(!await pending,'dispose')
  check(!await pool.build(new ArrayBuffer(25*1024*1024),signal),'oversized tile')
  const failed=new RepresentativeWorker()
  const noSequence=await failed.build(new ArrayBuffer(4*1024*1024),signal)
  check(!noSequence&&failed.snapshot().unsupported===1,'invalid tile')
  failed.clear()
  const bad=new RepresentativeWorker()
  check(!await bad.build(new ArrayBuffer(5*1024*1024),signal)&&bad.snapshot().unsupported===1&&!bad.snapshot().disabled,'unsupported tile')
  bad.clear()
  return results
 })
 console.log(JSON.stringify(results))
 await page.addScriptTag({content:"document.head.insertAdjacentHTML('beforeend', '<meta http-equiv=\"Content-Security-Policy\" content=\"worker-src &#39;none&#39;\">')"})
 const blocked=await page.evaluate(async()=>{
  const pool=new window.deps.RepresentativeWorker(), bytes=new ArrayBuffer(5*1024*1024)
  const result=await pool.build(bytes,new AbortController().signal)
  return !result&&bytes.byteLength===5242880&&pool.snapshot().disabled
 })
 assert(blocked)
 console.log('PASS candidate parity, byte ownership, cache limit, cancellation, queue, unsupported tile and CSP fallback')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
