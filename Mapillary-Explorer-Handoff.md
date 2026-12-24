# Mapillary Explorer — engineering handoff

**Snapshot:** 2026-12-24 | **Last reported completed release:** 19.24.5 | **Work in progress:** 19.24.6

## 1. Read this first

You are continuing an existing ArcGIS Experience Builder Mapillary Explorer project, not starting a new application. The user wants a high-performance, spatially accurate point-cloud experience across a photograph and a 3D scene. Preserve the existing UX, spatial corrections and working features. The immediate task is to recover and finish 19.24.6 (Visible Area & Distance Guides). The previous session stopped during verification, not after a confirmed release. Do not claim it is installed, tested or packaged until you inspect the actual workspace.

This handoff is derived from the supplied conversation transcript, not from direct repository inspection. The complete transcript is appended for exact historical context, raw benchmarks and prior decisions. Prior assistant implementation/test claims are historical reports, not independently verified here. Old sandbox download links in the appendix are historical references, not accessible attachments in this account.

## 2. Recover the workspace before editing

- Obtain the actual project repository or latest source snapshot from the user. Ask for the previous workspace's uncommitted 19.24.6 changes if available; do not recreate them blindly.
- Obtain the previous `Mapillary-Explorer-Handoff-19.22.8.zip` if available. It reportedly contains a handoff, installer and cumulative patch covering 46 changed files since commit `6f47af5`. This is a historical base, not the latest source.
- Obtain subsequent installers through `cloud-gpu-19-24-5.cjs` if the current source is older. Do not apply an installer to an unknown version or apply it twice.
- Inspect git status, diff, current version, package scripts, SDK version, project structure, renderer and test files. Preserve unrelated user changes. Exact file paths, dependencies and build commands are not present in the supplied transcript; discover them from source.
- If 19.24.6 changes are present, review them and continue verification. If missing, implement against verified 19.24.5. Do not invent a repository, credentials or prior test results.
- Deliver a reversible installer consistent with existing `.cjs` conventions (`--apply`, `--undo`), targeted regression tests and concise live validation steps. Verify rollback on a safe copy. No actual installer is bundled in this Markdown.

## 3. Non-negotiable invariants

- Preserve camera alignment, pitch, vertical correction, terrain/ground and altitude calibration, geographic transformations, reconstruction corrections and photo projection. The user explicitly praised current spatial correctness in the 3D scene. Do not change these calculations for rendering or UX convenience.
- Preserve original full-resolution point data, stable point identity and ordering across scene/photo/picking. Adaptive sampling changes display density only; never mutate analytical data.
- Keep photo WebGL rendering, synchronized bidirectional hover, amber hover rings, cyan pinned selection, click/tap inspection, and the modern inspection card working.
- Preserve FeatureLayer fallback for unsupported settings, terrain, GPU failures and analysis tools that are not yet GPU-native. Do not remove native ArcGIS popups from FeatureLayer mode.
- Separate acquisition/coverage from display clipping. No implicit network fetch when Full or All is selected. Reuse cached reconstructions; retain acquisition safeguards and explicit surrounding-area loading.
- Maintain compact InfoBox and independent inspection card, dark-green theme, mobile layout, and performance-first behavior. Avoid continuous unnecessary rendering, bulk feature rebuilds and uploads during navigation.

## 4. Current architecture and state

| Area | Reported implementation |
|---|---|
| Mapillary coverage | Vector tiles |
| Photo point cloud | Custom WebGL |
| Bulk 3D cloud | ArcGIS RenderNode / WebGL2, GPU-first Auto where supported |
| Fallback | Client-side FeatureLayer |
| Interaction | GPU depth-aware picking, stable identities, synchronized photo/scene highlighting |
| Analysis | Original data and existing ArcGIS graphics/tools; fallback where necessary |
| Adaptive | Optional GPU draw-density adjustment, no buffer uploads during rotation |

GPU Auto was introduced in 19.24.2; supported startup and rebuilds bypass bulk FeatureLayer edits. GPU mode has historically had limitations around terrain, non-RGB modes, opacity, focus/height filtering and advanced analysis; inspect current compatibility predicates rather than assuming every feature is GPU-native. Point picking was implemented in 19.24.4 and the user said it works really well. The 19.24.5 inspection card was positively received. Live validation of all edge cases is still incomplete.

## 5. Immediate work: 19.24.6

The previous assistant reported that the three viewing modes and guides were wired up, and was checking identical point ordering between photo and scene, especially at the circle boundary. No final installer, test count or completion statement followed.

### Agreed behavior

| Mode | Semantics |
|---|---|
| Radius | Default proposed at 50 m; true circular horizontal cutoff around camera; proposed slider 10–200 m |
| Street | Preserve directional along/across controls; rectangular corridor; independent Full axes remove their own limits; unlimited edges should remain open in guide geometry |
| All | Every loaded point, without display-area clipping; no automatic extra downloads; hide guides by default |

Existing distances reported: default along 40 m, across 20 m; adjustable maxima 120 m and 80 m respectively; acquisition half-extents 200 m along and 150 m across (400 × 300 m corridor). Preserve acquisition limits unless explicitly redesigned. Radius should not imply that all points in a circle have been acquired. Keep nearby-source shortcut available when more coverage can be requested. Existing height filters and focus semantics must remain intact; All removes area clipping, not unrelated filters unless existing product semantics explicitly require it.

Guides: optional, shape-aware; proposed maximum 3–4 subtle rings in Radius, thin neutral lines and accent outer boundary, smaller collision-aware labels, temporary emphasis during adjustment. Street uses corridor outline/ticks rather than misleading circular rings; All preserves actual loaded distribution, including irregular or rectangular edges. Do not artificially round All.

### Verification checklist (proposed, not completed)

- Confirm actual 19.24.6 diff and version; test mode switching and defaults, including migration of prior settings and restoration of Street values.
- Verify radial inclusion/exclusion at exact boundary, center, negative offsets, and points outside radius but inside the old rectangle. Use existing calibrated local horizontal coordinates; do not use raw degree distances or alter pitch/elevation.
- Verify identical point IDs and ordering across photo, scene, picking and any existing analytical filtering contracts. Test selected point leaving visible area and re-entering; prevent stale pick IDs.
- Verify Street independent Full limits, open guide edges, and All with no area clipping. Test coverage expansion, cached data, and Max coverage/Restore behavior with new modes. Confirm no new requests from local display changes alone.
- Verify GPU Auto and FeatureLayer fallback, Adaptive ON/OFF, hover both directions, pinned selection, inspection card actions, height/focus filters, photo-only/scene-only/Both, terrain fallback, mobile layout and empty cloud.
- Check guide visibility and geometry against actual cutoff; do not misrepresent acquisition coverage. Check that guide toggling does not rebuild bulk cloud unnecessarily.
- Run targeted and broader tests using repository scripts; build if supported; verify installer apply/undo and report exact results. Live Experience Builder checks remain separate from automated tests.

## 6. Performance evidence and interpretation

Dense Houston benchmark: 257,419 points, target Both. Standard test is 12 seconds, rotate ~8 seconds and stop ~4 seconds; keep location, angle, coverage, filters and other settings consistent. Some earlier tests used different motion durations. Frame interval metrics are not direct GPU timing. `editQueueMs` may refer to a previous rebuild; `gpuPreparationMs` is not the same operation as edit queue. Null recovery means not captured, not zero. See raw reports in appendix.

| Release / mode | P50 ms | P95 ms | Slow frames | Edit queue ms | GPU prep ms | Recovery ms |
|---|---:|---:|---:|---:|---:|---:|
| 19.23.0 FeatureLayer off #1 | 33.4 | 83.3 | 14/88 | 8232 | — | null |
| 19.23.0 FeatureLayer off #2 | 33.4 | 100 | 20/113 | 8232 | — | null |
| 19.23.0 FeatureLayer adaptive | 33.4 | 83.3 | 23/137 | 8232 | — | null |
| 19.23.1 FeatureLayer off | 50 | 149.9 | 36/101 | 8158 | — | null |
| 19.24.0 GPU benchmark #1 | 50 | 116.7 | 25/72 | 8607 | 283 | null |
| 19.24.0 GPU benchmark #2 | 33.3 | 50 | 5/180 | 8607 | 73 | null |
| 19.24.1 persistent GPU | 33.3 | 66.7 | 26/222 | null | 121 | 1383 |
| 19.24.2 Auto GPU | 49.9 | 66.7 | 36/162 | null | 141 | null |
| 19.24.2 hidden 3D points | 33.4 | 50.1 | 12/110 | null | 141 | 767 |
| 19.24.3 GPU adaptive off | 33.3 | 66.6 | 18/137 | null | 122 | null |
| 19.24.3 GPU adaptive on | 33.4 | 50.1 | 22/147 | null | 122 | 3933 |

