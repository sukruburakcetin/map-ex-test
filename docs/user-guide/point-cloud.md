# Point Cloud

A point cloud is a set of 3D locations estimated from overlapping photos. A single reconstruction can span several photos. A sign that looks clear in a photo may have only a few reconstructed points.

## Start with one photo

1. In an app with a **3D scene**, open a street photo. Choose **Point Cloud** in the image toolbar. Availability depends on the app and the imagery.
2. Wait for the cloud to load. **Current photo** starts with the reconstruction linked to this photo. The number underneath counts points inside the current area.
3. Find a recognizable feature, such as a sign or a building corner. Compare the dots in the photo with the shape in the scene. Rotate the scene to check the height.
4. Choose the **ⓘ** beside **Coverage** for short explanations. Use the back arrow to return to Point Cloud.

## Choose how much to load

![Illustrated intersection with the initial points around one camera, added points along the street, and points on a crossing street.](../../website/assets/quick-start/cloud-coverage.svg)

Open **Point Cloud → Coverage**. Each option changes which sources the widget tries to load. The illustration shows possible coverage. Real results depend on which photos share a reconstruction and which points fall inside your area.

| Choose | When to use it |
| --- | --- |
| **Current photo** | Start here, or return to the original reconstruction after exploring. |
| **Street sequence** | Look for more detail ahead or behind you along the same photo sequence. |
| **Surrounding area** | Look for other viewpoints around a junction or a gap along the route. This can require more downloads. |

**Full** removes a display limit using only loaded points. **Load surrounding area** in Visible Area requests additional sources while keeping your limits. This may download more data.

**Coverage → Max coverage** requests the surrounding area and switches to All. **Restore coverage** returns to the previous source scope, area mode, radius, guides and street limits for this photo. Restoring another scope can require a reload. Height filters still apply. The point change in the notification compares counts inside the area before height filtering.

Check **Technical details** for the load summary. The source count and the point count answer different questions. For example, **1/30 sources loaded** means one source loaded from a catalog of 30. It does not mean the scene is 1/30 complete.

## Focus on what the photo shows

![A top-down camera view with points outside the frame faded, alongside a photo showing the retained points on the road and sign.](../../website/assets/quick-start/cloud-focus.svg)

1. Frame the area of interest in the photo. Zoom in to narrow the frame.
2. Choose **Point Cloud → Focus → Focus Photo View**. This uses the points already loaded. You can do it with the selected capture alone.
3. Wait for the scene to finish updating. The photo overlay may update first. The filter keeps points that project inside the frame, including points hidden behind other objects.
4. After changing the photo view, choose **Refocus Photo View** to take a new snapshot. Choose **Clear Scene Focus** to restore the available points in both views.

With a resident GPU cloud, photo focus uses a snapshot of the committed area. Adaptive sampling pauses during focus. Frame Cloud fits the focused points. Committing an area change or switching to FeatureLayer clears the snapshot. Choosing a source replaces photo focus with source isolation.

