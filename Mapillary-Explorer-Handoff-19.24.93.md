# Mapillary Explorer | Point cloud handoff at 19.24.93

## Resume here

**Paused by the user for a separate priority issue.** The next prompt defines that issue. Handle it first. No work on the visual box has been started. After the interruption, review the changes made in the meantime and resume at the visual oriented bounding box. The expected number is 19.24.94 only if still available.

- Repository `sukruburakcetin/map-ex-test`. Target **ArcGIS Experience Builder Developer Edition 1.22**. Older handoffs and the general development roadmap mention earlier hosts.
- Goal is a responsive professional widget on modest CPU/GPU hardware. Preserve the compact themed panel, localization, explicit actions, reversible changes and consistency between Photo and Scene.
- This is a continuation summary, not a full chat transcript. For detailed behavior read `docs/user-guide/point-cloud.md` and `docs/user-guide/analysis-tools.md`. The previous account history is in `Mapillary-Explorer-Handoff.md` and `Mapillary-Explorer-Handoff-19.22.8.md`.
- Before resuming, record the intervening issue, files changed, latest installed version, tests and outstanding risks here. Preserve the new work when making the next installer.

## Workspace and recovery

The checked workspace was on branch `work` at `5ff2a2b30655f22729b345150dca118e9d4b0d9b`. Git tracked the numbered GPU installers through 19.24.5. Later installers and much of the implementation exist in the working tree. A fresh checkout alone will not reproduce this checkpoint. No push or commit was made for this handoff.

Start with these read-only checks from the widget root.

```sh
git status --short
git rev-parse HEAD
node cloud-gpu-19-24-93.cjs --check
```

At the pause the installer reported zero files requiring change. It checks only its own file set. If the priority issue has changed those files, inspect the diff before drawing conclusions. Never replay the series over a newer tree.

**Fresh checkout recovery only.** A companion file named `Mapillary-Explorer-5ff2a2b-to-19.24.93.patch` is in the cloud workspace's `shared` folder. Keep a copy alongside this document. On a clean copy of the exact commit above, with the patch placed one directory above the widget root, use the following.

```sh
git apply --check ../Mapillary-Explorer-5ff2a2b-to-19.24.93.patch
git apply ../Mapillary-Explorer-5ff2a2b-to-19.24.93.patch
```

The patch restores 55 modified source, test and documentation files plus the browser GPU test and three validation notes. It was applied to a clean archive of the recorded commit and all 59 files were compared byte for byte. The 19.24.93 installer check also passed there. It excludes installer history, local backup files, this handoff and four pre-existing missing `package_signs@2x` sprite files under `src/runtime/assets` (3D and flat PNG/JSON pairs). The clean copy retains those original sprites. Their absence in the working tree remains unexplained. Do not propagate those deletions without investigating.

Patch SHA-256 is `e31038082ef861a8b0ecfca211fd1b932121335dc17d536b0b8b6dfc644ec132`. The 19.24.93 installer SHA-256 is `a56bb89d21fc94685947f7f97cd9589252ca5ec548cfa140aa1147e17c68418a`.

## What works at the pause

| Releases | Result |
| --- | --- |
| Through .80 | Resident GPU rendering and picking, aligned measurement, inspection, cross-view lasso, depth controls, noise review, hide/restore, cleaned crop exports, session snapshots and wheel zoom. Zoom during a drag discards the unfinished stroke. |
| .81–.85 | Cancelled job cleanup, time-sliced depth picking, camera-aware dashed contours, continuous brushes, chronological undo/redo and compact responsive controls. |
| .86–.88 | Brush preview after a 180 ms pause, largest connected group and seed picking. Preview dots are capped at 3,000 while the brush count covers every match. |
| .89–.91 | Cyan retained points and yellow points to deselect, ranked group navigation, pinning and temporary isolation with automatic 3D framing. |
| .92–.93 | On-demand group statistics and minimum-area oriented horizontal rectangle measurements. Only numbers are shown for the oriented rectangle. |

### Reproduce the current workflow

1. Load a GPU cloud in Both mode. Draw a lasso in Photo or Scene. Use All, Auto, Surface or Manual depth as appropriate.
2. Open **Lasso → Noise → Connected**. Start at 0.5 m. Scan once, browse by size and pin groups. The current group is included even when unpinned. Connected uses selected samples only and skips singletons. Isolated counts neighbors across the full reconstruction. Pick point can return a singleton and searches within 9 screen pixels.
3. Check **Isolate in 3D** for active cloud colors and automatic framing. The scene hides other cloud points and lasso outlines. Photo retains the preview. Leaving isolation keeps the camera position.
4. Expand **Group stats → Oriented**. Dimensions cover all retained samples, including gaps between groups. Length and width are horizontal spans. Bearing is the long axis clockwise from north modulo 180°. Bearing is withheld below 1 cm length or when width reaches 95% of length. Mean height uses altitude minus calibrated base plus vertical nudge. Elevation range is highest minus lowest sample.
5. **Keep group(s)** commits one undoable selection change. Preview, framing and statistics leave selection history and exports untouched. Cancel, change radius or exit Noise to dismiss the preview.

## Remaining point cloud roadmap

The visual box was the next proposed step before the pause. Later milestones below are recommendations for discussion. Renumber after the intervening issue as needed.

