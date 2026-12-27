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
- **Frame cloud** moves the scene camera to the cloud extent. Choose **3D** or **Both** first. With a resident GPU cloud, framing uses the committed area, active focus, height range and Ground Mode at full detail. It keeps the GPU session active. An empty result leaves the camera in place.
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

With GPU rendering, the full cloud stays in memory. Above 40,000 points, slow, normal and fast navigation draw approximately 50%, 25% and 12.5% respectively. Clouds of 15,001–40,000 points stop at 25%. Adaptive also tracks the time between moving scene draws. Three consecutive intervals above 38 ms raise the minimum sampling stride one step. Ten consecutive intervals below 27 ms relax it one step. The same area limits apply. Pausing resets this adjustment. Full detail returns in stages over roughly a quarter second when the scene settles. Changing Adaptive leaves the photo and exported points unchanged.

## Compare scene performance

With a visible 3D cloud, open **Display → Performance**. Wait for the cloud to finish drawing, then start the 12-second test. Orbit the scene for eight seconds and stop for the remaining four. Keep the tab visible and the settings unchanged. Close Performance to cancel. Select the report to copy it. The test sends no data and does not move the camera.

For a comparison, repeat the same route three times with Adaptive off, then on. Keep the same photo, crop, filters, zoom and point size. Leave Focus and analysis tools off. Compare **3D** with **Both** to check the additional photo workload. Use a separate scene for testing if preserving the exact camera viewpoint is essential.

- P50 is the typical browser frame interval during movement. P95 is the interval at or below which 95% of those frames fell. Smaller is smoother. These include other browser work and do not measure GPU draw time directly.
- **points** counts scene features prepared before display filters. **geometryMs** and **editQueueMs** describe the latest cloud rebuild, not the orbit. The latter includes queue wait, renderer setup and edits through settlement. Neither measures downloads or first visible frame.
- **samplingObserved** indicates a reduced GPU draw or a FeatureLayer sampling expression. **gpuMinPoints** is the smallest GPU draw count observed by the benchmark. **gpuFinalPoints** should match **points** after stopping. These counts describe adaptive detail before viewport culling, clipping or occlusion. **over50ms** counts long movement intervals. **recoveryMs** is the longest observed wait after stopping until the view reports idle and sampling clears. A null value means the last stop was not observed through recovery. **recoveryPending** gives the last observed reason.
- **scene** counts motion starts, filter changes and frames where the layer was hidden or its ArcGIS layer view was hidden, suspended or updating across the entire test. **featureLimitObserved** flags a reported feature limit. Null means unavailable. These samples can miss changes between frames and cannot confirm which points reached the screen.

## Filter by height

Open **Point Cloud → Visible Area → Height range**. Enter either or both limits in metres and choose **Apply**. For example, enter 2 and 5 to show points from 2 through 5 m above the estimated baseline. Negative values are allowed. Blank limits are open. Both endpoints are included at the scene’s centimetre precision. On a compatible GPU scene, applying or clearing the range changes visibility and picking without rebuilding the 3D buffers. The photo overlay updates separately. Area counts and submitted vertex counts are measured before height filtering.

Ground Mode stays on the GPU in compatible scenes. It hides scene points at or above the configured cutoff using the same centimetre precision as FeatureLayer. Turning it off preserves any height range. The photo uses the original unrounded height for Ground Mode, so points within half a centimetre of the cutoff can differ.

This display filter combines with Ground Mode, the current area and focus. Clear it with **Clear** or **Reset display**. It leaves the original cloud and exports unchanged. Existing selections remain snapshots. Refocus to select from the new range.

## Combine lasso selections

### Temporarily hide unwanted points

With the GPU scene and photo renderer ready, clear any isolation, draw in either view and choose **Lasso → View → Hide selected**. Check the yellow points first. **All** can include points behind the object. Repeat to hide additional groups. **View → Restore all** brings all groups back together, even after leaving and reopening Lasso. The number above the arrows is the total hidden.

Check **Preview hidden** in **View** to see hidden points in pink in Photo and Scene. Yellow still marks selected points. Preview respects the active height and ground filters. Pink points remain excluded from picking and selection. Uncheck the box, leave View or change the hidden groups to end the preview. Preview alone preserves both histories.

To bring back part of a hidden group, choose **Photo** or **Scene** in **Select**, then open **View → Preview hidden → Restore area**. Draw around the pink points in that view. Releasing the pointer restores matching hidden points at the chosen depth. **All** includes points behind the object. Use **Esc** to cancel before releasing. A successful restore ends preview and clears the active lasso.

