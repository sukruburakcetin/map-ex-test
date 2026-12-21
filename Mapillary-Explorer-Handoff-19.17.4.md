# Mapillary Explorer • 19.17.4 handoff

## Resume here

Continue development of the Mapillary Explorer custom widget for ArcGIS Experience Builder Developer Edition 1.22. The latest delivered increment is **19.17.4**. The next **recommended** phase is **19.18, fullscreen stabilization and regression review**. The owner requested a handoff after the roadmap review. No 19.18 work has started. Confirm the actual source state first. Preserve earlier performance work and avoid broad refactoring. Adaptive zoom is deferred.

The owner tests on Windows with a 2D Web Map and an Esri Topographic 3D Web Scene, including narrow/mobile layouts. They prefer small reversible changes, compact professional UX, direct explanations, explicit tradeoffs and a downloadable offline Node .cjs installer for each approved increment. Give exact commands from the widget root. Explain what a requested test will decide. Separate observed facts from hypotheses and automated results from live validation.

## Source recovery matters

- Repository identified in this session as sukruburakcetin/map-ex-test. Verify the remote before using it. The active cloud folder was /workspace/map-ex-sync-f3cfb0b. Avoid older similarly named folders.
- Verified local HEAD is f3cfb0b8dbc7bcb3b2fdb8899689548c7fb62fab, “updating current activities v39”. The phase numbers are separate from the widget manifest version. No new commit or push was made. The latest remote state was not checked for this handoff.
- **The commit alone is insufficient.** At export 40 tracked files differed from HEAD, plus tests/playbackLayout.browser.cjs. The companion ZIP contains a cumulative patch with all 41 code, test and catalog files, the 18 incremental installers, the previous handoff and this document. The patch requires the base repository. The Markdown alone is a guide, not the code.
- Windows root ends in arcgis-experience-builder-1.22\client\your-extensions\widgets\mapillary-explorer. Node 24 was used. Mapillary JS is pinned to 4.1.2. Check docs/installation.md and docs/development/portable-tests.md.
- 19.12 was confirmed installed by the owner. Screenshots establish use of later features through 19.17.3. Final 19.17.4 Windows installation and live verification are unconfirmed. Do not assume the other account sees the same filesystem.
- Read Mapillary-Explorer-Handoff-19.12.md for 18.x–19.12 history and diagnostics. Its old paths, outstanding installation question and next-phase instructions are superseded here. v39 had duplicate sprite variants in runtime and tools/sprite-archive. Do not repeat old archive moves or delete artwork during this review.

### Choose one recovery path

1. Inspect the actual checkout first. Preserve all newer edits. Look for toggleMinimapCoverage, toggleMinimapOrientation, captureSummary, mly-mini-caption, --mly-theme-playback-icon and the Nearby cleanup in toggleFullscreen. If these and the tests already exist, compare with the supplied files before applying anything.
2. For a clean reconstruction from v39, extract the ZIP outside the repository. In a repository containing the base commit, use a separate worktree. Example for Windows Command Prompt with the ZIP extracted to C:\handoff.

~~~bat
git status --short
git log -1 --oneline
git worktree add --detach ..\mapillary-19-17-4 f3cfb0b8dbc7bcb3b2fdb8899689548c7fb62fab
cd ..\mapillary-19-17-4
git apply --check C:\handoff\Mapillary-Explorer-19.17.4.patch
git apply C:\handoff\Mapillary-Explorer-19.17.4.patch
git diff --check
git status --short
~~~

Stop on failed preflight. If the tree has diverged, use the reconstructed worktree for comparison and merge only the missing changes. The new browser test appears untracked after git apply. Include it in any eventual commit. Never discard local work or bypass source guards. Keep tokens, signed URLs, backups and local configuration private.

3. For a Windows installation already on **19.17.3**, copy only the final installer to the widget root and run the following. Do not combine installer and patch routes. Installers target runtime changes and do not replace the complete development patch.

~~~bat
node playback-19-17-4.cjs --check
node playback-19-17-4.cjs
node playback-19-17-4.cjs --check
~~~

Undo with `node playback-19-17-4.cjs --undo`. Keep backups and undo in reverse release order. Installers are incremental. Never replay old installers over a newer tree. On an ambiguous block compare the exact source, version and line endings.

## Increment history and installer order

