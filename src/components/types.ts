import type { SpriteThumbnail } from '../utils/spriteUtils';
import type { DepthChoice, DepthReport, LassoOperation, LassoHeightSummary, LassoDepthSummary, LassoDepthRange } from '../features/point-cloud/lassoProjection';
import type { CoverageAnalysisMeter } from '../features/coverage/coverageAnalysisMeter';
import type { CSSProperties } from 'react';
import type { CategorySelection } from '../features/detections/categorySelection';
import type { ImageInformationHost, InformationViewer } from '../features/image-information/ImageInformation';
import type { DetectionExplorerOptions, DetectionSummary } from '../features/detections/detectionExploration';
import type { RoutePreviewHost } from '../features/routing/RoutePreviewSimulation';
/** @file Shared prop types for Mapillary Explorer sub-components */

import { JimuMapView } from "jimu-arcgis";
import type {
  CaptureTravelMode
} from "../utils/routingTypes";

// Shared option shape (GlassSelect)
export interface FilterOption {
    /** Exact atlas/map category; labels are presentation only. */
    code?: string;
    value: string;
    label: string;
    iconUrl: string | null;
}

// Alternate image shape
export interface AlternateImage {
    id: string;
    detectionId: string;
    detectionBounds?: { x: number; y: number; width: number; height: number };
    detectionLabel?: string;
    thumbUrl: string;
    capturedAt: number;
    geometry: { type: "Point"; coordinates: [number, number] };
}

// Legend props
export interface LegendProps {
    turboModeActive: boolean;
    onClearCache: () => void;
    hasFieldNotes?: boolean;
}

export interface NearbyImage {
  computed_geometry?: { type: 'Point'; coordinates: [number, number] };
  computed_compass_angle?: number;
  compass_angle?: number;
  id: string;
  thumb_256_url: string;
  thumb_512_url: string;
  captured_at: number;
  geometry: { type: 'Point'; coordinates: [number, number] };
  creator?: { username: string };
}

export type FieldNoteStatus = 'open' | 'in_progress' | 'completed' | 'dismissed';
export const FIELD_NOTE_STATUSES = [
    { value: 'open', label: 'Open' }, { value: 'in_progress', label: 'In progress' },
    { value: 'completed', label: 'Completed' }, { value: 'dismissed', label: 'Dismissed' }
] as const;
export interface FieldNoteEditor {
    key: string; localId?: string; globalId?: string; url?: string;
    category: string; note: string; status: FieldNoteStatus; resolutionNote: string;
    baseline?: Record<string, any>; saving?: boolean; error?: string;
}
export interface FieldNote {
    /** Optional observation title; category is the fallback for legacy records. */
    title?: string;
    /** In-memory collaboration metadata; never implicitly saved to Local notes. */
    workspace?: { id: string; name: string; authorId: string; authorName?: string; authorLabel?: string; color: string; updatedAt?: string; legacyRisk?: string | null };
    status?: FieldNoteStatus;
    resolutionNote?: string;
    sharedGlobalId?: string;
    sharedLayerUrl?: string;
    sharedStatus?: 'saving' | 'shared' | 'failed';
    sharedError?: string;
    id: string;
    source: 'mapillary-detection' | 'manual';
    category: string;
    note: string;
    lon: number;
    lat: number;
    alt?: number;
    imageId: string | null;
    detectionId?: string;
    createdAt: number;
}

export const DEFAULT_FIELD_NOTE_CATEGORIES = [
    "Missing Sign",
    "Damaged Sign",
    "Damaged Sidewalk",
    "Pothole / Road Damage",
    "Streetlight Failure",
    "Illegal Encroachment",
    "Other"
] as const;

export const FIELD_NOTE_CATEGORIES = DEFAULT_FIELD_NOTE_CATEGORIES;