Use **↶** and **↷** at the top of Lasso for selections, hides and restores in chronological order. Undoing **Hide selected** brings back the points and their selection. Undo again to reverse the preceding selection. A new edit discards the redo branch. Older edits expire as the history fills. **Restore all** brings back every hidden point and clears this history.

The header arrows control lasso strokes separately. Changing hidden points clears the current lasso and its stroke history. Hidden points are excluded from rendering, picking and new lasso strokes in both views. Changing the crop, image, GPU session or isolation resets hiding. This temporary display filter leaves the original data and full-cloud exports unchanged.

Open **Performance** to check renderer health and the point count in the current crop. **Preparing GPU** lasts until the first successful draw. **Ready** confirms that draw. **GPU buffers resident** indicates that the full cloud is available for GPU cropping. **Recovering WebGL** means the graphics context is being restored.

If GPU rendering fails, **Fallback** shows the failure stage and any current blocker. In **Auto**, an eligible cloud gets one automatic retry two seconds after the replacement layer settles. **Retry GPU** lets you try immediately when eligible. Changing to **FeatureLayer** cancels a scheduled retry. Manual retry does not replenish the automatic retry allowance. If flat ground or a filter blocks the renderer, correct that condition first.

When using **Auto**, opening Lasso allows the GPU renderer to finish preparing the current cloud. If an earlier session switched to the layer renderer, select **Auto** again. GPU rendering requires a supported 3D view with flat ground. While Lasso is active, the point cloud layer popup is disabled. On the layer fallback, the widget requests a yellow highlight when the map has a free named highlight slot.

For photo lassos on crops of 50,000 points or more, the widget uses a local Web Worker for projection, polygon testing and depth capture when available. If the browser blocks workers or the worker fails, the same selection runs in small batches on the main thread. Starting a new stroke cancels the pending result. No cloud data is sent to a service.

In **Select**, switch between **Photo** and **Scene**. You can start in either view. Scene requires an active resident GPU cloud in a 3D scene. In scene-only display the widget chooses Scene automatically. Rotate the scene, wait for movement to stop, choose **Draw in 3D**, then drag one outline. Escape cancels. **All** (default) includes all depths. **Surface** requires a point centre inside the outline and a visible sample in the GPU depth pass before yellow highlights are painted. It works with all four operations. A sparse fence can still show background points through its gaps. Zoom, point size and camera angle affect which points are visible. If depth is unavailable, the selection stays unchanged. A stroke with no matching samples leaves the scene selection unchanged.

The first stroke uses **Replace**. Later strokes can replace the selection, add new points, subtract unwanted points or intersect the selection with an outline. Intersect drops offscreen samples when there is a hit. All operations share history, statistics and export across views. Scene strokes appear in History without photo outlines. Use **Photo** to continue on the image. No cloud data is deleted.

In a 3D scene, open **Spatial statistics** and check **Show footprint in 3D** to see the estimated horizontal footprint as a translucent ground polygon. The outline includes gaps between groups. It follows the combined selection and disappears when you close the panel. The control is unavailable for tiny or narrow footprints, photo-only display, comparison and temporary scene alignment previews.

Open **Spatial statistics** to calculate approximate east–west and north–south spans, elevation range (highest minus lowest), horizontal footprint and sample density. The footprint is the convex hull of the selected samples projected onto a local horizontal plane. It includes gaps between groups and can overestimate coverage. Density counts all valid samples, including stacked points, per square metre. A dash means the area is below 0.01 m² or the area divided by the longer span is below 1 cm. Closing the panel stops pending calculations.

### Zoom with Lasso active

Use the mouse wheel or trackpad over Photo or Scene to zoom in either direction. You can zoom after arming **Draw in 3D** or a brush. If you zoom during a drag, release the pointer and start the outline again when the view settles. The unfinished stroke is discarded. Completed selections stay yellow. After zoom, a dashed contour follows the visible samples affected by each completed photo stroke. Choose **Original only** to hide these approximations.

### Save or recover a local editing session

With the current GPU cloud and photo renderer ready, clear isolation and open **Lasso → Session**. **Save edits** stores one snapshot per image for this widget in the current browser. It saves selected and hidden point membership, including brush and noise cleanup. The browser stores a compact mask and a fingerprint of the ordered crop. It does not save the imagery or point coordinates.

Reopen the same reconstruction and crop, then choose **Restore edits**. If point positions or order differ, the widget leaves current edits untouched. Restore replaces the selection and undo history. Hidden points return as one undoable group. The saved selection is a fixed set without the original outlines or depth sliders. Camera settings, calibration and drawing preferences are outside the snapshot.

**Delete saved edits** removes the local snapshot only. Saving and restoring require browser storage and Web Crypto on a secure origin such as HTTPS or localhost. Clearing site data also removes the snapshot. Export a cleaned crop for a separate file.