| Tentative version | Deliverable | Completion check |
| --- | --- | --- |
| 19.24.94 | Optional 3D oriented wireframe | Corners and height match the measured group, including pinned groups. No stale box after navigation, cancellation or view replacement. |
| .95 | Dimension labels and visibility controls | Legible length, width and height without hiding points or adding persistent panel clutter. Respect camera changes and small views. |
| .96 | Export measured geometry and statistics | Explicit download with units, bearing convention, coordinate reference, sample count and calibration context. Verify round-trip geometry. |
| .97 | Cross-section and elevation profile | User-defined transect and width, synchronized sample highlighting and cancellable calculations. |
| .98 | Density and source diagnostics | Explain sparse regions and source overlap. Density alone cannot establish accuracy. |
| .99 | Saved tool preferences and workflow polish | Restore useful settings across sessions without silently restoring edits or incompatible selections. Review localization, keyboard use and mobile panels. |
| 19.25.0 candidate | Stabilization and release review | Pass clean install, rollback, regression, actual EXB 1.22 build and live low-end hardware tests. Resolve blockers before release. |

Performance checks belong in every increment. If the new issue changes priorities, revise this sequence. The broader Places deployment and refactoring plans remain in `docs/development/roadmap.md`.

## Technical starting point for the visual box

- In `src/features/point-cloud/lassoProjection.ts`, inspect `measureSelection`, `horizontalHull`, `orientedBounds` and `groupStats`. The current rotating-calipers pass returns length, width and bearing. Preserve the winning unrounded basis and projection extrema to recover corners. The reported bearing is rounded or absent and cannot reconstruct the rectangle by itself.
- Retain the sample altitude minimum and maximum, local longitude/latitude origin and east scale. Convert corners back with continuous longitude across the date line. Reuse the renderer’s alignment, shifts, calibrated height reference and active view spatial reference exactly once. A vertical extrusion of a horizontal fit is the intended geometry.
- In `src/runtime/widget.tsx`, follow `scanLassoNoise`, `frameCloud`, `syncSceneOutlines` and existing footprint cleanup. Use the exact candidate union from the preview. Camera movement should update the display without rerunning the group scan. Suppress invalid geometry and handle single points, lines, flat and nearly square groups deliberately.
- In `src/components/InfoBox.tsx` and `src/components/types.ts`, keep the control in Group stats. Keep it opt-in. The inspection box should remain useful during 3D isolation. Clean up on close, group or radius change, cancellation, commit, undo, cloud replacement and unmount.
- `CloudGpuTrial.ts` owns scene rendering and crop mappings. `PointCloudViewerRenderer.ts` owns Photo. Keep row indices, original point indices and one-based scene IDs distinct. Avoid bulk FeatureLayer edits, native cyan selection fallback, per-frame React state changes and full geometry uploads. Use one lightweight, noninteractive overlay.
- Test rotated rectangles, line and square cases, longitude wrap, vertical shifts, pinned unions, rapid changes and disposal. Verify both camera motion and a 120 px panel. Measurements are approximate and sensitive to missing samples and outliers.

## Verification and delivery

The 19.24.93 run passed 486 targeted automated tests, browser GPU checks, focused geometry tests including 40 irregular clouds, narrow-panel checks, repository and documentation checks, and reversible installer checks with LF and CRLF inputs. These are historical results. **A live EXB 1.22 build and device performance remain unverified.**

The user previously reported 222,582 points in Both mode with a resident GPU cloud, adaptive sampling off, P50 33.3 ms and P95 66.6 ms. This was an earlier observation, not a benchmark of .93. Repeat comparable routes, RGB/elevation toggles, zoom, lasso, brush and recovery on the lower-powered test machine. Record frame times, uploads, stalls and selection correctness.

In this cloud workspace the following paths were available. Adjust paths on another machine.

```sh
export NODE_PATH=/workspace/mapillary-deps/node_modules
node --test tests/*[cC]loud*.test.cjs tests/viewerPresentation.test.cjs tests/infoBoxFooter.test.cjs
MAPILLARY_PLAYWRIGHT=/tmp/map-browser/node_modules/playwright-core node tests/cloudGpuAppearance.browser.cjs
node tools/check-docs.cjs
node tools/check-repository.cjs
git diff --check
```

The temporary helpers `/tmp/pack2493.py`, `/tmp/check2493.sh`, `/tmp/installer.template` and `/tmp/ui93.cjs` may disappear. Review them before reuse. Capture the actual pre-edit files before making a new installer. Preserve local modifications, check hashes, test repeated application and conflict handling, and verify byte-exact rollback in a disposable copy. End implementation replies with the new installer’s apply and undo commands.

These commands are historical reference only. Apply .93 only over .92. Undo only with the matching backup and unchanged installed files. Neither is needed to pause or resume the current workspace.

```sh
node cloud-gpu-19-24-93.cjs --apply
node cloud-gpu-19-24-93.cjs --undo
```

## Prompt to resume after the priority issue

> Read Mapillary-Explorer-Handoff-19.24.93.md. Check the current working tree and review the intervening issue and its fixes. Preserve those changes. Resume the point cloud roadmap with the optional visual 3D oriented bounding box using the next available installer number. Target EXB Developer Edition 1.22 and maintain the reversible installer workflow.