| Phase | File in installers/ | Delivered behavior |
|---|---|---|
| 19.13.1 | quality-lines-19-13.cjs | Restore 3D quality sequence lines. Flatten scene filters and distinguish scene styles in the cache key. |
| 19.13.2 | quality-multi-19-13-2.cjs | Independent band toggles with shared 2D/3D selection. |
| 19.13.3 | quality-overlap-19-13-3.cjs | Zoom-sensitive dashed Unscored and overlap guidance. |
| 19.13.4 | quality-status-19-13-4.cjs | Show coverage redraw progress alongside hover preview progress. |
| 19.13.5 | quality-slate-19-13-5.cjs | Subdued slate Unscored instead of purple. |
| 19.13.6 | quality-points-19-13-6.cjs | All coverage lines below all image circles. |
| 19.13.7 | quality-hint-19-13-7.cjs | Single contextual zoom/overlap notice above legend. |
| 19.13.8 | quality-layers-19-13-8.cjs | Images, sequences, or both with shared band filters and localized explanation. |
| 19.13.9 | quality-compact-19-13-9.cjs | Compact dots/line/info toolbar. |
| 19.13.10 | minimap-19-13-10.cjs | Solid amber target, heading fan, current dot above cone, scale-aware sizing, image zoom 18. |
| 19.14 | minimap-follow-19-14.cjs | Manual pan pauses follow. Crosshair resumes/recenters. Preserve chosen zoom. |
| 19.15 | minimap-orientation-19-15.cjs | North-up default, heading-up optional. |
| 19.16 | minimap-coverage-19-16.cjs | Local coverage visibility and compact/standard/expanded sizes. |
| 19.17 | fullscreen-19-17.cjs | Confirmed image summary and optional idle hiding. |
| 19.17.1 | fullscreen-19-17-1.cjs | Clear playback area, hide utility dock and collapsed playback on idle. |
| 19.17.2 | fullscreen-19-17-2.cjs | Mobile caption below map, expanded header summary and narrow desktop wrap. |
| 19.17.3 | playback-19-17-3.cjs | Playback geometry and separators, distinct crossed-map icon. |
| 19.17.4 | playback-19-17-4.cjs | Six playback palettes, close Nearby upon successful fullscreen entry, guard Nearby minimap updates. |

## Implementation map and invariants

### Quality

- src/utils/turboCoverageUtils.ts, src/features/coverage/nativeCoverageStyle.ts and QualityToolsSection.tsx, src/components/InfoBox.tsx, src/runtime/widget.tsx and widgetState.ts. Check both standard and turbo paths, style key invalidation and highlight binding.
- Lines encode the sequence feature score. Circles encode the individual image score. They may disagree. A Good-only image can appear without a Good line. Do not recolor points to match lines or assume a sequence aggregation formula. Do not infer sequence membership solely from a screenshot.
- Good ≥0.70, Fair ≥0.45 to <0.70, Poor ≥0.10 to <0.45, missing/low Unscored in the turbo classifier. Check native boundary parity before claiming it. Null selection displays all. Last deselection resets to all. Both geometry types enabled by default, at least one stays enabled. Overview follows sequences. Images start at zoom 14. Standard low zoom guidance starts below 6 in 2D and 8 in 3D. Overlap guidance is only relevant for mixed regional bands.
- Mixed Unscored is slate #8491A3, reduced opacity and dashed regionally, drawn first. Keep detail and solo visibility. Preserve separation of display and highlight styles. Check picking versus hidden geometry, status messages and swift toggling without stale styles.

### Fullscreen and Nearby

- src/runtime/widget.tsx owns toggleFullscreen, createMinimap, destroyMinimap, updateMinimapTracking and orientation/follow controls. src/features/lifecycle/fullscreenTransition.ts recreates the viewer and restores pose. The last fix closes only an open Nearby tab at commitLayout on entry, clears its hover pin, and leaves the object tab alone. widgetUpdate.ts cancels inactive discovery and resets pointer state. Do not clear selected imagery. Confirm in-flight Nearby work cannot reopen the strip.
- src/features/map-graphics/DirectionHoverMarker.ts reuses the existing navigation target and bearing. No new bearing request for the minimap. Missing bearing or panorama means dot only. Verify cleanup on leave/view recreation. Both dots should stay above fans and the route. Main map uses ScreenDirectionCone.
- src/features/minimap/minimapViewOptions.ts starts at 18 with an image. Manual zoom is retained over 0–20. No automatic zoom based on speed. Drag pauses camera follow while graphics continue. Amber crosshair resumes at latest frame. Rotation is independent of following. Heading-up uses the opposite bearing, coalesces events every 50 ms and suppresses tiny changes. Interaction and resolution watchers and timer must be released.
- minimapLayers.ts tracks the copied coverage style and independent green context layer. Toggle both local copies, preserving signs, objects, selected route and main map. Desktop sizes 240×160, 330×220 and up to 420×280. Mobile thumbnail and expanded layouts differ intentionally.
- src/components/FullscreenViewer.tsx, FullscreenControls.tsx, Icons.tsx and src/styles/fullscreenViewer.ts. Opt-in 3.5 s idle timer. Pointer, touch, wheel, focus and key events wake controls. Keep keyboard focus, expanded menus, attribution and imagery navigation usable. Crossed map means map hidden. Eye is reserved for auto-hide.
- src/features/imagery/viewerImageTracking.ts captures scalar SDK data only for accepted events. Summary uses matching confirmed ID, current viewer and passive TurboMetadataCache.peek. No new Graph enrichment. Missing quality is omitted. Preserve cache eviction order. Check rapid playback, hideInfoBox and failed image transitions for stale labels.
- src/styles/controlPanels.ts and appearance.ts style SDK playback in normal and fullscreen layouts. Do not alter playback events. White SDK glyphs are darkened only on light and sandstone. Other themes are green, dark, slate and high-contrast. Use built-in theme variables. Check remaining fixed colors such as minimap active states for accessibility before changing them.
- Maintain all 13 locales. English source is src/i18n/runtimeMessages.ts, en-GB inherits, other catalogs under src/i18n/locales. Update docs/localization/translations.csv using tools/translation-table.cjs export and verify with check.