### Export a cleaned crop

With a resident GPU cloud, open **Lasso → Export → Cleaned crop**. The first count is the number of points to save. **Hidden** shows the number excluded by Hide selected or the hide brush. A yellow selection is optional. Pink preview points stay excluded. Undoing a hide or restoring points adds them back to the next export. If all points are hidden, restore some before downloading.

This export includes the current crop minus explicit hide edits. Ground mode, height filters, isolation, photo source visibility, adaptive sampling and selection colours do not further reduce the file. Export before changing the crop or switching images because those actions reset hide edits. The separate full-cloud download still includes every original point.

Choose **LAS** for projected WGS 84 UTM coordinates, **PLY** for local east, north and up in metres relative to the first retained point, or **CSV** and **GeoJSON** for the geographic fields below. Files use the current calibration and original colours. The name starts with `mapillary_clean_crop_` and includes the image ID and retained point count.

### Export just the selection

Choose **Export selection** and then **CSV** or **GeoJSON** to download the combined photo selection, including points without a scene ID. Outline visibility has no effect. Export is unavailable during temporary scene alignment previews. Changing the selection or calibration cancels an unfinished download.

Coordinates use calibrated WGS 84 longitude and latitude. GeoJSON uses 2D points. Both files include nudged altitude and estimated height in metres, original RGB on a 0–255 scale, and the one-based source number and relation when available. Reconstructed heights are approximate.

Use **Undo** and **Redo** to move one stroke at a time. The number beside Redo includes pending visibility edits and selection strokes. Up to 32 visibility changes are retained, subject to the row budget. Each selection history holds up to ten earlier strokes. In **History**, choose **Restore** to return to an earlier selection. You can still redo later strokes until you complete a new stroke or clear the history. The outline menu defaults to **Both views**. Choose **Original only** to skip dashed contours, **Latest** to show only the newest stroke in both views, or **Hidden** to keep only the yellow selection highlights. These modes preserve individual checkbox choices and stay active after Clear until you switch modes or reload the widget. If the latest stroke is unchecked, Latest shows no outline. **Show all** appears when a stroke is unchecked and restores all listed strokes in both views.

Dashed contours approximate the points affected by a stroke in either view after the camera moves. Photo strokes appear in the 3D GPU scene, and Scene strokes appear in Photo. Scene contours hide during navigation and refresh when the camera settles. They project through surfaces and do not measure a physical boundary. Add outlines new points, Subtract outlines removed points, and Replace and Intersect outline the retained hits. Nearby samples may merge. Gaps can split a stroke into several contours. Only yellow dots indicate the current selection. Contours hide during navigation and refresh after about 100 ms of stillness, plus projection time. The widget reuses the last outline for each stroke when its points, camera, view size and filters are unchanged.

Open **History** to review the latest stroke and up to ten earlier strokes in the current Lasso session, newest first. Each checkbox controls the original outline and its dashed contours in both views without changing selected points. Scene outlines remain in 3D when you switch to Photo. The exact polygon returns at its original camera position, orientation and view size. At other angles you see a dashed contour once movement stops. Yellow points show the selection across views. Earlier strokes have faint unfilled outlines. The latest stroke has a brighter outline and light fill. **Undo** removes the latest operation and restores the previous selection. **Clear** removes the entire history.

The first stroke replaces the selection. Choose a button under **Next lasso** for later strokes. Cyan (=) replaces, green (+) adds, coral (−) subtracts and violet (∩) keeps the overlap. The dashed outline becomes solid when you finish. It marks the latest stroke, while yellow dots show the combined selection. The panel shows the previous and current counts. Choosing another button leaves the completed outline unchanged.

Choose **Dim others** to reduce surrounding points to one quarter of your current opacity in the photo and GPU scene. Selected markers stay bright. Clear the lasso to reset dimming. An isolated scene keeps its normal opacity.

**Frame selection** moves the GPU scene camera to the visible selected points without changing your photo, filters or selection. Use **Isolate Selection** when you want to hide the rest of the scene cloud.

Look for yellow dots with dark outlines in the photo and GPU scene. The lightly shaded polygon shows where you drew. The dots show which visible samples are selected. For up to ten samples, each marker is 10 CSS pixels across. Larger selections gradually shrink the markers to a minimum of 3 pixels to keep nearby details visible. Clearing the selection restores the underlying colors.

Draw the first shape, then choose **Next lasso**. **Replace** starts over, **Add** keeps both sets without duplicates, **Subtract** removes the new shape’s points and **Intersect** keeps only shared points. The chosen operation stays active for subsequent shapes. Only the latest outline is shown. Highlights, Selected and Statistics describe the combined result. Scene highlights include points with matching scene IDs.

