# Find imagery by location · Development handoff

## Goal

Help someone go from a place they care about to a useful Mapillary image. Extend the existing **Find imagery** action so users can compare a few nearby choices by capture date, distance, and photo type, then open one in the existing viewer.

## Starting point

- Project is Mapillary Explorer 5.0 for ArcGIS Experience Builder Developer Edition 1.22. The previous workspace was based on commit `8aae568` with later local 1.22 documentation and shared-link fixes. Start from the latest actual widget source, and check local changes before editing. The commit alone may be missing those fixes.
- The experimental Captures feed was fully undone. The Windows checkout reported **The contributor Captures feed is already undone**, and the shared workspace’s six affected files matched the pre-Captures baseline. Keep the earlier 2D/3D shared-link work when moving accounts.
- Use the existing Developer Edition host, widget configuration, and dependency pins. For setup, start with `docs/installation.md`. Esri recommends Node.js 26 and pnpm 11 for 1.22. Node.js 22.20.0 worked in the maintainer’s Windows setup.

## First implementation

- [ ] Trace the existing **Find imagery** branches in 2D and 3D. Decide how the current view center, an explicit map click, or a host search result supplies a geographic search location.
- [ ] Start with **Find imagery** using the current map center or an explicitly requested location. Keep ordinary map-image clicks opening imagery immediately. Review the Experience Builder Search widget’s supported result or message integration before wiring address search. Let users search an address in the host map and then choose **Find imagery** as the initial workflow if direct integration is unavailable.
- [ ] Reuse the existing nearby imagery discovery and selection paths where they can work from a location without an image already open. Keep the initial lookup bounded. Do not scan contributor history or prefetch entire sequences for preview cards.
- [ ] Show a short list in the existing nearby imagery surface if it can work in the empty-viewer state. Start with closest first. Offer a newer choice and a 360° choice when available. Show capture date, distance from the search location, and standard photo or 360° on each result. Deduplicate nearby frames from the same sequence where that helps show meaningful alternatives.
- [ ] Apply active coverage filters consistently when the required metadata is available. Keep results tied to the filters and search location used for the request. Give **Search a wider area** a larger bounded radius, and only clear filters when the user chooses **Clear filters**.
- [ ] Distinguish no nearby imagery, no matches with active filters, request failure, and an unsupported map view or location. Offer a relevant recovery action for each. On an oblique 3D view, validate that the search location is on the ground before querying.
- [ ] Cancel or ignore stale requests when the target, active map, or filters change, or the widget closes. Keep playback, map-click priority for tools, and shared-link restoration working through their existing entry points.
- [ ] Opening a result should display its photo first, then let the existing viewer load sequence frames on demand. Preserve the results so the user can try a second image.

## Code to inspect

| Area | Start here |
| --- | --- |
| Find imagery label and action | `src/runtime/widget.tsx` → `getCoverageBarPresentation`, `handleTurboWarningAction`, `findCoverageZoomCenter` |
| Nearby discovery and display | `src/features/imagery/nearbyDiscovery.ts`, `src/features/imagery/ImageTray.tsx`, `src/components/NearbyCarousel.tsx`, and `refreshNearbyAfterPause` in the runtime |
| Existing image opening | `selectNearbyImage`, `src/features/imagery/NearbyImageSelection.ts`, and `src/features/imagery/sequenceOpening.ts` |
| Map clicks and view ownership | `src/features/navigation/mapClickDispatch.ts`, `onActiveViewChange`, and `JimuMapViewComponent` in the runtime |
| API and active filters | `src/utils/constants.ts`, `src/utils/turboCoverageUtils.ts`, and `getTurboFilters` in the runtime |

## Acceptance checklist

- [ ] From an empty viewer, use **Find imagery** in 2D and open a clearly labeled nearby result. Try another result from the same search.
- [ ] Repeat after a host address search, with active date and panorama filters, and in a tilted 3D scene.
- [ ] Verify empty results, filter-restricted results, wider search, and retry after a failed request.
- [ ] Switch 2D/3D during a lookup, search two locations quickly, and close the widget mid-request. Check that only the current search can update the panel.
- [ ] Check keyboard operation and a narrow Widget Controller panel. Confirm the results fit around the viewer controls.
- [ ] Run the relevant nearby discovery, map click, and coverage guide checks in `tests/`. Verify the final interaction live in Developer Edition 1.22. If sharing a trial installer, include and test an undo path that preserves local edits and prior shared-link fixes.

The first milestone is one reliable location-to-image flow. Address-result automation can follow once the manual flow works in the reference host.
