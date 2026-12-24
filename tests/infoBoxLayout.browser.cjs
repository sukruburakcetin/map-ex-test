/** Real Chromium layout regression for the actual coverage/routing components and styles.
 * MAPILLARY_TYPESCRIPT points to typescript.js; Playwright must have Chromium available.
 * Real React renders static markup through the Jimu bindings supplied by the fixture.
 */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript'),{chromium}=require(process.env.MAPILLARY_PLAYWRIGHT||'playwright'),root=process.env.INFOBOX_LAYOUT_SOURCE_ROOT||path.resolve(__dirname,'../src');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const jsx = React.createElement;
const cache = new Map();

function load(rel){if(cache.has(rel))return cache.get(rel);const m={exports:{}};const file=path.join(root,rel);const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,jsxFactory:'jsx',jsxFragmentFactory:'React.Fragment'}}).outputText;new Function('require','module','exports',code)(id=>id==='jimu-core'?{React,jsx}:id==='react'?React:id==='react-dom'?{createPortal:x=>x}:load(path.posix.normalize(path.posix.join(path.posix.dirname(rel),id+(id.endsWith('.tsx')||id.endsWith('.ts')?'':fs.existsSync(path.join(root,path.posix.dirname(rel),id+'.tsx'))?'.tsx':'.ts')))),m,m.exports);cache.set(rel,m.exports);return m.exports}
const cloud=load('features/point-cloud/PointCloudToolSections.tsx'),status=load('features/point-cloud/PointCloudStatusSection.tsx'),calibration=load('features/point-cloud/PointCloudCalibrationControls.tsx'),corridor=load('features/point-cloud/PointCloudCorridorControls.tsx'),exporter=load('features/point-cloud/PointCloudExportControls.tsx'),detection=load('features/detections/DetectionToolsSection.tsx'),footer=load('components/info-box/ScrollDiscoveryFooter.tsx'),{miniJoyStyle}=load('utils/styles.ts');
function html(node) {
  return Array.isArray(node)
    ? renderToStaticMarkup(jsx(React.Fragment, null, ...node))
    : renderToStaticMarkup(node);
}

