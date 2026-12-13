# Bundled traffic-sign and object sprites

Traffic-sign and object icons ship with the widget. The separate [sprite-source repository](https://github.com/sukruburakcetin/mapillary-explorer-sprite-source) remains the maintenance source, not a runtime dependency. Places sprites are a separate part of the Places service/package workflow.

## Source and deployed files

The original packaging baseline is commit `9aa64280d622e90e92cfcb29f0e68567a0ab1e54`. Files live under:

```text
src/runtime/assets/sprites/mapillary-9aa64280d622/
  package_signs/package_signs.json
  package_signs/package_signs.png
  package_signs/package_signs.webp
  package_signs/package_signs@2x.json
  package_signs/package_signs@2x.png
  package_signs/package_signs@2x.webp
  package_objects/package_objects.json
  package_objects/package_objects.png
  package_objects/package_objects.webp
  package_objects/package_objects@2x.json
  package_objects/package_objects@2x.png
  package_objects/package_objects@2x.webp
  LICENSE
  MAPILLARY-LICENSE
  NOTICE.md
  SNAPSHOT.json
```

ArcGIS selects the base or `@2x` pair from an extensionless URL. Traffic signs and objects both use 32 px cells at standard density and 64 px cells at high density. Each JSON file describes both the WebP and PNG artwork at its resolution. Every icon represents 32 logical pixels before styling. The map uses native zoom stops for both catalogs. Changing map zoom does not switch sprite URLs.

SNAPSHOT.json records the shipped files under `files` and the original checksums under `baselineFiles`. Keep both MIT licenses and NOTICE.md with the assets.

Experience Builder copies `src/runtime/assets` to `dist/runtime/assets`. This follows Esri's [use-assets sample](https://github.com/Esri/arcgis-experience-builder-sdk-resources/tree/master/widgets/use-assets). `widgetSpriteUrls` resolves absolute sprite base URLs from the host-provided `context.folderUrl`, not the application root or viewer URL. This supports a nested application path and a separately hosted widget. Normal and retina files keep the same base name, as required by vector-tile styles.

The directory identifies the packaging baseline. Use a fresh release URL or invalidate stale assets when replacing a build. There is no GitHub fallback.

## Loading and performance

On a density switch the controller waits for ArcGIS to accept the artwork before updating icon size. Rapid changes share the pending load and apply the latest size. An updating layer view gets up to 400 ms to settle. After two seconds the size control can use the existing artwork while the pending request completes. A failed request leaves manual sizing usable and a subsequent appearance change can retry. The SDK exposes source cell dimensions but cannot confirm the final GPU frame.

For a loaded, widget-owned 2D layer with a single icon rule, category changes update the rule through ArcGIS setStyleLayer. This retains the layer’s sprite source. ArcGIS can still reprocess tiles. Labels, 3D, format changes and unavailable style APIs use layer replacement. Check All, None, multiple selections, Highlight matches and PNG fallback when upgrading ArcGIS.

At DPR up to 1.15, manual sizes of 150% and 200% request the 2× pair for the active catalog. Returning to 125% or below restores 1×. Higher densities stay on native 2×. The controller validates the image and metadata before calling setSpriteSource on the existing layer. Failed downloads leave the current artwork in place. Concurrent loads share a promise. Subsequent transfers depend on HTTP caching. Test rapid size changes and the PNG fallback after SDK upgrades.

The widget serves WebP, PNG and JSON as static files. Importing the URL helper does not fetch them. Startup loads the category JSON for search and labels. The filter menu loads thumbnail artwork on demand, positions the shared sheet using CSS for the visible rows and selected chips, and retains atlas dimensions. The menu matches the ArcGIS 4.34 density threshold of devicePixelRatio greater than 1.15. Recheck this when upgrading the SDK. A thumbnail loading failure leaves category search and selection available.

The detection style requests `sprite-format` set to `webp`. The active layer and the menu share a browser image check. On WebP load failure the menu retries the matching PNG. The active widget-owned layer switches to the PNG style once per catalog. No runtime transcoding is needed. To verify fallback, block WebP requests before opening a fresh session. Check that each layer and its menu still work. Serve both formats with cache headers and enable CORS for hosted assets.

Mapillary imagery and vector-tile APIs remain external. Bundling sprites alone does not make the widget offline. A cross-origin widget/CDN must serve its asset files with CORS access for the experience origin; same-origin hosting does not require a separate sprite endpoint or certificate.

## Audit classifications

Run `node tools/audit-sprites.cjs` from the widget root. The offline check validates release hashes, dimensions, grid cells, density pairs and object label coverage. The current object release maps 51 codes to 43 cells. Text road markings and two traffic-light families share artwork. Unrelated codes sharing a cell fail validation.

To check for upstream changes, pass a local inventory with `node tools/audit-sprites.cjs --observed codes.json`. Use raw map-feature values grouped by catalog, for example

```json
{"signs":["regulatory--stop--g1"],"objects":["object--traffic-light--general-upright"]}
```

Missing codes cause a nonzero exit and appear by name. The audit does not query Mapillary or collect user activity. A passing local audit cannot detect upstream codes missing from both local resolutions without an independent inventory.

Run `node tests/detectionPopup.browser.cjs` with TypeScript, Playwright and Chromium available. Check that a multi-hit click opens one chooser, a single hit opens directly, cancellation dismisses stale choices, and preview enlargement leaves the map scale alone.

## Updating for a widget release

1. Prepare and review the sprite-source repository first. Choose an exact commit, not a moving branch URL.
2. Copy both PNG/JSON pairs, including `@2x` variants, into a new commit-named directory under `src/runtime/assets/sprites`. Encode each PNG as lossless WebP at build time and verify matching RGBA pixels. Keep each PNG and its metadata together.
3. Retain source license/attribution and regenerate SNAPSHOT.json with byte counts and SHA-256 for all twelve assets. Update both `SPRITE_ASSET_PATHS` constants to the new directory in the same widget release.
4. Run the bundled-sprite tests, check atlas bounds and icon cropping, then build in Experience Builder. Retain the previously deployed release as a complete rollback package.
5. Deploy the complete build, including its assets. Invalidate earlier cached object PNG and JSON files together if reusing a deployment URL. Published experiences keep their pinned release until deliberately upgraded.

## Deployment acceptance

In the actual Builder, preview and published experience:

- Enable traffic signs and objects. Verify symbols, filter thumbnails, filters, selection and icon-size controls.
- Test normal and high-DPI displays. Expect local JSON and WebP files with matching density suffixes under the deployed widget's `dist/runtime/assets/sprites` path.
- Verify HTTP 200, JSON, image/webp and image/png content types, HTTPS and cross-origin headers where applicable. A web server must not rewrite missing asset requests to the app's HTML page.
- Block `raw.githubusercontent.com` and confirm sign/object sprites still load. This does not test unrelated GitHub avatar assets or remove external Mapillary/API requirements.
- Check cold and warm cache, mobile, a nested deployment path and a widget CDN if used. Compare opening/playback behavior in the deployed host; portable fixture tests do not constitute a full Experience Builder/ArcGIS SDK acceptance run.
