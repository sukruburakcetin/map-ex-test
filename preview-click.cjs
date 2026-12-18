#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const patches = [
  [
    "src/features/coverage/CoverageFrameLookup.ts",
    [
      [
        "    if (!entry?.settled || entry.controller.signal.aborted || entry.expires < Date.now()) return;\n    // Protect revisited frames from one-off scans without refreshing their expiry.\n    this.entries.delete(key);\n    this.entries.set(key, entry);\n    return entry.value;\n  }\n\n  /** Hold only already-running work while competing click tools are checked. */\n  retainPending(view: unknown, sequence: string, location: FrameLookupLocation): (() => void) | undefined {\n    const entry = this.view === view && this.entries.get(coverageFrameKey(sequence, location));\n",
        "    if (!entry?.settled || entry.controller.signal.aborted || entry.expires < Date.now()) return;\n    // Protect revisited frames from one-off scans without refreshing their expiry.\n    this.entries.delete(key);\n    this.entries.set(key, entry);\n    return entry.value;\n  }\n\n  hasPending(view: unknown, sequence: string, location: FrameLookupLocation): boolean {\n    if (this.view !== view) return false;\n    const entry = this.entries.get(coverageFrameKey(sequence, location));\n    return !!entry && !entry.settled && !entry.controller.signal.aborted;\n  }\n\n  /** Hold only already-running work while competing click tools are checked. */\n  retainPending(view: unknown, sequence: string, location: FrameLookupLocation): (() => void) | undefined {\n    const entry = this.view === view && this.entries.get(coverageFrameKey(sequence, location));\n"
      ]
    ]
  ],
  [
    "src/features/navigation/mapClickDispatch.ts",
    [
      [
        "  host.setState({ clickLon: point.longitude, clickLat: point.latitude });\n\n  let releaseFrame: (() => void) | undefined;\n  try {\n    const mark = host.beginPick?.(clickStartedAt);\n    const displayedPreview = !!coveragePreviewAtClick?.attributes?.turbo_displayed_preview;\n    // A visible, owner-checked regional thumbnail already wins over the active\n    // route below. A representative ID alone still needs ordinary SDK picking.\n    const resolved = !!pointPreviewAtClick || (displayedPreview && !!coveragePreviewAtClick?.attributes?.image_id &&\n      view.stationary === true && !view.interacting && coverageClickCurrent());\n    const preview = coveragePreviewAtClick?.attributes;\n",
        "  host.setState({ clickLon: point.longitude, clickLat: point.latitude });\n\n  let releaseFrame: (() => void) | undefined;\n  try {\n    const mark = host.beginPick?.(clickStartedAt);\n    const cachedPreview = !!coveragePreviewAtClick?.attributes?.turbo_resolved_preview;\n    const displayedPreview = cachedPreview || !!coveragePreviewAtClick?.attributes?.turbo_displayed_preview;\n    // A visible, owner-checked regional thumbnail already wins over the active\n    // route below. A representative ID alone still needs ordinary SDK picking.\n    const resolved = !!pointPreviewAtClick || (displayedPreview && !!coveragePreviewAtClick?.attributes?.image_id &&\n      view.stationary === true && !view.interacting && coverageClickCurrent());\n    const preview = coveragePreviewAtClick?.attributes;\n"
      ],
      [
        "      host.hoverAbort?.abort();\n      host.coverageAbort?.abort();\n      const pickController = new AbortController();\n      host.coverageAbort = pickController;\n      let picked = coveragePreviewAtClick || await host.pickTurboGraphic({ x: evt.x, y: evt.y }, view, pickController.signal);\n      if (coveragePreviewAtClick) host.reportPick?.(displayedPreview ? 'displayedFrame' : pointPreviewAtClick ? 'pointPreview' : 'representativePreview');\n      mark?.(coveragePreviewAtClick ? 'previewReuse' : 'coveragePoint');\n      if (!picked) {\n        if (!coverageClickCurrent() || pickController.signal.aborted) return;\n        picked = await host.pickTurboRepresentative({ x: evt.x, y: evt.y }, view, pickController.signal);\n        mark?.('representative');\n",
        "      host.hoverAbort?.abort();\n      host.coverageAbort?.abort();\n      const pickController = new AbortController();\n      host.coverageAbort = pickController;\n      let picked = coveragePreviewAtClick || await host.pickTurboGraphic({ x: evt.x, y: evt.y }, view, pickController.signal);\n      if (coveragePreviewAtClick) host.reportPick?.(cachedPreview ? 'frameCached' : displayedPreview ? 'displayedFrame' : pointPreviewAtClick ? 'pointPreview' : 'representativePreview');\n      mark?.(coveragePreviewAtClick ? 'previewReuse' : 'coveragePoint');\n      if (!picked) {\n        if (!coverageClickCurrent() || pickController.signal.aborted) return;\n        picked = await host.pickTurboRepresentative({ x: evt.x, y: evt.y }, view, pickController.signal);\n        mark?.('representative');\n"
      ]
    ]
  ],
  [
    "src/runtime/widget.tsx",
    [
      [
        "    publish: address => this.setState({ address }),\n    warn: error => console.warn('[Mapillary] Address enrichment unavailable:', error),\n  });\n  // Fixed for the mount. A reset starts a new trace without changing the test.\n  private readonly _sceneTrial = readSceneTrial(typeof window === 'undefined' ? '' : window.location.search);\n  private readonly _progressivePick = typeof window === 'undefined' ? null :\n    new URLSearchParams(window.location.search).get('mlyProgressivePick');\n  private readonly _tileWorker = this._sceneTrial === 'normal' && typeof window !== 'undefined' &&\n    new URLSearchParams(window.location.search).get('mlyPerf') === '1' &&\n    new URLSearchParams(window.location.search).get('mlyTileWorker') === '1' ? new RepresentativeWorker() : undefined;\n",
        "    publish: address => this.setState({ address }),\n    warn: error => console.warn('[Mapillary] Address enrichment unavailable:', error),\n  });\n  // Fixed for the mount. A reset starts a new trace without changing the test.\n  private readonly _sceneTrial = readSceneTrial(typeof window === 'undefined' ? '' : window.location.search);\n  private readonly _previewClick = typeof window !== 'undefined' &&\n    new URLSearchParams(window.location.search).get('mlyPreviewClick') === '1';\n  private readonly _progressivePick = typeof window === 'undefined' ? null :\n    new URLSearchParams(window.location.search).get('mlyProgressivePick');\n  private readonly _tileWorker = this._sceneTrial === 'normal' && typeof window !== 'undefined' &&\n    new URLSearchParams(window.location.search).get('mlyPerf') === '1' &&\n    new URLSearchParams(window.location.search).get('mlyTileWorker') === '1' ? new RepresentativeWorker() : undefined;\n"
      ],
      [
        "  private _coverageFrameHoverTarget: {\n    retryAfter?: number; adaptiveId?: string; sequenceThumbnailId?: string; sequenceUrlId?: string;\n    key: string; sequenceId: string; location: { lon: number; lat: number }; lookup?: Promise<string | undefined>;\n  } | null = null;\n  private readonly _nearbyFrameImageLayers = new WeakMap<ArrayBuffer, VectorTile[\"layers\"][string]>();\n  private _turboHoveredScreen: { previewOnly?: boolean; markerStart?: number; x: number; y: number; view?: __esri.MapView | __esri.SceneView; revision?: number; zoom?: number; sequence?: string } | null = null;\n  private readonly _pickSources = new WeakMap<object, 'warm' | 'joined' | 'cold'>();\n  private _representativePickCache: RepresentativePickCache | null = null;\n  private _coverageHoverResume: CoverageHoverResume | null = null;\n  private _coverageTouchHover: CoverageTouchHover | null = null;\n  private _coverageHoverHandler: ((event: any) => void) | null = null;\n",
        "  private _coverageFrameHoverTarget: {\n    retryAfter?: number; adaptiveId?: string; sequenceThumbnailId?: string; sequenceUrlId?: string;\n    key: string; sequenceId: string; location: { lon: number; lat: number }; lookup?: Promise<string | undefined>;\n  } | null = null;\n  private readonly _nearbyFrameImageLayers = new WeakMap<ArrayBuffer, VectorTile[\"layers\"][string]>();\n  private _turboHoveredScreen: { validContext?: () => boolean; previewOnly?: boolean; markerStart?: number; x: number; y: number; view?: __esri.MapView | __esri.SceneView; revision?: number; zoom?: number; sequence?: string } | null = null;\n  private readonly _pickSources = new WeakMap<object, 'warm' | 'joined' | 'cold'>();\n  private _representativePickCache: RepresentativePickCache | null = null;\n  private _coverageHoverResume: CoverageHoverResume | null = null;\n  private _coverageTouchHover: CoverageTouchHover | null = null;\n  private _coverageHoverHandler: ((event: any) => void) | null = null;\n"
      ],
      [
        "    this._hoveredCoveragePoint = individualPoint;\n    // The next point updates membership below; do not clear/rebuild the same\n    // sequence's styles while moving between its images.\n    if (changed) this.clearTurboHoverDetails(true);\n    this._currentHoveredFeatureId = imageId;\n    this._turboHoveredScreen = {\n      previewOnly: !!attrs.turbo_preview_only,\n      markerStart: view?.type === '3d' && view.zoom >= 6 && view.zoom < 10 ? pointerAt : undefined,\n      x: attrs.turbo_screen_x, y: attrs.turbo_screen_y, view, revision: this._turboRequestCount,\n      zoom: view?.zoom, sequence: attrs.sequence_id ? String(attrs.sequence_id) : undefined\n    };\n",
        "    this._hoveredCoveragePoint = individualPoint;\n    // The next point updates membership below; do not clear/rebuild the same\n    // sequence's styles while moving between its images.\n    if (changed) this.clearTurboHoverDetails(true);\n    this._currentHoveredFeatureId = imageId;\n    // Capture scalar state because ArcGIS can mutate the current extent in place.\n    const context = this._previewClick && view && view.zoom >= 6 && view.zoom < 10 && attrs.turbo_representative\n      ? () => JSON.stringify([view.extent?.xmin, view.extent?.ymin, view.extent?.xmax, view.extent?.ymax,\n          view.type === '3d' ? view.camera?.heading : view.rotation, view.type === '3d' ? view.camera?.tilt : 0,\n          view.width, view.height, this.getTurboFilters()]) : undefined;\n    const snapshot = context?.();\n    this._turboHoveredScreen = {\n      validContext: context ? () => context() === snapshot : undefined,\n      previewOnly: !!attrs.turbo_preview_only,\n      markerStart: view?.type === '3d' && view.zoom >= 6 && view.zoom < 10 ? pointerAt : undefined,\n      x: attrs.turbo_screen_x, y: attrs.turbo_screen_y, view, revision: this._turboRequestCount,\n      zoom: view?.zoom, sequence: attrs.sequence_id ? String(attrs.sequence_id) : undefined\n    };\n"
      ],
      [
        "      return;\n    }\n    const clickStartedAt = performance.now();\n    // Freeze the individual preview identity before hit tests or pointer movement.\n    const coverageRevisionAtClick = this._turboRequestCount;\n    const coverageClickCurrent = () => clickCurrent() &&\n      this.state.turboModeActive && !!this.turboCoverageLayer &&\n      this._turboRequestCount === coverageRevisionAtClick;\n    const hoveredPoint = this._coverageSelectionTargets.snapshot(this.coverageSelectionContext(), evt,\n      TURBO_LIMITS.pickRadiusPx, geometry => view.toScreen(geometry));\n    const previewMetadata = hoveredPoint && this._turboMetadataCache.get(hoveredPoint.imageId);\n",
        "      return;\n    }\n    const clickStartedAt = performance.now();\n    // Freeze the individual preview identity before hit tests or pointer movement.\n    const coverageRevisionAtClick = this._turboRequestCount;\n    let reuseCurrent: (() => boolean) | undefined;\n    const coverageClickCurrent = () => clickCurrent() && (!reuseCurrent || reuseCurrent()) &&\n      this.state.turboModeActive && !!this.turboCoverageLayer &&\n      this._turboRequestCount === coverageRevisionAtClick;\n    const hoveredPoint = this._coverageSelectionTargets.snapshot(this.coverageSelectionContext(), evt,\n      TURBO_LIMITS.pickRadiusPx, geometry => view.toScreen(geometry));\n    const previewMetadata = hoveredPoint && this._turboMetadataCache.get(hoveredPoint.imageId);\n"
      ],
      [
        "    const hover = this._turboHoveredScreen;\n    const currentHover = view.type !== '2d' || hover?.revision === undefined || (hover.view === view &&\n      hover.revision === coverageRevisionAtClick && hover.zoom === view.zoom && view.stationary === true &&\n      !view.interacting && this.turboCoverageLayer?.visible === true);\n    const provisional = !!this._provisionalSceneOwner && this._provisionalSceneOwner === this._turboHoverInfoAbort;\n    const coveragePreviewAtClick = pointPreviewAtClick || (!provisional && !hover?.previewOnly && currentHover && this.state.turboModeActive && view.zoom < 14 && this.state.jimuMapView?.view === view &&\n      this._turboHoveredScreen && hoverPixel && previewImageId && this._turboHoverGraphic?.geometry &&\n      (evt.x - hoverPixel.x) ** 2 + (evt.y - hoverPixel.y) ** 2 <= TURBO_LIMITS.pickRadiusPx ** 2\n      ? new this.ArcGISModules.Graphic({\n        geometry: this._turboHoverGraphic.geometry.clone?.() || this._turboHoverGraphic.geometry,\n        attributes: {\n          image_id: displayedImageId || previewImageId,\n          sequence_id: (displayedImageId && this._turboMetadataCache.get(displayedImageId)?.sequence) ||\n            this._coverageFrameHoverTarget?.sequenceId || this._turboMetadataCache.get(previewImageId)?.sequence,\n          turbo_representative: true,\n          turbo_displayed_preview: !!displayedImageId\n        }\n      })\n      : null);\n\n    const point = (view.toMap(evt) || coveragePreviewAtClick?.geometry) as PreparedMapClick['point'];\n    if (!point) return;\n\n    // A stable regional line still requires nearest-frame resolution below.\n    const regionalPreview = !!coveragePreviewAtClick && !pointPreviewAtClick && !displayedImageId &&\n      view.type === '2d' && view.zoom >= 6 && view.zoom < 14 && hover?.revision !== undefined &&\n      !!hover.sequence && hover.sequence === this._coverageFrameHoverTarget?.sequenceId &&\n      (evt.x - hover.x) ** 2 + (evt.y - hover.y) ** 2 <= TURBO_LIMITS.pickRadiusPx ** 2;\n    const bareRegionalClick = !hover && !coveragePreviewAtClick && !previewImageId && view.type === '2d' &&\n      view.zoom >= 6 && view.zoom < 14 && view.stationary === true && !view.interacting &&\n",
        "    const hover = this._turboHoveredScreen;\n    const currentHover = view.type !== '2d' || hover?.revision === undefined || (hover.view === view &&\n      hover.revision === coverageRevisionAtClick && hover.zoom === view.zoom && view.stationary === true &&\n      !view.interacting && this.turboCoverageLayer?.visible === true);\n    const provisional = !!this._provisionalSceneOwner && this._provisionalSceneOwner === this._turboHoverInfoAbort;\n    const experiment = this._previewClick && view.zoom >= 6 && view.zoom < 10;\n    const target = this._coverageFrameHoverTarget;\n    let visible = displayedImageId;\n    let ready: string | undefined;\n    let pending = false;\n    if (experiment && !pointPreviewAtClick) {\n      visible = undefined;\n      if (hover?.validContext && hover.view === view && hover.revision === coverageRevisionAtClick &&\n          hover.sequence && target?.sequenceId === hover.sequence && hoverPixel &&\n          Math.hypot(evt.x - hover.x, evt.y - hover.y) <= TURBO_LIMITS.pickRadiusPx &&\n          Math.hypot(evt.x - hoverPixel.x, evt.y - hoverPixel.y) <= TURBO_LIMITS.pickRadiusPx &&\n          previewImageId && this._turboHoverGraphic?.geometry && coverageClickCurrent()) {\n        const current = () => view.stationary === true && !view.interacting && hover.zoom === view.zoom &&\n          this.turboCoverageLayer?.visible === true && !!hover.validContext?.();\n        if (current()) {\n          // A provisional card may be visible while the nearer frame is still loading.\n          const shown = displayedImageId || (provisional && !this._turboHoverInfoAbort?.signal.aborted\n            ? visibleImageryHoverId(this.tooltipDiv) : undefined);\n          const valid = (id: string) => {\n            const meta = this._turboMetadataCache.get(id);\n            return !meta?.error && !this._captureAvailability?.reason(id) &&\n              (meta?.sequence == null || String(meta.sequence) === target.sequenceId);\n          };\n          if (shown && valid(shown)) visible = shown;\n          if (!visible) {\n            const id = this._coverageFrameLookup?.peek(view, target.sequenceId, target.location) || target.adaptiveId;\n            if (id && valid(id)) ready = id;\n            else if (!id) pending = !!this._coverageFrameLookup?.hasPending(view, target.sequenceId, target.location);\n          }\n          if (visible || ready || pending) reuseCurrent = current;\n        }\n      }\n    }\n    const canReuse = experiment ? !!reuseCurrent : !provisional && !hover?.previewOnly && currentHover;\n    const coveragePreviewAtClick = pointPreviewAtClick || (canReuse && this.state.turboModeActive && view.zoom < 14 && this.state.jimuMapView?.view === view &&\n      this._turboHoveredScreen && hoverPixel && previewImageId && this._turboHoverGraphic?.geometry &&\n      (evt.x - hoverPixel.x) ** 2 + (evt.y - hoverPixel.y) ** 2 <= TURBO_LIMITS.pickRadiusPx ** 2\n      ? new this.ArcGISModules.Graphic({\n        geometry: this._turboHoverGraphic.geometry.clone?.() || this._turboHoverGraphic.geometry,\n        attributes: {\n          image_id: visible || ready || previewImageId,\n          sequence_id: experiment ? target?.sequenceId : (displayedImageId && this._turboMetadataCache.get(displayedImageId)?.sequence) ||\n            this._coverageFrameHoverTarget?.sequenceId || this._turboMetadataCache.get(previewImageId)?.sequence,\n          turbo_representative: true,\n          turbo_displayed_preview: !!visible, turbo_resolved_preview: !!ready\n        }\n      })\n      : null);\n\n    const point = (view.toMap(evt) || coveragePreviewAtClick?.geometry) as PreparedMapClick['point'];\n    if (!point) return;\n\n    // A stable regional line still requires nearest-frame resolution below.\n    const regionalPreview = !!coveragePreviewAtClick && !pointPreviewAtClick && !visible && !ready &&\n      view.type === '2d' && view.zoom >= 6 && view.zoom < 14 && hover?.revision !== undefined &&\n      !!hover.sequence && hover.sequence === this._coverageFrameHoverTarget?.sequenceId &&\n      (evt.x - hover.x) ** 2 + (evt.y - hover.y) ** 2 <= TURBO_LIMITS.pickRadiusPx ** 2;\n    const bareRegionalClick = !hover && !coveragePreviewAtClick && !previewImageId && view.type === '2d' &&\n      view.zoom >= 6 && view.zoom < 14 && view.stationary === true && !view.interacting &&\n"
      ]
    ]
  ]
];
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const root = fs.realpathSync('.');
const backup = path.join(os.tmpdir(), 'mapillary-18-73-' + hash(root).slice(0,24));
const normalize = data => data.toString('utf8').replace(/\r\n/g,'\n');

