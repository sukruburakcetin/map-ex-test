# Point Cloud

A point cloud is a set of 3D locations estimated from overlapping photos. A single reconstruction can span several photos. A sign that looks clear in a photo may have only a few reconstructed points.

## Start with one photo

1. In an app with a **3D scene**, open a street photo. Choose **Point Cloud** in the image toolbar. Availability depends on the app and the imagery.
2. Wait for the cloud to load. **Selected capture** starts with the reconstruction linked to this photo. The number underneath counts points inside the current area.
3. Find a recognizable feature, such as a sign or a building corner. Compare the dots in the photo with the shape in the scene. Rotate the scene to check the height.
4. Choose the **ⓘ** beside **Coverage** for short explanations. Use the back arrow to return to Point Cloud.

## Choose how much to load

![Illustrated intersection with the initial points around one camera, added points along the street, and points on a crossing street.](../../website/assets/quick-start/cloud-coverage.svg)

Open **Point Cloud → Coverage**. Each option changes which sources the widget tries to load. The illustration shows possible coverage. Real results depend on which photos share a reconstruction and which points fall inside your area.

| Choose | When to use it |
| --- | --- |
| **Selected capture** | Start here, or return to the original reconstruction after exploring. |
| **Along street** | Look for more detail ahead or behind you along the same photo sequence. |
| **Surrounding area** | Look for other viewpoints around a junction or a gap along the route. This can require more downloads. |

Check **Technical details** for the load summary. The source count and the point count answer different questions. For example, **1/30 sources loaded** means one source loaded from a catalog of 30. It does not mean the scene is 1/30 complete.

## Focus on what the photo shows

![A top-down camera view with points outside the frame faded, alongside a photo showing the retained points on the road and sign.](../../website/assets/quick-start/cloud-focus.svg)

1. Frame the area of interest in the photo. Zoom in to narrow the frame.
2. Choose **Point Cloud → Focus → Focus Photo View**. This uses the points already loaded. You can do it with the selected capture alone.
3. Wait for the scene to finish updating. The photo overlay may update first. The filter keeps points that project inside the frame, including points hidden behind other objects.
4. After changing the photo view, choose **Refocus Photo View** to take a new snapshot. Choose **Clear Scene Focus** to restore the available points in both views.

For one object rather than the entire frame, [draw a lasso and refine the depth range](analysis-tools.md#inspect-an-object-in-point-cloud).

## Adjust the area and performance

**Visible Area** controls the length and width around the image position. Each value extends in both directions along its axis. **Full** removes that axis limit within the loaded data. Widen the area before searching for more sources if the feature lies beyond the guides.

**Adaptive** temporarily reduces the number of points drawn while the 3D scene moves. It restores full detail after movement stops. It leaves fewer than 5,000 points at full detail and pauses during focus or analysis. For example, with 6,509 points in the area, the target while rotating is about half. Rotating the photo alone does not trigger scene sampling.

## Check alignment

Open **Inspect sources** and select the source marked **Selected**. Use **Photo alignment** to check whether **Auto** is active. When the camera and reconstruction provide enough evidence, the widget adjusts the selected capture’s photo overlay. **Restore photo overlay** lets you compare the original. This correction does not move the 3D scene or rewrite source coordinates.

Use **Scene alignment** for separate height or pitch previews when available. **All sources** leaves source isolation. Some sources have too few points to estimate a reliable tilt.

!!! warning "Check before measuring"
    Alignment previews are approximate. Do not measure in a preview. An apparent match from one viewpoint does not establish geographic accuracy.

## When the view looks unchanged

- **Along street gives the same count.** Nearby photos can share the original reconstruction. If the count stays at 6,509 before and after loading, there was no net gain inside this area. Try **Surrounding area** for another viewpoint.
- **Focus keeps every point.** All points may already fit the frame. Zoom in on the photo and refocus.
- **The photo is still preparing.** Allow the first redraw to finish. If the message persists, check that the photo and cloud belong to the same capture and retry Focus in the 3D scene.
- **The object is still missing.** Clear focus, check **Ground Mode** under **Cloud Settings & Export**, and check the area limits. Missing surfaces may never have been reconstructed.