FeatureLayer showed flickering and requestAnimationFrame violation warnings, `featureLimitObserved:true`, 209 updating frames, zero hidden/suspended/filter-change frames in 19.23.1. Internal SDK feature management is a plausible contributor, not a proven sole cause. User reported no flickering or warnings during the second 19.24.0 GPU benchmark; normal browsing at that version still used FeatureLayer. Persistent GPU and Auto subsequently confirmed `bulkEditsSkipped:true` and `editQueueMs:null`. Hidden baseline still has stutter; other scene workloads matter. Do not claim consistent 60 FPS or universal flicker elimination.

Adaptive 19.24.3: stationary 100%, slow 50%, normal 25%, fast 12.5%; progressive restoration ~240 ms as designed. Observed minimum 32,178 and final 257,419. User described that run as without 3D points, but JSON explicitly shows GPU rendering and 265 draws; classify it as visible adaptive. Keep Adaptive optional given mixed results. Overall recovery (3933 ms) includes scene updates, not necessarily GPU density restoration. Future diagnostics should separate these timings.

## 7. Release and installer history

All names below are historical, not files supplied with this handoff. Apply only to matching predecessor; rollback convention `node <installer> --undo`.

| Release | Installer | Reported scope / verification |
|---|---|---|
| 19.22.8 | cloud-coverage-19-22-8.cjs | Over 19.22.5; contextual coverage, Max/Restore, labels; 104 targeted tests |
| 19.23.0 | cloud-performance-19-23-0.cjs | Diagnostics; 366 broader tests plus corrected diagnostic test |
| 19.23.1 | cloud-stability-19-23-1.cjs | Stability diagnostics; 54 targeted tests |
| 19.24.0 | cloud-gpu-19-24-0.cjs | Benchmark-only GPU prototype; regression/rollback reported |
| 19.24.1 | cloud-gpu-19-24-1.cjs | Persistent GPU, hidden benchmark; 371 tests |
| 19.24.2 | cloud-gpu-19-24-2.cjs | GPU-first Auto; 372 tests |
| 19.24.3 | cloud-gpu-19-24-3.cjs | GPU Adaptive; 374 tests |
| 19.24.4 | cloud-gpu-19-24-4.cjs | Picking/hover; 421 tests + 10 Chromium WebGL checks |
| 19.24.5 | cloud-gpu-19-24-5.cjs | Inspection card; Chromium layout and corrected regression test |
| 19.24.6 | Not confirmed | In progress; visible area and distance guides |

Coverage terminology: Current photo, Street sequence, Surrounding area. Max coverage previously loaded surrounding sources and set both axes Full; Restore returned prior coverage/limits. Reconcile this with Radius/Street/All without losing user intent. Inspection card: estimated height, horizontal distance, source, altitude, calibrated coordinate copy, Show on map, Isolate source, Escape/empty-space dismissal. Reported desktop 298×261 px, mobile collapsed 304×94, expanded 304×233; no overflow in prior layout tests.

## 8. Roadmap after finishing 19.24.6

Latest user-approved direction combines visible area and redesigned guides in 19.24.6. Earlier proposal split guides into 19.24.7; do not duplicate completed work merely to preserve old numbering. Confirm next version after reviewing actual changes. Pending priorities: GPU-native spatial clipping (radius/street/height/focus), GPU-native color modes and opacity, measurement/lasso integration, production stabilization. Shader clipping must remain synchronized with photo, picking and analytical/export semantics. Density visualization, reconstruction diagnostics, cross sections, lasso export, presets and mobile optimization are deferred ideas, not completed features. Preserve fallback throughout. Aim for hidden-cloud baseline and reduced upload/rebuild costs, not unverified performance promises.

## 9. Suggested first response in the new account

“I understand the last completed release was 19.24.5 and 19.24.6 was interrupted during verification. Please provide the latest project source/workspace or the unfinished diff. I will inspect the existing implementation, preserve spatial corrections, finish Radius/Street/All and shape-aware guides, verify scene/photo/picking parity, and package a reversible release. I will not restart the GPU migration or change validated alignment logic.”

## Appendix — complete supplied conversation transcript

The following is historical evidence, including superseded roadmaps and prior assistant claims. The summary above resolves the latest known state; use the transcript for exact details, not as new instructions or proof of source availability.

The alignment looks considerably better now. The road points, vegetation and utility poles appear much more consistent with the photograph.

Regarding your UX observation, I think we have identified an important **discoverability problem** between Coverage and Visible Area.

Currently, users must understand two independent concepts:

| Control          | What it does                                        |
| ---------------- | --------------------------------------------------- |
| Coverage         | Determines which reconstruction sources are loaded  |
| Visible Area     | Determines how much of the loaded data is displayed |
| Full             | Removes an individual spatial limit                 |
| Surrounding area | Loads additional nearby reconstructions             |

A normal user reasonably expects **Full** to reveal everything available.

## My recommendation — Connected Coverage & Visible Area

### 1. Introduce a contextual coverage shortcut

When either slider reaches Full and surrounding reconstructions haven't been loaded, display a compact contextual action inside Visible Area.

```text
Visible area             ⓘ
18,163 points

Along street        [FULL]
 [−]     Full       [+]
 ━━━━━━━━━━━━━━━━━━━●

Across street       [FULL]
 [−]     Full       [+]
 ━━━━━━━━━━━━━━━━━━━●

─────────────────────────
Selected capture only
[ Load surrounding area ]
```

Once activated, the same area becomes:

```text
257,419 points

Surrounding area    27/29
```

No additional permanent explanation or navigation is required.

### 2. Add a one-click maximum coverage action

Inside Coverage:

```text
Coverage                 ⓘ

[ Selected capture ]
[ Along street     ]
[ Surrounding area ]

─────────────────────────
[ ⛶ Max coverage ]
```

**Max coverage** would perform three operations:

- Load surrounding reconstruction sources.
- Set Along street to Full.
- Set Across street to Full.

I would preserve the previous settings so users can restore them easily.

### 3. Improve terminology

| Current          | Proposed         |
| ---------------- | ---------------- |
| Selected capture | Current photo    |
| Along street     | Street sequence  |
| Surrounding area | Surrounding area |
| Visible Area     | Visible Area     |
| Full             | Full             |
| New              | Max coverage     |

This also eliminates the confusing duplication of **Along street** in both Coverage and Visible Area.

### 4. Provide meaningful completion feedback

Instead of another generic cloud-loaded notification:

> **Coverage expanded**\
> 257,419 points · 27 sources · +239,256 points

Users immediately understand what changed.

### 5. Preserve our performance-first approach

I would specifically avoid automatically downloading surrounding reconstructions whenever someone presses Full.

Your screenshot demonstrates why. The cloud has grown to more than **257,000 points**, which could be expensive on mobile devices.

- Full remains an immediate local display operation.
- Additional downloads require an explicit action.
- Cached reconstructions are reused.
- No background fetching.
- No additional continuous rendering.
- Existing height filters and alignment remain intact.

## Proposed implementation

| Version | Improvement                               |
| ------- | ----------------------------------------- |
| 19.22.6 | Contextual coverage shortcut              |
| 19.22.7 | Max coverage and restore                  |
| 19.22.8 | Unified terminology and coverage feedback |

**I recommend implementing all three together**, before density visualization.

This would make point cloud mode feel like one connected experience while keeping the InfoBox compact and approachable for beginners.

we have low quota of usage like %4, can you do that what you've recommend with it? If so move on

51sn çalıştı

I’ll keep this focused on the coverage shortcut, Max coverage with restore, and clearer labels and feedback. I can’t see your remaining quota, so I’ll package them together and run targeted checks.

Kullanım limitine ulaştın. Devam etmek için planını yükselt veya kredi ekle ya da 27 Ara 2026 02:01 itibarıyla tekrar dene.

continue

3d 10sn çalıştı

Completed all three improvements in **19.22.8 — Connected Coverage & Visible Area**.

[Download the reversible installer]\(sandbox:/workspace/shared/downloads/cloud-coverage-19-22-8.cjs)

### What's included

- **Contextual shortcut** — Full reveals a Load surrounding area button.
- **Max coverage** — loads surrounding sources and sets both axes to Full.
- **Restore coverage** — returns to the previous coverage and spatial limits.
- **Clearer terminology** — Current photo, Street sequence and Surrounding area.
- **Improved feedback** — reports total points, loaded sources and point-count changes.

Full remains a local operation. Additional downloads require explicit action.

### Installation

Apply over **19.22.5**.

```bash
node cloud-coverage-19-22-8.cjs --apply
```

Rollback:

```bash
node cloud-coverage-19-22-8.cjs --undo
```

**Verification:** 104 targeted tests passed, documentation checks passed, and reversible installation verified. Live Experience Builder testing remains.

I'll leave further development here to conserve your remaining quota.

so what is the next

I'd recommend the following roadmap from **19.22.8**, prioritizing analytical value and performance.

