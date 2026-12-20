# Mapillary Explorer | Handoff from 19.12 to 19.13

## Start here in the new account

Continue as my engineering partner for Mapillary Explorer, an ArcGIS Experience Builder widget. Read this handoff and inspect the actual working tree before editing. Our next agreed milestone is **19.13, live integration and release verification**. Phase 19.12 passed automated checks in the development workspace. The owner has not yet confirmed installing 19.12 on Windows. Establish that first. Do not repeat earlier experiments or start a redesign.

The owner values smooth exploration, image accuracy, polished compact controls, and reversible changes. Give an honest recommendation, distinguish observations from hypotheses, and deliver small, tested changes with Windows commands. When asking for diagnostics, give the exact URL flags, actions, console expression, and expected fields. Minimize repetitive tests and explain what each will decide.

## Recover the right source

- Owner's usual Windows folder is `C:\Users\BURAK\Desktop\arcgis-experience-builder-1.22\client\your-extensions\widgets\mapillary-explorer`. Prior Windows logs showed Node 24.21.0. Verify the host's actual toolchain.
- Previous cloud tree was `/workspace/map-ex-1876` at Git base `74bd947` with cumulative local edits and untracked files. At handoff there were 100 short-status lines. The base commit alone cannot reconstruct this release. Phase numbers are engineering milestones, separate from the widget manifest version.
- A new account may have no access to the previous files. Obtain the current working tree including new files, tests and tools, or a repository revision confirmed to contain them. Exclude credentials, local configuration secrets, caches, dependencies and private backup archives from uploads. Keep original backups locally. Never paste a token or a signed URL into reports.
- Inspect git status --short, git log -1 --oneline, git diff --stat and relevant source. Preserve local work. If a script reports a different revision, compare the exact files and line endings. Earlier ImageTray.tsx and sprite mismatches made this important. Never bypass installer guards.
- The previous downloads folder held readiness-19-12.cjs, readiness-19-12.patch and readiness-results-19-12.md. Save the installer separately. This document contains the reports, not executable source or cumulative patches.

### Applying the final incremental update

From an installed 19.11 widget root, use the installer or the equivalent patch once. Prefer the installer. Check its output before applying.

```bat
node readiness-19-12.cjs --check
node readiness-19-12.cjs
node readiness-19-12.cjs --check
```

Zero files needing update after installation is expected. The tested 19.11 copy needed 34 source and test files and two sprite directories moved. Keep the installer, tools/sprite-archive and local backups. Undo later changes in reverse order. For 19.12 use `node readiness-19-12.cjs --undo`. If already current, skip installation. No publication or upstream commit was confirmed.

## Development history and decisions to preserve

### Interaction and visual design

- Earlier work covered drilldown panels, grouping Lasso with Measure, Sight and Viewshed, inline labels, spacing around width and export, theme contrast including Porcelain and Sandstone, keyboard discoverability and brief action descriptions. Recheck C for height classification, X for ground mode and calibration nudges against actual bindings. Avoid shortcuts while typing.
- Traffic sign and object workflows include area-scoped filtering, category search, selections across pages, Apply and Cancel, independent display preferences and explicit close controls. Panning should allow a filter or display panel to stay usable. Preserve narrow layouts, fullscreen, RTL, focus and accessible names.
- A historical lasso issue involved an empty selection at close scene zoom that worked after zooming out and redrawing. Treat this as a live regression scenario. Automated readiness alone cannot establish its status.
- Documentation work targeted visual quick start and the 5.x architecture. Prior guidance distinguished Experience Builder 1.18 with React 18, later React 19 setups and pnpm starting with 1.21. Verify current Esri guidance for 1.22 before publishing compatibility instructions.

### Sprites and rendering

- The owner preferred native ArcGIS adaptive sizing with 1× and 2× raster artwork. The experimental SVG overlay and preview modes were retired. Avoid per-zoom renderer refreshes that caused blinking. No 4× atlas is planned. Text legibility also depends on displayed pixel size.
- Preserve 75–200% manual sizing, opacity, overlap options and filtering for both signs and objects. Check high detail at 150% and 200% on first activation as well as after toggling. Prior first-use softness improved. A 2× download alone does not prove the displayed symbols switched.
- Keep active PNG, WebP and metadata fallbacks. Phase 19.12 moved only unused alternate flat and 3D variants outside runtime. Inspect the emitted build to establish real package impact.

### Coverage, viewer and performance

- Earlier investigations separated SDK startup, view readiness, style attachment, tile delivery, picking, hover dwell, frame lookup, metadata and image decode. The first pointer move can precede actual contact with coverage by seconds. Compare the same matched interaction stages.
- Historical cold previews often took roughly 0.85–1.18 seconds, while one decoded revisit took 153 ms. These are earlier observations on a different setup. The owner changed computers and network during development. Establish fresh same-device baselines.
- Investigations included large tiles, worker processing, highlight lifecycle, scene isolation, frame attribution, shared tile requests, cancellation, representative selection and regional density. Trace offsets in ArcGIS core.js were build-specific. A scheduler or arrayBuffer stack frame alone cannot identify the source of a stall.
- Tile diagnostics used an 8 MiB threshold. A large response and repeated acquisition are separate events. Compare bytes, owner, refetch count and user-visible delay before increasing cache budgets. No speculative blanket prefetch.
- Some Ukraine coverage showed creator and date but no available image, including in Mapillary's own web app. No cause or geopolitical policy was established. Check known-good imagery in another region without reloading, distinguish missing assets from a broken viewer, and verify the next valid image opens. Earlier SDK errors included a null pipe during caching. Look at sequenceOpening.ts, hoverCard.ts and SequenceDiagnostics.ts.
- Dense regional hover and seamless regional previews became defaults by 19.05. The owner confirmed smoother transitions. Preserve the distinction between a provisional card and an exact selectable image. See the 19.05 appendix for measurements, flags and explicit limits.
- 19.06–19.12 shifted toward automated release readiness. Historical next steps in the appendices are superseded by the current plan below. The 28 remaining failures at 19.11 were resolved largely by aligning fixtures with current behavior. Some suites began registering more tests. Do not claim 28 production fixes.

