# Mapillary Explorer 5.0 | Where we left off

Updated 2026-11-29. Attach this file in the next ChatGPT account connected to **sukruburakcetin/map-ex-test**. The user prefers one action at a time and reversible `.cjs` installers for changes applied to the Windows widget copy.

## Source and deployment state

- On 2026-11-29, `git ls-remote origin refs/heads/main` confirmed development `main` at **`0558c4cf27845952e25ac3261198521b4a83cda7`**. The earlier `a7d002b` commit is a historical checkpoint. Verify the remote head again before editing. [Verified remote checkpoint](https://github.com/sukruburakcetin/map-ex-test/commit/0558c4cf27845952e25ac3261198521b4a83cda7)
- The cloud working copy used for the subsequent coverage and UI work is `/workspace/map-ex-test-latest`. It contains local edits and new files beyond that remote commit. Preserve them and review `git status --short` and the diffs before syncing, copying files, or committing. Installers in `/workspace/shared/downloads` were supplied across the chat.
- The Windows Git checkout is `C:\Users\BURAK\Desktop\map-ex-test`. The separate Windows test copy is `C:\Users\BURAK\Desktop\arcgis-experience-builder-1.21\client\your-extensions\widgets\mapillary-explorer`. The user applies installers to the second copy. Confirm the exact files before assuming every installer is present, since several older installers failed on changes to local patch context.
- The public widget repository is [mapillary-explorer](https://github.com/sukruburakcetin/mapillary-explorer). The release comparison uses public `v4.6.0` at `b143e7db9f67dc393c2b9eb85e131f6141aeca9f`. Public 5.0 publication and the final tag remain pending in this handoff.
- The 5.0 app is deployed separately to [map-ex-test-demo](https://sukruburakcetin.github.io/map-ex-test-demo/). The older app at [mapillary-explorer-demo](https://sukruburakcetin.github.io/mapillary-explorer-demo/) is the 4.6 comparison. [The source documentation website](https://sukruburakcetin.github.io/map-ex-test/) publishes separately.

## Current Street Coverage behavior

- In Builder, enable **Query Overture Maps in the browser** under **Road data source**, with the custom URL blank. Turning Overture off with the URL blank selects public Overpass. Configured custom endpoints take precedence.
- Overture uses the `2026-10-21.0` release. On click, a browser worker reads the public STAC file index and selected Parquet byte ranges while the widget gathers imagery for the single-viewport run. This path requires no separate road backend or prepared area extract. **Travel → On foot** uses on-foot imagery and Overture's eligible pedestrian network. Route generation uses the selected routing engine.
- General Overture analysis switches automatically to regional tiles above `0.20°` per side. Dense views can offer **Analyze in Tiles** after a single-query limit. Regional work uses up to **49 grid tiles**. Relevant limits in the current cloud source are **64 MiB** of road ranges for a single run, **192 MiB** for the regional worker, **45 seconds** per road request, **200,000 segments** per regional tile read, and **500,000 segments** retained per region.
- Completed tiles are retained and displayed as they finish. Pending and failed tiles have map labels. A partial result shows counts and reasons, with no full-region percentage. **Retry Failed Tiles** preserves completed tiles and can subdivide dense tiles. A region-wide segment limit offers a smaller analysis rather than retrying the same global limit.
- Dense regional road geometry transfers in batches. Completed tile geometry is retained separately for viewport drawing. At most **100,000 visible Overture road segments** are drawn at once, with sampled detail when the view is too dense. Totals and routing use the full completed result.
- The compact infobox uses full-width retry buttons, smaller Overture attribution, and side-by-side Missing/Stale metrics. The latest repair for regional limits is `apply-5.0-overture-regional-tile-storage.cjs`, which follows the regional road batching and overlay updates.

## Live evidence and remaining verification

| Check | Evidence |
| --- | --- |
| Earlier Windows Experience Builder 1.21 build | `pnpm run build:prod` finished in 22.8 seconds, with zero compilation errors and two Webpack size warnings. This build predates the latest changes. |
| Earlier Builder Preview | User confirmed imagery opening and marker, panorama hover, fullscreen direction preservation, rapid selection ownership, and Widget Controller close/reopen. |
| Experience Builder 1.21 app export | User reported that restoring the generated `"esri/": "https://API_URL/esri/"` mapping fixed the `findOAuthInfo is not a function` startup failure after a manual 4.33 override. |
| Browser Overture prototype | User reported **6.77 seconds**, **349 roads**, **1 of 128 files selected**, and about **6 MiB** in road Parquet reads for the Pittsburgh box. This measured the prototype’s road lookup. |
| Wider Pittsburgh widget run | User’s screenshot showed **10 of 12 tiles** complete under the former 200,000 regional segment cap. The two failures reported attempted running totals of 208,122 and 213,939. |
| Latest cloud check | **53 focused tests** passed, including all 12 tiles in a synthetic **216,000-segment** run. Live completion and timing for the latest 500,000-segment patch remain pending. |

## Resume here

1. Confirm which coverage installers are present in the Windows widget copy and compare it with the intended candidate. If an installer fails, inspect the named local file or obtain its source before choosing a compatible patch.
2. Build the intended candidate in Experience Builder 1.21 and record its source identity. Export and deploy the test app using the [GitHub Pages publisher guide](docs/publishing.md#publish-an-experience-builder-demo-on-github-pages).
3. In a fresh session on the published URL, open a capture, run a small Pittsburgh Overture analysis, run the wider 12-tile view, and repeat a small area with **Travel → On foot**. Record time to first colored roads and to completion, plus any failed-tile reason. Verify the overlay stays visible at wide zoom and shows more detail when zoomed in.
4. Record the live results in the [Experience Builder 1.21 acceptance record](docs/development/exb-1.21-validation.md) before calling the final artifact verified.

## Other links

- [Widget development guide](docs/widget-development.md) and [5.0 migration](docs/releases/5.0-migration.md)
- [Release notes index](docs/releases/README.md), [5.0 change inventory](docs/releases/5.0-change-inventory.md), and [documentation index](docs/README.md)
- [Places research](docs/development/places-research.md) and [contributor guide](CONTRIBUTING.md)
