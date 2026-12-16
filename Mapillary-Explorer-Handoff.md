# Mapillary Explorer | Development handoff after 18.47

**Resume with Phase 18.48 — large vector tile processing and main-thread responsiveness.** The user has completed live 2D and 3D tests of 18.47. No 18.48 implementation has been delivered. The next step is a code investigation and reproducible benchmark. No additional general browser test is needed before starting.

## Paste this into the next account

> Read the attached handoff and both 18.47 reports. Continue development of my Mapillary Explorer widget from 18.47. Verify the repository and local changes before editing. Start 18.48 by tracing the large vector tile decode and indexing paths, measuring where synchronous work occurs and comparing cooperative processing with worker offload. Preserve accurate selection, existing functionality, visual quality and cache budgets. Implement the best supported, reversible improvement, test it and deliver a Windows-friendly Node installer with undo. Distinguish measured findings from hypotheses. Do not claim a live ArcGIS speedup from a synthetic benchmark.

## 1. Recover the right working copy

- Project is Mapillary Explorer 5.0 for ArcGIS Experience Builder Developer Edition. The user's current installation is Experience Builder 1.22 on Windows, using pnpm. MapillaryJS 4.1.2 was inspected. The phase numbers are development checkpoints, separate from the widget version.
- Last verified Git base is `05c52ae37d46e6ed558eff748fd053090c8abd40` (“activating current activities v35”). It already contained work through 18.42. The prior cloud working tree had **12 modified files on top of that commit**. The current remote tip and the user's local Git status may differ.
- The user's browser has run 18.47. Check the local files before applying anything. Preserve user edits. Never reset an existing working tree just to reproduce this snapshot.
- The optional companion ZIP contains this Markdown, two raw local performance reports, a combined Git patch, five installers and a read-only source checker. It omits the full repository, local backups, access tokens and Experience Builder. The next account needs access to the widget repository or a sanitized current source snapshot. No previous cloud workspace is required.

Windows widget directory

```bat
cd /d C:\Users\BURAK\Desktop\arcgis-experience-builder-1.22\client\your-extensions\widgets\mapillary-explorer
git status --short
git log -1 --oneline
node check-capture-guard.cjs
```

Copy the checker into the widget directory first. It checks selected source markers only. Expected results are SequenceDiagnostics.ts 3/3, sequenceOpening.ts 3/3, widget.tsx 3/3 and hoverCard.ts 2/2. A Git-patched copy may have no installer backup.

**Choose one recovery path.** For current source, inspect differences and continue without reinstallation. For a clean copy of the exact base, use either the combined patch or the five installers in order. Do not apply both. Paths in the patch are relative to the widget repository root.

```bash
git apply --check 18.43-18.47.patch
git apply 18.43-18.47.patch
```

Alternatively, copy the installer files into a clean widget root and run them there.

```bat
node imagery-availability.cjs
node frame-diagnostics.cjs
node native-highlights.cjs
node sdk-stalls.cjs
node capture-guard.cjs
```

The installer sequence was replayed on the corresponding files from the base and matched all 12 working files byte for byte. The combined patch passed git apply --check. Installer rollback uses `node filename.cjs --undo` in reverse installation order. Keep the hidden local backup files. Rollback refuses conflicting edits. Applying the Git patch creates no installer backups.

## 2. Product priorities and earlier work

The user is building a professional GIS widget. Preserve fast exploration, stable frame delivery, exact capture identity, location accuracy and responsiveness on ordinary hardware. Prefer small reversible changes. Report uncertainties and keep runtime diagnostics local, bounded and opt-in.

