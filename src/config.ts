import type { WidgetTheme } from "./styles/appearance";
import { ImmutableObject } from "jimu-core";

export type RoutingEngine = "world" | "osrm" | "portal" | "custom";

export type OSRMServerMode = "public" | "custom";

export type RoutingAuthMode = "auto" | "api-key" | "user";

export interface Config {
  widgetTheme?: WidgetTheme;
  allowUserThemeChoice?: boolean;
  /** Translation pilot: app locale by default; viewer preference can be disabled. */
  widgetLanguage?: 'auto' | 'en' | 'en-GB' | 'ar' | 'tr' | 'es' | 'fr' | 'de' | 'pt-BR' | 'it' | 'ja' | 'ko' | 'zh-CN' | 'zh-TW';
  allowUserLanguageChoice?: boolean;
  /** Optional Overture vector-tile service; no requests until the viewer enables Places. */
  enablePlaces?: boolean;
  placesApiUrl?: string;
  /** New apps default to Portal; existing external service URLs keep their source. */
  placesSource?: 'portal' | 'external';
  placesPortalTilesUrl?: string;
  placesPortalQueryUrl?: string;
  /**
   * Legacy configuration field retained for saved-experience compatibility.
   * The current runtime reads manifest.properties.mapillaryAccessToken instead;
   * setting this field does not override the manifest token.
   */
  mapillaryAccessToken?: string;

  /**
   * If true, synchronizes the map view with the currently displayed image.
   * By default the map recenters only when the image leaves the viewport.
   * The runtime Lock to image button enables continuous following.
   * Accessed in widget via: this.props.config.syncMapWithImage
   */
  syncMapWithImage?: boolean;

  /**
   * Defines the anchor position for map synchronization when `syncMapWithImage` is enabled.
   * Determines where the current image location should appear within the map view relative to the center.
   * Options:
   * - `'center'` (Default): Centers the map directly on the current image.
   * - `'east'`: Positions the image on the **Right** side of the map (shifts map center West). Best for widgets docked on the **Left**.
   * - `'west'`: Positions the image on the **Left** side of the map (shifts map center East). Best for widgets docked on the **Right**.
   * - `'north'`: Positions the image at the **Top** of the map (shifts map center South). Best for widgets docked at the **Bottom**.
   * - `'south'`: Positions the image at the **Bottom** of the map (shifts map center North). Best for widgets docked at the **Top**.
   */
  syncMapPosition?: string;

  /**
   * @deprecated Retained for saved-app compatibility; coverage exploration is always enabled.
   * This value is no longer read by the runtime.
   */
  turboModeOnly: boolean;

  /**
   * If true, the Mapillary Vector Tile (green lines/dots) layer loads immediately upon map ready.
   * This value is no longer read by the runtime.
   */
  coverageLayerAlwaysOn: boolean;

  /**
   * @deprecated Retained for saved-app compatibility; image circles support point selection.
   */
  hideCoverageCircles?: boolean;

  /**
   * Optional Mapillary username to filter data by default.
   * Accessed in widget via: this.props.config.turboCreator
   */
  turboCreator?: string;

  /** Optional numeric Mapillary organization ID; locks the runtime organization field. */
  turboOrganization?: string;

  // Turbo Coverage Presets
  /**
   * Default start date filter for Turbo Mode coverage (ISO yyyy-mm-dd).
   * Pre-populates the start date input when the widget initialises.
   * Accessed in widget via: this.props.config.turboDefaultStartDate
   */
  turboDefaultStartDate?: string;

  /**
   * Default end date filter for Turbo Mode coverage (ISO yyyy-mm-dd).
   * Pre-populates the end date input when the widget initialises.
   * Accessed in widget via: this.props.config.turboDefaultEndDate
   */
  turboDefaultEndDate?: string;

  /**
   * Default panorama-only filter for Turbo Mode.
   * - `true`  → show only panoramic images
   * - `false` → show only non-panoramic images
   * - `undefined` / not set → show all (no filter)
   * Accessed in widget via: this.props.config.turboDefaultIsPano
   */
  turboDefaultIsPano?: boolean | null;

  /** Coverage travel preset. true = on foot, false = other travel, null = any. */
  turboDefaultOnFoot?: boolean | null;

  /** Optional HTTPS ArcGIS polyline layer or Overpass interpreter for coverage analysis. */
  coverageRoadEndpoint?: string;

  /** Use the public Overture STAC index and Parquet files when no custom endpoint is configured. */
  coverageOvertureInBrowser?: boolean;

  /**
   * If true, Turbo Mode coverage points are coloured by their capture year
   * when the widget first loads (pre-enables the "Color by Date" toggle).
   * Accessed in widget via: this.props.config.turboDefaultColorByDate
   */
  turboDefaultColorByDate?: boolean;

  /**
   * If true, the "Quality View" toggle button is shown in the control bar,
   * allowing users to color the coverage layer by image quality score.
   * Keep false (default) until the quality_score field is fully stable on Mapillary's end.
   */
  enableQualityView?: boolean;

