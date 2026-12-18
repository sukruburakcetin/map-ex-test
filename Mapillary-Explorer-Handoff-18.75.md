# Mapillary Explorer development handoff · 18.75 → 18.76

## Start here

Continue from **18.75, tested in the user's Windows ArcGIS Experience Builder Developer Edition 1.22 app**. The next proposed phase is **18.76, a diagnostic experiment**. No 18.76 code or results exist yet. The user requested this handoff before proceeding.

The goal is fast, reliable hover previews and immediate click-to-image at regional zooms 6 through 9 inclusive, especially dense 3D coverage. Preserve the high-zoom experience the user already likes. The working target is a median below 2 seconds for immediate clicks, with fewer timeouts. Count failed searches separately so a fast median cannot hide missed clicks.

**The main finding** is that green coverage can be fully visible while detailed zoom-14 image tiles are still missing. Warm representative picking takes about 2 ms. The long wait usually precedes the first usable detailed image. Do not spend the next phase optimizing the final nearest-frame comparison.

## Recover the right source

- Repository is https://github.com/sukruburakcetin/map-ex-test.git
- Verified local base is detached commit `7ead5b94d581233b1111f5b0122b4a0cdeb7c3bb`, titled “updating current activities v38”. Treat this as the through-18.68 baseline. Remote HEAD may have advanced.
- Prior cloud checkout is `/workspace/map-ex-sync-7ead5b9`. The 18.69–18.75 edits are **uncommitted** there. The older d213a3a checkout is stale. Check git status and feature markers before syncing. Preserve any local work.
- User's Windows widget root ends in `arcgis-experience-builder-1.22/client/your-extensions/widgets/mapillary-explorer`. The user applies offline Node .cjs installers there and runs real browser tests. Downloads and proxies have been unreliable across accounts.
- The companion ZIP includes this Markdown, a cumulative patch containing all 17 changed/new files including tests, seven incremental installers and a focused test runner. It does not include the full repo, credentials, ArcGIS runtime or raw browser logs.

If only the clean v38 base is available, use the cumulative patch in a separate checkout. From the repository root, with the patch copied there, run

```sh
git rev-parse HEAD
git status --short
git apply --check Mapillary-Explorer-18.69-18.75.patch
git apply Mapillary-Explorer-18.69-18.75.patch
git diff --check
```

The patch was applied to a clean export of that commit and all 17 results compared byte-for-byte with the working tree. On a newer checkout inspect changes first. Do not apply twice. If 18.75 is already present, continue in place. Look for mlyProgressivePick, mlyPreviewClick and mlyLocalFrames in widget.tsx, reportEarlyFrame in SequenceDiagnostics.ts and recoveryAt in nearbySequenceFrame.ts.

For runtime-only setup the incremental installers are an alternative to the patch. Use the order below, skipping already installed phases. Run `node NAME.cjs --check` then `node NAME.cjs` at the widget root. Keep backups. Undo in reverse order with `node NAME.cjs --undo`. If a source block is ambiguous, inspect the actual version and regenerate against it. Never force an unmatched replacement.

## Phase history

| Phase | Installer | What changed |
|---|---|---|
| 18.68 | Already in base | Optional Web Worker for larger 3D regional representative tiles. |
| 18.69 | hover-slot.cjs | Tested reserving hover request capacity. No compelling evidence of contention there. Leave mlyHoverSlot off. |
| 18.70 | tile-network.cjs | Queue, headers, completion, bytes and cancellation diagnostics. Restricted browser resource timings limit attribution. |
| 18.71 | coverage-density.cjs | Compared first 8 px and 2 px hits with the nearest projected line. No change to selection. |
| 18.72 | progressive-pick.cjs | Opt-in single-pass hover. Accept within 2 px initially, then within 4 px after 32 eligible features, else retain the normal nearest result within 8 px. Approximate results carry turbo_preview_only. Audit mode uses mlyProgressivePick=audit and continues the full search. |
| 18.73 | preview-click.cjs | Opt-in reuse of a valid displayed thumbnail, resolved cached/adaptive frame, or pending lookup, in that order. Checks view, extent, filters, pointer, sequence and revision. Falls back to standard click selection. A displayed frame can differ from the geographically nearest one. |
| 18.74 | early-frame-audit.cjs | Measures first eligible, within 400 m and within 100 m against the completed search. Joined waits start at accepted click. Diagnostic only. |
| 18.75 | local-frames.cjs | Opt-in lookup of same-sequence, filter-matching capture metadata with actual coordinates, even without artwork. Checks warm image tiles before cold downloads. May accept within min(400 m, normal radius). Adds one 1.5 s recovery window for an outstanding center request on a qualifying click. No new download solely for recovery. |

