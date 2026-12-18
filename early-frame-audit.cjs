#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const patches = [
  [
    "src/features/coverage/nearbySequenceFrame.ts",
    [
      [
        "interface TileSource {\n  layer: ImageLayer;\n  index?: { visitIndices(bbox: TurboBbox, signal: AbortSignal, visit: (index: number) => void): Promise<void> };\n}\nexport interface NearbyFrameDependencies {\n  promotionSignal?: AbortSignal;\n  acceptedAt?: () => number | undefined;\n  reportTiming?: (stage: 'frameFirstCandidate' | 'frameConfirmWait' | 'clickExtensionWait' | 'frameAgeAtPromotion' | 'frameBudgetAtPromotion' | 'frameRemainingWait' | 'regionalTileLoad' | 'regionalTileScan' | 'regionalCandidateSelection' | 'regionalSpatialScan', elapsed: number) => void;\n  /** Apply the same active coverage constraints before accepting a nearby frame. */\n  matches?: (properties: Record<string, any>) => boolean;\n",
        "interface TileSource {\n  layer: ImageLayer;\n  index?: { visitIndices(bbox: TurboBbox, signal: AbortSignal, visit: (index: number) => void): Promise<void> };\n}\nexport interface NearbyFrameDependencies {\n  reportEarlyFrame?: (sample: Record<string, unknown>) => void;\n  promotionSignal?: AbortSignal;\n  acceptedAt?: () => number | undefined;\n  reportTiming?: (stage: 'frameFirstCandidate' | 'frameConfirmWait' | 'clickExtensionWait' | 'frameAgeAtPromotion' | 'frameBudgetAtPromotion' | 'frameRemainingWait' | 'regionalTileLoad' | 'regionalTileScan' | 'regionalCandidateSelection' | 'regionalSpatialScan', elapsed: number) => void;\n  /** Apply the same active coverage constraints before accepting a nearby frame. */\n  matches?: (properties: Record<string, any>) => boolean;\n"
      ],
      [
        "  const abort = () => controller.abort();\n  signal.addEventListener('abort', abort, { once: true });\n  // Observe priority promotion separately\n  // from the consumer's joinedFrameWait, which begins after click checks.\n  const promotion = dependencies.reportTiming ? dependencies.promotionSignal : undefined;\n  const began = promotion || dependencies.acceptedAt ? performance.now() : 0;\n  let promotedAt: number | undefined;\n  const promoted = () => {\n    if (signal.aborted) return;\n    promotedAt = performance.now();\n    const age = promotedAt - began;\n",
        "  const abort = () => controller.abort();\n  signal.addEventListener('abort', abort, { once: true });\n  // Observe priority promotion separately\n  // from the consumer's joinedFrameWait, which begins after click checks.\n  const promotion = dependencies.reportTiming ? dependencies.promotionSignal : undefined;\n  const audit = dependencies.reportEarlyFrame;\n  type Hit = { id: string; at: number; distance: number; center: boolean };\n  let initial: Hit | undefined, near400: Hit | undefined, near100: Hit | undefined;\n  let firstSourceAt: number | undefined, centerSourceAt: number | undefined;\n  let loads = 0, sources = 0;\n  const began = audit || promotion || dependencies.acceptedAt ? performance.now() : 0;\n  let promotedAt: number | undefined;\n  const promoted = () => {\n    if (signal.aborted) return;\n    promotedAt = performance.now();\n    const age = promotedAt - began;\n"
      ],
      [
        "      check();\n      const started = dependencies.reportTiming ? performance.now() : 0;\n      let source: TileSource | null;\n      const center = tile[0] === cx && tile[1] === cy;\n      if (center) centerPending = true;\n      pending++;\n      try { source = await cancellable(dependencies.load(tile, controller.signal), controller.signal); }\n      finally { pending--; if (center) centerPending = false; }\n      check();\n      const loaded = dependencies.reportTiming ? performance.now() : 0;\n      dependencies.reportTiming?.('regionalTileLoad', loaded - started);\n      if (!source) return;\n      const [tx, ty, z] = tile, n = 2 ** z;\n      const memberships = nearbyMembers.get(source.layer);\n      const cached = memberships?.get(sequenceId);\n      let found: number[] | undefined = cached || source.index ? undefined : [];\n      let selectionMs = 0;\n",
        "      check();\n      const started = dependencies.reportTiming ? performance.now() : 0;\n      let source: TileSource | null;\n      const center = tile[0] === cx && tile[1] === cy;\n      if (center) centerPending = true;\n      if (audit) loads++;\n      pending++;\n      try { source = await cancellable(dependencies.load(tile, controller.signal), controller.signal); }\n      finally { pending--; if (center) centerPending = false; }\n      check();\n      const loaded = audit || dependencies.reportTiming ? performance.now() : 0;\n      dependencies.reportTiming?.('regionalTileLoad', loaded - started);\n      if (!source) return;\n      if (audit) {\n        sources++;\n        firstSourceAt ??= loaded;\n        if (center) centerSourceAt = loaded;\n      }\n      const [tx, ty, z] = tile, n = 2 ** z;\n      const memberships = nearbyMembers.get(source.layer);\n      const cached = memberships?.get(sequenceId);\n      let found: number[] | undefined = cached || source.index ? undefined : [];\n      let selectionMs = 0;\n"
      ],
      [
        "          if (!boxes.some(box => lon >= box[0] && lon <= box[2] && lat >= box[1] && lat <= box[3])) return;\n          const distance = dependencies.distance(location.lat, location.lon, lat, lon);\n          if (distance <= radius && distance < best) {\n            best = distance;\n            nearest = String(props.id);\n            if (promotion && !first && !promotion.aborted) first = { id: nearest, at: performance.now() };\n          }\n        } finally {\n          if (dependencies.reportTiming) selectionMs += performance.now() - selecting;\n        }\n",
        "          if (!boxes.some(box => lon >= box[0] && lon <= box[2] && lat >= box[1] && lat <= box[3])) return;\n          const distance = dependencies.distance(location.lat, location.lon, lat, lon);\n          if (distance <= radius && distance < best) {\n            best = distance;\n            nearest = String(props.id);\n            if (audit && (!initial || (!near400 && distance <= 400) || (!near100 && distance <= 100))) {\n              const hit = { id: nearest, at: performance.now(), distance, center };\n              initial ??= hit;\n              if (distance <= 400) near400 ??= hit;\n              if (distance <= 100) near100 ??= hit;\n            }\n            if (promotion && !first && !promotion.aborted) first = { id: nearest, at: performance.now() };\n          }\n        } finally {\n          if (dependencies.reportTiming) selectionMs += performance.now() - selecting;\n        }\n"
      ],
      [
        "    dependencies.reportTiming?.('clickExtensionWait', performance.now() - extensionStart);\n    dependencies.reportPick?.(nearest ? 'clickExtensionRecovered' : 'clickExtensionMiss');\n  } else if (grace && nearest) dependencies.reportPick?.('regionalGraceRecovered');\n  if (grace && !nearest) timedOut = true;\n  if (timedOut) dependencies.reportPick?.(nearest ? 'regionalDeadlineWithCandidate' : 'regionalDeadlineMiss');\n  if (!nearest && timedOut) throw new DOMException(\"Nearby image tiles did not finish in time\", \"TimeoutError\");\n  if (!nearest && tileError) throw tileError;\n  if (first && nearest && !promotion?.aborted && !signal.aborted) {\n    dependencies.reportTiming?.('frameFirstCandidate', first.at - began);\n    dependencies.reportTiming?.('frameConfirmWait', performance.now() - first.at);\n",
        "    dependencies.reportTiming?.('clickExtensionWait', performance.now() - extensionStart);\n    dependencies.reportPick?.(nearest ? 'clickExtensionRecovered' : 'clickExtensionMiss');\n  } else if (grace && nearest) dependencies.reportPick?.('regionalGraceRecovered');\n  if (grace && !nearest) timedOut = true;\n  if (timedOut) dependencies.reportPick?.(nearest ? 'regionalDeadlineWithCandidate' : 'regionalDeadlineMiss');\n  if (audit && !signal.aborted) {\n    const end = performance.now();\n    const accepted = dependencies.acceptedAt?.();\n    // Holding a pending lookup during tool checks does not yet confirm a click.\n    const origin = accepted ?? began;\n    const elapsed = (at: number) => Math.round(Math.max(0, at - origin) * 10) / 10;\n    const compare = (hit?: Hit) => hit && ({\n      waitMs: elapsed(hit.at), availableAtJoin: accepted != null && hit.at <= accepted,\n      remainingMs: Math.round(Math.max(0, end - Math.max(origin, hit.at)) * 10) / 10,\n      center: hit.center, distanceM: Math.round(hit.distance), sameFrame: hit.id === nearest,\n      extraDistanceM: Math.round(hit.distance - best)\n    });\n    audit({\n      kind: accepted != null ? 'joined' : dependencies.promotionSignal ? 'hover' : 'direct',\n      outcome: nearest ? 'hit' : timedOut ? 'timeout' : tileError ? 'error' : 'miss',\n      timedOut, loads, sources, totalMs: elapsed(end),\n      firstSourceMs: firstSourceAt == null ? undefined : elapsed(firstSourceAt),\n      centerSourceMs: centerSourceAt == null ? undefined : elapsed(centerSourceAt),\n      finalDistanceM: nearest ? Math.round(best) : undefined,\n      first: compare(initial), within400: compare(near400), within100: compare(near100)\n    });\n  }\n  if (!nearest && timedOut) throw new DOMException(\"Nearby image tiles did not finish in time\", \"TimeoutError\");\n  if (!nearest && tileError) throw tileError;\n  if (first && nearest && !promotion?.aborted && !signal.aborted) {\n    dependencies.reportTiming?.('frameFirstCandidate', first.at - began);\n    dependencies.reportTiming?.('frameConfirmWait', performance.now() - first.at);\n"
      ]
    ]
  ],
  [
    "src/features/imagery/SequenceDiagnostics.ts",
    [
      [
        "  }\n  // The page resource buffer often fills before exploration begins. Keep only\n  // bounded numeric samples, even when observing credential-bearing fetches.\n  readonly densityEnabled = typeof window !== 'undefined' &&\n    new URLSearchParams(window.location?.search ?? '').get('mlyDensity') === '1';\n  private densityRows: Record<string, unknown>[] = [];\n  private densityByGraphic = new WeakMap<object, Record<string, unknown>>();\n  readonly frameForDensity = (graphic: object) => {\n    const row = this.densityByGraphic.get(graphic);\n    if (!row) return;\n",
        "  }\n  // The page resource buffer often fills before exploration begins. Keep only\n  // bounded numeric samples, even when observing credential-bearing fetches.\n  readonly densityEnabled = typeof window !== 'undefined' &&\n    new URLSearchParams(window.location?.search ?? '').get('mlyDensity') === '1';\n  private earlyFrames: Record<string, unknown>[] = [];\n  readonly reportEarlyFrame = (sample: Record<string, unknown>) => {\n    if (!this.stopped) keep(this.earlyFrames, sample, 256);\n  };\n  private densityRows: Record<string, unknown>[] = [];\n  private densityByGraphic = new WeakMap<object, Record<string, unknown>>();\n  readonly frameForDensity = (graphic: object) => {\n    const row = this.densityByGraphic.get(graphic);\n    if (!row) return;\n"
      ],
      [
        "            worst: samples.sort((a,b) => b.durationMs - a.durationMs).slice(0, 12) };\n        })\n      },\n      sdkDiagnostics: { version: 1, minimumSpanMs: 1, syncCalls: Object.fromEntries(\n        Object.entries(this.callStats).map(([action, stats]) => [action, { ...stats }])) },\n      frameDiagnostics: { lookbackMs: 500, actionCounts: { ...this.actionCounts } },\n      hoverSlot: this.hoverSlot,\n      sequenceFirst: this.sequenceFirst,\n      geoPreviewEnabled: this.geoPreviewEnabled,\n      geoComparisonEnabled: this.geoEnabled,\n",
        "            worst: samples.sort((a,b) => b.durationMs - a.durationMs).slice(0, 12) };\n        })\n      },\n      sdkDiagnostics: { version: 1, minimumSpanMs: 1, syncCalls: Object.fromEntries(\n        Object.entries(this.callStats).map(([action, stats]) => [action, { ...stats }])) },\n      earlyFrames: this.earlyFrames.map(row => ({ ...row })),\n      frameDiagnostics: { lookbackMs: 500, actionCounts: { ...this.actionCounts } },\n      hoverSlot: this.hoverSlot,\n      sequenceFirst: this.sequenceFirst,\n      geoPreviewEnabled: this.geoPreviewEnabled,\n      geoComparisonEnabled: this.geoEnabled,\n"
      ],
      [
        "  get geoPreviewEnabled() { return !!this.trace?.geoPreviewEnabled; }\n  get probeGeo() { return this.trace?.geoProbeEnabled ? this.trace.probeGeo : undefined; }\n  get isolateSceneHover() { return this.host.sceneTrial === 'lineOff' || this.trace?.isolateSceneHover === true; }\n  get probeCoverage() { return this.trace?.nativeProbeEnabled ? this.trace.probeCoverage : undefined; }\n  get pointerTiming() { return this.trace?.pointerTiming; }\n  get reportRegionalTiming() { return this.trace?.reportTileTiming; }\n  get reportPointTiming() { return this.trace?.reportTileTiming; }\n  get deferHoverDestroy() { return this.trace?.deferHoverDestroy === true; }\n  get measureHighlight() { return this.trace?.measureHighlight; }\n  get tileSlice() { return this.trace?.tileSlice; }\n",
        "  get geoPreviewEnabled() { return !!this.trace?.geoPreviewEnabled; }\n  get probeGeo() { return this.trace?.geoProbeEnabled ? this.trace.probeGeo : undefined; }\n  get isolateSceneHover() { return this.host.sceneTrial === 'lineOff' || this.trace?.isolateSceneHover === true; }\n  get probeCoverage() { return this.trace?.nativeProbeEnabled ? this.trace.probeCoverage : undefined; }\n  get pointerTiming() { return this.trace?.pointerTiming; }\n  get reportEarlyFrame() { return this.trace?.reportEarlyFrame; }\n  get reportRegionalTiming() { return this.trace?.reportTileTiming; }\n  get reportPointTiming() { return this.trace?.reportTileTiming; }\n  get deferHoverDestroy() { return this.trace?.deferHoverDestroy === true; }\n  get measureHighlight() { return this.trace?.measureHighlight; }\n  get tileSlice() { return this.trace?.tileSlice; }\n"
      ]
    ]
  ],
  [
    "src/runtime/widget.tsx",
    [
      [
        "    });\n    const canHandoff = hover && view ? () => signal.aborted && this.state.turboModeActive &&\n      this.state.jimuMapView?.view === view && view.stationary !== false && !view.destroyed &&\n      this.turboCoverageLayer?.visible !== false && token === this.accessToken &&\n      this._turboRequestCount === revision : undefined;\n    return findNearbySequenceFrame(sequenceId, clickPoint, signal, {\n      boxes: turboFootprintBboxes,\n      tiles: turboTiles,\n      distance: distanceMeters,\n      allowLateHover: () => !!hover && !!foreground && !foreground.aborted && !signal.aborted &&\n        view?.stationary === true && !view.interacting && this.state.turboModeActive &&\n",
        "    });\n    const canHandoff = hover && view ? () => signal.aborted && this.state.turboModeActive &&\n      this.state.jimuMapView?.view === view && view.stationary !== false && !view.destroyed &&\n      this.turboCoverageLayer?.visible !== false && token === this.accessToken &&\n      this._turboRequestCount === revision : undefined;\n    const zoom = view?.zoom, mode = view?.type;\n    const audit = zoom != null && zoom >= 6 && zoom < 10 ? this._sequenceDiagnostics?.reportEarlyFrame : undefined;\n    return findNearbySequenceFrame(sequenceId, clickPoint, signal, {\n      reportEarlyFrame: audit ? sample => audit({ mode, zoom, ...sample }) : undefined,\n      boxes: turboFootprintBboxes,\n      tiles: turboTiles,\n      distance: distanceMeters,\n      allowLateHover: () => !!hover && !!foreground && !foreground.aborted && !signal.aborted &&\n        view?.stationary === true && !view.interacting && this.state.turboModeActive &&\n"
      ]
    ]
  ]
];
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const root = fs.realpathSync('.');
const backup = path.join(os.tmpdir(), 'mapillary-18-74-' + hash(root).slice(0,24));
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
  if (args.some(arg => !['--check','--undo'].includes(arg))) throw Error('Usage: node early-frame-audit.cjs [--check] [--undo]');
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
  })) return console.log('Phase 18.74 source already present. No files changed.');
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
  if (saved && !undo) return console.log('Phase 18.74 already installed.');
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
  console.log(undo ? 'Phase 18.73 restored.' : 'Phase 18.74 installed. Keep the backup for undo at ' + backup);
}
try { main(); } catch(error) { console.error(error.message); process.exitCode=1; }