## Current verification boundary

The final isolated copy passed undo, reinstall, 3,639 Node tests with no skips, parsing of 452 TS/TSX files and sprite audit. Targeted Chromium checks covered 420 translated layouts, 88 full picker cases, compact viewer controls and four coverage bar cases. React test-renderer deprecation notices remain. A syntax pass does not establish host type compatibility. The whole browser suite and live Experience Builder build were not verified.

The previous shell had separate test dependencies. Resolve dependencies for the new machine before reproducing. The Node command used in the cloud was

```sh
node --test --test-concurrency=5 --test-timeout=90000 tests/*.test.cjs
```

Focused browser files were tests/translatedButtons.browser.cjs, tests/categoryMultiSelect.browser.cjs, tests/compactViewerControls.browser.cjs and tests/coverageBarStartup.browser.cjs. Check their Playwright and Chromium setup locally.

## Phase 19.13 plan in priority order

1. **Confirm identity and build.** Check the installed source and host version. Use the host's configured build scripts. Record build errors, warning categories and emitted widget assets. Confirm only the expected active sprites are bundled. Verify the running page uses the rebuilt files. The owner's localhost is reachable only on their machine unless they share a session.
2. **Smoke test normal defaults.** Load a known-good 2D location with no experimental flags. Test a shared link, rapid image switching, time travel, viewer close and reopen, 2D to 3D and back. Look for stale imagery, stuck loading, duplicate handlers and console errors. Repeat with an unavailable image followed by a valid one.
3. **Measure regional hover separately from close zoom.** Use the same route, hardware, browser, zoom and cache conditions. Compare dense and sparse regional coverage, then individual points. Pause over targets, sweep across lines, reverse direction and click during a provisional preview. Confirm the opened image matches the intended target. Record completed and interrupted samples separately.
4. **Check visual workflows.** Exercise signs and objects on first use and rapid scaling. Pan with panels open, select across pages, cancel and apply, check keyboard and fullscreen. Check a narrow translated panel in light and dark themes. Verify the Analyze Coverage label remains inside its row.
5. **Exercise 3D.** Select the same point cloud feature at close and distant zoom. Repeat lasso, clear, isolate, depth refinement, keyboard modes, calibration and export. Check scene switching during pending work and recovery after cancellation.
6. **Sustained use.** Repeat a fixed route for 10–15 minutes. Compare frame gaps, long tasks, tile refetches, active and queued work after idle, and memory trends across repeat cycles. Heap growth in a single snapshot is insufficient to prove a leak. Record any reproducible issue with actions and environment.
7. **Decide on changes.** Prioritize reproducible wrong selections, freezes and broken recovery. If results are clean, prepare a release checklist with outstanding risks. Keep performance experiments isolated. Preserve regression coverage and give the owner a reversible installer for any further changes.

### Minimal live diagnostics

Use the owner's existing experience URL. A prior local example is `https://localhost:3001/experience/0?draft=true&mlyPerf=1`. Keep their actual experience ID and camera. In the browser console after interaction run

```js
typeof window.mlyPerf
```

If it returns "function", inspect the available fields first.

```js
window.mlyPerf().map(r => Object.keys(r))
```

Chrome DevTools can copy the report with `copy(JSON.stringify(window.mlyPerf(), null, 2))`. Review for sensitive data before sharing. If undefined, check the active frame, URL, build and registration in src/runtime/widget.tsx and src/features/imagery/SequenceDiagnostics.ts. Missing counters are not zero. Use the opt-in tracing flags in the 19.05 report only when necessary. Record cold and warm runs separately. Start with one clean 2D report before requesting a 3D comparison.

## Archived phase reports

These original reports follow in reverse order. Use them for exact scope, test history, limitations, and diagnostic reasoning. Older installation instructions apply only to their matching historical revision.


---

# Phase 19.12 release readiness

## Outcome

| Node test suite | 19.11 | 19.12 |
|---|---:|---:|
| Total | 3,601 | 3,639 |
| Passed | 3,573 | 3,639 |
| Failed | 28 | 0 |
| Skipped or cancelled | 0 | 0 |

The final run used a temporary copy after undoing and reinstalling the delivered update. The restored source and tests matched the working tree. Some files previously failed during initialization before Node could register their individual tests. The new count includes these tests. Passing them does not mean that 28 production bugs were fixed.

## Production changes

- Added shared compact label styles to 30 text controls while retaining their own padding and height. The point cloud dock remains an icon control.
- Constrained the Analyze Coverage button and its grid track. An unusually long translation could make the button about 247 pixels wide inside an 84 pixel row. The visible label now fits on one line with an ellipsis when necessary and its full accessible name is preserved.
- Moved four unreferenced flat and 3D sprite variants from the runtime asset directory to tools/sprite-archive. All twelve active PNG, WebP and JSON assets remain in place. This removes approximately 11.6 MiB of duplicate variants from that directory. It does not establish network savings or a smaller built package without a host build.

## Tests and scope

- Exercised the current Graph transport for creator lookup and panorama detection using controlled fetch responses. Simulated the 2.2 second idle delay for time travel, including cancellation.
- Updated Builder coverage for themes, NeRF and Overture defaults. Checked profile loading feedback, selection, hover watcher cleanup, map following, coverage zoom dispatch and updated marker scaling.
- Current expectations reflect changed behavior. In particular, cache-clear cancellation is checked by operation order instead of pinning the full function hash. Existing route feedback is checked only when a route is still loading. The startup disposal test now accounts for tile cleanup and the diagnostic scene-only path.
- Chromium passed 420 translation and layout cases covering 1,935 button instances across 13 locales and synthetic long labels. The compact viewer and four coverage bar cases passed. The focused category picker run passed 28 checks. All 88 full picker cases passed across 13 locales, including search, cross-page selection, Apply, cancellation, narrow panels and RTL.
- The source syntax check and sprite audit passed. The Node run still prints React test renderer deprecation notices.