  /**
   * If true, Mapillary symbol entries are hidden from the map legend.
   */
  hideLegend?: boolean;
  /** Opt-in controls; missing values are disabled for existing saved apps too. */
  enableNerfSite?: boolean;
  allowUserNerfChoice?: boolean;
  nerfSiteTitle?: string;
  nerfSiteLatitude?: string;
  nerfSiteLongitude?: string;
  nerfSiteUrl?: string;
  nerfSiteThumbnail?: string;
  nerfSiteVideo?: string;
  enableSolar?: boolean;
  enableElevationProfile?: boolean;

  /** Add World Elevation to a 3D map only when it has no terrain source. Default: false. */
  enable3DTerrain?: boolean;

  /**
   * If true, the info box (lat/lon, zoom, address) inside the viewer is hidden.
   */
  hideInfoBox?: boolean;

  /**
   * If true, the Mapillary "bearing" component (visual indicator of direction) is deactivated.
   */
  hideBearing?: boolean;

  /**
   * If true, the Mapillary "zoom" component (+/- buttons) is deactivated.
   */
  hideZoom?: boolean;

  /**
   * If true, the filter button (magnifying glass) inside the Turbo Mode controls is hidden.
   * This prevents users from changing the username/date filters.
   */
  hideTurboFilter?: boolean;

  /**
   * If true, the button to download the current high-res image is hidden.
   */
  hideImageDownload?: boolean;

  /**
   * If true, the Time Travel button (clock icon) is hidden even if historical data exists.
   */
  hideTimeTravel?: boolean;

  /**
   * If true, the Share button (network icon) is hidden.
   */
  hideShareButton?: boolean;

  /**
   * If true, hides the Lock Map Rotation button (only visible in 3D mode).
   */
  hideSyncHeadingButton?: boolean;

  /**
   * If true, hides the Center Map on Current Frame button.
   */
  hideCenterMapButton?: boolean;

  /** Hide the map-follow/Lock to image control without changing synchronization behavior. */
  hideMapFollowButton?: boolean;

  /**
   * If true, the Street Coverage Analysis, StreetGap, and Quality View features inside the InfoBox are hidden.
   */
  hideCoverageAnalysis?: boolean;

  /**
   * If true, the Point Cloud button in the image utility group is hidden.
   * Only visible in 3D map mode, hiding it has no effect in 2D.
   */
  hidePointCloud?: boolean;

  /**
   * Controls the visibility/availability of the Traffic Signs button and functionality.
   * Accessed in widget via: this.props.config.enableTrafficSigns
   */
  enableTrafficSigns: boolean;

  /**
   * Controls the visibility/availability of the Mapillary Objects (points) button and functionality.
   * Accessed in widget via: this.props.config.enableMapillaryObjects
   */
  enableMapillaryObjects: boolean;

  /**
   * 0 = Letterbox, 1 = Fill
   */
  renderMode?: number;

  /**
   * 0 = Default (Smooth), 1 = Instantaneous
   */
  transitionMode?: number;

  /**
   * Horizontal camera center (0 to 1). Default 0.5
   */
  cameraX?: number;

  /**
   * Vertical camera center (0 to 1). Default 0.5
   */
  cameraY?: number;
  /**
   * If true, enables console.log outputs for debugging.
   */
  debugMode?: boolean;

  /** Opt-in for tiled imagery comparisons; false preserves existing viewer loading. */
  imageTiling?: boolean;

  /**
   * Custom categories for field notes.
   * If not configured or empty, defaults to FIELD_NOTE_CATEGORIES.
   */
  fieldNoteCategories?: string[];
  sharedFieldNotesEnabled?: boolean;
  sharedFieldNotesUrl?: string;
  sharedFieldNotesReadUrl?: string;

  /**
   * Routing engine used by Capture Route.
   *
   * world:
   *   Esri World Route service.
   *   This is the recommended/default engine because
   *   the capture-route algorithm is developed against it.
   *
   * portal:
   *   Uses the route service advertised by the current
   *   ArcGIS Online / Enterprise portal.
   *
   * custom:
   *   Uses routingServiceUrl supplied by the Experience author.
   */
  routingEngine?: RoutingEngine;

  /**
   * Authentication used for the selected routing engine.
   *
   * auto:
   *   Prefer configured API key when available.
   *   Otherwise use/sign in with an ArcGIS user session.
   *
   * api-key:
   *   Require routingApiKey.
   *
   * user:
   *   Require ArcGIS user authentication.
   */
  routingAuthMode?: RoutingAuthMode;

  /**
   * ArcGIS API key used for Esri World Route.
   *
   * Intended mainly for public / anonymous Experiences.
   */
  routingApiKey?: string;

  /**
   * Custom ArcGIS Network Analyst Route service.
   *
   * Used only when routingEngine === "custom".
   */
  routingServiceUrl?: string;

  openSourceRoutingUrl?: string;

  /**
   * OSRM server selection.
   *
   * public:
   *   Uses the public OSRM demo endpoint.
   *
   * custom:
   *   Uses a self-hosted or third-party OSRM server.
   */
  osrmServerMode?: OSRMServerMode;

  /**
   * Custom OSRM base URL.
   *
   * Example:
   * https://routing.example.org
   *
   * Used only when osrmServerMode === "custom".
   */
  osrmServerUrl?: string;
}

export type IMConfig = ImmutableObject<Config>;