// InfoBox props
export interface InfoBoxProps {
  renderPointDetails?: (expand?:()=>void)=>import('react').ReactNode;
    playbackActive?: boolean;
  imageInformationHost?: ImageInformationHost;
  imageInformationViewer?: InformationViewer | null;
  imageInformationActive?: boolean;
  imageInformationMapView?: object;
  routePreviewHost?: RoutePreviewHost;
  detectionToolsRequest?: number;
  // visibility / config
  hideInfoBox?: boolean;
  // state
  imageId: string | null;
  address: string | null;
  currentZoom?: number;
  jimuMapViewZoom?: number;
  qualityViewType?: '2d' | '3d';
  sequenceImages: { id: string; lat: number; lon: number; captured_at?: number }[];
  turboModeActive?: boolean;
  turboColorByDate?: boolean;
  turboYearLegend?: { year: string; color: string }[];
  selectedTurboYear?: string | null;
  trafficSignsActive?: boolean;
  objectsActive?: boolean;
  detectionsActive: boolean;
  showAiTags: boolean;
  detectionExplorer?: DetectionExplorerOptions;
  detectionSummary?: DetectionSummary;
  onChangeDetectionExplorer?: (options:DetectionExplorerOptions)=>void;
  alternateImages: AlternateImage[];
  isFetchingAlternates: boolean;
  accessToken: string;
  // callbacks
  onYearLegendClick: (year: string) => void;
  mapFeatureExportLoading?: boolean;
  onDownloadFeatures: () => void;
  onToggleDetections: () => void;
  onToggleAiTags: () => void;
  onCloseAlternates: () => void;
  onSelectAlternateImage: (img: AlternateImage) => void;
  // coverage analysis
  coverageAnalysisOfferRegion?: boolean;
  coverageAnalysisOfferSmallerArea?: boolean;
  coverageAnalysisLoading?: boolean;
  coverageAnalysisProgress?: string;
  coverageAnalysisMeter?: CoverageAnalysisMeter;
  onCancelCoverageAnalysis?: () => void;
  coverageResult?: CoverageResult | null;
  coverageSegmentsVisible?: boolean;
  /** True when turbo layer is loaded and has features in the current view */
  turboPointsAvailable?: boolean;
  /** Minimum zoom level required for Turbo Mode; from ZOOM.TURBO_MIN */
  turboMinZoom?: number;
  /** If true, hides the coverage analysis button entirely */
  hideCoverageAnalysis?: boolean;
  onToggleCoverageSegments: () => void;
  hiddenCoverageTiers?: SegmentTier[];
  onToggleCoverageTier?: (tier: SegmentTier) => void;
  onRunCoverageAnalysis: () => void;
  onRunRegionalCoverageAnalysis?: () => void;
  onRetryFailedCoverageTiles?: () => void;
  onRunSmallerCoverageAnalysis?: () => void;
  onDismissCoverageResult: () => void;
  isSightMode?: boolean;
  obstacles?: {
    target?:string;customHeight?:number;setTarget?:(mode:string,height?:number)=>void;
    bridgeTrees?:boolean;toggleTrees?:()=>void;showSector?:boolean;toggleSector?:()=>void;
    showObserverLabel?:boolean;toggleObserverLabel?:()=>void;
    sectorRef?:(update?: (values?:number[])=>void)=>void;
    observerAtCurrentImage?:boolean;observerLabel?:string;buildingPercent?:number;inspect?:boolean;toggleInspect?:()=>void;retry?:()=>void;useImageObserver?:()=>void;progress?:import('../features/point-cloud/obstacleAnalysis').ViewshedWork;radius?:number;setRadius?:(radius:number)=>void;percent?:number;groundCoverage?:number;coverageMode?:boolean;setCoverageMode?:(active:boolean)=>void;visibleGapPercent?:number;enabled:boolean;objects:boolean;message?:string;toggle:(objects:boolean)=>void};
  sightObserver?: any | null;
  sightTargets?: any[];
  isViewshedMode?: boolean;
  onToggleViewshedMode?: () => void;
  onClearViewshed?: () => void;
  onToggleSightMode?: () => void;
  onClearSight?: () => void;
  pointCloudVisible?: boolean;
  pointCloudCatalog?: { imageId?: string; entries: import("../utils/pointCloudUtils").PointCloudCatalogEntry[]; searching: boolean; partial: boolean };
  onLoadRemainingPointCloud?: () => void;
  inspectSourceOrientation?: (key: string, photo?: boolean) => import('../features/point-cloud/pointCloudGeometry').SourceOrientation | undefined;
  onPreviewSourceHeight?: (restoreOnly?: boolean, pitch?: boolean, compare?: boolean) => void;
  onFocusPointCloudCluster?: (key: string) => void;
  pointCloudSceneFocus?: { pending?: boolean; mode: 'photo' | 'selection' | 'cluster'; clusterKey?: string; lowHeight?: number; preview?: boolean; comparison?: import('../features/point-cloud/PointCloudMapLayer').PreviewComparison; showingOriginal?: boolean; pitchPreview?: boolean; heightPreview?: boolean; count: number };
  pointCloudLassoCount?: number;
  depthChoice?:DepthChoice;
  depthReport?:DepthReport;
  lassoDepth?: LassoDepthSummary;
  hasLassoDrawing?: boolean;
  onLassoOperation?: (mode:LassoOperation)=>void;
  onUndoHide?:()=>void;
  onRedoHide?:()=>void;
  previewHidden?:boolean;
  onPreviewHidden?:(enabled:boolean)=>void;
  hiddenPointCount?:number;
  onRestoreArea?:(scene:boolean,done:(repeat?:boolean)=>void,radius?:number,action?:'restore'|'hide'|'select',continuous?:boolean)=>void | (()=>void);
  onRestoreHiddenPoints?:()=>void;
  onEditSession?:(action:'save'|'restore'|'delete')=>Promise<void>;
  onPickLassoSeed?:(scene:boolean,finish:(row?:number)=>void)=>void | (()=>void);
  onScanNoise?:(radius:number,minimum:number,cancelled:()=>boolean,connected?:boolean,seedRow?:number)=>Promise<{
    count:number;total:number;sizes?:readonly number[];
    stats?:(indices:readonly number[]|undefined,stop:()=>boolean,oriented?:boolean)=>
      ReturnType<typeof import('../features/point-cloud/lassoProjection').groupStats>;
    select:(indices?:readonly number[])=>boolean;
    preview?:(indices?:readonly number[],isolate?:boolean)=>void | (()=>void)
  }|undefined>;
  onHideLassoPoints?:()=>void;
  onFrameLasso?: ()=>void;
  dimLasso?: boolean;
  onDimLasso?: (enabled:boolean)=>void;
  exportingLasso?: boolean;
  cleanCropCount?:number;
  onExportCleanCrop?:(format:'csv'|'geojson'|'ply'|'las')=>void;
  onExportLasso?: (format:'csv'|'geojson')=>void;
  sceneLasso?: boolean;
  onLassoSurface?: (scene:boolean)=>void;
  onSceneLasso?: (mode:LassoOperation,done:()=>void,visibleOnly:boolean)=>void | (()=>void);
  onRedoLasso?: ()=>void;
  lassoRedoCount?: number;
  onRestoreLasso?: (id:number)=>void;
  outlineMode?: import('../features/point-cloud/lassoProjection').OutlineMode;
  onOutlineMode?: (mode:import('../features/point-cloud/lassoProjection').OutlineMode)=>void;
  onAllLassoVisibility?: (visible:boolean)=>void;
  onUndoLasso?: ()=>void;
  lassoHistory?: readonly import('../features/point-cloud/lassoProjection').LassoHistoryEntry[];
  onLassoVisibility?: (id:number, visible:boolean)=>void;
  lassoFeedback?: {mode:LassoOperation; before:number};
  lassoOperation?: LassoOperation;
  lassoSelectionCount?: number;
  footprintView?: __esri.SceneView;
  drawFootprint?: (view:__esri.SceneView, ring:[number,number][])=>void | (()=>void);
  lassoHeights?: LassoHeightSummary;
  lassoDepthPicking?: boolean;
  onToggleLassoDepthPick?: () => void;
  onDepthChoice?:(choice:DepthChoice,apply:boolean)=>void;
  onLassoDepthChange?: (range: LassoDepthRange) => void;
  onFocusPointCloudScene?: (mode: 'photo' | 'selection') => void;
  onClearPointCloudSceneFocus?: () => void;
  isMeasureMode?: boolean;
  measurementUnit?: 'm' | 'ft';
  onMeasurementUnit?: (unit: 'm' | 'ft') => void;
  measurementRows?: [string, string][];
  measurePoints?: Array<any>;
  onToggleMeasureMode?: () => void;
  onMeasurementFile?: (action: 'save' | 'restore' | 'delete' | 'csv' | 'geojson') => void;
  measurementEdit?: { endpoint?: 0 | 1; canUndo: boolean; revision: number; distances?: string[];
    checkSupport?: () => Array<{close:number;total:number;nearest:number|null;source?:number} | null> };
  onMeasurementAction?: (action: 0 | 1 | 'undo' | 'keep' | {open: number} | {remove: number}) => void;
  onClearMeasurement?: () => void;
  // [4.5.0 Update] Lasso Selection Tool
  /** Indicates if the user is currently drawing a selection polygon */
  isLassoMode?: boolean;
  /** Triggers the activation/deactivation of the lasso drawing state */
  onToggleLassoMode?: () => void;
  /** Clears the current lasso polygon and removes highlights from the 3D scene */
  onClearLasso?: () => void;
  showCalibrationPanel?: boolean;
  nudgeStep?: number;
  onToggleCalibrationPanel?: () => void;
  onJoystickNudge?: (axis: "x" | "y" | "z", direction: 1 | -1) => void;
  onResetCalibration?: () => void;
  onSetNudgeStep?: (step: number) => void;
  pointCloudAutoPaused?: boolean;
  pointCloudPrevious?: boolean;
  pointCloudLoading?: boolean;
  pointCloudAdaptive?: boolean;
  onPointCloudAdaptiveChange?: (enabled: boolean) => void;
  pointCloudSummary?: string;
  pointCloudIncomplete?: boolean;
  onRetryPointCloud?: () => void;
  pointCloudScope?: "capture" | "street" | "nearby" | "area";
  pointCloudSourceImageId?: string;
  onMaxCoverage?: () => void;
  canRestoreCoverage?: boolean;
  onExpandPointCloud?: () => void;
  onCapturePointCloud?: () => void;
  onFindNearbyPointCloud?: () => void;
  pointCloudFollowImages?: boolean;
  onPointCloudFollowImagesChange?: (enabled: boolean) => void;
  onCopyCoordinates?: (latitude: number, longitude: number) => void;
  pointCloudGroundMode?: boolean;
  cloudShortcutsDisabled?: boolean;
  onCloudShortcutsChange?: (enabled: boolean) => void;
  onToggleCloudGround?: () => void;
  onToggleCloudColor?: () => void;
  cloudDisplay?: import('../features/point-cloud/pointCloudMapPolicy').CloudDisplay;
  measurePhotoPoint?: (x:number,y:number,width:number,height:number,radius:number,
    assist?:{smart:boolean;preview?:(dx:number,dy:number,selected:boolean)=>void})=>void;
  inspectPhotoPoint?: (x:number, y:number, width:number, height:number, radius:number) => void;
  inspectPhotoHost?: HTMLElement | null;
  inspectPhotoImage?: string | null;
  changeCloudDisplay?: (patch: Partial<import('../features/point-cloud/pointCloudMapPolicy').CloudDisplay>, color?: import('../features/point-cloud/pointCloudMapPolicy').CloudColor) => void;
  enableLiveFocus?:()=>void;
  rendererHealth?:{liveBlocker?:string;status:string;points:number;resident:boolean;reason?:string;blocker:string;retry?:()=>void};
  cloudAuto?: boolean;
  cloudGpu?: boolean;
  changeCloudGpu?: (mode:'auto'|'layer'|'gpu')=>void;
  sampleCloudMotion?: (done:(report:string)=>void, hidden?:boolean) => () => void;
  frameCloud?: () => void;
  objectForms?:import('../features/point-cloud/objectForms').ObjectForms;
  objectFormsRevision?:number;
  frameObject?:()=>void;
  tomography?:import('../features/point-cloud/tomography').Tomography;
  replayScan?: () => void;
  scanPaused?: boolean;
  pointCloudColorMode?: import('../features/point-cloud/pointCloudMapPolicy').CloudColor;
  pointCloudCorridorPointCount?: number;
  cloudArea?: import('../features/point-cloud/pointCloudGeometry').CloudArea;
  pointCloudLength: number;
  pointCloudMaxLength: number;
  pointCloudActualLength: number;
  pointCloudWidth?: number;
  pointCloudMaxWidth?: number;
  pointCloudActualWidth: number;
  onWidthChange?: (width: number) => void;
  onGuidePreview?: (axis: 'length' | 'width', metres: number | null) => void;
  onCloudAreaChange?: (area: NonNullable<InfoBoxProps['cloudArea']>) => void;
  onLengthChange: (length: number) => void;
  pointCloudExportLoading?: boolean;
  onDownloadPointCloud?: (format?: "csv" | "ply" | "las") => void;
  // Quality View
  enableQualityView?: boolean;
  qualityViewActive?: boolean;
  onToggleQualityView: () => void;
  qualityLayers?: import("../utils/turboCoverageUtils").QualityLayers;
  selectedQualityBand?: import("../utils/turboCoverageUtils").QualitySelection;
  onQualityLayerToggle?: (layer: 'image' | 'sequence') => void;
  onQualityLegendClick: (band: "good" | "fair" | "poor" | "unscored") => void;
  nearbyImages?: NearbyImage[];
  nearbyLoading?: boolean;
  onSelectNearbyImage?: (id: string) => void;
  onHoverNearbyImage?: (img: NearbyImage | null) => void;
  nearbyCount?: number;
  nearbyStripOpen?: boolean;
  onToggleNearbyStrip?: () => void;
  fieldNotesCount?: number;
  isAnnotationMode?: boolean;
  fieldNotesListOpen?: boolean;
  onToggleAnnotationMode?: () => void;
  onToggleFieldNotesList?: () => void;
  isGeneratingRoute?: boolean;
  routeGenerationProgress?: { usedMinutes: number; budgetMinutes: number } | null;
  routeData?: RouteData | null;
  onGenerateRoute?: () => void;
  onClearRoute?: () => void;
  onDownloadRouteGPX?: () => void;
  enableSolar?: boolean;
  enableElevationProfile?: boolean;
  isSolarMode?: boolean;
  onToggleSolarMode?: () => void;
  onOpenSolarSettings?: (trigger: HTMLButtonElement) => void;
  isElevationProfileActive?: boolean;
  onToggleElevationProfile?: () => void;
  routeStartPoint?: [number, number] | null;
  routeEndPoint?: [number, number] | null;
  routeSpareMinutes?: number;
  routePickMode?: "start" | "end" | null;
  runtimeTravelMode?: CaptureTravelMode;
  onChangeRuntimeTravelMode?: ( mode: CaptureTravelMode ) => void;
  travelModeAvailability?: {
  drive: boolean;
  walk: boolean;
  bike: boolean;

  walkReason?: string;
  bikeReason?: string;
};
  onSetRoutePickMode?: (mode: "start" | "end" | null) => void;
  onChangeSpareMinutes?: (minutes: number) => void;
  runtimeRoutingEngine?: "world" | "osrm" | null;
  onChangeRuntimeRoutingEngine?: (engine: "world" | "osrm") => void;
  onResetRoutePoints?: () => void;
}