The 400 m limit applies to the new shortcut. Pre-existing adaptive preview logic uses different thresholds. A cache hit can bypass a closer uncached image. The existing 300 ms handoff for abandoned requests was left unchanged. Do not assume these experiments are on by default.

## Reproduce the user's test

Append to an existing query string, or replace the first ampersand with a question mark.

```text
&mlyPerf=1&mlySequenceFirst=1&mlyScene=normal&mlyTileWorker=1&mlyNetwork=1&mlyDensity=1&mlyProgressivePick=1&mlyPreviewClick=1&mlyLocalFrames=1
```

Reload after changing flags. Keep hover-slot, geo and split-hover experiments off. Use Esri Topographic Web Scene 3D. The app may initially record unknown and 2D views. Check the actual sample mode and zoom. Test A is dense Ohio near Columbus, Test B sparse West Virginia. Hold the same extent and zoom near 7.84–7.87 within each run. Isolate areas, record cache state and avoid mixing first visits with revisits. The user often clicks **immediately before a thumbnail appears**. Test that separately from waiting for visible artwork.

After the view settles, run `mlyPerfReset()`. This resets metrics and does not establish a cold cache. Perform 15–20 clicks, letting each finish or time out. Record visible warnings. Then export in DevTools.

```js
copy(JSON.stringify(mlyPerf(), null, 2))
```

Exports are usually arrays with one widget. Inspect density.picks, earlyFrames, pickCounts, tileNetwork.requests, tileReuse, slowClicks, timings, openings, sdkErrors and graph. Density retains 256 recent records. Compare warm successful hover picks using hover true, cache warm and bestPx present, including zero. Avoid including misses or click scans. earlyFrames rows are searches, not all user clicks. Cached or directly displayed images can bypass searches. slowClicks is thresholded. click-image includes selection, SDK confirmation and paint opportunity. Excluded timeouts before viewer opening are important. Never add independent medians or treat overlapping waits as sequential.

## Observed evidence

| Run | Findings |
|---|---|
| 18.71 mixed | First report with density off was unusable for this question. An earlier mixed-area report must not be treated as isolated Ohio. |
| 18.71 isolated A / B | At 3D zoom 7.87, warm successful hover median 5.1 / 1.2 ms, P95 152.5 / 7.7 ms, maximum 288.3 / 11.7 ms. 31 / 107 samples. One dense cached click evaluated 12,906 overlapping candidates and took 1,452.5 ms. |
| 18.72 A | 244 successful warm hover picks. Median 1.8 ms, P95 6.1 ms, max 8.2 ms. Stage counts 196 / 45 / 3. Nine openings succeeded. Median click 4,105 ms and worst 13,171 ms. No isolated 18.72 B or full spatial audit is established. |
| 18.73 | Eight pending joins, one cached frame and no displayed-frame hits. User confirmed immediate clicks. Seven completed openings, one superseded. Median click 3,905 ms. Joined requests still waited for tiles. |
| 18.74 | 11 recorded click-related searches. Six hits, five timeouts with zero usable sources. Across hits, median potential first-candidate saving about 1.9 ms. Median click-image 1,316 ms from only five completions. |
| 18.75 | 3D zoom 7.84. 14 hits out of 16 recorded click-related searches, two timeouts. Five hits in extra recovery time of 25–1,039 ms. Both misses still lacked usable tiles at roughly 5.5 s. 15/15 viewer openings completed, no SDK errors. Median click-image 3,966 ms, max 6,620 ms, viewer-open median 1,509 ms. Successful warm hover pick median 2.1 ms, max 11.8 ms. Hover-to-thumbnail median 4,524 ms over 11 samples. |