### Choose a depth mode

**All** starts with every eligible point. **Auto** looks for a supported distance group near the middle of the stroke. If none stands out, selection reports **All**. Hide and restore stop instead of editing every depth when Auto cannot find a group.

**Surface** uses GPU visibility for ordinary scene strokes. For photos and pink restoration previews, it approximates the foreground by keeping points within 0.6 m of the nearest eligible sample in each 6 × 6 pixel cell. Gaps in sparse surfaces can let distant points through. **Manual** uses Near and Far distances in metres from the active camera. Check these values before painting. Changing drawing surfaces resets the next stroke to All.

The coloured selector shows the mode for the next stroke. The result below shows the applied mode, kept versus eligible samples for the latest stroke, and the distance span. Tap it to open **Depth**. The Lasso header shows the combined selection. In Photo Select, changing the mode recalculates the latest editable photo outline. Brush edits and scene selections are fixed when released.

In **Depth**, drag Near or Far, or focus a slider and use the arrow keys for 0.1 m steps. **Pick Depth** uses a point inside the latest photo lasso. Sliders and Pick Depth switch to **Manual**. **Reset** returns to **All**. Depth controls refine only the latest shape. They always recompute against the selection before that shape. **Undo** steps back through up to ten completed shapes, restoring each point set with its depth adjustments. Draw another shape to use depth controls again. Clear or exit Lasso to discard the history. Changing the filtered cloud resets the combination when the selection is recalculated.

## Brush editing

With both GPU views ready, open **Brush** and choose **Photo** or **Scene** there. Changing views stops the armed brush. Choose a selection operation or **Hide** to hide the painted points. Adjust the radius from 4 to 64 screen pixels. Press the brush button and tap or drag. Release to apply one stroke. When the brush cursor returns, paint again. **Replace** starts a fresh selection each time. After the first selection, stop the brush and choose **+ Add** in its action menu to accumulate strokes. The operation is shared with **Select**. Press **Cancel** or Esc to stop painting. Completed strokes remain individually undoable. Set **Depth** before painting. **All** includes points behind the stroke. Brush selections are fixed point sets without a depth slider.

Hold the pointer down and pause for 180 ms to preview the stroke. The number counts matching points after depth filtering. Yellow shows replacement or newly added samples, coral shows points to hide or subtract, violet shows the overlap to keep, and pink shows points to restore. Replace and Intersect can also drop earlier selections outside the stroke. Dense previews draw up to 3,000 dots. Release to apply all matches or press Esc to cancel. A quick stroke skips the preview.

For restoration, open **View → Preview hidden**, switch **Restore area** to **Restore brush** and paint over pink points. The preview stays active until the last hidden point is restored or you turn it off. **Restore area** still applies once. Use the Lasso header arrows to undo or redo hiding and restoration.

## Lasso statistics

Draw a lasso in **Tools** and open **Inspect** for the count and minimum, average and maximum estimated heights in metres. Adjusting the depth range updates the summary. It uses selected photo points with valid heights, including points without a matching scene feature. Each point contributes equally to the average.

Expand **Distribution** to see the median, P5 and P95 heights, the difference P95 − P5 and the population standard deviation in metres. The median is the middle height. P5 and P95 estimate the limits of the middle 90% using linear interpolation between sorted heights. Their difference is less sensitive to extreme points than the full range. Standard deviation measures how widely heights vary around the mean. Sloped ground or several surfaces can increase it even when points are well aligned. A single point has zero spread and zero deviation. The extra statistics update shortly after you pause depth adjustments.

## Inspect a point

On the point details card, choose **Count nearby points**. Expand **Points within 1 m** to compare cumulative counts in spheres of radius 0.25, 0.5, 1 and 2 m. This includes the point itself and hidden samples from all sources in the loaded cloud. The count indicates local sampling density and does not establish measurement accuracy. The first query can take longer while the widget builds a reusable grid.

With **Auto · GPU** and **Both** selected, pause over a dot in either view. An amber ring highlights the corresponding point where it is visible. Click or tap a 3D dot to pin it in cyan. The **Point details** card stays open while you explore. Select another dot to update it, or dismiss it with the close button, Escape or an empty scene click. On small screens expand the card to see source, altitude and coordinates.

Select the coordinates to copy the calibrated map position. **Show on map** centers the scene on the point. **Isolate source** appears for multiple reconstructions and filters the 3D scene on the GPU when available. **All sources** clears isolation. Adaptive sampling pauses during isolation. On a resident GPU cloud, scene height and pitch previews project the isolated source into a temporary position buffer. Compare switches between the preview and original without another upload. Changing the correction rebuilds the preview. Leaving the GPU clears the correction. The motion report counts preview uploads under **alignmentUploads**. Other scenes use FeatureLayer. Hovering elsewhere keeps the pin. Wait for movement to stop before picking. Points behind opaque scene surfaces are excluded when the renderer supplies a compatible depth buffer.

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

