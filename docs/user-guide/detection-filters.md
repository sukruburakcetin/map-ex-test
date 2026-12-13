# Filter traffic signs and objects

1. Enable traffic signs or objects on the map and open that layer's filters.
2. Select its category button, initially **All signs** or **All points**.
3. Choose a group or keep **All groups**. Search by category name or raw Mapillary code across every page in that group. **This map area** limits the results to the area being checked. Direct category matches are ranked first: for example, `regulatory stop` brings Stop signs ahead of longer related categories such as bicycle-stop or no-parking-or-stopping. Hyphens, case and accents are normalized, and variants use natural order (G1, G2, … G10).
4. Check the categories you want. Use Previous/Next to browse; selections survive page and search changes. Where names repeat, the raw code appears below the name to distinguish variants.
5. Select **Apply** to update the map once. **×** (Close), **Cancel**, Escape, or clicking outside the panel and connected map discards unapplied changes.

**Select matches** uses every page of results. Starting from All or the full current area, it narrows the draft to the matches. If you already picked individual categories, it adds matches to those picks. For example, select the Warning group, choose **Select matches**, switch to Regulatory and search for stop signs. Add those matches and choose **Apply** once.

Clear the search and choose **All groups** to restore **Select all**. Switch to **All categories** to include the entire catalog. **Clear filters** followed by **Apply** restores all categories. **Clear** selects none; choose Apply to hide all categories while leaving the layer enabled. To restore all icons, use Select all → Apply.

### Collect categories across map areas

Choose **This map area** to check the current view. The count shows distinct categories in the area, even if your search narrows the list. Starting from all categories, the first nonempty scan selects the local categories in your draft. Subsequent scans update the list and keep your picks. Choose **Select all in area** to add categories from the new view. Pan, zoom or rotate the connected map while the picker stays open. The list refreshes when navigation stops. Your search and draft stay in place. Choose **Apply** before switching panels to keep your picks. Map display settings also stay open while you navigate.

The compact row shows up to four picks. For longer selections, use **+N** to expand the gallery or the selection count to collapse it. Choose a thumbnail to remove that category. Pagination appears only for more than 40 matches. Hover a row or focus its checkbox with the keyboard to inspect the Mapillary code.

Traffic signs and objects have independent selections. Each picker shows at most 40 options at once to keep its UI bounded; the count/paging refers to categories, not the number of features on the map. Size and opacity are available under the adjacent Display button and work independently of category selection.

Both layers enlarge their icons as you zoom in. At 100% size, the target is 16 pixels at zoom 14, 28 at zoom 18 and 36 at zoom 20. Use **Display** beside either picker to adjust its size from 75% to 200%. In crowded areas, try a smaller size or enable overlap reduction.

On standard-density screens, Traffic Signs and Objects use 1× artwork at 75%–125% and request 2× at 150% or 200%. High-density screens use 2× at every size. Map zoom adjusts icon size independently. Category thumbnails follow screen density. The widget tries PNG automatically if the smaller WebP image fails to load.

Applied categories also control map picking and area exports. Export uses the selection captured when the export starts. Search, paging and checkbox changes do not fetch extra categories or recreate map layers; Apply may trigger the native layer's normal tile loading.

Image AI outlines and labels use the separate image-detection exploration controls. Map category filtering preserves that existing behavior because image and map classification codes can differ.

Selections are kept for the running widget session, including toggling a layer off and on. Reloading the experience restores the default All selection. No new Builder configuration or service is required.

On phones, category filters open as a bottom sheet. Search and action buttons stay visible while the category list scrolls. Tap Search to open the keyboard; the sheet resizes to the visible screen. Desktop filters remain anchored to the filter bar.

### Display and Reset

Display changes take effect immediately. **×** (Close) and **Done** keep those changes.

Open **Display** beside the category picker to change icon size or opacity. Opacity ranges from 20% to 100% so detections remain visible. These controls are independent for traffic signs and objects and apply immediately. Close the menu to return to exploration.

**Reset display** keeps your applied categories and restores 100% icon size, 100% opacity, Selected only mode, and Show all icons for that detection type. Reset also turns category labels off. It does not change the other detection type. Appearance changes apply to the map icons; image overlays and exported records are unaffected. Settings last for the current widget session.

### Highlight matches

In **Display**, choose **Selected only** to hide categories outside your selection (the default), or **Highlight matches** to keep other categories dimmed at 20% of the chosen opacity. Both modes use the same applied category selection. Dimmed icons are context only: clicking and exports still use selected categories.

Select all displays every category normally. Clear → Apply hides every category in either mode. Traffic signs and objects keep separate display modes; Reset display restores Selected only for that type. These modes style map icons and do not change image AI overlays.

### Reduce overlapping icons

Open **Display → Icon overlap**. **Show all icons** keeps the existing appearance. **Reduce overlap** lets the map renderer hide colliding icons as you pan and zoom, making dense areas easier to read. Zoom closer to separate nearby icons. This does not merge detections into clusters or change their category selection or exports.

Traffic signs and objects have independent overlap settings. Icon size affects how many icons fit. The setting survives category changes and toggling the layer off and on in the current session. **Reset display** restores Show all icons for that detection type. It only affects map icons; image AI overlays are unchanged.

### Choose an overlapping sign or object

Click or tap a group of icons. A single match opens immediately. For multiple matches, **Choose a detection** lists the matching classifications, their icons when available, and their Mapillary IDs. Select a row to open that feature at its actual location. You can also use Tab and Enter. Hover still previews one match.

At zoom 14 and closer the list uses nearby source points, so it may include a detection whose icon is hidden by **Reduce overlap**. Below 14 the 2D map uses rendered symbol hits. The chooser respects category selections. To narrow a busy list, zoom closer or apply a category filter.

The popup shows the original classification code and feature ID alongside the dates and **Associated images** action. **Enlarge preview** displays the 64-pixel artwork without resizing anything on the map. On high-density screens and at 150% or 200% map icon size the larger preview opens automatically. **Reduce preview** returns to the compact view. The icon represents the category. Use the associated photographs to verify the actual sign or object.

If the popup reports **Artwork unavailable**, the code and associated imagery remain available. A classification absent from the local atlas may have no visible map icon.

### Close-zoom category labels

Open **Display → Show labels at zoom 18+**. Labels are off by default. Once enabled, full category names appear from zoom 18 where they fit. Below zoom 18, the display menu shows a reminder to zoom in. A separate label style layer starts at zoom 18. Labels use a contrasting halo and avoid overlapping; labels do not add text to the icon style layer. Labels follow your selected categories, including in Highlight matches mode. They use the same full English names as detection tooltips, retaining the sign group and omitting sprite variant codes (for example, Information General-directions G1 becomes Information: General directions). Generic text-sign categories describe a text-bearing sign; they do not transcribe its inscription.

Signs and objects keep separate label settings. Reset display turns labels off for that type. Category selection, exports and image AI overlays do not change. Font glyphs load from the ArcGIS-hosted font service already used by the external Places style; the viewer's device must be able to reach that service. No label layer or label-specific font dependency is added until you enable labels. Turning labels off removes that layer; downloaded fonts may remain cached. No additional detection metadata request is needed. Actual map rendering cost depends on how many labels are visible.
