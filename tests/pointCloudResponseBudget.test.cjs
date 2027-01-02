const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const pako = require('pako');
const ts = require(process.env.MAPILLARY_TYPESCRIPT || 'typescript');

function load(file, globals = {}) {
 const source = fs.readFileSync(path.resolve(__dirname, '../src', file), 'utf8');
 const {outputText} = ts.transpileModule(source, {
  compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
 });
 const exports = {};
 new Function('exports', ...Object.keys(globals), outputText)(exports, ...Object.values(globals));
 return exports;
}

function fixture(fetch) {
 const responseReader = load('utils/readBoundedResponse.ts');
 const cloud = load('utils/pointCloudUtils.ts', {
  Worker: undefined, fetch,
  require(name) {
   if (name === 'pako') return pako;
   if (name === './constants') return {GRAPH_API:{BASE:'https://graph.test'}};
   if (name === './readBoundedResponse') return responseReader;
   return {};
  },
 });
 cloud.POINT_CLOUD_LIMITS.maxDownloadBytes = 1024;
 cloud.POINT_CLOUD_LIMITS.maxDecodedBytes = 128;
 return cloud;
}

test('workerless point-cloud decode accepts gzip and deflate and rejects truncated data', async () => {
 for (const compress of [pako.gzip, pako.deflate]) {
  const bytes = compress('[]');
  const cloud = fixture(async () => new Response(bytes));
  assert.deepEqual(await cloud.downloadAndDecompress('https://cloud.test'), []);
  const truncated = fixture(async () => new Response(bytes.slice(0, -3)));
  await assert.rejects(truncated.downloadAndDecompress('https://cloud.test'), /Decompress error/);
 }
});

test('point-cloud decoding and downloads enforce their separate byte budgets', async () => {
 const cloud = fixture(async () => new Response(pako.gzip(' '.repeat(129))));
 await assert.rejects(cloud.downloadAndDecompress('https://cloud.test'), /decoded-data budget/);
 let cancelled = false;
 const oversized = fixture(async () => new Response(new ReadableStream({
  pull(controller) { controller.enqueue(new Uint8Array(600)); },
  cancel() { cancelled = true; },
 }, {highWaterMark: 0})));
 await assert.rejects(oversized.downloadAndDecompress('https://cloud.test'), /download budget/);
 assert.equal(cancelled, true);
});

test('source action loads only the requested cluster using the current photo as anchor', async () => {
 const calls = [];
 const cloud = fixture(async url => {
  calls.push(url);
  if (url.startsWith('https://graph.test/')) {
   const id = new URL(url).pathname.slice(1);
   return Response.json({geometry:{coordinates:[id==='1'?10:11,20]},sfm_cluster:{url:'https://cloud.test/'+id+'?signed'}});
  }
  return new Response(pako.gzip(JSON.stringify({reference_lla:{longitude:10,latitude:20,altitude:0},
   points:{a:{coordinates:[1,2,3],color:[1,2,3]}}})));
 });
 cloud.POINT_CLOUD_LIMITS.maxDecodedBytes = 2048;
 const cache = new cloud.PointCloudClusterCache();
 for (const id of ['1','2','2']) {
  const source = {key:'https://cloud.test/'+id, imageId:id, relation:id==='1'?'capture':'component'};
  const result = await cloud.loadPointCloud('1','',{cache,scope:id==='1'?'capture':'nearby',source});
  assert.equal(result.imageId,'1');
  assert.equal(result.computedImageLocation.lon,10);
  assert.equal(result.points[0].sourceCluster,0);
  assert.deepEqual(result.reconstructions,[{...source,status:'loaded'}]);
 }
 await assert.rejects(cloud.loadPointCloud('1','',{scope:'nearby',source:{key:'wrong',imageId:'2',relation:'nearby'}}),/Source changed/);
 assert.deepEqual(calls.filter(url=>url.startsWith('https://cloud.test')),['https://cloud.test/1?signed','https://cloud.test/2?signed']);
});

test('exact captures with the same URL path do not borrow each other’s reconstruction',async()=>{
 let downloads=0
 const cloud=fixture(async url=>{
  if(url.startsWith('https://graph.test/'))return Response.json({geometry:{coordinates:[10,20]},
    sfm_cluster:{url:'https://cloud.test/data?file='+new URL(url).pathname.slice(1)}})
  downloads++
  return new Response(pako.gzip(JSON.stringify({reference_lla:{longitude:10,latitude:20,altitude:0},
    points:{a:{coordinates:[1,2,3],color:[1,2,3]},...(url.endsWith('2')?{b:{coordinates:[4,5,6],color:[1,2,3]}}:{})}})))
 })
 cloud.POINT_CLOUD_LIMITS.maxDecodedBytes=2048
 const cache=new cloud.PointCloudClusterCache()
 for(const [id,forceDiscovery,n] of [['1',false,1],['2',false,2],['2',false,2],['2',true,2]]){
  const result=await cloud.loadPointCloud(id,'',{cache,scope:'capture',forceDiscovery})
  assert.equal(result.points.length,n)
 }
 assert.equal(downloads,3)
})
