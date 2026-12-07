# Mapillary Explorer 5.0 handoff

Recorded on 30 November 2026. Upload this Markdown file to the new account along with the current source checkout or share the repository branch and exact commit. The new account may have a different workspace. The paths and installer names below identify artifacts from the original session. Copy any needed installers before switching accounts.

## Project and working baseline

- Mapillary Explorer is a custom ArcGIS Experience Builder widget. The 5.0.0 manifest targets Developer Edition 1.22.0. The reference host uses ArcGIS Maps SDK 5.2, Calcite 5.2, and React 19. Esri recommends Node.js 26 and pnpm 11.
- Public 4.6 reference is [v4.6.0](https://github.com/sukruburakcetin/mapillary-explorer/tree/v4.6.0), commit `b143e7db9f67dc393c2b9eb85e131f6141aeca9f`. That manifest targets Experience Builder 1.18.0.
- The development checkout was `/workspace/map-ex-sync-f446015`, with origin `sukruburakcetin/map-ex-test` and HEAD `f44601512c5678b4f0547921a09b5489a6524ff7`. It also held uncommitted runtime, test, documentation and asset changes. Checking out that commit alone will not reproduce the session's latest work.
- The owner applies Node installers from the Windows widget root under `client\your-extensions\widgets\mapillary-explorer`. The exact set of changes applied on Windows must be verified against the current files. Avoid applying every installer blindly, especially if the changes are already committed.
- Work in small, reversible changes. Preserve the existing UI, features, saved configuration and service behavior. Verify in the current source before changing anything. Share a tested `.cjs` installer when the owner asks for local delivery. Use Turkish when the owner continues in Turkish.

## Current work and first place to continue

The active thread is UI localization across 13 language/locale choices. Several newer components used English phrases with `owned()` or `OwnedMessage` but the phrases did not have entries in the locale catalogs. Passing catalog parity tests does not detect every untranslated phrase in rendered screens.

1. Establish which translation installers are already in the Windows checkout, then re-run a source audit for user-facing phrases. Compare exact English sources and templates against the appropriate catalog. Include JSX, headings, aria labels, tooltips, and visible toast/progress/error boundaries.
2. Continue in the remaining Builder guidance, workspace dialogs and field-note interactions. Earlier scans flagged theme guidance, saved-area instructions, workspace/field-note actions and states, and some coverage error details. Recheck those candidates against the latest catalog because some were fixed later. Keep provider names, user content, identifiers, and raw diagnostics distinct from translatable UI text.
3. Prefer explicit translation keys for new labels. Existing `owned()` calls can use exact English source entries with matching placeholders. Builder keys belong in `src/i18n/settingsMessages.ts` and `src/i18n/locales/settings-*.ts`. Runtime keys belong in the runtime catalogs. UK English inherits US English except for deliberate overrides. Update `docs/localization/translations.csv` for changed entries using `tools/translation-table.cjs`. The working tree previously had unrelated CSV drift, so inspect regenerated rows before committing.
4. Verify visible states in the host, especially Turkish and Arabic and the narrow InfoBox. Turkish headings should read **Görüntü Bilgileri**, **Araçlar ve Ayrıntılar**, and **Sokak Kapsamı**. Use the approved analysis warning **Haritayı sabit tutun. Büyük alanlarda analiz daha uzun sürebilir.**

## Recent deliverables

Installers were written to `/workspace/artifacts`. The later account should use the files the owner actually copied or the updated source, not assume that the filenames encode all earlier changes.

| Installer | Change |
| --- | --- |
| `install-mapillary-theme-area-translations.cjs` | 14 theme and saved map-area labels and statuses across supported locales. This was the most recent change. |
| `install-mapillary-builder-workspace-translations.cjs` | Builder road-source and area-profile labels, plus workspace tab, loading and load-failure text. |
| `install-mapillary-places-time-travel-translations.cjs` | 16 Places and Time Travel messages including area search, details, and links to notes. |
| `install-mapillary-nearby-theme-contrast.cjs` | Themed Nearby close button and distinct caption footer. Rotation sync icon uses current text color. Porcelain and Sandstone contrast was checked. |
| `install-mapillary-route-layout-nearby-localization.cjs` | A/B waypoint buttons stack at narrow widths. Heading case fixes and Nearby search, loading and tooltip translations. |
| `install-mapillary-coverage-route-cloud-translations.cjs` | Route heading and A/B labels, coverage progress/results/common errors, and point-cloud progress feedback. |
| `install-mapillary-coverage-retry-translations.cjs` | Localized area-limit prompt and tile/smaller-area action labels. |
| `install-mapillary-coverage-area-warning.cjs` | Latest approved two-sentence warning under the progress bar. Supersedes the earlier long and compact warning installers. |
| `install-mapillary-2d-coverage-bounds.cjs` | 2D analysis samples the four on-screen map corners, with the existing extent fallback and 5 m edge inset. Live verification of the original asymmetric strip is still open. |
| `install-mapillary-response-budgets.cjs` | Bounded response reads for point cloud, Overpass and ArcGIS roads. Bounds workerless decompression as it runs. Browser Overture range reads reject oversized responses. |
| `install-mapillary-coverage-test-fix.cjs` | Repairs the missing regional module in the coverage fixture. The original updated suite had 42 passing scenarios on Windows. The response-budget installer adds two more coverage scenarios and a separate point-cloud regression file. |
| `install-mapillary-overture-browser-default.cjs` | Browser Overture defaults on when unset. Explicit off and configured road URLs retain precedence. |
| `install-mapillary-image-tiling-default.cjs` | Mapillary imagery tiles default on when unset. An explicit off value is preserved. |
| `update-mapillary-guide-version.cjs` and `install-mapillary-guide-attribution.cjs` | Manifest-derived v5.0 label and collapsed license/attribution links in the ⓘ Guide. |
| `install-mapillary-world-street-splash-v3.cjs` and `update-mapillary-lisbon-tram.cjs` | Six daylight scenes, static logo, one scene requested per launch. Lisbon tram edit removes occupants and leaves the five other photos intact. |
| `install-mapillary-5.0-release-docs-v2.cjs` | Release draft, migration, inventory, comparison, changelog, Docs navigation and CI validator allowlist fix. |

## Verification and open items

- The latest theme/saved-area installer was tested after the Places/Time Travel installer. Applying it twice was safe. The localization catalog tests passed. The exact live Builder appearance and remaining translation coverage are open.
- There were 52 isolated Chromium A/B layout checks across four widths and 13 locales, including RTL. No overflow was observed there. The isolated checks do not establish that all other labels fit in a live host.
- For road and point-cloud budgets, the targeted coverage, point-cloud acquisition, geometry, result, export and budget suites passed in the session. The point-cloud test uses `pako` from the Experience Builder dependencies. The normal browser path and real service performance still need live checks.
- Local Atlanta baseline before the response-budget change was about **7 seconds first run** and **2.5 seconds on repeat** for **5,869 road segments**, using browser Overture at the same extent. This was localhost, not an anonymous published-app benchmark. Repeat the same map extent and filters before making speed claims. See `docs/development/exb-1.21-validation.md` for the baseline protocol.
- For the public demo, the agreed direction was public **Analyze Coverage** with browser Overture, and **routing under Advanced** only when the provider is suitable for the expected traffic. Changing the route-engine default was discussed and not part of the Overture default installer.
- After translation work, the audit's next validation task is a signed-out, published Experience Builder run of browser Overture with the road URL blank, followed by live point-cloud and route-provider checks. The original audit also identified host history preservation and dependency/credential review as follow-up work. Obtain approval before larger behavior changes.
- Docs CI previously rejected published release pages because `tools/check_docs_site.py` still listed them as unpublished. The v2 docs installer updates that checker. The generated site check passed on a temporary checkout. The release is still documented as unreleased.
- Avoid sharing any access tokens, API keys, workspace secrets, or unredacted DevTools/HAR artifacts. This file intentionally contains no credentials.

## Useful local checks

From the widget root, with TypeScript and the widget dependencies resolvable from the Experience Builder client:

```cmd
node --test tests/localizationCatalog.test.cjs
node --test tests/coverageAnalysisReliability.test.cjs tests/pointCloudResponseBudget.test.cjs
node tools/check-docs.cjs
```

The coverage suite intentionally simulates some road-service failures. A capacity message in the console is expected in those cases. Look at the final pass/fail totals. Check a freshly built or refreshed published experience separately for real errors.