// FilterBar props
export interface FilterBarProps {
    loadDetectionThumbnails?: (kind: 'signs' | 'objects', codes: readonly string[], signal: AbortSignal) => Promise<ReadonlyMap<string, SpriteThumbnail>>;
    detectionAreaView?: __esri.MapView | __esri.SceneView;
    loadAreaDetectionCategories?: (kind: 'signs' | 'objects', signal: AbortSignal) => Promise<ReadonlySet<string> | null>;
    appearanceStyle?: CSSProperties;
    detectionLabelZoom?: number;
    signDisplayMode?: 'selected' | 'highlight';
    objectDisplayMode?: 'selected' | 'highlight';
    onDetectionDisplayModeChange?: (kind: 'signs' | 'objects', mode: 'selected' | 'highlight') => void;
    signReduceOverlap?: boolean;
    objectReduceOverlap?: boolean;
    onDetectionOverlapChange?: (kind: 'signs' | 'objects', reduce: boolean) => void;
    signLabels?: boolean;
    objectLabels?: boolean;
    onDetectionLabelsChange?: (kind: 'signs' | 'objects', enabled:boolean) => void;
    signOpacity?: number;
    objectOpacity?: number;
    onDetectionOpacityChange?: (kind: 'signs' | 'objects', opacity: number) => void;
    onDetectionDisplayReset?: (kind: 'signs' | 'objects') => void;
    signSpriteScale?: number;
    objectSpriteScale?: number;
    onSpriteScaleChange?: (kind: 'signs' | 'objects', scale: number) => void;
    // visibility
    showTurboFilterBox: boolean;
    showTrafficSignsFilterBox: boolean;
    showObjectsFilterBox: boolean;
    // turbo filter state
    turboFilterUsername: string;
    turboFilterOrganization: string;
    turboFilterStartDate?: string;
    turboFilterEndDate?: string;
    turboFilterIsPano?: boolean;
    turboFilterOnFoot?: boolean;
    onTurboTravelMethodChange?: (onFoot: boolean | undefined) => void;
    turboColorByDate?: boolean;
    turboModeActive?: boolean;
    // locked creator (from settings)
    turboCreator?: string;
    turboOrganization?: string;
    // options
    trafficSignsFilterValue: FilterOption;
    trafficSignsOptions: FilterOption[];
    objectsFilterValue: FilterOption;
    objectsOptions: FilterOption[];
    // callbacks - turbo
    onTurboUsernameChange: (val: string) => void;
    onTurboUsernameEnter: () => void;
    onTurboUsernameClear: () => void;
    onTurboOrganizationChange: (value: string) => void;
    onTurboOrganizationEnter: () => void;
    onTurboOrganizationClear: () => void;
    onTurboStartDateChange: (dateString: string) => void;
    onTurboEndDateChange: (dateString: string) => void;
    onTurboIsPanoChange: (val: boolean | undefined) => void;
    onTurboColorByDateChange: (val: boolean) => void;
    // callbacks - traffic signs / objects
    trafficSignsSelectedCodes?: CategorySelection;
    objectsSelectedCodes?: CategorySelection;
    onTrafficSignCategoriesChange?: (codes: CategorySelection) => void;
    onObjectCategoriesChange?: (codes: CategorySelection) => void;
    onTrafficSignsFilterChange: (selected: FilterOption) => void;
    onObjectsFilterChange: (selected: FilterOption) => void;
}