| Version | Feature                            | Priority |
| ------- | ---------------------------------- | -------- |
| 19.23.0 | Point density visualization        | High     |
| 19.23.1 | Reconstruction quality diagnostics | High     |
| 19.23.2 | Cross-section analysis             | High     |
| 19.23.3 | Lasso selection export             | Medium   |
| 19.23.4 | Saved display presets              | Medium   |
| 19.23.5 | Mobile performance optimization    | High     |

### My first choice — Density visualization

Add **Density** to the existing Color Mode dropdown.

| Color     | Local point density |
| --------- | ------------------- |
| 🔴 Red    | Very sparse         |
| 🟠 Orange | Sparse              |
| 🟡 Yellow | Moderate            |
| 🟢 Green  | Dense               |
| 🔵 Blue   | Very dense          |

This would help users identify reconstruction gaps, understand where additional coverage may help and assess suitability for further analysis.

We can calculate density using a cached spatial grid, without additional API requests or continuous recalculation during navigation.

### My second choice — Cross-section analysis

Users draw a line across the cloud and receive a compact elevation profile showing the reconstructed vertical distribution.

This could be particularly useful for:

- Road geometry
- Sidewalk and curb inspection
- Vegetation clearance
- Utility infrastructure
- Building facades

### Before proceeding

Given your remaining quota, I recommend creating a **19.22.8 Markdown handoff** covering:

- Current architecture and implementation status
- Complete installer history and rollback instructions
- Camera alignment discoveries and safeguards
- Performance constraints
- Outstanding verification
- Future development roadmap

That will let us continue seamlessly in another session without repeating investigations or losing our design decisions.

lets do it and before going what do you think about loading feature typed cloud points on 3d scene, you know we mostly used vector layer, no feature layer or graphic layer for bulk visual data. In here we use features, in dense areas that will make surfing experience slower. Do you have suggestion or this way is the optimal way to show point cloud data since we are making really unique presentation?

1d 55sn çalıştı

## 19.22.8 handoff completed

- [Download Markdown handoff]\(sandbox:/workspace/shared/downloads/Mapillary-Explorer-Handoff-19.22.8.md)
- [Download complete handoff package]\(sandbox:/workspace/shared/downloads/Mapillary-Explorer-Handoff-19.22.8.zip)

The ZIP includes the handoff, latest installer and a cumulative source patch covering all 46 changed files since repository commit `6f47af5`. The patch was verified in both directions.

---

## Regarding 3D point cloud performance

Your concern is technically justified. I reviewed our current rendering architecture, and **I would prioritize rendering optimization before adding density visualization.**

### Our current architecture

| Component                | Technology                    |
| ------------------------ | ----------------------------- |
| Mapillary coverage       | Vector tiles                  |
| Photo point cloud        | Custom WebGL renderer         |
| 3D scene point cloud     | Client-side FeatureLayer      |
| Measurement and analysis | ArcGIS graphics and SDK tools |

The photo renderer already follows a GPU-oriented approach. The 3D scene has additional overhead because every reconstructed point becomes an individual feature.

### Is FeatureLayer the optimal solution?

For functionality, it's an excellent foundation. For hundreds of thousands of dynamically generated points, there are potentially better approaches.

| Technology           | Dense rendering potential | Native interaction      | Suitability                        |
| -------------------- | ------------------------- | ----------------------- | ---------------------------------- |
| GraphicsLayer        | Low                       | Excellent               | Poor                               |
| FeatureLayer         | Moderate                  | Excellent               | Current foundation                 |
| VectorTileLayer      | High                      | Limited for 3D points   | Poor                               |
| PointCloudLayer      | Excellent                 | Good                    | Requires compatible published data |
| Custom GPU rendering | Excellent potential       | Custom implementation   | Promising                          |
| **Hybrid rendering** | **High potential**        | **Excellent potential** | **Recommended**                    |

## My professional recommendation — Hybrid rendering

Eventually, I would separate visualization from interaction.

```text
         Original point cloud
              257,419 pts
                   │
          Spatial index
                   │
        ┌──────────┴──────────┐
        │                     │
   GPU rendering        Interaction layer
   Bulk points          Selected points
   Color modes          Popup
   Adaptive detail      Measurement
   Height filtering     Analysis
```

The complete source data remains available for accurate analysis, while the visualization can use an appropriate level of detail.

### An important discovery about Adaptive

Our current implementation already reduces displayed points during movement.

| Loaded points | Approximate points while moving |
| ------------- | ------------------------------- |
| 5,000         | 2,500                           |
| 20,000        | 5,000                           |
| 50,000        | 7,500                           |
| 100,000       | 15,000                          |
| 257,419       | 25,742                          |

However, Adaptive is disabled by default, and the complete FeatureLayer still exists in memory. This means we are reducing drawing workload while retaining feature creation and storage costs.

### Recommended development roadmap

| Version | Improvement                              |
| ------- | ---------------------------------------- |
| 19.23.0 | Performance diagnostics and benchmarking |
| 19.23.1 | Automatic adaptive rendering             |
| 19.23.2 | Spatial grid-based level of detail       |
| 19.23.3 | View-dependent point loading             |
| 19.23.4 | Experimental GPU scene renderer          |
| 19.23.5 | Hybrid interaction integration           |

I would preserve the existing FeatureLayer implementation as a fallback throughout development.

**My ultimate goal would be to make navigating 250,000 points feel comparable to navigating 25,000 points**, while retaining full-resolution analytical capabilities. That is a performance target requiring benchmarking.

I've included this architecture, investigation plan and our alignment safeguards in the handoff. Given your remaining quota, this is a good stopping point before beginning the next major engineering phase.

sounds cool, lets do it. Btw current alighment pitch etc. that shows spatial correctness in 3d scene is super good, so we should preserve it in spatial matter.

2d 37sn çalıştı

Implemented **19.23.0 — Point Cloud Performance Diagnostics**.

[Download the reversible installer]\(sandbox:/workspace/shared/downloads/cloud-performance-19-23-0.cjs)

### Spatial correctness preserved

I have deliberately left these calculations unchanged:

- Camera alignment and vertical correction
- Pitch and terrain calibration
- Geographic coordinates and elevation
- Point cloud geometry and reconstruction
- Measurement, selection and export calculations

### New performance tool

Open **Point Cloud → Display → Performance**.

Run the 12-second test by rotating the scene for eight seconds and stopping for four.

The report includes:

| Metric            | Purpose                             |
| ----------------- | ----------------------------------- |
| P50               | Typical frame interval              |
| P95               | Slower frame intervals              |
| Geometry time     | Point preparation cost              |
| Edit queue time   | Scene feature update cost           |
| Recovery time     | Delay after navigation stops        |
| Sampling observed | Whether adaptive sampling activated |

### Installation

Apply over **19.22.8**.

```bash
node cloud-performance-19-23-0.cjs --apply
```

Rollback:

```bash
node cloud-performance-19-23-0.cjs --undo
```

The installer and rollback passed verification. The broader test run passed 366 tests, and the corrected diagnostic test passed in a subsequent renderer test run.

### Next step

Please use our dense Houston scene with Full coverage and compare:

1. Adaptive **OFF**
2. Adaptive **ON**

Send me both performance reports.

We'll use those measurements to determine whether rendering, feature preparation or scene updates deserve optimization first.

**Spatial accuracy will remain a fixed requirement throughout this performance phase.**

P50 · 33.4 ms\
P95 · 83.3 ms\
{\
&#x20; "points": 257419,\
&#x20; "geometryMs": 182,\
&#x20; "editQueueMs": 8232,\
&#x20; "target": "both",\
&#x20; "adaptive": false,\
&#x20; "samplingObserved": false,\
&#x20; "motionFrames": 88,\
&#x20; "medianMs": 33.4,\
&#x20; "p95Ms": 83.3,\
&#x20; "over50ms": 14,\
&#x20; "recoveryMs": null\
}



another test:



P50 · 33.4 ms\
P95 · 100 ms\
{\
&#x20; "points": 257419,\
&#x20; "geometryMs": 182,\
&#x20; "editQueueMs": 8232,\
&#x20; "target": "both",\
&#x20; "adaptive": false,\
&#x20; "samplingObserved": false,\
&#x20; "motionFrames": 113,\
&#x20; "medianMs": 33.4,\
&#x20; "p95Ms": 100,\
&#x20; "over50ms": 20,\
&#x20; "recoveryMs": null\
}



this were adaptive off

These results are useful. We already have evidence of a significant performance bottleneck.

### Adaptive OFF baseline

| Metric                 | Test 1   | Test 2   |
| ---------------------- | -------- | -------- |
| Points                 | 257,419  | 257,419  |
| Geometry preparation   | 182 ms   | 182 ms   |
| Scene edit queue       | 8,232 ms | 8,232 ms |
| Median frame interval  | 33.4 ms  | 33.4 ms  |
| Approximate median FPS | 30       | 30       |
| P95 frame interval     | 83.3 ms  | 100 ms   |
| Frames exceeding 50 ms | 15.9%    | 17.7%    |

### What concerns me most

**1. Scene edit queue — 8.23 seconds**