- Earlier work covered compact point cloud drilldowns, lasso/depth tools, keyboard guidance, light and dark themes, documentation, installer workflows, traffic sign and object filters, panel close controls and hover behavior. Avoid unrelated UI changes.
- Signs and objects use locally delivered raster sprites with 1×/2× handling, manual scaling and native zoom-aware sizing. The SVG overlay and 4× experiment were set aside. Preserve existing WebP/PNG handling, filters, opacity, overlap and first-activation sharpness. No sprite work is pending for 18.48.
- Earlier coverage work separated first viewport readiness from optional sequence work, shared tile requests, limited prefetch and reused decoded previews. Phases 18.37–18.39 addressed large tiles, shared budgeting and retained buffers. Preserve existing limits and verify the owners in source.
- 18.40 introduced bounded adaptive matches for eligible cached, filtered, same-sequence frames. Zoom 6–8 uses up to 6 px and 1,500 m, 9–11 up to 3 px and 400 m. Preserve precise higher-zoom behavior and explicit selections. Check current source before changing thresholds.
- 18.41–18.42 tested native coverage hit testing and a geographic Graph probe. Earlier results showed no faster correct geographic match in a small sample. Keep probes observational. Leave `mlyGeoProbe` off for normal benchmarks.

## 3. Delivered checkpoints

| Phase | Installer | What it does |
|---|---|---|
| 18.43 | imagery-availability.cjs | Rechecks thumbnail-less metadata on a later hover after 30 seconds, classifies nested HTTP status, retains retry/cooldown policy and correlates missing previews with viewer outcomes. |
| 18.44 | frame-diagnostics.cjs | Records bounded widget activity during stalls and the preceding 500 ms, with graphics counts and index, coverage, navigation and layer markers. |
| 18.45 | native-highlights.cjs | Inserts native highlights in display order, avoids redundant reorder/visibility calls, shares pending hover work and cancels obsolete pending hover during navigation. Preserves fixed-style layers and independent two-entry hover/selection caches. |
| 18.46 | sdk-stalls.cjs | Adds SDK script and function fingerprints where available, script offsets, invocation types and timings for selected synchronous calls. A returned Promise ends the synchronous measurement immediately. |
| 18.47 | capture-guard.cjs | Adds a per-widget 64-entry, 30-second availability guard, localized feedback, exact-target retry and anonymous counters. No additional mandatory request on opening. |

A simulated 76-attachment test produced 674 reorder requests before 18.45 and zero after, with identical final ordering. This was a mock collection test. The live workload varied between runs.

## 4. Availability incident and unresolved limits

In a single session the initial Ukraine segment had 19 confirmed and 15 failed openings. Germany added six confirmed, one hidden and zero failed. Returning to Ukraine added one confirmed and six failed. The user also observed unavailable images on Mapillary's official website. This supports capture-specific or regional availability differences. The reason is unverified. Avoid country rules, war-related claims, access workarounds and silent substitutions.

MapillaryJS 4.1.2 GraphConverter uses thumb_1024_url for regular images and thumb_2048_url for spherical images. A missing required URL can synchronously error in ImageCache.cacheAssets$, reset its observable in finalize and leave Image.cacheAssets$ calling .pipe() on null. This exact TypeError was reproduced locally with simulated missing artwork. A missing mesh alone has an empty-mesh fallback. The reproduction establishes a possible mechanism, not the cause of every production failure.

The widget's hover request already contains thumb_256_url, thumb_1024_url and is_pano. The 18.47 metadata guard deliberately requires a matching ID, is_pano === false and both URLs explicitly null. Omitted fields, a missing preview alone or panorama metadata do not qualify. After the exact null-pipe exception, the existing recovery waits 350 ms and probes getImage with a 400 ms bound. A confirmed absent target is remembered temporarily. Timeout, transport failure and rate limiting do not establish absence. Retry clears the chosen ID's hint. Repeated failures can still occur on new IDs, expired hints or explicit retry.

Both latest runs recorded four remembered failures each. Neither recorded a prevented opening. Guard activation is verified, live suppression remains unverified. Later, click the exact same unavailable capture twice within 30 seconds without pressing Retry, then try a healthy capture. Check the counters and whether the old image stays visible. At low zoom, nearby clicks can resolve to distinct IDs.

## 5. Latest 18.47 measurements

Use the companion files `18.47-2d.json` and `18.47-3d.json`. They are separate sessions, not a controlled A/B experiment. Use byView for view-specific measurements. The 3D run transitioned from 2D at 4.04 s. Times below are milliseconds unless stated.

