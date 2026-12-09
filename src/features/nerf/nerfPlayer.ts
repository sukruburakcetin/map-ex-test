import { applyWidgetThemeVariables, type WidgetTheme } from '../../styles/appearance';
import type { NerfCatalogSite } from './nerfCatalog';
import type { NerfNearbyImage } from './nerfNearby';
import { isNerfMediaExpired } from './nerfSite';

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
  vec3 ray = normalize(vec3(screenPoint * vec2(aspect, 1.0) * 0.73, 1.0));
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
  playback?: NerfCatalogSite['playback'];
  thumbnail?: string;
  url?: string;
  loadRelated?: (signal: AbortSignal) => Promise<NerfNearbyImage[]>;
  loadNearby?: (signal: AbortSignal) => Promise<NerfNearbyImage[]>;
  onNearbyImage?: (image: NerfNearbyImage) => void;
}

export function openNerfPlayer(site: NerfPlayerOptions, text: (message: string) => string, onClose: () => void, theme: WidgetTheme) {
  const flat = site.playback === 'flat';
  const initialLabel = text(flat ? 'Play tour' : 'Explore 360° tour');
  const dialog = document.createElement('dialog');
  dialog.className = 'mly-nerf-dialog';
  const setTheme = (next: WidgetTheme) => applyWidgetThemeVariables(dialog, next);
  setTheme(theme);
  const header = document.createElement('header');
  header.className = 'mly-nerf-header';
  const title = document.createElement('h2');
  title.textContent = site.title;
  dialog.setAttribute('aria-label', site.title);
  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'mly-nerf-close';
  const closeIcon = document.createElement('span');
  closeIcon.className = 'mly-nerf-close-icon';
  closeIcon.setAttribute('aria-hidden', 'true');
  closeButton.append(closeIcon);
  closeButton.setAttribute('aria-label', text('Close'));
  closeButton.title = text('Close');

  const surface = document.createElement('div');
  surface.className = 'mly-nerf-surface';
  if (flat) surface.setAttribute('data-fit', 'fill');
  if (site.thumbnail && !isNerfMediaExpired(site.thumbnail)) {
    const poster = document.createElement('img');
    poster.alt = '';
    poster.referrerPolicy = 'no-referrer';
    poster.onerror = () => poster.remove();
    poster.src = site.thumbnail;
    poster.className = 'mly-nerf-poster';
    surface.append(poster);
  }
  const canvas = document.createElement('canvas');
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', text('360° video. Drag or use the arrow keys to look around.'));
  canvas.style.visibility = 'hidden';
  if (!flat) surface.append(canvas);

  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'mly-nerf-play';
  play.textContent = initialLabel;
  const fullscreen = document.createElement('button');
  fullscreen.type = 'button';
  fullscreen.className = 'mly-nerf-fullscreen';
  const fullscreenIcon = document.createElement('span');
  fullscreenIcon.className = 'mly-nerf-fullscreen-icon';
  fullscreenIcon.setAttribute('aria-hidden', 'true');
  for (let corner = 0; corner < 4; corner++) fullscreenIcon.append(document.createElement('i'));
  fullscreen.append(fullscreenIcon);
  fullscreen.setAttribute('aria-pressed', 'false');
  fullscreen.setAttribute('aria-label', text('Full screen'));
  fullscreen.title = text('Full screen');

  const external = document.createElement('a');
  if (site.url) external.href = site.url;
  external.textContent = `${text('Open on Mapillary')} ↗`;
  external.target = '_blank';
  external.rel = 'noopener noreferrer';
  const headerActions = document.createElement('div');
  if (site.url) headerActions.append(external);
  headerActions.append(closeButton);
  header.append(title, headerActions);

  const status = document.createElement('span');
  status.className = 'mly-nerf-status';
  status.setAttribute('role', 'status');
  surface.append(play, fullscreen, status);
  if (flat) {
    const fit = document.createElement('button');
    fit.type = 'button';
    fit.className = 'mly-nerf-fit';
    const showFitAction = (fitted: boolean) => {
      fit.textContent = text(fitted ? 'Fill' : 'Fit');
      const label = text(fitted ? 'Fill the player' : 'Fit the whole frame');
      fit.setAttribute('aria-label', label);
      fit.title = label;
    };
    fit.onclick = () => {
      const fitted = surface.getAttribute('data-fit') !== 'fit';
      surface.setAttribute('data-fit', fitted ? 'fit' : 'fill');
      showFitAction(fitted);
    };
    showFitAction(false);
    surface.append(fit);
  }
  const player = document.createElement('div');
  player.className = 'mly-nerf-player';
  player.append(surface);
  const styles = document.createElement('style');
  styles.textContent = `
    .mly-nerf-dialog {
      inline-size:min(960px, calc(100vw - 24px)); max-block-size:calc(100dvh - 24px);
      box-sizing:border-box; overflow:auto; overscroll-behavior:contain; scrollbar-width:thin;
      border:1px solid var(--mly-theme-border,#334c40); border-radius:18px; padding:clamp(8px, 1.25vw, 14px);
      background:var(--mly-theme-panel,#101b16); color:var(--mly-theme-text,#eff7f2);
      color-scheme:var(--mly-theme-color-scheme,dark); box-shadow:0 24px 80px #0009;
    }
    .mly-nerf-dialog::backdrop { background:#000a; backdrop-filter:blur(3px); }
    .mly-nerf-header { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-block-end:10px; }
    .mly-nerf-header h2 { margin:0; font-size:clamp(.94rem, 2vw, 1.1rem); line-height:1.2; letter-spacing:-.015em; overflow-wrap:anywhere; }
    .mly-nerf-header > div { display:flex; flex-shrink:0; align-items:center; gap:clamp(6px, 1.5vw, 16px); }
    .mly-nerf-header a { color:var(--mly-theme-accent,#a6dfc1); font-size:.82em; text-underline-offset:3px; }
    .mly-nerf-dialog button { color:inherit; font:inherit; cursor:pointer; }
    .mly-nerf-dialog :focus-visible { outline:2px solid var(--mly-theme-accent,#92edb9); outline-offset:3px; }
    .mly-nerf-dialog .mly-nerf-close {
      display:grid; place-items:center; inline-size:28px; block-size:28px; padding:0;
      border:1px solid var(--mly-theme-border,#5d8871); border-radius:8px; background:var(--mly-theme-control,#18382b);
    }
    .mly-nerf-dialog .mly-nerf-close:hover { background:var(--mly-theme-hover,#24533d); border-color:var(--mly-theme-accent,#92edb9); }
    .mly-nerf-close-icon { position:relative; inline-size:14px; block-size:14px; }
    .mly-nerf-close-icon::before,.mly-nerf-close-icon::after {
      content:''; position:absolute; inset-block-start:50%; inset-inline:0; block-size:1.5px;
      border-radius:2px; background:currentColor; transform:translateY(-50%) rotate(45deg);
    }
    .mly-nerf-close-icon::after { transform:translateY(-50%) rotate(-45deg);
    }
    .mly-nerf-surface {
      position:relative; aspect-ratio:16/9; max-block-size:60dvh; overflow:hidden; isolation:isolate;
      background:#090b0c; border-radius:12px;
    }
    .mly-nerf-surface canvas,.mly-nerf-poster { position:absolute; inset:0; width:100%; height:100%; }
    .mly-nerf-surface canvas { touch-action:none; cursor:grab; }
    .mly-nerf-surface canvas:active { cursor:grabbing; }
    .mly-nerf-poster, .mly-nerf-standard-video { object-fit:cover; }
    .mly-nerf-surface[data-fit="fit"] .mly-nerf-poster,
    .mly-nerf-surface[data-fit="fit"] .mly-nerf-standard-video { object-fit:contain; }
    .mly-nerf-surface:not([data-started])::after {
      content:''; position:absolute; inset:0; background:linear-gradient(transparent,#0005); pointer-events:none;
    }
    .mly-nerf-dialog .mly-nerf-play,.mly-nerf-dialog .mly-nerf-fullscreen,.mly-nerf-dialog .mly-nerf-fit {
      position:absolute; z-index:2; min-block-size:36px; border:1px solid var(--mly-theme-border,#5d8871); border-radius:18px;
      padding:4px 11px; background:var(--mly-theme-control,#18382b); backdrop-filter:blur(8px); font-size:.84em; font-weight:600;
    }
    .mly-nerf-dialog .mly-nerf-play { inset-inline-start:50%; inset-block-start:50%; transform:translate(-50%,-50%); white-space:nowrap; }
    .mly-nerf-dialog .mly-nerf-play:dir(rtl) { transform:translate(50%,-50%); }
    .mly-nerf-dialog .mly-nerf-play::before { content:'▶'; margin-inline-end:5px; font-size:.8em; }
    .mly-nerf-dialog .mly-nerf-play[data-playing]::before { content:'Ⅱ'; }
    .mly-nerf-dialog .mly-nerf-play[hidden] { display:none; }
    .mly-nerf-dialog .mly-nerf-play:disabled { cursor:default; opacity:.6; }
    .mly-nerf-dialog [data-started] .mly-nerf-play { inset-block:auto 8px; inset-inline-start:8px; transform:none; }
    .mly-nerf-dialog .mly-nerf-fullscreen {
      inset-inline-end:8px; inset-block-end:8px; inline-size:34px; min-block-size:34px;
      padding:0; display:grid; place-items:center; box-sizing:border-box; block-size:34px;
      background:color-mix(in srgb,var(--mly-theme-control,#18382b) 86%,transparent);
      box-shadow:0 1px 4px #0005;
    }
    .mly-nerf-dialog .mly-nerf-fullscreen:hover,.mly-nerf-dialog .mly-nerf-fullscreen:focus-visible {
      background:var(--mly-theme-hover,#24533d); border-color:var(--mly-theme-accent,#92edb9);
    }
    .mly-nerf-dialog .mly-nerf-fit { inset-inline-end:48px; inset-block-end:8px; min-block-size:34px; }
    .mly-nerf-fullscreen-icon {
      display:grid; grid-template-columns:repeat(2,1fr); grid-template-rows:repeat(2,1fr);
      inline-size:14px; block-size:14px; gap:4px; direction:ltr;
    }
    .mly-nerf-fullscreen-icon i { display:block; border:0 solid currentColor; }
    .mly-nerf-fullscreen-icon i:nth-child(1) { border-width:1.5px 0 0 1.5px; border-top-left-radius:2px; }
    .mly-nerf-fullscreen-icon i:nth-child(2) { border-width:1.5px 1.5px 0 0; border-top-right-radius:2px; }
    .mly-nerf-fullscreen-icon i:nth-child(3) { border-width:0 0 1.5px 1.5px; border-bottom-left-radius:2px; }
    .mly-nerf-fullscreen-icon i:nth-child(4) { border-width:0 1.5px 1.5px 0; border-bottom-right-radius:2px; }
    .mly-nerf-fullscreen[aria-pressed="true"] .mly-nerf-fullscreen-icon i { transform:rotate(180deg); }
    .mly-nerf-surface button:focus-visible { outline-offset:-3px; }
    .mly-nerf-status:not(:empty) {
      position:absolute; z-index:2; inset-inline:12px; inset-block-start:12px; width:fit-content;
      border-radius:8px; padding:6px 10px; background:var(--mly-theme-control,#18382b); font-size:.85em;
      border:1px solid var(--mly-theme-border,#5d8871);
    }
    .mly-nerf-image-groups {
      display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:clamp(8px,2vw,18px);
      margin-block-start:12px; padding-block-start:10px; border-block-start:1px solid var(--mly-theme-border,#334c40);
    }
    .mly-nerf-nearby { min-inline-size:0; }
    .mly-nerf-nearby:only-child { grid-column:1 / -1; }
    .mly-nerf-nearby h3 { margin:0 0 6px; font-size:.88em; font-weight:650; }
    .mly-nerf-nearby [role=status]:not(:empty) { color:var(--mly-theme-muted,#b4cbbd); font-size:.85em; }
    .mly-nerf-nearby-list { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); inline-size:min(100%, 650px); gap:6px; }
    .mly-nerf-dialog .mly-nerf-nearby-card {
      position:relative; display:block; min-inline-size:0; aspect-ratio:2/1; overflow:hidden; padding:0; text-align:start;
      border:1px solid var(--mly-theme-border,#354e42); border-radius:7px; background:var(--mly-theme-control,#1a2b22);
    }
    .mly-nerf-nearby-card:hover { border-color:var(--mly-theme-accent,#92edb9); }
    .mly-nerf-nearby-card img { display:block; inline-size:100%; block-size:100%; object-fit:cover; }
    .mly-nerf-nearby-card span {
      position:absolute; inset-inline:0; inset-block-end:0; padding:9px 6px 4px;
      background:linear-gradient(transparent,#000e); color:#fff; font-size:.74em;
      white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
    }
    .mly-nerf-player:fullscreen { display:flex; background:#090b0c; }
    .mly-nerf-player:fullscreen .mly-nerf-surface { flex:1; max-block-size:none; aspect-ratio:auto; border-radius:0; }
    .mly-nerf-dialog[data-expanded] {
      inline-size:100vw; block-size:100dvh; max-inline-size:none; max-block-size:none;
      padding:10px; border-radius:0;
    }
    .mly-nerf-dialog[data-expanded] .mly-nerf-player { display:flex; block-size:calc(100% - 38px); }
    .mly-nerf-dialog[data-expanded] .mly-nerf-surface { flex:1; max-block-size:none; aspect-ratio:auto; }
    .mly-nerf-dialog[data-expanded] .mly-nerf-image-groups { display:none; }
    @media (max-width:480px) {
      .mly-nerf-nearby-list { display:flex; overflow-x:auto; padding:4px; scroll-snap-type:x proximity; }
      .mly-nerf-dialog .mly-nerf-nearby-card { flex:0 0 clamp(88px, 58%, 150px); scroll-snap-align:start; }
      .mly-nerf-header > div { flex-shrink:1; }
    }
  `;
  dialog.append(styles, header, player);
  const imageryRequest = new AbortController();
  const imageGroups = document.createElement('div');
  imageGroups.className = 'mly-nerf-image-groups';
  if (site.onNearbyImage && (site.loadRelated || site.loadNearby)) dialog.append(imageGroups);

  const video = document.createElement('video');
  if (!flat) video.crossOrigin = 'anonymous';
  video.playsInline = true;
  video.muted = true;
  video.preload = 'none';
  if (flat) {
    video.className = 'mly-nerf-standard-video';
    video.setAttribute('aria-label', site.title);
    video.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;visibility:hidden;background:#07100d';
    surface.append(video);
  }
  let closed = false;
  let failed = false;
  let loading = false;
  let attempt = 0;
  let recoveryTimer: ReturnType<typeof setTimeout> | undefined;
  let renderer: ReturnType<typeof createRenderer> | undefined;
  let frame = 0;
  let yaw = 0;
  let pitch = 0;
  let pointer: { id: number; x: number; y: number } | null = null;
  const redraw = new ResizeObserver(() => render());

  function close() {
    if (closed) return;
    closed = true;
    imageryRequest.abort();
    clearTimeout(recoveryTimer);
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
  function fail(expired = false) {
    if (closed || failed) return;
    failed = true;
    loading = false;
    attempt++;
    clearRecoveryTimer();
    cancelAnimationFrame(frame);
    video.pause();
    video.removeAttribute('src');
    video.load();
    renderer?.dispose();
    renderer = undefined;
    canvas.style.visibility = 'hidden';
    video.style.visibility = 'hidden';
    surface.removeAttribute('data-started');
    play.removeAttribute('data-playing');
    play.hidden = expired;
    play.disabled = false;
    play.textContent = text('Retry tour');
    status.textContent = expired
      ? text(site.url ? 'This tour link has expired. Open it on Mapillary.' : 'This tour link has expired.')
      : text(site.url ? 'The tour could not play here. Retry or open it on Mapillary.' : 'The tour could not play here. Try again.');
  }
  function startRecoveryTimer() {
    if (recoveryTimer !== undefined) return;
    recoveryTimer = setTimeout(() => {
      recoveryTimer = undefined;
      fail(isNerfMediaExpired(site.video));
    }, 25000);
  }
  function clearRecoveryTimer() {
    clearTimeout(recoveryTimer);
    recoveryTimer = undefined;
  }
  function render() {
    if (closed || failed || !renderer) return;
    try {
      if (renderer.draw(yaw, pitch)) {
        canvas.style.visibility = 'visible';
      }
    } catch { fail(); }
  }
  function animate() {
    render();
    if (!closed && !failed && !video.paused) frame = requestAnimationFrame(animate);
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
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    fail();
  });
  video.onerror = () => fail(isNerfMediaExpired(site.video));
  const waiting = () => {
    if (!closed && !failed && !video.paused && !video.ended) {
      status.textContent = text('Buffering video…');
      startRecoveryTimer();
    }
  };
  video.onwaiting = waiting;
  video.onstalled = () => { if (video.readyState < 3) waiting(); };
  video.onplaying = () => {
    if (closed || failed) return;
    loading = false;
    play.disabled = false;
    clearRecoveryTimer();
    status.textContent = '';
    if (flat) video.style.visibility = 'visible';
    surface.setAttribute('data-started', '');
    play.setAttribute('data-playing', '');
    play.textContent = text('Pause');
    cancelAnimationFrame(frame);
    if (!flat) animate();
  };
  video.onpause = video.onended = () => {
    if (closed || failed || loading || !video.paused && !video.ended) return;
    clearRecoveryTimer();
    cancelAnimationFrame(frame);
    status.textContent = '';
    play.removeAttribute('data-playing');
    play.textContent = video.ended ? text('Replay tour') : text('Resume tour');
  };
  play.onclick = () => {
    if (closed || loading) return;
    if (!video.paused) { video.pause(); return; }
    failed = false;
    if (isNerfMediaExpired(site.video)) { fail(true); return; }
    const currentAttempt = ++attempt;
    try {
      if (!flat) renderer ??= createRenderer(canvas, video);
      if (!video.hasAttribute('src')) video.src = site.video;
      loading = true;
      play.disabled = true;
      status.textContent = text(flat ? 'Loading video…' : 'Loading 360° video…');
      startRecoveryTimer();
      void video.play().catch(() => {
        if (currentAttempt === attempt) fail(isNerfMediaExpired(site.video));
      });
    } catch { fail(isNerfMediaExpired(site.video)); }
  };
  if (isNerfMediaExpired(site.video)) fail(true);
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
  function addImageStrip(load: NerfPlayerOptions['loadNearby'], heading: string, loading: string,
    empty: string, failure: string, openLabel: string) {
    if (!load || !site.onNearbyImage) return;
    const section = document.createElement('section');
    section.className = 'mly-nerf-nearby';
    const title = document.createElement('h3');
    title.textContent = text(heading);
    const status = document.createElement('div');
    status.setAttribute('role', 'status');
    const list = document.createElement('div');
    list.className = 'mly-nerf-nearby-list';
    section.append(title, status, list);
    imageGroups.append(section);
    status.textContent = text(loading);
    void load(imageryRequest.signal).then(images => {
      if (closed) return;
      status.textContent = images.length ? '' : text(empty);
      for (const image of images) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'mly-nerf-nearby-card';
        button.setAttribute('aria-label', [text(openLabel), image.contributor].filter(Boolean).join(' · '));
        const thumbnail = document.createElement('img');
        thumbnail.alt = '';
        thumbnail.src = image.thumbnail;
        thumbnail.loading = 'lazy';
        thumbnail.referrerPolicy = 'no-referrer';
        thumbnail.onerror = () => thumbnail.remove();
        const label = document.createElement('span');
        label.textContent = image.contributor || text(openLabel);
        if (image.contributor) button.title = image.contributor;
        button.append(thumbnail, label);
        button.onclick = () => {
          if (closed) return;
          close();
          site.onNearbyImage?.(image);
        };
        list.append(button);
      }
    }, () => {
      if (!closed) status.textContent = text(failure);
    });
  }
  addImageStrip(site.loadRelated, 'Related Mapillary images', 'Loading related imagery…',
    'No related imagery available.', 'Related imagery could not load.', 'Open related image');
  addImageStrip(site.loadNearby, 'Mapillary images nearby', 'Loading nearby imagery…',
    'No nearby imagery found.', 'Nearby imagery could not load.', 'Open nearby image');
  return { close, setTheme };
}
