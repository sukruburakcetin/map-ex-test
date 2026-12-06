# Quick Start

Try two workflows in an Experience Builder app that already has Mapillary Explorer. Start by [opening a street-level capture](../getting-started.md). The app builder controls which tools are available.

| If you want to… | Try |
| --- | --- |
| Find streets that may need newer imagery | [Analyze Street Coverage](#analyze-street-coverage) |
| Inspect reconstructed points around a roadside object | [Inspect an object in Point Cloud](#inspect-an-object-in-point-cloud) |

## Analyze Street Coverage

![Illustrative street map with classified road segments and a legend for Fresh, Aging, Stale, and None.](../../website/assets/quick-start/street-coverage.svg)

1. **Choose an area.** Center the map on a few blocks and wait for Mapillary coverage to load. Check the imagery filters because they affect which captures count.
2. **Run the analysis.** Open **Street Coverage** in the widget panel and choose **Analyze Coverage**. The current map extent sets the analysis area.
3. **Read the result.** Look for **Stale** streets that may benefit from a fresh capture and **None** streets where the analysis found insufficient matching imagery. Inspect a candidate on the map before planning a new capture.

On a larger tiled run, use the tile status to see whether the whole area finished. If offered, use **Retry Failed Tiles** to fill gaps or **Analyze Smaller Area** to narrow the run. The [Street Coverage guide](street-coverage.md) explains the legend ages, regional results, and capture routing.

## Inspect an object in Point Cloud

![Illustration of a photo lasso around a sign and a side view where reconstructed points near the sign sit closer to the camera than background points.](../../website/assets/quick-start/point-cloud.svg)

1. **Load a reconstruction.** In an app with a 3D scene, open a capture that has a **Point Cloud** option. Choose a photo with a recognizable object such as a sign.
2. **Draw around the object.** Open **Point Cloud → Tools**, turn on **Lasso**, and draw around the sign in the photo. The widget applies a depth range automatically when it finds a distinct group.
3. **Refine and inspect.** If the selection includes background points, use **Pick Depth** and click near the sign. Open **Refine Range** to adjust **Near** and **Far** manually. Choose **Isolate Selection** to review the selected points in 3D.

A sparse reconstruction may contain only a few points on the sign. Use the point count and scene together to see what the capture supports. See [Coverage and analysis tools](analysis-tools.md) for related workflows and availability.