const {CoverageAnalysisResults}=load('features/coverage/CoverageAnalysisResults.tsx'),{RouteControls,RoutePointControls}=load('features/routing/RouteControls.tsx'),styles=load('styles/infoBox.ts');
const baseRoute={runtimeRoutingEngine:'world',runtimeTravelMode:'drive',routeSpareMinutes:120,routeStartPoint:[1,2],routeEndPoint:[3,4]};
// The InfoBox now owns dismissal and route navigation outside the result card.
const box = ts.createSourceFile('InfoBox.tsx',fs.readFileSync(path.join(root,'components/InfoBox.tsx'),'utf8'),99,true,ts.ScriptKind.TSX);
function buttonMarkup(name) {
  let element;
  function visit(n) {
    if (ts.isJsxElement(n) && n.openingElement.getText(box).includes(name)) element=n;
    ts.forEachChild(n,visit);
  }
  visit(box);
  assert(element,name);
  const code=ts.transpileModule('function render(){return ('+element.getText(box)+')}',{
    compilerOptions:{target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.React,jsxFactory:'jsx'}
  }).outputText;
  const render=new Function('jsx',code+';return render')(jsx);
  const {en}=load('i18n/messages.ts');
  return html(render.call({context:{t:key=>en[key]}}));
}
const dismiss=buttonMarkup('mly-coverage-clear');
function content(state){
  if (state.startsWith('area-')) return html(jsx(corridor.PointCloudCorridorControls,{
    cloudArea:{mode:state.slice(5),radius:50,guides:true},onCloudAreaChange:()=>{},
    pointCloudLength:40,pointCloudWidth:20,pointCloudMaxLength:120,pointCloudMaxWidth:80,
    onLengthChange:()=>{},onWidthChange:()=>{},pointCloudCorridorPointCount:257419
  }));
if(state.startsWith('cloud')){const active=state==='cloudactive';return '<details open class="mly-info-more"><summary>Tools & details</summary>'+html([jsx(cloud.PointCloudMeasureTools,{isMeasureMode:active,measurePoints:[]}),jsx(cloud.PointCloudLassoTools,{isLassoMode:active}),jsx(cloud.PointCloudSightTools,{isSightMode:active,sightTargets:[]}),jsx(cloud.PointCloudViewshedTools,{isViewshedMode:active}),jsx(calibration.PointCloudCalibrationControls,{showCalibrationPanel:active,nudgeStep:1,miniJoyStyle}),jsx(status.PointCloudAdaptiveControl,{pointCloudAdaptive:true}),jsx(status.PointCloudStatus,{pointCloudSummary:'123456 visible · Loaded cloud',pointCloudIncomplete:true}),jsx(corridor.PointCloudCorridorControls,{pointCloudLength:0,pointCloudMaxLength:700,pointCloudActualLength:650,pointCloudWidth:0,pointCloudMaxWidth:80,pointCloudActualWidth:70,onWidthChange:()=>{}}),jsx(exporter.PointCloudExportControls,{format:'csv'})])+'</details>'}if(['signs','objects','both'].includes(state))return '<details open class="mly-info-more"><summary>Tools & details</summary>'+html(jsx(detection.DetectionToolsSection,{trafficSignsActive:state!=='objects',objectsActive:state!=='signs',imageId:'image',detectionsActive:true,showAiTags:true}))+'</details>';if(state==='points')return html(jsx(RoutePointControls,baseRoute));const route={...baseRoute,routeData:state==='result'?{duration:99999,distance:987654,usefulCoverageMeters:123456,targetRealizationPercent:97,incrementalNoneMeters:123456,incrementalStaleMeters:98765,extraDurationMinutes:120,requestedExtraMinutes:120}:undefined};return html(jsx(CoverageAnalysisResults,{coverageAnalysisLoading:state==='loading',coverageAnalysisProgress:'Checking imagery and road coverage…',coverageResult:state==='loading'?undefined:{totalCount:999999,coveredCount:123456,percentCovered:20,freshCount:1000,agingCount:1000,staleCount:121456,noneCount:876543,freshKm:1234.56,agingKm:2345.67,staleKm:9876.54,noneKm:12345.67},coverageSegmentsVisible:true}))+
    (state==='loading'?'':dismiss+html(jsx(RouteControls,route)));
}
async function verifyThemes(browser) {
  const { widgetThemeStyles } = load('styles/appearance.ts');
  const page = await browser.newPage();
  let checks = 0;
  try {
    for (const [name, palette] of Object.entries(widgetThemeStyles)) {
      const variables = Object.entries(palette).map(([key, value]) => `${key}:${value}`).join(';');
      for (const wide of [false, true]) {
        for (const state of ['loading', 'draft', 'result']) {
          await page.setContent(`
            <style>${styles.infoDetailsCss}${styles.infoTaskNavigationCss}${styles.imageInformationCss}</style>
            <div style="${variables};width:360px;container-type:inline-size">
              <div class="mly-info-panel ${wide ? 'is-wide' : ''}"><div class="mly-info-body">${content(state)}</div></div>
            </div>`);
          const result = await page.evaluate(() => {
            const coverage = document.querySelector('.mly-coverage-results');
            const route = document.querySelector('.mly-route-controls');
            const luminance = value => {
              const rgb = value.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => value / 255);
              const linear = rgb.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
              return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
            };
            const contrast = (text, surface) => {
              const a = luminance(getComputedStyle(text).color);
              const b = luminance(getComputedStyle(surface).backgroundColor);
              return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
            };
            const ratios = [];
            for (const label of coverage.querySelectorAll('[role=status], .mly-coverage-tier-percent')) ratios.push(contrast(label, coverage));
            if (route) {
              for (const select of route.querySelectorAll('select')) ratios.push(contrast(select, select));
              ratios.push(contrast(route.querySelector('h3'), route));
            }
            const close = document.querySelector('.mly-coverage-clear');
            const actions = Array.from(route?.querySelectorAll('.mly-route-action') ?? [], button => {
              const { width, height } = button.getBoundingClientRect();
              ratios.push(contrast(button, button));
              return { width, height, bordered: parseFloat(getComputedStyle(button).borderTopWidth) > 0 };
            });
            const metricCards = Array.from(route?.querySelectorAll('div[title]') ?? []).filter(card =>
              ['MISSING', 'STALE'].includes(card.firstElementChild?.textContent.trim()));
            const metricsFit = metricCards.every(card => {
              const bounds = card.getBoundingClientRect();
              return Array.from(card.children).every(line => {
                const range = document.createRange();
                range.selectNodeContents(line);
                return Array.from(range.getClientRects()).every(rect =>
                  rect.left >= bounds.left && rect.right <= bounds.right);
              });
            });
            const closeBox = close?.getBoundingClientRect();
            return { ratios, metricCount: metricCards.length, metricsFit, separate: !route || (coverage.nextElementSibling === close && close.nextElementSibling === route),
              close: closeBox && {
                width: closeBox.width, height: closeBox.height,
                border: getComputedStyle(close).borderTopWidth,
                fits: close.scrollWidth <= close.clientWidth && closeBox.top >= coverage.getBoundingClientRect().bottom - 1,
              }, actions };
          });
          if (state !== 'loading') {
            assert(result.close.width >= 24 && result.close.height >= 24);
            assert(result.close.fits, 'The dismiss action must fit below the result card');
            assert.equal(result.close.border, '0px');
            assert(result.ratios.length > 0);
          }
          if (state === 'result') {
            assert.equal(result.metricCount, 2);
            assert(result.metricsFit, JSON.stringify({ name, wide, state, ...result }));
          }
          if (state === 'draft') {
            assert.equal(result.actions.length, 5);
            assert(result.actions.every(button => button.bordered && button.width >= 24 && button.height >= 30));
          }
          assert(result.separate, 'Routing must be a sibling of the coverage card');
          assert(result.ratios.every(ratio => ratio >= 4.5), JSON.stringify({ name, wide, state, ...result }));
          checks++;
        }
      }
    }
  } finally {
    await page.close();
  }
  console.log(`${checks} theme, width, and coverage-state combinations passed contrast checks.`);
}

