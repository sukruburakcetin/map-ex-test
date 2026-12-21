// SDK stylesheet with simulated safe areas. Measure physical bounds in either direction.
const fs = require('node:fs'), path = require('node:path');
const ts = require(process.env.MAPILLARY_TYPESCRIPT || 'typescript');
const {chromium} = require(process.env.MAPILLARY_PLAYWRIGHT || 'playwright');
function load(file) {
  const source = fs.readFileSync(path.join(__dirname,'../src/styles',file+'.ts'),'utf8');
  const out = {};
  new Function('exports',ts.transpileModule(source,{compilerOptions:{
    module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020
  }}).outputText)(out);
  return out;
}
const v=load('fullscreenViewer'), c=load('controlPanels');
const css=c.controlBarCompactCss+c.viewerCompactPlaybackCss+v.responsiveCss+v.fullscreenControlRailCss;
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    const page=await browser.newPage({hasTouch:true});
    const sdk=process.env.MAPILLARY_CSS||path.join(path.dirname(require.resolve('mapillary-js')),'mapillary.css');
    let count=0;
    const failures=[];
    for(const [width,height] of [[320,568],[360,640],[375,812],[400,750],[401,740],[390,844],[568,320],[667,375],[768,1024],[769,320],[769,340],[812,375],[844,390],[932,430],[1024,768],[1440,900]]){
      await page.setViewportSize({width,height});
      await page.setContent('<main></main>');
      await page.addStyleTag({path:sdk});
      await page.addStyleTag({content:css.replace(/env\(safe-area-inset-(\w+),\s*0px\)/g,'var(--$1,0px)')});
      const results=await page.evaluate(({width,height,overlay,map,header,expand})=>{
        const root=document.querySelector('main');
        Object.assign(root.style,overlay);
        const errors=[];
        for(const dir of ['ltr','rtl']) for(const cutout of [false,true]) for(const playback of [false,true]) for(const mode of ['hidden','standard','expanded']){
          const side=cutout && width>height ? 44:0, bottom=cutout?21:0, top=cutout && height>width?32:0;
          for(const [key,value] of Object.entries({left:side,right:side,top,bottom})) root.style.setProperty('--'+key,value+'px');
          const expanded=mode==='expanded';
          root.dir=dir;
          root.className='mly-fullscreen-viewer'+(expanded?' mly-minimap-expanded':'')+(mode==='hidden'?'':' mly-minimap-visible');
          root.innerHTML=`<div class="glass-control-panel mly-control-rail mly-fullscreen-controls" id="rail">
            <button class="mly-rail-button"></button><span class="mly-rail-divider"></span>
            <button class="mly-rail-button"></button><button class="mly-rail-button"></button></div>
            <div class="mly-fullscreen-imagery">
            <div id="zoom" class="mapillary-zoom-container ${width<640?'mapillary-zoom-compact':''}"></div>
            <div id="bearing" class="mapillary-bearing-indicator-container ${width<640?'mapillary-bearing-compact':''}"></div>
            <div class="mapillary-sequence-container"><div id="step" class="mapillary-sequence-stepper"></div><div id="play" class="mapillary-sequence-controls ${playback?"mapillary-sequence-controls-expanded":""}"></div></div></div>
            <div id="card" class="mly-capture-card">
              <div class="mly-fullscreen-location"><div style="overflow:hidden;white-space:nowrap;text-overflow:ellipsis">Thessalonikis • Very long translated street name</div>
                <button id="coords" dir="ltr"><svg></svg>-40.430998, -123.416864</button></div>
              <div class="mly-frame-summary"><bdi><svg></svg>long_contributor_name_123456789</bdi>
                <span><svg></svg>28 September 2022</span><span data-band="fair"><span class="mly-quality-prefix">Quality · </span>Fair</span></div>
            </div>
            <div class="minimap-container" id="map" data-has-image-coordinates="true">
            <div id="header" class="mly-fullscreen-map-header">Capture</div>
            <div id="nav" class="mly-mini-nav">${'<button>+</button>'.repeat(expanded?5:6)}</div>
            <button id="expand" class="mly-fullscreen-map-expand"></button></div>`;
          const el=id=>document.getElementById(id);
          Object.assign(el('map').style,map);
          Object.assign(el('header').style,header);
          Object.assign(el('expand').style,expand);
          const rect=id=>el(id).getBoundingClientRect();
          const ids=['rail','zoom','bearing','step','play'];
          if(mode!=='hidden') ids.push('map');
          if(width>768 && !expanded) ids.push('card');
          const fail=msg=>errors.push([width,dir,cutout,mode,msg]);
          if(width>768 && !expanded){
            if(rect('card').width<1 || el('card').scrollWidth>el('card').clientWidth+1 ||
              el('coords').scrollWidth>el('coords').clientWidth+1) fail('card overflow');
            if(rect('card').left<width/2)fail('card placement');
          }else if(rect('coords').width)fail('duplicate location');
          for(const [i,id] of ids.entries()){
            const r=rect(id);
            if(r.left<side-.5||r.right>width-side+.5||r.top<top-.5||r.bottom>height-bottom+.5) fail(id+' inset');
            for(const other of ids.slice(i+1)){
              const b=rect(other);
              if(Math.min(r.right,b.right)-Math.max(r.left,b.left)>.5 && Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>.5) fail(id+' vs '+other);
            }
          }
          if(mode!=='hidden'){
            const n=rect('nav'),m=rect('map');
            if(n.left<m.left||n.right>m.right||n.bottom>m.bottom||n.top<m.top)fail('navigation clipped');
          }
        }
        return errors;
      },{width,height,overlay:v.overlay,map:v.getMinimapContainerStyle(true),header:v.minimapHeader,expand:{...v.expandButton,width:'26px',height:'26px'}});
      count+=24;
      failures.push(...results);
    }
    console.log(count,'cases',failures.length,'violations', [...new Set(failures.map(f=>f[0]+' '+f[4]))]);
    if(failures.length)process.exitCode=1;
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