// SplashScreen props
export interface SplashScreenProps {
    folderUrl?: string;
    onDismiss?: () => void;
    showIntro: boolean;
    filtersLoaded: boolean;
}

// Street Coverage Analysis
export type SegmentTier = 'fresh' | 'aging' | 'stale' | 'none';
 
export interface CoverageResult {
  roadSource?: "overture";
  regionalTiles?: import("../features/coverage/regionalCoverage").RegionalCoverageTile[];
    coveredCount:    number;
    totalCount:      number;
    coveredKm:       number;
    remainingKm:     number;
    percentCovered:  number;
    /** Most-recent captured_at (ms) per segment, null if uncovered */
    segmentDates:    (number | null)[];
    /** Freshness tier per segment */
    segmentTiers:    SegmentTier[];
    freshCount: number;  freshKm: number;
    agingCount: number;  agingKm: number;
    staleCount: number;  staleKm: number;
    noneCount:  number;  noneKm:  number;
}

// ControlBar props
export interface ControlBarProps {
    signSpritesStatus?:'idle'|'loading'|'error';
    objectSpritesStatus?:'idle'|'loading'|'error';
    nerfActive?: boolean;
    onToggleNerf?: () => void;
    enablePlaces?: boolean;
    placesAvailable?: boolean;
    placesActive?: boolean;
    placesPanelOpen?: boolean;
    onTogglePlaces?: () => void;
    onTogglePlacesPanel?: () => void;
    // config flags
    hideTurboFilter?: boolean;
    enableTrafficSigns?: boolean;
    enableMapillaryObjects?: boolean;
    // state
    isFullscreen: boolean;
    tilesActive?: boolean;
    turboModeActive?: boolean;
    showTurboFilterBox: boolean;
    trafficSignsActive?: boolean;
    showTrafficSignsFilterBox: boolean;
    objectsActive?: boolean;
    showObjectsFilterBox: boolean;
    jimuMapView: JimuMapView | null;
    // coverage analysis
    coverageAnalysisLoading?: boolean;
  coverageAnalysisProgress?: string;
  coverageAnalysisMeter?: CoverageAnalysisMeter;
  onCancelCoverageAnalysis?: () => void;
    coverageResult?: CoverageResult | null;
    // callbacks
    onToggleFullscreen: () => void;
    onToggleTurboFilter: () => void;
    onToggleTrafficSigns: () => void;
    onToggleTrafficSignsFilter: () => void;
    onToggleObjects: () => void;
    onToggleObjectsFilter: () => void;
}