(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,ignoreDefaultArgs:['--hide-scrollbars'],args:['--no-sandbox']});let cases=0;try{await verifyThemes(browser);for(const mobile of [false,true]){const context=await browser.newContext({viewport:mobile?{width:375,height:667}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});const page=await context.newPage();for(const hostWidth of [240,360,480,780])for(const wide of [false,true])for(const state of ['loading','draft','result','points','cloudidle','cloudactive','area-radius','area-street','area-all','signs','objects','both'])for(const footerMode of ['start','middle','end']){await page.setContent(`<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;color:white;background:#354c40} .host{position:relative;container-type:inline-size;width:${hostWidth}px;height:320px} ${styles.infoPanelResponsiveCss}${styles.infoDetailsCss}${styles.infoTaskNavigationCss} .mly-info-panel .mly-info-scroll{scrollbar-width:auto!important;scrollbar-gutter:stable;overflow-y:scroll!important}.mly-info-panel .mly-info-scroll::-webkit-scrollbar{display:block!important;width:12px}</style><div class="host"><div class="mly-info-panel${wide?' is-wide':''}" style="position:absolute;right:4px;top:2px;display:flex;flex-direction:column;max-height:260px"><div class="mly-info-header"><button class="mly-info-toggle">Image tools</button></div><div class="mly-info-body" style="min-height:0"><div class="mly-info-scroll" style="display:flex;flex-direction:column;overflow-y:auto;overflow-x:hidden;min-height:0">${content(state)}</div>${html(jsx(footer.ScrollDiscoveryFooter,{canScrollDown:footerMode!=="end",canScrollUp:footerMode!=="start",isOverflowing:true,scrollContainerRef:{current:null}}))}</div></div></div>`);const result=await page.evaluate(()=>{const panel=document.querySelector('.mly-info-panel'),scroll=document.querySelector('.mly-info-scroll'),box=panel.getBoundingClientRect();return{width:box.width,scrollable:scroll.scrollHeight>scroll.clientHeight,horizontalOverflow:scroll.scrollWidth-scroll.clientWidth,overflow:[...panel.querySelectorAll('div,span,button,select')].filter(e=>{if(e.closest('[aria-hidden="true"],.mly-coverage-scan'))return false;const r=e.getBoundingClientRect();return r.width>0&&(r.right>box.right+1||r.left<box.left-1)}).map(e=>({tag:e.tagName,text:e.textContent.slice(0,60),width:e.getBoundingClientRect().width}))}});assert.deepEqual(result.overflow,[],JSON.stringify({mobile,hostWidth,wide,state,footerMode,...result}));assert(result.horizontalOverflow<=1,JSON.stringify({mobile,hostWidth,wide,state,footerMode,...result}));if(['result','cloudactive'].includes(state))assert(result.scrollable,'Long results must scroll vertically');cases++}await context.close()}console.log(cases+' Chromium layout cases passed: compact/wide infobox, Widget Controller widths, touch/mobile, loading, analysis, route draft/result, saved waypoints, activated cloud settings, detection actions and footer.');}finally{await browser.close()}})().catch(e=>{console.error(e.message);process.exitCode=1});
