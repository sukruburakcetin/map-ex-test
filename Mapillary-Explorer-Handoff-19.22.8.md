# Mapillary Explorer 19.22.8 handoff

## Resume here

ArcGIS Experience Builder Developer Edition 1.22. Work in the widget root, normally client/your-extensions/widgets/mapillary-explorer. The latest workspace build is 19.22.8. The local Git base is v42, 6f47af518e8fcf124f37483e818c3ee9b74bfcbc. The 46 changed files, including three new documentation files, are uncommitted. Check the user's current repository first. The remote may have advanced. No push or deployment is implied.

The next task is to profile dense 3D rendering before more features. Preserve compact themed drilldowns, localization, explicit downloads, stable selection and reversible installers. Avoid background scanning, per-frame React updates and a second full cloud in memory. The user is conserving quota.

## Recover the working tree

If already at 19.22.8, skip installation. On a clean checkout of exactly the base above, put the supplied patch outside the repository and run from the widget root using its actual path.

```sh
git status --short
git rev-parse HEAD
git apply --check ../Mapillary-Explorer-6f47af5-to-19.22.8.patch
git apply ../Mapillary-Explorer-6f47af5-to-19.22.8.patch
```

Rollback with git apply -R --check followed by git apply -R on that same file before making further edits. Forward application was verified byte-for-byte for 46 files and reversal reproduced the original tree in a temporary Git index. The patch contains all working-tree changes since v42. It is an alternative to replaying historical installers. Never stack it on a partially updated widget. For a newer checkout compare file contents and port missing deltas separately.

## Incremental workflow

The supplied cloud-coverage-19-22-8.cjs is the last increment only, from 19.22.5. Its check reported zero pending changes on this workspace. Run one command at a time. Keep the generated hidden backup next to the widget. Undo only if that installer actually applied changes.

```sh
node cloud-coverage-19-22-8.cjs --check
node cloud-coverage-19-22-8.cjs --apply
node cloud-coverage-19-22-8.cjs --undo
```

For future releases snapshot the exact pre-edit files. Package before and after text as gzipped JSON with revision checks, exclusive backup, repeat-apply no-op and guarded reverse restoration. Test LF and CRLF in disposable trees. Restore in reverse installation order. Stop on mismatches and preserve local changes.

## History

19.20.1 amber hover and cyan selection were user-verified. 19.20.2–9 covered responsive toasts, reconstruction management, scene height, source isolation and tilt diagnostics. Intermediate camera investigations led to 19.20.22 automatic photo offset. 19.20.23–32 covered alignment UI, Focus, Adaptive, coverage feedback, compact drilldowns, docs and website illustrations. Historical filenames have gaps. Do not infer missing installation steps. The cumulative patch includes the resulting code.

| Increment from 19.20.32 onward | Main change |
|---|---|
| cloud-display-19-21-3.cjs | Display targets, RGB, height, source, distance, mono, opacity, size, comparison, framing |
| cloud-alignment-19-21-6.cjs | Shared photo camera correction, source exclusion and diagnostics |
| cloud-legend-19-21-7.cjs | Single compact height scale |
| cloud-inspector-19-22-0.cjs | Photo picking and inspection |
| cloud-inspection-19-22-1.cjs | Native ArcGIS popup for scene clicks, themed photo tool |
| cloud-height-19-22-2.cjs | Inclusive estimated height limits, matching scene precision |
| cloud-area-19-22-3.cjs | Along/across street limits, independent Full toggles, Lasso statistics |
| cloud-local-alignment-19-22-4.cjs | Cached selected-source sample independent of visible crop |
| cloud-camera-19-22-5.cjs | Guarded camera path fallback |
| cloud-coverage-19-22-8.cjs | Full shortcut, Max coverage, restore, labels and count feedback |

## Architecture and invariants

- src/runtime/widget.tsx connects acquisition, ArcGIS, photo rendering, tools and notifications. State lives in src/runtime/widgetState.ts. InfoBox.tsx and components/types.ts carry drilldown controls. Keep translations in src/i18n/runtimeMessages.ts and locale files.
- src/utils/pointCloudUtils.ts handles source discovery, cached clusters, merging, sampling policy, pose fitting and exports. src/features/point-cloud/PointCloudResultApplication.ts sets the camera and baseline, then applies the crop. A 100,000-point automatic follow guard is separate from manual Full.
- PointCloudMapLayer.ts owns the client-side ArcGIS FeatureLayer, confirmed edit results, diffing, view changes, previews and selection. The widget constructs Graphics at the SDK boundary. Edits run in chunks of 5,000. Preserve originalIndex, filtered pointIndex and actual SDK ObjectID mappings. Identity cannot be inferred from array position after edits.
- PointCloudViewerRenderer.ts uses Mapillary custom WebGL buffers. Preserve GL state. lassoProjection.ts, Focus, Inspect, pins and hover must agree with the rendered projection. The ArcGIS popup owns scene details. Photo inspection is one tap. Lasso statistics use selected photo points including those without a scene ID.
- Coverage controls loaded sources. Full removes one crop limit locally. Each slider is a half-extent along or across the street. Max coverage explicitly requests surrounding data and removes both limits. Restore saves scope and limits for the same image. Changing scopes can reload. Count feedback precedes height filtering. Height limits are inclusive and may be open ended. Height is relative to an estimated baseline. Preserve raw exports.
- User guide lives in docs/user-guide/point-cloud.md. Site illustrations live in website/assets/quick-start. Run node tools/check-docs.cjs and the site build and validator after guide changes.

