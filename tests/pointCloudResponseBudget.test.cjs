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