GPU rendering supports true RGB, elevation, distance, source and monochrome at all available opacity settings. Switching colors or opacity reuses the 3D point buffers. Partial opacity adds a depth pass. The photo renderer skips selection flag uploads when the shader has no lasso input. Lasso hit testing still uses the projected points.

For a resident GPU cloud, the photo overlay keeps positions and colors for the full reconstruction. The first upload may take longer and use more memory when starting with a small area. After that, a crop sends only point indices. Returning to **All** in the original order needs no new point upload. WebGL 1 without 32-bit index support uses compact uploads for clouds larger than 65,535 points. A new cloud, viewer reference or alignment shift requires fresh positions.

The photo overlay keeps one alternate buffer when switching between RGB and Elevation. Both palettes survive indexed crops. Visibility filters, focus, calibration refreshes, compact uploads and other palettes can invalidate cached colors. It uploads four bytes per point for whole RGBA channels from 0 to 255. If any channel requires more precision, the entire color buffer uses 16 bytes per point for that update.

Use a flat 3D scene without terrain elevation layers. Elevation coloring works on flat ground. Auto checks compatibility on each cloud build and can resume GPU rendering after you clear filters or exit analysis tools. Unsupported settings use FeatureLayer. Selection focus, photo focus and framing also use FeatureLayer when the cloud is not resident. Lasso highlighting stays on a compatible resident GPU cloud. **selectionUploads** counts selection index uploads in the motion report. Switching back to FeatureLayer can take several seconds for dense clouds.

**Measure** keeps an active compatible resident GPU cloud loaded. Adaptive sampling pauses while measuring. Stop moving the camera and choose two visible cloud points. Click directly in the scene, or choose **Pick in photo** and tap a dot. You can use either view for either endpoint. Each photo tap returns control to navigation. Choose **Pick in photo** again for a second photo point, or press Escape to cancel an armed pick. A missed photo tap leaves the measurement intact. Use **Both** to switch between views. Finish source alignment previews before picking. A third point starts a new measurement. The widget uses the existing distance and slope calculations on the original samples and draws calibrated markers and labels on a separate GraphicsLayer. Measurement without a resident GPU session or during a source alignment preview uses FeatureLayer. Finish alignment before measuring. The photo markers, line and label follow the current photo alignment, including changes made after picking. This visual correction does not change the scene anchors, distance or slope.

While **Pick in photo** is armed, pause the pointer or hold still on touch to see the projected dots at 4× magnification. Yellow marks the proposed pick. The lens shows dots only. **Photo snap** defaults to **Exact**. **Supported** checks up to 32 eligible same-source candidates inside the picking radius, within 0.5 m of the exact sample and at most 3 pixels farther from the cursor. It prefers the closest candidate with two other candidates within 20 cm. Otherwise it uses Exact. This is a density heuristic, not a guarantee of accuracy. Scene picking stays unchanged.

After a Supported photo pick, a message tells you whether the exact point qualified, the pick moved, or the tool fell back to Exact.

Expand **Point support** in Measure to check one or both endpoints. The check counts other same-source samples within 20 cm and 1 m in three dimensions and shows the nearest distance within 1 m. It includes hidden samples and skips coincident copies of the endpoint. **Isolated** means no neighbors within 1 m. **Sparse** means there are neighbors within 1 m but fewer than two within 20 cm. **Clustered** means at least two within 20 cm. These descriptions do not establish surface quality or measurement accuracy. Unlike photo snapping, this check uses the entire loaded source. A restored endpoint without a unique raw match shows **Unmatched**. If sources differ, check alignment before relying on the distance.

Use **Edit start** (cyan) or **Edit end** (magenta) to replace one endpoint. Pick the replacement in the scene or use **Pick in photo**. The original stays in place until a successful pick. **Cancel edit** leaves both points unchanged. **Undo** steps back through up to 20 picks, replacements or clears, including a third pick that started a new measurement. Turning Measure off resets this history.

Choose **Keep** after two picks to leave a thin line in both views and start another measurement. Expand **Kept** to compare up to 20 distances. Select a distance to open that pair for editing. If a complete pair is active, it takes the opened pair’s place in the list. Finish or clear a single pick first. Only the active pair has markers and a detailed label. Use **×** to remove a kept pair. Undo covers keeping, opening and removing pairs. Clear affects only the active measurement. Turning Measure off discards the entire list.

