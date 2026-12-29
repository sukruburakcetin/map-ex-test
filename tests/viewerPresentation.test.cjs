const fs = require('node:fs'), path = require('node:path'), test = require('node:test'), assert = require('node:assert/strict');
const ts = require(process.env.MAPILLARY_TYPESCRIPT || 'typescript');
const root = path.resolve(__dirname, '..');
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/viewerPresentation.baseline.json')));
const widget = fs.readFileSync(path.join(root, 'src/runtime/widget.tsx'), 'utf8');
const compile = source => ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.React, jsxFactory: 'jsx' } }).outputText;
const jsx = (type, props, ...children) => typeof type === 'function' ? type({ ...props, children: children.length === 1 ? children[0] : children }) : ({ type, props: { ...props, children: children.flat() } });
const stub = name => props => ({ type: name, props });
const Icons = new Proxy({}, { get: (_, name) => stub('Icon.' + name) });
const OwnedMessage = stub('OwnedMessage'), ImageryLoading = stub('ImageryLoading'), FullscreenControls = stub('FullscreenControls');
const cache = new Map();
let layout;
const observations = [];
const hooks = {
  Fragment: 'Fragment',
  useMemo: compute => compute(),
  useRef: initial => ({ current: initial }),
  useId: () => 'tray-test',
  useState: initial => [initial, () => {}],
  useEffect: () => {},
  useLayoutEffect: effect => { layout = effect; }
};
function load(file) {
  file = path.resolve(file); if (cache.has(file)) return cache.get(file);
  const module = { exports: {} }; cache.set(file, module.exports);
  const requireModule = id => {
    if (id === 'jimu-core') return { React: hooks, jsx };
    if (id.endsWith('/expandedMinimapPosition')) return {
      observeExpandedMinimapTop: node => {
        observations.push(node);
        return () => observations.push('disposed');
      }
    };
    if (id === 'react') return {};
    if (id.endsWith('/Icons')) return Icons;
    if (id.endsWith('/WidgetLocale')) return { OwnedMessage, useWidgetLocale: () => ({locale:'en-US'}) };
    if (id.endsWith('/ImageryLoading')) return { ImageryLoading };
    if (id.endsWith('/FullscreenControls')) return { FullscreenControls };
    const base = path.resolve(path.dirname(file), id);
    return load(['.ts', '.tsx'].map(ext => base + ext).find(fs.existsSync));
  };
  new Function('require', 'module', 'exports', compile(fs.readFileSync(file, 'utf8')))(requireModule, module, module.exports);
  return module.exports;
}
const components = {
  ...load(root + '/src/components/ViewerSurface.tsx'),
  ...load(root + '/src/components/FullscreenViewer.tsx'),
  ...load(root + '/src/features/imagery/ImageTray.tsx')
};
const sharedStyles = load(root + '/src/utils/styles.ts');
const names = ['mapWidgetId','appearanceStyle','jsx', 'React', 'Icons', 'OwnedMessage', 'ImageryLoading', 'FullscreenControls', 'glassStyles', 'fullscreenOverlayStyle', 'getMinimapContainerStyle', 'children', 'viewerArea', 'fullscreenImage', 'summary', ...Object.keys(components)];
function evaluate(expression, owner, image) {
  const module = { exports: {} };
  const values = [null,{},jsx, { Fragment: 'Fragment' }, Icons, OwnedMessage, ImageryLoading, FullscreenControls, sharedStyles.glassStyles, sharedStyles.fullscreenOverlayStyle, sharedStyles.getMinimapContainerStyle, 'content', 'content', image, owner.summary, ...Object.values(components)];
  new Function(...names, 'exports', compile('export function render() { return (' + expression + '); }'))(...values, module.exports);
  return module.exports.render.call(owner);
}
const ast = ts.createSourceFile('widget.tsx', widget, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function adapter(name) {
  let found;
  function visit(n) {
    if (ts.isJsxSelfClosingElement(n) && n.tagName.getText(ast) === name) found = n.getText(ast);
    if (ts.isJsxElement(n) && n.openingElement.tagName.getText(ast) === name) found = n.openingElement.getText(ast) + '{children}</' + name + '>';
    ts.forEachChild(n, visit);
  }
  visit(ast); assert(found, 'runtime adapter for ' + name); return found;
}
const adapters = { imageTray: adapter('ImageTray'), surface: adapter('ViewerSurface'), fullscreen: adapter('FullscreenViewer').replace('{children}', '{viewerArea}') };
const widgetClass = ast.statements.find(n => ts.isClassDeclaration(n) && n.name?.text === 'Widget');
const trayCallbacks = ['selectTrayImage','highlightTrayImage'].map(name => {
  const field = widgetClass.members.find(n => n.name?.getText(ast) === name);
  return new Function(compile('return (' + field.initializer.getText(ast) + ');'));
});
function owner(overrides = {}) {
  const events = [], state = { imageId: null, alternateImages: [], nearbyImages: [], isFetchingAlternates: false, isLoading: false, noImageMessageVisible: false, lassoPolygon: [], showMinimap: true, ...overrides };
  const w = { _mapClickRevision: 4, _selectionRequestId: 7, state, props: { config: {} }, _runtimeLocale: { direction: 'ltr', formatLocale: 'en-US' }, _nearbySelectedId: null, _nearbyPointerInside: false,
    viewerContainer: { current: null }, measureLabelRef: { current: null }, minimapContainer: { current: null },
    _t: key => key, _owned: (source, values) => source + (values ? JSON.stringify(values) : ''),
    setState(patch) { const result = typeof patch === 'function' ? patch(this.state) : patch; events.push(['state', result]); Object.assign(this.state, result); },
    lassoSelections: { outline: (_, polygon) => ({polygon}) },
    _nearbyDiscovery: { flush: () => events.push(['flush']) }
  };
  for (const name of ['highlightNearbyPin', 'revealDetectionTools', 'refreshNearbyAfterPause', 'selectNearbyImage', '_handleSelectAlternateImage', 'fetchAlternateImages', 'toggleFullscreen', 'copyImageCoordinates', 'cancelNearestFrameSelection', 'handleLassoStart', 'handleLassoMove', 'handleLassoEnd', 'handleLassoCancel']) w[name] = (...args) => events.push([name, ...args]);
  w.selectTrayImage = trayCallbacks[0].call(w);
  w.highlightTrayImage = trayCallbacks[1].call(w);
  return { w, events };
}
function normalize(node) {
  if (typeof node === 'function') return '<callback>';
  if (Array.isArray(node)) return node.map(normalize);
  if (!node || typeof node !== 'object') return node;
  return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, normalize(v)]));
}
function compare(section, overrides, setup, image) {
  const a = owner(overrides), b = owner(overrides); setup?.(a.w); setup?.(b.w);
  const previous = evaluate(fixture[section], a.w, image), current = evaluate(adapters[section], b.w, image);
  const state = b.w.state;
  const find = match => nodes(current, match);
  if (section === 'surface') {
    const feedback = tree => nodes(tree, n => n.type === 'ImageryLoading')[0].props;
    assert.deepEqual(normalize(feedback(current)), { ...normalize(feedback(previous)), selectionKey: '4/7' });
    assert.equal(find(n=>n.props?.className==='mx-opening').length, Number(!state.imageId && !state.isLoading && !state.coverageFrameResolving && !state.noImageMessageVisible));
    if (state.isLassoMode) {
      assert.equal(find(n=>n.type==='polygon')[0].props.points, '1,2 3,4');
      const svg = find(n=>n.type==='svg')[0];
      for (const key of ['Down','Move','Up','Cancel']) assert.equal(typeof svg.props['onPointer'+key], 'function');
    }
  } else if (section === 'fullscreen') {
    assert.equal(current.props.dir, b.w._runtimeLocale?.direction || 'ltr');
    assert.equal(current.props.lang, b.w._runtimeLocale?.formatLocale || 'en-US');
    assert.equal(find(n=>n.type==='FullscreenControls')[0].props.showMinimap, state.showMinimap);
    assert.equal(find(n=>n.props?.['aria-expanded']!==undefined)[0].props['aria-expanded'], !!state.minimapExpanded);
    const copies=find(n=>n.props?.['aria-label']==='appCopyCurrentImageCoordinates');
    assert.equal(copies.length, image && !b.w.props.config.hideInfoBox ? 2 : 0);
    const viewport=find(n=>n.props?.ref===b.w.minimapContainer);
    assert.equal(viewport.length,1);
    assert.equal(viewport[0].props.children.length,0);
    observations.length=0;
    current.props.ref.current='mounted';
    const cleanup=layout();
    cleanup?.();
    assert.deepEqual(observations,state.showMinimap && state.minimapExpanded ? ['mounted','disposed'] : []);
  } else {
    const panels=find(n=>n.props?.role===(state.selectedFeatureMetadata?'tabpanel':'group') && 'aria-busy' in n.props);
    assert.deepEqual(panels.map(n=>n.props['aria-busy']),[!!state.nearbyLoading,state.isFetchingAlternates]);
    const tabs=find(n=>n.props?.role==='tab');
    const nearbyActive=state.imageTrayTab!=='object';
    if(state.selectedFeatureMetadata) {
      assert.deepEqual(tabs.map(n=>n.props['aria-selected']),[nearbyActive,!nearbyActive]);
      assert.deepEqual(tabs.map(n=>n.props.tabIndex),nearbyActive?[0,-1]:[-1,0]);
    }
    assert.equal(find(n=>n.props?.role==='alert').length,Number(!!state.alternateImagesError));
    const cards=find(n=>n.props?.className?.split(' ').includes('mapillary-nearby-card'));
    assert.equal(cards.length,state.nearbyImages.length);
    for(const [i,card] of cards.entries()) {
      assert.equal(card.type,'button');
      const img=state.nearbyImages[i];
      assert.equal(card.props['aria-current'],img.id===(b.w._nearbySelectedId||state.imageId)?'true':undefined);
      const date=new Intl.DateTimeFormat(b.w._runtimeLocale.formatLocale,{year:'numeric',month:'short',day:'numeric'}).format(img.captured_at);
      assert.ok(card.props['aria-label'].includes(date));
    }
    assert.equal(find(n=>n.props?.['aria-label']?.startsWith('Open associated image')).length,state.alternateImages.length);
    if(!state.alternateImages.length&&!state.isFetchingAlternates&&!state.alternateImagesError)
      assert.ok(find(n=>n.props?.children?.includes?.('appNoAssociatedImagesAvailableSelectASignOrObject')).length);
  }
  return { previous, current, a, b };
}
function nodes(tree, match) {
  const result = []; function walk(n) { if (Array.isArray(n)) return n.forEach(walk); if (!n || typeof n !== 'object') return; if (match(n)) result.push(n); walk(n.props?.children); } walk(tree); return result;
}
const nearby = { id: 'nearby', captured_at: 1600000000000, thumb_512_url: 'nearby.jpg', creator: { username: 'tester' } };
const associated = { id: 'associated', thumbUrl: 'associated.jpg', capturedAt: 1600000000000, detectionLabel: 'Sign', detectionBounds: { x: .1, y: .2, width: .3, height: .4 } };
for (const tab of [undefined, 'nearby', 'object']) for (const loading of [false, true]) test(`tray structure/styles: ${tab}, loading=${loading}`, () => compare('imageTray', { imageTrayTab: tab, nearbyLoading: loading, nearbyCanExpand: true, selectedFeatureMetadata: { id: 'sign' }, nearbyImages: [nearby], alternateImages: [associated], isFetchingAlternates: loading }));
test('tray error/retry and no-results retain output', () => { compare('imageTray', { alternateImagesError: 'failed' }); compare('imageTray', {}); });
test('pending selection and localized dates retain output', () => compare('imageTray', { nearbyImages: [nearby], alternateImages: [{ ...associated, capturedAt: NaN }], imageId: 'associated' }, w => { w._nearbySelectedId = 'nearby'; w._runtimeLocale.formatLocale = 'tr-TR'; }));
test('both tray panels remain present when tabs change', () => {
  for (const imageTrayTab of ['nearby', 'object']) { const { current } = compare('imageTray', { imageTrayTab, selectedFeatureMetadata: { id: 'sign' } }); assert.equal(nodes(current, n => n.props?.role === 'tabpanel').length, 2); }
});
test('tray actions preserve callback arguments and order', () => {
  const { previous, current, a, b } = compare('imageTray', { nearbyImages: [nearby], alternateImages: [associated], alternateImagesError: 'failed', nearbyCanExpand: true, selectedFeatureMetadata: { id: 'sign' }, selectedFeatureLocation: { lat: 2, lon: 3 } });
  const run = (tree, w) => {
    nodes(tree, n => n.props?.role === 'tab')[1].props.onClick();
    nodes(tree, n => n.props?.title === 'appNearbySearchMoreHint' || n.props?.title === w._owned('Search a larger sample and show the nearest 20 captures'))[0].props.onClick();
    const panel = nodes(tree, n => n.props?.['aria-label'] === 'appNearbyImages' || n.props?.id==='tray-test-panel-nearby')[0];
    for (const pointerType of ['touch', 'mouse', 'pen']) { panel.props.onPointerEnter({ pointerType }); assert.equal(w._nearbyPointerInside, pointerType !== 'touch'); panel.props.onPointerLeave(); assert.equal(w._nearbyPointerInside, false); }
    const card = nodes(tree, n => n.props?.className?.split(' ').includes('mapillary-nearby-card') || n.type === 'div' && !!n.props?.onClick)[0]; const event = { currentTarget: { style: {} } };
    card.props.onMouseEnter(event); if(tree===previous) assert.equal(event.currentTarget.style.transform, 'scale(1.04)'); card.props.onMouseLeave(event); card.props.onClick();
    nodes(tree, n => n.props?.['aria-label']?.startsWith('Open associated image'))[0].props.onClick();
    const retry = nodes(tree, n => n.type === 'button' && n.props?.children.includes('appRetry'))[0]; retry.props.onClick();
    // Retry reads current selection rather than retaining the selection from render.
    w.state.selectedFeatureMetadata = { id: 'new' }; w.state.selectedFeatureLocation = { lat: 4, lon: 5 }; retry.props.onClick();
  };
  run(previous, a.w); run(current, b.w); assert.deepEqual(b.events, a.events);
});
for (const isLoading of [false, true]) for (const imageId of [null, 'image']) for (const noImageMessageVisible of [false, true]) test(`surface output ${isLoading}/${imageId}/${noImageMessageVisible}`, () => compare('surface', { isLoading, imageId, noImageMessageVisible, featuresLoading: true, isLassoMode: true, lassoPolygon: [[1, 2], [3, 4]], coverageFrameResolving: true, sequenceRouteProgress: 'progress' }, w => { w._lastSuccessfulSelection = {}; w._selectionRetry = { nearestToClick: true }; }));
test('viewer and measurement refs remain empty SDK-owned nodes', () => {
  const { current, b } = compare('surface', {});
  for (const ref of [b.w.viewerContainer, b.w.measureLabelRef]) { const node = nodes(current, n => n.props?.ref === ref)[0]; assert(node); assert.equal(node.props.children.length, 0); }
});
for (const expanded of [false, true]) for (const showMinimap of [false, true]) for (const hideInfoBox of [false, true]) test(`fullscreen ${expanded}/${showMinimap}/${hideInfoBox}`, () => compare('fullscreen', { minimapExpanded: expanded, showMinimap, address: 'Location' }, w => { w.props.config.hideInfoBox = hideInfoBox; w._runtimeLocale.direction = 'rtl'; }, { lat: 1.23456, lon: 7.123456 }));
test('fullscreen empty image and locale fallback retain output', () => compare('fullscreen', {}, w => { w._runtimeLocale = undefined; }));
test('fullscreen controls retain coordinates, toggles and SDK-owned minimap node', () => {
  const { previous, current, a, b } = compare('fullscreen', { minimapExpanded: true, showMinimap: true }, null, { lat: 1, lon: 2 });
  for (const [tree, w] of [[previous, a.w], [current, b.w]]) {
    const controls = nodes(tree, n => n.type === 'FullscreenControls')[0]; controls.props.onExit(); controls.props.onToggleMinimap();
    nodes(tree, n => n.props?.['aria-label'] === 'appCollapseMinimap')[0].props.onClick();
    nodes(tree, n => n.props?.['aria-label'] === 'appCopyCurrentImageCoordinates')[0].props.onClick();
    assert.equal(nodes(tree, n => n.props?.ref === w.minimapContainer)[0].props.children.length, 0);
  }
  assert.deepEqual(b.events, a.events);
});
test('viewer effects stay bounded and presentation owns no requests, timers or portals', () => {
  for (const [file, passive, layoutCount, inlineStyles] of [
    ['src/components/ViewerSurface.tsx',1,0,7],
    ['src/components/FullscreenViewer.tsx',0,1,0],
    ['src/features/imagery/ImageTray.tsx',2,1,2]
  ]) {
    const source = fs.readFileSync(root + '/' + file, 'utf8');
    assert(!/\b(?:fetch|setTimeout|setInterval|createPortal)\s*\(/.test(source),file);
    assert.equal((source.match(/useEffect\(/g)||[]).length,passive,file);
    assert.equal((source.match(/useLayoutEffect\(/g)||[]).length,layoutCount,file);
    assert((source.match(/style=\{\{/g)||[]).length <= inlineStyles,file);
  }
});

test('tray only updates edge controls on transitions and releases scroll and resize subscriptions', () => {
  const original = {...hooks}, observer = global.ResizeObserver;
  const effects = [], writes = [], listeners = new Set();
  let observed;
  const row = {scrollLeft:0,scrollWidth:1200,clientWidth:200,
    addEventListener(name,fn){assert.equal(name,'scroll');listeners.add(fn)},
    removeEventListener(name,fn){assert.equal(name,'scroll');assert(listeners.delete(fn))}
  };
  try {
    global.ResizeObserver = class {
      observe(node){observed=node}
      disconnect(){observed=null}
    };
    hooks.useEffect = fn => effects.push(fn);
    hooks.useState = value => [value, next => writes.push(next)];
    const tree = evaluate(adapters.imageTray,owner({nearbyImages:[nearby,{...nearby,id:'second'}]}).w);
    nodes(tree,n=>n.props?.id==='tray-test-panel-nearby')[0].props.ref.current=row;
    for (let cycle=0;cycle<10;cycle++) {
      row.scrollLeft=0;
      writes.length=0;
      const cleanup=effects[0]();
      assert.equal(observed,row);
      assert.equal(listeners.size,1);
      for(let pixel=1;pixel<=1000;pixel++){
        row.scrollLeft=pixel;
        for(const sync of listeners) sync();
      }
      assert.deepEqual(writes,[2,3,1]);
      cleanup();
      assert.equal(listeners.size,0);
      assert.equal(observed,null);
    }
  } finally {
    Object.assign(hooks,original);
    if(observer===undefined) delete global.ResizeObserver;
    else global.ResizeObserver=observer;
  }
});

for (const [showMinimap, minimapExpanded] of [[false,false],[true,false],[true,true]]) {
  for (const hideInfoBox of [true,false]) {
    test(`fullscreen contributor visibility map=${showMinimap} expanded=${minimapExpanded} hidden=${hideInfoBox}`, () => {
      const { current } = compare('fullscreen', { showMinimap, minimapExpanded }, w => {
        w.props.config.hideInfoBox = hideInfoBox;
        w.summary = { contributor: 'Test contributor' };
      }, { lat: 1, lon: 2 });
      const count = hideInfoBox ? 0 : showMinimap && !minimapExpanded ? 2 : 1;
      assert.equal(nodes(current, n => n.props?.title === 'Test contributor').length, count);
      assert.equal(nodes(current, n => n.props?.className === 'mly-mini-caption').length,
        Number(!hideInfoBox && showMinimap && !minimapExpanded));
    });
  }
}

test('fullscreen card groups location and metadata, preserving exact coordinates on copy',()=>{
  const image = {lat:40.43099812, lon:-123.41686478};
  const {current,b}=compare('fullscreen', {address:'Test address'}, w=>{
    w.summary={contributor:'Example',capturedAt:1661644800000};
  },image);
  const cards=nodes(current,n=>n.props?.className==='mly-capture-card');
  assert.equal(cards.length,1);
  assert.equal(nodes(cards[0],n=>n.props?.className==='mly-frame-summary').length,1);
  assert.equal(nodes(cards[0],n=>n.props?.title==='Test address').length,1);
  const copy=nodes(cards[0],n=>n.props?.['aria-label']==='appCopyCurrentImageCoordinates')[0];
  assert.equal(copy.props.dir,'ltr');
  copy.props.onClick();
  assert.deepEqual(b.events.at(-1),['copyImageCoordinates',image.lat,image.lon]);
});
