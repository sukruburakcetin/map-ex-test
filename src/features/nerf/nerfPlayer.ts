import type { NerfNearbyImage } from './nerfNearby';

const vertexSource = `
attribute vec2 position;
varying vec2 screenPoint;
void main() {
  screenPoint = position;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const fragmentSource = `
precision mediump float;
uniform sampler2D frame;
uniform vec2 angles;
uniform float aspect;
varying vec2 screenPoint;
void main() {
  vec3 ray = normalize(vec3(screenPoint * vec2(aspect, 1.0) * 0.65, 1.0));
  float p = angles.y, h = angles.x;
  ray = vec3(ray.x, cos(p)*ray.y + sin(p)*ray.z, cos(p)*ray.z - sin(p)*ray.y);
  float longitude = atan(ray.x, ray.z) + h;
  vec2 uv = vec2(fract(0.5 + longitude / 6.2831853), 0.5 - asin(clamp(ray.y, -1.0, 1.0)) / 3.1415927);
  gl_FragColor = texture2D(frame, uv);
}`;

function createRenderer(canvas: HTMLCanvasElement, video: HTMLVideoElement) {
  const gl = canvas.getContext('webgl', { alpha: false });
  if (!gl) throw new Error('WebGL is unavailable');
  try {
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) throw new Error('Could not initialize 360° shader');
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error('Could not compile 360° shader');
      return shader;
    };
    const program = gl.createProgram();
    const buffer = gl.createBuffer();
    const texture = gl.createTexture();
    if (!program || !buffer || !texture) throw new Error('Could not initialize 360° playback');
    const vertex = compile(gl.VERTEX_SHADER, vertexSource);
    const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Could not link 360° shader');
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const angles = gl.getUniformLocation(program, 'angles');
    const aspect = gl.getUniformLocation(program, 'aspect');
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    let previousTime = -1;
    function draw(yaw: number, pitch: number) {
      if (video.readyState < video.HAVE_CURRENT_DATA) return false;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      if (width !== canvas.width) canvas.width = width;
      if (height !== canvas.height) canvas.height = height;
      if (previousTime !== video.currentTime) {
        gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGB, gl!.RGB, gl!.UNSIGNED_BYTE, video);
        if (gl!.getError() !== gl!.NO_ERROR) throw new Error('Could not read the 360° video frame');
        previousTime = video.currentTime;
      }
      gl!.viewport(0, 0, width, height);
      gl!.uniform2f(angles, yaw, pitch);
      gl!.uniform1f(aspect, width / height);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
      return true;
    }
    return { draw, dispose: () => {
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } };
  } catch (error) {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    throw error;
  }
}

interface NerfPlayerOptions {
  title: string;
  video: string;
  thumbnail?: string;
  url: string;
  loadNearby?: (signal: AbortSignal) => Promise<NerfNearbyImage[]>;
  onNearbyImage?: (image: NerfNearbyImage) => void;
}

export function openNerfPlayer(site: NerfPlayerOptions, text: (message: string) => string, onClose: () => void): () => void {
  const dialog = document.createElement('dialog');
  dialog.className = 'mly-nerf-dialog';
  const header = document.createElement('header');
  header.className = 'mly-nerf-header';
  const title = document.createElement('h2');
  title.textContent = site.title;
  dialog.setAttribute('aria-label', site.title);
  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'mly-nerf-close';
  closeButton.textContent = '×';
  closeButton.setAttribute('aria-label', text('Close'));
  closeButton.title = text('Close');

  const surface = document.createElement('div');
  surface.className = 'mly-nerf-surface';
  if (site.thumbnail) {
    const poster = document.createElement('img');
    poster.alt = '';
    poster.referrerPolicy = 'no-referrer';
    poster.src = site.thumbnail;
    poster.className = 'mly-nerf-poster';
    surface.append(poster);
  }
  const canvas = document.createElement('canvas');
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', text('360° video. Drag or use the arrow keys to look around.'));
  canvas.style.visibility = 'hidden';
  surface.append(canvas);

  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'mly-nerf-play';
  play.textContent = text('Play 360° video');
  const fullscreen = document.createElement('button');
  fullscreen.type = 'button';
  fullscreen.className = 'mly-nerf-fullscreen';
  fullscreen.textContent = '⛶';
  fullscreen.setAttribute('aria-pressed', 'false');
  fullscreen.setAttribute('aria-label', text('Full screen'));
  fullscreen.title = text('Full screen');

  const external = document.createElement('a');
  external.href = site.url;
  external.textContent = `${text('Open on Mapillary')} ↗`;
  external.target = '_blank';
  external.rel = 'noopener noreferrer';
  const headerActions = document.createElement('div');
  headerActions.append(external, closeButton);
  header.append(title, headerActions);

  const status = document.createElement('span');
  status.className = 'mly-nerf-status';
  status.setAttribute('role', 'status');
  surface.append(play, fullscreen, status);
  const player = document.createElement('div');
  player.className = 'mly-nerf-player';
  player.append(surface);
  const styles = document.createElement('style');
  styles.textContent = `
    .mly-nerf-dialog {
      inline-size:min(960px, calc(100vw - 24px)); max-block-size:calc(100dvh - 24px);
      box-sizing:border-box; overflow:auto; overscroll-behavior:contain; scrollbar-width:thin;
      border:1px solid #334c40; border-radius:18px; padding:clamp(12px, 2vw, 20px);
      background:#101b16; color:#eff7f2; box-shadow:0 18px 75px #0008;
    }
    .mly-nerf-dialog::backdrop { background:#030a07b8; }
    .mly-nerf-header { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-block-end:14px; }
    .mly-nerf-header h2 { margin:0; font-size:clamp(1rem, 2.5vw, 1.3rem); line-height:1.25; overflow-wrap:anywhere; }
    .mly-nerf-header > div { display:flex; flex-shrink:0; align-items:center; gap:clamp(6px, 1.5vw, 16px); }
    .mly-nerf-header a { color:#a6dfc1; font-size:.82em; text-underline-offset:3px; }
    .mly-nerf-dialog button { color:inherit; font:inherit; cursor:pointer; }
    .mly-nerf-dialog :focus-visible { outline:2px solid #92edb9; outline-offset:3px; }
    .mly-nerf-dialog .mly-nerf-close {
      display:grid; place-items:center; inline-size:32px; block-size:32px; padding:0;
      border:1px solid #455b50; border-radius:50%; background:#1a2b22; font-size:19px;
    }
    .mly-nerf-surface {
      position:relative; aspect-ratio:16/9; max-block-size:64dvh; overflow:hidden; isolation:isolate;
      background:#07100d; border-radius:12px;
    }
    .mly-nerf-surface canvas,.mly-nerf-poster { position:absolute; inset:0; width:100%; height:100%; }
    .mly-nerf-surface canvas { touch-action:none; cursor:grab; }
    .mly-nerf-surface canvas:active { cursor:grabbing; }
    .mly-nerf-poster { object-fit:cover; }
    .mly-nerf-surface:not([data-started])::after {
      content:''; position:absolute; inset:0; background:linear-gradient(transparent,#0005); pointer-events:none;
    }
    .mly-nerf-dialog .mly-nerf-play,.mly-nerf-dialog .mly-nerf-fullscreen {
      position:absolute; z-index:2; min-block-size:36px; border:1px solid #e7fff44d; border-radius:18px;
      padding:4px 11px; background:#10241ce8; font-size:.84em; font-weight:600;
    }
    .mly-nerf-dialog .mly-nerf-play { inset-inline-start:50%; inset-block-start:50%; transform:translate(-50%,-50%); white-space:nowrap; }
    .mly-nerf-dialog .mly-nerf-play:dir(rtl) { transform:translate(50%,-50%); }
    .mly-nerf-dialog .mly-nerf-play::before { content:'▶'; margin-inline-end:5px; font-size:.8em; }
    .mly-nerf-dialog .mly-nerf-play[data-playing]::before { content:'Ⅱ'; }
    .mly-nerf-dialog .mly-nerf-play:disabled { cursor:default; opacity:.6; }
    .mly-nerf-dialog [data-started] .mly-nerf-play { inset-block:auto 8px; inset-inline-start:8px; transform:none; }
    .mly-nerf-dialog .mly-nerf-fullscreen {
      inset-inline-end:8px; inset-block-end:8px; inline-size:34px; min-block-size:34px;
      padding:0; display:grid; place-items:center; font-size:17px; line-height:1;
      color:#fff; background:rgba(7,16,13,.23); border-color:#ffffff42;
      text-shadow:0 1px 3px #000, 0 0 3px #000; box-shadow:0 1px 4px #0005;
    }
    .mly-nerf-dialog .mly-nerf-fullscreen:hover,.mly-nerf-dialog .mly-nerf-fullscreen:focus-visible {
      background:rgba(7,16,13,.62); border-color:#ffffffa0;
    }
    .mly-nerf-status:not(:empty) {
      position:absolute; z-index:2; inset-inline:12px; inset-block-start:12px; width:fit-content;
      border-radius:8px; padding:6px 10px; background:#07100de8; font-size:.85em;
    }
    .mly-nerf-nearby { margin-block-start:12px; }
    .mly-nerf-nearby h3 { margin:0 0 6px; font-size:.88em; font-weight:650; }
    .mly-nerf-nearby [role=status]:not(:empty) { color:#b4cbbd; font-size:.85em; }
    .mly-nerf-nearby-list { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); inline-size:min(100%, 650px); gap:6px; }
    .mly-nerf-dialog .mly-nerf-nearby-card {
      position:relative; display:block; min-inline-size:0; aspect-ratio:2/1; overflow:hidden; padding:0; text-align:start;
      border:1px solid #354e42; border-radius:7px; background:#1a2b22;
    }
    .mly-nerf-nearby-card:hover { border-color:#92edb9; }
    .mly-nerf-nearby-card img { display:block; inline-size:100%; block-size:100%; object-fit:cover; }
    .mly-nerf-nearby-card span {
      position:absolute; inset-inline:0; inset-block-end:0; padding:9px 6px 4px;
      background:linear-gradient(transparent,#07100def); color:#fff; font-size:.74em;
      white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
    }
    .mly-nerf-player:fullscreen { display:flex; background:#07100d; }
    .mly-nerf-player:fullscreen .mly-nerf-surface { flex:1; max-block-size:none; aspect-ratio:auto; border-radius:0; }
    .mly-nerf-dialog[data-expanded] {
      inline-size:100vw; block-size:100dvh; max-inline-size:none; max-block-size:none;
      padding:10px; border-radius:0;
    }
    .mly-nerf-dialog[data-expanded] .mly-nerf-player { display:flex; block-size:calc(100% - 52px); }
    .mly-nerf-dialog[data-expanded] .mly-nerf-surface { flex:1; max-block-size:none; aspect-ratio:auto; }
    .mly-nerf-dialog[data-expanded] .mly-nerf-nearby { display:none; }
    @media (max-width:480px) {
      .mly-nerf-nearby-list { display:flex; overflow-x:auto; padding:4px; scroll-snap-type:x proximity; }
      .mly-nerf-dialog .mly-nerf-nearby-card { flex:0 0 44%; scroll-snap-align:start; }
      .mly-nerf-header > div { flex-shrink:1; }
    }
  `;
  dialog.append(styles, header, player);
  const nearby = document.createElement('section');
  nearby.className = 'mly-nerf-nearby';
  const nearbyHeading = document.createElement('h3');
  nearbyHeading.textContent = text('Mapillary images nearby');
  const nearbyStatus = document.createElement('div');
  nearbyStatus.setAttribute('role', 'status');
  const nearbyList = document.createElement('div');
  nearbyList.className = 'mly-nerf-nearby-list';
  nearby.append(nearbyHeading, nearbyStatus, nearbyList);
  const nearbyRequest = new AbortController();
  if (site.loadNearby && site.onNearbyImage) dialog.append(nearby);

  const video = document.createElement('video');
  video.crossOrigin = 'anonymous';
  video.playsInline = true;
  video.muted = true;
  video.preload = 'none';
  let closed = false;
  let failed = false;
  let renderer: ReturnType<typeof createRenderer> | undefined;
  let frame = 0;
  let yaw = 0;
  let pitch = 0;
  let pointer: { id: number; x: number; y: number } | null = null;
  const redraw = new ResizeObserver(() => render());

  function close() {
    if (closed) return;
    closed = true;
    nearbyRequest.abort();
    document.removeEventListener('fullscreenchange', updateFullscreen);
    if (document.fullscreenElement === player) void document.exitFullscreen().catch(() => {});
    cancelAnimationFrame(frame);
    redraw.disconnect();
    video.pause();
    video.removeAttribute('src');
    video.load();
    renderer?.dispose();
    if (dialog.open) dialog.close();
    dialog.remove();
    onClose();
  }
  function fail() {
    if (closed || failed) return;
    failed = true;
    video.pause();
    play.disabled = true;
    status.textContent = text('The 360° video could not play here. Open it on Mapillary.');
  }
  function render() {
    if (closed || failed || !renderer) return;
    try {
      if (renderer.draw(yaw, pitch)) {
        canvas.style.visibility = 'visible';
        status.textContent = '';
      }
    } catch { fail(); }
  }
  function animate() {
    render();
    if (!closed && !video.paused) frame = requestAnimationFrame(animate);
  }
  function look(horizontal: number, vertical: number) {
    yaw = (yaw + horizontal) % (2 * Math.PI);
    pitch = Math.min(1.52, Math.max(-1.52, pitch + vertical));
    render();
  }
  canvas.onpointerdown = event => {
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  };
  canvas.onpointermove = event => {
    if (event.pointerId !== pointer?.id) return;
    look((pointer.x - event.clientX) * 0.004, (event.clientY - pointer.y) * 0.004);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  };
  canvas.onlostpointercapture = () => { pointer = null; };
  canvas.onkeydown = event => {
    const delta = { ArrowLeft: [-0.08, 0], ArrowRight: [0.08, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[event.key];
    if (!delta) return;
    event.preventDefault();
    look(delta[0], delta[1]);
  };
  canvas.addEventListener('webglcontextlost', fail);
  video.onerror = fail;
  video.onplaying = () => {
    if (closed) return;
    surface.setAttribute('data-started', '');
    play.setAttribute('data-playing', '');
    play.textContent = text('Pause');
    cancelAnimationFrame(frame);
    animate();
  };
  video.onpause = video.onended = () => {
    cancelAnimationFrame(frame);
    play.removeAttribute('data-playing');
    play.textContent = text(video.ended ? 'Replay 360° video' : 'Play 360° video');
  };
  play.onclick = () => {
    if (!video.paused) { video.pause(); return; }
    try {
      renderer ??= createRenderer(canvas, video);
      if (!video.hasAttribute('src')) video.src = site.video;
      status.textContent = text('Loading 360° video…');
      void video.play().catch(fail);
    } catch { fail(); }
  };
  function updateFullscreen() {
    const expanded = document.fullscreenElement === player || dialog.hasAttribute('data-expanded');
    const label = text(expanded ? 'Exit full screen' : 'Full screen');
    fullscreen.title = label;
    fullscreen.setAttribute('aria-label', label);
    fullscreen.setAttribute('aria-pressed', String(expanded));
    render();
  }
  function expandInApp() {
    if (!closed) {
      dialog.setAttribute('data-expanded', '');
      updateFullscreen();
    }
  }

  fullscreen.onclick = () => {
    if (document.fullscreenElement === player) {
      void document.exitFullscreen().catch(() => {});
    } else if (dialog.hasAttribute('data-expanded')) {
      dialog.removeAttribute('data-expanded');
      updateFullscreen();
    } else if (player.requestFullscreen) {
      void player.requestFullscreen().then(() => {
        if (closed && document.fullscreenElement === player) void document.exitFullscreen().catch(() => {});
      }, expandInApp);
    } else {
      expandInApp();
    }
  };
  dialog.addEventListener('cancel', event => {
    if (dialog.hasAttribute('data-expanded')) {
      event.preventDefault();
      dialog.removeAttribute('data-expanded');
      updateFullscreen();
    }
  });
  closeButton.onclick = close;
  dialog.onclose = close;
  (document.fullscreenElement || document.body).append(dialog);
  try {
    dialog.showModal();
    redraw.observe(surface);
    document.addEventListener('fullscreenchange', updateFullscreen);
  } catch (error) {
    close();
    throw error;
  }
  if (site.loadNearby && site.onNearbyImage) {
    nearbyStatus.textContent = text('Loading nearby imagery…');
    void site.loadNearby(nearbyRequest.signal).then(images => {
      if (closed) return;
      nearbyStatus.textContent = images.length ? '' : text('No nearby imagery found.');
      for (const image of images) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'mly-nerf-nearby-card';
        button.setAttribute('aria-label', [text('Open nearby image'), image.contributor].filter(Boolean).join(' · '));
        const thumbnail = document.createElement('img');
        thumbnail.alt = '';
        thumbnail.src = image.thumbnail;
        thumbnail.loading = 'lazy';
        thumbnail.referrerPolicy = 'no-referrer';
        thumbnail.onerror = () => thumbnail.remove();
        const label = document.createElement('span');
        label.textContent = image.contributor || text('Open nearby image');
        if (image.contributor) button.title = image.contributor;
        button.append(thumbnail, label);
        button.onclick = () => {
          if (closed) return;
          close();
          site.onNearbyImage?.(image);
        };
        nearbyList.append(button);
      }
    }, () => {
      if (!closed) nearbyStatus.textContent = text('Nearby imagery could not load.');
    });
  }
  return close;
}