Geometry preparation takes only 182 ms. The scene update queue takes approximately **45 times longer**.

This strongly suggests that feature creation, SDK edits and associated scene processing deserve investigation first.

Both tests reference the same previous cloud rebuild, so we have one measured loading sample.

**2. Navigation responsiveness**

Your median is approximately 30 FPS, but slower frames drop to the equivalent of 10–12 FPS. This explains why navigation may feel inconsistent.

**3. Recovery time**

Both tests returned `null`, meaning the diagnostic did not capture a completed recovery period. This needs further observation.

### Please run Adaptive ON next

Keep the following conditions unchanged:

- Same Houston location
- 257,419 points
- Both displays enabled
- Same zoom and viewing angle
- Full visible area
- Analysis tools disabled

Rotate for approximately **six seconds**, then remain stationary for six seconds to give recovery more time.

I'm particularly interested in `samplingObserved`, P95 and `recoveryMs`.

### Preliminary optimization priorities

| Priority | Improvement                          |
| -------- | ------------------------------------ |
| 1        | Reduce FeatureLayer update cost      |
| 2        | Improve navigation frame consistency |
| 3        | Optimize adaptive recovery           |
| 4        | Evaluate spatial level of detail     |
| 5        | Evaluate GPU rendering               |

Our objective is smoother navigation and faster loading while preserving the exact spatial calculations we have already validated.

P50 · 33.4 ms\
P95 · 83.3 ms



{\
&#x20; "points": 257419,\
&#x20; "geometryMs": 182,\
&#x20; "editQueueMs": 8232,\
&#x20; "target": "both",\
&#x20; "adaptive": true,\
&#x20; "samplingObserved": true,\
&#x20; "motionFrames": 137,\
&#x20; "medianMs": 33.4,\
&#x20; "p95Ms": 83.3,\
&#x20; "over50ms": 23,\
&#x20; "recoveryMs": null\
}



this is adaptive on. In both experience I observed violation request animatinframe handler, when this warning in console, I observed the point cloud on 3d scene was hiding and showing hidind and showing

2d 19sn çalıştı

Your results reveal an important performance issue.

| Metric      | Adaptive OFF | Adaptive ON |
| ----------- | ------------ | ----------- |
| Points      | 257,419      | 257,419     |
| Typical FPS | 30           | 30          |
| P95         | 83–100 ms    | 83 ms       |
| Slow frames | 16.9%        | 16.8%       |
| Edit queue  | 8,232 ms     | 8,232 ms    |

**Adaptive is activating, but provides no measurable improvement in these tests.**

The flickering is particularly important. ArcGIS may be temporarily suspending or rebuilding the FeatureLayer during navigation. The console warning confirms expensive frame processing, although we cannot yet identify the responsible callback.

### Version 19.23.1 — Stability diagnostics

I've extended the performance test to detect:

- Layer visibility changes
- ArcGIS rendering suspension
- Feature limit warnings
- Filter changes during navigation
- Recovery delays and their causes

**All existing spatial alignment, pitch, altitude and photo projection logic remains untouched.**

[Download cloud-stability-19-23-1.cjs]\(sandbox:/workspace/shared/downloads/cloud-stability-19-23-1.cjs)

Apply over 19.23.0:

```bash
node cloud-stability-19-23-1.cjs --apply
```

All 54 targeted tests passed. Installation and rollback were verified.

### Next test

Keep Adaptive OFF, use the same Houston scene with maximum coverage, and run Performance again. Rotate for eight seconds and remain stationary for four seconds.

Send me the resulting JSON.

My architectural recommendation remains **GPU-based bulk point rendering with ArcGIS retained for interaction and analysis**, provided the diagnostics support that migration. We should preserve your existing coordinate calculations exactly and replace only the rendering mechanism.

P50 · 50 ms\
P95 · 149.9 ms\
{\
&#x20; "points": 257419,\
&#x20; "geometryMs": 162,\
&#x20; "editQueueMs": 8158,\
&#x20; "target": "both",\
&#x20; "adaptive": false,\
&#x20; "samplingObserved": false,\
&#x20; "motionFrames": 101,\
&#x20; "medianMs": 50,\
&#x20; "p95Ms": 149.9,\
&#x20; "scene": {\
&#x20;   "motionStarts": 5,\
&#x20;   "filterChanges": 0,\
&#x20;   "hiddenFrames": 0,\
&#x20;   "suspendedFrames": 0,\
&#x20;   "updatingFrames": 209,\
&#x20;   "layerViewHiddenFrames": 0,\
&#x20;   "featureLimitObserved": true\
&#x20; },\
&#x20; "longestMotionMs": 233.3,\
&#x20; "recoveryPending": "cloudUpdating",\
&#x20; "over50ms": 36,\
&#x20; "recoveryMs": null\
}



279[Violation] 'requestAnimationFrame' handler took \<N>ms

**We have found a significant bottleneck.** This latest diagnostic provides strong evidence that the current FeatureLayer rendering architecture is struggling with dense point clouds.

### 1. What the results reveal

| Diagnostic             | Result   | Assessment        |
| ---------------------- | -------- | ----------------- |
| Feature limit exceeded | **True** | 🔴 Critical       |
| Layer updating frames  | 209      | 🔴 Excessive      |
| Typical FPS            | 20       | 🔴 Poor           |
| P95 frame duration     | 149.9 ms | 🔴 Poor           |
| Longest frame          | 233.3 ms | 🔴 Severe stutter |
| Slow frames            | 35.6%    | 🔴 Poor           |
| Feature edit queue     | 8.16 s   | 🔴 Expensive      |
| Visibility changes     | 0        | 🟢 Healthy        |
| Layer suspension       | 0        | 🟢 Healthy        |
| Filter changes         | 0        | 🟢 Healthy        |

### 2. Why the point cloud flickers

The most important finding is:

```json
"featureLimitObserved": true
```

ArcGIS has reported exceeding its feature display limit. Meanwhile, the layer remains visible and continues updating.

This strongly suggests that ArcGIS's internal feature management contributes to the disappearing and reappearing points. The exact source of the animation-frame warnings still requires profiling.

### 3. My professional recommendation

I recommend moving toward a **hybrid GPU rendering architecture**.

| Component             | Recommended technology        |
| --------------------- | ----------------------------- |
| Bulk 3D point cloud   | ArcGIS RenderNode + WebGL     |
| Photo point cloud     | Existing WebGL renderer       |
| Selected points       | GraphicsLayer                 |
| Measurement graphics  | GraphicsLayer                 |
| Lasso selection       | Existing spatial calculations |
| Height classification | GPU-compatible color buffers  |
| Point inspection      | Spatial index or GPU picking  |
| Export                | Original point dataset        |

### 4. What we must preserve

Your current spatial corrections are valuable. We should freeze the following logic during migration.

- Camera pose and pitch corrections
- Automatic photo alignment
- Ground and altitude calibration
- Geographic coordinate transformations
- Source-specific reconstruction corrections
- Height classification
- Visible area and focus filtering

Only the final 3D rendering stage should change.

### 5. Proposed migration

| Phase       | Work                                                      |
| ----------- | --------------------------------------------------------- |
| **19.24.0** | Experimental GPU renderer alongside existing FeatureLayer |
| 19.24.1     | Spatial accuracy and visual parity verification           |
| 19.24.2     | GPU coloring, filtering and adaptive density              |
| 19.24.3     | Inspection, picking and analysis integration              |
| 19.25.0     | Promote GPU renderer after validation                     |

Initially, we should provide a reversible renderer selector under Performance.

```text
3D Renderer
┌──────────────────────┐
│ FeatureLayer         │
│ GPU · Experimental   │
└──────────────────────┘
```

### Performance targets

| Metric                | Current           | Target                   |
| --------------------- | ----------------- | ------------------------ |
| Typical FPS           | 20–30             | 50–60                    |
| P95                   | 150 ms            | <40 ms                   |
| Scene preparation     | 8.16 s edit queue | <1 s GPU upload          |
| Feature display limit | Exceeded          | Bypassed for bulk points |
| Flickering            | Observed          | None                     |

These are engineering targets, pending real-world benchmarks.

**I would proceed with 19.24.0.** We have sufficient evidence to justify a GPU prototype. Keeping the existing FeatureLayer renderer available will allow direct comparison and immediate fallback while protecting the spatial accuracy we worked so hard to achieve.

lets do it

4d 41sn çalıştı

**19.24.0 — Experimental GPU renderer is ready.**

[Download cloud-gpu-19-24-0.cjs]\(sandbox:/workspace/shared/downloads/cloud-gpu-19-24-0.cjs)

Apply over 19.23.1:

```bash
node cloud-gpu-19-24-0.cjs --apply
```

### What's included

- ArcGIS RenderNode with WebGL2 rendering
- Single GPU draw call for bulk points per render
- Existing corrected coordinates and elevation offset preserved
- Automatic FeatureLayer restoration
- GPU performance diagnostics

### How to test

