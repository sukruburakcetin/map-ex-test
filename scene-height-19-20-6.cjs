#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const patches = [
  [
    "src/components/InfoBox.tsx",
    [
      [
        " */\nexport class InfoBox extends React.PureComponent<InfoBoxProps, InfoBoxState> {\n static contextType = WidgetLocaleContext;\n declare context: React.ContextType<typeof WidgetLocaleContext>;\n\n  private taskBackRef = React.createRef<HTMLButtonElement>();\n  private pageScroll: Partial<Record<InfoBoxPage, number>> = {};\n  private showPage = (page: InfoBoxPage, returnTo?: InfoBoxPage, revealPanel = false) => {\n    if (this.state.page === 'cloud-sources' && page !== 'cloud-sources' && this.props.pointCloudSceneFocus?.preview) this.props.onPreviewSourceHeight?.();\n    if (this.state.page === 'cloud-tools' && page !== 'cloud-tools' && this.props.lassoDepthPicking) {\n      this.props.onToggleLassoDepthPick?.();\n    }\n    const scroll = this.scrollContainerRef.current;\n    if (scroll) this.pageScroll[this.state.page] = scroll.scrollTop;\n    this.setState({ page, detailsOpen: revealPanel || this.state.detailsOpen, sliderDragValue: null, sliderDragWidthValue: null }, () => {\n      const viewport = this.scrollContainerRef.current;\n      const focus = returnTo ? viewport?.querySelector<HTMLButtonElement>(`[data-task-page=\"${returnTo}\"]`) :\n",
        " */\nexport class InfoBox extends React.PureComponent<InfoBoxProps, InfoBoxState> {\n static contextType = WidgetLocaleContext;\n declare context: React.ContextType<typeof WidgetLocaleContext>;\n\n  private taskBackRef = React.createRef<HTMLButtonElement>();\n  private pageScroll: Partial<Record<InfoBoxPage, number>> = {};\n  private showPage = (page: InfoBoxPage, returnTo?: InfoBoxPage, revealPanel = false) => {\n    if (this.state.page === 'cloud-sources' && page !== 'cloud-sources') this.props.onPreviewSourceHeight?.(true);\n    if (this.state.page === 'cloud-tools' && page !== 'cloud-tools' && this.props.lassoDepthPicking) {\n      this.props.onToggleLassoDepthPick?.();\n    }\n    const scroll = this.scrollContainerRef.current;\n    if (scroll) this.pageScroll[this.state.page] = scroll.scrollTop;\n    this.setState({ page, detailsOpen: revealPanel || this.state.detailsOpen, sliderDragValue: null, sliderDragWidthValue: null }, () => {\n      const viewport = this.scrollContainerRef.current;\n      const focus = returnTo ? viewport?.querySelector<HTMLButtonElement>(`[data-task-page=\"${returnTo}\"]`) :\n"
      ]
    ]
  ],
  [
    "src/components/types.ts",
    [
      [
        "  isViewshedMode?: boolean;\n  onToggleViewshedMode?: () => void;\n  onClearViewshed?: () => void;\n  onToggleSightMode?: () => void;\n  onClearSight?: () => void;\n  pointCloudVisible?: boolean;\n  pointCloudCatalog?: { imageId?: string; entries: import(\"../utils/pointCloudUtils\").PointCloudCatalogEntry[]; searching: boolean; partial: boolean };\n  onLoadRemainingPointCloud?: () => void;\n  onPreviewSourceHeight?: () => void;\n  onFocusPointCloudCluster?: (key: string) => void;\n  pointCloudSceneFocus?: { mode: 'photo' | 'selection' | 'cluster'; clusterKey?: string; lowHeight?: number; preview?: boolean; count: number };\n  pointCloudLassoCount?: number;\n  lassoDepth?: LassoDepthSummary;\n  hasLassoDrawing?: boolean;\n  lassoSelectionCount?: number;\n  lassoDepthPicking?: boolean;\n  onToggleLassoDepthPick?: () => void;\n",
        "  isViewshedMode?: boolean;\n  onToggleViewshedMode?: () => void;\n  onClearViewshed?: () => void;\n  onToggleSightMode?: () => void;\n  onClearSight?: () => void;\n  pointCloudVisible?: boolean;\n  pointCloudCatalog?: { imageId?: string; entries: import(\"../utils/pointCloudUtils\").PointCloudCatalogEntry[]; searching: boolean; partial: boolean };\n  onLoadRemainingPointCloud?: () => void;\n  onPreviewSourceHeight?: (restoreOnly?: boolean) => void;\n  onFocusPointCloudCluster?: (key: string) => void;\n  pointCloudSceneFocus?: { mode: 'photo' | 'selection' | 'cluster'; clusterKey?: string; lowHeight?: number; preview?: boolean; count: number };\n  pointCloudLassoCount?: number;\n  lassoDepth?: LassoDepthSummary;\n  hasLassoDrawing?: boolean;\n  lassoSelectionCount?: number;\n  lassoDepthPicking?: boolean;\n  onToggleLassoDepthPick?: () => void;\n"
      ]
    ]
  ],
  [
    "src/features/point-cloud/PointCloudMapLayer.ts",
    [
      [
        "\n  /** Mark the scene busy before synchronous feature preparation, preserving hover gating. */\n  beginUpdate(): number { this.clearHover(); this.editing = true; return ++this.request; }\n\n  /** Reject queued work on view transfer without changing layer/index identity yet.\n   * In-flight applyEdits cannot be aborted; confirmation reconciliation still uses\n   * the live layer/result/view predicate, exactly as before this extraction.\n   */\n  invalidate(): void { this.releaseMarker(); ++this.request; }\n\n  /** Resolve filtered viewer indices to confirmed SDK ObjectIDs; omit unconfirmed points.\n   * originalIndex + 1 is a logical ID, while an assigned ObjectID may differ.\n   */\n  objectIds(indices: readonly number[]): number[] {\n    return indices.map(index => this.viewerObjectIds[index]).filter(Number.isFinite);\n  }\n\n",
        "\n  /** Mark the scene busy before synchronous feature preparation, preserving hover gating. */\n  beginUpdate(): number { this.clearHover(); this.editing = true; return ++this.request; }\n\n  /** Reject queued work on view transfer without changing layer/index identity yet.\n   * In-flight applyEdits cannot be aborted; confirmation reconciliation still uses\n   * the live layer/result/view predicate, exactly as before this extraction.\n   */\n  invalidate(): void { this.originalHeights = undefined; this.releaseMarker(); ++this.request; }\n\n  /** Resolve filtered viewer indices to confirmed SDK ObjectIDs; omit unconfirmed points.\n   * originalIndex + 1 is a logical ID, while an assigned ObjectID may differ.\n   */\n  objectIds(indices: readonly number[]): number[] {\n    return indices.map(index => this.viewerObjectIds[index]).filter(Number.isFinite);\n  }\n\n"
      ],
      [
        "    else if (typeof filtered === 'number') index = filtered;\n    else if (typeof objectId === 'number') index = this.viewerObjectIds.indexOf(objectId);\n    else return -1;\n    const confirmed = this.viewerObjectIds[index];\n    return Number.isInteger(index) && Number.isFinite(confirmed) &&\n      (objectId == null || objectId === confirmed) ? index : -1;\n  }\n\n  /** Replace/reuse a layer, then serialize delete/update/add edits in 5,000-point chunks.\n   * Confirmation records from a superseded update still reconcile into the same\n   * live layer before the newest queued diff runs. Only the newest request may\n   * clear busy state, restore lasso feedback, notify errors or show a toast.\n   */\n  update(input: PointCloudMapUpdate<V, R>): void {\n    const { view, result, features, renderer: activeRenderer, request: renderRequest, silent } = input;\n    // 1. Initialize layer completely EMPTY to prevent UI lockup\n    const map = view.map!;\n    const reuse = this.currentLayer && !this.currentLayer.destroyed && this.currentView === view && this.currentMap === map;\n    const layer: L = reuse ? this.currentLayer as L : this.dependencies.createLayer(pointCloudMapLayerProperties(activeRenderer, input.definitionExpression, this.currentLayer?.visible));\n\n    layer.legendEnabled = false;\n    this.dependencies.onSummary(result, features.length);\n",
        "    else if (typeof filtered === 'number') index = filtered;\n    else if (typeof objectId === 'number') index = this.viewerObjectIds.indexOf(objectId);\n    else return -1;\n    const confirmed = this.viewerObjectIds[index];\n    return Number.isInteger(index) && Number.isFinite(confirmed) &&\n      (objectId == null || objectId === confirmed) ? index : -1;\n  }\n\n  private originalHeights?: PointCloudFeature[];\n\n  /** Apply a reversible scene-only translation through the same serialized edits as a crop.\n   * Only confirmed IDs in the isolated source participate. Keep unrounded original geometry.\n   */\n  previewHeight(ids?: ReadonlySet<number>, shift = 0): Promise<boolean> {\n    const layer = this.currentLayer, view = this.currentView;\n    if (!layer || !view || layer.destroyed || view.destroyed || this.dependencies.readView() !== view ||\n        view.map !== this.currentMap || !Number.isFinite(shift)) return Promise.resolve(false);\n    if (ids) {\n      if (this.editing || this.originalHeights || !ids.size) return Promise.resolve(false);\n      const originals: PointCloudFeature[] = [];\n      for (const feature of this.features.values()) {\n        if (ids.has(feature.attributes.ObjectID) && Number.isFinite(feature.geometry?.z)) originals.push(feature);\n      }\n      if (originals.length !== ids.size) return Promise.resolve(false);\n      this.originalHeights = originals;\n    }\n    const originals = this.originalHeights;\n    if (!originals) return Promise.resolve(false);\n    const request = this.beginUpdate();\n    const live = () => this.currentLayer === layer && !layer.destroyed && !view.destroyed &&\n      this.currentView === view && view.map === this.currentMap && this.dependencies.readView() === view;\n    const current = () => request === this.request && live();\n    const write = async (delta: number) => {\n      for (let start = 0; start < originals.length; start += 5000) {\n        if (!current()) return false;\n        const chunk = originals.slice(start, start + 5000).map(point => delta === 0 ? point : {\n          ...point, geometry: { ...point.geometry, z: point.geometry.z + delta }\n        });\n        const { updateFeatureResults } = await this.dependencies.applyEdits(layer, { updateFeatures: chunk });\n        if (!live()) return false;\n        let failed = false;\n        chunk.forEach((point, index) => {\n          const ack = updateFeatureResults?.[index];\n          if (!ack || ack.error || ack.objectId !== point.attributes.ObjectID) failed = true;\n          else this.features.set(point.attributes.originalIndex + 1, point);\n        });\n        if (failed) throw new Error('Incomplete height preview edit');\n        if (start + chunk.length < originals.length) await this.dependencies.yieldEdits();\n      }\n      return current();\n    };\n    const job = this.task.catch(() => {}).then(async () => {\n      try {\n        const ok = await write(shift);\n        if (ok && !ids) this.originalHeights = undefined;\n        return ok;\n      } catch {\n        // A partial SDK response can contain both successful and rejected edits.\n        if (current()) {\n          try { if (await write(0)) this.originalHeights = undefined; }\n          catch { if (current()) this.dependencies.onError(new Error('Some point features could not be updated. Retry the cloud display.')); }\n        }\n        return false;\n      } finally {\n        if (current()) this.editing = false;\n      }\n    });\n    this.task = job.then(() => {});\n    return job;\n  }\n\n  /** Replace/reuse a layer, then serialize delete/update/add edits in 5,000-point chunks.\n   * Confirmation records from a superseded update still reconcile into the same\n   * live layer before the newest queued diff runs. Only the newest request may\n   * clear busy state, restore lasso feedback, notify errors or show a toast.\n   */\n  update(input: PointCloudMapUpdate<V, R>): void {\n    this.originalHeights = undefined; // Full updates diff against confirmed (possibly translated) Z values.\n    const { view, result, features, renderer: activeRenderer, request: renderRequest, silent } = input;\n    // 1. Initialize layer completely EMPTY to prevent UI lockup\n    const map = view.map!;\n    const reuse = this.currentLayer && !this.currentLayer.destroyed && this.currentView === view && this.currentMap === map;\n    const layer: L = reuse ? this.currentLayer as L : this.dependencies.createLayer(pointCloudMapLayerProperties(activeRenderer, input.definitionExpression, this.currentLayer?.visible));\n\n    layer.legendEnabled = false;\n    this.dependencies.onSummary(result, features.length);\n"
      ]
    ]
  ],
  [
    "src/features/point-cloud/PointCloudStatusSection.tsx",
    [
      [
        "      <bdi>#{loaded[active].number}</bdi>\n      <button style={control} type=\"button\" aria-label={owned('Isolate in Scene') + ' \u00b7 ' + t('featureNextPage')} disabled={busy || !isolate || active === loaded.length - 1} onClick={() => step(1)}>{next}</button>\n    </div>}\n    {active >= 0 && focus && <div style={{marginBottom:4}}>\n      {owned('In area: {value0} points', {value0: focus.count.toLocaleString(formatLocale)})}\n      {!!total && <div>{(focus.count/total).toLocaleString(formatLocale,{style:'percent',maximumFractionDigits:1})} \u00b7 {owned('of retained points')}</div>}\n      {focus.lowHeight !== undefined && Math.abs(focus.lowHeight) >= 1 && <React.Fragment>\n        <div>{owned('Low height (5%): {value0} m', {value0: focus.lowHeight.toLocaleString(formatLocale,{maximumFractionDigits:1})})}</div>\n        {preview && <button type=\"button\" aria-pressed={!!focus.preview} style={{...control,width:'100%'}} onClick={preview}>\n          {owned(focus.preview ? 'Restore height' : 'Preview at ground')}\n        </button>}\n        <small>{owned('Approximate only. Do not measure in preview.')}</small>\n      </React.Fragment>}\n    </div>}\n    <React.Fragment>\n      {catalog.searching && <div>{owned('Searching for related reconstructions\u2026')}</div>}\n      {catalog.partial && <div>{owned('Discovery or loading was incomplete. Check the entries below.')}</div>}\n",
        "      <bdi>#{loaded[active].number}</bdi>\n      <button style={control} type=\"button\" aria-label={owned('Isolate in Scene') + ' \u00b7 ' + t('featureNextPage')} disabled={busy || !isolate || active === loaded.length - 1} onClick={() => step(1)}>{next}</button>\n    </div>}\n    {active >= 0 && focus && <div style={{marginBottom:4}}>\n      {owned('In area: {value0} points', {value0: focus.count.toLocaleString(formatLocale)})}\n      {!!total && <div>{(focus.count/total).toLocaleString(formatLocale,{style:'percent',maximumFractionDigits:1})} \u00b7 {owned('of retained points')}</div>}\n      {focus.lowHeight !== undefined && Math.abs(focus.lowHeight) >= 1 && <React.Fragment>\n        <div>{owned('Low height (5%): {value0} m', {value0: focus.lowHeight.toLocaleString(formatLocale,{maximumFractionDigits:1})})}</div>\n        {preview && <button type=\"button\" aria-pressed={!!focus.preview} style={{...control,width:'100%'}} onClick={() => preview()}>\n          {owned(focus.preview ? 'Restore height' : 'Preview at ground')}\n        </button>}\n        <small>{owned('Approximate only. Do not measure in preview.')}</small>\n      </React.Fragment>}\n    </div>}\n    <React.Fragment>\n      {catalog.searching && <div>{owned('Searching for related reconstructions\u2026')}</div>}\n      {catalog.partial && <div>{owned('Discovery or loading was incomplete. Check the entries below.')}</div>}\n"
      ]
    ]
  ],
  [
    "src/runtime/widget.tsx",
    [
      [
        "      groundHeight: this._groundMode ? POINT_CLOUD_CONFIG.GROUND_MODE_HEIGHT_M : undefined,\n      focusExpression: this.state.pointCloudPrevious ? undefined : this._pointCloudFocusExpression,\n    }), pointCloudDisplayExpression);\n    this._pointCloudAdaptiveDisplay.update();\n  };\n\n  private _pointCloudFocusExpression?: string;\n\n  // Temporary display offset only. No edits to reconstruction, crop, calibration or export.\n  private sourceHeightPreview?: { layer: __esri.FeatureLayer; offset: number };\n  private restoreSourceHeight = () => {\n    const saved = this.sourceHeightPreview;\n    if (!saved) return;\n    this.sourceHeightPreview = undefined;\n    if (!saved.layer.destroyed) saved.layer.elevationInfo.offset = saved.offset;\n    this._pointCloudMapLayer?.clearHover();\n  };\n\n  private previewSourceHeight = () => {\n    const focus = this.state.pointCloudSceneFocus;\n    const owner = this._pointCloudMapLayer;\n    const layer = owner?.layer;\n    if (this.sourceHeightPreview && focus?.preview) {\n      this.restoreSourceHeight();\n      this.setState({ pointCloudSceneFocus: { ...focus, preview: false } });\n      return;\n    }\n    if (focus?.mode !== \"cluster\" || focus.lowHeight === undefined || !Number.isFinite(focus.lowHeight)\n      || !layer || layer.destroyed || owner?.updating || owner?.view !== this.state.jimuMapView?.view\n      || this.state.pointCloudPrevious || this.state.pointCloudLoading || layer.elevationInfo?.mode !== \"relative-to-ground\") return;\n    if (this.sourceHeightPreview) this.restoreSourceHeight();\n    else {\n      const offset = layer.elevationInfo.offset ?? 0;\n      this.sourceHeightPreview = { layer, offset };\n      layer.elevationInfo.offset = offset - focus.lowHeight;\n      owner?.clearHover();\n    }\n    this.setState({ pointCloudSceneFocus: { ...focus, preview: !!this.sourceHeightPreview } });\n  };\n\n  private clearPointCloudSceneFocus = () => {\n    this.restoreSourceHeight();\n    if (!this._pointCloudFocusExpression) return;\n    this._pointCloudFocusExpression = undefined;\n    this.setState({ pointCloudSceneFocus: undefined });\n    this.updatePointCloudDisplay();\n",
        "      groundHeight: this._groundMode ? POINT_CLOUD_CONFIG.GROUND_MODE_HEIGHT_M : undefined,\n      focusExpression: this.state.pointCloudPrevious ? undefined : this._pointCloudFocusExpression,\n    }), pointCloudDisplayExpression);\n    this._pointCloudAdaptiveDisplay.update();\n  };\n\n  private _pointCloudFocusExpression?: string;\n\n  private sourceHeightPreview?: { focus: string };\n  private restoreSourceHeight = () => {\n    if (!this.sourceHeightPreview) return;\n    this.sourceHeightPreview = undefined;\n    void this._pointCloudMapLayer?.previewHeight();\n  };\n\n  private previewSourceHeight = (restoreOnly = false) => {\n    const focus = this.state.pointCloudSceneFocus;\n    const owner = this._pointCloudMapLayer;\n    if (this.sourceHeightPreview) {\n      this.restoreSourceHeight();\n      if (focus?.preview) this.setState({ pointCloudSceneFocus: { ...focus, preview: false } });\n      return;\n    }\n    if (restoreOnly || focus?.mode !== \"cluster\" || !focus.clusterKey || focus.lowHeight === undefined ||\n        !Number.isFinite(focus.lowHeight) || !owner?.layer || owner.updating ||\n        owner.view !== this.state.jimuMapView?.view || this.state.pointCloudPrevious || this.state.pointCloudLoading) return;\n    const result = this._pointCloudAcquisition.result;\n    if (!result || result.imageId !== this.state.imageId) return;\n    const source = result.reconstructions?.findIndex(entry => entry.key === focus.clusterKey) ?? -1;\n    if (source < 0) return;\n    const indices: number[] = [];\n    this._filteredPointCloudPoints.forEach((p, i) => { if (p.sourceCluster === source) indices.push(i); });\n    const ids = new Set(owner.objectIds(indices));\n    if (!ids.size || ids.size !== focus.count) {\n      this.showToast(this._owned(\"Wait for the current point cloud to finish drawing.\"), 3500);\n      return;\n    }\n    const ticket = this.sourceHeightPreview = { focus: focus.clusterKey };\n    void owner.previewHeight(ids, -focus.lowHeight).then(applied => {\n      if (this.sourceHeightPreview !== ticket) return;\n      if (!applied || owner !== this._pointCloudMapLayer || result !== this._pointCloudAcquisition.result ||\n          this.state.pointCloudSceneFocus?.clusterKey !== ticket.focus || this.state.pointCloudPrevious) {\n        this.restoreSourceHeight();\n        if (!applied && !this._startupDisposed) this.showToast(this._owned(\"Failed\") + \" \u00b7 \" + this._t(\"uiRetry\"), 4000);\n        return;\n      }\n      this.setState({ pointCloudSceneFocus: { ...focus, preview: true } });\n    });\n  };\n\n  private clearPointCloudSceneFocus = () => {\n    this.restoreSourceHeight();\n    if (!this._pointCloudFocusExpression) return;\n    this._pointCloudFocusExpression = undefined;\n    this.setState({ pointCloudSceneFocus: undefined });\n    this.updatePointCloudDisplay();\n"
      ]
    ]
  ]
];
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const root = fs.realpathSync('.');
const backup = path.join(root, 'mapillary-scene-height-19-20-6-' + hash(root).slice(0,24));
const normalize = data => data.toString('utf8').replace(/\r\n/g,'\n');

function update(data, edits, reverse) {
  let text = normalize(data);
  for (const [oldCode, newCode] of edits) {
    const before = reverse ? newCode : oldCode;
    const after = reverse ? oldCode : newCode;
    if (text.split(before).length !== 2) throw Error('Unexpected or ambiguous source block');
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
  if (args.some(arg => !['--check','--undo'].includes(arg))) throw Error('Usage: node scene-height-19-20-6.cjs [--check] [--undo]');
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
  })) return console.log('Phase 19.20.6 scene height source already present. No files changed.');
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
  if (saved && !undo) return console.log('Phase 19.20.6 scene height already installed.');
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
  console.log(undo ? 'Phase 19.20.5 restored.' : 'Phase 19.20.6 scene height installed. Keep the backup for undo at ' + backup);
}
try { main(); } catch(error) { console.error(error.message); process.exitCode=1; }
