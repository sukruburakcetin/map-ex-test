# Analyze street coverage and plan a capture route

Use **Analyze Coverage** to decide which streets to capture next. The widget matches Mapillary imagery that passes your active filters to road segments in the visible map area. It reports which segments have recent captures, older captures, or no matching coverage.

## Run a street analysis

1. Turn on Mapillary coverage and wait for it to finish loading. Pan and zoom to the streets you want to evaluate. Start with a few blocks on the first run.
2. Check the coverage filters. A date range, panorama filter, or travel filter can change which images count. Clear a filter if you want to include those captures.
3. Open **Tools & details** in the image tools panel and select **Analyze Coverage** once. The widget takes the analysis area from the current map extent. Keep the map and filters steady during the run. Use **Cancel** if you want to stop it.
4. When the analysis succeeds, the **Street Coverage** summary and classified streets appear automatically. Use **Hide Map** or **Show Map** to control the overlay.

| Legend | What it means |
| --- | --- |
| **Fresh** | Matching coverage from less than about two years ago. |
| **Aging** | Matching coverage from about two to four years ago. |
| **Stale** | Matching coverage older than about four years. |
| **None** | The classifier found insufficient matching imagery for this segment with the current filters. |

The main coverage percentage is based on the number of classified segments. The distance values in the legend summarize their lengths. A street marked **None** is a candidate to inspect before planning a capture. Parallel roads, GPS offsets, imagery filters, and gaps in the road source can affect the result.

### Larger areas

With Overture browser roads, a broad view can use regional tiles. If offered, select **Analyze in Tiles** to process the area in pieces or **Analyze Smaller Area** to focus on the center of the map. An incomplete regional run reports completed, pending, or failed tiles. Use **Retry Failed Tiles** when available, or analyze a smaller area if the result reports a size limit. Full-region totals and route controls appear after the regional analysis is complete.

## Generate a capture route

1. In the completed analysis, choose **Start (A)** and click a point on the map. Choose **End (B)** and click a second point.
2. Select a travel mode if the configured router offers one. Set the extra time you can spend beyond the direct A-to-B trip.
3. Click **Generate Route**. The widget uses the configured route engine to find a route that favors uncovered streets and can prioritize older coverage.
4. Review the route on the map, the useful new coverage estimate, and the extra travel time. Use **GPX** when available to export the route.

A rate limit or failure from a routing provider can prevent route generation after street analysis has succeeded. Check the selected provider and try again with the same stops. Publisher setup and provider choices are in [Configure road sources and routing](../administration/coverage-routing.md).

## Example: Find a street to recapture

![Illustrative street map with classified road segments and a legend for Fresh, Aging, Stale, and None.](../../website/assets/quick-start/street-coverage.svg)

1. **Choose an area.** Center the map on a few blocks and wait for Mapillary coverage to load. Check the imagery filters because they affect which captures count.
2. **Run the analysis.** Open **Street Coverage** in the widget panel and choose **Analyze Coverage**. The current map extent sets the analysis area.
3. **Read the result.** Look for **Stale** streets that may benefit from a fresh capture and **None** streets where the analysis found insufficient matching imagery. Inspect a candidate on the map before planning a new capture.

**You’ve finished when** you can point to a street you’d inspect for a new capture and explain why. Use the legend to distinguish old imagery from a gap in the current results.

### Read a partial result

![Three classified map tiles and one unclassified tile marked as failed. The panel shows three of four tiles complete and offers Retry Failed Tiles.](../../website/assets/quick-start/regional-progress.svg)

Use the completed areas while the other tiles finish. If a tile fails, its area is still unclassified. Use **Retry Failed Tiles** when offered, or **Analyze Smaller Area** to narrow the run. Wait for full-area totals before comparing one viewport’s coverage with another.