Expand **Save & export** to save the completed active pair and all kept pairs. Finish or clear a single pick first. **Save locally** stores one snapshot per image, widget and app path in this browser. Turning Measure off leaves that snapshot intact. On the same image choose **Restore** to replace your working set. Undo reverses a restore. **Delete saved** removes the browser copy only. Browser data can be cleared or shared with other users of the same profile. Export important work separately.

**CSV (m)** and **GeoJSON (m)** download the current set without a local save. Each row or line contains the image ID, snapshot time, role, approximate metric distances, signed grade and angles, raw sample positions and calibrated map positions. Undefined values are empty in CSV and null in GeoJSON. Geometry is WGS84 longitude and latitude. Relative scene heights and source altitudes with unverified datum are separate attributes. Restore uses the original anchors, so verify alignment if the reconstruction or calibration changed.

After picking two points, expand **Details** in Measure. Switch between metres and feet or use **Copy** to copy all six estimates. If clipboard access is blocked, select the text in the box that appears. Units apply to both labels and the panel for this widget session.

The first pick (cyan) is the start and the second (magenta) is the end. Horizontal distance follows the Earth’s surface. The 3D distance combines it with the altitude difference. Positive vertical change, grade and inclination mean uphill. Bearing runs clockwise from true north. For horizontal distances below 1 cm, grade and bearing display a dash. Inclination also displays a dash for 3D distances below 1 cm. A vertical line of at least 1 cm has an inclination of +90° or −90°. Display precision does not indicate survey accuracy.

The photo label adjusts to the separation of the markers on screen. Short measurements use a compact label and a yellow leader. Longer measurements use larger text. The label can move below or beside the line near an edge. Small zoom changes around a size threshold keep the current size. If there is no room to show both markers and the label, the markers take priority. In the 3D scene, ArcGIS places a separate text symbol with a screen offset and a leader.

**Line of Sight** keeps a compatible resident GPU cloud loaded and pauses adaptive sampling. Click a scene point for the observer, then click targets. The widget passes calibrated positions to ArcGIS. ArcGIS tests visibility against supported scene geometry. GPU points supply endpoints and do not automatically block sight lines. Without a compatible resident cloud or during a source alignment preview, Sight uses FeatureLayer.

**Viewshed** also keeps a compatible resident GPU cloud loaded and pauses adaptive sampling. Click a scene point to place the observer 1.5 m above its calibrated height. A new click replaces the analysis. ArcGIS evaluates supported scene geometry within 150 m. The GPU points do not automatically act as obstructions. Viewshed falls back to FeatureLayer during source alignment previews or when no compatible GPU cloud is loaded.

Lasso selects projected points in memory and can highlight them on the resident GPU cloud. **Isolate Selection** keeps a compatible resident GPU cloud loaded and shows selected points in their normal colors. Adjust the depth range to refine the isolated set. An empty range hides all scene points. **Clear Scene Focus** restores the current area and lasso highlights. The motion report shows the number of points in the active photo or selection mask under **gpuBuffers.focusedPoints**, before height filters. A null value means neither mask is active.

Select **FeatureLayer** to keep native ArcGIS popups available across loads. Choose **Auto** to resume automatic selection or **GPU · β** to try the GPU directly. If GPU startup fails, the widget selects FeatureLayer for the rest of the session unless you explicitly retry.

To compare, orbit the same scene for eight seconds and stop for four. Run once per renderer, then check **Test without 3D points** and repeat. This temporarily hides only the 3D points. The photo overlay and other scene content stay unchanged. The points return when the test finishes or is cancelled.