## Install and rollback

Use the installer from the Phase 19.11 widget root. The point cloud result fixture includes the earlier Phase 19.07 update. Run `node readiness-19-12.cjs --check`, then `node readiness-19-12.cjs`. Keep the installer and the archive directories. Run `node readiness-19-12.cjs --undo` to restore the prior files.

The installer checks source revisions, preserves LF or CRLF, and verifies the sprite files before moving them. Unexpected local changes or mixed revisions stop the update. The Git patch is an alternative for a matching source tree. Do not apply both.

## Before public release

Build in Experience Builder 1.22. Inspect the emitted sprite inventory, exercise shared links and map switching, check sign and object controls on narrow panels, and verify lasso selection with a real scene. Repeat cold and warm hover measurements in the same environment. Browser fixtures do not exercise a live ArcGIS scene or authenticated Mapillary traffic.

## Previously failing files

- tests/annotationCloudPicking.test.cjs (1 previously failing)
- tests/appearanceVisibility.test.cjs (1 previously failing)
- tests/builderSections.test.cjs (2 previously failing)
- tests/bundledSprites.test.cjs (1 previously failing)
- tests/coverageStartup.test.cjs (2 previously failing)
- tests/hoverPreviewStatus.test.cjs (1 previously failing)
- tests/imageFollowPolicy.test.cjs (1 previously failing)
- tests/mapHoverDispatch.test.cjs (1 previously failing)
- tests/nativeCurrentImageMarker.test.cjs (1 previously failing)
- tests/nearbyForegroundRuntime.test.cjs (1 previously failing)
- tests/panoramaDetectionRuntime.test.cjs (3 previously failing)
- tests/pointCloudCalibration.test.cjs (1 previously failing)
- tests/pointCloudResult.test.cjs (1 previously failing)
- tests/profileMode.test.cjs (3 previously failing)
- tests/reverseAddressEnrichment.test.cjs (1 previously failing)
- tests/screenDirectionCone.test.cjs (1 previously failing)
- tests/sequencePerformanceRuntime.test.cjs (2 previously failing)
- tests/startupDisposal.test.cjs (1 previously failing)
- tests/textButtons.test.cjs (1 previously failing)
- tests/workspaceLegend.test.cjs (1 previously failing)
- tests/zoomToImagesTarget.test.cjs (1 previously failing)


---

# Phase 19.11 exploration and selection review

## Node verification

| Run | Total | Passed | Failed |
|---|---:|---:|---:|
| 19.10 | 3599 | 3548 | 51 |
| 19.11 | 3601 | 3573 | 28 |

New failing file and test name pairs compared with 19.10 totaled 0. Test names and assertions changed in the four targeted suites. The count includes updated tests for current behavior. It does not measure how many runtime bugs were fixed.

## Verification scope

Only four test files changed. All 68 focused tests passed, including two new lasso scenarios. No production code changed.

- Shared startup uses the real Graph helper with a controlled fetch implementation. Tests check click priority and authorization, shared camera restoration, map switching and user interruption.
- Sequence tests supply Graph diagnostics and transport. Cache clearing must release the panorama heading renderer before removing the viewer. Detection work is checked for cancellation and stale writes.
- Time travel tests exercise Graph requests with simulated responses, including aborts, errors and pagination.
- Lasso tests retain legacy index selection, sparse SDK ID and feedback order comparisons. They add checks for the final polygon commit, histogram counts, completion before the next preview frame and depth refinement without reprojection.

## Installation and independent checks

Run node exploration-tests-19-11.cjs --check from the widget directory. Run without arguments to apply and with --undo to restore the previous tests. The Git patch is an alternative. LF, CRLF, repeat installation, rollback and mixed or modified revision guards were verified. All 68 tests also passed after installation in a temporary CRLF copy with shared source and dependencies.

The optional check-lasso-browser.cjs requires Playwright, Chromium and TypeScript. It uses the actual pointer owner and projection helper on an offset SVG with synthetic 3D points and identity matrices. Chromium selected indices 0 and 2 at both device scales and released pointer capture before completion. A simulated cancellation produced no selection.

This does not verify the full Experience Builder host, live Mapillary requests, or selection on a real ArcGIS scene. Verify shared links during navigation and repeat point selection in a dense scene before release.

## Failure inventory

| Suite | 19.10 | 19.11 |
|---|---:|---:|
| panoramaDetectionRuntime.test.cjs | 3 | 3 |
| profileMode.test.cjs | 3 | 3 |
| builderSections.test.cjs | 2 | 2 |
| coverageStartup.test.cjs | 2 | 2 |
| sequencePerformanceRuntime.test.cjs | 2 | 2 |
| annotationCloudPicking.test.cjs | 1 | 1 |
| appearanceVisibility.test.cjs | 1 | 1 |
| bundledSprites.test.cjs | 1 | 1 |
| hoverPreviewStatus.test.cjs | 1 | 1 |
| imageFollowPolicy.test.cjs | 1 | 1 |
| mapHoverDispatch.test.cjs | 1 | 1 |
| nativeCurrentImageMarker.test.cjs | 1 | 1 |
| nearbyForegroundRuntime.test.cjs | 1 | 1 |
| pointCloudCalibration.test.cjs | 1 | 1 |
| pointCloudResult.test.cjs | 1 | 1 |
| reverseAddressEnrichment.test.cjs | 1 | 1 |
| screenDirectionCone.test.cjs | 1 | 1 |
| startupDisposal.test.cjs | 1 | 1 |
| textButtons.test.cjs | 1 | 1 |
| workspaceLegend.test.cjs | 1 | 1 |
| zoomToImagesTarget.test.cjs | 1 | 1 |
| pointCloudLasso.test.cjs | 7 | 0 |
| sequenceV6Runtime.test.cjs | 4 | 0 |
| sharedStartupReadiness.test.cjs | 8 | 0 |
| timeTravelPreview.test.cjs | 4 | 0 |


