# Configure road sources and routing

Analyze Coverage uses road geometry to classify Mapillary imagery by street. Generate Route uses a route engine to turn selected stops and coverage targets into a route. Configure and test each service in Builder.

## Choose a road data source

Open **Builder → Coverage defaults → Road data source**. The heading shows the active source. A URL entered in **Coverage road service URL** takes precedence over the **Query Overture Maps in the browser** switch.

| Source | Builder setup | What to expect |
| --- | --- | --- |
| **Overture Maps (browser)** | Turn on **Query Overture Maps in the browser** and leave the URL blank. | The widget reads the bundled release selection of Overture Transportation from the browser. This option requires no road server. The browser must allow the module worker, CDN, Overture catalog, and data-bucket requests. Smaller-area and regional-tile recovery are available when offered. |
| **ArcGIS polyline layer** | Enter an HTTPS layer URL ending in `/FeatureServer/<layer-number>`. | Reuse a road layer that covers your operating area. It must allow anonymous feature queries from the published experience. The widget reads OSM-style `highway` and `oneway` attributes when available. Missing `highway` uses the residential classification threshold. |
| **Custom Overpass-compatible service** | Enter its full HTTPS interpreter URL. | Use an endpoint whose operator permits the expected traffic. This includes the optional [Overture road service](../../tools/overture_roads/README.md), which can serve a prebuilt regional extract or read the configured cloud release. |
| **Public Overpass** | Leave the URL blank and turn off the Overture browser switch. | Uses the public Overpass endpoint. It can become busy or rate-limited. The widget preserves previous results and applies a cooldown when the service reports load limits. |

Coverage filters such as **Default travel mode**, the date range, and the panorama default affect which Mapillary images enter the analysis. Visitors can change allowed filters before running it. The analysis takes its bounding box from the current map view.

### Test the road source

1. Preview the experience and analyze a small area with roads and known Mapillary imagery.
2. Confirm the summary and classified street overlay appear after one click. Check a known covered street and a known gap under the current filters.
3. Repeat from the published origin using the same access a visitor will have. Use a browser outside the publisher’s network for a public demo.
4. If the request reports an area limit, zoom in or use the smaller-area or tiled actions when offered. If it reports a busy service, wait for the indicated cooldown. For browser Overture, check whether the worker and its network dependencies are reachable from the published app.

For a public demo, configure a public HTTPS service if you choose a hosted source. A localhost URL is useful for testing on the machine running that service.

## Choose a route engine

Open **Builder → Routing → Route Engine**.

| Engine | Setup | What to verify |
| --- | --- | --- |
| **Esri World Route** | Choose **World Route Access**. **Automatic** uses a configured API key when available and otherwise uses ArcGIS sign-in. **API Key** requires a configured key. **ArcGIS User Sign-In** uses an authorized ArcGIS account. | Verify routing privileges, service access, and the intended travel mode from the published app. |
| **OSRM (Open Source)** | Choose **Public OSRM Demo** for testing, or **Custom / Self-Hosted** and enter the base URL of an approved OSRM-compatible service. | Verify access from the browser and the profiles supported by the endpoint. Public demo capacity can vary. |
| **Organization / Portal Route** | Use the routing service advertised by the Experience Builder organization. | Confirm the intended organization advertises a route service and the expected visitor account can use it. |
| **Custom ArcGIS Route Service** | Enter the full HTTPS Network Analyst route service URL, for example `https://routing.example.org/arcgis/rest/services/Network/NAServer/Route`. | Test its authentication and travel-mode support with the same access visitors will have. |

After publishing, run a completed street analysis and generate a route between two known routable stops. Confirm it draws on the map and that the extra-time and GPX workflows behave as expected. Test the fallback message with a missing route or temporarily unavailable provider before launch.

For the visitor workflow, see [Analyze street coverage and plan a capture route](../user-guide/street-coverage.md).