- **bulkEditsSkipped** is true when the current build bypassed the FeatureLayer edit queue. In this case **editQueueMs** is null. Switching an already loaded FeatureLayer to GPU retains its previous load timing. **automatic** indicates whether Auto was selected.
- **resident** means the 3D renderer holds the full loaded cloud. In this mode **points** counts loaded points and **areaPoints** counts those inside **areaMode** before other filters. Dragging uses GPU clipping. After release, crops containing at most half the cloud use a compact list of visible point indices. Larger crops keep the original draw path. The first upload can therefore take longer than loading a small subset. The initial projection and staging time is included in **gpuPreparationMs**.
- **gpuBuffers** reports counters for the current GPU session. **frameLimitedDraws** counts draws where frame timing reduced detail beyond the camera-speed setting. A resident cloud normally has four uploads. Switching area modes should increase **clipChanges** without increasing **uploads**. Slider previews increment **previews**. **indexUploads** counts separate index transfers for small crops. **submittedPoints** counts vertices per point pass on the latest frame. With Adaptive off, a committed small crop should submit **areaPoints** vertices. Set the area before starting each motion test.
- **featureLayerReleased** records removal of the previous scene layer after a successful resident GPU draw. **featureLayerRetained** indicates a live layer alongside the GPU renderer. Both can be false on direct GPU startup. **editQueueMs** can still describe earlier layer edits. Returning to FeatureLayer after release rebuilds it.
- **gpuBuffers.stagingBytesReleased** counts CPU position and RGB bytes the renderer stopped retaining after upload. This does not measure garbage collection or GPU memory.
- **gpuBuffers.spatialOrder** indicates that resident points were grouped by location within each adaptive detail tier. Clouds of at least 32,768 points use a 64 × 64 geographic grid in Morton order. Photo and export order are unchanged. Grouping adds preparation work and can improve culling when the source order mixes distant places. Compare **culledPoints** and **submittedPoints** at the same zoom and camera position.
- **gpuProfile** is collected only during the visible GPU benchmark. **cpuSubmitMs** measures time on the main thread issuing the moving cloud draw, including any driver waits. **gpuElapsedMs** samples elapsed WebGL time for that draw when the browser exposes a timer. Each reports samples, p50 and p95 in milliseconds. Missing samples give null percentiles. **busy** counts conflicts with another timer and **disjoint** counts discarded timing intervals. The two timings may overlap. Compare them with overall frame intervals and a hidden-cloud run on the same route. A slow hidden run suggests checking scene and photo work too.
- **gpuBuffers.uniformWrites** counts shader uniform calls in the current 3D session. **uniformSkips** counts calls avoided because the linked program already holds the requested value. Picking, selection and highlights can require extra writes. Rebuilding the program after WebGL recovery initializes all values again.
- **gpuBuffers.visibilityCacheHits** counts frames that reused the previous visibility ranges. **visibilityCacheMisses** counts fresh traversals. Frames that bypass culling increment neither counter. Reuse requires the same projection, local view matrix and adaptive point count for the same geometry. Color changes and picking still draw with the current settings. Rebuilding the GPU buffers starts a fresh cache.
- **gpuBuffers.boundsTests** counts bounding boxes tested on the latest frame, including parent boxes. Each parent groups up to eight consecutive boxes. A group entirely inside or outside the view needs no individual child checks. Zero means the frame reused a result or bypassed culling. When many groups cross the view boundary the renderer may test more boxes than a flat scan.
- **gpuBuffers.culledPoints** counts vertices skipped on the latest frame. **culledFrames** counts frames with savings. For at least 32,768 active slots, the renderer tests bounding boxes of consecutive 2,048-point groups against the camera frustum. It skips groups only when at least 20% of slots can be omitted in at most eight remaining draw ranges. Mixed groups may stay visible at every zoom. Indexed crops, photo isolation and shifted alignment previews bypass this optimization.
- **gpuBuffers.renderRequests** counts redraw requests sent by the widget. **mergedRequests** counts updates covered by an outstanding request. ArcGIS can also schedule frames independently. **emptyFrames** counts frames that skipped rendering an empty committed crop. **pointPasses** counts base cloud, depth and ID draws, excluding selection and marker overlays. Transparent clouds need an additional depth pass.
- **gpuBuffers.asyncHoverReads** counts deferred 3D hover reads submitted to WebGL, including superseded requests. Clicks take priority and use immediate readback. Browsers without working asynchronous readback use immediate picking.
- **gpuBuffers.contextLosses** counts WebGL interruptions in the current 3D session. **contextRecoveries** counts successful first draws after recovery. If ArcGIS restores the same context, the resident renderer rebuilds buffers from the loaded cloud. Restoration and preparation share an eight-second timeout. A visible redraw has its own eight-second timeout. Unavailable recovery uses FeatureLayer. The widget cannot restore the ArcGIS view itself.
- **gpuPreparationWorker** is true when a Web Worker prepared the scene attributes and crop limits. Resident clouds with at least 50,000 points try this path. Smaller clouds and browsers that block workers use the main thread. ArcGIS projection and GPU uploads still run on the main thread. A worker can improve responsiveness during preparation even when total load time increases.
- **gpuDraws** counts draws during the test. **gpuPreparationMs** covers module loading, coordinate conversion, buffer setup and the wait for the first GPU draw. Layer diagnostics are omitted during GPU rendering.
- Check road markings, poles and building edges for shifts and flicker. This experimental mode uses the same corrected scene positions and ground offset as the flat FeatureLayer scene.

## Review isolated points

With a resident GPU cloud, clear any isolation, make a selection in Photo or Scene and open **Lasso → Noise**. Start with **Radius 0.5 m** and **Min. neighbours 1**. Choose **Scan selection** to count selected points with no other sample within half a metre in 3D.

