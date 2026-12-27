// Exercise the production WebGL2 shader, depth and picking with a synthetic
// RenderNode target. The software driver checks correctness only, never FPS.
const ts = require(process.env.MAPILLARY_TYPESCRIPT || 'typescript'),
  fs = require('node:fs'),
  { chromium } = require(process.env.MAPILLARY_PLAYWRIGHT || 'playwright');
const code = ts.transpileModule(
  fs.readFileSync(__dirname + '/../src/features/point-cloud/CloudGpuTrial.ts', 'utf8'),
  { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } },
).outputText;
const geo = ts.createSourceFile('geoUtils.ts',fs.readFileSync(__dirname+'/../src/utils/geoUtils.ts','utf8'),ts.ScriptTarget.Latest,true);
const distanceCode=ts.transpileModule(geo.statements.find(n=>n.name?.text==='distanceMeters').getText(geo),
  {compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
const photoCode = ts.transpileModule(
  fs.readFileSync(__dirname + '/../src/features/point-cloud/PointCloudViewerRenderer.ts', 'utf8'),
  { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } },
).outputText;
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
  });
  try {
    const page = await browser.newPage();
    const strokeCode=ts.transpileModule(fs.readFileSync(__dirname+'/../src/features/point-cloud/lassoProjection.ts','utf8'),
      {compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
    await page.evaluate(code=>{
      const api={};
      new Function('exports',code)(api);
      const host=document.createElement('div');
      host.style.cssText='position:absolute;left:20px;top:40px;width:200px;height:100px';
      document.body.appendChild(host);
      const canvas=document.createElement('canvas');
      canvas.style.cssText='width:100%;height:100%';
      host.appendChild(canvas);
      window.photoLasso=()=>{
        const viewer=document.createElement('div');
        viewer.style.cssText='position:absolute;inset:0';
        host.appendChild(viewer);viewer.appendChild(canvas);
        const overlay=document.createElementNS('http://www.w3.org/2000/svg','svg');
        overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%';
        host.appendChild(overlay);
        window.photoEvents=[];
        overlay.onpointerdown=e=>{window.photoEvents.push('start');overlay.setPointerCapture(e.pointerId)};
        overlay.onpointerup=()=>window.photoEvents.push('end');
        window.detachPhoto=api.bindCloudDrawing(viewer,overlay,()=>window.photoEvents.push('zoom'));
      };
      window.zoom=[];
      canvas.onwheel=e=>{window.zoom.push([e.deltaY,e.isTrusted]);e.preventDefault()};
      window.brush=()=>api.drawSceneStroke(host,100,50,'red',(p,preview)=>{
        if (preview) preview.show(p,42,'yellow'); else window.strokes.push(p);
      },8,undefined,true);
      window.strokes=[];
      window.arm=()=>api.drawSceneStroke(host,100,50,'red',p=>window.strokes.push(p));
      window.arm();
    },strokeCode);
    await page.mouse.move(40,60);
    await page.mouse.down();
    await page.mouse.move(120,60);
    await page.mouse.move(120,100);
    await page.mouse.up();
    await page.evaluate(()=>{window.arm();});
    await page.keyboard.press('Escape');
    if (!await page.evaluate(()=>!document.querySelector('svg') && window.strokes.length===2 &&
        window.strokes[0][0].join()==='10,10' && window.strokes[0][2].join()==='50,30' && !window.strokes[1]))
      throw Error('Scene stroke scale or cleanup');
    await page.evaluate(()=>{window.brush()});
    await page.mouse.move(40,60);
    await page.mouse.down();
    await page.waitForFunction(()=>document.querySelector('svg text')?.textContent==='42');
    if (!await page.evaluate(()=>window.strokes.length===2 && document.querySelectorAll('svg g path').length===2))
      throw Error('Preview committed or missing dots');
    await page.mouse.up();
    if (!await page.evaluate(()=>!document.querySelector('svg') && window.strokes[2]?.length===1))
      throw Error('Single dab brush');
    await page.evaluate(()=>{window.arm()});
    await page.mouse.wheel(0,-100);
    await page.waitForFunction(()=>window.zoom.length===1);
    await page.mouse.down();
    await page.mouse.move(120,60);
    await page.mouse.wheel(0,100);
    await page.waitForFunction(()=>window.zoom.length===2);
    await page.mouse.up();
    if (!await page.evaluate(()=>document.querySelector('svg') && window.strokes.length===3 &&
        window.zoom.every((v,i)=>v[1] && v[0]===(i?100:-100)))) throw Error('Native wheel forwarding');
    await page.mouse.down();
    await page.mouse.move(140,80);
    await page.mouse.move(100,90);
    await page.mouse.up();
    if (!await page.evaluate(()=>window.strokes[3]?.length===3)) throw Error('Drawing after zoom');
    await page.evaluate(()=>{window.brush()});
    await page.mouse.down();
    await page.waitForSelector('svg text');
    await page.mouse.move(60,70);
    if (await page.locator('svg text').count()) throw Error('Stale brush preview');
    await page.keyboard.press('Escape');
    await page.mouse.up();
    if (!await page.evaluate(()=>!document.querySelector('svg') && !window.strokes[4]))
      throw Error('Cancelled preview');
    await page.evaluate(()=>window.photoLasso());
    await page.mouse.wheel(0,-80);
    await page.waitForFunction(()=>window.zoom.length===3);
    await page.mouse.click(80,80);
    const events=await page.evaluate(()=>{window.detachPhoto();return window.photoEvents.join()});
    if (events!=='zoom,start,end') throw Error('Photo drawing after wheel: '+events);
    await page.evaluate(()=>document.body.replaceChildren());
    console.log(await page.evaluate(async code=>{
      const api={};new Function('exports',code)(api);
      const points=Array.from({length:222582},(_,i)=>({sourceCluster:i%5,
        rawLon:-95.34+(i%501-250)*.000003,rawLat:29.75+(Math.floor(i/501)-220)*.000003,alt:13+i%11}));
      const reference={lng:-95.34,lat:29.75,alt:15};
      const matrix=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
      const camera=matrix.slice();camera[0]=.01;camera[5]=.01;camera[11]=.01;
      const projection={reference,viewMatrix:matrix,projectionMatrix:camera,offset:{source:1,shift:1.25},
        heightMask:h=>h>20,excluded:new Set([2]),focus:{has:p=>p.alt!==14}};
      const polygon=[[100,100],[740,150],[350,310],[700,480],[60,510]];
      const args=[points,polygon,projection,800,600];
      const expected=[];
      api.selectLassoIndices(...args,api.photoEnu(reference.lng,reference.lat,reference.alt),
        (row,depth,x,y)=>expected.push(row,depth,x,y));
      let ticks=0;
      const timer=setInterval(()=>ticks++,1);
      const run=(signal=new AbortController().signal)=>api.workerPhotoLasso(...args,signal,()=>true);
      const result=await run();clearInterval(timer);
      if (!ticks || !result || result.length!==expected.length || !result.length ||
          result.some((v,i)=>Math.abs(v-expected[i])>1e-9)) throw Error('Photo worker mismatch');
      const Native=window.Worker;
      try {
        window.Worker=class {constructor(){throw Error('Blocked')}};
        if (await run()!==undefined) throw Error('Worker fallback');
        let stopped=false;
        const controller=new AbortController();
        window.Worker=class {postMessage(){controller.abort()} terminate(){stopped=true}};
        if (await run(controller.signal)!==undefined || !stopped) throw Error('Photo worker cancellation');
      } finally {window.Worker=Native}
      return {photoWorkerHits:result.length/4,uiTicks:ticks};
    },strokeCode));
    page.on('console', (m) => {
      if (m.type() === 'error') console.error(m.text());
    });
    console.log(await page.evaluate(async ([code,distanceCode])=>{
      const api={};
      new Function('exports',code)(api);
      new Function('exports',distanceCode)(api);
      const points=Array.from({length:257419},(_,i)=>({
        lon:-95+(i%101)/100000,lat:29-(i%73)/100000,rawLon:-95+i%3/1000,rawLat:29.001,
        alt:12.005+i%13,r:i%256,g:i%2,b:i%7,sourceCluster:i%5===4?undefined:i%4
      }));
      const cloud={result:{points,computedImageLocation:{lon:-95,lat:29},
        reconstructions:['capture','sequence','component','nearby'].map(relation=>({relation}))},
        basis:{sinB:0.6,cosB:0.8},lon:-95,lat:29,base:12,east:1,north:-2,up:0.25,distance:api.distanceMeters};
      let projections=0;
      const convert=(src,dest)=>{projections++;dest.set(src);return true};
      const expected=api.trialBuffers([],points.length,.5,convert,cloud);
      const verify=data=>{
        for (const name of ['positions','origin','metrics','colors','indices','slots','clip']) {
          const a=new Uint8Array(expected[name].buffer),b=new Uint8Array(data[name].buffer);
          if (a.length!==b.length || a.some((v,i)=>v!==b[i])) throw Error('Worker mismatch '+name);
        }
      };
      const controller=new AbortController();
      const prepare=()=>api.prepareResident(cloud,.5,convert,controller.signal);
      let ticks=0;
      const timer=setInterval(()=>ticks++,5);
      const result=await prepare();
      clearInterval(timer);
      if (!result.worker || !ticks) throw Error('Worker not used or UI did not yield');
      verify(result.data);
      const NativeWorker=window.Worker;
      try {
        window.Worker=class { constructor(){throw Error('Blocked')} };
        const fallback=await prepare();
        if (fallback.worker) throw Error('Unexpected worker');
        verify(fallback.data);
        let terminated=false;
        window.Worker=class {
          postMessage(){controller.abort()}
          terminate(){terminated=true}
        };
        if (await prepare() || !terminated || projections!==3) throw Error('Worker cancellation');
      } finally {window.Worker=NativeWorker}
      return {workerPoints:points.length,uiTicks:ticks};
    },[code,distanceCode]));
    console.log(
      await page.evaluate(async ([code,strokeCode]) => {
        const api = {};
        new Function('exports', code)(api);
        const canvas = document.createElement('canvas');
        canvas.width = 100;
        canvas.height = 100;
        const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
        if (!gl) throw Error('WebGL2 unavailable');
        let uploads = 0,
          draw,
          fail = false,
          ready = 0;
        let indices = 0;
        const upload = gl.bufferData.bind(gl);
        gl.bufferData = (...args) => {
          if (args[0] === gl.ELEMENT_ARRAY_BUFFER) indices++;
          else if (args[0]!==gl.PIXEL_PACK_BUFFER) uploads++;
          upload(...args);
        };
        function createTarget() {
          const fbo = gl.createFramebuffer();
          gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
          for (const [type, format] of [
            [gl.COLOR_ATTACHMENT0, gl.RGBA8],
            [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24],
          ]) {
            const b = gl.createRenderbuffer();
            gl.bindRenderbuffer(gl.RENDERBUFFER, b);
            gl.renderbufferStorage(gl.RENDERBUFFER, format, 100, 100);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER, type, gl.RENDERBUFFER, b);
          }
          if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
            throw Error('FBO failed');
          return fbo;
        }
        let fbo=createTarget();
        const view = { width: 100, height: 100, stationary: true };
        const node = {
          createSubclass: (spec) => {
            draw = spec.render;
            return class {
              destroy() {}
              requestRender() {}
            };
          },
        };
        const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
        const ctx = {
          gl,
          bindRenderTarget() {
            return fbo;
          },
          resetWebGLState() {},
          camera: { projectionMatrix: identity, viewMatrix: identity, pixelRatio: 1 },
        };
        const points = [-0.5, 0, 2.5, 7, 15].map((z, i) => ({
          geometry: { longitude: i * 0.4, latitude: 0, z },
          attributes: {
            pointIndex: i,
            cloudSource: i % 2 + 1,
            colorCode: '#123456',
            distanceFromCamera: [0, 20, 50, 100, 200][i],
            cloudRole: ['capture', 'sequence', 'component', 'nearby', 'nearby'][i],
          },
        }));
        // The far point overlaps point 3 but is submitted before it in adaptive order.
        // It must not tint the nearer point or change the pick at reduced opacity.
        points.push({
          geometry: { longitude: 1.2, latitude: 0, z: 0 },
          attributes: { pointIndex: 5, cloudSource: 3, colorCode: '#ffffff' },
        });
        const data = api.trialBuffers(points, points.length, 0.5, (a, b) => {
          for (let i = 0; i < points.length; i++) b[i * 3] = a[i * 3];
          b[17] = 0.5;
          return b;
        });
        // Thresholds are stored in adaptive draw order, not photo order.
        data.clip = new Uint16Array(points.length * 3);
        [
          [80, 80, 0],
          [50, 30, 40],
          [70, 0, 70],
          [10, 10, 0],
          [51, 51, 0],
          [90, 90, 0],
        ].forEach((limits, index) => {
          data.clip.set(limits, data.slots[index] * 3);
        });
        ctx.camera.viewMatrix = identity.slice();
        ctx.camera.viewMatrix[12] = -0.8;
        data.convert=(src,dest)=>{
          if (src.length!==6) throw Error('Wrong source projection count');
          for (let i=0;i<src.length;i+=3) dest[i]=src[i]+src[i+2]-.5;
          return dest;
        };
        const trial = api.startTrial(
          node,
          view,
          data,
          3,
          () => ready++,
          () => (fail = true),
          async () => data,
        );
        const cloud = {lon:180,lat:0,east:111.32,north:-111.32,result:{
          points:points.map((_,i)=>({lon:i===5 ? -179.99 : 179.90+i/100,lat:i})),
        }};
        const bounds = (first,last,ids) => {
          const b=trial.frameBounds(cloud,ids);
          if (first===undefined) {
            if (b) throw Error('Expected no frame');
            return;
          }
          const expected=[first===5?180.011:179.901+first/100,first-.001,last===5?180.011:179.901+last/100,last-.001];
          if (!b || [b.xmin,b.ymin,b.xmax,b.ymax].some((v,i)=>Math.abs(v-expected[i])>1e-8))
            throw Error('Frame bounds '+JSON.stringify(b));
        };
        function frame() {
          gl.clearColor(0, 0, 0, 1);
          gl.clearDepth(1);
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          draw.call(ctx);
          if (gl.getError() !== gl.NO_ERROR) throw Error('GL error');
        }
        frame();
        const sceneCloud={east:0,north:0,lat:0,base:0,up:0,result:{
          points:points.map(p=>({lon:p.geometry.longitude,lat:0,alt:0}))}};
        const stroke=[[65,45],[75,45],[75,55],[65,55]];
        if (trial.sceneHits(sceneCloud,[1,3],stroke).join()!=='3' ||
            trial.sceneHits(sceneCloud,[3,5],stroke).join()!=='3,5') throw Error('Through selection');
        trial.setHeightRange([0,2.5]);
        const pixels=[];
        trial.sceneHits(sceneCloud,[1,3,5],[],(x,y)=>pixels.push([x,y]));
        if (pixels.length!==2 || pixels.some(([x,y],i)=>Math.abs(x-[30,70][i])>0.01 || Math.abs(y-50)>0.01))
          throw Error('Photo contour projection '+JSON.stringify(pixels));
        if (trial.sceneHits(sceneCloud,[1,3,5],stroke).join()!=='5') throw Error('Scene height eligibility');
        trial.setHeightRange();
        view.stationary=false;
        if (trial.sceneHits(sceneCloud,[1,3],stroke)) throw Error('Moving camera accepted');
        view.stationary=true;
        const hostPack=gl.createBuffer();
        gl.pixelStorei(gl.PACK_ROW_LENGTH,20);
        gl.pixelStorei(gl.PACK_SKIP_ROWS,1);
        gl.pixelStorei(gl.PACK_SKIP_PIXELS,2);
        const hover=trial.pick(70,50,3);
        frame();
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER,hostPack);
        if (await hover!==3 || gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING)!==hostPack)
          throw Error('Deferred hover or shared binding failed');
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
        gl.deleteBuffer(hostPack);
        if (gl.getParameter(gl.PACK_ROW_LENGTH)!==20 || gl.getParameter(gl.PACK_SKIP_ROWS)!==1 ||
            gl.getParameter(gl.PACK_SKIP_PIXELS)!==2) throw Error('Pack settings changed');
        gl.pixelStorei(gl.PACK_ROW_LENGTH,0);
        gl.pixelStorei(gl.PACK_SKIP_ROWS,0);
        gl.pixelStorei(gl.PACK_SKIP_PIXELS,0);
        const obsolete=trial.pick(30,50,3);
        frame();
        const click=trial.pick(70,50,3,true);
        const blocked=trial.pick(30,50,3);
        frame();
        if (await obsolete!==-1 || await click!==3 || await blocked!==-1) throw Error('Click priority');
        let current=true;
        const stale=trial.pick(70,50,3,false,()=>current);
        frame();
        current=false;
        if (await stale!==-1 || trial.clipStats().asyncHoverReads!==3) throw Error('Stale hover');
        const visibleRows=async (polygon,depth=1)=>{
          const mask=trial.visibleMask(polygon,()=>true);
          gl.clearDepth(depth);
          gl.clear(gl.DEPTH_BUFFER_BIT);
          draw.call(ctx);
          const rows=await mask;
          if (!rows || gl.getError()!==gl.NO_ERROR) throw Error('Depth mask unavailable');
          return Array.from(rows.keys()).filter(i=>rows[i]).join();
        };
        if (await visibleRows(stroke)!=='3') throw Error('Visible included overlapping rear sample');
        if (await visibleRows(stroke,.1)!=='') throw Error('Visible ignored foreground scene geometry');
        if (await visibleRows([[0,0],[100,0],[100,100],[0,100]])!=='0,1,2,3,4')
          throw Error('Large visible mask mismatch');
        trial.setHeightRange([0,0]);
        if (await visibleRows(stroke)!=='5') throw Error('Hidden foreground still occludes');
        trial.setHeightRange();
        let validMask=true;
        const obsoleteMask=trial.visibleMask(stroke,()=>validMask);
        frame();
        validMask=false;
        if (await obsoleteMask!==undefined) throw Error('Stale visibility result');
        let checks = 0;
        for (const [mode, palette] of Object.entries({
          elevation: ['0000ff', '00ffff', '00ff00', 'ffff00', 'ff0000'],
          source: ['22cf83', '46a7ff', 'ffad42', 'cc83ff', 'cc83ff'],
          distance: ['3cf2d2', '419aff', 'ffb144', 'ef497e', 'ef497e'],
          mono: Array(5).fill('fff4ce'),
          rgb: Array(5).fill('123456'),
        })) {
          for (const opacity of [100, 50, 10]) {
            trial.setAppearance(mode, opacity);
            const result = trial.pick(70, 50, 3);
            frame();
            if ((await result) !== 3) throw Error(mode + ' picking failed');
            for (let i = 0; i < 5; i++) {
              const pixel = new Uint8Array(4);
              gl.readPixels(10 + i * 20, 50, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
              const expected = palette[i].match(/../g).map((v) => (parseInt(v, 16) * opacity) / 100);
              if (expected.some((v, k) => Math.abs(v - pixel[k]) > 1.1))
                throw Error([mode, opacity, i, pixel, expected].join('/'));
              checks++;
            }
          }
        }
        const area = (mode, radius = 50) => ({ mode, radius, guides: false });
        const lit = () => {
          const row = new Uint8Array(400);
          gl.readPixels(0, 50, 100, 1, gl.RGBA, gl.UNSIGNED_BYTE, row);
          return [10, 30, 50, 70, 90].filter((x) => row[x * 4] !== 0).join(',');
        };
        trial.setAppearance('rgb', 100);
        bounds(0,5);
        bounds(1,3,[4,2,0,99]);
        bounds(1,1,[2]);
        bounds(undefined,undefined,[]);
        trial.setArea(area('radius', 10), 0, 0, true);
        bounds();
        frame();
        if (lit() !== '70' || (await trial.pick(70, 50, 3)) !== -1) throw Error('Preview mismatch');
        trial.setArea(area('all'), 0, 0);
        frame();
        if (lit() !== '10,30,50,70,90') throw Error('Preview did not cancel');
        const staleHeight = trial.pick(70, 50, 3);
        trial.setHeightRange([0, 2.5]);
        if ((await staleHeight) !== -1) throw Error('Stale height pick');
        let picks = 15;
        for (const [range,pixels,id] of [
          [[0,2.5], '30,50,70', 5],
          [[null,-0.5], '10', -1],
          [[7,null], '70,90', 3],
          [[1,2], '', -1],
          [undefined, '10,30,50,70,90', 3],
        ]) {
          trial.setHeightRange(range);
          const pick=trial.pick(70,50,3);
          frame();
          if (lit() !== pixels || (await pick) !== id) throw Error('Height mismatch '+lit());
          picks++;
        }
        const oldGroundPick = trial.pick(70, 50, 3);
        trial.setGroundLimit(2.5);
        if ((await oldGroundPick) !== -1) throw Error('Stale ground pick');
        for (const [limit,range,pixels,id] of [
          [2.5, undefined, '10,30,70', 5],
          [1.5, [0,7], '30,70', 5],
          [1.5, [2,7], '', -1],
          [undefined, [2,7], '50,70', 3],
          [undefined, undefined, '10,30,50,70,90', 3],
        ]) {
          trial.setGroundLimit(limit);
          trial.setHeightRange(range);
          const pick = trial.pick(70,50,3);
          frame();
          if (lit() !== pixels || (await pick) !== id) throw Error('Ground mismatch '+lit());
          picks++;
        }
        const oldSource = trial.pick(70,50,3);
        trial.setSource(3);
        if ((await oldSource) !== -1) throw Error('Stale source pick');
        for (const [source,pixels,id] of [
          [3,'70',5], [2,'30,70',3], [1,'10,50,90',-1], [4,'',-1], [0,'10,30,50,70,90',3],
        ]) {
          trial.setSource(source);
          if (source===3) bounds(5,5);
          if (source===2) bounds(1,3);
          if (source===4) bounds();
          const pick=trial.pick(70,50,3);
          frame();
          if (lit() !== pixels || (await pick) !== id) throw Error('Source mismatch '+lit());
          picks++;
        }
        for (const [mode, length, width, pixels, index, count] of [
          ['radius', 40, 20, '30,70', 1, 2],
          ['street', 0, 20, '10,70,90', 1, 4],
          ['street', 40, 0, '30,50,70', 2, 3],
          ['street', 5, 5, '', -1, 0],
          ['all', 40, 20, '10,30,50,70,90', 3, 6],
        ]) {
          const stale = trial.pick(70, 50, 3);
          if (trial.setArea(area(mode), length, width) !== count || (await stale) !== -1)
            throw Error('Stale pick or count');
          const subset = trial.subset(points);
          if (subset.some((p,i)=>points[trial.originalIndex(i)]!==p) || trial.originalIndex(count)!==-1)
            throw Error('Original slot mismatch');
          if (subset.length !== count || (index >= 0 && subset[index] !== points[3]))
            throw Error('Wrong photo identity');
          const selected = trial.pick(70, 50, 3);
          frame();
          if (lit() !== pixels || (await selected) !== index)
            throw Error('Clip or pick mismatch ' + mode + ' ' + lit());
          picks++;
          const expected = count <= 3 ? count : points.length;
          if (trial.clipStats().submittedPoints !== expected) throw Error('Wrong submission size');
          if (!count && !trial.clipStats().emptyFrames) throw Error('Empty crop was processed');
          if (count === 2) {
            trial.setSource(2);
            trial.setGroundLimit(1.5);
            bounds(1,1);
            frame();
            if (lit() !== '30') throw Error('Indexed ground mismatch');
            trial.setGroundLimit();
            trial.setSource();
            trial.setHeightRange([7,7]);
            bounds(3,3);
            frame();
            if (lit() !== '70') throw Error('Indexed height mismatch');
            trial.setHeightRange();
            trial.setArea(area('all'), 0, 0, true);
            frame();
            if (lit() !== '10,30,50,70,90') throw Error('Indexed preview expansion');
            trial.setArea(area(mode), length, width);
            trial.setAppearance('rgb', 50);
            frame();
            if (lit() !== pixels || indices !== 1) throw Error('Indexed opacity or reuse');
            trial.setAppearance('rgb', 100);
            if (!trial.setPhotoIndices([1])) throw Error('Cropped focus rejected');
            const croppedPick=trial.pick(70,50,3);
            frame();
            if (lit()!=='70' || (await croppedPick)!==1) throw Error('Cropped photo identity');
            bounds(3,3);
            picks++;
          }
        }
        const oldPick=trial.pick(70,50,3);
        if (!trial.setPhotoIndices([5,0,5]) || (await oldPick)!==-1) throw Error('Stale photo pick');
        for (const [snapshot,pixels,id] of [
          [[0,5],'10,70',5], [[3],'70',3], [[1,2,4,0],'10,30,50,90',-1],
          [undefined,'10,30,50,70,90',3],
        ]) {
          if (!trial.setPhotoIndices(snapshot)) throw Error('Photo snapshot rejected');
          if (trial.setPhotoIndices([99])) throw Error('Invalid photo index accepted');
          const pick=trial.pick(70,50,3);
          frame();
          if (lit()!==pixels || (await pick)!==id) throw Error('Photo mismatch '+lit());
          if (id===5) bounds(0,5);
          if (id===3 && snapshot) bounds(3,3);
          picks++;
        }
        const stats = trial.clipStats();
        if (stats.stagingBytesReleased!==points.length*15 || !data.colors.length) throw Error('Staging ownership');
        if (stats.uploads !== uploads || stats.clipChanges !== 5 || stats.previews !== 2 || indices !== 6 || stats.indexUploads !== indices)
          throw Error('Buffer counters');
        const yellow = x => {
          const pixel=new Uint8Array(4);
          gl.readPixels(x,50,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
          return pixel[0]===255 && pixel[1]===230 && pixel[2]===0;
        };
        frame();
        const beforeBatch=trial.clipStats();
        trial.setArea(area('radius'),40,20);
        trial.setSelection([4,1,0,99]);
        const selectedPick=trial.pick(70,50,3);
        const batch=trial.clipStats();
        if (batch.renderRequests!==beforeBatch.renderRequests+1 || batch.mergedRequests!==beforeBatch.mergedRequests+2)
          throw Error('Expected one request for crop, selection and pick');
        frame();
        if (!yellow(70) || yellow(30) || yellow(10) || (await selectedPick)!==1) throw Error('Lasso crop or ID');
        picks++;
        trial.setSelection([4,1,0,99]);
        if (trial.clipStats().renderRequests!==batch.renderRequests) throw Error('Duplicate selection redraw');
        trial.setAppearance('rgb',50);
        frame();
        if (!yellow(70) || trial.clipStats().selectionUploads!==1) throw Error('Lasso reuse');
        trial.setSelection([2,4]);
        const cancelGroup=trial.previewGroup(new Set([1]));
        frame();
        const cyan=new Uint8Array(4);
        gl.readPixels(70,50,1,1,gl.RGBA,gl.UNSIGNED_BYTE,cyan);
        if (!yellow(30) || cyan.join()!=='0,255,255,255') throw Error('Group preview '+cyan);
        const groupUploads=trial.clipStats().selectionUploads;
        frame();
        if (trial.clipStats().selectionUploads!==groupUploads) throw Error('Group upload repeated');
        cancelGroup();
        frame();
        if (!yellow(30) || !yellow(70)) throw Error('Group cancel');
        const releaseFirst=trial.previewGroup(new Set([1]),true);
        frame();
        if (!trial.groupIsolated || lit()!=='70' || yellow(70) || trial.clipStats().submittedPoints!==1) throw Error('Isolated draw '+lit());
        const isolatedUploads=trial.clipStats().indexUploads;
        const groupPick=trial.pick(30,50,3);
        frame();
        if (await groupPick!==-1 || trial.clipStats().indexUploads!==isolatedUploads) throw Error('Isolated pick or upload');
        const releaseSecond=trial.previewGroup(new Set([0]),true);
        releaseFirst();
        frame();
        if (lit()!=='30') throw Error('Superseded isolation '+lit());
        releaseSecond();
        frame();
        if (trial.groupIsolated || !yellow(30) || !yellow(70)) throw Error('Restored selection');
        trial.setSelection([2]);
        frame();
        if (!yellow(30) || yellow(70)) throw Error('Lasso refinement');
        trial.setSelection([]);
        frame();
        if (yellow(30) || lit()!=='30,70') throw Error('Lasso cleared crop');
        trial.setArea(area('all'),0,0);
        trial.setSelection([6]);
        frame();
        if (yellow(70)) throw Error('Occluded lasso point visible');
        trial.setHeightRange([0,0]);
        frame();
        if (!yellow(70)) throw Error('Filtered lasso depth');
        trial.setSelection([]);
        trial.setHeightRange();
        trial.setAppearance('rgb',100);
        trial.setSource(2);
        const subsetCloud={east:0,north:0,lat:0,base:0,up:0,result:{points:points.map((p,i)=>({
          lon:i*.4,lat:0,alt:0,sourceCluster:p.attributes.cloudSource-1
        }))}};
        if (!trial.setAlignment(subsetCloud,p=>({...p,z:p.z+.2}))) throw Error('Preview unavailable');
        const shifted=trial.pick(80,50,3);
        frame();
        if ((await shifted)!==3 || lit()!=='') throw Error('Preview pick mismatch');
        picks++;
        for (const original of [true,false,true,false]) {
          trial.compareAlignment(original);
          frame();
          if (lit()!==(original?'30,70':'')) throw Error('Comparison failed');
        }
        if (trial.clipStats().alignmentUploads!==1) throw Error('Repeated alignment transfer');
        trial.setAlignment();
        frame();
        if (lit()!=='30,70') throw Error('Alignment reset');
        if (fail || ready !== 1 || uploads !== 5) throw Error('Unexpected reload');
        const ext=gl.getExtension('WEBGL_lose_context');
        if (!ext) throw Error('Cannot exercise context loss');
        const pendingPick=trial.pick(30,50,3);
        frame();
        const restored=new Promise((resolve,reject)=>{
          const timer=setTimeout(()=>reject(Error('Restore timed out')),5000);
          canvas.addEventListener('webglcontextlost',event=>{
            event.preventDefault(); // simulate the canvas owner
            setTimeout(()=>ext.restoreContext(),100);
          },{once:true});
          canvas.addEventListener('webglcontextrestored',()=>{
            clearTimeout(timer); resolve();
          },{once:true});
        });
        ext.loseContext();
        await restored;
        if (await pendingPick!==-1) throw Error('Outstanding pick survived loss');
        fbo=createTarget();
        frame();
        const recovered=trial.clipStats();
        if (fail || ready!==1 || recovered.contextLosses!==1 || recovered.contextRecoveries!==1 ||
            recovered.uploads!==8 || lit()!=='30,70') throw Error('Recovery mismatch '+JSON.stringify(recovered));
        trial.destroy();
        const result={ checks, picks, uploads, indices, ready, renderer: gl.getParameter(gl.RENDERER) };
        const n=32768, positions=new Float32Array(n*3);
        for (let i=0;i<n;i++) positions[i*3]=4;
        positions[4096*3]=-.4;
        positions[24576*3]=.4;
        ctx.camera.viewMatrix=identity.slice();
        const large=api.startTrial(node,view,{
          positions,origin:new Float64Array(3),colors:new Uint8Array(n*3).fill(255),
          metrics:new Float32Array(n*4),indices:Uint32Array.from({length:n},(_,i)=>i)
        },3,()=>{},()=>{fail=true});
        large.setAppearance('rgb',50);
        const hit=large.pick(70,50,3,true);
        frame();
        const statsLarge=large.clipStats();
        if (await hit!==24576 || lit()!=='30,70' || statsLarge.submittedPoints!==4096 ||
            statsLarge.culledPoints!==28672 || statsLarge.pointPasses!==6) throw Error('Culled ID or color mismatch');
        large.setAppearance('mono',100);
        const cachedPick=large.pick(30,50,3,true);
        frame();
        const cached=large.clipStats();
        if (await cachedPick!==4096 || lit()!=='30,70' || cached.boundsTests!==0 ||
            cached.visibilityCacheHits!==1 || cached.visibilityCacheMisses!==1 ||
            cached.submittedPoints!==4096 || cached.uploads!==statsLarge.uploads)
          throw Error('Cached visibility changed picking or draw ranges');
        // Restore normal mode after picking, then disturb host-owned state.
        frame();
        const beforeReuse=large.clipStats();
        gl.useProgram(null);
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        frame();
        const reused=large.clipStats();
        if (lit()!=='30,70' || reused.uniformWrites!==beforeReuse.uniformWrites ||
            reused.uniformSkips-beforeReuse.uniformSkips!==11 || !gl.isEnabled(gl.DEPTH_TEST) ||
            gl.isEnabled(gl.BLEND)) throw Error('Program uniform reuse or host state mismatch');
        ctx.camera.viewMatrix[12]=-4;
        frame();
        if (large.clipStats().visibilityCacheMisses!==2 || lit()!=='50' || large.clipStats().culledPoints!==0) throw Error('Camera return mismatch');
        ctx.camera.viewMatrix[12]=10;
        frame();
        if (lit()!=='' || large.clipStats().submittedPoints!==0 || fail) throw Error('Offscreen mismatch');
        const profile=large.beginProfile();
        view.stationary=false;
        frame();
        frame();
        view.stationary=true;
        frame();
        profile.stop();
        frame();
        if (profile.report().cpuSubmitMs.samples!==2) throw Error('Motion profiler lifecycle');
        large.destroy();
        ctx.camera.viewMatrix=identity.slice();
        // Each former 2,048-slot block mixes visible and off-screen locations.
        const rows=Array.from({length:65536},(_,i)=>({
          lon:i===32768 ? .4 : i%32<8 ? 0 : 4,lat:0,alt:0,rawLon:0,rawLat:0,r:255,g:255,b:255
        }));
        const cloudData={result:{points:rows,computedImageLocation:{lon:0,lat:0}},
          lon:0,lat:0,base:0,east:0,north:0,up:0,basis:{sinB:0,cosB:1},distance:()=>0};
        const ordered=api.trialBuffers([],rows.length,0,(src,dest)=>{dest.set(src);return true},cloudData);
        const spatial=api.startTrial(node,view,ordered,3,()=>{},()=>{fail=true});
        const spatialHit=spatial.pick(70,50,3,true);
        frame();
        const grouped=spatial.clipStats();
        if (await spatialHit!==32768 || lit()!=='50,70' || !grouped.spatialOrder ||
            grouped.culledPoints!==49152 || fail) throw Error('Spatial grouping mismatch '+JSON.stringify(grouped));
        spatial.setArea({mode:'radius',radius:50000},0,0);
        const cropped=spatial.pick(70,50,3,true);
        frame();
        if (await cropped!==8192 || spatial.originalIndex(8192)!==32768 ||
            spatial.clipStats().submittedPoints!==16384) throw Error('Spatial crop ID mismatch');
        const cropRows=spatial.sceneRows(stroke);
        if (!cropRows || spatial.sceneHits(cloudData,cropRows,stroke).join()!=='8192')
          throw Error('Lasso lost cropped point identity');
        const depthHits=[];
        spatial.sceneHits(cloudData,cropRows,stroke,undefined,false,undefined,
          (row,distance,x,y)=>depthHits.push({row,distance,x,y}));
        if (depthHits.length!==1 || depthHits[0].row!==8192 || !Number.isFinite(depthHits[0].distance) ||
            Math.abs(depthHits[0].x-70)>1 || Math.abs(depthHits[0].y-50)>1) throw Error('Scene depth capture');
        const croppedMask=spatial.visibleMask(stroke,()=>true);
        frame();
        const mask=await croppedMask;
        if (!mask || mask.length!==16384 || !mask[8192] || mask.reduce((a,b)=>a+b,0)!==1)
          throw Error('Visible mask crop mismatch');
        const beforeIsolation=spatial.clipStats().uploads;
        const obsoletePick=spatial.pick(50,50,3);
        if (!spatial.setSelectionFocus([32769]) || await obsoletePick!==-1 ||
            spatial.setSelectionFocus([9]) || spatial.setSelectionFocus([0])) throw Error('Invalid selection accepted');
        const isolatedPick=spatial.pick(70,50,3,true);
        frame();
        if (await isolatedPick!==8192 || lit()!=='70' || spatial.clipStats().focusedPoints!==1 ||
            spatial.clipStats().submittedPoints!==1) throw Error('Selection identity mismatch');
        spatial.setSelectionFocus([]);
        frame();
        if (lit()!=='' || spatial.clipStats().submittedPoints!==0) throw Error('Empty selection leaked');
        spatial.setSelectionFocus([1]);
        frame();
        if (lit()!=='50') throw Error('Selection refinement failed');
        spatial.setPhotoIndices();
        frame();
        if (lit()!=='50,70' || spatial.clipStats().focusedPoints!==null ||
            spatial.clipStats().uploads!==beforeIsolation) throw Error('Selection reset rebuilt cloud');
        if (!spatial.hideRows(new Set([8192])) || spatial.hideRows(new Set([16384]))) throw Error("Invalid hide mask");
        const hiddenPick=spatial.pick(70,50,3,true);
        frame();
        if (await hiddenPick!==-1 || lit()!=="50" || spatial.sceneHits(cloudData,cropRows,stroke).length ||
            spatial.clipStats().submittedPoints!==16383) throw Error("Hidden point still eligible");
        const dab=(x,y)=>Math.hypot(x-70,y-50)<4;
        if (spatial.sceneHits(cloudData,cropRows,[[70,50]],undefined,false,dab).length)
          throw Error('Brush hit hidden points');
        if (!spatial.previewHidden(new Set([8192]))) throw Error('Preview unavailable');
        const previewPick=spatial.pick(70,50,3,true);
        frame();
        const pink=new Uint8Array(4);
        gl.readPixels(70,50,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pink);
        if (await previewPick!==-1 || pink.join()!=='255,51,153,255' ||
            spatial.sceneHits(cloudData,cropRows,stroke).length) throw Error('Preview mismatch '+pink);
        if (spatial.sceneHits(cloudData,cropRows,stroke,undefined,true)?.join()!=='8192')
          throw Error('Restore must match only the pink crop row');
        if (spatial.sceneHits(cloudData,cropRows,[[70,50]],undefined,true,dab)?.join()!=='8192')
          throw Error('Restore brush missed hidden points');
        spatial.previewHidden();
        if (spatial.sceneHits(cloudData,cropRows,stroke,undefined,true)?.length)
          throw Error('Restore allowed outside preview');
        frame();
        if (lit()!=='50') throw Error('Preview did not end');
        spatial.hideRows(new Set(Array.from({length:16384},(_,i)=>i)));
        frame();
        if (lit()!=="" || spatial.clipStats().submittedPoints!==0) throw Error("Hide all leaked");
        spatial.setPhotoIndices();
        frame();
        if (lit()!=="50,70" || spatial.clipStats().uploads!==beforeIsolation) throw Error("Restore rebuilt cloud");
        spatial.destroy();
        const lassoApi={};
        new Function('exports',strokeCode)(lassoApi);
        const search=new lassoApi.LassoSelections();
        const samples=Array.from({length:222582},(_,i)=>({
          lon:(i%472)/236-1,lat:Math.floor(i/472)/236-1,alt:(i%13)/32,
          rawLon:0,rawLat:0,r:12,g:34,b:56
        }));
        const big={...cloudData,result:{...cloudData.result,points:samples}};
        let converted=0;
        const staged=api.trialBuffers([],samples.length,0,(src,dest)=>{
          converted+=src.length/3;dest.set(src);return true;
        },big);
        ctx.camera.viewMatrix=identity.slice();
        ctx.camera.projectionMatrix=identity.slice();
        const benchmark=api.startTrial(node,view,staged,3,()=>{},()=>{fail=true});
        frame();
        const scan=async (polygon,fast,mode='replace',selected=undefined)=>{
          converted=0;
          const started=performance.now();
          const subset=fast ? benchmark.sceneRows(polygon) : undefined;
          const hits=await search.sceneCandidates(samples,mode,selected,
            rows=>benchmark.sceneHits(big,rows,polygon),()=>true,undefined,subset);
          return {hits,converted,ms:performance.now()-started};
        };
        const outline=[[41,48],[52,41],[58,50],[52,54],[44,58]];
        const timings=[], baseline=[];
        for(let i=0;i<4;i++){
          const full=await scan(outline,false);
          const fast=await scan(outline,true);
          if(!full.hits.length || full.hits.join()!==fast.hits.join()) throw Error('Lasso point IDs differ');
          if(i){timings.push(fast.ms);baseline.push(full.ms)}
          if(i===3) console.log(JSON.stringify({points:samples.length,hits:fast.hits.length,converted:fast.converted}));
        }
        const median=values=>Math.round(values.sort((a,b)=>a-b)[1]*10)/10;
        const lassoBench={points:samples.length,projected:converted,scanMs:median(baseline),indexedMs:median(timings)};
        if (converted>=samples.length/2) throw Error('Small stroke projected too many points');
        const existing=[...Array(1000)].map((_,i)=>100000+i);
        const a=await scan(outline,false,'add',existing), b=await scan(outline,true,'add',existing);
        if (a.hits.join()!==b.hits.join()) throw Error('Lasso Add mismatch');
        if (benchmark.sceneRows([[0,0],[100,0],[100,100],[0,100]])!==undefined)
          throw Error('Expected broad stroke fallback');
        if (fail) throw Error('Render failure in lasso benchmark');
        benchmark.destroy();
        return {...result,lassoBench,culledPoints:statsLarge.culledPoints,groupedCulled:grouped.culledPoints};
      }, [code,strokeCode]),
    );
    console.log(await page.evaluate((source) => {
      const api = {};
      new Function('exports', source)(api);
      const sizes = [], cropBytes = [];
      for (const version of ['webgl', 'webgl2']) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 33;
        const gl = canvas.getContext(version, { antialias: false });
        let transfers=0, bytes=0, element;
        const upload=gl.bufferData.bind(gl);
        gl.bufferData=(...args)=>{if (args[0]===gl.ELEMENT_ARRAY_BUFFER) element=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);
          transfers++;bytes+=args[1].byteLength;upload(...args)};
        const view = {addCustomRenderer(r) { this.renderer = r; }};
        const appearance = {colorMode:'rgb', baseAltitude:0, nudgeZ:0, groundMode:false};
        let conversions=0, order=[0,1], resident;
        const owner = new api.PointCloudViewerRenderer({
          readResident:()=>({points:resident,originalIndex:i=>order[i]}),
          toEnu: (x,y,z,lng) => {conversions++;return [x-lng,0,0]}, readAppearance:()=>appearance, groundHeightMeters:1.5,
          readPixelRatio:()=>3, readOpaquePass:()=>1, warn:console.warn,
        });
        const rows = [{rawLon:0,alt:2,r:18,g:52,b:86},{rawLon:0.5,alt:0,r:7,g:8,b:9}];
        resident=rows;
        owner.attach(view,rows);
        const renderer = view.renderer;
        renderer.onAdd(view,{lng:0,lat:0,alt:0},gl);
        const identity = Array.from({length:16},(_,i)=>+(i%5===0));
        function verify(bytes, expected) {
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          renderer.render(gl,identity,identity);
          const pixel = new Uint8Array(4);
          gl.readPixels(16,16,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
          gl.bindBuffer(gl.ARRAY_BUFFER,renderer._colorBuffer);
          const size = gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE);
          if (gl.getError() || size!==bytes || expected.some((v,i)=>pixel[i]!==v))
            throw Error(version+' photo buffer '+size+' pixel '+pixel);
          sizes.push(size);
        }
        verify(8,[18,52,86,242]);
        const initialTransfers=transfers;
        if (renderer._aLassoLoc!==-1 || renderer._lassoBuffer) throw Error('Unused lasso allocation');
        owner.updateLasso([0,1]);
        owner.updateLasso([]);
        if (transfers!==initialTransfers) throw Error('Unused selection upload');
        verify(8,[18,52,86,242]);
        owner.updateLasso([0]);
        verify(8,[255,230,0,255]);
        const rim=new Uint8Array(4);
        gl.readPixels(29,16,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rim);
        if (rim[0]!==18 || rim[1]!==23 || rim[3]!==255) throw Error('Photo outline '+rim);
        verify(8,[255,230,0,255]);
        if (transfers!==initialTransfers+1) throw Error('Repeated selection upload');
        owner.updateLasso([]);
        verify(8,[18,52,86,242]);
        rows[1].r=7.25;
        owner.updateColors();
        verify(32,[18,52,86,242]);
        const channels=new Float32Array(8);
        if (version==='webgl2') {
          gl.getBufferSubData(gl.ARRAY_BUFFER,0,channels);
          if (channels[4]!==7.25) throw Error('Lost fractional channel');
        }
        const rgbBuffer=renderer._colorBuffer;
        appearance.colorMode='elevation';
        owner.updateColors(true);
        verify(8,[0,255,51,242]);
        const elevationBuffer=renderer._colorBuffer;
        const warmed=transfers;
        for (let i=0;i<3;i++) {
          appearance.colorMode='rgb';
          owner.updateColors(true);
          verify(32,[18,52,86,242]);
          appearance.colorMode='elevation';
          owner.updateColors(true);
          verify(8,[0,255,51,242]);
        }
        if (transfers!==warmed || rgbBuffer===elevationBuffer) throw Error('Repeated palette upload');
        appearance.groundMode=true;
        owner.updateColors();
        verify(8,[0,0,0,0]);
        if (gl.isBuffer(rgbBuffer)) throw Error('Stale RGB after ground filter');
        appearance.colorMode='rgb';
        owner.updateColors(true);
        verify(32,[0,0,0,0]);
        appearance.groundMode=false;
        appearance.colorMode='rgb';
        owner.updateColors();
        const host=gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,host);
        const crop=(ids,expected)=>{
          order=ids;
          const before=bytes;
          renderer.updatePoints(order.map(i=>resident[i]));
          if (bytes-before!==expected) throw Error('Crop bytes '+(bytes-before)+' expected '+expected);
          if (gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING)!==host) throw Error('Upload binding');
        };
        crop([0],2);
        verify(32,[18,52,86,242]);
        if (gl.isBuffer(elevationBuffer)) throw Error('Stale elevation after filter');
        crop([1],2);
        verify(32,[0,0,0,0]);
        if (owner.photoHover(16.5,16.5,33,33,2)!==-1) throw Error('Hidden hover');
        crop([1,0],4);
        owner.updateLasso([1]);
        verify(32,[255,230,0,255]);
        const releaseGroup=owner.previewGroup(new Set([1]));
        verify(32,[0,255,255,255]);
        const groupTransfers=transfers;
        verify(32,[0,255,255,255]);
        if (transfers!==groupTransfers) throw Error('Repeated photo preview upload');
        releaseGroup();
        verify(32,[255,230,0,255]);
        if (owner.photoHover(16.5,16.5,33,33,2)!==1 || conversions!==2) throw Error('Crop identity');
        if (gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING)!==host) throw Error('Draw binding');
        owner.setPhotoFocus(new Set([rows[1]]));
        verify(32,[0,0,0,0]);
        owner.setPhotoFocus();
        verify(32,[255,230,0,255]);
        owner.updateLasso([]);
        crop([],0);
        verify(32,[0,0,0,0]);
        crop([0,1],0);
        verify(32,[18,52,86,242]);
        const ref={lng:0.25,lat:0,alt:0};
        renderer.onReference(view,ref);
        if (conversions!==4 || renderer._hoverPositions[0]!==-0.25) throw Error('Reference change');
        ref.lng=0;
        renderer.onReference(view,ref);
        if (conversions!==6 || renderer._hoverPositions[0]!==0) throw Error('Mutable reference');
        order=[0];
        renderer.updatePoints([{...rows[0],rawLon:-0.5}]);
        if (conversions!==7 || renderer._hoverPositions[0]!==-0.5) throw Error('Stale point');
        resident=rows.slice();
        renderer.updatePoints(rows.slice(0,1));
        if (conversions!==9 || renderer._hoverPositions[0]!==0) throw Error('Cloud replacement');
        if (!owner.setPhotoOffset({source:0,shift:-2}) || renderer._hoverPositions[2]!==-2)
          throw Error('Alignment change');
        crop([0],2);
        if (conversions!==11 || renderer._hoverPositions[2]!==-2) throw Error('Shifted crop');
        owner.setPhotoOffset();
        if (conversions!==13 || renderer._hoverPositions[2]!==0) throw Error('Alignment reset');
        // Use the same point counts as the dense-cloud example. The last point
        // alone hits the center pixel, requiring a true 32-bit vertex index.
        resident=Array.from({length:257419},(_,i)=>({...rows[0],rawLon:i===257418?0:2}));
        renderer.updatePoints(resident);
        appearance.colorMode='elevation';
        owner.updateColors(true);
        const warmBytes=bytes;
        for (const count of [16827,6882]) {
          const before=bytes;
          crop(Array.from({length:count},(_,i)=>resident.length-count+i),4*count);
          cropBytes.push(bytes-before);
          appearance.colorMode='rgb';
          owner.updateColors(true);
          verify(resident.length*4,[18,52,86,242]);
          appearance.colorMode='elevation';
          owner.updateColors(true);
          verify(resident.length*4,[0,255,51,242]);
        }
        renderer.updatePoints(resident);
        if (bytes-warmBytes!==4*(16827+6882)) throw Error('All or palette reupload');
        appearance.colorMode='rgb';
        owner.updateColors(true);
        const lastRGB=renderer._colorBuffer;
        appearance.colorMode='elevation';
        owner.updateColors(true);
        verify(resident.length*4,[0,255,51,242]);
        const lastElevation=renderer._colorBuffer;
        if (version==='webgl') {
          const extension=gl.getExtension.bind(gl);
          gl.getExtension=name=>name==='OES_element_index_uint'?null:extension(name);
          crop([257418],16);
          verify(4,[0,255,51,242]);
        }
        const shaders=gl.getAttachedShaders(renderer._program);
        renderer.onRemove(view,gl);
        gl.useProgram(null);
        if (shaders.some(shader=>gl.isShader(shader))) throw Error('Photo shader cleanup');
        if (!element || gl.isBuffer(element)) throw Error('Crop index cleanup');
        gl.deleteBuffer(host);
        if (gl.isBuffer(lastRGB) || gl.isBuffer(lastElevation)) throw Error('Palette cleanup');
      }
      return {photoBufferBytes:sizes,cropBytes};
    }, photoCode));
    const measurementCode=ts.transpileModule(
      fs.readFileSync(__dirname+'/../src/features/point-cloud/MeasurementViewerRenderer.ts','utf8'),
      {compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
    console.log(await page.evaluate(([cloudCode,measureCode])=>{
      const api={};
      for (const source of [cloudCode,measureCode]) new Function('exports',source)(api);
      for (const version of ['webgl','webgl2']) {
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=128;
        const gl=canvas.getContext(version,{antialias:false});
        const identity=Array.from({length:16},(_,i)=>+(i%5===0));
        const view=identity.slice();
        view[5]=view[10]=0;view[9]=1/12;
        const rows=[-.5,.5].map(rawLon=>({rawLon,rawLat:0,alt:6,r:255,g:0,b:0,sourceCluster:0}));
        const deps={toEnu:(x,y,z)=>[x,y,z],readPixelRatio:()=>1,warn:console.warn};
        const viewer={resize(){},addCustomRenderer(r){this.current=r;r.onAdd(this,{lng:0,lat:0,alt:0},gl)}};
        const cloud=new api.PointCloudViewerRenderer({...deps,readDisplay:()=>({size:3}),readOpaquePass:()=>1,groundHeightMeters:1.5,
          readAppearance:()=>({colorMode:'rgb',baseAltitude:0,nudgeZ:0,groundMode:false})});
        cloud.attach(viewer,rows);
        const dots=viewer.current, label={style:{}};
        const measure=new api.MeasurementViewerRenderer({...deps,readPoints:()=>rows,readLabel:()=>label,
          readCanvas:()=>({clientWidth:128,clientHeight:128}),readPhotoShift:()=>cloud.photoVerticalShift});
        measure.sync(viewer);
        const pixel=(x,y)=>{
          const rgba=new Uint8Array(4);
          gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
          return rgba;
        };
        function check(y){
          gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
          dots.render(gl,view,identity);
          if (!pixel(32,y)[0] || !pixel(96,y)[0]) throw Error(version+' cloud position');
          viewer.current.render(gl,view,identity);
          if (!pixel(32,y)[1] || !pixel(96,y)[2] || !(pixel(64,y)[0] || pixel(64,y-1)[0]) ||
              label.style.top!==(128-y)+'px' || pixel(32,128-y)[1] || gl.getError())
            throw Error(version+' measurement alignment '+label.style.top);
        }
        check(96);
        if (!cloud.setPhotoOffset({source:0,shift:-12})) throw Error('Alignment unavailable');
        check(32);
        cloud.setPhotoOffset(undefined);
        check(96);
        viewer.current.onRemove(viewer,gl);
        // Exercise the real HTML label over short and long projected lines.
        const box=document.createElement('div');
        box.style.cssText='position:fixed;left:0;top:0;width:400px;height:300px';
        const tag=document.createElement('div');
        tag.style.cssText='position:absolute;transform:translate(-50%,-50%);font:bold 11px Arial;border:1px solid;pointer-events:none';
        tag.innerText='4.66m\nSlope: 1.1%';
        box.appendChild(tag);
        document.body.appendChild(box);
        const overlay=new api.MeasurementViewerRenderer({...deps,readPoints:()=>rows,readLabel:()=>tag,readCanvas:()=>box});
        overlay.sync(viewer);
        for (const [span,y,font,leader] of [[20,150,11,true],[52,8,11,true],[100,292,12,false],[200,150,13,false]]){
          const matrix=identity.slice();
          matrix[0]=span/200;matrix[10]=0;matrix[13]=1-y/150;
          viewer.current.render(gl,matrix,identity);
          const rect=tag.getBoundingClientRect();
          if (!rect.width || rect.left<5 || rect.right>395 || rect.top<5 || rect.bottom>295 ||
              tag.style.fontSize!==font+'px' || !tag.querySelector('span') ||
              (tag.querySelector('span').style.display==='block')!==leader)
            throw Error('Adaptive label layout '+span);
          for (const x of [200-span/2,200+span/2]) {
            if (x>=rect.left-8 && x<=rect.right+8 && y>=rect.top-8 && y<=rect.bottom+8)
              throw Error('Endpoint hidden by label');
          }
          tag.innerText='4.66m\nSlope: 1.1%';
        }
        viewer.current.onRemove(viewer,gl);
        box.remove();
        dots.onRemove(viewer,gl);
      }
      return {measurementAlignmentChecks:6,measurementLayoutChecks:8};
    },[photoCode,measurementCode]));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