| Metric | 2D | 3D |
|---|---:|---:|
| Session seconds | 140.7 | 104.3 |
| SDK openings / confirmed / failed | 16 / 12 / 4 | 15 / 11 / 4 |
| Null-pipe / remembered / prevented | 4 / 4 / 0 | 4 / 4 / 0 |
| Click to image median / p95 | 975 / 1,996 | 903 / 2,609 |
| Hover highlight median / p95 | 18 / 1,200 | 747 / 1,517 |
| Hover frame lookup median / p95 | 1,360 / 4,020 | 612 / 1,017 |
| Hover to thumbnail median / samples | 1,291 / 8 | 1,537 / 5 |
| Tile load median / p95 | 530 / 3,665 | 557 / 2,542 |
| Frame intervals / over 100 ms | 10,169 / 98 | 5,540 / 100 |
| Maximum view frame gap | 1,523.5 | 1,098.4 |
| Sequence builds / oversized / hits | 46 / 28 / 7 | 0 / 0 / 0 |
| Timed index builds / median / p95 | 39 / 423 / 1,934 | No samples |
| Largest instrumented synchronous SDK call | 2.2 | 7.9 |

### What the traces establish

- **2D ArcGIS** — script key `ab34b5fa`, offset `78174`, promise callback. Five of the retained slowest frames contained scripts of 1,476, 1,477, 1,344, 866 and 732 ms. Each overlapped tile loading. No instrumented synchronous SDK call overlapped those frames.
- **2D widget** — offset `834950` accounted for roughly 904 and 586 ms at 110.95 s and 120.68 s. Both coincided with indexing activity. The very long interval between indexRequest and indexBuild in one frame makes the synchronous part of get() worth isolating. Neither offset nor temporal overlap identifies the function conclusively.
- **3D** — no sequence index builds. The three largest 3D gaps, roughly 540, 759 and 1,098 ms, clustered around 8.3–9.7 s with context-ready active. ArcGIS key `ab34b5fa`, offset `139892`, function key `01031605`, user callback. Offset `78174` also appeared once at about 241 ms. Address 3D initialization separately.
- Fingerprints are comparison hints. A changed build may move offsets. Only selected SDK calls are instrumented. Short synchronous calls can initiate expensive asynchronous work. Timed spans include waiting and yields. Do not sum overlapping measurements or equate elapsed time with main-thread CPU time. Small hover samples limit percentile comparisons.

## 6. Phase 18.48 investigation and implementation plan

1. Inspect `src/runtime/widget.tsx` around `getSequenceTileIndex`, `bindTileSequenceHighlights`, `nearestCoverageImage` and all `new VectorTile` call sites. Trace downstream decoding for anchors, lines, points and repeated buffer use. Check the actual installed @mapbox/vector-tile and Pbf versions.
2. Read `src/features/coverage/SequenceTileIndex.ts`, `SharedTileRequests.ts`, `TileSequenceHighlights.ts` and `CoverageFrameLookup.ts`. The current sequence index defaults to 8 MiB and 16 entries. A large-tile threshold is 512 KiB. Confirm current budgets before modifying anything. Scans have roughly 4 ms yield deadlines. Initial decode(buffer).layers runs synchronously. Inspect work before the first yield, feature reads, allocations, finalization and eviction. Do not assume decode is the dominant cost.
3. Benchmark the original path first with realistic anonymous vector tile fixtures at several sizes and feature densities. Include cold, cached, oversized, repeated, concurrent and cancelled operations. Separate synchronous decode, longest uninterrupted scan slice, scheduling waits, packing, rendering and end-to-end latency. Use production decoders. Report fixture sizes, sample counts, environments and tail latency.
4. Compare cooperative main-thread scheduling with worker offload for large tiles. Verify Experience Builder 1.22 bundling, deployment paths, CSP and worker startup. Never detach a buffer owned by shared consumers. Measure copy/transfer and memory overhead. Consider compact results and a bounded fallback for unavailable workers. Avoid a large dependency or global cache increase for a small measured benefit.
5. Preserve cancellation, stale-result rejection, foreground priority, in-flight deduplication, ID precision, filters, sequence membership, geometry order, wraparound and exact clicks. Verify outputs against the original on the same fixtures. Keep small-tile and warm paths fast. Treat CPU and memory results separately.
6. If supported by measurements, implement the smallest effective reversible change. Add opt-in timing as needed to validate the targeted work. Compare old and new on identical fixtures. If the SDK dominates, report that limitation and isolate the widget improvement independently.
7. Deliver an installer for the actual 18.47 source, automated tests, measured before/after results, known limitations, undo instructions and a short controlled 2D retest. Provide a 3D smoke test for regressions. No need to request additional general logs before doing this work.

