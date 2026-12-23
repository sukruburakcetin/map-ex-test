# Use Mapillary Explorer

Open the Experience Builder app and look for Mapillary Explorer. Your app builder chooses where the panel appears and which optional tools it shows. If you are adding the panel to an app yourself, start with [Getting started](../getting-started.md).

1. Zoom to a street with Mapillary coverage. Select an individual point to open an image. Use the map to find another capture, or use the nearby imagery controls where available.
2. Open the filter controls to narrow coverage. If regular photos disappear, set the panorama filter back to **All**.
3. Use image information to see capture details. Use Time travel when offered to compare thumbnails from other capture dates.
4. Open Notes to review or record observations. Select the note source before searching or publishing. Access to shared sources depends on your account and the app's configuration.

## Find a specific task

- [Quick Start](quick-start.md)

- [Analyze street coverage and plan a capture route](street-coverage.md)

- [Read image information](image-information.md)
- [Compare image dates](time-travel.md)
- [Explore NeRF tours](nerf-tours.md)
- [Filter traffic signs and objects](detection-filters.md)
- [Load a point cloud, expand coverage and focus on a photo](point-cloud.md)
- [Use optional coverage, routing, and analysis tools](analysis-tools.md)
- [Select notes](note-selection.md), [search notes](notes-search.md), or [use a collaboration workspace](workspaces.md)
- [Explore configured Places data](../places/README.md#explore-the-published-data)
- [Troubleshoot a problem](../troubleshooting.md)

## Share the current view

Open an image, set the map and photo to the views you want to share, then choose **Share view** from the image tools’ **More** menu. Share a link from the published experience when the recipient needs access outside your local or draft environment.

- A **2D** link restores the map center, zoom, and rotation. A **3D** link can restore the ArcGIS camera position, altitude, heading, and tilt.
- The photo and its viewing direction are restored independently. A photo facing south can be shared with a north-up map.
- If the link requests the other map type, the widget waits briefly for the configured map and switches to it. If that map is unavailable, the shared photo can still open in the current view.
- Older links still open. Copy a fresh link to capture the full 3D camera. Compare framing at the same map pane size because a resized pane can show different edges of the scene.

The URL keeps the saved map coordinates while the restored view is idle. Moving the map updates the bookmark. When sending a long link in a message, use a descriptive label such as **Open the Salem scene**.

## Manage an app you own

Use the builder to add, configure, or remove a widget instance. Preview and save your changes, then publish them through the host's normal process. For a deployed widget update, follow the [publisher guide](../publishing.md). Workspace memberships, shared data, and service permissions are managed through their own services. [Enterprise administration](../administration/enterprise-notes.md) · [Workspace operator guide](../../tools/community-notes/README.md)
