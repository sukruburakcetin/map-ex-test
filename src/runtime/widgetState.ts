import type { DepthChoice, DepthReport, LassoOperation, LassoHeightSummary, LassoDepthSummary } from '../features/point-cloud/lassoProjection';
import type { CoverageAnalysisMeter } from '../features/coverage/coverageAnalysisMeter';
import type {
  CategoryDisplayMode,
  CategorySelection,
} from "../features/detections/categorySelection";
import type { TileCategoryId } from "../features/places/tileCategories";
import type { ExternalContributionSeed } from "../features/places/placeNote";
import type { Place } from "../features/places/placesModel";
import type { PlacesState } from "../features/places/PlacesController";
import type { React } from "jimu-core";
import type { JimuMapView } from "jimu-arcgis";
import type { PendingFieldNote } from "../features/field-notes/FieldNoteDraft";
import type { MeasurementPoint } from "../features/point-cloud/MeasurementViewerRenderer";
import type { MapSpriteStatus } from "../features/detections/MapSpriteLoading";
import type { DetectionNoteSelection } from "../features/detections/detectionNote";
import type {
  DetectionExplorerOptions,
  DetectionSummary,
} from "../features/detections/detectionExploration";
import type {
  NearbyImage,
  RouteData,
  AssociatedImage,
} from "../components/types";
import type {
  FieldNote,
  FieldNoteEditor,
  FieldNoteAttachments,
} from "../components/types";
import type { CaptureTravelMode } from "../utils/routingTypes";
/** Shared runtime state contract; feature views consume only their own presentation fields. */
export interface WidgetState {
  nerfHidden?: boolean;
  widgetTheme?: import("../styles/appearance").WidgetTheme;
  placesActive: boolean;
  placesAutoUpdate: boolean;
  placeNotePhase: "idle" | "capturing" | "picking";
  placesPanelOpen: boolean;
  placesTileCategory: TileCategoryId;
  placesSourceLoading: boolean;
  placesStatus: PlacesState;
  selectedPlace: Place | null;
  placesHoveredId: string | null;
  placesRevealRequest: number;
  placesShowLink: boolean;
  placesList: readonly Place[];
  placesCameraDistance: string | null;
  jimuMapView: JimuMapView | null;
  imageId: string | null;
  sequenceId: string | null;
  sequenceImages: {
    id: string;
    lat: number;
    lon: number;
    captured_at?: number;
  }[];
  lon: number | null;
  lat: number | null;
  isFullscreen: boolean;
  imagePlaybackActive?: boolean;
  address: string | null;
  state?: string; // e.g. 'OPENED' | 'CLOSED'
  visible?: boolean; // directly indicates visibility
  isLoading: boolean;
  availableSequences?: {
    sequenceId: string;
    images: {
      id: string;
      lon: number;
      lat: number;
    }[];
    _color?: number[];
    capturedAt?: string;
  }[];
  selectedSequenceId?: string;
  clickLon?: number;
  clickLat?: number;
  tilesActive?: boolean;
  trafficSignsActive?: boolean;
  objectsActive?: boolean;
  turboModeActive?: boolean;
  turboLoading?: boolean;
  turboUpdatingVisible?: boolean;
  coverageTilesUpdating?: boolean;
  qualityRedrawPending?: boolean;
  hoverPreviewLoading?: boolean;
  hoverPreviewSlow?: boolean;
  coverageHelpOpen?: boolean;
  nearbyFramesHintVisible?: boolean;
  sequenceRouteProgress?: string;
  sequenceRouteLoading?: boolean;
  coverageFrameResolving?: boolean;
  selectionImageOpen?: boolean;
  selectionError?: string;
  selectionRetryAt?: number;
  selectionCanRetry?: boolean;
  featuresLoading?: boolean; // traffic signs / objects tile fetch in progress
  coverageAnalysisOfferRegion?: boolean;
  coverageAnalysisOfferSmallerArea?: boolean;
  coverageAnalysisLoading?: boolean;
  coverageAnalysisProgress?: string;
  coverageAnalysisMeter?: CoverageAnalysisMeter;
  coverageResult?: import("../components/types").CoverageResult | null;
  coverageSegmentsVisible?: boolean;
  hiddenCoverageTiers?: import('../components/types').SegmentTier[];
  turboFilterStartDate?: string; // ISO yyyy-mm-dd
  turboFilterEndDate?: string; // ISO yyyy-mm-dd
  turboFilterOnFoot?: boolean;
  turboFilterIsPano?: boolean; // true = only panoramas, false = only non-panos, undefined/empty = no filter
  turboColorByDate?: boolean;
  qualityViewActive?: boolean;
  qualityLayers?: import("../utils/turboCoverageUtils").QualityLayers;
  selectedQualityBand?: import("../utils/turboCoverageUtils").QualitySelection;
  turboYearLegend?: {
    year: string;
    color: string;
  }[];
  zoomWarningMessage?: string;
  turboWarningAction?: "zoom" | "retry";
  turboWarningIsHelp?: boolean;
  trafficSignsSelectedCodes: CategorySelection;
  objectsSelectedCodes: CategorySelection;
  trafficSignsFilterValue: {
    value: string;
    label: string;
    iconUrl: string | null;
  };
  objectsFilterValue: {
    value: string;
    label: string;
    iconUrl: string | null;
  };
  filtersLoaded: boolean;
  showIntro: boolean;
  signDisplayMode?: CategoryDisplayMode;
  objectDisplayMode?: CategoryDisplayMode;
  signReduceOverlap?: boolean;
  objectReduceOverlap?: boolean;
  signLabels?: boolean;
  objectLabels?: boolean;
  signOpacity?: number;
  objectOpacity?: number;
  signSpriteScale?: number;
  objectSpriteScale?: number;
  minimapView?: __esri.MapView;
  noImageMessageVisible: boolean;
  turboFilterUsername: string;
  turboFilterOrganization: string;
  organizationName: {
    id: string;
    name: string;
  } | null;
  showTurboFilterBox: boolean;
  signSpritesStatus: MapSpriteStatus;
  objectSpritesStatus: MapSpriteStatus;
  trafficSignsOptions: Array<{
    value: string;
    label: string;
    iconUrl: string | null;
  }>;
  showTrafficSignsFilterBox: boolean;
  objectsOptions: Array<{
    value: string;
    label: string;
    iconUrl: string | null;
  }>;
  showObjectsFilterBox: boolean;
  currentZoom?: number;
  hasTimeTravel: boolean;
  isDownloading?: boolean;
  mapFeatureExportLoading?: boolean;
  selectedTurboYear?: string | null;
  showMinimap: boolean;
  minimapExpanded?: boolean;
  minimapCompact?: boolean;
  minimapCoverageHidden?: boolean;
  minimapPaused?: boolean;
  minimapHeadingUp?: boolean;
  detectionsActive: boolean;
  showAiTags: boolean;
  detectionExplorer: DetectionExplorerOptions;
  detectionSummary: DetectionSummary;
  isSharedState: boolean;
  imageTrayTab?: "nearby" | "object";
  selectedFeatureMetadata?: {
    id: string;
    name: string;
    firstSeen?: string | number;
    lastSeen?: string | number;
  };
  featureMetadataLoading?: boolean;
  featureMetadataError?: string;
  alternateImagesError?: string;
  alternateImages: AssociatedImage[];
  selectedFeatureLocation: {
    lat: number;
    lon: number;
  } | null;
  isFetchingAlternates: boolean;
  targetDetectionId: string | null;
  syncHeading: boolean;
  lockToImage: boolean;
  imageryRepresentative?: boolean;
  toastMessage?: React.ReactNode;
  isMeasureMode: boolean;
  measurementUnit: 'm' | 'ft';
  measurePoints: MeasurementPoint[];
  showCalibrationPanel: boolean;
  nudgeStep: number;
  pointCloudAutoPaused?: boolean;
  pointCloudPrevious?: boolean;
  pointCloudFollowImages?: boolean;
  cloudInspection?: {point:import('../utils/pointCloudUtils').PointCloudPoint;imageId:string};
  cloudAuto?: boolean;
  cloudGpu?: boolean;
  pointCloudAdaptive?: boolean;
  pointCloudSummary?: string;
  pointCloudIncomplete?: boolean;
  pointCloudExportLoading?: boolean;
  pointCloudLoading?: boolean;
  cloudStreaming?: boolean;
  pointCloudVisible?: boolean;
  pointCloudCatalog?: { imageId: string; entries: import("../utils/pointCloudUtils").PointCloudCatalogEntry[]; searching: boolean; partial: boolean };
  pointCloudSceneFocus?: { pending?: boolean; mode: 'photo' | 'selection' | 'cluster'; clusterKey?: string; lowHeight?: number; preview?: boolean; comparison?: import('../features/point-cloud/PointCloudMapLayer').PreviewComparison; showingOriginal?: boolean; pitchPreview?: boolean; heightPreview?: boolean; count: number };
  pointCloudAvailable?: boolean; // null = unknown, false = no sfm_cluster for this image
  pointCloudGroundMode: boolean;
  cloudShortcutsDisabled?: boolean;
  cloudDisplay: import('../features/point-cloud/pointCloudMapPolicy').CloudDisplay;
  pointCloudColorMode: import('../features/point-cloud/pointCloudMapPolicy').CloudColor;
  coverageRestore?: {
    area?: import('../features/point-cloud/pointCloudGeometry').CloudArea;
    image: string; scope: 'capture' | 'street' | 'area' | 'nearby'; length: number; width: number;
    source?: import('../utils/pointCloudUtils').PointCloudCatalogEntry;
  };
  cloudArea?: import('../features/point-cloud/pointCloudGeometry').CloudArea;
  pointCloudLength: number;
  pointCloudMaxLength: number;
  pointCloudActualLength: number;
  pointCloudWidth: number;
  pointCloudMaxWidth: number;
  pointCloudActualWidth: number;
  /** Toggles the SVG drawing overlay on the Mapillary viewer */
  isLassoMode: boolean;
  /** Array of 2D screen coordinates representing the user's drawn polygon */
  depthChoice?:DepthChoice;
  depthReport?:DepthReport;
  lassoDepth?: LassoDepthSummary;
  exportingLasso?: boolean;
  dimLasso?: boolean;
  sceneLasso?: boolean;
  lassoOperation?: LassoOperation;
  lassoSelectionCount?: number;
  lassoHeights?: LassoHeightSummary;
  lassoDepthPicking?: boolean;
  lassoPolygon: [number, number][];
  /** Maps the selected points to ArcGIS FeatureLayer ObjectIDs for highlighting */
  lassoSelectedObjectIds: number[];
  isSightMode: boolean;
  sightObserver: __esri.Point | null;
  sightTargets: __esri.Point[];
  isViewshedMode: boolean;
  nearbyImages?: NearbyImage[];
  nearbyFailure?: { imageId: string; expanded: boolean } | null;
  nearbyLoading?: boolean;
  nearbyStripOpen?: boolean;
  nearbyCanExpand?: boolean;
  isAnnotationMode: boolean;
  fieldNotes: FieldNote[];
  sharedNotesMessage?: string;
  fieldNoteEditor?: FieldNoteEditor | null;
  fieldNoteAttachments?: FieldNoteAttachments | null;
  pendingFieldNote: PendingFieldNote | null;
  viewerDetectionNote: DetectionNoteSelection | null;
  detectionNotePicking: boolean;
  detectionNoteCapturing: boolean;
  detectionWorkspaceDraft: ExternalContributionSeed | null;
  fieldNotesListOpen: boolean;
  isGeneratingRoute?: boolean;
  routeGenerationProgress?: {
    usedMinutes: number;
    budgetMinutes: number;
  } | null;
  routeData?: RouteData | null;
  isSolarMode: boolean;
  isElevationProfileActive?: boolean;
  routeStartPoint: [number, number] | null;
  routeEndPoint: [number, number] | null;
  routeSpareMinutes: number;
  routePickMode: "start" | "end" | null;
  routeTravelMode: CaptureTravelMode;
  routingEngineOverride: "world" | "osrm" | null;
}