### Subsequent roadmap

- **18.49** — isolate ArcGIS initialization and asynchronous coverage rendering, including early 3D context work. Consider diagnostic-only controlled feature comparisons. Keep normal production behavior intact.
- **18.50** — improve immediate 3D hover feedback while preserving the accurate native highlight.
- **18.51** — thumbnail consistency, including cold vs warm metadata and pixel delivery.
- **18.52** — availability and reliability verification, including repeat guard, explicit retry, recovery, rapid navigation and selection rollback.
- **18.53** — final performance validation, documentation, diagnostic cleanup and release checks. These are proposed priorities, not completed work.

## 7. Testing and release workflow

The prior cloud environment supported Node, TypeScript, Chromium and controlled fixtures. Full Experience Builder and live ArcGIS were on the user's Windows machine. Resolve the repository's dependencies in the new environment. Old /tmp scripts and installed modules are not guaranteed to transfer.

Useful starting commands from the widget root

```bash
node --test tests/sequenceTileIndex.test.cjs tests/tileSequenceHighlights.test.cjs tests/coverageClickDispatch.test.cjs tests/sequenceDiagnostics.test.cjs
node --test tests/sequenceOpening.test.cjs tests/hoverBearingRuntime.test.cjs tests/nativeTileHighlightCache.test.cjs
git diff --check
```

The last 15-suite selection produced **295 passes and three failures**, also reproduced on 18.46. Two are in sequencePerformanceRuntime.test.cjs (time-travel work sharing and obsolete enrichment cancellation). One is in hoverPreviewStatus.test.cjs (coverage bar status priority). Reproduce the baseline before assessing regressions. No full production build was verified in the previous cloud workspace.

Deliver self-contained Node CJS installers run from the widget root. Validate all edits before writing, allow CRLF, reject incompatible files, preserve existing work, back up original bytes and reject undo if files have subsequently changed. Test install and byte-for-byte undo on disposable copies. Never distribute real credentials, private asset URLs, local backup archives or user-specific manifest contents.

### Live verification

From the Experience Builder client directory, restart `pnpm start` when needed, wait for compilation and hard-refresh with DevTools cache disabled. Open the experience with `mlyPerf=1`. In the correct browser console verify the running build.

```javascript
console.table(mlyPerf().map(r => ({
  avoidedMissingAsset: r.pickCounts.avoidedMissingAsset,
  avoidedRepeatedFailure: r.pickCounts.avoidedRepeatedFailure,
  sdkFailureRemembered: r.pickCounts.sdkFailureRemembered
})))
```

Numeric zeros are valid. Undefined values previously indicated an older running build even though all source markers were present. A client restart and fresh page resolved that mismatch.

```javascript
copy(JSON.stringify(mlyPerf(), null, 2))
```

Save each snapshot with its build, view, workload, cache state and whether the page was refreshed. Use `mlyPerfReset()` for an intentional new diagnostic window after saving the old report. It does not create a cold browser cache. Keep cumulative counters intact during same-session geographic comparisons. Read reports locally and avoid uploading identifying production data.

**Decision for the next developer** — continue from the verified code, start with the 2D widget-side stall and benchmark it. Preserve 18.47. A worker is an option to evaluate, not a predetermined solution.