## Alignment evidence

Houston image 151203340295245, Full, 257,419 points. Raw viewer eye 2 m, estimated floor 10.87 m, retained camera 14.1446 m, expected photo delta about −12.14 m. The real report had 143 selected-source samples, sufficient. Plane support 21/52 failed. Despite a cache miss, 35 retained poses yielded 20 inliers over 74.9 m, 0.63 m lateral RMS and 0.03° pitch. Eight of nine eligible connected sources agreed with the floor. Sources 19 and 20 had anomalous lower tails. The user reported apparent resolution following the alignment work. Exact installed revision was not independently verified.

Use a bounded local sample of up to 2,048 selected points within ±40 m along and ±20 m across. A missing plane permits the guarded path estimate only with strong near-level trajectory evidence and corroborating connected sources. Preserve the actual gates in inspectSource. Never override a contradictory plane or hardcode Houston's offset. Apply a shared vertical shift to the photo only. Keep ArcGIS geometry and exported data intact. Check Latham 1442476184304747 separately for steep reconstructions.

## Dense scene performance decision

Default Adaptive is off. PointCloudAdaptiveDisplay.ts changes the scene definition expression while moving. With Adaptive enabled and no active analysis or focus, the policy keeps all points below 5,000, approximately half through 15,000, one quarter through 40,000, 15% through 100,000 and 10% above that. At 257,419 points the last tier targets about 25,742 points before other filters. Index stride can bias spatial coverage. The expression does not avoid creating or retaining the full client-side features, and actual GPU cost needs measurement.

1. Benchmark the existing path first on desktop and a constrained device. Compare Current photo, Street sequence and Surrounding area at 40 × 20 and Full. Repeat identical pan, orbit, zoom and stop with Adaptive off/on. Separate cold download, merge, geometry preparation, edit queue, first visible frame, interaction frame times, recovery after movement, memory and picking latency. Include Focus and Lasso. Separate photo cost by choosing 3D only.
2. If motion dominates, trial density-triggered Adaptive with an explicit override. Avoid expression churn. Check whether the recovery hitch outweighs the frame gain. Do not silently change existing user preferences.
3. If creation or memory dominates, prototype deterministic spatial level of detail before Graphic construction. Reuse the geographic candidate index, cache representative original indices per occupied 3D cell, refine by view scale after motion settles and cap cache size. Keep source points for exact analysis. Ensure selected points remain individually addressable. Never publish sampled counts as full-cloud statistics or silently approximate measurements.
4. If that still misses the budget, assess an optional ArcGIS SceneView GPU path compatible with the exact SDK bundled in 1.22. Keep the current path as fallback. Verify depth, terrain-relative heights, picking, context loss, cleanup and popup support. A full FeatureLayer retained underneath defeats the memory goal. GraphicsLayer still uses per-point Graphics. Vector tiles suit base coverage lines. PointCloudLayer normally needs a compatible published scene service and preprocessing, better suited to a static catalog than transient camera reconstructions.
5. Ship only measured gains. Reject changes that break tool fidelity, hide source identity, alter exports, or slow ordinary small clouds. No dense-scene speedup has been measured yet.

## Verification and roadmap

19.22.5 passed 365 tests in the earlier run. 19.22.8 passed 104 targeted acquisition, renderer and localization tests, syntax and documentation link checks, plus reversible installer tests. Run the broader suite with TypeScript and pako available.

```sh
node --test --test-isolation=none tests/pointCloud*.test.cjs tests/localizationCatalog.test.cjs
node tools/check-docs.cjs
```

Live Experience Builder testing remains open for 19.22.8. Verify no network on Full, one explicit surrounding request, restore from each scope, cancellation, image changes, partial sources, failed loads, height filter retention, count feedback and narrow layouts. Check native popups, amber hover, cyan selection, photo alignment, Focus, Lasso and exports before and after any rendering change.

Future candidates in order after profiling are density coloring via a cached spatial grid, source quality diagnostics, cross sections, selected-point export and saved presets. Density alone does not measure reconstruction accuracy. Keep these proposals separate from completed features.
