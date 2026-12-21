/** Exercise real selection and fullscreen lifecycles with an already confirmed viewer frame. */
const fs = require('node:fs'), path = require('node:path'), test = require('node:test'), assert = require('node:assert/strict');
const ts = require(process.env.MAPILLARY_TYPESCRIPT || 'typescript');
const root = path.resolve(__dirname, '..');
const compile = source => ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } }).outputText;
const source = fs.readFileSync(process.env.PULSE_WIDGET_SOURCE || path.join(root, 'src/runtime/widget.tsx'), 'utf8');
const sf = ts.createSourceFile('widget.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const widget = sf.statements.find(node => ts.isClassDeclaration(node) && node.name.text === 'Widget');
const members = ['loadSequenceById', 'clearActiveSequenceGraphics', 'prepareDemandSequence', 'toggleFullscreen', 'bindMapillaryEvents','viewerImageTrackingHost'];
const member = name => widget.members.find(node => node.name?.getText(sf) === name).getText(sf);
const moduleFor = file => { const m = { exports: {} }; new Function('module', 'exports', compile(fs.readFileSync(file, 'utf8')))(m, m.exports); return m.exports; };
const { LiveSequenceFrames } = moduleFor(path.join(root, 'src/features/imagery/LiveSequenceFrames.ts'));
const immediateTimer = callback => { queueMicrotask(callback); return 1; };
const { transitionFullscreen } = (() => {
  const m = { exports: {} };
  const file = path.join(root, 'src/features/lifecycle/fullscreenTransition.ts');
  new Function('exports', 'setTimeout', compile(fs.readFileSync(file, 'utf8')))(m.exports, immediateTimer);
  return m.exports;
})();
const newViewerEvents = [];
class Viewer {
  constructor(options) { this.options = options; this.events = new Map(); this.center = null; newViewerEvents.push(this); }
  on(name, callback) { this.events.set(name, [...(this.events.get(name) || []), callback]); }
  off(name, callback) { this.events.set(name, this.events.get(name).filter(handler => handler !== callback)); }
  setCenter(center) { this.center = center; }
}
const Runtime = new Function('Viewer', 'readCachedSequenceCoordinates', 'debounceUtil', 'setTimeout', 'trackViewerImage', 'transitionFullscreen',
  compile('class Runtime {' + members.map(member).join('\n') + '}') + '; return Runtime;')(
  Viewer, async (cache, id) => cache[id] || null, callback => callback, immediateTimer, require('./helpers/viewerImageTrackingSource.cjs').trackViewerImage, transitionFullscreen);
const flush = () => new Promise(resolve => setImmediate(resolve));
function deferred() { let resolve; return { promise: new Promise(done => { resolve = done; }), resolve: value => resolve(value) }; }
function setup(type = '2d') {
  const w = require('./helpers/viewerEventsSource.cjs').install(require('./helpers/sequenceOpeningSource.cjs').install(new Runtime()),{setTimeout:immediateTimer}), events = [], moves = new Map(), graphics = [];
  // This harness extracts methods without running widget field initializers.
  w._reverseAddressEnrichment = { cancel() {}, clear() {} };
  w._nativeSequenceSelection = { select() {} };
  const view = { type, graphics: { forEach: callback => graphics.slice().forEach(callback), remove: graphic => { const index = graphics.indexOf(graphic); if (index >= 0) graphics.splice(index, 1); }, add: graphic => graphics.push(graphic) }, goTo: async () => {} };
  const oldImage = { id: 'old-image', lon: 29, lat: 41 };
  w.state = { sequenceImages: [oldImage], imageId: oldImage.id, sequenceId: 'old-sequence', selectedSequenceId: 'old-sequence',
    jimuMapView: { view }, isLoading: false, turboModeActive: true, availableSequences: [], isFullscreen: false };
  w.props = { config: {} }; w.accessToken = 'test'; w.sequenceCoordsCache = {}; w._selectionRequestId = 0;
  w._lastSuccessfulSelection = { sequenceImages: [oldImage], imageId: oldImage.id, sequenceId: 'old-sequence', selectedSequenceId: 'old-sequence' };
  w._liveSequenceFrames = new LiveSequenceFrames(async () => { throw Error('Unexpected Graph lookup'); });
  w._liveSequenceFrames.begin('old-sequence', [oldImage]);
  w._liveFrameDetails = { clear() {} }; w._nearbyDiscovery = { cancel() {} };
  w.clearGreenPulse = () => { events.push('clear-pulse'); if (w.currentGreenGraphic) w.currentGreenGraphic.removed = true; w.currentGreenGraphic = null; };
  w.clearConeGraphics = () => { events.push('clear-cone'); if (w.currentCone) view.graphics.remove(w.currentCone); w.currentCone = null; };
  w.drawPulsingPoint = (lon, lat, color, imageId = w.state.imageId) => {
    const marker = { attributes: { image_id: String(imageId) }, lon, lat, removed: false };
    events.push('pulse:' + imageId); w.currentGreenGraphic = marker; return marker;
  };
  w.drawCone = () => { w.clearConeGraphics(); const cone = { __isCone: true, geometry: { type: 'polygon' } }; w.currentCone = cone; graphics.push(cone); events.push('cone'); };
  w.clearActiveSequenceLayer = () => events.push('clear-route-layer');
  w.coneLengths = w.coneSpreads = [1]; w.zoomStepIndex = 0;
  w.ensureImageViewer = () => {}; w.checkForTimeTravel = () => {}; w.updateNativeSequenceSelection = () => {};
  w.refreshSequenceMarkerWindow = w.showCachedSequencePreview = w.refreshLocalSequence = async () => {};
  w.updateProfileIndicator = () => {}; w.renderLiveSequenceLine = async () => events.push('route-ready');
  w.syncMinimapMount = () => w.createMinimap();
  w.stateCallbacks = [];
  w.setState = (patch, callback) => { const next = typeof patch === 'function' ? patch(w.state) : patch; if (next) Object.assign(w.state, next); const work = callback?.(); if (work?.then) w.stateCallbacks.push(work); };
  w.mapillaryViewer = { moveTo: id => { const wait = deferred(); moves.set(id, wait); return wait.promise; }, getBearing: async () => 37, remove: () => events.push('viewer-remove') };
  w.viewerContainer = { current: {} }; w._pointCloudAcquisition = { cancel() {}, result: null };
  w.applyCustomCameraAngle = w.setupDirectionHover = w.createMinimap = w.destroyMinimap = w.log = () => {};
  w.drawPulsingPoint(oldImage.lon, oldImage.lat, [], oldImage.id);
  return { w, events, moves, graphics, view };
}

for (const type of ['2d', '3d']) for (const cached of [false, true]) test(type + ': switching sequences preserves the confirmed image pulse through ' + (cached ? 'cached route adoption' : 'fresh context preparation'), async () => {
  const { w, moves, graphics } = setup(type);
  const retiredPoint = { __isSequenceOverlay: true, attributes: { sequenceId: 'old-sequence' }, geometry: { type: 'point' }, symbol: { type: 'simple-marker' } };
  const unrelatedPoint = { __isSequenceOverlay: true, attributes: { sequenceId: 'other-sequence' }, geometry: { type: 'point' }, symbol: { type: 'simple-marker' } };
  graphics.push(retiredPoint, unrelatedPoint);
  const route = [{ id: 'new-image', lon: 29.01, lat: 41.01 }, { id: 'next-image', lon: 29.02, lat: 41.02 }];
  if (cached) w.sequenceCoordsCache['new-sequence'] = route;
  // Capture the real background method's completion; loadSequence intentionally doesn't await it.
  const prepare = w.prepareDemandSequence.bind(w); let context;
  w.prepareDemandSequence = (...args) => context = prepare(...args);
  const opening = w.loadSequenceById('new-sequence', 'new-image'); await flush();
  const image = { id: 'new-image', sequenceId: 'new-sequence', originalLngLat: { lng: 29.01, lat: 41.01 } };
  // Normal Mapillary order: the image event establishes current tracking before moveTo resolves.
  const frame = await w._liveSequenceFrames.resolve(image);
  assert.equal(frame.id, 'new-image');
  w.drawPulsingPoint(frame.lon, frame.lat, [], frame.id); w.drawCone();
  const confirmedCone = w.currentCone;
  moves.get('new-image').resolve(image); await opening; await context;
  assert.equal(w.state.selectionError, undefined);
  assert(w.currentGreenGraphic, 'previous-sequence cleanup must not remove the new active pulse');
  assert.equal(w.currentGreenGraphic.attributes.image_id, 'new-image'); assert.equal(w.currentGreenGraphic.removed, false);
  assert.equal(w.currentCone, confirmedCone, 'previous-sequence cleanup must not remove the confirmed image cone');
  assert(graphics.includes(confirmedCone)); assert(!graphics.includes(retiredPoint)); assert(graphics.includes(unrelatedPoint));
  assert.equal(w._lastSuccessfulSelection.imageId, 'new-image');
  if (cached) { assert.equal(w.state.sequenceImages, route); assert.equal(w._liveSequenceFrames.complete, route); }
  else assert.equal(w._localSequenceDeferredRequest, null);
});

test('explicit active-sequence cleanup still removes its pulse and cone', () => {
  const { w, graphics } = setup(); w.drawCone(); const pulse = w.currentGreenGraphic, cone = w.currentCone;
  w.clearActiveSequenceGraphics('old-sequence');
  assert.equal(w.currentGreenGraphic, null); assert.equal(pulse.removed, true);
  assert.equal(w.currentCone, null); assert(!graphics.includes(cone));
});

for (const entering of [true, false]) test('fullscreen ' + (entering ? 'entry' : 'exit') + ' restores the pulse after actual event binding clears stale graphics', async () => {
  const { w, events, view } = setup('3d'); w.state.isFullscreen = !entering;
  w.mapillaryViewer.getCenter = async () => [0.81, 0.42];
  w.mapillaryViewer.getImage = async () => ({ id: w.state.imageId });
  w.applyCustomCameraAngle = () => events.push('camera-angle');
  w.createMinimap = () => events.push('minimap-create');
  w.destroyMinimap = () => events.push('minimap-destroy');
  w.minimapView = entering ? null : {};
  w._detectionNoteAfterFullscreen = () => events.push('deferred-note');
  view.zoom = 17;
  view.goTo = async (target, options) => {
    assert.deepEqual(target, { center: [29, 41], zoom: 17 });
    assert.deepEqual(options, { animate: true, duration: 1000 });
    events.push('map-center');
  };
  const currentImageId = w.state.imageId;
  await w.toggleFullscreen(); await Promise.all(w.stateCallbacks); await flush();
  assert.equal(w.state.isFullscreen, entering); assert(w.mapillaryViewer instanceof Viewer);
  assert.deepEqual([...w.mapillaryViewer.events.keys()], ['load', 'bearing', 'image']);
  assert(w.currentGreenGraphic, 'binding the recreated viewer must not erase its restored active pulse');
  assert.equal(w.currentGreenGraphic.attributes.image_id, currentImageId); assert.equal(w.currentGreenGraphic.removed, false);
  assert(w.currentCone, 'binding the recreated viewer must not erase its restored cone');
  assert.equal(w._lastBearing, 37);
  const viewer = w.mapillaryViewer;
  assert.equal(viewer.center, null, 'do not position the viewer before the image event');
  const restore = viewer.events.get('image')[1];
  assert.equal(typeof restore, 'function');
  restore({ image: { id: currentImageId } });
  assert.deepEqual(viewer.center, [0.81, 0.42]);
  assert.equal(viewer.events.get('image').length, 1, 'restore runs only once');
  const transitionEvents = new Set(['camera-angle', 'viewer-remove', 'minimap-create', 'minimap-destroy', 'map-center', 'deferred-note']);
  assert.deepEqual(events.filter(event => transitionEvents.has(event)), entering
    ? ['viewer-remove', 'minimap-create']
    : ['minimap-destroy', 'viewer-remove', 'map-center', 'deferred-note']);
});

test('fullscreen restoration ignores a different image on the replacement viewer', async () => {
  const { w } = setup();
  w.mapillaryViewer.getCenter = async () => [0.81, 0.42];
  w.mapillaryViewer.getImage = async () => ({ id: w.state.imageId });
  await w.toggleFullscreen(); await Promise.all(w.stateCallbacks);
  const viewer = w.mapillaryViewer;
  viewer.events.get('image')[1]({ image: { id: 'different-image' } });
  assert.equal(viewer.center, null);
  assert.equal(viewer.events.get('image').length, 1);
});

function holdLayout(w) {
  const update = w.setState;
  let restore;
  w.setState = (patch, callback) => {
    update(patch);
    if (callback) restore = callback;
  };
  return () => restore();
}

for (const tab of ['nearby', 'object']) test('fullscreen commits the correct tray state for ' + tab, async () => {
  const { w } = setup();
  Object.assign(w.state, { nearbyStripOpen: true, imageTrayTab: tab });
  const pins = [];
  w.highlightNearbyPin = pin => pins.push(pin);
  await w.toggleFullscreen();
  await Promise.all(w.stateCallbacks);
  assert.deepEqual(pins, tab === 'nearby' ? [null] : []);
  assert.equal(w.state.nearbyStripOpen, tab === 'object');
  assert.equal(w.state.imageId, 'old-image');
});

test('late layout callback cannot overwrite a newer viewer for the same image', async () => {
  const { w } = setup();
  const restore = holdLayout(w);
  await w.toggleFullscreen();
  const next = w.mapillaryViewer = new Viewer({});
  await restore();
  assert.equal(w.mapillaryViewer, next);
});

test('late layout callback cannot reopen a superseded capture', async () => {
  const { w } = setup();
  const restore = holdLayout(w);
  await w.toggleFullscreen();
  w.state.imageId = 'next';
  await restore();
  assert.equal(w.mapillaryViewer, null);
});

test('exit overtaking delayed entry creates only one embedded viewer', async () => {
  const { w } = setup();
  const entry = holdLayout(w);
  const start = newViewerEvents.length;
  await w.toggleFullscreen();
  const exit = holdLayout(w);
  await w.toggleFullscreen();
  await entry();
  await exit();
  assert.equal(w.state.isFullscreen, false);
  assert.equal(newViewerEvents.length - start, 1);
});

test('teardown invalidation blocks pending fullscreen restoration', async () => {
  const { w } = setup();
  const restore = holdLayout(w);
  await w.toggleFullscreen();
  w._fullscreenTransition = undefined;
  await restore();
  assert.equal(w.mapillaryViewer, null);
});

test('exit does not remove a viewer adopted while the minimap closes', async () => {
  const { w } = setup();
  w.state.isFullscreen = true;
  w.minimapView = {};
  const pending = w.toggleFullscreen();
  const replacement = w.mapillaryViewer = new Viewer({});
  await pending;
  await Promise.all(w.stateCallbacks);
  assert.equal(w.mapillaryViewer, replacement);
});

for (const scenario of ['pending image','replacement viewer','changed capture']) {
  test('fullscreen still requests a minimap with ' + scenario, async () => {
    const { w } = setup();
    let requests = 0;
    w.createMinimap = () => requests++;
    if (scenario === 'pending image') w.state.imageId = null;
    const restore = holdLayout(w);
    await w.toggleFullscreen();
    if (scenario === 'replacement viewer') w.mapillaryViewer = new Viewer({});
    if (scenario === 'changed capture') w.state.imageId = 'new';
    await restore();
    await flush();
    assert.equal(requests, 1);
  });
}

test('exit retires a pending minimap mount before its modules can attach',async()=>{
  const {w}=setup();
  w.state.isFullscreen=true;
  w._minimapMount={container:{},owner:w.state.jimuMapView};
  w.destroyMinimap=()=>{ w._minimapMount=undefined; };
  await w.toggleFullscreen();
  await Promise.all(w.stateCallbacks);
  assert.equal(w._minimapMount,undefined);
  assert.equal(w.state.isFullscreen,false);
});

test('playback advancing during minimap shutdown exits on the latest capture',async()=>{
  const {w}=setup();
  w.state.isFullscreen=true;
  w.minimapView={};
  const pending=w.toggleFullscreen();
  w.state.imageId='next';
  await pending;
  await Promise.all(w.stateCallbacks);
  assert.equal(w.state.isFullscreen,false);
  assert.equal(w.mapillaryViewer.options.imageId,'next');
});

test('a new viewer interrupting exit keeps fullscreen minimap demand',async()=>{
  const {w}=setup();
  w.state.isFullscreen=true;
  w.minimapView={};
  const pending=w.toggleFullscreen();
  const replacement=w.mapillaryViewer=new Viewer({});
  await pending;
  assert.equal(w.mapillaryViewer,replacement);
  assert.equal(w.state.isFullscreen,true);
  assert.equal(w._minimapRequested,true);
});

test('20 fullscreen cycles across 2D and 3D retain one viewer and release every minimap',async()=>{
  const {w,view}=setup();
  let maps=0, released=0;
  const live=new Set([w.mapillaryViewer]);
  w.createMinimap=()=>{
    assert.equal(w.minimapView,null);
    w.minimapView={};
    maps++;
  };
  w.minimapView=null;
  w.destroyMinimap=()=>{assert.ok(w.minimapView); w.minimapView=null; released++;};
  for(let i=0;i<40;i++){
    const entering=i%2===0;
    const previous=w.mapillaryViewer;
    previous.getBearing=async()=>i;
    previous.getCenter=async()=>[0.2,0.6];
    previous.getImage=async()=>({id:w.state.imageId});
    previous.remove=()=>assert.ok(live.delete(previous));
    w.state.jimuMapView={view:{...view,type:Math.floor(i/2)%2?'3d':'2d'}};
    await w.toggleFullscreen();
    await Promise.all(w.stateCallbacks.splice(0));
    await flush();
    assert.equal(w.state.isFullscreen,entering);
    assert.equal(live.size,0);
    live.add(w.mapillaryViewer);
    assert.equal(w.mapillaryViewer.options.imageId,w.state.imageId);
    assert.equal(maps-released,Number(entering));
    assert.equal(w._lastBearing,i);
  }
  assert.equal(released,20);
  assert.equal(live.size,1);
});
