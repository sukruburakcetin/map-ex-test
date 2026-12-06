# Quick Start

Try two workflows in an Experience Builder app that already has Mapillary Explorer. Start by [opening a street-level capture](../getting-started.md). The app builder controls which tools are available.

| If you want to… | Try |
| --- | --- |
| Find streets that may need newer imagery | [Analyze Street Coverage](#analyze-street-coverage) |
| Inspect reconstructed points around a roadside object | [Inspect an object in Point Cloud](#inspect-an-object-in-point-cloud) |

## Before you start

- **Street Coverage.** Open a map with Mapillary coverage and zoom until the streets you want to check fill the map. Review the date and capture filters before you run the analysis.
- **Point Cloud.** Use an experience with a 3D scene and select a photo with a reconstruction. A roadside sign or pole makes a useful first target.

If you are setting up the app, [choose your Experience Builder version and install 5.0](../installation.md#1-check-the-requirements).

## Analyze Street Coverage

![Illustrative street map with classified road segments and a legend for Fresh, Aging, Stale, and None.](../../website/assets/quick-start/street-coverage.svg)

1. **Choose an area.** Center the map on a few blocks and wait for Mapillary coverage to load. Check the imagery filters because they affect which captures count.
2. **Run the analysis.** Open **Street Coverage** in the widget panel and choose **Analyze Coverage**. The current map extent sets the analysis area.
3. **Read the result.** Look for **Stale** streets that may benefit from a fresh capture and **None** streets where the analysis found insufficient matching imagery. Inspect a candidate on the map before planning a new capture.

**You’ve finished when** you can point to a street you’d inspect for a new capture and explain why. Use the legend to distinguish old imagery from a gap in the current results.

### Read a partial result

![Three classified map tiles and one unclassified tile marked as failed. The panel shows three of four tiles complete and offers Retry Failed Tiles.](../../website/assets/quick-start/regional-progress.svg)

Use the completed areas while the other tiles finish. If a tile fails, its area is still unclassified. Use **Retry Failed Tiles** when offered, or **Analyze Smaller Area** to narrow the run. Wait for full-area totals before comparing one viewport’s coverage with another.

See the [Street Coverage guide](street-coverage.md) for the legend ages, regional results, and capture routing.

## Inspect an object in Point Cloud

![Illustration of a photo lasso around a sign and a side view where reconstructed points near the sign sit closer to the camera than background points.](../../website/assets/quick-start/point-cloud.svg)

1. **Load a reconstruction.** In an app with a 3D scene, open a capture that has a **Point Cloud** option. Choose a photo with a recognizable object such as a sign.
2. **Draw around the object.** Open **Point Cloud → Tools**, turn on **Lasso**, and draw around the sign in the photo. The widget applies a depth range automatically when it finds a distinct group.
3. **Refine and inspect.** If the selection includes background points, use **Pick Depth** and click near the sign. Open **Refine Range** to adjust **Near** and **Far** manually. Choose **Isolate Selection** to review the selected points in 3D.

### Refine the depth range

![Depth histogram with a close cluster highlighted between Near and Far and a separate background cluster farther from the camera.](../../website/assets/quick-start/depth-range.svg)

- **Background still selected.** Use **Pick Depth** near the object, then narrow **Near** and **Far** around the group you want to inspect.
- **The object disappears.** Reset the range and try a slightly wider lasso. A sparse reconstruction may contain only a few points on the object, even when it looks clear in the photo.
- **You need more context.** Return to **Point Cloud** and expand along the sequence or explore nearby reconstructions when offered. Check the loaded reconstruction count before relying on the result.

**You’ve finished when** you can isolate a group, see how it sits in the scene, and tell whether the reconstruction captured enough of the object for your task.

See [Coverage and analysis tools](analysis-tools.md) for related workflows and availability.
