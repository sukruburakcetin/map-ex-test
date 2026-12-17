const fs=require('fs'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');const m={exports:{}};new Function('module','exports',ts.transpileModule(fs.readFileSync(__dirname+'/../src/features/imagery/hoverBearingMetadata.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(m,m.exports);const{needsHoverBearingMetadata:needs,mergeHoverBearingMetadata:merge,hoverPreviewBearing:bearing}=m.exports;
test('old cached hover card needs one enrichment; a completed missing bearing does not refetch',()=>{const cached={id:'A',creator:{username:'author'},thumb_256_url:'thumb'};assert(needs(cached));const merged=merge(cached,{id:'A',computed_compass_angle:null},'A');assert(!needs(merged));assert.equal(merged.creator.username,'author');assert.equal(merged.thumb_256_url,'thumb');assert.equal(bearing(merged,20),undefined)});
test('existing bearing metadata including zero and explicit nulls does not fetch again',()=>{for(const data of[{computed_compass_angle:0},{compass_angle:25},{computed_compass_angle:null,compass_angle:null}])assert(!needs(data));assert(needs({computed_compass_angle:null}));assert(needs(null))});
test('computed bearing wins; invalid computed angle falls back to compass bearing',()=>{assert.equal(bearing({computed_compass_angle:0,compass_angle:30},90),0);assert.equal(bearing({computed_compass_angle:NaN,compass_angle:-10},90),350);assert.equal(bearing({computed_compass_angle:370},90),10)});
test('panorama uses capture bearing independently of viewer state; missing metadata does not invent a direction',()=>{assert.equal(bearing({is_pano:true,compass_angle:40},90),40);assert.equal(bearing({is_pano:true},287),undefined);assert.equal(bearing({is_pano:true},NaN),undefined);assert.equal(bearing({is_pano:true,computed_compass_angle:40},NaN),40);assert.equal(bearing({},287),undefined)});
test('mismatched and API error responses are rejected and cannot mark cached metadata complete',()=>{const cached={id:'A'};assert.throws(()=>merge(cached,{id:'B'},'A'));assert.throws(()=>merge(cached,{id:'A',error:{}},'A'));assert.equal(cached.__hoverBearingLoaded,undefined)});

for(const heading of [0,90,287,NaN,undefined])test(`panorama computed metadata wins over viewer heading ${heading}`,()=>{assert.equal(bearing({is_pano:true,computed_compass_angle:0,compass_angle:120},heading),0);assert.equal(bearing({is_pano:true,computed_compass_angle:370},heading),10);assert.equal(bearing({is_pano:true,computed_compass_angle:null,compass_angle:-20},heading),340);assert.equal(bearing({is_pano:true,computed_compass_angle:null,compass_angle:null},heading),undefined);});

test('hover URLs require matching identity, token and fresh signed artwork', () => {
  let now = 100000
  const cache = new m.exports.HoverArtwork(() => now)
  const data = { id: '42', thumb_256_url: 'https://example.org/i?oe=00000078' }
  cache.rememberHover('a', '43', data)
  cache.rememberHover('a', '42', { ...data, error: {} })
  assert.equal(cache.read('a', '43'), undefined)
  assert.equal(cache.read('a', '42'), undefined)
  cache.rememberHover('a', '42', data)
  assert.equal(cache.read('a', '42').source, 'hover')
  now = 115000
  assert.equal(cache.read('a', '42'), undefined)
  cache.remember('a', '42', 'https://example.org/d', 'detection')
  cache.rememberHover('a', '42', { ...data, thumb_256_url: 'https://example.org/b' })
  assert.equal(cache.read('a', '42').source, 'detection')
  assert.equal(cache.read('b', '42'), undefined)
})
