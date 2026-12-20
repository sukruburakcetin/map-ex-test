/** Solar presentation contracts with controlled SDK loading and recording owners. */
const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');
const root=path.resolve(__dirname,'..'),compile=s=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
const source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n'),sf=ts.createSourceFile('widget.tsx',source,99,true,4),widget=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='Widget'),member=name=>widget.members.find(n=>n.name?.getText(sf)===name).getText(sf);

const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject}};
function fixture({cold=false,type='2d',enabled=true,altitude=30,stamp=123456789,images=null,state={},fail=null,onSun=null,onRender=null}={}){
 const trace=[],gate=deferred(),map={id:'map-A'},view={id:'view-A',type,map},image={id:'A',lon:1,lat:2,captured_at:stamp},local={imageId:'A',isSolarMode:true,jimuMapView:{view},sequenceImages:images||[image],...state};let flag=enabled,current;
 const record=(name,...args)=>{trace.push([name,...args]);if(fail===name)throw 'failed '+name};
 const getSunPosition=(...args)=>{record('sun',...args);onSun?.(f);return{azimuth:90,altitude}};
 const loadModules=ids=>{record('load',ids);return gate.promise};
 const m={exports:{}};new Function('require','module','exports',compile(fs.readFileSync(root+'/src/features/solar/updateSolarModel.ts','utf8')))(name=>{assert.equal(name,'../../utils/geoUtils');return{getSunPosition}},m,m.exports);
 const Runtime=new Function('updateSolarModel','getSunPosition','loadArcGISJSAPIModules',compile('class Runtime{'+(member('_solarModelHost')+'\n'+member('updateSolarGraphics'))+'};return Runtime;'))(m.exports.updateSolarModel,getSunPosition,loadModules);
 const w=new Runtime();Object.defineProperty(w,'state',{get(){record('state');return local}});w.props={config:{}};Object.defineProperty(w.props.config,'enableSolar',{get(){record('enabled',flag);return flag}});
 const overlay={revision:0,layer:cold?null:{id:'existing',removeAll:()=>record('removeAll')},create(v,factory){record('create',v.id);this.layer=factory({id:'solar-layer'})},prepare(m){record('prepare',m.id)},renderVectors(img,sun,factory){record('vectors',img.id,sun);factory({id:'vector'});onRender?.(f)}};
 w.ensureSolarMapOverlay=()=>{record('overlay');return overlay};w._t=key=>{record('translate',key);return 'translated'};w.showToast=(...args)=>record('toast',...args);w._solarViewer={detach:viewer=>record('detach',viewer.id)};
 w.ArcGISModules={Graphic:class{constructor(properties){record('graphic',properties)}}};w.mapillaryViewer={id:'viewer-A'};
 w.ensureSolarViewerOwner=()=>{record('viewerOwner');return{update:(viewer,azimuth,altitude)=>record('viewer',viewer?.id,azimuth,altitude)}};
 w.ensureSolarSceneLighting=()=>{record('lightingOwner');return{update:(v,date,predicate)=>{record('lighting',v.id,date?.getTime() ?? null);current=predicate}}};
 const Layer=class{constructor(properties){record('layerNew',properties)}};
 const f={w,local,trace,view,map,image,overlay,gate,run:()=>w.updateSolarGraphics(),load:()=>gate.resolve([Layer]),enabled:value=>flag=value,current:()=>current};return f;
}
function effects(f) {
 return f.trace.map(([name])=>name).filter(name=>!['state','enabled'].includes(name));
}
function presentation(type,cold=false){
 return ['overlay','sun',...(type==='3d'?['lightingOwner','lighting']:[]),
   ...(cold?['load','create','layerNew']:[]),'prepare','vectors','graphic','viewerOwner','viewer'];
}
async function exercise(action,options) {
 const f=fixture(options);
 await action(f);
 if(options?.fail){
   const order=presentation(options.type,options.cold);
   assert.deepEqual(effects(f),order.slice(0,order.indexOf(options.fail)+1));
 }
 return f;
}
test('3D without an image retains scene lighting while clearing the photo overlay',async()=>{
 const f=fixture({type:'3d',state:{imageId:null}});
 await f.run();
 assert.deepEqual(effects(f),['overlay','removeAll','detach','lightingOwner','lighting']);
 assert.deepEqual(f.trace.find(e=>e[0]==='lighting'),['lighting','view-A',null]);
});
test('a live capture timestamp takes priority over an incomplete sequence',async()=>{
 const f=fixture({images:[]});
 f.w._liveSequenceFrames={current:f.image};
 await f.run();
 assert.deepEqual(f.trace.find(e=>e[0]==='sun'),['sun',123456789,2,1]);
 assert.deepEqual(effects(f),presentation('2d'));
});
for(const [name,options] of [['disabled',{enabled:false}],['nonboolean config',{enabled:'true'}],['inactive',{state:{isSolarMode:false}}],['no map view',{state:{jimuMapView:null}}]])test(name+' starts no solar work',()=>exercise(async f=>{await f.run();assert.deepEqual(effects(f),[])},options));
for(const stamp of [undefined,0,null])test('missing/falsy timestamp clears after localized feedback '+stamp,()=>exercise(async f=>{await f.run();assert.deepEqual(effects(f),['overlay','translate','toast','removeAll','detach']);assert.deepEqual(f.trace.find(e=>e[0]==='toast'),['toast','translated',3000])},stamp===undefined?{images:[{id:'A',lon:1,lat:2}]}:{stamp}));
test('missing matching sequence image reports the existing timestamp message',()=>exercise(async f=>{await f.run();assert.deepEqual(f.trace.find(e=>e[0]==='translate'),['translate','appCannotModelSolarDataImageIsMissingATimestamp']);assert.deepEqual(effects(f),['overlay','translate','toast','removeAll','detach'])},{images:[]}));
for(const altitude of [-10,0])test('sun at/below horizon clears without requesting a layer '+altitude,()=>exercise(async f=>{await f.run();assert.deepEqual(effects(f),['overlay','sun','translate','toast','removeAll','detach']);assert(!f.trace.some(e=>e[0]==='load'));assert.equal(f.trace.find(e=>e[0]==='toast')[2],4000)},{altitude}));
for(const type of ['2d','3d'])test(type+' warm overlay renders in order without SDK loading',()=>exercise(async f=>{await f.run();assert.deepEqual(effects(f),presentation(type));assert(!f.trace.some(e=>e[0]==='load'));assert.equal(!!f.current(),type==='3d')},{type}));
for(const type of ['2d','3d'])test(type+' cold overlay loads before resource creation',()=>exercise(async f=>{const task=f.run();assert(!f.trace.some(e=>e[0]==='create'));f.load();await task;assert.deepEqual(effects(f),presentation(type,true));assert.equal(f.trace.filter(e=>e[0]==='create').length,1)},{type,cold:true}));
for(const change of ['revision','mode','enabled','view','image'])test(change+' change during loading suppresses stale presentation',()=>exercise(async f=>{const task=f.run();if(change==='image')f.local.imageId='B';if(change==='revision')f.overlay.revision++;if(change==='mode')f.local.isSolarMode=false;if(change==='enabled')f.enabled(false);if(change==='view')f.local.jimuMapView={view:{id:'view-B',type:'2d',map:{id:'map-B'}}};f.load();await task;assert.deepEqual(effects(f),['overlay','sun','load']);assert(!f.trace.some(e=>e[0]==='create'))},{cold:true}));
test('replaced map rejects pending graphics',()=>exercise(async f=>{const task=f.run();f.view.map={id:'map-B'};f.load();await task;assert.deepEqual(effects(f),['overlay','sun','load'])},{cold:true}));
for(const change of ['revision','mode','enabled','view','image'])test('lighting predicate preserves live '+change+' behavior',()=>exercise(async f=>{await f.run();assert.equal(f.current()(),true);if(change==='revision')f.overlay.revision++;if(change==='mode')f.local.isSolarMode=false;if(change==='enabled')f.enabled(false);if(change==='view')f.local.jimuMapView=null;if(change==='image')f.local.imageId='B';assert.equal(f.current()(),false)},{type:'3d'}));
test('warm overlay stops if disabled after solar computation',()=>exercise(async f=>{await f.run();assert.deepEqual(effects(f),['overlay','sun'])},{onSun:f=>f.enabled(false)}));
test('lighting targets the starting scene and the viewer uses the latest owner',()=>exercise(async f=>{await f.run();assert.equal(f.trace.find(e=>e[0]==='viewer')[1],'viewer-B');assert.equal(f.trace.find(e=>e[0]==='lighting')[1],'view-A');assert.equal(f.current()(),false)},{type:'3d',onRender:f=>{f.w.mapillaryViewer={id:'viewer-B'};f.local.jimuMapView={view:{id:'view-B',type:'3d',map:{id:'map-B'}}}}}));
for(const fail of ['sun','prepare','vectors','graphic','viewerOwner','viewer','lightingOwner','lighting'])test(fail+' synchronous failure propagates without adding a catch',()=>exercise(async f=>{await assert.rejects(f.run(),e=>e==='failed '+fail)},{type:'3d',fail}));
test('SDK load rejection propagates without resource publication',()=>exercise(async f=>{const task=f.run();f.gate.reject('SDK failed');await assert.rejects(task,e=>e==='SDK failed');assert(!f.trace.some(e=>e[0]==='create'))},{cold:true}));
for(const fail of ['create','layerNew'])test(fail+' creation failure preserves ordering',()=>exercise(async f=>{const task=f.run();f.load();await assert.rejects(task,e=>e==='failed '+fail)},{cold:true,fail}));
test('repeated warm updates reuse the same overlay owner and advance its revision',()=>exercise(async f=>{await f.run();await f.run();assert.equal(f.overlay.revision,2);assert(!f.trace.some(e=>e[0]==='load'))}));
test('widget forwards the exact workflow promise through a stable host',()=>{let host;const promise=Promise.resolve();const Runtime=new Function('updateSolarModel',compile('class Runtime{'+member('_solarModelHost')+'\n'+member('updateSolarGraphics')+'};return Runtime;'))(value=>{if(host)assert.equal(host,value);host=value;return promise});const w=new Runtime();assert.equal(w.updateSolarGraphics(),promise);assert.equal(w.updateSolarGraphics(),promise)});