// Sequence shape
export interface SequenceInfo {
    sequenceId: string;
    images?: { id: string; lon: number; lat: number; }[];
    capturedAt?: string;
    _color?: number[];
}

// ImageUtilityGroup props
export interface ImageUtilityGroupProps {
    widgetThemePreference?: import("../styles/appearance").WidgetTheme;
    onWidgetThemeChange?(theme?: import("../styles/appearance").WidgetTheme): void;
    appearanceStyle?: CSSProperties;
    // config flags
    hideTimeTravel?: boolean;
    hideShareButton?: boolean;
    hideImageDownload?: boolean;
    hideSyncHeadingButton?: boolean;
    hideCenterMapButton?: boolean;
    hidePointCloud?: boolean;
    // state
    hasTimeTravel: boolean;
    isDownloading?: boolean;
    syncHeading: boolean;
    mapFollowEnabled?: boolean;
    hideMapFollowButton?: boolean;
    lockToImage?: boolean;
    onToggleImageLock?: () => void;
    is3D: boolean;
    imageId: string | null;
    sequenceImages: { id: string; lat: number; lon: number }[];
    pointCloudFollowImages?: boolean;
    onPointCloudFollowImagesChange?: (enabled: boolean) => void;
    pointCloudLoading?: boolean;
    pointCloudAdaptive?: boolean;
    onPointCloudAdaptiveChange?: (enabled: boolean) => void;
    pointCloudSummary?: string;
    pointCloudIncomplete?: boolean;
    onRetryPointCloud?: () => void;
    pointCloudAutoPaused?: boolean;
    pointCloudActive?: boolean;
    pointCloudVisible?: boolean;
    pointCloudAvailable?: boolean; // false = no sfm_cluster for this image
    // callbacks
    loadTimeTravelPreview?: (imageId: string, signal: AbortSignal, comparison?: import('../features/imagery/timeTravelPreview').SharedComparison) => Promise<import('../features/imagery/timeTravelPreview').TravelPreview>;
    sharedComparison?: import('../features/imagery/timeTravelPreview').SharedComparison;
    onOpenSharedComparison?(): void;
    onAddComparisonNote?(comparison: import('../features/imagery/timeTravelPreview').SharedComparison,
        point: {lon:number;lat:number}, title: string, description: string): boolean;
    onShareComparison?(comparison: import('../features/imagery/timeTravelPreview').SharedComparison): Promise<boolean>;
    onTimeTravel: (lat: number, lon: number, imageId: string) => void;
    onShare: () => void;
    onDownload: () => void;
    onToggleSyncHeading: () => void;
    onCenterMap: () => void;
    onTogglePointCloud: () => void;
}

