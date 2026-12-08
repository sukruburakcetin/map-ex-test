# Mapillary NeRF catalog milestone

Date: 8 December 2026. Reference host: ArcGIS Experience Builder Developer Edition 1.22. Workspace base commit: `8aae568` plus the applied widget updates. Continue from the current widget source or the local checkout with the trial updates applied.

## Current state

- The maintainer confirmed that the Supreme Court 360° video plays inside Experience Builder. The trial now exposes a single **Enable NeRF data** switch and a **?** link to Mapillary’s help article. Markers are supported in both 2D maps and 3D scenes. A site with saved media opens the compact 360° dialog with fullscreen and nearby photos. Selecting a photo opens it in the existing image viewer. The latest view-switch update passed mocked checks; live validation for both map types is still pending. [What is a NeRF?](https://help.mapillary.com/hc/en-us/articles/17262288782108-What-is-a-NeRF)
- The latest nearby implementation ranks candidates by distance and shows one per sequence. A temporary CartographDots preference was removed. The exact Mapillary NeRF dialog photos can be supplied as ordered image IDs for the upcoming catalog implementation.
- `mapillary-nerf-sites-lookup.csv` is the working catalog. It contains 20 slots, with one populated row, one draft row, and 18 empty rows. The runtime still resolves one site. Existing saved site and media settings are honored. A new enabled configuration falls back to the Supreme Court marker and external Mapillary link. The CSV is for collection and handoff until the bundled catalog is implemented.

| Site | Catalog status | Nearby image IDs in display order |
| --- | --- | --- |
| US Supreme Court, Washington, DC | NeRF link, marker coordinates, video and thumbnail URLs saved. | `269535228311517`, `484531439468002`, `407402547535866` |
| Lumen Field, Seattle, WA | Video and thumbnail saved. Marker is provisional at `47.596597684389, -122.33316203868`, taken from the common photo-link map center. Original NeRF share URL still needed. | `761237698475636`, `2263479150489702`, `1431676544005688` |

## How to collect a site

1. Send the Mapillary app link with its `nerf=` parameter and the site name. Supply the actual marker coordinates when known. Treat the map center in a photo or NeRF link as provisional until checked.
2. Paste the NeRF dialog HTML or the video `src` and thumbnail `poster`. Match the filenames to the site before saving them. Keep the complete URLs, including query parameters.
3. Click each related thumbnail in Mapillary and send the resulting `pKey` or full image link in display order. Store image IDs as text. In Excel, import the three `nearby_pkey` columns as Text to preserve long IDs.
4. Add each site to its own row. The stable lookup key should be the Mapillary NeRF slug from the share URL. Record expiry timestamps when available. The current CDN links are signed trial URLs that may need refreshing or replacing with stable, permitted media URLs for publishing.

## Next implementation milestone

- [ ] Complete the Lumen Field row and collect the remaining sites. Validate unique NeRF slugs, finite coordinates, HTTPS media URLs, and image IDs before importing.
- [ ] Convert the reviewed rows into a bundled, versioned site list. Keep the lookup editable for future Mapillary additions. Skip incomplete rows in runtime.
- [x] Replace the example button and manual Builder fields with **Enable NeRF data** and the Mapillary help link. Support one-site markers in both map types.
- [ ] Add all catalog sites to one GraphicsLayer in the active 2D or 3D view. Preserve layer cleanup when the widget closes or switches views.
- [ ] Resolve configured photo IDs through the Mapillary Graph API and display results in catalog order. Fill missing or unavailable slots from the existing distance-based search, avoiding duplicate image IDs.
- [ ] Check both collected sites in 1.22. Verify marker placement and hit testing at close zoom in both map types, playback and fullscreen, ordered photo cards, expired-media fallback, the help link, and 2D/3D switching. Test install and undo before distributing the catalog runtime change.

## Code entry points

- `src/setting/setting.tsx` and `src/config.ts` hold the Builder toggle and legacy saved config fields.
- `src/features/nerf/nerfSite.ts` validates the single site. `src/runtime/widget.tsx` owns the layer, marker, and player lifecycle.
- `src/features/nerf/nerfPlayer.ts` renders the 360° dialog. `src/features/nerf/nerfNearby.ts` supplies nearby imagery.
- The latest trial installers are `install-mapillary-nerf-compact-ui.cjs`, `install-mapillary-nerf-nearby-preference.cjs` for the translucent fullscreen control, and `install-mapillary-nerf-nearby-distance.cjs` to remove the contributor preference. The current trial also uses `install-mapillary-nerf-2d-3d-toggle.cjs` for the Builder switch, help link, and both map types.

The original milestone installer copies this handoff and CSV into the widget folder. The follow-up milestone installer updates this Markdown file and preserves the CSV. To continue collection, keep updating the same catalog and bring the latest copy to the next workspace.