For one object rather than the entire frame, [draw a lasso and refine the depth range](analysis-tools.md#inspect-an-object-in-point-cloud).

## Compare the cloud with the photo

Open **Point Cloud → Display**. Choose **Photo**, **3D**, or **Both** to show points in the views you need. The controls affect the display only. Hiding the cloud in one view does not remove points from exports.

- **Point size** scales the dots in both views. Try 2× for sparse points. Lower **Opacity** to see details underneath.
- **Frame cloud** moves the scene camera to the cloud extent. Choose **3D** or **Both** first. With a resident GPU cloud, framing uses the committed area, isolated source, height range and Ground Mode at full detail. It keeps the GPU session active. An empty result leaves the camera in place.
- **Hide for 3 s** temporarily hides the overlay and scene cloud. Choose **Show now** to end the comparison early.
- **Reset display** restores RGB, 1× size, full opacity and both views, and turns Adaptive off. It keeps your area and focus.

| Color mode | What the colors mean |
| --- | --- |
| True RGB | Colors recorded in the reconstruction. Scene colors are grouped into similar shades. |
| Height | Estimated height relative to the cloud floor. Press **C** to switch between height and RGB when shortcuts are enabled. |
| Distance | Horizontal distance from the capture location. Mint starts at 0 m, blue at 20 m, amber at 50 m and pink at 100 m or farther. |
| Source | Expand the legend to distinguish the selected capture (green), same sequence (blue), connected component (orange) and nearby sources (purple). Multiple reconstructions can share a color. |
| Monochrome | A uniform light color helps reveal the shape against a dark background. |

## Adjust the area and performance

**Visible Area** controls which loaded points appear in the photo and scene. Switching modes does not download data.

- **Radius** starts at 50 m. Adjust it from 10 to 200 m. The circle measures horizontal distance from the camera, including points on the boundary.
- **Street** follows the street bearing. The default 40 m along and 20 m across extend in both directions, giving an 80 m × 40 m rectangle. **Full** opens just that axis. Switching modes retains the street limits.
- **All** removes both area limits. The resulting shape depends on the sources already loaded. Height and other display filters still apply.

In **Auto · GPU**, the 3D scene keeps all loaded points in graphics memory. Drag a slider to preview the area in 3D, then release to update the photo and count. The scene preview works with guides off. Picking pauses during the preview. Changing the source, calibration or street orientation may require new buffers.

**Distance guides** show circles in Radius and the limited edges in Street. All hides the guides. The guides describe the filter, not where data exists. Use **Load surrounding area** to request more sources.

**Display → Adaptive** temporarily reduces the number of points drawn while the 3D scene moves. It restores full detail after movement stops. It leaves fewer than 5,000 points at full detail and pauses during focus or analysis. For example, with 6,509 points in the area, the target while rotating is about half. Rotating the photo alone does not trigger scene sampling.

With GPU rendering, the full cloud stays in memory. Above 40,000 points, slow, normal and fast navigation draw approximately 50%, 25% and 12.5% respectively. Clouds of 15,001–40,000 points stop at 25%. Full detail returns in stages over roughly a quarter second when the scene settles. Changing Adaptive leaves the photo and exported points unchanged.

## Compare scene performance

With a visible 3D cloud, open **Display → Performance**. Wait for the cloud to finish drawing, then start the 12-second test. Orbit the scene for eight seconds and stop for the remaining four. Keep the tab visible and the settings unchanged. Close Performance to cancel. Select the report to copy it. The test sends no data and does not move the camera.

For a comparison, repeat the same route three times with Adaptive off, then on. Keep the same photo, crop, filters, zoom and point size. Leave Focus and analysis tools off. Compare **3D** with **Both** to check the additional photo workload. Use a separate scene for testing if preserving the exact camera viewpoint is essential.

- P50 is the typical browser frame interval during movement. P95 is the interval at or below which 95% of those frames fell. Smaller is smoother. These include other browser work and do not measure GPU draw time directly.
- **points** counts scene features prepared before display filters. **geometryMs** and **editQueueMs** describe the latest cloud rebuild, not the orbit. The latter includes queue wait, renderer setup and edits through settlement. Neither measures downloads or first visible frame.
- **samplingObserved** indicates a reduced GPU draw or a FeatureLayer sampling expression. **gpuMinPoints** is the smallest GPU draw count observed by the benchmark. **gpuFinalPoints** should match **points** after stopping. These are submitted counts before clipping or occlusion. **over50ms** counts long movement intervals. **recoveryMs** is the longest observed wait after stopping until the view reports idle and sampling clears. A null value means the last stop was not observed through recovery. **recoveryPending** gives the last observed reason.
- **scene** counts motion starts, filter changes and frames where the layer was hidden or its ArcGIS layer view was hidden, suspended or updating across the entire test. **featureLimitObserved** flags a reported feature limit. Null means unavailable. These samples can miss changes between frames and cannot confirm which points reached the screen.

## Filter by height

Open **Point Cloud → Visible Area → Height range**. Enter either or both limits in metres and choose **Apply**. For example, enter 2 and 5 to show points from 2 through 5 m above the estimated baseline. Negative values are allowed. Blank limits are open. Both endpoints are included at the scene’s centimetre precision. On a compatible GPU scene, applying or clearing the range changes visibility and picking without rebuilding the 3D buffers. The photo overlay updates separately. Area counts and submitted vertex counts are measured before height filtering.

Ground Mode stays on the GPU in compatible scenes. It hides scene points at or above the configured cutoff using the same centimetre precision as FeatureLayer. Turning it off preserves any height range. The photo uses the original unrounded height for Ground Mode, so points within half a centimetre of the cutoff can differ.

This display filter combines with Ground Mode, the current area and focus. Clear it with **Clear** or **Reset display**. It leaves the original cloud and exports unchanged. Existing selections remain snapshots. Refocus to select from the new range.

## Lasso statistics

Draw a lasso in **Tools** and open **Statistics** for the count and minimum, average and maximum estimated heights in metres. Adjusting the depth range updates the summary. It uses selected photo points with valid heights, including points without a matching scene feature. Each point contributes equally to the average.

## Inspect a point

With **Auto · GPU** and **Both** selected, pause over a dot in either view. An amber ring highlights the corresponding point where it is visible. Click or tap a 3D dot to pin it in cyan. The **Point details** card stays open while you explore. Select another dot to update it, or dismiss it with the close button, Escape or an empty scene click. On small screens expand the card to see source, altitude and coordinates.

Select the coordinates to copy the calibrated map position. **Show on map** centers the scene on the point. **Isolate source** appears for multiple reconstructions and filters the 3D scene on the GPU when available. **All sources** clears isolation. Adaptive sampling pauses during isolation. Scene height and pitch previews switch to FeatureLayer and retain the selected source. Hovering elsewhere keeps the pin. Wait for movement to stop before picking. Points behind opaque scene surfaces are excluded when the renderer supplies a compatible depth buffer.

For the ArcGIS popup with altitude and copyable coordinates, choose **FeatureLayer** and click a scene point with other tools off. In the photo, turn on **Point Cloud → Tools → Inspect**, then tap a dot. The photo returns to navigation after one tap. Press Escape or the tool button again to cancel.

The photo toast shows the source number from **Inspect sources**, estimated height relative to the cloud baseline and horizontal distance from the capture. Height is approximate. In crowded areas the photo picks the closest dot on screen, preferring the nearer point on ties. The photo correction affects where you tap and leaves these measurements unchanged.

## Check alignment

Open **Inspect sources** and select the source marked **Selected**. Use **Photo alignment** to check whether **Auto** is active. When the camera and reconstruction provide enough evidence, the widget uses the selected capture to correct the photo camera height for all sources. A manual preview still isolates one capture. **Restore photo overlay** lets you compare the original. This correction does not move the 3D scene or rewrite source coordinates.

Under **Photo alignment**, hide or show a source in the photo. Hidden sources stay out of new photo focus and lasso selections until restored or the cloud is replaced. The scene and exports retain the data. A warning appears when a source’s fifth percentile altitude differs from the selected capture by at least 3 m with at least 20 samples each. Slopes or elevated structures can also cause this difference.

**Display → Height Classification** shows estimated height in metres relative to the cloud baseline. Cyan means approximately zero, with no terrain verification. Photo alignment changes the projection only, so the same point keeps its height color.

The photo camera check uses at most 2,048 points from the selected reconstruction within 40 m forward and backward and 20 m on either side. It uses the same neighbourhood even at **Full**. Open **Photo alignment → Technical details** to check the sample count, uncorrected camera clearance, plane support and pitch difference. A missing correction can mean the camera already clears the surface or the evidence was insufficient. Full can still reveal distant points, reconstruction errors or objects hidden by nearer surfaces.

If the local points yield no plane, **Camera estimate** can correct the photo vertically using a stable, nearly level camera path and corroborating heights from at least three connected sources. Technical details show agreeing sources over eligible sources. The separate check samples up to 2,048 retained points and can also check a sparse selected capture. A conflicting plane prevents this fallback. The estimate is approximate and can be switched off with **Restore photo overlay**. It does not change scene coordinates, terrain, pitch or exports.

Use **Scene alignment** for separate height or pitch previews when available. **All sources** leaves source isolation. Some sources have too few points to estimate a reliable tilt.

!!! warning "Check before measuring"
    Alignment previews are approximate. Do not measure in a preview. An apparent match from one viewpoint does not establish geographic accuracy.

## When the view looks unchanged

- **Along street gives the same count.** Nearby photos can share the original reconstruction. If the count stays at 6,509 before and after loading, there was no net gain inside this area. Try **Surrounding area** for another viewpoint.
- **Focus keeps every point.** All points may already fit the frame. Zoom in on the photo and refocus.
- **The photo is still preparing.** Allow the first redraw to finish. If the message persists, check that the photo and cloud belong to the same capture and retry Focus in the 3D scene.
- **The object is still missing.** Clear focus, check **Ground Mode** under **Cloud Settings & Export**, and check the area limits. Missing surfaces may never have been reconstructed.

## Automatic 3D rendering (experimental)

**Display → Performance** starts in **Auto**. The selector shows the chosen renderer. **Auto · GPU** sends the first cloud directly to the GPU, including the existing corrected coordinates and flat-ground offset. Closing Performance or finishing a test leaves the renderer active.

GPU rendering supports true RGB, elevation, distance, source and monochrome at all available opacity settings. Switching colors or opacity reuses the 3D point buffers. Partial opacity adds a depth pass. The photo overlay keeps one alternate buffer when switching between RGB and Elevation. Once both are loaded, repeat switches reuse them until a crop, visibility filter, focus, calibration refresh or another palette invalidates the cached colors. It uploads four bytes per point for whole RGBA channels from 0 to 255. If any channel requires more precision, the entire color buffer uses 16 bytes per point for that update.

Use a flat 3D scene without terrain elevation layers. Elevation coloring works on flat ground. Auto checks compatibility on each cloud build and can resume GPU rendering after you clear filters or exit analysis tools. Unsupported settings, selection focus, photo focus or framing without a resident cloud and analysis tools use FeatureLayer. Switching back to FeatureLayer can take several seconds for dense clouds.

Select **FeatureLayer** to keep native ArcGIS popups available across loads. Choose **Auto** to resume automatic selection or **GPU · β** to try the GPU directly. If GPU startup fails, the widget selects FeatureLayer for the rest of the session unless you explicitly retry.

To compare, orbit the same scene for eight seconds and stop for four. Run once per renderer, then check **Test without 3D points** and repeat. This temporarily hides only the 3D points. The photo overlay and other scene content stay unchanged. The points return when the test finishes or is cancelled.

- **bulkEditsSkipped** is true when the current build bypassed the FeatureLayer edit queue. In this case **editQueueMs** is null. Switching an already loaded FeatureLayer to GPU retains its previous load timing. **automatic** indicates whether Auto was selected.
- **resident** means the 3D renderer holds the full loaded cloud. In this mode **points** counts loaded points and **areaPoints** counts those inside **areaMode** before other filters. Dragging uses GPU clipping. After release, crops containing at most half the cloud use a compact list of visible point indices. Larger crops keep the original draw path. The first upload can therefore take longer than loading a small subset. The initial projection and staging time is included in **gpuPreparationMs**.
- **gpuBuffers** reports counters for the current GPU session. A resident cloud normally has four uploads. Switching area modes should increase **clipChanges** without increasing **uploads**. Slider previews increment **previews**. **indexUploads** counts separate index transfers for small crops. **submittedPoints** counts vertices per point pass on the latest frame. With Adaptive off, a committed small crop should submit **areaPoints** vertices. Set the area before starting each motion test.
- **gpuDraws** counts draws during the test. **gpuPreparationMs** covers module loading, coordinate conversion, buffer setup and the wait for the first GPU draw. Layer diagnostics are omitted during GPU rendering.
- Check road markings, poles and building edges for shifts and flicker. This experimental mode uses the same corrected scene positions and ground offset as the flat FeatureLayer scene.
