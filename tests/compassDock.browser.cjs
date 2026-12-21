const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const ts = require(process.env.MAPILLARY_TYPESCRIPT || 'typescript');
const {chromium} = require(process.env.MAPILLARY_PLAYWRIGHT || 'playwright');
function compile(name) {
  return ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src',name+'.ts'),'utf8'),
    {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
}
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    const page=await browser.newPage();
    await page.setContent('<main class="mly-fullscreen-viewer" style="position:relative;height:600px"><div class="mapillary-bearing-indicator-container"></div><div class="mapillary-zoom-container"></div><div class="glass-image-utility-panel mly-utility-dock"></div></main>');
    const styles={};
    new Function('exports',compile('styles/controlPanels'))(styles);
    await page.addStyleTag({path:process.env.MAPILLARY_CSS||path.join(path.dirname(require.resolve('mapillary-js')),'mapillary.css')});
    await page.addStyleTag({content:styles.utilityDockCss});
    await page.addScriptTag({content:'var exports={};'+compile('components/fullscreenUtilityPlacement')});
    const results=await page.evaluate(async()=>{
      const [bearing,zoom,dock]=document.querySelectorAll('main > div');
      const host=dock.parentElement;
      let stop;
      dock.style.height="36px";
      const settle=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const bounds=el=>el.getBoundingClientRect();
      const errors=[];
      for(const full of [true,false]) {
        stop?.();
        host.className=full?"mly-fullscreen-viewer":"mly-viewer-workspace";
        stop=exports.observeFullscreenUtility(dock);
        for(const compact of [false,true]) for(const size of [36,140]){
        host.style.transform=compact?'scale(.85)':'none';
        bearing.classList.toggle('mapillary-bearing-compact',compact);
        bearing.style.bottom=compact?'39px':'34px';
        zoom.classList.toggle('mapillary-zoom-compact',compact);
        dock.style.setProperty('width',size+'px','important');
        await settle();
        errors.push(Math.abs(bounds(dock).bottom-bounds(bearing).bottom));
        if(bounds(dock).right>bounds(bearing).left) throw Error('Compass overlap');
      }
      }
      const arrow=document.createElement('div');
      arrow.className='DirectionsPerspectiveArrow';
      arrow.style.cssText='position:absolute;bottom:40px;right:65px;width:32px;height:32px';
      host.append(arrow);
      await settle();
      if(bounds(dock).bottom>bounds(arrow).top) throw Error(JSON.stringify([errors,bounds(dock),bounds(arrow),dock.style.cssText]));
      stop();
      if(dock.style.bottom) throw Error('Cleanup');
      return errors;
    });
    assert.ok(Math.max(...results)<0.5,JSON.stringify(results));
    console.log('8 alignment checks, arrow clearance and cleanup passed');
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