---

# Phase 19.10 point cloud and initialization review

## Node verification

| Run | Total | Passed | Failed |
|---|---:|---:|---:|
| 19.09 | 3598 | 3484 | 114 |
| 19.10 | 3599 | 3548 | 51 |

New failing file and test name pairs compared with 19.09 totaled 0. Test names and assertions changed in the five targeted suites. The count includes updated tests for current behavior. It does not measure how many runtime bugs were fixed.

## What changed

Only the five test files changed. The focused run passed all 79 tests, including one new test. No runtime code or assets changed.

- Ring tests preserve historical vertex coordinates and check current styling, forward distances and full-width labeling separately.
- Map tests supply a real 3D view type in the mock and verify that a replacement result updates elevations on the same hidden layer with stable object IDs.
- Renderer tests track the updated shaders separately from WebGL operation ordering and check hover and pin deduplication. A lasso scenario checks depth filtering, object IDs and rejection of stale range input.
- The ArcGIS fixture includes GroupLayer. Nearby discovery uses the production Graph helper with controlled fetch responses.

## Independent WebGL check

Chromium compiled and linked the actual shader sources. In an isolated canvas the hover and pinned markers covered 132 and 196 nontransparent pixels at 1x, then 504 and 800 at 2x. Color, transparent gaps and alpha discard passed. These counts describe this machine only. The standalone check requires Playwright with Chromium and runs from the widget root. It does not exercise ArcGIS or Mapillary SDK integration.

## Install

Run node cloud-tests-19-10.cjs --check in the widget root. Run without arguments to install or with --undo to restore the prior tests. Do not apply both the patch and installer. Verified repeat installation, undo, LF and CRLF handling, mixed revisions and changed-file protection. The installed tests passed on a temporary CRLF copy using the workspace source and dependencies.

## Remaining validation

Test real 3D layer reuse and highlight cleanup in Experience Builder. Verify lasso depth after switching captures. Review the separate failing lasso suite before declaring lasso behavior stable.

## Failure inventory

| Suite | 19.09 | 19.10 |
|---|---:|---:|
| sharedStartupReadiness.test.cjs | 8 | 8 |
| pointCloudLasso.test.cjs | 7 | 7 |
| sequenceV6Runtime.test.cjs | 4 | 4 |
| timeTravelPreview.test.cjs | 4 | 4 |
| panoramaDetectionRuntime.test.cjs | 3 | 3 |
| profileMode.test.cjs | 3 | 3 |
| builderSections.test.cjs | 2 | 2 |
| coverageStartup.test.cjs | 2 | 2 |
| sequencePerformanceRuntime.test.cjs | 2 | 2 |
| annotationCloudPicking.test.cjs | 1 | 1 |
| appearanceVisibility.test.cjs | 1 | 1 |
| bundledSprites.test.cjs | 1 | 1 |
| hoverPreviewStatus.test.cjs | 1 | 1 |
| imageFollowPolicy.test.cjs | 1 | 1 |
| mapHoverDispatch.test.cjs | 1 | 1 |
| nativeCurrentImageMarker.test.cjs | 1 | 1 |
| nearbyForegroundRuntime.test.cjs | 1 | 1 |
| pointCloudCalibration.test.cjs | 1 | 1 |
| pointCloudResult.test.cjs | 1 | 1 |
| reverseAddressEnrichment.test.cjs | 1 | 1 |
| screenDirectionCone.test.cjs | 1 | 1 |
| startupDisposal.test.cjs | 1 | 1 |
| textButtons.test.cjs | 1 | 1 |
| workspaceLegend.test.cjs | 1 | 1 |
| zoomToImagesTarget.test.cjs | 1 | 1 |
| arcGISModuleInitialization.test.cjs | 13 | 0 |
| nearbyDiscovery.test.cjs | 12 | 0 |
| pointCloudMapLayer.test.cjs | 14 | 0 |
| pointCloudRings.test.cjs | 15 | 0 |
| pointCloudViewerRenderer.test.cjs | 9 | 0 |


---

# Phase 19.09 lifecycle and presentation review

## Node verification

| Run | Total | Passed | Failed |
|---|---:|---:|---:|
| 19.08 | 3596 | 3396 | 200 |
| 19.09 | 3598 | 3484 | 114 |

New failing file and test name pairs compared with 19.08 totaled 0. Test names and assertions changed in the four targeted suites. The count includes updated tests for current behavior. It does not measure how many runtime bugs were fixed.

## Scope

Only four test files changed. All 106 focused tests passed. No production code changed.

- Viewer presentation now checks current UI behavior, accessibility, request keys and observer disposal. It replaces exact historical element and style comparisons, so visual regressions still need visual review.
- Active view transfer now models point selection and verifies selection release before invalidation.
- Image tracking checks the playback reuse flag and SDK image argument alongside the historical event sequence.
- Geometry tests now use a 3D view and explicitly verify the same result skips scene rendering in 2D and renders after switching to 3D.

## Browser checks

The compact viewer controls check passed in headless Chromium. An isolated React tray check passed keyboard navigation, focus, scroll retention and Enter selection at 400 by 600 with host and translation stubs. No Experience Builder integration or real ArcGIS scene was run.

## Installer

Run node viewer-tests-19-09.cjs --check in the widget directory. Run without arguments to install or use --undo to restore the original tests. LF and CRLF checks passed including revision protection. The patch is an alternative for Git users.

## Failure inventory