18.75 recorded three local tile hits across all searches (two hovers and one direct), zero new metadata shortcut hits, and three adaptive-frame events. Of 59 image requests, 27 completed and 32 were aborted. Median completed image request queue was 0.1 ms, time to headers 2,235 ms, transfer after headers 12.1 ms. Handoff counters showed 16 held, two rescued and 14 expired. Cancellations include legitimate pointer changes. Neither the exact network cause nor the benefit of keeping downloads alive longer is established. There was no evidence that the latest timeouts were Graph rate limits. Earlier sessions did encounter real 429s, so maintain request budgets.

The samples differ across runs. These are observational comparisons. The user prioritizes performance but wants efficient requests and a predictable image on click. Low zoom approximation is acceptable within bounds. Never infer a camera's location from a line vertex alone.

## Code map

- `src/runtime/widget.tsx` contains pickTurboRepresentative, prepareCoverageFrameHover, updateTurboHover, prepareMapClick, nearestCoverageImage, ensureCoverageFrameLookup and getTurboTileBuffer. Trace the distinction between a tile line's image_id, the visible card ID and the final selected frame. nearestCoverageImage can return from a route cache before earlyFrames instrumentation.
- `src/features/coverage/RepresentativePickCache.ts` indexes regional features. `CoverageFrameLookup.ts` handles independent cancellation, pending handoff, promotion and successful frame hints. `nearbySequenceFrame.ts` handles local-first selection, zoom-14 tiles, candidate validation, deadlines and recovery.
- `src/features/coverage/SharedTileRequests.ts` manages shared requests and up to four idle handoffs for 300 ms. `coverageTileTransport.ts` contains network instrumentation.
- `src/features/navigation/mapClickDispatch.ts` arbitrates competing map tools and preview reuse. Preserve notes, places, point clouds, detections and route ownership.
- `src/features/imagery/SequenceDiagnostics.ts` exports mlyPerf traces. `sequenceOpening.ts` handles SDK navigation. `hoverCard.ts` identifies attached thumbnails.
- Focused tests include `tests/coverageDensity.test.cjs`, `tests/previewClick.test.cjs`, `tests/earlyFrameAudit.test.cjs` and existing dispatch, cache, queue and transport suites. Prior run passed 18 focused files. The full Experience Builder app was tested by the user, not built here. Do not claim full-suite validation.

## Next phase 18.76 · proposed diagnostic experiment

1. Inspect current code and existing geo-preview/representative diagnostics before adding flags. Confirm which coordinate fields are already available and how the regional image_id is associated with a sequence. No 18.76 flag exists yet.
2. At zoom 6 through 9, measure the distance from the pointer ground point and selected coverage point to the **actual representative capture**. Prefer existing verified metadata, tile records and prior observations. Preserve same-sequence checks, active filters, availability, credential scope, cancellation and view revision. Classify missing data separately from unsuitable data.
3. Start with passive measurement. If missing coordinates prevent a useful comparison, add a separately opt-in, deduplicated, strictly capped metadata probe. Prefer stable accepted clicks over pointer moves. Honor cooldown and avoid competing with viewer requests. Count probe cost. No automatic new requests per hover. Do not change user-visible selection in this diagnostic phase.
4. Report eligible proportions, missing coordinates, distance bands, agreement with the resolved image, projected wait saved after evidence becomes available and potentially avoidable cold tile requests. Include timeouts and failed lookups. Separate observations available at click time from evidence learned later. Avoid exporting raw coordinates, tokens, signed URLs or IDs.
5. Investigate whether expired handoffs are actually requested again soon. Measure time to same-tile demand before proposing a longer bounded retention experiment. Avoid changing both retention and representative behavior in one A/B run.
6. Keep 18.72 progressive picking and 18.75 recovery available. Do not blindly open the regional representative. Only propose a live shortcut after measuring geographic suitability, cost and user-visible consistency. Validate in dense and sparse 3D, then 2D and high-zoom regression tests.

## Delivery workflow

Supply the next reversible offline Node installer against the exact 18.75 runtime, with preflight, backups, idempotence, LF/CRLF handling and safe undo. Test on a disposable source copy. Include the full URL flags, expected new diagnostics and short instructions. The user typically sends pasted JSON after each test. Explain measured results before selecting the next optimization.

The ZIP's focused runner uses Bash and Node's built-in test runner. Set NODE_PATH to a directory containing TypeScript 5.9.3 and jsdom 26 if the project lacks them. Run from the widget root. Temporary cloud paths may disappear. The cumulative patch is the portable development baseline.