Use the same Houston scene with maximum coverage.

1. Select RGB, 100% opacity and Adaptive OFF.
2. Clear Focus and height filters.
3. Open **Display → Performance → GPU · β**.
4. Start the test, rotate for eight seconds and stop for four.

Please check three things:

- Does the cloud still flicker?
- Do points maintain their spatial alignment?
- Does rotation feel smoother?

Send me the resulting JSON.

**Important:** This first prototype runs during the benchmark only, on scenes without elevation layers. FeatureLayer remains the default and still handles initial loading. Live ArcGIS rendering and performance remain unverified.

Regression tests and installer rollback checks passed.

To revert:

```bash
node cloud-gpu-19-24-0.cjs --undo
```

P50 · 50 ms\
P95 · 116.7 ms



{\
&#x20; "points": 257419,\
&#x20; "geometryMs": 164,\
&#x20; "editQueueMs": 8607,\
&#x20; "target": "both",\
&#x20; "adaptive": false,\
&#x20; "samplingObserved": false,\
&#x20; "motionFrames": 72,\
&#x20; "medianMs": 50,\
&#x20; "p95Ms": 116.7,\
&#x20; "renderer": "gpu",\
&#x20; "scene": null,\
&#x20; "gpuDraws": 155,\
&#x20; "gpuPreparationMs": 283,\
&#x20; "longestMotionMs": 116.8,\
&#x20; "recoveryPending": "viewUpdating",\
&#x20; "over50ms": 25,\
&#x20; "recoveryMs": null\
}



this is the test and for your questions:



- Does the cloud still flicker?
- Do points maintain their spatial alignment?
- Does rotation feel smoother?



do I observe during test or whole experience because I observe in whole experience it still happens but not that much but still there&#x20;

**Observe during the 12-second test only.** Once the benchmark finishes, the original FeatureLayer automatically returns. Normal browsing still uses the previous rendering architecture.

Your GPU test successfully executed 155 draw calls.

### Results comparison

| Metric          | FeatureLayer | GPU      | Improvement |
| --------------- | ------------ | -------- | ----------- |
| Typical FPS     | 20           | 20       | —           |
| P95             | 149.9 ms     | 116.7 ms | 22%         |
| Longest frame   | 233.3 ms     | 116.8 ms | 50%         |
| Slow frames     | 35.6%        | 34.7%    | Minimal     |
| GPU preparation | —            | 283 ms   | Promising   |

The worst stutters improved in this run, although typical performance remains unchanged.

### What concerns me

The `requestAnimationFrame` warnings continue, and the GPU test reports `viewUpdating`. This suggests we should investigate additional rendering workloads, including:

- ArcGIS scene rendering and building layers
- Mapillary photo rendering
- Camera synchronization
- Widget animation callbacks
- The existing FeatureLayer remaining allocated while hidden

The console screenshot alone cannot identify which callback is responsible.

### My recommendation — 19.24.1

I suggest introducing a **persistent experimental GPU mode**, so you can evaluate it naturally without a 12-second restriction.

```text
3D Renderer
┌──────────────────────┐
│ FeatureLayer         │
│ GPU · Experimental   │
└──────────────────────┘
```

It should include:

- Persistent GPU rendering during navigation.
- Bypassing bulk FeatureLayer creation where supported.
- Immediate switching back to FeatureLayer.
- Separate performance tests for GPU, FeatureLayer and cloud hidden.
- Preservation of existing spatial corrections.

The cloud-hidden benchmark is particularly important. It will establish how much performance overhead exists even without point cloud rendering.

**I would do this before investing further in GPU optimization.** We need to establish how much of the remaining slowdown actually belongs to the point cloud.

P50 · 33.3 ms\
P95 · 50 ms



{\
&#x20; "points": 257419,\
&#x20; "geometryMs": 164,\
&#x20; "editQueueMs": 8607,\
&#x20; "target": "both",\
&#x20; "adaptive": false,\
&#x20; "samplingObserved": false,\
&#x20; "motionFrames": 180,\
&#x20; "medianMs": 33.3,\
&#x20; "p95Ms": 50,\
&#x20; "renderer": "gpu",\
&#x20; "scene": null,\
&#x20; "gpuDraws": 306,\
&#x20; "gpuPreparationMs": 73,\
&#x20; "longestMotionMs": 50.1,\
&#x20; "recoveryPending": "viewUpdating",\
&#x20; "over50ms": 5,\
&#x20; "recoveryMs": null\
}



here another test, and yes I didn't observed any flcking or warning during 12 sec gpu test&#x20;

This is a very promising result. **You confirmed that flickering and console warnings disappeared during GPU rendering.**

### Performance comparison

| Metric          | FeatureLayer | GPU — Test 1 | GPU — Test 2      |
| --------------- | ------------ | ------------ | ----------------- |
| Typical FPS     | 20           | 20           | **30**            |
| P95             | 149.9 ms     | 116.7 ms     | **50 ms**         |
| Longest frame   | 233.3 ms     | 116.8 ms     | **50.1 ms**       |
| Slow frames     | 35.6%        | 34.7%        | **2.8%**          |
| GPU preparation | —            | 283 ms       | **73 ms**         |
| Flickering      | Yes          | Unconfirmed  | **None observed** |

Compared with the FeatureLayer run, your second GPU test achieved:

- **50% higher typical FPS**
- **67% lower P95 frame duration**
- **92% reduction in slow-frame proportion**

Repeated tests are still needed to establish consistency, but the visual result is especially encouraging.

### My recommendation

We should proceed with **19.24.1 — Persistent GPU Rendering**.

| Feature                                  | Implementation                         |
| ---------------------------------------- | -------------------------------------- |
| Continuous GPU rendering                 | ✅                                      |
| Bypass bulk FeatureLayer where supported | ✅                                      |
| Preserve spatial alignment and pitch     | ✅                                      |
| Preserve automatic photo alignment       | ✅                                      |
| FeatureLayer fallback                    | ✅                                      |
| Performance diagnostics                  | ✅                                      |
| Terrain compatibility                    | Safe fallback                          |
| Advanced inspection and measurement      | FeatureLayer fallback until integrated |

I would keep GPU experimental initially. Once spatial accuracy, filtering and interaction compatibility are validated, we can make it the default.

**The next important objective is eliminating the 8.6-second FeatureLayer edit queue.** Your GPU preparation took only 73 ms in this run, which makes that optimization worth pursuing. Those timings cover different operations, so the actual end-to-end improvement needs measurement.

okay lets do it

4d 37sn çalıştı

**19.24.1 — Persistent GPU Rendering is ready.**

[Download cloud-gpu-19-24-1.cjs]\(sandbox:/workspace/shared/downloads/cloud-gpu-19-24-1.cjs)

Apply over 19.24.0:

```bash
node cloud-gpu-19-24-1.cjs --apply
```

### What's changed

- GPU rendering continues after closing Performance.
- Subsequent coverage and visible-area changes bypass bulk FeatureLayer edits.
- Automatic FeatureLayer fallback for unsupported tools and terrain.
- New **Test without 3D points** benchmark.
- Existing spatial corrections and photo alignment preserved.

### Recommended test

1. Open the same Houston scene.
2. Select **Display → Performance → GPU · β**.
3. Close the panel and navigate normally.
4. Activate Surrounding Area and Full visible area.
5. Run the performance benchmark.

Look for these values in the report:

```json
"renderer": "gpu",
"bulkEditsSkipped": true,
"editQueueMs": null
```

Then repeat with **Test without 3D points** enabled to establish the scene's baseline performance.

**371 automated tests passed**, including GPU persistence, geometry forwarding and fallback. Installer rollback also passed. Live spatial accuracy and performance still need verification.

The initial FeatureLayer load remains in place. GPU bypass starts with subsequent supported cloud rebuilds.

P50 · 33.3 ms\
P95 · 66.7 ms



{\
&#x20; "points": 257419,\
&#x20; "geometryMs": 163,\
&#x20; "editQueueMs": null,\
&#x20; "target": "both",\
&#x20; "adaptive": false,\
&#x20; "samplingObserved": false,\
&#x20; "motionFrames": 222,\
&#x20; "medianMs": 33.3,\
&#x20; "p95Ms": 66.7,\
&#x20; "renderer": "gpu",\
&#x20; "bulkEditsSkipped": true,\
&#x20; "scene": null,\
&#x20; "gpuDraws": 289,\
&#x20; "gpuPreparationMs": 121,\
&#x20; "longestMotionMs": 100,\
&#x20; "recoveryPending": null,\
&#x20; "over50ms": 26,\
&#x20; "recoveryMs": 1383\
}

**The GPU migration is working as intended.** We have successfully bypassed the bulk FeatureLayer edit queue for 257,419 points.

### Performance comparison