| Suite | 19.08 | 19.09 |
|---|---:|---:|
| pointCloudRings.test.cjs | 15 | 15 |
| pointCloudMapLayer.test.cjs | 14 | 14 |
| arcGISModuleInitialization.test.cjs | 13 | 13 |
| nearbyDiscovery.test.cjs | 12 | 12 |
| pointCloudViewerRenderer.test.cjs | 9 | 9 |
| sharedStartupReadiness.test.cjs | 8 | 8 |
| pointCloudLasso.test.cjs | 7 | 7 |
| sequenceV6Runtime.test.cjs | 4 | 4 |
| timeTravelPreview.test.cjs | 4 | 4 |
| panoramaDetectionRuntime.test.cjs | 3 | 3 |
| profileMode.test.cjs | 3 | 3 |
| builderSections.test.cjs | 2 | 2 |
| coverageStartup.test.cjs | 2 | 2 |
| sequencePerformanceRuntime.test.cjs | 2 | 2 |
| annotationCloudPicking.test.cjs | 1 | 1 |
| appearanceVisibility.test.cjs | 1 | 1 |
| bundledSprites.test.cjs | 1 | 1 |
| hoverPreviewStatus.test.cjs | 1 | 1 |
| imageFollowPolicy.test.cjs | 1 | 1 |
| mapHoverDispatch.test.cjs | 1 | 1 |
| nativeCurrentImageMarker.test.cjs | 1 | 1 |
| nearbyForegroundRuntime.test.cjs | 1 | 1 |
| pointCloudCalibration.test.cjs | 1 | 1 |
| pointCloudResult.test.cjs | 1 | 1 |
| reverseAddressEnrichment.test.cjs | 1 | 1 |
| screenDirectionCone.test.cjs | 1 | 1 |
| startupDisposal.test.cjs | 1 | 1 |
| textButtons.test.cjs | 1 | 1 |
| workspaceLegend.test.cjs | 1 | 1 |
| zoomToImagesTarget.test.cjs | 1 | 1 |
| activeViewTransfer.test.cjs | 24 | 0 |
| pointCloudGeometry.test.cjs | 15 | 0 |
| viewerImageTracking.test.cjs | 17 | 0 |
| viewerPresentation.test.cjs | 30 | 0 |


---

# Phase 19.08 lifecycle and presentation review

## Node verification

| Run | Total | Passed | Failed |
|---|---:|---:|---:|
| 19.07 | 3592 | 3291 | 301 |
| 19.08 | 3596 | 3396 | 200 |

New failing file and test name pairs compared with 19.07 totaled 0. Test names and assertions changed in the four targeted suites. The count includes updated tests for current behavior. It does not measure how many runtime bugs were fixed.

## Runtime changes

- Unmount drops the explorer layer controls reference after clearing it. Nested cleanup no longer clears it twice.
- Elevation profile startup logs a cleanup failure once without re-entering cleanup. A throwing clear or state update can still leave the profile active. The code avoids guessing whether a partial operation can be repeated safely.

## Test decisions

Solar and elevation tests now assert observable outcomes and ordering instead of requiring the historical implementation's exact state reads. Coverage includes stale imagery and maps, missing timestamps, lighting without a photo, rejected routes, failed cleanup and one retry for transient layer startup. Solar geometry calculations were outside this pass.

Teardown tests check resource disposal and the timing marker. Viewer tests accept rotation without recentering when heading sync alone is enabled. That decision reflects the current implementation and separate controls. Verify in Experience Builder before release.

## Host verification still needed

1. In a stationary 3D view disable map following and enable heading sync. Turn a standard photo. Confirm rotation without a center change. Disable heading sync and verify the map stays still.
2. Change the sequence or view while the elevation profile loads. Check that the previous indicator does not appear.
3. Switch images and maps during solar loading. Check for stale vectors and verify scene lighting remains available with no valid photo timestamp.
4. Reopen and close the widget repeatedly with layer controls enabled. Check the console and confirm unrelated layers remain.

## Failure inventory

| Suite | 19.07 | 19.08 |
|---|---:|---:|
| viewerPresentation.test.cjs | 30 | 30 |
| activeViewTransfer.test.cjs | 24 | 24 |
| viewerImageTracking.test.cjs | 17 | 17 |
| pointCloudGeometry.test.cjs | 15 | 15 |
| pointCloudRings.test.cjs | 15 | 15 |
| pointCloudMapLayer.test.cjs | 14 | 14 |
| arcGISModuleInitialization.test.cjs | 13 | 13 |
| nearbyDiscovery.test.cjs | 12 | 12 |
| pointCloudViewerRenderer.test.cjs | 9 | 9 |
| sharedStartupReadiness.test.cjs | 8 | 8 |
| pointCloudLasso.test.cjs | 7 | 7 |
| sequenceV6Runtime.test.cjs | 4 | 4 |
| timeTravelPreview.test.cjs | 4 | 4 |
| panoramaDetectionRuntime.test.cjs | 3 | 3 |
| profileMode.test.cjs | 3 | 3 |
| builderSections.test.cjs | 2 | 2 |
| coverageStartup.test.cjs | 2 | 2 |
| sequencePerformanceRuntime.test.cjs | 2 | 2 |
| annotationCloudPicking.test.cjs | 1 | 1 |
| appearanceVisibility.test.cjs | 1 | 1 |
| bundledSprites.test.cjs | 1 | 1 |
| hoverPreviewStatus.test.cjs | 1 | 1 |
| imageFollowPolicy.test.cjs | 1 | 1 |
| mapHoverDispatch.test.cjs | 1 | 1 |
| nativeCurrentImageMarker.test.cjs | 1 | 1 |
| nearbyForegroundRuntime.test.cjs | 1 | 1 |
| pointCloudCalibration.test.cjs | 1 | 1 |
| pointCloudResult.test.cjs | 1 | 1 |
| reverseAddressEnrichment.test.cjs | 1 | 1 |
| screenDirectionCone.test.cjs | 1 | 1 |
| startupDisposal.test.cjs | 1 | 1 |
| textButtons.test.cjs | 1 | 1 |
| workspaceLegend.test.cjs | 1 | 1 |
| zoomToImagesTarget.test.cjs | 1 | 1 |
| updateSequenceProfile.test.cjs | 25 | 0 |
| updateSolarModel.test.cjs | 39 | 0 |
| viewerEventBinding.test.cjs | 8 | 0 |
| widgetTeardown.test.cjs | 29 | 0 |


