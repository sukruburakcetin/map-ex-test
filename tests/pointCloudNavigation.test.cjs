const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require(process.env.MAPILLARY_TYPESCRIPT || 'typescript');
const {JSDOM} = require('jsdom');

test('point cloud navigation shares rendering, focus and slicing state and releases subscriptions', async () => {
  const win = new JSDOM('<main/>').window;
  const globals = new Map();
  for (const key of ['window','document','HTMLSelectElement','HTMLElement','MutationObserver','Node','Event','getComputedStyle']) {
    globals.set(key,global[key]);
    global[key]=win[key];
  }
  const React = require('react'), h = React.createElement;
  const root = require('react-dom/client').createRoot(document.querySelector('main'));
  const sync = require('react-dom').flushSync;
  const locale = React.createContext({t:x=>x,owned:x=>x,direction:'ltr',formatLocale:'en-US',presentation:{number:String}});
  const dependencies = {
    cloudStatusSummaryStyle:{}, cloudStatusDetailsStyle:{}, ENABLE_ENHANCED_POINT_CLOUD:true, hasImageToolsContent:()=>true, imageInformationPageLabels:{},
    CLOUD_DEFAULT:{target:'both',opacity:100,size:1}, cloudRoles:{}, infoStatusCardStyle:{},
    infoPanelShellStyle:()=>({}), infoControlsViewportStyle:()=>({})
  };
  function load(file){
    const out={};
    const source=fs.readFileSync(path.join(__dirname,'../src',file),'utf8');
    const compiled=ts.transpile(source,{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.React});
    new Function('require','exports',compiled)(id=>{
      if(id==='jimu-core')return {React,jsx:h};
      if(id.includes('WidgetLocale'))return {WidgetLocaleContext:locale,useWidgetLocale:()=>React.useContext(locale),OwnedMessage:({source})=>source};
      return new Proxy(dependencies,{get:(o,k)=>o[k]??(k.endsWith('Css')?'':()=>null)});
    },out);
    return out;
  }
  const listeners=new Set();
  try {
    Object.assign(dependencies,load('features/point-cloud/PointCloudStatusSection.tsx'));
    const {InfoBox}=load('components/InfoBox.tsx');
    const transitions=[];
    for (const name of ['Controls','Tools','Calibration']) {
      Object.assign(dependencies,load('styles/pointCloud'+name+'.ts'));
    }
    for (const name of ['ToolSections','CalibrationControls','ExportControls','CorridorControls']) {
      Object.assign(dependencies,load('features/point-cloud/PointCloud'+name+'.tsx'));
    }
    const ref=React.createRef();
    const tomography={
      reset(){if(this.active)this.toggle()},
      active:false,
      subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)},
      toggle(){this.active=!this.active;listeners.forEach(fn=>fn())}
    };
    let display={target:'both',opacity:100,size:1,enhancedMode:1};
    function change(patch){
      display={...display,...patch};
      root.render(h(InfoBox,{
        obstacles:{observerAtCurrentImage:display.origin==="current",coverageMode:display.coverage,setCoverageMode:coverage=>change({coverage}),visibleGapPercent:29.3,sectorRef:paint=>paint?.([13,67.8,19.2,0,75]),showObserverLabel:!display.hidePinLabel,toggleObserverLabel:()=>change({hidePinLabel:!display.hidePinLabel}),target:display.target??'ground',setTarget:target=>change({target}),customHeight:2,
          showSector:!display.hideSector,toggleSector:()=>change({hideSector:!display.hideSector}),
          bridgeTrees:display.bridge,toggleTrees:()=>change({bridge:!display.bridge}),progress:display.work,radius:display.radius??80,setRadius:radius=>change({radius}),groundCoverage:display.work?undefined:display.empty?0:80,percent:display.work||display.empty?undefined:54,buildingPercent:6,inspect:display.inspect,toggleInspect:()=>change({inspect:!display.inspect}),retry:()=>{},message:display.empty?"Insufficient obstacle data.":"Terrain + point cloud",enabled:true,objects:false,toggle:flag=>transitions.push(flag)},
        ref,tomography,isLassoMode:display.lasso,outlineMode:display.outline,
        onOutlineMode:outline=>change({outline}),onToggleLassoMode:()=>change({lasso:false}),
        lassoSelectionCount:display.count,isViewshedMode:display.viewshed,
        onToggleViewshedMode:()=>transitions.push('release'),
        onToggleMeasureMode:()=>transitions.push('measure'),
        onToggleSightMode:()=>transitions.push('sight'),
        cloudGpu:true,cloudDisplay:display,changeCloudDisplay:change,
        enableLiveFocus:()=>change({liveFocus:true}),onFocusPointCloudScene(){},
        cloudArea:{mode:display.extent??'radius',radius:50,guides:true},onCloudAreaChange(){},
        onToggleCloudGround:()=>change({nearGround:!display.nearGround}),pointCloudGroundMode:false,
        pointCloudVisible:true,pointCloudSummary:'loaded',pointCloudScope:display.scope??'capture',
        pointCloudCatalog:{entries:[{key:'a',status:'loaded'}]},onMaxCoverage(){},
        imageId:'1',sequenceImages:[{id:'1',captured_at:Date.UTC(2015,4,1)}]
      }));
    }
    const q=s=>document.querySelector(s);
    const page=page=>sync(()=>ref.current.setState({page,detailsOpen:true}));
    const click=s=>sync(()=>q(s).click());
    sync(()=>change({}));
    page('cloud');
    assert.equal(q('.mx-photo-date').textContent,'May 2015');
    assert.deepEqual([...document.querySelectorAll('.mly-cloud-navigation button')].map(b=>b.dataset.taskPage),
      ['cloud-display','cloud-focus','cloud-area','cloud-tools','cloud-sources','cloud-settings']);
    for(const [i,mode] of [1,2,4,5].entries()){
      click('.mx-presets button:nth-child('+(i+1)+')');
      assert.equal(display.enhancedMode,mode);
    }
    click('.mx-presets button:last-child');
    assert.equal(display.liveFocus,true);
    sync(()=>tomography.toggle());
    assert(q('.mx-tool-active'));
    click('.mx-slice-clear');
    assert(!tomography.active);
    page('cloud-tools');
    assert(!q('[data-short-menu]'));
    sync(()=>change({viewshed:true}));
    click('button[title="uiToggle3dTapeMeasure"]');
    click('button[title="uiToggle3dLineOfSight"]');
    assert.deepEqual(transitions,['release','measure','release','sight']);
    sync(()=>change({viewshed:false}));
    click('button[title="uiToggle3dTapeMeasure"]');
    assert.deepEqual(transitions.slice(4),['measure']);
    page('cloud-settings');assert.equal(q('.mly-info-header strong').textContent,'Settings');
    page('cloud-tools');sync(()=>change({viewshed:true}));
    assert.equal(q('[aria-label="Radius"] [aria-pressed=true]').textContent,'80 m')
    click('[aria-label="Radius"] button')
    assert.equal(display.radius,50)
    click('[aria-label="Visibility target"] button:nth-child(2)')
    assert.equal(display.target,'eye')
    assert(document.body.textContent.includes('1.5 m above ground'))
    click('[aria-label="Visibility target"] button:nth-child(3)')
    assert.equal(q('input[max="10"]').value,'2')
    assert.equal(document.querySelectorAll('[data-share]').length,8)
    assert(document.body.textContent.includes('Buildings 19.2%'))
    assert.deepEqual([...document.querySelectorAll('[data-sfm-gap]')].map(n=>n.textContent),['70.7%','25%'])
    assert(document.body.textContent.includes('No SfM samples'))
    click('.mx-sfm-legend button')
    assert(q('.mx-sfm-legend .mx-inline-note').textContent.includes('Unrecorded obstacles'))
    assert.equal(q('.mx-sfm-legend > span').style.width,'9px')
    click('.mx-sfm-legend button')
    assert(!document.querySelector('.mx-sfm-legend .mx-inline-note'))
    assert.deepEqual([...document.querySelectorAll('[aria-label="Limited sample coverage"]')].map(n=>n.hidden),[true,false])
    click('[aria-label="Ground overlay"] button:last-child')
    assert(!document.body.textContent.includes('No SfM samples'))
    assert.equal(q('[aria-label="Ground overlay"] button:last-child').getAttribute('aria-pressed'),'true')
    assert(document.body.textContent.includes('including blocked areas'))
    click('[aria-label="Ground overlay"] button:first-child')
    assert.equal(display.coverage,false)
    assert(q('[aria-label="360° visibility"]'))
    for(const origin of ['manual','current','previous','current']){
      sync(()=>change({origin}))
      const current=origin==='current'
      assert.equal(!!document.querySelector('[aria-label="Camera field of view"]'),current)
      assert.equal(!!document.querySelector('[aria-label="Viewing direction"]'),!current)
      assert(document.body.textContent.includes(current?'Show camera FOV':'Show viewing direction'))
      assert.equal(document.querySelectorAll('[data-share]').length,8)
    }
    assert(document.body.textContent.includes('Click another point to move the observer.'))
    for(const value of document.querySelectorAll('[data-value]')) assert.equal(value.style.whiteSpace,'nowrap')
    for(const label of ['Vegetation · Standard','Show camera FOV · On'])
      sync(()=>[...document.querySelectorAll('button')].find(b=>b.textContent===label).click())
    assert(display.bridge && display.hideSector)
    assert(document.body.textContent.includes('Visible 54%') && document.body.textContent.includes('Blocked 20%'))
    assert(document.body.textContent.includes("Unknown 20%"))
    assert(document.body.textContent.includes('Buildings 6%'))
    const settings=q('.mx-visibility-settings'),results=q('.mx-visibility-results')
    assert(settings.open && results.open)
    assert(settings.querySelector('[aria-label="Radius"]'))
    assert(results.textContent.includes('Show camera FOV'))
    sync(()=>settings.querySelector('summary').click())
    assert(!settings.open && results.open)
    sync(()=>settings.querySelector('summary').click())
    const diagnostic=q('.mx-viewshed-diagnostics')
    assert.equal(diagnostic.open,false)
    sync(()=>diagnostic.querySelector('summary').click())
    assert(diagnostic.open)
    sync(()=>[...diagnostic.querySelectorAll('button')].find(b=>b.textContent.includes('Photo observer label')).click())
    assert(display.hidePinLabel)
    assert(diagnostic.textContent.includes('Analysis data sources'))
    assert(diagnostic.textContent.includes('Terrain + point cloud'))
    const inspect=()=>[...document.querySelectorAll('button')].find(b=>b.textContent==='Show analyzed buildings')
    sync(()=>inspect().click())
    assert.equal(inspect().getAttribute('aria-pressed'),'true')
    assert(document.body.textContent.includes('Orange shows approximate bounds'))
    sync(()=>inspect().click())
    sync(()=>change({empty:true}))
    assert(!document.body.textContent.includes('360° visibility'))
    assert(document.body.textContent.includes('Insufficient obstacle data.'))
    assert(document.body.textContent.includes('Refresh terrain and buildings'))
    sync(()=>change({empty:false}))
    const now=performance.now();
    sync(()=>change({work:{started:now-2200,first:now-1000,latest:now,done:2,total:8}}));
    assert.equal(q('progress').value,25);
    assert(document.body.textContent.includes('s left'));
    sync(()=>change({work:{started:now,first:0,latest:0,done:0,total:0}}));
    assert(!q('progress').hasAttribute('value'));
    sync(()=>change({work:undefined}));
    assert(!q('progress'));
    const controls=[...document.querySelectorAll('button')];
    for(const name of ['SfM obstacles','Incl. street objects'])sync(()=>controls.find(b=>b.textContent.startsWith(name)).click());
    assert.deepEqual(transitions.splice(-2),[false,true]);
    sync(()=>change({viewshed:false}));
    page('cloud-area');
    assert.equal(q('.mx-area-coverage-link').style.paddingBlockStart,'10px');
    assert(q('.mx-guides').checked);
    click('.mly-cloud-shortcut-switch');
    assert(display.nearGround);
    page('cloud');
    click('.mx-slice-clear');
    assert(!display.nearGround);
    page('cloud-area');
    click('[aria-label="cloudLoadedOnly"]');
    assert.equal(q('.mx-inline-note').textContent,'cloudLoadedOnly');
    click('[aria-label="cloudLoadedOnly"]');
    assert(!q('.mx-inline-note'));
    assert(document.body.textContent.includes('Spatial extent'));
    assert(document.body.textContent.includes('Corridor'));
    assert(!document.body.textContent.includes('cloudLoadArea'));
    click('[data-task-page="cloud-coverage"]');
    assert(q('.mx-coverage-tiers'));
    assert(document.body.textContent.includes('Data Coverage'));
    assert(document.body.textContent.includes('1 loaded · 1 discovered'));
    win.HTMLElement.prototype.scrollIntoView=()=>{};
    click('.mx-back');
    assert.equal(ref.current.state.page,'cloud-area');
    assert.equal(document.activeElement.dataset.taskPage,'cloud-coverage');
    page('cloud');
    click('[data-task-page="cloud-coverage"]');
    click('.mx-back');
    assert.equal(ref.current.state.page,'cloud');
    page('cloud-settings');
    assert(document.body.textContent.includes('Near-ground view'));
    page('cloud-focus');
    assert(q('[data-live-primary]').getAttribute('aria-pressed')==='true');
    page('cloud-coverage');
    assert(q('.mx-tier[aria-pressed=true]').textContent.includes('cloudCurrent'));
    assert.equal(document.querySelectorAll('.mx-coverage-tiers .mx-help-row .mx-tier').length,4);
    sync(()=>change({scope:'area',extent:'all'}))
    assert.equal(document.querySelectorAll('.mx-tier[aria-pressed=true]').length,1)
    assert(q('.mx-tier[aria-pressed=true]').textContent.includes('cloudArea'))
    assert(!q('[data-max-coverage]').hasAttribute('aria-pressed'))
    assert(q('[data-max-coverage]').disabled)
    assert(q('[data-max-coverage]').textContent.includes('Already at max'))
    sync(()=>change({extent:'radius'}))
    assert(!q('[data-max-coverage]').disabled)
    assert(q('[data-max-coverage]').textContent.includes('Remove crop'))
    sync(()=>change({scope:'capture'}))
    page('cloud-display');
    assert(q('[aria-label="Replay scan"]'));
    sync(()=>change({enhancedMode:0}));
    assert(!q('[aria-label="Replay scan"]'));
    const rendering=q('select[aria-label="Rendering"]');
    assert.deepEqual([...rendering.options].map(option=>option.value),['1','2','3','4','5','0']);
    sync(()=>[...document.querySelectorAll('button')].find(b=>b.textContent==='cloudReset').click());
    assert.equal(display.enhancedMode,1);
    assert.equal(display.hideSky,true);
    assert.equal(rendering.value,'1');
    sync(()=>change({enhancedMode:0}));
    page('cloud');
    assert.equal(listeners.size,0);
    sync(()=>change({enhancedMode:1}));
    assert(listeners.size>0);
    dependencies.lassoModes={replace:{label:'Replace',color:'cyan'}};
    page('cloud-tools');
    sync(()=>change({lasso:true,outline:'latest'}));
    click('.mx-back');
    assert.equal(display.lasso,false);
    assert.equal(ref.current.state.page,'cloud-tools');
    sync(()=>change({lasso:true,count:12}));
    click('[aria-label="Show polygons"]');
    assert.equal(display.outline,'hidden');
    click('[aria-label="Show polygons"]');
    assert.equal(display.outline,'latest');
    assert.equal(display.count,12);
    win.confirm=()=>false;
    click('.mx-back');assert.equal(display.lasso,true);
    win.confirm=()=>true;
    click('.mx-back');assert.equal(display.lasso,false);
    const widgetText=fs.readFileSync(path.join(__dirname,'../src/runtime/widget.tsx'),'utf8');
    const start=widgetText.indexOf('function WidgetChoices(');
    const choices=widgetText.slice(start,widgetText.indexOf('\n}',start)+2);
    const Choices=new Function('React',ts.transpile(choices,{module:1,target:7,jsx:2})+';return WidgetChoices')(React);
    win.HTMLElement.prototype.showPopover=function(){};
    win.HTMLElement.prototype.getBoundingClientRect=()=>({left:0,right:300,top:0,bottom:400,width:300});
    sync(()=>root.render(h('div',{className:'widget-mapillary'},h(Choices,null,h('select',null,h('option',null,'Photo'))))));
    const field=document.querySelector('select');
    const press=el=>{el.dispatchEvent(new win.Event('pointerdown',{bubbles:true}));el.click()};
    const opened=()=>!!document.querySelector('.mx-choice-list');
    press(field);assert(opened());
    press(field);assert(!opened());
    press(field);assert(opened());
    press(document.body);assert(!opened());
  } finally {
    root.unmount();
    await new Promise(resolve=>setImmediate(resolve));
    win.close();
    for(const [key,value] of globals)if(value===undefined)delete global[key];else global[key]=value;
  }
  assert.equal(listeners.size,0);
});
