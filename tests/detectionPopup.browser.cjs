const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ts=require(process.env.MAPILLARY_TYPESCRIPT||'typescript');
const {chromium}=require(process.env.MAPILLARY_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(root+'/src/runtime/widget.tsx','utf8');
const sf=ts.createSourceFile('widget.tsx',source,99,true,ts.ScriptKind.TSX);
const widget=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='Widget');
const methods=widget.members.filter(m=>['chooseMapDetection','detectionPreview'].includes(m.name?.getText(sf))).map(m=>m.getText(sf)).join('\n');
const code=ts.transpileModule(fs.readFileSync(root+'/src/utils/spriteUtils.ts','utf8')+'\nwindow.Preview = class {'+methods+'}',{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  for(const dpr of [1,2]){
   const page=await browser.newPage({deviceScaleFactor:dpr,viewport:{width:300,height:440}});
   page.setDefaultTimeout(4000);
   const requests=[];
   await page.route('**/*',route=>{
    const file=new URL(route.request().url()).pathname;
    if(file==='/')return route.fulfill({contentType:'text/html',body:'<main></main>'});
    if(!/^\/package_(signs|objects)\/(package_signs|package_objects)(@2x)?\.(json|png|webp)$/.test(file))return route.abort();
    requests.push(file);
    return route.fulfill({path:root+'/src/runtime/assets/sprites/mapillary-9aa64280d622'+file});
   });
   await page.goto('http://localhost:8999/');
   await page.addScriptTag({content:'var exports={};'+code});
   await page.evaluate(async()=>{
    const w=window.w=new Preview(),main=document.querySelector('main'),items=[];
    const view={map:{layers:items},popup:{},openPopup:({content})=>{main.replaceChildren(content);view.popup.content=content;},closePopup:()=>{main.replaceChildren();view.popup.content=null;}};
    w.state={jimuMapView:{view}};w._owned=x=>x;w.applyMapPopupDocking=()=>{};
    w.spriteUrls={};const loaders={},choices=[];
    for(const kind of ['signs','objects']){
     const base='/package_'+kind+'/package_'+kind;
     w.spriteUrls[kind==='signs'?'TRAFFIC_SIGNS':'OBJECTS']=base;
     const path=base+(devicePixelRatio>1.15?'@2x':'');
     const data=await exports.loadSpriteMetadata(path+'.json');
     const code=kind==='signs'?'regulatory--stop--g1':'object--traffic-light--general-upright';
     w[kind==='signs'?'_detectionSignCodes':'_detectionObjectCodes']=new Set(Object.keys(data));
     loaders[kind]=exports.deferredSpriteThumbnails(path+'.webp',data);
     const layer={visible:true};items.push(layer);
     w[kind==='signs'?'mapillaryTrafficSignsLayer':'mapillaryObjectsLayer']=layer;
     choices.push({layer,kind,graphic:{geometry:{x:items.length},attributes:{name:kind,value:code,id:items.length}}});
    }
    w.loadDetectionThumbnails=(kind,...args)=>loaders[kind](...args);
    w.openPickedMapDetection=pick=>{
     window.chosen=pick.graphic.geometry.x;
     const {value,id}=pick.graphic.attributes;
     main.replaceChildren(w.detectionPreview(pick.kind,value,id,new AbortController().signal));
    };
    window.show=()=>{window.aborter=new AbortController();w.chooseMapDetection({...choices[0],choices,signal:aborter.signal});};
    show();
   });
   await page.waitForFunction(()=>document.querySelectorAll('button span[style*="background-image"]').length===2);
   await page.getByRole('button',{name:/objects/}).press('Enter');
   assert.equal(await page.evaluate(()=>chosen),2);
   if(dpr===1){
    await page.getByText('Enlarge preview').waitFor();
    assert(!requests.some(file=>file.includes('@2x')));
    await page.getByText('Enlarge preview').click();
   }
   await page.getByText('Reduce preview').waitFor();
   assert.equal(await page.locator('main [aria-hidden]').evaluate(e=>e.offsetWidth),64);
   assert.equal(await page.locator('code').innerText(),'object--traffic-light--general-upright');
   await page.getByText('Reduce preview').click();
   await page.getByText('Enlarge preview').waitFor();
   await page.evaluate(()=>show());
   await page.getByRole('button',{name:/signs/}).click();
   assert.equal(await page.evaluate(()=>chosen),1);
   await page.evaluate(()=>{show();aborter.abort();});
   assert.equal(await page.locator('main button').count(),0);
   await page.evaluate(()=>document.querySelector('main').appendChild(w.detectionPreview('signs','<missing>','unknown',new AbortController().signal)));
   await page.getByText('Artwork unavailable').waitFor();
   assert.equal(await page.locator('code').innerText(),'<missing>');
   await page.close();
   console.log('Chooser, preview, cancellation and missing classification passed at DPR '+dpr);
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