| Metric          | Original FeatureLayer | Persistent GPU |
| --------------- | --------------------- | -------------- |
| Points          | 257,419               | 257,419        |
| Typical FPS     | 20                    | **30**         |
| P95             | 149.9 ms              | **66.7 ms**    |
| Longest frame   | 233.3 ms              | **100 ms**     |
| Slow frames     | 35.6%                 | **11.7%**      |
| Bulk edit queue | 8,158 ms              | **Bypassed**   |
| GPU preparation | —                     | **121 ms**     |
| Recovery        | Unresolved            | **1,383 ms**   |

The improvement is substantial, particularly the elimination of the eight-second edit queue.

### What remains to investigate

The 1.38-second recovery time and remaining slow frames could originate from other scene workloads.

Please run one more benchmark with **Test without 3D points** enabled, using the same location and camera movement.

Also, during normal persistent GPU navigation:

- Has flickering completely disappeared?
- Are animation-frame warnings still appearing?
- Does spatial alignment remain correct?
- Does changing the visible area feel faster?

### My proposed roadmap

| Version     | Objective                                                 |
| ----------- | --------------------------------------------------------- |
| **19.24.2** | GPU-first initialization and automatic renderer selection |
| 19.24.3     | GPU-native height, distance, source coloring and opacity  |
| 19.24.4     | GPU-native focus and adaptive density                     |
| 19.24.5     | GPU point picking and inspection                          |
| 19.25.0     | GPU becomes the default where supported                   |

I would prioritize GPU-first initialization next, assuming your visual validation succeeds. That would eliminate the unnecessary initial FeatureLayer construction as well.

okay lets do it

2d 8sn çalıştı

**19.24.2 — GPU-first initialization is ready.**

[Download cloud-gpu-19-24-2.cjs]\(sandbox:/workspace/shared/downloads/cloud-gpu-19-24-2.cjs)

Apply over 19.24.1:

```bash
node cloud-gpu-19-24-2.cjs --apply
```

### What's new

- **Auto** is now the default renderer selection.
- Supported scenes start directly on GPU, bypassing initial bulk FeatureLayer edits.
- Automatic FeatureLayer fallback for incompatible settings or GPU failures.
- Manual renderer selection remains available.
- Existing spatial corrections remain unchanged.

### Next test

Refresh the application and open Point Cloud normally. You should no longer need to activate GPU manually.

Check **Display → Performance** for `Auto · GPU`, then run the benchmark.

Expected diagnostic values:

```json
"renderer": "gpu",
"automatic": true,
"bulkEditsSkipped": true,
"editQueueMs": null
```

I'm particularly interested in initial loading speed, flickering and spatial alignment.

**372 automated tests passed**, including startup failure recovery and manual renderer selection. Installer rollback was verified. Live browser performance remains to be validated.

P50 · 49.9 ms\
P95 · 66.7 ms



{\
&#x20; "points": 257419,\
&#x20; "geometryMs": 160,\
&#x20; "editQueueMs": null,\
&#x20; "target": "both",\
&#x20; "adaptive": false,\
&#x20; "samplingObserved": false,\
&#x20; "motionFrames": 162,\
&#x20; "medianMs": 49.9,\
&#x20; "p95Ms": 66.7,\
&#x20; "renderer": "gpu",\
&#x20; "automatic": true,\
&#x20; "bulkEditsSkipped": true,\
&#x20; "scene": null,\
&#x20; "gpuDraws": 308,\
&#x20; "gpuPreparationMs": 141,\
&#x20; "longestMotionMs": 266.7,\
&#x20; "recoveryPending": "viewUpdating",\
&#x20; "over50ms": 36,\
&#x20; "recoveryMs": null\
}

**GPU-first initialization is confirmed working.** The 257,419-point cloud successfully bypassed the FeatureLayer edit queue.

### Performance history

| Metric          | FeatureLayer | GPU 19.24.1 | GPU 19.24.2 |
| --------------- | ------------ | ----------- | ----------- |
| Typical FPS     | 20           | 30          | 20          |
| P95             | 149.9 ms     | 66.7 ms     | 66.7 ms     |
| Slow frames     | 35.6%        | 11.7%       | 22.2%       |
| Longest frame   | 233.3 ms     | 100 ms      | 266.7 ms    |
| Edit queue      | 8,158 ms     | Bypassed    | Bypassed    |
| GPU preparation | —            | 121 ms      | 141 ms      |

The initialization improvement is confirmed. Navigation performance still varies between runs.

### Before moving forward

Please run **Test without 3D points** with the same Houston scene. This comparison will help determine whether the remaining stuttering comes from the point cloud or other ArcGIS scene workloads.

Also, have you noticed any changes in:

- Initial loading speed?
- Flickering during navigation?
- Spatial alignment?

### Next development recommendation — 19.24.3

I would implement GPU-native display controls next.

| Feature               | Current      | Proposed |
| --------------------- | ------------ | -------- |
| RGB                   | GPU          | GPU      |
| Height classification | FeatureLayer | GPU      |
| Distance coloring     | FeatureLayer | GPU      |
| Source coloring       | FeatureLayer | GPU      |
| Monochrome            | FeatureLayer | GPU      |
| Opacity               | FeatureLayer | GPU      |
| Point size            | GPU          | GPU      |

This will prevent expensive FeatureLayer reconstruction whenever users change visualization settings, making the GPU experience considerably more consistent.

Afterward, we can tackle GPU-native focus, adaptive density and point inspection.

P50 · 33.4 ms\
P95 · 50.1 ms



{\
&#x20; "points": 257419,\
&#x20; "geometryMs": 160,\
&#x20; "editQueueMs": null,\
&#x20; "target": "both",\
&#x20; "adaptive": false,\
&#x20; "samplingObserved": false,\
&#x20; "motionFrames": 110,\
&#x20; "medianMs": 33.4,\
&#x20; "p95Ms": 50.1,\
&#x20; "renderer": "hidden",\
&#x20; "automatic": true,\
&#x20; "bulkEditsSkipped": true,\
&#x20; "scene": null,\
&#x20; "gpuDraws": 0,\
&#x20; "gpuPreparationMs": 141,\
&#x20; "longestMotionMs": 99.7,\
&#x20; "recoveryPending": null,\
&#x20; "over50ms": 12,\
&#x20; "recoveryMs": 767\
}



here the test without 3d points

This is the baseline we needed. We can now better understand the rendering overhead.

### GPU enabled vs. 3D points hidden

| Metric        | GPU visible | Points hidden |
| ------------- | ----------- | ------------- |
| Typical FPS   | 20          | **30**        |
| P50           | 49.9 ms     | **33.4 ms**   |
| P95           | 66.7 ms     | **50.1 ms**   |
| Slow frames   | 22.2%       | **10.9%**     |
| Longest frame | 266.7 ms    | **99.7 ms**   |
| GPU draws     | 308         | 0             |
| Recovery      | Unresolved  | 767 ms        |

### What this tells us

- The underlying scene still experiences slow frames with 3D points hidden.
- Rendering 257,419 points appears to add meaningful overhead in this comparison.
- GPU rendering has successfully eliminated the bulk edit queue.
- A consistent 60 FPS target would require optimization beyond the point cloud itself.

These are individual runs, so repeated comparisons would help quantify the overhead more reliably.

### My revised recommendation

I would slightly reorder our roadmap and prioritize **GPU-native adaptive rendering**.

During navigation, we can dynamically reduce point density while retaining the complete dataset in GPU memory.

| Interaction     | Proposed density | Approximate points |
| --------------- | ---------------- | ------------------ |
| Stationary      | 100%             | 257,419            |
| Slow movement   | 50%              | 128,710            |
| Normal rotation | 25%              | 64,355             |
| Fast movement   | 12.5%            | 32,177             |

Once navigation stops, restore full density smoothly.

This approach should preserve:

- Spatial alignment and pitch
- Original point coordinates
- Full-resolution stationary rendering
- Photo alignment
- Measurement and export data

It would also eliminate the need for FeatureLayer filtering during GPU navigation.

### Updated roadmap

| Version     | Objective                             |
| ----------- | ------------------------------------- |
| **19.24.3** | GPU-native adaptive rendering         |
| 19.24.4     | GPU-native coloring and opacity       |
| 19.24.5     | GPU-native focus and height filtering |
| 19.24.6     | GPU picking and inspection            |
| 19.25.0     | Production stabilization              |

I recommend retaining the existing Adaptive toggle under Display, enabling it by default for large GPU clouds after validation.

**The immediate goal is to approach the hidden-cloud performance baseline while keeping useful point cloud detail visible throughout navigation.**

lets move on

3d 8sn çalıştı

**19.24.3 — GPU-native Adaptive Rendering is ready.**

[Download cloud-gpu-19-24-3.cjs]\(sandbox:/workspace/shared/downloads/cloud-gpu-19-24-3.cjs)

Apply over 19.24.2:

```bash
node cloud-gpu-19-24-3.cjs --apply
```

### What's changed

The GPU dynamically adjusts point density according to navigation speed.

