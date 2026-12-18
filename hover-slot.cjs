#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const patches = [
  [
    "src/features/imagery/BackgroundRequestQueue.ts",
    [
      [
        "      this.holds.add(release);\n      signal.addEventListener('abort', release, { once: true });\n    }\n    return release;\n  }\n  private clearing = false;\n  private lastStartedHover = false;\n  private completed = 0;\n  private aborted = 0;\n\n",
        "      this.holds.add(release);\n      signal.addEventListener('abort', release, { once: true });\n    }\n    return release;\n  }\n  // Leave the final slot available only while an exact regional hover is pending.\n  // A normal job can still run. Never preempt active work or extend a reservation.\n  private hoverSlot?: () => void;\n  private reportHeld?: () => void;\n  reserveHover(signal: AbortSignal, count: (event: string) => void): () => void {\n    if (this.limit !== 2 || this.paused || this.foregroundBusy || this.hoverSlot || signal.aborted)\n      return () => {};\n    const release = () => {\n      if (this.hoverSlot !== release) return;\n      this.hoverSlot = undefined;\n      this.reportHeld = undefined;\n      signal.removeEventListener('abort', release);\n      clearTimeout(timer);\n      this.drain();\n    };\n    this.hoverSlot = release;\n    count('hoverSlotReserved');\n    if (this.running.size === 2) count('hoverSlotBusy');\n    this.reportHeld = () => { this.reportHeld = undefined; count('hoverSlotHeld'); };\n    const timer = setTimeout(() => { count('hoverSlotExpired'); release(); }, 450);\n    signal.addEventListener('abort', release, { once: true });\n    return release;\n  }\n\n  private clearing = false;\n  private lastStartedHover = false;\n  private completed = 0;\n  private aborted = 0;\n\n"
      ],
      [
        "   * Capacity increases take effect immediately unless the queue is paused.\n   */\n  setLimit(limit: number): void {\n    if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('Background request limit must be a positive integer.');\n    this.limit = limit;\n    this.drain();\n  }\n\n  get concurrency(): number { return this.limit; }\n\n  setPaused(paused: boolean): void {\n    this.paused = paused;\n    if (!paused) this.drain();\n  }\n\n  /** Preserve pause intent. Running cancelled work continues to occupy its physical\n   * slot until its underlying operation settles, so reuse cannot oversubscribe it.\n   */\n  clear(): void {\n    this.clearing = true;\n    for (const release of this.holds) release();\n    const queued = this.queue.splice(0);\n    for (const job of [...queued, ...this.running]) this.cancel(job);\n    this.clearing = false;\n    this.drain();\n",
        "   * Capacity increases take effect immediately unless the queue is paused.\n   */\n  setLimit(limit: number): void {\n    if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('Background request limit must be a positive integer.');\n    this.limit = limit;\n    if (limit !== 2) this.hoverSlot?.();\n    this.drain();\n  }\n\n  get concurrency(): number { return this.limit; }\n\n  setPaused(paused: boolean): void {\n    this.paused = paused;\n    if (paused) this.hoverSlot?.();\n    if (!paused) this.drain();\n  }\n\n  /** Preserve pause intent. Running cancelled work continues to occupy its physical\n   * slot until its underlying operation settles, so reuse cannot oversubscribe it.\n   */\n  clear(): void {\n    this.clearing = true;\n    this.hoverSlot?.();\n    for (const release of this.holds) release();\n    const queued = this.queue.splice(0);\n    for (const job of [...queued, ...this.running]) this.cancel(job);\n    this.clearing = false;\n    this.drain();\n"
      ],
      [
        "  }\n\n  private drain(): void {\n    if (this.paused || this.clearing || this.foregroundBusy) return;\n    while (this.running.size < this.limit && this.queue.length) {\n      // Default FIFO dispatch keeps its original shift path. A promoted hover permits a waiting\n      // normal job next; active requests are never preempted or oversubscribed.\n      const normal = this.lastStartedHover && this.queue[0].priority === 'hover'\n        ? this.queue.findIndex(job => job.priority === 'normal') : -1;\n      const job = normal > 0 ? this.queue.splice(normal, 1)[0] : this.queue.shift()!;\n",
        "  }\n\n  private drain(): void {\n    if (this.paused || this.clearing || this.foregroundBusy) return;\n    while (this.running.size < this.limit && this.queue.length) {\n      if (this.hoverSlot && this.running.size === 1 && this.queue[0].priority === 'normal') { this.reportHeld?.(); return; }\n      // Default FIFO dispatch keeps its original shift path. A promoted hover permits a waiting\n      // normal job next; active requests are never preempted or oversubscribed.\n      const normal = this.lastStartedHover && this.queue[0].priority === 'hover'\n        ? this.queue.findIndex(job => job.priority === 'normal') : -1;\n      const job = normal > 0 ? this.queue.splice(normal, 1)[0] : this.queue.shift()!;\n"
      ]
    ]
  ],
  [
    "src/features/imagery/SequenceDiagnostics.ts",
    [
      [
        "    regionalGraceStarted: 0, regionalGraceRecovered: 0,\n    clickExtensionStarted: 0, clickExtensionRecovered: 0, clickExtensionMiss: 0,\n    scenePointerSkipped: 0, sceneHoverSuppressed: 0, deadlineClick: 0, deadlineHover: 0, deadlinePromoted: 0, deadlinePendingLoad: 0, deadlineScanning: 0, deadlineAfterGrace: 0, deadlinePendingCenter: 0,\n    sequenceEarlyBackoff: 0, sequenceMemoryStarted: 0, sequenceMemoryShown: 0,\n    sequenceSpeculationDeferred: 0, sequenceSpeculationAvoided: 0,\n    frameFirstConfirmed: 0, frameFirstChanged: 0,\n    regionalDeadlineWithCandidate: 0, regionalDeadlineMiss: 0,\n    regionalWarmFirst: 0, regionalPruned: 0, resourceObserved: 0, resourceMissing: 0, resourceRestricted: 0,\n    bareRegionalSkipped: 0, fullNotes: 0, fullPlaces: 0, fullRouteGraphics: 0, fullUnresolved: 0, fullMissingLayer: 0,\n    sdkFull: 0, sdkScoped: 0, sdkSkipped: 0, sdkFallback: 0,\n",
        "    regionalGraceStarted: 0, regionalGraceRecovered: 0,\n    clickExtensionStarted: 0, clickExtensionRecovered: 0, clickExtensionMiss: 0,\n    scenePointerSkipped: 0, sceneHoverSuppressed: 0, deadlineClick: 0, deadlineHover: 0, deadlinePromoted: 0, deadlinePendingLoad: 0, deadlineScanning: 0, deadlineAfterGrace: 0, deadlinePendingCenter: 0,\n    sequenceEarlyBackoff: 0, sequenceMemoryStarted: 0, sequenceMemoryShown: 0,\n    sequenceSpeculationDeferred: 0, sequenceSpeculationAvoided: 0,\n    hoverSlotReserved: 0, hoverSlotExpired: 0, hoverSlotBusy: 0, hoverSlotHeld: 0,\n    frameFirstConfirmed: 0, frameFirstChanged: 0,\n    regionalDeadlineWithCandidate: 0, regionalDeadlineMiss: 0,\n    regionalWarmFirst: 0, regionalPruned: 0, resourceObserved: 0, resourceMissing: 0, resourceRestricted: 0,\n    bareRegionalSkipped: 0, fullNotes: 0, fullPlaces: 0, fullRouteGraphics: 0, fullUnresolved: 0, fullMissingLayer: 0,\n    sdkFull: 0, sdkScoped: 0, sdkSkipped: 0, sdkFallback: 0,\n"
      ],
      [
        "  // Diagnostic only. One native request at a time, even if the pointer moves.\n  private geoFlight?: AbortController;\n  private geoNext = 0;\n  private geoRemaining = 5;\n  get geoProbeEnabled() { return this.geoEnabled; }\n  readonly sequenceFirst = typeof window !== 'undefined' &&\n    new URLSearchParams(window.location?.search ?? '').get('mlySequenceFirst') === '1';\n  readonly geoPreviewEnabled = typeof window !== 'undefined' &&\n    new URLSearchParams(window.location?.search ?? '').get('mlyGeoPreview') === '1';\n  private readonly geoEnabled = this.geoPreviewEnabled || typeof window !== 'undefined' &&\n",
        "  // Diagnostic only. One native request at a time, even if the pointer moves.\n  private geoFlight?: AbortController;\n  private geoNext = 0;\n  private geoRemaining = 5;\n  get geoProbeEnabled() { return this.geoEnabled; }\n  readonly hoverSlot = typeof window !== 'undefined' &&\n    new URLSearchParams(window.location?.search ?? '').get('mlyHoverSlot') === '1';\n  readonly sequenceFirst = typeof window !== 'undefined' &&\n    new URLSearchParams(window.location?.search ?? '').get('mlySequenceFirst') === '1';\n  readonly geoPreviewEnabled = typeof window !== 'undefined' &&\n    new URLSearchParams(window.location?.search ?? '').get('mlyGeoPreview') === '1';\n  private readonly geoEnabled = this.geoPreviewEnabled || typeof window !== 'undefined' &&\n"
      ],
      [
        "        })\n      },\n      sdkDiagnostics: { version: 1, minimumSpanMs: 1, syncCalls: Object.fromEntries(\n        Object.entries(this.callStats).map(([action, stats]) => [action, { ...stats }])) },\n      frameDiagnostics: { lookbackMs: 500, actionCounts: { ...this.actionCounts } },\n      sequenceFirst: this.sequenceFirst,\n      geoPreviewEnabled: this.geoPreviewEnabled,\n      geoComparisonEnabled: this.geoEnabled,\n      nativeComparisonEnabled: this.compareNative,\n      sceneHoverIsolation: this.isolateSceneHover || this.host.sceneTrial === 'lineOff',\n",
        "        })\n      },\n      sdkDiagnostics: { version: 1, minimumSpanMs: 1, syncCalls: Object.fromEntries(\n        Object.entries(this.callStats).map(([action, stats]) => [action, { ...stats }])) },\n      frameDiagnostics: { lookbackMs: 500, actionCounts: { ...this.actionCounts } },\n      hoverSlot: this.hoverSlot,\n      sequenceFirst: this.sequenceFirst,\n      geoPreviewEnabled: this.geoPreviewEnabled,\n      geoComparisonEnabled: this.geoEnabled,\n      nativeComparisonEnabled: this.compareNative,\n      sceneHoverIsolation: this.isolateSceneHover || this.host.sceneTrial === 'lineOff',\n"
      ],
      [
        "  get reportResourceTiming() { return this.trace?.reportResourceTiming; }\n  get previewVisit() { return this.trace?.previewVisit; }\n  get visibleClock() { return this.trace?.visibleClock; }\n  get tileEvent() { return this.trace?.tileEvent; }\n  get measureRepresentative() { return this.trace?.measureRepresentative; }\n  get sequenceFirst() { return !!this.trace?.sequenceFirst; }\n  get geoPreviewEnabled() { return !!this.trace?.geoPreviewEnabled; }\n  get probeGeo() { return this.trace?.geoProbeEnabled ? this.trace.probeGeo : undefined; }\n  get isolateSceneHover() { return this.host.sceneTrial === 'lineOff' || this.trace?.isolateSceneHover === true; }\n  get probeCoverage() { return this.trace?.nativeProbeEnabled ? this.trace.probeCoverage : undefined; }\n",
        "  get reportResourceTiming() { return this.trace?.reportResourceTiming; }\n  get previewVisit() { return this.trace?.previewVisit; }\n  get visibleClock() { return this.trace?.visibleClock; }\n  get tileEvent() { return this.trace?.tileEvent; }\n  get measureRepresentative() { return this.trace?.measureRepresentative; }\n  get hoverSlot() { return !!this.trace?.hoverSlot; }\n  get sequenceFirst() { return !!this.trace?.sequenceFirst; }\n  get geoPreviewEnabled() { return !!this.trace?.geoPreviewEnabled; }\n  get probeGeo() { return this.trace?.geoProbeEnabled ? this.trace.probeGeo : undefined; }\n  get isolateSceneHover() { return this.host.sceneTrial === 'lineOff' || this.trace?.isolateSceneHover === true; }\n  get probeCoverage() { return this.trace?.nativeProbeEnabled ? this.trace.probeCoverage : undefined; }\n"
      ]
    ]
  ],
  [
    "src/runtime/widget.tsx",
    [
      [
        "      }\n    };\n    const resolvePreview = async () => {\n      this._hoverTimeout = null;\n      if (!isCurrent()) return;\n      try {\n        if (!sequencePreviewVisible && !cachedPreviewId) renderImageryHoverCard(this.tooltipDiv, null, undefined, true, this._presentation, finishPreview);\n        totalTiming?.mark?.('resolveStart');\n        beginFallback();\n        const previewId = cachedPreviewId || await hoverBearingImageId({\n",
        "      }\n    };\n    const resolvePreview = async () => {\n      this._hoverTimeout = null;\n      if (!isCurrent()) return;\n      const releaseSlot = progressive && !cachedPreviewId && frameTarget?.lookup &&\n        this._sequenceDiagnostics?.hoverSlot && this._userPaused !== false &&\n        !this.state.isLoading && this._imageryOpeningRequest == null\n        ? this._backgroundRequests.reserveHover(controller.signal, key => this._sequenceDiagnostics?.reportPick?.(key))\n        : undefined;\n      try {\n        if (!sequencePreviewVisible && !cachedPreviewId) renderImageryHoverCard(this.tooltipDiv, null, undefined, true, this._presentation, finishPreview);\n        totalTiming?.mark?.('resolveStart');\n        beginFallback();\n        const previewId = cachedPreviewId || await hoverBearingImageId({\n"
      ],
      [
        "        const remaining = dwell - (performance.now() - started);\n        if (remaining > 0) this._hoverTimeout = setTimeout(async () => {\n          this._hoverTimeout = null;\n          await enrich(previewId, cached, fallbackDate);\n        }, remaining);\n        else await enrich(previewId, cached, fallbackDate);\n      } catch (error) {\n        if (!isCurrent()) return;\n        if (progressive) stopFallback();\n        logPreviewFailure(\"nearby frame\", error);\n        if (sequencePreviewVisible) { finishPreview?.(); return; }\n        showPreviewNotice(error instanceof Error && error.name === \"TimeoutError\"\n          ? this._owned(\"Nearby imagery is taking longer to respond. Try again; downloaded tiles will be reused.\")\n          : this._owned(\"Nearby imagery could not load. Check your connection and try again.\"));\n      }\n    };\n    // A decoded same-sequence image can be shown even during dwell. Keep the\n    // original frame lookup active and never pass this ID to click selection.\n    if (progressive && !cachedPreviewId && isCurrent()) {\n",
        "        const remaining = dwell - (performance.now() - started);\n        if (remaining > 0) this._hoverTimeout = setTimeout(async () => {\n          this._hoverTimeout = null;\n          await enrich(previewId, cached, fallbackDate);\n        }, remaining);\n        else {\n          // Enqueue synchronously, then release before waiting on the network.\n          const pending = enrich(previewId, cached, fallbackDate);\n          releaseSlot?.();\n          await pending;\n        }\n      } catch (error) {\n        if (!isCurrent()) return;\n        if (progressive) stopFallback();\n        logPreviewFailure(\"nearby frame\", error);\n        if (sequencePreviewVisible) { finishPreview?.(); return; }\n        showPreviewNotice(error instanceof Error && error.name === \"TimeoutError\"\n          ? this._owned(\"Nearby imagery is taking longer to respond. Try again; downloaded tiles will be reused.\")\n          : this._owned(\"Nearby imagery could not load. Check your connection and try again.\"));\n      } finally {\n        releaseSlot?.();\n      }\n    };\n    // A decoded same-sequence image can be shown even during dwell. Keep the\n    // original frame lookup active and never pass this ID to click selection.\n    if (progressive && !cachedPreviewId && isCurrent()) {\n"
      ]
    ]
  ]
];
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const root = fs.realpathSync('.');
const backup = path.join(os.tmpdir(), 'mapillary-18-69-' + hash(root).slice(0,24));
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
  if (args.some(arg => !['--check','--undo'].includes(arg))) throw Error('Usage: node hover-slot.cjs [--check] [--undo]');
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
  })) return console.log('Phase 18.69 source already present. No files changed.');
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
  if (saved && !undo) return console.log('Phase 18.69 already installed.');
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
  console.log(undo ? 'Phase 18.68 restored.' : 'Phase 18.69 installed. Keep the backup for undo at ' + backup);
}
try { main(); } catch(error) { console.error(error.message); process.exitCode=1; }