## Validation evidence

- 19.17.4 ran **341 targeted Node tests** with zero failures. Chromium passed **180 playback layout cases** across six themes, three host configurations, five widths and collapsed/expanded states using the SDK stylesheet and simulated DOM. Compact viewer clearance also passed. Installer preflight, repeat install, edited-file protection and byte-exact undo were tested for LF and CRLF.
- Earlier 19.17.2 browser checks used 320, 390, 768, 800 and 1440 pixel widths across visible, expanded and hidden map states. The mobile viewport kept its 112 px height. Prior counts overlap. No full production build, live SDK browser run, live Windows confirmation or performance benchmark is implied.
- Previous ephemeral cloud dependencies included Node 24, TypeScript 5.9.3 and jsdom 26 under /tmp/qdeps, React and react-test-renderer 19.2.3 under /tmp/react174, Playwright and /usr/bin/chromium. These folders may disappear. Tests use MAPILLARY_TYPESCRIPT, MAPILLARY_PLAYWRIGHT and CHROMIUM_PATH where appropriate. Reuse the host's local dependencies. The previous environment used locally cached packages after an external npm install was declined.

Replay from widget root in Bash with dependencies resolved. The first command reproduces the last targeted suite. Also run playbackLayout.browser.cjs with Mapillary JS 4.1.2 CSS available.

~~~bash
node --test --test-isolation=none tests/{selectionPulseLifecycle,nearby*,objectNearbyLifecycle,appearanceVisibility,viewerPresentation,minimap*,viewerImageTracking,widgetUpdate}.test.cjs
node tests/playbackLayout.browser.cjs
node tests/compactViewerControls.browser.cjs
node tools/translation-table.cjs check docs/localization/translations.csv
git diff --check
~~~

## Recommended next session • 19.18

1. Recover and verify source. Obtain the owner's live 19.17.4 result if available. Start with regular URLs. For performance traces use &mlyPerf=1 on an existing query and verify the current console helper before requesting copy(JSON.stringify(mlyPerf(), null, 2)). Do not enable old experimental flags by default.
2. Reproduce the last two issues first. Open Nearby in normal mode, hover a card, enter fullscreen, navigate and exit. Repeat during discovery. Check no tray, stale hover or unexpected fetch persists. Separately check object results. Test Sandstone and Light playback including speed, timeline, hover, disabled controls and contrast.
3. Repeat entry/exit 10–20 times, including during playback and fast selections. Verify image ID, center, bearing, controls, route and map ownership. Look for retained viewers, layers, timers, watches, listeners, duplicate requests or rising heap after settling. Verify auto-hide wakes on touch and keyboard and respects active popovers.
4. Check heading-up across 359°/0°, rapid turns, manual pan, zoom and recenter. Compare frame times and tile activity with minimap hidden, visible, coverage off and heading-up enabled. Separate Mapillary Graph rate limits from SDK tile and render costs. Avoid blanket prefetch, speculative retries or larger caches.
5. Test 2D and 3D separately, dense Ohio versus sparse West Virginia at zoom 6–9, zoom 14 transition and high-zoom precision. Preserve 19.05 dense regional scanning, seamless provisional previews, exact selectable targets, shared tile work and cancellation. Distinguish cold from warm and image opening from hover latency. Compare on the same device and network.
6. Fix only verified regressions in small increments. Recheck mobile portrait, landscape, tablet, RTL, themes and safe areas. Report measurements, unresolved risks and manual steps. Do not start adaptive zoom, redesign the toolbar or publish without direction.

## Suggested first message for the next account

Read this 19.17.4 handoff, inspect the latest repository and compare it with the supplied cumulative patch. Preserve newer work. Continue with the proposed 19.18 stabilization review, starting with fullscreen transitions, Nearby cleanup, playback theme contrast and minimap performance. Keep changes narrowly scoped and provide a reversible .cjs installer for any approved fixes.
