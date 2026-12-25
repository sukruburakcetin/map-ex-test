# Explore coverage and analysis tools

These workflows use the active map and selected capture. Availability depends on the Builder configuration, data coverage, and the services connected to the experience. Start by [opening a capture](../getting-started.md) and checking the [image information](image-information.md).

| Goal | Workflow | What to check |
| --- | --- | --- |
| Review imagery coverage | Follow the [street coverage workflow](street-coverage.md). | Coverage describes available imagery, which can change with filters and zoom. |
| Plan a capture route | Use [Generate a capture route](street-coverage.md#generate-a-capture-route) after completing street analysis. | Preview is a simulation. Check the route against local travel conditions before using the export. |
| Explore sequence elevation | Enable the elevation profile for a selected sequence and use its indicator to follow the confirmed capture. | Camera altitude and terrain data are estimates. |
| Inspect capture-time sunlight | Enable solar modeling on a capture with a timestamp and location. | The calculation uses capture metadata. The scene and photograph can show different lighting. |
| Explore reconstructed geometry | Open the point-cloud controls on a capture with an available reconstruction. Inspect the result and select the appropriate tool before measuring or exporting. | Check alignment and calibration before relying on measurements or exported coordinates. |

!!! tip "Choose the right view"
    If a map tool is unavailable, check the selected capture and the active map type. Some point-cloud analysis and scene-lighting controls depend on a 3D view.

New to reconstructed points? [Start with the illustrated Point Cloud guide](point-cloud.md) to load one capture and check its alignment.

## Inspect an object in Point Cloud

![Illustration of a photo lasso around a sign and a side view where reconstructed points near the sign sit closer to the camera than background points.](../../website/assets/quick-start/point-cloud.svg)

1. **Load a reconstruction.** In an app with a 3D scene, open a capture that has a **Point Cloud** option. Choose a photo with a recognizable object such as a sign.
2. **Draw around the object.** Open **Point Cloud → Tools**, turn on **Lasso**, and draw around the sign in the photo. The widget applies a depth range automatically when it finds a distinct group.
   With a resident GPU cloud, the 3D scene highlights selected points in cyan. Adaptive sampling pauses while Lasso is active. Changing the crop clears the selection. **Isolate Selection** switches to FeatureLayer.

3. **Refine and inspect.** If the selection includes background points, use **Pick Depth** and click near the sign. Open **Refine Range** to adjust **Near** and **Far** manually. Choose **Isolate Selection** to review the selected points in 3D.

### Refine the depth range

![Depth histogram with a close cluster highlighted between Near and Far and a separate background cluster farther from the camera.](../../website/assets/quick-start/depth-range.svg)

- **Background still selected.** Use **Pick Depth** near the object, then narrow **Near** and **Far** around the group you want to inspect.
- **The object disappears.** Reset the range and try a slightly wider lasso. A sparse reconstruction may contain only a few points on the object, even when it looks clear in the photo.
- **You need more context.** Open **Point Cloud → Coverage** and try **Along street** or **Surrounding area**. Check the loaded reconstruction count before relying on the result.

**You’ve finished when** you can isolate a group, see how it sits in the scene, and tell whether the reconstruction captured enough of the object for your task.
