# Mapillary Explorer 5.0 continuation

## Workspace and release state

- Repository is `sukruburakcetin/map-ex-test`. Cloud working copy is `/workspace/map-ex-test-synced`. At handoff, its base commit is `db3c003` with uncommitted 5.0 changes. Inspect `git status --short` and `git diff` before syncing or consolidating. The Windows widget copy may have a different subset of installer patches.
- The current development target is ArcGIS Experience Builder Developer Edition 1.22. Preserve the distinction between passing portable tests, a documentation build, and live Experience Builder acceptance.
- The user applies narrowly scoped, reversible Node `.cjs` installers from the widget repository root. Cloud downloads are in `/workspace/shared/downloads`. Verify installer prerequisites against the user's actual files if a patch fails.

## Documentation completed

The Quick Start at `docs/user-guide/quick-start.md` is linked from the root README, the user guide, the MkDocs navigation, and the documentation homepage. It teaches Street Coverage and Point Cloud using four labeled illustrations with alt text. They are diagrams. Assets are in `website/assets/quick-start/`. The site builder rewrites those Markdown asset links to locally published paths.

The updated `docs/installation.md` guides all readers toward Mapillary Explorer 5.0. The host provides React, Jimu, and ArcGIS Maps SDK. Use these paths:

| Experience Builder | Bundled React | Package manager |
| --- | --- | --- |
| 1.18 | React 18 | npm |
| 1.19–1.20 | React 19 | npm |
| 1.21–1.22 | React 19 | pnpm 11, installed with `npm install --global pnpm@11` |

Use the Node.js version Esri lists for the host. Esri recommends Node.js 26 for 1.22 and Node.js 24 for 1.21. Place the widget under `client/your-extensions/widgets/mapillary-explorer` and install its direct runtime dependencies into the host `client` package. The current pins are `mapillary-js@4.1.2`, `pbf@5.2.1`, `@mapbox/vector-tile@3.0.0`, and `pako@2.2.0`. The maintainer reports a working 1.22 smoke test with the four pins above. The release-candidate build and full acceptance matrix remain open. Keep historical migration references where useful, and keep 4.6 out of the new-install instructions.

### Documentation installers

- `apply-5.0-illustrated-quick-start.cjs` installs the initial guide, illustrations, navigation, and site builder changes.
- `apply-5.0-expanded-quick-start-and-install.cjs` builds on that installer and the updated dependency documentation. It adds the partial coverage and depth histogram illustrations and rewrites the installation paths.
- Run with `node <installer>.cjs` from the repository root. Use `--uninstall` to reverse the selected installer. The expanded installer passed the apply, repeat-run, rollback, link-check, and site-build checks on the expected baseline.

Latest documentation check built 58 pages and reported zero broken links. To repeat from the repository root:

```sh
node tools/check-docs.cjs
python -m pip install -r requirements-docs.txt
python tools/build_docs_site.py
```

## Runtime workflows to retain

- **Street Coverage** uses browser-only, on-demand Overture road queries for the current viewport. Overpass remains selectable. Regional analysis can display partial results and retry failed tiles. Full-area results should appear only after all tiles finish. Verify a broad viewport and incomplete tile recovery without assuming the earlier Pittsburgh density case is resolved.
- **Point Cloud** loads the selected capture’s reconstruction first and offers sequence expansion and nearby reconstruction discovery. The catalog reports loading outcomes. Keep the source cloud available while allowing users to focus the display.
- **Point Cloud → Tools** groups Lasso, Measure, Sight, and Viewshed. Lasso can apply one automatic depth range, use Pick Depth, refine manually, and isolate the selection in the 3D scene. The Lasso reliability changes wait for the final polygon state and replay scene highlights after the layer settles. The live close-zoom Houston sign case remains a priority check.
- **Cloud Settings & Export** contains the height classification and ground switches, a collapsed keyboard guide, calibration, and export. C toggles height classification, X toggles ground mode, T/G move forward/back, F/H move left/right, R/V move up/down, and Shift increases keyboard nudge distance from 0.2 m to 1 m.

## Next session

1. Confirm the user's Windows revision and which installers are applied. Keep the cloud changes available while reconciling them with the user's copy.
2. Verify the 5.0 release candidate in a live 1.22 experience. Exercise a normal and broad Street Coverage analysis, a first-attempt lasso at close 3D zoom, and reconstruction expansion followed by export.
3. Check the narrow Point Cloud panel in Porcelain and Sandstone, including slider readability, button wrapping, and the captions for Analyze Coverage and Focus Photo View.
4. Consolidate the installer sequence into the release only after those checks. Verify one clean install and an upgrade before publishing. Validate older hosts individually before claiming compatibility.