Only selected points can be flagged. Neighbours come from the full loaded cloud, including hidden points and points outside the crop. A larger radius generally flags fewer points. A higher minimum requires more nearby samples and can flag more points.

**Select isolated** replaces the current selection with the flagged points for review in yellow. If all points match, the existing selection already shows them. Check wires, edges and sparse surfaces before choosing **View → Hide selected**. Lasso Undo returns to the previous selection after **Select isolated**. Use the same Undo button after hiding. Scanning alone changes nothing.

## Keep a connected group

With an active GPU cloud and no isolation, draw a selection in Photo or Scene. Open **Lasso → Noise → Connected** and choose **Scan selection**. Start at 0.5 m. The scan finds the largest group linked by 3D distances up to the chosen radius. A chain of links can span more than the radius. Only selected samples participate.

When **Connected** or **Pick point** finds a subset, Photo and Scene show a temporary preview. Cyan marks the group to keep. Yellow marks points that will leave the selection. The count in the Lasso header and exports still reflect the original selection. Choose **Cancel**, change the radius or leave Noise to dismiss the preview. If the whole selection matches, it stays yellow.

Review the matching count and choose **Keep group** to replace the yellow selection. Undo restores the original selection. Nothing is hidden or deleted. If groups tie, the first in crop order wins. Single points do not form a group. Increase the radius for sparse samples or decrease it if a thin chain joins separate objects. The largest group may be background, so check it in 3D before further edits.

### Pick a specific group

Choose **Lasso → Noise → Pick point** when a larger background group would win. Set **Radius**, choose **Photo** or **Scene**, then click a yellow sample. The nearest selected point within 9 screen pixels starts the search. Equal screen distances favour the point nearer the camera. Zoom in or rotate the scene before picking if objects overlap.

The radius controls the maximum 3D gap between consecutive selected samples. A picked point with no linked neighbours gives a group of one. Review **Picked group** and choose **Keep group** to replace the selection. Picking alone makes no edit. Cancel or press Esc to stop picking. Undo reverses a committed change.

### Browse and keep several groups

When **Connected** finds multiple groups, use **‹** and **›** to browse them from largest to smallest without scanning again. The counter shows the current group number. Groups of equal size follow crop order. Single points are skipped here and remain available through **Pick point**.

The current group is always included. Check **Pin** to keep it cyan while browsing other groups. The number beside Pin is the current group size. **Keep** counts all cyan points once. To exclude a pinned group, return to it, uncheck Pin and move to a different group.

Choose **Keep groups** to apply the combined selection in one undoable edit. If every selected point is cyan, no edit is needed. Cancel, change the radius or leave Noise to discard the preview and pins.

### Inspect the group in 3D

When **Connected** or **Pick point** previews a subset, check **Isolate in 3D**. The scene frames the current group and any pinned groups. Only those cloud points are drawn, using the active cloud colors. Scene lasso outlines disappear temporarily. Photo keeps the cyan and yellow preview. Browsing another group updates the isolated points and frames them again.

Uncheck **Isolate in 3D** to see the surrounding cloud with the preview still active. **Cancel** or leaving Noise restores the original selection and cloud display. The camera stays at the inspection viewpoint. Isolation makes no edit and does not affect exports. Choose **Keep group** or **Keep groups** to change the selection.

### Check group measurements

In **Connected** or **Pick point**, expand **Group stats** under the candidate count. For multiple groups, **Keep** shows the combined number of samples, including pinned groups. The measurements update as you browse. Close the section to save space and stop calculations.

- **Mean height** averages the estimated sample heights relative to the calibrated cloud base, including the vertical adjustment. A dash means the height reference is unavailable.
- **East–west** and **North–south** are approximate horizontal spans in metres, aligned to geographic directions. They include any gaps between groups.
- **Elevation range** is the highest sample minus the lowest. It can differ from the physical height of an object when samples are missing or noisy.

These values describe the candidate points before you commit. Opening the statistics does not change the selection, camera or export.

### Measure a rotated group

In **Lasso → Noise**, use **Connected** or **Pick point**, expand **Group stats** and turn on **Oriented**. The widget fits the smallest-area horizontal rectangle enclosing the candidate samples, including pinned groups. This replaces the east–west and north–south readouts until you turn it off. Height and elevation range stay unchanged.

- **Length** and **Width** are the longer and shorter sides in metres.
- **Bearing** is the long axis clockwise from geographic north, modulo 180°. A north–south fence reads 0°, an east–west fence 90°, and a northeast–southwest fence 45°. A dash means the long side is under 1 cm or the short side is at least 95% of the long side.

These estimates describe the sampled footprint. An outlier or a gap between pinned groups can increase the dimensions. Missing samples may reduce them. For one structure, unpin other groups and check the preview before interpreting the measurements.