function update(data, edits, reverse) {
  let text = normalize(data);
  for (const [i,[oldCode, newCode]] of edits.entries()) {
    const before = reverse ? newCode : oldCode;
    const after = reverse ? oldCode : newCode;
    if (text.split(before).length !== 2) throw Error('Unexpected or ambiguous source block ' + (i+1) + '/' + edits.length);
    text = text.replace(before, () => after);
  }
  return Buffer.from(data.includes('\r\n') ? text.replace(/\n/g,'\r\n') : text);
}

function write(file, expected, data) {
  if (!fs.readFileSync(file).equals(expected)) throw Error('Concurrent edit in ' + file);
  const temp = file + '.' + crypto.randomUUID();
  fs.writeFileSync(temp, data, {flag:'wx',mode:fs.statSync(file).mode & 0o777});
  try { fs.renameSync(temp,file); }
  finally { if (fs.existsSync(temp)) fs.unlinkSync(temp); }
}

function main() {
  const args = process.argv.slice(2);
  if (args.some(arg => !['--check','--undo'].includes(arg))) throw Error('Usage: node preview-click.cjs [--check] [--undo]');
  const undo = args.includes('--undo');
  if (JSON.parse(fs.readFileSync('manifest.json','utf8').replace(/^\uFEFF/,'')).name !== 'mapillary-explorer') throw Error('Run from the Mapillary Explorer widget directory.');
  const saved = fs.existsSync(backup);
  if (undo && !saved) throw Error('No local backup for this widget folder.');
  if (saved && !fs.lstatSync(backup).isDirectory()) throw Error('Invalid backup directory');
  if (!saved && patches.every(([name, edits]) => {
    try {
      const data = fs.readFileSync(path.join(root, name));
      return update(update(data, edits, true), edits, false).equals(data);
    } catch { return false; }
  })) return console.log('Phase 18.73 source already present. No files changed.');
  const changes = [];
  for (const [name, edits] of patches) {
    const file = path.join(root,name);
    if (fs.realpathSync(file) !== file || !fs.lstatSync(file).isFile()) throw Error('Unexpected file path ' + name);
    const current = fs.readFileSync(file);
    const originalFile = path.join(backup,path.basename(name));
    try {
      const original = saved ? fs.readFileSync(originalFile) : current;
      const patched = update(original,edits,false);
      if (normalize(update(patched,edits,true)) !== normalize(original)) throw Error('Patch validation failed');
      if (saved && !current.equals(patched)) throw Error('Later edits detected. Undo newer patches first.');
      changes.push({file,current,originalFile,next:undo ? original : patched});
    } catch(error) { throw Error(name + ' — ' + error.message); }
  }
  if (saved && !undo) return console.log('Phase 18.73 already installed.');
  if (args.includes('--check')) return console.log('Preflight passed for ' + changes.length + ' files.');
  const removeBackup = () => {
    for (const item of changes) {
      if (fs.existsSync(item.originalFile)) fs.unlinkSync(item.originalFile);
    }
    fs.rmdirSync(backup);
  };
  const applied = [];
  if (!undo) fs.mkdirSync(backup,{mode:0o700});
  try {
    if (!undo) for (const item of changes) fs.writeFileSync(item.originalFile,item.current,{mode:0o600,flag:'wx'});
    for (const item of changes) {
      write(item.file,item.current,item.next);
      applied.push(item);
    }
  } catch(error) {
    for (const item of applied.reverse()) write(item.file,item.next,item.current);
    if (!undo) removeBackup();
    throw error;
  }
  if (undo) removeBackup();
  console.log(undo ? 'Phase 18.72 restored.' : 'Phase 18.73 installed. Keep the backup for undo at ' + backup);
}
try { main(); } catch(error) { console.error(error.message); process.exitCode=1; }
