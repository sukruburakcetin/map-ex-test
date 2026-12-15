#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const patches = [
  [
    "src/features/imagery/SequenceDiagnostics.ts",
    [
      [
        "      'tileCacheHits', 'indexBuilds', 'indexHits', 'backgroundRequests', 'cancelledWork', 'hoverFrameLookups', 'hoverFrameTimeouts']),\n    graph: {\n      ...numbers(data.graph, ['cooldownMs']),\n      sources: Object.fromEntries(['click', 'metadata', 'background', 'sequenceDemand', 'route', 'imageInfo', 'thumbnail', 'hover', 'nearby', 'timeTravel', 'pointCloud', 'nerf', 'detections']\n        .filter(key => data.graph?.sources?.[key])\n        .map(key => [key, numbers(data.graph.sources[key], ['started', 'limited', 'lastBackoffMs', 'suppressed', 'joined', 'reorderedJoins'])])),\n    },\n    pageLongTasks: timing(data.longTasks),\n    demand: numbers(data.demand, ['windows', 'cachedIds', 'joinedIds', 'requestedIds', 'batches']),\n    travel: numbers(data.travel, ['viewerUsed', 'graphFallback']),\n    sequenceIndex: numbers(data.sequenceIndex, ['builds', 'hits', 'entries', 'bytes', 'active', 'rebuilt', 'joined',\n",
        "      'tileCacheHits', 'indexBuilds', 'indexHits', 'backgroundRequests', 'cancelledWork', 'hoverFrameLookups', 'hoverFrameTimeouts']),\n    graph: {\n      ...numbers(data.graph, ['cooldownMs']),\n      sources: Object.fromEntries(['click', 'metadata', 'background', 'sequenceDemand', 'route', 'imageInfo', 'thumbnail', 'hover', 'nearby', 'timeTravel', 'pointCloud', 'nerf', 'detections']\n        .filter(key => data.graph?.sources?.[key])\n        .map(key => [key, numbers(data.graph.sources[key], ['started', 'limited', 'lastBackoffMs', 'retryAfterUsed', 'fallbackUsed', 'suppressed', 'joined', 'reorderedJoins'])])),\n    },\n    pageLongTasks: timing(data.longTasks),\n    demand: numbers(data.demand, ['windows', 'cachedIds', 'joinedIds', 'requestedIds', 'batches']),\n    travel: numbers(data.travel, ['viewerUsed', 'graphFallback']),\n    sequenceIndex: numbers(data.sequenceIndex, ['builds', 'hits', 'entries', 'bytes', 'active', 'rebuilt', 'joined',\n"
      ]
    ]
  ],
  [
    "src/runtime/widget.tsx",
    [
      [
        "    const timing = this._sequencePerformance?.begin('context-ready');\n    this._localSequenceTask = entry;\n    entry.promise = (async () => {\n      try {\n        const known = this._liveSequenceFrames.find(imageId); if (known) this._sequenceDemand.seed(sequenceId, [known]);\n        const points = await this._sequenceDemand.window(sequenceId, imageId, controller.signal, 450, true);\n        if (!current() || !points.length) return;\n        timing?.finish();\n        this._localSequenceBackoff = null;\n        this._localSequenceKey = `${request}:${this._sequenceDemand.windowKey(sequenceId, imageId)}`;\n        this._liveSequenceFrames.setLocal(sequenceId, points);\n",
        "    const timing = this._sequencePerformance?.begin('context-ready');\n    this._localSequenceTask = entry;\n    entry.promise = (async () => {\n      try {\n        const known = this._liveSequenceFrames.find(imageId); if (known) this._sequenceDemand.seed(sequenceId, [known]);\n        const points = await this._sequenceDemand.window(sequenceId, imageId, controller.signal, 900, true);\n        if (!current() || !points.length) return;\n        timing?.finish();\n        this._localSequenceBackoff = null;\n        this._localSequenceKey = `${request}:${this._sequenceDemand.windowKey(sequenceId, imageId)}`;\n        this._liveSequenceFrames.setLocal(sequenceId, points);\n"
      ],
      [
        "      const status = error instanceof Error ? /^Image details: HTTP (\\d{3}(?: code=\\d{1,10}(?: subcode=\\d{1,10})?)?)$/.exec(error.message)?.[1] : undefined;\n      const reason = status ? `HTTP ${status}` : error instanceof Error && error.name === \"TimeoutError\" ? \"timeout\" : \"request failed\";\n      console.warn(`[Mapillary] Hover preview: ${stage} ${reason}`);\n    };\n    const requestPreviewMetadata = (previewId: string, signal: AbortSignal) => this.runSequenceBackground(async requestSignal => {\n      this._sequenceDiagnostics?.previewVisit?.(previewId);\n      this._sequenceDiagnostics?.reportPick?.('previewMetadataRequest');\n      const response = await graphRequest('hover', `${GRAPH_API.BASE}/${previewId}?fields=id,sequence,geometry,creator,captured_at,thumb_256_url,computed_compass_angle,compass_angle,is_pano`, {\n        headers: { Authorization: `OAuth ${this.accessToken}` }, signal: requestSignal,\n      });\n",
        "      const status = error instanceof Error ? /^Image details: HTTP (\\d{3}(?: code=\\d{1,10}(?: subcode=\\d{1,10})?)?)$/.exec(error.message)?.[1] : undefined;\n      const reason = status ? `HTTP ${status}` : error instanceof Error && error.name === \"TimeoutError\" ? \"timeout\" : \"request failed\";\n      console.warn(`[Mapillary] Hover preview: ${stage} ${reason}`);\n    };\n    const requestPreviewMetadata = (previewId: string, signal: AbortSignal) => this.runSequenceBackground(async requestSignal => {\n      // Another preview may have completed while this job waited for a slot.\n      const ready = this._turboMetadataCache.get(previewId);\n      if (ready?.thumb_256_url && String(ready.id) === previewId && !needsHoverBearingMetadata(ready)) {\n        this._sequenceDiagnostics?.reportPick?.('previewMetadataHit');\n        return ready;\n      }\n      this._sequenceDiagnostics?.previewVisit?.(previewId);\n      this._sequenceDiagnostics?.reportPick?.('previewMetadataRequest');\n      const response = await graphRequest('hover', `${GRAPH_API.BASE}/${previewId}?fields=id,sequence,geometry,creator,captured_at,thumb_256_url,computed_compass_angle,compass_angle,is_pano`, {\n        headers: { Authorization: `OAuth ${this.accessToken}` }, signal: requestSignal,\n      });\n"
      ],
      [
        "      controller.signal.removeEventListener('abort', stopFallback);\n    };\n    const beginFallback = () => {\n      if (!regionalHover || localRoute || cachedPreviewId || !/^[0-9]+$/.test(imageId)) return;\n      // Give exact lookup a head start before issuing a second network request.\n      const fallbackDelay = this._turboMetadataCache.get(imageId)?.thumb_256_url ? 450 : 900;\n      const timing = this._sequencePerformance?.begin('hover-sequence-thumbnail', started);\n      controller.signal.addEventListener('abort', stopFallback, { once: true });\n      fallbackTimer = setTimeout(async () => {\n        if (!isCurrent()) return;\n        const request = new AbortController();\n",
        "      controller.signal.removeEventListener('abort', stopFallback);\n    };\n    const beginFallback = () => {\n      if (!regionalHover || localRoute || cachedPreviewId || !/^[0-9]+$/.test(imageId)) return;\n      // Give exact lookup a head start before issuing a second network request.\n      const fallbackDelay = this._turboMetadataCache.get(imageId)?.thumb_256_url ? 450 : 1300;\n      const timing = this._sequencePerformance?.begin('hover-sequence-thumbnail', started);\n      controller.signal.addEventListener('abort', stopFallback, { once: true });\n      fallbackTimer = setTimeout(async () => {\n        if (!isCurrent()) return;\n        const request = new AbortController();\n"
      ],
      [
        "  private loadTimeTravelPreview = (imageId: string, signal: AbortSignal, comparison?: SharedComparison) => this._timeTravelPreviewLoader(imageId, this.accessToken, signal, comparison);\n\n  private checkForTimeTravel = (currentImageId: string, image?: TravelImage | null): Promise<void> => {\n    this._timeTravelAvailability ??= new TimeTravelAvailability(() => this.accessToken, (imageId, hasTimeTravel) => {\n      if (String(this.state.imageId) === imageId) this.setState({ hasTimeTravel });\n    }, (work, signal) => this.runSequenceBackground(work, signal), 1200, 5000);\n    return this._timeTravelAvailability.update(String(currentImageId), image);\n  };\n\n  /**\n   * Displays a temporary toast notification.\n",
        "  private loadTimeTravelPreview = (imageId: string, signal: AbortSignal, comparison?: SharedComparison) => this._timeTravelPreviewLoader(imageId, this.accessToken, signal, comparison);\n\n  private checkForTimeTravel = (currentImageId: string, image?: TravelImage | null): Promise<void> => {\n    this._timeTravelAvailability ??= new TimeTravelAvailability(() => this.accessToken, (imageId, hasTimeTravel) => {\n      if (String(this.state.imageId) === imageId) this.setState({ hasTimeTravel });\n    }, (work, signal) => this.runSequenceBackground(work, signal), 2200, 8000);\n    return this._timeTravelAvailability.update(String(currentImageId), image);\n  };\n\n  /**\n   * Displays a temporary toast notification.\n"
      ]
    ]
  ],
  [
    "src/services/mapillary/graphJson.ts",
    [
      [
        "type Source = 'click' | 'metadata' | 'background' | 'sequenceDemand' | 'route' | 'imageInfo' | 'thumbnail' | 'hover' | 'nearby' | 'timeTravel' | 'pointCloud' | 'nerf' | 'detections';\nconst counts = () => ({ started: 0, limited: 0, lastBackoffMs: 0, suppressed: 0, joined: 0, reorderedJoins: 0 });\nconst metrics = new Map<Source, ReturnType<typeof counts>>();\nfunction stats(source: Source) {\n  if (!metrics.has(source)) metrics.set(source, counts());\n  return metrics.get(source)!;\n}\n",
        "type Source = 'click' | 'metadata' | 'background' | 'sequenceDemand' | 'route' | 'imageInfo' | 'thumbnail' | 'hover' | 'nearby' | 'timeTravel' | 'pointCloud' | 'nerf' | 'detections';\nconst counts = () => ({ started: 0, limited: 0, lastBackoffMs: 0, retryAfterUsed: 0, fallbackUsed: 0, suppressed: 0, joined: 0, reorderedJoins: 0 });\nconst metrics = new Map<Source, ReturnType<typeof counts>>();\nfunction stats(source: Source) {\n  if (!metrics.has(source)) metrics.set(source, counts());\n  return metrics.get(source)!;\n}\n"
      ],
      [
        "}\nexport function resetGraphStats() { metrics.clear(); }\n\nfunction backoff(header?: string | null) {\n  const value = header?.trim();\n  if (!value) return 60000;\n  const ms = /^\\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - Date.now();\n  return Number.isFinite(ms) ? Math.max(0, ms) : 60000;\n}\n\n/** Only widget Graph GETs use this gate. Drop stale work instead of replaying a queue after a 429. */\nexport async function graphRequest(source: Source, input: string | URL, init: RequestInit = {}): Promise<Response> {\n  if (init.signal?.aborted) throw cancelled();\n",
        "}\nexport function resetGraphStats() { metrics.clear(); }\n\nfunction backoff(header?: string | null) {\n  const value = header?.trim();\n  if (!value) return undefined;\n  const ms = /^\\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - Date.now();\n  return Number.isFinite(ms) ? Math.max(0, ms) : undefined;\n}\n\n/** Only widget Graph GETs use this gate. Drop stale work instead of replaying a queue after a 429. */\nexport async function graphRequest(source: Source, input: string | URL, init: RequestInit = {}): Promise<Response> {\n  if (init.signal?.aborted) throw cancelled();\n"
      ],
      [
        "  const priority: 'high' | 'auto' | 'low' = source === 'click' ? 'high' : source === 'metadata' ? 'auto' : 'low';\n  const options = { priority, ...init };\n  const response = await fetch(input, options);\n  if (response.status === 429) {\n    stats(source).limited++;\n    const delay = backoff(response.headers?.get('Retry-After'));\n    stats(source).lastBackoffMs = delay;\n    const retryAt = Math.max(cooldowns.get(key) ?? 0, Date.now() + delay);\n    cooldowns.set(key, retryAt);\n    // A throttled lookup must never be cached as an empty result.\n    throw Object.assign(new Error('Mapillary request failed (429)'), { status: 429, retryAt });\n",
        "  const priority: 'high' | 'auto' | 'low' = source === 'click' ? 'high' : source === 'metadata' ? 'auto' : 'low';\n  const options = { priority, ...init };\n  const response = await fetch(input, options);\n  if (response.status === 429) {\n    stats(source).limited++;\n    const suggested = backoff(response.headers?.get('Retry-After'));\n    stats(source)[suggested === undefined ? 'fallbackUsed' : 'retryAfterUsed']++;\n    const delay = suggested ?? 60000;\n    stats(source).lastBackoffMs = delay;\n    const retryAt = Math.max(cooldowns.get(key) ?? 0, Date.now() + delay);\n    cooldowns.set(key, retryAt);\n    // A throttled lookup must never be cached as an empty result.\n    throw Object.assign(new Error('Mapillary request failed (429)'), { status: 429, retryAt });\n"
      ]
    ]
  ]
];
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const root = fs.realpathSync('.');
const backup = path.join(os.tmpdir(), 'mapillary-18-26-' + hash(root).slice(0,24));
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
  if (args.some(arg => !['--check','--undo'].includes(arg))) throw Error('Usage: node graph-efficiency.cjs [--check] [--undo]');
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
  })) return console.log('Phase 18.26 source already present. No files changed.');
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
  if (saved && !undo) return console.log('Phase 18.26 already installed.');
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
  console.log(undo ? 'Phase 18.25 restored.' : 'Phase 18.26 installed. Keep the backup for undo at ' + backup);
}
try { main(); } catch(error) { console.error(error.message); process.exitCode=1; }
