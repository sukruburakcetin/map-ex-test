#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const patches = [
  [
    "src/runtime/widget.tsx",
    [
      [
        "    publish: address => this.setState({ address }),\n    warn: error => console.warn('[Mapillary] Address enrichment unavailable:', error),\n  });\n  // Fixed for the mount. A reset starts a new trace without changing the test.\n  private readonly _sceneTrial = readSceneTrial(typeof window === 'undefined' ? '' : window.location.search);\n  private readonly _tileWorker = this._sceneTrial === 'normal' && typeof window !== 'undefined' &&\n    new URLSearchParams(window.location.search).get('mlyPerf') === '1' &&\n    new URLSearchParams(window.location.search).get('mlyTileWorker') === '1' ? new RepresentativeWorker() : undefined;\n  private _observedSceneType?: string;\n  private readonly observeSceneOnly = (jmv: JimuMapView) => {\n",
        "    publish: address => this.setState({ address }),\n    warn: error => console.warn('[Mapillary] Address enrichment unavailable:', error),\n  });\n  // Fixed for the mount. A reset starts a new trace without changing the test.\n  private readonly _sceneTrial = readSceneTrial(typeof window === 'undefined' ? '' : window.location.search);\n  private readonly _progressivePick = typeof window === 'undefined' ? null :\n    new URLSearchParams(window.location.search).get('mlyProgressivePick');\n  private readonly _tileWorker = this._sceneTrial === 'normal' && typeof window !== 'undefined' &&\n    new URLSearchParams(window.location.search).get('mlyPerf') === '1' &&\n    new URLSearchParams(window.location.search).get('mlyTileWorker') === '1' ? new RepresentativeWorker() : undefined;\n  private _observedSceneType?: string;\n  private readonly observeSceneOnly = (jmv: JimuMapView) => {\n"
      ],
      [
        "    const ordered = split ? [...warm, ...requested.filter(t => !warm.includes(t))] : requested.slice();\n    const firstCold = split ? warm.length : 0;\n    const centreIndex = centre ? ordered.findIndex(t => t.join('/') === centre) : -1;\n    if (centreIndex > firstCold) ordered.splice(firstCold, 0, ...ordered.splice(centreIndex, 1));\n    let bestOrder = -1;\n    for (let i = 0; i < ordered.length;) {\n      // Only broaden hover tolerance for filtered, projected lines at mixed tile boundaries.\n      const standardRadius = zoom < 9 ? 4 : 1;\n      if (split && i === warm.length && selected && best <= (regionalScene ? 6 : standardRadius) ** 2) {\n        previewOnly = best > standardRadius ** 2;\n        if (previewOnly) this._sequenceDiagnostics?.reportPick?.('sceneWarmBoundary');\n",
        "    const ordered = split ? [...warm, ...requested.filter(t => !warm.includes(t))] : requested.slice();\n    const firstCold = split ? warm.length : 0;\n    const centreIndex = centre ? ordered.findIndex(t => t.join('/') === centre) : -1;\n    if (centreIndex > firstCold) ordered.splice(firstCold, 0, ...ordered.splice(centreIndex, 1));\n    let bestOrder = -1;\n    // One pass over the existing sources. Prefer 2px for the first 32 eligible\n    // features, then allow 4px. Without an inner hit, keep the normal nearest pick.\n    const progressive = preview && zoom >= 6 && zoom < 10 && radius === 8 &&\n      (this._progressivePick === '1' || (this._progressivePick === 'audit' && !!density));\n    let examined = 0;\n    let shortcut: { stage: number; pixel: { x: number; y: number }; sequence: string;\n      at: number; projections: number; offsetPx: number } | undefined;\n    scan: for (let i = 0; i < ordered.length;) {\n      // Only broaden hover tolerance for filtered, projected lines at mixed tile boundaries.\n      const standardRadius = zoom < 9 ? 4 : 1;\n      if (split && i === warm.length && selected && best <= (regionalScene ? 6 : standardRadius) ** 2) {\n        previewOnly = best > standardRadius ** 2;\n        if (previewOnly) this._sequenceDiagnostics?.reportPick?.('sceneWarmBoundary');\n"
      ],
      [
        "          if (!turboPointMatches(props, filters)) continue;\n          const id = overview ? props.id : props.image_id;\n          if (id === undefined || id === null) continue;\n          let inside = false;\n          if (density) density.row.eligible++;\n          const extent = Number(feature.extent) || 4096;\n          for (const path of feature.loadGeometry()) {\n            let previous: { x: number; y: number } | null = null;\n            for (const vertex of path) {\n              if ((++vertexChecks & 31) === 0 && performance.now() >= pickDeadline) {\n",
        "          if (!turboPointMatches(props, filters)) continue;\n          const id = overview ? props.id : props.image_id;\n          if (id === undefined || id === null) continue;\n          let inside = false;\n          if (density) density.row.eligible++;\n          if (progressive) examined++;\n          const extent = Number(feature.extent) || 4096;\n          for (const path of feature.loadGeometry()) {\n            let previous: { x: number; y: number } | null = null;\n            for (const vertex of path) {\n              if ((++vertexChecks & 31) === 0 && performance.now() >= pickDeadline) {\n"
      ],
      [
        "              if (density && distance <= radius * radius) {\n                if (!inside) { density.row.inRadius++; inside = true; }\n                density.candidate(String(props.id || ''), String(id), nearest, distance);\n              }\n              if (distance < best || (distance === best && order >= bestOrder)) { bestOrder = order; best = distance; selected = { id: String(id), sequence: overview ? undefined : String(props.id || \"\"), pixel: nearest, geometry: overview ? geometry : (view.toMap(nearest) as __esri.Point || ground) }; }\n              previous = pixel;\n            }\n          }\n        }\n      }\n",
        "              if (density && distance <= radius * radius) {\n                if (!inside) { density.row.inRadius++; inside = true; }\n                density.candidate(String(props.id || ''), String(id), nearest, distance);\n              }\n              if (distance < best || (distance === best && order >= bestOrder)) { bestOrder = order; best = distance; selected = { id: String(id), sequence: overview ? undefined : String(props.id || \"\"), pixel: nearest, geometry: overview ? geometry : (view.toMap(nearest) as __esri.Point || ground) }; }\n              if (progressive && !shortcut && selected?.sequence && best <= (examined > 32 ? 16 : 4)) {\n                shortcut = { stage: best <= 4 ? 2 : 4, pixel: selected.pixel, sequence: selected.sequence,\n                  at: performance.now(), projections: density?.row.projections ?? 0, offsetPx: Math.sqrt(best) };\n                if (this._progressivePick === '1') {\n                  previewOnly = true;\n                  break scan;\n                }\n              }\n              previous = pixel;\n            }\n          }\n        }\n      }\n"
      ],
      [
        "    const sample = density?.finish(sourceRank, best, selected, point => {\n      const a = selected?.geometry, b = view.toMap(point) as __esri.Point | null;\n      if (a?.latitude == null || a.longitude == null || b?.latitude == null || b.longitude == null) return;\n      return distanceMeters(a.latitude, a.longitude, b.latitude, b.longitude);\n    });\n    if (!selected) return null;\n    // A line selects its representative image, not the frame at the clicked coordinate.\n    // Representative guidance is shown inside the imagery loading card, not a competing toast.\n    const picked = new this.ArcGISModules.Graphic({ geometry: selected.geometry, attributes: { ...(previewOnly ? { turbo_preview_only: true } : {}), image_id: selected.id, sequence_id: selected.sequence, turbo_representative: true, turbo_nearest_sequence: !!selected.sequence, turbo_sequence_hover: preview && !!selected.sequence, turbo_pointer_x: screen.x, turbo_pointer_y: screen.y, turbo_screen_x: selected.pixel.x, turbo_screen_y: selected.pixel.y } });\n    if (preview && this._sequenceDiagnostics?.pointerTiming)\n",
        "    const sample = density?.finish(sourceRank, best, selected, point => {\n      const a = selected?.geometry, b = view.toMap(point) as __esri.Point | null;\n      if (a?.latitude == null || a.longitude == null || b?.latitude == null || b.longitude == null) return;\n      return distanceMeters(a.latitude, a.longitude, b.latitude, b.longitude);\n    });\n    if (sample && progressive) {\n      const audit = this._progressivePick === 'audit';\n      sample.progressive = { mode: audit ? 'audit' : 'live', stage: shortcut?.stage ?? 8,\n        offsetPx: shortcut?.offsetPx, examined,\n        ...(audit && shortcut && selected ? {\n          sameSequence: shortcut.sequence === selected.sequence,\n          separationPx: Math.hypot(shortcut.pixel.x - selected.pixel.x, shortcut.pixel.y - selected.pixel.y),\n          remainingProjections: (density?.row.projections ?? 0) - shortcut.projections,\n          remainingMs: performance.now() - shortcut.at\n        } : {}) };\n      // The live scan has no full-search reference for the legacy comparisons.\n      if (!audit && shortcut) { delete sample.first; delete sample.tight; }\n    }\n    if (!selected) return null;\n    // A line selects its representative image, not the frame at the clicked coordinate.\n    // Representative guidance is shown inside the imagery loading card, not a competing toast.\n    const picked = new this.ArcGISModules.Graphic({ geometry: selected.geometry, attributes: { ...(previewOnly ? { turbo_preview_only: true } : {}), image_id: selected.id, sequence_id: selected.sequence, turbo_representative: true, turbo_nearest_sequence: !!selected.sequence, turbo_sequence_hover: preview && !!selected.sequence, turbo_pointer_x: screen.x, turbo_pointer_y: screen.y, turbo_screen_x: selected.pixel.x, turbo_screen_y: selected.pixel.y } });\n    if (preview && this._sequenceDiagnostics?.pointerTiming)\n"
      ]
    ]
  ]
];
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const root = fs.realpathSync('.');
const backup = path.join(os.tmpdir(), 'mapillary-18-72-' + hash(root).slice(0,24));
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
  if (args.some(arg => !['--check','--undo'].includes(arg))) throw Error('Usage: node progressive-pick.cjs [--check] [--undo]');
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
  })) return console.log('Phase 18.72 source already present. No files changed.');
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
  if (saved && !undo) return console.log('Phase 18.72 already installed.');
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
  console.log(undo ? 'Phase 18.71 restored.' : 'Phase 18.72 installed. Keep the backup for undo at ' + backup);
}
try { main(); } catch(error) { console.error(error.message); process.exitCode=1; }