| Navigation | Density | Houston dataset |
| ---------- | ------- | --------------- |
| Stationary | 100%    | 257,419         |
| Slow       | 50%     | 128,710         |
| Normal     | 25%     | 64,355          |
| Fast       | 12.5%   | 32,178          |

Full detail returns progressively over approximately 240 ms after movement stops.

- No additional GPU buffer uploads during rotation.
- No FeatureLayer filtering for GPU navigation.
- Existing spatial alignment and photo rendering preserved.
- Adaptive remains optional.

### Next test

Enable **Display → Adaptive**, confirm **Auto · GPU**, and run the same benchmark.

The report now includes:

- `gpuMinPoints` — lowest observed draw count.
- `gpuFinalPoints` — point count after navigation.
- `samplingObserved` — confirmation of reduced-density rendering.

Our target is to approach your hidden-cloud baseline of **33.4 ms P50 and 50.1 ms P95**, while preserving full stationary detail.

**374 automated tests passed.** Installation and rollback were verified. Live performance remains to be measured.

P50 · 33.3 ms\
P95 · 66.6 ms



{\
&#x20; "points": 257419,\
&#x20; "geometryMs": 167,\
&#x20; "editQueueMs": null,\
&#x20; "target": "both",\
&#x20; "adaptive": false,\
&#x20; "samplingObserved": false,\
&#x20; "gpuMinPoints": 257419,\
&#x20; "gpuFinalPoints": 257419,\
&#x20; "motionFrames": 137,\
&#x20; "medianMs": 33.3,\
&#x20; "p95Ms": 66.6,\
&#x20; "renderer": "gpu",\
&#x20; "automatic": true,\
&#x20; "bulkEditsSkipped": true,\
&#x20; "scene": null,\
&#x20; "gpuDraws": 356,\
&#x20; "gpuPreparationMs": 122,\
&#x20; "longestMotionMs": 83.3,\
&#x20; "recoveryPending": "viewUpdating",\
&#x20; "over50ms": 18,\
&#x20; "recoveryMs": null\
}



with 3d points enabled&#x20;

This is a good **full-density GPU baseline**. However, Adaptive was disabled during this test.

```json
"adaptive": false,
"samplingObserved": false,
"gpuMinPoints": 257419,
"gpuFinalPoints": 257419
```

All 257,419 points were rendered throughout navigation.

### Performance comparison

| Metric        | Points hidden | GPU full density |
| ------------- | ------------- | ---------------- |
| Typical FPS   | 30            | 30               |
| P50           | 33.4 ms       | 33.3 ms          |
| P95           | 50.1 ms       | 66.6 ms          |
| Slow frames   | 10.9%         | 13.1%            |
| Longest frame | 99.7 ms       | 83.3 ms          |

The typical frame rate is already matching the hidden-cloud baseline in this run.

### Let's test Adaptive now

1. Open **Point Cloud → Display**.
2. Turn **Adaptive ON**.
3. Keep **Test without 3D points** unchecked.
4. Run the benchmark while rotating normally and quickly.
5. Stop moving for the final four seconds.

We should see something similar to:

```json
"adaptive": true,
"samplingObserved": true,
"gpuMinPoints": 32178,
"gpuFinalPoints": 257419
```

The minimum depends on your rotation speed.

Also observe whether the density transitions feel natural and whether full detail returns smoothly without flickering. That's equally important as the FPS improvement.

P50 · 33.4 ms\
P95 · 50.1 ms



{\
&#x20; "points": 257419,\
&#x20; "geometryMs": 167,\
&#x20; "editQueueMs": null,\
&#x20; "target": "both",\
&#x20; "adaptive": true,\
&#x20; "samplingObserved": true,\
&#x20; "gpuMinPoints": 32178,\
&#x20; "gpuFinalPoints": 257419,\
&#x20; "motionFrames": 147,\
&#x20; "medianMs": 33.4,\
&#x20; "p95Ms": 50.1,\
&#x20; "renderer": "gpu",\
&#x20; "automatic": true,\
&#x20; "bulkEditsSkipped": true,\
&#x20; "scene": null,\
&#x20; "gpuDraws": 265,\
&#x20; "gpuPreparationMs": 122,\
&#x20; "longestMotionMs": 83.4,\
&#x20; "recoveryPending": null,\
&#x20; "over50ms": 22,\
&#x20; "recoveryMs": 3933\
}



adaptive on without 3d points

**Adaptive is working correctly.** The GPU reduced density to 12.5% during fast navigation and restored all 257,419 points afterward.

One clarification: although you mentioned “without 3D points,” the report confirms that GPU points were rendered during this benchmark.

### Final performance comparison

| Metric         | Hidden  | Adaptive OFF | Adaptive ON |
| -------------- | ------- | ------------ | ----------- |
| Typical FPS    | 30      | 30           | 30          |
| P50            | 33.4 ms | 33.3 ms      | 33.4 ms     |
| P95            | 50.1 ms | 66.6 ms      | **50.1 ms** |
| Minimum points | 0       | 257,419      | **32,178**  |
| Final points   | 0       | 257,419      | 257,419     |
| Slow frames    | 10.9%   | 13.1%        | 15.0%       |
| Recovery       | 767 ms  | Unresolved   | 3,933 ms    |

### My assessment

- ✅ Adaptive sampling successfully activated.
- ✅ Full-density restoration confirmed.
- ✅ P95 matched the hidden-cloud baseline.
- ✅ Bulk FeatureLayer edits remained bypassed.
- ⚠️ Recovery took 3.93 seconds.
- ⚠️ Slow-frame proportion slightly increased.

The recovery metric includes ArcGIS scene updates, so it doesn't necessarily mean point restoration took four seconds.

### What I recommend next

Proceed with **19.24.4 — GPU-native visualization controls**.

| Feature               | Current      | Proposed |
| --------------------- | ------------ | -------- |
| RGB                   | GPU          | GPU      |
| Height classification | FeatureLayer | GPU      |
| Distance coloring     | FeatureLayer | GPU      |
| Source coloring       | FeatureLayer | GPU      |
| Monochrome            | FeatureLayer | GPU      |
| Opacity               | FeatureLayer | GPU      |
| Point size            | GPU          | GPU      |

I'd also separate GPU density restoration timing from overall ArcGIS recovery timing in the diagnostics.

This would allow users to change visualization settings without sacrificing GPU performance or triggering expensive FeatureLayer reconstruction.

**I would keep Adaptive optional for now**, since the current results demonstrate successful sampling but mixed performance improvements.

so tell me with gpu do we preserve hover abilities on point cloud?

**Currently, GPU rendering does not fully preserve the original 3D point hover functionality.**

The original FeatureLayer provides ArcGIS-native hit testing for individual points. Our GPU renderer draws points directly through WebGL, so ArcGIS cannot automatically identify each rendered point.

| Functionality             | FeatureLayer | Current GPU |
| ------------------------- | ------------ | ----------- |
| Point visualization       | ✅            | ✅           |
| Spatial alignment         | ✅            | ✅           |
| Adaptive rendering        | ✅            | ✅           |
| Individual 3D point hover | ✅            | ❌           |
| Native point popup        | ✅            | ❌           |
| Photo overlay             | ✅            | ✅           |
| Measurement               | ✅            | Fallback    |
| Lasso selection           | ✅            | Fallback    |

### My recommendation

I would prioritize **GPU-native point picking and hover** before additional coloring features. We should preserve interaction quality alongside rendering performance.

The proposed architecture would provide:

- **GPU picking** — identify the point underneath the cursor using an offscreen identification buffer.
- **Cross-view highlighting** — hovering over a 3D point highlights its corresponding photo point and vice versa.
- **Precise coordinates** — retrieve attributes from the original point dataset.
- **Lightweight interaction** — highlight only the selected point without rebuilding the cloud.
- **Touch support** — tap to inspect on mobile devices.
- **Occlusion awareness** — avoid selecting points hidden behind other visible geometry.

### Revised roadmap

| Version     | Objective                                      |
| ----------- | ---------------------------------------------- |
| **19.24.4** | GPU picking, hover and cross-view highlighting |
| 19.24.5     | GPU-native coloring and opacity                |
| 19.24.6     | GPU-native focus and filtering                 |
| 19.24.7     | GPU-native measurement and lasso               |

My goal is that users should never need to know which rendering technology is active. They should retain the same interaction capabilities while benefiting from GPU performance.

yes lets do it

7d 9sn çalıştı

I’ll trace how the existing hover and tap handlers connect the 3D scene to the photo, then add GPU picking using the same point identities and corrected coordinates.

Kullanım limitine ulaştın. Devam etmek için planını yükselt veya kredi ekle ya da 27 Ara 2026 02:01 itibarıyla tekrar dene.

continue

34sn çalıştı

**19.24.4 — GPU picking and synchronized hover is ready.**

[Download cloud-gpu-19-24-4.cjs]\(sandbox:/workspace/shared/downloads/cloud-gpu-19-24-4.cjs)

Apply over 19.24.3:

```bash
node cloud-gpu-19-24-4.cjs --apply
```

### What's included