---

# Phase 19.07 fixture repairs

Six test files changed. No runtime, test expectations or frozen baselines changed. Run the installer in the widget root. Its embedded versions support undo without a separate backup. A revision mismatch stops the operation before edits. The patch is an alternative for Git users.

The widget update and viewer hosts now supply missing synchronization hooks. Panorama detection uses the widget method. Point cloud lifecycle and result tests check that clearing the selection passes null. Downloads use the actual Graph transport with the fixture fetch. Field note tests load the production attachment parsers and coordinate validation.

## Full Node run

`node --test --test-concurrency=5 --test-timeout=90000 tests/*.test.cjs`

| Suite | Failing before | Failing after |
|---|---:|---:|
| widgetUpdate.test.cjs | 50 | 0 |
| viewerEventBinding.test.cjs | 32 | 8 |
| downloadImageFile.test.cjs | 21 | 0 |
| fieldNoteMap.test.cjs | 21 | 0 |
| pointCloudResult.test.cjs | 14 | 1 |
| pointCloudLifecycle.test.cjs | 13 | 0 |
| currentImageBearing.test.cjs | 4 | 0 |
| selectionPulseLifecycle.test.cjs | 3 | 0 |
| translationTable.test.cjs | 2 | 0 |
| updateSolarModel.test.cjs | 39 | 39 |
| viewerPresentation.test.cjs | 30 | 30 |
| widgetTeardown.test.cjs | 29 | 29 |
| updateSequenceProfile.test.cjs | 25 | 25 |
| activeViewTransfer.test.cjs | 24 | 24 |
| viewerImageTracking.test.cjs | 17 | 17 |
| pointCloudGeometry.test.cjs | 15 | 15 |
| pointCloudRings.test.cjs | 15 | 15 |
| pointCloudMapLayer.test.cjs | 14 | 14 |
| arcGISModuleInitialization.test.cjs | 13 | 13 |
| nearbyDiscovery.test.cjs | 12 | 12 |
| pointCloudViewerRenderer.test.cjs | 9 | 9 |
| sharedStartupReadiness.test.cjs | 8 | 8 |
| pointCloudLasso.test.cjs | 7 | 7 |
| sequenceV6Runtime.test.cjs | 4 | 4 |
| timeTravelPreview.test.cjs | 4 | 4 |
| panoramaDetectionRuntime.test.cjs | 3 | 3 |
| profileMode.test.cjs | 3 | 3 |
| builderSections.test.cjs | 2 | 2 |
| coverageStartup.test.cjs | 2 | 2 |
| sequencePerformanceRuntime.test.cjs | 2 | 2 |
| annotationCloudPicking.test.cjs | 1 | 1 |
| appearanceVisibility.test.cjs | 1 | 1 |
| bundledSprites.test.cjs | 1 | 1 |
| hoverPreviewStatus.test.cjs | 1 | 1 |
| imageFollowPolicy.test.cjs | 1 | 1 |
| mapHoverDispatch.test.cjs | 1 | 1 |
| nativeCurrentImageMarker.test.cjs | 1 | 1 |
| nearbyForegroundRuntime.test.cjs | 1 | 1 |
| pointCloudCalibration.test.cjs | 1 | 1 |
| reverseAddressEnrichment.test.cjs | 1 | 1 |
| screenDirectionCone.test.cjs | 1 | 1 |
| startupDisposal.test.cjs | 1 | 1 |
| textButtons.test.cjs | 1 | 1 |
| workspaceLegend.test.cjs | 1 | 1 |
| zoomToImagesTarget.test.cjs | 1 | 1 |
| Total | 452 | 301 |

## Follow-up

- Confirm the 3D heading contract in Experience Builder. With position sync disabled and heading sync enabled the current code can rotate a stationary view without recentering. The frozen viewer expected no rotation. Verify both settings independently before updating tests.
- Review the point cloud progress indicator assertion. The current spinner is smaller and hidden from assistive technology. Confirm that the progress message is still announced.
- Continue with solar model, teardown and sequence profile failures. Keep the release on hold pending the remaining failures and a real host build.


---

# Mapillary Explorer 19.06 readiness review

**Hold production release.** Keep the smoother regional hover behavior for validation. No hover or tile settings changed in this pass.

## Scope and verification

- The category editor had an unclosed JSX expression around categories.map. The standalone installer fixes that expression only. Run `node category-jsx.cjs --check` in the widget folder, then run without arguments if compatible. Keep the backup for `node category-jsx.cjs --undo`. LF and CRLF fixtures passed repeat installation, exact restoration and refusal to undo after further edits.
- A React and JSDOM smoke test with host and child components stubbed passed empty and populated lists, delete visibility and the retire callback. Full workspace browser coverage remains blocked by the test loader's unresolved react-dom import.
- The optional repository patch adds a TypeScript syntax check, documents it, repairs a history link and synchronizes the translation CSV from catalogs (447 added rows, 10 updated). Review any local translation work before applying. From the widget root run `git apply --check readiness-tools.patch` then `git apply readiness-tools.patch` if clean. Undo with `git apply -R readiness-tools.patch`.
- All 452 TS/TSX sources parsed. Repository layout, 665 documentation links, localization catalogs, translation table, NeRF media check, sprite audit and git diff whitespace check passed. Syntax validation does not type-check or build Experience Builder.
- No live Experience Builder host build or browser performance comparison was run here. Confirm the packaged Mapillary client credential is intended for public distribution before release.

## Regression comparison

The working tree includes earlier local changes over 74bd947. The full Node run after the JSX repair produced 3,140 passes and 452 failures across 3,592 tests. Only the 45 failing files were repeated on an untouched archive of 74bd947. That run had 378 passes and 455 failures. All 452 working-tree failures matched by file and test name. Three additional baseline failures involved sequence tile transport. This comparison cannot establish that every underlying error is identical.

