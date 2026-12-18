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
        "interface TileSource {\n  layer: ImageLayer;\n  index?: { visitIndices(bbox: TurboBbox, signal: AbortSignal, visit: (index: number) => void): Promise<void> };\n}\nexport interface NearbyFrameDependencies {\n  reportEarlyFrame?: (sample: Record<string, unknown>) => void;\n  promotionSignal?: AbortSignal;\n  acceptedAt?: () => number | undefined;\n  reportTiming?: (stage: 'frameFirstCandidate' | 'frameConfirmWait' | 'clickExtensionWait' | 'frameAgeAtPromotion' | 'frameBudgetAtPromotion' | 'frameRemainingWait' | 'regionalTileLoad' | 'regionalTileScan' | 'regionalCandidateSelection' | 'regionalSpatialScan', elapsed: number) => void;\n  /** Apply the same active coverage constraints before accepting a nearby frame. */\n",
        "interface TileSource {\n  layer: ImageLayer;\n  index?: { visitIndices(bbox: TurboBbox, signal: AbortSignal, visit: (index: number) => void): Promise<void> };\n}\nexport interface NearbyFrameDependencies {\n  localFirst?: boolean;\n  visitLocal?: (visit: (id: string, lon: number, lat: number) => void) => void;\n  reportEarlyFrame?: (sample: Record<string, unknown>) => void;\n  promotionSignal?: AbortSignal;\n  acceptedAt?: () => number | undefined;\n  reportTiming?: (stage: 'frameFirstCandidate' | 'frameConfirmWait' | 'clickExtensionWait' | 'frameAgeAtPromotion' | 'frameBudgetAtPromotion' | 'frameRemainingWait' | 'regionalTileLoad' | 'regionalTileScan' | 'regionalCandidateSelection' | 'regionalSpatialScan', elapsed: number) => void;\n  /** Apply the same active coverage constraints before accepting a nearby frame. */\n"
      ],
      [
        "    grace = true; // Drain only the loads already in flight.\n    dependencies.reportPick?.('clickExtensionStarted');\n    timer = setTimeout(expire, until - now);\n    return true;\n  };\n  const expire = () => {\n    if (extendClick()) return;\n    timedOut = true;\n    if (dependencies.deadlineOwner) dependencies.reportPick?.(dependencies.deadlineOwner());\n    dependencies.reportPick?.(pending ? 'deadlinePendingLoad' : 'deadlineScanning');\n    if (centerPending) dependencies.reportPick?.('deadlinePendingCenter');\n    if (grace && extensionStart === undefined) dependencies.reportPick?.('deadlineAfterGrace');\n",
        "    grace = true; // Drain only the loads already in flight.\n    dependencies.reportPick?.('clickExtensionStarted');\n    timer = setTimeout(expire, until - now);\n    return true;\n  };\n  let recoveryAt: number | undefined;\n  const expire = () => {\n    if (extendClick()) return;\n    // Drain the existing center request once. A speculative hover or a\n    // priority hold alone cannot extend this deadline.\n    if (dependencies.localFirst && !nearest && centerPending && !controller.signal.aborted &&\n        recoveryAt == null && (!dependencies.promotionSignal || dependencies.acceptedAt?.() != null)) {\n      recoveryAt = performance.now();\n      grace = true;\n      timer = setTimeout(expire, 1500);\n      return;\n    }\n    timedOut = true;\n    if (dependencies.deadlineOwner) dependencies.reportPick?.(dependencies.deadlineOwner());\n    dependencies.reportPick?.(pending ? 'deadlinePendingLoad' : 'deadlineScanning');\n    if (centerPending) dependencies.reportPick?.('deadlinePendingCenter');\n    if (grace && extensionStart === undefined) dependencies.reportPick?.('deadlineAfterGrace');\n"
      ],
      [
        "    } else expire();\n  }, budgetMs);\n  let tileError: unknown;\n  let nearest: string | undefined, best = Infinity;\n  let first: { id: string; at: number } | undefined;\n  const check = () => { if (controller.signal.aborted) throw new DOMException('Cancelled', 'AbortError'); };\n  try {\n    const cosine = Math.cos(location.lat * Math.PI / 180);\n    const radius = Math.min(1500, 40075016.686 * cosine / 16384 * 0.45);\n    const dy = radius / 111320, dx = dy / cosine;\n    const boxes = dependencies.boxes([{ lon: location.lon - dx, lat: location.lat - dy }, { lon: location.lon + dx, lat: location.lat + dy }]);\n    const tiles = new Map<string, Tile>();\n    for (const box of boxes) for (const tile of dependencies.tiles(box, 14)) tiles.set(tile.join('/'), tile);\n    if (tiles.size > 4) return undefined;\n    // Try the tile containing the click first; cold neighboring tiles must not\n    // consume the lookup budget before the most useful tile is considered.\n    const n = 2 ** 14;\n    const cx = Math.max(0, Math.min(n - 1, Math.floor((location.lon + 180) / 360 * n)));\n    const cy = Math.max(0, Math.min(n - 1, Math.floor((1 - Math.asinh(Math.tan(location.lat * Math.PI / 180)) / Math.PI) / 2 * n)));\n",
        "    } else expire();\n  }, budgetMs);\n  let tileError: unknown;\n  let nearest: string | undefined, best = Infinity;\n  let first: { id: string; at: number } | undefined;\n  let localSource: 'metadata' | 'tile' | undefined;\n  let cachedScans = 0;\n  const check = () => { if (controller.signal.aborted) throw new DOMException('Cancelled', 'AbortError'); };\n  try {\n    const cosine = Math.cos(location.lat * Math.PI / 180);\n    const radius = Math.min(1500, 40075016.686 * cosine / 16384 * 0.45);\n    const limit = Math.min(radius, 400);\n    if (dependencies.localFirst) {\n      dependencies.visitLocal?.((id, lon, lat) => {\n        const distance = dependencies.distance(location.lat, location.lon, lat, lon);\n        if (distance <= limit && distance < best) {\n          nearest = id;\n          best = distance;\n          localSource = 'metadata';\n        }\n      });\n    }\n    const dy = radius / 111320, dx = dy / cosine;\n    const boxes = dependencies.boxes([{ lon: location.lon - dx, lat: location.lat - dy }, { lon: location.lon + dx, lat: location.lat + dy }]);\n    const tiles = new Map<string, Tile>();\n    for (const box of boxes) for (const tile of dependencies.tiles(box, 14)) tiles.set(tile.join('/'), tile);\n    if (tiles.size > 4 && !localSource) return undefined;\n    if (localSource) tiles.clear();\n    // Try the tile containing the click first; cold neighboring tiles must not\n    // consume the lookup budget before the most useful tile is considered.\n    const n = 2 ** 14;\n    const cx = Math.max(0, Math.min(n - 1, Math.floor((location.lon + 180) / 360 * n)));\n    const cy = Math.max(0, Math.min(n - 1, Math.floor((1 - Math.asinh(Math.tan(location.lat * Math.PI / 180)) / Math.PI) / 2 * n)));\n"
      ],
      [
        "        dependencies.reportTiming('regionalCandidateSelection', selectionMs);\n        // Includes cooperative yields while finding matching sequence members.\n        dependencies.reportTiming('regionalSpatialScan', Math.max(0, elapsed - selectionMs));\n      }\n    };\n    const worker = async () => {\n      while (!grace && next < ordered.length && !controller.signal.aborted) {\n        const tile = ordered[next++];\n        if (!canSkip(remaining.get(tile) ?? 0)) {\n          try { await inspect(tile); }\n          catch (error) { if (controller.signal.aborted) throw error; tileError = error; }\n        }\n        else dependencies.reportPick?.('regionalPruned');\n        remaining.delete(tile);\n        if (remaining.size && [...remaining.values()].every(canSkip)) {\n          if (next < ordered.length) dependencies.reportPick?.('regionalPruned');\n          controller.abort();\n        }\n      }\n",
        "        dependencies.reportTiming('regionalCandidateSelection', selectionMs);\n        // Includes cooperative yields while finding matching sequence members.\n        dependencies.reportTiming('regionalSpatialScan', Math.max(0, elapsed - selectionMs));\n      }\n    };\n    // Inspect warm sources before issuing cold requests. Remove each inspected\n    // tile from both queues so misses never scan the same layer twice.\n    if (dependencies.localFirst && dependencies.cached) {\n      for (const tile of ordered.slice()) {\n        if (!dependencies.cached(tile) || canSkip(remaining.get(tile) ?? 0)) continue;\n        check();\n        cachedScans++;\n        try { await inspect(tile); }\n        catch (error) { if (controller.signal.aborted) throw error; tileError = error; }\n        remaining.delete(tile);\n        ordered.splice(ordered.indexOf(tile), 1);\n        if (nearest && best <= limit) {\n          localSource = 'tile';\n          ordered.length = 0;\n          break;\n        }\n      }\n    }\n    const worker = async () => {\n      while (!grace && next < ordered.length && !controller.signal.aborted) {\n        const tile = ordered[next++];\n        if (!canSkip(remaining.get(tile) ?? 0)) {\n          try { await inspect(tile); }\n          catch (error) { if (controller.signal.aborted) throw error; tileError = error; }\n        }\n        else dependencies.reportPick?.('regionalPruned');\n        remaining.delete(tile);\n        if (recoveryAt != null && nearest) controller.abort();\n        if (remaining.size && [...remaining.values()].every(canSkip)) {\n          if (next < ordered.length) dependencies.reportPick?.('regionalPruned');\n          controller.abort();\n        }\n      }\n"
      ],
      [
        "      extraDistanceM: Math.round(hit.distance - best)\n    });\n    audit({\n      kind: accepted != null ? 'joined' : dependencies.promotionSignal ? 'hover' : 'direct',\n      outcome: nearest ? 'hit' : timedOut ? 'timeout' : tileError ? 'error' : 'miss',\n      timedOut, loads, sources, totalMs: elapsed(end),\n      firstSourceMs: firstSourceAt == null ? undefined : elapsed(firstSourceAt),\n      centerSourceMs: centerSourceAt == null ? undefined : elapsed(centerSourceAt),\n      finalDistanceM: nearest ? Math.round(best) : undefined,\n      first: compare(initial), within400: compare(near400), within100: compare(near100)\n",
        "      extraDistanceM: Math.round(hit.distance - best)\n    });\n    audit({\n      kind: accepted != null ? 'joined' : dependencies.promotionSignal ? 'hover' : 'direct',\n      outcome: nearest ? 'hit' : timedOut ? 'timeout' : tileError ? 'error' : 'miss',\n      ...(dependencies.localFirst ? { localFirst: true, localSource, cachedScans,\n        recoveryMs: recoveryAt == null ? undefined : Math.round(end - recoveryAt) } : {}),\n      timedOut, loads, sources, totalMs: elapsed(end),\n      firstSourceMs: firstSourceAt == null ? undefined : elapsed(firstSourceAt),\n      centerSourceMs: centerSourceAt == null ? undefined : elapsed(centerSourceAt),\n      finalDistanceM: nearest ? Math.round(best) : undefined,\n      first: compare(initial), within400: compare(near400), within100: compare(near100)\n"
      ]
    ]
  ],
  [
    "src/runtime/widget.tsx",
    [
      [
        "    publish: address => this.setState({ address }),\n    warn: error => console.warn('[Mapillary] Address enrichment unavailable:', error),\n  });\n  // Fixed for the mount. A reset starts a new trace without changing the test.\n  private readonly _sceneTrial = readSceneTrial(typeof window === 'undefined' ? '' : window.location.search);\n  private readonly _previewClick = typeof window !== 'undefined' &&\n    new URLSearchParams(window.location.search).get('mlyPreviewClick') === '1';\n  private readonly _progressivePick = typeof window === 'undefined' ? null :\n    new URLSearchParams(window.location.search).get('mlyProgressivePick');\n  private readonly _tileWorker = this._sceneTrial === 'normal' && typeof window !== 'undefined' &&\n",
        "    publish: address => this.setState({ address }),\n    warn: error => console.warn('[Mapillary] Address enrichment unavailable:', error),\n  });\n  // Fixed for the mount. A reset starts a new trace without changing the test.\n  private readonly _sceneTrial = readSceneTrial(typeof window === 'undefined' ? '' : window.location.search);\n  private readonly _localFrames = typeof window !== 'undefined' &&\n    new URLSearchParams(window.location.search).get('mlyLocalFrames') === '1';\n  private readonly _previewClick = typeof window !== 'undefined' &&\n    new URLSearchParams(window.location.search).get('mlyPreviewClick') === '1';\n  private readonly _progressivePick = typeof window === 'undefined' ? null :\n    new URLSearchParams(window.location.search).get('mlyProgressivePick');\n  private readonly _tileWorker = this._sceneTrial === 'normal' && typeof window !== 'undefined' &&\n"
      ],
      [
        "      this.state.jimuMapView?.view === view && view.stationary !== false && !view.destroyed &&\n      this.turboCoverageLayer?.visible !== false && token === this.accessToken &&\n      this._turboRequestCount === revision : undefined;\n    const zoom = view?.zoom, mode = view?.type;\n    const audit = zoom != null && zoom >= 6 && zoom < 10 ? this._sequenceDiagnostics?.reportEarlyFrame : undefined;\n    return findNearbySequenceFrame(sequenceId, clickPoint, signal, {\n      reportEarlyFrame: audit ? sample => audit({ mode, zoom, ...sample }) : undefined,\n      boxes: turboFootprintBboxes,\n      tiles: turboTiles,\n      distance: distanceMeters,\n      allowLateHover: () => !!hover && !!foreground && !foreground.aborted && !signal.aborted &&\n",
        "      this.state.jimuMapView?.view === view && view.stationary !== false && !view.destroyed &&\n      this.turboCoverageLayer?.visible !== false && token === this.accessToken &&\n      this._turboRequestCount === revision : undefined;\n    const zoom = view?.zoom, mode = view?.type;\n    const audit = zoom != null && zoom >= 6 && zoom < 10 ? this._sequenceDiagnostics?.reportEarlyFrame : undefined;\n    const localFirst = this._localFrames && zoom != null && zoom >= 6 && zoom < 10;\n    return findNearbySequenceFrame(sequenceId, clickPoint, signal, {\n      localFirst,\n      // A line's image_id is insufficient. Require the capture's own coordinates,\n      // sequence membership and filter data, even when artwork is missing.\n      visitLocal: localFirst && this._tileRequestToken === token ? visit => {\n        this._turboMetadataCache.forEachLive((data, id) => {\n          if (!id || data?.error || String(data?.id) !== id || String(data?.sequence) !== sequenceId ||\n              !data?.geometry || this._captureAvailability.reason(id) ||\n              (filters.isPano !== undefined && data.is_pano == null) ||\n              (filters.qualityActive && filters.qualityBand && data.quality_score == null) ||\n              !turboPointMatches(data, filters)) return;\n          const coords = data.geometry.coordinates;\n          if (Array.isArray(coords) && Number.isFinite(coords[0]) && Number.isFinite(coords[1]) &&\n              Math.abs(coords[0]) <= 180 && Math.abs(coords[1]) <= 85.04) visit(id, coords[0], coords[1]);\n        });\n      } : undefined,\n      reportEarlyFrame: audit ? sample => audit({ mode, zoom, ...sample }) : undefined,\n      boxes: turboFootprintBboxes,\n      tiles: turboTiles,\n      distance: distanceMeters,\n      allowLateHover: () => !!hover && !!foreground && !foreground.aborted && !signal.aborted &&\n"
      ],
      [
        "      reportPick: this._sequenceDiagnostics?.reportPick,\n      promotionSignal: hover ? foreground : undefined,\n      acceptedAt: hover ? acceptedAt : undefined,\n      deadlineOwner: () => !hover ? 'deadlineClick' : foreground?.aborted ? 'deadlinePromoted' : 'deadlineHover',\n      reportTiming: this._sequenceDiagnostics?.reportRegionalTiming,\n      matches: properties => turboPointMatches(properties, filters),\n      load: async (tile, requestSignal) => {\n        const index = this._turboIndexCache.get(tile.join(\"/\"));\n        if (!index && foreground && !foreground.aborted && !signal.aborted) {\n          const key = `${tile[2]}/${tile[0]}/${tile[1]}`;\n          const cached = this._tileRequestToken === token && this._turboTileCache.get(key);\n",
        "      reportPick: this._sequenceDiagnostics?.reportPick,\n      promotionSignal: hover ? foreground : undefined,\n      acceptedAt: hover ? acceptedAt : undefined,\n      deadlineOwner: () => !hover ? 'deadlineClick' : foreground?.aborted ? 'deadlinePromoted' : 'deadlineHover',\n      reportTiming: this._sequenceDiagnostics?.reportRegionalTiming,\n      matches: properties => turboPointMatches(properties, filters) &&\n        (!localFirst || !this._captureAvailability.reason(String(properties.id))),\n      load: async (tile, requestSignal) => {\n        const index = this._turboIndexCache.get(tile.join(\"/\"));\n        if (!index && foreground && !foreground.aborted && !signal.aborted) {\n          const key = `${tile[2]}/${tile[0]}/${tile[1]}`;\n          const cached = this._tileRequestToken === token && this._turboTileCache.get(key);\n"
      ]
    ]
  ]
];
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const root = fs.realpathSync('.');
const backup = path.join(os.tmpdir(), 'mapillary-18-75-' + hash(root).slice(0,24));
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
  if (args.some(arg => !['--check','--undo'].includes(arg))) throw Error('Usage: node local-frames.cjs [--check] [--undo]');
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
  })) return console.log('Phase 18.75 source already present. No files changed.');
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
  if (saved && !undo) return console.log('Phase 18.75 already installed.');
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
  console.log(undo ? 'Phase 18.74 restored.' : 'Phase 18.75 installed. Keep the backup for undo at ' + backup);
}
try { main(); } catch(error) { console.error(error.message); process.exitCode=1; }
