const { readFileSync } = require('node:fs');
const { resolve, dirname } = require('node:path');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ts = require(process.env.MAPILLARY_TYPESCRIPT || 'typescript');
const { chromium } = require(process.env.MAPILLARY_PLAYWRIGHT || 'playwright-core');

const root = resolve(__dirname, '..');
function load(file) {
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
    fileName: file,
    compilerOptions: {
      target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.React, jsxFactory: 'jsx',
    },
  });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', outputText)(m, m.exports, name => {
    if (name === 'react') return React;
    if (name === 'jimu-core') return { React, jsx: React.createElement };
    if (name.endsWith('/WidgetLocale')) return { useWidgetLocale: () => ({
      locale: 'es', direction: 'ltr',
      t: key => ({
        uiFindYourPointOfView: 'Encuentra tu punto de vista.',
        uiStreetImageryConnectedByTheMap: 'Imágenes de calle conectadas por el mapa.',
        uiStartExploring: 'Empezar a explorar',
        uiPreparingYourTools: 'Preparando tus herramientas',
      })[key] || 'Mapillary Explorer',
    }) };
    return load(resolve(dirname(file), name + '.ts'));
  });
  return m.exports;
}

async function main() {
  const { SplashScreen } = load(resolve(root, 'src/components/SplashScreen.tsx'));
  const { nextSplashScene } = load(resolve(root, 'src/styles/splashScreen.ts'));
  const { textButtonCss } = load(resolve(root, 'src/styles/textButtons.ts'));
  const html = renderToStaticMarkup(React.createElement(SplashScreen, {
    showIntro: true, filtersLoaded: false, onDismiss() {},
  }));
  const remembered = new Map();
  const storage = { getItem: key => remembered.get(key), setItem: (key, value) => remembered.set(key, value) };
  const folder = 'https://widget.test/nested/widget/';
  const base = 'https://host.test/';
  const scenes = ['istanbul', 'new-york', 'paris', 'lisbon', 'tokyo', 'cape-town', 'istanbul'].map(name =>
    `${folder}dist/runtime/assets/street-intro/${name}.webp?v=${name === 'lisbon' ? 'daylight-2' : 'daylight'}`);
  assert.deepEqual(scenes.map(() => nextSplashScene(folder, base, storage)), scenes);
  assert.equal(nextSplashScene('file:///tmp/widget/', base, storage), undefined);
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1500, height: 950 } });
    await page.route(folder + '**', route => {
      const name = new URL(route.request().url()).pathname.split('/').at(-1);
      return route.fulfill({ path: resolve(root, 'src/runtime/assets/street-intro', name) });
    });
    let sceneIndex = 0;
    for (const [width, height] of [[216, 150], [240, 180], [280, 200], [393, 280], [700, 480], [900, 550], [1440, 900]]) {
      const sceneUrl = scenes[sceneIndex++ % (scenes.length - 1)];
      await page.setContent(`<style>body{margin:0}${textButtonCss}</style><main style="position:relative;width:${width}px;height:${height}px">${html}</main>`);
      assert.equal(await page.getByRole('button').count(), 0);
      await page.locator('.mly-intro-scene').evaluate((element, url) => {
        element.style.backgroundImage = `url(${JSON.stringify(url)})`;
      }, sceneUrl);
      const bounds = await page.locator('.mly-intro-brand').boundingBox();
      const card = await page.locator('.mly-intro-layout').boundingBox();
      assert(bounds && card && bounds.y + bounds.height <= card.y + card.height,
        JSON.stringify({ width, height, bounds, card }));
      assert(bounds.x >= card.x && bounds.x + bounds.width <= card.x + card.width);
      assert(bounds.width > 0);
      assert.equal(await page.locator('.mly-intro-scene').isVisible(), true);
      const status = await page.getByRole('status').boundingBox();
      assert(status && status.y + status.height <= card.y + card.height);
      const headline = await page.locator('.mly-intro-copy h2').boundingBox();
      assert(headline && headline.y >= bounds.y + bounds.height);
      {
        const scene = page.locator('.mly-intro-scene');
        const artwork = await scene.evaluate(element => getComputedStyle(element).backgroundImage.match(/url\("([^"]+)"\)/)?.[1]);
        assert.equal(artwork, sceneUrl);
        assert(await page.evaluate(async url => {
          const image = new Image();
          image.src = url;
          await image.decode();
          return image.naturalWidth >= 1500 && image.naturalHeight >= 900;
        }, artwork));
        if (process.env.MLY_SPLASH_PREVIEW && width === 1440) {
          await page.locator('main').screenshot({ path: process.env.MLY_SPLASH_PREVIEW });
        }
      }
    }
    const logo = page.locator('.mly-intro-brand img');
    assert(await logo.evaluate(image => image.currentSrc === image.src && image.naturalWidth > 0));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await page.locator('.mly-intro-scene').evaluate(el => getComputedStyle(el).animationName), 'none');
    console.log('Street rotation, static logo, responsive layout, and reduced motion passed.');
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
