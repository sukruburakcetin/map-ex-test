const { chromium } = require(process.env.MAPILLARY_PLAYWRIGHT || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
const ts = require(process.env.MAPILLARY_TYPESCRIPT || 'typescript');
const assert = require('node:assert/strict');
const read = name => fs.readFileSync(path.join(__dirname,'../src',name),'utf8');
const compile = source => ts.transpileModule(source, {compilerOptions:{
  module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2020
}}).outputText;
const style = {};
new Function('exports',compile(read('styles/fullscreenViewer.ts')))(style);
const panels = {}, appearance = {};
new Function('exports',compile(read('styles/controlPanels.ts')))(panels);
new Function('exports',compile(read('styles/appearance.ts')))(appearance);
const sdkCss = process.env.MAPILLARY_CSS || path.join(path.dirname(require.resolve('mapillary-js')), 'mapillary.css');
const controls = read('components/FullscreenControls.tsx');
const idle = compile(controls.slice(controls.indexOf('export function watchFullscreenIdle'),
  controls.indexOf('/** Keep portal controls')));

async function run() {
  const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH || undefined });
  try {
    for (const hasTouch of [false,true]) {
      const page = await browser.newPage({hasTouch,reducedMotion:'reduce'});
      await page.clock.install();
      await page.setContent('<main style="height:100vh" class="mly-fullscreen-viewer mly-minimap-expanded">' +
        '<div class="mly-fullscreen-controls"><button>Eye</button></div>' +
        '<div class="minimap-container"><div class="mly-fullscreen-map-header">Header</div>' +
        '<div class="mly-mini-nav"><button>+</button></div><div class="mly-fullscreen-map-viewport"></div></div></main>');
      await page.addStyleTag({path:sdkCss});
      await page.addStyleTag({content:panels.viewerCompactPlaybackCss + style.responsiveCss});
      await page.evaluate(themes => {
        const host = document.createElement('section');
        document.querySelector('main').append(host);
        host.innerHTML = `
          <div class="mapillary-zoom-container">
            <div class="mapillary-zoom-in-button"><div class="mapillary-zoom-in-icon"></div></div>
            <div class="mapillary-zoom-out-button-inactive"><div class="mapillary-zoom-out-icon"></div></div>
          </div>
          <div class="mapillary-bearing-indicator-container">
            <div class="mapillary-bearing-indicator-background">
              <div class="mapillary-bearing-indicator-background-circle"></div>
              <div class="mapillary-bearing-indicator-background-arrow"></div>
            </div>
            <div class="mapillary-bearing-north"></div>
            <svg><path stroke="#FFF"/><circle fill="#FFF"/></svg>
          </div>`;
        const css = selector => getComputedStyle(host.querySelector(selector));
        for (const name of ['mly-viewer-workspace','mly-fullscreen-imagery']) {
          host.className = name;
          for (const [theme,vars] of Object.entries(themes)) {
            host.style.cssText = '';
            for (const [key,value] of Object.entries(vars)) host.style.setProperty(key,value);
            host.style.color = 'var(--mly-theme-text)';
            host.style.backgroundColor = 'var(--mly-theme-panel)';
            const { color, backgroundColor } = getComputedStyle(host);
            for (const selector of ['.mapillary-bearing-indicator-background-circle','.mapillary-bearing-indicator-background-arrow',
              '.mapillary-zoom-in-button','.mapillary-zoom-out-button-inactive']) {
              if (css(selector).backgroundColor !== backgroundColor) throw Error(name+' '+theme+' '+selector);
            }
            if (css('circle').fill !== color || css('path').stroke !== color ||
                css('.mapillary-bearing-north').borderBottomColor !== color) throw Error('Compass '+theme);
            const filter = ['light','sandstone'].includes(theme) ? 'brightness(0.16)' : 'none';
            if (css('.mapillary-zoom-in-icon').filter !== filter ||
                css('.mapillary-zoom-out-icon').opacity !== '0.35') throw Error('Zoom '+theme);
          }
        }
        host.style.backgroundColor = '';
      }, appearance.widgetThemeStyles);
      const navigation = () => page.evaluate(() => {
        const css = selector => getComputedStyle(document.querySelector(selector));
        return [css('.mapillary-zoom-container').opacity,css('.mapillary-bearing-indicator-container').opacity,
          css('.mapillary-zoom-in-button').pointerEvents, css('.mapillary-bearing-indicator-background-circle').pointerEvents];
      });
      await page.mouse.move(900,500);
      await page.addScriptTag({content:'var exports = {};'+idle+';window.stopIdle=exports.watchFullscreenIdle(document.querySelector("main"))'});
      const opacity = () => page.evaluate(() => [...document.querySelectorAll('.mly-fullscreen-controls,.mly-mini-nav,.mly-fullscreen-map-header,.mly-fullscreen-map-viewport')].map(el=>getComputedStyle(el).opacity));
      const size = await page.locator('.mly-mini-nav button').boundingBox();
      assert.equal(size.width,hasTouch?30:26);
      assert.equal(size.height,hasTouch?30:26);
      await page.clock.fastForward(3600);
      assert.deepEqual(await opacity(),['0','0','0','1']);
      assert.deepEqual(await navigation(),['0','0','none','none']);
      if (hasTouch) await page.touchscreen.tap(800,400);
      else await page.mouse.move(800,400);
      assert.deepEqual(await opacity(),['1','1','1','1']);
      assert.deepEqual(await navigation(),['1','1','auto','auto']);
      await page.keyboard.press('Tab');
      await page.clock.fastForward(3600);
      assert.deepEqual(await opacity(),['1','1','1','1']);
      await page.evaluate(()=>window.stopIdle());
      await page.close();
    }
    console.log('Expanded fullscreen idle, wake, focus and sizing passed for mouse and touch.');
  } finally { await browser.close(); }
}
run().catch(e=>{ console.error(e); process.exitCode=1; });