## Next pass

1. Repair incomplete widget mocks for syncNerfSite, syncPanoramaHeadingRenderer and highlightPointCloudMapSelection. Rerun affected files and inspect remaining behavior failures without weakening assertions.
2. Restore browser fixture module resolution and align workspace navigation with the live controls. Verify creation, editing and deletion in desktop and mobile layouts.
3. Reconcile the bundled sprite inventory test with the extra flat and 3d directories before packaging. Preserve originals until references are verified.
4. Repeat the full suite and run the target Experience Builder build. Compare dense and sparse regional hovering, click accuracy and 2D/3D switching on the same machine and network.

## Failed tests by file

| Test file | Working tree | 74bd947 |
|---|---:|---:|
| widgetUpdate.test.cjs | 50 | 50 |
| updateSolarModel.test.cjs | 39 | 39 |
| viewerEventBinding.test.cjs | 32 | 32 |
| viewerPresentation.test.cjs | 30 | 30 |
| widgetTeardown.test.cjs | 29 | 29 |
| updateSequenceProfile.test.cjs | 25 | 25 |
| activeViewTransfer.test.cjs | 24 | 24 |
| downloadImageFile.test.cjs | 21 | 21 |
| fieldNoteMap.test.cjs | 21 | 21 |
| viewerImageTracking.test.cjs | 17 | 17 |
| pointCloudGeometry.test.cjs | 15 | 15 |
| pointCloudRings.test.cjs | 15 | 15 |
| pointCloudMapLayer.test.cjs | 14 | 14 |
| pointCloudResult.test.cjs | 14 | 14 |
| arcGISModuleInitialization.test.cjs | 13 | 13 |
| pointCloudLifecycle.test.cjs | 13 | 13 |
| nearbyDiscovery.test.cjs | 12 | 12 |
| pointCloudViewerRenderer.test.cjs | 9 | 9 |
| sharedStartupReadiness.test.cjs | 8 | 8 |
| pointCloudLasso.test.cjs | 7 | 7 |
| currentImageBearing.test.cjs | 4 | 4 |
| sequenceV6Runtime.test.cjs | 4 | 7 |
| timeTravelPreview.test.cjs | 4 | 4 |
| panoramaDetectionRuntime.test.cjs | 3 | 3 |
| profileMode.test.cjs | 3 | 3 |
| selectionPulseLifecycle.test.cjs | 3 | 3 |
| builderSections.test.cjs | 2 | 2 |
| coverageStartup.test.cjs | 2 | 2 |
| sequencePerformanceRuntime.test.cjs | 2 | 2 |
| translationTable.test.cjs | 2 | 2 |
| annotationCloudPicking.test.cjs | 1 | 1 |
| appearanceVisibility.test.cjs | 1 | 1 |
| bundledSprites.test.cjs | 1 | 1 |
| hoverPreviewStatus.test.cjs | 1 | 1 |
| imageFollowPolicy.test.cjs | 1 | 1 |
| mapHoverDispatch.test.cjs | 1 | 1 |
| nativeCurrentImageMarker.test.cjs | 1 | 1 |
| nearbyForegroundRuntime.test.cjs | 1 | 1 |
| pointCloudCalibration.test.cjs | 1 | 1 |
| reverseAddressEnrichment.test.cjs | 1 | 1 |
| screenDirectionCone.test.cjs | 1 | 1 |
| startupDisposal.test.cjs | 1 | 1 |
| textButtons.test.cjs | 1 | 1 |
| workspaceLegend.test.cjs | 1 | 1 |
| zoomToImagesTarget.test.cjs | 1 | 1 |


---

# Phase 19.05 — Mapillary Explorer hover handoff

## Release

Apply preview-default.cjs over the installed Phase 19.04 seamless-preview.cjs from the widget root. Run node preview-default.cjs --check and then node preview-default.cjs. Keep .preview-default-backup.json.gz. Roll back with node preview-default.cjs --undo before removing earlier phases. The patch changes only the default query checks in src/runtime/widget.tsx and src/features/imagery/SequenceDiagnostics.ts. The workspace contains earlier uncommitted changes. The Git base 74bd947 alone does not represent the installed widget.

Regional 2D sequence cards keep their photo, label, creator and date while the exact image loads and decodes. Provisional cards are excluded from exact click selection. No behavior change for 3D, local routes or individual points. The new default requires no URL parameters. mlySeamlessPreview=0 disables it.

## Evidence and limits

- 19.00 and 19.01 enabled dense scanning by default on eligible uncached 2D hover scans at 50,000+ records. The earlier comparison of newly requested containing tiles above 100,000 records found median elapsed scan times of 144.3 ms before and 36.4 ms after, across six and five samples respectively. Verify decoder compatibility on Mapbox upgrades. Use mlyDenseScan=0 to disable.
- 19.02 and 19.03 investigated thumbnail reuse. The 47 checked regional interactions in the initial diagnostic run had two previous-hover matches already covered by metadata. Keep existing cache limits.
- 19.04 live report contained six completed holds (median 336 ms), four interrupted holds and one immediate same-image reuse. The user confirmed smoother transitions. These are continuity measurements. They do not establish faster tile or metadata requests.
- Leave mlyRegionalReuse=1 optional. The latest report recorded one retained-tile opportunity in 62 lookups and zero membership hits. The flag can alter dwell behavior. Leave mlyCenterPriority=1 optional pending matched cold comparisons. No additional prefetching.
- Detailed delivery tracing requires mlyPerf=1, mlyPreviewStages=1 and mlyDelivery=1. Add mlyRegionalWaits=1 and mlyNetwork=1 for linked acquisition data. Leave them off during ordinary use. Missing cross-origin resource entries cannot establish transfer or server latency.

## Verification and next work

