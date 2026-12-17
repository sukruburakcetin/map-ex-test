const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');
function load(rel){const m={exports:{}};new Function('require','module','exports',ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src',rel+'.ts'),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText)(id=>load(path.posix.normalize(path.posix.join(path.posix.dirname(rel),id))),m,m.exports);return m.exports}
const {NativeTileHighlightCache}=load('features/coverage/NativeTileHighlightCache'),{turboTileStyle}=load('utils/turboCoverageUtils');
function setup(filters={}){const layers=[],destroyed=[],base=turboTileStyle('tiles',filters,false,[],[]);const cache=new NativeTileHighlightCache({create:(style,id)=>({style,id,visible:true,destroy(){destroyed.push(this)}}),attach:l=>layers.push(l),remove:l=>layers.splice(layers.indexOf(l),1)},base);return{cache,layers,destroyed,base}}
test('3D selection preserves native paints, filters and dimensions except blue color',()=>{
 const {cache,layers,base}=setup({organizationId:12,qualityActive:true}),before=structuredClone(base);cache.show('selected','A');const selected=layers[0].style.layers;assert.equal(selected.length,8);
 for(const original of base.layers.filter(s=>s['source-layer']!=='overview')){const next=selected.find(s=>s.id===original.id+'-selected');const prop=original.type==='line'?'line-color':'circle-color';assert.deepEqual({...next.paint,[prop]:original.paint[prop]},original.paint);assert.deepEqual(next.filter,['all',original.filter,['==',original.type==='line'?'id':'sequence_id','A']]);}
 assert.deepEqual(base,before);
});
test('3D hover is green and line-only, and never recolors base or selection',()=>{
 const {cache,layers,base}=setup();cache.show('selected','A');const selected=layers[0];cache.show('hover','B');const hover=layers[1];assert.equal(hover.style.layers.length,1);assert.equal(hover.style.layers[0].paint['line-color'],'#00ff88');assert.equal(hover.style.layers[0].paint['line-width'],6);assert.equal(selected.visible,true);assert.equal(base.layers[1].paint['line-color'],'#35AF6D');cache.show('hover',null);assert.equal(hover.visible,false);assert.equal(selected.visible,true);
});
test('recent targets reuse identical fixed-style layers without loadStyle or style mutations',()=>{
 const {cache,layers}=setup();cache.show('selected','A');const first=layers[0],style=structuredClone(first.style);cache.show('selected','B');cache.show('selected','A');assert.equal(layers.length,2);assert.equal(first.visible,true);assert.equal(layers[1].visible,false);assert.deepEqual(first.style,style);
});
test('GPU cache is bounded independently per role, with exact cleanup on eviction and view disposal',()=>{
 const {cache,layers,destroyed}=setup();for(const role of ['selected','hover'])for(const id of ['A','B','C'])cache.show(role,id);assert.equal(layers.length,4);assert.equal(destroyed.length,2);assert.equal(layers.filter(l=>l.visible).length,2);cache.dispose();assert.equal(layers.length,0);assert.equal(destroyed.length,6);cache.dispose();assert.equal(destroyed.length,6);
});
test('failed attachment disposes the unowned renderer and permits retry',()=>{
 let fail=true,destroyed=0;const cache=new NativeTileHighlightCache({create:()=>({visible:true,destroy:()=>destroyed++}),attach:()=>{if(fail)throw Error('attach')},remove:()=>{}},turboTileStyle('tiles',{},false,[],[]));assert.throws(()=>cache.show('selected','A'),/attach/);assert.equal(destroyed,1);fail=false;cache.show('selected','A');cache.dispose();assert.equal(destroyed,2);
});

test('stationary hover shares one timer and cancelled work can be requested again',async()=>{
 const ids=[];
 const cache=new NativeTileHighlightCache({
   create:(_,id)=>({id,visible:true,destroy(){}}),attach:l=>ids.push(l.id),remove(){}
 },{layers:[]},5);
 const first=cache.show('hover','A');
 assert.equal(cache.show('hover','A'),first);
 assert.equal(cache.hasPendingHover,true);
 cache.show('selected','B');
 cache.show('hover',null);
 await first;
 assert.equal(cache.hasPendingHover,false);
 await cache.show('hover','A');
 assert.deepEqual(ids,['mapillary-cached-selected-B','mapillary-cached-hover-A']);
 const late=cache.show('hover','C');
 cache.dispose();await late;
 await new Promise(resolve=>setTimeout(resolve,10));
 assert.equal(ids.length,2);
});

test('hidden selections attach hidden and only visibility transitions reach the SDK',()=>{
 const writes=[],attached=[];
 const cache=new NativeTileHighlightCache({
   create:(_,id)=>{let state=true;return {get visible(){return state},set visible(v){writes.push(v);state=v},destroy(){}};},
   attach:l=>attached.push(l.visible),remove(){}
 },{layers:[]});
 cache.setSelectedVisible(false);
 cache.show('selected','A');cache.show('selected','A');
 cache.setSelectedVisible(false);cache.setSelectedVisible(true);cache.setSelectedVisible(true);
 cache.show('selected','A');cache.show('hover','A');
 assert.deepEqual(attached,[false,true]);assert.deepEqual(writes,[false,true]);
});

test('3D highlights insert in display order with zero redundant moves and repair external changes',()=>{
 const {nativeHighlightIndex,orderCoverageLayers}=load('features/coverage/nativeCoverageLayers');
 const {LAYER_IDS}=load('utils/constants');
 const base={id:LAYER_IDS.COVERAGE_VT}, signs={id:LAYER_IDS.TRAFFIC_SIGNS_VT},active={id:'active'};
 const list=[{id:'basemap'},base,signs,active],moves=[];
 const map={layers:{indexOf:l=>list.indexOf(l),includes:l=>list.includes(l),getItemAt:i=>list[i],
   toArray:()=>list.slice(),get length(){return list.length}},findLayerById:id=>list.find(l=>l.id===id),
   reorder(l,i){assert.notEqual(list.indexOf(l),i);moves.push(l.id);list.splice(list.indexOf(l),1);list.splice(i,0,l)}};
 let reports=0;
 const check=()=>orderCoverageLayers(map,()=>active,()=>reports++);
 const cache=new NativeTileHighlightCache({
   create:(_,id)=>({id,visible:true,destroy(){}}),
   attach:l=>{list.splice(nativeHighlightIndex(map,base,l.id.startsWith('mapillary-cached-selected-')),0,l);check()},
   remove:l=>list.splice(list.indexOf(l),1)
 },{layers:[]});
 for(let i=0;i<38;i++){cache.show('hover',String(i));cache.show('selected',String(i))}
 assert.equal(moves.length,0);assert.equal(list.length,8);
 assert.deepEqual(list.slice(2,6).map(l=>l.id.split('-')[2]),['hover','hover','selected','selected']);
 const desired=list.slice();
 list.splice(1,0,list.pop());list.splice(2,0,list.splice(list.indexOf(signs),1)[0]);
 check();assert.deepEqual(list,desired);assert.ok(moves.length>0);
 assert.equal(reports,moves.length);check();assert.equal(reports,moves.length);
 assert.equal(nativeHighlightIndex(map,null,true),undefined);
});

test('split cleanup bounds detached layers, preserves selection and drains on disposal',()=>{
 let now=0, serial=0
 const timers=new Map(), destroyed=[], attached=new Set(), stages=[]
 const mod={exports:{}}
 const source=fs.readFileSync(path.join(__dirname,'../src/features/coverage/NativeTileHighlightCache.ts'),'utf8')
 new Function('exports','performance','setTimeout','clearTimeout',ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText)(
   mod.exports,{now:()=>now},fn=>{timers.set(++serial,fn);return serial},id=>timers.delete(id))
 let cost=1
 const cache=new mod.exports.NativeTileHighlightCache({
   deferHoverDestroy:true,measureHighlight(role,stage,run){ stages.push(role+'.'+stage);return run() },
   create(_,id){now+=cost;return {id,visible:true,destroy(){destroyed.push(id)}}},
   attach(layer){attached.add(layer)},remove(layer){attached.delete(layer)}
 },{layers:[]})
 for(const id of ['A','B','C'])cache.show('hover',id)
 assert.equal(timers.size,0)
 cost=10
 cache.show('hover','D')
 assert.equal(timers.size,1);assert.equal(attached.size,2)
 cache.show('hover','E')
 assert.equal(timers.size,1);assert.equal(attached.size,2)
 for(const id of ['A','B','C'])cache.show('selected',id)
 assert.equal(timers.size,1);assert(destroyed.includes('mapillary-cached-selected-A'))
 timers.values().next().value()
 assert(stages.includes('hover.deferredDestroy'));assert.equal(timers.size,0)
 cache.show('hover','F');assert.equal(timers.size,1)
 cache.dispose();assert.equal(timers.size,0);assert.equal(attached.size,0)
 assert.equal(new Set(destroyed).size,9);assert.equal(destroyed.length,9)
})
