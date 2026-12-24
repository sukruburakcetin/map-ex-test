// Exercise the production WebGL2 shader, depth and picking with a synthetic
// RenderNode target. The software driver checks correctness only, never FPS.
const ts = require(process.env.MAPILLARY_TYPESCRIPT || 'typescript'),
  fs = require('node:fs'),
  { chromium } = require(process.env.MAPILLARY_PLAYWRIGHT || 'playwright');
const code = ts.transpileModule(
  fs.readFileSync(__dirname + '/../src/features/point-cloud/CloudGpuTrial.ts', 'utf8'),
  { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } },
).outputText;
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
    page.on('console', (m) => {
      if (m.type() === 'error') console.error(m.text());
    });
    console.log(
      await page.evaluate(async (code) => {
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
          else uploads++;
          upload(...args);
        };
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
        const trial = api.startTrial(
          node,
          view,
          data,
          3,
          () => ready++,
          () => (fail = true),
        );
        const cloud = {lon:180,lat:0,east:111.32,north:-111.32,result:{
          points:points.map((_,i)=>({lon:i===5 ? -179.99 : 179.90+i/100,lat:i})),
        }};
        const bounds = (first,last) => {
          const b=trial.frameBounds(cloud);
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
          if (subset.length !== count || (index >= 0 && subset[index] !== points[3]))
            throw Error('Wrong photo identity');
          const selected = trial.pick(70, 50, 3);
          frame();
          if (lit() !== pixels || (await selected) !== index)
            throw Error('Clip or pick mismatch ' + mode + ' ' + lit());
          picks++;
          const expected = count <= 3 ? count : points.length;
          if (trial.clipStats().submittedPoints !== expected) throw Error('Wrong submission size');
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
        if (stats.uploads !== uploads || stats.clipChanges !== 5 || stats.previews !== 2 || indices !== 6 || stats.indexUploads !== indices)
          throw Error('Buffer counters');
        trial.destroy();
        if (fail || ready !== 1 || uploads !== 4) throw Error('Unexpected reload');
        return { checks, picks, uploads, indices, ready, renderer: gl.getParameter(gl.RENDERER) };
      }, code),
    );
    console.log(await page.evaluate((source) => {
      const api = {};
      new Function('exports', source)(api);
      const sizes = [];
      for (const version of ['webgl', 'webgl2']) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 33;
        const gl = canvas.getContext(version, { antialias: false });
        let transfers=0;
        const upload=gl.bufferData.bind(gl);
        gl.bufferData=(...args)=>{transfers++;upload(...args)};
        const view = {addCustomRenderer(r) { this.renderer = r; }};
        const appearance = {colorMode:'rgb', baseAltitude:0, nudgeZ:0, groundMode:false};
        const owner = new api.PointCloudViewerRenderer({
          toEnu: x => [x,0,0], readAppearance:()=>appearance, groundHeightMeters:1.5,
          readPixelRatio:()=>3, readOpaquePass:()=>1, warn:console.warn,
        });
        const rows = [{rawLon:0,alt:2,r:18,g:52,b:86},{rawLon:0.5,alt:0,r:7,g:8,b:9}];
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
        renderer.updatePoints(rows.slice(0,1));
        verify(4,[18,52,86,242]);
        if (gl.isBuffer(elevationBuffer)) throw Error('Stale elevation after crop');
        const lastRGB=renderer._colorBuffer;
        appearance.colorMode='elevation';
        owner.updateColors(true);
        verify(4,[0,255,51,242]);
        const lastElevation=renderer._colorBuffer;
        renderer.onRemove(view,gl);
        if (gl.isBuffer(lastRGB) || gl.isBuffer(lastElevation)) throw Error('Palette cleanup');
      }
      return {photoBufferBytes:sizes};
    }, photoCode));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