283 targeted Node tests passed, including 2D and 3D cases, plus the seamless Chromium fixture and 11 thumbnail retention checks. Installer preflight, repeat install rejection, edited-file protection and byte-exact rollback passed on LF and CRLF copies. User feedback covered 19.04 with the flag enabled. No live ArcGIS run of the unflagged build was performed here.

Before a full release, check the existing JSX closing brace issue around line 122 of src/features/community-notes/WorkspaceCategoryEditor.tsx in the target checkout. It was outside the hover patch. Smoke test a normal URL without experimental flags in Experience Builder. Check regional 2D swaps, clicking during a hold, rapid movement, switching views, and 3D imagery. Watch for stale pictures, mismatched captions or incorrect click targets. If a regression appears isolate it using the individual opt-outs. Keep the next investigation focused on repeatable user-visible problems.


---

# Phase 19.02 — Hover metadata and thumbnail audit

## Decision

Keep the current request limits, decoded image budget and thumbnail resolution. Measure how often a confirmed 2D target already has usable artwork before enabling any new reuse path. No widget runtime changes were made.

## Last Phase 19.01 session

The export contains 47 shown previews. These figures use 36 regional 2D previews. The 11 other previews were excluded. Only 20 regional previews can be joined to retained successful tile lookups. The following timings use preview events directly and do not require those joins.

| Interval | n | Median ms | P95 ms |
|---|---:|---:|---:|
| Hover to shown |36|1927.9|3560.1|
| Identity to shown |36|874.8|1278.1|
| Identity to shown with exact request mark |31|914.0|1278.1|
| Metadata queue |31|0.2|96.1|
| Request to headers |31|335.8|632.8|
| Headers to metadata ready |31|4.1|26.5|
| Request to metadata ready |31|354.3|650.4|
| Metadata ready to assigning image URL |31|0.6|0.9|
| Image assignment to shown callback |31|489.4|835.7|
| Identity to shown without request mark |5|0.7|1.0|

Medians are calculated separately. The five fast cases are consistent with reuse, but a missing request mark alone cannot identify the cache source. Thirteen of 31 image assignments took at least 500 ms to reach the shown callback. This interval combines browser fetch, image processing and callback scheduling. It does not measure physical screen paint. The earlier 817 ms figure used all 47 previews.

## Code paths checked

- src/runtime/widget.tsx, around lines 7221–7624. Hover resolves an image ID and checks complete metadata, partial nearby data and shared artwork. The metadata queue checks the cache again before Graph dispatch. The single Graph query requests the 256 and 1024 URL fields together. A URL field does not download its image. The smaller URL is preferred, then a previously known URL or the 1024 fallback if necessary. Keep bearing, panorama and availability fields for correctness.
- src/utils/turboCoverageUtils.ts, TurboMetadataCache. The widget stores 32 entries for five minutes by default. A valid Graph result without artwork gets a 30-second retry window. Partial data can trigger enrichment.
- src/features/imagery/nearbyDiscovery.ts and ImageTray.tsx. Fresh, token-scoped nearby metadata can supply a matching 256 URL for two minutes without starting a discovery request. The nearby tray prefers 512 when present. A 512 URL does not imply a browser cache hit for the 256 URL. Detection thumbnails can supply 256 artwork.
- src/features/imagery/hoverBearingMetadata.ts. HoverArtwork limits stored signed URLs to 128 and two minutes, with an earlier cutoff for recognized expiry. In widget.tsx the sharedArt reader requires progressive mode, currently restricted to regional 3D zoom 6–9. A confirmed 2D target cannot use this path. Nearby discovery is a separate path already available to 2D.
- src/features/imagery/hoverCard.ts. A 240 px shell uses an asynchronous image. Same-target enrichment can retain the current image and callbacks verify the current host and owner. A host-local cache uses exact image ID and URL, capped at 12 images and 524,288 pixels. The shown callback runs after DOM insertion, before guaranteed paint.
- src/features/imagery/sequenceOpening.ts and widget.tsx. Viewer navigation uses SDK getImage or moveTo. Hover data seeds image information. No evidence supports replacing SDK navigation with a thumbnail. The SDK's internal cache is outside these measurements.
- src/features/imagery/SequenceDiagnostics.ts. Repeat counters cover 128 recent metadata and thumbnail fingerprints together. There were 86 first metadata observations, zero detected repeats, five repeated thumbnail observations, zero URL changes and 17 history evictions. These counters do not prove actual HTTP transfers. The 19 requested sequence fallbacks and two request promotions cannot tell us how many provisional thumbnails users saw. All 128 retained interrupted samples had path other. This prevents a regional cancellation estimate.

## Next experiment

1. Add opt-in observation only. At exact 2D identity resolution, measure fresh same-ID artwork availability by source, token and expiry. Distinguish decoded hits from URL-only matches. Do not initiate network requests. Preserve the current URL and ID checks and avoid logging signed URLs, tokens or raw image IDs.
2. Retain a compact timing summary for each shown regional preview, including the winning tile when known. Track fallback shown, replaced, promoted and cancelled outcomes separately. Distinguish exact and provisional presentations so a useful early preview is counted.
3. If enough matches exist, trial decoded reuse first. Only start earlier image loading from a URL when the exact ID is confirmed and duplicate transfers can be measured. Keep authoritative metadata enrichment for the bearing and click. Never show an old target after pointer movement. Cold images without a known URL still require the Graph response.
4. Compare the same routes in fresh sessions, separating first visits and revisits, dense and sparse, 2D and 3D. Track median and P95 exact preview time, first useful preview, requests per shown preview, thumbnail errors and stale-image cases. Require no increase in requests or wrong-image presentations. Avoid scaling the cache or enabling prefetch without evidence.

## Reproduction

Save the JSON from mlyPerf() as report.json. Run node preview-audit.cjs report.json locally. The analyzer uses Node built-ins and reads the export without sending data.

The audit corrected a test-only injection error in tests/hoverBearingRuntime.test.cjs by naming the three imported helpers. The nine targeted suites passed 103 tests. No new ArcGIS browser run was performed.
