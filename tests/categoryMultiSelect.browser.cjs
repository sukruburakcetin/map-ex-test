/** Real owned controls with shipped locale catalogs; geometry checks do not require SDK/services. */
const { loadReact } = require('./helpers/browserReact.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript'),{chromium}=require(process.env.MAPILLARY_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'),modules={};
function add(file){const key=path.relative(root,file).replace(/\\/g,'/');if(modules[key])return key;const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,jsxFactory:'jsx'}}).outputText;modules[key]={code,deps:{}};for(const match of code.matchAll(/require\(["']([^"']+)["']\)/g)){const id=match[1];if(id==='jimu-core'||id==='react'||id==='react-dom'||id.endsWith('WidgetLocale'))continue;let resolved=path.resolve(path.dirname(file),id);if(!path.extname(resolved)){const names=fs.readdirSync(path.dirname(resolved));let name;for(const extension of ['.ts','.tsx']){name=names.find(name=>name.toLowerCase()===(path.basename(resolved)+extension).toLowerCase());if(name)break;}if(!name)throw Error('Unresolved '+resolved);resolved=path.join(path.dirname(resolved),name);}modules[key].deps[id]=add(resolved);}return key;}
const bar=add(root+'/src/components/FilterBar.tsx'),english=add(root+'/src/i18n/messages.ts'),policy=add(root+'/src/styles/textButtons.ts'),catalogs={};for(const lang of ['en-gb','ar','tr','es','fr','de','pt-br','it','ja','ko','zh-cn','zh-tw'])catalogs[lang]=add(root+'/src/i18n/locales/'+lang+'.ts');
const atlasCodes=Object.keys(JSON.parse(fs.readFileSync(root+'/src/runtime/assets/sprites/mapillary-9aa64280d622/package_signs/package_signs.json','utf8')));
const objectCodes=Object.keys(JSON.parse(fs.readFileSync(root+'/src/runtime/assets/sprites/mapillary-9aa64280d622/package_objects/package_objects.json','utf8')));
const bootstrap=`(()=>{const signs=${JSON.stringify(atlasCodes)},objects=${JSON.stringify(objectCodes)};const modules=${JSON.stringify(modules)},cache={};let locale;const Context=React.createContext(null);function load(key){if(cache[key])return cache[key].exports;const m=cache[key]={exports:{}},entry=modules[key];new Function('require','module','exports',entry.code)(id=>id==='jimu-core'?{React,jsx:React.createElement}:id==='react'?{...React,default:React}:id==='react-dom'?{...ReactDOM,default:ReactDOM}:id.endsWith('WidgetLocale')?{WidgetLocaleContext:Context,useWidgetLocale:()=>locale,OwnedMessage:({source})=>source}:load(entry.deps[id]),m,m.exports);return m.exports;}const FilterBar=load(${JSON.stringify(bar)}).FilterBar,en=load(${JSON.stringify(english)}).en,catalogs=${JSON.stringify(catalogs)};const style=document.createElement('style');style.textContent=load(${JSON.stringify(policy)}).textButtonCss+load('src/styles/filterBar.ts').filterPanelCss;document.head.appendChild(style);window.mount=(lang,kind,useAtlas=false,area=false)=>{
const detectionAreaView=area?{get container(){return document.querySelector("#map-view")},stationary:true,watch(_,fn){window.pan=fn;return {remove(){}}}}:undefined;
window.areaStart=0;
const scan=async()=>new Set(atlas.slice(window.areaStart,window.areaStart+12));const atlas=kind==="signs"?signs:objects;window.root?.unmount();document.body.innerHTML='<button id="outside">Outside</button><div id="root" style="position:absolute;bottom:8px;left:8px;right:8px"></div>';window.messages={...en,...(lang==='en'?{}:load(catalogs[lang]).default)};locale={locale:lang,formatLocale:lang==='en'?'en-US':lang,direction:lang==='ar'?'rtl':'ltr',owned:s=>{const key=Object.keys(en).find(k=>en[k]===s);return key?messages[key]||s:s;},t:(k,values={})=>(messages[k]||k).replace(/\\{(\\w+)\\}/g,(_,key)=>values[key]??'{'+key+'}')};document.getElementById('root').dir=locale.direction;window.commits=[];window.scales=[];window.opacities=[];window.resets=[];window.modes=[];window.overlaps=[];window.labels=[];window.lastCode=kind==='signs'?'code-1542':'code-0050';const count=kind==='signs'?1543:51,all={value:kind==='signs'?'All traffic signs':'All points',label:kind==='signs'?'All traffic signs':'All points',iconUrl:null},options=[all,...Array.from({length:count},(_,i)=>({code:useAtlas?atlas[i]:'code-'+String(i).padStart(4,'0'),value:'Category '+i,label:useAtlas?atlas[i].replace(/--/g,' '):i<2?'Same name':i===3?'Complementary Advisory-exit-or-ramp-speed G1':'Category '+i,iconUrl:i%10===0?null:'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><circle cx="10" cy="10" r="8" fill="green"/></svg>'}))];function Demo(){const [selected,setSelected]=React.useState(null),[scale,setScale]=React.useState(1),[opacity,setOpacity]=React.useState(1),[mode,setMode]=React.useState('selected'),[overlap,setOverlap]=React.useState(false),[labels,setLabels]=React.useState(false);const apply=React.useCallback(value=>{commits.push(value);setSelected(value);},[]);return React.createElement(FilterBar,{detectionAreaView,loadAreaDetectionCategories:area?scan:undefined,showTurboFilterBox:false,showTrafficSignsFilterBox:kind==='signs',showObjectsFilterBox:kind==='objects',trafficSignsOptions:options,objectsOptions:options,trafficSignsFilterValue:all,objectsFilterValue:all,trafficSignsSelectedCodes:selected,objectsSelectedCodes:selected,onTrafficSignCategoriesChange:apply,onObjectCategoriesChange:apply,onTrafficSignsFilterChange:()=>{throw Error('Legacy handler should not run');},onObjectsFilterChange:()=>{throw Error('Legacy handler should not run');},signSpriteScale:scale,objectSpriteScale:scale,signLabels:labels,objectLabels:labels,onDetectionLabelsChange:(kind,value)=>{window.labels.push([kind,value]);setLabels(value);},signReduceOverlap:overlap,objectReduceOverlap:overlap,onDetectionOverlapChange:(kind,value)=>{overlaps.push([kind,value]);setOverlap(value);},signDisplayMode:mode,objectDisplayMode:mode,onDetectionDisplayModeChange:(kind,value)=>{modes.push([kind,value]);setMode(value);},signOpacity:opacity,objectOpacity:opacity,onDetectionOpacityChange:(kind,value)=>{opacities.push(value);setOpacity(value);},onDetectionDisplayReset:kind=>{resets.push(kind);setScale(1);setOpacity(1);setMode('selected');setOverlap(false);setLabels(false);},onSpriteScaleChange:(kind,value)=>{scales.push(value);setScale(value);}});}window.root=ReactDOM.createRoot(document.getElementById('root'));root.render(React.createElement(Context.Provider,{value:locale},React.createElement(Demo)));};})();`;
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox'],headless:true}),page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));let checks=0;try{await page.setContent('<html><head><style>button,input,label{font-size:19px;line-height:2}body{margin:0}</style></head><body></body></html>');page.setDefaultTimeout(5000);await loadReact(page);await page.addScriptTag({content:bootstrap});for(const language of (process.env.DISPLAY_SMOKE?['en']:process.env.CATEGORY_SMOKE?['en','tr','ar']:['en',...Object.keys(catalogs)]))for(const width of (process.env.DISPLAY_SMOKE?[393]:process.env.CATEGORY_SMOKE?[320,393,768]:[240,393,768]))for(const kind of ['signs','objects']){if(process.env.CATEGORY_DEBUG)console.log(language,width,kind);await page.setViewportSize({width,height:400});await page.evaluate(([l,k])=>mount(l,k),[language,kind]);const trigger=page.locator('.mly-category-trigger');await trigger.click();const dialog=page.getByRole('dialog');await dialog.waitFor();assert.equal(await dialog.getByRole('checkbox').count(),40);assert.equal(await page.evaluate(()=>commits.length),0);const geometry=await dialog.boundingBox();assert(geometry.x>=0&&geometry.x+geometry.width<=width+1&&geometry.y>=0&&geometry.y+geometry.height<=401,JSON.stringify({language,width,geometry}));const group=await page.locator('.mly-filter-group--features').boundingBox();if(width>600){assert(Math.abs(geometry.width-280)<1);assert(Math.abs(geometry.x-Math.max(8,Math.min(width-288,language==="ar"?group.x+group.width-280:group.x)))<1);assert(Math.abs(group.y-geometry.y-geometry.height-8)<1);}else{assert(Math.abs(geometry.width-(width-16))<1);assert(Math.abs(geometry.x-8)<1);assert.equal(await dialog.evaluate(n=>getComputedStyle(n).overflowY),'auto');assert((await dialog.locator('.mly-category-options').boundingBox()).height>=44);assert(geometry.height<=Math.max(260,400*.68)+1);assert.equal(await dialog.getByRole('button').first().evaluate(n=>getComputedStyle(n).fontSize),'13px');assert((await dialog.getByRole('searchbox').boundingBox()).height>=44);const searchBox=await dialog.getByRole('searchbox').boundingBox(),toolbar=await dialog.locator('.mly-category-selection-bar').boundingBox();assert(toolbar.y-searchBox.y-searchBox.height>=10);}const spacing=await page.evaluate(()=>{const trigger=document.querySelector('.mly-category-trigger').getBoundingClientRect(),size=document.querySelector('.mly-detection-display').getBoundingClientRect();return Math.max(size.left-trigger.right,trigger.left-size.right);});assert(Math.abs(spacing-5)<1);assert.equal(await dialog.getAttribute('dir'),language==='ar'?'rtl':'ltr');const aligned=await dialog.evaluate(menu=>{const options=[...menu.querySelectorAll('.mly-category-option')].slice(0,5),pager=menu.querySelector('.mly-category-pagination'),actions=menu.querySelector('.mly-category-actions'),toolbar=menu.querySelector('.mly-category-selection-bar'),list=menu.querySelector('.mly-category-options');const widths=node=>[...node.querySelectorAll('button')].map(b=>b.getBoundingClientRect().width);return {labels:options.map(n=>{const r=n.querySelector('.mly-category-option-text').getBoundingClientRect();return menu.dir==='rtl'?r.right:r.left;}),icons:options.map(n=>n.querySelector('.mly-category-icon').getBoundingClientRect().width),pager:widths(pager),actions:widths(actions),toolbar:widths(toolbar),checkbox:getComputedStyle(options[0].querySelector('input')).appearance,scrollWidth:getComputedStyle(list,'::-webkit-scrollbar').width,scrollAlpha:getComputedStyle(list,'::-webkit-scrollbar-thumb').backgroundColor,scrollButtons:getComputedStyle(list,'::-webkit-scrollbar-button').display};});assert(Math.max(...aligned.labels)-Math.min(...aligned.labels)<1);assert(aligned.icons.every(w=>w===24));for(const widths of [aligned.pager,aligned.actions,aligned.toolbar])assert(Math.abs(widths[0]-widths[1])<1,JSON.stringify(aligned));assert.equal(aligned.checkbox,'none');assert.equal(aligned.scrollWidth,'4px');assert.equal(aligned.scrollAlpha,'rgb(100, 139, 115)');assert.equal(aligned.scrollButtons,'none');const label=key=>page.evaluate(key=>messages[key],key);await dialog.getByRole('button',{name:await label('featureClearSelection'),exact:true}).click();await dialog.getByRole('checkbox').first().check();await dialog.getByRole('button',{name:await label('featureNextPage'),exact:true}).click();await dialog.getByRole('checkbox').first().check();const search=dialog.getByRole('searchbox');await search.fill(await page.evaluate(()=>lastCode));assert.equal(await dialog.getByRole('checkbox').count(),1);await dialog.getByRole('checkbox').check();assert.equal(await page.evaluate(()=>commits.length),0);await dialog.getByRole('button',{name:await label('featureApplySelection'),exact:true}).click();await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});const committed=await page.evaluate(()=>commits[0]);assert.deepEqual(committed,['code-0000','code-0040',await page.evaluate(()=>lastCode)]);await trigger.click();await page.getByRole('dialog').getByRole('button',{name:await label('featureClearSelection'),exact:true}).click();await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>commits.length),1);await trigger.click();await page.getByRole('dialog').getByRole('searchbox').fill('no-matching-category');assert.equal(await page.getByRole('dialog').getByRole('checkbox').count(),0);if(width>600){const short=await page.getByRole('dialog').boundingBox();assert(Math.abs(group.y-short.y-short.height-8)<1);}await page.getByRole('searchbox').fill('');await page.getByRole('dialog').getByRole('button',{name:await label('featureSelectAll'),exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:await label('featureApplySelection'),exact:true}).click();await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>commits[1]),null);await trigger.click();await page.getByRole('dialog').getByRole('button',{name:await label('featureClearSelection'),exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:await label('featureApplySelection'),exact:true}).click();await page.keyboard.press('Escape');assert.deepEqual(await page.evaluate(()=>commits[2]),[]);await page.locator('.mly-detection-display > button').click();await page.locator('.mly-detection-size-options button').nth(3).click();const display=page.locator('.mly-detection-display-menu');const bounds=await display.boundingBox();assert(bounds.y>=0&&bounds.y+bounds.height<=401);if(width<=600){assert(Math.abs(bounds.x-8)<1);assert(Math.abs(bounds.width-(width-16))<1);}const sizes=await display.locator('.mly-detection-size-options button').evaluateAll(buttons=>buttons.map(button=>{const range=document.createRange();range.selectNodeContents(button);return {lineCount:new Set(Array.from(range.getClientRects(),rect=>rect.top)).size,top:button.getBoundingClientRect().top,overflow:button.scrollWidth>button.clientWidth};}));assert.equal(sizes.length,5);assert(sizes.every(size=>size.lineCount===1&&!size.overflow),JSON.stringify({language,width,sizes}));if(width===240)assert(new Set(sizes.map(size=>size.top)).size>1);if(width===393)assert.equal(new Set(sizes.map(size=>size.top)).size,1);const displayGroup=await page.locator('.mly-filter-group--features').boundingBox();assert(Math.abs(displayGroup.y-bounds.y-bounds.height-8)<1);await display.getByRole('button',{name:await label('featureHighlightMatches'),exact:true}).click();assert.equal(await display.getByRole('button',{name:await label('featureHighlightMatches'),exact:true}).getAttribute('aria-pressed'),'true');assert.deepEqual(await page.evaluate(()=>modes),[[kind,'highlight']]);await display.getByRole('button',{name:await label('featureReduceOverlap'),exact:true}).click();assert.equal(await display.getByRole('button',{name:await label('featureReduceOverlap'),exact:true}).getAttribute('aria-pressed'),'true');assert.deepEqual(await page.evaluate(()=>overlaps),[[kind,true]]);await display.getByRole('switch',{name:await label('featureShowLabels'),exact:true}).click();assert.equal(await display.getByRole('switch',{name:await label('featureShowLabels'),exact:true}).getAttribute('aria-checked'),'true');assert.deepEqual(await page.evaluate(()=>window.labels),[[kind,true]]);await display.getByRole('slider').fill('50');assert.deepEqual(await page.evaluate(()=>opacities),[.5]);await display.getByRole('button',{name:await label('featureResetDisplay'),exact:true}).click();assert.equal(await display.getByRole('slider').inputValue(),'100');assert.equal(await display.getByRole('switch',{name:await label('featureShowLabels'),exact:true}).getAttribute('aria-checked'),'false');assert.equal(await display.getByRole('button',{name:await label('featureShowAllIcons'),exact:true}).getAttribute('aria-pressed'),'true');assert.equal(await display.getByRole('button',{name:await label('featureSelectedOnly'),exact:true}).getAttribute('aria-pressed'),'true');assert.deepEqual(await page.evaluate(()=>resets),[kind]);assert.equal(await display.locator('.mly-detection-size-options button').nth(1).getAttribute('aria-pressed'),'true');await page.keyboard.press('Escape');assert.deepEqual(await page.evaluate(()=>scales),[1.5]);await trigger.click();await page.mouse.click(1,1);assert.equal(await page.getByRole('dialog').count(),0);assert.equal(await page.evaluate(()=>commits.length),3);checks++;}await page.setViewportSize({width:393,height:400});await page.evaluate(()=>mount('en','signs',true));await page.locator('.mly-category-trigger').click();await page.getByRole('dialog').getByRole('searchbox').fill('regulatory stop');assert.equal(await page.locator('.mly-category-option').first().getAttribute('title'),'regulatory--stop--g1');assert.equal(await page.locator('.mly-category-option').nth(1).getAttribute('title'),'regulatory--stop--g2');await page.keyboard.press('Escape');checks++;await page.setViewportSize({width:393,height:400});await page.evaluate(()=>mount('en','signs'));await page.locator('.mly-category-trigger').waitFor();await page.locator('#outside').evaluate(button=>{button.onclick=()=>document.getElementById('root').requestFullscreen();});await page.locator('#outside').click();await page.waitForFunction(()=>!!document.fullscreenElement);await page.locator('.mly-category-trigger').focus();await page.keyboard.press('ArrowDown');await page.getByRole('dialog').waitFor();assert.equal(await page.getByRole('dialog').evaluate(node=>document.fullscreenElement.contains(node)),true);assert.equal(await page.getByRole('searchbox').evaluate(node=>node===document.activeElement),false);await page.getByRole('button',{name:'Clear',exact:true}).click();const choices=page.getByRole('checkbox');await choices.first().focus();await page.keyboard.press('Space');assert.equal(await choices.first().isChecked(),true);await page.keyboard.press('ArrowDown');assert.equal(await choices.nth(1).evaluate(node=>node===document.activeElement),true);await page.keyboard.press('Space');assert.equal(await choices.nth(1).isChecked(),true);await page.keyboard.press('Escape');assert.equal(await page.getByRole('dialog').count(),0);assert.equal(await page.evaluate(()=>commits.length),0);await page.evaluate(()=>document.exitFullscreen());checks++;
await page.evaluate(()=>mount('en','signs',true));
await page.locator('.mly-category-trigger').click();
await page.getByRole('combobox').selectOption('warning');
await page.getByRole('button',{name:'Select matches (530)'}).click();
await page.getByRole('button',{name:'Apply',exact:true}).click();
assert.equal(await page.evaluate(()=>commits.at(-1).length),530);
await page.getByRole('combobox').selectOption('regulatory');
await page.getByRole('searchbox').fill('regulatory--stop--g1');
await page.getByRole('button',{name:/Select matches/}).click();
await page.getByRole('button',{name:'Apply',exact:true}).click();
const combined=await page.evaluate(()=>commits.at(-1));
assert(combined.includes('regulatory--stop--g1'));
assert.equal(combined.filter(code=>code.startsWith('warning--')).length,530);
await page.keyboard.press('Escape');
checks++;
await page.evaluate(()=>mount('en','objects',true));
await page.locator('.mly-category-trigger').click();
await page.getByRole('combobox').selectOption('marking');
await page.getByRole('button',{name:'Select matches (14)'}).click();
await page.getByRole('button',{name:'Apply',exact:true}).click();
assert.deepEqual((await page.evaluate(()=>commits.at(-1))).sort(),objectCodes.filter(code=>code.startsWith('marking--')).sort());
await page.keyboard.press('Escape');
checks++;
await page.evaluate(()=>mount('en','signs',true,true));
await page.locator('.mly-category-trigger').click();
await page.getByRole('button',{name:'This map area'}).click();
await page.getByText('12 in area',{exact:true}).waitFor();
assert.equal(await page.locator('.mly-category-pagination').count(),0);
await page.getByText('+9',{exact:true}).click();
assert.equal(await page.locator('.mly-selected-chip').count(),12);
await page.locator('.mly-selected-disclosure').click();
await page.setViewportSize({width:1000,height:760});
await page.evaluate(()=>{
  const surface=document.createElement('div');
  surface.id='map-view';
  surface.style='position:fixed;top:60px;left:10px;width:160px;height:140px;overflow:auto';
  surface.innerHTML='<canvas tabindex="0" width="160" height="400"></canvas>';
  document.body.append(surface);
});
async function navigate(panel){
  await page.mouse.move(70,100);
  await page.mouse.down();
  await page.mouse.move(100,125,{steps:4});
  await page.mouse.up();
  await page.locator('#map-view canvas').focus();
  await page.mouse.wheel(0,80);
  await page.waitForFunction(()=>document.querySelector('#map-view').scrollTop>0);
  await page.locator(panel).waitFor();
}
await navigate('.mly-category-menu');
await page.evaluate(()=>{areaStart=12;pan()});
await page.locator('.mly-category-option').first().waitFor();
assert.equal(await page.getByRole('checkbox',{checked:true}).count(),0);
await page.getByRole('checkbox').first().check();
await page.getByRole('button',{name:'Apply',exact:true}).click();
assert.equal(await page.evaluate(()=>commits.at(-1).length),13);
await page.getByRole('button',{name:'Select all in area'}).click();
await page.getByRole('button',{name:'Apply',exact:true}).click();
assert.equal(await page.evaluate(()=>commits.at(-1).length),24);
await page.getByRole('button',{name:'All categories',exact:true}).click();
await page.locator('.mly-category-pagination').waitFor();
await page.locator('.mly-detection-display-trigger').click();
assert.equal(await page.locator('.mly-category-menu').count(),0);
await navigate('.mly-detection-display-menu');
await page.keyboard.press('Escape');
assert.equal(await page.getByRole('dialog').count(),0);
checks++;
await page.evaluate(()=>mount('en','objects',true,true));
await page.evaluate(()=>{
  const map=document.createElement('div');
  map.id='map-view';
  map.innerHTML='<canvas tabindex="0"></canvas>';
  document.body.append(map);
});
await page.locator('.mly-category-trigger').click();
await page.getByRole('searchbox').fill('marking');
await page.locator('#map-view canvas').click();
assert.equal(await page.getByRole('searchbox').inputValue(),'marking');
await page.locator('.mly-detection-display-trigger').click();
await page.locator('#map-view canvas').click();
assert.equal(await page.locator('.mly-detection-display-menu').count(),1);
await page.locator('#outside').click();
assert.equal(await page.getByRole('dialog').count(),0);
checks++;
for(const [language,kind] of [['en','signs'],['ar','objects']]){
  await page.setViewportSize({width:320,height:235});
  await page.evaluate(([lang,type])=>mount(lang,type),[language,kind]);
  for(const key of ['category','detection-display']){
    const trigger=page.locator('.mly-'+key+'-trigger');
    const dialog=page.getByRole('dialog');
    await trigger.click();
    if(key==='category')await dialog.getByRole('checkbox').first().uncheck();
    else await dialog.locator('.mly-detection-size-options button').nth(3).click();
    await dialog.evaluate(el=>{el.scrollTop=el.scrollHeight});
    const close=dialog.getByRole('button',{name:await page.evaluate(()=>messages.featureCloseDisplay),exact:true});
    const box=await close.boundingBox(),bounds=await dialog.boundingBox();
    assert(box.y>=bounds.y && box.y+box.height<=bounds.y+bounds.height);
    assert(language==='ar'?box.x<bounds.x+30:box.x>bounds.x+bounds.width-80);
    await close.click();
    assert.equal(await dialog.count(),0);
    assert(await trigger.evaluate(el=>el===document.activeElement));
    await trigger.click();
    if(key==='category'){
      assert(await dialog.getByRole('checkbox').first().isChecked());
      assert.equal(await page.evaluate(()=>commits.length),0);
    }else assert.equal(await dialog.locator('.mly-detection-size-options button').nth(3).getAttribute('aria-pressed'),'true');
    await page.keyboard.press('Escape');
    checks++;
  }
}
await page.evaluate(()=>root.unmount());assert.equal(await page.getByRole('dialog').count(),0);assert.deepEqual(errors,[]);console.log(process.env.CATEGORY_SMOKE?checks+' focused picker checks passed for signs, objects, native fullscreen and keyboard controls.':checks+' real FilterBar picker cases passed: full-catalog search, bounded rows, cross-page selection, Apply-only commits, All/None, cancellation, independent size, narrow widths and RTL across 13 locales.');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
