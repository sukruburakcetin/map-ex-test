# Phase 19.02 — Hover metadata and thumbnail audit

## Decision

Keep the current request limits, decoded image budget and thumbnail resolution. Measure how often a confirmed 2D target already has usable artwork before enabling any new reuse path. No widget runtime changes were made.

## Last Phase 19.01 session

The export contains 47 shown previews. These figures use 36 regional 2D previews. The 11 other previews were excluded. Only 20 regional previews can be joined to retained successful tile lookups. The following timings use preview events directly and do not require those joins.

| Interval | n | Median ms | P95 ms |
|---|---:|---:|---:|
| Hover to shown |36|1927.9|3560.1|
| Identity to shown |36|874.8|1278.1|
| Identity to shown with exact request mark |31|914.0|1278.1|
| Metadata queue |31|0.2|96.1|
| Request to headers |31|335.8|632.8|
| Headers to metadata ready |31|4.1|26.5|
| Request to metadata ready |31|354.3|650.4|
| Metadata ready to assigning image URL |31|0.6|0.9|
| Image assignment to shown callback |31|489.4|835.7|
| Identity to shown without request mark |5|0.7|1.0|

Medians are calculated separately. The five fast cases are consistent with reuse, but a missing request mark alone cannot identify the cache source. Thirteen of 31 image assignments took at least 500 ms to reach the shown callback. This interval combines browser fetch, image processing and callback scheduling. It does not measure physical screen paint. The earlier 817 ms figure used all 47 previews.

## Code paths checked

- src/runtime/widget.tsx, around lines 7221–7624. Hover resolves an image ID and checks complete metadata, partial nearby data and shared artwork. The metadata queue checks the cache again before Graph dispatch. The single Graph query requests the 256 and 1024 URL fields together. A URL field does not download its image. The smaller URL is preferred, then a previously known URL or the 1024 fallback if necessary. Keep bearing, panorama and availability fields for correctness.
- src/utils/turboCoverageUtils.ts, TurboMetadataCache. The widget stores 32 entries for five minutes by default. A valid Graph result without artwork gets a 30-second retry window. Partial data can trigger enrichment.
- src/features/imagery/nearbyDiscovery.ts and ImageTray.tsx. Fresh, token-scoped nearby metadata can supply a matching 256 URL for two minutes without starting a discovery request. The nearby tray prefers 512 when present. A 512 URL does not imply a browser cache hit for the 256 URL. Detection thumbnails can supply 256 artwork.
- src/features/imagery/hoverBearingMetadata.ts. HoverArtwork limits stored signed URLs to 128 and two minutes, with an earlier cutoff for recognized expiry. In widget.tsx the sharedArt reader requires progressive mode, currently restricted to regional 3D zoom 6–9. A confirmed 2D target cannot use this path. Nearby discovery is a separate path already available to 2D.
- src/features/imagery/hoverCard.ts. A 240 px shell uses an asynchronous image. Same-target enrichment can retain the current image and callbacks verify the current host and owner. A host-local cache uses exact image ID and URL, capped at 12 images and 524,288 pixels. The shown callback runs after DOM insertion, before guaranteed paint.
- src/features/imagery/sequenceOpening.ts and widget.tsx. Viewer navigation uses SDK getImage or moveTo. Hover data seeds image information. No evidence supports replacing SDK navigation with a thumbnail. The SDK's internal cache is outside these measurements.
- src/features/imagery/SequenceDiagnostics.ts. Repeat counters cover 128 recent metadata and thumbnail fingerprints together. There were 86 first metadata observations, zero detected repeats, five repeated thumbnail observations, zero URL changes and 17 history evictions. These counters do not prove actual HTTP transfers. The 19 requested sequence fallbacks and two request promotions cannot tell us how many provisional thumbnails users saw. All 128 retained interrupted samples had path other. This prevents a regional cancellation estimate.

## Next experiment

1. Add opt-in observation only. At exact 2D identity resolution, measure fresh same-ID artwork availability by source, token and expiry. Distinguish decoded hits from URL-only matches. Do not initiate network requests. Preserve the current URL and ID checks and avoid logging signed URLs, tokens or raw image IDs.
2. Retain a compact timing summary for each shown regional preview, including the winning tile when known. Track fallback shown, replaced, promoted and cancelled outcomes separately. Distinguish exact and provisional presentations so a useful early preview is counted.
3. If enough matches exist, trial decoded reuse first. Only start earlier image loading from a URL when the exact ID is confirmed and duplicate transfers can be measured. Keep authoritative metadata enrichment for the bearing and click. Never show an old target after pointer movement. Cold images without a known URL still require the Graph response.
4. Compare the same routes in fresh sessions, separating first visits and revisits, dense and sparse, 2D and 3D. Track median and P95 exact preview time, first useful preview, requests per shown preview, thumbnail errors and stale-image cases. Require no increase in requests or wrong-image presentations. Avoid scaling the cache or enabling prefetch without evidence.

## Reproduction

Save the JSON from mlyPerf() as report.json. Run node preview-audit.cjs report.json locally. The analyzer uses Node built-ins and reads the export without sending data.

The audit corrected a test-only injection error in tests/hoverBearingRuntime.test.cjs by naming the three imported helpers. The nine targeted suites passed 103 tests. No new ArcGIS browser run was performed.
