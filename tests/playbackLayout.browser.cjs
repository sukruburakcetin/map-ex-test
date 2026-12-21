// Exercise production theme and layout CSS against an SDK-shaped DOM, without network traffic.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ts = require(process.env.MAPILLARY_TYPESCRIPT || 'typescript');
const { chromium } = require(process.env.MAPILLARY_PLAYWRIGHT || 'playwright');

function styles(name) {
  const file = path.join(__dirname, '../src/styles', name + '.ts');
  const result = {};
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
  });
  new Function('exports', js.outputText)(result);
  return result;
}

async function run() {
  const css = process.env.MAPILLARY_CSS || path.join(path.dirname(require.resolve('mapillary-js')), 'mapillary.css');
  const themes = styles('appearance').widgetThemeStyles;
  const rules = styles('controlPanels').viewerCompactPlaybackCss;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 600 } });
    await page.setContent('<style>body{margin:0}main{position:relative;height:500px}</style><main></main>');
    await page.addStyleTag({ path: css });
    await page.addStyleTag({ content: rules });
    const count = await page.evaluate(themes => {
      const root = document.querySelector('main');
      let count = 0;
      for (const [theme, vars] of Object.entries(themes))
        for (const host of ['normal', 'wide-panel', 'fullscreen'])
          for (const width of [320,390,768,800,1440])
            for (const expanded of [false,true]) {
              root.style.cssText = 'width:' + width + 'px';
              for (const [key,value] of Object.entries(vars)) root.style.setProperty(key,value);
              root.className = host === 'fullscreen' ? 'mly-fullscreen-imagery' : 'mly-viewer-workspace';
              root.innerHTML = (host === 'wide-panel' ? '<aside class="mly-info-panel is-open is-wide"></aside>' : '') +
                '<div class="mapillary-sequence-container">' +
                '<div class="mapillary-sequence-stepper"><div class="mapillary-sequence-icon"></div></div>' +
                '<div class="mapillary-sequence-controls ' + (expanded ? 'mapillary-sequence-controls-expanded' : '') + '">' +
                '<div class="mapillary-sequence-expander-button"></div><div class="mapillary-sequence-playback-button"></div>' +
                '<div class="mapillary-sequence-timeline-button"></div></div></div>';
              const get = name => root.querySelector('.mapillary-sequence-' + name);
              const box = name => get(name).getBoundingClientRect();
              const check = (ok, message) => {
                if (!ok) throw Error([theme,host,width,expanded,message].join(' '));
              };
              const lane = box('container'), step = box('stepper'), controls = box('controls');
              check(lane.left >= 0 && lane.right <= width, 'lane bounds');
              check(Math.abs(step.right-controls.left)<1 && step.height===24 && controls.height===24, 'stepper geometry');
              const speed = box('playback-button'), timeline = box('timeline-button');
              const inside = b => b.width>0 && b.left>=lane.left-1 && b.right<=lane.right+1;
              check(inside(step) && inside(controls), 'first row bounds');
              if (expanded) {
                check(inside(speed) && inside(timeline) && speed.right<=timeline.left+1 &&
                  (lane.width>=144 ? speed.top===controls.top && speed.left>=box('expander-button').right-1 : Math.min(speed.top,timeline.top)>=controls.bottom), JSON.stringify([speed,timeline,controls]));
              } else check(!speed.width && !timeline.width, 'collapsed buttons');
              const light = ['light','sandstone'].includes(theme);
              check(getComputedStyle(get('icon')).filter === (light ? 'brightness(0.16)' : 'none'), 'icon filter');
              count++;
            }
      return count;
    }, themes);
    assert.equal(count, 180);
    console.log(count, 'playback layout cases passed');
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