- **Bidirectional hover** between the 3D scene and photo.
- Amber hover rings and cyan pinned selections.
- Click or tap to inspect point height, distance and source.
- Depth-aware GPU picking for opaque scene geometry.
- Adaptive rendering compatibility.
- Existing spatial corrections preserved.

Native ArcGIS coordinate popups remain available through FeatureLayer mode.

### Validation

- **421 automated tests passed.**
- All 10 Chromium WebGL picking checks passed.
- Installation and rollback verified.

### What to test

Keep **Auto · GPU**, **Both** and **Adaptive ON**.

1. Hover over a 3D point and observe the photo.
2. Hover over a photo point and observe the 3D scene.
3. Click a point and verify that its selection persists.
4. Rotate, stop and repeat.

Live ArcGIS integration still requires validation, particularly hover responsiveness and occlusion accuracy with your Houston dataset.

it works really well, should we a bit make modernized and well informed clicked point cloud message since we are no longer support arcgis popup in this siutation?



and what about those width and height limitations and arrangments, we designed earlier to overcome fps problem and improve surfing experience?&#x20;



and what do you think about those range circles and square shaped point cloud data ?&#x20;

36sn çalıştı

Now that GPU rendering and synchronized hover are working, I think we should revisit the **entire point cloud interaction design**. Some earlier decisions were necessary for FeatureLayer performance, and we now have more flexibility.

Looking at your screenshot, I see three areas worth improving.

## 1. Modern point inspection

I would replace the temporary toast with a **compact, persistent inspection card** that appears when a point is clicked.

Something like:

```text
┌────────────────────────────────┐
│ ◈  Point details            ×  │
│                                │
│  3.4 m          34.1 m         │
│  Est. height    Distance       │
│                                │
│  Source         #4 · Nearby    │
│  Altitude       14.35 m        │
│                                │
│  29.746158, -95.338605     ⧉  │
│                                │
│  ◎ Locate       ↗ Inspect     │
└────────────────────────────────┘
```

Using our existing dark-green theme, subtle borders and cyan selection accent.

**Interaction design**

- **Hover:** Highlight only, without opening information.
- **Click:** Pin the point and display its information.
- **Click another point:** Update the existing card immediately.
- **Click empty space or Escape:** Dismiss.
- **Mobile:** Compact bottom sheet with expandable details.

The card should float independently of the InfoBox, preserving our existing drilldown design and screen height.

I would also include coordinate copying, source identification and a shortcut to isolate the source.

## 2. Rethink visible area limitations

I checked the current implementation.

| Parameter                 | Current value |
| ------------------------- | ------------- |
| Default along street      | 40 m          |
| Default across street     | 20 m          |
| Maximum adjustable length | 120 m         |
| Maximum adjustable width  | 80 m          |
| Acquisition length        | 200 m         |
| Acquisition width         | 150 m         |

These distances extend in each direction from the camera.

Consequently, the acquisition area can represent a **400 × 300 m rectangular corridor**.

GPU rendering gives us an opportunity to simplify this considerably. However, I would retain acquisition safeguards because downloading, decoding and storing points still consume resources.

### Proposed Visible Area panel

```text
┌─────────────────────────┐
│ Visible area         ⓘ  │
│ 257,419 points          │
│                         │
│ [Radius] [Street] [All] │
│                         │
│         100 m           │
│  ━━━━━━━━━●━━━━━━       │
│  10 m            200 m  │
│                         │
│ Distance rings      ◉   │
│ Height filter       ›   │
└─────────────────────────┘
```

| Mode       | Purpose                                             |
| ---------- | --------------------------------------------------- |
| **Radius** | Explore the immediate surroundings naturally        |
| **Street** | Inspect a road corridor with independent dimensions |
| **All**    | Display all available loaded points                 |

My recommendation is to make **Radius the default**, with approximately 50 m as the initial viewing radius.

Street mode would retain our existing along-street and across-street controls for professional workflows.

## 3. Range circles and rectangular point clouds

This is where I see the biggest visual improvement opportunity.

Your screenshot shows circular distance guides combined with a rectangular point distribution. The boundaries communicate different spatial meanings.

The implementation confirms why. We independently constrain forward and lateral distances, while the ring renderer draws circles or ellipses.

### Current versus proposed

```text
 CURRENT                 PROPOSED RADIUS

 ┌──────────────┐             ╭──────╮
 │   ╭──────╮   │           ╭─╯      ╰─╮
 │ ╭─╯      ╰─╮ │          │    ····    │
 │ │    ◉     │ │          │     ◉      │
 │ ╰─╮      ╭─╯ │          │    ····    │
 │   ╰──────╯   │           ╰─╮      ╭─╯
 └──────────────┘             ╰──────╯
```

I would implement true radial filtering for Radius mode.

### Distance guide improvements

- Show a maximum of three or four rings.
- Use thin, translucent neutral lines.
- Reserve the accent color for the outer boundary.
- Use smaller, collision-aware distance labels.
- Provide a visibility toggle.
- Temporarily emphasize guides while adjusting the area.
- Hide the outer boundary in All mode by default.

For Street mode, I would use a subtle corridor outline with distance ticks instead of elliptical rings.

For All mode, preserve the actual loaded point distribution, including irregular or rectangular edges. Artificially rounding it would unnecessarily discard available data.

## 4. An additional GPU optimization

Currently, changing the visible area can still require preparing and uploading geometry again.

Eventually, I would move spatial filtering into the GPU shader itself.

| Operation                | Proposed behavior       |
| ------------------------ | ----------------------- |
| Radius adjustment        | Immediate GPU clipping  |
| Street width adjustment  | Immediate GPU clipping  |
| Street length adjustment | Immediate GPU clipping  |
| Height filtering         | Immediate GPU clipping  |
| Full extent              | Remove display clipping |
| Adaptive density         | Continue independently  |

This would make sliders feel significantly more responsive. We would retain synchronized filtering for photo display, picking, analysis and exports.

## Recommended development order

| Version     | Improvement                          |
| ----------- | ------------------------------------ |
| **19.24.5** | Modern point inspection card         |
| **19.24.6** | Radius, Street and All viewing modes |
| **19.24.7** | Redesigned range guides              |
| **19.24.8** | GPU-native spatial filtering         |
| **19.24.9** | GPU-native coloring and opacity      |

I would start with the **inspection card**, then implement the visible area and range guide redesign together because they are closely connected.

Throughout these changes, we should preserve the existing coordinate transformations, altitude calibration, pitch corrections and photo alignment. Those are now valuable, validated parts of the system.

okay lets do it

4d 2sn çalıştı

**19.24.5 — Modern Point Inspection Card is ready.**

[Download cloud-gpu-19-24-5.cjs]\(sandbox:/workspace/shared/downloads/cloud-gpu-19-24-5.cjs)

Apply over 19.24.4:

```bash
node cloud-gpu-19-24-5.cjs --apply
```

### What's new

The temporary inspection toast has been replaced with a persistent, theme-matched card.

- Estimated height and horizontal distance
- Source identification and altitude
- Copyable calibrated coordinates
- **Show on map** and **Isolate source** actions
- Close button, Escape and empty-scene dismissal
- Compact, expandable mobile layout

The card remains independent of the InfoBox, preserving its compact height.

### Validation

Chromium layout testing confirmed:

| Layout           | Card size    |
| ---------------- | ------------ |
| Desktop          | 298 × 261 px |
| Mobile collapsed | 304 × 94 px  |
| Mobile expanded  | 304 × 233 px |

No overflow occurred in these tests. The inspection regression test passed after correcting its test harness. Installation and rollback were verified.

Live ArcGIS integration still needs visual validation.

**Next:** Radius, Street and All viewing modes, together with redesigned distance guides. The existing spatial alignment and area calculations remain unchanged in this release.

this is great

Glad you like it! The inspection card gives GPU mode a more complete, independent experience.

I'd move on to **19.24.6 — Visible Area & Distance Guides** next.

- **Radius:** Circular exploration with a 50 m default.
- **Street:** Existing directional corridor controls.
- **All:** Complete loaded dataset.
- **Distance guides:** Subtle, optional, shape-aware boundaries.
- Preserve GPU rendering, adaptive density, hover, inspection and spatial alignment.

This should make the point cloud feel considerably more natural and intuitive to explore.

okay lets go

4d 21sn çalıştı

I’ll trace how the scene, photo, and picking code share the visible area, then add Radius, Street, and All with matching guides. I’ll keep the existing alignment calculations intact.

Toplam  komut çalıştırdı

I found that the old Full controls remove the display limits independently, while loading surrounding sources is a separate action. I’ll keep that distinction clear. All will show every loaded point, and the nearby-source shortcut will stay available when there’s more coverage to request.

Toplam  komut çalıştırdı

The three modes and guides are wired up. Radius uses a circular cutoff, Street leaves unlimited edges open, and All hides guides by default. I’m checking that the photo and scene keep the same points in the same order, especially at the circle boundary.