// ROUTE OPTIMIZER TYPES

export interface RouteData {
    /*
     * Basic final route
     */
    distance: number;       // meters
    duration: number;       // seconds
    geojson: any;

    /*
     * Time budget
     */
    baselineDurationMinutes?: number;
    extraDurationMinutes?: number;
    requestedExtraMinutes?: number;

    /*
     * Final useful-road result
     */
    targetedLengthMeters?: number;
    coveredTargetLengthMeters?: number;
    usefulCoverageMeters?: number;

    /*
     * How much of the FINAL selected target network
     * was actually traversed by ArcGIS.
     */
    targetRealizationPercent?: number;

    /*
     * Useful coverage by coverage tier.
     *
     * These represent road covered by the final route
     * that was NOT already covered by baseline A → B.
     */
    incrementalNoneMeters?: number;
    incrementalStaleMeters?: number;

    /*
     * Final selected target diagnostics
     */
    selectedNovelTargetMeters?: number;
    selectedBaselineOverlapMeters?: number;

    /*
     * Segment realization
     */
    touchedSegmentCount?: number;
    fullyCoveredSegmentCount?: number;
    totalTargetSegmentCount?: number;

    /*
     * Final optimization metadata
     */
    selectedOpportunityCount?: number;
    selectedAnchorCount?: number;
    selectedCorridorWidthMeters?: number;

    selectionStopReason?:
        | "budget"
        | "anchor-cap"
        | "opportunity-cap"
        | "exhausted";

    /*
     * Legacy fields.
     *
     * Keep these for compatibility for now.
     */
    targetCoveragePercent?: number;
    capturedTargetLengthMeters?: number;
    totalTargetLengthMeters?: number;
    remainingTargetLengthMeters?: number;
    capturedSegmentCount?: number;
    totalSegmentCount?: number;
}

export interface FieldNoteAttachments {
    key: string; globalId: string; url: string; objectId: number;
    items: { id: number; name: string; size?: number; contentType?: string }[];
    busy?: boolean; error?: string; message?: string;
}

/** One camera capture associated with a selected map detection. */
export interface AssociatedImage {
    id: string;
    detectionId: string;
    detectionBounds?: { x: number; y: number; width: number; height: number };
    detectionLabel?: string;
    thumbUrl: string;
    capturedAt: number;
    geometry: { type: "Point"; coordinates: [number, number] };
}
