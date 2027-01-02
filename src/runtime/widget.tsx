import { nerfCatalog, type NerfCatalogSite } from '../features/nerf/nerfCatalog';
import { fetchNerfRelatedImages, nerfRelatedImageIds } from '../features/nerf/nerfRelated';
import { findNerfNearbyImages } from '../features/nerf/nerfNearby';
import { attachNerfHoverPreview } from '../features/nerf/nerfHoverPreview';
import { showNerfMarkerChoices } from '../features/nerf/nerfMarkerChoices';
import { openNerfPlayer } from '../features/nerf/nerfPlayer';
import { configuredNerfSite, loadNerfMarkerThumbnail } from '../features/nerf/nerfSite';
import { resizeForBrowserFullscreen, resizeForWindow } from '../features/lifecycle/viewerResize';
import { transitionFullscreen } from '../features/lifecycle/fullscreenTransition';
import { cleanupWidgetEnvironment, unmountWidget, type WidgetTeardownHost } from '../features/lifecycle/widgetTeardown';
import { reconcileWidgetUpdate, type WidgetUpdateHost } from '../features/lifecycle/widgetUpdate';
import { mountWidget, disposeWidgetStartup, type WidgetStartupHost } from '../features/lifecycle/widgetStartup';
import { CaptureAvailability, openSequence, type SequenceOpeningHost, type OpeningState } from '../features/imagery/sequenceOpening';
import { bindViewerEvents, type ViewerEventsHost } from '../features/imagery/viewerEventBinding';
import { briefPanoramaTilt, panoramaOrbitOffset, panoramaSceneHeading, sceneHeadingChanged } from '../features/imagery/panoramaSceneOrientation';
import type { ViewerImageTrackingHost } from '../features/imagery/viewerImageTracking';
import { bindDetectionHover, type DetectionHoverHost } from '../features/detections/detectionHover';
import { createMapHoverHandler, type MapHoverHost } from '../features/navigation/mapHoverDispatch';
import { dispatchMapClick, type MapClickHost, type PreparedMapClick } from '../features/navigation/mapClickDispatch';
import { ActiveViewTransfer, type ActiveViewTransferHost, type ActiveViewAttachmentHost } from '../features/navigation/ActiveViewTransfer';
import { restoreActiveView, restoreSharedStateWhenReady, type ActiveViewStartupHost } from '../features/navigation/activeViewStartup';
import { executeCaptureRoute, type CaptureRouteExecutionHost } from '../features/routing/executeCaptureRoute';
import { coverageZoneProperties } from "../features/coverage/coverageZoneProperties";
import { ZoomWarningTimer } from "../features/coverage/ZoomWarningTimer";
import { downloadImageFile } from "../features/imagery/downloadImageFile";
import { selectedImageZoomTarget, zoomToImagesTarget } from "../features/navigation/zoomToImagesTarget";
import { readSceneTrial, readFreezeTrial, hideTrialCoverage, SequenceDiagnostics, type TileOwner } from "../features/imagery/SequenceDiagnostics";
import { fetchCoverageTile } from "../features/coverage/coverageTileTransport";
import { centralCoverageTiles, CoverageTilePrefetch } from "../features/coverage/coverageTilePrefetch";
import { waitForCoverageReady, watchCoverageTileUpdates } from "../features/coverage/coverageReadiness";
import { PendingCoverageHover, geographicLimits, geographicCandidate } from "../features/coverage/PendingCoverageHover";
import { HoverAnchorProjection } from "../features/imagery/HoverAnchorProjection";
import { CurrentImageBearing } from "../features/imagery/CurrentImageBearing";
import { streetBearing } from "../features/point-cloud/streetBearing";
import { waitForSequencePaint } from "../features/imagery/sequencePaint";
import { StationaryUrlBindings } from "../features/navigation/StationaryUrlBindings";
import { TurboViewBindings } from "../features/coverage/TurboViewBindings";
import { ViewZoomBindings } from "../features/navigation/ViewZoomBindings";
import type { WidgetState as State } from "./widgetState";
import { ViewerSurface, showsOpening } from "../components/ViewerSurface";
import { PointCloudProgressToast } from "../components/PointCloudProgressToast";
import { FullscreenViewer } from "../components/FullscreenViewer";
import { ImageTray } from "../features/imagery/ImageTray";
import { buildMinimapViewOptions } from "../features/minimap/minimapViewOptions";
import { createMinimapClickHandler } from "../features/minimap/minimapSelection";
import { buildMinimapLayers } from "../features/minimap/minimapLayers";
import { resolveMinimapBasemap } from "../features/minimap/minimapBasemap";
import { renderCaptureRouteGraphics } from "../features/routing/captureRouteRenderer";


import { planRuntimeRoutingEngineChange, planRuntimeTravelModeChange } from "../features/routing/runtimeRoutingSettings";
import { discoverPortalRoutingService, isRoutingAuthenticationFailure } from "../features/routing/routingAuthentication";
import { createRoutePointGraphic } from "../features/routing/routePointGraphic";
import { createCaptureProvider } from "../features/routing/captureProviderFactory";
import { resolveCaptureRoutingProvider, type ResolvedRoutingProvider } from "../features/routing/routingProviderResolution";














import { type CaptureRoutePreparationHost } from "../features/routing/captureRoutePreparation";
import { scoreCaptureTargets } from '../features/routing/captureRouteScoring';
import { DetectionLayerController } from '../features/detections/DetectionLayerController';
import { RouteGeneration } from '../features/routing/RouteGeneration';
import { OwnedMapResources } from '../features/map-graphics/OwnedMapResources';
import { type CategoryDisplayMode, categoryMatcher, selectedCategoryCodes, type CategorySelection, type MapCategoryFilter } from '../features/detections/categorySelection';
import { placesSourceKey, placesSourceKind } from '../features/places/placesSource';
import { PortalPlacesSource } from '../features/places/PortalPlacesSource';
import { placesApiEndpoints } from '../features/places/placesApi';
import type { CoverageTouchHover } from '../features/coverage/CoverageTouchHover';
import type { CoverageHoverResume } from '../features/coverage/CoverageHoverResume';
import { hoverBearingImageId, HoverBearingHintCache } from '../features/imagery/hoverBearingTarget';
/** @jsx jsx */
/** @jsxFrag React.Fragment */
import { OwnedMessage } from '../i18n/WidgetLocale';
import { enterprisePopupContent } from '../i18n/enterprisePopup';
import { englishPresentation } from '../i18n/PresentationText';
import type { LocaleValue } from '../i18n/WidgetLocale';
import type { MessageKey } from '../i18n/messages';
import { en } from '../i18n/messages';
import { message } from '../i18n/core';
import { LocaleContent, WidgetLocaleProvider } from '../i18n/WidgetLocale';
import { rankPlaceImagery, facePlaceInPanorama, placeImageryBbox, PlaceImagery } from '../features/places/nearbyPlaceImagery';
import { PlaceImageryCache } from '../features/places/PlaceImageryCache';
import { PlacesCoordinator } from "../features/places/PlacesCoordinator";
import { PlacesVectorLayer } from "../features/places/PlacesVectorLayer";
import { isTileCategory, TileCategoryId } from '../features/places/tileCategories';
import { tilePlace, normalizeTilePlaces } from "../features/places/tilePlace";
import { tilePlacePreferenceKey, readTilePlacePreferences, saveTilePlacePreferences } from '../features/places/placePreferences';
import { paddedPlacesExtent } from '../features/places/publishedPlacesExtent';
import { placeCameraDistanceLabel } from '../features/places/placeListUtils';
import type { SelectedPlaceProps } from '../components/SelectedPlaceCard';
import { PlaceNoteReview } from '../features/places/PlaceNoteReview';
import type { PlaceNoteDestination, PlaceNoteOptions, PlaceNoteImageContext, PlaceContributionSeed } from '../features/places/placeNote';
import type { PlaceListOrigin } from '../features/places/placeListUtils';
import { PlacesOverlay } from "../features/places/PlacesOverlay";
import { Place } from "../features/places/placesModel";
import { createOvertureRoadReader, fetchOvertureRoads } from "../features/coverage/fetchOvertureRoads";
import { CoverageAnalysisRun } from "../features/coverage/CoverageAnalysisRun";
import { widgetSpriteUrls } from '../utils/widgetSpriteUrls';
import { readBoundedResponse } from '../utils/readBoundedResponse';
import { React, AllWidgetProps, jsx, getAppStore } from "jimu-core";
import { JimuMapViewComponent, JimuMapView, loadArcGISJSAPIModules, MapViewManager } from "jimu-arcgis";
import ReactDOM from "react-dom";
import * as webMercatorUtils from "esri/geometry/support/webMercatorUtils";
import { PbfReader as Pbf } from "pbf";
import { VectorTile } from "@mapbox/vector-tile";
import { objectNameMap } from "../utils/mapillaryObjectNameMap";
import * as Icons from "../components/Icons";
import { overrideStyles } from "../styles/widgetOverrides";
import * as widgetLayout from "../styles/widgetLayout";
import * as appearance from "../styles/appearance";
import {
  LAYER_IDS,
  TILE_URLS,
  GRAPH_API,
  ZOOM,
  LIMITS,
  CACHE_KEYS,
  SHARE_PARAMS,
  TIMING,
  DEFAULT_FILTER_LABELS,
  POINT_CLOUD_CONFIG,
  FIELD_NOTE_CONFIG,
  CAPTURE_ROUTE_CONFIG,
} from "../utils/constants";
import {
  distanceMeters,
  calculateBearing,
  createConeGeometry,
  debounce as debounceUtil,
  formatTrafficSignName,
  buildCoverageDisplayPaths,
  lonLatToWebMercator,
} from "../utils/geoUtils";
import { nativeCoverageStyle, type CoverageQualityBand } from "../features/coverage/nativeCoverageStyle";
import { nativeHighlightIndex, orderCoverageLayers, replaceNativeCoverage } from "../features/coverage/nativeCoverageLayers";
import { organizationFilterId } from "../utils/organizationFilter";
import { OrganizationNameLookup } from "../features/coverage/organizationNameLookup";
import { ChaseCamera, FollowPoses, cameraFrame, sectorHeading, alignedView, type LivePose } from '../features/point-cloud/livePhotoFocus';
import { followCenter, pointCloudNeighbors, sourceCameraPath, enuToWgs84, discoverPointCloudCatalog, clusterKey, loadPointCloud, PointCloudClusterCache, diffPointCloudFeatures, summarizePointCloud, pointCloudDisplayExpression, buildPointCloudPly, buildPointCloudLas } from "../utils/pointCloudUtils";
import { PointCloudAdaptiveDisplay } from '../features/point-cloud/PointCloudAdaptiveDisplay';
import { NativeTileHighlightCache } from "../features/coverage/NativeTileHighlightCache";
import { TileSequenceHighlights } from "../features/coverage/TileSequenceHighlights";
import { SharedTileRequests } from "../features/coverage/SharedTileRequests";
import { SequenceTileIndex } from "../features/coverage/SequenceTileIndex";
import { BackgroundRequestQueue } from "../features/imagery/BackgroundRequestQueue";
import { SequencePerformance } from "../features/imagery/SequencePerformance";
import { sequenceRouteMemoryStats } from "../features/imagery/sequenceMemoryBudget";
import { ActiveSequenceOverlay } from '../features/imagery/ActiveSequenceOverlay';
import { ClickRippleAnimations } from '../features/map-graphics/ClickRippleAnimations';
import { NativeCurrentImageMarker } from '../features/map-graphics/NativeCurrentImageMarker';
import { ScreenDirectionCone } from '../features/map-graphics/ScreenDirectionCone';
import { CurrentImagePresentationOwner } from '../features/map-graphics/CurrentImagePresentationOwner';
import { SelectionPulse, renderedGroundPoint } from '../features/map-graphics/SelectionPulse';
import { capConeFootprint } from "../features/map-graphics/capConeFootprint";
import { projectedConeRadius } from "../features/map-graphics/projectedConeRadius";
import { coneDisplayRadius } from "../features/map-graphics/coneDisplayRadius";
import { CameraConeGraphics } from '../features/map-graphics/CameraConeGraphics';
import { ExplorerLayerControls, type ExplorerLayerRole } from '../features/map-graphics/ExplorerLayerControls';
import { MapSymbolLegend } from '../features/map-graphics/MapSymbolLegend';
import { syncBrowserUrl, copyBrowserShareLink } from '../features/navigation/browserUrlState';
import type { BrowserUrlStateHost, BrowserShareLinkHost } from '../features/navigation/browserUrlState';
import { readSharedLinkParameters, restoreSharedMapCamera, restoreSharedViewerBearing, switchSharedMapView } from '../features/navigation/sharedLinkRestoration';
import type { SharedViewerBearingHost } from '../features/navigation/sharedLinkRestoration';
import { HoverArtwork, needsHoverBearingMetadata, mergeHoverBearingMetadata, hoverPreviewBearing } from '../features/imagery/hoverBearingMetadata';
import { HoverBearingSector } from '../features/map-graphics/HoverBearingSector';
import { DirectionHoverMarker } from '../features/map-graphics/DirectionHoverMarker';
import { DirectionHoverDiscovery } from '../features/imagery/DirectionHoverDiscovery';
import { skipUnavailableSequenceFrames, stopSequencePlayback } from '../features/imagery/playbackRecovery';
import type { PlaybackRecoveryHost } from '../features/imagery/playbackRecovery';
import { PlaybackBindings } from '../features/imagery/PlaybackBindings';
import type { PlaybackBindingsHost } from '../features/imagery/PlaybackBindings';
import { DirectionHoverBindings } from '../features/imagery/DirectionHoverBindings';
import { SolarMapOverlay } from '../features/solar/SolarMapOverlay';
import { SolarViewerRenderer } from '../features/solar/SolarViewerRenderer';
import { SolarSceneLighting } from '../features/solar/SolarSceneLighting';
import { SceneTerrainController } from '../features/elevation/SceneTerrainController';
import { ElevationProfileController } from '../features/elevation/ElevationProfileController';
import { CoverageSelectionTargets } from '../features/coverage/CoverageSelectionTargets';
import { nativeCoverageOffsetMeters, nativeCoverageSourceFootprint } from '../features/coverage/nativeCoverageAlignment';
import { nativeImageAnchor } from '../features/coverage/nativeImageAnchor';
import { NativeCoverageAlignmentDiagnostic } from '../features/coverage/NativeCoverageAlignmentDiagnostic';
import { localGroundModel, localGroundColor, photoAnchorSample, filterPointCloudCorridor, pitchTransform, supportedPitch, inspectSourceOrientation, pointCloudCorridorBasis, preparePointCloudMapGeometry } from '../features/point-cloud/pointCloudGeometry';
import { ScanReveal, readScanMode, saveScanMode } from '../features/point-cloud/scanReveal';
import { ObstacleAnalysis } from '../features/point-cloud/obstacleAnalysis';
import { SemanticController } from '../features/point-cloud/semanticController';
import {Tomography} from '../features/point-cloud/tomography';
import { treeDiagnostics,ObjectForms,clipPoint,frameCenter,type MapLabelPoint,type DetectionFrame } from '../features/point-cloud/objectForms';
import { createEnhancedPass } from '../features/point-cloud/edlPostProcess';
import { ENABLE_ENHANCED_POINT_CLOUD, CLOUD_DEFAULT, cloudRoles, distanceColor, styledCloudRenderer, pointCloudMapRenderer } from '../features/point-cloud/pointCloudMapPolicy';
import { LocalNoteCollection } from '../features/field-notes/LocalNoteCollection';
import { showLocalNotesClearedFeedback } from '../features/field-notes/LocalNoteCollectionFeedback';
import { FieldNoteDraft } from '../features/field-notes/FieldNoteDraft';
import { showFieldNoteDraftFeedback } from '../features/field-notes/FieldNoteDraftFeedback';
import { PointCloudAnnotationPicker } from '../features/field-notes/PointCloudAnnotationPicker';
import { PointCloudHitRouting } from '../features/point-cloud/PointCloudHitRouting';
import type { PointCloudHitGeometry } from '../features/point-cloud/PointCloudHitRouting';
import { PointCloudTools } from '../features/point-cloud/PointCloudTools';
import { showPointCloudToolFeedback } from '../features/point-cloud/PointCloudToolFeedback';
import { PointCloudLifecycle } from '../features/point-cloud/PointCloudLifecycle';
import { PointCloudResultApplication } from '../features/point-cloud/PointCloudResultApplication';
import { showPointCloudLoadedFeedback, showPointCloudProgressFeedback } from '../features/point-cloud/PointCloudResultFeedback';
import { PointCloudCrop } from '../features/point-cloud/PointCloudCrop';
import { PointCloudExport } from '../features/point-cloud/PointCloudExport';
import { showPointCloudExportFeedback } from '../features/point-cloud/PointCloudExportFeedback';
import { PointCloudCalibration } from '../features/point-cloud/PointCloudCalibration';
import { PointCloudKeyboard } from "../features/point-cloud/PointCloudKeyboard";
import { PointCloudRings } from '../features/point-cloud/PointCloudRings';
import { PointCloudViewshed, observerScreen } from '../features/point-cloud/PointCloudViewshed';
import { PointCloudSight } from '../features/point-cloud/PointCloudSight';
import { PointCloudLasso } from '../features/point-cloud/PointCloudLasso';
import { pointCloudFocusExpression } from '../features/point-cloud/pointCloudSceneFocus';
import { cloudEditSnapshot, bindCloudDrawing, isolatedCloudRows, filterStrokeDepth, type DepthChoice, brushProbe, workerPhotoLasso, lassoCrossings, sceneStrokeMoved, sceneOutlineLayer, drawSceneStroke, lassoModes, LassoSelections, groupStats, lassoSpatialStats, lassoHeightDistribution, selectLassoIndices, pickLassoDepth, type LassoDepthCandidate, type LassoDepthRange } from '../features/point-cloud/lassoProjection';
import { PointCloudMeasurement, measurementDetails, parseMeasurements, measurementFile } from '../features/point-cloud/PointCloudMeasurement';
import { PointCloudAcquisition } from '../features/point-cloud/PointCloudAcquisition';
import type { PointCloudLoadSession, PointCloudScope } from '../features/point-cloud/PointCloudAcquisition';
import { PointDetailsCard } from '../features/point-cloud/PointDetailsCard';
import { startTrial, trialBuffers, prepareResident } from '../features/point-cloud/CloudGpuTrial';
import { PointCloudMapLayer } from '../features/point-cloud/PointCloudMapLayer';
import { PointCloudViewerRenderer } from '../features/point-cloud/PointCloudViewerRenderer';
import type { PointCloudResult, PointCloudPoint } from "../utils/pointCloudUtils";
import { decodeVegetationMasks, decodeAndNormalizeGeometry, getDetectionColor } from "../utils/mapillaryDetections";
import { YEAR_COLOR_PALETTE } from "../utils/mapillaryRenderers";
import { paintDetectionIcon, detailedDetectionIcon, loadSpriteMetadata, deferredSpriteThumbnails, resolveSpriteSheet, type SpriteThumbnail } from "../utils/spriteUtils";
import { Viewer, OutlineTag, PolygonGeometry, geodeticToEnu, RenderPass, type ViewerImageEvent } from "mapillary-js";
import { PanoramaDetectionLabels } from '../features/detections/PanoramaDetectionLabels';
import { MapSpriteLoading } from '../features/detections/MapSpriteLoading';
import { createNoteObjectChoice } from '../features/detections/NoteObjectChoice';
import { attachmentMetadata, captureDetectionCrop, storeDetectionCrop, readDetectionCrop, deleteDetectionCrop } from '../features/detections/detectionImageAttachment';
import { validDetectionNoteLocation, mappedDetectionLocation } from '../features/detections/detectionNote';
import type { DetectionNoteDestination } from '../features/detections/detectionNote';
import type { DetectionPreviewLoader } from '../features/detections/detectionPreview';
import { defaultDetectionExplorer, detectionGroup, showDetection } from '../features/detections/detectionExploration';
import type { DetectionExplorerOptions, DetectionSummary } from '../features/detections/detectionExploration';
import "mapillary-js/dist/mapillary.css";
import { COVERAGE_POSITION_BATCH_SIZE, resolveCoveragePositions } from '../features/coverage/coverageProcessedPositions';
import { IMAGE_INFORMATION_FIELDS, normalizeImageInformation, viewerImageInformation, imagePosition, type ImagePosition, type InformationViewer, type ImageInformationHost } from '../features/image-information/ImageInformation';
import { InfoBox } from "../components/InfoBox";
import { followMapImage2D, shouldRecenterImage } from "../features/imagery/imageFollowPolicy";
import { sceneFollowCamera } from '../features/imagery/sceneFollowCamera';
import { FilterBar } from "../components/FilterBar";
import { SplashScreen } from "../components/SplashScreen";
import { ControlBar } from "../components/ControlBar";
import { ImageUtilityGroup } from "../components/ImageUtilityGroup";
import type { FilterOption, NearbyImage, AssociatedImage } from "../components/types";
import { FieldNote, FieldNoteAttachments } from "../components/types";
import { FieldNotesOverlay } from "../features/field-notes/FieldNotesOverlay";

import type { RouteTargetSegment } from "../utils/routeOptimizer";
import type { RoutingProvider, CaptureTravelMode } from "../utils/routingTypes";
import type { RoutingEngine } from "../config";
import { coverageQualityBand, visibleQualityStyle, regionalQualityStyle, toggleQualityBand, type QualitySelection, TURBO_LIMITS, TurboSpatialIndex, TurboIndexCache, TurboTileCache, turboTiles, visitTurboImageLayer, turboPointMatches, turboTileStyle, turboFootprintBboxes, TurboMetadataCache, detectionThumbnailBounds } from "../utils/turboCoverageUtils";
import { CoverageGuide, type CoverageGuideStatus } from "../features/coverage/CoverageGuide";
import type { TurboBbox, TurboFilters, TurboPoint } from "../utils/turboCoverageUtils";
import { coverageTileDistanceLowerBound, findNearbySequenceFrame } from "../features/coverage/nearbySequenceFrame";
import { CoverageFrameLookup, coverageFrameKey } from "../features/coverage/CoverageFrameLookup";
import { RepresentativeWorker } from "../features/coverage/RepresentativeWorker";
import { RepresentativePickCache } from "../features/coverage/RepresentativePickCache";
import { DelayedHoverStatus } from "../features/imagery/DelayedHoverStatus";
import { hasDecodedHoverImage, clearImageryHoverCardCache, hideImageryHoverCard, renderImageryHoverCard, positionImageryHoverCard, visibleImageryHoverId } from "../features/imagery/hoverCard";
import { panoramaPlaceCenter } from "../features/places/panoramaPlaceCenter";
import { fetchGraphJson, graphRequest, graphSnapshot, graphCooldownActive, resetGraphStats } from '../services/mapillary/graphJson';
import { queryEnterpriseNotesPage } from '../features/field-notes/enterpriseList';
import { matchesEnterpriseLayerUrl, resolveEnterpriseNotesEndpoint } from '../features/field-notes/enterpriseEndpoint';
import { buildEnterpriseNoteAttributes } from '../features/field-notes/enterpriseAttributes';
import { assertEnterpriseNoteUnchanged, buildEnterpriseNoteEditAttributes } from '../features/field-notes/enterpriseEdit';
import { prepareCurrentImageAttachment } from '../features/field-notes/attachmentFiles';
import { uploadEnterpriseNoteAttachment } from '../features/field-notes/enterpriseAttachmentUpload';
import { WorkspaceLocationPicker } from '../features/community-notes/WorkspaceLocationPicker';
import type { WorkspaceLocationRequest } from '../features/community-notes/WorkspaceLocationPicker';
import { FieldNoteMap } from '../features/field-notes/FieldNoteMap';
import { FieldNoteFiles } from '../features/field-notes/FieldNoteFiles';
import { showFieldNoteFileFeedback } from '../features/field-notes/FieldNoteFileFeedback';
import { startNoteHighlight } from '../features/field-notes/nativeNoteHighlight';
import { buildLocalNoteGraphic, buildNoteSymbol } from '../features/field-notes/mapGraphic';
import { PendingNoteMarker } from '../features/field-notes/PendingNoteMarker';
import { createFieldNoteViewerRenderer } from '../features/field-notes/viewerRenderer';
import { selectViewerFieldNotes } from '../features/field-notes/viewerSelection';
import type { EnterpriseNotesLoader } from '../features/field-notes/enterpriseList';
import { applySharedComparison, comparisonNoteAttachment, createTimeTravelPreviewLoader, readSharedComparison, type SharedComparison } from '../features/imagery/timeTravelPreview';
import { TimeTravelAvailability, type TravelImage } from '../features/imagery/timeTravel';
import { CachedSequencePreview } from '../features/imagery/CachedSequencePreview';
import { copyCoordinates } from '../services/browser/coordinateClipboard';
import { clickedLocationPointProperties, legacySequencePointProperties } from '../features/map-graphics/pointMarkerProperties';
import { updateSequenceProfile, type SequenceProfileHost } from '../features/elevation/updateSequenceProfile';
import { mapCenteredFeedback, headingSyncFeedback } from '../features/navigation/NavigationFeedback';
import { navigationFeedbackStyle, recoveryFeedbackStyle } from '../styles/navigationFeedback';
import { updateSolarModel, type SolarModelHost } from '../features/solar/updateSolarModel';
import { toggleSolarMode, type SolarModeHost } from '../features/solar/solarMode';
import { toggleProfileMode, type ProfileModeHost } from '../features/elevation/profileMode';
import { ArcGISModuleInitialization } from '../services/arcgis/ArcGISModuleInitialization';
import { ToastNotifications } from '../features/notifications/ToastNotifications';
import { ReverseAddressEnrichment } from '../features/imagery/ReverseAddressEnrichment';
import { resolveCreatorId } from '../features/coverage/creatorLookup';
import { buildLassoFile, buildPointCloudCsv } from '../features/point-cloud/csvExport';
import { downloadCaptureRouteGPX } from '../features/routing/gpxExport';
import { restoreLocalNotes, persistLocalNotes } from '../features/field-notes/localPersistence';
import { objectDateNotice, lookupImageDetection } from '../features/detections/metadata';
import { findSequenceCandidates } from '../features/imagery/sequenceCandidates';
import { SequenceDemandData } from '../features/imagery/SequenceDemandData';
import { fetchSequenceCoordinates, readCachedSequenceCoordinates } from '../features/imagery/sequenceCoordinates';
import { LiveSequenceFrames, LatestFrameDetails, LIVE_SEQUENCE_LIMITS, yieldSequenceWork } from '../features/imagery/LiveSequenceFrames';
import { SharedSequenceRequests } from '../features/imagery/sharedSequenceRequests';
import { sequenceCacheStore } from '../features/imagery/sequenceCacheStore';
import { NearbyImageDiscovery } from '../features/imagery/nearbyDiscovery';
import { NearbyImageSelection } from '../features/imagery/NearbyImageSelection';
import { NearbyImageHighlight, nearbyImagePose } from '../features/imagery/nearbyHighlight';
import type { SequenceCoordinate, SequenceProgress } from '../features/imagery/sequenceCoordinates';

interface CoverageZoomDiscovery {
  coverageSeen?: boolean;
  image?: { id: string; sequenceId: string; geometry: __esri.Point };
}

// Native select popups can extend beyond the Experience Builder frame.
// Keep the original form control and its change handlers as the source of truth.
function WidgetChoices({children}:{children:React.ReactNode}) {
  const close=React.useRef<(()=>void)|null>(null);
  const trigger=React.useRef<HTMLSelectElement|null>(null);
  React.useEffect(()=>()=>close.current?.(),[]);
  const open=(event:React.SyntheticEvent)=>{
    const field=event.target;
    if (!(field instanceof HTMLSelectElement) || field.disabled || field.multiple || field.size>1) return;
    const root=field.closest<HTMLElement>('.widget-mapillary,.mly-fullscreen-viewer,.mly-travel-dialog');
    if (!root || !field.options.length || !('showPopover' in HTMLElement.prototype)) return;
    const rect=field.getBoundingClientRect(), box=root.getBoundingClientRect();
    const left=Math.max(0,box.left)+4,right=Math.min(window.innerWidth,box.right)-4;
    const top=Math.max(0,box.top)+4,bottom=Math.min(window.innerHeight,box.bottom)-4;
    if (right<=left || bottom<=top) return;
    event.preventDefault();
    const same=trigger.current===field;
    close.current?.();
    if(same){field.focus({preventScroll:true});return;}
    const list=document.createElement('div');
    list.className='mx-choice-list';
    list.setAttribute('popover','manual');
    list.setAttribute('role','listbox');
    list.setAttribute('aria-label',field.getAttribute('aria-label') || field.title || field.labels?.[0]?.firstChild?.textContent || field.value);
    const width=Math.min(right-left,Math.max(168,rect.width));
    const above=rect.top-top-4,below=bottom-rect.bottom-4;
    const up=above>below;
    const overlap=Math.max(above,below)<96;
    const limit=Math.min(300,overlap?bottom-top:Math.max(above,below));
    const x=Math.max(left,Math.min(right-width,getComputedStyle(field).direction==='rtl'?rect.right-width:rect.left));
    list.style.cssText='position:fixed;inset:auto;margin:0;box-sizing:border-box;padding:3px;border:1px solid var(--mly-theme-border,#536369);border-radius:6px;background:var(--mly-theme-chrome,#182127);color:var(--mly-theme-text,#fff);font:inherit;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--mly-theme-muted,#90a4aa) transparent;';
    Object.assign(list.style,{width:width+'px',maxHeight:limit+'px',left:x+'px',top:(overlap?top:up?rect.top-4-limit:rect.bottom+4)+'px'});
    const buttons:HTMLButtonElement[]=[];
    const outside=(e:Event)=>{
      if(e.target!==field && e.target instanceof Node && !list.contains(e.target))dismiss();
    };
    const dismiss=()=>{
      if (close.current!==dismiss) return;
      close.current=null;
      trigger.current=null;
      document.removeEventListener('pointerdown',outside,true);
      document.removeEventListener('focusin',outside,true);
      observer.disconnect();
      window.removeEventListener('resize',dismiss);
      document.removeEventListener('scroll',scrolled,true);
      list.remove();
    };
    const scrolled=(e:Event)=>{
      if (!(e.target instanceof Node) || !e.target.contains(field)) return;
      const current=field.getBoundingClientRect();
      if (Math.abs(current.top-rect.top)>1 || Math.abs(current.left-rect.left)>1) dismiss();
    };
    const observer=new MutationObserver(()=>{if (!list.isConnected || !field.isConnected || field.disabled) dismiss();});
    for (const option of Array.from(field.options)) {
      if (option.hidden) continue;
      const button=document.createElement('button');
      button.type='button';
      button.setAttribute('role','option');
      button.setAttribute('aria-selected',String(option.selected));
      button.textContent=option.label;
      button.disabled=option.disabled || !!option.closest('optgroup[disabled]');
      button.style.cssText='display:block;width:100%;height:auto;min-height:36px;padding:6px 9px;text-align:start;font:inherit;white-space:normal;overflow-wrap:anywhere;border:0;border-radius:4px;color:inherit;background:transparent;outline-offset:-2px';
      if (option.selected) button.style.background='var(--mly-theme-selected,#31543d)';
      button.onclick=e=>{
        e.preventDefault();e.stopPropagation();
        dismiss();
        field.focus({preventScroll:true});
        if (!option.selected) {
          field.selectedIndex=option.index;
          field.dispatchEvent(new Event('change',{bubbles:true}));
        }
      };
      list.appendChild(button);
      if (!button.disabled) buttons.push(button);
    }
    // Keep the search local to this popup. Typing moves focus without committing.
    let prefix='', lastKey=-Infinity;
    list.onkeydown=e=>{
      if (e.isComposing) return;
      const i=buttons.indexOf(document.activeElement as HTMLButtonElement);
      const next=e.key==='ArrowDown'?i+1:e.key==='ArrowUp'?i-1:e.key==='Home'?0:e.key==='End'?buttons.length-1:null;
      if (e.key.length===1 && e.key!==' ' && !e.altKey && !e.ctrlKey && !e.metaKey) {
        const key=e.key.toLocaleLowerCase();
        const continuing=e.timeStamp-lastKey<650 && prefix!==key;
        prefix=continuing ? prefix+key : key;
        lastKey=e.timeStamp;
        const start=Math.max(0,continuing ? i : i+1);
        for (let offset=0;offset<buttons.length;offset++) {
          const candidate=buttons[(start+offset)%buttons.length];
          if (candidate.textContent?.trim().toLocaleLowerCase().startsWith(prefix)) {
            candidate.focus();
            break;
          }
        }
      } else if (next!==null) buttons[Math.min(buttons.length-1,Math.max(0,next))]?.focus();
      else if (e.key==='Escape'||e.key==='Tab') {
        dismiss();field.focus({preventScroll:true});
        if (e.key==='Tab') return;
      } else return;
      e.stopPropagation();e.preventDefault();
    };
    field.after(list);
    close.current=dismiss;
    trigger.current=field;
    document.addEventListener('pointerdown',outside,true);
    document.addEventListener('focusin',outside,true);
    list.addEventListener('toggle',()=>{if (!list.matches(':popover-open')) dismiss();});
    observer.observe(root,{childList:true,subtree:true});
    observer.observe(field,{attributes:true,attributeFilter:['disabled']});
    window.addEventListener('resize',dismiss);
    document.addEventListener('scroll',scrolled,true);
    list.showPopover();
    if (up && !overlap) list.style.top=(rect.top-4-list.offsetHeight)+'px';
    const selected=buttons.find(b=>b.getAttribute('aria-selected')==='true') ?? buttons[0];
    selected?.focus({preventScroll:true});
    if (selected) list.scrollTop=selected.offsetTop-list.clientHeight/2;
  };
  return <div style={{display:'contents'}}
    onMouseDownCapture={e=>{
      // Suppress native mouse activation, then open after pointer release so the
      // originating gesture cannot light-dismiss the new popover.
      const field=e.target;
      if (e.button===0 && field instanceof HTMLSelectElement && !field.disabled &&
          !field.multiple && field.size<=1 && field.options.length && 'showPopover' in HTMLElement.prototype &&
          field.closest('.widget-mapillary,.mly-fullscreen-viewer,.mly-travel-dialog')) e.preventDefault();
    }}
    onClickCapture={open}
    onKeyDownCapture={e=>{if (['Enter',' ','F4'].includes(e.key) || (e.altKey && e.key==='ArrowDown')) open(e);}}>
    <style>{`
      .mx-choice-list[role=listbox] > button[role=option]:enabled {cursor:pointer}
      .mx-choice-list[role=listbox] > button[role=option]:disabled {opacity:.5;cursor:not-allowed}
      .mx-choice-list[role=listbox] > button[role=option][aria-selected=true] {font-weight:600!important}
      .mx-choice-list[role=listbox] > button[role=option]:focus-visible {outline:2px solid var(--mly-theme-accent,#53dc9b)!important}
      .mx-choice-list[role=listbox] > button[role=option][aria-selected=true] {
        border-inline-start:3px solid var(--mly-theme-accent,#53dc9b)!important;
        padding-inline-start:6px!important
      }
      @media (hover:hover) and (pointer:fine) {
        .mx-choice-list[role=listbox] > button[role=option]:enabled:hover {
          background:var(--mly-theme-hover,#304046)!important;
          box-shadow:inset 0 0 0 1px var(--mly-theme-accent,#53dc9b)!important
        }
      }
    `}</style>
    {children}
  </div>;
}

// The portal target stays stable while the sheet changes its physical parent.
// Only move our own host, never the SDK canvas or an Experience Builder panel.
function MobileViewerPane({children, active, label, theme, memory, notes}: {
  notes?:boolean;
  memory?: {level:number; direction:number};
  children: React.ReactNode; active: boolean; label: string; theme: React.CSSProperties
}) {
  const [host] = React.useState(() => {
    const node = document.createElement('div');
    node.style.cssText = 'position:relative;width:100%;height:100%;display:flex;flex-direction:column';
    return node;
  });
  const slot = React.useRef<HTMLDivElement|null>(null);
  const attach = React.useCallback((node:HTMLDivElement|null) => {
    slot.current = node;
    if (node) node.appendChild(host);
    else host.remove();
  }, [host]);
  const [viewerMode,setViewerMode] = React.useState(memory?.level ?? -1);
  const viewerDirection=React.useRef(memory?.direction ?? 1);
  const [notesMode,setNotesMode]=React.useState<number|null>(null);
  const notesDirection=React.useRef(1);
  const mode=notes ? notesMode ?? viewerMode : viewerMode;
  const direction=notes ? notesDirection : viewerDirection;
  React.useLayoutEffect(()=>{
    if (!notes) {
      setNotesMode(null);
      notesDirection.current=viewerMode===1?-1:1;
    }
  },[notes,viewerMode]);
  const [layout,setLayout]=React.useState<{low:number;mid:number;high:number}|null>(null);
  const [visible,setVisible]=React.useState(true);
  const gesture = React.useRef<{id:number;y:number}|null>(null);
  const suppress = React.useRef(false);
  const grip = React.useRef<HTMLButtonElement>(null);
  const enabled = active && visible && !!layout;
  React.useLayoutEffect(()=>{
    host.toggleAttribute('data-mobile-notes',!!notes && enabled);
  },[host,notes,enabled]);
  React.useLayoutEffect(() => {
    const node = slot.current;
    if (!node || !active) { setLayout(null); return; }
    setVisible(true);
    const measure = () => {
      const box = node.getBoundingClientRect();
      const available = window.innerHeight;
      const high=Math.round(available*.90);
      if (window.innerWidth>768 || !box.width || !box.height || box.height>high-48 ||
          box.bottom<=0 || box.top>=available) { setLayout(null); return; }
      // Always begin in the authored ExB slot, independent of map load timing.
      const low=box.height;
      const mid=Math.round(Math.max(available*.5,low+(high-low)*.35));
      setLayout(prev=>prev && prev.low===low && prev.mid===mid && prev.high===high
        ? prev : {low,mid,high});
    };
    measure();
    const observer = typeof ResizeObserver==='undefined' ? null : new ResizeObserver(measure);
    observer?.observe(node);
    const visibility = typeof IntersectionObserver==='undefined' ? null : new IntersectionObserver(entries=>{
      setVisible(!!entries[0]?.isIntersecting);
      measure();
    });
    visibility?.observe(node);
    window.addEventListener('resize',measure);
    return () => { visibility?.disconnect(); observer?.disconnect(); window.removeEventListener('resize',measure); };
  },[active]);
  React.useLayoutEffect(() => {
    const node=slot.current;
    if (!node) return;
    const height=enabled && layout ? (mode<0?layout.low:mode>0?layout.high:layout.mid) : 0;
    const box=node.getBoundingClientRect();
    const floating=height>box.height+1;
    const target=floating?document.body:node;
    const start=host.getBoundingClientRect().top;
    const destination=floating?window.innerHeight-height:height?box.bottom-height:box.top;
    const animate=enabled && typeof host.animate==='function' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const settle=()=>{
      const focused=document.activeElement===grip.current;
      const style=floating?window.getComputedStyle(node):null;
      if (host.parentElement!==target) target.appendChild(host);
      Object.assign(host.style,{
        fontFamily:style?.fontFamily ?? '',fontSize:style?.fontSize ?? '',
        position:floating?'fixed':height && height<box.height?'absolute':'relative',
        bottom:height?'0':'',left:height?'0':'',zIndex:floating?'9998':'',
        height:height?height+'px':'100%'
      });
      if (focused) grip.current?.focus({preventScroll:true});
    };
    // Resize WebGL only once per snap. Shrink after sliding, grow before.
    const distance=destination-start;
    if (!animate || Math.abs(distance)<1) { settle(); return; }
    if (distance<0) settle();
    const move=(y:number)=>({transform:'translateY('+y+'px)'});
    const motion=host.animate(distance>0?[move(0),move(distance)]:[move(-distance),move(0)],
      {duration:320,easing:'cubic-bezier(.22,.72,.22,1)'});
    if (distance>0) motion.onfinish=settle;
    return ()=>{motion.onfinish=null;motion.cancel();};
  },[host,mode,layout,enabled]);
  const step=(delta:number)=>{
    const level=Math.max(-1,Math.min(1,mode+delta));
    direction.current=level===1?-1:level===-1?1:delta;
    if (notes) setNotesMode(level);
    else {
      if (memory) Object.assign(memory,{level,direction:direction.current});
      setViewerMode(level);
    }
  };
  const cancel=()=>{gesture.current=null;grip.current?.style.removeProperty('transform');};
  return <React.Fragment>
    <div ref={attach} style={{position:'relative',width:'100%',height:'100%'}}/>
    {ReactDOM.createPortal(<React.Fragment>
      {enabled && <button type="button" ref={grip} aria-label={label} title={label}
        style={{...theme,position:'relative',zIndex:3,flex:'0 0 14px',minHeight:14,display:'grid',placeItems:'center',border:0,
          color:'var(--mly-theme-muted,#b9c6c8)',
          background:'var(--mly-theme-chrome,#182127)',padding:0,touchAction:'none',cursor:'ns-resize'}}
        onPointerDown={e=>{
          if (!e.isPrimary || e.button!==0) return;
          suppress.current=false;
          gesture.current={id:e.pointerId,y:e.clientY};
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={e=>{
          const start=gesture.current;
          if (!start || start.id!==e.pointerId) return;
          const dy=e.clientY-start.y;
          if (Math.abs(dy)>8) suppress.current=true;
          e.currentTarget.style.transform='translateY('+Math.max(-8,Math.min(8,dy))+'px)';
        }}
        onPointerUp={e=>{
          const start=gesture.current;
          if (!start || start.id!==e.pointerId) return;
          const dy=e.clientY-start.y;
          cancel();
          if (Math.abs(dy)>8) suppress.current=true;
          if (Math.abs(dy)>=20) step(dy<0?1:-1);
        }}
        onLostPointerCapture={cancel} onPointerCancel={cancel}
        onClick={e=>{
          if (!e.detail || !suppress.current) step(direction.current);
          suppress.current=false;
        }}
        onKeyDown={e=>{
          if (e.key==='Escape' && mode!==0) step(-mode);
          else if (e.key==='ArrowUp'||e.key==='ArrowDown') step(e.key==='ArrowUp'?1:-1);
          else return;
          e.preventDefault();e.stopPropagation();
        }}>
        <span aria-hidden="true" style={{position:'absolute',width:76,height:24,top:-5,left:'50%',marginLeft:-38}}/>
        <span aria-hidden="true" style={{width:40,height:4,borderRadius:3,background:'currentColor'}}/>
      </button>}
      {children}
    </React.Fragment>,host)}
  </React.Fragment>;
}

/**
 * Experience Builder runtime coordinator. Feature modules own bounded resources;
 * this class supplies live host adapters, React state and cross-feature intent.
 * Read docs/development/runtime-reading-guide.md before changing lifecycle or
 * request ownership; optional enrichment must not delay foreground imagery.
 */
export default class Widget extends React.PureComponent<AllWidgetProps<any>, State> {
  private viewerSnap={level:-1,direction:1};
  private readonly _ownedMapResources = new OwnedMapResources<__esri.Graphic, __esri.Layer>();
  private _startupDisposed = false;
  /** Invalidates asynchronous widget startup independently of image or map-selection requests. */
  private _startupRevision = 0;
  private _startupAbort = new AbortController();
  private _spritePreloadTimer: ReturnType<typeof setTimeout> | null = null;
  private _introCoverageAttached?: () => boolean;
  private _introDismissTimer: ReturnType<typeof setTimeout> | null = null;
  private _overrideStyleSheet: HTMLStyleElement | null = null;
  viewerContainer = React.createRef<HTMLDivElement>();
  private _profileFlowHost: HTMLDivElement | null = null;
  /** Attach or release the elevation-profile DOM host without creating a second profile owner. */
  private setProfileFlowHost = (node: HTMLDivElement | null): void => {
    this._profileFlowHost = node;
    this._elevationProfile?.refreshLayout();
  };
  minimapContainer = React.createRef<HTMLDivElement>();

  mapillaryViewer: any = null;
  ArcGISModules: any = null;

  // Graphics references
  private currentGreenGraphic: __esri.Graphic | null = null;
  private clickedLocationGraphic: __esri.Graphic | null = null;
  private _directionHighlight: DirectionHoverMarker<__esri.Graphic> | null = null;
  private _nearbyHoverAbort: AbortController | null = null;
  private _nearbyHighlight: NearbyImageHighlight<__esri.Graphic> | null = null;
  private _routeGraphicLayer: __esri.GraphicsLayer | null = null;
  private _routePointAGraphic: __esri.Graphic | null = null;
  private _routePointBGraphic: __esri.Graphic | null = null;

  // Field notes
  private _pendingNoteMarker: PendingNoteMarker | null = null;

  // Observers and handles
  private resizeObserver: ResizeObserver | null = null;
  private mapClickHandle: IHandle | null = null;
  private pointerMoveHandle: IHandle | null = null;
  private selectMinimapSequence?: (id: string | null) => void;
  private minimapCoverageCopies: __esri.Layer[] = [];
  private minimapRotationTimer: ReturnType<typeof setTimeout> | null = null;
  private minimapOrientationHandle: __esri.WatchHandle | null = null;
  private minimapWatchHandle: __esri.WatchHandle | null = null;

  // Missing layer handles
  private objectsStationaryHandle: IHandle | null = null;
  private trafficSignsStationaryHandle: IHandle | null = null;
  private trafficSignsZoomHandle: __esri.WatchHandle | null = null;
  private objectsZoomHandle: __esri.WatchHandle | null = null;
  private readonly _coverageTilePrefetch = new CoverageTilePrefetch();
  private readonly _turboViewBindings = new TurboViewBindings<__esri.MapView | __esri.SceneView>({
    currentView: () => this.state.jimuMapView?.view,
    active: () => this.state.turboModeActive,
    username: () => this.state.turboFilterUsername,
    configuredCreator: () => this.props.config.turboCreator,
    debounce: debounceUtil,
    enableCoverage: creator => creator ? this.enableTurboCoverageLayer(creator) : this.enableTurboCoverageLayer(),
    refreshPulse: view => this.refreshActivePulseAnchor(view),
    resumePreview: () => {
      if (this.state.sequenceId && this._selectionAbort && !this._liveSequenceFrames.complete)
        void this.showCachedSequencePreview(this.state.sequenceId, this._selectionRequestId, this._selectionAbort.signal);
    },
    refreshSymbols: () => this._nativeSequenceSelection.refreshSymbols(),
    showHelp: () => this.showTurboInteractionHelp(),
  });
  private highlightHandle: any = null;
  private readonly _stationaryUrlBindings = new StationaryUrlBindings<__esri.MapView | __esri.SceneView>({
    currentView: () => this.state.jimuMapView?.view,
    flyIn: () => this._isFlyInActive,
    imageId: () => this.state.imageId,
    refreshPulse: view => this.refreshActivePulseAnchor(view),
    updateUrl: imageId => this.updateUrlWithCurrentImage(imageId),
  });

  // Cancellation flags
  private _cancelTrafficSignsFetch: boolean = false;
  private _cancelObjectsFetch: boolean = false;
  private _isInitialImageLoad = true;

  // Layers
  private accessToken: string = "";
  private _places: PlacesCoordinator | null = null;
  private _placesView: __esri.MapView | __esri.SceneView | null = null;
  private _placesVectorLayer: PlacesVectorLayer | null = null;
  private _placesLifecycle: { startService(base: string): Promise<void>; stop(keepEnabled?: boolean): void } | null = null;
  private _placesTilesView: any = null;
  private _placesTilesPreferenceKey: string | null = null;
  private _placesTilesOwner: PlacesCoordinator | null = null;
  private _placesTilesStartRevision = 0;
  private _placesConfiguredUrl: string | null = null;
  private _placesConfiguredRequest: { url: string; view: any } | null = null;
  /** Reflect a Places selection in the panel and camera-distance display; list-origin changes request a reveal. */
  private selectedPlaceChanged = (selectedPlace: Place | null, origin: 'map' | 'list' | 'card' = 'map') => {
    if (selectedPlace !== this.state.selectedPlace) this._placeNoteReview?.cancel();
    const frame = this._liveSequenceFrames.current;
    const placesCameraDistance = selectedPlace && frame ? placeCameraDistanceLabel(distanceMeters(frame.lat, frame.lon, selectedPlace.lat, selectedPlace.lon), this._presentation) : null;
    this.setState(previous => ({ selectedPlace, placesCameraDistance, ...(origin === 'map' && selectedPlace ? { placesRevealRequest: previous.placesRevealRequest + 1 } : {}), ...(!selectedPlace ? { placesShowLink: false } : {}) }));
    if (selectedPlace && frame) this._places?.selection.updateCamera(frame.lon, frame.lat);
  };
  /** Bind the configured Places service to live widget/map state. Service startup remains demand-driven by Places actions. */
  private initializePlacesLifecycle() {
    const control = {
      startService: async (base: string) => {
        const portalMode = placesSourceKind(this.props.config) === 'portal';
        const endpoints = portalMode ? { base, style: this.props.config.placesPortalTilesUrl!, query: this.props.config.placesPortalQueryUrl! } : placesApiEndpoints(base);
        const preferences = readTilePlacePreferences(() => window.localStorage,
          tilePlacePreferenceKey(this.props.id, window.location.pathname, endpoints.base));
        const revision = ++this._placesTilesStartRevision;
        this._placesConfiguredUrl = endpoints.base;
        this._placesVectorLayer?.stop(); this._placesVectorLayer = null;
        const view = this.state.jimuMapView?.view;
        if (!view?.ready || view.destroyed) throw new Error('Open a ready map first');
        this.setState({ placesSourceLoading: true, placesStatus: { kind: 'loading', count: 0 } });
        await this.ensureArcGISModules();
        if (revision !== this._placesTilesStartRevision || view !== this.state.jimuMapView?.view || view.destroyed) return;
        this._placeNoteReview?.cancel(); this._places?.dispose();
        this._placesTilesPreferenceKey = tilePlacePreferenceKey(this.props.id, window.location.pathname, endpoints.base);
        let portal: PortalPlacesSource | undefined;
        if (portalMode) {
          const [request] = await loadArcGISJSAPIModules(['esri/request']);
          if (revision !== this._placesTilesStartRevision || view !== this.state.jimuMapView?.view || view.destroyed) return;
          portal = new PortalPlacesSource(endpoints.style, endpoints.query, request);
          portal.filters = { family: preferences.family, minimum: preferences.minimum, hideClosed: preferences.hideClosed };
        }
        let layer: PlacesVectorLayer;
        let sourceErrorReported = false;
        const owner = new PlacesCoordinator({
          manualSearch: true, hybridSearch: preferences.autoUpdate, id: String(this.props.id),
          presentation: this._presentation, modules: this.ArcGISModules, view: () => this.state.jimuMapView?.view,
          geographic: extent => webMercatorUtils.webMercatorToGeographic(extent),
          searchOrigin: () => this.placesListOrigin(),
          queryArea: (bbox, signal, origin, offset, text) => layer.queryArea(bbox, signal, origin, offset, text),
          normalize: normalizeTilePlaces,
          mapVisible: () => layer?.visible === true,
          listActive: () => this.state.placesPanelOpen && !layer?.changing,
          list: placesList => this.setState({ placesList }),
          hovered: placesHoveredId => this.setState(previous => previous.placesHoveredId === placesHoveredId ? null : { placesHoveredId }),
          selected: this.selectedPlaceChanged, busy: this.placesBusy, pauseReason: this.placesPauseReason,
          status: placesStatus => this.setState({ placesStatus }), explore: (place, radius, signal) => this.explorePlace(place, radius, signal),
          openImagery: image => { void this.openPlaceImagery(image); }
        });
        this._places = this._placesTilesOwner = owner; this._placesView = view;
        layer = new PlacesVectorLayer({
          portal, id: String(this.props.id), view, modules: this.ArcGISModules, busy: this.placesBusy,
          sourceChanging: preserve => { if (preserve) owner.resetResults(); else owner.controller.setEnabled(false); },
          loading: placesSourceLoading => this.setState({ placesSourceLoading }, () => owner.controller.sync()),
          sourceReady: bbox => {
            owner.setCoverageExtent(bbox);
            owner.controller.setEnabled(true); owner.controller.searchArea();
          },
          selected: (attributes, location) => { const place = tilePlace(attributes, location); if (place) owner.openPlace(place); },
          clearSelected: () => { this._mapClickRevision = (this._mapClickRevision ?? 0) + 1; owner.clearSelection(); },
          error: error => {
            sourceErrorReported = true; console.warn('[Overture Places]', error);
            const code = (error as any)?.code;
            this.showToast(this._t(code === 'dense' ? 'uiPoiDensePick' : code === 'filter' ? 'uiPoiFilterFailed' : code === 'source' ? 'uiPoiSourceFailed' : 'uiPoiPickFailed'), 4500);
          }
        });
        this._placesTilesView = view; this._placesVectorLayer = layer;
        this.setState({
          placesActive: true, placesAutoUpdate: preferences.autoUpdate,
          placesTileCategory: preferences.family as TileCategoryId, selectedPlace: null,
          placesShowLink: false, placesList: [], placesCameraDistance: null
        });
        const style = new URL(endpoints.style), details = new URL(endpoints.query);
        for (const url of [style, details]) {
          if (preferences.family !== 'all') url.searchParams.set('family', preferences.family);
          if (preferences.minimum !== null) url.searchParams.set('min_confidence', String(preferences.minimum));
          if (preferences.hideClosed) url.searchParams.set('hide_closed', '1');
        }
        try { await layer.start(style.toString(), details.toString()); }
        catch (error) {
          if (revision === this._placesTilesStartRevision) { control.stop(); if (!sourceErrorReported) this.showToast(this._t('uiPoiSourceFailed'), 4500); }
          throw error;
        }
      },
      stop: (keepEnabled = false) => {
        ++this._placesTilesStartRevision; this._placesConfiguredUrl = null; this._placesConfiguredRequest = null;
        this._placesVectorLayer?.stop(); this._placesVectorLayer = null; this._placesTilesView = null;
        this._placeNoteReview?.cancel(); this._placesTilesOwner?.dispose();
        if (this._places === this._placesTilesOwner) { this._places = null; this._placesView = null; }
        this._placesTilesOwner = null; this._placesTilesPreferenceKey = null;
        this.setState({
          placesSourceLoading: false, placesActive: keepEnabled, placesPanelOpen: keepEnabled ? this.state.placesPanelOpen : false,
          selectedPlace: null, placesShowLink: false, placesList: [], placesCameraDistance: null
        }, keepEnabled ? undefined : this.syncPlaces);
      },
    };
    this._placesLifecycle = control;
  }

  private _placesImageryCache: PlaceImageryCache | null = null;
  private _placesExploreAbort: AbortController | null = null;
  /** Explain why Places cannot currently explore; the same guards prevent discovery during competing interactions. */
  private placesPauseReason = (): string => {
    if (this.props.state === 'CLOSED') return this._owned("Open the widget to load nearby places.");
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return this._owned("Return to this tab to load nearby places.");
    if (this.state.isFullscreen) return this._owned("Return to the main map to load nearby places.");
    if (this.state.isLoading || this._imageryOpeningRequest != null) return this._owned("Places will update after the image finishes loading.");
    if (this.state.placeNotePhase === 'capturing' || this.state.placeNotePhase === 'picking') return this._owned('Finish preparing the place note to update places.');
    if (this._userPaused === false) return this._owned("Pause image playback to update nearby places.");
    if (this._placesExploreAbort && !this._placesExploreAbort.signal.aborted) return this._owned("Finding imagery near the selected place…");
    return '';
  };
  private placesBusy = () => !!this.placesPauseReason();
  /** Synchronize the active Places source with current view, filters and panel demand; source owners retain transport and rendering. */
  private syncPlaces = () => {
    const view = this.state.jimuMapView?.view;
    const url = placesSourceKey(this.props.config);
    if (!this.state.placesActive || this.props.config.enablePlaces !== true || !url || this.props.state === 'CLOSED') {
      if (this._placesVectorLayer || this._placesConfiguredRequest || this._placesConfiguredUrl) this._placesLifecycle?.stop();
      if (this.state.placesActive && (this.props.config.enablePlaces !== true || !url)) this.setState({ placesActive: false, placesPanelOpen: false });
      return;
    }
    if (!view?.ready || view.destroyed) { if (this._placesVectorLayer || this._placesConfiguredRequest) this._placesLifecycle?.stop(true); return; }
    if (this._placesConfiguredRequest?.url === url && this._placesConfiguredRequest.view === view) return;
    if (this._placesVectorLayer && this._placesConfiguredUrl === url && this._placesTilesView === view && this._places && this._places === this._placesTilesOwner) { this._places?.controller.sync(); return; }
    if (!this._placesLifecycle) return;
    if (this._placesVectorLayer || this._placesConfiguredRequest) this._placesLifecycle.stop(true);
    const request = { url, view }; this._placesConfiguredRequest = request; this._placesConfiguredUrl = url;
    void this._placesLifecycle.startService(url).then(() => {
      if (this._placesConfiguredRequest !== request) return; this._placesConfiguredRequest = null; this.syncPlaces();
    }).catch(error => {
      if (this._placesConfiguredRequest !== request) return; this._placesConfiguredRequest = null; this._placesLifecycle?.stop();
      console.warn('[Overture Places]', error); this.showToast(this._t('uiPoiSourceFailed'), 4500);
    });
  };
  private placesListOrigin(): PlaceListOrigin | null {
    const frame = this._liveSequenceFrames.current;
    if (frame && frame.id === String(this.state.imageId) && Number.isFinite(frame.lon) && Number.isFinite(frame.lat)) return { lon: frame.lon, lat: frame.lat, kind: 'image' };
    const center = this.state.jimuMapView?.view?.center;
    return center && Number.isFinite(center.longitude) && Number.isFinite(center.latitude) ? { lon: center.longitude, lat: center.latitude, kind: 'map' } : null;
  }
  private getPlacesOverlaySelection(): SelectedPlaceProps | undefined {
    const place = this.state.selectedPlace;
    if (!place) return undefined;
    return {
      place, link: this.state.placesShowLink, cameraDistance: this.state.placesCameraDistance,
      enterpriseEnabled: !!(this.props.config.sharedFieldNotesEnabled && this.props.config.sharedFieldNotesUrl),
      onNote: this.createPlaceFieldNote, currentImageId: this.state.imageId,
      onGetNoteImage: this.getPlaceNoteImage, onLoadNotePreview: this.loadDetectionPreview,
      notePhase: this.state.placeNotePhase, onCancelNote: this.cancelPlaceNotePreparation,
      onLink: value => {
        this.setState({ placesShowLink: value });
        this._places?.selection.setLink(value);
      },
      onImagery: () => this._places?.open([], this.state.selectedPlace?.id, true, 'card'),
      onDetails: () => this._places?.open([], this.state.selectedPlace?.id, false, 'card'),
      onBack: this.goToSelectedPlace,
      onClear: () => this._places?.clearSelection(),
    };
  }

  private _placeNoteDisposed = false;
  private _placeNoteReview = new PlaceNoteReview({
    context: () => ({ place: this.state.selectedPlace, view: this.state.jimuMapView?.view || null, imageId: this.state.imageId ? String(this.state.imageId) : null, enabled: !!this.state.placesActive && this.props.state !== 'CLOSED' && !this._placeNoteDisposed && !!this.state.jimuMapView?.view?.ready }),
    blocked: destination => { if (destination === 'enterprise' && !(this.props.config.sharedFieldNotesEnabled && this.props.config.sharedFieldNotesUrl)) return true; if (this.state.pendingFieldNote || this.state.detectionWorkspaceDraft || this._detectionWorkspaceMarkerOwner || this.state.detectionNoteCapturing) { this.showToast(this._owned('Finish or cancel the current note draft first.')); return true; } this.dismissViewerDetection(); this.state.jimuMapView?.view?.closePopup(); return false; },
    capture: async (image, signal) => { const data = await captureDetectionCrop(image, this.loadDetectionPreview, signal), id = crypto.randomUUID(); await storeDetectionCrop(id, data); return id; },
    remove: deleteDetectionCrop,
    draw: point => this.drawPendingNoteGraphic(point.lon, point.lat), clear: () => this.clearPendingNoteGraphic(),
    phase: placeNotePhase => { if (!this._placeNoteDisposed) this.setState({ placeNotePhase }, () => this._places?.controller.sync()); }, error: message => this.showToast(this._owned(message)),
    pick: (picked, cancelled) => { let stopped = false, release: (() => void) | null = null; const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); stop(); cancelled(); } }; const cleanup = () => window.removeEventListener('keydown', key, true); const stop = () => { stopped = true; cleanup(); release?.(); release = null; }; const begin = () => { if (stopped) return; window.addEventListener('keydown', key, true); release = this.requestWorkspaceNoteLocation(point => { cleanup(); release = null; picked(point); }, () => { cleanup(); release = null; cancelled(); }); }; if (this.state.isFullscreen) void this.toggleFullscreen().then(begin, () => { stop(); cancelled(); }); else begin(); return stop; },
    open: (seed, destination) => this.openPlaceFieldNote(seed, destination)
  });
  private cancelPlaceNotePreparation = () => this._placeNoteReview?.cancel();
  /** Resolve the current capture context for a place note; return null when no image is selected. */
  private getPlaceNoteImage = async (): Promise<PlaceNoteImageContext | null> => {
    const viewer = this.mapillaryViewer, id = String(this.state.imageId || ''); if (!viewer || !/^\d+$/.test(id)) return null;
    try {
      const image = await viewer.getImage(); let center: any = [.5, .5]; try { center = await viewer.getCenter(); } catch { } if (viewer !== this.mapillaryViewer || String(this.state.imageId) !== id || String(image?.id) !== id) return null;
      const pair: Array<number> = Array.isArray(center) && center.length === 2 && center.every(value => Number.isFinite(value) && value >= 0 && value <= 1) ? center : [.5, .5];
      const capturedAt = image.capturedAt || this._liveSequenceFrames.find(id)?.captured_at;
      return { imageId: id, center: [pair[0], pair[1]], ...(typeof capturedAt === 'number' && Number.isFinite(new Date(capturedAt).getTime()) ? { capturedAt } : {}) };
    } catch { return null; }
  };
  private createPlaceFieldNote = (destination: PlaceNoteDestination, options?: PlaceNoteOptions) => { void this._placeNoteReview.begin(destination, options); };
  /** Seed a place-linked note draft and route it to the chosen local or shared destination. */
  private openPlaceFieldNote = (seed: PlaceContributionSeed, destination: PlaceNoteDestination) => {
    this._placesExploreAbort?.abort(); this.state.jimuMapView?.view?.closePopup();
    if (destination === 'workspace') { this._placeWorkspaceCrop = seed.attachmentId || null; this._detectionWorkspaceMarkerOwner = seed.requestId; this._detectionWorkspaceImage = seed.attachmentId || null; this.drawPendingNoteGraphic(seed.lon, seed.lat); this.setState({ detectionWorkspaceDraft: seed, fieldNotesListOpen: true, nearbyStripOpen: false }); }
    else { const place = this.state.selectedPlace; if (!place) throw Error('Place selection changed.'); this._fieldNoteDraft.openPlace({ ...place, lon: seed.lon, lat: seed.lat }, destination, seed.description, seed.imageId ? { imageId: seed.imageId, bounds: seed.bounds, attachmentId: seed.attachmentId } : undefined); }
  };
  private togglePlaces = () => {
    if (this.state.placesActive || this._placesVectorLayer || this._placesConfiguredRequest) { this._placesLifecycle?.stop(); return; }
    const url = placesSourceKey(this.props.config);
    if (!url) { this.showToast(this._t('uiPoiServiceSetup'), 5000); return; }
    if (!this.state.jimuMapView?.view?.ready || !this._placesLifecycle) { this.showToast(this._t('appTheMapIsPreparingTryPlacesAgainShortly'), 3500); return; }
    const preferences = readTilePlacePreferences(() => window.localStorage, tilePlacePreferenceKey(this.props.id, window.location.pathname, url));
    this.setState({ placesActive: true, placesPanelOpen: true, placesAutoUpdate: preferences.autoUpdate, placesTileCategory: preferences.family as TileCategoryId }, this.syncPlaces);
  };
  private savePlacesTilePreferences = () => { const p = this._placesVectorLayer; if (!p?.supportsFamilyFilter) return; saveTilePlacePreferences(() => window.localStorage, this._placesTilesPreferenceKey, { family: this.state.placesTileCategory, autoUpdate: this.state.placesAutoUpdate, ...p.quality }); };
  private checkPlacesTileSelection = () => { const p = this._placesVectorLayer, place = this.state.selectedPlace; if (p && place && !p.matches(place)) { this._places?.clearSelection(); this.showToast(this._t('uiPoiSelectionExcluded'), 3500); } };
  private setPlacesAutoUpdate = (value: boolean) => {
    this.setState({ placesAutoUpdate: value }, () => { this._places?.controller.setAutoUpdate(value); this.savePlacesTilePreferences(); });
  };
  private setPlacesTileQuality = (minimum: number | null, hideClosed: boolean) => {
    const p = this._placesVectorLayer; if (!p) return; const task = p.setQuality(minimum, hideClosed), version = p.version;
    void task.then(() => { if (this._placesVectorLayer === p && p.version === version) { this.checkPlacesTileSelection(); this.savePlacesTilePreferences(); } }).catch(error => console.warn('[Overture quality]', error));
  };
  private setPlacesTileCategory = (family: string) => {
    if (!isTileCategory(family)) return; const p = this._placesVectorLayer; if (!p) return; const task = p.setFamily(family), version = p.version;
    void task.then(() => { if (this._placesVectorLayer === p && p.version === version) this.setState({ placesTileCategory: family }, () => { this.checkPlacesTileSelection(); this.savePlacesTilePreferences(); }); }).catch(error => console.warn('[Overture category]', error));
  };
  private goToPlacesArea = () => {
    const view = this.state.jimuMapView?.view, bounds = this._places?.coverageExtent;
    if (!view?.ready || view.destroyed || !bounds || !this.ArcGISModules?.Point) return;
    const [west, south, east, north] = paddedPlacesExtent(bounds);
    const Point = this.ArcGISModules.Point;
    this.navigateMapView(view, { target: [new Point({ longitude: west, latitude: south, spatialReference: { wkid: 4326 } }), new Point({ longitude: east, latitude: north, spatialReference: { wkid: 4326 } })] }, { animate: false });
  };
  private goToSelectedPlace = () => this.centerPlaceOnMap(this.state.selectedPlace);
  private showListedPlaceOnMap = (id: string) => {
    const place = this.state.placesList.find(value => value.id === id);
    if (place && this._places?.open([], id, false, 'list')) this.centerPlaceOnMap(place);
  };
  private centerPlaceOnMap = (place: Place | null) => {
    const view = this.state.jimuMapView?.view;
    if (!this.state.placesActive || !place || !view?.ready || view.destroyed || !this.ArcGISModules?.Point || !Number.isFinite(place.lon) || !Number.isFinite(place.lat) || Math.abs(place.lon) > 180 || Math.abs(place.lat) > 85.051129) return;
    const target = new this.ArcGISModules.Point({ longitude: place.lon, latitude: place.lat, spatialReference: { wkid: 4326 } });
    this.navigateMapView(view, { target, zoom: Number.isFinite(view.zoom) ? Math.max(view.zoom, 16) : 16 }, { animate: false });
  };
  private updatePlacesCamera(lon: number, lat: number): void {
    this._places?.selection.updateCamera(lon, lat);
    const place = this.state.selectedPlace;
    if (!place) return;
    const label = placeCameraDistanceLabel(distanceMeters(lat, lon, place.lat, place.lon), this._presentation);
    if (label !== this.state.placesCameraDistance) this.setState({ placesCameraDistance: label });
  }
  private showPlacesHit(results: any[], targetId?: string | null): boolean { return !!this._places?.open(results, targetId); }
  /** Search imagery around the selected place under an abortable exploration request; a superseded search cannot publish its result. */
  private async explorePlace(place: Place, radius: number, signal: AbortSignal): Promise<PlaceImagery[]> {
    const view = this.state.jimuMapView?.view;
    if (!view || view.destroyed || signal.aborted) throw new DOMException('Cancelled', 'AbortError');
    this._placesExploreAbort?.abort(); const controller = new AbortController(); this._placesExploreAbort = controller;
    const abort = () => controller.abort(); signal.addEventListener('abort', abort, { once: true });
    const timeout = setTimeout(abort, 12000);
    const request = this._selectionRequestId;
    const current = () => !controller.signal.aborted && !view.destroyed && this._placesExploreAbort === controller && this.state.jimuMapView?.view === view && request === this._selectionRequestId;
    this._places?.controller.sync();
    try {
      const bbox = placeImageryBbox(place, radius);
      const cache = this._placesImageryCache || (this._placesImageryCache = new PlaceImageryCache());
      cache.scope(view, this.accessToken, placesSourceKey(this.props.config) || '');
      const cached = cache.get(place, radius);
      if (cached !== undefined) { if (!current()) throw new DOMException('Cancelled', 'AbortError'); return cached; }
      const data = await this.fetchMapillaryJson(`${GRAPH_API.BASE}/images?fields=id,sequence,geometry,computed_geometry,compass_angle,computed_compass_angle,is_pano,captured_at&bbox=${bbox.join(',')}&limit=40`, this.accessToken, controller.signal);
      if (!current()) throw new DOMException('Cancelled', 'AbortError');
      const images = rankPlaceImagery(place, Array.isArray(data.data) ? data.data : [], radius, distanceMeters);
      cache.put(place, radius, images); return images;
    } finally {
      clearTimeout(timeout); signal.removeEventListener('abort', abort);
      if (this._placesExploreAbort === controller) { this._placesExploreAbort = null; this._places?.controller.sync(); }
    }
  }
  /** Open a selected place capture and orient the viewer toward the place; guard asynchronous restoration against replacement selections. */
  private async openPlaceImagery(image: PlaceImagery) {
    const view = this.state.jimuMapView?.view;
    if (!view || view.destroyed) return;
    view.closePopup();
    const request = this._selectionRequestId + 1;
    try {
      await this.loadSequenceById(image.sequence, image.id, { lon: image.lon, lat: image.lat });
      const viewer = this.mapillaryViewer;
      const current = () => this._selectionRequestId === request && this.state.jimuMapView?.view === view && !view.destroyed && this.mapillaryViewer === viewer && String(this.state.imageId) === image.id;
      if (viewer && current()) {
        // Optional local orientation must never turn a successful image open into an error.
        try {
          const targetBearing = await facePlaceInPanorama(viewer, image, current);
          // Existing viewer bearing events own the actual bearing/cone/URL updates.
          if (targetBearing == null && image.direction === 'panorama' && current()) this.showToast(this._t('appImageOpenedItsViewingDirectionCouldNotBeAdjusted'), 3500);
        } catch (error) {
          this.log('[Mapillary places] Panorama orientation unavailable:', error);
          if (current()) this.showToast(this._t('appImageOpenedItsViewingDirectionCouldNotBeAdjusted'), 3500);
        }
      }
    }
    catch { this.showToast(this._t('appNearbyImageryCouldNotOpenChooseAnotherImagePoint'), 4000); }
  }

  private mapillaryVTLayer: __esri.VectorTileLayer | null = null;
  private readonly _detectionLayers = new DetectionLayerController<__esri.VectorTileLayer, __esri.MapView | __esri.SceneView>({
    view: () => this.state.jimuMapView?.view || null,
    disposed: () => this._sharedNotesDisposed || this._startupDisposed,
    updating: layer => this.state.jimuMapView?.view?.allLayerViews?.find(lv => lv.layer === layer)?.updating === true,
    appearance: kind => {
      const signs = kind === 'signs'; return {
        scale: (signs ? this.state.signSpriteScale : this.state.objectSpriteScale) || 1,
        opacity: (signs ? this.state.signOpacity : this.state.objectOpacity) ?? 1,
        reduceOverlap: (signs ? this.state.signReduceOverlap : this.state.objectReduceOverlap) === true,
        labels: (signs ? this.state.signLabels : this.state.objectLabels) === true,
        mode: (signs ? this.state.signDisplayMode : this.state.objectDisplayMode) || 'selected',
      };
    },
    selection: kind => this._mapFeatureFilterCodes.get(kind),
    codes: kind => kind === 'signs' ? this._detectionSignCodes : Object.keys(objectNameMap),
    source: kind => ({
      tiles: `${kind === 'signs' ? TILE_URLS.TRAFFIC_SIGNS : TILE_URLS.OBJECTS}?access_token=${this.accessToken}`,
      // ArcGIS appends the display-density suffix for both catalogs.
      sprite: kind === 'signs' ? this.spriteUrls.TRAFFIC_SIGNS : this.spriteUrls.OBJECTS
    }),
    create: properties => new this.ArcGISModules.VectorTileLayer(properties),
    own: layer => { this._ownedMapResources.ownLayer(layer); },
    loading: (kind, view, layer) => {
      this.syncExplorerLayerControls(view);
      this._explorerLayerControls?.bindLayer(kind, layer);
      this._mapSpriteLoading.start(kind, view as any, layer);
      // The SDK can finish loading a layer even if its image failed to decode.
      // Reuse the menu's image check only after this layer is activated.
      if (layer.style?.['sprite-format'] === 'webp') {
        const suffix = window.devicePixelRatio > 1.15 ? '@2x' : '';
        void resolveSpriteSheet(layer.style.sprite + suffix + '.webp').then(sheet => {
          if (sheet.url.endsWith('.png')) this._detectionLayers.usePng(kind, layer);
        }).catch(() => this._detectionLayers.usePng(kind, layer));
      }
    },
    clearLoading: kind => this._mapSpriteLoading.clear(kind),
    error: (kind, phase, error) => {
      if (phase === 'appearance') this.showToast(this._t('appIconSizeCouldNotBeAppliedTryAgainAfter'), 4000);
      else console.error(`Error applying ${kind} filter:`, error);
    },
  });
  private get mapillaryTrafficSignsLayer() { return this._detectionLayers.layer('signs'); }
  private get mapillaryObjectsLayer() { return this._detectionLayers.layer('objects'); }

  // Layer properties
  private _pendingDetectionFocus: { imageId: string; detectionId: string; request: number } | null = null;
  private _focusedDetectionRequest = -1;
  private _detectionLoadRequest = 0;
  private _detectionAbort: AbortController | null = null;

  private _detectionImageData: { imageId: string; data: any; viewer: any } | null = null;
  private _detectionSignCodes = new Set<string>();
  private _detectionObjectCodes = new Set<string>(Object.keys(objectNameMap));
  private changeDetectionExplorer = (options: DetectionExplorerOptions) => {
    this.setState({ detectionExplorer: options }, () => this.refreshDetectionExploration());
  };
  /** Refresh detection summary and viewer visibility from the active exploration options. */
  private refreshDetectionExploration() {
    if (this.state.detectionsActive && this.state.imageId) void this.loadDetections(this.state.imageId);
  }
  private _panoramaDetectionLabels: PanoramaDetectionLabels | null = null;

  private _pendingDetectionImageId: string | null = null;
  private _detectionCropAbort: AbortController | null = null;
  private _focusedViewerNote: FieldNote | null = null;
  private _detectionViewerMarkers: PanoramaDetectionLabels | null = null;
  private _detectionWorkspaceImage: string | null = null;
  private _placeWorkspaceCrop: string | null = null;
  private _detectionNoteAfterFullscreen: (() => void) | null = null;
  private _detectionWorkspaceMarkerOwner: string | null = null;
  private clearDetectionWorkspaceDraft = (applied?: boolean) => {
    const draft = this.state.detectionWorkspaceDraft;
    if (!applied && draft) this.finishDetectionWorkspaceMarker(draft.requestId);
    this.setState({ detectionWorkspaceDraft: null });
  };
  private moveDetectionWorkspaceMarker = (requestId: string, point: { lon: number; lat: number }) => { if (this._detectionWorkspaceMarkerOwner === requestId && validDetectionNoteLocation(point)) this.drawPendingNoteGraphic(point.lon, point.lat); };
  private finishDetectionWorkspaceMarker = (requestId: string) => { if (this._detectionWorkspaceMarkerOwner === requestId) { this._detectionWorkspaceMarkerOwner = null; this.clearPendingNoteGraphic(); this._detectionWorkspaceImage = null; const crop = this._placeWorkspaceCrop; this._placeWorkspaceCrop = null; if (crop) void deleteDetectionCrop(crop).catch(() => { }); } };
  private _detectionNotePickCancel: (() => void) | null = null;
  private cancelDetectionNoteLocation = () => { if (this._pendingDetectionImageId) { void deleteDetectionCrop(this._pendingDetectionImageId).catch(() => { }); this._pendingDetectionImageId = null; } if (this._detectionCropAbort) this.setState({ detectionNoteCapturing: false }); this._detectionCropAbort?.abort(); this._detectionCropAbort = null; this._detectionNoteAfterFullscreen = null; this._detectionNotePickCancel?.(); this._detectionNotePickCancel = null; };
  private dismissViewerDetection = () => { this.cancelDetectionNoteLocation(); if (!this.state.pendingFieldNote && !this.state.detectionWorkspaceDraft && !this._detectionWorkspaceMarkerOwner) this.clearPendingNoteGraphic(); this.setState({ viewerDetectionNote: null, detectionNotePicking: false }); };
  private chooseDetectionNoteLocation = async (destination: DetectionNoteDestination, includePreview = false) => {
    const selection = this.state.viewerDetectionNote;
    if (!selection || selection.imageId !== String(this.state.imageId) || !this.state.detectionsActive) return;
    if (destination === 'enterprise' && !(this.props.config.sharedFieldNotesEnabled && this.props.config.sharedFieldNotesUrl)) return;
    if (this.state.pendingFieldNote || this.state.detectionWorkspaceDraft || this._detectionWorkspaceMarkerOwner) { this.showToast(this._owned('Finish or cancel the current note draft first.')); return; }
    this.cancelDetectionNoteLocation();
    let attachmentId: string | undefined;
    if (includePreview) {
      const controller = new AbortController(); this._detectionCropAbort = controller; this.setState({ detectionNoteCapturing: true });
      try { const data = await captureDetectionCrop(selection, this.loadDetectionPreview, controller.signal); if (controller.signal.aborted || this.state.viewerDetectionNote !== selection) return; attachmentId = crypto.randomUUID(); await storeDetectionCrop(attachmentId, data); this._pendingDetectionImageId = attachmentId; if (controller.signal.aborted || this.state.viewerDetectionNote !== selection) { await deleteDetectionCrop(attachmentId); return; } }
      catch (error) { if (!controller.signal.aborted) this.showToast(this._owned('The detection image could not be saved. Retry or turn off the image attachment.')); return; }
      finally { if (this._detectionCropAbort === controller) { this._detectionCropAbort = null; this.setState({ detectionNoteCapturing: false }); } }
    }
    const finish = (point: { lon: number; lat: number }) => {
      this._detectionNotePickCancel = null;
      if (this.state.viewerDetectionNote !== selection || selection.imageId !== String(this.state.imageId) || !this.state.detectionsActive || !validDetectionNoteLocation(point)) return;
      this._pendingDetectionImageId = null;
      const draft = { ...selection, includePreview, attachmentId };
      this.setState({ viewerDetectionNote: null, detectionNotePicking: false });
      if (destination === 'workspace') { const seed = { ...draft, ...point, requestId: crypto.randomUUID() }; this._detectionWorkspaceMarkerOwner = seed.requestId; this._detectionWorkspaceImage = attachmentId || null; this.drawPendingNoteGraphic(point.lon, point.lat); this.setState({ detectionWorkspaceDraft: seed, fieldNotesListOpen: true, nearbyStripOpen: false }); }
      else this._fieldNoteDraft.open(point.lon, point.lat, undefined, { ...draft, destination });
    };
    if (selection.location && validDetectionNoteLocation(selection.location)) { finish(selection.location); return; }
    // Only detections without a verified map-feature association require ground picking.
    const begin = () => {
      if (this.state.viewerDetectionNote !== selection) return;
      this.setState({ detectionNotePicking: true });
      this._detectionNotePickCancel = this.requestWorkspaceNoteLocation(finish, () => { this._detectionNotePickCancel = null; this.setState({ detectionNotePicking: false }); });
    };
    if (this.state.isFullscreen) { this._detectionNoteAfterFullscreen = begin; void this.toggleFullscreen().catch(() => { this._detectionNoteAfterFullscreen = null; this.showToast(this._owned('Exit fullscreen, then choose the note location.')); }); } else begin();
  };
  private loadDetectionNoteAttachment = async (note: FieldNote, id: string, signal: AbortSignal): Promise<string> => {
    try { return await readDetectionCrop(id); } catch { /* Remote Enterprise readers use the real layer attachment. */ }
    if (!note.sharedGlobalId || !note.sharedLayerUrl || note.sharedLayerUrl !== this.sharedNotesUrl()) throw Error('Image unavailable for this Enterprise configuration.');
    const layer = new this.ArcGISModules.FeatureLayer({ url: note.sharedLayerUrl });
    try { await layer.load(); const field = layer.fields.find(item => item.type === 'global-id')?.name; if (!field || !/^\{[0-9a-f-]{36}\}$/i.test(note.sharedGlobalId)) throw Error('Invalid note.'); const result = await layer.queryFeatures({ where: `${field} = '${note.sharedGlobalId}'`, outFields: [layer.objectIdField], returnGeometry: false, num: 1 }, { signal }); const oid = result.features[0]?.attributes[layer.objectIdField]; if (!Number.isFinite(oid)) throw Error('Note unavailable.'); const files = await layer.queryAttachments({ objectIds: [oid] }); const file = files[oid]?.find(item => item.name === `detection-${id}.jpg`); if (!file) throw Error('Attachment unavailable.'); const [request] = await loadArcGISJSAPIModules(['esri/request']); const response = await request(`${note.sharedLayerUrl}/${oid}/attachments/${file.id}`, { responseType: 'blob', signal }); return await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(reader.error); reader.readAsDataURL(response.data); }); } finally { layer.destroy(); }
  };
  private loadDetectionPreview: DetectionPreviewLoader = async (imageId, signal) => {
    if (!/^\d+$/.test(imageId)) throw new Error('Invalid image reference.');
    const token = this.accessToken;
    const data = await this.runSequenceBackground(requestSignal => this.fetchMapillaryJson(`${GRAPH_API.BASE}/${imageId}?fields=thumb_1024_url`, token, requestSignal, 'thumbnail'), signal);
    if (typeof data.thumb_1024_url !== 'string') throw new Error('Preview unavailable.');
    return data.thumb_1024_url;
  };
  /** Invalidate detection consumers and release viewer tag/hover resources before a new image or filter takes ownership. */
  private clearDetectionOverlays() {
    this.cancelDetectionNoteLocation();
    if (this.state.viewerDetectionNote && !this.state.pendingFieldNote && !this.state.detectionWorkspaceDraft && !this._detectionWorkspaceMarkerOwner) this.clearPendingNoteGraphic();
    if (this.state.viewerDetectionNote) this.setState({ viewerDetectionNote: null, detectionNotePicking: false });

    this._detectionImageData = null;
    this._panoramaDetectionLabels?.dispose(); this._panoramaDetectionLabels = null;
    ++this._detectionLoadRequest;
    this._detectionAbort?.abort(); this._detectionAbort = null;
    this._pendingDetectionFocus = null;
    const tags = this.mapillaryViewer?.getComponent("tag");
    if (tags) {
      if ((tags as any)._detectionHoverCleanup) { (tags as any)._detectionHoverCleanup(); delete (tags as any)._detectionHoverCleanup; }
      delete (tags as any)._refreshDetectionLabels;
      tags.removeAll();
    }
    this.detectionTagMap.clear();
  }

  private syncDetectionLayerAvailability() {
    if (this.state.trafficSignsActive || this.state.objectsActive) { this.refreshDetectionExploration(); return; }
    this.clearDetectionOverlays();
    this.setState({ detectionsActive: false, targetDetectionId: null });
  }

  private getObjectDateNotice(): string | null {
    return objectDateNotice(this.state.selectedFeatureMetadata?.lastSeen, this.state.alternateImages);
  }

  // Keep fetched image polygons independent of the visual tag lifecycle.
  private objectDetections = new Map<string, {viewer:any; rows:any[]; partial?:boolean; frame?:DetectionFrame}>();
  private pendingObjectImage?:object;

  private rememberObjectDetections(imageId:string, viewer:any, rows:any[], image?:DetectionFrame['image'], partial=false){
    if(!viewer || viewer!==this.mapillaryViewer)return;
    const id=String(imageId);
    if(partial && this.objectDetections.get(id)?.viewer===viewer && !this.objectDetections.get(id)?.partial)return;
    this.objectDetections.delete(id);
    this.objectDetections.set(id,{viewer,rows,partial,frame:image && this.objectDetectionFrame(image,rows)});
    if(this.objectDetections.size>12)this.objectDetections.delete(this.objectDetections.keys().next().value!);
    if(id===String(this.state.imageId))this.syncObjectDetections();
  }

  private objectDetectionFrame(image:DetectionFrame['image'],rows:any[]):DetectionFrame{
    let cached:DetectionFrame['items']|undefined;
    let masks:number[][][][]|undefined;
    const vegetation=rows.filter(det=>typeof det?.value==='string' &&
      /^(nature[ _-]+)?vegetation$/i.test(det.value.trim()));
    return {image,detectionCount:rows.length,vegetationCount:vegetation.length,get vegetation(){
      return masks ??= vegetation.flatMap(det=>det.geometry
        ? decodeVegetationMasks(det.geometry) : []);
    },get items(){
      return cached ??= rows.flatMap(det=>{
        if(typeof det?.value!=='string' || !det.geometry)return [];
        try{
          const bounds=detectionThumbnailBounds(decodeAndNormalizeGeometry(det.geometry));
          return bounds ? [{value:det.value,...bounds}] : [];
        }catch{return [];}
      });
    }};
  }

  private vegetationRequest?:{id:string;viewer:any;controller:AbortController};
  private syncVegetationRequest(){
    const forms=this.objectForms,viewer=this.mapillaryViewer,id=String(this.state.imageId);
    const entry=this.objectDetections.get(id);
    const needed=forms?.active && forms.selected && viewer && this.state.imageId &&
      !this.state.imagePlaybackActive && !this._startupDisposed && (entry?.viewer!==viewer || entry?.partial);
    const previous=this.vegetationRequest;
    if(previous && (!needed || previous.id!==id || previous.viewer!==viewer)){
      previous.controller.abort();
      this.vegetationRequest=undefined;
      if(forms)forms.vegetationStatus=undefined;
    }
    if(!needed || !forms || this.vegetationRequest || !this.accessToken || this.state.detectionSummary?.loading && this.state.detectionsActive)return;
    const controller=new AbortController();
    const request=this.vegetationRequest={id,viewer,controller};
    forms.vegetationStatus='Loading detections…';
    const current=()=>this.vegetationRequest===request && !controller.signal.aborted && !this._startupDisposed &&
      viewer===this.mapillaryViewer && id===String(this.state.imageId) && forms===this.objectForms;
    const token=this.accessToken;
    const url=GRAPH_API.BASE+'/'+encodeURIComponent(id)+'/detections?fields=id,value,geometry';
    // Use only the cursor from Graph, never forward credentials to a paging URL.
    void this.runSequenceBackground(async signal=>{
      const rows:any[]=[],seen=new Set<string>();
      let cursor='';
      for(let page=0;page<10;page++){
        const data=await this.fetchMapillaryJson(url+'&limit=500'+(cursor?'&after='+encodeURIComponent(cursor):''),token,signal,'detections');
        if(!current())return;
        if(!Array.isArray(data?.data))throw new Error('Missing detection rows');
        rows.push(...data.data);
        if(!data.paging?.next)return {data:rows};
        cursor=data.paging.cursors?.after ?? new URL(data.paging.next).searchParams.get('after');
        if(!cursor || seen.has(cursor))break;
        seen.add(cursor);
      }
      throw new Error('Incomplete detection pages');
    },controller.signal)
      .then(async data=>{
        if(!current())return;
        if(!data)return;
        const image=await viewer.getImage();
        if(!current())return;
        if(String(image.id)!==id)throw new Error('Viewer moved');
        this.rememberObjectDetections(id,viewer,data.data,image);
      }).catch(()=>{
        if(!current())return;
        forms.vegetationStatus='Request failed · reselect to retry';
        this.objectFormsRevision++;this.forceUpdate();
      });
    queueMicrotask(()=>{if(current()){this.objectFormsRevision++;this.forceUpdate();}});
  }

  private syncObjectDetections(){
    this.syncVegetationRequest?.();
    const forms=this.objectForms, viewer=this.mapillaryViewer, id=String(this.state.imageId);
    const entry=this.objectDetections.get(id);
    if(!forms || !viewer || !entry || entry.viewer!==viewer){
      this.pendingObjectImage=undefined;
      forms?.setDetections(undefined);
      return;
    }
    forms.setDetections(entry.frame);
    if(entry.frame || !forms.active || !entry.rows.length || this.pendingObjectImage===entry)return;
    // Alternate capture lookups already fetched the polygons. Read only the viewer's current pose.
    this.pendingObjectImage=entry;
    void viewer.getImage().then((image:DetectionFrame["image"] & {id:string})=>{
      if(this.pendingObjectImage!==entry || this._startupDisposed || viewer!==this.mapillaryViewer ||
        this.objectDetections.get(id)!==entry || String(this.state.imageId)!==id || String(image.id)!==id)return;
      entry.frame=this.objectDetectionFrame(image,entry.rows);
      forms.setDetections(entry.frame);
    }).catch(()=>{}).finally(()=>{
      if(this.pendingObjectImage===entry)this.pendingObjectImage=undefined;
    });
  }

  private async findImageDetection(imageId: string, detectionId: string, signal: AbortSignal): Promise<any | null> {
    const viewer=this.mapillaryViewer;
    const rows:any[]=[];
    let partial=false;
    const result=await lookupImageDetection({
      fetchJson: async (url, token, requestSignal) => {
        const page=await this.fetchMapillaryJson(url, token, requestSignal, 'background');
        partial=!!page?.paging?.next;
        if(Array.isArray(page?.data))rows.push(...page.data);
        return page;
      },
      getToken: () => this.accessToken,
    }, imageId, detectionId, signal);
    if(!signal.aborted && rows.length)this.rememberObjectDetections(imageId,viewer,rows,undefined,partial);
    return result;
  }

  private async focusSelectedDetection(imageId: string, bounds: { x: number; y: number; width: number; height: number }) {
    const pending = this._pendingDetectionFocus;
    const viewer = this.mapillaryViewer;
    if (!pending || pending.imageId !== String(imageId) || pending.request !== this._alternateNavigationRequest || pending.request === this._focusedDetectionRequest || !viewer) return;
    try {
      const image = await viewer.getImage();
      if (this.mapillaryViewer !== viewer || this._pendingDetectionFocus !== pending || pending.request !== this._alternateNavigationRequest || String(image.id) !== String(imageId)) return;
      viewer.setCenter([bounds.x + bounds.width / 2, bounds.y + bounds.height / 2]);
      this._focusedDetectionRequest = pending.request;
    } catch { /* Wait for the matching image/detection event; don't center a different image. */ }
  }

  private loadAreaDetectionCategories = async (kind: "signs" | "objects", signal: AbortSignal): Promise<ReadonlySet<string> | null> => {
    const view = this.state.jimuMapView?.view;
    const extent = view?.extent;
    const geographic = extent?.spatialReference?.isGeographic ? extent :
      extent?.spatialReference?.isWebMercator ? webMercatorUtils.webMercatorToGeographic(extent) as __esri.Extent : null;
    if (!geographic || geographic.xmax - geographic.xmin >= 180 ||
        view!.zoom + 1e-4 < ZOOM.FEATURES_INTERACTIVE) return null;
    const wrap = (lon: number) => ((lon + 180) % 360 + 360) % 360 - 180;
    const boxes = turboFootprintBboxes([
      { lon: wrap(geographic.xmin), lat: geographic.ymin },
      { lon: wrap(geographic.xmax), lat: geographic.ymax },
    ]);
    const tiles = new Map<string, [number, number, number]>();
    for (const box of boxes) for (const tile of turboTiles(box, ZOOM.TILE_FETCH)) {
      const [x, y, z] = tile;
      tiles.set(`${kind}:${z}/${x}/${y}`, tile);
      if (tiles.size > 8) return null;
    }
    if (!tiles.size) return null;
    const codes = new Set<string>();
    const token = this.accessToken;
    const signs = kind === "signs";
    const timeout = AbortSignal.any([signal, AbortSignal.timeout(8000)]);
    for (const [key, [x, y, z]] of tiles) {
      timeout.throwIfAborted();
      let bytes = this._mapFeatureTiles.get(key);
      if (!bytes) {
        const url = signs ? TILE_URLS.TRAFFIC_SIGNS : TILE_URLS.OBJECTS;
        const tileUrl = url.replace("{z}", String(z)).replace("{x}", String(x)).replace("{y}", String(y));
        const response = await fetch(`${tileUrl}?access_token=${token}`, { signal: timeout });
        if (response.status === 404 || response.status === 204) bytes = new ArrayBuffer(0);
        else {
          if (!response.ok) throw new Error(`Detection tile request failed (${response.status})`);
          bytes = await readBoundedResponse(response, 4 * 1024 * 1024, "Detection tile exceeds the area scan limit.");
        }
        timeout.throwIfAborted();
        this._mapFeatureTiles.set(key, bytes);
        this.objectForms?.scheduleLabels?.();
      }
      if (!bytes.byteLength) continue;
      const layer = new VectorTile(new Pbf(new Uint8Array(bytes))).layers[signs ? "traffic_sign" : "point"];
      if (!layer) continue;
      const n = 2 ** z;
      for (let i = 0; i < layer.length; i++) {
        if (i % 250 === 0) {
          await new Promise(resolve => setTimeout(resolve, 0));
          timeout.throwIfAborted();
        }
        const feature = layer.feature(i), code = feature.properties.value;
        if (typeof code !== "string" || !code || codes.has(code) ||
            (!signs && code.includes("object--traffic-sign"))) continue;
        const point = feature.loadGeometry()?.[0]?.[0];
        if (!point) continue;
        const size = Number(feature.extent) || 4096;
        const lon = (x + point.x / size) / n * 360 - 180;
        const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + point.y / size) / n))) * 180 / Math.PI;
        if (boxes.some(([west, south, east, north]) => lon >= west && lon <= east && lat >= south && lat <= north)) codes.add(code);
      }
    }
    return codes;
  };

  private _mapFeatureExportAbort: AbortController | null = null;

  /**
   * Collect filtered map detections from source tiles for the requested geographic boxes.
   * @param signal Cancels tile collection; no viewport FeatureLayer is created for export.
   */
  private async collectMapFeatureExport(boxes: [number, number, number, number][], kinds: ("signs" | "objects")[], signal: AbortSignal): Promise<Blob> {
    const tiles = new Map<string, [number, number, number]>();
    for (const box of boxes) for (const tile of turboTiles(box, 14)) {
      tiles.set(tile.join("/"), tile);
      if (tiles.size * kinds.length > 64) throw new Error("This area is too large to export safely. Zoom closer and export again.");
    }
    const token = this.accessToken;
    const filters = new Map(kinds.map(kind => [kind, this._mapFeatureFilterCodes.get(kind)]));
    const chunks: BlobPart[] = ['{"type":"FeatureCollection","features":['];
    const seen = new Set<string>();
    let bytes = 0, count = 0;
    for (const kind of kinds) for (const [x, y, z] of tiles.values()) {
      if (signal.aborted) throw new DOMException("Export cancelled", "AbortError");
      const key = `${kind}:${z}/${x}/${y}`;
      let buffer = this._mapFeatureTiles.get(key);
      if (!buffer) {
        const controller = new AbortController();
        const abort = () => controller.abort(); signal.addEventListener("abort", abort, { once: true });
        const timeout = setTimeout(abort, 12000);
        try {
          const source = kind === "signs" ? TILE_URLS.TRAFFIC_SIGNS : TILE_URLS.OBJECTS;
          const response = await fetch(`${source.replace("{z}", String(z)).replace("{x}", String(x)).replace("{y}", String(y))}?access_token=${token}`, { signal: controller.signal });
          if (response.status === 404 || response.status === 204) buffer = new ArrayBuffer(0);
          else { if (!response.ok) throw new Error(`Export tile request failed (${response.status}). Try again.`); buffer = await response.arrayBuffer(); }
          if (signal.aborted) throw new DOMException("Export cancelled", "AbortError");
          this._mapFeatureTiles.set(key, buffer);
          this.objectForms?.scheduleLabels?.();
        } finally { clearTimeout(timeout); signal.removeEventListener("abort", abort); }
      }
      if (!buffer.byteLength) continue;
      if (buffer.byteLength > 16 * 1024 * 1024) throw new Error("An export tile exceeds the safe memory budget. Try a smaller region.");
      const layer = new VectorTile(new Pbf(new Uint8Array(buffer))).layers[kind === "signs" ? "traffic_sign" : "point"];
      if (!layer) continue;
      const code = filters.get(kind);
      const all = kind === "signs" ? DEFAULT_FILTER_LABELS.TRAFFIC_SIGNS : DEFAULT_FILTER_LABELS.OBJECTS;
      const matchesCategory = categoryMatcher(code, all);
      for (let i = 0; i < layer.length; i++) {
        if (i % 100 === 0) { await new Promise(resolve => setTimeout(resolve, 0)); if (signal.aborted) throw new DOMException("Export cancelled", "AbortError"); }
        const feature = layer.feature(i), attrs = feature.properties;
        if (attrs.id == null || !attrs.value || (kind === "objects" && String(attrs.value).includes("object--traffic-sign")) || !matchesCategory(attrs.value)) continue;
        const id = `${kind}/${attrs.id}`; if (seen.has(id)) continue;
        const point = feature.loadGeometry()?.[0]?.[0]; if (!point) continue;
        const extent = Number(feature.extent) || 4096, n = 2 ** z;
        const lon = (x + point.x / extent) / n * 360 - 180;
        const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + point.y / extent) / n))) * 180 / Math.PI;
        if (!boxes.some(box => lon >= box[0] && lon <= box[2] && lat >= box[1] && lat <= box[3])) continue;
        const text = JSON.stringify({ type: "Feature", geometry: { type: "Point", coordinates: [lon, lat] }, properties: { ...attrs, id: String(attrs.id), layer: kind } });
        bytes += text.length * 2;
        if (bytes > 32 * 1024 * 1024) throw new Error("This export exceeds the safe memory budget. Zoom closer and export again.");
        chunks.push((count++ ? "," : "") + text); seen.add(id);
      }
    }
    if (!count) throw new Error("No signs or objects match the current area and filters.");
    if (signal.aborted) throw new DOMException("Export cancelled", "AbortError");
    chunks.push("]}"); return new Blob(chunks, { type: "application/geo+json" });
  }

  private _objectPopupContent: HTMLElement | null = null;
  private _objectPopupView: __esri.MapView | __esri.SceneView | null = null;

  /** Opt-in, configuration-only diagnostics; never include popup content or credentials. */
  private traceObjectPopupDocking(view: __esri.MapView | __esri.SceneView, phase: string) {
    try {
      if (sessionStorage.getItem('mlyPopupDebug') !== '1') return;
      const widgetId = this.props.useMapWidgetIds?.[0];
      const config = widgetId ? getAppStore().getState().appConfig?.widgets?.[widgetId]?.config : null;
      const settings: Record<string, unknown> = {};
      const collect = (value: any, path: string, depth: number) => {
        if (!value || typeof value !== 'object' || depth > 8) return;
        for (const key of Object.keys(value)) {
          const next = path ? `${path}.${key}` : key;
          const item = value[key];
          if (/popup|dock/i.test(next) && /dock|position|breakpoint|enabled|width|height/i.test(key) && (item === null || ['string', 'number', 'boolean'].includes(typeof item))) settings[next] = item;
          else if (item && typeof item === 'object') collect(item, next, depth + 1);
        }
      };
      collect(config?.toJS ? config.toJS() : config, '', 0);
      const popup = view.popup;
      console.info('[Mapillary popup docking]', JSON.stringify({
        phase, mapWidgetId: widgetId,
        mapSettings: settings, viewSize: { width: view.width, height: view.height },
        popup: popup ? {
          dockEnabled: popup.dockEnabled, dockOptions: {
            position: typeof popup.dockOptions?.position === 'function' ? '[function]' : popup.dockOptions?.position,
            breakpoint: popup.dockOptions?.breakpoint, buttonEnabled: popup.dockOptions?.buttonEnabled
          },
          visible: popup.visible
        } : null
      }));
    } catch { /* Diagnostics must never affect map interaction. */ }
  }

  private applyMapPopupDocking(view: __esri.MapView | __esri.SceneView) {
    const widgetId = this.props.useMapWidgetIds?.[0];
    const config = widgetId ? getAppStore().getState().appConfig?.widgets?.[widgetId]?.config : null;
    const position = config?.popupDockPosition;
    if (config?.popupDockEnabled === false || !view.popup || !['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'].includes(position)) return;
    // openPopup lazily creates the SDK Popup in current Experience Builder versions.
    // Preserve its responsive breakpoint and other options; apply the Map widget's corner.
    view.popup.dockOptions = { ...view.popup.dockOptions, position };
    view.popup.dockEnabled = true;
  }

  private showSelectedObjectPopup() {
    const view = this.state.jimuMapView?.view;
    const selected = this._selectedMapFeature?.graphic;
    if (!view || !selected?.geometry || !this.state.selectedFeatureMetadata) return;
    this._objectPopupContent = document.createElement("div");
    this._objectPopupView = view;
    const code = selected.attributes?.value, kind = this._selectedMapFeatureKind;
    if (kind && code && this._objectDetailsAbort) {
      this._objectPopupContent.appendChild(this.detectionPreview(kind, String(code), String(selected.attributes.id), this._objectDetailsAbort.signal));
    }
    this._objectPopupContent.appendChild(document.createElement('div'));
    this.updateSelectedObjectPopup();
    this.traceObjectPopupDocking(view, 'before-open');
    this.applyMapPopupDocking(view);
    const opening = view.openPopup({ location: selected.geometry, title: String(this.state.selectedFeatureMetadata.name).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), content: this._objectPopupContent });
    void Promise.resolve(opening).then(() => {
      if (view.destroyed || this._objectPopupView !== view || view.popup?.content !== this._objectPopupContent) return;
      this.applyMapPopupDocking(view);
      this.traceObjectPopupDocking(view, 'after-open');
    }, () => { });
  }

  private updateSelectedObjectPopup() {
    const content = this._objectPopupContent?.lastElementChild as HTMLElement | null;
    const metadata = this.state.selectedFeatureMetadata;
    if (!content || !metadata) return;
    content.replaceChildren();
    content.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;font-size:12px;line-height:1.4";
    for (const [label, value] of [["First seen", metadata.firstSeen], ["Last seen", metadata.lastSeen]] as const) {
      const row = document.createElement("div");
      const date = value == null ? null : new Date(typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value);
      row.textContent = `${label}: ${date && Number.isFinite(date.getTime()) ? this._presentation.date(date) : "Not available"}`;
      content.appendChild(row);
    }
    if (this.state.featureMetadataLoading || this.state.featureMetadataError) {
      const status = document.createElement("p");
      this._presentation.bind(status, "textContent", () => this.state.featureMetadataLoading ? this._owned("Loading dates…") : this.state.featureMetadataError);
      status.setAttribute("role", "status"); content.appendChild(status);
    }
    const button = document.createElement("button");
    button.type = "button"; button.className = "mly-text-action"; this._presentation.bind(button, "textContent", () => this._owned("Associated images"));
    button.style.cssText = "padding:3px 7px;font-size:12px;white-space:nowrap;cursor:pointer";
    button.onclick = () => this.setState({ nearbyStripOpen: true, imageTrayTab: "object", fieldNotesListOpen: false });
    content.appendChild(button);
    const notice = this.getObjectDateNotice();
    if (notice) {
      const note = document.createElement("small"); note.textContent = notice;
      note.style.cssText = "flex-basis:100%;margin-top:3px;color:var(--calcite-color-text-2,#666)";
      content.appendChild(note);
    }
  }

  private _objectDetailsAbort: AbortController | null = null;
  /** Scopes metadata, thumbnails and outline enrichment to the selected map feature. */
  private _objectDetailsRequest = 0;
  private _objectDetailsCache = new TurboMetadataCache<any>(16);
  /** Scopes associated-capture navigation separately from feature-detail loading. */
  private _alternateNavigationRequest = 0;
  private _alternateNavigationAbort: AbortController | null = null;

  // The SDK renders its own vector tiles independently of the widget's pick cache.
  private iconTiles=new TurboTileCache(4*1024*1024);
  private decodedIcons=new WeakMap<ArrayBuffer,MapLabelPoint[]>();
  private releaseIconObserver?:()=>void;
  private observeIconTiles(){
    void loadArcGISJSAPIModules(['esri/config']).then(([config])=>{
      const hooks=config?.request?.interceptors;
      if(!hooks || this._startupDisposed || this.releaseIconObserver)return;
      const urls=/^https:\/\/tiles\.mapillary\.com\/maps\/vtp\/mly_map_feature_(traffic_sign|point)\/2\/(\d+)\/(\d+)\/(\d+)/;
      const hook={urls,after:(response:any)=>{
        const match=urls.exec(response.url);
        if(!match || !(response.data instanceof ArrayBuffer) || !response.data.byteLength)return;
        const token=response.requestOptions?.query?.access_token ?? new URL(response.url).searchParams.get('access_token');
        if(token!==this.accessToken)return;
        const [,source,z,x,y]=match;
        // Copy before ArcGIS transfers its buffer to a rendering worker.
        if(response.data.byteLength>4*1024*1024)return;
        this.iconTiles.set((source==='point'?'objects':'signs')+':'+z+'/'+x+'/'+y,response.data.slice(0));
        this.objectForms?.scheduleLabels();
      }};
      hooks.push(hook);
      this.releaseIconObserver=()=>{
        const i=hooks.indexOf(hook);
        if(i>=0)hooks.splice(i,1);
      };
    }).catch(()=>{}); // Widget tile cache and picked graphics remain available.
  }

  private *loadedMapLabels():Iterable<MapLabelPoint>{
    const graphic=this._selectedMapFeature?.graphic;
    if(typeof graphic?.attributes?.value==="string" && graphic.geometry)
      yield {lon:graphic.geometry.longitude,lat:graphic.geometry.latitude,value:graphic.attributes.value};
    const forms=this.objectForms,origin=forms?.rows[0];
    if(!forms || !origin)return;
    let radius=0;
    for(let k=0;k<forms.boxes.length;k+=12){
      const b=forms.boxes;
      radius=Math.max(radius,Math.abs(b[k]),Math.abs(b[k+1]),Math.abs(b[k+3]),Math.abs(b[k+4]));
    }
    const dy=(radius+5)/111320,dx=dy/Math.cos(origin.lat*Math.PI/180);
    for(const [key,buffer] of new Map([...this._mapFeatureTiles.snapshot(),...this.iconTiles.snapshot()])){
      if(!buffer.byteLength)continue;
      const [kind,address]=key.split(':');
      const [z,x,y]=address.split('/').map(Number),n=2**z;
      const latitude=(row:number)=>Math.atan(Math.sinh(Math.PI*(1-2*row/n)))*180/Math.PI;
      if(x/n*360-180>origin.lon+dx || (x+1)/n*360-180<origin.lon-dx ||
        latitude(y)<origin.lat-dy || latitude(y+1)>origin.lat+dy)continue;
      let items=this.decodedIcons.get(buffer);
      if(!items){
        items=[];
        try{
          const source=new VectorTile(new Pbf(new Uint8Array(buffer))).layers[kind==='signs'?'traffic_sign':'point'];
          for(let i=0;i<(source?.length??0);i++){
            const feature=source.feature(i),value=feature.properties.value;
            if(typeof value!=='string')continue;
            const p=feature.loadGeometry()?.[0]?.[0],extent=Number(feature.extent)||4096;
            if(!p)continue;
            items.push({value,lon:(x+p.x/extent)/n*360-180,
              lat:latitude(y+p.y/extent)});
          }
        }catch{ /* Ignore malformed tiles without affecting other labels. */ }
        this.decodedIcons.set(buffer,items);
      }
      yield* items;
    }
  }

  private _mapFeatureTiles = new TurboTileCache(4 * 1024 * 1024);
  private readonly _mapFeatureRequests = new SharedTileRequests();
  private _mapFeatureIndexes = new TurboIndexCache(8 * 1024 * 1024);
  private _selectedMapFeature: any = null;
  private _detectionToolsRequest = 0;
  private revealDetectionTools = () => { ++this._detectionToolsRequest; this.forceUpdate(); };
  private _selectedMapFeatureKind: "signs" | "objects" | null = null;
  private selectedMapFeatureEnabled(): boolean {
    return this._selectedMapFeatureKind === 'signs' ? !!this.state.trafficSignsActive : this._selectedMapFeatureKind === 'objects' ? !!this.state.objectsActive : false;
  }
  /** Invalidate selected-feature detail/navigation requests and clear their popup, tray and detection focus. */
  private clearSelectedMapFeature(kind?: "signs" | "objects"): void {
    if (kind && this._selectedMapFeatureKind !== kind) return;
    this._objectDetailsAbort?.abort(); ++this._objectDetailsRequest;
    this._alternateNavigationAbort?.abort(); ++this._alternateNavigationRequest;
    this._pendingDetectionFocus = null; this._selectedMapFeature = null; this._selectedMapFeatureKind = null;
    if (this._objectPopupContent && this._objectPopupView?.popup?.content === this._objectPopupContent) this._objectPopupView.closePopup();
    this._objectPopupContent = null; this._objectPopupView = null;
    this.setState({
      selectedFeatureMetadata: null, selectedFeatureLocation: null, alternateImages: [], isFetchingAlternates: false,
      featureMetadataLoading: false, featureMetadataError: '', alternateImagesError: '', targetDetectionId: null, imageTrayTab: 'nearby',
      ...(this.state.imageTrayTab === 'object' ? { nearbyStripOpen: false } : {})
    });
  }
  private _mapFeatureFilterCodes = new Map<string, MapCategoryFilter>();
  private _mapFeatureClickAbort: AbortController | null = null;
  private mapillaryTrafficSignsFeatureLayer: __esri.FeatureLayer | null = null;
  private mapillaryObjectsFeatureLayer: __esri.FeatureLayer | null = null;
  private turboCoverageLayer: __esri.VectorTileLayer | null = null;
  private _coverageRenderView: __esri.MapView | __esri.SceneView | null = null;
  private _coverageRenderWatch: { remove(): void } | null = null;
  private _coverageRenderAbort: AbortController | null = null;
  private readonly _coverageAnalysis = new CoverageAnalysisRun<__esri.MapView | __esri.SceneView>({
    map: () => this.state.jimuMapView,
    loading: () => !!this.state.coverageAnalysisLoading,
    coverageReady: () => !!this.turboCoverageLayer && !this.state.turboLoading,
    filters: () => this.getTurboFilters(),
    username: () => this.state.turboFilterUsername,
    configuredUsername: () => this.props.config.turboCreator,
    roadEndpoint: () => this.props.config.coverageRoadEndpoint?.trim(),
    regionalRoads: (signal, walking) => createOvertureRoadReader(signal, walking, true),
    overtureRoads: () => this.props.config.coverageOvertureInBrowser !== false ? fetchOvertureRoads : undefined,
    token: () => this.accessToken,
    turboActive: () => !!this.state.turboModeActive,
    watchExtent: (view, callback) => view.watch("extent", callback),
    geographic: view => {
      if (view.type === "2d" && view.width > 0 && view.height > 0) {
        const corners = [
          { x: 0, y: 0 }, { x: view.width, y: 0 },
          { x: 0, y: view.height }, { x: view.width, y: view.height },
        ].map(screen => view.toMap(screen));
        if (corners.every(point => point && Number.isFinite(point.longitude) && Number.isFinite(point.latitude))) {
          const longitudes = corners.map(point => point.longitude);
          const latitudes = corners.map(point => point.latitude);
          const xmin = Math.min(...longitudes), xmax = Math.max(...longitudes);
          const ymin = Math.min(...latitudes), ymax = Math.max(...latitudes);
          if (xmax > xmin && xmax - xmin < 180 && ymax > ymin) return { xmin, ymin, xmax, ymax };
        }
      }
      return webMercatorUtils.webMercatorToGeographic(view.extent) as __esri.Extent;
    },
    visitCoverage: (...args) => this.visitTurboCoverage(...args),
    translate: (...args) => this._t(...args),
    owned: message => this._owned(message),
    formatNumber: value => this._presentation.number(value),
    showToast: (message, ...args) => this.showToast(message, ...args),
    showCooldown: seconds => this.showToast(
      <OwnedMessage source={"Road server is rate-limited. Try again in {value0} seconds."} values={{ value0: String(seconds) }} />, 5000),
    update: patch => this.setState(patch),
    preview: (bbox, segments, tiers, signal, tiles) => this.previewCoverageBatch(bbox, segments, tiers, signal, tiles),
    publish: (bbox, innerBbox, segments, coverage, details) => {
      this.stopCoverageRendering();
      this._coverageAnalysisBbox = bbox;
      this.drawCoverageZone(innerBbox);
      this._coverageSegments = segments;
      this._regionalCoverageDetail = details;
      this._coverageCoveredFlags = coverage.segmentTiers.map(tier => tier !== "none");
      this._coverageSegmentTiers = coverage.segmentTiers;
      const view = this.state.jimuMapView?.view;
      const renderRevision = this._coverageRenderRevision;
      this.setState({ coverageResult: coverage, hiddenCoverageTiers: [], coverageSegmentsVisible: !!view }, () => {
        if (view && this.state.jimuMapView?.view === view && this._coverageRenderRevision === renderRevision &&
            this.state.coverageResult === coverage && this.state.coverageSegmentsVisible) {
          void this.drawCoverageSegments();
        }
      });
    },
    log: message => this.log(message),
  });

  private cancelCoverageAnalysis = () => this._coverageAnalysis.cancel();

  private _coverageRenderRevision = 0;
  private _coverageRenderLimited = false;

  /** Cancel incremental coverage drawing so retired analysis cannot continue adding graphics. */
  private stopCoverageRendering() {
    ++this._coverageRenderRevision;
    this._coverageRenderAbort?.abort(); this._coverageRenderAbort = null;
    this._coverageRenderWatch?.remove(); this._coverageRenderWatch = null;
    if (this._coverageSegmentsLayer) {
      this._coverageRenderView?.map?.remove(this._coverageSegmentsLayer);
      this._coverageSegmentsLayer.destroy(); this._coverageSegmentsLayer = null;
    }
    this._coverageRenderView = null; this._coverageRenderLimited = false;
  }

  private async refreshCoverageViewport(view: __esri.MapView | __esri.SceneView) {
    const layer = this._coverageSegmentsLayer;
    if (!layer || this._coverageRenderView !== view || this.state.jimuMapView?.view !== view || !this.state.coverageSegmentsVisible) return;
    this._coverageRenderAbort?.abort();
    const controller = new AbortController(); this._coverageRenderAbort = controller;
    const revision = this._coverageRenderRevision;
    const current = () => !controller.signal.aborted && revision === this._coverageRenderRevision && this._coverageSegmentsLayer === layer && this.state.jimuMapView?.view === view && this.state.coverageSegmentsVisible;
    try {
      const extent = view.extent;
      const geo = extent?.spatialReference?.isGeographic ? extent : webMercatorUtils.webMercatorToGeographic(extent) as __esri.Extent;
      if (!geo || ![geo.xmin, geo.xmax, geo.ymin, geo.ymax].every(Number.isFinite)) return;
      const width = geo.xmax - geo.xmin, height = geo.ymax - geo.ymin;
      const south = Math.max(-90, geo.ymin - height * .1), north = Math.min(90, geo.ymax + height * .1);
      const wrap = (lon: number) => ((lon + 180) % 360 + 360) % 360 - 180;
      const boxes: [number, number, number, number][] = width * 1.2 >= 180 ? [[-180, south, 180, north]] : turboFootprintBboxes([{ lon: wrap(geo.xmin - width * .1), lat: south }, { lon: wrap(geo.xmax + width * .1), lat: north }]);
      const regionalTiles = this.state.coverageResult?.regionalTiles;
      const visibleTiles = this._regionalCoverageDetail?.filter(tile => boxes.some(box =>
        tile.bounds[2] >= box[0] && tile.bounds[0] <= box[2] && tile.bounds[3] >= box[1] && tile.bounds[1] <= box[3]));
      const segments = visibleTiles ? visibleTiles.flatMap(tile => tile.segments) : this._coverageSegments;
      const tiers = visibleTiles ? visibleTiles.flatMap(tile => tile.segmentTiers) : this._coverageSegmentTiers;
      const display = await buildCoverageDisplayPaths(segments, tiers, visibleTiles ? [] : this._coverageCoveredFlags, boxes, controller.signal,
        this.state.coverageResult?.roadSource === "overture" ? 100_000 : undefined, !!regionalTiles);
      if (!current()) return;
      if (display.limited) {
        layer.removeAll();
        if (!this._coverageRenderLimited) this.showToast(this._t('appZoomCloserToDrawClassifiedStreetsFullAreaAnalysis'), 5000);
        this._coverageRenderLimited = true; return;
      }
      if (display.sampled && !this._coverageRenderLimited) {
        this.showToast(this._owned("Showing fewer classified streets at this zoom. Zoom in for more detail."), 5000);
      }
      this._coverageRenderLimited = display.sampled;
      const graphics = this.createCoverageGraphics(display.groups);
      if (regionalTiles?.some(tile => tile.status !== "complete")) {
        graphics.push(...this.createRegionalTileGraphics(regionalTiles, view.type === "3d"));
      }
      if (!current()) return;
      // One synchronous commit after preparation; no per-segment layer updates.
      layer.removeAll(); layer.addMany(graphics);
    } catch (error) {
      if (current()) this.showToast(this._t('appClassifiedStreetsCouldNotBeDrawnAnalysisAndRouting'), 4000);
    }
  }

  private createCoverageGraphics(groups: Record<import("../components/types").SegmentTier, [number, number][][]>): __esri.Graphic[] {
    const styles = {
      fresh: { color: [55, 213, 130, .9], width: 2, style: "solid" },
      aging: { color: [255, 193, 7, .95], width: 2, style: "solid" },
      stale: { color: [255, 110, 50, 1], width: 3, style: "solid" },
      none: { color: [220, 50, 50, 1], width: 3, style: "dash" },
    };
    const graphics: __esri.Graphic[] = [];
    for (const tier of ["fresh", "aging", "stale", "none"] as const) {
      const paths = groups[tier];
      for (let i = 0; i < paths.length; i += 512) graphics.push(new this.ArcGISModules.Graphic({
        geometry: { type: "polyline", paths: paths.slice(i, i + 512), spatialReference: { wkid: 4326 } },
        visible: !this.state.hiddenCoverageTiers?.includes(tier),
        symbol: { type: "simple-line", ...styles[tier] }, attributes: { coverage_tier: tier },
      }));
    }
    return graphics;
  }

  private createRegionalTileGraphics(tiles: import("../features/coverage/regionalCoverage").RegionalCoverageTile[], is3D: boolean) {
    return tiles.flatMap(({ bbox, status }) => {
      const properties = coverageZoneProperties(...bbox, is3D);
      const color = status === "complete" ? [54, 165, 118] : status === "failed" ? [246, 146, 58] : [58, 145, 240];
      const outline = new this.ArcGISModules.Graphic({
        ...properties,
        symbol: {
          ...properties.symbol, color: [...color, status === "failed" ? 0.14 : 0.025],
          outline: { ...properties.symbol.outline, color: [...color, 0.9], width: 1.5, style: status === "complete" ? "solid" : "dash" },
        },
        attributes: { regional_coverage: status },
      });
      if (status === "complete") return [outline];
      const [west, south, east, north] = bbox;
      const label = new this.ArcGISModules.Graphic({
        geometry: { type: "point", longitude: (west + east) / 2, latitude: (south + north) / 2, spatialReference: { wkid: 4326 } },
        symbol: {
          type: "text", text: status === "failed" ? this._owned("Tile failed") : this._owned("Tile pending"),
          color: [35, 34, 32], haloColor: [255, 255, 255], haloSize: 2, font: { size: 11, weight: "bold" },
        },
        attributes: { regional_coverage: status },
      });
      return [outline, label];
    });
  }

  private _coveragePreview?: { signal: AbortSignal; graphics: __esri.Graphic[]; tiles: __esri.Graphic[]; tileCount: number };

  private previewCoverageBatch(
    bbox: TurboBbox,
    segments: import("../utils/geoUtils").RoadSegment[],
    tiers: import("../components/types").SegmentTier[],
    signal: AbortSignal,
    tiles?: import("../features/coverage/regionalCoverage").RegionalCoverageTile[],
  ) {
    const view = this.state.jimuMapView?.view;
    if (!view || !this.ArcGISModules || signal.aborted) return;
    if (this._coveragePreview?.signal !== signal) {
      const preview = { signal, graphics: [] as __esri.Graphic[], tiles: [] as __esri.Graphic[], tileCount: tiles?.length ?? 0 };
      this._coveragePreview = preview;
      const previousLayer = this._coverageSegmentsLayer;
      const previousZone = this._coverageZoneGraphic;
      const previousLayerVisible = previousLayer?.visible;
      const previousZoneVisible = previousZone?.visible;
      if (previousLayer) previousLayer.visible = false;
      if (previousZone) previousZone.visible = false;
      signal.addEventListener("abort", () => {
        if (this._coveragePreview === preview) this._coveragePreview = undefined;
        if (!view.destroyed) view.graphics.removeMany([...preview.graphics, ...preview.tiles]);
        if (previousLayer && this._coverageSegmentsLayer === previousLayer) previousLayer.visible = previousLayerVisible ?? true;
        if (previousZone && this._coverageZoneGraphic === previousZone) previousZone.visible = previousZoneVisible ?? true;
      }, { once: true });
      const boundary = new this.ArcGISModules.Graphic(coverageZoneProperties(...bbox, view.type === "3d"));
      preview.graphics.push(boundary);
      view.graphics.add(boundary);
    }
    const groups: Record<import("../components/types").SegmentTier, [number, number][][]> =
      { fresh: [], aging: [], stale: [], none: [] };
    const preview = this._coveragePreview;
    if (!preview) return;
    const count = preview.tileCount ? Math.min(segments.length, Math.floor(100_000 / preview.tileCount)) : segments.length;
    for (let i = 0; i < count; i++) {
      const index = Math.floor(i * segments.length / count);
      const segment = segments[index];
      groups[tiers[index]].push([segment.start, segment.end]);
    }
    const graphics = this.createCoverageGraphics(groups);
    if (tiles) {
      view.graphics.removeMany(preview.tiles);
      preview.tiles = this.createRegionalTileGraphics(tiles, view.type === "3d");
      view.graphics.addMany(preview.tiles);
    }
    for (const graphic of graphics) preview.graphics.push(graphic);
    view.graphics.addMany(graphics);
  }

  private _coverageSegmentsLayer: __esri.GraphicsLayer | null = null;
  private _coverageZoneGraphic: __esri.Graphic | null = null;
  private _regionalCoverageDetail?: import("../features/coverage/regionalCoverage").RegionalCoverageDetail[];
  private _coverageSegments: import("../utils/geoUtils").RoadSegment[] = [];
  private _coverageCoveredFlags: boolean[] = [];
  private _coverageSegmentTiers: import("../components/types").SegmentTier[] = [];
  private _coverageAnalysisBbox: [number, number, number, number] | null = null;
  private turboCoverageLayerView: __esri.LayerView | null = null;
  private _spriteCache: Record<string, { img: HTMLImageElement; json: any }> = {};

  // Spatial Caching Trackers
  private _loadedTurboFiltersKey: string = "";
  private _userIdCache: Map<string, number | null> = new Map();
  private _turboLoadTask: Promise<void> = Promise.resolve();
  private _turboCoveragePending: {
    view: __esri.MapView | __esri.SceneView; map: __esri.Map;
    key: string; controller: AbortController; promise: Promise<void>;
  } | null = null;
  private _turboDecodeTask: Promise<void> = Promise.resolve();
  /** Identifies the foreground imagery selection; stale metadata/navigation must not publish against a newer selection. */
  private _selectionRequestId = 0;
  private readonly _sharedTileRequests = new SharedTileRequests({ limit: 6, reserved: 2,
    retentionAudit: typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('mlyPerf') === '1' &&
      new URLSearchParams(window.location.search).get('mlyRetention') === '1' });
  private readonly _sequenceTileIndex = new SequenceTileIndex();
  private readonly _backgroundRequests = new BackgroundRequestQueue(2);
  /** Explicit, read-only information enrichment. It never changes queue policy or foreground work. */
  private _imageInformationPositionChanged?: () => void;
  private readonly _imageInformationHost: ImageInformationHost = {
    hasImage: () => !!this._profileConfirmedImageId && this._profileConfirmedViewer === this.mapillaryViewer,
    isPaused: () => this._userPaused !== false,
    isVisible: () => this.props.state !== 'CLOSED' && this.props.visible !== false && (typeof document === 'undefined' || document.visibilityState !== 'hidden'),
    scope: () => this.accessToken,
    isCurrent: (viewer, id) => this.mapillaryViewer === viewer && this._profileConfirmedViewer === viewer && this._profileConfirmedImageId === id,
    seed: image => ({ ...normalizeImageInformation(String(image.id), this._turboMetadataCache.get(String(image.id))), ...viewerImageInformation(image) }),
    watchMapPosition: changed => {
      this._imageInformationPositionChanged = changed;
      return () => { if (this._imageInformationPositionChanged === changed) this._imageInformationPositionChanged = undefined; };
    },
    mapPosition: (viewer, id) => this.imageInformationMapPosition(viewer, id),
    load: (viewer, id, signal) => this._backgroundRequests.run(async queuedSignal => {
      const token = this.accessToken;
      const current = () => !queuedSignal.aborted && this._imageInformationHost.isPaused() && this._imageInformationHost.isVisible()
        && this._imageInformationHost.isCurrent(viewer, id) && !this.state.isLoading && this._imageryOpeningRequest == null && token === this.accessToken;
      if (!current()) throw new DOMException('Cancelled', 'AbortError');
      const data = await this.fetchMapillaryJson(`${GRAPH_API.BASE}/${encodeURIComponent(id)}?fields=${IMAGE_INFORMATION_FIELDS}`, token, queuedSignal, 'imageInfo');
      if (!current()) throw new DOMException('Cancelled', 'AbortError');
      if (String(data?.id) !== id) throw new Error('Image information identity mismatch.');
      return normalizeImageInformation(id, data);
    }, signal),
  };

  private imageInformationMapPosition(viewer: InformationViewer, id: string): ImagePosition | null {
    if (!this._imageInformationHost.isCurrent(viewer, id)) return null;
    const graphic = this.currentGreenGraphic;
    if (!graphic || this._selectionPulse?.view !== this.state.jimuMapView?.view || graphic.attributes?.image_id !== id) return null;
    const point = graphic.geometry as __esri.Point | undefined;
    return imagePosition(point?.longitude, point?.latitude);
  }

  private readonly _sequencePerformance = new SequencePerformance();
  private _tileRequestToken: string | null = null;
  private readonly _reverseAddressEnrichment = new ReverseAddressEnrichment<__esri.MapView | __esri.SceneView>({
    imageId: () => this.state.imageId,
    view: () => this.state.jimuMapView?.view,
    runBackground: (work, signal) => this.runSequenceBackground(work, signal),
    publish: address => this.setState({ address }),
    warn: error => console.warn('[Mapillary] Address enrichment unavailable:', error),
  });
  // Fixed for the mount. A reset starts a new trace without changing the test.
  private readonly _freezeMode = readFreezeTrial(typeof window === 'undefined' ? '' : window.location.search);
  private _freezeLayer?: ReturnType<typeof hideTrialCoverage>;
  private readonly _sceneTrial = this._freezeMode === 'mapOnly' ? 'sceneOnly' : readSceneTrial(typeof window === 'undefined' ? '' : window.location.search);
  private readonly _lineAudit = typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('mlyRepresentativeAudit') === '1'
    ? new WeakMap<object, { id: string; lon?: number; lat?: number }>() : undefined;
  private readonly _regionalReuse = typeof window !== 'undefined' && new URLSearchParams(window.location?.search ?? '').get('mlyRegionalReuse') === '1';
  private readonly _centerPriority = typeof window !== 'undefined' && new URLSearchParams(window.location?.search ?? '').get('mlyCenterPriority') === '1';
  private readonly _denseScan = typeof window !== 'undefined' && new URLSearchParams(window.location?.search ?? '').get('mlyDenseScan') !== '0';
  private readonly _seamlessPreview = typeof window !== 'undefined' && new URLSearchParams(window.location?.search ?? '').get('mlySeamlessPreview') !== '0';
  private readonly _localFrames = typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('mlyLocalFrames') === '1';
  private readonly _previewClick = typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('mlyPreviewClick') === '1';
  private readonly _progressivePick = typeof window === 'undefined' ? null :
    new URLSearchParams(window.location.search).get('mlyProgressivePick');
  private readonly _tileWorker = this._sceneTrial === 'normal' && typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('mlyPerf') === '1' &&
    new URLSearchParams(window.location.search).get('mlyTileWorker') === '1' ? new RepresentativeWorker() : undefined;
  private _observedSceneType?: string;
  private readonly observeSceneOnly = (jmv: JimuMapView) => {
    this._observedSceneType = jmv?.view?.type;
    this._sequenceDiagnostics.viewChanged();
  };
  private readonly _sequenceDiagnostics = new SequenceDiagnostics({
    sceneTrial: this._sceneTrial,
    freezeMode: this._freezeMode,
    navHighlightEnabled: () => this._nativeSequenceSelection.navigationEnabled,
    freezeLayer: () => this._freezeLayer?.(),
    tileWorkerStats: () => this._tileWorker?.snapshot(),
    retentionStats: () => this._sharedTileRequests.retentionStats,
    tileRetention: () => this._turboTileCache.retentionStats(),
    previewQueue: () => {
      const {active, queued} = this._backgroundRequests.stats;
      return {active, queued, limit: this._userPaused === false ? 1 : 2,
        opening: !!this.state.isLoading || this._imageryOpeningRequest != null,
        held: this._backgroundRequests.foregroundBusy};
    },
    prefetchStats: () => this._coverageTilePrefetch.audit?.snapshot(this._turboTileCache.snapshot()),
    meter: this._sequencePerformance,
    view: () => this._observedSceneType ?? this.state.jimuMapView?.view?.type,
    snapshot: () => this.sequenceDiagnosticsSnapshot(),
    resetSchedulerStats: () => { this._turboTileCache?.resetRetentionStats?.(); this._sharedTileRequests?.resetReuseStats(); this._coverageTilePrefetch?.resetAudit?.(); this._tileWorker?.resetStats(); },
    reset: () => { this._sequencePerformance.reset(); resetGraphStats(); this._sharedTileRequests?.resetReuseStats(); this._nearbyDiscovery?.resetStats(); },
    recordLongTask: duration => this._sequencePerformance.recordLongTask(duration),
  });
  private _hoverSequenceTiming: { finish(): void; cancel(): void } | undefined;
  private _imageSequenceTiming: { finish(): void; cancel(): void; mark?(phase: string): void } | undefined;
  private _hoverTimingAbort: AbortController | null = null;
  private _hoverTimingTarget: { sequenceId: string | null; view: unknown; work: Promise<void>; completion: Promise<void>; feedbackAt?: number } | null = null;
  private _viewerImageTiling: boolean | null = null;
  private readonly _sequenceVisibilityChange = () => {
    this._sequencePerformance.playbackFrame(false);
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
      this._hoverSequenceTiming?.cancel(); this._hoverTimingAbort?.abort();
      this._imageSequenceTiming?.mark?.('hidden');
      this._imageSequenceTiming?.cancel();
    }
  };
  private _timeTravelAvailability: TimeTravelAvailability | null = null;
  private _cachedSequencePreview: CachedSequencePreview | null = null;
  private _localSequenceDeferredRequest: number | null = null;
  private _imageryOpeningRequest: number | null = null;
  private _selectionAbort: AbortController | null = null;
  private _sequenceStorageDisabled = false;
  private _selectionRetry: { sequenceId: string; imageId: string; clickPoint?: { lon: number; lat: number }; nearestToClick?: boolean } | null = null;
  private _lastSuccessfulSelection: any = null;
  private _coverageNoticeHidden = false;
  private _nearbyFramesHintSeen = false;
  private _nearbyFramesHintTimer: ReturnType<typeof setTimeout> | null = null;
  private _coverageHelpButton = React.createRef<HTMLButtonElement>();
  private _focusCoverageHelp = (node: HTMLDivElement | null) => node?.focus();
  private _turboLoadingTimer: ReturnType<typeof setTimeout> | null = null;
  private _selectionPulse: SelectionPulse<__esri.Graphic, __esri.GraphicsLayer, __esri.MapView | __esri.SceneView> | null = null;
  private _nativeImageAnchorAbort: AbortController | null = null;
  private _nativeImageAnchorKey = '';
  private _directionAnchorAbort: AbortController | null = null;
  private _directionBearings = new Map<string, { token: string; bearing?: number }>();
  private _clickRippleAnimations: ClickRippleAnimations<__esri.Graphic, __esri.MapView | __esri.SceneView> | null = null;
  private _nativeCurrentImageMarker: NativeCurrentImageMarker | null = null;
  private _screenDirectionCone: ScreenDirectionCone | null = null;
  private readonly _currentImagePresentation = new CurrentImagePresentationOwner();
  /** Transfer current-image feedback to this map owner; shared-map presentation must not outlive its claim. */
  private claimCurrentImagePresentation(view: __esri.MapView | __esri.SceneView): void {
    if (!view?.map || view.destroyed || this.props.visible === false || this.props.state === 'CLOSED') return;
    this._currentImagePresentation.activate(view.map, String(this.props.id), () => {
      this._stopRoutePreview?.();
      this._nearbyDiscovery?.cancel();
      this.highlightNearbyPin?.(null);
      this._nativeImageAnchorAbort?.abort(); this._nativeImageAnchorAbort = null; this._nativeImageAnchorKey = '';
      if (this._coneRedrawRaf != null) { cancelAnimationFrame(this._coneRedrawRaf); this._coneRedrawRaf = null; }
      this._nativeCurrentImageMarker?.clear(); this._screenDirectionCone?.clear();
      this._selectionPulse?.dispose(); this._cameraCone?.dispose(view);
    });
  }
  private _cameraCone: CameraConeGraphics<__esri.Graphic, __esri.GraphicsLayer, __esri.MapView | __esri.SceneView> | null = null;
  private readonly _captureAvailability = new CaptureAvailability();
  private readonly _hoverArtwork = new HoverArtwork();
  private _deliveryHistory?: WeakMap<object, HoverArtwork>;
  private _turboMetadataCache = new TurboMetadataCache<any>();
  private _turboTileCache = new TurboTileCache(TURBO_LIMITS.tileCacheBytes,
    typeof window !== 'undefined' && new URLSearchParams(window.location?.search ?? '').get('mlyTileRetention') !== '0');
  private _turboIndexCache = new TurboIndexCache();
  private _turboIndexTask: Promise<void> = Promise.resolve();
  private _clickIndexTask: Promise<void> = Promise.resolve();
  private _indexBuildTask: Promise<void> = Promise.resolve();
  private _turboIndexPending = new Map<string, Promise<TurboSpatialIndex | null>>();
  private _turboIndexAbort = new AbortController();
  private _turboCoverageOriginalStyle: any = null;
  private _mapillaryCoverageStyle: any = null;
  private _turboCoverageAdded = false;
  private _turboCreatorId: number | undefined;
  private _turboHoverPickAbort: AbortController | null = null;
  private _turboHoverInfoAbort: AbortController | null = null;
  private _regionalMetadata?: {
    id: string; controller: AbortController;
    follow: (target: NonNullable<Widget["_coverageFrameHoverTarget"]>) => boolean;
  };
  private _turboPickWarning: string | null = null;
  private _turboDismissedWarning: string | null = null;
  private _nextEarlySequenceRequest = 0;
  private _unusedEarlyPreviews = 0;
  private _hoverBearingHints = new HoverBearingHintCache();
  private _coverageFrameLookup: CoverageFrameLookup | null = null;
  private _coverageFrameHoverTarget: {
    retryAfter?: number; adaptiveId?: string; sequenceThumbnailId?: string; sequenceUrlId?: string;
    key: string; sequenceId: string; location: { lon: number; lat: number }; lookup?: Promise<string | undefined>;
  } | null = null;
  private readonly _nearbyFrameImageLayers = new WeakMap<ArrayBuffer, VectorTile["layers"][string]>();
  private _turboHoveredScreen: { validContext?: () => boolean; previewOnly?: boolean; markerStart?: number; x: number; y: number; view?: __esri.MapView | __esri.SceneView; revision?: number; zoom?: number; sequence?: string } | null = null;
  private readonly _pickSources = new WeakMap<object, 'warm' | 'joined' | 'cold'>();
  private _representativePickCache: RepresentativePickCache | null = null;
  private _coverageHoverResume: CoverageHoverResume | null = null;
  private _coverageTouchHover: CoverageTouchHover | null = null;
  private _coverageHoverHandler: ((event: any) => void) | null = null;
  private _turboMapLeaveCleanup: (() => void) | null = null;
  private _turboClickPickAbort: AbortController | null = null;
  /** Rejects delayed SDK hit tests from an older click or retired map view. */
  private _mapClickRevision = 0;

  // Point Cloud Variables
  private _pointCloudCatalogController?: AbortController;
  private loadingCoverage?:PointCloudScope;
  private pointCloudRequestedScope?: { imageId: string; scope: PointCloudScope };
  private _pointCloudCache = new PointCloudClusterCache();
  /** Bind lazy host adapters once; construction starts no network, timer or SDK work. */
  private _pointCloudAcquisition = new PointCloudAcquisition<__esri.MapView | __esri.SceneView, PointCloudResult>({
    playing:()=>this._userPaused===false && !this._startupDisposed,
    onStreaming:active=>{
      if(!this._startupDisposed)this.setState({cloudStreaming:active});
    },
    windowFor:id=>this._liveSequenceFrames.markerWindow?.(id)?.points.slice(),
    covers:(result,id)=>{
      if(result.imageId===id)return true;
      const center=followCenter(result,id),origin=result.computedImageLocation;
      return !!center && distanceMeters(origin.lat,origin.lon,center.lat,center.lon)<25;
    },
    anchor:(result,id)=>{
      if(result.imageId===id)return result;
      // Keep the acquisition source. Re-anchor the displayed crop only for a
      // real shot in this reconstruction, never for a nearest trajectory dot.
      const center=followCenter(result,id),origin=result.computedImageLocation;
      if(!center || center.match!=='id' || distanceMeters(origin.lat,origin.lon,center.lat,center.lon)>25)return;
      const map=result.mapImageLocation ?? origin;
      return {...result,imageId:id,sourceImageId:result.sourceImageId ?? result.imageId,
        captureCenter:center,captureAltitude:center.alt,
        computedImageLocation:{lon:center.lon,lat:center.lat},
        mapImageLocation:{lon:center.lon+map.lon-origin.lon,lat:center.lat+map.lat-origin.lat}};
    },
    defaultScope: "capture",
    read: () => ({
      view: this.state.jimuMapView?.view, imageId: this.state.imageId, sequenceImages: this.state.sequenceImages,
      fullscreen: this.state.isFullscreen, visible: !!this.state.pointCloudVisible, loading: !!this.state.pointCloudLoading,
      follow: !!this.state.pointCloudFollowImages, paused: !!this.state.pointCloudAutoPaused
    }),
    readSequence: () => ({ complete: this._liveSequenceFrames.complete, sequenceId: this.state.sequenceId }),
    nearby: (id, imageId, signal) => this._sequenceDemand.corridor(id, imageId, signal, (a, b) => distanceMeters(a.lat, a.lon, b.lat, b.lon)),
    loadTransport: (session, corridor, onProgress) => {
      const scope = session.scope ?? "street";
      this.pointCloudRequestedScope = { imageId: session.imageId, scope };
      return loadPointCloud(session.imageId, this.accessToken, {
        signal: session.signal, cache: this._pointCloudCache, forceDiscovery: session.forceDiscovery, frustumCrop: false,
        scope, source: session.source, cropLengthMeters: POINT_CLOUD_CONFIG.FETCH_LENGTH, cropWidthMeters: POINT_CLOUD_CONFIG.FETCH_WIDTH,
        sequenceImages: corridor.map(image => ({ id: image.id, lon: image.lon, lat: image.lat })), onProgress,
      });
    },
    onContext: (imageId, points) => { this._pointCloudSequenceContext = { imageId, points }; },
    onContextError: error => console.warn('[Mapillary cloud] Nearby sequence context unavailable; using known image positions:', error),
    onStart: scope => { this.loadingCoverage=scope; this.setState({ pointCloudLoading: true, pointCloudAvailable: undefined }); },
    onResult: (result, session) => this.acceptPointCloudResult(result, session),
    onProgress: (status, session) => this.showPointCloudProgress(status, session),
    onError: (error, session) => {
      const message = session.signal.aborted ? "Point-cloud loading timed out or was cancelled. Retry to load this area." : (error as Error)?.message || "Load failed.";
      if (session.source) {
        this.showToast(this._owned(message === "No points from this reconstruction in the current corridor." ? message : "Could not load this source. Try again."), 3500);
        return;
      }
      console.warn("Point cloud load failed:", message);
      this.recordPointCloudIssue("Cloud unavailable for this image. " + message + " Try the next image or retry.", session.automatic);
    },
    onFinish: () => this.setState({ pointCloudLoading: false }),
    onWrongView: () => this.showToast(this._t('appPointCloudIsOnlyAvailableIn3dMapMode')),
    onPrevious: previous => {
      if (previous) this._pointCloudCatalogController?.abort();
      this.setState({ pointCloudPrevious: previous });
    },
    onCloseForBrowsing: () => {
      this.clearPointCloud(true);
      this.showToast(this._t('appPointCloudClosedForBrowsingChooseAutoFollowIn'), 3500);
    },
    waitForMapEdits: () => this._pointCloudMapLayer?.pending.catch(() => { }) || Promise.resolve(),
    schedule: (callback, delay) => setTimeout(callback, delay),
    cancelTimer: handle => clearTimeout(handle),
  });
  private _pointCloudMapLayer: PointCloudMapLayer<__esri.FeatureLayer, __esri.MapView | __esri.SceneView, PointCloudResult> | null = null;
  private _pointCloudAdaptiveDisplay: PointCloudAdaptiveDisplay | null = null;
  private _pointCloudViewerRenderer: PointCloudViewerRenderer | null = null;
  /** Bind live note/map state and SDK factories; the feature owns group/local-layer lifecycle. */
  private _fieldNoteMap = new FieldNoteMap<__esri.GroupLayer, __esri.GraphicsLayer, __esri.Graphic, __esri.MapView | __esri.SceneView>({
    readContext: () => ({ view: this.state.jimuMapView?.view, ready: !!this.ArcGISModules, disposed: this._sharedNotesDisposed }),
    readNotes: () => this.state.fieldNotes,
    readShared: () => ({ url: this.props.config.sharedFieldNotesUrl, loaded: !!this._sharedNotesLayer?.loaded, view: this._sharedNotesView }),
    clearPending: () => this.clearPendingNoteGraphic(),
    loadGroupFactory: async () => {
      const [GroupLayer] = await loadArcGISJSAPIModules(["esri/layers/GroupLayer"]);
      return properties => new GroupLayer(properties) as __esri.GroupLayer;
    },
    loadLayerFactory: async () => {
      const [GraphicsLayer] = await loadArcGISJSAPIModules(["esri/layers/GraphicsLayer"]);
      return properties => new GraphicsLayer(properties) as __esri.GraphicsLayer;
    },
    readGraphicFactory: () => {
      const { Graphic } = this.ArcGISModules;
      return (note, is3D) => {
        const properties = buildLocalNoteGraphic(note, is3D);
        const description = attachmentMetadata(comparisonNoteAttachment(note.note).text).text;
        return new Graphic({ ...properties, attributes: { ...properties.attributes, note: description } });
      };
    },
    configureFocusLayer: (layer, measured) => { layer.elevationInfo = { mode: measured ? 'absolute-height' : 'on-the-ground' }; },
    highlightNote: (view, layer, graphic, current) => startNoteHighlight(view, layer, graphic, current, () => this.applyMapPopupDocking(view)),
  });
  private _workspaceNoteLocation = new WorkspaceLocationPicker<__esri.MapView | __esri.SceneView>();
  /** Map intent only; workspace auth, categories and draft content remain feature-owned. */
  private requestWorkspaceNoteLocation: WorkspaceLocationRequest = (picked, cancelled) => {
    this._workspaceNoteLocation.cancel();
    const view = this.state.jimuMapView?.view;
    if (!view || view.destroyed || !view.map) { this.showToast(this._owned('Connect a map before choosing a contribution location.')); cancelled(); return () => { }; }
    this._fieldNoteMap.clearHighlight(); this._coverageHoverResume?.leave(); this._turboHoverPickAbort?.abort(); this.clearTurboHover();
    const container = view.container as HTMLElement, previous = container?.style.cursor;
    if (container) container.style.cursor = 'crosshair';
    const restore = () => { if (container?.style.cursor === 'crosshair') container.style.cursor = previous || ''; };
    return this._workspaceNoteLocation.begin(view, point => { restore(); this.drawClickRipple(point.lon, point.lat, [245, 166, 35]); picked(point); }, () => { restore(); cancelled(); });
  };
  /** Bind file intent to local state/persistence/renderers; conversion and browser work stay in feature. */
  private _fieldNoteFiles = new FieldNoteFiles({
    readNotes: () => this.state.fieldNotes,
    setNotes: (notes, callback) => this.setState({ fieldNotes: notes }, callback),
    persist: notes => this.saveFieldNotesToStorage(notes),
    drawMapNotes: () => this.drawFieldNoteGraphics(),
    updateViewerNotes: () => this.updateViewerFieldNoteMarkers(),
    notify: notice => showFieldNoteFileFeedback((...args) => this.showToast(...args), notice),
    logExportError: error => console.error("Field notes export failed", error),
    logImportError: error => console.error("Field notes import failed:", error),
  });
  /** Coordinate local collection changes; storage, graphics and shared-save authority stay separate. */
  private _localNoteCollection = new LocalNoteCollection({
    readNotes: () => this.state.fieldNotes,
    isSaving: id => this._sharedNoteSaves.has(id),
    anySaving: () => !!this._sharedNoteSaves.size,
    isEditing: () => !!this.state.fieldNoteEditor?.saving,
    restore: applyNotes => restoreLocalNotes(this.FIELD_NOTES_STORAGE_KEY, applyNotes),
    persist: notes => this.saveFieldNotesToStorage(notes),
    setNotes: (notes, callback) => this.setState({ fieldNotes: notes }, callback),
    drawMapNotes: () => this.drawFieldNoteGraphics(),
    updateViewerNotes: () => this.updateViewerFieldNoteMarkers(),
    notifyCleared: () => showLocalNotesClearedFeedback((...args) => this.showToast(...args), this.props.config.sharedFieldNotesEnabled),
  });
  /** Bind draft intent to existing state, marker, persistence and shared-note publication owners. */
  private _fieldNoteDraft = new FieldNoteDraft({
    readState: () => this.state,
    setState: (update, callback) => this.setState(update, callback),
    drawRipple: (...args) => this.drawClickRipple(...args),
    drawPending: (...args) => this.drawPendingNoteGraphic(...args),
    clearPending: () => this.clearPendingNoteGraphic(),
    persist: notes => this.saveFieldNotesToStorage(notes),
    drawMapNotes: () => this.drawFieldNoteGraphics(),
    updateViewerNotes: () => this.updateViewerFieldNoteMarkers(),
    publish: id => this.publishFieldNote(id),
    notify: (kind, enabled) => showFieldNoteDraftFeedback((...args) => this.showToast(...args), kind, enabled),
    now: () => Date.now(), random: () => Math.random(),
  });
  /** Resolve annotation coordinates from live retained cloud data; note creation stays with field notes. */
  private _annotationCloudPick = new PointCloudAnnotationPicker({
    readResult: () => this._pointCloudAcquisition.result,
    isCloudVisible: () => !!this.state.pointCloudVisible,
    annotate: (lon, lat, altitude) => this.handleAnnotationMapClick(lon, lat, altitude),
    warn: error => console.warn("HitTest failed for Point Cloud", error),
  });
  private pointCloudMapSelection: { remove(): void } | null = null;
  private pointCloudMapSelectionRevision = 0;

  private highlightPointCloudMapSelection(objectId: number | null): void {
    this._pointCloudMapLayer?.setSelectedObjectId?.(objectId);
    const revision = ++this.pointCloudMapSelectionRevision;
    this.pointCloudMapSelection?.remove();
    this.pointCloudMapSelection = null;
    if (objectId === null) return;

    const owner = this._pointCloudMapLayer;
    const view = this.state.jimuMapView?.view;
    const layer = owner?.layer;
    const result = this._pointCloudAcquisition.result;
    if (!view || view.destroyed || !layer || owner?.view !== view) return;
    void view.whenLayerView(layer).then(layerView => {
      if (revision !== this.pointCloudMapSelectionRevision || this.state.jimuMapView?.view !== view ||
          view.destroyed || owner.layer !== layer || this._pointCloudAcquisition.result !== result) return;
      this.pointCloudMapSelection = (layerView as __esri.FeatureLayerView).highlight(objectId);
    }).catch(error => {
      if (revision === this.pointCloudMapSelectionRevision && !view.destroyed) console.warn('Could not highlight the selected cloud point:', error);
    });
  }

  /** Route existing SDK hits; enterprise notes, annotation picking and image navigation stay outside. */
  private cloudSourceLabel(role: unknown) {
    return role === 'capture' ? this._owned('Selected capture') : role === 'sequence' ? this._owned('Same sequence') :
      role === 'component' ? this._owned('Same connected component') : role === 'nearby' ? this._owned('Nearby capture') : '';
  }

  private describeCloudPoint(point: PointCloudPoint) {
    const result = this._pointCloudAcquisition.result;
    if (!result || result.imageId !== this.state.imageId || this.state.pointCloudPrevious || this.state.pointCloudLoading) return;
    this.setState({cloudInspection:{point,imageId:result.imageId}});
  }

  private dismissCloudPoint = () => {
    if (!this.state.cloudInspection) return;
    this.gpuSession?.node?.mark(-1,true);
    this._pointCloudViewerRenderer?.setPinnedPoint(null);
    this.highlightPointCloudMapSelection(null);
    this.redrawPhoto();
    this.setState({cloudInspection:undefined});
  };

  private renderCloudPointCard(expand?:()=>void) {
    const selected=this.state.cloudInspection;
    if (!selected || !this.state.pointCloudVisible || this.state.pointCloudLoading || this.state.pointCloudPrevious) return null;
    const result=this._pointCloudAcquisition.result;
    if (!result || selected.imageId!==this.state.imageId || result.imageId!==selected.imageId) return null;
    const {point}=selected;
    // Match the scene geometry. Photo-only altitude alignment never changes these values.
    const lat=point.lat+this._nudgeY/111320;
    const lon=point.lon+this._nudgeX/(111320*Math.cos(this._cameraLat*Math.PI/180));
    const origin=result.computedImageLocation;
    const distance=distanceMeters(origin.lat,origin.lon,point.rawLat,point.rawLon);
    const metres=(n:number)=>Number.isFinite(n)
      ? this._presentation.number(n,{style:'unit',unit:'meter',maximumFractionDigits:2}) : '—';
    const index=point.sourceCluster ?? -1;
    const source=result.reconstructions?.[index];
    const role=this.cloudSourceLabel(source?.relation);
    const view=this.state.jimuMapView?.view;
    const local=this.state.pointCloudColorMode==='local' ? localGroundModel(result,this._baseAlt)(point) : undefined;
    const details:Array<[string,string]>=[];
    if(this.state.cloudDisplay?.enhancedMode){
      const {r,g,b}=point;
      if([r,g,b].every(Number.isFinite)){
        details.push(['Original RGB',[r,g,b].join(', ')],['Excess green',((2*g-r-b)/(r+g+b+1)).toFixed(3)]);
      }
      const full=this.semanticController?.cached(result.points);
      const rows=full?result.points:this._filteredPointCloudPoints;
      const data=full ?? this.semanticController?.cached(rows);
      const row=data?rows.indexOf(point):-1;
      if(data && row>=0){
        const cls=data.classIds[row],id=data.objectIds?.[row]??0,box=data.objectCatalog,k=(id-1)*12;
        details.push(['Point class',this._owned(['Unknown','Ground','Buildings','Vegetation','Street Object'][cls]??'Noise')],
          ['Local height',metres(data.hag[row])]);
        if(id && box && k+11<box.length && box[k+6]===3){
          details.push(['Object',this._owned(box[k+7]===1?'Tree':'Probable Tree')],
            ['Cluster','#'+id+' · '+box[k+8]+' pts']);
          const score=data.treeScores?.[id-1];
          if(score)details.push(['Crown score',score+'/100']);
        }else if(data.objectIds && cls===3){
          details.push(['Object',this._owned(cls===3 && data.hag[row]<.85?'Below tree height cutoff':'No assigned object')]);
        }
        if(data.treeTrace){
          const report=treeDiagnostics(data.treeTrace,row);
          if(report.length)details.push(...report);
          else details.push(['Tree checks',id && box?.[k+7]===2?'Reserved for pole':
            data.hag[row]<.85?'Below 0.85 m':'Outside candidate passes']);
        }
      }
    }
    return <PointDetailsCard details={details} expand={expand} fullscreen={this.state.isFullscreen}
      localHeight={this.state.pointCloudColorMode==='local' ? (local==null ? this._owned('Unknown') : metres(local)) : undefined}
      sample={point} countNearby={() => {
        const counts = [0,0,0,0];
        const east = 111320*Math.cos(point.lat*Math.PI/180);
        for (const index of pointCloudNeighbors(result,point,2)) {
          const p=result.points[index], delta=Math.abs(p.lon-point.lon);
          const d2=(Math.min(delta,360-delta)*east)**2+((p.lat-point.lat)*111320)**2+(p.alt-point.alt)**2;
          if (d2<=0.0625) counts[0]++;
          if (d2<=0.25) counts[1]++;
          if (d2<=1) counts[2]++;
          counts[3]++;
        }
        return counts;
      }}
      height={metres(point.alt-this._baseAlt+this._nudgeZ)} distance={metres(distance)}
      altitude={metres(point.alt)} altitudeLabel={this._owned("Absolute Altitude")}
      source={index<0 ? '—' : ['#'+(index+1),role].filter(Boolean).join(' · ')}
      lat={lat.toFixed(6)} lon={lon.toFixed(6)}
      copy={()=>void this.copyImageCoordinates(lat,lon)}
      close={this.dismissCloudPoint}
      locate={view?.type==='3d' && !view.destroyed ? ()=>{
        void view.goTo({target:[lon,lat],scale:Math.min(view.scale,600),
          heading:view.camera.heading,tilt:view.camera.tilt}).catch(error=>{
          if (error?.name!=='AbortError') this.log('Point navigation failed',error);
        });
      } : undefined}
      isolate={source?.key && (result.reconstructions?.length ?? 0)>1 ? ()=>{
        this.dismissCloudPoint();
        this.isolateLoadedCluster(source.key);
      } : undefined}/>;
  }

  /** Resolve the visible photo sample, then use the same map frame and raw sample as a scene hit. */
  private measurePhotoPoint = (x:number, y:number, width:number, height:number, radius:number,
      assist?:{smart:boolean;preview?:(dx:number,dy:number,selected:boolean)=>void}) => {
    const s=this.state, display=s.cloudDisplay, renderer=this._pointCloudViewerRenderer;
    const result=this._pointCloudAcquisition.result;
    if (!s.isMeasureMode || s.isLassoMode || !s.pointCloudVisible || s.pointCloudLoading ||
        s.pointCloudPrevious || display.target==='scene' || display.comparing || display.opacity===0 ||
        !result || result.imageId!==s.imageId || !s.jimuMapView?.view || s.jimuMapView.view.destroyed) return;
    const cloud=this.gpuSession?.resident;
    if (!renderer?.ready || this.sourceHeightPreview || (cloud ? cloud.result!==result : this._pointCloudMapLayer?.updating)) {
      if (!assist?.preview) this.showToast(this._t('appUpdatingPointCloudDisplaySelectThePointAgainIn'),2000);
      return;
    }
    const points=this._filteredPointCloudPoints;
    const base=cloud?.base ?? this._baseAlt, up=cloud?.up ?? this._nudgeZ;
    const options=assist?.smart && !assist.preview ? {smart:true, outcome:(value:'moved'|'confirmed'|'fallback')=>{
      this.showToast(this._owned(value==='moved' ? 'Snapped to a nearby supported point.' :
        value==='confirmed' ? 'Exact point has nearby support.' : 'No supported candidate. Used the exact point.'),2200);
    }} : assist;
    const index=renderer.photoHover(x,y,width,height,radius,(sample,i)=>
      points[i]===sample && (!this._groundMode || sample.alt-base+up < POINT_CLOUD_CONFIG.GROUND_MODE_HEIGHT_M),options);
    if (assist?.preview) return;
    const point=points[index];
    if (!point) { this.showToast(this._t('cloudPickMiss'),2200); return; }
    const lat=cloud?.lat ?? this._cameraLat;
    const longitude=point.lon+(cloud?.east ?? this._nudgeX)/(111320*Math.cos(lat*Math.PI/180));
    const latitude=point.lat+(cloud?.north ?? this._nudgeY)/111320;
    const z=point.alt-base+up;
    if ([longitude,latitude,z].every(Number.isFinite)) this._pointCloudHits.measurePoint(point,{longitude,latitude,z});
  };

  private inspectPhotoPoint = (x:number, y:number, width:number, height:number, radius:number) => {
    const renderer = this._pointCloudViewerRenderer;
    const projection = renderer?.getProjection();
    const {cloudDisplay,pointCloudVisible,pointCloudPrevious,pointCloudLoading,isLassoMode,isMeasureMode,isSightMode,isViewshedMode} = this.state;
    if (!renderer?.ready || !projection || !pointCloudVisible || pointCloudPrevious || pointCloudLoading ||
        cloudDisplay.target === 'scene' || cloudDisplay.comparing || isLassoMode || isMeasureMode || isSightMode || isViewshedMode ||
        !width || !height || this._pointCloudAcquisition.result?.imageId !== this.state.imageId) return;
    const points = this._filteredPointCloudPoints;
    let best = -1, limit = radius * radius, depth = Infinity;
    selectLassoIndices(points, [[x-radius,y-radius],[x+radius,y-radius],[x+radius,y+radius],[x-radius,y+radius]],
      projection,width,height,geodeticToEnu,(index,distance,px,py) => {
        if (px < 0 || px > width || py < 0 || py > height ||
            (this._groundMode && points[index].alt-this._baseAlt+this._nudgeZ >= POINT_CLOUD_CONFIG.GROUND_MODE_HEIGHT_M)) return;
        const delta = (px-x)**2+(py-y)**2;
        if (delta < limit || (delta === limit && distance < depth)) {
          best = index; limit = delta; depth = distance;
        }
      });
    if (best < 0) { this.dismissCloudPoint?.(); this.showToast(this._t('cloudPickMiss'),2200); return; }
    this.gpuSession?.node?.mark(best,true);
    renderer.setPinnedPoint(points[best]);
    this.redrawPhoto();
    const owner = this._pointCloudMapLayer;
    const id = owner && !owner.updating && owner.confirmedIndex(best) ? this.pointCloudObjectIds([best])[0] : undefined;
    this.highlightPointCloudMapSelection(id ?? null);
    this.describeCloudPoint(points[best]);
  };

  private _pointCloudHits = new PointCloudHitRouting<__esri.Point & PointCloudHitGeometry>({
    readState: () => this.state,
    readResult: () => this._pointCloudAcquisition.result,
    mapUpdating: () => !!this._pointCloudMapLayer?.updating,
    setMeasurement: (points, callback) => this.setState({ measurePoints: points }, callback),
    updateMeasurement: () => this.updateMeasurementGraphics(),
    readSight: () => this._sight,
    placeViewshed: (geometry,index) => {
      this.pendingImageObserver=false;
      return this.ensureViewshedOwner().place(geometry,index==null?undefined:this._pointCloudAcquisition?.result?.points[index]);
    },
    readRenderer: () => this._pointCloudViewerRenderer,
    readViewer: () => this.mapillaryViewer,
    notifyUpdating: () => this.showToast(this._t('appUpdatingPointCloudDisplaySelectThePointAgainIn'), 2000),
    inspectFeature: (layer,attrs) => {
      const owner=this._pointCloudMapLayer;
      if(!owner?.layer)return false;
      const state=this.state,result=this._pointCloudAcquisition.result;
      if(layer!==owner.layer || owner.layer.destroyed || !owner.layer.visible ||
         owner.view!==state.jimuMapView?.view || !state.pointCloudVisible || state.isLassoMode ||
         state.isSightMode || state.isViewshedMode || state.cloudDisplay?.comparing ||
         state.cloudDisplay?.target==='photo' || state.pointCloudLoading || state.pointCloudPrevious ||
         !result || result.imageId!==state.imageId)return true;

      // Confirm the ArcGIS assignment against the current crop. ObjectIDs
      // can differ from both the reconstruction and filtered array indices.
      const index=owner.resolveHoverIndex(attrs);
      const point=this._filteredPointCloudPoints[index];
      const original=attrs.originalIndex ?? attrs.originalindex;
      if(!point || (typeof original==='number' && result.points[original]!==point))return true;
      const id=owner.objectIds([index])[0];
      if(!Number.isFinite(id))return true;
      this.highlightPointCloudMapSelection(id);
      this._pointCloudViewerRenderer?.setPinnedPoint(point);
      this.redrawPhoto();
      this.describeCloudPoint(point);
      return true;
    },
    highlightMapSelection: objectId => {
      if (this.state.cloudInspection) this.setState({cloudInspection:undefined});
      if (this._pointCloudMapLayer?.layer) this.highlightPointCloudMapSelection(objectId);
    },
  });
  /** Bind tool policy to live React state and existing feature owners; no new resources. */
  private _pointCloudTools = new PointCloudTools({
    readState: () => this.state,
    setState: (updater, callback) => this.setState(updater, callback),
    updateMeasurement: () => this.updateMeasurementGraphics(),
    clearSightResource: () => this._sight?.clear(),
    activateSight: () => this.ensureSightOwner().activate(),
    clearSight: () => this.clearSight(),
    clearViewshed: () => this.clearViewshed(),
    clearLasso: () => this.clearLasso(),
    notify: tool => showPointCloudToolFeedback((...args) => this.showToast(...args), tool),
  });
  /** Bind existing resource owners lazily; construction starts no cleanup or SDK work. */
  private _pointCloudLifecycle = new PointCloudLifecycle({
    readState: () => this.state,
    acquisition: () => this._pointCloudAcquisition,
    adaptive: () => this._pointCloudAdaptiveDisplay,
    map: () => this._pointCloudMapLayer,
    lasso: () => this._lasso,
    measurement: () => this._measurement,
    sight: () => this._sight,
    rings: () => this._rings,
    dismissProgress: () => this._toastNotifications.dismiss("point-cloud-progress"),
    cancelNudge: () => this._debouncedNudgeRender?.cancel?.(),
    clearViewerData: () => {
      this._pointCloudCatalogController?.abort();
      if (this.state.pointCloudCatalog) this.setState({ pointCloudCatalog: undefined });
      this.clearPointCloudSceneFocus?.();
      this.highlightPointCloudMapSelection(null);
      this._pointCloudSequenceContext = null;
      this.tomography?.reset();
      this.cloudScan?.reset();
      this.removeViewerPointCloudRenderer(); this._filteredPointCloudPoints = [];
    },
    setState: (patch, callback) => this.setState(patch, callback),
    canUpdateMeasurement: () => !!this.state.jimuMapView?.view?.map && !this.state.jimuMapView.view.destroyed,
    updateMeasurement: () => this.updateMeasurementGraphics(),
    clearViewshed: () => this.clearViewshed(),
    clearLasso: () => this.clearLasso(),
    clear: reset => this.clearPointCloud(reset),
    load: () => this.loadPointCloudLayer(),
  });
  /** Apply accepted results without duplicating acquisition, scene edits or viewer ownership. */
  private _pointCloudResult = new PointCloudResultApplication({
    readState: () => this.state,
    readAcquisition: () => this._pointCloudAcquisition,
    settledGpu: () => !!this.state.cloudGpu && !!this.state.cloudDisplay?.enhancedMode && !this.state.imagePlaybackActive && !this._pointCloudAcquisition.committingStream,
    clearMapSelection: () => this.highlightPointCloudMapSelection(null),
    readCamera: () => ({ lon: this._cameraLon, lat: this._cameraLat }),
    setCamera: (lon, lat) => { this._cameraLon = lon; this._cameraLat = lat; },
    readBearing: () => this.getStreetBearing(),
    clearLasso: () => this.clearLasso(),
    resetOffsets: () => { this._nudgeX = 0; this._nudgeY = 0; this._nudgeZ = 0; },
    setBaseAltitude: altitude => { this._baseAlt = altitude; },
    setState: patch => this.setState(patch),
    renderMap: silent => this.renderPointCloudMapLayer(silent),
    drawRings: radius => this.drawConcentricRings(radius),
    setFilteredPoints: points => { this._filteredPointCloudPoints = points; },
    readViewerRenderer: () => this._pointCloudViewerRenderer,
    resizeViewer: () => this.mapillaryViewer?.resize(),
    prepareReplacement: () => {
      this.stopPhotoPreview?.();
      this.cancelPhotoAlignment?.();
      this._pointCloudViewerRenderer?.prepareReplacement?.(this.alignPhoto);
    },
    attachViewer: (result, imageId) => this.addViewerPointCloudRenderer(result, imageId),
    recordIssue: (...args) => this.recordPointCloudIssue(...args),
    notifyLoaded: (result, points) => this._pointCloudAcquisition.committingStream ? undefined : showPointCloudLoadedFeedback((...args) => this.showToast(...args), result, points,
      this.state.pointCloudLength, this.state.pointCloudWidth,
      this.state.cloudArea && this._t('cloudVisibleCount', {count:this._presentation.number(points.length)})),
    config: POINT_CLOUD_CONFIG,
  });
  /** Bind crop state and viewer subset authority without retaining a second cloud copy. */
  private _pointCloudCrop = new PointCloudCrop({
    readState: () => this.state,
    readResult: () => this._pointCloudAcquisition.result,
    readCamera: () => ({ lon: this._cameraLon, lat: this._cameraLat }),
    readBearing: () => this.getStreetBearing(),
    readViewerRenderer: () => this._pointCloudViewerRenderer,
    setState: (patch, callback) => this.setState(patch, callback),
    setFilteredPoints: points => {
      this._filteredPointCloudPoints = points;
      const resident = this.gpuSession?.resident;
      if (resident) this._pointCloudMapLayer?.summarize(resident.result, points.length);
    },
    residentPoints: () => {
      const session=this.gpuSession;
      if (session?.resident && session.resident.result === this._pointCloudAcquisition.result)
        return session.node?.subset(session.resident.result.points);
      return undefined;
    },
    renderMap: () => {
      if (this.state.cloudArea && this.commitGpuArea()) return;
      if (this.state.cloudInspection && this.state.jimuMapView?.view?.type !== '3d') this.dismissCloudPoint();
      this.renderPointCloudMapLayer();
    },
    drawRings: radius => this.drawConcentricRings(radius),
    resizeViewer: () => { if (this.mapillaryViewer) this.mapillaryViewer.resize(); },
    widthMax: POINT_CLOUD_CONFIG.WIDTH_MAX,
  });
  /** Export owns single-flight state; raw points are borrowed without crop/ground/lasso filtering. */
  private _pointCloudExport = new PointCloudExport({
    canExport: () => !!this.state.pointCloudVisible && !!this._pointCloudAcquisition.result,
    readResult: () => this._pointCloudAcquisition.result!,
    readVerticalOffset: () => this._nudgeZ,
    readHorizontalContext: () => ({ x: this._nudgeX, y: this._nudgeY, latitude: this._cameraLat }),
    readImageId: () => this.state.imageId,
    isDisposed: () => this._sharedNotesDisposed,
    setLoading: loading => this.setState({ pointCloudExportLoading: loading }),
    notify: notice => showPointCloudExportFeedback((...args) => this.showToast(...args), notice),
    writers: { csv: buildPointCloudCsv, ply: buildPointCloudPly, las: buildPointCloudLas },
    logError: error => console.error("Point Cloud download failed", error),
  });
  private _groundMode: boolean = false;
  private _lasso: PointCloudLasso<__esri.FeatureLayer, __esri.MapView | __esri.SceneView> | null = null;
  private measureLabelRef = React.createRef<HTMLDivElement>();

  private _measurement: PointCloudMeasurement<__esri.Graphic, __esri.GraphicsLayer, __esri.MapView | __esri.SceneView> | null = null;
  private _sight: PointCloudSight<__esri.LineOfSightViewModel, __esri.MapView | __esri.SceneView, __esri.Point> | null = null;
  private _viewshed: PointCloudViewshed<__esri.ViewshedAnalysis, __esri.MapView | __esri.SceneView> | null = null;
  private _rings: PointCloudRings<__esri.Graphic, __esri.GraphicsLayer, __esri.MapView | __esri.SceneView, PointCloudResult> | null = null;

  // Calibration offsets and live runtime adapters
  /** Borrow current meter offsets; input guards and debounce cancellation stay with widget lifecycle. */
  private _pointCloudCalibration = new PointCloudCalibration({
    readOffsets: () => ({ x: this._nudgeX, y: this._nudgeY, z: this._nudgeZ }),
    writeOffsets: offset => { this._nudgeX = offset.x; this._nudgeY = offset.y; this._nudgeZ = offset.z; },
    readBearing: () => this._lastBearing,
    readStep: () => this.state.nudgeStep,
    requestRender: () => this._debouncedNudgeRender(),
    renderMap: () => this.renderPointCloudMapLayer(),
    drawRings: () => this.drawConcentricRings(this.state.pointCloudLength <= 0 ? this.state.pointCloudActualLength : this.state.pointCloudLength),
    updateViewer: () => {
      if (this._pointCloudViewerRenderer) {
        this._pointCloudViewerRenderer.updateColors();
        if (this.mapillaryViewer) this.mapillaryViewer.resize();
      }
    },
  });

  private _nudgeX: number = 0; // East/West offset in meters
  private _nudgeY: number = 0; // North/South offset in meters
  private _nudgeZ: number = 0; // Up/Down offset in meters
  private _baseAlt: number = 0;
  private _cameraLat: number = 0;
  private _cameraLon: number = 0;
  private _filteredPointCloudPoints: PointCloudPoint[] = [];

  // UI elements
  private tooltipDiv: HTMLDivElement | null = null;
  private minimapView: __esri.MapView | null = null;
  private _minimapRequested = false;
  private _minimapMount?: { container: HTMLDivElement; owner: JimuMapView; failed?: boolean };

  private _minimapRevision = 0;
  private _minimapReady = false;
  private minimapGraphicsLayer: __esri.GraphicsLayer | null = null;

  // Caches and timeouts
  private sequenceCoordsCache: Record<string, { id: string; lat: number; lon: number }[]> = {};
  private _directionDiscovery: DirectionHoverDiscovery | null = null;
  private _hoverTimeout: any = null;
  private readonly _pendingCoverageHover = new PendingCoverageHover<__esri.MapView | __esri.SceneView>(
    view => !this._sharedNotesDisposed && this.state.jimuMapView?.view === view && !view.destroyed && view.stationary !== false && this.props.state !== 'CLOSED' && this.props.visible !== false && !this._workspaceNoteLocation?.active,
    () => typeof document === 'undefined' ? null : document.createElement('div'),
    elapsed => this._sequenceDiagnostics?.reportRegionalTiming?.('pointerPendingFrame', elapsed));
  private _hoverPreviewStatus = Object.assign(new DelayedHoverStatus(hoverPreviewLoading => {
    this._pendingCoverageHover?.loading(hoverPreviewLoading);
    if (!this._sharedNotesDisposed) this.setState({ hoverPreviewLoading, hoverPreviewSlow: false });
  }), { onSlow: () => {
    if (this._sharedNotesDisposed) return;
    this._sequenceDiagnostics?.reportPick?.('slowPreview');
    this.setState({ hoverPreviewSlow: true });
  } });
  private readonly _zoomWarningTimer = new ZoomWarningTimer({
    show: message => this.setState({ zoomWarningMessage: message, turboWarningAction: undefined, turboWarningIsHelp: false }),
    hide: () => this.setState({ zoomWarningMessage: undefined }),
    clear: () => this.setState({ zoomWarningMessage: undefined, turboWarningAction: undefined, turboWarningIsHelp: false }),
  });
  private _provisionalSceneOwner?: AbortController;
  private _renderedCoveragePreviewOwner?: AbortController;
  private _currentHoveredFeatureId: string | null = null;
  private _hoveredCoveragePoint = false;
  private _coverageSelectionTargets = new CoverageSelectionTargets<__esri.Point>();
  private _directionBindings: DirectionHoverBindings | null = null;
  private detectionTagMap: Map<string, string> = new Map();
  private readonly _toastNotifications = new ToastNotifications<React.ReactNode>({
    show: message => this.setState({ toastMessage: typeof message === "string" ? <OwnedMessage source={message} /> : message }),
    hide: () => this.setState({ toastMessage: undefined }),
  });

  // Camera settings
  private coneSpreads = [60, 40, 30, 20];
  private coneLengths = [10, 15, 20, 30];
  private zoomStepIndex = 0;
  private _lastBearing: number = 0;
  private readonly _currentImageBearing = new CurrentImageBearing<Viewer>((viewer, imageId, bearing) => {
    if (this.mapillaryViewer !== viewer || String(this.state.imageId) !== imageId) return;
    this._lastBearing = this._sharedStartupBearing ?? bearing;
    if(this.state.isViewshedMode)this.updateSector?.();
    const view = this.state.jimuMapView?.view;
    if (view) this.requestConeRedraw(view);
  });
  private _coneRedrawRaf: number | null = null;
  private readonly _viewZoomBindings = new ViewZoomBindings<__esri.MapView | __esri.SceneView>({
    currentView: () => this.state.jimuMapView?.view,
    flyIn: () => this._isFlyInActive,
    imageId: () => this.state.imageId,
    qualityActive: () => this.state.qualityViewActive,
    debounce: debounceUtil,
    updateUrl: imageId => this.updateUrlWithCurrentImage(imageId),
    publishZoom: currentZoom => this.setState({ currentZoom }),
    refreshPulse: view => this.refreshActivePulseAnchor(view),
    refreshMarkers: () => this.refreshSequenceMarkerWindow(),
    redrawCone: view => this.requestConeRedraw(view),
    showWarning: (message, duration) => this.showZoomWarning(message, duration),
    clearWarning: () => this.clearZoomWarning(),
  });

  // Debounced function
  private debouncedTurboFilter: (() => void) & { cancel?: () => void };
  private _debouncedBearingUrlUpdate: (() => void) & { cancel?: () => void } = Object.assign(() => { }, { cancel: () => { } });
  private _sequenceRequests = new SharedSequenceRequests((id, token, signal, progress) => this.fetchSequenceWithCoords(id, token, signal, progress));
  private _sequenceDemand = new SequenceDemandData((url, signal) => this.runSequenceBackground(requestSignal => this.fetchMapillaryJson(url, this.accessToken, requestSignal, 'sequenceDemand'), signal),
    undefined, stage => this._sequenceDiagnostics?.frameAction?.(stage),
    start => this._sequenceDiagnostics?.contextSlice?.('index', start));
  private _localSequenceTask: { key: string; request: number; signal: AbortSignal; promise: Promise<void> } | null = null;
  private _pointCloudSequenceContext: { imageId: string; points: SequenceCoordinate[] } | null = null;
  private _localSequenceKey = '';
  private _fullRouteFailure = '';
  private _localSequenceBackoff: { request: number; until: number } | null = null;
  private _fullRouteTask: { sequenceId: string; request: number; controller: AbortController; promise: Promise<void> } | null = null;
  private _liveSequenceFrames = new LiveSequenceFrames((id, signal) => this.fetchMapillaryJson(`${GRAPH_API.BASE}/${id}?fields=id,sequence,geometry`, this.accessToken, signal));
  private _liveFrameDetails = new LatestFrameDetails();
  private _sequenceMarkerKey = '';
  private _sequenceMarkerAbort: AbortController | null = null;
  private _liveSequenceLine: { sequenceId: string; geometry: __esri.Geometry } | null = null;
  private _minimapTrackingOwner: __esri.GraphicsLayer | null = null;
  private _minimapFrameDot: __esri.Graphic | null = null;
  private _minimapFrameCone: __esri.Graphic | null = null;
  private _minimapSequenceLine: __esri.Graphic | null = null;
  private _minimapSequenceGeometry: __esri.Geometry | null = null;
  private _minimapFrameId: string | null = null;

  private _nearbyDiscovery: NearbyImageDiscovery | null = null;
  private _turboAbortController: AbortController | null = null;

  // Request tracking
  /** Scopes native coverage setup/loading feedback to the current coverage revision. */
  private _turboRequestCount: number = 0;
  /** Invalidates delayed setup/shared-link work when the active map view is replaced. */
  private readonly _activeViewTransfer = new ActiveViewTransfer<__esri.MapView | __esri.SceneView>(this.activeViewTransferHost());
  private _startupUrlParameters: URLSearchParams | null = null;
  private _incomingComparisonOpened = false;
  private markIncomingComparisonOpened = () => { this._incomingComparisonOpened = true; };
  private _sharedStateRestoreComplete: boolean = false;
  private _isFlyInActive: boolean = false;
  private _sharedStartupBearing: number | null = null;
  private _sharedStartupImageId: string | null = null;
  private _hasAttemptedMapSwitch: boolean = false;

  /** Saved heading is applied to the ready image; final URL writes wait for the flight. */
  private readonly _sharedViewerBearingHost: SharedViewerBearingHost = {
    getViewer: () => this.mapillaryViewer,
    onBearing: bearing => { this._lastBearing = bearing; const view = this.state.jimuMapView?.view; if (view) this.requestConeRedraw(view); this.updateMinimapTracking(); },
    updateUrl: (imageId, latitude, longitude) => { if (!this._isFlyInActive) this.updateUrlWithCurrentImage(imageId, latitude, longitude); },
    warn: error => console.warn("Could not set shared bearing on viewer:", error),
  };

  // Hover graphics
  private _turboHoverGraphic: __esri.Graphic | null = null;
  private _turboHoverGraphicsLayer: __esri.GraphicsLayer | null = null;
  private _turboHoverInterval: any = null;
  private _turboHoverFrame: number | null = null;
  private _turboHoverOverlay: HTMLDivElement | null = null;
  private _turboHoverAnchor: HTMLDivElement | null = null;
  private _turboHoverBearing: HoverBearingSector | null = null;
  private _coverageAlignmentDiagnostic: NativeCoverageAlignmentDiagnostic | null = null;
  private _nativeHighlightCache: NativeTileHighlightCache<__esri.VectorTileLayer> | null = null;
  private readonly _nativeSequenceSelection = new TileSequenceHighlights();
  private _activeSequenceOverlay: ActiveSequenceOverlay<__esri.GraphicsLayer, __esri.Graphic, __esri.MapView | __esri.SceneView> | null = null;
  private _lastHoveredTurboOid: string | number | null = null;
  private readonly selectTrayImage = (image: NearbyImage) => this.selectNearbyImage(image);
  private readonly highlightTrayImage = (image: NearbyImage | null) => this.highlightNearbyPin(image);
  private _nearbySelectedId: string | null = null;

  // Solar & Shadow Modeling
  private _explorerLayerControls: ExplorerLayerControls | null = null;

  private syncExplorerLayerControls(view: __esri.MapView | __esri.SceneView): void {
    if (!view.map || !this.ArcGISModules?.GroupLayer) return;
    this._explorerLayerControls ??= new ExplorerLayerControls(
      properties => new this.ArcGISModules.GraphicsLayer(properties),
      properties => new this.ArcGISModules.GroupLayer(properties),
      source => this._presentation.text(source),
      (role, visible) => this.updateExplorerLayerVisibility(role, visible),
    );
    const coverage = view.map.findLayerById(LAYER_IDS.COVERAGE_VT) as __esri.VectorTileLayer | undefined;
    this._explorerLayerControls.sync(view.map, this.props.id, coverage?.visible);
    if (coverage && !coverage.destroyed) this._explorerLayerControls.bindLayer('coverage', coverage);
  }

  private explorerLayerVisible(role: ExplorerLayerRole): boolean {
    return this._explorerLayerControls?.visible(role) !== false;
  }

  private updateExplorerLayerVisibility(role: ExplorerLayerRole, visible: boolean): void {
    if (role === 'sequence') {
      this._nativeSequenceSelection.setSelectedVisible(visible);
      if (this._activeSequenceOverlay?.layer) this._activeSequenceOverlay.layer.visible = visible;
    } else if (role === 'currentView') {
      if (this.currentGreenGraphic) this.currentGreenGraphic.visible = visible;
      if (this._cameraCone?.layer) this._cameraCone.layer.visible = visible;
    }
  }

  private _mapSymbolLegend: MapSymbolLegend<__esri.FeatureLayer, __esri.MapView | __esri.SceneView> | null = null;
  private _solarMapOverlay: SolarMapOverlay<__esri.GraphicsLayer, __esri.MapView | __esri.SceneView> | null = null;

  private clearMapLegendLayer() {
    this._mapSymbolLegend?.clear();
  }

  private syncMapLegendLayer() {
    const view = this.state.jimuMapView?.view;
    if (!view || !this.ArcGISModules?.FeatureLayer || this.props.config.hideLegend) { this.clearMapLegendLayer(); return; }
    if (view.destroyed || view.ready === false) return;
    const targetType = this._startupUrlParameters?.get(SHARE_PARAMS.MAP_TYPE);
    // The host may expose its default 3D view before switching to a shared 2D view.
    if (!this._sharedStateRestoreComplete && (targetType === "2d" || targetType === "3d") && view.type !== targetType) return;
    this._mapSymbolLegend ??= new MapSymbolLegend(properties => new this.ArcGISModules.FeatureLayer(properties), this._presentation);
    this._mapSymbolLegend.sync(view, this.props.id);
    this._mapSymbolLegend.setCommunityCategories(this._fieldNoteMap.workspaceCategories, this._fieldNoteMap.workspaceName);
  }

  private _solarViewer: SolarViewerRenderer | null = null;
  private _solarSceneLighting: SolarSceneLighting | null = null;

  // Elevation Profile
  private _elevationProfile: ElevationProfileController | null = null;
  private _fullscreenSummary?: import('../features/image-information/ImageInformation').ImageInformation;
  private _profileConfirmedImageId: string | null = null;
  private _profileConfirmedViewer: any = null;
  private _sceneTerrain: SceneTerrainController | null = null;
  private syncSceneTerrain(view = this.state.jimuMapView?.view): void {
    this._sceneTerrain ??= new SceneTerrainController(async () => {
      const [ElevationLayer] = await loadArcGISJSAPIModules(["esri/layers/ElevationLayer"]);
      return ElevationLayer;
    });
    void this._sceneTerrain.sync(view, this.props.config.enable3DTerrain === true).catch(error => {
      console.warn("[Mapillary terrain] Could not enable scene terrain:", error);
    });
  }

  private _playbackBindings: PlaybackBindings | null = null;

  /** Bind live playback/UI callbacks once; the owner manages listeners and recovery delays. */
  private readonly _playbackBindingsHost: PlaybackBindingsHost = {
    isPaused: () => this._userPaused,
    setPaused: paused => {
      this._userPaused = paused;
      this.setState(state => state.imagePlaybackActive === !paused ? null : { imagePlaybackActive: !paused });
      this._places?.controller.sync();
      this._backgroundRequests?.setLimit(paused ? 2 : 1);
      if (paused) this._sequencePerformance?.playbackFrame(false);
    },
    getLastInteraction: () => this._lastInteractionTime,
    recordInteraction: time => { this._lastInteractionTime = time; },
    onPlaying: () => {
      this._nearbyDiscovery?.cancel();
      if (this.state.nearbyLoading) this.setState({ nearbyLoading: false });
    },
    refreshNearbyAfterPause: () => this.refreshNearbyAfterPause(),
    announceRecovery: () => {
      this.log("[Mapillary Recovery] Playback halted on dead frame. Auto-skipping...");
      this.showToast(
        <span style={recoveryFeedbackStyle()}>
          <Icons.Warning size={14} />
          {this._t('app403SkippingUnavailableFrame')} </span>,
        2000,
      );
    },
    recover: () => this.forceSkipNext(),
    now: () => Date.now(),
    schedule: (callback, delay) => setTimeout(callback, delay),
    cancel: handle => clearTimeout(handle),
  };

  private recordTransportIntent = () => {
    // The toolbar lives outside the SDK pointerdown capture boundary.
    const host = this._playbackBindingsHost;
    host.recordInteraction(host.now());
    host.setPaused(true);
  };

  private _userPaused: boolean = true;
  private _lastInteractionTime: number = 0;
  private readonly CAPTURE_ROUTE_CONFIG = CAPTURE_ROUTE_CONFIG;

  private readonly themeStorageKey = appearance.widgetThemeStorageKey(this.props.id);

  private readonly nerfStorageKey = this.themeStorageKey + ':nerf-hidden';

  private canToggleNerf = () => this.props.config.enableNerfSite === true &&
    appearance.canSelectVisitorTheme(this.props.config.allowUserNerfChoice !== false);

  private readNerfHidden = () => {
    if (!appearance.canUseVisitorTheme(true)) return false;
    try { return window.localStorage.getItem(this.nerfStorageKey) === '1'; }
    catch { return false; }
  };

  private toggleNerf = () => {
    if (!this.canToggleNerf()) return;
    this.setState(previous => ({ nerfHidden: !previous.nerfHidden }), () => {
      if (!this.canToggleNerf() || !appearance.canUseVisitorTheme(true)) return;
      try {
        if (this.state.nerfHidden) window.localStorage.setItem(this.nerfStorageKey, '1');
        else window.localStorage.removeItem(this.nerfStorageKey);
      } catch { /* Keep the in-memory choice in storage-restricted embeds. */ }
    });
  };

  private setWidgetTheme = (theme?: appearance.WidgetTheme) => {
    const allowed = this.props.config.allowUserThemeChoice;
    if (!appearance.canSelectVisitorTheme(allowed)) return;
    if (appearance.canUseVisitorTheme(allowed)) appearance.saveWidgetTheme(this.themeStorageKey, theme);
    this.setState({ widgetTheme: theme });
  };

  state: State = {
    nerfHidden: this.readNerfHidden(),
    widgetTheme: appearance.canUseVisitorTheme(true) ? appearance.readWidgetTheme(this.themeStorageKey) : undefined,
    jimuMapView: null,
    turboModeActive: true,
    imageId: null,
    sequenceId: null,
    sequenceImages: [],
    lon: null,
    lat: null,
    isFullscreen: false,
    address: null,
    isLoading: false,
    availableSequences: [],
    selectedSequenceId: null,
    noImageMessageVisible: false,
    tilesActive: true,
    trafficSignsActive: false,
    objectsActive: false,
    turboLoading: false,
    featuresLoading: false,
    coverageAnalysisLoading: false,
    coverageResult: null,
    coverageSegmentsVisible: false,
    turboFilterUsername: "",
    turboFilterOrganization: this.props.config.turboOrganization || "",
    organizationName: null,
    turboFilterStartDate: "",
    turboFilterEndDate: "",
    turboFilterIsPano: undefined,
    turboFilterOnFoot: typeof this.props.config.turboDefaultOnFoot === "boolean" ? this.props.config.turboDefaultOnFoot : undefined,
    showTurboFilterBox: false,
    turboYearLegend: [],
    qualityViewActive: false,
    selectedQualityBand: null,
    showTrafficSignsFilterBox: false,
    trafficSignsSelectedCodes: null,
    objectsSelectedCodes: null,
    trafficSignsFilterValue: { value: DEFAULT_FILTER_LABELS.TRAFFIC_SIGNS, label: DEFAULT_FILTER_LABELS.TRAFFIC_SIGNS, iconUrl: null },
    signSpritesStatus: 'idle', objectSpritesStatus: 'idle',
    trafficSignsOptions: [{ value: DEFAULT_FILTER_LABELS.TRAFFIC_SIGNS, label: DEFAULT_FILTER_LABELS.TRAFFIC_SIGNS, iconUrl: null }],
    showObjectsFilterBox: false,
    objectsFilterValue: { value: DEFAULT_FILTER_LABELS.OBJECTS, label: DEFAULT_FILTER_LABELS.OBJECTS, iconUrl: null },
    objectsOptions: [{ value: DEFAULT_FILTER_LABELS.OBJECTS, label: DEFAULT_FILTER_LABELS.OBJECTS, iconUrl: null }],
    filtersLoaded: false,
    showIntro: true,
    placesActive: false, placesAutoUpdate: true, placeNotePhase: 'idle', placesPanelOpen: false, placesTileCategory: 'all', placesSourceLoading: false, placesStatus: { kind: 'off', count: 0 }, selectedPlace: null, placesHoveredId: null, placesRevealRequest: 0, placesShowLink: false, placesList: [], placesCameraDistance: null,
    hasTimeTravel: false,
    showMinimap: true,
    detectionsActive: false,
    showAiTags: true,
    detectionExplorer: { ...defaultDetectionExplorer, groups: [...defaultDetectionExplorer.groups] },
    detectionSummary: { total: 0, shown: 0, counts: {} },
    isSharedState: false,
    alternateImages: [],
    selectedFeatureLocation: null,
    isFetchingAlternates: false,
    targetDetectionId: null,
    syncHeading: false,
    lockToImage: false,
    isLassoMode: false,
    lassoPolygon: [],
    lassoSelectedObjectIds: [],
    isMeasureMode: false,
    measurementUnit: 'm',
    measurePoints: [],
    showCalibrationPanel: false,
    nudgeStep: 0.5, // Default movement step is half a meter
    pointCloudLoading: false,
    pointCloudVisible: false,
    pointCloudAvailable: undefined,
    cloudArea: { mode: 'radius', radius: 50, guides: true },
    pointCloudLength: POINT_CLOUD_CONFIG.LENGTH_DEFAULT,
    pointCloudMaxLength: POINT_CLOUD_CONFIG.LENGTH_MAX,
    pointCloudActualLength: 100,
    pointCloudWidth: POINT_CLOUD_CONFIG.WIDTH_DEFAULT,
    pointCloudMaxWidth: POINT_CLOUD_CONFIG.WIDTH_MAX,
    pointCloudActualWidth: 50,
    pointCloudFollowImages: false,
    cloudAuto: true,
    pointCloudAdaptive: false,
    cloudDisplay: {...CLOUD_DEFAULT,...(ENABLE_ENHANCED_POINT_CLOUD ? {enhancedMode:1 as const,hideSky:true} : {}),scanMode:readScanMode()},
    pointCloudColorMode: "rgb",
    pointCloudGroundMode: false,
    isSightMode: false,
    sightObserver: null,
    sightTargets: [],
    isViewshedMode: false,
    isAnnotationMode: false,
    fieldNotes: [],
    pendingFieldNote: null,
    viewerDetectionNote: null, detectionNotePicking: false, detectionNoteCapturing: false, detectionWorkspaceDraft: null,
    fieldNotesListOpen: false,
    isGeneratingRoute: false,
    routeData: null,
    isSolarMode: false,
    isElevationProfileActive: false,
    routeStartPoint: null,
    routeEndPoint: null,
    routeSpareMinutes: 15,
    routePickMode: null,
    routeTravelMode: "drive",
    routeGenerationProgress: null,
    routingEngineOverride: null,
  };

  constructor(props: AllWidgetProps<any>) {
    super(props);

    // Read accessToken from manifest.json properties - you should use your own token start with MLY
    this.accessToken = (props.manifest?.properties as any)?.mapillaryAccessToken || "";

    // Wrap the layer reload logic in debounce (300ms delay after typing stops)
    this.debouncedTurboFilter = debounceUtil(async () => {
      if (this.state.turboModeActive) { await this.enableTurboCoverageLayer(); return; }
      // Read state lazily inside the fired timeout, not captured at schedule time
      const turboFilterUsername = this.state.turboFilterUsername;
      const turboFilterStartDate = this.state.turboFilterStartDate;
      const turboFilterEndDate = this.state.turboFilterEndDate;
      const turboFilterIsPano = this.state.turboFilterIsPano;

      let creatorId: number | undefined = undefined;
      const username = turboFilterUsername?.trim();
      if (username) {
        creatorId = (await this.getUserIdFromUsername(username)) || undefined;
      }

      this.rebuildCoverageLayer(
        creatorId,
        turboFilterStartDate || undefined,
        turboFilterEndDate || undefined,
        turboFilterIsPano,
        this.state.qualityViewActive,
        this.state.selectedQualityBand,
      );

      if (this.state.turboModeActive) {
        await this.enableTurboCoverageLayer();
      }
    }, 300);
  }

  /** Bind live image-tracking capabilities once per viewer event binding; no work starts during binding. */
  private viewerImageTrackingHost(): ViewerImageTrackingHost<Viewer, __esri.MapView | __esri.SceneView> {
    const widget = this;
    return {
      get currentView() { return widget.state.jimuMapView?.view; },
      get syncMap() { return widget.props.config.syncMapWithImage; },
      get loading() { return widget.state.isLoading; },
      get imageId() { return widget.state.imageId; },
      get sequenceId() { return widget.state.sequenceId; },
      get viewerNote() { return widget.state.viewerDetectionNote; },
      get profileActive() { return widget.state.isElevationProfileActive; },
      get detectionsActive() { return widget.state.detectionsActive; },
      get solarActive() { return widget.state.isSolarMode; },
      get currentViewer() { return widget.mapillaryViewer; },
      get openingRequest() { return widget._imageryOpeningRequest; },
      set openingRequest(value) { widget._imageryOpeningRequest = value; },
      get retry() { return widget._selectionRetry; },
      set retry(value) { widget._selectionRetry = value; },
      get bearing() { return widget._currentImageBearing; },
      get confirmedViewer() { return widget._profileConfirmedViewer; },
      set confirmedViewer(value) { widget._profileConfirmedViewer = value; },
      captureSummary(image) {
        // Keep only scalar values. Do not retain SDK images or request Graph enrichment.
        widget._fullscreenSummary = undefined;
        try {
          const summary = viewerImageInformation(image);
          widget._fullscreenSummary = summary;
          const score = (image as { qualityScore?: number }).qualityScore;
          if (typeof score === 'number' && score >= 0 && score <= 1) summary.quality = score;
        } catch { /* Optional SDK getters may be unavailable during playback. */ }
      },
      get confirmedImageId() { return widget._profileConfirmedImageId; },
      set confirmedImageId(value) {
        widget._profileConfirmedImageId = value;
        if (value && widget._profileConfirmedViewer === widget.mapillaryViewer && value === String(widget._selectionRetry?.imageId))
          widget._imageSequenceTiming?.mark?.('confirmedImage');
      },
      get initialImage() { return widget._isInitialImageLoad; },
      get noteReview() { return widget._placeNoteReview; },
      get stopRoute() { return widget._stopRoutePreview; },
      get detectionAbort() { return widget._detectionAbort; },
      get timeTravel() { return widget._timeTravelAvailability; },
      get nearby() { return widget._nearbyDiscovery; },
      get frames() { return widget._liveSequenceFrames; },
      get places() { return widget._places; },
      get performance() { return widget._sequencePerformance; },
      get paused() { return widget._userPaused; },
      get address() { return widget._reverseAddressEnrichment; },
      get requestId() { return widget._selectionRequestId; },
      set requestId(value) { widget._selectionRequestId = value; },
      get selectionAbort() { return widget._selectionAbort; },
      set selectionAbort(value) { widget._selectionAbort = value; },
      get background() { return widget._backgroundRequests; },
      get deferredRequest() { return widget._localSequenceDeferredRequest; },
      set deferredRequest(value) { widget._localSequenceDeferredRequest = value; },
      get optimisticId() { return widget._nearbySelectedId; },
      set optimisticId(value) { widget._nearbySelectedId = value; },
      get details() { return widget._liveFrameDetails; },
      get flying() { return widget._isFlyInActive; },
      highlightNearbyPin: (...args) => this.highlightNearbyPin(...args),
      updateProfileIndicator: (...args) => this.updateProfileIndicator(...args),
      applyCustomCameraAngle: (...args) => this.applyCustomCameraAngle(...args),
      cancelDetectionNoteLocation: (...args) => this.cancelDetectionNoteLocation(...args),
      clearPendingNoteGraphic: (...args) => this.clearPendingNoteGraphic(...args),
      commit: (...args) => this.setState(...args),
      updatePlacesCamera: (...args) => this.updatePlacesCamera(...args),
      clearActiveSequenceLayer: (...args) => this.clearActiveSequenceLayer(...args),
      prepareDemandSequence: (...args) => this.prepareDemandSequence(...args),
      checkAndLoadNextPointCloud: (...args) => this.checkAndLoadNextPointCloud(...args),
      updateMinimapTracking: (...args) => this.updateMinimapTracking(...args),
      refreshSequenceMarkerWindow: (...args) => this.refreshSequenceMarkerWindow(...args),
      refreshLocalSequence: (...args) => this.refreshLocalSequence(...args),
      syncMapToImage: (...args) => this.syncMapToImage(...args),
      loadDetections: (...args) => this.loadDetections(...args),
      updateViewerFieldNoteMarkers: (...args) => this.updateViewerFieldNoteMarkers(...args),
      checkForTimeTravel: (...args) => this.checkForTimeTravel(...args),
      updateSolarGraphics: (...args) => this.updateSolarGraphics(...args),
      fetchReverseGeocode: (...args) => this.fetchReverseGeocode(...args),
      updateUrlWithCurrentImage: (...args) => this.updateUrlWithCurrentImage(...args),
      fetchNearbyImages: (...args) => this.fetchNearbyImages(...args),
      hasDraft: () => !!(this.state.pendingFieldNote || this.state.detectionWorkspaceDraft || this._detectionWorkspaceMarkerOwner),
      clearDetectionMarkers: () => { this._detectionViewerMarkers?.dispose(); this._detectionViewerMarkers = null; },
      clearDetectionImageData: () => { this._detectionImageData = null; },
      clearPanoramaLabels: () => { this._panoramaDetectionLabels?.dispose(); this._panoramaDetectionLabels = null; },
      publishPulse: (frame, reuseDuringPlayback) => {
        this.currentGreenGraphic = this.drawPulsingPoint(frame.lon, frame.lat, [0, 255, 0, 1], frame.id, reuseDuringPlayback);
      },
      rememberSelection: newId => { this._lastSuccessfulSelection = { sequenceImages: this.state.sequenceImages, imageId: newId, sequenceId: this.state.sequenceId, selectedSequenceId: this.state.selectedSequenceId }; },
    };
  }

  /**
   * Bind image, camera and playback callbacks to the current Mapillary viewer.
   * Rebinding clears current map feedback; callers restoring feedback must do so afterward.
   * Event handlers coordinate live selection state with feature-owned renderers and background metadata.
   */
  private bindMapillaryEvents() {
    bindViewerEvents(this.viewerEventsHost());
    this.syncPanoramaHeadingRenderer();
  }

  /** Bind live viewer-event capabilities without starting SDK listeners, timers or rendering while binding. */
  private viewerEventsHost(): ViewerEventsHost<Viewer, __esri.MapView | __esri.SceneView> {
    const widget = this;
    return {
      get view() { return widget.state.jimuMapView?.view; },
      get syncMap() { return widget.props.config.syncMapWithImage; },
      get sequenceImages() { return widget.state.sequenceImages; },
      get imageId() { return widget.state.imageId; },
      get turbo() { return widget.state.turboModeActive; },
      get selectedSequence() { return widget.state.selectedSequenceId; },
      get syncHeading() { return widget.state.syncHeading; },
      get panoramaHeading() { return widget.hasPanoramaHeading(); },
      trackHeadingImage: image => {
        this._headingPanoramaId = image.cameraType === "spherical" ? String(image.id) : null;
        this._headingImageRevision++;
        this._nativeCurrentImageMarker?.setFanHeightScale(1);
      },
      get locked() { return widget.state.lockToImage; },
      get viewer() { return widget.mapillaryViewer; },
      get bearing() { return widget._currentImageBearing; },
      get flying() { return widget._isFlyInActive; },
      get frames() { return widget._liveSequenceFrames; },
      get lastBearing() { return widget._lastBearing; },
      set lastBearing(value) { widget._lastBearing = value; },
      get coneLengths() { return widget.coneLengths; },
      get coneSpreads() { return widget.coneSpreads; },
      get zoomStep() { return widget.zoomStepIndex; },
      set zoomStep(value) { widget.zoomStepIndex = value; },
      get sharedBearing() { return widget._sharedStartupBearing; },
      get coneRaf() { return widget._coneRedrawRaf; },
      set coneRaf(value) { widget._coneRedrawRaf = value; },
      get bearingUrl() { return widget._debouncedBearingUrlUpdate; },
      set bearingUrl(value) { widget._debouncedBearingUrlUpdate = value; },
      clearGreenPulse: (...args) => this.clearGreenPulse(...args),
      clearConeGraphics: (...args) => this.clearConeGraphics(...args),
      updateUrlWithCurrentImage: (...args) => this.updateUrlWithCurrentImage(...args),
      drawCone: (...args) => this.drawCone(...args),
      setupDirectionHover: (...args) => this.setupDirectionHover(...args),
      updateMinimapTracking: (...args) => this.updateMinimapTracking(...args),
      navigateMapView: (view, target, options) => {
        // A heading-only write can interrupt the SDK pan before stationary changes.
        const pan = this._edgeFollowPan;
        if (!this.state.lockToImage && pan?.view === view && pan.map === view.map) return;
        this.navigateMapView(view, target, options);
      },
      imageTrackingHost: (...args) => this.viewerImageTrackingHost(...args),
      container: () => this.viewerContainer.current,
      debounce: debounceUtil,
      bindPlayback: () => {
        this._playbackBindings ??= new PlaybackBindings(this._playbackBindingsHost);
        this._playbackBindings.bind(this.mapillaryViewer!.getComponent("sequence"), this.viewerContainer.current);
      },
    };
  }

  // #region DIRECTION HOVER SYSTEM
  // Highlights the target image marker on the map when the user hovers over
  // Mapillary's navigation arrows (DirectionComponent).
  // Flow:
  //   setupDirectionHover        → subscribes to DirectionComponent._hoveredId$
  //       └─ handleDirectionHover    → finds image coords from state/cache/API
  //           ├─ DirectionHoverDiscovery → sequence/cache lookup and API fallback
  //           └─ drawDirectionHighlight  → draws a static marker and bearing cone on the map
  //   clearDirectionHighlight    → removes the marker and cone

  /** Bind direction events and touch simulation through one disposable owner. */
  private setupDirectionHover() {
    if (!this.mapillaryViewer) return;
    this._directionBindings ??= new DirectionHoverBindings({
      onHover: imageId => this.handleDirectionHover(imageId),
      log: (...args) => this.log(...args),
    });
    this._directionDiscovery?.cancel();
    this._directionBindings.bind(this.mapillaryViewer, this.viewerContainer.current);
  }

  /** Bind live lookup state and rendering callbacks once; hover requests stay owner-managed. */
  private ensureDirectionHoverDiscovery(): DirectionHoverDiscovery {
    return this._directionDiscovery ??= new DirectionHoverDiscovery({
      getState: () => this.state,
      getToken: () => this.accessToken,
      hasMarker: () => !!this._directionHighlight?.graphic,
      clearMarker: () => this.clearDirectionHighlight(),
      drawMarker: image => this.drawDirectionHighlight(image),
      log: (...args) => this.log(...args),
      fetch: (input, init) => graphRequest('hover', String(input), init),
    });
  }

  /** Forward direction hover only when the current view and SDK can display a marker. */
  private handleDirectionHover(hoveredId: string | null) {
    const view = this.state.jimuMapView?.view;
    if (!view || !this.ArcGISModules) return;
    this.ensureDirectionHoverDiscovery().handle(hoveredId);
  }

  /** Bind live host dependencies once; marker and cone lifetime belong to the owner. */
  private ensureDirectionHoverMarker(): DirectionHoverMarker<__esri.Graphic> {
    return this._directionHighlight ??= new DirectionHoverMarker({
      getView: () => this.state.jimuMapView?.view,
      getMinimap: () => this._minimapReady && this.state.showMinimap !== false ? this.minimapGraphicsLayer : null,
      minimapCone: (lon, lat, heading) => {
        const resolution = this.minimapView?.resolution;
        const radius = resolution && resolution > 0 ? 25 * resolution * Math.cos(lat * Math.PI / 180) : 10;
        return createConeGeometry(lon, lat, heading, radius, 50);
      },
      createGraphic: properties => new this.ArcGISModules.Graphic(properties),
      createGroundMarker: presented => new ScreenDirectionCone(
        properties => new this.ArcGISModules.Point(properties), () => document.createElement('div'),
        { request: callback => requestAnimationFrame(callback), cancel: frame => cancelAnimationFrame(frame) },
        visible => presented(visible)),
    });
  }

  /** Forward the resolved navigation target to the map and minimap marker owner. */
  private drawDirectionHighlight(hoveredImg: { id: string; lon: number; lat: number }) {
    const view = this.state.jimuMapView?.view;
    if (!view || !this.ArcGISModules) return;
    void this.resolveDirectionHoverAnchor(view, hoveredImg);
  }

  /** Resolve this exact navigation image in coverage tiles; never choose a neighbouring ID. */
  private async resolveDirectionHoverAnchor(view: __esri.MapView | __esri.SceneView, image: { id: string; lon: number; lat: number }) {
    this._directionAnchorAbort?.abort();
    const controller = new AbortController(); this._directionAnchorAbort = controller;
    const context = { ...this.coverageSelectionContext() }, token = this.accessToken;
    const current = () => this._directionAnchorAbort === controller && !controller.signal.aborted &&
      this.state.jimuMapView?.view === view && !view.destroyed && this.accessToken === token &&
      this.coverageSelectionContext().revision === context.revision && this.coverageSelectionContext().layer === context.layer;
    const { lon, lat } = image;
    try {
      if (context.enabled && context.individual && !this._coverageSelectionTargets.anchor(context, image.id)) {
        const zoom = ZOOM.TILE_FETCH, n = 2 ** zoom;
        const x = Math.max(0, Math.min(n - 1, Math.floor((lon + 180) / 360 * n)));
        const latitude = Math.max(-85.05112878, Math.min(85.05112878, lat));
        const y = Math.max(0, Math.min(n - 1, Math.floor((1 - Math.asinh(Math.tan(latitude * Math.PI / 180)) / Math.PI) / 2 * n)));
        const tiles: [number, number, number][] = [[x, y, zoom]];
        // API and tile quantization can straddle a boundary. Reuse adjacent cached bytes only.
        for (const [tileKey] of this._turboTileCache.snapshot()) {
          const [z, tx, ty] = tileKey.split('/').map(Number);
          if (z === zoom && Math.abs(tx - x) <= 1 && Math.abs(ty - y) <= 1 && (tx !== x || ty !== y)) tiles.push([tx, ty, z]);
        }
        for (const tile of tiles) {
          if (!current()) return;
          const [tx, ty, z] = tile;
          const cached = this._turboTileCache.get(`${z}/${tx}/${ty}`);
          const buffer = cached ?? await this.runSequenceBackground(signal => this.getTurboTileBuffer(tile, signal, false, undefined, false, false, 'directionAnchor'), controller.signal);
          if (!current()) return;
          if (!buffer.byteLength) continue;
          let decoded: VectorTile | undefined;
          const decode = () => decoded ??= new VectorTile(new Pbf(new Uint8Array(buffer)));
          const index = this._sequenceTileIndex.has(buffer)
            ? await this.getSequenceTileIndex(buffer, controller.signal, false, decode, 'directionAnchor')
            : await this.runSequenceBackground(signal => this.getSequenceTileIndex(buffer, signal, false, decode, 'directionAnchor'), controller.signal);
          if (!current()) return;
          const point = nativeImageAnchor(buffer, index, decode, tile, image.id);
          if (!point) continue;
          const geometry = new this.ArcGISModules.Point({ ...point, spatialReference: { wkid: 3857 } });
          this._coverageSelectionTargets.retain(this.coverageSelectionContext(), image.id, geometry);
          break;
        }
      }
    } catch (error) {
      if (current() && (error as any)?.name !== 'AbortError') this.log('[Mapillary] Direction coverage anchor unavailable:', error);
    } finally {
      if (current()) {
        const anchor = this.getCoverageDisplayPosition(image.id, lon, lat);
        this.ensureDirectionHoverMarker().draw(view, { id: image.id, lon: anchor.lon, lat: anchor.lat });
        // Draw the aligned disk immediately; enrich its cone only while this hover remains current.
        try {
          let metadata = this._directionBearings.get(image.id);
          if (!metadata || metadata.token !== token) {
            const data = await this.runSequenceBackground(signal => this.fetchMapillaryJson(
              `${GRAPH_API.BASE}/${encodeURIComponent(image.id)}?fields=computed_compass_angle,compass_angle,is_pano`, token, signal), controller.signal);
            if (!current()) return;
            const angle = data.computed_compass_angle ?? data.compass_angle;
            metadata = { token, bearing: !data.is_pano && Number.isFinite(angle) ? angle : undefined };
            this._directionBearings.delete(image.id); this._directionBearings.set(image.id, metadata);
            if (this._directionBearings.size > 64) this._directionBearings.delete(this._directionBearings.keys().next().value!);
          }
          if (current() && metadata.bearing !== undefined)
            this.ensureDirectionHoverMarker().draw(view, { id: image.id, lon: anchor.lon, lat: anchor.lat, bearing: metadata.bearing });
        } catch (error) {
          if (current() && (error as any)?.name !== 'AbortError') this.log('[Mapillary] Direction bearing unavailable:', error);
        }
      }
      if (this._directionAnchorAbort === controller) this._directionAnchorAbort = null;
    }
  }

  /** Release the navigation-target marker, matching minimap marker and bearing cone. */
  private clearDirectionHighlight() {
    this._directionAnchorAbort?.abort(); this._directionAnchorAbort = null;
    this._directionHighlight?.clear();
  }

  // #regionend Direction Hover System

  /*
   * Default color palette for sequence overlays.
   * Each item is [R, G, B, A] with RGB 0–255 and Alpha 0–1.
   * This palette intentionally avoids pure blue for polylines so that blue markers
   * (sequence images) remain visually distinct from sequence lines.
   * Order is chosen to maximize contrast between neighboring sequences
   * and to match common cartographic color practices.
   */
  private sequenceColors = [
    [255, 0, 0, 1], // red
    [0, 200, 0, 1], // green
    [255, 165, 0, 1], // orange
    [160, 32, 240, 1], // purple
    [255, 192, 203, 1], // pink
    [128, 0, 128, 1], // dark purple
    [255, 255, 0, 1], // yellow
    [128, 128, 128, 1], // grey
    [0, 255, 255, 1], // cyan
  ];

  /*
   * Returns a consistent but visually distinct color for a sequence index.
   * Repeats the base palette cyclically, darkening subsequent cycles by 10%
   * to hint repeated usage without losing sequence distinction.
   * @param index Sequence order index from availableSequences array (used for both polyline and dropdown background).
   * @returns Array [R, G, B, A] suitable for ArcGIS API symbol color.
   */
  private pickSequenceColor(index: number) {
    const baseColors = this.sequenceColors;
    // Pick color from palette in cyclic order
    const color = baseColors[index % baseColors.length];

    // If we've cycled through the palette more than once...
    const cycle = Math.floor(index / baseColors.length);
    if (cycle > 0 && Array.isArray(color)) {
      // Reduce RGB brightness progressively for each cycle
      const factor = 1 - cycle * 0.1; // darken 10% each cycle
      return [
        Math.max(0, color[0] * factor),
        Math.max(0, color[1] * factor),
        Math.max(0, color[2] * factor),
        color[3], // keep alpha channel unchanged
      ];
    }
    return color;
  }

  // #region SEQUENCE MANAGEMENT
  // Handles loading, drawing, caching and clearing sequence overlays.
  // Load a specific sequence by ID and image
  // Resolves the selected image independently of optional complete route data,
  // updates the viewer, re-draws map markers,
  // and attaches Mapillary event listeners for bearing/image changes.
  /** Resolve coordinates for one image from available metadata; fetch missing coordinates only on demand. */
  private async getSelectedImageCoords(sequenceId: string, imageId: string, signal: AbortSignal): Promise<{ id: string; lon: number; lat: number; captured_at?: number }> {
    const live = this._liveSequenceFrames.sequenceId === sequenceId ? this._liveSequenceFrames.find(imageId) : undefined;
    if (live) return live;
    const nearby = this._sequenceDemand.find(sequenceId, String(imageId)); if (nearby) return nearby;
    const cached: { id: string; lon: number; lat: number; captured_at?: number }[] = this.sequenceCoordsCache[sequenceId] || (this.state.sequenceId === sequenceId ? this.state.sequenceImages : []);
    const found = cached.find(p => String(p.id) === String(imageId));
    if (found && Number.isFinite(found.lon) && Number.isFinite(found.lat)) return { ...found, id: String(imageId) };
    const preview = this._turboMetadataCache.get(String(imageId));
    const coordinates = preview?.geometry?.coordinates;
    if (coordinates && Number.isFinite(coordinates[0]) && Number.isFinite(coordinates[1])) {
      return { id: String(imageId), lon: coordinates[0], lat: coordinates[1], captured_at: preview.captured_at ? new Date(preview.captured_at).getTime() : undefined };
    }
    const data = await this.fetchMapillaryJson(`${GRAPH_API.BASE}/${imageId}?fields=id,geometry,captured_at`, this.accessToken, signal);
    const xy = data.geometry?.coordinates;
    if (!xy || !Number.isFinite(xy[0]) || !Number.isFinite(xy[1])) throw Object.assign(new Error("Selected image coordinates are unavailable"), { status: 404 });
    return { id: String(imageId), lon: xy[0], lat: xy[1], captured_at: data.captured_at ? new Date(data.captured_at).getTime() : undefined };
  }

  /**
   * Create and bind the SDK viewer only when its React-owned container exists and no viewer is active.
   * The SDK owns the container contents; React overlays must remain outside it.
   */
  private ensureImageViewer(startImageId: string): void {
    // Create new Mapillary viewer
    if (!this.mapillaryViewer && this.viewerContainer.current) {
      this._isInitialImageLoad = true;
      this._viewerImageTiling = this.props.config.imageTiling !== false;
      const report = this._sequenceDiagnostics?.reportRegionalTiming;
      const started = report ? performance.now() : 0;
      this.mapillaryViewer = new Viewer({
        container: this.viewerContainer.current,
        accessToken: this.accessToken,
        imageTiling: this._viewerImageTiling,
        renderMode: this.props.config.renderMode ?? 1, // Default to Fill
        transitionMode: this.props.config.transitionMode ?? 0, // Default to Smooth
        component: {
          zoom: true,
          direction: {
            maxWidth: 200,
            minWidth: 200,
          },
          cover: false,
          tag: true,
          marker: true,
          sequence: {
            minWidth: 50,
            maxWidth: 117,
          },
        },
      });

      const constructed = report ? performance.now() : 0;
      report?.('viewerConstruction', constructed - started);
      this.bindMapillaryEvents();
      report?.('viewerEventBinding', performance.now() - constructed);

      // Attach custom renderers only when creating a viewer.
      if (this.state.pointCloudVisible && this._pointCloudAcquisition.result) {
        this.addViewerPointCloudRenderer({ ...this._pointCloudAcquisition.result, points: this._filteredPointCloudPoints }, startImageId);
      }
      if (this.state.isMeasureMode) {
        this.updateViewerMeasurementRenderer();
      }

      // Re-attach the Sun renderer if the viewer was destroyed
      if (this.state.isSolarMode) {
        this._solarViewer?.resetRegistration(); // Reset the flag for the new viewer
        this.updateSolarGraphics();
      }
    }

  }

  /**
   * Open the requested capture with foreground selection ownership, then populate local sequence context.
   * New selections invalidate old work; optional route/metadata hydration must not block initial imagery.
   * @param sequenceId Sequence context supplied by the coverage pick or associated-image navigation.
   * @param startImageId Capture to open before optional sequence hydration.
   */
  private async loadSequenceById(sequenceId: string, startImageId: string, clickPoint?: { lon: number; lat: number }, representative = false, nearestToClick = false, clickStartedAt?: number, panoramaBearing?: number) {
    return openSequence(sequenceId, startImageId, clickPoint, representative, nearestToClick, clickStartedAt, this.sequenceOpeningHost(), panoramaBearing);
  }

  /** Bind live selection owners and concrete SDK/GIS presentation without retaining a state snapshot. */
  private sequenceOpeningHost(): SequenceOpeningHost<Viewer, __esri.MapView | __esri.SceneView, __esri.Graphic> {
    const widget = this;
    return {
      get backgroundRequests() { return widget._backgroundRequests; },
      get cachedSequencePreview() { return widget._cachedSequencePreview; },
      get currentImageBearing() { return widget._currentImageBearing; },
      get detectionAbort() { return widget._detectionAbort; },
      reportHiddenOpening: () => widget._sequenceDiagnostics?.reportHiddenOpening?.(),
      retryImageMessage: () => widget._t('appNearbyImageryCouldNotOpenChooseAnotherImagePoint'),
      availability: widget._captureAvailability,
      missingPreview: id => {
        const entry = widget._turboMetadataCache?.get(id);
        return entry?.__hoverBearingLoaded === true && String(entry.id) === id && !entry.thumb_256_url;
      },
      reportAvailability: event => widget._sequenceDiagnostics?.reportPick?.(event),
      recoveryBlocked: () => graphCooldownActive(widget.accessToken) || widget._sharedNotesDisposed,
      get imageSequenceTiming() { return widget._imageSequenceTiming; },
      set imageSequenceTiming(value) { widget._imageSequenceTiming = value; },
      get imageryOpeningRequest() { return widget._imageryOpeningRequest; },
      set imageryOpeningRequest(value) { widget._imageryOpeningRequest = value; },
      get isFlyInActive() { return widget._isFlyInActive; },
      set isFlyInActive(value) { widget._isFlyInActive = value; },
      get lastBearing() { return widget._lastBearing; },
      get lastSuccessfulSelection() { return widget._lastSuccessfulSelection; },
      set lastSuccessfulSelection(value) { widget._lastSuccessfulSelection = value; },
      get liveFrameDetails() { return widget._liveFrameDetails; },
      get liveSequenceFrames() { return widget._liveSequenceFrames; },
      get liveSequenceLine() { return widget._liveSequenceLine; },
      get localSequenceDeferredRequest() { return widget._localSequenceDeferredRequest; },
      set localSequenceDeferredRequest(value) { widget._localSequenceDeferredRequest = value; },
      get nativeSequenceSelection() { return widget._nativeSequenceSelection; },
      get nearbyDiscovery() { return widget._nearbyDiscovery; },
      translate: (...args) => this._owned(...args),
      get places() { return widget._places; },
      get placesExploreAbort() { return widget._placesExploreAbort; },
      alignOpeningPanorama(viewer, image, bearing) {
        const center = panoramaPlaceCenter(image, bearing);
        if (center) viewer.setCenter(center);
      },
      get profileConfirmedImageId() { return widget._profileConfirmedImageId; },
      get profileConfirmedViewer() { return widget._profileConfirmedViewer; },
      get reverseAddressEnrichment() { return widget._reverseAddressEnrichment; },
      get selectionAbort() { return widget._selectionAbort; },
      set selectionAbort(value) { widget._selectionAbort = value; },
      get selectionRequestId() { return widget._selectionRequestId; },
      set selectionRequestId(value) { widget._selectionRequestId = value; },
      get selectionRetry() { return widget._selectionRetry; },
      set selectionRetry(value) { widget._selectionRetry = value; },
      get sequencePerformance() { return widget._sequencePerformance; },
      get sharedStartupBearing() { return widget._sharedStartupBearing; },
      set sharedStartupBearing(value) { widget._sharedStartupBearing = value; },
      get sharedStartupImageId() { return widget._sharedStartupImageId; },
      set sharedStartupImageId(value) { widget._sharedStartupImageId = value; },
      get stopRoutePreview() { return widget._stopRoutePreview; },
      get timeTravelAvailability() { return widget._timeTravelAvailability; },
      get userPaused() { return widget._userPaused; },
      set userPaused(value) { widget._userPaused = value; },
      get accessToken() { return widget.accessToken; },
      checkForTimeTravel: (...args) => this.checkForTimeTravel(...args),
      clearActiveSequenceGraphics: (...args) => this.clearActiveSequenceGraphics(...args),
      clearActiveSequenceLayer: (...args) => this.clearActiveSequenceLayer(...args),
      clearConeGraphics: (...args) => this.clearConeGraphics(...args),
      clearElevationProfile: (...args) => this.clearElevationProfile(...args),
      clearGreenPulse: (...args) => this.clearGreenPulse(...args),
      get coneLengths() { return widget.coneLengths; },
      get coneSpreads() { return widget.coneSpreads; },
      get currentGreenGraphic() { return widget.currentGreenGraphic; },
      set currentGreenGraphic(value) { widget.currentGreenGraphic = value; },
      drawCone: (...args) => this.drawCone(...args),
      drawPoint: (...args) => this.drawPoint(...args),
      drawPulsingPoint: (...args) => this.drawPulsingPoint(...args),
      ensureImageViewer: (...args) => this.ensureImageViewer(...args),
      getSelectedImageCoords: (...args) => this.getSelectedImageCoords(...args),
      getSequencesInBBox: (...args) => this.getSequencesInBBox(...args),
      highlightNearbyPin: (...args) => this.highlightNearbyPin?.(...args),
      get viewer() { return widget.mapillaryViewer; },
      nearestCoverageImage: (...args) => this.nearestCoverageImage(...args),
      prepareDemandSequence: (...args) => this.prepareDemandSequence(...args),
      refreshSequenceMarkerWindow: (...args) => this.refreshSequenceMarkerWindow(...args),
      get sequenceCoordsCache() { return widget.sequenceCoordsCache; },
      // React's generic Pick<State, Key> cannot infer this feature-owned subset; keep the key-specific bridge local.
      commit: <Key extends keyof OpeningState>(update: Pick<OpeningState, Key> | (() => Pick<OpeningState, Key> | null), after?: () => void) =>
        this.setState<Key>(update as Pick<State, Key> | (() => Pick<State, Key> | null), after),
      get state() { return widget.state; },
      updateNativeSequenceSelection: (...args) => this.updateNativeSequenceSelection(...args),
      updateProfileIndicator: (...args) => this.updateProfileIndicator(...args),
      waitForSequencePaint: (...args) => this.waitForSequencePaint(...args),
      get zoomStepIndex() { return widget.zoomStepIndex; },
      get routeOverlayVisible() { return widget._activeSequenceOverlay?.view === widget.state.jimuMapView?.view && !!widget._activeSequenceOverlay?.layer && !!widget.state.jimuMapView?.view.map?.layers.includes(widget._activeSequenceOverlay.layer); },
      stopMapAnimation: () => { (this.state.jimuMapView?.view as any)?.animation?.stop(); },
    };
  }

  // Fetch nearby sequences (single API call)
  // - Queries Mapillary Graph API for images within ~10m bbox.
  // - Groups them by sequence ID and keeps the earliest captured_at
  // - date per sequence for UI dropdown display.
  private async getSequencesInBBox(lon: number, lat: number, accessToken: string) {
    return findSequenceCandidates(lon, lat, accessToken);
  }

  // Fetch full coordinate list of a sequence
  // - Uses sequence_id → image_ids → geometry batch fetch
  // - to get lat/lon for all frames in a sequence efficiently.
  /** Fetch and validate a Mapillary JSON response through the existing API helper; forward cancellation to transport. */
  private async fetchMapillaryJson(url: string, accessToken: string, signal?: AbortSignal, source: Parameters<typeof fetchGraphJson>[3] = 'metadata'): Promise<any> {
    return fetchGraphJson(url, accessToken, signal, source);
  }

  /** Cache reuse and local context never initiate complete coordinate downloads. */
  private async prepareDemandSequence(sequenceId: string, requestId: number, controller: AbortController, view: __esri.MapView | __esri.SceneView) {
    const current = () => !controller.signal.aborted && requestId === this._selectionRequestId && this.state.sequenceId === sequenceId && this.state.jimuMapView?.view === view;
    try {
      if (!current()) return;
      // Cached tile feedback is independent of optional persistent route storage.
      // Local discovery still waits for cache adoption to avoid duplicate requests.
      if (!this._liveSequenceFrames.complete)
        void this.showCachedSequencePreview(sequenceId, requestId, controller.signal);
      const cached = await readCachedSequenceCoordinates(this.sequenceCoordsCache, sequenceId, controller.signal);
      if (!current()) return;
      if (this._localSequenceDeferredRequest === requestId) this._localSequenceDeferredRequest = null;
      if (cached) {
        this._liveSequenceFrames.finish(sequenceId, cached);
        this.setState(() => !current() ? null : ({ sequenceImages: cached, sequenceRouteLoading: false, sequenceRouteProgress: undefined }), () => {
          if (!current()) return;
          this._lastSuccessfulSelection = { sequenceImages: cached, imageId: this.state.imageId, sequenceId, selectedSequenceId: sequenceId };
          this.updateProfileIndicator();
        });
        await this.renderLiveSequenceLine(cached, sequenceId, requestId, controller, view);
      } else if (!cached) {
        void this.refreshLocalSequence();
        void this.refreshSequenceMarkerWindow();
      }
      if (current() && this.state.isElevationProfileActive) void this.updateElevationProfile();
    } catch (error) {
      if (!current()) return;
      // Browser storage is optional. Local browsing must still work.
      if (this._localSequenceDeferredRequest === requestId) this._localSequenceDeferredRequest = null;
      void this.refreshLocalSequence();
      if (this.state.isElevationProfileActive) void this.updateElevationProfile();
    }
  }

  /** A single nearby worker, refreshed only when crossing a 32-frame boundary. */
  private async refreshLocalSequence(): Promise<void> {
    const { sequenceId, imageId, jimuMapView } = this.state;
    const controller = this._selectionAbort, request = this._selectionRequestId, view = jimuMapView?.view;
    if (!sequenceId || !imageId || !controller || controller.signal.aborted || !view ||
      this.state.isLoading || this._localSequenceDeferredRequest === request || this._liveSequenceFrames.complete) return;
    if (this._localSequenceBackoff?.request === request && performance.now() < this._localSequenceBackoff.until) return;
    const key = `${request}:${this._sequenceDemand.windowKey(sequenceId, imageId)}`;
    if (key === this._localSequenceKey) return;
    if (this._localSequenceTask?.request === request && this._localSequenceTask.signal === controller.signal) return;
    const current = () => !controller.signal.aborted && this._selectionRequestId === request && this.state.sequenceId === sequenceId && this.state.jimuMapView?.view === view && !this._liveSequenceFrames.complete;
    const entry = { key, request, signal: controller.signal, promise: Promise.resolve() };
    const timing = this._sequencePerformance?.begin('context-ready');
    this._localSequenceTask = entry;
    entry.promise = (async () => {
      try {
        const known = this._liveSequenceFrames.find(imageId); if (known) this._sequenceDemand.seed(sequenceId, [known]);
        const points = await this._sequenceDemand.window(sequenceId, imageId, controller.signal, 900, true,
          () => current() && (this.state.imageId === imageId ||
            this._sequenceDemand.windowKey(sequenceId, this.state.imageId!) === this._sequenceDemand.windowKey(sequenceId, imageId)));
        if (!current() || !points.length) return;
        timing?.finish();
        this._localSequenceBackoff = null;
        this._localSequenceKey = `${request}:${this._sequenceDemand.windowKey(sequenceId, imageId)}`;
        this._sequenceDiagnostics?.frameAction?.('contextCommit');
        const record = this._sequenceDiagnostics?.contextSlice;
        const commitStart = record && performance.now();
        this._liveSequenceFrames.setLocal(sequenceId, points);
        if (commitStart !== undefined) record?.('setLocal', commitStart);
        this.setState(() => {
          if (!current()) return null;
          const active = this._liveSequenceFrames.find(this.state.imageId);
          return active ? { sequenceImages: this._liveSequenceFrames.visible(active) } : null;
        }, () => { if (current()) void this.refreshSequenceMarkerWindow(); });
      } catch (error) {
        if (current()) {
          const failure = error as { status?: number; retryAt?: number };
          const delay = failure?.status === 429 ? Math.max(0, (failure.retryAt ?? Date.now()) - Date.now()) : 5000;
          this._localSequenceBackoff = { request, until: performance.now() + delay };
          if (failure?.status !== 429) console.warn('[Mapillary sequence] Nearby context unavailable; current image tracking remains active:', error);
        }
      } finally {
        timing?.cancel();
        if (this._localSequenceTask === entry) {
          this._localSequenceTask = null;
          // Catch up to a newer confirmed frame once, without retry loops on failure.
          if (current() && this.state.imageId !== imageId) void this.refreshLocalSequence();
        }
      }
    })();
    return entry.promise;
  }

  /** The profile is the explicit consumer of complete route metadata. */
  private ensureFullSequenceRoute(): Promise<void> {
    const { sequenceId, jimuMapView } = this.state, selection = this._selectionAbort;
    if (!sequenceId || !jimuMapView || !selection || selection.signal.aborted || this._liveSequenceFrames.complete) return Promise.resolve();
    const request = this._selectionRequestId, active = this._fullRouteTask;
    if (this._fullRouteFailure === `${request}:${sequenceId}`) return Promise.resolve();
    if (active?.sequenceId === sequenceId && active.request === request && !active.controller.signal.aborted) return active.promise;
    active?.controller.abort();
    const controller = new AbortController(), abort = () => controller.abort();
    selection.signal.addEventListener('abort', abort, { once: true });
    const entry = { sequenceId, request, controller, promise: Promise.resolve() };
    this._fullRouteTask = entry;
    this.setState({ sequenceRouteLoading: true, sequenceRouteProgress: undefined });
    entry.promise = this.hydrateLiveSequence(sequenceId, request, controller, jimuMapView.view).finally(() => {
      selection.signal.removeEventListener('abort', abort);
      if (!controller.signal.aborted && this.state.sequenceId === sequenceId && !this._liveSequenceFrames.complete) this._fullRouteFailure = `${request}:${sequenceId}`;
      if (this._fullRouteTask === entry) this._fullRouteTask = null;
    });
    return entry.promise;
  }

  /** Complete route metadata in the background without owning the current viewer frame. */
  private async hydrateLiveSequence(sequenceId: string, requestId: number, controller: AbortController, view: __esri.MapView | __esri.SceneView) {
    const current = () => requestId === this._selectionRequestId && !controller.signal.aborted &&
      this.state.jimuMapView?.view === view && !view.destroyed && this._liveSequenceFrames.sequenceId === sequenceId;
    let lastProgress = -Infinity, previewCount = 0;
    try {
      const route = await this.getSequenceWithCoords(sequenceId, this.accessToken, controller.signal, (points, batch, loaded, total) => {
        if (!current()) return;
        this._liveSequenceFrames.remember(sequenceId, points);
        if (performance.now() - lastProgress >= LIVE_SEQUENCE_LIMITS.progressInterval || loaded === total) {
          lastProgress = performance.now(); this.setState(() => !current() ? null : ({ sequenceRouteProgress: `${this._presentation.number(loaded)}/${this._presentation.number(total)}` }));
        }
        // Bound preview graphics; busy playback/panning takes priority over previews.
        if (this.state.turboModeActive || !this._userPaused || view.stationary === false || points.length < 2 || previewCount >= LIVE_SEQUENCE_LIMITS.previewSegments || !this.ArcGISModules?.Graphic) return;
        ++previewCount;
        const paths = points.map(p => { const display = this.getCoverageDisplayPosition(p.id, p.lon, p.lat); return [display.lon, display.lat]; });
        const graphic = new this.ArcGISModules.Graphic({
          geometry: { type: 'polyline', paths: [paths], spatialReference: { wkid: 4326 } },
          symbol: { type: 'simple-line', color: [0, 0, 255, .65], width: 3 }, attributes: { sequence_preview: true, sequence_batch: batch, sequenceId }
        });
        (graphic as any).__isSequenceOverlay = true; this.ensureActiveSequenceLayer(view).add(graphic);
      });
      if (!current()) return;
      this._liveSequenceFrames.finish(sequenceId, route);
      this.setState(() => !current() ? null : ({ sequenceImages: route, sequenceRouteLoading: false, sequenceRouteProgress: undefined }), () => {
        if (!current()) return;
        this._lastSuccessfulSelection = { sequenceImages: route, imageId: this.state.imageId, sequenceId, selectedSequenceId: sequenceId };
        this.updateProfileIndicator();
      });
      this.saveSequenceCache(sequenceId, route); this._selectionRetry = null;
      await this.renderLiveSequenceLine(route, sequenceId, requestId, controller, view);
    } catch (error) {
      if (!current()) return;
      const retryImageId = this._liveSequenceFrames.current?.id || this.state.imageId;
      if (retryImageId) this._selectionRetry = { sequenceId, imageId: retryImageId };
      this.setState({
        sequenceRouteLoading: false, sequenceRouteProgress: undefined,
        selectionImageOpen: true, selectionError: this._owned("Image tracking is active, but the sequence route could not load. Retry or choose another point."), selectionCanRetry: true
      });
      console.warn('[Mapillary sequence] Background route unavailable:', error);
    }
  }

  /** Update the active sequence overlay from retained coordinates without taking ownership of the current image. */
  private async renderLiveSequenceLine(route: readonly SequenceCoordinate[], sequenceId: string, requestId: number, controller: AbortController, view: __esri.MapView | __esri.SceneView) {
    const current = () => requestId === this._selectionRequestId && !controller.signal.aborted && this.state.jimuMapView?.view === view && !view.destroyed && this._liveSequenceFrames.sequenceId === sequenceId;
    try {
      // Prepare one route line in short cancellable slices. Never clear the pulse/cone.
      const path: number[][] = [];
      let deadline = performance.now() + 3;
      for (let i = 0; i < route.length; i++) {
        if (!current()) return;
        const point = route[i], display = this.getCoverageDisplayPosition(String(point.id), point.lon, point.lat);
        path.push([display.lon, display.lat]);
        if ((i & 127) === 127 || performance.now() >= deadline) { await yieldSequenceWork(controller.signal); deadline = performance.now() + 3; }
      }
      if (!current() || !this.ArcGISModules?.Graphic) return;
      // The main Turbo map uses Mapillary's native sequence geometry, not an API-route overlay.
      const layer = this.state.turboModeActive ? null : this.ensureActiveSequenceLayer(view);
      if (layer) layer.removeMany(layer.graphics.toArray().filter(graphic => graphic.attributes?.sequence_preview));
      if (path.length > 1) {
        const graphic = new this.ArcGISModules.Graphic({
          geometry: { type: 'polyline', paths: [path], spatialReference: { wkid: 4326 } },
          symbol: { type: 'simple-line', color: [0, 0, 255, .8], width: 3 }, attributes: { sequenceId }
        });
        (graphic as any).__isSequenceOverlay = true; layer?.add(graphic);
        this._liveSequenceLine = { sequenceId, geometry: graphic.geometry }; this.updateMinimapTracking();
      }
      void this.refreshSequenceMarkerWindow();
    } catch (error) { if (current()) console.warn('[Mapillary sequence] Route line unavailable:', error); }
  }

  /** Turbo uses native tile colors at every zoom. Legacy coverage retains its bounded marker window. */
  private async refreshSequenceMarkerWindow() {
    const view = this.state.jimuMapView?.view, sequenceId = this.state.sequenceId;
    if (!view || view.destroyed || !sequenceId || this._liveSequenceFrames.sequenceId !== sequenceId) return;
    if (this.state.turboModeActive) {
      this._sequenceMarkerAbort?.abort(); this._sequenceMarkerAbort = null; this._sequenceMarkerKey = '';
      const overlay = this._activeSequenceOverlay;
      if (overlay?.view === view) overlay.dispose();
      this.updateNativeSequenceSelection();
      return;
    }
    const window = view.zoom >= LIVE_SEQUENCE_LIMITS.markerZoom ? this._liveSequenceFrames.markerWindow(String(this.state.imageId)) : null;
    const key = `${sequenceId}:${window?.key ?? 'line-only'}`;
    if (key === this._sequenceMarkerKey && this._activeSequenceOverlay?.view === view) return;
    // Create/transfer the layer before owning a new marker job: layer cleanup aborts its former job.
    if (window) this.ensureActiveSequenceLayer(view);
    this._sequenceMarkerAbort?.abort(); const controller = new AbortController(); this._sequenceMarkerAbort = controller;
    this._sequenceMarkerKey = key;
    const current = () => !controller.signal.aborted && !this.state.turboModeActive && this.state.jimuMapView?.view === view && this._liveSequenceFrames.sequenceId === sequenceId;
    try {
      const overlay = this._activeSequenceOverlay;
      if (overlay?.view === view && overlay.layer) {
        const points = Array.from(overlay.points.values());
        overlay.layer.removeMany(points); overlay.points.clear();
      }
      if (!window) return;
      let batch: __esri.Graphic[] = [], deadline = performance.now() + 3;
      for (const image of window.points) {
        if (!current()) return;
        const p = this.getCoverageDisplayPosition(String(image.id), image.lon, image.lat);
        this.drawPointWithoutRemoving(p.lon, p.lat, [0, 0, 255, 1], sequenceId, image.id, batch);
        if (batch.length >= 16 || performance.now() >= deadline) {
          if (batch.length) {
            this._sequenceDiagnostics?.frameAction?.('routeGraphics', batch.length);
            const measure = this._sequenceDiagnostics?.measureSync;
            if (measure) measure('addGraphics', () => this.ensureActiveSequenceLayer(view).addMany(batch));
            else this.ensureActiveSequenceLayer(view).addMany(batch);
          }
          batch = [];
          await yieldSequenceWork(controller.signal); deadline = performance.now() + 3;
        }
      }
      if (current() && batch.length) {
        this._sequenceDiagnostics?.frameAction?.('routeGraphics', batch.length);
        const measure = this._sequenceDiagnostics?.measureSync;
        if (measure) measure('addGraphics', () => this.ensureActiveSequenceLayer(view).addMany(batch));
        else this.ensureActiveSequenceLayer(view).addMany(batch);
      }
      if (current()) this.announceNearbyFrames();
    } catch (error) { if (current()) console.warn('[Mapillary sequence] Could not draw nearby route markers:', error); }
  }

  /** Resolve sequence coordinates through the shared request/cache owner; callers retain selection-lifetime guards. */
  private async getSequenceWithCoords(sequenceId: string, accessToken: string, signal?: AbortSignal, onProgress?: SequenceProgress): Promise<SequenceCoordinate[]> {
    this._sequenceRequests ??= new SharedSequenceRequests((id, token, requestSignal, progress) => this.fetchSequenceWithCoords(id, token, requestSignal, progress));
    return this._sequenceRequests.get(sequenceId, accessToken, signal, onProgress);
  }

  private async fetchSequenceWithCoords(sequenceId: string, accessToken: string, signal?: AbortSignal, onProgress?: SequenceProgress): Promise<SequenceCoordinate[]> {
    return fetchSequenceCoordinates({
      cache: this.sequenceCoordsCache,
      fetchJson: (url, token, requestSignal) => this.runSequenceBackground(signal => this.fetchMapillaryJson(url, token, signal, 'route'), requestSignal),
      getSelectedImageId: () => this.state.imageId,
      getIds: (id, signal) => this._sequenceDemand.ids(id, signal),
      getKnown: id => this._sequenceDemand.find(sequenceId, id),
      isStorageDisabled: () => this._sequenceStorageDisabled,
      disableStorage: () => { this._sequenceStorageDisabled = true; },
    }, sequenceId, accessToken, signal, onProgress);
  }

  /** Minimap-only Turbo previews share work for the same immutable tile snapshot. */
  private async showCachedSequencePreview(sequenceId: string, requestId: number, signal: AbortSignal) {
    const view = this.state.jimuMapView?.view;
    if (!view || signal.aborted || (this.state.turboModeActive &&
      (!this.minimapView || (this.minimapView as any).destroyed || !this.minimapGraphicsLayer))) return;
    const tiles = this._turboTileCache.snapshot().filter(([, buffer]) => buffer.byteLength > 0);
    this._cachedSequencePreview ??= new CachedSequencePreview();
    try {
      await this._cachedSequencePreview.run({ sequenceId, requestId, view, tiles }, signal,
        internal => this.buildCachedSequencePreview(sequenceId, requestId, internal, tiles));
    } catch { /* Optional preview errors never hold the image or route open. */ }
  }

  private async buildCachedSequencePreview(sequenceId: string, requestId: number, signal: AbortSignal, tiles: [string, ArrayBuffer][]) {
    const view = this.state.jimuMapView?.view;
    if (!view) return;
    const current = () => !signal.aborted && requestId === this._selectionRequestId && this.state.jimuMapView?.view === view && this.state.sequenceId === sequenceId && !this._liveSequenceFrames.complete;
    const paths: number[][][] = [];
    let vertices = 0;
    for (const [key, buffer] of tiles) {
      if (!current()) return;
      if (!buffer.byteLength) continue;
      const [z, x, y] = key.split("/").map(Number), n = 2 ** z;
      let decoded: VectorTile | undefined;
      const decode = () => decoded ??= new VectorTile(new Pbf(new Uint8Array(buffer)));
      const membership = await this.getSequenceTileIndex(buffer, signal, false, decode, 'cachedPreview');
      if (!current()) return;
      if (!membership.indices('sequence', sequenceId).length) continue;
      const layer = decode().layers.sequence;
      if (!layer) continue;
      let checked = 0;
      for (const i of membership.indices('sequence', sequenceId)) {
        if (checked++ % 100 === 0) { await new Promise(resolve => setTimeout(resolve, 0)); if (!current()) return; }
        const feature = layer.feature(i);
        if (String(feature.properties.id) !== String(sequenceId)) continue;
        for (const path of feature.loadGeometry()) {
          const coords = path.map((p: { x: number; y: number }) => [(x + p.x / feature.extent) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + p.y / feature.extent) / n))) * 180 / Math.PI]);
          vertices += coords.length;
          if (vertices > 10000) return; // Skip oversized previews; complete route remains unsampled.
          if (coords.length > 1) paths.push(coords);
        }
      }
    }
    if (!current() || !paths.length) return;
    const layerOwner = this.state.turboModeActive ? null : this.ensureActiveSequenceLayer(view);
    if (layerOwner) layerOwner.removeMany(layerOwner.graphics.toArray().filter(graphic => graphic.attributes?.sequence_preview));
    const previewGraphic = new this.ArcGISModules.Graphic({
      geometry: { type: "polyline", paths, spatialReference: { wkid: 4326 } },
      symbol: { type: "simple-line", color: [0, 0, 255, 0.65], width: 3 },
      attributes: { sequenceId, sequence_preview: true },
    });
    (previewGraphic as any).__isSequenceOverlay = true; layerOwner?.add(previewGraphic);
    this._liveSequenceLine = { sequenceId, geometry: previewGraphic.geometry }; this.updateMinimapTracking();
  }

  /**
   * Resolve nearby imagery without waiting for full-sequence enumeration.
   * A complete cached route gives the exact nearest frame. Otherwise inspect up
   * to four local image tiles within a four-second budget, accepting only this sequence.
   * No Graph image search or partial sequence cache is created.
   * No match falls back to the line representative; playback never calls this.
   */
  private async nearestCoverageImage(sequenceId: string, clickPoint: { lon: number; lat: number }, signal: AbortSignal, hover = false, foreground?: AbortSignal, acceptedAt?: () => number | undefined): Promise<string | undefined> {
    const check = () => { if (signal.aborted) throw new DOMException("Cancelled", "AbortError"); };
    check();
    let nearest: string | undefined;
    let best = Infinity;
    const consider = (id: unknown, lon: number, lat: number) => {
      if (id == null || !Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) return;
      const distance = distanceMeters(clickPoint.lat, clickPoint.lon, lat, lon);
      if (distance < best) { best = distance; nearest = String(id); }
    };
    const cached = this.sequenceCoordsCache[sequenceId];
    const filters = this.getTurboFilters();
    // Route caches omit ownership metadata, so filtered selection uses local image tiles.
    if (cached?.length && filters.organizationId === undefined) {
      for (let i = 0; i < cached.length; i++) {
        if (i > 0 && i % 4096 === 0) await new Promise(resolve => setTimeout(resolve, 0));
        check();
        consider(cached[i].id, cached[i].lon, cached[i].lat);
      }
      return nearest;
    }
    const view = this.state.jimuMapView?.view;
    const revision = this._turboRequestCount;
    const token = this.accessToken;
    // Both tile workers share one dwell. A click or teardown wakes them immediately.
    let dwell: Promise<void> | undefined;
    const waitForHover = (promotion: AbortSignal, request: AbortSignal) => dwell ??= new Promise<void>(resolve => {
      const report = this._sequenceDiagnostics?.reportPick;
      const deferredAt = report ? performance.now() : 0;
      report?.('hoverDeferred');
      const finish = () => {
        clearTimeout(timer);
        request.removeEventListener('abort', finish);
        promotion.removeEventListener('abort', finish);
        if (report && !request.aborted && !promotion.aborted)
          this._sequenceDiagnostics?.reportRegionalTiming?.('frameHoverDelay', performance.now() - deferredAt);
        report?.(request.aborted ? 'hoverDiscarded' : promotion.aborted ? 'hoverPromoted' : 'hoverSettled');
        resolve();
      };
      const loading = this._nativeCoverageLoading?.();
      if (loading) report?.('coldFrameDeferred');
      const timer = setTimeout(finish, loading ? 140 : view?.stationary === true && !view.interacting ? 32 : 50);
      request.addEventListener('abort', finish, { once: true });
      promotion.addEventListener('abort', finish, { once: true });
    });
    const canHandoff = hover && view ? () => signal.aborted && this.state.turboModeActive &&
      this.state.jimuMapView?.view === view && view.stationary !== false && !view.destroyed &&
      this.turboCoverageLayer?.visible !== false && token === this.accessToken &&
      this._turboRequestCount === revision : undefined;
    const zoom = view?.zoom, mode = view?.type;
    const audit = zoom != null && zoom >= 6 && zoom < 10 ? this._sequenceDiagnostics?.reportEarlyFrame : undefined;
    const localFirst = this._localFrames && zoom != null && zoom >= 6 && zoom < 10;
    const reuse = this._regionalReuse && hover && mode === '2d' && zoom != null && zoom >= 6 && zoom < 14;
    if (reuse) this._sequenceDiagnostics?.reportPick?.('regionalReuseLookup');
    const line = audit && this._lineAudit?.get(clickPoint);
    const waits = { fresh: 0, shared: 0, cached: 0 };
    let known: [number, number] | undefined;
    if (line && this._tileRequestToken === token) {
      this._turboMetadataCache.forEachLive((data, id) => {
        if (id !== line.id || data?.error || String(data?.id) !== id || String(data?.sequence) !== sequenceId ||
            (filters.isPano !== undefined && data.is_pano == null) ||
            (filters.qualityActive && filters.qualityBand && data.quality_score == null) ||
            !turboPointMatches(data, filters)) return;
        const coords = data.geometry?.coordinates;
        if (Array.isArray(coords)) known = [coords[0], coords[1]];
      });
    }
    return findNearbySequenceFrame(sequenceId, clickPoint, signal, {
      denseScan: this._denseScan && hover && mode === '2d' && zoom != null && zoom >= 6 && zoom < 14,
      neighborPending: this._centerPriority && hover && mode === '2d' && zoom != null && zoom >= 6 && zoom < 14
        ? ([x,y,z]) => this._sharedTileRequests.hasPending(`${token}:${z}/${x}/${y}`) : undefined,
      reportWait: mode === '2d' && zoom != null && zoom >= 6 && zoom < 14
        ? this._sequenceDiagnostics?.regionalWaits?.begin(clickPoint, hover, Math.floor(zoom)) : undefined,
      representativeAudit: line ? { ...line, known, waits, blocked: !!this._captureAvailability.reason(line.id) } : undefined,
      localFirst,
      // A line's image_id is insufficient. Require the capture's own coordinates,
      // sequence membership and filter data, even when artwork is missing.
      visitLocal: localFirst && this._tileRequestToken === token ? visit => {
        this._turboMetadataCache.forEachLive((data, id) => {
          if (!id || data?.error || String(data?.id) !== id || String(data?.sequence) !== sequenceId ||
              !data?.geometry || this._captureAvailability.reason(id) ||
              (filters.isPano !== undefined && data.is_pano == null) ||
              (filters.qualityActive && filters.qualityBand && data.quality_score == null) ||
              !turboPointMatches(data, filters)) return;
          const coords = data.geometry.coordinates;
          if (Array.isArray(coords) && Number.isFinite(coords[0]) && Number.isFinite(coords[1]) &&
              Math.abs(coords[0]) <= 180 && Math.abs(coords[1]) <= 85.04) visit(id, coords[0], coords[1]);
        });
      } : undefined,
      reportEarlyFrame: audit ? sample => audit({ mode, zoom, ...sample }) : undefined,
      boxes: turboFootprintBboxes,
      tiles: turboTiles,
      distance: distanceMeters,
      allowLateHover: () => !!hover && !!foreground && !foreground.aborted && !signal.aborted &&
        view?.stationary === true && !view.interacting && this.state.turboModeActive &&
        this.state.jimuMapView?.view === view && this._turboRequestCount === revision && this.accessToken === token,
      tileLowerBound: coverageTileDistanceLowerBound,
      cached: ([x, y, z]) => this._tileRequestToken === token &&
        !!(this._turboTileCache.get(`${z}/${x}/${y}`) || this._turboIndexCache.get(`${x}/${y}/${z}`) ||
          (reuse && this._turboTileCache.hasRetained(`${z}/${x}/${y}`))),
      reportPick: this._sequenceDiagnostics?.reportPick,
      promotionSignal: hover ? foreground : undefined,
      acceptedAt: hover ? acceptedAt : undefined,
      deadlineOwner: () => !hover ? 'deadlineClick' : foreground?.aborted ? 'deadlinePromoted' : 'deadlineHover',
      reportTiming: this._sequenceDiagnostics?.reportRegionalTiming,
      matches: properties => turboPointMatches(properties, filters) &&
        (!localFirst || !this._captureAvailability.reason(String(properties.id))),
      load: async (tile, requestSignal, observe) => {
        const index = this._turboIndexCache.get(tile.join("/"));
        if (!index && foreground && !foreground.aborted && !signal.aborted) {
          const key = `${tile[2]}/${tile[0]}/${tile[1]}`;
          const cached = this._tileRequestToken === token && this._turboTileCache.get(key);
          const retained = reuse && !cached && this._tileRequestToken === token && this._turboTileCache.hasRetained(key);
          if (retained) this._sequenceDiagnostics?.reportPick?.('regionalRetainedReady');
          if (!cached && !retained && !this._sharedTileRequests.hasPending(`${token}:${key}`)) {
            await waitForHover(foreground, requestSignal);
            if (requestSignal.aborted || signal.aborted || this.accessToken !== token ||
                this._turboRequestCount !== revision || this.state.jimuMapView?.view !== view ||
                !this.state.turboModeActive || view?.destroyed || (!foreground.aborted && view?.stationary === false)) {
              throw new DOMException("Cancelled", "AbortError");
            }
          }
        }
        const click = !hover || !!foreground?.aborted;
        const report = this._sequenceDiagnostics?.reportRegionalTiming;
        const started = report ? performance.now() : 0;
        const tileKey = `${tile[2]}/${tile[0]}/${tile[1]}`;
        const source = !report ? undefined : index || (this._tileRequestToken === token &&
          (this._turboTileCache.get(tileKey) || (reuse && this._turboTileCache.hasRetained(tileKey))))
          ? 'regionalCachedWait' : this._sharedTileRequests.hasPending(`${token}:${tileKey}`)
            ? 'regionalSharedWait' : 'regionalNewWait';
        observe?.(source);
        if (line && source) waits[source === 'regionalNewWait' ? 'fresh' : source === 'regionalSharedWait' ? 'shared' : 'cached']++;
        let promotedAt: number | undefined;
        const promote = () => {
          if (report) promotedAt = performance.now();
          this._sharedTileRequests.promote(`${token}:${tile[2]}/${tile[0]}/${tile[1]}`);
        };
        if (!index && !click) foreground?.addEventListener('abort', promote, { once: true });
        let buffer: ArrayBuffer;
        try { buffer = index?.buffer || await this.getTurboTileBuffer(tile, requestSignal, false, canHandoff, click, hover, 'nearbyFrame'); }
        finally {
          foreground?.removeEventListener('abort', promote);
          if (source) report?.(source, performance.now() - started);
        }
        if (click) report?.('regionalClickLoad', performance.now() - started);
        else if (promotedAt !== undefined) report?.('promotedTileWait', performance.now() - promotedAt);
        if (requestSignal.aborted) throw new DOMException("Cancelled", "AbortError");
        if (!buffer.byteLength) return null;
        const retained = index && this._turboIndexCache.reader(index);
        const origin = observe ? this._sequenceDiagnostics?.tileOrigin?.(buffer) : undefined;
        let decodeMs = 0;
        if (index || promotedAt !== undefined)
          this._coverageTilePrefetch?.audit?.use(buffer, click || promotedAt !== undefined ? 'click' : 'hover');
        if (retained) return { layer: retained, index, bodyBytes: buffer.byteLength, origin, decodeMs };
        let layer = this._nearbyFrameImageLayers.get(buffer);
        if (!layer) {
          const decodeStart = report ? performance.now() : 0;
          layer = new VectorTile(new Pbf(new Uint8Array(buffer))).layers.image;
          if (report) {
            decodeMs = performance.now() - decodeStart;
            report('regionalDecode', decodeMs);
          }
          if (layer) this._nearbyFrameImageLayers.set(buffer, layer);
        }
        if (reuse && layer && !index) {
          const members = this._sequenceTileIndex.imageMembers(buffer, sequenceId);
          if (members) return { layer, members, bodyBytes: buffer.byteLength, origin, decodeMs };
          this._sequenceDiagnostics?.reportPick?.('regionalMemberUnavailable');
        }
        return layer ? { layer, index, bodyBytes: buffer.byteLength, origin, decodeMs } : null;
      },
    });
  }

  /** Reuse nearby-frame work across hover and click without loading full routes. */
  private ensureCoverageFrameLookup(): CoverageFrameLookup {
    return this._coverageFrameLookup ??= new CoverageFrameLookup((...args) => this.nearestCoverageImage(...args));
  }

  /** Start local tile work as soon as a regional line is picked. The tooltip keeps its dwell. */
  private prepareCoverageFrameHover(graphic: __esri.Graphic) {
    const view = this.state.jimuMapView?.view, attrs = graphic.attributes;
    if (!view || view.zoom < 6 || view.zoom >= 14 || !attrs?.turbo_representative || !attrs.sequence_id) return;
    const geometry = graphic.geometry as __esri.Point;
    const geographic = geometry?.spatialReference?.isWGS84 || geometry?.spatialReference?.wkid === 4326
      ? geometry : webMercatorUtils.webMercatorToGeographic(geometry) as __esri.Point;
    if (!Number.isFinite(geographic?.longitude) || !Number.isFinite(geographic?.latitude)) return;
    const sequenceId = String(attrs.sequence_id), location = { lon: geographic.longitude, lat: geographic.latitude };
    const key = coverageFrameKey(sequenceId, location);
    const previous = this._coverageFrameHoverTarget;
    if (previous?.key === key && !previous.adaptiveId) {
      if (previous.retryAfter === undefined || performance.now() < previous.retryAfter || view.stationary === false) return;
      this._sequenceDiagnostics?.reportPick?.('hoverTimeoutRetry');
    }
    const target: NonNullable<typeof this._coverageFrameHoverTarget> = { key, sequenceId, location };
    this._coverageFrameHoverTarget = target;
    if (view.stationary === false) return;
    if (this.getTurboOrganizationId() === undefined && this.state.sequenceId === sequenceId && this._liveSequenceFrames.complete) {
      this._coverageFrameLookup?.clearHover();
      return;
    }
    // A known exact frame and the loaded route always take precedence.
    const px = attrs.turbo_pointer_x, py = attrs.turbo_pointer_y;
    if (view.zoom < 12 && Number.isFinite(px) && Number.isFinite(py) &&
        this._tileRequestToken === this.accessToken && !this._coverageFrameLookup?.peek(view, sequenceId, location)) {
      const filters = this.getTurboFilters();
      const low = view.zoom < 9;
      let best = low ? 6 : 3, metres = Infinity;
      let previewDistance = view.type === '3d' && view.zoom < 10 ? 5000 : 0;
      let urlDistance = this._sequenceDiagnostics?.sequenceFirst ? previewDistance : 0;
      let eligibility = 'sequenceNoMatch';
      // Only project verified captures on the picked line. Never infer a capture position from line geometry.
      this._turboMetadataCache.forEachLive((data, id) => {
        const coords = data?.geometry?.coordinates;
        if (urlDistance && eligibility === 'sequenceNoMatch' && String(data?.sequence) === sequenceId)
          eligibility = 'sequenceIneligible';
        if (!data?.thumb_256_url || String(data.id) !== id || String(data.sequence) !== sequenceId ||
            !Array.isArray(coords) || !Number.isFinite(coords[0]) || !Number.isFinite(coords[1]) ||
            Math.abs(coords[0]) > 180 || Math.abs(coords[1]) > 85.05113 ||
            (filters.isPano !== undefined && data.is_pano == null) ||
            (filters.qualityActive && filters.qualityBand && data.quality_score == null) ||
            !turboPointMatches(data, filters)) return;
        const distance = distanceMeters(location.lat, location.lon, coords[1], coords[0]);
        if (urlDistance && eligibility !== 'sequenceUnavailable')
          eligibility = distance < 5000 ? 'sequenceUnavailable' : 'sequenceTooFar';
        // This wider match is only artwork. It never resolves the frame or bearing.
        if (distance < previewDistance && hasDecodedHoverImage(this.tooltipDiv, id, data.thumb_256_url)) {
          previewDistance = distance;
          target.sequenceThumbnailId = id;
        }
        if (distance < urlDistance && /^https:\/\//i.test(data.thumb_256_url) && !this._captureAvailability?.reason(id)) {
          urlDistance = distance;
          target.sequenceUrlId = id;
        }
        if (!(distance <= (low ? 1500 : 400))) return;
        const xy = lonLatToWebMercator(coords[0], coords[1]);
        if (!xy) return;
        const projected = view.toScreen(new this.ArcGISModules.Point({ ...xy, ...(view.type === '3d' ? { z: geometry.z || 0 } : {}) }));
        if (!projected) return;
        const delta = Math.hypot(projected.x - px, projected.y - py);
        if (delta < best || (delta === best && distance < metres)) {
          best = delta; metres = distance; target.adaptiveId = id;
        }
      });
      if (this._sequenceDiagnostics?.sequenceFirst && view.type === '3d' && view.zoom >= 6 && view.zoom < 10)
        this._sequenceDiagnostics.reportPick?.(target.sequenceThumbnailId ? 'sequenceDecodedEligible'
          : target.sequenceUrlId ? 'sequenceUrlEligible' : eligibility);
      if (target.adaptiveId) {
        if (previous?.key === key && previous.adaptiveId === target.adaptiveId) {
          this._coverageFrameHoverTarget = previous;
          return;
        }
        this._coverageFrameLookup?.clearHover();
        const count = this._sequenceDiagnostics?.reportPick;
        count?.('adaptiveFrame');
        count?.(best <= 1 ? 'adaptiveWithin1px' : best <= 3 ? 'adaptiveWithin3px' : 'adaptiveWithin6px');
        count?.(metres <= 100 ? 'adaptiveWithin100m' : metres <= 400 ? 'adaptiveWithin400m' : 'adaptiveWithin1500m');
        return;
      }
    }
    // warm() subscribes to the new target before releasing the previous target.
    const finishDensity = this._sequenceDiagnostics?.frameForDensity?.(graphic);
    const timing = this._sequencePerformance?.begin('hover-frame-lookup');
    this._sequencePerformance?.count('hoverFrameLookups');
    if (this._lineAudit && this._sequenceDiagnostics?.reportEarlyFrame && view.zoom < 10 && attrs.image_id) {
      let pointer: __esri.Point | undefined;
      try {
        if (Number.isFinite(px) && Number.isFinite(py)) pointer = view.toMap({ x: px, y: py }) as __esri.Point;
      } catch { /* A sky hit has no ground coordinate. */ }
      this._lineAudit.set(location, { id: String(attrs.image_id), lon: pointer?.longitude, lat: pointer?.latitude });
    }
    target.lookup = this.ensureCoverageFrameLookup().warm(view, sequenceId, location);
    void target.lookup.then(() => { timing?.finish(); finishDensity?.(); }, error => {
      if (error instanceof Error && error.name === 'TimeoutError') {
        // A new pointer event may retry this exact target. Never retry on a timer.
        if (this._coverageFrameHoverTarget === target) target.retryAfter = performance.now() + 1000;
        this._sequencePerformance?.count('hoverFrameTimeouts');
        timing?.finish();
      } else timing?.cancel();
    });
  }

  /** Cancel nearest-frame discovery before viewer navigation; preserve the last successful selection. */
  private cancelNearestFrameSelection = () => {
    if (this.state.coverageFrameResolving) {
      this._turboClickPickAbort?.abort();
      this.setState({ coverageFrameResolving: false });
      return;
    }
    ++this._selectionRequestId;
    this._liveSequenceFrames.cancelPending(); this._liveFrameDetails.clear();
    this._selectionAbort?.abort(); this._selectionAbort = null;
    this._imageryOpeningRequest = null;
    this._places?.controller.sync();
    this._backgroundRequests?.setPaused(false);
    this._selectionRetry = null;
    this.clearGreenPulse(); this.clearConeGraphics();
    const previous = this._lastSuccessfulSelection;
    this.setState({ ...(previous || { imageId: null, sequenceId: null, selectedSequenceId: null, sequenceImages: [] }), isLoading: false, sequenceRouteLoading: false, sequenceRouteProgress: undefined }, () => {
      const image = previous?.sequenceImages.find(p => String(p.id) === String(previous.imageId));
      if (image) this.drawPulsingPoint(image.lon, image.lat, [0, 255, 0, 1], image.id);
    });
  };

  /** Retry the saved selection target using the normal selection pipeline and its current ownership checks. */
  private async retrySelectedImage() {
    const target = this._selectionRetry;
    if (!target) return;
    // Explicit retry bypasses only this capture's short-lived hint.
    this._captureAvailability?.forget(String(target.imageId));
    await this.loadSequenceById(target.sequenceId, target.imageId, target.clickPoint, !!target.nearestToClick, !!target.nearestToClick);
  }

  /**
   * Removes all sequence overlay and cone graphics from the map,
   * and clears the active pulsing point.
   */
  private clearSequenceGraphics(preserveSelection = false) {
    this.clearActiveSequenceLayer();
    const { jimuMapView } = this.state;
    if (!jimuMapView) return;

    const { view } = jimuMapView;

    const toRemove: __esri.Graphic[] = [];
    view.graphics.forEach((g) => {
      // Updated to remove blue dots (__isActiveSequencePoint) as well
      if ((g as any).__isSequenceOverlay || (g as any).__isCone || (g as any).__isActiveSequencePoint) {
        toRemove.push(g);
      }
    });
    toRemove.forEach((g) => view.graphics.remove(g));

    // Selection loading can replace route graphics without interrupting its marker.
    if (!preserveSelection) this.clearGreenPulse();
    this.clearConeGraphics();
  }

  /**
   * Removes cone graphics and point markers for the given sequence ID
   * (keeps polylines/text). Retiring an old route can preserve the current image marker/cone.
   */
  private clearActiveSequenceGraphics(sequenceId: string, preserveActiveImage = false) {
    this.clearActiveSequenceLayer();
    const { jimuMapView, availableSequences } = this.state;
    if (!jimuMapView) return;
    const { view } = jimuMapView;

    // Remove cones & blue active sequence markers
    const toRemove: __esri.Graphic[] = [];
    view.graphics.forEach((g) => {
      if ((g as any).__isCone && !preserveActiveImage) {
        toRemove.push(g);
      }
      if ((g as any).__isSequenceOverlay && g.attributes?.sequenceId === sequenceId) {
        if (g.geometry.type !== "polyline" && g.symbol?.type !== "text") {
          toRemove.push(g);
        }
      }
    });
    toRemove.forEach((g) => view.graphics.remove(g));

    if (this.clickedLocationGraphic) {
      this.state.jimuMapView?.view?.graphics?.remove(this.clickedLocationGraphic);
      this.clickedLocationGraphic = null;
    }

    // Restore original colored markers for that sequence
    const seq = availableSequences?.find((s) => s.sequenceId === sequenceId);
    if (seq) {
      const color = seq._color || this.pickSequenceColor(availableSequences.indexOf(seq));
      seq.images.forEach((img) => {
        const pointGraphic = new this.ArcGISModules.Graphic({
          geometry: {
            type: "point",
            longitude: img.lon,
            latitude: img.lat,
            spatialReference: { wkid: 4326 },
          },
          symbol: {
            type: "simple-marker",
            color: color,
            size: "10px",
            outline: { color: "white", width: 1 },
          },
          attributes: { sequenceId: seq.sequenceId },
        });
        (pointGraphic as any).__isSequenceOverlay = true;
        this._ownedMapResources.addGraphic(view, pointGraphic);
      });
    }

    if (!preserveActiveImage) {
      this.clearGreenPulse();
      this.clearConeGraphics();
    }
  }

  /**
   * Clears all sequence graphics and resets related state values.
   */
  private clearSequenceUI() {
    this.clearSequenceGraphics();
    this.setState({
      availableSequences: [],
      selectedSequenceId: null,
      clickLon: null,
      clickLat: null,
    });
  }
  /**
   * Clears the locally saved Mapillary sequence cache and resets the widget UI
   * so there is no active sequence or markers remaining.
   * Triggered by the "Clear Sequence Cache" button in the legend UI.
   * - Removes cache from localStorage
   * - Stops & removes the pulsing green active image marker
   * - Removes clicked location red marker
   * - Clears only widget-owned map graphics
   * - Resets relevant widget state
   */
  private clearSequenceCache = () => {
    this._turboClickPickAbort?.abort(); this._coverageFrameLookup?.clear();
    this._coverageFrameHoverTarget = null;
    this.setState({ coverageFrameResolving: false });
    ++this._selectionRequestId;
    this._selectionAbort?.abort(); this._selectionAbort = null;
    this._imageryOpeningRequest = null;
    this._places?.controller.sync();
    this._reverseAddressEnrichment.clear();
    this._detectionAbort?.abort(); this._detectionAbort = null;
    this._backgroundRequests?.clear(); this._backgroundRequests?.setPaused(false);
    this._sequenceDemand.clear(); this._userPaused = true;
    this._sequencePerformance?.playbackFrame(false);
    this._captureAvailability?.clear();
    this._sequenceRequests?.dispose(); this.sequenceCoordsCache = {}; this._selectionRetry = null;
    this._liveSequenceFrames.clear(); this._liveFrameDetails.clear(); this.clearActiveSequenceLayer();
    this._timeTravelAvailability?.clear(); this._cachedSequencePreview?.clear();
    void sequenceCacheStore.clear();
    try {
      localStorage.removeItem(CACHE_KEYS.SEQUENCE);
      // Loop through all localStorage keys and remove coordinate caches
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith(CACHE_KEYS.GEO_PREFIX)) {
          localStorage.removeItem(key);
        }
      });

      this.log("All Mapillary sequence caches cleared from localStorage");

      // Stop and remove green pulsing marker
      this.clearGreenPulse();
      this.clearConeGraphics();
      this._directionDiscovery?.cancel();
      this.clearDirectionHighlight();
      this.clearClickRipples();
      this.clearTurboHover();

      // Remove red clicked location marker
      if (this.clickedLocationGraphic && this.state.jimuMapView) {
        this.state.jimuMapView.view.graphics.remove(this.clickedLocationGraphic);
        this.clickedLocationGraphic = null;
      }

      // Clear only graphics created by this widget instance.
      this._ownedMapResources.clearGraphics(this.state.jimuMapView?.view);

      // Destroy the Mapillary viewer completely
      if (this.mapillaryViewer) {
        this._playbackBindings?.clear();
        try {
          this.releasePanoramaHeadingRenderer();
          this._lasso?.cancelGesture();
          this._measurement?.detachViewer();
          this.mapillaryViewer.remove();
        } catch (err) {
          console.warn("Failed to remove Mapillary viewer", err);
        }
        this.vegetationRequest?.controller.abort();this.vegetationRequest=undefined;
        this.objectDetections?.clear();
        this.pendingObjectImage=undefined;
        this.mapillaryViewer = null;
      }

      // Reset widget state so UI fully refreshes
      this.setState({
        availableSequences: [],
        selectedSequenceId: null,
        sequenceId: null,
        sequenceImages: [],
        imageId: null,
        clickLon: null,
        clickLat: null,
        address: null,
        isLoading: false,
        sequenceRouteLoading: false, sequenceRouteProgress: undefined, selectionError: undefined, selectionCanRetry: false,
      });
    } catch (err) {
      console.warn("Failed to clear sequence cache", err);
    }
  };

  // Local caching of last sequence
  // Stores minimal sequence info (IDs + coords) in localStorage
  // to reload previous sequence instantly on widget startup.
  /** Persist a bounded sequence snapshot for later restoration; storage failure leaves the live session usable. */
  private saveSequenceCache(sequenceId: string, sequenceImages: { id: string; lat: number; lon: number }[]) {
    if (this._sequenceStorageDisabled) return;
    try {
      const active = Math.max(0, sequenceImages.findIndex(image => String(image.id) === String(this.state.imageId)));
      const start = Math.max(0, Math.min(active - 32, sequenceImages.length - 128));
      const preview = sequenceImages.slice(start, start + 128);
      const payload = JSON.stringify({ sequenceId, sequenceImages: preview.map(({ id, lat, lon }) => ({ id, lat, lon })) });
      // localStorage uses UTF-16. Keep this optional startup hint below 256 KiB.
      if (payload.length * 2 > 256 * 1024) { localStorage.removeItem(CACHE_KEYS.SEQUENCE); return; }
      localStorage.setItem(CACHE_KEYS.SEQUENCE, payload);
    } catch {
      this._sequenceStorageDisabled = true;
      // RAM/network loading remains available; never clear another widget's storage.
      try { localStorage.removeItem(CACHE_KEYS.SEQUENCE); } catch { /* Storage may be blocked. */ }
    }
  }

  // Restores minimal sequence info (IDs + coords) in localStorage
  /** Restore cached coordinate hints without activating a sequence; actual image selection remains user-driven. */
  private restoreSequenceCache() {
    try {
      const cache = localStorage.getItem(CACHE_KEYS.SEQUENCE);
      if (cache) {
        const parsed = JSON.parse(cache);
        if (parsed.sequenceId && Array.isArray(parsed.sequenceImages)) {
          // Only restore sequence images so blue dots appear
          this.setState({
            sequenceId: null, // keep it hidden until user clicks
            sequenceImages: parsed.sequenceImages,
          });
          this.log("Sequence images restored from localStorage");
        }
      } else {
        this.setState({
          sequenceId: null,
          sequenceImages: [],
        });
      }
    } catch (err) {
      console.warn("Failed to restore cache", err);
      this.setState({
        sequenceId: null,
        sequenceImages: [],
      });
    }
  }
  // #endregion SEQUENCE MANAGEMENT

  /**
   * Cancel feature work and release viewer/map presentation for minimize, close or teardown.
   * @param resetState Reset selection and coverage controls after cleanup.
   * @param fullRemove Also retire view handlers, owned layers and full-removal resources; false preserves the reusable view setup.
   * Shared-view cleanup targets registered widget resources rather than unrelated map content.
   */
  private cleanupWidgetEnvironment(resetState: boolean = false, fullRemove: boolean = true) {
    this.tomography?.reset();
    cleanupWidgetEnvironment(resetState, fullRemove, this.widgetTeardownHost());
    if (fullRemove) {
      this._explorerLayerControls?.clear();
      this._explorerLayerControls = null;
    }
  }

  /** Bind concrete resource operations and live slots; ordered cleanup policy stays in the lifecycle feature. */
  private widgetTeardownHost(): WidgetTeardownHost<__esri.MapView | __esri.SceneView, Viewer> {
    const widget = this;
    return {
      get backgroundRequests() { return widget._backgroundRequests; },
      get cachedSequencePreview() { return widget._cachedSequencePreview; },
      get cameraCone() { return widget._cameraCone; },
      get coverageSelectionTargets() { return widget._coverageSelectionTargets; },
      get currentImagePresentation() { return widget._currentImagePresentation; },
      get directionBindings() { return widget._directionBindings; },
      get hoverPreviewStatus() { return widget._hoverPreviewStatus; },
      get hoverTimingAbort() { return widget._hoverTimingAbort; },
      get imageryOpeningRequest() { return widget._imageryOpeningRequest; }, set imageryOpeningRequest(value) { widget._imageryOpeningRequest = value; },
      get lasso() { return widget._lasso; },
      get liveFrameDetails() { return widget._liveFrameDetails; },
      get liveSequenceFrames() { return widget._liveSequenceFrames; },
      get mapFeatureExportAbort() { return widget._mapFeatureExportAbort; },
      get mapSpriteLoading() { return widget._mapSpriteLoading; },
      get measurement() { return widget._measurement; },
      get nativeCurrentImageMarker() { return widget._nativeCurrentImageMarker; },
      get nativeSequenceSelection() { return widget._nativeSequenceSelection; },
      get nearbyDiscovery() { return widget._nearbyDiscovery; },
      get pendingCoverageHover() { return widget._pendingCoverageHover; },
      get places() { return widget._places; },
      get playbackBindings() { return widget._playbackBindings; },
      get pointCloudAcquisition() { return widget._pointCloudAcquisition; },
      get pointCloudCache() { return widget._pointCloudCache; },
      get reverseAddressEnrichment() { return widget._reverseAddressEnrichment; },
      get rings() { return widget._rings; },
      get screenDirectionCone() { return widget._screenDirectionCone; },
      get sequenceDemand() { return widget._sequenceDemand; },
      get sequencePerformance() { return widget._sequencePerformance; },
      get sequenceTileIndex() { return widget._sequenceTileIndex; },
      get sequenceVisibilityChange() { return widget._sequenceVisibilityChange; },
      get sharedTileRequests() { return widget._sharedTileRequests; },
      get sight() { return widget._sight; },
      get stopRoutePreview() { return widget._stopRoutePreview; },
      get timeTravelAvailability() { return widget._timeTravelAvailability; },
      get turboViewBindings() { return widget._turboViewBindings; },
      get viewZoomBindings() { return widget._viewZoomBindings; },
      get zoomWarningTimer() { return widget._zoomWarningTimer; },
      cancelCaptureRouteGeneration: (...args) => this.cancelCaptureRouteGeneration(...args),
      cancelCoverageAnalysis: (...args) => this.cancelCoverageAnalysis(...args),
      cleanupEnvironment: (...args) => this.cleanupWidgetEnvironment(...args),
      clearActiveSequenceLayer: (...args) => this.clearActiveSequenceLayer(...args),
      clearClickRipples: (...args) => this.clearClickRipples(...args),
      clearDetectionOverlays: (...args) => this.clearDetectionOverlays(...args),
      clearDirectionHighlight: (...args) => this.clearDirectionHighlight(...args),
      clearElevationProfile: (...args) => this.clearElevationProfile(...args),
      clearFieldNotesGroup: (...args) => this.clearFieldNotesGroup(...args),
      clearGreenPulse: (...args) => this.clearGreenPulse(...args),
      clearMapLegendLayer: (...args) => this.clearMapLegendLayer(...args),
      clearPointCloud: (...args) => this.clearPointCloud(...args),
      clearSelectedMapFeature: (...args) => this.clearSelectedMapFeature?.(...args),
      clearSequenceDiagnostics: (...args) => this.clearSequenceDiagnostics(...args),
      clearSolarGraphics: (...args) => this.clearSolarGraphics(...args),
      clearTurboHover: (...args) => this.clearTurboHover(...args),
      clearViewshed: (...args) => this.clearViewshed(...args),
      disableTurboCoverageLayer: (...args) => this.disableTurboCoverageLayer(...args),
      finishTurboLoading: (...args) => this.finishTurboLoading(...args),
      get handleFullscreenChange() { return widget.handleFullscreenChange; },
      get handleNudgeKeyDown() { return widget.handleNudgeKeyDown; },
      get handleNudgeKeyUp() { return widget.handleNudgeKeyUp; },
      get handleWindowResize() { return widget.handleWindowResize; },
      highlightNearbyPin: (...args) => this.highlightNearbyPin(...args),
      get mapClickHandle() { return widget.mapClickHandle; }, set mapClickHandle(value) { widget.mapClickHandle = value; },
      get viewer() { return widget.mapillaryViewer; }, set viewer(value) { widget.mapillaryViewer = value; },
      get objectsStationaryHandle() { return widget.objectsStationaryHandle; }, set objectsStationaryHandle(value) { widget.objectsStationaryHandle = value; },
      get objectsZoomHandle() { return widget.objectsZoomHandle; }, set objectsZoomHandle(value) { widget.objectsZoomHandle = value; },
      get pointerMoveHandle() { return widget.pointerMoveHandle; }, set pointerMoveHandle(value) { widget.pointerMoveHandle = value; },
      get resizeObserver() { return widget.resizeObserver; }, set resizeObserver(value) { widget.resizeObserver = value; },
      stopCoverageRendering: (...args) => this.stopCoverageRendering(...args),
      stopSafePlayback: (...args) => this.stopSafePlayback(...args),
      get tooltipDiv() { return widget.tooltipDiv; }, set tooltipDiv(value) {
        widget.tooltipDiv = value;
        const config = widget.props.config;
        if (value) {
          const theme = appearance.resolveWidgetTheme(config?.widgetTheme, appearance.canSelectVisitorTheme(config?.allowUserThemeChoice), widget.state.widgetTheme);
          appearance.applyWidgetThemeVariables(value, theme);
        }
      },
      get trafficSignsStationaryHandle() { return widget.trafficSignsStationaryHandle; }, set trafficSignsStationaryHandle(value) { widget.trafficSignsStationaryHandle = value; },
      get trafficSignsZoomHandle() { return widget.trafficSignsZoomHandle; }, set trafficSignsZoomHandle(value) { widget.trafficSignsZoomHandle = value; },
      resetSharedStartup: () => { this._sharedStartupImageId = null; this._sharedStartupBearing = null; this._isFlyInActive = false; },
      retirePlaces: () => { this._placesExploreAbort?.abort(); this._places?.dispose(); this._places = null; this._placesView = null; },
      cancelImageryReadiness: () => {
        this._currentImageBearing?.invalidate();
        this._hoverTimingAbort?.abort();
        this._hoverSequenceTiming?.cancel();
        this._imageSequenceTiming?.mark?.('teardown');
        this._imageSequenceTiming?.cancel();
        this._imageSequenceTiming = undefined;
        this._hoverTimingTarget = null;
      },
      cancelCoveragePicks: () => {
        this._turboClickPickAbort?.abort();
        this._coverageFrameLookup?.clear();
        this._coverageFrameHoverTarget = null;
        this.setState({ coverageFrameResolving: false });
      },
      retireViewRequests: () => { this._activeViewTransfer.invalidate(); this._isFlyInActive = false; this._sequenceRequests?.dispose(); this.clearSharedNotesView(); this.clearFieldNotesGroup(); },
      clearRoutingLogin: () => { if (this._routingLoginExpiry) clearTimeout(this._routingLoginExpiry); this._routingLoginExpiry = null; this._routingLoginView = null; },
      invalidateSelection: () => { this._selectionRequestId++; this._selectionAbort?.abort(); this._selectionAbort = null; this._lastSuccessfulSelection = null; this._selectionRetry = null; },
      closeOwnedObjectPopup: () => { if (this._objectPopupView?.popup?.content === this._objectPopupContent) this._objectPopupView.closePopup(); this._objectPopupContent = null; this._objectPopupView = null; },
      cancelDetectionWork: () => {
        this._alternateNavigationAbort?.abort();
        this._objectDetailsAbort?.abort();
        ++this._objectDetailsRequest;
        ++this._alternateNavigationRequest;
        this._objectDetailsCache.clear();
        this._mapFeatureClickAbort?.abort();
        this._mapFeatureRequests?.clear();
        this._mapFeatureTiles.clear();
        this.iconTiles?.clear();
        this.objectForms?.scheduleLabels?.();
        this._mapFeatureIndexes.clear();
        this._selectedMapFeature = null;
      },
      cancelConeRedraw: () => { if (this._coneRedrawRaf != null) { cancelAnimationFrame(this._coneRedrawRaf); this._coneRedrawRaf = null; } },
      retireMapPicking: () => {
        ++this._mapClickRevision;
        this._turboMapLeaveCleanup?.();
        this._turboMapLeaveCleanup = null;
      },
      cancelDetectionFetches: () => { this._cancelObjectsFetch = true; this._cancelTrafficSignsFetch = true; },
      dropLayerBindings: () => {
        this.mapillaryVTLayer = null;
        this._detectionLayers.reset('signs');
        this.mapillaryTrafficSignsFeatureLayer = null;
        this._detectionLayers.reset('objects');
        this.mapillaryObjectsFeatureLayer = null;
        this.turboCoverageLayer = null;
        this.turboCoverageLayerView = null;
      },
      retirePlacesTiles: () => { ++this._placesTilesStartRevision; this._placesConfiguredRequest = null; this._placesConfiguredUrl = null; this._placesVectorLayer?.stop(); this._placesVectorLayer = null; },
      retirePlaceNotes: () => {
        this._placeNoteDisposed = true;
        this._placeNoteReview?.cancel();
        const pendingPlaceCrop = this.state.pendingFieldNote?.placeId && this.state.pendingFieldNote.attachmentId;
        if (pendingPlaceCrop) void deleteDetectionCrop(pendingPlaceCrop).catch(() => { });
        if (this._placeWorkspaceCrop) { void deleteDetectionCrop(this._placeWorkspaceCrop).catch(() => { });
        this._placeWorkspaceCrop = null;
        }
      },
      retireHoverBindings: () => {
        this._coverageHoverResume?.dispose();
        this._coverageHoverResume = null;
        this._coverageHoverHandler = null;
        this._presentationHandle?.remove();
        this._presentationHandle = null;
        this._placesImageryCache?.clear();
        this._placesImageryCache = null;
      },
      disposeUnmountPlaces: () => { this._placesExploreAbort?.abort(); this._places?.dispose(); this._places = null; },
      clearNearbyHintTimer: () => { if (this._nearbyFramesHintTimer !== null) clearTimeout(this._nearbyFramesHintTimer); this._nearbyFramesHintTimer = null; },
      disposeTerrain: () => { this._sceneTerrain?.dispose(); this._sceneTerrain = null; },
      retireOrganizationLookup: () => {
        this._organizationNameDisposed = true;
        ++this._organizationNameRevision;
        if (this._organizationNameTimer !== null) clearTimeout(this._organizationNameTimer);
        this._organizationNameTimer = null;
        this._organizationNames?.dispose();
        this._organizationNames = null;
      },
      disposeAlignmentDiagnostic: () => { this._coverageAlignmentDiagnostic?.dispose(); this._coverageAlignmentDiagnostic = null; },
      markSharedNotesDisposed: () => { this._sharedNotesDisposed = true; },
      get view() { return widget.state.jimuMapView?.view; },
      container: () => this.viewerContainer.current,
      clearOwnedGraphics: view => this._ownedMapResources.clearGraphics(view),
      removeOwnedLayers: view => this._ownedMapResources.removeLayers(view.map),
      clearHoverCard: () => {
        this._sequenceDiagnostics?.reportPick?.('thumbnailsCleared');
        clearImageryHoverCardCache(this.tooltipDiv, this._presentation);
      },
      resetSelection: patch => this.setState(patch),
      resetDetectionState: () => this.setState({ trafficSignsActive: false, objectsActive: false, tilesActive: false }),
      setTurboInactive: () => this.setState({ turboModeActive: false }),
    };
  }

  /**
   * Restores map graphics (clicked location, sequence lines, cone, etc.)
   * when the map view switches between 2D and 3D, as graphics are tied to the view instance.
   */
  private restoreMapGraphics = () => {
    const { jimuMapView, clickLon, clickLat, availableSequences, selectedSequenceId, sequenceImages, imageId, turboModeActive, routeStartPoint, routeEndPoint } = this.state;
    if (!jimuMapView || !this.ArcGISModules) return;

    const view = jimuMapView.view;

    // 1. Restore Clicked Location (Black/Red Dot)
    if (clickLon != null && clickLat != null) {
      this.drawPoint(clickLon, clickLat);
    }

    // Legacy nearby-sequence revolver overlays are deprecated.

    // 3. Restore the route independently, with the same bounded marker window.
    if (selectedSequenceId && sequenceImages.length) {
      this._liveSequenceFrames.begin(selectedSequenceId, sequenceImages);
      const requestId = this._selectionRequestId;
      this._selectionAbort?.abort(); const controller = new AbortController(); this._selectionAbort = controller;
      const complete = this.sequenceCoordsCache[selectedSequenceId];
      if (complete) { this._liveSequenceFrames.finish(selectedSequenceId, complete); void this.renderLiveSequenceLine(complete, selectedSequenceId, requestId, controller, view); }
      else { this.setState({ sequenceRouteLoading: false, sequenceRouteProgress: undefined }); void this.prepareDemandSequence(selectedSequenceId, requestId, controller, view); }
    }

    // 4. Restore Active Image (Green Pulse) and Camera Cone
    if (imageId && sequenceImages && sequenceImages.length > 0) {
      const activeImg = sequenceImages.find((s) => s.id === imageId);
      if (activeImg) {
        // Clear old references to prevent memory leaks from old intervals
        this.clearGreenPulse();
        this.clearConeGraphics();

        this.currentGreenGraphic = this.drawPulsingPoint(activeImg.lon, activeImg.lat, [0, 255, 0, 1], activeImg.id);

        const length = this.coneLengths[this.zoomStepIndex];
        const spread = this.coneSpreads[this.zoomStepIndex];

        this.drawCone(activeImg.lon, activeImg.lat, this._lastBearing || 0, length, spread);
      }
    }

    if (this.state.isSolarMode) {
      this.updateSolarGraphics();
    }

    /*
     * RESTORE CAPTURE ROUTE INPUT POINTS
     * Coverage analysis/result itself is intentionally NOT restored.
     * Only the user's A/B selections survive the map-mode switch.
     */
    if (routeStartPoint) {
      this.drawRoutePointMarker("start", routeStartPoint[0], routeStartPoint[1]);
    }

    if (routeEndPoint) {
      this.drawRoutePointMarker("end", routeEndPoint[0], routeEndPoint[1]);
    }

    this.drawFieldNoteGraphics();
  };

  // #region MINIMAP
  // Creates, updates and destroys the fullscreen minimap view.

  /**
   * Construct the fullscreen ArcGIS minimap from the current view and native layers.
   * After asynchronous initialization, verify the container/view still owns the minimap before retaining it.
   */
  private async createMinimap() {
    if (!this.state.isFullscreen || !this.minimapContainer.current || !this.state.jimuMapView || !this.ArcGISModules) return;

    this.destroyMinimap();
    const revision = this._minimapRevision;
    const container = this.minimapContainer.current;
    const owner = this.state.jimuMapView;
    this._minimapMount = { container, owner };
    const current = () => revision === this._minimapRevision && this.state.isFullscreen &&
      this.minimapContainer.current === container && this.state.jimuMapView === owner;

    try {
      // 1. Load 'esri/Basemap' in addition to others
      const [MapView, Map, GraphicsLayer, Basemap] = await loadArcGISJSAPIModules(["esri/views/MapView", "esri/Map", "esri/layers/GraphicsLayer", "esri/Basemap"]);
      if (!current()) return;

      const { VectorTileLayer } = this.ArcGISModules;

      this.minimapGraphicsLayer = new GraphicsLayer({
        id: LAYER_IDS.MINIMAP_TRACKING, title: "Mapillary Minimap",
      });

      const basemapConfig = resolveMinimapBasemap(
        () => this.state.jimuMapView.view.map.basemap,
        json => Basemap.fromJSON(json),
        (...args) => console.warn(...args),
      );

      // Create minimap map instance
      const minimap = new Map({
        basemap: basemapConfig,
        layers: [this.minimapGraphicsLayer],
      });

      this.minimapView = new MapView(buildMinimapViewOptions({
        state: () => this.state,
        container: () => this.minimapContainer.current,
        map: minimap, zoomOffset: ZOOM.MINIMAP_OFFSET,
      }));

      const view = this.minimapView;
      await view.when();
      if (!current() || this.minimapView !== view || view.destroyed) return;
      this._minimapReady = true;

      const layersToAdd = buildMinimapLayers<__esri.Layer>({
        coverageCopies: this.minimapCoverageCopies,
        selection: this.state.turboModeActive ? {
          id: this.state.sequenceId ?? null,
          bind: select => { this.selectMinimapSequence = select; },
        } : undefined,
        mainLayers: this.state.jimuMapView.view.map.layers,
        coverage: () => this.mapillaryVTLayer,
        trafficSigns: () => this.mapillaryTrafficSignsLayer,
        objects: () => this.mapillaryObjectsLayer,
        accessToken: () => this.accessToken,
        VectorTileLayer,
        warn: (...args) => console.warn(...args),
      });

      minimap.addMany(layersToAdd);

      // Re-add graphics layer on top so cone, green dot and hover markers
      // always render above turbo coverage points and VT layers
      minimap.remove(this.minimapGraphicsLayer);
      minimap.add(this.minimapGraphicsLayer);

      this.updateMinimapTracking();
      if (this.state.showMinimap !== false) this._directionHighlight?.syncMinimap();
      // Restore the selected orientation after a manual rotate or pinch.
      this.minimapOrientationHandle = view.watch?.("interacting", interacting => {
        if (!interacting && current() && this.minimapView === view) this.syncMinimapOrientation();
      }) ?? null;
      this.minimapWatchHandle = view.watch?.("resolution", () => {
        if (this.minimapView !== view || !this._minimapReady || this.state.showMinimap === false) return;
        this.updateMinimapTracking();
        this._directionHighlight?.syncMinimap();
      }) ?? null;
      if (this.state.sequenceId && this._selectionAbort && !this._liveSequenceFrames.complete)
        void this.showCachedSequencePreview(this.state.sequenceId, this._selectionRequestId, this._selectionAbort.signal);

      // The view owns this listener. Programmatic goTo and wheel zoom do not emit drag.
      view.on("drag", event => {
        if (event.action !== "start" || event.button > 0 || !current() || this.minimapView !== view) return;
        if (((event.native as unknown as TouchEvent)?.touches?.length ?? 0) > 1 || this.state.minimapPaused) return;
        this.setState({ minimapPaused: true });
      });
      this.minimapView.on("click", createMinimapClickHandler({
        state: () => this.state,
        accessToken: () => this.accessToken,
        discover: (lon, lat, token) => this.getSequencesInBBox(lon, lat, token),
        loadSequence: (...args) => this.loadSequenceById(...args),
        showNoImage: () => this.showNoImageMessage(),
        update: patch => this.setState(patch),
        error: (...args) => console.error(...args),
      }));

      this.setState({ minimapView: this.minimapView });
    } catch (err) {
      if (!current()) return;
      console.error("Error creating minimap:", err);
      this.destroyMinimap();
      // Do not loop on persistent SDK errors. A manual hide/show allows another attempt.
      this._minimapMount = { container, owner, failed: true };
    }
  }


  /** Release the minimap view, its tracking handles and references before fullscreen exit or recreation. */
  private destroyMinimap(publishState = true) {
    this._minimapMount = undefined;
    ++this._minimapRevision;
    this._minimapReady = false;
    if (this.minimapRotationTimer != null) clearTimeout(this.minimapRotationTimer);
    this.minimapRotationTimer = null;
    this.minimapOrientationHandle?.remove();
    this.minimapOrientationHandle = null;
    this.selectMinimapSequence = undefined;
    this.minimapCoverageCopies = [];
    this._directionHighlight?.detachMinimap();
    this._minimapTrackingOwner = null; this._minimapFrameDot = null; this._minimapFrameCone = null;
    this._minimapSequenceLine = null; this._minimapSequenceGeometry = null; this._minimapFrameId = null;
    this.log("Destroying minimap...");

    // Remove watch handle first
    if (this.minimapWatchHandle) {
      try {
        this.minimapWatchHandle.remove();
      } catch (err) { }
      this.minimapWatchHandle = null;
    }

    // Clear graphics layer contents but don't destroy yet,
    // destroying before the view is gone causes ArcGIS to access
    // deallocated animation state and throw "Cannot read properties of undefined (reading 'animation')"
    if (this.minimapGraphicsLayer) {
      try {
        this.minimapGraphicsLayer.removeAll();
      } catch (err) { }
    }

    // Destroy the view first (nulls this.minimapView immediately so updateMinimapTracking
    // won't fire goTo on a half-destroyed view during async Mapillary image events)
    if (this.minimapView) {
      const viewToDestroy = this.minimapView;
      this.minimapView = null; // null BEFORE destroy so any in-flight callbacks bail out

      try {
        (viewToDestroy as any).container = null;
      } catch (err) { }

      try {
        viewToDestroy.destroy();
      } catch (err) {
        console.warn("Error destroying minimap view:", err);
      }
    }

    // Now safe to destroy graphics layer
    if (this.minimapGraphicsLayer) {
      try {
        this.minimapGraphicsLayer.destroy();
      } catch (err) { }
      this.minimapGraphicsLayer = null;
    }

    // Clear the container HTML
    if (this.minimapContainer.current) {
      this.minimapContainer.current.innerHTML = "";
    }

    if (publishState) this.setState({ minimapView: null, minimapPaused: false, minimapHeadingUp: false, minimapCoverageHidden: false });
    this.log("Minimap destroyed");
  }


  /** Synchronize the minimap marker, route and camera with the current image while reusing existing graphics where possible. */
  private updateMinimapTracking(forceCenter = false) {
    if (this.state.showMinimap === false) return;
    const layer = this.minimapGraphicsLayer, view = this.minimapView;
    if (!this._minimapReady || !layer || !view || !view.ready || view.destroyed || !this.ArcGISModules || !this.state.imageId) return;
    const image = this._liveSequenceFrames.current || this._liveSequenceFrames.find(this.state.imageId) || this.state.sequenceImages.find(p => String(p.id) === String(this.state.imageId));
    if (!image) return;
    if (this.state.minimapHeadingUp && this.minimapRotationTimer == null) {
      // Coalesce rapid viewer bearing events, reading the latest heading at flush.
      this.minimapRotationTimer = setTimeout(() => {
        this.minimapRotationTimer = null;
        if (this.minimapView === view) this.syncMinimapOrientation();
      }, 50);
    }
    if (this._minimapTrackingOwner !== layer) {
      this._minimapTrackingOwner = layer; this._minimapFrameDot = null; this._minimapFrameCone = null;
      this._minimapSequenceLine = null; this._minimapSequenceGeometry = null; this._minimapFrameId = null;
    }
    const { Graphic } = this.ArcGISModules;
    const point = { type: 'point', longitude: image.lon, latitude: image.lat, spatialReference: { wkid: 4326 } };
    // Convert Web Mercator map units per pixel to local metres for a stable fan.
    const radius = view.resolution > 0 ? 32 * view.resolution * Math.cos(image.lat * Math.PI / 180) : 30;
    const cone = createConeGeometry(image.lon, image.lat, this._lastBearing || 0, radius, 60);
    if (!this._minimapFrameCone) {
      this._minimapFrameCone = new Graphic({ geometry: cone, symbol: { type: 'simple-fill', color: [255, 179, 0, .55], outline: { color: [255, 165, 0, 1], width: 1 } } });
      layer.add(this._minimapFrameCone!);
    } else this._minimapFrameCone.geometry = cone;
    if (!this._minimapFrameDot) {
      this._minimapFrameDot = new Graphic({ geometry: point, symbol: { type: 'simple-marker', color: '#00ff00', size: 10, outline: { color: 'white', width: 2 } } });
      layer.add(this._minimapFrameDot!);
    } else if (this._minimapFrameId !== String(image.id)) this._minimapFrameDot.geometry = point as any;
    const route = this._liveSequenceLine?.sequenceId === this.state.sequenceId ? this._liveSequenceLine.geometry : null;
    if (route !== this._minimapSequenceGeometry) {
      this._minimapSequenceGeometry = route;
      if (!route) {
        if (this._minimapSequenceLine) layer.remove(this._minimapSequenceLine);
        this._minimapSequenceLine = null;
      } else if (this._minimapSequenceLine) {
        this._minimapSequenceLine.geometry = route;
      } else {
        this._minimapSequenceLine = new Graphic({ geometry: route, symbol: { type: 'simple-line', color: [0, 0, 255, .8], width: 2 } });
        layer.add(this._minimapSequenceLine!); layer.graphics.reorder(this._minimapSequenceLine!, 0);
      }
    }
    if (forceCenter || this._minimapFrameId !== String(image.id)) {
      this._minimapFrameId = String(image.id);
      // Continue moving the graphics while the user explores independently.
      if (this.state.minimapPaused) return;
      const zoom = Number.isFinite(view.zoom) && view.zoom >= 0 ? Math.min(20, view.zoom) : 18;
      void view.goTo({ center: [image.lon, image.lat], zoom }, { animate: false }).catch(error => {
        if (!(view as any).destroyed && this.minimapView === view && (error as any)?.name !== 'AbortError') console.warn('[Mapillary minimap] Tracking unavailable:', error);
      });
    }
  }

  private syncMinimapOrientation = () => {
    const view = this.minimapView;
    if (this.state.showMinimap === false || !this._minimapReady || !view?.ready || view.destroyed || view.interacting) return;
    const bearing = this.state.minimapHeadingUp ? this._lastBearing : 0;
    if (!Number.isFinite(bearing)) return;
    // ArcGIS rotates the map clockwise. Counter-rotate to place the viewing direction at the top.
    const rotation = ((-bearing % 360) + 360) % 360;
    const delta = Math.abs(((rotation - view.rotation + 540) % 360) - 180);
    if (!Number.isFinite(delta) || delta > (this.state.minimapHeadingUp ? 0.1 : 0)) view.rotation = rotation;
  };

  private toggleMinimapCoverage = () => {
    const view = this.minimapView;
    if (!view || view.destroyed || !this._minimapReady) return;
    this.setState(prev => ({ minimapCoverageHidden: !prev.minimapCoverageHidden }), () => {
      if (view !== this.minimapView || view.destroyed) return;
      for (const layer of this.minimapCoverageCopies) {
        if (!layer.destroyed) layer.visible = !this.state.minimapCoverageHidden;
      }
    });
  };

  private toggleMinimapOrientation = () => {
    this.setState(prev => ({ minimapHeadingUp: !prev.minimapHeadingUp }), this.syncMinimapOrientation);
  };

  private toggleMinimapFollow = () => {
    const view = this.minimapView;
    if (!view || view.destroyed || !this._minimapReady) return;
    this.setState(prev => ({ minimapPaused: !prev.minimapPaused }), () => {
      if (this.minimapView === view && !this.state.minimapPaused) this.updateMinimapTracking(true);
    });
  };

  private zoomMinimap = (step: number) => {
    const view = this.minimapView;
    if (!view || view.destroyed || !this._minimapReady || !Number.isFinite(view.zoom)) return;
    view.zoom = Math.max(0, Math.min(20, Math.round(view.zoom) + step));
  };
  // #endregion MINIMAP

  // #region FULLSCREEN & RESIZE
  private _fullscreenTransition?: symbol;
  private toggleFullscreen = () => {
    const token = Symbol();
    this._fullscreenTransition = token;
    this._minimapRequested = false;
    const widget = this;
    return transitionFullscreen({
      isCurrent: () => widget._fullscreenTransition === token,
      get fullscreen() { return widget.state.isFullscreen; },
      get imageId() { return widget.state.imageId; },
      imageLocation: imageId => {
        const image = this.state.sequenceImages.find(frame => frame.id === imageId);
        return image && { lon: image.lon, lat: image.lat };
      },
      get container() { return widget.viewerContainer.current; },
      get minimapOpen() { return !!widget.minimapView || !!widget._minimapMount; },
      get mapView() { return widget.state.jimuMapView?.view; },
      get bearing() { return widget._lastBearing; },
      set bearing(value) { widget._lastBearing = value; },
      get viewer() { return widget.mapillaryViewer; },
      set viewer(value) { widget.mapillaryViewer = value; },
      prepareEntry: () => {
        this._pointCloudAcquisition.cancel('fullscreen');
        this.setState({ pointCloudLoading: false, minimapExpanded: false });
      },
      clearMapFeedback: () => {
        this.clearGreenPulse();
        this.clearConeGraphics();
      },
      destroyMinimap: () => this.destroyMinimap(),
      detachViewerTools: () => {
        this._playbackBindings?.clear();
        this._lasso?.cancelGesture();
        this._measurement?.detachViewer();
      },
      commitLayout: (isFullscreen, restore) => {
        // Nearby and object results share a tray. Close only the Nearby tab.
        if (isFullscreen && this.state.nearbyStripOpen && this.state.imageTrayTab !== 'object') {
          this.highlightNearbyPin(null);
          this.setState({ isFullscreen, nearbyStripOpen: false }, restore);
        } else this.setState({ isFullscreen }, restore);
      },
      createViewer: (container, imageId) => {
        this._isInitialImageLoad = true;
        this._viewerImageTiling = this.props.config.imageTiling !== false;
        this.mapillaryViewer = new Viewer({
          imageTiling: this._viewerImageTiling,
          container,
          accessToken: this.accessToken,
          imageId,
          renderMode: this.props.config.renderMode ?? 1,
          transitionMode: this.props.config.transitionMode ?? 0,
          component: { zoom: true, direction: true, cover: false, marker: true },
        });
      },
      bindViewer: () => this.bindMapillaryEvents(),
      restoreMapFeedback: ({ lon, lat }, bearing) => {
        this.currentGreenGraphic = this.drawPulsingPoint(lon, lat, [0, 255, 0, 1]);
        this.drawCone(lon, lat, bearing, this.coneLengths[this.zoomStepIndex], this.coneSpreads[this.zoomStepIndex]);
      },
      restoreViewerTools: (imageId, center) => {
        const viewer = this.mapillaryViewer;
        if (viewer && center) {
          // The normal image handler applies the configured angle first. Restore
          // the saved center after that handler, once the same image is ready.
          const restoreCenter = (event: ViewerImageEvent) => {
            viewer.off("image", restoreCenter);
            if (this.mapillaryViewer === viewer && String(event.image.id) === imageId) {
              viewer.setCenter(center);
            }
          };
          viewer.on("image", restoreCenter);
        } else {
          this.applyCustomCameraAngle();
        }
        if (this.state.pointCloudVisible && this._pointCloudAcquisition.result) {
          this.addViewerPointCloudRenderer({ ...this._pointCloudAcquisition.result, points: this._filteredPointCloudPoints }, imageId);
        }
        if (this.state.isMeasureMode) this.updateViewerMeasurementRenderer();
        if (this.state.isSolarMode) {
          this._solarViewer?.resetRegistration();
          this.updateSolarGraphics();
        }
      },
      createMinimap: () => {
        this._minimapRequested = true;
        this.syncMinimapMount();
      },
      centerMap: (view, location) => view.goTo(
        { center: [location.lon, location.lat], zoom: view.zoom },
        { animate: true, duration: 1000 },
      ),
      reportMapCentered: location => this.log("Centered map on active frame:", location),
      finishExit: () => {
        const next = this._detectionNoteAfterFullscreen;
        this._detectionNoteAfterFullscreen = null;
        next?.();
      },
    });
  };

  private handleFullscreenChange = () => resizeForBrowserFullscreen(this.mapillaryViewer);

  private handleWindowResize = () => resizeForWindow(this.mapillaryViewer, () => this.applyCustomCameraAngle());
  // #endregion FULLSCREEN & RESIZE

  // #region AI DETECTIONS
  // Loads, renders and manages Mapillary detection tags in the viewer.
  /**
   * Fetches AI detection data for a specific image and renders them as interactive tags.
   * 1. Calls Mapillary Graph API for detection features (value and geometry).
   * 2. Decodes the MVT geometry for each object.
   * 3. Creates 'PolygonGeometry' and 'OutlineTag' instances.
   * 4. Applies custom styling (Mapillary Green theme) and human-friendly labels.
   * @param imageId The ID of the image for which to load detections.
   */
  private async loadDetections(imageId: string) {
    if (!this.mapillaryViewer || !this.state.detectionsActive || !(this.state.trafficSignsActive || this.state.objectsActive)) return;
    this._detectionAbort?.abort();
    const controller = new AbortController(); this._detectionAbort = controller;
    const request = ++this._detectionLoadRequest;
    const viewer = this.mapillaryViewer;

    try {
      const url = `${GRAPH_API.BASE}/${imageId}/detections?fields=id,value,geometry&access_token=${this.accessToken}`;
      const cached = this._detectionImageData?.imageId === String(imageId) && this._detectionImageData.viewer === viewer ? this._detectionImageData.data : null;
      if (!cached) this.setState({ detectionSummary: { total: 0, shown: 0, counts: {}, loading: true } });
      const data = cached || await this.runSequenceBackground(async signal => {
        const resp = await graphRequest('detections', url, { signal });
        if (!resp.ok) throw new Error(`Detection request failed (${resp.status})`);
        return resp.json();
      }, controller.signal);
      if (controller.signal.aborted || request !== this._detectionLoadRequest || this.mapillaryViewer !== viewer || !this.state.detectionsActive) return;
      const activeImage = await viewer.getImage();
      if (controller.signal.aborted || request !== this._detectionLoadRequest || String(activeImage.id) !== String(imageId)) return;

      this._detectionImageData = { imageId: String(imageId), data, viewer };
      this.rememberObjectDetections?.(imageId,viewer,Array.isArray(data.data)?data.data:[],activeImage,!!data.paging?.next);
      const options = this.state.detectionExplorer;
      const counts: DetectionSummary['counts'] = {};
      const detections = (Array.isArray(data.data) ? data.data : []).filter((det: any) => typeof det.value === 'string' && !!det.geometry);
      detections.forEach((det: any) => { const group = detectionGroup(det.value, this._detectionSignCodes); counts[group] = (counts[group] || 0) + 1; });
      const tagComponent = this.mapillaryViewer.getComponent("tag");
      if (!tagComponent || !data.data) return;

      // PREVENT MEMORY LEAKS: Clean up previous hover listeners and flash intervals
      if ((tagComponent as any)._detectionHoverCleanup) {
        (tagComponent as any)._detectionHoverCleanup();
        delete (tagComponent as any)._detectionHoverCleanup;
      }

      this._panoramaDetectionLabels?.dispose(); this._panoramaDetectionLabels = null;
      tagComponent.removeAll();

      const tags: OutlineTag[] = [];

      this.detectionTagMap.clear();
      detections.forEach((det: any) => {
        if (!det.geometry) return;

        const labelFull = det.value
          .split("--")
          .map((part: string) => part.charAt(0).toUpperCase() + part.slice(1).replace(/-/g, " "))
          .join(" ");

        const group = detectionGroup(det.value, this._detectionSignCodes);
        const isTarget = String(det.id) === String(this.state.targetDetectionId);
        if (!isTarget && !showDetection(det.value, group, options, {
          signs: !!this.state.trafficSignsActive, objects: !!this.state.objectsActive,
          signCode: this._mapFeatureFilterCodes.get('signs'), objectCode: this._mapFeatureFilterCodes.get('objects'), knownObjects: this._detectionObjectCodes
        })) return;

        this.detectionTagMap.set(det.id, det.value);

        const points = decodeAndNormalizeGeometry(det.geometry);

        if (points.length >= 3) {
          try {
            const geometry = new PolygonGeometry(points);
            const color = getDetectionColor(det.value) || 0x72b8dc;

            // Is this the specific object the user clicked in the alternate panel?
            const isTarget = String(det.id) === String(this.state.targetDetectionId);
            const bounds = isTarget ? detectionThumbnailBounds(points) : undefined;
            if (bounds) void this.focusSelectedDetection(imageId, bounds);

            const tag = new OutlineTag(det.id, geometry, {
              text: this.state.showAiTags && (options.labelMode === 'all' || isTarget) ? labelFull : "",
              textColor: isTarget ? 0xffff00 : 0xffffff,
              lineColor: isTarget ? 0xffff00 : color,
              lineWidth: isTarget ? 4 : 1,
              lineOpacity: isTarget ? 1 : 0.65,
              fillColor: color,
              fillOpacity: 0, // Keep imagery readable; hover adds a subtle fill
            });
            tags.push(tag);
          } catch (err) {
            console.warn("Could not create tag for detection", det.id, err);
          }
        }
      });

      this.setState({ detectionSummary: { total: detections.length, shown: tags.length, counts } });
      this.updateViewerFieldNoteMarkers?.();
      if (tags.length > 0) {
        tagComponent.add(tags);
        this.log(`Successfully rendered ${tags.length} AI objects.`);

        // hover listeners after tags are added
        this.setupDetectionHover(tagComponent, tags);
        if (activeImage.cameraType === 'spherical' && this.viewerContainer.current) {
          this._panoramaDetectionLabels = new PanoramaDetectionLabels(viewer, this.viewerContainer.current,
            tags.map(tag => ({
              id: tag.id, text: this.getDetectionValueFromTagId(tag.id).split('--').map(part => part.charAt(0).toUpperCase() + part.slice(1).replace(/-/g, ' ')).join(' '),
              point: (tag.geometry as PolygonGeometry).getPoleOfInaccessibility2d(),
              target: String(tag.id) === String(this.state.targetDetectionId)
            })), this.state.showAiTags);
        }
        (tagComponent as any)._refreshDetectionLabels?.();
      }
    } catch (err) {
      if (!controller.signal.aborted && request === this._detectionLoadRequest && (err as any)?.name !== 'AbortError') {
        this.setState({ detectionSummary: { total: 0, shown: 0, counts: {}, error: true } });
        console.error("Failed to load image detections:", err);
      }
    } finally { if (this._detectionAbort === controller) this._detectionAbort = null; }
  }

  /**
   * Sets up hover interactions for AI detection tags.
   * Labels controls all detection text; hover and target state only emphasize outlines.
   */
  private setupDetectionHover(tagComponent: any, tags: OutlineTag[]) {
    bindDetectionHover(tagComponent, tags, this.detectionHoverHost());
  }

  /** Bind viewer/draft/label state without starting listeners or timers during binding. */
  private detectionHoverHost(): DetectionHoverHost {
    return {
      container: () => this.viewerContainer.current,
      viewer: () => this.mapillaryViewer,
      imageId: () => this.state.imageId,
      value: id => this.getDetectionValueFromTagId(id),
      targetId: () => this.state.targetDetectionId,
      labelMode: () => this.state.detectionExplorer?.labelMode ?? 'all',
      labels: () => this._panoramaDetectionLabels,
      showLabels: () => this.state.showAiTags,
      detectionsActive: () => this.state.detectionsActive,
      cancelLocation: () => this.cancelDetectionNoteLocation(),
      mappedLocation: selection => mappedDetectionLocation(selection, { featureId: this.state.selectedFeatureMetadata?.id, point: this.state.selectedFeatureLocation, images: this.state.alternateImages }),
      hasDraft: () => !!(this.state.pendingFieldNote || this.state.detectionWorkspaceDraft || this._detectionWorkspaceMarkerOwner),
      drawPending: (lon, lat) => this.drawPendingNoteGraphic(lon, lat),
      clearPending: () => this.clearPendingNoteGraphic(),
      select: selection => this.setState({ viewerDetectionNote: selection, detectionNotePicking: false }),
    };
  }

  // Retrieves the detection label/value associated with a given tag ID.
  private getDetectionValueFromTagId(tagId: string): string {
    return this.detectionTagMap.get(tagId) || "";
  }

  /**
   * Toggles the visibility of AI object detections in the Mapillary viewer.
   * - When activated: Triggers the loading process for the current image.
   * - When deactivated: Removes all existing detection tags from the viewer.
   */
  private toggleDetections = async () => {
    const next = !this.state.detectionsActive && !!(this.state.trafficSignsActive || this.state.objectsActive);
    this.setState({ detectionsActive: next, targetDetectionId: null }, () => {
      if (next && this.state.imageId) void this.loadDetections(this.state.imageId);
      else this.clearDetectionOverlays();
    });
  };

  /**
   * Toggles the visibility state of AI-generated tags in the UI.
   * This function inverses the current `showAiTags` boolean value in the
   * component state, enabling or disabling the display of AI tags.
   */
  private toggleAiTags = () => {
    this.setState((prev: { showAiTags: boolean }) => ({ showAiTags: !prev.showAiTags }), () => {
      const tags = this.mapillaryViewer?.getComponent("tag");
      (tags as any)?._refreshDetectionLabels?.();
      this._panoramaDetectionLabels?.setVisible(this.state.showAiTags);
    });
  };

  /**
   * Load selected-feature metadata and a bounded, deduplicated associated-capture list.
   * Publish thumbnails before optional outline enrichment; cache only successful current-request results.
   * A new feature selection aborts and supersedes these detail and navigation requests.
   * @param featureId Mapillary feature identifier.
   * @param featureLat Feature latitude in WGS84 degrees.
   * @param featureLon Feature longitude in WGS84 degrees.
   */
  private async fetchAlternateImages(featureId: string, featureLat: number, featureLon: number) {
    this._objectDetailsAbort?.abort();
    const controller = new AbortController();
    this._objectDetailsAbort = controller;
    const request = ++this._objectDetailsRequest;
    const navigationRequest = ++this._alternateNavigationRequest;
    this._pendingDetectionFocus = null;
    this._alternateNavigationAbort?.abort();
    const layerId = this._selectedMapFeature?.layer?.id || this._selectedMapFeature?.graphic?.layer?.id;
    this._selectedMapFeatureKind = [LAYER_IDS.TRAFFIC_SIGNS_VT, LAYER_IDS.TRAFFIC_SIGNS_FL].includes(layerId) ? 'signs' :
      [LAYER_IDS.OBJECTS_VT, LAYER_IDS.OBJECTS_FL].includes(layerId) ? 'objects' : null;
    if (!this.selectedMapFeatureEnabled()) return;
    this.revealDetectionTools();
    const attrs = this._selectedMapFeature?.graphic?.attributes || {};
    const metadata = { id: String(featureId), name: attrs.name || attrs.value || "Selected object", firstSeen: attrs.first_seen_at, lastSeen: attrs.last_seen_at };
    const current = () => !controller.signal.aborted && request === this._objectDetailsRequest && this.selectedMapFeatureEnabled();
    const cached = this._objectDetailsCache.get(String(featureId));
    const highlightCurrentCapture = async (images: readonly AssociatedImage[]) => {
      const viewer = this.mapillaryViewer;
      const capture = images.find(image => String(image.id) === String(this.state.imageId));
      if (!viewer || !capture || !current() || navigationRequest !== this._alternateNavigationRequest) return;
      const stillCurrent = () => current() && navigationRequest === this._alternateNavigationRequest &&
        viewer === this.mapillaryViewer && String(this.state.imageId) === String(capture.id);
      try {
        const image = await viewer.getImage();
        if (!stillCurrent() || String(image.id) !== String(capture.id)) return;
        this._pendingDetectionFocus = { imageId: String(capture.id), detectionId: String(capture.detectionId), request: navigationRequest };
        this.setState({ targetDetectionId: capture.detectionId, detectionsActive: true }, () => {
          if (stillCurrent() && this.state.detectionsActive && this.state.targetDetectionId === capture.detectionId)
            void this.loadDetections(capture.id);
        });
      } catch { /* The selected capture must be confirmed by the viewer before targeting a detection. */ }
    };

    this.setState({
      selectedFeatureMetadata: cached?.metadata || metadata, featureMetadataLoading: !cached,
      featureMetadataError: "", alternateImagesError: "", isFetchingAlternates: !cached,
      selectedFeatureLocation: { lat: featureLat, lon: featureLon }, alternateImages: cached?.images || [],
      targetDetectionId: null, nearbyStripOpen: true, imageTrayTab: "object", fieldNotesListOpen: false
    }, () => this.showSelectedObjectPopup());
    if (cached) {
      void highlightCurrentCapture(cached.images);
      return;
    }
    let resolvedMetadata = metadata;
    let resolvedImages: any[] = [];
    let metadataOK = false;
    let imagesOK = false;
    await Promise.all([
      (async () => {
        try {
          const data = await this.fetchMapillaryJson(`${GRAPH_API.BASE}/${featureId}?fields=id,first_seen_at,last_seen_at`, this.accessToken, controller.signal);
          if (!current()) return;
          resolvedMetadata = { ...metadata, firstSeen: data.first_seen_at ?? metadata.firstSeen, lastSeen: data.last_seen_at ?? metadata.lastSeen };
          metadataOK = true;
          this.setState({ selectedFeatureMetadata: resolvedMetadata }, () => this.updateSelectedObjectPopup());
        } catch (error) {
          if (current()) this.setState({ featureMetadataError: this._owned("Dates could not be loaded.") });
        } finally { if (current()) this.setState({ featureMetadataLoading: false }, () => this.updateSelectedObjectPopup()); }
      })(),
      (async () => {
        try {
          const token = this.accessToken;
          const auditKind = this._sequenceDiagnostics?.previewAudit?.delivery ? this._selectedMapFeatureKind ?? undefined : undefined;
          const data = await this.fetchMapillaryJson(`${GRAPH_API.BASE}/${featureId}/detections?fields=id,image{id,thumb_256_url,geometry,captured_at}&limit=5`, token, controller.signal);
          if (!current()) return;
          if (!Array.isArray(data.data)) throw new Error("Invalid detection response");
          const seen = new Set<string>();
          resolvedImages = data.data.filter((det: any) => {
            const id = det.image?.id;
            const coordinates = det.image?.geometry?.coordinates;
            if (!id || !det.id || !det.image.thumb_256_url || !Array.isArray(coordinates) || coordinates.length < 2 || !coordinates.slice(0, 2).every(Number.isFinite) || seen.has(String(id))) return false;
            seen.add(String(id)); return true;
          }).slice(0, LIMITS.ALTERNATE_IMAGES).map((det: any) => ({ id: String(det.image.id), detectionId: String(det.id), detectionBounds: det.geometry ? detectionThumbnailBounds(decodeAndNormalizeGeometry(det.geometry)) : undefined, detectionLabel: det.value ? formatTrafficSignName(det.value) : undefined, thumbUrl: det.image.thumb_256_url, capturedAt: new Date(det.image.captured_at).getTime(), geometry: det.image.geometry }));
          if (token === this.accessToken) for (const det of data.data.slice(0, 5))
            this._hoverArtwork?.remember(token, det?.image?.id, det?.image?.thumb_256_url, 'detection', auditKind);
          imagesOK = true;
          this.setState({ alternateImages: resolvedImages, isFetchingAlternates: false }, () => this.updateSelectedObjectPopup());
          void highlightCurrentCapture(resolvedImages);
          // Image detections use the same supported endpoint as the main viewer.
          // Fetch at most one bounded list per displayed capture; outlines never block thumbnails.
          if (resolvedImages.length) {
            await Promise.all(resolvedImages.map(async img => {
              try {
                const det = await this.findImageDetection(img.id, img.detectionId, controller.signal);
                if (!current()) return;
                const bounds = typeof det?.geometry === "string" ? detectionThumbnailBounds(decodeAndNormalizeGeometry(det.geometry)) : undefined;
                resolvedImages = resolvedImages.map(item => item.id === img.id ? {
                  ...item,
                  detectionLabel: det?.value ? formatTrafficSignName(det.value) : item.detectionLabel,
                  detectionBounds: bounds || item.detectionBounds
                } : item);
                this.setState({ alternateImages: resolvedImages });
              } catch { /* Keep captures available even if their detection query fails. */ }
            }));
          }

        } catch (error) {
          if (current()) this.setState({ alternateImagesError: this._owned("Images could not be loaded. Try again.") });
        } finally { if (current() && !imagesOK) this.setState({ isFetchingAlternates: false },()=>this.updateSelectedObjectPopup()); }
      })(),
    ]);
    if (current() && metadataOK && imagesOK) this._objectDetailsCache.set(String(featureId), { metadata: resolvedMetadata, images: resolvedImages });
  }


  /**
   * Open an associated capture and focus its detection while this feature-navigation request remains current.
   * Coordinate viewer, sequence, map and detection updates without allowing a superseded capture to restore focus.
   */
  private _handleSelectAlternateImage = async (img: AssociatedImage) => {
    if (!this.selectedMapFeatureEnabled()) return;
    this._nearbyDiscovery?.cancel();
    this.revealDetectionTools();
    this._alternateNavigationAbort?.abort();
    const navigation = new AbortController();
    this._alternateNavigationAbort = navigation;
    const request = ++this._alternateNavigationRequest;
    this._pendingDetectionFocus = { imageId: String(img.id), detectionId: String(img.detectionId), request };
    const featureLocation = this.state.selectedFeatureLocation;
    const current = () => !navigation.signal.aborted && request === this._alternateNavigationRequest && this.selectedMapFeatureEnabled();
    try {
      this.setState({ targetDetectionId: img.detectionId, detectionsActive: !!(this.state.trafficSignsActive || this.state.objectsActive) });

      const data = await this.fetchMapillaryJson(`${GRAPH_API.BASE}/${img.id}?fields=sequence`, this.accessToken, navigation.signal);
      if (!current()) return;

      if (data.sequence) {
        if (this.state.selectedSequenceId && this.state.selectedSequenceId !== data.sequence) {
          this.clearSequenceGraphics();
        }

        // 1. Load the sequence and instantiate the Viewer
        await this.loadSequenceById(data.sequence, img.id);
        if (!current()) return;

        // 2. Prevent the widget's default camera angle from overwriting our target bearing
        this._isInitialImageLoad = false;

        if (this.mapillaryViewer && featureLocation) {
          try {
            // 3. AWAIT the image to fully download and render in WebGL
            // (Replaces the unreliable 1000ms setTimeout)
            const currentImage = await this.mapillaryViewer.getImage();
            if (!current() || String(currentImage.id) !== img.id) return;

            // 4. Calculate bearing FROM the car TO the traffic sign
            const targetBearing = calculateBearing(
              img.geometry.coordinates[1],
              img.geometry.coordinates[0],
              featureLocation.lat,
              featureLocation.lon,
            );

            // 5. Calculate angle difference
            const imageBearing = currentImage.compassAngle || 0;
            const diff = targetBearing - imageBearing;

            // 6. Mathematically normalize negative angles to wrap around the panorama (0.0 to 1.0)
            const newX = (((0.5 + diff / 360) % 1) + 1) % 1;

            // 7. Lock the camera onto the object
            if (img.detectionBounds) await this.focusSelectedDetection(img.id, img.detectionBounds);
            else if (this._focusedDetectionRequest !== request) this.mapillaryViewer.setCenter([newX, 0.5]);
            this.loadDetections(img.id);
          } catch (err) {
            console.warn("Could not set bearing:", err);
            this.loadDetections(img.id);
          }

          // 8. Move the ArcGIS map to match
          if (this.state.jimuMapView) {
            const view = this.state.jimuMapView.view;

            if (view.type === "3d") {
              // In 3D, point the ArcGIS camera at the object too!
              const targetBearing = calculateBearing(
                img.geometry.coordinates[1],
                img.geometry.coordinates[0],
                featureLocation.lat,
                featureLocation.lon,
              );

              this.navigateMapView(view,
                {
                  center: [img.geometry.coordinates[0], img.geometry.coordinates[1]],
                  heading: targetBearing,
                  tilt: 60,
                  scale: 500,
                },
                { animate: true, duration: 1500 },
              );
            } else {
              this.navigateMapView(view,
                {
                  center: [img.geometry.coordinates[0], img.geometry.coordinates[1]],
                  zoom: 20,
                },
                { animate: true, duration: 1000 },
              );
            }
          }
        } else {
          if (this.mapillaryViewer) this.loadDetections(img.id);
        }
        this._isFlyInActive = false;
      }
    } catch (e) {
      if (current()) this.setState({ alternateImagesError: this._owned("This image could not be opened. Try another capture or retry.") });
      console.error(e);
    }
  };
  // #endregion AI DETECTIONS

  // #region FILTER LOADING
  // Preloads traffic sign and object dropdown options from sprite sheets.
  /** Resolve deployment-relative sprite URLs from the Experience Builder widget folder. */
  private get spriteUrls() {
    return widgetSpriteUrls(this.props.context?.folderUrl);
  }

  private _detectionThumbnails: Partial<Record<"signs" | "objects", ReturnType<typeof deferredSpriteThumbnails>>> = {};

  private loadDetectionThumbnails = (kind: "signs" | "objects", codes: readonly string[], signal: AbortSignal) =>
    this._detectionThumbnails[kind]?.(codes, signal) ?? Promise.resolve(new Map<string, SpriteThumbnail>());

  private preloadTrafficSignOptions() { return this.preloadDetectionOptions("signs"); }
  private preloadObjectOptions() { return this.preloadDetectionOptions("objects"); }

  /** Keep category search and labels available independently of thumbnail artwork. */
  private async preloadDetectionOptions(kind: "signs" | "objects") {
    if (this._startupDisposed) return;
    const signal = this._startupAbort?.signal;
    const signs = kind === "signs";
    try {
      // Match ArcGIS SpriteSource so the menu can reuse the cached atlas.
      const retina = typeof window !== 'undefined' && window.devicePixelRatio > 1.15;
      const base = (signs ? this.spriteUrls.TRAFFIC_SIGNS : this.spriteUrls.OBJECTS) +
        (retina ? '@2x' : '');
      const metadata = await loadSpriteMetadata(`${base}.json`, signal);
      if (this._startupDisposed || signal?.aborted) return;
      const codes = Object.keys(metadata);
      this._detectionThumbnails[kind] = deferredSpriteThumbnails(`${base}.webp`, metadata);
      if (signs) this._detectionSignCodes = new Set(codes);
      else this._detectionObjectCodes = new Set(codes);
      const all = signs ? DEFAULT_FILTER_LABELS.TRAFFIC_SIGNS : DEFAULT_FILTER_LABELS.OBJECTS;
      const allOption: FilterOption = { value: all, label: all, iconUrl: null };
      const options = [allOption, ...codes.map(code => {
        const label = signs ? formatTrafficSignName(code) : objectNameMap[code] || code;
        return { value: label, label, code, iconUrl: null };
      })];
      const ready = () => {
        this.checkFiltersLoaded();
        if (signs && this.state.signLabels && this.state.trafficSignsActive) this.filterTrafficSignsVTLayer(this._mapFeatureFilterCodes.get(kind));
        if (!signs && this.state.objectLabels && this.state.objectsActive) this.filterObjectsVTLayer(this._mapFeatureFilterCodes.get(kind));
      };
      if (signs) this.setState({ trafficSignsOptions: options, trafficSignsFilterValue: allOption }, ready);
      else this.setState({ objectsOptions: options, objectsFilterValue: allOption }, ready);
    } catch (error) {
      if (!this._startupDisposed && !signal?.aborted) console.warn(`Failed to preload ${kind} options`, error);
    }
  }

  /** Release the intro on attachment. Tile drawing and detection catalogs progress independently. */
  private checkFiltersLoaded() {
    if (this._startupDisposed || this.state.showIntro === false || this.state.filtersLoaded ||
        (this.state.showIntro && !this.tooltipDiv)) return;
    const signal = this._startupAbort?.signal;
    const fade = () => {
      this._introDismissTimer = null;
      if (this._startupDisposed || signal?.aborted || this.state.showIntro === false) return;
      this.setState({ filtersLoaded: true });
      this._introDismissTimer = setTimeout(() => {
        this._introDismissTimer = null;
        if (!this._startupDisposed && !signal?.aborted) this.setState({ showIntro: false });
      }, 800);
    };
    if (this._introCoverageAttached?.()) {
      if (this._introDismissTimer !== null) clearTimeout(this._introDismissTimer);
      fade();
    } else if (this._introDismissTimer === null) {
      // Empty views and failed layers must also leave the map accessible.
      this._introDismissTimer = setTimeout(() => {
        this._introDismissTimer = null;
        if (!this._startupDisposed && !signal?.aborted) this.setState({ showIntro: false });
      }, 1000);
    }
  }

  private onTrafficSignCategoriesChange = (codes: CategorySelection) => this.applyMapFeatureCategories('signs', codes);
  private onObjectCategoriesChange = (codes: CategorySelection) => this.applyMapFeatureCategories('objects', codes);

  /** Commit one immutable selection and retire obsolete map-picking feedback. */
  private applyMapFeatureCategories = (kind: 'signs' | 'objects', codes: CategorySelection) => {
    const selection = codes === null ? null : Object.freeze([...new Set(codes)]);
    this._mapFeatureClickAbort?.abort(); this._turboHoverPickAbort?.abort();
    this.clearSelectedMapFeature(kind); this.clearTurboHoverDetails();
    this.setState(kind === 'signs' ? { trafficSignsSelectedCodes: selection } : { objectsSelectedCodes: selection });
    if (kind === 'signs') this.filterTrafficSignsVTLayer(selection);
    else this.filterObjectsVTLayer(selection);
  };

  /** Apply All/None/multiple categories to the native sign style; legacy single codes remain supported. */
  private filterTrafficSignsVTLayer(selectedValue: MapCategoryFilter) {
    this._mapFeatureFilterCodes.set('signs', selectedValue || '');
    this.refreshDetectionExploration();
    this._detectionLayers.filter('signs');
  }

  /**
   * Filters the objects/points VectorTileLayer so only icons matching `selectedValue` show.
   * Works at all zoom levels because VTL renders coverage regardless of FeatureLayer zoom threshold.
   * @param selectedValue All/None/multiple categories, or a legacy single code
   */
  private filterObjectsVTLayer(selectedValue?: MapCategoryFilter) {
    this._mapFeatureFilterCodes.set('objects', selectedValue || '');
    this.refreshDetectionExploration();
    this._detectionLayers.filter('objects');
  }
  // #endregion FILTER LOADING

  // #region COVERAGE LAYERS

  /** Create and register the native layer for later attachment to the active view. */
  private initMapillaryLayer(
    filterCreatorId?: number,
    filterStartDate?: string,
    filterEndDate?: string,
    filterIsPano?: boolean | null,
    qualityViewActive?: boolean,
    qualityBandFilter?: QualitySelection,
  ) {
    const { VectorTileLayer } = this.ArcGISModules;
    const baseStyle = nativeCoverageStyle(this.accessToken, this.getTurboOrganizationId(),
      filterCreatorId, filterStartDate, filterEndDate, filterIsPano, qualityViewActive, qualityBandFilter);
    const style = qualityViewActive ? regionalQualityStyle(visibleQualityStyle(baseStyle, this.state.qualityLayers), "sequence-unscored") : baseStyle;
    this._mapillaryCoverageStyle = style;
    this.mapillaryVTLayer = new VectorTileLayer({
      id: LAYER_IDS.COVERAGE_VT,
      title: "Mapillary Coverage",
      style,
    });
    this._ownedMapResources.ownLayer(this.mapillaryVTLayer);
  }

  /** Defer coverage until the incoming link's map type is active.
   * This also rejects calls retained by a previous active view.
   */
  private canInitializeCoverage(view: __esri.MapView | __esri.SceneView | null | undefined): boolean {
    if (!view?.map || view.destroyed || this.state.jimuMapView?.view !== view) return false;
    if (this._sharedStateRestoreComplete) return true;
    const parameters = this._startupUrlParameters || readSharedLinkParameters();
    const targetType = parameters.get(SHARE_PARAMS.MAP_TYPE);
    return (targetType !== "2d" && targetType !== "3d") || view.type === targetType;
  }

  /** Observe fire-and-forget navigation at its owner; interruption is expected.
   * Unexpected errors on the active view remain visible with operation context.
   */
  private navigateMapView(view: __esri.MapView | __esri.SceneView, target: any, options: any, settled?: (completed: boolean) => void): void {
    const map = view?.map;
    const current = () => !!map && !view.destroyed && view.map === map && this.state.jimuMapView?.view === view;
    if (!current()) {
      settled?.(false);
      return;
    }
    const failed = (error: any) => {
      if (current() && error?.name !== "AbortError") console.warn("[MapView] Navigation failed:", error);
      settled?.(false);
    };
    try {
      this._sequenceDiagnostics?.frameAction?.('viewGoTo');
      const measure = this._sequenceDiagnostics?.measureSync;
      const navigation = measure ? measure('viewGoTo', () => view.goTo(target, options)) : view.goTo(target, options);
      void Promise.resolve(navigation).then(() => settled?.(current())).catch(failed);
    } catch (error) { failed(error); }
  }

  private ensureAlwaysOnCoverageLayer = () => {
    const view = this.state.jimuMapView?.view;
    if (!view?.map || view.destroyed || !this.ArcGISModules?.VectorTileLayer) return;
    if (!view.ready || !this.canInitializeCoverage(view)) return;
    // A view can arrive before the creator preset. Avoid an unfiltered placeholder.
    if (this.props.config.turboCreator?.trim() && !this.mapillaryVTLayer) return;
    this.coverageLayerForView(view);
    this.enforceMapillaryLayerOrder(view);
    if (!this.state.tilesActive) this.setState({ tilesActive: true });
  };

  private rebuildCoverageLayer(
    creatorId?: number,
    startDate?: string,
    endDate?: string,
    isPano?: boolean | null,
    qualityViewActive?: boolean,
    qualityBandFilter?: QualitySelection,
  ) {
    const mapView = this.state.jimuMapView;
    if (!mapView) return;
    const view = mapView.view;
    replaceNativeCoverage(view, isPano, {
      createReplacement: () => {
        this.initMapillaryLayer(creatorId, startDate, endDate, isPano, qualityViewActive, qualityBandFilter);
        return this.mapillaryVTLayer;
      },
      tilesActive: () => this.state.tilesActive,
      restoreOrder: () => {
        this.syncExplorerLayerControls(view);
        this.enforceMapillaryLayerOrder(view);
      },
      refreshTurbo: () => { if (this.state.turboModeActive) void this.enableTurboCoverageLayer(); },
      log: (...args) => this.log(...args),
    });
  }

  /** Native tiles own all sprites; no per-viewport FeatureLayer is constructed. */
  private _mapSpriteLoading = new MapSpriteLoading((kind, status) => { if (!this._sharedNotesDisposed) this.setState(kind === 'signs' ? { signSpritesStatus: status } : { objectSpritesStatus: status }); });
  /** Synchronize native detection-layer coverage and appearance through the controller for the requested feature kind. */
  private async syncMapFeatureCoverage(kind: "signs" | "objects") {
    const view = this.state.jimuMapView?.view;
    if (!view) { this._mapSpriteLoading.clear(kind); return; }
    const signs = kind === "signs", active = signs ? this.state.trafficSignsActive : this.state.objectsActive;
    const oldFeature = view.map.findLayerById(signs ? LAYER_IDS.TRAFFIC_SIGNS_FL : LAYER_IDS.OBJECTS_FL);
    if (oldFeature) { view.map.remove(oldFeature); oldFeature.destroy(); }
    if (signs) { this.mapillaryTrafficSignsFeatureLayer = null; this.trafficSignsZoomHandle?.remove(); this.trafficSignsStationaryHandle?.remove(); }
    else { this.mapillaryObjectsFeatureLayer = null; this.objectsZoomHandle?.remove(); this.objectsStationaryHandle?.remove(); }
    this._detectionLayers.sync(kind, active);
    if (!active) {
      this._explorerLayerControls?.bindLayer(kind, null);
      this.setState(signs ? { showTrafficSignsFilterBox: false } : { showObjectsFilterBox: false });
      this._mapFeatureClickAbort?.abort(); this._turboHoverPickAbort?.abort(); this.clearTurboHoverDetails();
      return;
    }
    this.enforceMapillaryLayerOrder(view);
  }

  private detectionPreview(kind: 'signs' | 'objects', code: string, id: string, signal: AbortSignal) {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;gap:10px;flex-basis:100%;min-width:0;padding:4px 0 8px';
    const icon = document.createElement('span'), details = document.createElement('div');
    icon.setAttribute('aria-hidden','true');
    details.style.cssText = 'min-width:0;overflow-wrap:anywhere;display:grid;gap:4px';
    const raw = document.createElement('code'), identity = document.createElement('small');
    raw.style.cssText = 'white-space:normal;font-size:12px;user-select:text';
    raw.textContent = code;
    identity.textContent = (kind === 'signs' ? this._owned('Traffic sign') : this._owned('Object')) + ' · ' + id;
    const action = document.createElement('button');
    action.type = 'button'; action.className = 'mly-text-action';
    action.style.cssText = 'width:fit-content;cursor:pointer;padding:3px 6px';
    const status = document.createElement('small');
    status.setAttribute('role','status');
    details.append(identity, raw, action, status);
    row.append(icon, details);
    const known = kind === 'signs' ? this._detectionSignCodes : this._detectionObjectCodes;
    if (known.size && !known.has(code)) {
      action.hidden = true;
      status.textContent = this._owned('Artwork unavailable');
      return row;
    }
    const base = kind === 'signs' ? this.spriteUrls.TRAFFIC_SIGNS : this.spriteUrls.OBJECTS;
    let version = 0;
    const render = async (large: boolean) => {
      const request = ++version;
      action.disabled = true;
      status.textContent = '';
      let sprite: SpriteThumbnail | undefined;
      try {
        if (large && window.devicePixelRatio <= 1.15) sprite = await detailedDetectionIcon(base, code, signal);
        else sprite = (await this.loadDetectionThumbnails(kind, [code], signal)).get(code);
      } catch { /* Keep the text and any previous artwork available. */ }
      if (signal.aborted || request !== version) return;
      if (sprite) {
        paintDetectionIcon(icon, sprite, large ? 64 : 32);
        action.textContent = large ? this._owned('Reduce preview') : this._owned('Enlarge preview');
        action.onclick = () => { void render(!large); };
      } else {
        status.textContent = this._owned('Artwork unavailable');
        action.textContent = this._owned('Retry');
        action.onclick = () => { void render(large); };
      }
      action.disabled = false;
    };
    action.textContent = this._owned('Loading…');
    const scale = kind === 'signs' ? this.state.signSpriteScale : this.state.objectSpriteScale;
    void render(window.devicePixelRatio > 1.15 || (scale ?? 1) >= 1.5);
    return row;
  }

  private chooseMapDetection(feature: any) {
    const view = this.state.jimuMapView?.view;
    const signal: AbortSignal = feature.signal;
    if (!view || view.destroyed || signal.aborted) return;
    const list = document.createElement('div');
    list.style.cssText = 'display:grid;gap:5px;max-height:min(280px,40vh);overflow:auto;padding:3px';
    const groups = new Map<'signs' | 'objects', Map<string, HTMLElement[]>>();
    const current = () => !signal.aborted && !view.destroyed && this.state.jimuMapView?.view === view;
    const dismiss = () => { if (!view.destroyed && view.popup?.content === list) view.closePopup(); };
    signal.addEventListener('abort', dismiss, {once:true});
    for (const pick of feature.choices) {
      const { name, value, id } = pick.graphic.attributes;
      const button = document.createElement('button'), icon = document.createElement('span');
      button.type = 'button';
      button.style.cssText = 'display:flex;align-items:center;gap:10px;text-align:start;color:inherit;background:transparent;border:1px solid currentColor;border-radius:5px;padding:7px;cursor:pointer;overflow-wrap:anywhere';
      icon.setAttribute('aria-hidden','true');
      const text = document.createElement('span'), sub = document.createElement('small');
      sub.style.cssText = 'display:block;opacity:.85;margin-top:3px';
      sub.textContent = (pick.kind === 'signs' ? this._owned('Traffic sign') : this._owned('Object')) + ' · ' + id;
      text.append(String(name || value), sub);
      button.title = String(value);
      button.append(icon, text);
      button.onclick = () => {
        if (!current() || view.popup?.content !== list) return;
        const layer = pick.kind === 'signs' ? this.mapillaryTrafficSignsLayer : this.mapillaryObjectsLayer;
        if (layer !== pick.layer || !layer?.visible || !view.map.layers.includes(layer)) return;
        signal.removeEventListener('abort', dismiss);
        dismiss();
        this.openPickedMapDetection(pick);
      };
      list.appendChild(button);
      if (!groups.has(pick.kind)) groups.set(pick.kind, new Map());
      const cells = groups.get(pick.kind)!;
      if (!cells.has(value)) cells.set(value, []);
      cells.get(value)!.push(icon);
    }
    for (const [kind, cells] of groups) {
      void this.loadDetectionThumbnails(kind, [...cells.keys()], signal).then(sprites => {
        if (current()) sprites.forEach((sprite, code) => cells.get(code)?.forEach(node => paintDetectionIcon(node, sprite, 28)));
      }).catch(() => { /* Text choices remain usable offline. */ });
    }
    this.applyMapPopupDocking(view);
    void Promise.resolve(view.openPopup({ location: feature.graphic.geometry,
      title: this._owned('Choose a detection') + ' (' + feature.choices.length + ')', content: list }))
      .then(() => { if (!current()) dismiss(); }, () => { if (current()) this.openPickedMapDetection(feature.choices[0]); });
  }

  private openPickedMapDetection(feature: any) {
    if (feature.choices?.length > 1) { this.chooseMapDetection(feature); return; }
    this._selectedMapFeature = feature;
    this.objectForms?.scheduleLabels?.();
    const attrs = feature.graphic.attributes, featureId = attrs.id || attrs.value;
    const geoPt = webMercatorUtils.webMercatorToGeographic(feature.graphic.geometry) as __esri.Point;
    this.drawPoint(geoPt.longitude, geoPt.latitude);
    void this.fetchAlternateImages(featureId, geoPt.latitude, geoPt.longitude);
  }
  private offerNoteObjectChoice(view: __esri.MapView | __esri.SceneView, graphic: __esri.Graphic, openNote: () => void, current: () => boolean): boolean {
    if (!(this.state.trafficSignsActive || this.state.objectsActive)) return false;
    let content: HTMLElement;
    const choiceCurrent = () => current() && (!view.popup || (view.popup.visible && view.popup.content === content));
    content = createNoteObjectChoice(document, source => this._owned(source), () => { if (!choiceCurrent()) return; view.closePopup(); openNote(); }, async () => {
      if (!choiceCurrent() || !(this.state.trafficSignsActive || this.state.objectsActive)) return false;
      const screen = view.toScreen(graphic.geometry as __esri.Point);
      if (!screen || !Number.isFinite(screen.x) || !Number.isFinite(screen.y) || screen.x < 0 || screen.y < 0 || screen.x > view.width || screen.y > view.height) return false;
      this._mapFeatureClickAbort?.abort(); const controller = new AbortController(); this._mapFeatureClickAbort = controller;
      const picked = await this.pickMapFeature({ x: screen.x, y: screen.y }, view, controller.signal, true);
      if (!choiceCurrent() || controller.signal.aborted || !picked?.graphic) return false;
      view.closePopup(); this.openPickedMapDetection(picked); return true;
    }, choiceCurrent);
    this.applyMapPopupDocking(view);
    const opening = view.openPopup({ title: this._owned('Note and map objects'), content, location: graphic.geometry as __esri.Point });
    void Promise.resolve(opening).then(() => {
      if (!view.destroyed && current() && view.popup?.content === content) this.applyMapPopupDocking(view);
    }, () => {});
    return true;
  }

  private _symbolPick: { view: __esri.MapView; done: Promise<void> } | null = null;

  /** Shared hover and click picker for rendered symbols and source tiles. */
  private async pickMapFeature(screen: { x: number; y: number }, view: __esri.MapView | __esri.SceneView, signal: AbortSignal, collect = false): Promise<any | null> {
    const stationary = () => view.stationary !== false && !view.interacting && !view.destroyed;
    if (!stationary() || signal.aborted) return null;
    // Only clicks collect nearby detections. A tile boundary can repeat an ID.
    const choices = collect ? new Map<string, any>() : null;
    const result = () => {
      if (!choices?.size) return null;
      const ordered = Array.from(choices.values()).sort((a,b) => a.delta - b.delta);
      return ordered.length === 1 ? ordered[0] : { ...ordered[0], choices: ordered, signal };
    };
    // Source tiles are z14. MapView can already be drawing their symbols at
    // fractional display zooms. Let the renderer establish whether one was hit.
    if (view.zoom + 1e-4 < ZOOM.FEATURES_INTERACTIVE) {
      if (view.type !== '2d' || !view.hitTest) return null;
      const active = (signs: boolean) => {
        const layer = signs ? this.mapillaryTrafficSignsLayer : this.mapillaryObjectsLayer;
        return (signs ? this.state.trafficSignsActive : this.state.objectsActive) &&
          layer?.visible && layer.opacity !== 0 && view.map.layers.includes(layer) ? layer : null;
      };
      const signs = active(true), objects = active(false);
      const include: __esri.Layer[] = [];
      if (signs) include.push(signs);
      if (objects) include.push(objects);
      if (!include.length) return null;
      const zoom = view.zoom;
      const current = () => !signal.aborted && stationary() &&
        this.state.jimuMapView?.view === view && view.zoom === zoom;
      // Serialize SDK queries. Superseded pointers exit before starting work.
      while (this._symbolPick?.view === view) {
        await this._symbolPick.done;
        if (!current()) return null;
      }
      this._sequenceDiagnostics?.frameAction?.('symbolHitTest');
      const measure = this._sequenceDiagnostics?.measureSync;
      const work = (measure ? measure('symbolHitTest', () => view.hitTest(screen, { include })) : view.hitTest(screen, { include })).catch(() => null);
      const request = { view, done: work.then(() => undefined) };
      this._symbolPick = request;
      const response = await work;
      if (this._symbolPick === request) this._symbolPick = null;
      if (!current() || !response) return null;
      for (const hit of response.results) {
        if (hit.type !== 'graphic') continue;
        const layer = hit.layer || hit.graphic.layer;
        const isSign = !!signs && layer === signs;
        if ((!isSign && (!objects || layer !== objects)) || active(isSign) !== layer) continue;
        const attrs = hit.graphic.attributes, geometry = hit.graphic.geometry;
        if (geometry?.type !== 'point' || attrs?.id == null || !attrs.value ||
            (!isSign && String(attrs.value).includes('object--traffic-sign'))) continue;
        const kind = isSign ? 'signs' : 'objects';
        const all = isSign ? DEFAULT_FILTER_LABELS.TRAFFIC_SIGNS : DEFAULT_FILTER_LABELS.OBJECTS;
        if (!categoryMatcher(this._mapFeatureFilterCodes.get(kind), all)(attrs.value)) continue;
        const name = isSign ? formatTrafficSignName(attrs.value) : objectNameMap[attrs.value] || attrs.value;
        const item = { layer, kind, delta: 0, graphic: new this.ArcGISModules.Graphic({
          geometry, attributes: { ...attrs, id: String(attrs.id), name: name || attrs.value }
        }) };
        if (!choices) return item;
        choices.set(kind + ':' + attrs.id, item);
      }
      return result();
    }
    if (!this.state.trafficSignsActive && !this.state.objectsActive) return null;
    const clickRadius = (kind: 'signs' | 'objects') => choices && view.type === '2d'
      ? this._detectionLayers?.pickRadius(kind, view.zoom) ?? 12 : 12;
    const signRadius = this.state.trafficSignsActive ? clickRadius('signs') : 12;
    const objectRadius = this.state.objectsActive ? clickRadius('objects') : 12;
    const radius = Math.max(signRadius, objectRadius);
    const ground = view.toMap(screen) as __esri.Point;
    if (!ground) return null;
    const corners = [[-radius, -radius], [radius, -radius], [radius, radius], [-radius, radius]].map(([x, y]) => view.toMap({ x: screen.x + x, y: screen.y + y }) as __esri.Point).filter(p => p && Number.isFinite(p.longitude) && Number.isFinite(p.latitude));
    const boxes = turboFootprintBboxes(corners.map(p => ({ lon: p.longitude!, lat: p.latitude! })));
    let nearest: any = null, distance = radius * radius;
    for (const kind of ["signs", "objects"] as const) {
      const signs = kind === "signs";
      const active = () => signs ? this.state.trafficSignsActive : this.state.objectsActive;
      const layer = signs ? this.mapillaryTrafficSignsLayer : this.mapillaryObjectsLayer;
      if (!active() || !layer?.visible || !view.map.layers.includes(layer)) continue;
      const code = this._mapFeatureFilterCodes.get(kind), all = signs ? DEFAULT_FILTER_LABELS.TRAFFIC_SIGNS : DEFAULT_FILTER_LABELS.OBJECTS;
      const matchesCategory = categoryMatcher(code, all);
      const seen = new Set<string>(); let count = 0;
      for (const box of boxes) for (const [x, y, z] of turboTiles(box, ZOOM.TILE_FETCH)) {
        const key = `${kind}:${z}/${x}/${y}`;
        if (seen.has(key)) continue; seen.add(key);
        if (++count > 4) return null; // Never enumerate a tilted scene's broad footprint.
        if (signal.aborted) return null;
        let index = this._mapFeatureIndexes.get(key);
        let buffer = index?.buffer || this._mapFeatureTiles.get(key);
        if (!buffer) {
          const token = this.accessToken;
          const canHandoff = () => !collect && stationary() && active() &&
            !!this._turboHoverPickAbort && this._turboHoverPickAbort.signal !== signal &&
            !this._turboHoverPickAbort.signal.aborted && this.state.jimuMapView?.view === view;
          buffer = await this._mapFeatureRequests.get(token + ':' + key, signal, async shared => {
            const controller = new AbortController(), abort = () => controller.abort();
            shared.addEventListener('abort', abort, {once:true});
            const timer = setTimeout(abort, 12000);
            try {
              const source = signs ? TILE_URLS.TRAFFIC_SIGNS : TILE_URLS.OBJECTS;
              const url = source.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y));
              const response = await fetch(url + '?access_token=' + token, {signal:controller.signal});
              if (response.status === 404 || response.status === 204) return new ArrayBuffer(0);
              if (!response.ok) throw new Error('Map feature tile: HTTP ' + response.status);
              return await response.arrayBuffer();
            } finally {
              clearTimeout(timer);
              shared.removeEventListener('abort',abort);
            }
          }, canHandoff);
          if (signal.aborted || this.accessToken !== token || this.state.jimuMapView?.view !== view) return null;
          this._mapFeatureTiles.set(key, buffer);
          this.objectForms?.scheduleLabels?.();
        }
        if (!buffer.byteLength) continue;
        const retained = index && this._mapFeatureIndexes.reader(index);
        const source = retained ?? new VectorTile(new Pbf(new Uint8Array(buffer))).layers[signs ? "traffic_sign" : "point"];
        if (!source) continue;
        const consider = (i: number) => {
          const feature = source.feature(i), attrs = feature.properties;
          if (attrs.id == null || !attrs.value || (!signs && String(attrs.value).includes("object--traffic-sign"))) return;
          if (!matchesCategory(attrs.value)) return;
          const p = feature.loadGeometry()?.[0]?.[0]; if (!p) return;
          const n = 2 ** z, extent = Number(feature.extent) || 4096;
          const lon = (x + p.x / extent) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + p.y / extent) / n))) * 180 / Math.PI;
          const coordinates = lonLatToWebMercator(lon, lat); if (!coordinates) return;
          const geometry = new this.ArcGISModules.Point({ ...coordinates, ...(view.type === "3d" ? { z: ground.z || 0 } : {}) });
          const pixel = view.toScreen(geometry); if (!pixel) return;
          const delta = (pixel.x - screen.x) ** 2 + (pixel.y - screen.y) ** 2;
          if (!(delta < distance) || (choices && delta >= (signs ? signRadius : objectRadius) ** 2)) return;
          const attributes = { ...attrs, id: String(attrs.id), name: (signs ? formatTrafficSignName(attrs.value) : objectNameMap[attrs.value]) || attrs.value };
          if (choices) {
            const key = kind + ':' + attributes.id;
            if ((choices.get(key)?.delta ?? Infinity) > delta) {
              choices.set(key, { layer, kind, delta, graphic: new this.ArcGISModules.Graphic({ geometry, attributes }) });
            }
          } else {
            distance = delta;
            nearest = { layer, kind, code, geometry, attributes };
          }
        };
        if (!index) {
          const bytes = TurboSpatialIndex.bytes(buffer, source.length);
          if (this._mapFeatureIndexes.reserve(bytes)) {
            index = new TurboSpatialIndex(buffer, [x, y, z], source.length);
            await index.build(source, signal); this._mapFeatureIndexes.set(key, index);
          }
        }
        if (index) {
          if (!retained) this._mapFeatureIndexes.remember(key, index, source);
          await index.visitIndices(box, signal, consider);
        }
        else for (let i = 0; i < source.length; i++) {
          if (i % 100 === 0) { await new Promise(resolve => setTimeout(resolve, 0)); if (signal.aborted) return null; }
          consider(i);
        }

      }
      if (!active() || code !== this._mapFeatureFilterCodes.get(kind)) return null;
    }
    if (signal.aborted || this.state.jimuMapView?.view !== view || !stationary() || view.zoom + 1e-4 < ZOOM.FEATURES_INTERACTIVE) return null;
    if (choices) return result();
    if (!nearest) return null;
    if (!(nearest.kind === "signs" ? this.state.trafficSignsActive : this.state.objectsActive) || nearest.code !== this._mapFeatureFilterCodes.get(nearest.kind)) return null;
    return { layer: nearest.layer, graphic: new this.ArcGISModules.Graphic({ geometry: nearest.geometry, attributes: nearest.attributes }) };
  }

  private changeDetectionDisplayMode = (kind: 'signs' | 'objects', mode: CategoryDisplayMode) => {
    try { if (sessionStorage.getItem('mlyDisplayDebug') === '1') console.info('[Mapillary display mode]', JSON.stringify({ stage: 'widget-handler', kind, requested: mode, current: kind === 'signs' ? this.state.signDisplayMode : this.state.objectDisplayMode })); } catch { }
    if (mode !== 'selected' && mode !== 'highlight') return;
    this._mapFeatureClickAbort?.abort(); this._turboHoverPickAbort?.abort();
    this.setState(kind === 'signs' ? { signDisplayMode: mode } : { objectDisplayMode: mode }, () => {
      try { if (sessionStorage.getItem('mlyDisplayDebug') === '1') console.info('[Mapillary display mode]', JSON.stringify({ stage: 'state-committed', kind, current: kind === 'signs' ? this.state.signDisplayMode : this.state.objectDisplayMode })); } catch { }
      const selection = this._mapFeatureFilterCodes.get(kind);
      if (kind === 'signs') this.filterTrafficSignsVTLayer(selection);
      else this.filterObjectsVTLayer(selection);
    });
  };

  private changeDetectionLabels = (kind: 'signs' | 'objects', enabled: boolean) => {
    if (typeof enabled !== 'boolean') return;
    this.setState(kind === 'signs' ? { signLabels: enabled } : { objectLabels: enabled }, () => {
      if (kind === 'signs') this.filterTrafficSignsVTLayer(this._mapFeatureFilterCodes.get(kind));
      else this.filterObjectsVTLayer(this._mapFeatureFilterCodes.get(kind));
    });
  };
  private changeDetectionOverlap = (kind: 'signs' | 'objects', reduce: boolean) => {
    if (typeof reduce !== 'boolean') return;
    this.setState(kind === 'signs' ? { signReduceOverlap: reduce } : { objectReduceOverlap: reduce }, () => {
      void this.applyMapFeatureSpriteScale(kind);
    });
  };
  private changeDetectionOpacity = (kind: 'signs' | 'objects', opacity: number) => {
    if (!Number.isFinite(opacity) || opacity < .2 || opacity > 1) return;
    this._detectionLayers.setOpacity(kind, opacity);
    this.setState(kind === 'signs' ? { signOpacity: opacity } : { objectOpacity: opacity });
  };
  private resetDetectionDisplay = (kind: 'signs' | 'objects') => {
    this.setState(kind === 'signs' ? { signSpriteScale: 1, signOpacity: 1, signDisplayMode: 'selected', signReduceOverlap: false, signLabels: false } : { objectSpriteScale: 1, objectOpacity: 1, objectDisplayMode: 'selected', objectReduceOverlap: false, objectLabels: false }, () => {
      if (kind === 'signs' ? this.state.trafficSignsActive : this.state.objectsActive) {
        this._detectionLayers.filter(kind);
      }
    });
  };

  private changeMapFeatureSpriteScale = (kind: "signs" | "objects", scale: number) => {
    if (![0.75, 1, 1.25, 1.5, 2].includes(scale)) return;
    this.setState(kind === "signs" ? { signSpriteScale: scale } : { objectSpriteScale: scale }, () => { void this.applyMapFeatureSpriteScale(kind); });
  };

  private async applyMapFeatureSpriteScale(kind: 'signs' | 'objects') {
    await this._detectionLayers.applyAppearance(kind);
  }

  private initMapillaryTrafficSignsLayer() { this._detectionLayers.initialize('signs'); }
  private toggleMapillaryTrafficSigns = async () => {
    const next = !this.state.trafficSignsActive;
    this.setState({ trafficSignsActive: next, signSpritesStatus: next ? 'loading' : 'idle' }, () => { if (!next) this.clearSelectedMapFeature("signs"); void this.syncMapFeatureCoverage("signs"); this.syncDetectionLayerAvailability(); });
  };

  /*
        Initializes the Mapillary Objects Layer Layer
        * Creates a Object Layer from the Mapillary tiles API
        * Detection tile resources are owned by DetectionLayerController
    */
  private initMapillaryObjectsLayer() { this._detectionLayers.initialize('objects'); }
  private toggleMapillaryObjects = async () => {
    const next = !this.state.objectsActive;
    this.setState({ objectsActive: next, objectSpritesStatus: next ? 'loading' : 'idle' }, () => { if (!next) this.clearSelectedMapFeature("objects"); void this.syncMapFeatureCoverage("objects"); this.syncDetectionLayerAvailability(); });
  };

  private toggleQualityView = async () => {
    const newActive = !this.state.qualityViewActive;
    this.setState({ qualityViewActive: newActive, selectedQualityBand: newActive ? this.state.selectedQualityBand : null }, async () => {
      // Sequence-level quality_score exists from zoom 6, but the image
      // layer (and therefore per-image band precision) only renders at
      // ZOOM.TILE_FETCH (14). Below that, bands reflect sequence averages
      // only, hint at this rather than claim a hard visual threshold,
      // since ArcGIS VectorTileLayer has no queryRenderedFeatures to
      // measure actual on-screen band diversity.
      if (newActive && this.state.jimuMapView && this.state.jimuMapView.view.zoom < ZOOM.TILE_FETCH) {
        this.showZoomWarning("Quality bands are based on sequence-level averages until you zoom in further.", 0);
      } else if (!newActive) {
        this.clearZoomWarning();
      }

      if (this.state.turboModeActive) { await this.enableTurboCoverageLayer(); return; }
      if (!this.state.tilesActive) return; // layer not on map, nothing to rebuild

      let creatorId: number | undefined;
      const username = this.state.turboFilterUsername?.trim() || this.props.config.turboCreator;
      if (username) {
        creatorId = (await this.getUserIdFromUsername(username)) || undefined;
      }

      this.rebuildCoverageLayer(
        creatorId,
        this.state.turboFilterStartDate || undefined,
        this.state.turboFilterEndDate || undefined,
        this.state.turboFilterIsPano,
        newActive,
        newActive ? this.state.selectedQualityBand : null,
      );
    });
  };
  /** Restore the widget layer ordering without replacing unrelated layers on the shared map. */
  private enforceMapillaryLayerOrder(view?: __esri.MapView | __esri.SceneView) {
    const targetView = view ?? this.state.jimuMapView?.view;
    if (!targetView?.map) return;
    const report = this._sequenceDiagnostics?.frameAction;
    report?.('layerOrder');
    const order = () => orderCoverageLayers(targetView.map, () => {
      const overlay = this._activeSequenceOverlay;
      return overlay?.view === targetView ? overlay.layer : undefined;
    }, report ? () => report('layerReorder') : undefined);
    const measure = this._sequenceDiagnostics?.measureSync;
    if (measure) measure('orderLayers', order);
    else order();
  }

  // #endregion COVERAGE LAYERS

  // #region SHARE & EXPORT
  /** Copy image coordinates with validation, browser fallback and user feedback. */
  private copyImageCoordinates = async (latitude: number, longitude: number) => {
    return copyCoordinates(latitude, longitude, message => this.showToast(message));
  };

  private copyShareLink = async () => {
    if (!this.state.imageId) return;
    this.updateUrlWithCurrentImage(this.state.imageId);
    await copyBrowserShareLink(this._browserShareLinkHost, url=>applySharedComparison(url));
  };

  private addComparisonToWorkspace = (comparison: SharedComparison, point: {lon:number;lat:number}, title: string, description: string): boolean => {
    if (this.props.config.hideShareButton || this.state.imageId !== comparison.imageId || !validDetectionNoteLocation(point) ||
        this.state.pendingFieldNote || this.state.detectionWorkspaceDraft || this._detectionWorkspaceMarkerOwner || this.state.detectionNoteCapturing) return false;
    this.dismissViewerDetection();
    const requestId = crypto.randomUUID();
    this._detectionWorkspaceMarkerOwner = requestId;
    this.drawPendingNoteGraphic(point.lon, point.lat);
    this.setState({ detectionWorkspaceDraft: { ...point, requestId, comparison, title, description, imageId: comparison.imageId },
      fieldNotesListOpen: true, nearbyStripOpen: false });
    return true;
  };

  private copyComparisonLink = async (comparison: SharedComparison) => {
    if (this.props.config.hideShareButton || this.state.imageId !== comparison.imageId) return false;
    this.updateUrlWithCurrentImage(comparison.imageId);
    let copied = false;
    await copyBrowserShareLink({ ...this._browserShareLinkHost,
      onCopied: () => { copied = true; },
      onFailure: () => {},
    }, url=>applySharedComparison(url, comparison));
    return copied;
  };

  /** Keep browser copying separate from the existing toast markup and wording. */
  private readonly _browserShareLinkHost: BrowserShareLinkHost = {
    getWindow: () => window,
    getClipboard: () => navigator.clipboard,
    getDocument: () => document,
    onCopied: method => {
      if (method === "clipboard") {
        this.showToast(
          <span style={navigationFeedbackStyle()}>
            <Icons.Check size={14} />  {this._t('appLinkCopiedToClipboard')} </span>,
        );
      } else this.showToast(this._t('appLinkCopiedToClipboard2'));
    },
    onFailure: () => this.showToast(this._t('appCouldNotCopyPleaseCopyFromAddressBar')),
    onError: error => console.error("Error generating link:", error),
  };

  /** Restore a shared link only after React, the view and ArcGIS modules are ready.
   * Coverage initializes independently so long sequence routes cannot block tiles.
   * The originating setup revision prevents stale views from owning restoration.
   */
  private async restoreSharedStateWhenReady(view: __esri.MapView | __esri.SceneView, current: () => boolean) {
    return restoreSharedStateWhenReady(view, current, {
      restored: () => this._sharedStateRestoreComplete,
      modules: () => this.ensureArcGISModules(),
      restore: () => this.checkUrlForSharedState(current),
      warn: error => console.warn("[MapView] Shared-link initialization failed:", error),
    });
  }

  // Helper method to handle the shared URL
  private checkUrlForSharedState = async (isStartupCurrent: () => boolean = () => true) => {
    const sharedView = this.state.jimuMapView?.view;
    if (!sharedView?.map || sharedView.destroyed) return;
    const sharedMap = sharedView.map;
    const startupClickRevision = this._mapClickRevision;
    const current = () => this._mapClickRevision === startupClickRevision && isStartupCurrent() && this.state.jimuMapView?.view === sharedView &&
      sharedView.map === sharedMap && !sharedView.destroyed && this.props.state !== 'CLOSED' && this.props.visible !== false &&
      (!this._currentImagePresentation || this._currentImagePresentation.owns(sharedMap));
    if (!current()) return;
    // 1. Get the query string.
    // We attempt to read the PARENT window (the main browser URL),
    // because the widget runs in an iframe and its own URL won't have the params.
    const params = this._startupUrlParameters || readSharedLinkParameters();

    const sharedId = params.get(SHARE_PARAMS.IMAGE_ID);

    // MAP VIEW TYPE CHECK AND SWITCH
    const targetMapType = params.get(SHARE_PARAMS.MAP_TYPE); // '2d' or '3d'

    if ((targetMapType === "2d" || targetMapType === "3d") && sharedView.type !== targetMapType && !this._hasAttemptedMapSwitch) {
      this._hasAttemptedMapSwitch = true;
      const mapWidgetId = this.state.jimuMapView?.mapWidgetId;
      try {
        const manager = MapViewManager.getInstance();
        if (mapWidgetId) await switchSharedMapView(() => manager.getJimuMapViewGroup(mapWidgetId), targetMapType, current);
      } catch (error) {
        if (current()) console.warn("Could not auto-switch map view:", error);
      }
      // The replacement view owns restoration once Experience Builder activates it.
      if (!current()) return;
    }

    const readNumber = (key: string): number | undefined => {
      const value = params.get(key)?.trim();
      if (!value) return undefined;
      const number = Number(value);
      return Number.isFinite(number) ? number : undefined;
    };
    const latitude = readNumber(SHARE_PARAMS.LAT);
    const longitude = readNumber(SHARE_PARAMS.LON);
    const savedCenter = latitude !== undefined && Math.abs(latitude) <= 90 &&
      longitude !== undefined && Math.abs(longitude) <= 180 ? [longitude, latitude] : undefined;
    const savedZoom = readNumber(SHARE_PARAMS.ZOOM);
    const tilt = readNumber(SHARE_PARAMS.MAP_TILT);
    const orientation = {
      heading: readNumber(SHARE_PARAMS.MAP_HEADING),
      tilt: tilt !== undefined && tilt >= 0 && tilt <= 180 ? tilt : undefined,
      rotation: readNumber(SHARE_PARAMS.MAP_ROTATION),
      cameraPose: targetMapType === "3d" ? params.get(SHARE_PARAMS.MAP_CAMERA) : null,
    };

    let imageCoordinates: number[] | undefined;
    let restoredCenter: URLSearchParams | undefined;
    // Keep image restoration independent of the map. A pan retires only the camera.
    let navigated = !!sharedView.interacting;
    const cameraCurrent = () => current() && !navigated && !sharedView.interacting;
    const navigation = (savedCenter || sharedId) && sharedView.watch?.("interacting", (active: boolean) => {
      if (active) navigated = true;
    });
    const restoreCamera = async (center: number[], zoom: number, instant: boolean) => {
      if (!cameraCurrent() || !Number.isFinite(zoom) || !this.ArcGISModules) return;
      this._isFlyInActive = true;
      try {
        const { Point } = this.ArcGISModules;
        await restoreSharedMapCamera(sharedView, center, orientation, zoom, properties => new Point(properties), cameraCurrent, instant);
        if (cameraCurrent() && savedCenter && (!targetMapType || targetMapType === sharedView.type)) restoredCenter = params;
      } catch (error) {
        if (cameraCurrent() && (error as any)?.name !== "AbortError") console.warn("[MapView] Could not restore the shared viewport:", error);
      }
    };
    try {
      const initialCamera = savedCenter ? restoreCamera(savedCenter, savedZoom ?? sharedView.zoom, true) : undefined;
      if (sharedId) {
        this.log("Shared Mapillary ID found:", sharedId);
        this.setState({ isSharedState: true });
        const bearing = readNumber(SHARE_PARAMS.BEARING) ?? 0;

        try {
          const response = await graphRequest('click', `${GRAPH_API.BASE}/${sharedId}?fields=sequence,geometry`, {
            headers: { Authorization: `OAuth ${this.accessToken}` },
          });
          if (!current()) return;
          if (response.ok) {
            const data = await response.json();
            if (!current()) return;
            const coordinates = data.geometry?.coordinates;
            if (Array.isArray(coordinates) && Number.isFinite(coordinates[0]) && Number.isFinite(coordinates[1])) {
              imageCoordinates = coordinates;
            }
            if (data.sequence && imageCoordinates) {
              this._isFlyInActive = true;
              this._sharedStartupImageId = String(sharedId);
              this._sharedStartupBearing = bearing;
              this._lastBearing = bearing;
              await this.loadSequenceById(data.sequence, sharedId);
              const imageCurrent = () => current() && String(this.state.imageId) === String(sharedId);
              if (imageCurrent()) {
                await restoreSharedViewerBearing(sharedId, imageCoordinates, bearing, this._sharedViewerBearingHost, imageCurrent);
                if (imageCurrent()) this.refreshActivePulseAnchor(sharedView);
              }
            }
          }
        } catch (error) {
          if (current() && (error as any)?.name !== "AbortError") console.error("Failed to load shared imagery", error);
        }
      }

      if (!current()) return;
      if (initialCamera) await initialCamera;
      else if (imageCoordinates) await restoreCamera(imageCoordinates, savedZoom ?? 19, false);
      if (current() && sharedId && String(this.state.imageId) === String(sharedId)) {
        this.refreshActivePulseAnchor(sharedView);
        this.requestConeRedraw(sharedView);
      }
    } catch (error) {
      if (current() && (error as any)?.name !== "AbortError") console.warn("[MapView] Could not restore the shared viewport:", error);
    } finally {
      if (navigation) navigation.remove();
      if (current()) {
        this._sharedStartupImageId = null;
        this._sharedStartupBearing = null;
        this._isFlyInActive = false;
      }
    }
    if (current()) {
      this._sharedStateRestoreComplete = true;
      if (this.state.showIntro) this.checkFiltersLoaded();
      this.syncMapLegendLayer();
      // If a requested map switch was unavailable, initialize the surviving view.
      // An existing coverage request already owns initialization for the target view.
      if (!this._turboAbortController || this._turboAbortController.signal.aborted) {
        this.ensureAlwaysOnCoverageLayer();
        if (this.state.turboModeActive) void this.enableTurboCoverageLayer();
      }
      this.updateUrlWithCurrentImage(this.state.imageId ?? undefined, undefined, undefined, navigated ? undefined : restoredCenter);
    }
  };

  /**
   * Export enabled traffic-sign/object categories within the current geographic extent as GeoJSON.
   * Collect source tiles under an abortable export request; do not retain a viewport FeatureLayer.
   * Ignore a completed download if its originating view has been replaced.
   */
  private downloadCurrentFeatures = async () => {
    const view = this.state.jimuMapView?.view;
    if (!view || this.state.mapFeatureExportLoading) return;
    const kinds: ("signs" | "objects")[] = [];
    if (this.state.trafficSignsActive) kinds.push("signs");
    if (this.state.objectsActive) kinds.push("objects");
    if (!kinds.length) return;
    const extent = view.extent;
    const geographic = extent?.spatialReference?.isGeographic ? extent : extent?.spatialReference?.isWebMercator ? webMercatorUtils.webMercatorToGeographic(extent) as __esri.Extent : null;
    if (!geographic) { this.showZoomWarning("Map bounds are unavailable for export. Use a geographic or Web Mercator map.", 5000); return; }
    if (geographic.xmax - geographic.xmin >= 180) { this.showZoomWarning("Zoom closer before exporting this area.", 5000); return; }
    const wrap = (lon: number) => ((lon + 180) % 360 + 360) % 360 - 180;
    const boxes = turboFootprintBboxes([{ lon: wrap(geographic.xmin), lat: geographic.ymin }, { lon: wrap(geographic.xmax), lat: geographic.ymax }]);
    this._mapFeatureExportAbort?.abort();
    const controller = new AbortController(); this._mapFeatureExportAbort = controller;
    this.setState({ mapFeatureExportLoading: true });
    let url: string | null = null;
    try {
      const blob = await this.collectMapFeatureExport(boxes, kinds, controller.signal);
      if (controller.signal.aborted || this.state.jimuMapView?.view !== view) return;
      url = URL.createObjectURL(blob);
      const anchor = document.createElement("a"); anchor.href = url;
      anchor.download = `mapillary_${kinds.join("-")}_bbox_${Date.now()}.geojson`;
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
    } catch (error) {
      if (!controller.signal.aborted) this.showZoomWarning((error as Error).message || "Export failed. Try again.", 6000);
    } finally {
      if (url) { const downloadUrl = url; setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000); }
      if (this._mapFeatureExportAbort === controller) { this._mapFeatureExportAbort = null; this.setState({ mapFeatureExportLoading: false }); }
    }
  };

  /**
   * Fetches the high-resolution (2048px) image URL for the current image
   * and triggers a browser download.
   */
  private downloadActiveImage = async () => {
    const { imageId, sequenceImages } = this.state;
    if (!imageId) return;

    this.setState({ isDownloading: true });

    try {
      const downloaded = await downloadImageFile(imageId, sequenceImages, this.accessToken, GRAPH_API.BASE);
      if (!downloaded) {
        this.showToast(
          <span style={navigationFeedbackStyle()}>
            <Icons.Warning size={14} />  {this._t('appHighResolutionImageNotAvailable')} </span>,
        );
        return;
      }

      this.showToast(
        <span style={navigationFeedbackStyle()}>
          <Icons.Download size={14} />  {this._t('appImageDownloaded')} </span>,
      );
    } catch (err) {
      console.error("Failed to download image:", err);
      this.showToast(
        <span style={navigationFeedbackStyle()}>
          <Icons.Warning size={14} />  {this._t('appDownloadFailed')} </span>,
      );
    } finally {
      this.setState({ isDownloading: false });
    }
  };
  // #endregion SHARE & EXPORT

  // #region TURBO MODE

  /** Native coverage at every zoom; local decoding supports picking without replacing tile circles. */
  private async enableTurboCoverageLayer(forceUsernameFilter?: string) {
    const view = this.state.jimuMapView?.view;
    if (!this.state.turboModeActive || !view?.map || !this.canInitializeCoverage(view)) return;
    // Startup and stationary callbacks must not cancel the same unfinished style.
    // Creator resolution belongs to that task; key by its input, not its result.
    const key = JSON.stringify({
      ...this.getTurboFilters(), creatorId: undefined,
      username: (forceUsernameFilter ?? (this.state.turboFilterUsername || this.props.config.turboCreator || "")).trim(),
      colorByDate: !!this.state.turboColorByDate, token: this.accessToken
    });
    const pending = this._turboCoveragePending;
    if (pending && pending.view === view && pending.map === view.map && pending.key === key &&
      !pending.controller.signal.aborted) return pending.promise;
    this._turboAbortController?.abort();
    this._sharedTileRequests?.clearHandoffs();
    this._turboHoverPickAbort?.abort();
    this.clearTurboHoverDetails();
    this._turboClickPickAbort?.abort();
    const controller = new AbortController();
    this._turboAbortController = controller;
    const requestId = ++this._turboRequestCount;
    const map = view.map;
    const current = () => !!view && !!map && !controller.signal.aborted &&
      requestId === this._turboRequestCount && this.state.turboModeActive &&
      this.canInitializeCoverage(view) && view.map === map && !view.destroyed;
    const attached = () => {
      const layer = this.turboCoverageLayer;
      return !!layer && !layer.destroyed && map?.findLayerById(LAYER_IDS.COVERAGE_VT) === layer;
    };
    this.beginTurboLoading(requestId);
    const task = this._turboLoadTask.then(async () => {
      let loaded = false;
      try {
        if (!current()) return;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            await this.loadTurboCoverageLayer(forceUsernameFilter, requestId, controller);
            loaded = current() && attached();
            break;
          } catch (error) {
            const name = (error as any)?.name;
            // A current layer-view creation can abort during startup. Retry once;
            // detached layers and superseded views are owned by their newer request.
            if (attempt === 0 && current() && attached() &&
              (name === "AbortError" || name === "view:no-layerview-for-layer")) {
              this._loadedTurboFiltersKey = "";
              continue;
            }
            throw error;
          }
        }
      } catch (err) {
        if (current()) {
          console.warn("[Turbo] Coverage load failed", err);
          this.updateTurboPickWarning(this._t('appCoverageCouldNotLoadCheckYourConnectionAndChoose'), "retry");
        }
      } finally {
        if (requestId === this._turboRequestCount) {
          this.finishTurboLoading();
          if (loaded && current() && attached()) {
            if (this._turboPickWarning && this._turboPickWarning === this._t('appCoverageCouldNotLoadCheckYourConnectionAndChoose')) {
              this.updateTurboPickWarning();
            }
            this.showTurboInteractionHelp();
            this._coverageHoverResume?.ready(view, requestId);
          }
        }
      }
    });
    this._turboLoadTask = task;
    this._turboCoveragePending = { view, map, key, controller, promise: task };
    try { await task; }
    finally {
      if (this._turboCoveragePending?.promise === task) this._turboCoveragePending = null;
    }
  }

  /** Delay the passive status so fast coverage transitions do not flash. */
  private beginTurboLoading(requestId: number) {
    if (this._turboLoadingTimer) clearTimeout(this._turboLoadingTimer);
    this.setState({ turboLoading: true });
    this._turboLoadingTimer = setTimeout(() => {
      this._turboLoadingTimer = null;
      if (requestId === this._turboRequestCount && this.state.turboModeActive) this.setState({ turboUpdatingVisible: true });
    }, 300);
  }

  /** Cancel the passive loading timer and clear coverage busy feedback; callers own request-validity checks. */
  private finishTurboLoading() {
    if (this._turboLoadingTimer) clearTimeout(this._turboLoadingTimer);
    this._turboLoadingTimer = null;
    this.setState({ turboLoading: false, turboUpdatingVisible: false });
  }

  /** Keep ArcGIS view/layer selection here; readiness resources belong to coverage. */
  private waitForTurboCoverageReady(view: __esri.MapView | __esri.SceneView, layer: __esri.VectorTileLayer, signal: AbortSignal): Promise<void> {
    return waitForCoverageReady(view, layer, signal);
  }

  /** Stable highlights: cached decoded geometry in 2D, fixed native terrain styles in 3D. */
  private bindTileSequenceHighlights(view: __esri.MapView | __esri.SceneView, styles: any[]) {
    const layers: Partial<Record<'selected' | 'hover', __esri.GraphicsLayer>> = {};
    const visibleTiles = (): [number, number, number][] => {
      const extent = view.extent;
      const geo = extent?.spatialReference?.isGeographic ? extent
        : extent?.spatialReference?.isWebMercator ? webMercatorUtils.webMercatorToGeographic(extent) as __esri.Extent : null;
      if (!geo || view.zoom < 6) return [];
      const wrap = (lon: number) => ((lon + 180) % 360 + 360) % 360 - 180;
      const boxes: TurboBbox[] = geo.xmax - geo.xmin >= 180 ? [[-180, geo.ymin, 180, geo.ymax]]
        : turboFootprintBboxes([{ lon: wrap(geo.xmin), lat: geo.ymin }, { lon: wrap(geo.xmax), lat: geo.ymax }]);
      const tiles: [number, number, number][] = [];
      const zoom = Math.max(6, Math.min(14, Math.floor(view.zoom)));
      for (const box of boxes) for (const tile of turboTiles(box, zoom)) {
        tiles.push(tile); if (tiles.length >= 64) break;
      }
      return tiles.slice(0, 64);
    };
    const diagnostics = this._sequenceDiagnostics;
    const native = view.type === '3d' ? new NativeTileHighlightCache<__esri.VectorTileLayer>({
      get measureHighlight() { return diagnostics?.measureHighlight; },
      get deferHoverDestroy() { return diagnostics?.deferHoverDestroy; },
      openingImage: () => this.state.isLoading || this._imageryOpeningRequest != null,
      shown: role => this._sequenceDiagnostics?.frameAction?.(role === 'hover' ? 'hoverLayerShown' : 'selectedLayerShown'),
      deferredHover: () => this._sequenceDiagnostics?.frameAction?.('nativeHoverDeferred'),
      create: (style, id) => new this.ArcGISModules.VectorTileLayer({ style, id, listMode: 'hide' }),
      attach: layer => {
        const index = nativeHighlightIndex(view.map, this.turboCoverageLayer, layer.id.startsWith('mapillary-cached-selected-'));
        this._sequenceDiagnostics?.frameAction?.('nativeAttach');
        const measure = this._sequenceDiagnostics?.measureSync;
        if (measure) measure('attachHighlight', () => view.map.add(layer, index));
        else view.map.add(layer, index);
        this.enforceMapillaryLayerOrder(view);
      },
      remove: layer => {
        if (view.map?.layers.includes(layer)) {
          this._sequenceDiagnostics?.frameAction?.('nativeRemove');
          const measure = this._sequenceDiagnostics?.measureSync;
          if (measure) measure('removeHighlight', () => view.map.remove(layer));
          else view.map.remove(layer);
        }
      },
    }, { version: 8, sources: { turbo: { type: 'vector', tiles: [`${TILE_URLS.COVERAGE}?access_token=${this.accessToken}`], minzoom: 0, maxzoom: 14 } }, layers: styles }, 80) : null;
    const selectedVisible = () => this.explorerLayerVisible('sequence');
    native?.setSelectedVisible(selectedVisible());
    this._nativeHighlightCache = native;
    this._nativeSequenceSelection.bind({
      selectedNavigation: view.type === '2d' && typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('mlyNavHighlight') !== '0' ? {
          moving: () => !view.stationary || view.interacting,
          watch: listener => {
            const handle = view.watch(['stationary', 'interacting'], listener);
            return () => handle.remove();
          },
          reconcile: () => {
            if (this.state.jimuMapView?.view === view) this.updateNativeSequenceSelection();
          }
        } : undefined,
      setSelectedVisible: visible => {
        native?.setSelectedVisible(visible);
        if (layers.selected) layers.selected.visible = visible;
      },
      native: native ? (role, id) => native.show(role, id) : undefined,
      // Reuse resident indexes before a long scan evicts them. Keep cold tiles last.
      orderTiles: tiles => {
        const cached = new Map(this._turboTileCache.snapshot());
        const rank = ([x, y, z]: [number, number, number]) => {
          const buffer = cached.get(`${z}/${x}/${y}`);
          return buffer ? (this._sequenceTileIndex.has(buffer) ? 2 : 1) : 0;
        };
        return tiles.slice().sort((a, b) => rank(b) - rank(a));
      },
      tiles: visibleTiles, zoom: () => view.zoom, resolution: () => view.type === '2d' ? view.resolution : NaN,
      rotation: () => view.type === '2d' ? view.rotation : 0, styles,
      load: (tile, signal, role) => {
        const revision = this._turboRequestCount, token = this.accessToken;
        const owner = this._turboAbortController;
        // Share only raw bytes. An obsolete highlight never retains its graphics or index task.
        return this.getTurboTileBuffer(tile, signal, false, () =>
          view.type === '2d' && !view.destroyed && view.stationary !== false &&
          this.state.jimuMapView?.view === view && this.state.turboModeActive &&
          this.turboCoverageLayer?.visible === true && this.accessToken === token &&
          this._turboRequestCount === revision && !owner?.signal.aborted,
          false, false, role === 'hover' ? 'hoverHighlight' : 'selectedHighlight');
      },
      decode: buffer => new VectorTile(new Pbf(new Uint8Array(buffer))),
      index: (buffer, signal, decode, role) => this.getSequenceTileIndex(buffer, signal, true, decode, role === 'hover' ? 'hoverHighlight' : 'selectedHighlight'),
      create: properties => new this.ArcGISModules.Graphic(properties),
      symbol: ({ type, ...properties }) => this.ArcGISModules.SimpleMarkerSymbol ? new this.ArcGISModules.SimpleMarkerSymbol(properties) : { type, ...properties },
      replace: (role, graphics) => {
        if (this.state.jimuMapView?.view !== view || view.destroyed) return;
        let layer = layers[role];
        if (!layer && graphics.length) {
          layer = layers[role] = new this.ArcGISModules.GraphicsLayer({
            id: `mapillary-tile-${role}`, title: `Mapillary ${role} sequence`, listMode: 'hide',
            visible: role === 'hover' || selectedVisible(),
            elevationInfo: { mode: 'on-the-ground' }
          });
          const baseIndex = this.turboCoverageLayer ? view.map.layers.indexOf(this.turboCoverageLayer) : -1;
          const hoverIndex = view.map.layers.indexOf(layers.hover as __esri.GraphicsLayer);
          view.map.add(layer, role === 'selected' && hoverIndex >= 0 ? hoverIndex + 1 : baseIndex < 0 ? undefined : baseIndex + 1);
        }
        if (!layer) return;
        // Preserve Graphic instances and GPU buffers when the visible set is unchanged.
        const wanted = new Set(graphics);
        const previous = layer.graphics.toArray(), existing = new Set(previous);
        const removed = previous.filter(graphic => !wanted.has(graphic));
        const added = graphics.filter(graphic => !existing.has(graphic));
        if (removed.length || added.length) this._sequenceDiagnostics?.frameAction?.(role === 'hover' ? 'hoverGraphics' : 'selectedGraphics', removed.length + added.length);
        const measure = this._sequenceDiagnostics?.measureSync;
        if (removed.length) {
          if (measure) measure('removeGraphics', () => layer.removeMany(removed));
          else layer.removeMany(removed);
        }
        if (added.length) {
          if (measure) measure('addGraphics', () => layer.addMany(added));
          else layer.addMany(added);
          if (role === 'hover' && view.type === '2d') this._sequenceDiagnostics?.hoverStages?.added();
        }
      },
      dispose: () => {
        if (this._nativeHighlightCache === native) this._nativeHighlightCache = null;
        native?.dispose();
        for (const layer of Object.values(layers)) if (layer) { view.map?.remove(layer); layer.destroy(); }
      },
      warn: error => console.warn('[Mapillary] Tile highlight failed:', error),
    });
  }

  private changeTravelMethod = (onFoot: boolean | undefined) => {
    if (this.state.turboFilterOnFoot === onFoot) return;
    this.setState({ turboFilterOnFoot: onFoot }, () => { void this.enableTurboCoverageLayer(); });
  };

  private _organizationNames: OrganizationNameLookup | null = null;
  private _organizationNameRevision = 0;
  private _organizationNameDisposed = false;
  private _organizationNameTimer: ReturnType<typeof setTimeout> | null = null;

  private scheduleOrganizationName() {
    ++this._organizationNameRevision;
    if (this._organizationNameTimer !== null) clearTimeout(this._organizationNameTimer);
    this._organizationNameTimer = setTimeout(() => {
      this._organizationNameTimer = null;
      void this.updateOrganizationName();
    }, 300);
  }

  /** Names are presentation metadata; coverage continues using the numeric ID. */
  private async updateOrganizationName() {
    const revision = ++this._organizationNameRevision;
    const id = this.getTurboOrganizationId();
    if (this._organizationNameDisposed) return;
    if (id === undefined || id < 1) {
      if (this.state.organizationName) this.setState({ organizationName: null });
      return;
    }
    this._organizationNames ??= new OrganizationNameLookup((input, init) => graphRequest('metadata', String(input), init));
    const name = await this._organizationNames.resolve(String(id), this.accessToken);
    if (this._organizationNameDisposed || revision !== this._organizationNameRevision || this.getTurboOrganizationId() !== id) return;
    const next = name ? { id: String(id), name } : null;
    if (this.state.organizationName?.id !== next?.id || this.state.organizationName?.name !== next?.name) {
      this.setState({ organizationName: next });
    }
  }

  private getOrganizationDisplayName(): string | undefined {
    return this.state.organizationName?.id === String(this.getTurboOrganizationId()) ? this.state.organizationName.name : undefined;
  }

  private getTurboOrganizationId(): number | undefined {
    return organizationFilterId(this.props.config.turboOrganization || this.state.turboFilterOrganization);
  }

  /** Invalidate consumers immediately; raw tile and spatial-index caches remain reusable. */
  private resetOrganizationSelection() {
    this._turboAbortController?.abort();
    ++this._turboRequestCount;
    this._sharedTileRequests?.clearHandoffs();
    this._turboHoverPickAbort?.abort();
    this._turboClickPickAbort?.abort();
    this._coverageFrameLookup?.clear();
    this.clearTurboHover();
    this.clearTurboHoverDetails();
    this.finishTurboLoading();
    this.setState({ coverageFrameResolving: false });
  }

  private changeCoverageOrganization = (value: string, immediate = false) => {
    if (this.props.config.turboOrganization) return;
    this.resetOrganizationSelection();
    this.setState({ turboFilterOrganization: value }, () => {
      this.debouncedTurboFilter.cancel?.();
      if (immediate) void this.enableTurboCoverageLayer();
      else this.debouncedTurboFilter();
    });
  };

  private getTurboFilters(): TurboFilters {
    return {
      qualityActive: !!this.state.qualityViewActive,
      qualityBand: this.state.qualityViewActive ? this.state.selectedQualityBand : null,
      creatorId: this._turboCreatorId,
      organizationId: this.getTurboOrganizationId(),
      startTime: this.state.turboFilterStartDate ? new Date(this.state.turboFilterStartDate).getTime() : undefined,
      endTime: this.state.turboFilterEndDate ? new Date(this.state.turboFilterEndDate).getTime() : undefined,
      isPano: this.state.turboFilterIsPano,
      onFoot: this.state.turboFilterOnFoot,
      selectedYear: this.state.turboColorByDate ? this.state.selectedTurboYear : undefined,
    };
  }

  /** Replace or restyle native coverage for the active filters and view; preserve request identity across asynchronous SDK work. */
  private async loadTurboCoverageLayer(forceUsernameFilter: string | undefined, requestId: number, controller: AbortController) {
    const jmv = this.state.jimuMapView;
    const view = jmv?.view;
    if (!view?.map || view.destroyed || !this.canInitializeCoverage(view)) return;
    const map = view.map;
    const current = () => !controller.signal.aborted && requestId === this._turboRequestCount && this.canInitializeCoverage(view) && view.map === map && !view.destroyed;
    // Config and stationary callbacks also enter here before the active view is ready.
    await view.when();
    if (!current()) return;
    await this.ensureArcGISModules();
    if (!current()) return;
    const username = (forceUsernameFilter ?? (this.state.turboFilterUsername || this.props.config.turboCreator || "")).trim();
    const creatorId = username ? await this.getUserIdFromUsername(username) : undefined;
    if (!current()) return;
    if (username && !creatorId) this.showZoomWarning(`User '${username}' not found.`, 3000);
    // Invalid identities match no features; never restore unfiltered coverage.
    this._turboCreatorId = username && !creatorId ? -1 : creatorId ?? undefined;
    if (this.getTurboOrganizationId() === -1) this.showZoomWarning("Enter a valid numeric organization ID.", 3000);
    const filters = this.getTurboFilters();
    const colorByDate = !!this.state.turboColorByDate;
    const sceneQuality = view.type === '3d' && !!filters.qualityActive;
    const qualityLayers = filters.qualityActive ? this.state.qualityLayers ?? 'both' : undefined;
    const key = JSON.stringify({ ...filters, qualityLayers, colorByDate, points: "native", ...(sceneQuality ? { sceneQuality } : {}) });
    let layer = view.map.findLayerById(LAYER_IDS.COVERAGE_VT) as __esri.VectorTileLayer | undefined;
    if (layer?.destroyed) { view.map.remove(layer); layer = undefined; }
    // Retire layers created by older hybrid builds; native circles never hand off to Graphics.
    for (const id of [LAYER_IDS.TURBO_COVERAGE, TURBO_LIMITS.closeLayerId]) {
      const legacy = map.findLayerById(id);
      if (legacy) { map.remove(legacy); legacy.destroy(); }
    }
    const changedLayer = this.turboCoverageLayer !== layer;

    if (!layer) {
      layer = this.coverageLayerForView(view);
      this._turboCoverageAdded = true;
    }
    this.syncExplorerLayerControls(view);
    if (changedLayer || !this._turboCoverageOriginalStyle) {
      this._turboCoverageOriginalStyle = layer === this.mapillaryVTLayer && this._mapillaryCoverageStyle
        ? this._mapillaryCoverageStyle
        : typeof (layer as any).getStyle === "function" ? await (layer as any).getStyle() : (layer as any).style;
      if (!current()) return;
    }
    // Year colors need no viewport scan: use Mapillary's capture-year range.
    const years = colorByDate ? Array.from({ length: new Date().getFullYear() - 2007 + 1 }, (_, i) => String(2007 + i)) : [];
    this.turboCoverageLayer = layer;
    const baseStyle = turboTileStyle(`${TILE_URLS.COVERAGE}?access_token=${this.accessToken}`, filters, colorByDate, years, YEAR_COLOR_PALETTE, false, sceneQuality);
    const style = qualityLayers ? visibleQualityStyle(baseStyle, qualityLayers) : baseStyle;
    const attachmentCause = changedLayer || !this._loadedTurboFiltersKey ? 'nativeInitial'
      : this._loadedTurboFiltersKey !== key ? 'nativeFilterChange' : undefined;
    if (changedLayer || this._loadedTurboFiltersKey !== key) {
      // loadStyle may complete after cancellation. Invalidate before awaiting so
      // the next request cannot mistake the previous committed style for this one.
      this._loadedTurboFiltersKey = "";
      this._nativeSequenceSelection.detach();
      const measure = this._sequenceDiagnostics?.measureSync;
      const coverageLayer = layer;
      const rendered = filters.qualityActive ? regionalQualityStyle(style, 'turbo-sequences-unscored') : style;
      if (measure) await measure('coverageStyle', () => coverageLayer.loadStyle(rendered as any));
      else await coverageLayer.loadStyle(rendered as any);
      if (!current()) return;
      this.bindTileSequenceHighlights(view, style.layers);
      this.updateNativeSequenceSelection();
    }
    // Native tiles can keep drawing while the decoded coverage picker is already usable.
    const timing = this._sequenceDiagnostics?.reportRegionalTiming;
    const attachStart = timing ? performance.now() : 0;
    await waitForCoverageReady(view, layer, controller.signal, 'attached', layerView => {
      if (!current()) return;
      timing?.('nativeAttach', performance.now() - attachStart);
      if (this._freezeMode === 'nativeOff' && view.type === '2d') {
        const read = hideTrialCoverage(layerView, controller.signal);
        this._freezeLayer = read;
        controller.signal.addEventListener('abort', () => {
          if (this._freezeLayer === read) this._freezeLayer = undefined;
        }, { once: true });
      }
      const loading = () => layerView.updating && layer.visible && current();
      this._nativeCoverageLoading = loading;
      const introCoverageAttached = () => current() && !layer.destroyed &&
        map.findLayerById(LAYER_IDS.COVERAGE_VT) === layer && layer.visible;
      if (this.state.showIntro) {
        this._introCoverageAttached = introCoverageAttached;
        this.checkFiltersLoaded();
        controller.signal.addEventListener("abort", () => {
          if (this._introCoverageAttached === introCoverageAttached) this._introCoverageAttached = undefined;
        }, { once: true });
      }
      const prefetchEnabled = this._coverageTilePrefetch.enabled;
      let earlySpent = false;
      const coveragePlan = () => {
        const target = this._coverageTilePrefetch.target?.(view, performance.now());
        const aimed = target && view.toMap(target);
        if (aimed) this._sequenceDiagnostics?.reportPick?.('pointerPrefetch');
        const middle = view.toMap({ x: view.width / 2, y: view.height / 2 });
        const center = aimed || middle;
        return center ? centralCoverageTiles(center.longitude, center.latitude, view.zoom, ([x,y,z]) => {
          const key = `${z}/${x}/${y}`;
          return !!this._representativePickCache?.hasOrPending(`${x}/${y}/${z}/sequence`) ||
            (this._tileRequestToken === this.accessToken && !!this._turboTileCache.get(key)) ||
            this._sharedTileRequests.hasPending(`${this.accessToken}:${key}`);
        }, aimed && middle ? middle : undefined) : [];
      };
      const waitForNative = () => {
        if (earlySpent || !view.stationary || !layer.visible || view.zoom < 6 || view.zoom >= 14) return;
        this._coverageTilePrefetch.duringUpdate?.(() => {
          if (!current() || !layerView.updating || !view.stationary || view.interacting || !layer.visible ||
              view.zoom < 6 || view.zoom >= 14 || this.state.isLoading || this._backgroundRequests.foregroundBusy ||
              view.container?.ownerDocument?.visibilityState === 'hidden') return;
          const traffic = this._sharedTileRequests.scheduleStats;
          if (traffic.active || traffic.queued) return;
          const tile = coveragePlan().find(t => t[2] < 14);
          if (tile) earlySpent = true;
          return tile;
        }, (tile, signal) => this.getTurboTileBuffer(tile, signal, true, undefined, false, false, 'prefetch'), this._sequenceDiagnostics?.reportPick);
      };
      const schedulePrefetch = (stationary: boolean) => {
        if (!prefetchEnabled) return;
        if (!stationary || !current() || !layer.visible || view.zoom < 6 || view.zoom >= 14) {
          earlySpent = false;
          this._coverageTilePrefetch.clear();
          return;
        }
        if (layerView.updating) {
          this._sequenceDiagnostics?.reportPick?.('prefetchWaitingNative');
          waitForNative();
          return;
        }
        const budget = earlySpent ? 2 : 3;
        earlySpent = false;
        this._coverageTilePrefetch.schedule(() => {
          if (this._coverageTilePrefetch.mode === 'conservative' &&
              !this._coverageTilePrefetch.allowPlan(view, performance.now())) return [];
          if (layerView.updating || !current() || view.stationary === false || !layer.visible || view.zoom < 6 || view.zoom >= 14 || this.state.isLoading || this._backgroundRequests.foregroundBusy) return [];
          return coveragePlan().slice(0, budget);
        }, (tile, signal) => this.getTurboTileBuffer(tile, signal, true, undefined, false, false, 'prefetch'),
          () => !!this.state.isLoading || !!this._backgroundRequests.foregroundBusy,
          this._sequenceDiagnostics?.reportPick);
      };
      let updateStart = 0, visibleStart = 0;
      let visibleClock = this._sequenceDiagnostics?.visibleClock;
      let updateTiming = timing;
      let report = this._sequenceDiagnostics?.reportPick;
      // ArcGIS also signals stationary redraws. Keep raw activity for scheduling,
      // and only publish the delayed message for a changed coverage view.
      const footprint = () => {
        const e = view.extent;
        const camera = view.type === '3d' ? view.camera : undefined;
        return [view.zoom, view.width, view.height, e?.xmin, e?.ymin, e?.xmax, e?.ymax,
          camera?.heading, camera?.tilt, view.type === '2d' ? view.rotation : undefined].join('/');
      };
      let settledFootprint = footprint();
      let firstCause = layerView.updating ? attachmentCause : undefined;
      let cause = 'nativeStationary';
      let delayed = false, published = false, publishedQuality = false;
      const publishCoverageStatus = () => {
        if (this._sharedNotesDisposed) return;
        const updating = !!(delayed && current() && layer.visible);
        const coverageTilesUpdating = updating && cause !== 'nativeStationary';
        // A quality style can start drawing after attachment, with no camera change.
        // Keep stationary redraws quiet unless a preview is also pending.
        const qualityRedrawPending = updating && !!filters.qualityActive && cause === 'nativeStationary';
        if (published === coverageTilesUpdating && publishedQuality === qualityRedrawPending) return;
        published = coverageTilesUpdating;
        publishedQuality = qualityRedrawPending;
        this.setState({ coverageTilesUpdating, qualityRedrawPending });
      };
      const navigation = () => view.stationary === false || footprint() !== settledFootprint;
      watchCoverageTileUpdates(layerView, controller.signal, visible => {
        delayed = visible;
        if (visible && cause === 'nativeStationary' && navigation()) cause = 'nativeNavigation';
        if (visible && cause === 'nativeStationary') report?.('stationaryNoticeSkipped');
        publishCoverageStatus();
      }, () => {
        if (this.state.showIntro && introCoverageAttached()) this.checkFiltersLoaded();
      }, updating => {
        if (!current()) return;
        this._sequenceDiagnostics?.frameAction?.(updating ? 'coverageBusy' : 'coverageReady');
        if (updating) {
          cause = firstCause ?? (navigation() ? 'nativeNavigation' : 'nativeStationary');
          if (prefetchEnabled) {
            if (cause !== 'nativeStationary' || !layer.visible || !this._coverageTilePrefetch.protectRedraw?.())
              this._coverageTilePrefetch.clear('prefetchYieldNative');
            waitForNative();
          }
          firstCause = undefined;
          updateTiming = this._sequenceDiagnostics?.reportRegionalTiming ?? timing;
          visibleClock = this._sequenceDiagnostics?.visibleClock;
          report = this._sequenceDiagnostics?.reportPick;
          if (cause === 'nativeStationary') {
            // Concurrent widget activity is a correlation, not an SDK cause.
            report?.(this.state.isLoading ? 'stationaryDuringLoad' :
              this._currentHoveredFeatureId ? 'stationaryDuringHover' : 'stationaryOther');
          }
          if (updateTiming) {
            updateStart = performance.now();
            if (visibleClock) visibleStart = visibleClock();
            report?.('nativeUpdates');
            this._sequenceDiagnostics?.observeCoverageConcurrency?.(this._sharedTileRequests.scheduleStats.active);
            if (layer.visible && view.stationary && view.zoom >= 6 && view.zoom < 14) report?.('prefetchDeferred');
          }
        } else {
          updateTiming?.('nativeUpdate', performance.now() - updateStart);
          if (visibleClock) updateTiming?.('nativeVisibleUpdate', visibleClock() - visibleStart);
          if (cause === 'nativeStationary' && navigation()) cause = 'nativeNavigation';
          report?.(cause);
          settledFootprint = footprint();
          report?.('nativeSettled');
          schedulePrefetch(view.stationary);
        }
      });
      const movement = view.watch("stationary", (stationary: boolean) => {
        this._sequenceDiagnostics?.frameAction?.(stationary ? 'navigationEnd' : 'navigationStart');
        if (!stationary && current()) {
          // Clear the owner's target too, so returning to the same sequence can schedule it again.
          if (view.type === '3d' && this._nativeHighlightCache?.hasPendingHover) {
            this._sequenceDiagnostics?.frameAction?.('nativeHoverCancelled');
            void this.highlightSequenceOnVTL(null);
          }
          if (layerView.updating && cause === 'nativeStationary') {
            cause = 'nativeNavigation';
            publishCoverageStatus();
          }
          this._coverageFrameLookup?.clearHover();
          this._turboHoverInfoAbort?.abort();
          this._sharedTileRequests.clearHandoffs();
        }
        if (stationary && this.state.showIntro && introCoverageAttached()) this.checkFiltersLoaded();
        schedulePrefetch(stationary);
      });
      const visibility = layer.watch("visible", () => {
        if (!layer.visible && current()) this._sharedTileRequests.clearHandoffs();
        if (layer.visible && layerView.updating && current()) cause = 'nativeVisibility';
        publishCoverageStatus();
        schedulePrefetch(view.stationary);
      });
      controller.signal.addEventListener("abort", () => {
        if (this._nativeCoverageLoading === loading) this._nativeCoverageLoading = undefined;
        movement.remove();
        visibility.remove();
        this._coverageTilePrefetch.clear();
      }, { once: true });
      schedulePrefetch(view.stationary);
    });
    if (!current() || layer.destroyed || map.findLayerById(LAYER_IDS.COVERAGE_VT) !== layer) return;
    this.setState({ turboYearLegend: years.map((year, i) => ({ year, color: `rgb(${YEAR_COLOR_PALETTE[i % YEAR_COLOR_PALETTE.length].slice(0, 3).join(",")})` })) });
    this._loadedTurboFiltersKey = key;
    void this.refreshSequenceMarkerWindow();
    void this._nativeSequenceSelection.refresh(this.state.isLoading || this._imageryOpeningRequest != null ? 'hover' : undefined);
    this.enforceMapillaryLayerOrder(view);
    this.log("[Turbo memory]", { cachedTileBytes: this._turboTileCache.byteLength, cachedTiles: this._turboTileCache.size, highlightMode: view.type === "3d" ? "cached-native" : "tile-geometry" });
  }

  /** Optional metadata yields new starts while imagery opens; playback uses one slot. */
  private runSequenceBackground<T>(work: (signal: AbortSignal) => Promise<T>, signal?: AbortSignal, priority: 'normal' | 'hover' = 'normal'): Promise<T> {
    this._backgroundRequests.setPaused(!!this.state.isLoading || this._imageryOpeningRequest != null);
    this._backgroundRequests.setLimit(this._userPaused === false ? 1 : 2);
    this._sequencePerformance?.count('backgroundRequests');
    return this._backgroundRequests.run(work, signal, priority);
  }

  private async getSequenceTileIndex(buffer: ArrayBuffer, signal: AbortSignal, highlight = false,
      decode?: import("../features/coverage/SequenceTileIndex").SequenceTileDecode, owner: TileOwner = "other") {
    const before = this._sequenceTileIndex.stats;
    const timing = this._sequencePerformance?.begin('sequence-index');
    this._sequenceDiagnostics?.frameAction?.('indexRequest');
    const report = this._sequenceDiagnostics?.reportRegionalTiming;
    const read = decode ?? ((bytes: ArrayBuffer) => new VectorTile(new Pbf(new Uint8Array(bytes))));
    const pending = this._sequenceTileIndex.get(buffer, report ? bytes => {
      const start = performance.now();
      const tile = read(bytes);
      report('sequenceDecodeSync', performance.now() - start);
      return tile;
    } : read, signal, highlight);
    const built = this._sequenceTileIndex.stats.builds > before.builds;
    this._sequenceDiagnostics?.tileOwners?.index(owner, built, this._sequenceTileIndex.stats.hits > before.hits, signal, pending);
    if (built) {
      this._sequenceDiagnostics?.frameAction?.('indexBuild');
      this._sequencePerformance?.count('indexBuilds');
    }
    else if (this._sequenceTileIndex.stats.hits > before.hits) this._sequencePerformance?.count('indexHits');
    try {
      const index = await pending;
      if (built) {
        this._sequenceDiagnostics?.frameAction?.('indexReady');
        timing?.finish();
      }
      return index;
    } finally { timing?.cancel(); }
  }

  /** Numeric local summaries only; source identities and credentials are never exported. */
  private sequenceDiagnosticsSnapshot() {
    return {
      ...this._sequencePerformance.snapshot(),
      representativeAuditEnabled: !!this._lineAudit,
      graph: graphSnapshot(),
      demand: this._sequenceDemand.diagnostics,
      travel: this._timeTravelAvailability?.diagnostics,
      tileReuse: this._sharedTileRequests.reuseStats,
      tileSchedule: this._sharedTileRequests.scheduleStats,
      sequenceIndex: this._sequenceTileIndex.diagnostics,
      tiles: { ...this._sharedTileRequests.stats, cachedBytes: this._turboTileCache.byteLength, cachedEntries: this._turboTileCache.size },
      background: { ...this._backgroundRequests.stats, limit: this._backgroundRequests.concurrency },
      routes: sequenceRouteMemoryStats(this.sequenceCoordsCache),
      nearby: this._sequenceDemand.memoryStats,
      nearbyDiscovery: this._nearbyDiscovery?.stats ?? null,
      view: this._observedSceneType ?? this.state.jimuMapView?.view?.type ?? null,
      imageTiling: this._viewerImageTiling ?? null,
      places: { active: !!this.state.placesActive, status: this.state.placesStatus?.kind ?? 'off', ...this._places?.stats },
    };
  }

  private clearSequenceDiagnostics() {
    this._sequenceDiagnostics.clear(this.props.id);
  }

  private syncSequenceDiagnostics() {
    this._sequenceDiagnostics.sync(this.props.id, !!this.props.config.debugMode, this.props.state === 'CLOSED');
  }

  /** Reuse raw tile bytes or share an in-flight tile request; decoding and selection remain separate consumers. */
  private async getTurboTileBuffer(tile: [number, number, number], signal: AbortSignal, prefetch = false, canHandoff?: () => boolean, click = false, preview = false, owner: TileOwner = "other"): Promise<ArrayBuffer> {
    if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
    const token = this.accessToken, [x, y, z] = tile, key = `${z}/${x}/${y}`;
    const owners = this._sequenceDiagnostics?.tileOwners;
    if (this._tileRequestToken !== token) {
      owners?.clearKeys();
      this._sequenceDiagnostics?.clearNetworkKeys?.();
      if (this._tileRequestToken !== null) {
        this._sharedTileRequests.clear(); this._sequenceTileIndex.clear(); this._turboTileCache.clear();
        this._representativePickCache?.clear();
        this._turboIndexAbort.abort(); this._turboIndexAbort = new AbortController();
        this._turboIndexPending.clear(); this._turboIndexCache.clear();
      }
      this._tileRequestToken = token;
    }
    // The decoded index can outlive the raw byte cache under the same token.
    let cached = this._turboTileCache.get(key) ?? (z === 14 ? this._turboIndexCache.get?.(tile.join("/"))?.buffer : undefined);
    if (!cached && z < 14) {
      cached = this._representativePickCache?.sourceBuffer(`${x}/${y}/${z}/${z < 6 ? "overview" : "sequence"}`);
      if (cached) this._sequenceDiagnostics?.reportPick?.('representativeBufferReuse');
    }
    if (!cached) cached = this._turboTileCache.retained?.(key);
    const track = this._sequenceDiagnostics?.prefetchBuffer;
    owners?.demand(owner, key, !!cached, cached?.byteLength);
    const audit = this._coverageTilePrefetch?.audit;
    const requested = audit ? performance.now() : 0;
    const consumer = click ? 'click' : preview ? 'hover' : undefined;
    if (cached) {
      if (consumer) track?.(cached, consumer);
      if (consumer) audit?.use(cached, consumer);
      this._sequencePerformance?.count('tileCacheHits'); return cached;
    }
    const report = click ? this._sequenceDiagnostics?.reportRegionalTiming : undefined;
    const started = report ? performance.now() : 0;
    const queueTiming = z < 14 ? this._sequenceDiagnostics?.reportRegionalTiming : undefined;
    const network = this._sequenceDiagnostics?.beginNetwork;
    const queuedAt = queueTiming || network ? performance.now() : 0;
    const before = this._sharedTileRequests.stats;
    const result = this._sharedTileRequests.get(`${token}:${key}`, signal,
      (requestSignal, foreground, speculative) => {
        queueTiming?.('representativeQueueWait', performance.now() - queuedAt);
        const sample = network?.(key, foreground ? 'click' : speculative ? 'prefetch' : preview ? 'hover' : 'normal', queuedAt);
        const download = this.fetchTurboTileBuffer(tile, requestSignal, token, speculative, foreground, sample);
        owners?.watch(owner, key, requestSignal, download);
        if (owner === 'nearbyFrame') this._sequenceDiagnostics?.previewAudit?.watch(click, requestSignal, download);
        if (!speculative || (!track && !audit)) return download;
        const dispatched = audit ? performance.now() : 0;
        return download.then(bytes => {
          track?.(bytes, 'prefetch');
          audit?.complete(bytes, z, dispatched);
          return bytes;
        });
      },
      canHandoff, click, prefetch);
    // Subscribe first so a foreground request for the same tile inherits the download.
    if (!prefetch && this._coverageTilePrefetch?.enabled) this._coverageTilePrefetch.clear('prefetchYieldDemand');
    const joined = this._sharedTileRequests.stats.shared > before.shared;
    if (joined) owners?.join(owner, key);
    if (joined) this._sequencePerformance?.count('sharedTileRequests');
    if (!report && !((track || audit) && consumer)) return result;
    const bytes = await result;
    if (consumer) track?.(bytes, consumer);
    if (consumer) audit?.use(bytes, consumer, joined, requested);
    report?.(joined ? 'clickSharedTileWait' : 'clickNewTileWait', performance.now() - started);
    return bytes;
  }

  private _nativeCoverageLoading?: () => boolean;

  /** Stable bindings avoid allocating a transport adapter for each tile request. */
  private readonly _coverageTileTransportHost = {
    getToken: () => this.accessToken,
    begin: () => this._sequencePerformance?.begin('tile-load'),
    resourceTiming: () => this._sequenceDiagnostics?.reportResourceTiming,
    count: () => {
      this._sequencePerformance?.count('tileRequests');
      if (this._sequenceDiagnostics?.reportPick && this._nativeCoverageLoading?.()) {
        this._sequenceDiagnostics.reportPick('tilesDuringUpdate');
        this._sequenceDiagnostics.observeCoverageConcurrency(this._sharedTileRequests.scheduleStats.active);
      }
    },
    publish: (key: string, buffer: ArrayBuffer) => {
      if (buffer.byteLength && !key.startsWith('14/')) this._sequenceDiagnostics?.tileEvent?.(key, 'fetches');
      this._turboTileCache.set(key, buffer);
    },
  };

  /** Shared-request ownership stays here; the coverage feature owns transport mechanics. */
  private fetchTurboTileBuffer(tile: [number, number, number], signal: AbortSignal, token: string, prefetch = false, click = false, network?: import("../features/coverage/coverageTileTransport").TileNetworkSample): Promise<ArrayBuffer> {
    return fetchCoverageTile(tile, signal, token, TILE_URLS.COVERAGE, this._coverageTileTransportHost, prefetch, click, network);
  }

  private async visitTurboCoverage(bbox: TurboBbox, filters: TurboFilters, signal: AbortSignal, visit: (point: TurboPoint) => void) {
    const { clickLon, clickLat, imageId, selectedSequenceId, sequenceId } = this.state;
    const token = this.accessToken;
    const selectedSequence = selectedSequenceId || sequenceId;
    const centerLon = clickLon ?? (bbox[0] + bbox[2]) / 2;
    const centerLat = clickLat ?? (bbox[1] + bbox[3]) / 2;
    const lonScale = Math.cos(centerLat * Math.PI / 180);
    const candidates = new Map<string, { point: TurboPoint; distance: number }>();
    const collect = (point: TurboPoint) => {
      const selected = point.imageId === String(imageId);
      if (!token || (!selected && (!selectedSequence || point.sequenceId !== selectedSequence))) {
        visit(point);
        return;
      }
      if (candidates.has(point.imageId)) return;
      const distance = selected ? -1 : Math.hypot((point.lon - centerLon) * lonScale, point.lat - centerLat);
      candidates.set(point.imageId, { point, distance });
      if (candidates.size <= COVERAGE_POSITION_BATCH_SIZE) return;
      let farthest = { point, distance };
      for (const candidate of candidates.values()) {
        if (candidate.distance > farthest.distance) farthest = candidate;
      }
      candidates.delete(farthest.point.imageId);
      visit(farthest.point);
    };
    for (const tileCoordinates of turboTiles(bbox, ZOOM.TILE_FETCH)) {
      if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
      // Serialize one tile at a time across hover, click, legend and analysis.
      // Only raw bytes enter the LRU. Decoded PBF/VectorTile objects die here.
      const work = this._turboDecodeTask.then(async () => {
        if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
        const buffer = await this.getTurboTileBuffer(tileCoordinates, signal, false, undefined, false, false, 'coverageAnalysis');
        if (!buffer.byteLength) return;
        const tile = new VectorTile(new Pbf(buffer));
        const imageLayer = tile.layers.image;
        if (imageLayer) await visitTurboImageLayer(imageLayer, tileCoordinates, bbox, filters, signal, collect);
      });
      this._turboDecodeTask = work.then(() => undefined, () => undefined);
      await work;
    }
    const points = Array.from(candidates.values(), candidate => candidate.point);
    const resolved = await resolveCoveragePositions(points, signal, (ids, requestSignal) =>
      this.runSequenceBackground(queuedSignal => this.fetchMapillaryJson(
        `${GRAPH_API.BASE}/?ids=${encodeURIComponent(ids.join(','))}&fields=id,computed_geometry`, token, queuedSignal,
      ), requestSignal),
    );
    for (const point of resolved) visit(point);
  }

  // Wait outside shared producers so clicks never inherit a hover timer.
  // A pointer crossing several tiles pays at most one dwell per pick.
  private readonly _delayedPicks = new WeakSet<AbortSignal>();
  private coldPickDelay([x, y, z]: [number, number, number], signal: AbortSignal, lifecycle: AbortSignal) {
    if (!this._nativeCoverageLoading?.() || this._delayedPicks.has(signal)) return;
    const key = `${z}/${x}/${y}`;
    if ((this._tileRequestToken === this.accessToken && this._turboTileCache.get(key)) ||
        this._sharedTileRequests.hasPending(`${this.accessToken}:${key}`)) return;
    this._delayedPicks.add(signal);
    const report = this._sequenceDiagnostics?.reportPick;
    report?.('coldPickDeferred');
    return new Promise<void>(resolve => {
      const finish = () => {
        clearTimeout(timer);
        signal.removeEventListener('abort', finish);
        lifecycle.removeEventListener('abort', finish);
        if (signal.aborted || lifecycle.aborted) report?.('coldPickDiscarded');
        resolve();
      };
      const timer = setTimeout(finish, 100);
      signal.addEventListener('abort', finish, { once: true });
      lifecycle.addEventListener('abort', finish, { once: true });
      if (signal.aborted || lifecycle.aborted) finish();
    });
  }

  private async visitTurboPickCoverage(bbox: TurboBbox, filters: TurboFilters, signal: AbortSignal, visit: (point: TurboPoint) => void, tileZoom = Math.min(ZOOM.TILE_FETCH, Math.max(0, Math.floor(this.state.jimuMapView?.view?.zoom ?? ZOOM.TILE_FETCH))), click = false, preview = false) {
    const report = this._sequenceDiagnostics?.reportPointTiming;
    for (const coordinates of turboTiles(bbox, tileZoom)) {
      if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
      const key = coordinates.join("/");
      const lifecycle = this._turboIndexAbort.signal;
      const check = () => {
        if (signal.aborted || lifecycle.aborted) throw new DOMException("Cancelled", "AbortError");
      };
      const started = report ? performance.now() : 0;
      let index = this._turboIndexCache.get(key);
      if (!index) {
        if (preview && !click && !this._turboIndexPending.has(key)) {
          const delay = this.coldPickDelay(coordinates, signal, lifecycle);
          if (delay) { await delay; check(); }
        }
        const promotePoint = () => this._sharedTileRequests?.promote(`${this.accessToken}:${coordinates[2]}/${coordinates[0]}/${coordinates[1]}`);
        // One download per lane. Publish only active work so a queued hover
        // cannot keep a foreground click behind an unrelated download.
        const acquire = async () => {
          check();
          const cached = this._turboIndexCache.get(key);
          if (cached) return cached;
          const active = this._turboIndexPending.get(key);
          if (active) {
            if (click) promotePoint();
            return active;
          }
          const load = async () => {
            const loadStart = report ? performance.now() : 0;
            const buffer = await this.getTurboTileBuffer(coordinates, lifecycle, false, undefined, click, preview, 'pointPick');
            report?.('pointTileLoad', performance.now() - loadStart);
            if (lifecycle.aborted) throw new DOMException("Cancelled", "AbortError");
            if (!buffer.byteLength) return null;
            // Reserve memory and build one spatial index at a time across both lanes.
            const build = (this._indexBuildTask ?? Promise.resolve()).then(async () => {
              if (lifecycle.aborted) throw new DOMException("Cancelled", "AbortError");
              const buildStart = report ? performance.now() : 0;
              const layer = new VectorTile(new Pbf(buffer)).layers.image;
              if (!layer || !this._turboIndexCache.reserve(TurboSpatialIndex.bytes(buffer, layer.length))) return null;
              const built = new TurboSpatialIndex(buffer, coordinates, layer.length);
              await built.build(layer, lifecycle);
              if (lifecycle.aborted) throw new DOMException("Cancelled", "AbortError");
              this._turboIndexCache.set(key, built);
              this._turboIndexCache.remember(key, built, layer);
              report?.('pointIndexBuild', performance.now() - buildStart);
              return built;
            });
            this._indexBuildTask = build.then(() => undefined, () => undefined);
            return build;
          };
          const pending = load();
          this._turboIndexPending.set(key, pending);
          try { return await pending; }
          finally {
            if (this._turboIndexPending.get(key) === pending) this._turboIndexPending.delete(key);
          }
        };
        let pending = this._turboIndexPending.get(key);
        if (pending && click) promotePoint();
        if (!pending) {
          const lane = click ? '_clickIndexTask' : '_turboIndexTask';
          pending = (this[lane] ?? Promise.resolve()).then(acquire);
          this[lane] = pending.then(() => undefined, () => undefined);
        }
        index = await pending || undefined;
        check();
        report?.(click ? 'pointClickWait' : 'pointHoverWait', performance.now() - started);
      }
      if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
      if (index) {
        const retained = this._turboIndexCache.reader(index);
        if (preview || click) this._coverageTilePrefetch?.audit?.use(index.buffer, click ? 'click' : 'hover');
        const layer = retained ?? new VectorTile(new Pbf(index.buffer)).layers.image;
        if (layer) {
          if (!retained) this._turboIndexCache.remember(key, index, layer);
          await index.visit(layer, bbox, filters, signal, visit);
        }
      } else {
        // Oversized tiles still expose every image; never truncate to fit cache.
        const buffer = await this.getTurboTileBuffer(coordinates, signal, false, undefined, false, false, 'pointFallback');
        if (buffer.byteLength) {
          const layer = new VectorTile(new Pbf(buffer)).layers.image;
          if (layer) await visitTurboImageLayer(layer, coordinates, bbox, filters, signal, visit);
        }
      }
    }
  }

  /** Scope display anchors to the active coverage source and filter revision. */
  private coverageSelectionContext() {
    const view = this.state.jimuMapView?.view;
    return {
      view: view || this, layer: this._nativeSequenceSelection,
      revision: this._turboRequestCount, enabled: !!view && this.state.turboModeActive,
      individual: !!view && view.zoom >= 14, stationary: !!view && view.stationary !== false
    };
  }

  /** Match selection visuals to the accepted tile point; API coordinates remain unchanged. */
  private getCoverageDisplayPosition(imageId: string, lon: number, lat: number): { lon: number; lat: number; geometry?: __esri.Point } {
    const selected = this._coverageSelectionTargets.anchor(this.coverageSelectionContext(), String(imageId));
    return selected ? { lon: selected.lon, lat: selected.lat, geometry: selected.geometry } : { lon, lat };
  }

  /** Revisit presentation anchoring after startup zoom/style settles; never pick another image. */
  private refreshActivePulseAnchor(view: __esri.MapView | __esri.SceneView): void {
    if (this.state.jimuMapView?.view !== view || view.destroyed || view.stationary === false || !this.state.turboModeActive || view.zoom < 14) return;
    const id = String(this.state.imageId || '');
    const image = this._liveSequenceFrames.find(id) || this.state.sequenceImages?.find(frame => String(frame.id) === id);
    if (id && image && Number.isFinite(image.lon) && Number.isFinite(image.lat)) void this.resolveNativeImageAnchor(id, image.lon, image.lat);
  }

  /** Resolve only the current image, after opening. Warm bytes/index hits do no
   * network work; a missing tile shares one optional download. API data stays intact.
   */
  private async resolveNativeImageAnchor(imageId: string, lon: number, lat: number) {
    const context = this.coverageSelectionContext(), view = this.state.jimuMapView?.view;
    if (!view || !context.enabled || !context.individual || this._coverageSelectionTargets.anchor(context, imageId)) return;
    const key = `${context.revision}:${imageId}`;
    if (this._nativeImageAnchorKey === key && !this._nativeImageAnchorAbort?.signal.aborted) return;
    this._nativeImageAnchorAbort?.abort();
    const controller = new AbortController(); this._nativeImageAnchorAbort = controller; this._nativeImageAnchorKey = key;
    const token = this.accessToken;
    const current = () => !controller.signal.aborted && this.state.jimuMapView?.view === view &&
      this.state.imageId === imageId && this.accessToken === token && this.coverageSelectionContext().revision === context.revision && this.state.turboModeActive;
    try {
      // Even a warm tile's first index build must wait for the image paint gate.
      if (this.state.isLoading || this._imageryOpeningRequest != null)
        await this.runSequenceBackground(async () => undefined, controller.signal);
      if (!current()) return;
      const zoom = ZOOM.TILE_FETCH, n = 2 ** zoom;
      const x = Math.max(0, Math.min(n - 1, Math.floor((lon + 180) / 360 * n)));
      const latitude = Math.max(-85.05112878, Math.min(85.05112878, lat));
      const y = Math.max(0, Math.min(n - 1, Math.floor((1 - Math.asinh(Math.tan(latitude * Math.PI / 180)) / Math.PI) / 2 * n)));
      const tiles: [number, number, number][] = [[x, y, zoom]];
      // API and tile quantization can straddle a boundary. Reuse adjacent cached bytes only.
      for (const [tileKey] of this._turboTileCache.snapshot()) {
        const [z, tx, ty] = tileKey.split('/').map(Number);
        if (z === zoom && Math.abs(tx - x) <= 1 && Math.abs(ty - y) <= 1 && (tx !== x || ty !== y)) tiles.push([tx, ty, z]);
      }
      for (const tile of tiles) {
        if (!current()) return;
        const [tx, ty, z] = tile;
        const cached = this._turboTileCache.get(`${z}/${tx}/${ty}`);
        const buffer = cached ?? await this.runSequenceBackground(signal => this.getTurboTileBuffer(tile, signal, false, undefined, false, false, 'nativeAnchor'), controller.signal);
        if (!current()) return;
        if (!buffer.byteLength) continue;
        let decoded: VectorTile | undefined;
        const decode = () => decoded ??= new VectorTile(new Pbf(new Uint8Array(buffer)));
        const index = this._sequenceTileIndex.has(buffer)
          ? await this.getSequenceTileIndex(buffer, controller.signal, false, decode, 'nativeAnchor')
          : await this.runSequenceBackground(signal => this.getSequenceTileIndex(buffer, signal, false, decode, 'nativeAnchor'), controller.signal);
        if (!current()) return;
        const point = nativeImageAnchor(buffer, index, decode, tile, imageId);
        if (!point) continue;
        const geometry = new this.ArcGISModules.Point({ ...point, spatialReference: { wkid: 3857 } });
        this._coverageSelectionTargets.retain(this.coverageSelectionContext(), imageId, geometry, this.state.sequenceId || undefined);
        this.drawPulsingPoint(lon, lat, [0, 255, 0, 1], imageId);
        this.refreshMarkerObserver?.(imageId);
        this.drawCone(lon, lat, this._lastBearing || 0, this.coneLengths[this.zoomStepIndex], this.coneSpreads[this.zoomStepIndex]);
        return;
      }
    } catch (error) {
      if (current() && (error as any)?.name !== 'AbortError') this.log('[Mapillary] Native image anchor unavailable:', error);
    } finally {
      if (this._nativeImageAnchorAbort === controller) { this._nativeImageAnchorAbort = null; this._nativeImageAnchorKey = ''; }
    }
  }

  private getDetectionGuidanceZoom(viewType?: "2d" | "3d"): number {
    return viewType === "3d" ? ZOOM.FEATURES_SCENE_GUIDANCE : ZOOM.FEATURES_INTERACTIVE;
  }

  /** Derive status text and busy state from current coverage/selection conditions without initiating requests. */
  private getCoverageBarPresentation(): CoverageGuideStatus {
    const view = this.state.jimuMapView?.view;
    const zoom = view?.zoom ?? 0;
    const findImagery = this.state.imageId ? undefined : this._owned("Find imagery");
    if (this.state.coverageFrameResolving) return { text: this._t('appFindingNearbyImage'), busy: true };
    if (this.state.isLoading) return { text: this._t('appOpeningImage'), busy: true };
    const signsLoading = this.state.trafficSignsActive && this.state.signSpritesStatus === 'loading', objectsLoading = this.state.objectsActive && this.state.objectSpritesStatus === 'loading';
    if (signsLoading || objectsLoading) return { text: this._owned(signsLoading && objectsLoading ? 'Loading traffic sign and object icons…' : signsLoading ? 'Loading traffic sign icons…' : 'Loading object icons…'), busy: true };
    if ((this.state.trafficSignsActive && this.state.signSpritesStatus === 'error') || (this.state.objectsActive && this.state.objectSpritesStatus === 'error')) return { text: this._owned('Map icons could not load. Toggle the affected layer off and on to retry.') };
    if (this.state.imageId && this.state.sequenceRouteLoading) return { text: this.state.sequenceRouteProgress ? this._t('uiProfileRoute', { progress: this.state.sequenceRouteProgress }) : this._t('uiLoadingProfileRoute'), busy: true };
    const previewBusy = this.state.turboModeActive && this.state.hoverPreviewLoading;
    const previewLabel = previewBusy && this.state.hoverPreviewSlow
      ? this._t('uiFindingPreview') + ' (≥4 s)' : previewBusy ? this._t('uiFindingPreview') : '';
    const coverageStatus = (label: string) => previewBusy
      ? `${label.replace(/(?:…|\.\.\.)$/, '')} · ${previewLabel}` : label;
    if (this.state.turboLoading || this.state.turboUpdatingVisible)
      return { text: coverageStatus(this._t('appLoadingCoverage')), busy: !!(previewBusy || this.state.turboUpdatingVisible) };
    if (this.state.turboModeActive && this.getTurboOrganizationId() === -1) return { text: this._t('appEnterAValidOrganizationId') };
    const error = !!this.state.zoomWarningMessage && this.shouldShowCoverageNotice() && !this.state.turboWarningIsHelp;
    if (this.state.turboModeActive && error && this.state.turboWarningAction === "retry") return { text: this._t('appCoverageUnavailable'), action: "retry", label: this._t('appRetry') };
    if (this.state.turboModeActive && this.getTurboOrganizationId() !== undefined && zoom < 6) return { text: this._t('appZoomCloserForOrganizationCoverage'), action: "show", label: findImagery ?? this._t('appZoomToCoverage'), shortLabel: findImagery };
    if (this.state.imageId && this.state.selectionError) return { text: this.state.selectionImageOpen ? this._t('uiImageReadyNoSequence') : this._t('uiImageCouldNotLoad') };
    if (this.state.turboModeActive && this.state.coverageTilesUpdating && this.turboCoverageLayer?.visible) {
      return { text: coverageStatus(this._owned('Updating map coverage…')), busy: true };
    }
    if (previewBusy && this.state.qualityViewActive && this.state.qualityRedrawPending && this.turboCoverageLayer?.visible)
      return { text: coverageStatus(this._t('appLoadingCoverage')), busy: true };
    if (previewBusy) return { text: previewLabel, busy: true };
    if (this.state.turboModeActive && this.state.turboFilterOnFoot !== undefined && zoom < 6) return { text: this._t('appZoomCloserForTravelMethodCoverage'), action: "show", label: findImagery ?? this._t('appZoomToImages'), shortLabel: findImagery };
    if ((this.state.trafficSignsActive || this.state.objectsActive) && zoom + 1e-4 < this.getDetectionGuidanceZoom(view?.type)) {
      return { text: this._t(this.state.trafficSignsActive && this.state.objectsActive ? 'uiExploreSignsObjects' : this.state.trafficSignsActive ? 'uiExploreSigns' : 'uiExploreObjects'), action: "data", label: (view?.type === "2d" && this.state.turboModeActive ? findImagery : undefined) ?? this._t('appZoomCloser') };
    }
    if (this.state.turboModeActive && zoom < 14) return { overviewHint: zoom < 6, text: this._t('appZoomCloserForImagePoints'), action: "show", label: findImagery ?? this._t('appZoomToImages'), shortLabel: findImagery };
    if (!this.state.turboModeActive) return { text: error ? this._t('appCoverageNeedsAttention') : this._t('uiMapillaryCoverage') };
    if (view?.type === "3d" && (view as __esri.SceneView).camera?.tilt > 45) {
      let valid = 0;
      for (const y of [0.1, 0.5, 0.9]) for (const x of [0.1, 0.5, 0.9]) {
        const ground = view.toMap({ x: view.width * x, y: view.height * y });
        if (ground && Number.isFinite(ground.longitude) && Number.isFinite(ground.latitude)) valid++;
      }
      if (valid < 5) return { text: this._t('appTiltHidesImagePoints'), action: "tilt", label: this._t('appReduceTilt') };
    }
    if (zoom < 14) return { text: this._t('appZoomCloserForImagePoints'), action: "show", label: findImagery ?? this._t('appZoomToImages'), shortLabel: findImagery };
    if (error) return { text: this._t('appCoverageNeedsAttention'), ...(this.state.turboWarningAction === "zoom" ? { action: "zoom" as const, label: findImagery ?? this._t('appMoveCloser'), shortLabel: findImagery } : {}) };
    if (this.state.trafficSignsActive || this.state.objectsActive) return { text: this.state.trafficSignsActive && this.state.objectsActive ? this._t('uiSelectSignObjectImage') : this.state.trafficSignsActive ? this._t('uiSelectSignImage') : this._t('uiSelectObjectImage') };
    if (!this.state.turboModeActive && this.state.imageId && this.state.nearbyFramesHintVisible) return { text: this._t('appBlueDotsNearbyFrames') };
    if (this.state.imageId) return { text: this._t('appSelectAnotherPointToExplore') };
    return { text: this._t('uiSelectImagePoint'), action: "zoom", label: findImagery };
  }

  private shouldShowCoverageBar(): boolean {
    return this.shouldShowCoverageNotice() && !!(this.state.turboModeActive || this.state.trafficSignsActive || this.state.objectsActive || this.state.zoomWarningMessage || this.state.turboUpdatingVisible);
  }

  private getCoverageCreatorUsername(): string {
    return (this.state.turboFilterUsername || this.props.config.turboCreator || "").trim();
  }

  /** Describe active exploration settings for the coverage guide without changing those settings. */
  private getExplorerGuideContext(): string[] {
    const context: string[] = [];
    const creator = this.getCoverageCreatorUsername();
    if (creator) context.push(this._t('uiCreator', { name: creator }));
    const organization = this.getTurboOrganizationId();
    if (organization !== undefined) {
      const name = this.getOrganizationDisplayName();
      context.unshift(organization < 1 ? this._t('uiInvalidOrganization')
        : name ? this._t('uiOrganization', { name }) : this._t('appOrganizationFilterActive'));
    }
    const start = this.state.turboFilterStartDate, end = this.state.turboFilterEndDate;
    if (start || end) context.push(this._t('uiDateRange', { start: start || this._t('uiAnyDate'), end: end || this._t('uiLatest') }));
    if (this.state.turboFilterOnFoot !== undefined) context.push(this.state.turboFilterOnFoot ? this._t('uiTravelFoot') : this._t('uiTravelOther'));
    if (this.state.turboFilterIsPano === true) context.push(this._t('uiPanoOnly'));
    else if (this.state.turboFilterIsPano === false) context.push(this._t('uiNonPanoOnly'));
    if (this.state.turboColorByDate && this.state.selectedTurboYear) context.push(this._t('uiYear', { year: this.state.selectedTurboYear }));
    if (this.state.qualityViewActive) {
      const selection = this.state.selectedQualityBand;
      const labels = { good: this._t('uiGood'), fair: this._t('uiFair'), poor: this._t('uiPoor'), unscored: this._t('uiUnscored') };
      if (selection && selection.length) context.push(this._t('uiQualityBand', { band: (Array.isArray(selection) ? selection : [selection]).map(b => labels[b]).join(', ') }));
    }
    if (this.state.trafficSignsActive) {
      const code = this._mapFeatureFilterCodes.get("signs");
      const codes = selectedCategoryCodes(code, DEFAULT_FILTER_LABELS.TRAFFIC_SIGNS);
      if (codes !== null) context.push(this._t('uiSigns', { name: codes.length === 1 ? formatTrafficSignName(codes[0]) : codes.length ? this._t('featureSelectedCount', { count: codes.length }) : this._t('featureNoneSelected') }));
    }
    if (this.state.objectsActive) {
      const code = this._mapFeatureFilterCodes.get("objects");
      const codes = selectedCategoryCodes(code, DEFAULT_FILTER_LABELS.OBJECTS);
      if (codes !== null) context.push(this._t('uiObjectsFilter', { name: codes.length === 1 ? objectNameMap[codes[0]] || codes[0] : codes.length ? this._t('featureSelectedCount', { count: codes.length }) : this._t('featureNoneSelected') }));
    }
    return context;
  }

  private getCoverageBarHint(touch = false, status?: CoverageGuideStatus): string {
    if (status?.action === "retry") return this._t("appCoverageCouldNotLoadCheckYourConnectionAndChoose");
    if (this.state.selectionError) return this._t("appSelectAnotherPointToExplore");
    if (this.getTurboOrganizationId() === -1) return this._owned("Use the numeric ID from your Mapillary organization");
    if (this.getTurboOrganizationId() !== undefined && (this.state.jimuMapView?.view?.zoom ?? 0) < 6) return this._owned("Zoom closer to view this organization's coverage");
    if (this.state.turboFilterOnFoot !== undefined && (this.state.jimuMapView?.view?.zoom ?? 0) < 6) return this._owned("Zoom closer for travel-method coverage");
    if (this.state.turboLoading) return this._owned("You can keep exploring while coverage loads");
    const view = this.state.jimuMapView?.view;
    const zoom = view?.zoom ?? 0;
    if (this.state.trafficSignsActive || this.state.objectsActive) {
      const feature = this.state.trafficSignsActive && this.state.objectsActive ? "sign or object" : this.state.trafficSignsActive ? "traffic sign" : "object";
      if (zoom + 1e-4 < this.getDetectionGuidanceZoom(view?.type)) return touch
        ? this._owned("Zoom closer, then tap a {value0}", { value0: String(feature) })
        : this._owned("Zoom closer, then hover or click a {value0}", { value0: String(feature) });
      return touch ? this._owned("Tap a {value0} for details", { value0: String(feature) }) : this._owned("Hover or click a {value0} for details", { value0: String(feature) });
    }
    if (zoom < 6) return this._t("uiOpenOverviewPoint");
    if (zoom < 14) return touch ? this._owned("Tap a coverage line to open imagery") : this._owned("Click a coverage line to open a representative image");
    return touch ? this._owned("Tap a point to open imagery") : this._owned("Hover to preview · Click to open");
  }

  /** Explain actual nearby dots once per tab/widget, using the existing guide bar.
   * No network work, overlay, or playback timer is introduced by this hint.
   */
  private announceNearbyFrames(): void {
    if (this.state.turboModeActive || this._nearbyFramesHintSeen || !this.shouldShowCoverageBar() || this.state.coverageHelpOpen ||
      this.state.isLoading || this.state.coverageFrameResolving || this.state.sequenceRouteLoading ||
      this.state.turboLoading || this.state.turboUpdatingVisible || this.state.selectionError) return;
    const view = this.state.jimuMapView?.view, overlay = this._activeSequenceOverlay;
    if (!view || view.destroyed || view.zoom < LIVE_SEQUENCE_LIMITS.markerZoom || overlay?.view !== view || !overlay.points.size) return;
    // Avoid a hint hidden behind higher-priority feature guidance.
    if (this.getCoverageBarPresentation().text !== "Select another point to explore") return;
    const key = `mapillary-nearby-frames-hint-v1:${this.props.id || 'explorer'}`;
    this._nearbyFramesHintSeen = true;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch { /* Session storage is optional. */ }
    this.setState({ nearbyFramesHintVisible: true });
    this._nearbyFramesHintTimer = setTimeout(() => {
      this._nearbyFramesHintTimer = null; this.setState({ nearbyFramesHintVisible: false });
    }, 7000);
  }

  private closeCoverageHelp() {
    this.setState({ coverageHelpOpen: false }, () => this._coverageHelpButton.current?.focus());
  }

  private shouldShowCoverageNotice(): boolean {
    return !this._coverageNoticeHidden;
  }

  private hideCoverageNotices() {
    this._coverageNoticeHidden = true;
    this.setState({ coverageHelpOpen: false });
    this._turboPickWarning = null;
    this.clearZoomWarning();
  }

  private updateTurboPickWarning(message?: string, action?: "zoom" | "retry", isHelp = false) {
    if (!this.shouldShowCoverageNotice()) return;
    if (message) {
      if (message === this._turboDismissedWarning) return;
      const changedMessage = this._turboPickWarning !== message || this.state.zoomWarningMessage !== message;
      if (changedMessage) this.showZoomWarning(message, 0);
      this._turboPickWarning = message;
      if (changedMessage || this.state.turboWarningAction !== action || this.state.turboWarningIsHelp !== isHelp) this.setState({ turboWarningAction: action, turboWarningIsHelp: isHelp });
    } else {
      if (this._turboPickWarning && this.state.zoomWarningMessage === this._turboPickWarning) this.clearZoomWarning();
      this._turboPickWarning = null;
    }
  }

  private showTurboInteractionHelp() {
    if (!this.state.turboModeActive || !this.turboCoverageLayer) return;
    if (this.getTurboOrganizationId() === -1) { this.updateTurboPickWarning(this._t('appEnterAValidNumericOrganizationId')); return; }
    if (this.getTurboOrganizationId() !== undefined && (this.state.jimuMapView?.view?.zoom ?? 0) < 6) { this.updateTurboPickWarning(this._t('appZoomCloserToViewThisOrganizationSCoverage'), "show", true); return; }
    if ((this.state.jimuMapView?.view?.zoom ?? 14) < 14) {
      this.updateTurboPickWarning(this._t('appClickACoverageLineOrOverviewPointToOpen'), "zoom", true); return;
    }
    const scene = this.state.jimuMapView?.view?.type === "3d";
    this.updateTurboPickWarning(scene
      ? this._owned("3D: Hover a visible coverage dot to preview; tap or click it to open imagery. Zoom closer or reduce tilt if terrain hides dots.")
      : this._owned("Hover a coverage dot to preview; tap or click it to open imagery. Zoom closer if dots overlap. Lines alone do not select an image."), "zoom", true);
  }

  private dismissTurboInteractionHelp() {
    this._turboDismissedWarning = this.state.zoomWarningMessage === this._turboPickWarning ? this._turboPickWarning : null;
    this.clearZoomWarning();
  }

  private readonly _zoomToImagesTargetHost = {
    imageId: () => this.state.imageId,
    anchor: (imageId: string) => this._coverageSelectionTargets.anchor(this.coverageSelectionContext(), imageId)?.geometry,
    images: () => this.state.sequenceImages,
    fallbackImages: () => this._lastSuccessfulSelection?.sequenceImages,
    graphic: () => this.currentGreenGraphic,
    hasCoverage: () => !!this.turboCoverageLayer,
    pick: (pixel: { x: number; y: number }, view: __esri.MapView | __esri.SceneView, signal: AbortSignal, radius: number) =>
      this.pickCoverageZoomImage(pixel, view, signal, radius),
  };

  /** Verify a low-zoom coverage hint against the same image tiles used for point picking. */
  private async pickCoverageZoomImage(pixel: { x: number; y: number }, view: __esri.MapView | __esri.SceneView, signal: AbortSignal, radius: number, discovery?: CoverageZoomDiscovery): Promise<Pick<__esri.Graphic, "geometry"> | null> {
    if (view.zoom >= ZOOM.TILE_FETCH) {
      const graphic = await this.pickTurboGraphic(pixel, view, signal, radius, false);
      if (!discovery) return graphic;
      if (signal.aborted || graphic?.geometry?.type !== "point") return null;
      discovery.coverageSeen = true;
      const { image_id, sequence_id } = graphic.attributes ?? {};
      if (!image_id || !sequence_id) return null;
      discovery.image = { id: String(image_id), sequenceId: String(sequence_id), geometry: graphic.geometry as __esri.Point };
      return graphic;
    }
    const hint = await this.pickTurboRepresentative(pixel, view, signal, false, radius);
    if (signal.aborted || hint?.geometry?.type !== "point") return null;
    if (discovery) discovery.coverageSeen = true;
    const { longitude, latitude } = hint.geometry as __esri.Point;
    if (typeof longitude !== "number" || typeof latitude !== "number" || !Number.isFinite(longitude) || !Number.isFinite(latitude)) return null;
    const bufferMeters = 200;
    const dy = bufferMeters / 111320;
    const dx = dy / Math.max(.01, Math.cos(latitude * Math.PI / 180));
    const boxes = turboFootprintBboxes([
      { lon: longitude - dx, lat: latitude - dy },
      { lon: longitude + dx, lat: latitude + dy },
    ]);
    if (boxes.flatMap(box => Array.from(turboTiles(box, ZOOM.TILE_FETCH))).length > 4) return null;
    const filters = this.getTurboFilters();
    const best: { point?: TurboPoint; distance: number } = { distance: bufferMeters };
    for (const box of boxes) {
      await this.visitTurboPickCoverage(box, filters, signal, point => {
        if (discovery && (!point.imageId || !point.sequenceId)) return;
        const meters = distanceMeters(latitude, longitude, point.lat, point.lon);
        if (meters <= best.distance) { best.point = point; best.distance = meters; }
      }, ZOOM.TILE_FETCH);
    }
    if (!best.point || signal.aborted) return null;
    const anchor = lonLatToWebMercator(best.point.lon, best.point.lat);
    if (!anchor) return null;
    const offset = nativeCoverageOffsetMeters(ZOOM.TILE_FETCH);
    const geometry = new this.ArcGISModules.Point({ x: anchor.x + offset, y: anchor.y - offset, spatialReference: { wkid: 3857 } });
    if (discovery && best.point.sequenceId) discovery.image = { id: best.point.imageId, sequenceId: best.point.sequenceId, geometry };
    return { geometry };
  }

  private getZoomToImagesTarget(view: __esri.MapView | __esri.SceneView, signal: AbortSignal, discovery?: CoverageZoomDiscovery): Promise<number[] | __esri.Point | null> {
    const host = discovery ? {
      ...this._zoomToImagesTargetHost,
      pick: (pixel: { x: number; y: number }, currentView: __esri.MapView | __esri.SceneView, currentSignal: AbortSignal, radius: number) =>
        this.pickCoverageZoomImage(pixel, currentView, currentSignal, radius, discovery),
    } : this._zoomToImagesTargetHost;
    return zoomToImagesTarget<__esri.Point, __esri.MapView | __esri.SceneView>(view, signal, host, true);
  }

  private _coverageZoomLookup: AbortController | null = null;

  private async findCoverageZoomCenter(view: __esri.MapView | __esri.SceneView, discovery?: CoverageZoomDiscovery): Promise<number[] | __esri.Point | null> {
    const selected = selectedImageZoomTarget(this._zoomToImagesTargetHost);
    if (selected) return selected;
    const isStationary = () => view.stationary !== false;
    if (!isStationary()) return null;

    const request = new AbortController();
    this._coverageZoomLookup = request;
    const { map, scale } = view, x = view.center?.x, y = view.center?.y, revision = this._turboRequestCount;
    let deadline: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeout = new Promise<null>(resolve => {
        deadline = setTimeout(() => { resolve(null); request.abort(); }, 2500);
        request.signal.addEventListener("abort", () => resolve(null), { once: true });
      });
      const center = await Promise.race([this.getZoomToImagesTarget(view, request.signal, discovery), timeout]);
      if (this._coverageZoomLookup !== request || this.state.jimuMapView?.view !== view ||
        view.destroyed || view.map !== map || !this.state.turboModeActive || revision !== this._turboRequestCount ||
        !isStationary() || view.scale !== scale || view.center?.x !== x || view.center?.y !== y) return null;
      const target = selectedImageZoomTarget(this._zoomToImagesTargetHost) ?? center;
      if (!target) this.showToast(this._owned(discovery?.coverageSeen
        ? "Select a coverage line or point to open imagery."
        : "Search for an address or place to find imagery."));
      return target;
    } finally {
      if (deadline !== undefined) clearTimeout(deadline);
      if (this._coverageZoomLookup === request) this._coverageZoomLookup = null;
    }
  }

  private async openFoundCoverage(
    view: __esri.MapView | __esri.SceneView,
    center: number[] | __esri.Point,
    discovery: CoverageZoomDiscovery,
    selectionRevision: number,
  ) {
    const image = discovery.image;
    if (!image || center !== image.geometry || this.state.imageId || !this.state.turboModeActive ||
      this._selectionRequestId !== selectionRevision || this.state.jimuMapView?.view !== view || view.destroyed) return;
    const { longitude, latitude } = image.geometry;
    if (typeof longitude !== "number" || typeof latitude !== "number" ||
      !Number.isFinite(longitude) || !Number.isFinite(latitude)) return;
    this._coverageSelectionTargets.retain(this.coverageSelectionContext(), image.id, image.geometry, image.sequenceId);
    await this.loadSequenceById(image.sequenceId, image.id, { lon: longitude, lat: latitude });
    if (this.state.imageId === image.id && this.state.jimuMapView?.view === view && !this.state.selectionError) {
      this.showToast(this._owned("Select another map point or press Play to follow the street."));
    }
  }

  private async handleTurboWarningAction(action: "show" | "data" | "tilt" | "zoom" | "retry" | undefined = this.state.turboWarningAction) {
    this._coverageZoomLookup?.abort();
    this._coverageZoomLookup = null;
    const view = this.state.jimuMapView?.view;
    if (!view || (!this.state.turboModeActive && action !== "data")) return;
    const zoomToMapCenter = action === "data" && (view.type === "3d" || !this.state.turboModeActive);
    const discovery: CoverageZoomDiscovery | undefined = this.state.imageId || zoomToMapCenter ? undefined : {};
    const selectionRevision = this._selectionRequestId;
    if (action === "show" || action === "data" || action === "tilt") {
      try {
        if (action === "show" || action === "data") {
          const targetZoom = action === "data" ? this.getDetectionGuidanceZoom(view.type) : 14;
          const center = zoomToMapCenter
            ? selectedImageZoomTarget(this._zoomToImagesTargetHost) ?? view.center
            : await this.findCoverageZoomCenter(view, discovery);
          if (!center || this.state.jimuMapView?.view !== view || view.destroyed) return;
          if (view.type === "3d") {
            await view.goTo({ center, zoom: targetZoom + 0.5, tilt: 0 });
            if (this.state.jimuMapView?.view !== view) return;
            if (view.zoom < targetZoom) await view.goTo({ center, zoom: targetZoom + 1, tilt: 0 });
            if (view.zoom < targetZoom) {
              this.updateTurboPickWarning(this._t('appTheSceneCannotReachTheRequiredSelectionZoomCheck'));
              return;
            }
          } else await view.goTo({ center, zoom: targetZoom });
          if (discovery) await this.openFoundCoverage(view, center, discovery, selectionRevision);
        }
        else if (view.type === "3d") await view.goTo({ tilt: 0 });
        if (this.state.jimuMapView?.view === view && this.state.turboModeActive) await this.enableTurboCoverageLayer();
      } catch (error) {
        if ((error as any)?.name !== "AbortError") this.updateTurboPickWarning(this._t('appTheCameraCouldNotReachAnImageSelectionView'));
      }
    } else if (action === "retry") {
      this._turboDismissedWarning = null;
      this._turboIndexAbort.abort();
      this._turboIndexAbort = new AbortController();
      this._turboIndexPending.clear();
      this._turboIndexCache.clear();
      this._turboTileCache.clear();
      this._representativePickCache?.clear();
      this.turboCoverageLayer?.refresh();
      await this.enableTurboCoverageLayer();
    } else if (action === "zoom") {
      if (!Number.isFinite(view.scale) || view.scale <= 0) return;
      const targetScale = Math.max(view.scale / 2, (view as any).constraints?.maxScale || 0);
      if (targetScale >= view.scale && this.state.imageId) {
        this.updateTurboPickWarning(this._t('appTheMapIsAlreadyAtItsClosestAllowedScale'));
        return;
      }
      try {
        const center = await this.findCoverageZoomCenter(view, discovery);
        if (!center || this.state.jimuMapView?.view !== view || view.destroyed) return;
        await view.goTo({ center, scale: Math.min(targetScale, view.scale) });
        if (discovery) await this.openFoundCoverage(view, center, discovery, selectionRevision);
      } catch (error) {
        if ((error as any)?.name !== "AbortError" && this.state.jimuMapView?.view === view && this.state.turboModeActive) {
          this.updateTurboPickWarning(this._t('appTheMapCouldNotZoomCloserUseTheMap'));
        }
      }
    }
  }

  /** Click-only overview/sequence selection; never fabricates an image hover. */
  private async pickTurboRepresentative(screen: { x: number; y: number }, view: __esri.MapView | __esri.SceneView, signal: AbortSignal, preview = false, searchRadius?: number): Promise<__esri.Graphic | null> {
    if (!this.turboCoverageLayer || view.zoom >= 14 || view.stationary === false || signal.aborted) return null;
    if (view.zoom < 6 && (this.state.turboFilterOnFoot !== undefined || this.getTurboOrganizationId() !== undefined)) return null;
    const revision = this._turboRequestCount;
    const radius = searchRadius ?? TURBO_LIMITS.pickRadiusPx;
    const ground = view.toMap(screen) as __esri.Point;
    if (!ground) return null;
    const samples = [[-radius, -radius], [radius, -radius], [radius, radius], [-radius, radius]].map(([x, y]) => view.toMap({ x: screen.x + x, y: screen.y + y }) as __esri.Point).filter(Boolean);
    const boxes = turboFootprintBboxes(samples.filter(p => p.longitude != null && p.latitude != null).map(p => ({ lon: p.longitude!, lat: p.latitude! })));
    let best = radius * radius;
    let selected: { id: string; sequence?: string; pixel: { x: number; y: number }; geometry: __esri.Point } | null = null;
    const filters = this.getTurboFilters();
    const zoom = Math.max(0, Math.min(14, Math.floor(view.zoom)));
    const tiles = new Map<string, [number, number, number]>();
    for (const box of boxes) for (const tile of turboTiles(box, zoom)) {
      tiles.set(tile.join("/"), tile);
      if (tiles.size > 4) return null;
    }
    const density = zoom >= 6 && zoom < 10
      ? this._sequenceDiagnostics?.beginDensity?.(view.zoom, preview, radius, tiles.size) : undefined;
    const overview = zoom < 6;
    // A warm pick can bypass getTurboTileBuffer entirely after a credential change.
    if (this._tileRequestToken != null && this._tileRequestToken !== this.accessToken) this._representativePickCache?.clear();
    let dwell: Promise<void> | undefined;
    let sourceRank = 0;
    const regionalScene = preview && view.type === '3d' && zoom >= 6 && zoom < 10;
    const lon = ground.longitude, lat = ground.latitude;
    const centre = regionalScene && lon != null && lat != null && Number.isFinite(lon) && Number.isFinite(lat)
      ? [...turboTiles([lon, lat, lon, lat], zoom)][0]?.join('/') : undefined;
    let previewOnly = false;
    const loadIndex = async (tileCoordinates: [number, number, number]) => {
      const tileKey = tileCoordinates.join("/");
      if (signal.aborted) return null;
      const cache = this._representativePickCache ??= new RepresentativePickCache();
      const report = this._sequenceDiagnostics?.reportRegionalTiming;
      // The representative cache can join a pending index without calling its loader.
      let joined = false;
      const onJoin = () => {
        joined = true;
        if (!preview) this._sharedTileRequests?.promote(`${this.accessToken}:${tileCoordinates[2]}/${tileCoordinates[0]}/${tileCoordinates[1]}`);
      };
      const cacheKey = `${tileKey}/${overview ? "overview" : "sequence"}`;
      if (regionalScene && cache.status?.(cacheKey) !== 'warm') this._pendingCoverageHover?.reveal?.(signal);
      if (preview && this._nativeCoverageLoading?.() && !cache.hasOrPending(cacheKey)) {
        const lifecycle = this._turboIndexAbort.signal;
        const delay = dwell ??= this.coldPickDelay(tileCoordinates, signal, lifecycle);
        if (delay) {
          await delay;
          if (signal.aborted || lifecycle.aborted || revision !== this._turboRequestCount || !view.stationary) return null;
        }
      }
      const lookupStarted = report ? performance.now() : 0;
      if (report) {
        const state = cache.status(cacheKey);
        sourceRank = Math.max(sourceRank, state === 'cold' ? 2 : state === 'joined' ? 1 : 0);
      }
      const measure = this._sequenceDiagnostics?.measureRepresentative;
      const tileEvent = this._sequenceDiagnostics?.tileEvent;
      const slice = this._sequenceDiagnostics?.tileSlice;
      const lifecycle = this._turboIndexAbort.signal;
      const pendingIndex = cache.get(cacheKey, async () => {
        const tileStarted = report ? performance.now() : 0;
        const buffer = await this.getTurboTileBuffer(tileCoordinates, lifecycle, false, undefined, !preview, preview, 'regionalPick');
        report?.('representativeTileLoad', performance.now() - tileStarted);
        if (!buffer.byteLength) return null;
        if (this._tileWorker && view.type === '3d' && zoom >= 6 && zoom < 10 && buffer.byteLength >= 4 * 1024 * 1024) {
          if (lifecycle.aborted) throw new DOMException('Cancelled', 'AbortError');
          const prepared = await this._tileWorker.build(buffer, lifecycle);
          if (lifecycle.aborted || revision !== this._turboRequestCount) throw new DOMException('Cancelled', 'AbortError');
          if (prepared) return prepared;
        }
        const started = report ? performance.now() : 0;
        const layer = new VectorTile(new Pbf(new Uint8Array(buffer))).layers[overview ? "overview" : "sequence"];
        slice?.('decode', started, buffer.byteLength, layer?.length ?? 0);
        report?.('representativeDecode', performance.now() - started);
        return layer ? { length: layer.length, buffer, feature: (index: number) => layer.feature(index) } : null;
      }, lifecycle, report, onJoin, this._sequenceDiagnostics?.reportPick,
        measure && ((...sizes) => {
          measure(...sizes);
          tileEvent?.(`${tileCoordinates[2]}/${tileCoordinates[0]}/${tileCoordinates[1]}`, 'builds');
        }), slice);
      // cache.get registers a new producer synchronously or joins a pending one.
      if (centre === tileKey) this._sharedTileRequests?.focusHover?.(
        `${this.accessToken}:${tileCoordinates[2]}/${tileCoordinates[0]}/${tileCoordinates[1]}`, signal);
      const indexed = await pendingIndex;
      if (signal.aborted) return null;
      if (report) {
        const elapsed = performance.now() - lookupStarted;
        report(preview ? 'representativeHoverWait' : 'representativeClickWait', elapsed);
        if (joined) report('representativeJoinWait', elapsed);
      }
      return indexed;
    };
    // Overlap at most two required boundary tiles. Keep the original scan
    // order so network completion cannot break ties between features.
    const requested = [...tiles.values()];
    // At tile boundaries, try fully indexed lines first. Cold-only batches still overlap.
    const adaptive = preview && zoom >= 6 && zoom < 12 && requested.length > 1;
    const warm = adaptive ? requested.filter(t => this._representativePickCache?.status?.(t.join("/") + "/sequence") === "warm") : [];
    const split = warm.length > 0 && warm.length < requested.length;
    // Preserve the warm shortcut and original tie order. Start the pointer tile
    // in the first cold batch even at a four-tile corner.
    const ordered = split ? [...warm, ...requested.filter(t => !warm.includes(t))] : requested.slice();
    const firstCold = split ? warm.length : 0;
    const centreIndex = centre ? ordered.findIndex(t => t.join('/') === centre) : -1;
    if (centreIndex > firstCold) ordered.splice(firstCold, 0, ...ordered.splice(centreIndex, 1));
    let bestOrder = -1;
    // One pass over the existing sources. Prefer 2px for the first 32 eligible
    // features, then allow 4px. Without an inner hit, keep the normal nearest pick.
    const progressive = preview && zoom >= 6 && zoom < 10 && radius === 8 &&
      (this._progressivePick === '1' || (this._progressivePick === 'audit' && !!density));
    let examined = 0;
    let shortcut: { stage: number; pixel: { x: number; y: number }; sequence: string;
      at: number; projections: number; offsetPx: number } | undefined;
    scan: for (let i = 0; i < ordered.length;) {
      // Only broaden hover tolerance for filtered, projected lines at mixed tile boundaries.
      const standardRadius = zoom < 9 ? 4 : 1;
      if (split && i === warm.length && selected && best <= (regionalScene ? 6 : standardRadius) ** 2) {
        previewOnly = best > standardRadius ** 2;
        if (previewOnly) this._sequenceDiagnostics?.reportPick?.('sceneWarmBoundary');
        this._sequenceDiagnostics?.reportPick?.('adaptiveBoundary');
        break;
      }
      if (signal.aborted || revision !== this._turboRequestCount || this.state.jimuMapView?.view !== view) return null;
      const batch = ordered.slice(i, split && i < warm.length ? Math.min(i + 2, warm.length) : i + 2);
      i += batch.length;
      if (batch.length === 2) this._sequenceDiagnostics?.reportPick?.('representativePair');
      const waitAt = density ? performance.now() : 0;
      const results = await Promise.all(batch.map(loadIndex));
      if (density) density.row.tileWaitMs += performance.now() - waitAt;
      for (const [offset, indexed] of results.entries()) {
        if (signal.aborted || revision !== this._turboRequestCount) return null;
        if (!indexed) continue;
        const tileCoordinates = batch[offset];
        const order = requested.indexOf(tileCoordinates);
        const source = indexed.query(boxes, tileCoordinates);
        if (density) {
          density.row.loaded++;
          density.row.bytes += indexed.sourceBytes ?? 0;
          density.row.candidates += source.length;
        }
        const [tx, ty, tz] = tileCoordinates, n = 2 ** tz;
        let pickDeadline = performance.now() + 8, vertexChecks = 0;
        for (let i = 0; i < source.length; i++) {
          if ((i & 31) === 0 && performance.now() >= pickDeadline) {
            const yieldAt = density ? performance.now() : 0;
            await new Promise(resolve => setTimeout(resolve, 0));
            if (density) density.row.yieldMs += performance.now() - yieldAt;
            if (signal.aborted) return null; pickDeadline = performance.now() + 8;
          }
          const feature = source.feature(i), props = feature.properties;
          if (!turboPointMatches(props, filters)) continue;
          const id = overview ? props.id : props.image_id;
          if (id === undefined || id === null) continue;
          let inside = false;
          if (density) density.row.eligible++;
          if (progressive) examined++;
          const extent = Number(feature.extent) || 4096;
          for (const path of feature.loadGeometry()) {
            let previous: { x: number; y: number } | null = null;
            for (const vertex of path) {
              if ((++vertexChecks & 31) === 0 && performance.now() >= pickDeadline) {
                const yieldAt = density ? performance.now() : 0;
                await new Promise(resolve => setTimeout(resolve, 0));
                if (density) density.row.yieldMs += performance.now() - yieldAt;
                if (signal.aborted) return null; pickDeadline = performance.now() + 8;
              }
              if (density) density.row.vertices++;
              const lon = (tx + vertex.x / extent) / n * 360 - 180;
              const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + vertex.y / extent) / n))) * 180 / Math.PI;
              const coords = lonLatToWebMercator(lon, lat);
              if (!coords) { previous = null; continue; }
              const geometry = new this.ArcGISModules.Point({ ...coords, ...(view.type === "3d" ? { z: ground.z || 0 } : {}) });
              const projectAt = density ? performance.now() : 0;
              const pixel = view.toScreen(geometry);
              if (density) { density.row.projections++; density.row.projectionMs += performance.now() - projectAt; }
              if (!pixel) { previous = null; continue; }
              let nearest = pixel;
              if (previous && !overview) {
                const dx = pixel.x - previous.x, dy = pixel.y - previous.y;
                const fraction = Math.max(0, Math.min(1, ((screen.x - previous.x) * dx + (screen.y - previous.y) * dy) / (dx * dx + dy * dy || 1)));
                nearest = { x: previous.x + fraction * dx, y: previous.y + fraction * dy };
              }
              const distance = (nearest.x - screen.x) ** 2 + (nearest.y - screen.y) ** 2;
              if (density && distance <= radius * radius) {
                if (!inside) { density.row.inRadius++; inside = true; }
                density.candidate(String(props.id || ''), String(id), nearest, distance);
              }
              if (distance < best || (distance === best && order >= bestOrder)) { bestOrder = order; best = distance; selected = { id: String(id), sequence: overview ? undefined : String(props.id || ""), pixel: nearest, geometry: overview ? geometry : (view.toMap(nearest) as __esri.Point || ground) }; }
              if (progressive && !shortcut && selected?.sequence && best <= (examined > 32 ? 16 : 4)) {
                shortcut = { stage: best <= 4 ? 2 : 4, pixel: selected.pixel, sequence: selected.sequence,
                  at: performance.now(), projections: density?.row.projections ?? 0, offsetPx: Math.sqrt(best) };
                if (this._progressivePick === '1') {
                  previewOnly = true;
                  break scan;
                }
              }
              previous = pixel;
            }
          }
        }
      }
    }
    if (signal.aborted || revision !== this._turboRequestCount || this.state.jimuMapView?.view !== view) return null;
    const sample = density?.finish(sourceRank, best, selected, point => {
      const a = selected?.geometry, b = view.toMap(point) as __esri.Point | null;
      if (a?.latitude == null || a.longitude == null || b?.latitude == null || b.longitude == null) return;
      return distanceMeters(a.latitude, a.longitude, b.latitude, b.longitude);
    });
    if (sample && progressive) {
      const audit = this._progressivePick === 'audit';
      sample.progressive = { mode: audit ? 'audit' : 'live', stage: shortcut?.stage ?? 8,
        offsetPx: shortcut?.offsetPx, examined,
        ...(audit && shortcut && selected ? {
          sameSequence: shortcut.sequence === selected.sequence,
          separationPx: Math.hypot(shortcut.pixel.x - selected.pixel.x, shortcut.pixel.y - selected.pixel.y),
          remainingProjections: (density?.row.projections ?? 0) - shortcut.projections,
          remainingMs: performance.now() - shortcut.at
        } : {}) };
      // The live scan has no full-search reference for the legacy comparisons.
      if (!audit && shortcut) { delete sample.first; delete sample.tight; }
    }
    if (!selected) return null;
    // A line selects its representative image, not the frame at the clicked coordinate.
    // Representative guidance is shown inside the imagery loading card, not a competing toast.
    const picked = new this.ArcGISModules.Graphic({ geometry: selected.geometry, attributes: { ...(previewOnly ? { turbo_preview_only: true } : {}), image_id: selected.id, sequence_id: selected.sequence, turbo_representative: true, turbo_nearest_sequence: !!selected.sequence, turbo_sequence_hover: preview && !!selected.sequence, turbo_pointer_x: screen.x, turbo_pointer_y: screen.y, turbo_screen_x: selected.pixel.x, turbo_screen_y: selected.pixel.y } });
    if (preview && this._sequenceDiagnostics?.pointerTiming)
      this._pickSources.set(picked, sourceRank === 2 ? 'cold' : sourceRank === 1 ? 'joined' : 'warm');
    if (sample) density?.link(picked, sample);
    return picked;
  }

  private async pickTurboGraphic(screen: { x: number; y: number }, view: __esri.MapView | __esri.SceneView, signal: AbortSignal, radius: number = TURBO_LIMITS.pickRadiusPx, announce = true, click = false): Promise<__esri.Graphic | null> {
    if (!this.turboCoverageLayer || view.zoom < 14 || view.map.findLayerById(LAYER_IDS.COVERAGE_VT) !== this.turboCoverageLayer) return null;
    const corners = [[-radius, -radius], [radius, -radius], [radius, radius], [-radius, radius], [0, 0]]
      .map(([dx, dy]) => view.toMap({ x: screen.x + dx, y: screen.y + dy }) as __esri.Point | null)
      .filter((point): point is __esri.Point & { longitude: number; latitude: number } => !!point && point.longitude != null && point.latitude != null && Number.isFinite(point.longitude) && Number.isFinite(point.latitude));
    if (!corners.length) return null;
    // Native circles use a measured source-grid offset; query the raw index with its inverse.
    const displayOffset = nativeCoverageOffsetMeters(ZOOM.TILE_FETCH);
    const boxes = turboFootprintBboxes(nativeCoverageSourceFootprint(corners, ZOOM.TILE_FETCH));
    const revision = this._turboRequestCount;
    const filters = this.getTurboFilters();
    let nearest: TurboPoint | null = null;
    let nearestScreen: { x: number; y: number } | null = null;
    let nearestGeometry: __esri.Point | null = null;
    let bestDistance = radius * radius;
    const projection = new this.ArcGISModules.Point({ x: 0, y: 0, spatialReference: { wkid: 3857 } });
    // The vector tiles are ground-draped in SceneView. The local toMap result
    // supplies terrain height; projecting every candidate at sea level misses
    // dots on elevated terrain. Within this small pick window use that height.
    if (view.type === "3d") projection.z = corners[corners.length - 1].z || 0;
    for (const bbox of boxes) await this.visitTurboPickCoverage(bbox, filters, signal, (point: TurboPoint) => {
      const geometry = lonLatToWebMercator(point.lon, point.lat);
      if (!geometry) return;
      // Presentation only: preserve the raw point and reuse the existing terrain height.
      projection.x = geometry.x + displayOffset;
      projection.y = geometry.y - displayOffset;
      const pixel = view.toScreen(projection);
      if (!pixel) return;
      const distance = (pixel.x - screen.x) ** 2 + (pixel.y - screen.y) ** 2;
      if (distance <= bestDistance) { nearest = point; nearestScreen = { x: pixel.x, y: pixel.y }; nearestGeometry = projection.clone(); bestDistance = distance; }
    }, undefined, click, announce && !click);
    if (signal.aborted || revision !== this._turboRequestCount || !nearest || !nearestScreen) return null;
    if (announce) this.showTurboInteractionHelp();
    const selected = nearest as TurboPoint;
    return new this.ArcGISModules.Graphic({
      geometry: nearestGeometry,
      attributes: {
        oid: selected.imageId, image_id: selected.imageId, sequence_id: selected.sequenceId, captured_at: selected.capturedAt, date_category: selected.year,
        turbo_screen_x: (nearestScreen as { x: number; y: number }).x, turbo_screen_y: (nearestScreen as { x: number; y: number }).y
      },
    });
  }

  /** SDK hit testing is only for actual feature/graphics layers, never Turbo tiles. */
  private async hitTestHoverLayers(view: __esri.MapView | __esri.SceneView, screen: { x: number; y: number }): Promise<any> {
    const layers = [this._pointCloudMapLayer?.layer, this.mapillaryObjectsFeatureLayer, this.mapillaryTrafficSignsFeatureLayer, ...(this._places?.hoverLayers || [])].filter(Boolean) as __esri.Layer[];
    if (!layers.length) return { results: [] };
    try {
      this._sequenceDiagnostics?.frameAction?.('hoverHitTest');
      const measure = this._sequenceDiagnostics?.measureSync;
      return await (measure ? measure('hoverHitTest', () => view.hitTest(screen, { include: layers })) : view.hitTest(screen, { include: layers }));
    } catch (err) {
      this.log("[Hover] Feature hit test failed", err);
      return { results: [] }; // A different layer's failure must not disable Turbo hover.
    }
  }

  /** Register default-off console diagnostics. Reads only existing tile caches when enabled;
   * native style ownership and cancellation belong to the temporary diagnostic module.
   */
  private installCoverageAlignmentDiagnostic() {
    this._coverageAlignmentDiagnostic ??= new NativeCoverageAlignmentDiagnostic({
      id: String(this.props.id || "explorer"),
      read: () => {
        const view = this.state.jimuMapView?.view;
        if (!view) return null;
        return {
          view, layer: this.turboCoverageLayer, revision: this._turboRequestCount,
          geometry: this._turboHoverGraphic?.geometry, overlay: this._turboHoverOverlay,
          sourceZoom: ZOOM.TILE_FETCH, closeZoom: TURBO_LIMITS.closeZoom,
          hybridReady: false, hybridVisible: false, hybridFallback: false
        };
      },
      cached: tile => {
        const key = tile.join("/");
        const index = this._turboIndexCache.get(key);
        const [x, y, z] = tile;
        const buffer = index?.buffer || this._turboTileCache.get(`${z}/${x}/${y}`);
        if (!buffer?.byteLength) return null;
        const layer = new VectorTile(new Pbf(new Uint8Array(buffer))).layers.image;
        return layer ? { layer, indexed: index ? i => ({ x: index.xs[i], y: index.ys[i] }) : undefined } : null;
      },
      project: (context, lon, lat) => {
        const coordinates = lonLatToWebMercator(lon, lat);
        if (!coordinates || !this.ArcGISModules?.Point) return null;
        const point = new this.ArcGISModules.Point({
          ...coordinates,
          ...(context.view.type === "3d" ? { z: context.geometry?.z || 0 } : {})
        });
        return context.view.toScreen(point);
      },
    });
  }

  private clearTurboHoverDetails(preserveSequenceHighlight = false) {
    this._pendingCoverageHover?.clear();
    this._coverageFrameHoverTarget = null;
    this._coverageFrameLookup?.clearHover();
    this._turboHoverInfoAbort?.abort();
    this._turboHoverInfoAbort = null;
    this._renderedCoveragePreviewOwner = undefined;
    if (this._hoverTimeout) clearTimeout(this._hoverTimeout);
    this._hoverTimeout = null;
    this._currentHoveredFeatureId = null;
    this._provisionalSceneOwner = undefined;
    this._turboHoveredScreen = null;
    if (this.tooltipDiv) hideImageryHoverCard(this.tooltipDiv, this._presentation);
    this.clearTurboHover();
    if (!preserveSequenceHighlight) this.highlightSequenceOnVTL(null);
  }

  /** One pulse and one metadata request for the image actually under the pointer. */
  private updateTurboHover(graphic: __esri.Graphic, globalX: number, globalY: number, dwellMs?: number, pointerAt?: number) {
    const attrs = graphic.attributes;
    const pickedAt = this._sequenceDiagnostics?.reportPick ? performance.now() : undefined;
    const view = this.state.jimuMapView?.view;
    const imageId = String(attrs?.image_id || "");
    if (!imageId) { this.clearTurboHoverDetails(); return; }
    const individualPoint = !!view && view.zoom >= ZOOM.TILE_FETCH && !attrs.turbo_representative;
    const changed = this._currentHoveredFeatureId !== imageId || this._hoveredCoveragePoint !== individualPoint;
    this._hoveredCoveragePoint = individualPoint;
    // The next point updates membership below; do not clear/rebuild the same
    // sequence's styles while moving between its images.
    if (changed) this.clearTurboHoverDetails(true);
    this._currentHoveredFeatureId = imageId;
    // Capture scalar state because ArcGIS can mutate the current extent in place.
    const context = this._previewClick && view && view.zoom >= 6 && view.zoom < 10 && attrs.turbo_representative
      ? () => JSON.stringify([view.extent?.xmin, view.extent?.ymin, view.extent?.xmax, view.extent?.ymax,
          view.type === '3d' ? view.camera?.heading : view.rotation, view.type === '3d' ? view.camera?.tilt : 0,
          view.width, view.height, this.getTurboFilters()]) : undefined;
    const snapshot = context?.();
    this._turboHoveredScreen = {
      validContext: context ? () => context() === snapshot : undefined,
      previewOnly: !!attrs.turbo_preview_only,
      markerStart: view?.type === '3d' && view.zoom >= 6 && view.zoom < 10 ? pointerAt : undefined,
      x: attrs.turbo_screen_x, y: attrs.turbo_screen_y, view, revision: this._turboRequestCount,
      zoom: view?.zoom, sequence: attrs.sequence_id ? String(attrs.sequence_id) : undefined
    };
    this.showTurboHover(graphic); // Visual feedback never waits for metadata or a tooltip.
    this.highlightSequenceOnVTL(attrs.sequence_id ? String(attrs.sequence_id) : null);
    if (!attrs.turbo_representative) this._coverageSelectionTargets.hover(
      this.coverageSelectionContext(), imageId, graphic.geometry as __esri.Point, attrs.sequence_id);
    this._coverageAlignmentDiagnostic?.capture(graphic, globalX, globalY);
    const previousFrameTarget = this._coverageFrameHoverTarget;
    this.prepareCoverageFrameHover(graphic);
    const regionalHover = !!attrs.turbo_representative && !!attrs.sequence_id && !!view && view.zoom >= 6 && view.zoom < 14;
    const frameTarget = regionalHover ? this._coverageFrameHoverTarget : null;
    const movedOnLine = regionalHover && frameTarget !== previousFrameTarget;
    if ((!changed && !movedOnLine) || !this.tooltipDiv) return;
    const bounds = this.state.jimuMapView?.view?.container?.getBoundingClientRect();
    positionImageryHoverCard(this.tooltipDiv, bounds || { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight }, globalX, globalY);
    const frames = this.state.sequenceImages || [];
    const sequenceId = attrs.sequence_id ? String(attrs.sequence_id) : undefined;
    const organizationId = this.getTurboOrganizationId();
    const localRoute = !!attrs.turbo_representative && !!sequenceId && organizationId === undefined &&
      this.state.sequenceId === sequenceId && !!this._liveSequenceFrames.complete;
    const geometry = graphic.geometry as __esri.Point;
    const location = frameTarget?.location || (Number.isFinite(geometry?.longitude) && Number.isFinite(geometry?.latitude)
      ? { lon: geometry.longitude, lat: geometry.latitude } : undefined);
    const localKey = localRoute && location ? JSON.stringify([sequenceId, location.lon, location.lat]) : undefined;
    // Tile hints cannot override the active-route click policy; local hints also bind to the route array.
    let cachedPreviewId = localKey ? this._hoverBearingHints.peek(view, frames, localKey)
      : regionalHover && frameTarget ? frameTarget.adaptiveId ?? this._coverageFrameLookup?.peek(view, sequenceId!, frameTarget.location)
        : !regionalHover && !localRoute ? imageId : undefined;
    // Only a resolved hint can transfer ownership. Unknown locations keep normal cancellation.
    const pending = this._regionalMetadata;
    if (movedOnLine && !changed && frameTarget && cachedPreviewId && pending &&
        pending.id === cachedPreviewId && pending.controller === this._turboHoverInfoAbort &&
        pending.follow(frameTarget)) return;
    // Metadata may change along the same representative line; leave its pulse and picking intact.
    if (movedOnLine && !changed) {
      this._turboHoverInfoAbort?.abort();
      if (this._hoverTimeout) clearTimeout(this._hoverTimeout);
      this._turboHoverBearing?.clear();
    }
    const controller = new AbortController(); this._turboHoverInfoAbort = controller;
    const finishPreview = this._hoverPreviewStatus?.begin(controller.signal);
    let ownedTarget = frameTarget;
    const isCurrent = () => !controller.signal.aborted && this._currentHoveredFeatureId === imageId &&
      this.state.turboModeActive && this.state.jimuMapView?.view === view && (!regionalHover || this._coverageFrameHoverTarget === ownedTarget) &&
      (!localRoute || (this.state.sequenceImages === frames && this.state.sequenceId === sequenceId)) && !!this.tooltipDiv;
    const started = performance.now();
    const pointerZoom = view?.zoom;
    const recordPointer = (stage: 'pick' | 'exact' | 'sequence' | 'adaptive') => {
      if (pointerAt === undefined || pointerZoom == null) return;
      const source = this._pickSources?.get(graphic);
      const timing = this._sequenceDiagnostics?.pointerTiming;
      if (source) timing?.(stage, pointerZoom, performance.now() - pointerAt, source);
      else timing?.(stage, pointerZoom, performance.now() - pointerAt);
    };
    recordPointer('pick');
    const progressive = regionalHover && !localRoute && view?.type === '3d' && view.zoom >= 6 && view.zoom < 10;
    let firstArtwork = false;
    const markArtwork = (decoded: boolean) => {
      if (!progressive || firstArtwork || pointerAt == null) return;
      firstArtwork = true;
      const elapsed = performance.now() - pointerAt;
      const timing = this._sequenceDiagnostics?.reportRegionalTiming;
      timing?.('pointerFirstThumbnail', elapsed);
      timing?.(decoded ? 'pointerFirstDecoded' : 'pointerFirstNotDecoded', elapsed);
      const source = this._pickSources?.get(graphic);
      if (source) timing?.(source === 'warm' ? 'pointerFirstWarm' : source === 'joined' ? 'pointerFirstJoined' : 'pointerFirstCold', elapsed);
    };
    let exactRecorded = false;
    const normalDwell = individualPoint && dwellMs !== undefined ? dwellMs
      : regionalHover ? Math.max(150, TURBO_LIMITS.hoverDetailsDelayMs) : TURBO_LIMITS.hoverDetailsDelayMs;
    // Only uncached preview timers use this grace period. Picking and click promotion stay live.
    const dwell = this._nativeCoverageLoading?.() ? Math.max(250, normalDwell) : normalDwell;
    const totalTiming = this._sequencePerformance?.begin('hover-to-thumbnail', started);
    const tracePreview = this._sequenceDiagnostics?.previewAudit ? totalTiming : undefined;
    const audit = this._sequenceDiagnostics?.previewAudit;
    const delivery = regionalHover && !localRoute && view?.type === '2d' && tracePreview?.mark && audit?.delivery
      ? audit.open(tracePreview.mark) : undefined;
    let history: HoverArtwork | undefined;
    let assignedAt: number | undefined;
    if (delivery && audit) {
      const histories = this._deliveryHistory ??= new WeakMap<object, HoverArtwork>();
      history = histories.get(audit);
      if (!history) histories.set(audit, history = new HoverArtwork());
    }
    if (tracePreview) {
      if (regionalHover && location && !localRoute && this._sequenceDiagnostics?.regionalWaits)
        tracePreview.mark?.('regionalLink', String(this._sequenceDiagnostics.regionalWaits.link(location)));
      tracePreview.mark?.(individualPoint ? 'previewPoint' : localRoute ? 'previewLocal' : regionalHover ? 'previewRegional' : 'previewOther');
      controller.signal.addEventListener('abort', () => {
        if (delivery && delivery.events.fallbackRequested != null && delivery.events.fallbackShown == null &&
            delivery.events.fallbackPromoted == null) delivery.event('fallbackStopped', performance.now() - started);
        tracePreview.cancel();
      }, { once: true });
    }
    if (pickedAt !== undefined) totalTiming?.mark?.('pickSetup', String(started - pickedAt));
    let reusedId: string | undefined;
    let artworkAt: number | undefined;
    let enriched = false;
    const sharedArt = (id: string, confirmed = false) => {
      if (!progressive || this._captureAvailability?.reason(id)) return;
      const art = this._hoverArtwork?.read(this.accessToken, id);
      if (art?.source !== 'hover') return art;
      if (!confirmed || !this._sequenceDiagnostics?.sequenceFirst) return;
      if (hasDecodedHoverImage(this.tooltipDiv, id, art.url)) return art;
      this._sequenceDiagnostics.reportPick?.('artworkHoverPixelsMissing');
    };
    let thumbnailTiming: ReturnType<SequencePerformance['begin']> | undefined;
    const swap = this._seamlessPreview && regionalHover && !localRoute && view?.type === '2d' ? {
      signal: controller.signal, current: () => !!isCurrent(),
      held: () => delivery?.event('fallbackHeld', performance.now() - started),
      replaced: () => {
        if (delivery && delivery.events.fallbackShown != null)
          delivery.event('fallbackReplaced', performance.now() - started);
      },
    } : undefined;
    const showCard = (data: any, fallbackDate: any, loading: boolean, settled?: () => void) => {
      if (!this.tooltipDiv) return;
      if (!swap && delivery && delivery.events.fallbackShown != null)
        delivery.event('fallbackReplaced', performance.now() - started);
      if (this._provisionalSceneOwner === controller) this._provisionalSceneOwner = undefined;
      const decoded = !!this._sequenceDiagnostics?.reportPick && !!data?.thumb_256_url && data.id != null &&
        hasDecodedHoverImage(this.tooltipDiv, String(data.id), data.thumb_256_url);
      if (data?.thumb_256_url && !thumbnailTiming) {
        if (data.id != null) this._sequenceDiagnostics?.previewVisit?.(String(data.id), data.thumb_256_url);
        if (this._sequenceDiagnostics?.reportPick && data.id != null)
          this._sequenceDiagnostics.reportPick(decoded
            ? 'thumbnailDecodedHit' : 'thumbnailDecodedMiss');
        totalTiming?.mark?.('thumbnailStart');
        thumbnailTiming = this._sequencePerformance?.begin('hover-thumbnail');
      }
      renderImageryHoverCard(this.tooltipDiv, data, fallbackDate, loading, this._presentation, settled, undefined, () => {
        if (!isCurrent()) return;
        if (reusedId && loading && !enriched && artworkAt === undefined && this._sequenceDiagnostics?.reportPick) {
          artworkAt = performance.now();
          this._sequenceDiagnostics.reportPick('artworkBeforeMetadata');
        }
        if (delivery && assignedAt !== undefined) delivery.loaded(data.thumb_256_url, assignedAt, performance.now());
        markArtwork(decoded);
        if (!exactRecorded) { recordPointer(frameTarget?.adaptiveId ? 'adaptive' : 'exact'); exactRecorded = true; }
        thumbnailTiming?.finish();
        totalTiming?.finish();
      }, undefined, reusedId || tracePreview ? event => {
        if (event === 'thumbnailError') tracePreview?.mark?.('imageError');
        if (delivery && (event === 'thumbnailSourceSet' || event === 'thumbnailRestored' ||
            event === 'thumbnailLiveReuse' || event === 'thumbnailError')) delivery.event(event, performance.now() - started);
        if (reusedId && event === 'thumbnailError') this._hoverArtwork?.discard(String(data.id), data.thumb_256_url);
        this._sequenceDiagnostics?.reportPick?.(event);
      } : this._sequenceDiagnostics?.reportPick,
      !loading && !data?.thumb_256_url && !!this._captureAvailability?.reason(String(data?.id)),
      totalTiming?.mark ? () => {
        if (delivery) assignedAt = performance.now();
        totalTiming.mark?.('imageSource');
      } : undefined, swap);
    };
    const present = (previewId: string, data: any, fallbackDate: any) => {
      if (!isCurrent()) return;
      const panorama = data.is_pano === true;
      if (String(data.id) === previewId && this._turboHoverAnchor &&
          (!panorama || (individualPoint && view && view.zoom >= ZOOM.TILE_FETCH && previewId === imageId))) {
        this._turboHoverBearing ??= new HoverBearingSector(
          properties => new this.ArcGISModules.Point(properties), () => document.createElement('div'));
        const readPanoramaBearing = panorama ? () => {
          const viewer = this.mapillaryViewer;
          if (!viewer || String(this.state.imageId) !== previewId) return undefined;
          const confirmed = this._currentImageBearing.read(viewer, previewId);
          return confirmed === undefined ? undefined : this._sharedStartupBearing ?? confirmed;
        } : undefined;
        this._turboHoverBearing.show(this._turboHoverAnchor, hoverPreviewBearing(data),
          panorama ? ZOOM.TILE_FETCH : undefined, readPanoramaBearing);
      }
      sequencePreviewVisible = false;
      this._renderedCoveragePreviewOwner = controller;
      showCard(data, fallbackDate, false, finishPreview);
      this.highlightSequenceOnVTL(data.sequence || attrs.sequence_id || null);
    };
    const showPreviewNotice = (notice: string) => {
      renderImageryHoverCard(this.tooltipDiv, null, undefined, false, this._presentation, finishPreview, notice);
    };
    const logPreviewFailure = (stage: "nearby frame" | "image details", error: unknown) => {
      this._sequenceDiagnostics?.reportPick?.(stage === 'nearby frame' ? 'previewNearbyFailed' : 'previewDetailsFailed');
      if ((error as any)?.status === 429) {
        this._sequenceDiagnostics?.reportPick?.('previewRateLimited');
        return;
      }
      if (error instanceof Error && error.name === 'TimeoutError') this._sequenceDiagnostics?.reportPick?.('previewTimedOut');
      const status = error instanceof Error ? /^Image details: HTTP (\d{3}(?: code=\d{1,10}(?: subcode=\d{1,10})?)?)$/.exec(error.message)?.[1] : undefined;
      const reason = status ? `HTTP ${status}` : error instanceof Error && error.name === "TimeoutError" ? "timeout" : "request failed";
      console.warn(`[Mapillary] Hover preview: ${stage} ${reason}`);
    };
    const requestPreviewMetadata = (previewId: string, signal: AbortSignal, exact = false) => this.runSequenceBackground(async requestSignal => {
      if (exact) totalTiming?.mark?.('metadataSlot');
      // Another preview may have completed while this job waited for a slot.
      const ready = this._turboMetadataCache.get(previewId);
      if (ready?.thumb_256_url && String(ready.id) === previewId && !needsHoverBearingMetadata(ready)) {
        this._sequenceDiagnostics?.reportPick?.('previewMetadataHit');
        return ready;
      }
      this._sequenceDiagnostics?.previewVisit?.(previewId);
      this._sequenceDiagnostics?.reportPick?.('previewMetadataRequest');
      if (exact) totalTiming?.mark?.('metadataRequest');
      const requestToken = this.accessToken;
      const response = await graphRequest('hover', `${GRAPH_API.BASE}/${previewId}?fields=id,sequence,geometry,creator,captured_at,thumb_256_url,thumb_1024_url,computed_compass_angle,compass_angle,is_pano`, {
        headers: { Authorization: `OAuth ${this.accessToken}` }, signal: requestSignal,
      });
      if (exact) totalTiming?.mark?.('metadataHeaders');
      if (response.status === 400) {
        // Graph messages can include identifiers. Only retain bounded numeric codes.
        let detail = "";
        try {
          const error = (await response.json())?.error;
          const valid = (value: unknown) => typeof value === "number" && Number.isInteger(value) && value >= 0 && value < 1e10;
          if (valid(error?.code)) {
            detail = ` code=${error.code}`;
            if (valid(error.error_subcode)) detail += ` subcode=${error.error_subcode}`;
          }
        } catch { /* Non-JSON errors still report the HTTP status. */ }
        throw new Error(`Image details: HTTP 400${detail}`);
      }
      if (!response.ok) throw new Error(`Image details: HTTP ${response.status}`);
      const data = await response.json();
      if (history && exact && requestToken === this.accessToken && !requestSignal.aborted && isCurrent())
        history.rememberHover(requestToken, previewId, data);
      if (exact && sequenceFirst && requestToken === this.accessToken && !requestSignal.aborted && isCurrent())
        this._hoverArtwork?.rememberHover?.(requestToken, previewId, data);
      if (data && String(data.id) === previewId && !data.error && !data.thumb_256_url) {
        const prior = ready && String(ready.id) === previewId ? ready.thumb_256_url : undefined;
        const url = prior || data.thumb_1024_url;
        if (typeof url === 'string' && url) {
          this._sequenceDiagnostics?.reportPick?.(prior ? 'previewPreservedUrl' : 'previewLargeFallback');
          return { ...data, thumb_256_url: url };
        }
      }
      return data;
    }, signal, 'hover');

    const sequenceFirst = progressive && this._sequenceDiagnostics?.sequenceFirst;
    let deferredFallback = false;
    let sequencePreviewVisible = false;
    let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
    let fallbackRequest: AbortController | undefined;
    let fallbackData: ReturnType<typeof requestPreviewMetadata> | undefined;
    let promoted = false;
    let earlyPending = false;
    const stopFallback = () => {
      clearTimeout(fallbackTimer);
      if (deferredFallback) {
        deferredFallback = false;
        if (performance.now() - started >= 900) this._sequenceDiagnostics?.reportPick?.('sequenceSpeculationAvoided');
      }
      if (earlyPending && !promoted) {
        earlyPending = false;
        // Two unused speculative requests restore the normal 1.3s fallback
        // for 30s. The ordinary fallback and exact lookup stay available.
        if (++this._unusedEarlyPreviews >= 2) {
          this._unusedEarlyPreviews = 0;
          this._nextEarlySequenceRequest = performance.now() + 30000;
          this._sequenceDiagnostics?.reportPick?.('sequenceEarlyBackoff');
        }
        this._sequenceDiagnostics?.reportPick?.('sequenceEarlyStopped');
      }
      if (delivery && delivery.events.fallbackRequested != null && fallbackRequest && !fallbackRequest.signal.aborted && !promoted && !sequencePreviewVisible)
        delivery.event('fallbackStopped', performance.now() - started);
      fallbackRequest?.abort();
      controller.signal.removeEventListener('abort', stopFallback);
    };
    const showSequence = (data: any, timing?: { finish(): void }, memory = false) => {
      if (!this.tooltipDiv) return;
      if (!isCurrent() || (progressive && data.sequence != null && String(data.sequence) !== sequenceId)) return;
      this._renderedCoveragePreviewOwner = undefined;
      if (progressive) this._provisionalSceneOwner = controller;
      const decoded = !!this._sequenceDiagnostics?.reportRegionalTiming && hasDecodedHoverImage(this.tooltipDiv, String(data.id), data.thumb_256_url);
      sequencePreviewVisible = true;
      renderImageryHoverCard(this.tooltipDiv, data, undefined, false, this._presentation, undefined, undefined, () => {
        if (isCurrent() && sequencePreviewVisible) {
          delivery?.event('fallbackShown', performance.now() - started);
          if (earlyPending) {
            earlyPending = false;
            this._unusedEarlyPreviews = 0;
            this._sequenceDiagnostics?.reportPick?.('sequenceEarlyShown');
          }
          markArtwork(decoded);
          if (memory) this._sequenceDiagnostics?.reportPick?.('sequenceMemoryShown');
          recordPointer('sequence');
          timing?.finish();
        }
      }, this._owned('Sequence preview'), data.sharedArtwork ? event => {
        if (event === 'thumbnailError') this._hoverArtwork?.discard(String(data.id), data.thumb_256_url);
        this._sequenceDiagnostics?.reportPick?.(event);
      } : this._sequenceDiagnostics?.reportPick, false, undefined, swap);
    };
    const beginFallback = () => {
      if (sequencePreviewVisible) return;
      if (!regionalHover || localRoute || cachedPreviewId || !/^[0-9]+$/.test(imageId)) return;
      // Give exact lookup a head start before issuing a second network request.
      const nearbyFallback = () => {
        const hint = this._nearbyDiscovery?.preview(imageId);
        if (hint?.thumb_256_url && String(hint.id) === imageId) return hint;
        const art = sharedArt(imageId);
        return art ? { id: imageId, thumb_256_url: art.url, sharedArtwork: true } : undefined;
      };
      // This runs after dwell. Reserve the earlier network slot only when actually used.
      const warm = !!(this._turboMetadataCache.get(imageId)?.thumb_256_url || nearbyFallback());
      const early = !sequenceFirst && progressive && !warm && performance.now() >= (this._nextEarlySequenceRequest ?? 0);
      const fallbackDelay = warm ? (progressive ? 0 : 250) : early ? 900 : 1300;
      const timing = this._sequencePerformance?.begin('hover-sequence-thumbnail', started);
      // The main lookup started at pointer pick. Allow its cached result to
      // settle before starting a CDN download for a different sequence frame.
      if (sequenceFirst && warm) this._sequenceDiagnostics?.reportPick?.('sequenceWarmPriority');
      const urlId = sequenceFirst && !warm ? frameTarget?.sequenceUrlId : undefined;
      if (sequenceFirst && !warm && !urlId && performance.now() >= (this._nextEarlySequenceRequest ?? 0)) {
        deferredFallback = true;
        this._sequenceDiagnostics?.reportPick?.('sequenceSpeculationDeferred');
      }
      controller.signal.addEventListener('abort', stopFallback, { once: true });
      fallbackTimer = setTimeout(async () => {
        if (!isCurrent()) return;
        deferredFallback = false;
        if (urlId) {
          const art = this._turboMetadataCache.get(urlId);
          if (!art?.thumb_256_url || art.error || String(art.id) !== urlId || String(art.sequence) !== sequenceId ||
              !/^https:\/\//i.test(art.thumb_256_url) || this._captureAvailability?.reason(urlId)) return;
          this._sequenceDiagnostics?.reportPick?.('sequenceMemoryStarted');
          showSequence(art, timing, true);
          return;
        }
        const request = new AbortController();
        fallbackRequest = request;
        try {
          const cached = this._turboMetadataCache.get(imageId);
          const nearby = cached?.thumb_256_url ? undefined : nearbyFallback();
          if (!cached?.thumb_256_url && !nearby) {
            // A warm hint may have expired during dwell. Never accelerate a cold request.
            if (warm) return;
            if (early) {
              earlyPending = true;
              this._nextEarlySequenceRequest = performance.now() + 5000;
              this._sequenceDiagnostics?.reportPick?.('sequenceEarlyRequest');
            }
            fallbackData = requestPreviewMetadata(imageId, request.signal);
            delivery?.event('fallbackRequested', performance.now() - started);
          }
          this._sequenceDiagnostics?.reportPick?.(fallbackData ? 'fallbackRequested' : nearby ? 'fallbackNearby' : 'fallbackCached');
          const data = fallbackData ? await fallbackData : nearby || cached;
          if (promoted || !isCurrent() || request.signal.aborted || !data?.thumb_256_url || String(data.id) !== imageId || data.error) return;
          if (fallbackData) this._turboMetadataCache.set(imageId, mergeHoverBearingMetadata(cached, data, imageId));
          if (data.sharedArtwork) this._sequenceDiagnostics?.reportPick?.('artworkFallbackRequestSkipped');
          showSequence(data, timing);
        } catch {
          if (earlyPending && !promoted) {
            earlyPending = false;
            this._sequenceDiagnostics?.reportPick?.('sequenceEarlyFailed');
          }
          fallbackData = undefined;
          // The nearby lookup owns user-facing feedback.
        }
      }, urlId ? 0 : Math.max(0, fallbackDelay - (performance.now() - started)));
    };

    const enrich = async (previewId: string, cached: any, fallbackDate: any) => {
      if (!isCurrent()) return;
      const metadataTiming = this._sequencePerformance?.begin('hover-metadata');
      if (regionalHover && frameTarget && !localRoute) {
        const revision = this._turboRequestCount, token = this.accessToken;
        this._regionalMetadata = {
          id: previewId, controller,
          follow: target => {
            if (controller.signal.aborted || this.state.jimuMapView?.view !== view ||
                this._turboRequestCount !== revision || this.accessToken !== token ||
                target.sequenceId !== sequenceId || this._currentHoveredFeatureId !== imageId ||
                (this.getTurboOrganizationId() === undefined && this.state.sequenceId === sequenceId &&
                 this._liveSequenceFrames.complete)) return false;
            ownedTarget = target;
            return true;
          },
        };
      }
      try {
        totalTiming?.mark?.(promoted && fallbackData ? 'metadataJoin' : 'metadataQueue');
        const responseData = await (promoted && fallbackData ? fallbackData : requestPreviewMetadata(previewId, controller.signal, true));
        totalTiming?.mark?.('metadataReady');
        if (!isCurrent()) return;
        enriched = true;
        if (artworkAt !== undefined)
          this._sequenceDiagnostics?.reportRegionalTiming?.('artworkMetadataLead', performance.now() - artworkAt);
        // A borrowed URL must never inherit the longer metadata cache lifetime.
        const data = mergeHoverBearingMetadata(reusedId ? this._turboMetadataCache.get(previewId) : cached, responseData, previewId);
        this._captureAvailability?.observe(previewId, responseData);
        metadataTiming?.finish();
        // A valid Graph response without artwork can still supply the bearing.
        // Recheck on a later hover without polling or blocking an explicit open.
        this._turboMetadataCache.set(previewId, data, data.thumb_256_url ? undefined : 30000);
        const art = reusedId && data.thumb_256_url === undefined ? sharedArt(previewId, true) : undefined;
        present(previewId, art ? { ...data, thumb_256_url: art.url } : data, fallbackDate);
      } catch (error) {
        if (!isCurrent()) return;
        logPreviewFailure("image details", error);
        tracePreview?.mark?.('metadataError');
        if (sequencePreviewVisible && !cached?.thumb_256_url) finishPreview?.();
        else if (cached?.creator?.username || cached?.captured_at || cached?.thumb_256_url || fallbackDate) {
          showCard(cached, fallbackDate, false, finishPreview);
        } else showPreviewNotice((error as any)?.status === 429
          ? this._t('appMapillaryBusy', { seconds: Math.max(1, Math.ceil(((error as any).retryAt - Date.now()) / 1000)) })
          : this._t('uiImageCouldNotLoad'));
      } finally {
        if (this._regionalMetadata?.controller === controller) this._regionalMetadata = undefined;
        metadataTiming?.cancel();
      }
    };
    const resolvePreview = async () => {
      this._hoverTimeout = null;
      if (!isCurrent()) return;
      const releaseSlot = progressive && !cachedPreviewId && frameTarget?.lookup &&
        this._sequenceDiagnostics?.hoverSlot && this._userPaused !== false &&
        !this.state.isLoading && this._imageryOpeningRequest == null
        ? this._backgroundRequests.reserveHover(controller.signal, key => this._sequenceDiagnostics?.reportPick?.(key))
        : undefined;
      try {
        if (!sequencePreviewVisible && !cachedPreviewId) renderImageryHoverCard(this.tooltipDiv, null, undefined, true, this._presentation, finishPreview);
        totalTiming?.mark?.('resolveStart');
        beginFallback();
        const previewId = cachedPreviewId || await hoverBearingImageId({
          imageId, sequenceId,
          representative: !!attrs.turbo_representative, zoom: view?.zoom ?? 0, location,
          activeSequence: this.state.sequenceId, loadedRoute: !!this._liveSequenceFrames.complete,
          frames, organizationId, signal: controller.signal,
          distance: distanceMeters, lookup: (sequence, point, signal) => frameTarget?.lookup ??
            this.ensureCoverageFrameLookup().resolve(view, sequence, point, signal)
        });
        if (!isCurrent()) { finishPreview?.(); return; }
        if (!previewId) {
          if (progressive) stopFallback();
          this._sequenceDiagnostics?.reportPick?.('previewNoFrame');
          tracePreview?.mark?.('noFrame');
          if (sequencePreviewVisible) finishPreview?.();
          else showPreviewNotice(this._t('appNoNearbyFrameWasFoundHereZoomCloserTo'));
          return;
        }
        totalTiming?.mark?.('identityReady');
        // The regional hint and resolved frame may be the very same capture.
        // Keep its existing abort listener until the shared request settles.
        promoted = previewId === imageId && !!fallbackData;
        if (promoted) delivery?.event('fallbackPromoted', performance.now() - started);
        if (promoted && earlyPending) {
          earlyPending = false;
          this._unusedEarlyPreviews = 0;
          this._sequenceDiagnostics?.reportPick?.('sequenceEarlyPromoted');
        }
        if (promoted) this._sequenceDiagnostics?.reportPick?.('previewRequestReused');
        if (!promoted) stopFallback();
        if (localKey) this._hoverBearingHints.remember(view, frames, localKey, previewId);
        const fallbackDate = previewId === imageId ? attrs.captured_at : undefined;
        const entry = this._turboMetadataCache.get(previewId);
        const full = entry && String(entry.id) === previewId ? entry : undefined;
        if (delivery) {
          delivery.event('checked', performance.now() - started);
          if (this._captureAvailability?.peekReason?.(previewId)) delivery.event('blocked', performance.now() - started);
          else {
            const observe = (source: keyof typeof delivery.artwork, url?: string) => {
              if (!url || typeof url !== 'string' || !/^https:\/\//i.test(url)) return;
              try {
                const parsed = new URL(url), expires = parsed.searchParams.get('oe');
                if (parsed.username || parsed.password || (expires && /^[0-9a-f]{8}$/i.test(expires) &&
                    parseInt(expires, 16) * 1000 <= Date.now() + 5000)) return;
              } catch { return; }
              delivery.artwork[source] = hasDecodedHoverImage(this.tooltipDiv, previewId, url) ? 'decoded' : 'url';
            };
            observe('metadata', full?.thumb_256_url);
            observe('nearby', this._nearbyDiscovery?.preview(previewId)?.thumb_256_url);
            const shared = this._hoverArtwork?.peek(this.accessToken, previewId);
            if (shared) observe(shared.kind ?? shared.source, shared.url);
            observe('priorHover', history?.peek(this.accessToken, previewId)?.url);
          }
        }
        if (full && !needsHoverBearingMetadata(full)) {
          this._sequenceDiagnostics?.reportPick?.('previewMetadataHit');
          present(previewId, full, fallbackDate); return;
        }
        this._sequenceDiagnostics?.reportPick?.(full ? 'metadataPartial' : 'metadataAbsent');
        // Nearby lacks panorama and sequence fields. Start the image while metadata
        // resolves, but never use partial data to decide the bearing or click target.
        const nearby = !full?.thumb_256_url && (!sequencePreviewVisible || progressive)
          ? this._nearbyDiscovery?.preview(previewId) : undefined;
        const art = !nearby && !full?.thumb_256_url ? sharedArt(previewId, true) : undefined;
        if (art) {
          reusedId = previewId;
          this._sequenceDiagnostics?.reportPick?.(art.source === 'hover' ? 'artworkHoverHit' : art.source === 'geo' ? 'artworkGeoHit' : 'artworkDetectionHit');
        }
        const cached = art ? { ...full, id: previewId, thumb_256_url: art.url }
          : nearby ? { ...full, id: previewId, thumb_256_url: nearby.thumb_256_url,
          creator: full?.creator ?? nearby.creator, captured_at: full?.captured_at ?? nearby.captured_at } : full;
        // Cached thumbnails/text are useful immediately; only missing network enrichment waits.
        if (!sequencePreviewVisible || cached?.thumb_256_url) {
          sequencePreviewVisible = false;
          this._renderedCoveragePreviewOwner = controller;
          showCard(cached, fallbackDate, true, cached?.thumb_256_url ? finishPreview : undefined);
        }
        const remaining = dwell - (performance.now() - started);
        if (remaining > 0) this._hoverTimeout = setTimeout(async () => {
          this._hoverTimeout = null;
          await enrich(previewId, cached, fallbackDate);
        }, remaining);
        else {
          // Enqueue synchronously, then release before waiting on the network.
          const pending = enrich(previewId, cached, fallbackDate);
          releaseSlot?.();
          await pending;
        }
      } catch (error) {
        if (!isCurrent()) return;
        if (progressive) stopFallback();
        logPreviewFailure("nearby frame", error);
        tracePreview?.mark?.('frameError');
        if (sequencePreviewVisible) { finishPreview?.(); return; }
        showPreviewNotice(error instanceof Error && error.name === "TimeoutError"
          ? this._owned("Nearby imagery is taking longer to respond. Try again; downloaded tiles will be reused.")
          : this._owned("Nearby imagery could not load. Check your connection and try again."));
      } finally {
        releaseSlot?.();
      }
    };
    // A decoded same-sequence image can be shown even during dwell. Keep the
    // original frame lookup active and never pass this ID to click selection.
    if (progressive && !cachedPreviewId && isCurrent()) {
      const id = frameTarget?.sequenceThumbnailId || imageId;
      const entry = this._turboMetadataCache.get(id);
      const data = entry?.thumb_256_url ? entry : this._nearbyDiscovery?.preview(id);
      if (data?.thumb_256_url && !data.error && String(data.id) === id &&
          (id === imageId || String(data.sequence) === sequenceId) &&
          hasDecodedHoverImage(this.tooltipDiv, id, data.thumb_256_url)) {
        showSequence(data, this._sequencePerformance?.begin('hover-sequence-thumbnail', started));
        if (sequencePreviewVisible) this._sequenceDiagnostics?.reportPick?.('sequenceDecodedPreview');
      }
    }
    // Only reuse existing pixels. A nearby record alone cannot start an early download.
    const decodedNearby = (id: string) => {
      const hint = this._nearbyDiscovery?.preview(id);
      if (!hint?.thumb_256_url || String(hint.id) !== id ||
          !hasDecodedHoverImage(this.tooltipDiv, id, hint.thumb_256_url)) return false;
      this._sequenceDiagnostics?.reportPick?.('decodedNearby');
      return true;
    };
    // Use the TTL-aware cache contract; TurboMetadataCache is not a Map.
    if (cachedPreviewId && (this._turboMetadataCache.get(cachedPreviewId) !== undefined || decodedNearby(cachedPreviewId))) void resolvePreview();
    else {
      totalTiming?.mark?.('dwellScheduled', String(dwell));
      const timer = this._hoverTimeout = setTimeout(() => {
        totalTiming?.mark?.('dwellFired');
        return resolvePreview();
      }, dwell);
      // The existing regional lookup may identify a warm capture during dwell.
      // A later target or a timer that already fired owns its own presentation.
      if (regionalHover && !localRoute && !cachedPreviewId && frameTarget?.lookup) {
        void frameTarget.lookup.then(id => {
          if (!id || this._hoverTimeout !== timer || !isCurrent()) return;
          const cached = this._turboMetadataCache.get(id);
          if (cached && String(cached.id) !== id) return;
          if (!cached?.thumb_256_url) {
            if (!decodedNearby(id)) return;
          } else if (needsHoverBearingMetadata(cached) && !hasDecodedHoverImage(this.tooltipDiv, id, cached.thumb_256_url)) return;
          totalTiming?.mark?.('dwellBypass');
          clearTimeout(timer);
          cachedPreviewId = id;
          return resolvePreview();
        }, () => { /* The normal dwell path reports lookup failures. */ });
      }
    }
  }

  private disableTurboCoverageLayer(restoreStyle = true) {
    this._coverageHoverResume?.leave();
    this._turboClickPickAbort?.abort(); this._coverageFrameLookup?.clear();
    this.setState({ coverageFrameResolving: false });
    this._nativeSequenceSelection.detach();
    this._sequenceDiagnostics?.reportPick?.('metadataCleared');
    this._captureAvailability?.clear();
    this._hoverArtwork?.clear();
    this._deliveryHistory = undefined;
    this._turboMetadataCache.clear();
    this._representativePickCache?.clear();
    this.clearTurboHoverDetails();
    this.updateTurboPickWarning();
    this._turboDismissedWarning = null;
    this._turboAbortController?.abort();
    this._turboHoverPickAbort?.abort();
    this._turboClickPickAbort?.abort();
    this._turboAbortController = null;
    this._turboHoverPickAbort = null;
    this._turboClickPickAbort = null;
    this._turboRequestCount++;
    this.clearTurboHover();
    this.highlightHandle?.remove();
    this.highlightHandle = null;
    if (this._hoverTimeout) clearTimeout(this._hoverTimeout);
    this._hoverTimeout = null;
    this._currentHoveredFeatureId = null;
    if (this.tooltipDiv) hideImageryHoverCard(this.tooltipDiv, this._presentation);
    const map = this.state.jimuMapView?.view?.map;
    const layer = this.turboCoverageLayer;
    // A view transition cancels interaction work without restyling a retiring renderer.
    if (layer && restoreStyle) {
      if (this._turboCoverageAdded) map?.remove(layer);
      if (this._turboCoverageOriginalStyle && !(layer as any).destroyed) {
        const originalStyle = this._turboCoverageOriginalStyle;
        this._turboLoadTask = this._turboLoadTask.then(() => layer.loadStyle(originalStyle)).then(() => undefined).catch(err => console.warn("[Turbo] Coverage style restore failed", err));
      }
    }
    this._turboCoverageAdded = false;
    this._turboCoverageOriginalStyle = null;
    this.turboCoverageLayer = null;
    this.turboCoverageLayerView = null;
    this._turboIndexAbort.abort();
    this._turboIndexAbort = new AbortController();
    this._turboIndexPending.clear();
    this._turboIndexCache.clear();
    this._turboTileCache.clear();
    this._sharedTileRequests.clear(); this._sequenceTileIndex.clear();
    this._loadedTurboFiltersKey = "";
    this.finishTurboLoading();
  }

  /**
   * Show one pointer-local coverage marker, reusing it for the same image.
   * Prefer a DOM pulse anchored to the view, with a graphic fallback when a DOM host is unavailable.
   * @param graphic Resolved coverage pick; its identity and geometry define the hover target.
   */
  private showTurboHover(graphic: __esri.Graphic) {
    const view = this.state.jimuMapView?.view;
    if (!view || !this.ArcGISModules) return;
    const oid = graphic.attributes?.oid ?? graphic.attributes?.image_id;
    if (this._lastHoveredTurboOid === oid && this._turboHoverGraphic) { this._turboHoverGraphic.geometry = graphic.geometry; return; }
    this.clearTurboHover(); this._lastHoveredTurboOid = oid;
    const hover = new this.ArcGISModules.Graphic({
      geometry: graphic.geometry, symbol: view.type === "3d" ? {
        type: "point-3d", symbolLayers: [{ type: "icon", resource: { primitive: "circle" }, material: { color: [165, 42, 42, 0.95] }, size: 6, outline: { color: "white", size: 1.5 } }],
      } : { type: "simple-marker", style: "circle", color: [165, 42, 42, 0.95], size: 6, outline: { color: "white", width: 1.5 } }
    });
    (hover as any).__isTurboHover = true;
    this._turboHoverGraphic = hover;
    const host = view.container as HTMLElement;
    if (host && typeof host.appendChild === "function" && typeof document !== "undefined") {
      const overlay = document.createElement("div"); overlay.setAttribute("aria-hidden", "true");
      Object.assign(overlay.style, { position: "absolute", pointerEvents: "none", zIndex: "9", width: "6px", height: "6px", border: "1.5px solid white", borderRadius: "50%", boxSizing: "border-box", background: "rgba(165,42,42,0.95)", transform: "translate(-50%,-50%)", display: "none" });
      const anchor = document.createElement("div"); anchor.setAttribute("aria-hidden", "true");
      Object.assign(anchor.style, { position: "absolute", pointerEvents: "none", zIndex: "9", width: "60px", height: "60px", transform: "translate(-50%,-50%)", display: "none" });
      // Siblings share a fixed center. Only the brown disk changes dimensions.
      Object.assign(overlay.style, { left: "30px", top: "30px", zIndex: "1", display: "block" });
      anchor.appendChild(overlay); host.appendChild(anchor);
      this._turboHoverAnchor = anchor; this._turboHoverOverlay = overlay;
    } else {
      this._turboHoverGraphicsLayer = null;
      this._ownedMapResources.addGraphic(view, hover);
    }
    const started = performance.now();
    const projection = new HoverAnchorProjection<__esri.Point, __esri.MapView | __esri.SceneView>();
    let positionAnchor: HTMLElement | null = null, positionX = NaN, positionY = NaN;
    let ringVisible = false;
    const animate = (now: number) => {
      if (this._turboHoverGraphic !== hover || this.state.jimuMapView?.view !== view || view.destroyed) return;
      const size = 8.5 - 2.5 * Math.cos((now - started) * Math.PI * 2 / 1200);
      const overlay = this._turboHoverOverlay;
      if (overlay) {
        const p = projection.project(view, hover.geometry as __esri.Point);
        const visible = p && Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 0 && p.y >= 0 && p.x <= view.width && p.y <= view.height;
        const anchor = this._turboHoverAnchor;
        if (anchor) {
          const display = visible ? "block" : "none";
          if (anchor.style.display !== display) anchor.style.display = display;
          if (visible) {
            if (positionAnchor !== anchor) { positionAnchor = anchor; positionX = positionY = NaN; }
            if (positionX !== p.x) { anchor.style.left = `${p.x}px`; positionX = p.x; }
            if (positionY !== p.y) { anchor.style.top = `${p.y}px`; positionY = p.y; }
          }
        }
        if (visible) { overlay.style.width = `${size}px`; overlay.style.height = `${size}px`; }
        // Share the projected point and animation loop while terrain tiles settle.
        if (view.type === '3d') {
          const screen = this._turboHoveredScreen;
          if (visible && screen?.markerStart != null && screen.view === view) {
            const elapsed = performance.now() - screen.markerStart;
            screen.markerStart = undefined;
            this._sequenceDiagnostics?.reportRegionalTiming?.('pointerMarkerFrame', elapsed);
          }
          const target = this._hoverTimingTarget;
          const pending = !!visible && target?.view === view && target.feedbackAt != null &&
            !this._hoverTimingAbort?.signal.aborted;
          if (ringVisible !== pending) {
            ringVisible = pending;
            overlay.style.boxShadow = pending
              ? '0 0 0 4px rgba(0,64,42,.45), 0 0 0 6px #48ff94, 0 0 0 7px rgba(0,35,24,.6)'
              : '';
          }
          if (pending && target && target.feedbackAt != null && target.feedbackAt >= 0) {
            const elapsed = performance.now() - target.feedbackAt;
            target.feedbackAt = -1;
            this._sequenceDiagnostics?.reportRegionalTiming?.('hoverFeedbackFrame', elapsed);
          }
        }
        this._turboHoverBearing?.update(view, hover.geometry, visible ? p : null, now);
      } else {
        const symbol = hover.symbol as any;
        if (view.type === "3d") (symbol.symbolLayers.getItemAt?.(0) || symbol.symbolLayers[0]).size = size; else symbol.size = size;
      }
      this._turboHoverFrame = requestAnimationFrame(animate);
    };
    this._turboHoverFrame = requestAnimationFrame(animate);
  }

  /**
   * Clears the turbo hover animation and removes the hover graphic from the map.
   * This stops the pulse animation and resets hover state.
   */
  private clearTurboHover() {
    this._coverageAlignmentDiagnostic?.clearHover();
    this._coverageSelectionTargets.clearHover();
    if (this._turboHoverFrame != null) cancelAnimationFrame(this._turboHoverFrame);
    this._turboHoverFrame = null;
    this._turboHoverBearing?.clear(); this._turboHoverBearing = null;
    this._turboHoverOverlay?.remove(); this._turboHoverOverlay = null;
    this._turboHoverAnchor?.remove(); this._turboHoverAnchor = null;
    if (this._turboHoverInterval) {
      clearInterval(this._turboHoverInterval);
      this._turboHoverInterval = null;
    }
    if (this._turboHoverGraphic) {
      const view = this.state.jimuMapView?.view;
      if (this._turboHoverGraphicsLayer) this._turboHoverGraphicsLayer.remove(this._turboHoverGraphic);
      else view?.graphics?.remove(this._turboHoverGraphic);
      this._turboHoverGraphic = null;
    }
    this._turboHoverGraphicsLayer = null;
    this._lastHoveredTurboOid = null;
  }

  // Toggles the year filter on the existing Turbo layer
  private handleYearLegendClick = (year: string) => {
    // Toggle: if clicking the already selected year, turn it off (null). Otherwise, select it.
    const newYear = this.state.selectedTurboYear === year ? null : year;

    this.setState({ selectedTurboYear: newYear }, () => {
      if (this.state.turboModeActive) void this.enableTurboCoverageLayer();
    });
  };

  private handleQualityLayerToggle = (layer: 'image' | 'sequence') => {
    this.setState(previous => {
      const mode = previous.qualityLayers ?? 'both';
      if (mode === layer) return null;
      return { qualityLayers: mode !== 'both' ? 'both' : layer === 'image' ? 'sequence' : 'image' };
    }, this.refreshQualityCoverage);
  };

  // Functional updates preserve rapid successive band toggles.
  private handleQualityLegendClick = (band: CoverageQualityBand) => {
    this.setState(previous => ({
      selectedQualityBand: toggleQualityBand(previous.selectedQualityBand, band)
    }), this.refreshQualityCoverage);
  };

  private refreshQualityCoverage = async () => {
    if (!this.state.qualityViewActive) return;
    if (this.state.turboModeActive) { await this.enableTurboCoverageLayer(); return; }
    if (!this.state.tilesActive) return;

    let creatorId: number | undefined;
    const username = this.state.turboFilterUsername?.trim() || this.props.config.turboCreator;
    if (username) {
      creatorId = (await this.getUserIdFromUsername(username)) || undefined;
    }

    this.rebuildCoverageLayer(
      creatorId,
      this.state.turboFilterStartDate || undefined,
      this.state.turboFilterEndDate || undefined,
      this.state.turboFilterIsPano,
      this.state.qualityViewActive,
      this.state.selectedQualityBand,
    );
  };

  // #endregion TURBO MODE

  // #region STREET COVERAGE ANALYSIS

  private runCoverageAnalysis = () => this._coverageAnalysis.run();
  private runRegionalCoverageAnalysis = () => this._coverageAnalysis.run(false, true);
  private retryFailedCoverageTiles = () => this._coverageAnalysis.run(false, true, true);
  private stopCoverageFromPanel = () => this._coverageAnalysis.cancel(true);
  private runSmallerCoverageAnalysis = () => this._coverageAnalysis.run(true);

  /** Draws road segments on the map using four distinct coverage tiers (fresh, aging, stale, none). */
  private async drawCoverageSegments() {
    const view = this.state.jimuMapView?.view;
    if (!view || (!this._coverageSegments.length && !this.state.coverageResult?.regionalTiles)) return;
    this.stopCoverageRendering();
    const revision = this._coverageRenderRevision;
    this.setState({ coverageSegmentsVisible: true });
    try {
      const [GraphicsLayer] = await loadArcGISJSAPIModules(["esri/layers/GraphicsLayer"]);
      if (revision !== this._coverageRenderRevision || this.state.jimuMapView?.view !== view || !this.state.coverageSegmentsVisible) return;
      this._coverageRenderView = view;
      this._coverageSegmentsLayer = new GraphicsLayer({ id: "coverage-segments-layer", title: "Classified Street Coverage", listMode: "hide" });
      view.map.add(this._coverageSegmentsLayer);
      this._coverageRenderWatch = view.watch("stationary", (stationary: boolean) => { if (stationary) void this.refreshCoverageViewport(view); });
      await this.refreshCoverageViewport(view);
    } catch (error) {
      if (revision === this._coverageRenderRevision) { this.stopCoverageRendering(); this.setState({ coverageSegmentsVisible: false }); this.showToast(this._t('appUnableToInitializeClassifiedStreets'), 4000); }
    }
  }

  // COVERAGE SEGMENT CLEARING
  /**
   * Removes the coverage layer.
   * resetTiers=false: remove graphics but preserve analysis data.
   * resetTiers=true: completely discard analysis data.
   */
  private clearCoverageSegments(resetTiers: boolean = false) {
    this.stopCoverageRendering();

    // Hiding the overlay preserves the generated route; full dismissal clears it.
    if (resetTiers) {
      this.cancelCoverageAnalysis();
      this.clearCaptureRoute();
      this._coverageSegmentTiers = [];

      this._coverageCoveredFlags = [];

      this._coverageSegments = [];
      this._regionalCoverageDetail = undefined;

      this._coverageAnalysisBbox = null;

      this.clearCoverageZone();
    }

    this.setState({ coverageSegmentsVisible: false });
  }

  /**
   * Clears analysis/results that belong to the previous MapView.
   *
   * Coverage analysis and capture routes are derived from the
   * active 2D/3D view, so they must not survive a dimension switch.
   *
   * A/B coordinates are intentionally preserved so the user
   * does not need to select them again.
   */
  private clearViewDependentAnalysis = () => {
    this.cancelCaptureRouteGeneration();
    this.cancelCoverageAnalysis();
    this.stopCoverageRendering();
    const oldView = this.state.jimuMapView?.view;

    /*
     * COVERAGE SEGMENT LAYER
     */
    if (this._coverageSegmentsLayer) {
      try {
        if (oldView?.map && oldView.map.layers.includes(this._coverageSegmentsLayer)) {
          oldView.map.remove(this._coverageSegmentsLayer);
        }

        this._coverageSegmentsLayer.destroy();
      } catch (e) {
        // Old view may already be disposing.
      }

      this._coverageSegmentsLayer = null;
    }

    /*
     * COVERAGE ANALYSIS ZONE
     */
    if (this._coverageZoneGraphic) {
      try {
        oldView?.graphics?.remove(this._coverageZoneGraphic);
      } catch (e) {
        // Ignore view disposal errors.
      }

      this._coverageZoneGraphic = null;
    }

    /*
     * CAPTURE ROUTE LAYER
     */
    if (this._routeGraphicLayer) {
      try {
        if (oldView?.map && oldView.map.layers.includes(this._routeGraphicLayer)) {
          oldView.map.remove(this._routeGraphicLayer);
        }

        this._routeGraphicLayer.destroy();
      } catch (e) {
        // Ignore disposal errors.
      }

      this._routeGraphicLayer = null;
    }

    /*
     * OLD A/B GRAPHICS
     * Keep the coordinates in state, but discard graphics
     * belonging to the old MapView. They will be redrawn
     * in restoreMapGraphics().
     */
    if (this._routePointAGraphic) {
      try {
        oldView?.graphics?.remove(this._routePointAGraphic);
      } catch (e) { }

      this._routePointAGraphic = null;
    }

    if (this._routePointBGraphic) {
      try {
        oldView?.graphics?.remove(this._routePointBGraphic);
      } catch (e) { }

      this._routePointBGraphic = null;
    }

    /*
     * DISCARD ANALYSIS DATA
     */
    this._coverageSegments = [];
    this._regionalCoverageDetail = undefined;
    this._coverageCoveredFlags = [];
    this._coverageSegmentTiers = [];
    this._coverageAnalysisBbox = null;

    /*
     * RESET ANALYSIS UI
     */
    this.setState({
      coverageAnalysisLoading: false,

      coverageResult: null,

      coverageSegmentsVisible: false,

      routeData: null,

      isGeneratingRoute: false,

      routeGenerationProgress: null,

      routePickMode: null,
    });
  };

  /** Draws the inner analysis bounding box polygon. */
  private drawCoverageZone(innerBbox: [number, number, number, number]) {
    const { jimuMapView } = this.state;
    if (!jimuMapView || !this.ArcGISModules) return;

    this.clearCoverageZone();

    const [west, south, east, north] = innerBbox;
    const { Graphic } = this.ArcGISModules;

    const is3D = jimuMapView.view.type === "3d";

    const zoneGraphic = new Graphic(coverageZoneProperties(west, south, east, north, is3D));

    (zoneGraphic as any).__isCoverageZone = true;
    this._ownedMapResources.addGraphic(jimuMapView.view, zoneGraphic);
    this._coverageZoneGraphic = zoneGraphic;
  }

  /** Removes the analysis bounding box graphic. */
  private clearCoverageZone() {
    if (this._coverageZoneGraphic) {
      const view = this.state.jimuMapView?.view;
      if (view) view.graphics.remove(this._coverageZoneGraphic);
      this._coverageZoneGraphic = null;
    }
  }

  /** Toggles the road network coverage overlay on the map. */
  private toggleCoverageTier = (tier: import('../components/types').SegmentTier) => {
    this.setState(({hiddenCoverageTiers = []}) => ({
      hiddenCoverageTiers: hiddenCoverageTiers.includes(tier)
        ? hiddenCoverageTiers.filter(value => value !== tier) : [...hiddenCoverageTiers, tier]
    }), () => {
      const visible = !this.state.hiddenCoverageTiers?.includes(tier);
      const update = (graphic: __esri.Graphic) => {
        if (graphic.attributes?.coverage_tier === tier) graphic.visible = visible;
      };
      this._coverageSegmentsLayer?.graphics.forEach(update);
      this._coveragePreview?.graphics.forEach(update);
    });
  };

  private toggleCoverageSegments = () => {
    if (this.state.coverageSegmentsVisible) this.clearCoverageSegments(false);
    else this.drawCoverageSegments();
  };

  /** Score the current analysis snapshot without owning calculation details. */
  private buildCaptureTargetSegments = (): RouteTargetSegment[] => scoreCaptureTargets(
    this._coverageSegments, this._coverageSegmentTiers, this.state.jimuMapView?.view?.center,
    this._coverageAnalysisBbox, this.CAPTURE_ROUTE_CONFIG,
  );

  /** Validate the A/B endpoints and delegate capture-route generation to the selected routing-provider pipeline. */
  private generateCaptureRoute = async () => {
    const { routeStartPoint, routeEndPoint, routeSpareMinutes } = this.state;

    if (!routeStartPoint || !routeEndPoint) {
      this.showToast(this._t('appLTfenHaritadanABaLangVeBBiti'), 3500);
      return;
    }

    await this.generateEsriDetourRoute(routeStartPoint, routeEndPoint, routeSpareMinutes || 15);
  };

  /** Draws the generated route onto the map with a purple line and outer glow effect. */
  private async drawCaptureRoute(pathsData: unknown, current: () => boolean = () => true) {
    await renderCaptureRouteGraphics<__esri.Graphic, __esri.GraphicsLayer, __esri.MapView | __esri.SceneView>(pathsData, current, {
      view: () => this.state.jimuMapView?.view,
      modules: () => this.ArcGISModules,
      layer: () => this._routeGraphicLayer,
      setLayer: layer => { this._routeGraphicLayer = layer; },
      loadLayerModules: () => loadArcGISJSAPIModules(["esri/layers/GraphicsLayer"]),
    });
  }

  // CLEAR CAPTURE ROUTE
  private clearCaptureRoute = () => {
    this.cancelCaptureRouteGeneration();
    if (this._routeGraphicLayer) this._routeGraphicLayer.removeAll();
    this.setState({ routeData: null });
  };

  // Exports the generated route as a GPX file.
  private _stopRoutePreview: (() => void) | null = null;
  private downloadRouteGPX = () => downloadCaptureRouteGPX(this.state.routeData);

  // Routing service discovery and provider adapters. Run ownership stays with route generation.

  /**
   * Resolves the route service advertised by the current
   * ArcGIS Online / Enterprise portal.
   *
   * Portal() automatically uses Experience Builder's configured
   * portal through the ArcGIS Maps SDK environment.
   */
  private resolvePortalRouteService = async (): Promise<string | null> => discoverPortalRoutingService(
    () => loadArcGISJSAPIModules(["esri/portal/Portal"]),
    (...args) => console.warn(...args),
  );

  /** Apply the selected engine's World/auth, explicit portal or custom-service policy. */
  private resolveRoutingProvider = async (): Promise<ResolvedRoutingProvider> => resolveCaptureRoutingProvider({
    routingEngine: this.getEffectiveRoutingEngine(),
    config: this.props.config,
    discoverPortalRouteService: () => this.resolvePortalRouteService(),
  });

  private isRoutingAuthenticationError = (error: any): boolean => isRoutingAuthenticationFailure(error);

  /** Build the selected routing provider with live SDK/session adapters; the route run owns request cancellation. */
  private createCaptureRoutingProvider = async (): Promise<RoutingProvider> => createCaptureProvider({
    routingEngine: this.getEffectiveRoutingEngine(),
    config: this.props.config,
    resolveArcGIS: () => this.resolveRoutingProvider(),
    modules: () => this.ArcGISModules,
    travelMode: () => this.state.routeTravelMode,
    log: message => this.log(message),
  });

  private readonly _routeGeneration = new RouteGeneration();
  private _captureRouteLoginView: { type: string; viewpoint: __esri.Viewpoint } | null = null;
  private releaseCaptureRouteLoginView() {
    if (this._captureRouteLoginView && this._routingLoginView === this._captureRouteLoginView) {
      this._routingLoginView = null;
      if (this._routingLoginExpiry) clearTimeout(this._routingLoginExpiry);
      this._routingLoginExpiry = null;
    }
    this._captureRouteLoginView = null;
  }
  /** Invalidate the active route run before clearing generation feedback and releasing its temporary login-view snapshot. */
  private cancelCaptureRouteGeneration = () => {
    if (!this._routeGeneration.cancel()) return;
    this.releaseCaptureRouteLoginView();
    if (!this._startupDisposed) this.setState({ isGeneratingRoute: false, routeGenerationProgress: null });
  };

  private _routingLoginExpiry: ReturnType<typeof setTimeout> | null = null;
  private _coverageOwnerMap: __esri.Map | null = null;

  private coverageLayerForView(view: __esri.MapView | __esri.SceneView): __esri.VectorTileLayer {
    const existing = view.map.findLayerById(LAYER_IDS.COVERAGE_VT) as __esri.VectorTileLayer | undefined;
    if (existing && !existing.destroyed) { this._coverageOwnerMap = view.map; this.mapillaryVTLayer = existing; return existing; }
    if (existing) view.map.remove(existing);
    const reusable = this.mapillaryVTLayer && !this.mapillaryVTLayer.destroyed && (!this._coverageOwnerMap || this._coverageOwnerMap === view.map);
    const layer = reusable ? this.mapillaryVTLayer : new this.ArcGISModules.VectorTileLayer({ id: LAYER_IDS.COVERAGE_VT, title: "Mapillary Coverage", style: turboTileStyle(`${TILE_URLS.COVERAGE}?access_token=${this.accessToken}`, {}, false, [], YEAR_COLOR_PALETTE) });
    if (!reusable) this._ownedMapResources.ownLayer(layer);
    view.map.add(layer);
    this._coverageOwnerMap = view.map; this.mapillaryVTLayer = layer;
    return layer;
  }

  private _routingLoginView: { type: string; viewpoint: __esri.Viewpoint } | null = null;

  /** Snapshot the active viewpoint for routing authentication; preserve scene camera details through a clone. */
  private rememberRoutingLoginView() {
    if (this._routingLoginExpiry) clearTimeout(this._routingLoginExpiry);
    this._routingLoginExpiry = null;
    const view = this.state.jimuMapView?.view;
    this._routingLoginView = view?.viewpoint ? { type: view.type, viewpoint: view.viewpoint.clone() } : null;
  }

  /** Restore a pre-login viewpoint only while the same route run and compatible active view still own it. */
  private async restoreRoutingLoginView(view: __esri.MapView | __esri.SceneView, current: () => boolean = () => true): Promise<void> {
    const saved = this._routingLoginView;
    if (!current() || !saved || !view || view.type !== saved.type || view.destroyed) return;
    try {
      await view.when();
      if (!current() || this._routingLoginView !== saved || this.state.jimuMapView?.view !== view || !view.map || view.destroyed) return;
      // A cloned Viewpoint retains 3D camera position, heading and tilt as well as scale.
      await view.goTo(saved.viewpoint.clone(), { animate: false });
    } catch (error) {
      if ((error as any)?.name !== "AbortError") console.warn("[CaptureRoute] Could not restore the pre-sign-in viewpoint:", error);
    }
  }

  /** Bind local route preparation without moving provider awaits or run ownership. */
  private readonly _captureRoutePreparationHost: CaptureRoutePreparationHost = {
    targets: () => this.buildCaptureTargetSegments(),
    config: () => this.CAPTURE_ROUTE_CONFIG,
    log: (...args) => this.log(...args),
    notify: (reason, spareMinutes) => {
      if (reason === 'targets') this.showToast(this._t('appNoStaleOrMissingRoadsFoundInThisAnalysis'), 3500);
      else if (reason === 'corridor') this.showToast(this._t('appNoSuitableStaleMissingRoadsFoundNearYourA'), 4500);
      else this.showToast(<OwnedMessage source={"No beneficial capture detour found within {value0} minutes."} values={{ value0: String(spareMinutes) }} />, 4000);
    },
    progress: (usedMinutes, budgetMinutes) => this.setState({ routeGenerationProgress: { usedMinutes, budgetMinutes } }),
  };

  /** Bind one route run to UI/camera/ownership operations without exposing the widget to the optimizer. */
  private captureRouteExecutionHost(routeView: __esri.MapView | __esri.SceneView): CaptureRouteExecutionHost {
      return {
          createProvider: () => this.createCaptureRoutingProvider(),
          config: () => this.CAPTURE_ROUTE_CONFIG,
          preparation: this._captureRoutePreparationHost,
          coverageInput: () => ({ coverageSegments: this._coverageSegments?.length ?? 0,
              coverageTiers: this._coverageSegmentTiers ? {
                  fresh: this._coverageSegmentTiers.filter(tier => tier === 'fresh').length,
                  aging: this._coverageSegmentTiers.filter(tier => tier === 'aging').length,
                  stale: this._coverageSegmentTiers.filter(tier => tier === 'stale').length,
                  none: this._coverageSegmentTiers.filter(tier => tier === 'none').length,
              } : null }),
          progress: (usedMinutes, budgetMinutes) => this.setState({ routeGenerationProgress: { usedMinutes, budgetMinutes } }),
          log: (...args) => this.log(...args),
          warn: (...args) => console.warn(...args),
          consoleWarn: (...args) => console.warn(...args),
          restoreCamera: current => this.restoreRoutingLoginView(routeView, current),
          draw: (paths, current) => this.drawCaptureRoute(paths, current),
          publish: data => this.setState({ routeData: data }),
          ready: (extraMinutes, usefulKilometers) => this.showToast(<OwnedMessage source="🚗 Capture Route Ready · {minutes} min detour · {distance} km useful coverage" values={{ minutes: this._presentation.number(extraMinutes, { maximumFractionDigits: 0 }), distance: this._presentation.number(usefulKilometers, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) }}/>, 5000),
          error: err => {
              console.error("[CaptureRoute] Error:", err);
              const message = err instanceof Error ? err.message : String(err);
              if (message.startsWith("Routing is not configured") || message.startsWith("No routing service is configured")) {
                  this.showToast(message, 6000);
              }
              else if (this.isRoutingAuthenticationError(err)) {
                  this.showToast(<OwnedMessage source="Routing authorization failed. Sign in to ArcGIS or ask the Experience author to configure a routing API key."/>, 6500);
              }
              else {
                  this.showToast(this._t('appCouldNotGenerateCaptureRoute'), 4000);
              }
          },
          retainLoginWindow: () => {
              const snapshot = this._routingLoginView;
              if (snapshot)
                  this._routingLoginExpiry = setTimeout(() => {
                      if (this._routingLoginView === snapshot)
                          this._routingLoginView = null;
                      this._routingLoginExpiry = null;
                  }, 15000);
          },
          finish: run => {
              const stillCurrent = run.current();
              if (this._routeGeneration.finish(run)) {
                  if (!stillCurrent)
                      this.releaseCaptureRouteLoginView();
                  this._captureRouteLoginView = null;
                  if (!this._startupDisposed)
                      this.setState({ isGeneratingRoute: false, routeGenerationProgress: null });
              }
          },
      };
  }

  /**
   * Start an owned route execution through the routing feature.
   * Forward its promise directly; pre-run failures retain the prior rejected-promise contract.
   * The RouteGeneration run owns provider requests and guards every asynchronous publication/drawing boundary.
   * Only the current run may publish route results, restore its login camera or clear its busy state.
   * @param startPt Start coordinate as [longitude, latitude] in WGS84 degrees.
   * @param endPt End coordinate as [longitude, latitude] in WGS84 degrees.
   * @param spareMinutes Additional travel-time budget beyond the direct route, in minutes.
   */
  private generateEsriDetourRoute = (startPt: [
      number,
      number
  ], endPt: [
      number,
      number
  ], spareMinutes: number): Promise<void> => {
      try {
          const { jimuMapView } = this.state;
          if (!jimuMapView?.view?.map || jimuMapView.view.destroyed) {
              this.showToast(this._t('appMapViewIsReconnectingWaitForTheMapThen'), 4500);
              return Promise.resolve();
          }
          if (!this._coverageSegments || this._coverageSegments.length === 0) {
              this.showToast(this._t('appRunStreetCoverageAnalysisFirst'), 3000);
              return Promise.resolve();
          }
          if (!this.ArcGISModules || this.state.isGeneratingRoute)
              return Promise.resolve();
          const routeView = jimuMapView.view, routeMap = routeView.map;
          const segments = this._coverageSegments, tiers = this._coverageSegmentTiers, bbox = this._coverageAnalysisBbox;
          const config = this.props.config, start = this.state.routeStartPoint, end = this.state.routeEndPoint;
          const travelMode = this.state.routeTravelMode, engine = this.state.routingEngineOverride, budget = this.state.routeSpareMinutes;
          const run = this._routeGeneration.begin(() => !this._startupDisposed && this.props.state !== 'CLOSED' && this.props.visible !== false &&
              this.state.jimuMapView?.view === routeView && routeView.map === routeMap && !routeView.destroyed &&
              this._coverageSegments === segments && this._coverageSegmentTiers === tiers && this._coverageAnalysisBbox === bbox && !this.state.coverageAnalysisLoading &&
              this.props.config === config && this.state.routeStartPoint === start && this.state.routeEndPoint === end &&
              this.state.routeTravelMode === travelMode && this.state.routingEngineOverride === engine && this.state.routeSpareMinutes === budget);
          if (this.getEffectiveRoutingEngine() !== "osrm")
              this.rememberRoutingLoginView();
          this._captureRouteLoginView = this.getEffectiveRoutingEngine() !== "osrm" ? this._routingLoginView : null;
          this.setState({
              isGeneratingRoute: true,
              routeData: null,
              routeGenerationProgress: null,
          });
          return executeCaptureRoute({ startPt, endPt, spareMinutes, run }, this.captureRouteExecutionHost(routeView));
      }
      catch (error) {
          return Promise.reject(error);
      }
  };

  /** Draws Point A (Green) or Point B (Red) marker. Uses vertical offset and callout in 3D to avoid occlusion by buildings. */
  private drawRoutePointMarker = (type: "start" | "end", lon: number, lat: number) => {
    const view = this.state.jimuMapView?.view;
    if (!view || !this.ArcGISModules) return;
    const { Graphic, Point } = this.ArcGISModules;

    const isStart = type === "start";
    const is3D = (view as any).type === "3d";
    const graphicRef = isStart ? this._routePointAGraphic : this._routePointBGraphic;
    if (graphicRef) view.graphics.remove(graphicRef);

    const pointGraphic = createRoutePointGraphic<__esri.Graphic, __esri.Point>({ isStart, is3D, lon, lat, Graphic, Point });

    this._ownedMapResources.addGraphic(view, pointGraphic);
    if (isStart) this._routePointAGraphic = pointGraphic;
    else this._routePointBGraphic = pointGraphic;
  };

  /** Sets Point A or Point B coordinates in state and updates map marker. */
  private setRoutePoint = (type: "start" | "end", coords: [number, number]) => {
    this.cancelCaptureRouteGeneration();
    this.drawRoutePointMarker(type, coords[0], coords[1]);
    if (type === "start") {
      this.setState({ routeStartPoint: coords, routePickMode: null });
      this.showToast(this._t('appStartPointASet'), 2000);
    } else {
      this.setState({ routeEndPoint: coords, routePickMode: null });
      this.showToast(this._t('appDestinationPointBSet'), 2000);
    }
  };

  /** Clears route markers, generated route graphics, and resets A/B state. */
  private resetRoutePoints = () => {
    const view = this.state.jimuMapView?.view;
    if (view) {
      if (this._routePointAGraphic) {
        view.graphics.remove(this._routePointAGraphic);
        this._routePointAGraphic = null;
      }
      if (this._routePointBGraphic) {
        view.graphics.remove(this._routePointBGraphic);
        this._routePointBGraphic = null;
      }
    }
    this.clearCaptureRoute();
    this.setState({ routeStartPoint: null, routeEndPoint: null, routePickMode: null });
  };

  private getEffectiveRoutingEngine = (): RoutingEngine => {
    return (this.state.routingEngineOverride ?? this.props.config.routingEngine ?? "world") as RoutingEngine;
  };

  private handleRuntimeRoutingEngineChange = (engine: "world" | "osrm") => {
    const change = planRuntimeRoutingEngineChange(engine, this.state);
    if (!change) return;
    if (this._routeGraphicLayer) this._routeGraphicLayer.removeAll();
    this.setState(change.patch);
    this.log(change.message);
  };

  private handleRuntimeTravelModeChange = (mode: CaptureTravelMode) => {
    const change = planRuntimeTravelModeChange(mode, this.state);
    if (!change) return;
    if (this._routeGraphicLayer) this._routeGraphicLayer.removeAll();
    this.setState(change.patch);
    this.log(change.message);
  };

  // #endregion STREET COVERAGE ANALYSIS

  // #region POINT CLOUD

  /** Present a recoverable acquisition issue; the owner counts automatic failures.
   * A retained previous cloud remains visible while the status card offers recovery.
   */
  private recordPointCloudIssue = (message: string, automatic: boolean, toastMessage = message) => {
    this._localizedCloudSummary = undefined;
    const paused = this._pointCloudAcquisition.recordIssue(automatic);
    const text = paused ? "Auto-follow paused after 3 problem images. Resume to try again. " + message : message;
    this.setState({ pointCloudAutoPaused: !!paused, pointCloudLoading: false, pointCloudVisible: !!this._pointCloudAcquisition.result, pointCloudPrevious: !!this._pointCloudAcquisition.result && this._pointCloudAcquisition.result.imageId !== this.state.imageId, pointCloudAvailable: undefined, pointCloudIncomplete: true, pointCloudSummary: text });
    this.showToast(paused ? <OwnedMessage source={"Auto-follow paused after 3 problem images. Use Resume in the cloud status card."} /> : toastMessage, paused ? 6000 : 8000);
  };

  /** Forward load intent; acquisition serializes transport and waits for pending map edits. */
  private coverageRequest = 0;
  private coverageBusy = false;
  private toggleMaxCoverage = async () => {
    const before = this._pointCloudAcquisition.result;
    const {imageId:image,pointCloudLength:length,pointCloudWidth:width,coverageRestore} = this.state;
    if (this.coverageBusy || !image || !before?.scope || before.imageId !== image ||
        this.state.pointCloudLoading || this.state.pointCloudPrevious) return;
    const restore = coverageRestore?.image === image ? coverageRestore : undefined;
    const scope = restore?.scope ?? 'area';
    const area = this.state.cloudArea;
    const next = {
      cloudArea: restore ? restore.area : area && { ...area, mode: 'all' as const },
      pointCloudLength: restore?.length ?? (area ? length : 0),
      pointCloudWidth: restore?.width ?? (area ? width : 0)
    };
    const source = before.scope === 'nearby' ? before.reconstructions?.[0] : undefined;
    if (!restore && before.scope === 'nearby' && !source) return;
    const visible = this._filteredPointCloudPoints.length;
    const ticket = ++this.coverageRequest;
    const live = () => !this._startupDisposed && ticket === this.coverageRequest && this.state.imageId === image;
    const catalog=this.state.pointCloudCatalog;
    const retryArea=!restore && before.scope==='area' && !!(
      before.diagnostics?.partial || this.state.pointCloudIncomplete || catalog?.partial ||
      (catalog?.entries ?? before.reconstructions)?.some(entry=>entry.status!=='loaded' && entry.status!=='empty')
    );
    const local = scope === before.scope && !retryArea;
    this.coverageBusy = true;
    try {
      // Commit both axes before acquisition so the result draws only once.
      await new Promise<void>(resolve=>this.setState(next,resolve));
      if (!live()) return;
      if (local) {
        this._pointCloudCrop.changeLength(next.pointCloudLength);
      } else if (restore?.source) {
        await this._pointCloudAcquisition.load(false,false,scope,restore.source);
      } else {
        await this.loadPointCloudLayer(false,retryArea || (scope==='area' && !!catalog?.partial),scope);
      }
      const after = this._pointCloudAcquisition.result;
      if (!live() || !after || after.imageId !== image || after.scope !== scope || (!local && before === after)) return;
      this.setState({coverageRestore:restore ? undefined : {image,scope:before.scope,length,width,source,area}},()=>{
        if (!live() || after !== this._pointCloudAcquisition.result || after.diagnostics?.partial) return;
        this.coverageFeedback(visible);
      });
    } finally {
      if (!this._startupDisposed && !local && (before === this._pointCloudAcquisition.result || !this._pointCloudAcquisition.result) &&
          ticket === this.coverageRequest && this.state.pointCloudLength === next.pointCloudLength &&
          this.state.pointCloudWidth === next.pointCloudWidth && this.state.cloudArea === next.cloudArea) {
        this.setState({cloudArea:area,pointCloudLength:length,pointCloudWidth:width});
      }
      this.coverageBusy = false;
    }
  };

  private coverageFeedback = (previous:number) => {
    const total = this._filteredPointCloudPoints.length;
    const loaded = this._pointCloudAcquisition.result?.reconstructions?.filter(e=>e.status==='loaded').length ?? 0;
    const delta = total-previous;
    this.showToast(this._t('cloudCoverageResult',{total:this._presentation.number(total),
      sources:this._presentation.number(loaded),delta:(delta>0?'+':'')+this._presentation.number(delta)}),4000);
  };
  private changeCoverage = async (scope: "capture" | "street" | "area") => {
    const before = this._pointCloudAcquisition.result;
    const visible = this._filteredPointCloudPoints.length;
    const image = this.state.imageId;
    const ticket = ++this.coverageRequest;
    await this.loadPointCloudLayer(false, scope === 'area' && !!this.state.pointCloudCatalog?.partial, scope);
    const after = this._pointCloudAcquisition.result;
    if (this._startupDisposed || ticket !== this.coverageRequest || this.state.imageId !== image ||
        !before || !after || before === after || before.imageId !== image || after.imageId !== image ||
        after.scope !== scope || after.diagnostics?.partial) return;
    const delta = this._filteredPointCloudPoints.length - visible;
    if (scope === 'area') { this.coverageFeedback(visible); return; }
    const sources = new Set(before.reconstructions?.filter(e => e.status === 'loaded').map(e => e.key));
    const added = after.reconstructions?.filter(e => e.status === 'loaded' && !sources.has(e.key)).length ?? 0;
    const signed = (n: number) => (n > 0 ? '+' : '') + this._presentation.number(n);
    const summary = this._t('cloudDelta', {points:signed(delta), sources:this._presentation.number(added)});
    this.showToast(!delta && scope === 'street' ? this._t('cloudNoGain') : summary, 4000);
  };

  private loadPointCloudLayer = (isAutoLoading: boolean = false, forceDiscovery = false, scope?: PointCloudScope) =>
    this._pointCloudAcquisition.load(isAutoLoading, forceDiscovery, scope);

  private retryPointCloud = () => {
    this._pointCloudAcquisition.resetFailures();
    const request = this.pointCloudRequestedScope;
    const scope = request?.imageId === this.state.imageId ? request?.scope : undefined;
    this.setState({ pointCloudAutoPaused: false }, () => void this.loadPointCloudLayer(false, true, scope));
  };

  /** Acquisition has validated request identity; apply its result synchronously through the feature. */
  private acceptPointCloudResult(result: PointCloudResult | null, session: PointCloudLoadSession<__esri.MapView | __esri.SceneView>): void {
    if (session.source && !result) {
      this.showToast(this._owned("Empty reconstruction"), 3500);
      return;
    }
    if (session.source && result) {
      const anchor = session.sequenceImages.find(image => image.id === session.imageId)
        ?? result.mapImageLocation ?? result.computedImageLocation;
      if (!filterPointCloudCorridor(result.points, anchor.lon, anchor.lat, pointCloudCorridorBasis(this.getStreetBearing()),
          this.state.pointCloudLength, this.state.pointCloudWidth, this.state.cloudArea).length) {
        this.showToast(this._owned("No points from this reconstruction in the current corridor."), 3500);
        return;
      }
    }
    if(result && this._pointCloudAcquisition.committingStream)this.streamSwap=performance.now();
    this._pointCloudResult.apply(result, session);
    if (result && this._pointCloudAcquisition.result === result) this.refreshPointCloudCatalog?.(result, session);
  }

  private refreshPointCloudCatalog(result: PointCloudResult, session: PointCloudLoadSession<__esri.MapView | __esri.SceneView>) {
    this._pointCloudCatalogController?.abort();
    const controller = new AbortController();
    this._pointCloudCatalogController = controller;
    const token = this.accessToken;
    const current = () => !controller.signal.aborted && this.state.imageId === result.imageId
      && this.state.jimuMapView?.view === session.view && this._pointCloudAcquisition.result === result && this.accessToken === token;
    const existing = this.state.pointCloudCatalog?.imageId === result.imageId ? this.state.pointCloudCatalog.entries : [];
    // A refreshed capture URL can replace an older catalog key for this photo.
    const capture = result.reconstructions?.find(entry => entry.relation === "capture");
    const retained = capture ? [capture, ...existing.filter(entry => entry.relation !== "capture")] : existing;
    const known = new Map(retained.map(entry => [entry.key, { ...entry, status: entry.status === "loaded" ? "available" as const : entry.status }]));
    for (const entry of result.reconstructions ?? []) known.set(entry.key, entry);
    const primary = clusterKey(result.sfmClusterUrl);
    if (!known.has(primary)) known.set(primary, { key: primary, imageId: result.sourceImageId ?? result.imageId,
      relation: result.scope === "nearby" ? "nearby" : "capture", status: "loaded" });
    const update = (searching: boolean, partial: boolean) => this.setState({
      pointCloudCatalog: { imageId: result.imageId, entries: [...known.values()], searching, partial },
    });
    if (this._pointCloudAcquisition.committingStream) { update(false, true); return; }
    if (session.source) { update(false, !!this.state.pointCloudCatalog?.partial); return; }
    if (result.scope === "area") { update(false, !!result.diagnostics?.partial); return; }
    update(true, false);
    void discoverPointCloudCatalog(result.imageId, token, this._pointCloudCache, controller.signal).then(catalog => {
      if (!current()) return;
      for (const entry of catalog.entries) {
        if (capture && entry.relation === "capture") continue;
        if (!known.has(entry.key)) known.set(entry.key, entry);
      }
      update(false, catalog.partial);
    }, () => { if (current()) update(false, true); });
  }

  private focusPointCloudCluster = (key: string) => {
    const catalog = this.state.pointCloudCatalog;
    const entry = catalog?.imageId === this.state.imageId ? catalog?.entries.find(item => item.key === key) : undefined;
    if (entry?.status === "available") {
      const previous = this._pointCloudAcquisition.result;
      const view = this.state.jimuMapView?.view;
      const scope = entry.relation === "capture" ? "capture" : "nearby";
      // Acquisition serializes replacement and waits for the scene edit queue.
      void this._pointCloudAcquisition.load(false, false, scope, entry).then(() => {
        const next = this._pointCloudAcquisition.result;
        if (!next || next === previous || next.imageId !== this.state.imageId || view !== this.state.jimuMapView?.view ||
            next.reconstructions?.length !== 1 || next.reconstructions[0].key !== key) return;
        this.isolateLoadedCluster(key);
      });
      return;
    }
    this.isolateLoadedCluster(key);
  };

  private isolateLoadedCluster = (key: string) => {
    const gpu = this.gpuSession;
    if (gpu && (gpu.view!==this.state.jimuMapView?.view || this.state.pointCloudPrevious ||
        (gpu.resident && gpu.resident.result!==this._pointCloudAcquisition.result))) {
      this.showToast(this._owned("Wait for the current point cloud to finish drawing."), 3500);
      return;
    }
    if (this.state.cloudGpu && !gpu) return;
    const result = this._pointCloudAcquisition.result;
    const owner = this._pointCloudMapLayer;
    if (!result || result.imageId !== this.state.imageId || (!gpu && (!owner?.layer || owner.updating ||
        owner.view !== this.state.jimuMapView?.view))) {
      this.showToast(this._owned("Wait for the current point cloud to finish drawing."), 3500);
      return;
    }
    const sourceIndex = result.reconstructions?.findIndex(entry => entry.key === key) ?? -1;
    if (sourceIndex < 0) return;
    const indices: number[] = [];
    this._filteredPointCloudPoints.forEach((point, index) => { if (point.sourceCluster === sourceIndex) indices.push(index); });
    // Use the existing corridor selection. Bound sorting cost even for very dense sources.
    const heights: number[] = [];
    const stride = Math.max(1, Math.ceil(indices.length / 2048));
    for (let i = 0; i < indices.length; i += stride) {
      const z = this._filteredPointCloudPoints[indices[i]].alt - this._baseAlt + this._nudgeZ;
      if (Number.isFinite(z)) heights.push(z);
    }
    heights.sort((a, b) => a - b);
    const lowHeight = heights.length >= 20 ? heights[Math.floor(heights.length * 0.05)] : undefined;
    if (gpu) {
      if (!indices.length) {
        this.showToast(this._owned("No points from this reconstruction in the current corridor."),3500);
        return;
      }
      this.stopPhotoPreview?.();
      this.restoreSourceHeight();
      this.cancelFocusWait();
      if (this._pointCloudViewerRenderer?.setPhotoFocus(undefined)) this.redrawPhoto();
      if (gpu.indexedFocus) {
        gpu.node?.setPhotoIndices();
        gpu.previewHidden=false;
        gpu.hiddenRows=undefined;
        gpu.hideHistory=undefined;
        gpu.indexedFocus=undefined;
      }
      gpu.sourceNumber=sourceIndex+1;
      gpu.node?.setSource(gpu.sourceNumber);
      this._pointCloudFocusExpression='cloudSource = '+gpu.sourceNumber;
      this.setState({pointCloudSceneFocus:{mode:"cluster",count:indices.length,pending:false,clusterKey:key,lowHeight}});
      return;
    }
    const ids = this.pointCloudObjectIds(indices);
    if (indices.length && !ids.length) {
      this.showToast(this._owned("No scene IDs for these points. Retry after drawing."), 3500);
      return;
    }
    this.applyPointCloudSceneFocus(ids, "cluster", key, lowHeight);
  };

  /** Forward guarded acquisition progress with the original toast owner and duration. */
  private showPointCloudProgress(status: string, session: PointCloudLoadSession<__esri.MapView | __esri.SceneView>): void {
    showPointCloudProgressFeedback((...args) => this.showToast(...args), status, session.automatic);
  }

  /**
   * Forward current cloud/view/tool state to the adaptive display owner.
   * The map-layer owner applies geometry edits; this adapter supplies display-policy inputs.
   */
  private updatePointCloudDisplay = () => {
    if (this.gpuSession) {
      this.gpuSession.node?.setAdaptive(!!this.state.pointCloudAdaptive && !this.state.isLassoMode && !this.state.isMeasureMode && !this.state.isSightMode && !this.state.isViewshedMode);
      return;
    }
    this._pointCloudAdaptiveDisplay ??= new PointCloudAdaptiveDisplay(() => ({
      layer: this._pointCloudMapLayer?.layer ?? null, view: this.state.jimuMapView?.view, ownerView: this._pointCloudMapLayer?.view ?? null,
      count: this._filteredPointCloudPoints.length, adaptive: !!this.state.pointCloudAdaptive,
      toolsActive: !!(this.state.isMeasureMode || this.state.isLassoMode || this.state.isSightMode || this.state.isViewshedMode),
      heightRange: this.state.cloudDisplay?.heightRange,
      groundHeight: this._groundMode ? POINT_CLOUD_CONFIG.GROUND_MODE_HEIGHT_M : undefined,
      focusExpression: this.state.pointCloudPrevious ? undefined : this._pointCloudFocusExpression,
    }), pointCloudDisplayExpression, (view, changed) => {
      // New SDK builds can omit Accessor.watch. Load only for adaptive display.
      let removed = false;
      let handle: {remove(): void} | undefined;
      void loadArcGISJSAPIModules(['esri/core/reactiveUtils']).then(([reactive]) => {
        if (!removed && !view.destroyed) handle = reactive.watch(() => view.stationary, changed, {initial: true});
      }).catch(error => {
        if (!removed) {
          console.warn('Adaptive display unavailable', error);
          this.setState({pointCloudAdaptive:false});
        }
      });
      return {remove: () => { removed = true; handle?.remove(); }};
    });
    this._pointCloudAdaptiveDisplay.update();
  };

  private _pointCloudFocusExpression?: string;

  private sourceHeightPreview?: { focus: string; gpu?: boolean };
  private restoreSourceHeight = () => {
    if (!this.sourceHeightPreview) return;
    const gpu=this.sourceHeightPreview.gpu;
    this.sourceHeightPreview = undefined;
    if (gpu) this.gpuSession?.node?.setAlignment();
    else void this._pointCloudMapLayer?.previewHeight();
  };

  private stopPhotoPreview?: () => void;

  private poses?:FollowPoses;
  private livePose?:LivePose;
  private chase?:ChaseCamera;
  private alignedImage?:string;
  private syncPhotoFrame=(v:number[]|Float32Array,p:number[]|Float32Array,ref:{lng:number;lat:number;alt:number})=>{
    const state=this.state,d=state.cloudDisplay,result=this._pointCloudAcquisition.result,id=state.imageId;
    const follow=!!state.pointCloudFollowImages && !this.stopPhotoPreview;
    const live=!!(d?.enhancedMode && d.liveFocus && state.cloudGpu);
    if(!follow && !live)return;
    if(state.pointCloudPrevious && !follow)return;
    if(!id || !result || this._startupDisposed || (this._profileConfirmedImageId && this._profileConfirmedImageId!==id))
      return follow?null:undefined;
    const camera=cameraFrame(v,p,ref);
    if(!camera)return follow?null:undefined;
    const cache=this.poses ??= new FollowPoses(followCenter,geodeticToEnu);
    const pose=cache.read(result,id,ref,state.sequenceImages ?? []);
    let corrected:Float32Array|undefined;
    if(follow && pose){
      corrected=alignedView(v,camera.eye,pose.anchor,pose.center.match,pose.center.alt,ref);
      if(corrected)this.alignedImage=id;
    }
    // An unmatched retained cloud cannot be drawn on the photo. The current
    // marker and camera direction can still drive the scene independently.
    const hide=follow && !corrected && (!!pose || result.imageId!==id);
    if(live){
      const g=this.currentGreenGraphic;
      const marker=g?.attributes?.image_id===id ? g?.geometry as __esri.Point : undefined;
      const anchor=marker && Number.isFinite(marker.longitude) && Number.isFinite(marker.latitude)
        ? {lon:marker.longitude!,lat:marker.latitude!}
        : result.imageId===id ? result.mapImageLocation ?? result.computedImageLocation : pose?.center;
      if(!anchor){
        if(this.livePose){this.livePose=undefined;this.chase?.stop();this.gpuSession?.node?.refreshEnhancement?.();}
        return hide?null:corrected;
      }
      const height=(pose?.center.alt ?? result.captureAltitude ?? this._baseAlt+1.7)-this._baseAlt+this._nudgeZ;
      const old=this.livePose,dir=camera.dir;
      if(!old || old.lon!==anchor.lon || old.lat!==anchor.lat || old.height!==height ||
         old.cos!==camera.cos || dir.some((n,i)=>Math.abs(n-old.dir[i])>1e-6)){
        this.livePose={...anchor,height,dir,cos:camera.cos};
        this.gpuSession?.node?.refreshEnhancement?.();
        const view=state.jimuMapView?.view;
        if(d.chaseCamera && !state.pointCloudAutoPaused && view?.type==='3d' && !view.destroyed){
          (this.chase ??= new ChaseCamera()).follow(view,this.livePose,()=>{
            if(this._startupDisposed)return;
            this.changeCloudDisplay({chaseCamera:false});
            this._pointCloudAcquisition.cancelFollow();
            if(this.state.pointCloudFollowImages)this.setState({pointCloudAutoPaused:true});
          });
        }
      }
    }
    return hide?null:corrected;
  };

  private photoPending = false;
  private photoRevision=0;
  private photoEye?: number;
  private photoXY?: {east:number;north:number;lng:number;lat:number;alt:number};
  private photoTimer?: ReturnType<typeof setTimeout>;
  private cancelPhotoAlignment = () => {
    ++this.photoRevision;this.alignedImage=undefined;
    clearTimeout(this.photoTimer);
    this.photoTimer = undefined;
    this.photoEye = undefined;
    this.photoXY = undefined;
  };

  // A transition may deliver a valid first frame from the previous camera.
  // Wait for vertical movement to settle. Pan, zoom and layout changes with
  // the same camera centre never rebuild the position buffer.
  private photoCameraMoved = (eye: number,east:number,north:number,ref:{lng:number;lat:number;alt:number}) => {
    const last=this.photoXY;
    if (this.photoEye == null || (Math.abs(this.photoEye-eye)<.05 && (!last ||
        (last.lng===ref.lng && last.lat===ref.lat && last.alt===ref.alt &&
         Math.abs(last.east-east)<.05 && Math.abs(last.north-north)<.05)))) return;
    if (last) this.photoXY={east,north,lng:ref.lng,lat:ref.lat,alt:ref.alt};
    this.photoEye = eye;
    clearTimeout(this.photoTimer);
    const result = this._pointCloudAcquisition.result;
    const revision=++this.photoRevision,image=this.state.imageId;
    this.photoTimer = setTimeout(() => {
      if(revision!==this.photoRevision || this.state.imageId!==image)return;
      this.photoTimer = undefined;
      if (result === this._pointCloudAcquisition.result) this.alignPhoto();
    },120);
  };
  private alignPhoto = () => {
    if(this.state.pointCloudFollowImages && this.alignedImage===this.state.imageId)return;
    this.photoPending = !!this.state.pointCloudLoading;
    const result = this._pointCloudAcquisition.result;
    const renderer = this._pointCloudViewerRenderer;
    if (this.photoPending || !renderer?.ready || this.stopPhotoPreview ||
        !result || result.imageId !== this.state.imageId || this.state.pointCloudPrevious) return;
    const entry = result.reconstructions?.find(e => e.relation === 'capture');
    if (!entry) return;
    const projection = renderer.getProjection(false);
    if (!projection) return;
    const v = projection.viewMatrix;
    // Invert only a rigid SDK view. A scaled or transitional matrix cannot
    // supply a metric camera centre via -R^T t.
    const dot=(i:number,j:number)=>v[i]*v[j]+v[i+1]*v[j+1]+v[i+2]*v[j+2];
    if (v.length!==16 || !Array.from(v).every(Number.isFinite) ||
        ![0,4,8].every(i=>Math.abs(dot(i,i)-1)<.001) ||
        ![dot(0,4),dot(0,8),dot(4,8),v[3],v[7],v[11],v[15]-1].every(n=>Math.abs(n)<.001)) return;
    const eye = projection.reference.alt - (v[8]*v[12]+v[9]*v[13]+v[10]*v[14]);
    if (!Number.isFinite(eye)) return;
    this.photoEye = eye;
    if (result.captureAltitude != null && Number.isFinite(result.captureAltitude)) {
      let shift = eye - result.captureAltitude, east=0, north=0;
      const center=result.captureCenter;
      if (center) {
        const ref=projection.reference;
        const x=-dot(0,12), y=-dot(4,12);
        this.photoXY={east:x,north:y,lng:ref.lng,lat:ref.lat,alt:ref.alt};
        const anchor=geodeticToEnu(center.lon,center.lat,center.alt,ref.lng,ref.lat,ref.alt);
        east=x-anchor[0]; north=y-anchor[1]; shift=-dot(8,12)-anchor[2];
        // A large planar discrepancy suggests a different frame. Never
        // translate an entire cloud to follow an unrelated SDK camera.
        if (![east,north,shift].every(Number.isFinite) || Math.hypot(east,north)> (center.match==='id'?10:2)) {
          if (renderer.photoOffset && renderer.setPhotoOffset(undefined)) this.redrawPhoto();
          return;
        }
      }
      const source = result.reconstructions!.indexOf(entry);
      const current = renderer.photoOffset;
      // A normalized SDK camera can be kilometres below a high-altitude
      // reconstruction. Only a matched pose may bypass the road-fit limit.
      if (Math.hypot(shift-(current?.shift ?? 0),east-(current?.east ?? 0),north-(current?.north ?? 0)) < .02) return;
      if (Math.abs(shift) > 30 && (Math.abs(eye) > 10 || result.captureAltitude < -500 || result.captureAltitude > 9000)) {
        if (current && renderer.setPhotoOffset(undefined)) this.redrawPhoto();
        return;
      }
      if (renderer.setPhotoOffset(Math.hypot(east,north,shift) < .02 ? undefined : {source,east,north,shift,matchedPose:true})) this.redrawPhoto();
      return;
    }
    if (renderer.photoOffset || !(eye < this._baseAlt - 1)) return;
    try {
      const preview = this.inspectSource(entry.key, true, true)?.photoPreview;
      if (preview && renderer.setPhotoOffset({source: result.reconstructions!.indexOf(entry), shift: preview.shift})) {
        this.redrawPhoto();
      }
    } catch (error) { console.warn('Photo alignment unavailable', error); }
  };

  private redrawPhoto = () => {
    // A committed depth range and its candidates belong to the same photo stroke.
    // Appearance refreshes (including dimming) must not leave inert controls.
    this.lassoJob?.abort?.(); this.lassoJob=undefined;
    if (!this.state?.lassoDepth || this._lassoDepthSnapshot?.polygon!==this.state.lassoPolygon ||
        this._lassoDepthSnapshot?.points!==this._filteredPointCloudPoints) this._lassoDepthSnapshot=undefined;
    if (this.mapillaryViewer?.triggerRerender) this.mapillaryViewer.triggerRerender();
    else this.mapillaryViewer?.resize?.();
  };

  private inspectSource = (key: string, includeViewer = true, automatic = false, photo = automatic) => {
    const result = this._pointCloudAcquisition.result;
    const view = this.state.jimuMapView?.view;
    if (!result || result.imageId !== this.state.imageId || this.state.pointCloudLoading ||
        this.state.pointCloudPrevious || (!automatic && (this.state.pointCloudSceneFocus?.clusterKey !== key ||
        view?.type !== "3d" || view.destroyed))) return;
    const index = result.reconstructions?.findIndex(entry => entry.key === key) ?? -1;
    if (index < 0) return;
    const local = photo && result.reconstructions?.[index]?.relation === 'capture'
      ? photoAnchorSample(result.points,index,this._cameraLon,this._cameraLat,this.getStreetBearing()) : undefined;
    const sampler = automatic || local ? undefined : (view as unknown as { groundView?: { elevationSampler?: { queryElevation(point: __esri.Point): __esri.Point; noDataValue?: number; extent?: __esri.Extent } } }).groundView?.elevationSampler;
    const east = this._nudgeX / (111320 * Math.cos(this._cameraLat * Math.PI / 180));
    const extent = sampler?.extent;
    const groundLayers = view?.map?.ground?.layers;
    const groundInfo = {
      layers: groundLayers?.length ?? null,
      loaded: groundLayers?.filter(layer => layer.loaded).length ?? null,
      updating: view?.updating ?? null,
      viewWkid: view?.spatialReference?.wkid ?? null,
      extentWkid: extent?.spatialReference?.wkid ?? null,
      sentinel: sampler?.noDataValue === undefined ? "unset" : String(sampler.noDataValue),
      inside: 0, outside: 0, unknown: 0
    };
    const terrain: Record<string, number> = { attempted: 0, accepted: 0 };
    const skip = (reason: string): undefined => {
      terrain[reason] = (terrain[reason] ?? 0) + 1;
      return undefined;
    };
    const report = inspectSourceOrientation(local && !local.length ? result.points : local ?? this._filteredPointCloudPoints, index, this._cameraLon, this._cameraLat,
      this.getStreetBearing(), (lon, lat) => {
        terrain.attempted++;
        if (!view || !sampler) return skip("missingSampler");
        if (!this.ArcGISModules?.Point) return skip("missingPointConstructor");
        const sr = view?.spatialReference;
        if (!sr?.isWebMercator && !sr?.isWGS84) return skip("unsupportedSpatialReference");
        const x = lon + east, y = lat + this._nudgeY / 111320;
        try {
          const xy = sr.isWebMercator ? lonLatToWebMercator(x,y) : { x, y };
          if (!xy || !Number.isFinite(xy.x) || !Number.isFinite(xy.y)) return skip("invalidCoordinates");
          const point = new this.ArcGISModules.Point({ ...xy, spatialReference: sr });
          if (extent && extent.spatialReference?.wkid != null && extent.spatialReference.wkid === sr.wkid) {
            if (xy.x >= extent.xmin && xy.x <= extent.xmax && xy.y >= extent.ymin && xy.y <= extent.ymax) groundInfo.inside++;
            else groundInfo.outside++;
          } else groundInfo.unknown++;
          const ground = sampler.queryElevation(point);
          if (!ground) return skip("emptyResult");
          if (ground.z == null) return skip("missingZ");
          if (ground.z === sampler.noDataValue || (Number.isNaN(ground.z) && Number.isNaN(sampler.noDataValue))) return skip("noData");
          if (!Number.isFinite(ground.z)) return skip("invalidElevation");
          terrain.accepted++;
          return ground.z;
        } catch { return skip("queryFailed"); }
      });
    if (report) {
      const sequence = this._pointCloudSequenceContext?.imageId === result.imageId
        ? this._pointCloudSequenceContext.points : this.state.sequenceImages;
      const records = result.primaryPoseSample?.key === key ? result.primaryPoseSample.records : this._pointCloudCache.get(key);
      const camera = sourceCameraPath(records, sequence ?? [], result.imageId,
        result.computedImageLocation, this.getStreetBearing(), result.reconstructions?.[index], report.source?.[0]);
      report.camera = camera;
      report.diagnostics = {
        poseSource: result.primaryPoseSample?.key === key ? "primarySample" : records ? "cache" : "cacheMiss",
        sequenceSource: this._pointCloudSequenceContext?.imageId === result.imageId ? "context" : "viewer",
        camera: camera.diagnostics, terrain, groundInfo
      };
      report.eligiblePitch = supportedPitch(report);
      report.diagnostics.surfaceDeg = report.source?.[0];
      if (includeViewer) {
        const diagnostic = report.diagnostics;
        try {
          diagnostic.viewer = this._pointCloudViewerRenderer?.inspectProjection(index,result.reconstructions,undefined,local && local.length < 20 ? result.points : local) ?? {status:'viewerInactive'};
          const retained = result.diagnosticPoses;
          if (retained?.source === index) {
            diagnostic.retainedPoses = Object.keys(retained.records[0]._rawRec.shots).length;
            if (!camera.diagnostics.centerFit || camera.diagnostics.centerFit.status !== 'estimated') {
              diagnostic.retainedCameraFit = sourceCameraPath(retained.records,sequence ?? [],result.imageId,
                result.computedImageLocation,this.getStreetBearing(),result.reconstructions?.[index],report.source?.[0]).diagnostics.centerFit;
            }
          }
          const viewer = diagnostic.viewer;
          const overlay = this._pointCloudViewerRenderer;
          if (!automatic && overlay?.togglePhotoSource && viewer?.status === 'sampled') {
            const anchor = viewer.sources?.find(s => s.relation === 'capture');
            const sample = viewer.sources?.find(s => s.inspected);
            // The lower envelope can include buildings or slopes. Flag differences
            // for review only. Never move a reconstruction to match this statistic.
            const difference = anchor && sample && anchor.sampled >= 20 && sample.sampled >= 20
              ? sample.altitude05 - anchor.altitude05 : undefined;
            report.photoVisibility = {hidden:overlay.photoExcluded(index), difference, toggle: () => {
              if (overlay !== this._pointCloudViewerRenderer || result !== this._pointCloudAcquisition.result ||
                  result.imageId !== this.state.imageId || this.state.pointCloudSceneFocus?.clusterKey !== key) return;
              const hidden = overlay.togglePhotoSource(index);
              if (hidden !== undefined) this.redrawPhoto();
              return hidden;
            }};
          }
          const fit = camera.diagnostics.centerFit?.status === 'estimated'
            ? camera.diagnostics.centerFit : diagnostic.retainedCameraFit;
          const anchor = fit?.estimatedAnchorAltitude;
          const surface = report.source?.[0];
          if (local) report.photoCheck = {
            samples:viewer?.sources?.find(s=>s.inspected)?.sampled ?? 0,
            clearance:viewer?.eyeAboveFloorApprox == null ? undefined :
              viewer.eyeAboveFloorApprox-(overlay?.photoOffset?.shift ?? 0),
            match:result.captureCenter?.match,
            horizontal:Math.hypot(overlay?.photoOffset?.east ?? 0,overlay?.photoOffset?.north ?? 0),
            pitch:fit?.differenceDeg ?? undefined, strong:fit?.confidence === 'strong',
            activeShift:overlay?.photoOffset?.shift
          };
          const planeOK = surface != null && Math.abs(surface) <= 5 &&
            report.support >= 16 && report.support >= .8*report.cells &&
            fit?.differenceDeg != null && fit.differenceDeg <= 1;
          // Only an absent plane may use the camera path. Never override a
          // conflicting measured pitch or apply these rules to scene geometry.
          let pathOK = false;
          if (local && surface == null && fit?.status === 'estimated' && fit.confidence === 'strong' &&
              anchor != null && anchor-this._baseAlt >= 1 && anchor-this._baseAlt <= 4.5 &&
              fit.inliers >= 20 && fit.inliers >= .9*fit.corridor && fit.spanM >= 50 && fit.bins10m >= 5 &&
              fit.consistentPct != null && fit.consistentPct >= 95 &&
              fit.lateralRmsM != null && fit.lateralRmsM <= 1 && fit.pitchDeg != null && Math.abs(fit.pitchDeg) <= 2 &&
              viewer?.status === 'sampled' && viewer.eyeAboveFloorApprox != null && viewer.eyeAboveFloorApprox < -2) {
            // An independent, bounded sample of the retained cloud corroborates
            // the floor. Nearby-only clusters cannot vote. Ignore crop and zoom.
            const all = local.length < 20 ? viewer :
              overlay?.inspectProjection(index,result.reconstructions,undefined,result.points);
            const peers = all?.sources?.filter(s=>!s.inspected && s.relation === 'component' && s.sampled >= 20) ?? [];
            const agree = peers.filter(s=>Math.abs(s.altitude05-this._baseAlt) <= 1 && s.aboveEye05 > 1).length;
            pathOK = agree >= 3 && agree >= .75*peers.length &&
              !!viewer.sources?.some(s=>s.inspected && s.sampled >= 20 && Math.abs(s.altitude05-this._baseAlt) <= 1.5);
            if (report.photoCheck) report.photoCheck.peerSupport = [agree,peers.length];
          }
          if (!result.captureCenter && viewer?.status === 'sampled' && viewer.eyeAltitudeApprox != null &&
              viewer.eyeAboveFloorApprox != null && viewer.eyeAboveFloorApprox < -1 &&
              viewer.sources?.some(s => s.inspected && s.sampled >= 20 && s.aboveEye05 > 1) &&
              camera.diagnostics.identity.relation === 'capture' && camera.diagnostics.identity.sourceIsAnchor &&
              (planeOK || pathOK) && fit?.confidence === 'strong' && anchor != null) {
            const shift = viewer.eyeAltitudeApprox-anchor;
            const renderer = this._pointCloudViewerRenderer;
            const clearance = anchor-this._baseAlt;
            if (renderer && clearance >= .5 && clearance <= 5 && shift >= -30 && shift <= -1) {
              const offset = renderer.photoOffset;
              const active = offset?.source === index;
              report.photoPreview = {shift, active, cameraPath:pathOK,
                comparison: active ? renderer.inspectProjection(index,result.reconstructions,shift).comparison : undefined,
                restore: () => {
                  if (active && renderer.photoOffset === offset && renderer.setPhotoOffset(undefined)) this.redrawPhoto();
                },
                start: (onCompare) => {
                if (this._pointCloudAcquisition.result !== result || this.state.imageId !== result.imageId ||
                    this.state.pointCloudSceneFocus?.clusterKey !== key || this.state.pointCloudLoading ||
                    this.state.pointCloudPrevious || this._pointCloudViewerRenderer !== renderer || this.stopPhotoPreview) return;
                const now = renderer.inspectProjection(index, result.reconstructions, shift);
                if (now.eyeAltitudeApprox == null || Math.abs(now.eyeAltitudeApprox-anchor-shift) > .1) return;
                const restore = renderer.previewPhoto(index,shift);
                if (!restore) return;
                const redraw = () => {
                  this.lassoJob?.abort?.(); this.lassoJob=undefined; this._lassoDepthSnapshot = undefined;
                  if (this.mapillaryViewer?.triggerRerender) this.mapillaryViewer.triggerRerender();
                  else this.mapillaryViewer?.resize?.();
                };
                const stop = () => {
                  if (this.stopPhotoPreview !== stop) return;
                  this.stopPhotoPreview = undefined;
                  restore();
                  redraw();
                };
                this.stopPhotoPreview = stop;
                if (now.comparison) onCompare?.(now.comparison);
                redraw();
                return stop;
              }};
            }
          }
        } catch { diagnostic.viewer ??= {status:'diagnosticsUnavailable'}; }
      }
    }
    return report;
  };

  private previewSourceHeight = (restoreOnly = false, togglePitch = false, compare = false) => {
    const focus = this.state.pointCloudSceneFocus;
    const owner = this._pointCloudMapLayer;
    if (compare && !focus?.preview) return;
    const gpu=this.gpuSession;
    const resident=gpu?.resident;
    const node=gpu?.node;
    const direct=!!(gpu?.sourceNumber && resident && node && gpu.view===this.state.jimuMapView?.view &&
      resident.result===this._pointCloudAcquisition.result);
    if (!direct && !restoreOnly && this.gpuSession?.sourceNumber && focus?.mode==="cluster" && focus.lowHeight!==undefined) {
      const result=this._pointCloudAcquisition.result;
      return this.changeCloudGpu(false,()=>{
        if (this.state.pointCloudSceneFocus===focus && result===this._pointCloudAcquisition.result)
          this.previewSourceHeight(false,togglePitch,compare);
      });
    }
    const showOriginal = compare && !focus?.showingOriginal;
    const pitch = togglePitch ? !focus?.pitchPreview : !!focus?.pitchPreview;
    const height = compare || togglePitch ? !!focus?.heightPreview : !focus?.heightPreview;
    if (this.sourceHeightPreview && (restoreOnly || (!pitch && !height) || !focus?.preview)) {
      this.restoreSourceHeight();
      if (focus?.preview) this.setState({ pointCloudSceneFocus: { ...focus, showingOriginal: false, comparison: undefined, preview: false, pitchPreview: false, heightPreview: false } });
      return;
    }
    if (restoreOnly || focus?.mode !== "cluster" || !focus.clusterKey || focus.lowHeight === undefined ||
        !Number.isFinite(focus.lowHeight) || !owner || (!direct && (!owner.layer || owner.updating ||
        owner.view !== this.state.jimuMapView?.view)) || this.state.pointCloudPrevious || this.state.pointCloudLoading) return;
    const result = this._pointCloudAcquisition.result;
    if (!result || result.imageId !== this.state.imageId) return;
    const source = result.reconstructions?.findIndex(entry => entry.key === focus.clusterKey) ?? -1;
    if (source < 0) return;
    if (direct && gpu?.sourceNumber!==source+1) return;
    if (direct && compare && node?.compareAlignment(showOriginal)) {
      this.setState({pointCloudSceneFocus:{...focus,showingOriginal:showOriginal}});
      return;
    }
    const indices: number[] = [];
    this._filteredPointCloudPoints.forEach((p, i) => { if (p.sourceCluster === source) indices.push(i); });
    const ids = new Set<number>(direct ? [] : owner.objectIds(indices));
    const count=direct ? indices.length : ids.size;
    if (!count || count !== focus.count) {
      this.showToast(this._owned("Wait for the current point cloud to finish drawing."), 3500);
      return;
    }
    const inspection = pitch && !showOriginal ? this.inspectSource(focus.clusterKey,false) : undefined;
    const tilt = inspection?.eligiblePitch;
    if (pitch && !showOriginal && tilt === undefined) {
      this.showToast(this._owned("No reliable plane"), 3500);
      return;
    }
    const bearing = this.getStreetBearing();
    const altitude = inspection?.diagnostics?.camera.centerFit?.estimatedAnchorAltitude;
    const camera = altitude == null ? undefined : altitude - this._baseAlt + this._nudgeZ;
    const comparisonInput = tilt === undefined ? undefined : {
      latitude: this._cameraLat + this._nudgeY / 111320, bearing, pitch: tilt,
      low: focus.lowHeight, camera: Number.isFinite(camera) ? camera : undefined, grounded: height
    };
    const originLon = this._cameraLon + this._nudgeX / (111320*Math.cos(this._cameraLat*Math.PI/180));
    const transform = (pivot: number) => tilt === undefined ? undefined : pitchTransform(
      originLon, this._cameraLat + this._nudgeY / 111320, pivot, bearing, tilt);
    const rotate = transform(focus.lowHeight);
    const evidence = inspection?.diagnostics?.camera;
    const fit = evidence?.centerFit;
    const trusted = evidence?.identity.relation === 'capture' && evidence.identity.sourceIsAnchor &&
      fit?.status === 'estimated' && fit.confidence === 'strong' && fit.passesPreviewLimits;
    const candidate = comparisonInput && {
      input: comparisonInput,
      cameraRotate: trusted && comparisonInput.camera !== undefined ? transform(comparisonInput.camera) : undefined
    };
    const shift = showOriginal || !height ? 0 : pitch ? 'groundAfterPitch' : -focus.lowHeight;
    if (direct && resident && node) {
      try {
        const stride=Math.ceil(indices.length/2048);
        const samples=[];
        const dx=resident.east/(111320*Math.cos(resident.lat*Math.PI/180)), dy=resident.north/111320;
        for (let i=0;i<indices.length;i+=stride) {
          const p=this._filteredPointCloudPoints[indices[i]];
          samples.push({longitude:p.lon+dx,latitude:p.lat+dy,z:p.alt-resident.base+resident.up});
        }
        const plan=owner.planAlignment(samples,gpu?.offset ?? 0.5,shift,rotate,candidate);
        if (!node.setAlignment(resident,plan.transform)) throw Error('Projection failed');
        this.sourceHeightPreview={focus:focus.clusterKey,gpu:true};
        this.setState({pointCloudSceneFocus:{...focus,preview:true,pitchPreview:pitch,
          heightPreview:height,showingOriginal:false,comparison:plan.comparison}});
      } catch (error) {
        console.warn('Scene alignment unavailable',error);
        this.showToast(this._owned("Failed")+" · "+this._t("uiRetry"),4000);
      }
      return;
    }
    const ticket = this.sourceHeightPreview = { focus: focus.clusterKey };
    void owner.previewHeight(ids, shift, rotate, candidate).then(applied => {
      if (this.sourceHeightPreview !== ticket) return;
      if (!applied || owner !== this._pointCloudMapLayer || result !== this._pointCloudAcquisition.result ||
          this.state.pointCloudSceneFocus?.clusterKey !== ticket.focus || this.state.pointCloudPrevious) {
        this.restoreSourceHeight();
        if (focus.preview && this.state.pointCloudSceneFocus === focus && !this._startupDisposed)
          this.setState({pointCloudSceneFocus: {...focus, showingOriginal:false, comparison:undefined, preview:false, heightPreview:false, pitchPreview:false}});
        if (!applied && !this._startupDisposed) this.showToast(this._owned("Failed") + " · " + this._t("uiRetry"), 4000);
        return;
      }
      this.setState({ pointCloudSceneFocus: { ...focus, preview: true, pitchPreview: pitch, heightPreview: height,
        showingOriginal: showOriginal, comparison: showOriginal ? focus.comparison : owner.previewComparison(comparisonInput) } });
    });
  };

  private focusRetry?: ReturnType<typeof setTimeout>;
  private focusRevision = 0;
  private focusNotice?: ReturnType<typeof setTimeout>;
  private focusWait?: ReturnType<typeof setTimeout>;

  private cancelFocusWait() {
    ++this.focusRevision;
    if (this.focusRetry !== undefined) clearTimeout(this.focusRetry);
    this.focusRetry = undefined;
    if (this.focusNotice !== undefined) clearTimeout(this.focusNotice);
    this.focusNotice = undefined;
    this._toastNotifications.dismiss('photo-focus');
    if (this.focusWait !== undefined) clearTimeout(this.focusWait);
    this.focusWait = undefined;
  }

  private trackPhotoFocus() {
    const owner = this._pointCloudMapLayer;
    const view = this.state.jimuMapView?.view;
    const revision = this.focusRevision;
    if (!owner?.layer || !view) return;
    this.focusNotice = setTimeout(() => {
      if (revision !== this.focusRevision || this._startupDisposed) return;
      this._toastNotifications.show(this._owned('Focus') + ' · ' + this._t('appWorkspaceUpdatingResults'), 4000, 'photo-focus');
    }, 350);
    const done = () => {
      if (revision !== this.focusRevision || this._startupDisposed) return;
      if (this.focusNotice !== undefined) clearTimeout(this.focusNotice);
      this.focusNotice = undefined;
      this._toastNotifications.dismiss('photo-focus');
      this.setState(prev => prev.pointCloudSceneFocus?.mode === "photo" && revision === this.focusRevision
        ? {pointCloudSceneFocus: {...prev.pointCloudSceneFocus, pending:false}} : null);
    };
    void view.whenLayerView(owner.layer).then(layerView => {
      let attempts = 0;
      const check = () => {
        if (revision !== this.focusRevision || this._startupDisposed) return;
        if (view.destroyed || owner.layer !== layerView.layer || !layerView.updating || ++attempts >= 100) return done();
        this.focusWait = setTimeout(check, 150);
      };
      if (revision === this.focusRevision && !this._startupDisposed) this.focusWait = setTimeout(check, 150);
    }).catch(done);
  }

  private clearPointCloudSceneFocus = () => {
    this.stopPhotoPreview?.();
    this.restoreSourceHeight();
    this.cancelFocusWait();
    if (!this._pointCloudFocusExpression && !this.gpuSession?.indexedFocus && this.state.pointCloudSceneFocus?.mode!=="photo") return;
    if (this.gpuSession?.indexedFocus) {
      this.gpuSession.node?.setPhotoIndices();
      if (this.gpuSession.indexedFocus==='selection' && this.state.isLassoMode)
        this.gpuSession.node?.setSelection(this.state.lassoSelectedObjectIds);
      this.gpuSession.previewHidden=false;
      this.gpuSession.hiddenRows=undefined;
      this.gpuSession.hideHistory=undefined;
      this.gpuSession.indexedFocus=undefined;
    }
    if (this._pointCloudViewerRenderer?.setPhotoFocus(undefined)) this.redrawPhoto();
    if (this.gpuSession?.sourceNumber) {
      this.gpuSession.sourceNumber=undefined;
      this.gpuSession.node?.setSource();
    }
    this._pointCloudFocusExpression = undefined;
    this.setState({ pointCloudSceneFocus: undefined });
    this.updatePointCloudDisplay();
  };

  private focusPointCloudScene = (mode: "photo" | "selection", attempt = 0): void => {
    if(this.state.cloudDisplay?.liveFocus)this.changeCloudDisplay({liveFocus:false});
    const gpu=this.state.cloudGpu && this.gpuSession?.resident ? this.gpuSession : undefined;
    if (this.state.cloudGpu && !gpu) return this.changeCloudGpu(false,()=>this.focusPointCloudScene(mode));
    const owner = this._pointCloudMapLayer;
    const view = this.state.jimuMapView?.view;
    if (!attempt) {
      this.cancelFocusWait();
      this.stopPhotoPreview?.();
    }
    const renderer = this._pointCloudViewerRenderer;
    const projection = mode === "photo" ? renderer?.getProjection() : undefined;
    const valid = !!view && !view.destroyed && !this.state.pointCloudPrevious;
    const drawing = this.state.pointCloudLoading || (gpu
      ? !gpu.node || gpu.preparationMs===undefined || gpu.view!==view || gpu.resident?.result!==this._pointCloudAcquisition.result
      : !owner?.layer || owner.view !== view || owner.updating);
    if (mode === "photo" && valid && attempt < 16 && (drawing || !renderer?.ready || !projection)) {
      const revision = this.focusRevision, image = this.state.imageId;
      const result = this._pointCloudAcquisition?.result;
      if (!attempt) this._toastNotifications.show(this._t('cloudPreparing'), 2400, 'photo-focus');
      if (!projection && (attempt === 0 || attempt === 5)) this.redrawPhoto();
      this.focusRetry = setTimeout(() => {
        if (revision !== this.focusRevision || this._startupDisposed) return;
        if (image !== this.state.imageId || view !== this.state.jimuMapView?.view ||
            result !== this._pointCloudAcquisition?.result || this.state.pointCloudPrevious) {
          this.cancelFocusWait();
          return;
        }
        this.focusPointCloudScene(mode, attempt + 1);
      }, 125);
      return;
    }
    if (attempt) this._toastNotifications.dismiss('photo-focus');
    if (!owner || !valid || drawing) {
      this.showToast(this._owned("Wait for the current point cloud to finish drawing."), 3500);
      return;
    }
    let ids = this.state.lassoSelectedObjectIds;
    if (gpu && mode==='selection') {
      if (!ids.length) {
        this.showToast(this._owned("No reconstructed points selected."),3500);
        return;
      }
      if (!gpu.node?.setSelectionFocus(ids)) {
        this.showToast(this._owned("Wait for the current point cloud to finish drawing."),3500);
        return;
      }
      if (this.sourceHeightPreview?.gpu) this.restoreSourceHeight();
      gpu.sourceNumber=undefined;
      gpu.node.setSource();
      gpu.previewHidden=false;
      gpu.hiddenRows=undefined;
      gpu.hideHistory=undefined;
      gpu.indexedFocus='selection';
      this._pointCloudFocusExpression=undefined;
      if (renderer?.setPhotoFocus(undefined)) this.redrawPhoto();
      this.setState({pointCloudSceneFocus:{mode,count:ids.length,pending:false}});
      return;
    }
    if (mode === "photo") {
      if (!renderer?.ready || !projection) {
        this.showToast(this._owned("The photo view is not ready. Try again in a moment."), 3500);
        return;
      }
      // A full-frame polygon uses normalized coordinates, even before canvas layout.
      const width = 1, height = 1;
      const indices = selectLassoIndices(this._filteredPointCloudPoints, [[0, 0], [width, 0], [width, height], [0, height]],
        {...projection, focus: undefined}, width, height, geodeticToEnu)
        .filter(i => (gpu || owner.confirmedIndex(i)) && (!this._groundMode ||
          this._filteredPointCloudPoints[i].alt - this._baseAlt + this._nudgeZ < POINT_CLOUD_CONFIG.GROUND_MODE_HEIGHT_M));
      if (gpu) {
        if (!indices.length) {
          this.showToast(this._owned("No reconstructed points in this photo view."),3500);
          return;
        }
        if (!gpu.node?.setPhotoIndices(indices)) {
          this.showToast(this._owned("Wait for the current point cloud to finish drawing."),3500);
          return;
        }
        if (this.sourceHeightPreview?.gpu) this.restoreSourceHeight();
        gpu.sourceNumber=undefined;
        gpu.node.setSource();
        gpu.previewHidden=false;
        gpu.hiddenRows=undefined;
        gpu.hideHistory=undefined;
        gpu.indexedFocus='photo';
        this._pointCloudFocusExpression=undefined;
        if (renderer.setPhotoFocus(new Set(indices.map(i=>this._filteredPointCloudPoints[i])))) this.redrawPhoto();
        this.setState({pointCloudSceneFocus:{mode:"photo",count:indices.length,pending:false}});
        return;
      }
      ids = this.pointCloudObjectIds(indices);
      if (ids.length && renderer.setPhotoFocus(new Set(indices.map(i => this._filteredPointCloudPoints[i])))) this.redrawPhoto();
    }
    this.applyPointCloudSceneFocus(ids, mode);
  };

  private applyPointCloudSceneFocus(ids: number[], mode: "photo" | "selection" | "cluster", clusterKey?: string, lowHeight?: number) {
    const expression = pointCloudFocusExpression(ids);
    if (!expression) {
      this.showToast(this._owned(mode === "photo" ? "No reconstructed points in this photo view." : mode === "cluster" ? "No points from this reconstruction in the current corridor." : "No reconstructed points selected."), 3500);
      return;
    }
    this.stopPhotoPreview?.();
    this.restoreSourceHeight();
    this.cancelFocusWait();
    if (mode !== "photo" && this._pointCloudViewerRenderer?.setPhotoFocus(undefined)) this.redrawPhoto();
    this._pointCloudFocusExpression = expression;
    this.setState({ pointCloudSceneFocus: { mode, count: ids.length, pending: mode === "photo", ...(clusterKey ? { clusterKey, lowHeight } : {}) } });
    this.updatePointCloudDisplay();
    if (mode === "photo") this.trackPhotoFocus();
  }

  private readonly pointCloudGroups = new WeakMap<__esri.Map, __esri.GroupLayer>();

  private attachPointCloudLayer(map: __esri.Map, layer: __esri.Layer): void {
    let group = this.pointCloudGroups.get(map);
    if (!group || group.destroyed) {
      group = new this.ArcGISModules.GroupLayer({
        id: `mapillary-point-cloud-${this.props.id}`,
        title: this._owned("Mapillary Point Cloud"),
        visibilityMode: "independent",
      });
      this.pointCloudGroups.set(map, group);
    }
    if (!map.layers.includes(group)) map.add(group);
    if (!group.layers.includes(layer)) group.add(layer);
  }

  private detachPointCloudLayer(map: __esri.Map, layer: __esri.Layer): void {
    const group = this.pointCloudGroups.get(map);
    if (!group || group.destroyed || !group.layers.includes(layer)) {
      map.remove(layer);
      return;
    }
    group.remove(layer);
    if (!group.layers.length) {
      this.pointCloudGroups.delete(map);
      map.remove(group);
      group.destroy();
    }
  }

  private pointCloudPopupContent(event: { graphic?: __esri.Graphic }): HTMLElement {
    const content = document.createElement("div");
    const graphic = event.graphic;
    const attributes = graphic?.attributes ?? {};
    const point = graphic?.geometry as __esri.Point | undefined;
    const addRow = (label: string, value: string) => {
      const row = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = label + ": ";
      row.append(title, value);
      content.append(row);
    };
    if (this.state?.pointCloudColorMode==='local') {
      const h=attributes.localHeight ?? attributes.localheight;
      addRow(this._owned("Height above local ground"), typeof h==='number' && Number.isFinite(h)
        ? this._presentation.number(h,{style:"unit",unit:"meter",maximumFractionDigits:2}) : this._owned("Unknown"));
    }
    const source = attributes.cloudSource ?? attributes.cloudsource;
    if (Number.isInteger(source) && source > 0) {
      const role = this.cloudSourceLabel(attributes.cloudRole ?? attributes.cloudrole);
      addRow(this._t('appSource'), role ? `#${source} · ${role}` : `#${source}`);
    }
    for (const [label, rawValue, note] of [
      [this._owned("Horizontal Distance"), attributes.distanceFromCamera ?? attributes.distancefromcamera, "(From camera GPS origin)"],
      [this._t("cloudEstimatedRelative"), attributes.relativeHeight ?? attributes.relativeheight, undefined],
      [this._owned("Absolute Altitude"), attributes.absoluteAltitude ?? attributes.absolutealtitude, undefined],
    ] as const) {
      const value = typeof rawValue === "string" && rawValue.trim() ? Number(rawValue) : rawValue;
      if (typeof value !== "number" || !Number.isFinite(value)) continue;
      addRow(label, this._presentation.number(value, { style: "unit", unit: "meter", maximumFractionDigits: 2 }));
      if (note) {
        const detail = document.createElement("small");
        detail.style.display = "block";
        detail.textContent = this._owned(note);
        content.append(detail);
      }
    }
    const latitude = point?.latitude;
    const longitude = point?.longitude;
    if (typeof latitude === "number" && Number.isFinite(latitude) &&
        typeof longitude === "number" && Number.isFinite(longitude)) {
      const options = { maximumFractionDigits: 6, useGrouping: false };
      addRow(this._owned("Latitude"), this._presentation.number(latitude, options));
      addRow(this._owned("Longitude"), this._presentation.number(longitude, options));

      const button = document.createElement("button");
      button.type = "button";
      button.className = "esri-button esri-button--secondary";
      button.style.marginBlockStart = "8px";
      button.textContent = this._owned("Copy coordinates");
      button.addEventListener("click", () => void this.copyImageCoordinates(latitude, longitude));
      content.append(button);
    }
    return content;
  }

  /** Bind scene SDK operations and current UI callbacks once for this widget.
   * Plain feature properties cross the SDK boundary only in applyEdits. Geometry and
   * display policy come from feature helpers; this adapter keeps UI/SDK callback order.
   */
  private ensurePointCloudMapLayerOwner() {
    return this._pointCloudMapLayer ??= new PointCloudMapLayer<__esri.FeatureLayer, __esri.MapView | __esri.SceneView, PointCloudResult>({
      createLayer: properties => {
        if (this.state.cloudDisplay && Array.isArray(properties.fields)) {
          properties.fields.push({name:'localHeight',type:'double',alias:this._owned('Height above local ground (m)')},
            {name:'cloudRole',type:'string',alias:'Source'},
            {name:'cloudSource',type:'integer',alias:'Source number'});
          const height = properties.fields.find(field => field.name === 'relativeHeight');
          if (height) height.alias = this._t('cloudEstimatedRelative') + ' (m)';
        }
        const layer = new this.ArcGISModules.FeatureLayer(this.ArcGISModules?.GroupLayer
          ? { ...properties, title: this._owned("Cloud points") } : properties) as __esri.FeatureLayer;
        if (layer.popupTemplate) {
          layer.popupTemplate.outFields = ["localHeight","distanceFromCamera", "relativeHeight", "absoluteAltitude", "cloudSource", "cloudRole"];
          layer.popupTemplate.returnGeometry = true;
          layer.popupTemplate.content = event => this.pointCloudPopupContent(event);
        }
        return layer;
      },
      createHoverMarker: (view, cloud) => {
        const map = view.map;
        const ring = (color: number[], size: string) => ({
          type: "icon", resource: { primitive: "circle" }, size: "11px",
          material: { color: [0, 0, 0, 0] }, outline: { color, size }
        });
        const graphic = new this.ArcGISModules.Graphic({
          visible: false,
          symbol: { type: "point-3d", symbolLayers: [
            ring([32, 24, 10, 0.95], "3px"), ring([255, 190, 70, 1], "1.6px")
          ] }
        });
        const overlay = new this.ArcGISModules.GraphicsLayer({
          listMode: "hide", legendEnabled: false, popupEnabled: false,
          elevationInfo: { mode: cloud.elevationInfo.mode, offset: cloud.elevationInfo.offset }, graphics: [graphic]
        });
        map.add(overlay);
        const visibility = cloud.watch?.("visible", (visible: boolean) => {
          if (!visible) this._pointCloudMapLayer?.clearHover();
        });
        return {
          show: geometry => { if (overlay.elevationInfo.offset !== cloud.elevationInfo.offset) overlay.elevationInfo.offset = cloud.elevationInfo.offset; graphic.geometry = geometry; graphic.visible = true; },
          hide: () => { graphic.visible = false; },
          destroy: () => {
            visibility?.remove();
            if (!overlay.destroyed) { map.remove(overlay); overlay.destroy(); }
          }
        };
      },
      attachLayer: (map, layer) => this.ArcGISModules?.GroupLayer ? this.attachPointCloudLayer(map, layer) : map.add(layer),
      detachLayer: (map, layer) => this.ArcGISModules?.GroupLayer ? this.detachPointCloudLayer(map, layer) : map.remove(layer),
      applyEdits: (layer, edits) => layer.applyEdits(edits as __esri.FeatureLayerApplyEditsEdits),
      readView: () => this.state.jimuMapView?.view,
      diff: diffPointCloudFeatures,
      onClear: () => this.stopGpu?.(),
      onSummary: (result, count) => { const imageId = result.imageId; this._localizedCloudSummary = () => this._pointCloudAcquisition.result?.imageId === imageId ? summarizePointCloud(this._pointCloudAcquisition.result, count, this._presentation) : ""; this.setState({ pointCloudSummary: this._localizedCloudSummary() }); },
      onLayerReady: () => {
        this.syncLassoPopup?.();
        this.applyCloudAppearance?.(false, false);
        this.updatePointCloudDisplay();
      },
      onSettled: () => {
        this.forceUpdate?.();
        if (this.cloudTiming) this.cloudTiming.queueMs = Math.round(performance.now()-this.cloudTiming.prepared);
        if (this.state.isLassoMode && this.state.lassoPolygon?.length >= 3) this.calculateLassoSelection();
        else if (this.state.lassoSelectedObjectIds?.length) this.highlightLassoInArcGIS();
      },
      onToast: count => this.showToast(<OwnedMessage source={"3D scene updated ({value0} points)"} values={{ value0: String(this._presentation.number(count)) }} />, 2500),
      onError: error => this.setState({ pointCloudIncomplete: true, pointCloudSummary: (error as Error).message }),
      yieldEdits: () => new Promise<void>(resolve => setTimeout(resolve, 0)),
    });
  }

  /** Forward pure geometry preparation and renderer policy; the map owner applies SDK edits. */
  private renderPointCloudMapLayer = (silent: boolean = false, forceLayer = false) => {
    const view = this.state.jimuMapView?.view;
    if (view?.type !== "3d" || !view.map || view.destroyed || !this._pointCloudAcquisition.result) return;
    const owner = this.ensurePointCloudMapLayerOwner();
    // A forced layer rebuild for scene alignment must retain the source filter.
    if (!(forceLayer && this.state.pointCloudSceneFocus?.mode==='cluster' &&
        this._pointCloudFocusExpression?.startsWith('cloudSource = '))) this.clearPointCloudSceneFocus?.();
    // Resolve once per build. A fallback must never relaunch the failed renderer.
    const useGpu = !forceLayer && (this.state.cloudAuto || this.state.cloudGpu) &&
      !this.gpuFailedResult?.has(this._pointCloudAcquisition.result) && this.gpuSupported(true);
    if (this.state.cloudInspection) this.dismissCloudPoint();
    const layerRequest = useGpu ? undefined : owner.beginUpdate();
    const result: PointCloudResult = this._pointCloudAcquisition.result;
    const cropLength = this.state.pointCloudLength <= 0 ? 0 : this.state.pointCloudLength;
    const started = performance.now();
    if (useGpu && this.state.cloudArea && result.points?.length) {
      owner.clear();
      this.cloudTiming = {points:result.points.length, geometryMs:0, prepared:started, bypassed:true};
      if (!this.state.cloudGpu) this.setState({cloudGpu:true});
      // Projection and staging are included in gpuPreparationMs.
      this.startGpu(view, [], 0.5);
      void this.drawConcentricRings(cropLength);
      return;
    }
    const { features, colors } = preparePointCloudMapGeometry(result, {
      includeRole: !!this.state.cloudDisplay,
      cameraLon: this._cameraLon, cameraLat: this._cameraLat,
      basis: pointCloudCorridorBasis(this.getStreetBearing()), area: this.state.cloudArea, length: cropLength, halfWidth: this.state.pointCloudWidth,
      baseAltitude: this._baseAlt, nudgeX: this._nudgeX, nudgeY: this._nudgeY, nudgeZ: this._nudgeZ,
    });

    const prepared = performance.now();
    this.cloudTiming = {points:features.length, geometryMs:Math.round(prepared-started), prepared};
    this.cloudPalette = colors;
    if (useGpu && features.length) {
      owner.clear();
      this.cloudTiming.bypassed=true;
      if (!this.state.cloudGpu) this.setState({cloudGpu:true});
      this.startGpu(view,features,0.5);
      owner.summarize(result,features.length);
      this.drawConcentricRings(this.state.pointCloudLength <= 0 ? this.state.pointCloudActualLength : this.state.pointCloudLength);
      return;
    }
    if (this.state.cloudGpu) {
      this.stopGpu();
      this.setState({cloudGpu:false});
    }
    const renderRequest = layerRequest ?? owner.beginUpdate();
    if (this.state.pointCloudColorMode==='local') {
      const height=localGroundModel(result,this._baseAlt);
      for (const feature of features) Object.assign(feature.attributes,{
        localHeight:height(result.points[feature.attributes.originalIndex]) ?? null
      });
    }
    const activeRenderer = this.state.cloudDisplay
      ? styledCloudRenderer(this.state.pointCloudColorMode,colors,this.state.cloudDisplay.size)
      : pointCloudMapRenderer(this.state.pointCloudColorMode,colors);

    owner.update({
      request: renderRequest, view, result, features, renderer: activeRenderer, silent,
      definitionExpression: this._groundMode ? `relativeHeight < ${POINT_CLOUD_CONFIG.GROUND_MODE_HEIGHT_M}` : "1=1"
    });

    // 4. Draw the Concentric Distance Rings
    this.drawConcentricRings(this.state.pointCloudLength <= 0 ? this.state.pointCloudActualLength : this.state.pointCloudLength);
  };

  /**
   * 1. KEY DOWN: Accumulates the distance and updates the UI toast,
   * but DOES NOT render the heavy map layer yet.
   */
  private handleNudgeKeyDown = (event: KeyboardEvent) => this.pointCloudKeyboard().keyDown(event);
  private handleNudgeKeyUp = (event: KeyboardEvent) => this.pointCloudKeyboard().keyUp(event);

  private _pointCloudKeyboard?: PointCloudKeyboard;

  private pointCloudKeyboard(): PointCloudKeyboard {
    return this._pointCloudKeyboard ??= new PointCloudKeyboard({
      ready: () => !this.state.cloudShortcutsDisabled && this.state.pointCloudVisible && !!this._pointCloudAcquisition.result,
      calibration: this._pointCloudCalibration,
      toggleGround: () => this.toggleKeyboardGroundMode(),
      toggleColor: reverse => this.toggleKeyboardCloudColor(reverse),
      showOffset: () => this.showKeyboardCalibrationOffset(),
    });
  }

  private toggleKeyboardGroundMode(clearLegacy=false) {
    const display=this.state.cloudDisplay;
    if(display?.enhancedMode && !clearLegacy){
      if(!display.nearGround && display.target!=='photo' && !this.state.cloudGpu){
        this.showToast(this._owned('Choose Photo or enable GPU under Performance for Near-ground view.'),2600);
        return;
      }
      if(!display.nearGround && !this.semanticController?.cached(this._filteredPointCloudPoints) &&
         !(this._pointCloudAcquisition.result && this.semanticController?.cached(this._pointCloudAcquisition.result.points))){
        this.showToast(this._owned('Local ground heights are not ready. Try again after classification.'),2600);
        return;
      }
      const nearGround=!display.nearGround;
      this.changeCloudDisplay({nearGround},undefined,()=>{
        this.showToast(this._owned(nearGround?'Near-ground · Below 1.5 m above local ground':'Near-ground off'),1600);
      });
      return;
    }
    this._groundMode = clearLegacy ? false : !this._groundMode;
    if (this.gpuSession) {
      this.gpuSession.node?.setGroundLimit(this._groundMode ? POINT_CLOUD_CONFIG.GROUND_MODE_HEIGHT_M : undefined);
      if (this.state.cloudInspection) this.dismissCloudPoint();
      this._pointCloudViewerRenderer?.setHighlight(-1);
    }
    this.setState({ pointCloudGroundMode: this._groundMode });
    if (this._pointCloudMapLayer?.layer) {
      // Instantly hide any point taller than 1.5 meters
      this.updatePointCloudDisplay();
    }

    if (this._pointCloudViewerRenderer) {
      this._pointCloudViewerRenderer.updateColors();

      if(this.mapillaryViewer?.triggerRerender)this.mapillaryViewer.triggerRerender();
      else if (this.mapillaryViewer) {
        this.mapillaryViewer
          .getCenter()
          .then((c: number[]) => {
            this.mapillaryViewer.setCenter([c[0] + 0.000001, c[1]]);
          })
          .catch(() => { });
      }
    }

    if(clearLegacy)return;
    this.showToast(
      <span style={navigationFeedbackStyle()}>
        <Icons.GroundGrid size={14} />
        <b> {this._t('appGroundMode')} </b> {this._groundMode ? <OwnedMessage source={"ON (Buildings > {value0}m Hidden)"} values={{ value0: String(POINT_CLOUD_CONFIG.GROUND_MODE_HEIGHT_M) }} /> : this._t('appOffFullCloud')}
      </span>,
      3000,
    );
  }

  private cloudPalette: string[] = [];
  private compareTimer?: ReturnType<typeof setTimeout>;
  private frameRequest = 0;

  private photoColor = (): ((p: PointCloudPoint) => number[]) | undefined => {
    const mode = this.state.pointCloudColorMode;
    if (mode === 'mono') {
      const ivory = [255,244,206];
      return () => ivory;
    }
    const result = this._pointCloudAcquisition.result;
    if (mode==='local' && result) {
      const height=localGroundModel(result,this._baseAlt);
      return point=>localGroundColor(height(point));
    }
    if (mode === 'source') {
      const rgb = (hex: string) => [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
      const fallback = rgb(cloudRoles.nearby);
      const colors = result?.reconstructions?.map(entry=>rgb(cloudRoles[entry.relation]));
      return point => colors?.[point.sourceCluster ?? -1] ?? fallback;
    }
    if (mode === 'distance' && result) {
      const {lat,lon} = result.computedImageLocation;
      return point => distanceColor(distanceMeters(lat,lon,point.rawLat,point.rawLon));
    }
    return undefined;
  };

  private applyCloudAppearance = (restyle: boolean, recolor: boolean, modeOnly = false) => {
    const display = this.state.cloudDisplay;
    const gpu = this.gpuSession?.node;
    const dim = this.state.dimLasso && this.state.isLassoMode && this.state.lassoSelectedObjectIds.length &&
      this.state.pointCloudSceneFocus?.mode !== 'selection';
    gpu?.setAppearance(this.state.pointCloudColorMode, dim ? display.opacity * 0.25 : display.opacity);
    gpu?.setHeightRange?.(display.heightRange);
    gpu?.setSize(display.size);
    const layer = this._pointCloudMapLayer?.layer;
    if (layer && !layer.destroyed) {
      layer.visible = this.gpuSession?.preparationMs===undefined && !display.comparing && display.target !== 'photo';
      if (!layer.visible) this._pointCloudMapLayer?.clearHover();
      layer.opacity = display.opacity / 100;
      if (restyle && this.gpuSession?.preparationMs === undefined) {
        const renderer = styledCloudRenderer(this.state.pointCloudColorMode,this.cloudPalette,display.size);
        layer.renderer = renderer as unknown as __esri.Renderer;
      }
    }
    if (this.gpuSession?.preparationMs!==undefined) {
      this.gpuSession.node?.setVisible(!display.comparing && display.target!=='photo');
    }
    if (recolor) this._pointCloudViewerRenderer?.updateColors(modeOnly);
    if (restyle || recolor) this.redrawPhoto();
  };

  private streamSwap=-Infinity;
  private tomography?:Tomography;
  private getTomography(){
    return this.tomography ??= new Tomography(()=>{
      const s=this.state,cloud=this._pointCloudAcquisition.result;
      if(this._startupDisposed || !cloud || !s.cloudDisplay.enhancedMode ||
         !s.pointCloudVisible || (s.cloudDisplay.target!=='photo' && !s.cloudGpu))return;
      const image=s.imageId;
      if(!image)return;
      const frame=this._liveSequenceFrames.current;
      const camera=frame && String(frame.id)===String(image) ? frame : cloud.mapImageLocation ?? cloud.computedImageLocation;
      const map=cloud.mapImageLocation ?? cloud.computedImageLocation;
      return {cloud,image,lon:camera.lon,lat:camera.lat,east:this._nudgeX,north:this._nudgeY,
        shiftLon:cloud.computedImageLocation.lon-map.lon,shiftLat:cloud.computedImageLocation.lat-map.lat,
        route:this._pointCloudSequenceContext?.imageId===image ? this._pointCloudSequenceContext.points : s.sequenceImages,
        bearing:()=>this.getStreetBearing(),
        summary:()=>{
          const rows=this._filteredPointCloudPoints,session=this.gpuSession;
          const direct=this.semanticController?.cached(rows);
          const resident=!direct && session?.resident?.result===cloud ? session.node : undefined;
          return {rows,display:s.cloudDisplay,classes:direct ?? (resident?this.semanticController?.cached(cloud.points):undefined),
            index:resident?.originalIndex};
        }};
    },()=>{
      if(this._startupDisposed)return;
      const target=this.state.cloudDisplay.target;
      if(target!=='photo')this.gpuSession?.node?.refreshEnhancement?.();
      if(target!=='scene')this.mapillaryViewer?.triggerRerender?.();
    });
  }

  private cloudScan?:ScanReveal;
  private legacyScanCloud?:WeakSet<object>;
  private viewshedRadius=80;
  private visibilityTarget='ground';
  private customHeight=2;
  private bridgeTrees=false;
  private showSector=true;
  private showObserverLabel=true;
  private sectorUpdate?:(values?:number[])=>void;
  private photoAngles?:{id:string;heading:number;half:number};
  private writeSector=(values?:number[])=>this.sectorUpdate?.(values);
  private bindSector=(update?:(values?:number[])=>void)=>{
    this.sectorUpdate=update;
    update?.(this.obstacleAnalysis?.sector);
  };
  private updateSector=()=>{
    const a=this.photoAngles,s=this.state;
    if(this.showSector && s.isViewshedMode && !s.pointCloudPrevious && !s.pointCloudLoading && a && a.id===s.imageId){
      const confirmed=this.mapillaryViewer?this._currentImageBearing?.read(this.mapillaryViewer,s.imageId):undefined;
      const heading=sectorHeading(a.heading,this._sharedStartupBearing??confirmed);
      this.obstacleAnalysis?.camera(heading,a.half);
    }
    else this.obstacleAnalysis?.camera();
  };
  private observerPin=React.createRef<HTMLDivElement>();
  private projectObserver=()=>{
    const pin=this.observerPin.current;
    if(!pin)return;
    const point=this._viewshed?.source;
    if(!point){pin.hidden=true;return;}
    const frame=this._pointCloudViewerRenderer?.getProjection();
    const s=this.state;
    if(!frame || !s.isViewshedMode || !s.pointCloudVisible || s.pointCloudPrevious ||
        s.pointCloudLoading || s.cloudDisplay.target==='scene' || s.cloudDisplay.comparing ||
        (frame.photoSource!=null && point.sourceCluster!==frame.photoSource)){
      pin.hidden=true;return;
    }
    const ref=frame.reference;
    const v=geodeticToEnu(point.rawLon,point.rawLat,point.alt,ref.lng,ref.lat,ref.alt);
    const position=observerScreen(frame,v);
    pin.hidden=!position;
    if(position){
      pin.style.left=position[0]+'%';
      pin.style.top=position[1]+'%';
    }
  };
  private obstacleAnalysis?:ObstacleAnalysis;
  private obstacleGround=(lon:number,lat:number)=>{
    const view=this.state.jimuMapView?.view;
    if(view?.type!=='3d')return;
    if(view.map?.ground?.layers?.length===0)return 0;
    try{
      const sr=view.spatialReference,sampler=view.groundView?.elevationSampler;
      const xy=sr.isWebMercator?lonLatToWebMercator(lon,lat):sr.isWGS84?{x:lon,y:lat}:undefined;
      if(!xy || !sampler)return;
      const z=sampler.elevationAt(xy.x,xy.y);
      if(z!=null && Number.isFinite(z) && z!==sampler.noDataValue)return z;
    }catch{/* Terrain tiles may still be loading. */}
  };
  private obstacleOffset(){
    return this.gpuSession?.offset ?? this._pointCloudMapLayer?.layer?.elevationInfo?.offset ?? 0;
  }
  private analysisPoint(p:__esri.Point){
    if(!this.state.cloudDisplay?.enhancedMode && !this.state.isViewshedMode)return p;
    const ground=this.obstacleGround(p.longitude!,p.latitude!);
    if(ground==null)return p;
    const copy=p.clone();
    copy.z=p.z!+ground+this.obstacleOffset();
    return copy;
  }
  private refreshObstacles=()=>{
    if(!this._startupDisposed)this.forceUpdate();
  };
  private syncObstacles(){
    const s=this.state,view=s.jimuMapView?.view,rows=this._pointCloudAcquisition.result?.points;
    if(this._startupDisposed || !(s.cloudDisplay?.enhancedMode && s.isSightMode || s.isViewshedMode) || !s.pointCloudVisible ||
       view?.type!=='3d'||view.destroyed||s.pointCloudLoading||s.pointCloudPrevious||!rows?.length){
      this.obstacleAnalysis?.dispose();return;
    }
    const owner=this.obstacleAnalysis??=new ObstacleAnalysis(async()=>await loadArcGISJSAPIModules([
      'esri/layers/GraphicsLayer','esri/Graphic','esri/geometry/Point','esri/core/reactiveUtils','esri/geometry/Mesh'
    ]) as any,this.refreshObstacles);
    if(s.cloudDisplay.enhancedMode && owner.enabled)this.semanticController??=new SemanticController(
      ()=>this.state.sequenceImages??[],()=>this._baseAlt-this._nudgeZ,()=>this.tomography?.classificationReady(),this.nearUnavailable);
    owner.onSector=this.writeSector;
    const targetHeight=this.visibilityTarget==='ground' ? .12 : this.visibilityTarget==='eye'?1.5:this.customHeight;
    owner.sync({view,rows,radius:this.viewshedRadius,targetHeight,bridgeTrees:this.bridgeTrees,model:s.isSightMode?this._sight?.sdkModel:null,shed:s.isViewshedMode?this._viewshed?.sdkAnalysis:null,
      classifier:s.cloudDisplay.enhancedMode?this.semanticController:undefined,
      floor:this._baseAlt-this._nudgeZ,east:this._nudgeX/(111320*Math.cos(this._cameraLat*Math.PI/180)),
      north:this._nudgeY/111320,offset:s.cloudDisplay.enhancedMode?this.obstacleOffset():0,ground:this.obstacleGround});
    this.updateSector();
  }
  private semanticController?:SemanticController;
  private nearUnavailable=()=>{
    if(this.obstacleAnalysis)queueMicrotask(this.refreshObstacles);
    if(!this.state.cloudDisplay.nearGround)return;
    queueMicrotask(()=>{
      if(this._startupDisposed || !this.state.cloudDisplay.nearGround)return;
      this.changeCloudDisplay({nearGround:false});
      this.showToast(this._owned('Near-ground view turned off. Local heights unavailable.'),2600);
    });
  };

  private objectForms?:ObjectForms;
  private objectFormsRevision=0;
  private getObjectForms(){
    return this.objectForms??=new ObjectForms(()=>{
      const s=this.state,d=s.cloudDisplay;
      return !!(!s.routePickMode && !s.isAnnotationMode && this.props.state!=="CLOSED" && this.props.visible!==false && d.enhancedMode && s.cloudGpu && s.pointCloudVisible && d.target!=='photo' &&
        !d.comparing && !s.pointCloudPrevious && !s.pointCloudLoading && !s.isLassoMode &&
        !s.isSightMode && !s.isMeasureMode && !s.isViewshedMode && !this._startupDisposed);
    },ui=>{
      if(this._startupDisposed)return;
      this.gpuSession?.node?.refreshEnhancement?.();
      this.mapillaryViewer?.triggerRerender?.();
      if(ui){this.objectFormsRevision++;this.projectObject();this.forceUpdate();}
    },()=>this.loadedMapLabels());
  }
  private projectObject=()=>{
    const forms=this.objectForms;
    if(!forms?.selected){forms?.photo(null);return;}
    const frame=this._pointCloudViewerRenderer?.getProjection();
    if(!frame || this.state.cloudDisplay.target!=='both' ||
       (frame.photoSource!=null && forms.rows[forms.boxes[(forms.selected-1)*12+11]]?.sourceCluster!==frame.photoSource)){
      forms.photo(null);return;
    }
    const r=frame.reference,o=frame.offset;
    forms.frame=this.frameObject;
    forms.photo(this.viewerContainer.current?.parentElement??null,([lon,lat,alt])=>{
      const v=geodeticToEnu(lon,lat,alt,r.lng,r.lat,r.alt);
      return clipPoint(frame.viewMatrix,frame.projectionMatrix,[v[0]+(o?.east??0),v[1]+(o?.north??0),v[2]+(o?.shift??0)]);
    },this._pointCloudViewerRenderer?.objectSamples(forms));
  };
  private frameObject=async()=>{
    const viewer=this.mapillaryViewer,forms=this.objectForms;
    if(!viewer || !forms?.selected)return;
    try{
      const image=await viewer.getImage();
      if(viewer!==this.mapillaryViewer || !forms.active || !forms.selected || String(image.id)!==String(this.state.imageId))return;
      const [lon,lat,alt]=forms.geo(-1),r=image.computedLngLat;
      const center=frameCenter(image,geodeticToEnu(lon,lat,alt,r.lng,r.lat,image.computedAltitude));
      if(center){
        if(this.state.cloudDisplay.target==='scene')this.changeCloudDisplay({target:'both'});
        viewer.setCenter(center);return;
      }
    }catch{/* Camera metadata is optional. */}
    this.showToast(this._owned('Cannot frame this object in the current photo. Try another image.'),3000);
  };
  private enhancedCloudPass(){
    this.semanticController ??= new SemanticController(()=>this.state.sequenceImages ?? [],()=>this._baseAlt-this._nudgeZ,()=>this.tomography?.classificationReady(),this.nearUnavailable);
    this.cloudScan ??= new ScanReveal(()=>{
      const result=this._pointCloudAcquisition.result,display=this.state.cloudDisplay;
      if(this._startupDisposed || !result || !display.enhancedMode ||
        display.comparing || !this.state.pointCloudVisible || this.state.pointCloudPrevious)return;
      const widget=this;
      return {key:result,mode:display.scanMode,
        target:display.target==='both' && !this.state.cloudGpu ? 'photo' as const : display.target,loadedInLegacy:this.legacyScanCloud?.has(result),
        blocked:this._userPaused===false || !!(this.state.isMeasureMode || this.state.isLassoMode ||
          this.state.isSightMode || this.state.isViewshedMode || this.state.cloudInspection),
        rows:result.points,east:this._nudgeX,north:this._nudgeY,
        get marker(){
          const id=widget.state.imageId;
          if(!id)return undefined;
          const g=widget.currentGreenGraphic;
          const p=g?.attributes?.image_id===id ? g?.geometry as __esri.Point : undefined;
          if(p && Number.isFinite(p.longitude) && Number.isFinite(p.latitude))return {lon:p.longitude!,lat:p.latitude!};
          return widget.state.sequenceImages?.find(v=>v.id===id) ?? result.mapImageLocation ?? result.computedImageLocation;
        }};

    },()=>{
      if(this._startupDisposed)return;
      const target=this.state.cloudDisplay.target;
      if(target!=='photo')this.gpuSession?.node?.refreshEnhancement?.();
      if(target!=='scene')this.mapillaryViewer?.triggerRerender?.();
    });
    return createEnhancedPass(this.semanticController,this.cloudScan,()=>this.livePose,
      ()=>this.state.pointCloudFollowImages && !this._userPaused ?
        {image:this.state.imageId,time:this.streamSwap}:undefined,this.getTomography(),this.nearUnavailable,this.getObjectForms?.());
  }

  private enableLiveFocus = () => {
    const {cloudDisplay:display}=this.state;
    const result=this._pointCloudAcquisition.result;
    if(this.rendererHealth().liveBlocker)return;
    // Reveal a Photo-only layer before the renderer checks layer.visible.
    this.changeCloudDisplay({
      target:display.target==='photo'?'both':display.target,
      enhancedMode:display.enhancedMode || 1, comparing:false,liveFocus:true
    },undefined,()=>{
      if(this._startupDisposed || !this.state.cloudDisplay.liveFocus)return;
      if(this._pointCloudAcquisition.result!==result || this.rendererHealth().liveBlocker){
        this.changeCloudDisplay({liveFocus:false});
        return;
      }
      if(!this.state.cloudGpu)this.selectCloudRenderer('gpu');
    });
  };

  private changeCloudDisplay = (patch: Partial<State['cloudDisplay']>, color?: State['pointCloudColorMode'], applied?:()=>void) => {
    const previous = this.state;
    if(patch.enhancedMode && this._groundMode)this.toggleKeyboardGroundMode(true);
    if(patch.enhancedMode===0 || (patch.target && patch.target!=='photo' && !previous.cloudGpu))
      patch={...patch,nearGround:false};
    if(patch.nearGround!==undefined && !!previous.cloudDisplay.nearGround!==patch.nearGround){
      if(previous.cloudInspection)this.dismissCloudPoint();
      this._pointCloudViewerRenderer?.setHighlight(-1);
      this.lassoJob?.abort?.();this.lassoJob=undefined;this._lassoDepthSnapshot=undefined;
    }
    if(patch.liveFocus===false || patch.enhancedMode===0 || patch.target==='photo')patch={...patch,liveFocus:false,chaseCamera:false};
    if(patch.chaseCamera && previous.pointCloudFollowImages && previous.pointCloudAutoPaused)
      this.setState({pointCloudAutoPaused:false});
    if(patch.liveFocus!==undefined || patch.chaseCamera!==undefined){
      this.livePose=undefined;this.chase?.stop();
      if(patch.liveFocus && previous.pointCloudSceneFocus)this.clearPointCloudSceneFocus();
    }
    if(patch.scanMode!==undefined){
      saveScanMode(patch.scanMode);
      this.cloudScan?.cancel();
    }
    if(patch.enhancedMode && !previous.cloudDisplay.enhancedMode){
      const result=this._pointCloudAcquisition?.result;
      if(result)(this.legacyScanCloud ??= new WeakSet<object>()).add(result);
    }
    if(patch.enhancedMode===0 || (patch.target && patch.target!=='photo' && !previous.cloudGpu))
      this.tomography?.reset();
    if(patch.enhancedMode===0)this.cloudScan?.reset();
    if (patch.comparing !== undefined) {
      if (this.compareTimer !== undefined) clearTimeout(this.compareTimer);
      this.compareTimer = patch.comparing ? setTimeout(() => {
        if (!this._startupDisposed) this.changeCloudDisplay({comparing:false});
      }, 3000) : undefined;
    }
    this.setState(prev => ({cloudDisplay:{...prev.cloudDisplay,...patch},pointCloudColorMode:color ?? prev.pointCloudColorMode}), () => {
      if(!color && Object.keys(patch).length===1 && (patch.photoDim!==undefined || patch.photoContrast!==undefined)){
        if(this.mapillaryViewer?.triggerRerender)this.mapillaryViewer.triggerRerender();
        else this.mapillaryViewer?.resize?.();
        applied?.();
        return;
      }
      if(patch.nearGround!==undefined && Object.keys(patch).length===1 && !color){
        this.gpuSession?.node?.refreshEnhancement?.();
        this.redrawPhoto();
        applied?.();
        return;
      }
      // Lighting edits only need the current scene buffers and new uniforms.
      if(Object.keys(patch).length===1 && (patch.edlRadius!==undefined || patch.edlStrength!==undefined) && !color){
        this.gpuSession?.node?.refreshEnhancement?.();
        applied?.();
        return;
      }
      const next=this.state.cloudDisplay;
      if(next.scanOnModeChange && next.scanMode!=='off' && patch.enhancedMode &&
         patch.enhancedMode===next.enhancedMode && previous.cloudDisplay.enhancedMode &&
         previous.cloudDisplay.enhancedMode!==next.enhancedMode && !patch.scanMode)
        this.cloudScan?.replay();
      if(patch.scanMode && patch.scanMode!=='off' && this.state.cloudDisplay.scanMode===patch.scanMode &&
         previous.cloudDisplay.scanMode!==patch.scanMode && this.state.cloudDisplay.enhancedMode)
        this.cloudScan?.replay();
      const recolor = previous.pointCloudColorMode !== this.state.pointCloudColorMode;
      if (recolor && this.state.pointCloudColorMode==='local' && !this.gpuSession && this._pointCloudMapLayer?.layer)
        this.renderPointCloudMapLayer(true,true);
      const rangeChanged = previous.cloudDisplay.heightRange !== this.state.cloudDisplay.heightRange;
      if (rangeChanged) {
        if (this.state.cloudInspection) this.dismissCloudPoint();
        this._pointCloudViewerRenderer?.setHighlight(-1);
        this.lassoJob?.abort?.(); this.lassoJob=undefined; this._lassoDepthSnapshot = undefined;
        this.updatePointCloudDisplay();
      }
      this.applyCloudAppearance(recolor || previous.cloudDisplay.size !== this.state.cloudDisplay.size, recolor || rangeChanged, recolor && !rangeChanged);
      if (rangeChanged) {
        if (this.state.isLassoMode && this.state.lassoPolygon?.length >= 3) this.calculateLassoSelection();
        return;
      }
      if (patch.enhancedMode===0)this.semanticController?.dispose();
      if (patch.enhancedMode!==undefined || this.state.cloudDisplay.enhancedMode)
        this.gpuSession?.node?.refreshEnhancement?.();
      if (!recolor && previous.cloudDisplay.size === this.state.cloudDisplay.size) this.redrawPhoto();
      applied?.();
    });
  };

  // Only an area edit can reuse this upload. Replacements, view changes,
  // camera recalibration and changes to the street axes require fresh data.
  private commitGpuArea = () => {
    const session = this.gpuSession, source = session?.resident;
    const s = this.state;
    if (!session || !source || !s.cloudArea || !s.cloudGpu || !this.gpuSupported() ||
        session.view !== s.jimuMapView?.view || source.result !== this._pointCloudAcquisition.result ||
        source.lon !== this._cameraLon || source.lat !== this._cameraLat || source.base !== this._baseAlt ||
        source.east !== this._nudgeX || source.north !== this._nudgeY || source.up !== this._nudgeZ) return false;
    const basis = pointCloudCorridorBasis(this.getStreetBearing());
    if (s.cloudArea.mode === 'street' && (source.basis.sinB !== basis.sinB || source.basis.cosB !== basis.cosB)) return false;
    if (s.cloudInspection) this.dismissCloudPoint();
    if (session.sourceNumber || session.indexedFocus) this.clearPointCloudSceneFocus();
    if (s.isLassoMode && (s.lassoPolygon?.length || this.lassoSelections?.redoCount(this._filteredPointCloudPoints))) this.clearLasso();
    session.cropChanged = true;
    session.node?.mark(-1);
    session.node?.mark(-1,true);
    session.node?.setArea(s.cloudArea,s.pointCloudLength,s.pointCloudWidth);
    return true;
  };

  private gpuSession?: {
    resident?: import('../features/point-cloud/CloudGpuTrial').ResidentCloud;
    cropChanged?: boolean;
    preparation?: AbortController;
    recovering?:boolean;
    preparationWorker?: boolean;
    layerReleased?: boolean;
    offset?: number;
    sourceNumber?: number;
    indexedFocus?: 'photo'|'selection'|'hide';
    previewHidden?:boolean;
    hiddenRows?:Set<number>;
    hideHistory?:{points:readonly unknown[];past:Uint32Array[];future:Uint32Array[]};
    view: __esri.SceneView;
    node?: ReturnType<typeof startTrial>;
    unbindPhoto?: ()=>void;
    preparationMs?: number;
    timeout?: ReturnType<typeof setTimeout>;
    terrain?: {remove():void};
    started: number;
  };

  // Only accept the height clauses produced by PointCloudAdaptiveDisplay.
  private gpuExpressionSupported = (expression?: string | null) => {
    if (!expression || expression==='1=1') return true;
    const [min,max]=this.state.cloudDisplay.heightRange ?? [];
    let expected=this._groundMode ? `relativeHeight < ${POINT_CLOUD_CONFIG.GROUND_MODE_HEIGHT_M}` : '1=1';
    if (min!=null) expected='('+expected+') AND relativeHeight >= '+min;
    if (max!=null) expected='('+expected+') AND relativeHeight <= '+max;
    return expression===expected;
  };

  private gpuFailure?:string;
  private gpuRetryTimer?:ReturnType<typeof setTimeout>;
  private gpuRetried=new WeakSet<PointCloudResult>();

  private rendererHealth = () => {
    const s=this.state, view=s.jimuMapView?.view, session=this.gpuSession;
    const owner=this._pointCloudMapLayer, layer=owner?.layer, result=this._pointCloudAcquisition?.result;
    const failed=!!result && !!this.gpuFailedResult?.has(result);
    const points=this._filteredPointCloudPoints?.length ?? 0;
    const healthy=!!session?.node && session.preparationMs!==undefined && !session.recovering;
    let reason='';
    if (!view || view.type!=='3d' || view.destroyed) reason='Requires a 3D scene';
    else if (view.map?.ground?.layers?.length!==0) reason='Requires flat ground';
    else if (s.pointCloudLoading || s.pointCloudPrevious || !result) reason='Loading cloud';
    else if (!this.gpuSupported()) reason=s.pointCloudSceneFocus || this._pointCloudFocusExpression ?
      'Clear scene isolation' : s.isMeasureMode || s.isSightMode || s.isViewshedMode ?
      'Close the analysis tool' : 'Check crop dimensions and tool settings';
    else if (!s.cloudGpu) {
      if (owner?.updating) reason='Preparing layer';
      else if (!layer || layer.destroyed || owner?.view!==view || !layer.visible || !this.cloudTiming?.points)
        reason='Waiting for a visible layer';
      else if (layer.elevationInfo?.mode!=='relative-to-ground') reason='Unsupported elevation mode';
      else if (!this.gpuExpressionSupported(layer.definitionExpression)) reason='Unsupported layer filter';
    }
    // Photo-only and temporary comparison hide an otherwise usable scene layer.
    let liveBlocker=reason;
    if(reason==='Waiting for a visible layer' && (s.cloudDisplay?.target==='photo' || s.cloudDisplay?.comparing) &&
       layer && !layer.destroyed && owner?.view===view && this.cloudTiming?.points){
      liveBlocker=layer.elevationInfo?.mode!=='relative-to-ground' ? 'Unsupported elevation mode' :
        !this.gpuExpressionSupported(layer.definitionExpression) ? 'Unsupported layer filter' : '';
    }
    if(reason==='Requires flat ground')liveBlocker='Use a flat 3D scene without ground elevation layers.';
    if(reason==='Loading cloud' && s.pointCloudPrevious)liveBlocker='Wait for the current image cloud or pause playback to load it.';
    if(s.cloudGpu && healthy && s.pointCloudFollowImages && result && reason==='Loading cloud')liveBlocker='';
    const status=session?.recovering ? 'Recovering WebGL' : healthy ? 'Ready' :
      s.cloudGpu ? 'Preparing GPU' : this.gpuRetryTimer!==undefined ? 'Retry scheduled' :
      failed || s.cloudAuto ? 'Fallback' : 'Manual';
    return {points,status,liveBlocker,resident:healthy && !!session?.resident,
      reason:failed ? this.gpuFailure : undefined, blocker:reason,
      retry:!s.cloudGpu && !session && !reason && (failed || s.cloudAuto) ? this.retryCloudGpu : undefined};
  };

  private retryCloudGpu = () => {
    if (this._startupDisposed || !this.rendererHealth().retry) return;
    clearTimeout(this.gpuRetryTimer);
    this.gpuRetryTimer=undefined;
    this.gpuFailedResult=undefined;
    this.changeCloudGpu(true);
  };

  private scheduleGpuRetry = (result:PointCloudResult) => {
    const view=this.state.jimuMapView?.view, owner=this._pointCloudMapLayer;
    if (!this.state.cloudAuto || this.gpuRetried.has(result) || !this.gpuFailedResult?.has(result) ||
        this._pointCloudAcquisition.result!==result || !this.rendererHealth().retry) return;
    this.gpuRetried.add(result);
    const timer=this.gpuRetryTimer=setTimeout(()=>{
      if (this.gpuRetryTimer!==timer) return;
      this.gpuRetryTimer=undefined;
      if (this._startupDisposed) return;
      if (this.state.cloudAuto && this.state.pointCloudVisible && !this.state.cloudDisplay.comparing &&
          this.state.cloudDisplay.target!=='photo' && this.gpuFailedResult?.has(result) &&
          this._pointCloudAcquisition.result===result && this.state.jimuMapView?.view===view &&
          this._pointCloudMapLayer===owner) this.retryCloudGpu();
      this.forceUpdate();
    },2000);
    this.forceUpdate();
  };

  private gpuFailedResult?:WeakSet<PointCloudResult>;
  private gpuSupported = (allowReplacement=false) => {
    const s=this.state, view=s.jimuMapView?.view;
    // GPU cutoff keys are exact for the whole-metre UI. Keep the CPU path
    // available for fractional values supplied by older custom integrations.
    if (s.cloudArea && ![s.cloudArea.radius,s.pointCloudLength,s.pointCloudWidth]
        .every(n => Number.isInteger(n) && n>=0 && n<65535)) return false;
    return view?.type==='3d' && !view.destroyed && view.map?.ground?.layers?.length===0 &&
      ((!s.pointCloudSceneFocus && !this._pointCloudFocusExpression) ||
       (!!this.gpuSession?.indexedFocus && s.pointCloudSceneFocus?.mode===this.gpuSession.indexedFocus) ||
       (s.pointCloudSceneFocus?.mode==='cluster' && !!this.gpuSession?.sourceNumber &&
        this._pointCloudFocusExpression==='cloudSource = '+this.gpuSession.sourceNumber)) &&
      !(s.isViewshedMode && (s.isMeasureMode || s.isSightMode)) &&
      !((s.isMeasureMode || s.isSightMode || s.isViewshedMode) && this.sourceHeightPreview?.gpu) &&
      // Coverage swaps can precede teardown of the old node. Allow a fresh
      // resident build and its async preparation. gpuPick still requires a
      // ready node and the exact current result before committing a pin.
      ((s.isViewshedMode && !s.isLassoMode && !!s.cloudArea &&
        !!this._pointCloudAcquisition?.result?.points?.length &&
        (allowReplacement || !this.gpuSession ||
          this.gpuSession.resident?.result===this._pointCloudAcquisition.result)) ||
       ((!s.isMeasureMode && !s.isSightMode && !s.isViewshedMode &&
        (!s.isLassoMode || (!!s.cloudArea && !!this._pointCloudAcquisition?.result?.points?.length &&
          (!this.gpuSession || this.gpuSession.resident?.result===this._pointCloudAcquisition.result)))) ||
        (!!this.gpuSession?.resident && !!this.gpuSession.node &&
        this.gpuSession.resident.result===this._pointCloudAcquisition.result)));
  };

  private markGpuPoint = (index:number) => {
    const node=this.gpuSession?.node;
    if (!node) return;
    node.mark(index);
    const photo=this._pointCloudViewerRenderer;
    if (photo && photo.selectedIndex!==index) {
      photo.setHighlight(index);
      this.redrawPhoto();
    }
  };

  private gpuPick = async (x:number,y:number,radius:number,current:()=>boolean,pin:boolean) => {
    const session=this.gpuSession, node=session?.node, points=this._filteredPointCloudPoints;
    const focus=this.state.pointCloudSceneFocus;
    const sourceNumber=session?.sourceNumber;
    const groundMode=this._groundMode;
    const heightRange=this.state.cloudDisplay.heightRange;
    const measuring=!!this.state.isMeasureMode, endpoints=this.state.measurePoints;
    const sightMode=!!this.state.isSightMode, sight=this._sight;
    const revision=sight?.pickRevision, observer=this.state.sightObserver, targets=this.state.sightTargets;
    const sightReady=sightMode && sight?.ready;
    const viewshedMode=!!this.state.isViewshedMode;
    const viewshed=viewshedMode && pin ? this.ensureViewshedOwner() : null;
    const viewshedRevision=viewshed?.pickRevision, map=session?.view.map;
    const analyses=viewshed ? session?.view.analyses : undefined;
    const valid=()=>current() && measuring===!!this.state.isMeasureMode &&
      (!measuring || endpoints===this.state.measurePoints) && sightMode===!!this.state.isSightMode &&
      (!sightMode || (sight===this._sight && sight?.pickRevision===revision &&
        observer===this.state.sightObserver && targets===this.state.sightTargets)) &&
      viewshedMode===!!this.state.isViewshedMode &&
      (!viewshed || (viewshed.pickRevision===viewshedRevision && session?.view.map===map &&
        session?.view.analyses===analyses)) &&
      (!(measuring || sightMode || viewshedMode) || (!this.sourceHeightPreview?.gpu &&
        !!session?.resident && session.resident.result===this._pointCloudAcquisition.result)) &&
      focus===this.state.pointCloudSceneFocus && session?.sourceNumber===sourceNumber && groundMode===this._groundMode && heightRange===this.state.cloudDisplay.heightRange && !this._startupDisposed && this.gpuSession===session &&
      session?.view===this.state.jimuMapView?.view && this._filteredPointCloudPoints===points &&
      this.state.pointCloudVisible && !this.state.pointCloudLoading && !this.state.pointCloudPrevious &&
      this.state.cloudDisplay.target!=='photo' && !this.state.cloudDisplay.comparing;
    if (!node || !valid()) return false;
    const index=await node.pick(x,y,radius,pin,valid);
    if (!valid()) return false;
    const point=points[index];
    if (!pin) this.markGpuPoint(point ? index : -1);
    else if (measuring || sightMode || viewshedMode) {
      const cloud=session?.resident;
      if (!point || !cloud) return false;
      // The GPU returns a crop-relative photo index. Reject stale mappings
      // before committing an endpoint from the original point array.
      const original=node.originalIndex(index);
      if (original<0 || cloud.result.points[original]!==point) return false;
      const longitude=point.lon+cloud.east/(111320*Math.cos(cloud.lat*Math.PI/180));
      const latitude=point.lat+cloud.north/111320;
      const z=point.alt-cloud.base+cloud.up;
      if (![longitude,latitude,z].every(Number.isFinite)) return false;
      if (measuring) this._pointCloudHits.measurePoint(point,{longitude,latitude,z});
      else if (sightReady && sight?.ready) {
        sight.place(new this.ArcGISModules.Point({longitude,latitude,z,spatialReference:{wkid:4326}}));
      } else if (viewshed) {
        this.pendingImageObserver=false;
        void viewshed.place({longitude,latitude,z},point);
      }
    } else {
      node.mark(point ? index : -1,true);
      if (!point) this.dismissCloudPoint?.();
      if (point) {
        this._pointCloudViewerRenderer?.setPinnedPoint(point);
        this.redrawPhoto();
        this.describeCloudPoint(point);
      }
    }
    return !!point;
  };

  private bindGpuPhotoHover = () => {
    const host=this.viewerContainer?.current;
    if (!host) return;
    let timer:ReturnType<typeof setTimeout>|undefined;
    const leave=()=>{
      clearTimeout(timer);
      this.markGpuPoint(-1);
    };
    const move=(event:PointerEvent)=>{
      clearTimeout(timer);
      if (event.buttons || event.pointerType==='touch' ||
          (event.target as HTMLElement)?.closest?.('button,input,select,textarea,a,[role="button"]')) return leave();
      timer=setTimeout(()=>{
        const display=this.state.cloudDisplay;
        if (!this.state.pointCloudVisible || this.state.pointCloudLoading || this.state.pointCloudPrevious ||
            this.state.isLassoMode || display.target!=='both' || display.comparing || this.gpuSession?.view.stationary===false) return leave();
        const bounds=host.getBoundingClientRect();
        const index=this._pointCloudViewerRenderer?.photoHover(event.clientX-bounds.left,
          event.clientY-bounds.top,bounds.width,bounds.height) ?? -1;
        this.markGpuPoint(index);
      },55);
    };
    host.addEventListener('pointermove',move,true);
    host.addEventListener('pointerleave',leave);
    host.addEventListener('pointerdown',leave,true);
    return ()=>{
      clearTimeout(timer);
      host.removeEventListener('pointermove',move,true);
      host.removeEventListener('pointerleave',leave);
      host.removeEventListener('pointerdown',leave,true);
    };
  };

  private stopGpu = () => {
    this.objectForms?.reset();
    clearTimeout(this.gpuRetryTimer);
    this.gpuRetryTimer=undefined;
    const session=this.gpuSession;
    this.gpuSession=undefined;
    if (!session) return;
    if (session.indexedFocus==='hide' && this._pointCloudViewerRenderer?.setPhotoFocus(undefined) &&
        !this._startupDisposed) this.redrawPhoto();
    clearTimeout(session.timeout);
    session.preparation?.abort();
    session.unbindPhoto?.();
    if (session.node && this._pointCloudViewerRenderer && this._pointCloudViewerRenderer.selectedIndex>=0) {
      this._pointCloudViewerRenderer.setHighlight(-1);
      if (!this._startupDisposed) this.redrawPhoto();
    }
    session.terrain?.remove();
    try { session.node?.destroy(); } catch (error) { console.warn('GPU cleanup',error); }
  };

  // A transient filter can finish before its FeatureLayer edit queue drains.
  // Recheck the live owner after React callbacks and again at edit settlement.
  private resumeCloudGpu = () => {
    const s = this.state, owner = this._pointCloudMapLayer, layer = owner?.layer;
    if (this._startupDisposed || !s.cloudAuto || s.cloudGpu || this.gpuSession ||
        (this._pointCloudAcquisition?.result && this.gpuFailedResult?.has(this._pointCloudAcquisition.result)) ||
        !s.pointCloudVisible || s.pointCloudPrevious || s.pointCloudLoading || !this.gpuSupported() ||
        !owner || owner.updating || owner.view !== s.jimuMapView?.view || !layer?.visible ||
        layer.destroyed || !this.cloudTiming?.points || layer.elevationInfo?.mode !== 'relative-to-ground' ||
        !this.gpuExpressionSupported(layer.definitionExpression)) return;
    this.changeCloudGpu(true);
  };

  private selectCloudRenderer = (mode:'auto'|'layer'|'gpu') => {
    clearTimeout(this.gpuRetryTimer);
    this.gpuRetryTimer=undefined;
    this.gpuFailedResult=undefined;
    const auto=mode==='auto';
    const enable=mode==='gpu' || (auto && this.gpuSupported());
    if (enable===!!this.state.cloudGpu) {
      this.setState({cloudAuto:auto});
      return;
    }
    this.changeCloudGpu(enable,undefined,auto);
  };

  private changeCloudGpu = (enabled:boolean, after?:()=>void, auto=this.state.cloudAuto) => {
    const owner=this._pointCloudMapLayer, layer=owner?.layer, view=this.state.jimuMapView?.view;
    if (enabled) {
      if (!this.gpuSupported() || view?.type!=='3d' || !owner || owner.view!==view || owner.updating ||
          this.state.pointCloudLoading || this.state.pointCloudPrevious || !layer?.visible ||
          layer.elevationInfo?.mode!=='relative-to-ground' || !this.cloudTiming?.points ||
          !this.gpuExpressionSupported(layer.definitionExpression)) {
        this.showToast(this._t('cloudGpuUnavailable'),4000);
        return;
      }
      this.startGpu(view,owner.trialPoints(),layer.elevationInfo.offset ?? 0);
      this.setState({cloudGpu:true,cloudAuto:auto});
      return;
    }
    if (this.gpuSession?.indexedFocus) this.clearPointCloudSceneFocus();
    if (this.sourceHeightPreview?.gpu) this.previewSourceHeight(true);
    const staleLayer = this.gpuSession?.cropChanged || this.state.pointCloudColorMode==='local';
    this.stopGpu();
    this.setState({cloudGpu:false,cloudAuto:auto},()=>{
      if (this._startupDisposed || view!==this.state.jimuMapView?.view || this.state.cloudGpu) return;
      if (owner?.layer && !owner.layer.destroyed && !staleLayer) {
        this.applyCloudAppearance(true,false);
        this.updatePointCloudDisplay?.();
      }
      else if (this.state.pointCloudVisible && this._pointCloudAcquisition.result) this.renderPointCloudMapLayer(true,true);
      if (after) {
        const timing=this.cloudTiming;
        void (owner?.pending ?? Promise.resolve()).then(()=>{
          if (!this._startupDisposed && timing===this.cloudTiming && !this.state.cloudGpu &&
              view===this.state.jimuMapView?.view && owner?.layer && !owner.updating) after();
        });
      }
    });
  };

  private startGpu = (view:__esri.SceneView, points:Iterable<import('../utils/pointCloudUtils').PointCloudFeature>, offset:number) => {
    this.stopGpu();
    let previousLayer=this._pointCloudMapLayer?.layer;
    const session:NonNullable<typeof this.gpuSession>={view,offset,started:performance.now()};
    const result=this._pointCloudAcquisition?.result;
    if (this.state.cloudArea && result?.points.length) {
      session.resident = {
        result, lon:this._cameraLon, lat:this._cameraLat, base:this._baseAlt,
        basis:pointCloudCorridorBasis(this.getStreetBearing()),
        east:this._nudgeX, north:this._nudgeY, up:this._nudgeZ, distance:distanceMeters
      };
    }
    this._pointCloudAdaptiveDisplay?.dispose();
    this.gpuSession=session;
    const current=()=>this.gpuSession===session && !this._startupDisposed;
    let stage='GPU module loading failed';
    const fail=(reason=stage)=>{
      if (!current()) return;
      this.gpuFailure=reason;
      // Suppress retry loops for this acquisition without disabling Auto for future clouds.
      if (result) this.gpuFailedResult=new WeakSet([result]);
      const retry=result && this.state.cloudAuto &&
        this.gpuSupported() && !this.gpuRetried?.has(result)
        ? ()=>this.scheduleGpuRetry?.(result) : undefined;
      this.changeCloudGpu(false,retry,!!this.state.cloudAuto);
      this.showToast(this._t('cloudGpuUnavailable'),4000);
    };
    const launch=async()=>{
      session.terrain=view.map?.ground?.layers?.on('change',()=>{if (!this.gpuSupported()) fail('Terrain changed');});
      const [RenderNode,webgl,SpatialReference]=await loadArcGISJSAPIModules([
        'esri/views/3d/webgl/RenderNode','esri/views/3d/webgl','esri/geometry/SpatialReference']);
      if (!current()) return;
      if (!this.gpuSupported() || view!==this.state.jimuMapView?.view) return fail('Scene changed');
      stage='Point preparation failed';
      const count=session.resident?.result.points.length ?? this.cloudTiming!.points;
      const convert=(src:Float64Array,dest:Float64Array)=>
        webgl.toRenderCoordinates(view,src,0,SpatialReference.WGS84,dest,0,src.length/3);
      let data:ReturnType<typeof trialBuffers>;
      if (session.resident && count>=50000 && typeof AbortController!=='undefined') {
        session.preparation=new AbortController();
        const prepared=await prepareResident(session.resident,offset,convert,session.preparation.signal);
        if (!current()) return;
        if (!prepared) return fail();
        if (session.resident.result!==this._pointCloudAcquisition.result ||
            view!==this.state.jimuMapView?.view || !this.gpuSupported()) return fail('Scene or cloud changed');
        session.preparationWorker=prepared.worker;
        data=prepared.data;
      } else data=trialBuffers(points,count,offset,convert,session.resident);
      const localRows=session.resident?.result.points ?? this._filteredPointCloudPoints;
      let model:ReturnType<typeof localGroundModel>|undefined;
      stage='GPU initialization failed';
      session.node=startTrial(RenderNode,view,data,this.state.cloudDisplay.size,()=>{
        if (!current()) return;
        clearTimeout(session.timeout);
        session.unbindPhoto=this.bindGpuPhotoHover?.();
        session.preparationMs=Math.round(performance.now()-session.started);
        stage='GPU drawing failed';
        this.gpuFailedResult=undefined;
        this.gpuFailure=undefined;
        this.forceUpdate?.();
        if (this.state.isLassoMode) {
          this._lasso?.clearHighlight();
          const rows=this.lassoSelections?.exportIndices(this._filteredPointCloudPoints,this.state.lassoPolygon);
          if (rows) {
            const ids=this.pointCloudObjectIds(rows);
            session.node?.setSelection(ids);
            this.setState({lassoSelectedObjectIds:ids});
          }
        }
        const owner=this._pointCloudMapLayer, layer=previousLayer;
        previousLayer=null;
        if (layer && owner?.layer===layer && !layer.destroyed && view===this.state.jimuMapView?.view) {
          layer.visible=false;
          if (session.resident && session.resident.result===this._pointCloudAcquisition.result) {
            session.layerReleased=owner.releaseForGpu(view,layer);
          }
        }
        if (session.resident && !owner?.layer) this.cloudPalette=[];
        const display=this.state.cloudDisplay;
        session.node?.setVisible(!display.comparing && display.target!=='photo');
      },()=>fail(session.recovering ? 'WebGL recovery failed' : stage),session.resident ? async()=>{
        const cloud=session.resident;
        if (!current() || !cloud || cloud.result!==this._pointCloudAcquisition.result ||
            view!==this.state.jimuMapView?.view || !this.gpuSupported()) return;
        if (count<50000 || typeof AbortController==='undefined') return trialBuffers([],count,offset,convert,cloud);
        session.preparation=new AbortController();
        const fresh=await prepareResident(cloud,offset,convert,session.preparation.signal);
        if (current() && cloud.result===this._pointCloudAcquisition.result &&
            view===this.state.jimuMapView?.view && this.gpuSupported()) return fresh?.data;
      } : undefined,recovering=>{
        if (!current()) return;
        session.recovering=recovering;
        this.forceUpdate?.();
      },index=>{
        if (!result || !localRows?.[index]) return;
        model ??= localGroundModel(result,this._baseAlt);
        return model(localRows[index]);
      },{
        create:()=>this.enhancedCloudPass(),rows:localRows,
        display:()=>this.state.cloudDisplay?.enhancedMode && ENABLE_ENHANCED_POINT_CLOUD ? this.state.cloudDisplay : undefined
      });
      if (session.resident && this.state.cloudArea) {
        const visible=session.node.setArea(this.state.cloudArea,this.state.pointCloudLength,this.state.pointCloudWidth);
        this._pointCloudMapLayer?.summarize(session.resident.result,visible);
      }
      if (session.sourceNumber) session.node.setSource(session.sourceNumber);
      session.node.setGroundLimit?.(this._groundMode ? POINT_CLOUD_CONFIG.GROUND_MODE_HEIGHT_M : undefined);
      session.node.setHeightRange?.(this.state.cloudDisplay.heightRange);
      if (this.state.dimLasso) this.applyCloudAppearance(false,false);
      else session.node.setAppearance?.(this.state.pointCloudColorMode, this.state.cloudDisplay.opacity);
      session.node.setAdaptive?.(!!this.state.pointCloudAdaptive && !this.state.isLassoMode && !this.state.isMeasureMode && !this.state.isSightMode && !this.state.isViewshedMode);
    };
    session.timeout=setTimeout(()=>fail('GPU startup timed out after 30 s'),30000);
    void launch().catch(error=>{if (current()) { console.warn('GPU renderer unavailable',error); fail(); }});
  };

  private cloudTiming?: {points:number; geometryMs:number; prepared:number; queueMs?:number; bypassed?:boolean};

  // Measure navigation independently of renderer lifetime.
  private sampleCloudMotion = (done:(report:string)=>void, hidden=false) => {
    const session=this.gpuSession, trial=session?.node, gpu=!!session;
    const initialDraws=trial?.draws() ?? 0;
    const initialReduced=trial?.reducedDraws?.() ?? 0;
    let minSubmitted=Infinity;
    const owner = this._pointCloudMapLayer, view = this.state.jimuMapView?.view;
    const layer = owner?.layer, timing = this.cloudTiming, state = this.state;
    const invalid = () => this._startupDisposed || document.hidden || !view || view.destroyed ||
      view !== this.state.jimuMapView?.view || owner !== this._pointCloudMapLayer || owner?.layer !== layer ||
      session!==this.gpuSession || (!gpu && (!layer || layer.destroyed)) || owner?.updating || timing !== this.cloudTiming ||
      this.state.pointCloudPrevious || this.state.pointCloudLoading || state.imageId !== this.state.imageId ||
      state.pointCloudAdaptive !== this.state.pointCloudAdaptive || state.cloudDisplay !== this.state.cloudDisplay ||
      state.pointCloudSceneFocus !== this.state.pointCloudSceneFocus || state.pointCloudColorMode !== this.state.pointCloudColorMode ||
      state.pointCloudGroundMode !== this.state.pointCloudGroundMode ||
      state.cloudArea !== this.state.cloudArea || state.pointCloudLength !== this.state.pointCloudLength ||
      state.pointCloudWidth !== this.state.pointCloudWidth;
    if (!owner || !view || view.type !== '3d' || !timing || invalid() ||
        (gpu ? (!trial || session?.view!==view || session.preparationMs===undefined) : owner.view!==view || !layer?.visible)) {
      done(this._owned('Wait for the current point cloud to finish drawing.'));
      return ()=>{};
    }
    let id=0, closed=false, start=0, last=0, stopped=0, recovery=0, sampled=false;
    if (hidden) {
      if (trial) trial.setVisible(false);
      else if (layer) layer.visible=false;
    }
    const sceneLayer = gpu ? undefined : view.allLayerViews?.find(candidate => candidate.layer === layer);
    let expression=layer?.definitionExpression;
    const scene={motionStarts:0,filterChanges:0,hiddenFrames:0,
      suspendedFrames:sceneLayer?0:null,updatingFrames:sceneLayer?0:null,
      layerViewHiddenFrames:sceneLayer?0:null,featureLimitObserved:null as boolean|null};
    const intervals:number[]=[];
    const profile=hidden ? undefined : trial?.beginProfile?.();
    const cancel=()=>{
      profile?.stop();
      closed=true;
      cancelAnimationFrame(id);
      if (hidden && trial && session===this.gpuSession) trial.setVisible(!this.state.cloudDisplay.comparing && this.state.cloudDisplay.target!=='photo');
      if (hidden && !gpu && layer && !layer.destroyed && owner.layer===layer) {
        const display=this.state.cloudDisplay;
        layer.visible=!display.comparing && display.target!=='photo';
      }

      document.removeEventListener('visibilitychange', abort);
    };
    const abort=()=>{
      if (closed) return;
      cancel();
      if (!this._startupDisposed) done(this._t('cloudRepeatBench'));
    };
    const tick=(now:number)=>{
      if (closed) return;
      if (invalid()) return abort();
      if (!start) start=now;
      if (expression !== layer?.definitionExpression) {
        expression=layer?.definitionExpression;
        scene.filterChanges++;
      }
      if (!gpu && !layer?.visible) scene.hiddenFrames++;
      if (sceneLayer) {
        if (sceneLayer.suspended) scene.suspendedFrames!++;
        if (sceneLayer.updating) scene.updatingFrames!++;
        if (sceneLayer.visible === false) scene.layerViewHiddenFrames!++;
        const limit=(sceneLayer as {maximumNumberOfFeaturesExceeded?:boolean}).maximumNumberOfFeaturesExceeded;
        if (typeof limit === 'boolean') scene.featureLimitObserved ||= limit;
      }
      const prefix=trial?.submitted?.() ?? timing.points;
      const submitted=trial?.clipStats?.().submittedPoints ?? prefix;
      const sampling=gpu ? !hidden && prefix<(session?.resident?.result.points.length ?? timing.points) : !!layer?.definitionExpression?.includes('MOD(');
      if (!hidden && trial && trial.draws()>initialDraws) minSubmitted=Math.min(minSubmitted,submitted);
      if (!view.stationary) {
        if (!last) scene.motionStarts++;
        if (last) intervals.push(now-last);
        last=now;
        stopped=0;
        sampled ||= sampling;
      } else {
        if (last) stopped=now;
        last=0;
        if (stopped && !view.updating && !sampling) {
          recovery=Math.max(recovery,now-stopped);
          stopped=0;
        }
      }
      if (now-start<12000) { id=requestAnimationFrame(tick); return; }
      if (intervals.length<10) return abort();
      cancel();
      intervals.sort((a,b)=>a-b);
      const percentile=(p:number)=>Math.round(intervals[Math.ceil(intervals.length*p)-1]*10)/10;
      done(JSON.stringify({points:session?.resident?.result.points.length ?? timing.points,
        areaPoints:this._filteredPointCloudPoints?.length, areaMode:state.cloudArea?.mode,
        resident:!!session?.resident, featureLayerReleased:!!session?.layerReleased,
        featureLayerRetained:!!(gpu && layer && !layer.destroyed), gpuBuffers:trial?.clipStats?.(), geometryMs:timing.geometryMs,editQueueMs:timing.queueMs ?? null,
        target:state.cloudDisplay.target,adaptive:!!state.pointCloudAdaptive,samplingObserved:gpu ? !hidden && (trial?.reducedDraws?.() ?? 0)>initialReduced : sampled,
        gpuMinPoints:Number.isFinite(minSubmitted)?minSubmitted:undefined,
        gpuFinalPoints:gpu && !hidden ? submitted : undefined,
        motionFrames:intervals.length,medianMs:percentile(.5),p95Ms:percentile(.95),
        colorMode:state.pointCloudColorMode, opacity:state.cloudDisplay.opacity,
        renderer:hidden?'hidden':gpu?'gpu':'featureLayer',automatic:!!state.cloudAuto,bulkEditsSkipped:!!timing.bypassed,scene:gpu?null:scene,
        gpuProfile:profile?.report(),
        gpuDraws:trial ? trial.draws()-initialDraws : undefined,gpuPreparationMs:session?.preparationMs,
        gpuPreparationWorker:session?.preparationWorker ?? false,
        longestMotionMs:percentile(1),
        recoveryPending:last?'moving':!stopped?null:sampling?'sampling':
          sceneLayer?.updating?'cloudUpdating':'viewUpdating',
        over50ms:intervals.filter(n=>n>50).length,recoveryMs:last||stopped?null:Math.round(recovery)},null,2));
    };
    document.addEventListener('visibilitychange',abort);
    id=requestAnimationFrame(tick);
    return cancel;
  };

  private frameCloud = async (ids?:readonly number[],previewCurrent?:()=>boolean) => {
    if (ids && (!ids.length || !this.state.cloudGpu || !this.gpuSession?.resident)) return;
    const session=this.gpuSession;
    if (this.state.cloudGpu && session?.resident) {
      const {resident,view,node}=session;
      const ticket=++this.frameRequest;
      const current=()=>ticket===this.frameRequest &&
        (!ids || (this.state.isLassoMode && (previewCurrent ? previewCurrent() : this.state.lassoSelectedObjectIds===ids))) && !this._startupDisposed && this.gpuSession===session &&
        this.state.cloudGpu && !view.destroyed && this.state.jimuMapView?.view===view &&
        this._pointCloudAcquisition.result===resident.result && !this.state.pointCloudPrevious &&
        !this.state.pointCloudLoading && this.state.pointCloudVisible &&
        this.state.cloudDisplay.target!=='photo' && !this.state.cloudDisplay.comparing;
      if (!node || session.preparationMs===undefined || !current()) {
        this.showToast(this._owned("Wait for the current point cloud to finish drawing."),3500);
        return;
      }
      try {
        const [Extent]=await loadArcGISJSAPIModules(['esri/geometry/Extent']);
        if (!current()) return;
        const bounds=node.frameBounds(resident,ids);
        if (!bounds) { this.showToast(this._owned('Unavailable')); return; }
        const extent=new Extent({...bounds,spatialReference:{wkid:4326}});
        await view.goTo(extent.width || extent.height ? extent.expand(1.25) : {target:extent.center,zoom:19});
        if (!ids && this.cloudScan && current() && this.state.cloudDisplay.enhancedMode && (this.state.cloudDisplay.scanMode ?? 'auto')==='auto') this.cloudScan.replay();
      } catch (error) {
        if (current() && (error as Error).name!=='AbortError') this.showToast(this._owned('Unavailable'));
      }
      return;
    }
    if (this.state.cloudGpu) return this.changeCloudGpu(false,()=>void this.frameCloud());
    const owner = this._pointCloudMapLayer, view = this.state.jimuMapView?.view;
    const layer = owner?.layer;
    const result = this._pointCloudAcquisition.result;
    if (!owner || !view || view.type !== '3d' || view.destroyed || owner.view !== view ||
        !layer?.visible || owner.updating || this.state.pointCloudPrevious) {
      this.showToast(this._owned("Wait for the current point cloud to finish drawing."),3500);
      return;
    }
    const ticket = ++this.frameRequest;
    const current = () => !this._startupDisposed && ticket === this.frameRequest && owner.layer === layer &&
      !layer.destroyed && layer.visible && !view.destroyed && this.state.jimuMapView?.view === view &&
      this._pointCloudAcquisition.result === result && !owner.updating && !this.state.pointCloudPrevious;
    try {
      const {extent,count} = await layer.queryExtent();
      if (!current()) return;
      if (!extent || count === 0) { this.showToast(this._owned('Unavailable')); return; }
      await view.goTo(extent.width || extent.height ? extent.expand(1.25) : {target:extent.center, zoom:19});
      if (!ids && this.cloudScan && current() && this.state.cloudDisplay.enhancedMode && (this.state.cloudDisplay.scanMode ?? 'auto')==='auto') this.cloudScan.replay();
    } catch (error) {
      if (current() && (error as Error).name !== 'AbortError') this.showToast(this._owned('Unavailable'));
    } finally {
      if (current()) this.resumeCloudGpu();
    }
  };

  private toggleKeyboardCloudColor(reverse = false) {
    const mode = this.state.cloudDisplay?.enhancedMode;
    if (mode) {
      const labels = ['True RGB · EDL', 'Semantic · EDL', 'Elevation · Viridis', 'Elevation · Turbo', 'Quality · Confidence'];
      const index = (mode - 1 + (reverse ? -1 : 1) + labels.length) % labels.length;
      const enhancedMode = (index + 1) as 1|2|3|4|5;
      this.changeCloudDisplay({enhancedMode}, undefined, () => {
        if (this.state.cloudDisplay.enhancedMode === enhancedMode)
          this.showToast(this._owned(labels[index]), 1400);
      });
      return;
    }

    this.setState(
      (prev) => ({
        pointCloudColorMode: prev.pointCloudColorMode === "rgb" ? "elevation" : "rgb",
      }),
      () => {
        this.showToast(
          <span style={navigationFeedbackStyle()}>
            <b> {this._t('appColorMode')} </b> {this.state.pointCloudColorMode === "elevation" ? this._t('appElevationHeatmap') : this._t('appTrueRgb')}
          </span>,
          3000,
        );

        this.applyCloudAppearance(true,true,true);
      },
    );
  }

  private showKeyboardCalibrationOffset() {
    this.showToast(
      <span style={navigationFeedbackStyle()}>
        <Icons.Crosshair size={14} />
        <b> {this._t('appTotalOffset')} </b>
        {Math.abs(this._nudgeX).toFixed(1)} {this._t('appM')} {this._nudgeX > 0 ? this._t('appE') : this._t('appW')},{Math.abs(this._nudgeY).toFixed(1)} {this._t('appM')} {this._nudgeY > 0 ? this._t('appN') : this._t('appS')}
        {Math.abs(this._nudgeZ).toFixed(1)} {this._t('appM')} {this._nudgeZ > 0 ? this._t('appUp') : this._t('appDn')}
      </span>,
      1000,
    );
  }

  /**
   * Toggles the Calibration UI Panel
   */
  private toggleCalibrationPanel = () => {
    this.setState((prev) => ({ showCalibrationPanel: !prev.showCalibrationPanel }));
  };

  /**
   * Triggers when the user clicks an on-screen Joystick Arrow.
   * Maps directional clicks to the camera's current viewing angle.
   */
  private handleJoystickNudge = (axis: "x" | "y" | "z", direction: 1 | -1) => {
    if (!this.state.pointCloudVisible || !this._pointCloudAcquisition.result) return;

    this._pointCloudCalibration.joystick(axis, direction, () => {
      // Show instant feedback toast
      this.showToast(
        <span style={navigationFeedbackStyle()}>
          <Icons.Crosshair size={14} />
          <b> {this._t('appOffset')} </b>  {this._t('appX')} {this._nudgeX.toFixed(1)} {this._t('appMY')} {this._nudgeY.toFixed(1)} {this._t('appMZ')} {this._nudgeZ.toFixed(1)} {this._t('appM')} </span>,
        1000,
      );
    });
  };

  /**
   * Reset east/north/up offsets and rebuild the map immediately; no terrain resampling.
   */
  private resetCalibration = () => {
    this._pointCloudCalibration.reset(() => this.showToast(this._t('appCloudResetToMapillaryCoordinates'), 2000));
  };

  /**
        Creates and attaches a MapillaryJS ICustomRenderer that draws the point
        cloud as white semi-transparent dots directly onto the street imagery.
        * Uses raw WebGL with gl.POINTS; no Three.js dependency required.
        * geodeticToEnu (from mapillary-js) converts each WGS84 point to the
        * viewer's local topocentric ENU frame so they project correctly onto
        * the panoramic scene as the user pans and zooms.
    */
  /** Attach the cloud viewer owner; raw coordinates and color inputs stay live.
   * Acquisition and scene edits have separate owners; this adapter keeps filtered ordering and resize intent.
   */
  private addViewerPointCloudRenderer(result: PointCloudResult, _imageId: string) {
    if (!this.mapillaryViewer) return;
    const owner = this._pointCloudViewerRenderer ?? new PointCloudViewerRenderer({
      sectorFrame:(v,p,r)=>{
        const s=this.state;
        if(!s.isViewshedMode || !s.imageId || this._startupDisposed)return;
        const lens=cameraFrame(v,p,r);
        if(lens && Math.hypot(lens.dir[0],lens.dir[1])>.001){
          const heading=Math.atan2(lens.dir[1],lens.dir[0])*180/Math.PI;
          const half=Math.acos(lens.cos)*180/Math.PI;
          const last=this.photoAngles;
          if(last && last.id===s.imageId && Math.abs(last.heading-heading)<.05 && Math.abs(last.half-half)<.05)return;
          this.photoAngles={id:s.imageId,heading,half};
        }else this.photoAngles=undefined;
        this.updateSector();
      },
      syncFrame:(v,p,r)=>this.syncPhotoFrame?.(v,p,r),
      cameraHeightChanged: this.photoCameraMoved,
      makePass:()=>ENABLE_ENHANCED_POINT_CLOUD ? this.enhancedCloudPass() : undefined,
      redraw:()=>this.mapillaryViewer?.triggerRerender?.(),
      projectionChanged:()=>{ this.depthPickToken=undefined; this.photoOutlineWatch?.schedule();this.projectObserver?.();this.projectObject?.(); },
      readResident: () => {
        const session=this.gpuSession;
        if (session?.resident && session.node && session.resident.result===this._pointCloudAcquisition.result)
          return {points:session.resident.result.points, originalIndex:session.node.originalIndex};
        return undefined;
      },
      readDisplay: () => {
        const {cloudDisplay,dimLasso,isLassoMode,lassoSelectionCount}=this.state;
        return dimLasso && isLassoMode && lassoSelectionCount
          ? {...cloudDisplay,opacity:cloudDisplay.opacity * 0.25} : cloudDisplay;
      },
      readAppearance: () => ({ colorFor:this.photoColor?.(), colorMode: this.state.pointCloudColorMode, baseAltitude: this._baseAlt, nudgeZ: this._nudgeZ, groundMode: this._groundMode }),
      readPixelRatio: () => window.devicePixelRatio || 1,
      readOpaquePass: () => RenderPass.Opaque,
      groundHeightMeters: POINT_CLOUD_CONFIG.GROUND_MODE_HEIGHT_M,
      toEnu: geodeticToEnu,
      warn: (...args) => console.warn(...args),
    });
    if (owner.attach(this.mapillaryViewer, result.points, this.alignPhoto)) this._pointCloudViewerRenderer = owner;
  }

  /** Detach from the original viewer; Mapillary invokes the owner's GL removal callback. */
  private removeViewerPointCloudRenderer() {
    this.poses?.clear();this.chase?.stop();this.livePose=undefined;
    this.cancelPhotoAlignment?.();
    this.stopPhotoPreview?.();
    this._pointCloudViewerRenderer?.detach();
  }

  /** Coordinate owner teardown; false preserves reload loading/progress state. */
  private clearPointCloud = (resetState: boolean = true) => this._pointCloudLifecycle.clear(resetState);

  /** Forward activation intent; lifecycle preserves active/loading/following toggle semantics. */
  private togglePointCloud = () => this._pointCloudLifecycle.toggle();

  /** Keep the original trailing 150 ms debounce and clearPointCloud cancellation boundary. */
  private _debouncedNudgeRender = debounceUtil(() => this._pointCloudCalibration.commit(), 150);

  /** Bind the SceneView-only SDK constructor and live point/state adapters once. */
  private ensureSightOwner() {
    return this._sight ??= new PointCloudSight<__esri.LineOfSightViewModel, __esri.MapView | __esri.SceneView, __esri.Point>({
      read: () => ({
        view: this.state.jimuMapView?.view, enabled: this.state.isSightMode,
        observer: this.state.sightObserver, targets: this.state.sightTargets
      }),
      loadFactory: async () => {
        const [LineOfSightViewModel] = await loadArcGISJSAPIModules(['esri/widgets/LineOfSight/LineOfSightViewModel']);
        // The owner validates 3D before invoking this constructor.
        return view => new LineOfSightViewModel({ view: view as __esri.SceneView }) as __esri.LineOfSightViewModel;
      },
      setObserver: (model, point) => { model.observer = this.analysisPoint?.(point) ?? point; },
      addTarget: (model, point) => {
        // Preserve the existing SDK collection autocast from target properties.
        const targets = model.targets as unknown as { add(properties: __esri.LineOfSightTargetProperties): unknown };
        targets.add({ location: this.analysisPoint?.(point) ?? point });
        if(this.refreshObstacles)queueMicrotask(this.refreshObstacles);
      },
      onObserver: point => this.setState({ sightObserver: point }),
      onTarget: point => this.setState(prev => ({ sightTargets: [...prev.sightTargets, point] })),
      warn: (...args) => console.warn(...args),
    });
  }

  /**
   * Toggles the 3D Line of Sight Mode on and off.
   */
  private toggleSightMode = () => this._pointCloudTools.toggleSight();
  /**
   * Clears the current Line of Sight analysis.
   */
  private clearSight = () => {
    this.setState({ sightObserver: null, sightTargets: [] });
    this._sight?.clear();
  };

  /**
   * Toggles the 3D Viewshed Analysis Mode on and off.
   */
  // One placement per activation. A manual pick or Clear always wins.
  private pendingImageObserver = false;
  private syncInitialObserver(wasActive:boolean) {
    const s=this.state;
    if(!s.isViewshedMode || this._startupDisposed){
      this.pendingImageObserver=false;
      return;
    }
    if(!wasActive)this.pendingImageObserver=true;
    if(!this.pendingImageObserver || s.pointCloudLoading || s.pointCloudPrevious)return;
    this.pendingImageObserver=false;
    if(s.imageId && s.jimuMapView?.view?.type==='3d')this.useImageObserver();
  }

  private toggleViewshedMode = async () => this._pointCloudTools.toggleViewshed();
  /** Bind SDK construction once; the feature owns observer policy and analysis lifetime. */
  // Native tile anchors can arrive after both marker placement and SDK loading.
  private markerAnchorRevision=0;
  private refreshMarkerObserver = (id:string) => {
    ++this.markerAnchorRevision;
    if(this._viewshed?.markerImageId!==id || String(this.state.imageId)!==id ||
       !this.state.isViewshedMode || this._startupDisposed)return;
    this.useImageObserver();
  };
  private useImageObserver = () => {
    const s=this.state;
    if(!s.isViewshedMode || this._startupDisposed)return;
    const graphic=this.currentGreenGraphic;
    const marker=graphic && this._selectionPulse?.view===s.jimuMapView?.view &&
      String(graphic.attributes?.image_id)===String(s.imageId) && graphic.geometry?.type==='point'
      ? graphic.geometry as __esri.Point : undefined;
    const target=marker && Number.isFinite(marker.longitude) && Number.isFinite(marker.latitude) &&
      Math.abs(marker.longitude!)<=180 && Math.abs(marker.latitude!)<=90 ?
      marker : selectedImageZoomTarget(this._zoomToImagesTargetHost);
    const longitude=Array.isArray(target)?target[0]:target?.longitude;
    const latitude=Array.isArray(target)?target[1]:target?.latitude;
    if(longitude==null || latitude==null || !Number.isFinite(longitude) || !Number.isFinite(latitude) ||
       Math.abs(longitude)>180 || Math.abs(latitude)>90 || this.obstacleGround(longitude,latitude)==null){
      this.showToast(this._owned('Current image marker or ground elevation unavailable'),3000);
      return;
    }
    // The owner adds eye height. analysisPoint adds terrain and the cloud
    // display offset, which does not apply to a sequence marker.
    const id=String(s.imageId),owner=this.ensureViewshedOwner(),revision=this.markerAnchorRevision;
    const previous=owner.sdkAnalysis?.viewsheds.getItemAt(0)?.observer;
    if(previous && owner.markerImageId===id && Math.abs(previous.longitude!-longitude)<1e-8 &&
       Math.abs(previous.latitude!-latitude)<1e-8)return;
    void owner.place({longitude,latitude,z:-this.obstacleOffset()},undefined,id).then(()=>{
      // Recheck once if the marker moved during construction.
      if(revision!==this.markerAnchorRevision && owner.markerImageId===id && owner.sdkAnalysis && String(this.state.imageId)===id)
        this.useImageObserver();
    });
  };

  private ensureViewshedOwner() {
    return this._viewshed ??= new PointCloudViewshed<__esri.ViewshedAnalysis, __esri.MapView | __esri.SceneView>({
      groundOverlay:this.refreshObstacles,
      read: () => ({ enabled: this.state.isViewshedMode, view: this.state.jimuMapView?.view }),
      loadFactory: async () => {
        const [ViewshedAnalysis, Viewshed, Point] = await loadArcGISJSAPIModules([
          'esri/analysis/ViewshedAnalysis', 'esri/analysis/Viewshed', 'esri/geometry/Point',
        ]);
        return specification => {
          const point=new Point(specification.observer);
          return new ViewshedAnalysis({
          viewsheds: [new Viewshed({ ...specification,farDistance:this.viewshedRadius??specification.farDistance, observer: this.analysisPoint?.(point) ?? point })],
        }) as __esri.ViewshedAnalysis; };
      },
      warn: (...args) => console.warn(...args),
    });
  }

  /** Cancel pending creation and release the original view's analysis without changing mode. */
  private clearViewshed = () => { this.pendingImageObserver=false; this._viewshed?.clear(); if(this.obstacleAnalysis && this.refreshObstacles)queueMicrotask(this.refreshObstacles); };

  /**
   * Toggles the 3D Measurement Mode on and off.
   */
  private toggleMeasureMode = () => this._pointCloudTools.toggleMeasure();
  /**
   * Save and export complete measurements only on explicit user actions.
   */
  private measurementFileAction = (action: 'save' | 'restore' | 'delete' | 'csv' | 'geojson') => {
    const s=this.state, image=s.imageId;
    const notify=(message:string)=>this.showToast(this._owned(message));
    if (!s.isMeasureMode || !image || s.pointCloudLoading || s.pointCloudPrevious ||
        this._pointCloudAcquisition.result?.imageId !== image) {
      notify('Wait for the current cloud to load.');
      return;
    }
    const key='mapillary.measurements.v1.'+JSON.stringify([window.location.pathname,this.props.id,image]);
    try {
      if (action==='restore' || action==='delete') {
        const saved=window.localStorage.getItem(key);
        if (!saved) { notify('No measurements saved for this image in this browser.'); return; }
        if (action==='delete') {
          if (window.confirm(this._owned('Delete the saved measurements for this image?'))) {
            window.localStorage.removeItem(key);
            notify('Saved measurements deleted.');
          }
          return;
        }
        const data=parseMeasurements(saved,image);
        this._pointCloudHits.restoreMeasurements(data.active,data.kept);
        notify('Measurements restored. Use Undo to return to the previous set.');
        return;
      }
      const active=s.measurePoints, kept=this._pointCloudHits.retainedMeasurements;
      if (active.length===1 || (!active.length && !kept.length)) {
        notify('Finish or clear the current pick first.');
        return;
      }
      const text=JSON.stringify({version:1,image,saved:new Date().toISOString(),active,kept});
      const data=parseMeasurements(text,image);
      if (action==='save') {
        if (window.localStorage.getItem(key)!==null &&
            !window.confirm(this._owned('Replace the saved measurements for this image?'))) return;
        window.localStorage.setItem(key,text);
        notify('Measurements saved in this browser.');
        return;
      }
      const link=document.createElement('a');
      const type=action==='csv' ? 'text/csv;charset=utf-8' : 'application/geo+json';
      const url=URL.createObjectURL(new Blob([measurementFile(data,action)],{type}));
      try {
        link.href=url;
        link.download='mapillary_measurements_'+image.replace(/[^a-zA-Z0-9_-]/g,'_')+'.'+action;
        document.body.appendChild(link);
        link.click();
      } finally {
        link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
      }
    } catch {
      notify(action==='csv' || action==='geojson' ? 'Could not export measurements.' :
        'Could not access saved measurements. Check browser storage and measurement data.');
    }
  };

  private clearMeasurement = () => {
    this.setState({ measurePoints: [] }, () => {
      this.updateMeasurementGraphics();
    });
  };

  // [4.5.0 Update] LASSO SELECTION LOGIC
  private readonly lassoSelections = new LassoSelections(()=>{
    const history=this.gpuSession?.hideHistory;
    if (history?.points===this._filteredPointCloudPoints) history.future.length=0;
  });

  private photoOutlineRef=React.createRef<SVGSVGElement>();
  private photoOutlineWatch?:{svg:SVGSVGElement;key:string;schedule:()=>void;remove:()=>void};

  private syncPhotoOutlines() {
    const svg=this.photoOutlineRef.current, points=this._filteredPointCloudPoints;
    const history=svg ? this.lassoSelections.history(points) : [];
    const key=[this.lassoSelections.contourRevision,this.lassoSelections.outlineMode,...history.map(e=>e.id+'-'+Number(e.visible))].join(',');
    if (this.photoOutlineWatch?.svg===svg && svg && this.photoOutlineWatch?.key===key) return;
    this.photoOutlineWatch?.remove();
    this.photoOutlineWatch=undefined;
    if (!svg || !history.length) return;

    let generation=0,timer:ReturnType<typeof setTimeout>|undefined;
    const clear=()=>{if (svg.firstChild) svg.replaceChildren();};
    const sample=()=>{
      const projection=this._pointCloudViewerRenderer?.getProjection();
      const canvas=this.viewerContainer.current?.querySelector('canvas');
      const width=canvas?.clientWidth,height=canvas?.clientHeight;
      if (!projection || !width || !height) return;
      const token=generation;
      const current=()=>generation===token && points===this._filteredPointCloudPoints && svg===this.photoOutlineRef.current;
      void this.lassoSelections.photoContours(points,projection,width,height,geodeticToEnu,current).then(paths=>{
        if (!current()) return;
        svg.replaceChildren(...paths.map(({d,color,latest})=>{
          const path=svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg','path');
          path.setAttribute('d',d);
          path.setAttribute('fill','none');
          path.setAttribute('stroke',color);
          path.setAttribute('stroke-width',latest?'2':'1.5');
          path.setAttribute('stroke-dasharray','5 3');
          path.setAttribute('stroke-linejoin','round');
          path.setAttribute('opacity',latest?'1':'0.78');
          path.style.filter='drop-shadow(0 0 1px #00181c)';
          return path;
        }));
      }).catch(error=>{if (current()) console.warn('Photo outlines unavailable',error);});
    };
    let lastFrame:number[]|undefined;
    const schedule=()=>{
      if (this.photoOutlineWatch?.schedule!==schedule) return;
      const projection=this._pointCloudViewerRenderer?.getProjection();
      if (projection) {
        const frame=[svg.clientWidth,svg.clientHeight,...Array.from(projection.viewMatrix),...Array.from(projection.projectionMatrix)];
        const changed=lastFrame && frame.some((v,i)=>v!==lastFrame?.[i]);
        lastFrame=frame;
        if (changed) {
          if (this._lassoDepthSnapshot) this._lassoDepthSnapshot.zoomed=true;
          if (this.lassoSelections.zoomPhoto()) this.forceUpdate();
        }
      }
      generation++;
      clear();
      clearTimeout(timer);
      if (this.lassoSelections.outlineMode!=='hidden' && history.some(e=>e.visible)) timer=setTimeout(sample,100);
    };
    const resize=typeof ResizeObserver==='undefined' ? undefined : new ResizeObserver(schedule);
    this.photoOutlineWatch={svg,key,schedule,remove:()=>{
      generation++;clearTimeout(timer);resize?.disconnect();clear();
    }};
    resize?.observe(svg);
    schedule();
  }

  private sceneOutlines?:{host:HTMLElement;key:string;node:unknown;cloud:unknown;display:unknown;focus:unknown;remove:()=>void};

  private syncSceneOutlines() {
    const view=this.gpuSession?.view, host=view?.container;
    const entries=!this.gpuSession?.node?.groupIsolated && this.state.isLassoMode && this.state.pointCloudVisible && this.sceneLassoAvailable() &&
      view===this.state.jimuMapView?.view ? this.lassoSelections.displayHistory(this._filteredPointCloudPoints,'scene') : [];
    const points=this._filteredPointCloudPoints, node=this.gpuSession?.node, cloud=this.gpuSession?.resident;
    const display=this.state.cloudDisplay, focus=this.state.pointCloudSceneFocus;
    const key=[this.lassoSelections.contourRevision,this.lassoSelections.outlineMode,this.gpuSession?.offset,this.gpuSession?.sourceNumber,
      this._groundMode,this.gpuSession?.recovering,
      this.state.imageId].join('/')+':'+entries.map(e=>e.id+'-'+Number(e.visible)).join(',');
    if (this.sceneOutlines && this.sceneOutlines.host===host && this.sceneOutlines.key===key &&
        this.sceneOutlines.node===node && this.sceneOutlines.cloud===cloud &&
        this.sceneOutlines.display===display && this.sceneOutlines.focus===focus) return;
    this.sceneOutlines?.remove();
    this.sceneOutlines=undefined;
    if (!view || view.destroyed || !host || typeof host==='string' || !node || !cloud || !entries.some(e=>e.visible)) return;
    const layer=sceneOutlineLayer(host,entries);
    let handle:{remove():void}|undefined;
    let generation=0, timer:ReturnType<typeof setTimeout>|undefined;
    let lastPose:[string,number,number]|null|undefined;
    const cancel=()=>{generation++;clearTimeout(timer);};
    const active=this.sceneOutlines={host,key,node,cloud,focus,display,
      remove:()=>{cancel();handle?.remove();layer.remove();}};
    void loadArcGISJSAPIModules(['esri/core/reactiveUtils']).then(([reactive])=>{
      if (this.sceneOutlines!==active || view.destroyed) return;
      handle=reactive.watch(()=>view.destroyed || !view.stationary ? null :
        [JSON.stringify(view.camera.toJSON()),view.width,view.height],
        (pose:[string,number,number]|null)=>{
          if (this.sceneOutlines!==active || (pose && lastPose && pose.every((v,i)=>v===lastPose?.[i]))) return;
          lastPose=pose;
          cancel();
          if (!pose) return layer.remove();
          layer.update(...pose,view.uid);
          const moved=(entry:typeof entries[number])=>sceneStrokeMoved(entry,...pose,view.uid);
          if (this.lassoSelections.outlineMode==='original' ||
              !entries.some(e=>e.visible && (e.path || moved(e)))) return;
          const token=generation;
          const current=()=>this.sceneOutlines===active && generation===token && !view.destroyed &&
            view.stationary && this.gpuSession?.node===node && this.gpuSession?.resident===cloud &&
            this._filteredPointCloudPoints===points && this.sceneLassoAvailable();
          timer=setTimeout(()=>{
            if (!current()) return;
            const camera=node.contourCamera?.();
            const signature=camera && [pose[0],cloud.east,cloud.north,cloud.up,cloud.base,cloud.lat,...camera];
            void this.lassoSelections.projectContours(points,pose[1],pose[2],false,current,
              (rows,add)=>node.sceneHits(cloud,rows,[],add)!==undefined,signature,moved).then(paths=>{
                if (current()) layer.update(...pose,view.uid,paths);
              }).catch(error=>{if (current()) console.warn('Scene contours unavailable',error);});
          },100);
        },{initial:true,sync:true});
    }).catch(error=>{
      if (this.sceneOutlines===active) console.warn('Scene outlines unavailable',error);
    });
  }

  private sceneLassoAvailable() {
    return !!(this.state.cloudGpu && this.gpuSession?.resident && this.gpuSession.node &&
      this.gpuSession.preparationMs!==undefined && !this.sourceHeightPreview && !this.state.pointCloudPrevious &&
      !this.state.pointCloudLoading && this.state.cloudDisplay.target!=='photo' && !this.state.cloudDisplay.comparing &&
      this._filteredPointCloudPoints.length);
  }

  private startSceneLasso = (mode:keyof typeof lassoModes,done:()=>void,visibleOnly=false) => {
    const session=this.gpuSession, view=session?.view, node=session?.node, cloud=session?.resident;
    const points=this._filteredPointCloudPoints, owner=this.lassoSelections;
    const previous=this.state.lassoPolygon, choice=this.state.depthChoice;
    const filtered=choice && choice.mode!=='all';
    visibleOnly=visibleOnly || choice?.mode==='surface';
    const selected=owner.exportIndices(points,previous);
    const display=this.state.cloudDisplay,focus=this.state.pointCloudSceneFocus;
    let cancelled=false;
    const host=view?.container;
    if (!session || !view || !node || !cloud || !points.length || !host || typeof host==='string' ||
        view.stationary===false || view.destroyed || !view.width || !view.height) {
      this.showToast(this._owned('Wait for the current point cloud to finish drawing.'),3000);
      done(); return;
    }
    const {width,height}=view;
    let camera=JSON.stringify(view.camera.toJSON());
    const current=()=>!cancelled && choice===this.state.depthChoice && previous===this.state.lassoPolygon && display===this.state.cloudDisplay &&
      focus===this.state.pointCloudSceneFocus && !this.sourceHeightPreview &&
      !this._startupDisposed && this.gpuSession===session && session.node===node &&
      session.resident===cloud && cloud.result===this._pointCloudAcquisition.result &&
      this.state.jimuMapView?.view===view && !view.destroyed && view.stationary!==false &&
      view.width===width && view.height===height && camera===JSON.stringify(view.camera.toJSON()) &&
      this.state.isLassoMode && !this.state.pointCloudPrevious && !this.state.pointCloudLoading &&
      this.state.pointCloudVisible && !this.state.cloudDisplay.comparing && this.state.cloudDisplay.target!=='photo' &&
      this._filteredPointCloudPoints===points && selected===owner.exportIndices(points,this.state.lassoPolygon);
    const release=drawSceneStroke(host,width,height,lassoModes[mode].color,async polygon=>{
      try {
        if (!polygon || !current()) return;
        const visible=visibleOnly ? await node.visibleMask(polygon,current) : undefined;
        if (!current()) return;
        if (visibleOnly && !visible) {
          this.showToast(this._owned('Scene depth unavailable. Selection unchanged.'),3500);
          return;
        }
        const spatialRows=mode==='replace' || mode==='add' ? node.sceneRows(polygon) : undefined;
        const samples:LassoDepthCandidate[]=[];
        const capture=filtered ? (index:number,distance:number,x:number,y:number)=>samples.push({index,distance,x,y}) : undefined;
        let hits=await owner.sceneCandidates(points,mode,selected,
          rows=>{
            const candidates=visible && !filtered ? rows.filter(row=>visible[row]) : rows;
            return candidates.length ? node.sceneHits(cloud,candidates,polygon,undefined,false,undefined,capture) : [];
          },current,this._pointCloudViewerRenderer?.getProjection(false),spatialRows);
        if (!hits || !current()) return;
        const result=filtered ? filterStrokeDepth(samples,polygon,choice,visible) : undefined;
        if (result) hits=result.indices;
        if (!hits.length) {
          this.showToast(this._owned('No matching points inside the outline.'),2500);
          return;
        }
        if (!current()) return;
        owner.refineScene(points,polygon,hits,mode,{camera,width,height,uid:view.uid});
        this._lassoDepthSnapshot=undefined;
        this.setState({depthReport:result?.report,lassoPolygon:polygon,lassoDepth:undefined,lassoDepthPicking:false},()=>{
          if (this.state.lassoPolygon===polygon) this.calculateLassoSelection();
        });
      } catch (error) {
        console.warn('Scene lasso unavailable',error);
        this.showToast(this._owned('Unavailable'),3000);
      } finally {
        if (!cancelled) done();
      }
    },0,()=>{
      camera=JSON.stringify(view.camera.toJSON());
      return current();
    });
    return ()=>{cancelled=true;release();};
  };

  private drawFootprint = (view:__esri.SceneView, ring:[number,number][]) => {
    if (view.destroyed || this.state.jimuMapView?.view!==view || !this.ArcGISModules || ring.length<4) return;
    // A 2D scene graphic represents the ground projection, independent of point heights.
    const dx=this._nudgeX/(111320*Math.cos(this._cameraLat*Math.PI/180));
    const dy=this._nudgeY/111320;
    const graphic=new this.ArcGISModules.Graphic({
      geometry:{type:'polygon',spatialReference:{wkid:4326},
        rings:[ring.map(([lon,lat])=>[lon+dx,lat+dy])]},
      symbol:{type:'simple-fill',color:[14,183,189,0.16],
        outline:{color:[0,116,124,0.95],width:1.5}}
    } as __esri.GraphicProperties);
    this._ownedMapResources.addGraphic(view,graphic);
    return ()=>{ if (!view.destroyed) view.graphics.remove(graphic); };
  };

  private editSessionBusy=false;
  private editSession = async (action:'save'|'restore'|'delete') => {
    if (this.editSessionBusy) return;
    const image=this.state.imageId,points=this._filteredPointCloudPoints,polygon=this.state.lassoPolygon;
    const session=this.gpuSession,node=session?.node,result=session?.resident?.result;
    const renderer=this._pointCloudViewerRenderer,hidden=session?.hiddenRows;
    const selected=this.lassoSelections.exportIndices(points,polygon);
    const notice=(message:string)=>{if (!this._startupDisposed) this.showToast(this._owned(message),3500);};
    if (!image || !session || !node || !result || !renderer?.ready) return notice('Wait for the current cloud to load.');
    const current=()=>!this._startupDisposed && !!this.state.isLassoMode && this.sceneLassoAvailable() &&
      this.gpuSession===session && session.node===node && renderer===this._pointCloudViewerRenderer && renderer.ready &&
      this.state.imageId===image && result.imageId===image && result===this._pointCloudAcquisition.result &&
      session.resident?.result===result && !session.sourceNumber && !this.state.pointCloudSceneFocus &&
      session.view===this.state.jimuMapView?.view && !this.lassoJob && !this._lasso?.drawing &&
      session.hiddenRows===hidden && (!hidden?.size || session.hideHistory?.points===points) &&
      this._filteredPointCloudPoints===points && this.state.lassoPolygon===polygon &&
      this.lassoSelections.exportIndices(points,polygon)===selected;
    if (!current()) return notice('Wait for the current cloud to load.');
    const key='mapillary.edits.v1.'+JSON.stringify([window.location.pathname,this.props.id,image]);
    this.editSessionBusy=true;
    try {
      const storage=window.localStorage,stored=storage.getItem(key);
      if (action!=='save' && !stored) return notice('No edits saved for this image in this browser.');
      if (action==='delete') {
        if (window.confirm(this._owned('Delete the saved edits for this image?'))) {
          storage.removeItem(key);notice('Saved edits deleted.');
        }
        return;
      }
      if (action==='save' && !hidden?.size && !selected?.length) return notice('Select or hide points first.');
      const snapshot=await cloudEditSnapshot(image,points,row=>{
        const id=node.originalIndex(row);
        return result.points[id]===points[row] ? id : -1;
      },current,action==='save'?{hidden,selected}:stored!);
      if (!current() || stored!==storage.getItem(key)) return notice('Edits changed. Try again.');
      if (!snapshot) return notice('Saved edits do not match this reconstruction and crop.');
      if (action==='save') {
        if (stored && !window.confirm(this._owned('Replace the saved edits for this image?'))) return;
        storage.setItem(key,snapshot.text);
        return notice('Edits saved in this browser.');
      }
      if ((hidden?.size || selected?.length || session.hideHistory || this.state.lassoPolygon.length) &&
          !window.confirm(this._owned('Replace the current selection, hidden points and undo history?'))) return;
      const mask=snapshot.hidden,excluded=new Set<PointCloudPoint>();
      for (const row of mask) excluded.add(points[row]);
      if (!(mask.size ? node.hideRows(mask) : node.setPhotoIndices())) return notice('Wait for the current cloud to load.');
      this.cancelFocusWait();
      session.indexedFocus=mask.size?'hide':undefined;
      session.hiddenRows=mask.size?mask:undefined;
      session.hideHistory=mask.size?{points,past:[Uint32Array.from(mask)],future:[]}:undefined;
      session.previewHidden=false;
      renderer.setPhotoFocus(mask.size ? {has:p=>!excluded.has(p)} : undefined);
      if (this.state.cloudInspection) this.dismissCloudPoint();
      this.clearLasso();
      this.redrawPhoto();
      // A saved mask has no camera-specific outline. Reuse the frozen brush result path.
      const stroke:State['lassoPolygon']=snapshot.selected.length ? [[0,0],[0,0],[0,0]] : [];
      if (stroke.length) this.lassoSelections.refineScene(points,stroke,snapshot.selected,'replace');
      this.setState({lassoPolygon:stroke,depthChoice:undefined,depthReport:undefined},()=>{
        if (stroke.length && this.state.lassoPolygon===stroke) this.calculateLassoSelection();
      });
      notice('Edits restored.');
    } catch {notice('Cannot read or save edits in this browser.');}
    finally {this.editSessionBusy=false;}
  };

  private exportingSelection=false;

  private exportCleanCrop = (format:'csv'|'geojson'|'las'|'ply') => this.exportLasso(format,true);

  private exportLasso = async (format:'csv'|'geojson'|'las'|'ply',clean=false) => {
    if (this.exportingSelection) return;
    const points=this._filteredPointCloudPoints;
    const session=this.gpuSession,node=session?.node,hidden=session?.hiddenRows;
    const selected=clean ? undefined : this.lassoSelections.exportIndices(points,this.state.lassoPolygon);
    const result=this._pointCloudAcquisition.result;
    const count=clean ? points.length-(hidden?.size ?? 0) : selected?.length;
    if (!count || count<0 || !result || this.state.pointCloudExportLoading) return;
    const calibration={east:this._nudgeX,north:this._nudgeY,up:this._nudgeZ,latitude:this._cameraLat,base:this._baseAlt};
    const current=()=>!this._startupDisposed && !!this.state.isLassoMode && !!this.state.pointCloudVisible &&
      !this.state.pointCloudLoading && !this.state.pointCloudPrevious && !this.sourceHeightPreview &&
      this._pointCloudAcquisition.result===result && result.imageId===this.state.imageId &&
      points===this._filteredPointCloudPoints &&
      (clean ? !!session && !!node && session===this.gpuSession && node===session.node &&
        session.resident?.result===result && session.hiddenRows===hidden && this.sceneLassoAvailable() &&
        (!hidden?.size || (session.indexedFocus==='hide' && session.hideHistory?.points===points))
        : count===this.state.lassoSelectionCount &&
          this.lassoSelections.exportIndices(points,this.state.lassoPolygon)===selected) &&
      calibration.east===this._nudgeX && calibration.north===this._nudgeY && calibration.up===this._nudgeZ &&
      calibration.latitude===this._cameraLat && calibration.base===this._baseAlt;
    if (!current()) return;
    this.exportingSelection=true;
    this.setState({exportingLasso:true});
    try {
      // Collect only indices for text writers, or borrowed point references for binary writers.
      const binary=format==='las' || format==='ply';
      const rows:number[]=[], kept:PointCloudPoint[]=[];
      if (clean) {
        for (let i=0;i<points.length;i++) {
          if (i && i%16384===0) {
            await new Promise<void>(resolve=>setTimeout(resolve,0));
            if (!current()) return;
          }
          if (!points[i] || result.points[node!.originalIndex(i)]!==points[i])
            throw Error('Stale crop mapping');
          if (hidden?.has(i)) continue;
          if (binary) kept.push(points[i]);
          else rows.push(i);
        }
        if ((binary ? kept.length : rows.length)!==count) throw Error('Invalid hidden point mask');
      }
      const file= binary
        ? await (format==='las' ? buildPointCloudLas : buildPointCloudPly)(
            kept,calibration.east,calibration.north,calibration.up,calibration.latitude)
        : await buildLassoFile(format,points,selected ?? rows,calibration,result.reconstructions ?? [],current);
      if (!file || !current()) return;
      const link=document.createElement('a');
      const url=URL.createObjectURL(file);
      try {
        link.href=url;
        link.download=(clean?'mapillary_clean_crop_':'mapillary_lasso_')+
          String(result.imageId).replace(/[^a-zA-Z0-9_-]/g,'_')+'_'+count+'.'+format;
        document.body.appendChild(link);
        link.click();
      } finally {
        link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
      }
    } catch (error) {
      if (current()) this.showToast(this._owned('Failed')+' · '+this._t('uiRetry'),4000);
    } finally {
      this.exportingSelection=false;
      if (!this._startupDisposed) this.setState({exportingLasso:false});
    }
  };

  private undoLasso = (action:'undo'|'redo'|number='undo') => {
    const points=this._filteredPointCloudPoints;
    if (!this.state.isLassoMode || (action==='redo' ? !this.lassoSelections.redoCount(points)
        : !this.lassoSelections.canUndo(points))) return;
    this._lasso?.cancelGesture();
    const polygon = typeof action==='number' ? this.lassoSelections.restore(points,action)
      : action==='redo' ? this.lassoSelections.redo(points) : this.lassoSelections.undo(points);
    if (!polygon) {
      if (action==='undo') this.clearLasso('keepRedo');
      return;
    }
    this.lassoJob?.abort?.(); this.lassoJob=undefined; this._lassoDepthSnapshot = undefined;
    this.setState({depthReport:undefined,lassoPolygon:polygon,lassoDepth:undefined,lassoDepthPicking:false}, () => {
      if (this.state.lassoPolygon === polygon) this.calculateLassoSelection();
    });
  };

  private scanLassoNoise = async (radius:number,minimum:number,cancelled:()=>boolean,connected=false,seedRow?:number) => {
    const session=this.gpuSession,node=session?.node,result=session?.resident?.result;
    const points=this._filteredPointCloudPoints,polygon=this.state.lassoPolygon;
    const selected=this.lassoSelections.exportIndices(points,polygon);
    if (!session || !node || !result || !selected?.length) return;
    const current=()=>!cancelled() && !this._startupDisposed && this.state.isLassoMode &&
      this.sceneLassoAvailable() && this.gpuSession===session && session.node===node &&
      result===this._pointCloudAcquisition.result && result===session.resident?.result &&
      points===this._filteredPointCloudPoints && polygon===this.state.lassoPolygon &&
      selected===this.lassoSelections.exportIndices(points,polygon);
    const groups:number[][]=[];
    const rows=await isolatedCloudRows(result.points,selected,row=>{
      const index=node.originalIndex(row);
      return result.points[index]===points[row] ? index : -1;
    },radius,minimum,current,connected,seedRow,groups);
    if (!rows || !current()) return;
    const sizes=groups.length>1 ? groups.map(group=>group.length) : undefined;
    const members=(indices?:readonly number[])=>{
      if (!sizes || !indices) return new Set(rows);
      const union=new Set<number>();
      for (const index of indices) for (const row of groups[index] ?? []) union.add(row);
      return union;
    };
    const preview=connected && rows.length && rows.length<selected.length ? (indices?:readonly number[],isolate=false)=>{
      if (!current()) return;
      const group=members(indices);
      const clearScene=node.previewGroup(group,isolate);
      let active=true;
      if (isolate && clearScene) {
        this.syncSceneOutlines();
        const ids=Array.from(group,row=>node.originalIndex(row)+1);
        void this.frameCloud(ids,()=>active && current());
      }
      const clearPhoto=this._pointCloudViewerRenderer?.previewGroup(group);
      const refresh=()=>{
        if (!clearPhoto || this._startupDisposed) return;
        if (this.mapillaryViewer?.triggerRerender) this.mapillaryViewer.triggerRerender();
        else this.mapillaryViewer?.resize?.();
      };
      refresh();
      return ()=>{
        active=false;
        if (clearScene) clearScene();
        if (isolate && clearScene && !this._startupDisposed) this.syncSceneOutlines();
        if (clearPhoto) {
          clearPhoto();
          refresh();
        }
      };
    } : undefined;
    const stats=connected && rows.length ? (indices:readonly number[]|undefined,stop:()=>boolean,oriented=false)=>{
      if (!current() || stop()) return Promise.resolve(undefined);
      const base=this._baseAlt,up=this._nudgeZ;
      const union=sizes && indices && indices.length>1 ? members(indices) : undefined;
      const kept=union ? selected.filter(row=>union.has(row)) :
        sizes && indices ? groups[indices[0]] : rows;
      return groupStats(points,kept,base,up,()=>stop() || !current() ||
        !Object.is(this._baseAlt,base) || !Object.is(this._nudgeZ,up),oriented);
    } : undefined;
    return {count:rows.length,total:selected.length,sizes,preview,stats,select:(indices?:readonly number[])=>{
      if (!current() || !rows.length || rows.length===selected.length) return false;
      const union=sizes && indices ? members(indices) : undefined;
      const kept=union ? selected.filter(row=>union.has(row)) : rows;
      if (!kept.length || kept.length===selected.length) return false;
      // Use the same frozen history entry as the brush. No geometry or hide mask changes.
      const stroke=polygon.slice();
      this.lassoSelections.refineScene(points,stroke,kept,'replace');
      this._lassoDepthSnapshot=undefined;
      this.setState({lassoPolygon:stroke,depthReport:undefined,lassoDepth:undefined,lassoDepthPicking:false},()=>{
        if (this.state.lassoPolygon===stroke) this.calculateLassoSelection();
      });
      return true;
    }};
  };

  private toggleLassoMode = () => this._pointCloudTools.toggleLasso();
  private hideLassoPoints = () => this.changeHiddenPoints('hide');
  private previewHiddenPoints = (enabled:boolean) => {
    const session=this.gpuSession, renderer=this._pointCloudViewerRenderer;
    if (!session || !!session.previewHidden===enabled || this._startupDisposed) return;
    const node=session.node;
    if (enabled) {
      if (!node || !renderer?.ready || !session.hiddenRows?.size || session.indexedFocus!=='hide' ||
          session.hideHistory?.points!==this._filteredPointCloudPoints || !this.sceneLassoAvailable() ||
          !node.previewHidden(session.hiddenRows)) return;
      if (!renderer.previewHidden(true)) { node.previewHidden(); return; }
    } else {
      node?.previewHidden();
      renderer?.previewHidden(false);
    }
    session.previewHidden=enabled;
    this.redrawPhoto();
    this.forceUpdate();
  };

  private undoHide = () => this.changeHiddenPoints('undo');
  private redoHide = () => this.changeHiddenPoints('redo');

  private pickLassoSeed = (scene:boolean,finish:(row?:number)=>void) => {
    let seed:number|undefined;
    return this.startRestoreArea(scene,()=>finish(seed),9,'select',false,row=>{seed=row;});
  };

  private startRestoreArea = (scene:boolean,done:(repeat?:boolean)=>void,radius=0,action:'restore'|'select'|'hide'='restore',continuous=false,pick?:(row:number)=>void) => {
    const choice=this.state.depthChoice;
    const filtered=!pick && choice && choice.mode!=='all';
    const restoring=action==='restore';
    let previous=this.state.lassoPolygon;
    const readOperation=():keyof typeof lassoModes=>this.state.lassoSelectionCount==null ? 'replace' : this.state.lassoOperation ?? 'replace';
    let operation=readOperation();
    const session=this.gpuSession, view=session?.view, node=session?.node, cloud=session?.resident;
    let hidden=session?.hiddenRows;
    const points=this._filteredPointCloudPoints;
    const selected=pick ? this.lassoSelections.exportIndices(points,previous) : undefined;
    if (pick && !selected?.length) { done();return; }
    const canvas=this.viewerContainer.current?.querySelector('canvas');
    const host=scene ? view?.container : this.viewerContainer.current?.parentElement;
    const width=scene ? view?.width : canvas?.clientWidth, height=scene ? view?.height : canvas?.clientHeight;
    const photo=()=>this._pointCloudViewerRenderer?.getProjection();
    let projection=scene ? undefined : photo();
    const display=this.state.cloudDisplay, image=this.state.imageId, ground=this._groundMode;
    let camera=scene && view ? JSON.stringify(view.camera.toJSON()) : '';
    if (!session || (restoring ? !session.previewHidden || !hidden?.size : session.previewHidden || !radius) || !view || !node || !cloud || !host || typeof host==='string' ||
        !width || !height || (scene ? view.stationary===false : !projection)) {
      this.showToast(this._owned('Wait for the current point cloud to finish drawing.'),3000);
      done(); return;
    }
    let cancelled=false;
    const current=()=>{
      if (pick && selected!==this.lassoSelections.exportIndices(points,previous)) return false;
      if (cancelled || choice!==this.state.depthChoice || this._startupDisposed || !!session.previewHidden!==restoring || this.gpuSession!==session || this.state.lassoPolygon!==previous ||
          session.node!==node || session.hiddenRows!==hidden || session.resident!==cloud ||
          this._filteredPointCloudPoints!==points || this.state.cloudDisplay!==display || this.state.imageId!==image ||
          this._groundMode!==ground || !this.sceneLassoAvailable() || !this.state.isLassoMode) return false;
      if (scene) return !view.destroyed && view.stationary!==false && view.width===width && view.height===height &&
        camera===JSON.stringify(view.camera.toJSON());
      const live=photo();
      return canvas?.clientWidth===width && canvas.clientHeight===height && !!live && !!projection &&
        live.reference===projection.reference && live.focus===projection.focus && live.excluded===projection.excluded &&
        live.heightMask===projection.heightMask && live.offset===projection.offset &&
        live.viewMatrix===projection.viewMatrix && live.projectionMatrix===projection.projectionMatrix;
    };
    type Preview=import('../features/point-cloud/lassoProjection').BrushPreview;
    const scan=async (polygon:[number,number][],preview?:Preview)=>{
      const valid=()=>current() && (!preview || preview.current());
      const samples:LassoDepthCandidate[]=[], batch:number[]=[];
      let hits:number[]=[];
      let visible:Uint8Array|undefined;
      if (!pick && scene && !restoring && choice?.mode==='surface') {
        let l=width,t=height,r=0,b=0;
        for (const [x,y] of polygon) {
          l=Math.min(l,x-radius);r=Math.max(r,x+radius);t=Math.min(t,y-radius);b=Math.max(b,y+radius);
        }
        visible=await node.visibleMask([[l,t],[r,t],[r,b],[l,b]],valid);
        if (!valid()) return;
        if (!visible) { if (!preview) this.showToast(this._owned('Scene depth unavailable. Selection unchanged.'),3500);return; }
      }
      const capture=filtered || preview || pick ? (index:number,distance:number,x:number,y:number)=>samples.push({index,distance,x,y}) : undefined;
      const brush=radius ? brushProbe(polygon,radius) : undefined;
      const crossings=brush ?? (projection ? lassoCrossings(polygon) : undefined);
      const collect=()=>{
        if (projection) {
          const local=selectLassoIndices(batch.map(i=>points[i]),polygon,restoring ? {...projection,focus:undefined} : projection,
            width,height,geodeticToEnu,capture ? (i,d,x,y)=>{
              if (!ground || points[batch[i]].alt-this._baseAlt+this._nudgeZ<POINT_CLOUD_CONFIG.GROUND_MODE_HEIGHT_M)
                capture(batch[i],d,x,y);
            } : undefined,crossings,i=>batch[i]);
          for (const i of local) if (!ground || points[batch[i]].alt-this._baseAlt+this._nudgeZ <
              POINT_CLOUD_CONFIG.GROUND_MODE_HEIGHT_M) hits.push(batch[i]);
        } else {
          const rows=node.sceneHits(cloud,batch,polygon,undefined,restoring,brush,capture);
          if (!rows) throw Error('Scene projection unavailable');
          hits.push(...rows);
        }
        batch.length=0;
      };
      let start=performance.now();
      for (const row of restoring ? hidden! : selected ?? points.keys()) {
        batch.push(row);
        if (batch.length<4096) continue;
        collect();
        if (performance.now()-start>7) {
          await new Promise<void>(resolve=>setTimeout(resolve,0));
          if (!valid()) return;
          start=performance.now();
        }
      }
      if (batch.length) collect();
      if (!valid()) return;
      const result=filtered ? filterStrokeDepth(samples,polygon,choice,visible) : undefined;
      if (result) {
        if (choice?.mode==='auto' && !result.band && hits.length && action!=='select') {
          if (!preview) this.showToast(this._owned('No depth group found. Choose All to edit every depth.'),3500);return;
        }
        hits=result.indices;
      }
      return {hits,result,samples};
    };
    let cached:{length:number;hits:number[];result:ReturnType<typeof filterStrokeDepth>|undefined}|undefined;
    const release=drawSceneStroke(host,width,height,restoring?'#ff3399':action==='hide'?'#ff806c':'#ffe344',async (polygon,preview)=>{
      let repeat=false;
      try {
        if (!polygon || !current()) return;
        if (pick) {
          const point=polygon[polygon.length-1];
          const data=await scan([point]);
          if (!data || !current()) return;
          let best:LassoDepthCandidate|undefined,offset=Infinity;
          for (const sample of data.samples) {
            const d=(sample.x-point[0])**2+(sample.y-point[1])**2;
            if (d<offset || (d===offset && best && sample.distance<best.distance)) {
              best=sample;
              offset=d;
            }
          }
          if (best) pick(best.index);
          else this.showToast(this._owned('No lasso point near that spot. Try another spot.'),2500);
          return;
        }
        if (preview) {
          cached=undefined;
          const data=await scan(polygon,preview);
          if (!data || !preview.current() || !current()) return;
          const {hits,result,samples}=data;
          cached={length:polygon.length,hits,result};
          const dots:[number,number][]=[];
          let count=0;
          const stride=Math.max(1,Math.ceil(hits.length/3000));
          let j=0;
          for (const sample of samples) {
            // Depth filtering preserves capture order.
            if (sample.index!==hits[j]) continue;
            j++;
            if (action==='select' && operation!=='replace') {
              const selected=this.lassoSelections.containsRow(points,sample.index);
              if (operation==='add' ? selected : !selected) continue;
            }
            if (count++%stride===0 || !dots.length) dots.push([sample.x,sample.y]);
          }
          preview.show(dots,count,restoring?'#ff86be':action==='hide'?'#ff806c':
            operation==='subtract'?'#ff806c':operation==='intersect'?'#d2a3ff':'#ffe344');
          return;
        }
        const data=cached?.length===polygon.length ? cached : await scan(polygon);
        if (!data || !current()) return;
        const {hits,result}=data;
        if (!hits.length) this.showToast(this._owned('No matching points inside the outline.'),2500);
        else if (action==='select') {
          // A brush is a frozen row set, never draw its centerline as a closed polygon.
          while (polygon.length<3) polygon.push(polygon[0]);
          this.lassoSelections.refineScene(points,polygon,hits,operation);
          this._lassoDepthSnapshot=undefined;
          this.setState({depthReport:result?.report,lassoPolygon:polygon,lassoDepth:undefined,lassoDepthPicking:false},()=>{
            if (this.state.lassoPolygon===polygon) this.calculateLassoSelection();
          });
        } else {
          this.changeHiddenPoints(action,hits);
          if (result && session.hiddenRows!==hidden) this.showToast(
            this._owned('{value0} of {value1} lasso points',{value0:String(hits.length),value1:String(result.report.total)}),3000);
        }
        if (continuous && radius>0 && !cancelled && this.gpuSession===session) {
          if (restoring && session.hiddenRows?.size && !session.previewHidden) this.previewHiddenPoints(true);
          repeat=restoring ? !!session.previewHidden && !!session.hiddenRows?.size :
            action==='select' || !hits.length || session.hiddenRows!==hidden;
        }
      } catch (error) {
        console.warn('Cloud stroke unavailable',error);
        if (!preview && current()) this.showToast(this._owned('Unavailable'),3000);
      } finally { if (!cancelled && !preview) done(repeat); }
    },radius,()=>{
      cached=undefined;
      // Undo and redo can change the baseline while waiting for a new stroke.
      if (continuous) {
        previous=this.state.lassoPolygon;
        hidden=session.hiddenRows;
        operation=readOperation();
      }
      if (scene) camera=JSON.stringify(view.camera.toJSON());
      else projection=photo();
      return current();
    },!!radius && !pick);
    return ()=>{cancelled=true;release();};
  };

  private changeHiddenPoints = (action:'hide'|'undo'|'redo'|'restore',strokeRows?:number[]) => {
    const session=this.gpuSession, renderer=this._pointCloudViewerRenderer;
    const points=this._filteredPointCloudPoints;
    const history=session?.hideHistory ?? {points,past:[] as Uint32Array[],future:[] as Uint32Array[]};
    if (history.points!==points) return;
    const stack=action==='undo' ? history.past : history.future;
    const rows=action==='hide' ? strokeRows ?? this.lassoSelections.exportIndices(points,this.state.lassoPolygon)
      : action==='restore' ? strokeRows : stack[stack.length-1];
    const node=session?.node, result=session?.resident?.result;
    if (!node || !session || !result || !renderer?.ready || !rows?.length ||
        !this.sceneLassoAvailable() || !this.state.isLassoMode || this.state.pointCloudSceneFocus ||
        session.view!==this.state.jimuMapView?.view || result!==this._pointCloudAcquisition.result ||
        session.sourceNumber || (session.indexedFocus && session.indexedFocus!=='hide')) return;
    const hidden=new Set(session.hiddenRows);
    const edit=action==='hide' || action==='restore';
    if (action==='restore' && !session.previewHidden) return;
    const changed:number[]=[];
    for (const row of rows) {
      if (!points[row] || result.points[node.originalIndex(row)]!==points[row]) {
        this.showToast(this._owned('Wait for the current point cloud to finish drawing.'),3000);
        return;
      }
      // A history entry stores only changed rows. Toggling it reverses either edit.
      if (edit && hidden.has(row)===(action==='hide')) continue;
      if (!hidden.delete(row)) hidden.add(row);
      if (edit) changed.push(row);
    }
    if (edit && !changed.length) return;
    const excluded=new Set<import('../utils/pointCloudUtils').PointCloudPoint>();
    for (const row of hidden) excluded.add(points[row]);
    if (!(hidden.size ? node.hideRows(hidden) : node.setPhotoIndices())) {
      this.showToast(this._owned('Wait for the current point cloud to finish drawing.'),3000);
      return;
    }
    this.cancelFocusWait();
    session.indexedFocus='hide';
    session.previewHidden=false;
    session.hiddenRows=hidden;
    if (edit) {
      history.future.length=0;
      history.past.push(Uint32Array.from(changed));
      // Repeated restore/hide cycles can now revisit the same rows.
      let retained=0;
      for (let i=history.past.length-1;i>=0;i--) {
        retained+=history.past[i].length;
        if (history.past.length-i>32 || retained>Math.max(4*points.length,65536)) { history.past.splice(0,i+1); break; }
      }
    } else {
      const destination=action==='undo' ? history.future : history.past;
      destination.push(stack.pop()!);
    }
    session.hideHistory=history;
    const destination=action==='undo' ? history.future : history.past;
    const polygon=this.lassoSelections?.crossVisibility?.(points,destination[destination.length-1],action);
    renderer.setPhotoFocus(hidden.size ? {has:point=>!excluded.has(point)} : undefined);
    if (this.state.cloudInspection) this.dismissCloudPoint();
    this.clearLasso('keepRedo');
    this.redrawPhoto();
    if (polygon) this.setState({lassoPolygon:polygon},()=>{
      if (this.state.lassoPolygon===polygon) this.calculateLassoSelection();
    });
  };

  private restoreHiddenPoints = () => {
    if (this.gpuSession?.indexedFocus!=='hide') return;
    this.clearPointCloudSceneFocus();
    this.clearLasso();
  };

  private clearLasso = (mode?:'keepRedo') => {
    if (mode!=='keepRedo') this.lassoSelections?.reset();
    if (this.state.lassoOperation) this.setState({lassoOperation:undefined});
    if (this.state.pointCloudSceneFocus?.mode === "selection") this.clearPointCloudSceneFocus?.();
    this.lassoJob?.abort?.(); this.lassoJob=undefined; this._lassoDepthSnapshot = undefined;
    this.setState({...(this.state.depthReport ? {depthReport:undefined} : {}), ...(this.state.dimLasso ? {dimLasso:false} : {}), lassoPolygon: [], lassoSelectedObjectIds: [], lassoDepth: undefined, lassoDepthPicking: false, lassoSelectionCount: undefined, lassoHeights: undefined });
    this._lasso?.clear();
    this.gpuSession?.node?.setSelection([]);
    if (this._pointCloudViewerRenderer) {
      this._pointCloudViewerRenderer.updateLasso([]);
      if (this.mapillaryViewer) this.mapillaryViewer.resize();
    }
  };

  /** Bind pointer/polygon and map highlight adapters; selected samples remain in React state. */
  private ensureLassoOwner() {
    if (this._lasso) return this._lasso;
    let gestureRevision = 0;
    return this._lasso = new PointCloudLasso<__esri.FeatureLayer, __esri.MapView | __esri.SceneView>({
      startPolygon: point => {
        gestureRevision++;
        this.lassoJob?.abort?.(); this.lassoJob=undefined;
        if (this.lassoSelections?.polygon(this._filteredPointCloudPoints)) {
          this.setState({lassoPolygon:[point]});
          return;
        }
        this._lassoDepthSnapshot = undefined;
        if (this.gpuSession?.resident) {
          this.gpuSession.node?.setSelection([]);
          this.setState({lassoSelectedObjectIds:[]});
        }
        this.setState({ lassoPolygon: [point], lassoDepth: undefined, lassoSelectionCount: undefined, lassoHeights: undefined });
      },
      previewPolygon: lassoPolygon => {
        const preview=this.lassoPreviewRef?.current;
        if (preview) preview.setAttribute('points',lassoPolygon.map(p=>p.join(',')).join(' '));
        else this.setState({ lassoPolygon });
      },
      complete: lassoPolygon => {
        const prior = this.lassoSelections?.polygon(this._filteredPointCloudPoints);
        if (prior && lassoPolygon.length < 3) { this.setState({lassoPolygon:prior}); return; }
        const revision = gestureRevision;
        // Select only after React commits the final polygon.
        this.setState({ lassoPolygon }, () => {
          if (revision === gestureRevision && this.state.isLassoMode !== false) this.calculateLassoSelection();
        });
      },
      readObjectIds: () => this.state.lassoSelectedObjectIds,
      readTarget: () => {
        const view = this.state.jimuMapView?.view, owner = this._pointCloudMapLayer;
        return !this.gpuSession?.resident && view && owner?.view === view && owner.layer ? { view, layer: owner.layer } : null;
      },
      whenLayerView: (view, layer) => view.whenLayerView(layer) as Promise<__esri.FeatureLayerView>,
    });
  }

  /** Forward SVG CSS-pixel pointer events without retaining React events. */
  private releasePhotoDrawing?:()=>void;
  private bindPhotoLasso = (svg:SVGSVGElement|null) => {
    this.releasePhotoDrawing?.();
    this.releasePhotoDrawing=undefined;
    const host=this.viewerContainer.current;
    if (!svg || !host) return;
    this.releasePhotoDrawing=bindCloudDrawing(host,svg,()=>{
      if (this._lasso?.drawing) this.handleLassoCancel();
      this.depthPickToken=undefined;
      if (this._lassoDepthSnapshot) this._lassoDepthSnapshot.zoomed=true;
      if (this.lassoSelections.zoomPhoto()) this.forceUpdate();
    });
  };
  private lassoPreviewRef=React.createRef<SVGPolygonElement>();
  private popupOwner?:{layer:__esri.FeatureLayer;enabled:boolean};
  private syncLassoPopup(dispose=false) {
    const layer=!dispose && this.state.isLassoMode ? this._pointCloudMapLayer?.layer : undefined;
    const prior=this.popupOwner;
    if (prior && prior.layer!==layer) {
      if (!prior.layer.destroyed) prior.layer.popupEnabled=prior.enabled;
      this.popupOwner=undefined;
    }
    if (!layer || layer.destroyed || this.popupOwner) return;
    this.popupOwner={layer,enabled:layer.popupEnabled};
    layer.popupEnabled=false;
    const view=this.state.jimuMapView?.view;
    if (view?.popup?.selectedFeature?.layer===layer) view.closePopup();
  }

  private handleLassoStart = (event: React.PointerEvent<SVGSVGElement>) => this.ensureLassoOwner().start(event);
  private handleLassoMove = (event: React.PointerEvent<SVGSVGElement>) => this._lasso?.move(event);
  private handleLassoEnd = (event: React.PointerEvent<SVGSVGElement>) => this._lasso?.end(event);
  /** Touch cancellation releases capture without completing an unfinished selection. */
  private handleLassoCancel = () => {
    this._lasso?.cancelGesture();
    const prior = this.lassoSelections?.polygon(this._filteredPointCloudPoints);
    if (prior) this.setState({lassoPolygon:prior});
    else this.lassoPreviewRef?.current?.removeAttribute("points");
  };

  /** Highlight only on the current owning view/layer after asynchronous layer-view readiness. */
  private highlightLassoInArcGIS() {
    const session=this.gpuSession;
    if (session?.resident && session.node) {
      // Isolation already draws only the selected points in their normal colors.
      if (session.indexedFocus!=='selection') session.node.setSelection(this.state.lassoSelectedObjectIds);
      return;
    }
    if (session?.resident) return;
    this.ensureLassoOwner().highlight();
  }

  /** Resident slots use the same originalIndex + 1 IDs as preparePointCloudMapGeometry. */
  private pointCloudObjectIds(indices: readonly number[]): number[] {
    const session=this.gpuSession;
    if (session?.resident && session.node) {
      const result=session.resident.result;
      if (result!==this._pointCloudAcquisition.result) return [];
      const ids:number[]=[];
      for (const index of indices) {
        const original=session.node.originalIndex(index);
        if (original>=0 && result.points[original]===this._filteredPointCloudPoints[index]) ids.push(original+1);
      }
      return ids;
    }
    return this._pointCloudMapLayer?.objectIds(indices) || [];
  }

  private _lassoDepthSnapshot?: {
    zoomed?:boolean;
    projection?: import("../features/point-cloud/PointCloudViewerRenderer").PointCloudProjection;
    polygon: State["lassoPolygon"];
    points: PointCloudPoint[];
    candidates: LassoDepthCandidate[];
    width: number;
    height: number;
    indices: number[];
    bounds: LassoDepthRange;
    bins: number[];
    range: LassoDepthRange;
  };

  private lassoJob?:{abort?:()=>void};
  /** Capture the projected lasso once, then refine those same candidates by distance. */
  private calculateLassoSelection = async (range?: LassoDepthRange) => {
    const { lassoPolygon } = this.state;
    const points = this._filteredPointCloudPoints;
    if (lassoPolygon.length < 3) return;

    let snapshot = this._lassoDepthSnapshot;
    if (this.lassoSelections?.restored(points,lassoPolygon)) {
      if (range) return;
      snapshot = this._lassoDepthSnapshot = {
        polygon:lassoPolygon,projection:this._pointCloudViewerRenderer?.getProjection() ?? undefined,points,candidates:[],indices:[],width:0,height:0,bins:[],bounds:[0,0],range:[0,0]
      };
    }
    if (!snapshot || snapshot.polygon !== lassoPolygon || snapshot.points !== points) {
      if (range) return; // A stale slider event must not affect a replacement cloud.
      const projection = this._pointCloudViewerRenderer?.getProjection();
      const canvas = this.viewerContainer.current?.querySelector("canvas");
      if (!projection || !canvas?.clientWidth || !canvas.clientHeight) return;

      let min = Infinity;
      let max = -Infinity;
      const { clientWidth: width, clientHeight: height } = canvas;
      const candidates: LassoDepthCandidate[] = [];
      const indices:number[]=[];
      this.lassoJob?.abort?.();
      const controller=points.length>=50000 && typeof Worker!=='undefined' &&
        typeof AbortController!=='undefined' ? new AbortController() : undefined;
      const job=this.lassoJob=controller ?? {};
      const image=this.state.imageId, display=this.state.cloudDisplay;
      const current=()=>!this._startupDisposed && this.lassoJob===job && this.state.lassoPolygon===lassoPolygon &&
        this._filteredPointCloudPoints===points && this.state.imageId===image &&
        this.state.cloudDisplay===display && this.state.isLassoMode!==false &&
        canvas.clientWidth===width && canvas.clientHeight===height;
      try {
        const packed=controller ? await workerPhotoLasso(points,lassoPolygon,projection,width,height,
          controller.signal,current) : undefined;
        if (controller && !current()) return;
        const crossed=!packed && points.length>4096 ? lassoCrossings(lassoPolygon) : undefined;
        const count=packed ? packed.length/4 : points.length;
        const capture=(index:number,distance:number,x:number,y:number)=>{
          if (!Number.isFinite(distance)) return;
          candidates.push({index,distance,x,y});
          min=Math.min(min,distance);
          max=Math.max(max,distance);
        };
        let startTime=performance.now();
        for (let start=0;start<count;start+=4096) {
          if (start && performance.now()-startTime>=6) {
            await new Promise<void>(resolve=>setTimeout(resolve,0));
            if (!current()) return;
            startTime=performance.now();
          }
          if (packed) {
            const end=Math.min(start+4096,count)*4;
            for (let j=start*4;j<end;j+=4) {
              indices.push(packed[j]);
              capture(packed[j],packed[j+1],packed[j+2],packed[j+3]);
            }
          } else {
            const batch=points.length<=4096 ? points : points.slice(start,start+4096);
            const hits=selectLassoIndices(batch,lassoPolygon,projection,width,height,geodeticToEnu,
              (row,distance,x,y)=>capture(start+row,distance,x,y),crossed,row=>start+row);
            for (const row of hits) indices.push(start+row);
          }
        }
      } finally {
        if (this.lassoJob===job) this.lassoJob=undefined;
      }
      const near = candidates.length ? Math.floor(min * 10) / 10 : 0;
      const far = candidates.length ? Math.ceil(max * 10) / 10 : 0;
      const bounds: LassoDepthRange = [near, far];
      const bins = Array<number>(16).fill(0);
      if (far > near) {
        for (const { distance } of candidates) {
          const bin = Math.min(bins.length - 1, Math.floor((distance - near) / (far - near) * bins.length));
          bins[bin]++;
        }
      }
      snapshot = this._lassoDepthSnapshot = {
        polygon: lassoPolygon, projection, points, candidates, indices, width, height, bounds, bins, range: bounds,
      };
    }

    const {bounds,bins,candidates,indices}=snapshot;
    const choice:DepthChoice=range ? (range===bounds ? {mode:'all'} : {mode:'manual',range})
      : this.state.depthChoice ?? {mode:'all'};
    const filtered=choice.mode==='manual' && candidates.length ? (() => {
      const [lo,hi]=choice.range;
      const rows=candidates.filter(p=>p.distance>=lo && p.distance<=hi).map(p=>p.index);
      return {indices:rows,band:choice.range,report:{mode:choice.mode,range:choice.range,count:rows.length,total:indices.length}};
    })() : choice.mode!=='all' && candidates.length ? filterStrokeDepth(candidates,lassoPolygon,choice) : undefined;
    snapshot.range=filtered?.band ?? bounds;
    const stroke=filtered?.indices ?? indices;
    const selectedIndices = this.lassoSelections?.combine(points,lassoPolygon,stroke,
      this.state.lassoOperation ?? 'replace',snapshot.projection) ?? stroke;
    // Summarize the final photo selection, including points without a scene ID.
    const base = this._baseAlt, up = this._nudgeZ;
    let count = 0, sum = 0, low = Infinity, high = -Infinity;
    for (const index of selectedIndices) {
      const height = points[index].alt - base + up;
      if (!Number.isFinite(height)) continue;
      ++count;
      sum += height;
      low = Math.min(low,height);
      high = Math.max(high,height);
    }
    const objectIds = this.pointCloudObjectIds(selectedIndices);
    this.setState({
      lassoSelectedObjectIds: objectIds,
      lassoSelectionCount: selectedIndices.length,
      lassoHeights: count ? {count,min:low,max:high,mean:sum/count,
        spatial: cancelled => lassoSpatialStats(points,selectedIndices,cancelled),
        distribution: () => lassoHeightDistribution(points,selectedIndices,base,up)
      } : undefined,
      ...(range ? {depthChoice:choice,lassoDepthPicking:false} : {}),
      ...(candidates.length && (filtered || this.state.depthReport) ? {depthReport:filtered?.report} : {}),
      lassoDepth: bounds[1] > bounds[0]
        ? { bounds, ...(filtered ? {mode:filtered.report.mode} : {}), range: snapshot.range, bins, count: stroke.length, total: indices.length }
        : undefined,
    }, () => {
      if (this._lassoDepthSnapshot !== snapshot) return;
      if (this.state.pointCloudSceneFocus?.mode === "selection" && this.gpuSession?.indexedFocus==='selection') {
        const session=this.gpuSession;
        if (session.resident?.result===this._pointCloudAcquisition.result &&
            session.view===this.state.jimuMapView?.view && session.node?.setSelectionFocus(objectIds)) {
          this.setState({pointCloudSceneFocus:{mode:"selection",count:objectIds.length,pending:false}});
        } else this.clearPointCloudSceneFocus();
      } else if (this.state.pointCloudSceneFocus?.mode === "selection") {
        const expression = pointCloudFocusExpression(objectIds) || "1=0";
        if (this._pointCloudFocusExpression !== expression) {
          this._pointCloudFocusExpression = expression;
          this.setState({ pointCloudSceneFocus: { mode: "selection", count: objectIds.length } });
          this.updatePointCloudDisplay();
        }
      }
      if (this._pointCloudViewerRenderer) {
        this._pointCloudViewerRenderer.updateLasso(selectedIndices);
        if (this.mapillaryViewer?.triggerRerender) this.mapillaryViewer.triggerRerender();
        else this.mapillaryViewer?.resize();
      }
      this.highlightLassoInArcGIS();
    });
  };

  private chooseDepth = (depthChoice:DepthChoice,apply:boolean) => {
    const polygon=this.state.lassoPolygon;
    this.setState({depthChoice,lassoDepthPicking:false,depthReport:undefined},()=>{
      if (apply && this.state.lassoDepth && this.state.lassoPolygon===polygon &&
          this._lassoDepthSnapshot?.polygon===polygon) this.calculateLassoSelection();
    });
  };

  private depthPickToken?:object;
  private toggleLassoDepthPick = () => {
    this.depthPickToken=undefined;
    this.setState(state => ({ lassoDepthPicking: !!state.lassoDepth && !state.lassoDepthPicking }));
  };

  private handleLassoDepthPick = async (event: React.PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0 || !event.isPrimary) return;
    const snapshot = this._lassoDepthSnapshot;
    if (!snapshot || snapshot.points !== this._filteredPointCloudPoints || snapshot.polygon !== this.state.lassoPolygon) {
      this.setState({ lassoDepthPicking: false });
      return;
    }
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (event.clientX - rect.left) * snapshot.width / rect.width;
    const y = (event.clientY - rect.top) * snapshot.height / rect.height;
    const token=this.depthPickToken={};
    let candidates=snapshot.candidates;
    if (snapshot.zoomed) {
      const projection=this._pointCloudViewerRenderer?.getProjection();
      if (!projection) return;
      candidates=[];
      const box:[number,number][]=[[x-12,y-12],[x+12,y-12],[x+12,y+12],[x-12,y+12]];
      const target=event.currentTarget;
      let started=performance.now();
      for (let i=0;i<snapshot.indices.length;i+=4096) {
        if (i && performance.now()-started>=6) {
          await new Promise<void>(resolve=>setTimeout(resolve,0));
          if (this.depthPickToken!==token || this._startupDisposed || !this.state.lassoDepthPicking ||
              this._lassoDepthSnapshot!==snapshot || this.state.lassoPolygon!==snapshot.polygon ||
              this._filteredPointCloudPoints!==snapshot.points || !target.isConnected) return;
          const current=target.getBoundingClientRect();
          if (current.width!==rect.width || current.height!==rect.height ||
              current.left!==rect.left || current.top!==rect.top) return;
          started=performance.now();
        }
        const rows=snapshot.indices.slice(i,i+4096);
        selectLassoIndices(rows.map(row=>snapshot.points[row]),box,projection,snapshot.width,snapshot.height,
          geodeticToEnu,(j,distance,x,y)=>candidates.push({index:rows[j],distance,x,y}),undefined,j=>rows[j]);
      }
    }
    const range = pickLassoDepth(candidates, x, y, snapshot.bounds);
    if (!range) {
      this.showToast(this._owned("No lasso point near that spot. Try another spot."), 3000);
      return;
    }
    this.setState({ lassoDepthPicking: false });
    this.calculateLassoSelection(range);
  };

  /** Bind measurement SDK/DOM adapters once; picked samples and tool intent stay in React state. */
  private ensureMeasurementOwner() {
    return this._measurement ??= new PointCloudMeasurement<__esri.Graphic, __esri.GraphicsLayer, __esri.MapView | __esri.SceneView>({
      readView: () => this.state.jimuMapView?.view,
      readViewer: () => this.mapillaryViewer,
      readUnit: () => this.state.measurementUnit,
      readPoints: () => this.state.measurePoints,
      readKept: () => this._pointCloudHits?.retainedMeasurements ?? [],
      readPhotoOffset: () => this._pointCloudViewerRenderer?.photoOffset,
      readPhotoShift: () => this._pointCloudViewerRenderer?.photoVerticalShift ?? 0,
      readLabel: () => this.measureLabelRef.current,
      readCanvas: () => this.viewerContainer.current?.querySelector('canvas') ?? null,
      readPixelRatio: () => window.devicePixelRatio || 1,
      toEnu: geodeticToEnu,
      createLayer: async properties => {
        const [GraphicsLayer] = await loadArcGISJSAPIModules(['esri/layers/GraphicsLayer']);
        return new GraphicsLayer(properties as __esri.GraphicsLayerProperties) as __esri.GraphicsLayer;
      },
      createGraphic: properties => new this.ArcGISModules.Graphic(properties as __esri.GraphicProperties),
      warn: (...args) => console.warn(...args),
    });
  }

  /** Forward map redraw; the owner contains module-load races and preserves viewer/label order. */
  private async updateMeasurementGraphics() { await this.ensureMeasurementOwner().updateMap(); }

  /** Forward viewer restoration after fullscreen/recreation without owning raw GL callbacks here. */
  private updateViewerMeasurementRenderer() { this.ensureMeasurementOwner().syncViewer(); }

  /** Forward confirmed frame changes; acquisition owns follow delay and stale-load invalidation. */
  private checkAndLoadNextPointCloud = (newImageId: string) => this._pointCloudAcquisition.onImage(newImageId);

  /** Export the retained full cloud; the owner preserves calibration reads and download timing. */
  private downloadPointCloud = async (format: "csv" | "ply" | "las" = "csv") => this._pointCloudExport.download(format);

  /** Forward meter half-length; the feature preserves pre-state bearing/width capture. */
  handlePointCloudLengthChange = (newLength: number) => this._pointCloudCrop.changeLength(newLength);

  /** Forward meter half-width; the feature reads bearing/length after map/ring updates. */
  private handlePointCloudWidthChange = (newWidth: number) => this._pointCloudCrop.changeWidth(newWidth);

  /** Bind the ring feature's live geometry and typed SDK factories once. */
  private ensureRingsOwner() {
    return this._rings ??= new PointCloudRings<__esri.Graphic, __esri.GraphicsLayer, __esri.MapView | __esri.SceneView, PointCloudResult>({
      readContext: () => {
        const view = this.state.jimuMapView?.view;
        return { view: view?.type === "3d" ? view : null, result: this._pointCloudAcquisition.result, graphicsReady: !!this.ArcGISModules };
      },
      readGeometry: () => ({
        cameraLon: this._cameraLon, cameraLat: this._cameraLat, nudgeX: this._nudgeX, nudgeY: this._nudgeY,
        area: this.state.cloudArea, length: this.state.pointCloudLength,
        halfWidth: this.state.pointCloudWidth, actualLength: this.state.pointCloudActualLength, actualWidth: this.state.pointCloudActualWidth
      }),
      readBearing: () => this.getStreetBearing(),
      attachLayer: (map, layer) => {
        if(this.state.isViewshedMode)layer.opacity=.45;
        if (this.ArcGISModules?.GroupLayer) this.attachPointCloudLayer(map, layer);
        else if (!map.layers.includes(layer)) map.add(layer);
      },
      detachLayer: (map, layer) => this.ArcGISModules?.GroupLayer ? this.detachPointCloudLayer(map, layer) : map.remove(layer),
      loadFactory: async () => {
        const [GraphicsLayer] = await loadArcGISJSAPIModules(['esri/layers/GraphicsLayer']);
        return properties => new GraphicsLayer((this.ArcGISModules?.GroupLayer
          ? { ...properties, title: this._owned("Distance guides") } : properties) as __esri.GraphicsLayerProperties) as __esri.GraphicsLayer;
      },
      createGraphic: properties => new this.ArcGISModules.Graphic(properties as __esri.GraphicProperties),
      warn: (...args) => console.warn(...args),
    });
  }

  /** Forward the captured meter radius; the owner reads live dimensions after SDK readiness. */
  private async drawConcentricRings(currentRadius: number) { await this.ensureRingsOwner().draw(currentRadius); }

  /**
   * Calculates the direction of the street based on the sequence path.
   * Looks 15 meters ahead to bypass micro-GPS jitter and keep the corridor perfectly straight.
   */
  private getStreetBearing(): number {
    const { imageId } = this.state;
    const sequenceImages = this._pointCloudSequenceContext?.imageId === imageId ? this._pointCloudSequenceContext.points : this.state.sequenceImages;
    return streetBearing(sequenceImages, imageId, this._lastBearing || 0);
  }

  // #endregion POINT CLOUD

  // #region FIELD NOTES

  private readonly FIELD_NOTES_STORAGE_KEY = "mly_field_notes_v1";

  /**
   * Loads persisted field notes from browser LocalStorage into the component state.
   * Triggers map graphic redraws and Mapillary viewer renderer updates upon load.
   */
  private _sharedNotesLayer: __esri.FeatureLayer | null = null;
  private _sharedNotesView: __esri.MapView | __esri.SceneView | null = null;
  private _sharedNotesTimer: ReturnType<typeof setInterval> | null = null;
  private _sharedNotesRevision = 0;
  private _sharedNotesPopupHandle: { remove(): void } | null = null;
  private _noteEditorRevision = 0;
  private _noteAttachmentRevision = 0;
  private _sharedNotesDisposed = false;
  private _sharedNoteSaves = new Set<string>();

  /** Borrow/create the current note group; its owner preserves visibility and load guards. */
  private async ensureFieldNotesGroup(view: __esri.MapView | __esri.SceneView): Promise<__esri.GroupLayer | null> {
    return this._fieldNoteMap.ensureGroup(view);
  }

  /** Release the group from its creating view after stopping the pending note marker. */
  private clearFieldNotesGroup() { this._detectionViewerMarkers?.dispose(); this._detectionViewerMarkers = null; this._workspaceNoteLocation?.cancel(); this._fieldNoteMap.clear(); }

  private readonly loadEnterpriseIdentityManager = async () => {
    const [manager] = await loadArcGISJSAPIModules(['esri/identity/IdentityManager']);
    return manager;
  };

  /** Resolve the configured shared-note service endpoint for the requested read/write operation. */
  private sharedNotesUrl(read = false): string {
    return resolveEnterpriseNotesEndpoint(this.props.config, read);
  }

  /** Detach shared-note layer resources and invalidate view-bound reads before another view can attach them. */
  private clearSharedNotesView() {
    ++this._sharedNotesRevision;
    this._sharedNotesPopupHandle?.remove(); this._sharedNotesPopupHandle = null;
    if (this._sharedNotesTimer) clearInterval(this._sharedNotesTimer);
    this._sharedNotesTimer = null;
    if (this._sharedNotesLayer) {
      this._fieldNoteMap.group?.layers.remove(this._sharedNotesLayer);
      this._sharedNotesView?.map?.remove(this._sharedNotesLayer);
      this._sharedNotesLayer.destroy();
    }
    this._sharedNotesLayer = null; this._sharedNotesView = null;
  }

  /** Synchronize the shared-note source with current configuration and map; guard delayed layer work against replacement. */
  private async syncSharedFieldNotes(force = false) {
    if (this._sharedNotesDisposed) return;
    const view = this.state.jimuMapView?.view;
    let url: string;
    try { url = this.sharedNotesUrl(true); }
    catch (error) { this.clearSharedNotesView(); this.setState({ sharedNotesMessage: (error as Error).message }); return; }
    if (!url || !view?.map || view.destroyed || !this.ArcGISModules?.FeatureLayer) { this.clearSharedNotesView(); return; }
    if (this._sharedNotesView === view && matchesEnterpriseLayerUrl(this._sharedNotesLayer, url) && !this._sharedNotesLayer.destroyed) { if (force) this._sharedNotesLayer.refresh(); return; }
    this.clearSharedNotesView();
    const revision = this._sharedNotesRevision;
    const layer: __esri.FeatureLayer = new this.ArcGISModules.FeatureLayer({
      url, id: "mapillary-shared-field-notes", title: "Enterprise Field Notes", outFields: ["category", "note_text", "image_id", "created_at"], refreshInterval: 0,
      elevationInfo: { mode: "on-the-ground" }, renderer: { type: "simple", symbol: buildNoteSymbol("#35b7c4", view.type === "3d") },
      popupTemplate: { title: this._owned("Enterprise Field Note"), content: [{ type: "fields", fieldInfos: [{ fieldName: "category", label: this._owned("Category") }, { fieldName: "note_text", label: this._owned("Note") }, { fieldName: "created_at", label: this._owned("Created"), format: { dateFormat: "short-date-short-time" } }, { fieldName: "image_id", label: this._owned("Mapillary image") }] }] }
    });
    this._sharedNotesLayer = layer; this._sharedNotesView = view;
    this.setState({ sharedNotesMessage: this._owned("Loading enterprise notes…") });
    try {
      await layer.load();
      if (revision !== this._sharedNotesRevision || this.state.jimuMapView?.view !== view || !view.map || view.destroyed) return;
      if (layer.geometryType !== "point" || !["category", "note_text", "image_id", "created_at"].every(name => layer.fields.some(field => field.name === name))) throw new Error("Enterprise notes layer does not match the documented point-layer schema.");
      const workflow = ["status", "resolution_note"].every(name => layer.fields.some(field => field.name === name));
      if (workflow) {
        layer.outFields = ["*"];
        layer.renderer = {
          type: "unique-value", field: "status", defaultSymbol: { type: "simple-marker", style: "diamond", color: "#35b7c4", size: 12, outline: { color: "white", width: 1 } }, uniqueValueInfos: [
            { value: "open", label: this._owned("Open"), symbol: { type: "simple-marker", style: "diamond", color: "#35b7c4", size: 12 } },
            { value: "in_progress", label: this._owned("In progress"), symbol: { type: "simple-marker", style: "diamond", color: "#f5a623", size: 12 } },
            { value: "completed", label: this._owned("Completed"), symbol: { type: "simple-marker", style: "circle", color: "#05a056", size: 10 } },
            { value: "dismissed", label: this._owned("Dismissed"), symbol: { type: "simple-marker", style: "circle", color: "#888888", size: 10 } }
          ]
        } as any;
        layer.popupTemplate = {
          title: this._owned("Enterprise Field Note"), content: [{
            type: "fields", fieldInfos: [
              { fieldName: "category", label: this._owned("Category") }, { fieldName: "note_text", label: this._owned("Note") },
              { fieldName: "status", label: this._owned("Status") }, { fieldName: "resolution_note", label: this._owned("Resolution") },
              { fieldName: "created_at", label: this._owned("Created"), format: { dateFormat: "short-date-short-time" } }
            ]
          }], actions: [{ type: "button", id: "edit-enterprise-note", title: this._owned("Update note"), className: "esri-icon-edit" }, { type: "button", id: "enterprise-note-attachments", title: this._owned("Attachments"), className: "esri-icon-attachment" }]
        };
      }
      if (layer.popupTemplate) layer.popupTemplate.content = enterprisePopupContent(this._presentation, workflow) as any;
      if (!workflow && layer.capabilities?.data?.supportsAttachment && layer.popupTemplate) layer.popupTemplate.actions?.add({ type: "button", id: "enterprise-note-attachments", title: this._owned("Attachments"), className: "esri-icon-attachment" } as any);
      const group = await this.ensureFieldNotesGroup(view);
      if (!group || revision !== this._sharedNotesRevision || layer.destroyed) return;
      group.layers.add(layer); this.enforceMapillaryLayerOrder(view);
      this.setState({ sharedNotesMessage: this._owned("Enterprise map · updates every 15 seconds") });
      void this.drawFieldNoteGraphics();
      this._sharedNotesTimer = setInterval(() => {
        if (document.visibilityState !== "hidden" && revision === this._sharedNotesRevision && this.state.jimuMapView?.view === view && view.map && !view.destroyed && !layer.destroyed) layer.refresh();
      }, 15000);
    } catch (error) {
      if (revision !== this._sharedNotesRevision) return;
      this.clearSharedNotesView();
      this.setState({ sharedNotesMessage: this._owned("Enterprise notes unavailable. Local notes remain available. Retry or check the layer configuration.") });
      console.warn("[FieldNotes] Shared display failed", error);
    }
  }

  /** Read a bounded Enterprise page only for the open Enterprise list; reject obsolete view/layer responses. */
  private loadEnterpriseNotesPage: EnterpriseNotesLoader = async (offset, signal) => {
    if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
    const view = this.state.jimuMapView?.view;
    const url = this.sharedNotesUrl(true);
    if (!url || !view?.map || view.destroyed || this._sharedNotesDisposed) throw new Error("Enterprise notes are unavailable");
    if (!this._sharedNotesLayer || !matchesEnterpriseLayerUrl(this._sharedNotesLayer, url) || this._sharedNotesView !== view || this._sharedNotesLayer.destroyed) await this.syncSharedFieldNotes();
    const layer = this._sharedNotesLayer, revision = this._sharedNotesRevision;
    if (!layer || layer.destroyed || !matchesEnterpriseLayerUrl(layer, url) || this._sharedNotesView !== view) throw new Error("Enterprise notes are unavailable");
    let writeUrl = "";
    try { writeUrl = this.sharedNotesUrl(); } catch { /* Reading can remain available when editing is not configured. */ }
    return queryEnterpriseNotesPage(layer, writeUrl, offset, signal, () => !this._sharedNotesDisposed && revision === this._sharedNotesRevision && this._sharedNotesLayer === layer && this.state.jimuMapView?.view === view && this.sharedNotesUrl(true) === url);
  };

  private patchSharedFieldNote(id: string, patch: Partial<FieldNote>): Promise<boolean> {
    if (this._sharedNotesDisposed) return Promise.resolve(this.saveFieldNotesToStorage(this.state.fieldNotes.map((note: FieldNote) => note.id === id ? { ...note, ...patch } : note)));
    return new Promise(resolve => this.setState((previous: { fieldNotes: FieldNote[] }) => ({ fieldNotes: previous.fieldNotes.map((note: FieldNote) => note.id === id ? { ...note, ...patch } : note) }), () => {
      const saved = this.saveFieldNotesToStorage(this.state.fieldNotes);
      void this.drawFieldNoteGraphics(); this.updateViewerFieldNoteMarkers(); resolve(saved);
    }));
  }

  /** Publish a local draft to the shared destination, serialize saves per note and record confirmation or retryable failure. */
  private publishFieldNote = async (id: string) => {
    const note = this.state.fieldNotes.find((item: FieldNote) => item.id === id);
    if (!note || this._sharedNoteSaves.has(id) || note.sharedStatus === "shared") return;
    this._sharedNoteSaves.add(id);
    let layer: __esri.FeatureLayer | undefined;
    let loginSnapshot: typeof this._routingLoginView = null;
    try {
      const url = this.sharedNotesUrl();
      if (!this.ArcGISModules?.FeatureLayer) throw new Error("Map services are still initializing. Retry shortly.");
      if (!url) throw new Error("Configure and enable a enterprise notes layer before sharing.");
      if (note.sharedLayerUrl && note.sharedLayerUrl !== url) throw new Error("This note is linked to a different layer. Restore that layer configuration before retrying.");
      if (!Number.isFinite(note.lon) || !Number.isFinite(note.lat) || Math.abs(note.lon) > 180 || Math.abs(note.lat) > 90) throw new Error("The note has invalid coordinates.");
      const globalId = note.sharedGlobalId || `{${crypto.randomUUID()}}`;
      if (!/^\{[0-9a-f-]{36}\}$/i.test(globalId)) throw new Error("Invalid saved note identifier.");
      const durable = await this.patchSharedFieldNote(id, { sharedGlobalId: globalId, sharedLayerUrl: url, sharedStatus: "saving", sharedError: undefined });
      if (!durable) throw new Error("Local storage is full or unavailable. Free browser storage before sharing; the note was not submitted.");
      if (!this.state.isGeneratingRoute) { this.rememberRoutingLoginView(); loginSnapshot = this._routingLoginView; }
      // A separate writer is never added to a map, so a sign-in map rebuild cannot dispose it.
      const writer: __esri.FeatureLayer = new this.ArcGISModules.FeatureLayer({ url });
      layer = writer;
      await writer.load();
      const globalIdField = writer.fields.find(field => field.type === "global-id")?.name;
      if (writer.geometryType !== "point" || !globalIdField || !writer.capabilities?.editing?.supportsGlobalId) throw new Error("The editable layer needs GlobalIDs and support for edits with GlobalIDs. See the setup guide.");
      const attributes = buildEnterpriseNoteAttributes(note, writer.fields, globalIdField, globalId);
      // Check on every retry; server GlobalID uniqueness also protects lost-response races.
      const existing = await writer.queryFeatures({ where: `${globalIdField} = '${globalId}'`, outFields: [writer.objectIdField], returnGeometry: false, num: 1 });
      if (!existing.features.length) {
        if (!writer.capabilities?.operations?.supportsAdd) throw new Error("Your account cannot add notes to this layer.");
        const result = await writer.applyEdits({ addFeatures: [new this.ArcGISModules.Graphic({ geometry: { type: "point", longitude: note.lon, latitude: note.lat, spatialReference: { wkid: 4326 } }, attributes })] }, { globalIdUsed: true });
        const added = result.addFeatureResults?.[0];
        if (!added || added.error) throw new Error(added?.error?.message || "The layer did not confirm the save. Retry safely after checking your connection.");
      }
      const crop = attachmentMetadata(note.note).reference;
      if (crop?.attachmentId) {
        if (!writer.capabilities?.data?.supportsAttachment) throw Error('The note was saved, but image attachments are not enabled on the Enterprise layer. Enable them and retry sharing.');
        const saved = await writer.queryFeatures({ where: `${globalIdField} = '${globalId}'`, outFields: [writer.objectIdField], returnGeometry: false, num: 1 }); const feature = saved.features[0], oid = feature?.attributes[writer.objectIdField]; if (!Number.isFinite(oid)) throw Error('The saved note could not be confirmed for its image attachment.');
        const files = await writer.queryAttachments({ objectIds: [oid] }), name = `detection-${crop.attachmentId}.jpg`;
        if (!files[oid]?.some(file => file.name === name)) { const data = await readDetectionCrop(crop.attachmentId), blob = new Blob([Uint8Array.from(atob(data.split(',')[1]), char => char.charCodeAt(0))], { type: 'image/jpeg' }), form = new FormData(); form.append('attachment', new File([blob], name, { type: 'image/jpeg' })); const added = await writer.addAttachment(feature, form); if (!added || added.error) throw Error('The note was saved, but its image attachment was not confirmed. Retry sharing to check before uploading again.'); }
      }
      await this.patchSharedFieldNote(id, { sharedStatus: "shared", sharedError: undefined });
      this._sharedNotesLayer?.refresh();
      if (!this._sharedNotesDisposed) this.showToast(this._t('appNoteSharedWithYourOrganization'), 3000);
    } catch (error) {
      await this.patchSharedFieldNote(id, { sharedStatus: "failed", sharedError: (error as Error)?.message || "Sharing failed. Retry when connected." });
    } finally {
      layer?.destroy(); this._sharedNoteSaves.delete(id);
      if (loginSnapshot && this._routingLoginView === loginSnapshot && !this._sharedNotesDisposed) {
        const view = this.state.jimuMapView?.view;
        if (view) await this.restoreRoutingLoginView(view);
        if (this._routingLoginExpiry) clearTimeout(this._routingLoginExpiry);
        this._routingLoginExpiry = setTimeout(() => { if (this._routingLoginView === loginSnapshot) this._routingLoginView = null; this._routingLoginExpiry = null; }, 15000);
      }
    }
  };

  private editLocalFieldNote = (id: string) => {
    if (this.state.fieldNoteEditor?.saving) return;
    const note = this.state.fieldNotes.find((item: FieldNote) => item.id === id);
    if (!note || this._sharedNoteSaves.has(id)) return;
    ++this._noteEditorRevision;
    this.setState({ fieldNoteEditor: { key: `local:${id}:${this._noteEditorRevision}`, localId: id, category: note.category, note: note.note, status: note.status || "open", resolutionNote: note.resolutionNote || "" } });
  };

  private cancelFieldNoteEdit = () => {
    if (this.state.fieldNoteEditor?.saving) return;
    ++this._noteEditorRevision; this.setState({ fieldNoteEditor: null });
  };

  private async openSharedFieldNoteEditor(feature: __esri.Graphic | FieldNote) {
    if (this.state.fieldNoteEditor?.saving) return;
    const revision = ++this._noteEditorRevision;
    let writer: __esri.FeatureLayer | undefined;
    let loginSnapshot: typeof this._routingLoginView = null;
    try {
      const url = this.sharedNotesUrl();
      if (!url || !this.ArcGISModules?.FeatureLayer) throw new Error("Enable and configure the enterprise notes layer first.");
      const local = "sharedGlobalId" in feature ? feature as FieldNote : null;
      if (local?.sharedLayerUrl && local.sharedLayerUrl !== url) throw new Error("This note belongs to a different enterprise layer.");
      if (!this.state.isGeneratingRoute) { this.rememberRoutingLoginView(); loginSnapshot = this._routingLoginView; }
      const activeWriter: __esri.FeatureLayer = new this.ArcGISModules.FeatureLayer({ url });
      writer = activeWriter; await activeWriter.load();
      const field = writer.fields.find(item => item.type === "global-id")?.name;
      const globalId = local?.sharedGlobalId || (field && (feature as __esri.Graphic).attributes?.[field]);
      if (!field || !globalId || !/^\{[0-9a-f-]{36}\}$/i.test(globalId)) throw new Error("The selected note has no valid GlobalID. Ensure the read-only view exposes the GlobalID field.");
      if (!writer.capabilities?.operations?.supportsUpdate || !writer.capabilities?.editing?.supportsGlobalId) throw new Error("Your account or this layer does not allow note updates.");
      if (!["status", "resolution_note"].every(name => writer!.fields.some(item => item.name === name))) throw new Error("Add status and resolution_note to the layer using the updated setup guide.");
      const result = await writer.queryFeatures({ where: `${field} = '${globalId}'`, outFields: ["*"], returnGeometry: false, num: 1 });
      const attrs = result.features[0]?.attributes;
      if (!attrs) throw new Error("This note is missing or your account cannot read it.");
      if (revision !== this._noteEditorRevision || this._sharedNotesDisposed) return;
      this.setState({
        fieldNoteEditor: {
          key: `shared:${globalId}:${revision}`, localId: local?.id, globalId, url,
          category: attrs.category || "Other", note: attrs.note_text || "", status: attrs.status || "open", resolutionNote: attrs.resolution_note || "", baseline: { ...attrs }
        }
      });
    } catch (error) { if (revision === this._noteEditorRevision && !this._sharedNotesDisposed) this.showToast((error as Error).message, 6000); }
    finally {
      writer?.destroy();
      if (loginSnapshot && this._routingLoginView === loginSnapshot && !this._sharedNotesDisposed) {
        const view = this.state.jimuMapView?.view; if (view) await this.restoreRoutingLoginView(view);
        if (this._routingLoginExpiry) clearTimeout(this._routingLoginExpiry);
        this._routingLoginExpiry = setTimeout(() => { if (this._routingLoginView === loginSnapshot) this._routingLoginView = null; this._routingLoginExpiry = null; }, 15000);
      }
    }
  }

  /** Persist the active note edit to its local or shared owner and retain actionable feedback when saving fails. */
  private saveFieldNoteEdit = async (values: { category: string; note: string; status: string; resolutionNote: string }) => {
    const editor = this.state.fieldNoteEditor;
    if (!editor || editor.saving) return;
    if (!["open", "in_progress", "completed", "dismissed"].includes(values.status)) return;
    const patch: Partial<FieldNote> = { category: values.category, note: values.note, status: values.status as FieldNote["status"], resolutionNote: values.resolutionNote };
    const revision = this._noteEditorRevision;
    this.setState({ fieldNoteEditor: { ...editor, saving: true, error: undefined } });
    let writer: __esri.FeatureLayer | undefined;
    let loginSnapshot: typeof this._routingLoginView = null;
    try {
      if (editor.globalId) {
        const url = this.sharedNotesUrl();
        if (!url || url !== editor.url) throw new Error("The configured enterprise layer changed. Reopen the note before updating.");
        if (!this.state.isGeneratingRoute) { this.rememberRoutingLoginView(); loginSnapshot = this._routingLoginView; }
        const activeWriter: __esri.FeatureLayer = new this.ArcGISModules.FeatureLayer({ url });
        writer = activeWriter; await activeWriter.load();
        const field = writer.fields.find(item => item.type === "global-id")?.name;
        if (!field || !writer.capabilities?.editing?.supportsGlobalId || !writer.capabilities?.operations?.supportsUpdate) throw new Error("Your account or this layer does not allow note updates.");
        const latest = await writer.queryFeatures({ where: `${field} = '${editor.globalId}'`, outFields: ["*"], returnGeometry: false, num: 1 });
        const attrs = latest.features[0]?.attributes;
        if (!attrs) throw new Error("This note was removed or is no longer accessible.");
        assertEnterpriseNoteUnchanged(attrs, editor.baseline, writer.editFieldsInfo?.editDateField);
        const attributes = buildEnterpriseNoteEditAttributes(values, writer.fields, field, editor.globalId);
        // Attribute-only update: no geometry, author, creation time or deletion is submitted.
        const result = await writer.applyEdits({ updateFeatures: [new this.ArcGISModules.Graphic({ attributes })] }, { globalIdUsed: true });
        const updated = result.updateFeatureResults?.[0];
        if (!updated || updated.error) throw new Error(updated?.error?.message || "The server did not confirm the update. Reopen the note to verify its current status before retrying.");
        const linked = this.state.fieldNotes.filter((note: FieldNote) => note.sharedGlobalId?.toLowerCase() === editor.globalId!.toLowerCase() && note.sharedLayerUrl === url);
        for (const note of linked) await this.patchSharedFieldNote(note.id, patch);
        this._sharedNotesLayer?.refresh();
      } else {
        if (!editor.localId || !this.state.fieldNotes.some((note: FieldNote) => note.id === editor.localId) || this._sharedNoteSaves.has(editor.localId)) throw new Error("This note is currently being shared. Wait before editing.");
        if (!await this.patchSharedFieldNote(editor.localId, patch)) throw new Error("Browser storage is unavailable. Export your notes before refreshing the page.");
      }
      if (revision === this._noteEditorRevision && !this._sharedNotesDisposed) {
        this.setState({ fieldNoteEditor: null }); this.showToast(editor.globalId ? <OwnedMessage source={"Shared note updated."} /> : <OwnedMessage source={"Local note updated. Enterprise record unchanged."} />, 3000);
      }
    } catch (error) {
      if (revision === this._noteEditorRevision && !this._sharedNotesDisposed) this.setState({ fieldNoteEditor: { ...editor, saving: false, error: (error as Error).message } });
    } finally {
      writer?.destroy();
      if (loginSnapshot && this._routingLoginView === loginSnapshot && !this._sharedNotesDisposed) {
        const view = this.state.jimuMapView?.view; if (view) await this.restoreRoutingLoginView(view);
        if (this._routingLoginExpiry) clearTimeout(this._routingLoginExpiry);
        this._routingLoginExpiry = setTimeout(() => { if (this._routingLoginView === loginSnapshot) this._routingLoginView = null; this._routingLoginExpiry = null; }, 15000);
      }
    }
  };

  /** Load attachment metadata for the selected shared note under the current attachment-panel request. */
  private async openFieldNoteAttachments(feature: __esri.Graphic | FieldNote) {
    if (this.state.fieldNoteAttachments?.busy) return;
    const revision = ++this._noteAttachmentRevision;
    let writer: __esri.FeatureLayer | undefined;
    let loginSnapshot: typeof this._routingLoginView = null;
    try {
      const url = this.sharedNotesUrl();
      if (!url || !this.ArcGISModules?.FeatureLayer) throw new Error("Share the note to a configured enterprise layer before adding attachments.");
      const local = "sharedGlobalId" in feature ? feature as FieldNote : null;
      if (local?.sharedLayerUrl && local.sharedLayerUrl !== url) throw new Error("This note belongs to a different enterprise layer.");
      if (!this.state.isGeneratingRoute) { this.rememberRoutingLoginView(); loginSnapshot = this._routingLoginView; }
      const layer: __esri.FeatureLayer = new this.ArcGISModules.FeatureLayer({ url }); writer = layer; await layer.load();
      if (!layer.capabilities?.data?.supportsAttachment) throw new Error("Attachments are not enabled on this layer. Ask your Enterprise administrator to enable them.");
      const field = layer.fields.find(item => item.type === "global-id")?.name;
      const globalId = local?.sharedGlobalId || (field && (feature as __esri.Graphic).attributes?.[field]);
      if (!field || !globalId || !/^\{[0-9a-f-]{36}\}$/i.test(globalId)) throw new Error("The selected note needs a valid GlobalID exposed by the read layer.");
      const result = await layer.queryFeatures({ where: `${field} = '${globalId}'`, outFields: [layer.objectIdField], returnGeometry: false, num: 1 });
      const objectId = result.features[0]?.attributes[layer.objectIdField];
      if (!Number.isFinite(objectId)) throw new Error("This note is missing or your account cannot read it.");
      const attachments = await layer.queryAttachments({ objectIds: [objectId] });
      if (revision === this._noteAttachmentRevision && !this._sharedNotesDisposed) this.setState({ fieldNoteAttachments: { key: `${globalId}:${revision}`, url, globalId, objectId, items: attachments[objectId] || [] } });
    } catch (error) { if (!this._sharedNotesDisposed) this.showToast((error as Error).message, 6000); }
    finally {
      writer?.destroy();
      if (loginSnapshot && this._routingLoginView === loginSnapshot && !this._sharedNotesDisposed) {
        const view = this.state.jimuMapView?.view; if (view) await this.restoreRoutingLoginView(view);
        if (this._routingLoginExpiry) clearTimeout(this._routingLoginExpiry);
        this._routingLoginExpiry = setTimeout(() => { if (this._routingLoginView === loginSnapshot) this._routingLoginView = null; this._routingLoginExpiry = null; }, 15000);
      }
    }
  }

  private closeFieldNoteAttachments = () => {
    if (this.state.fieldNoteAttachments?.busy) return;
    ++this._noteAttachmentRevision; this.setState({ fieldNoteAttachments: null });
  };

  /** Upload the user-selected file to the current shared note, with save feedback and request-ownership checks. */
  private uploadFieldNoteAttachment = async (file?: File, currentImage = false) => {
    const panel: FieldNoteAttachments | null | undefined = this.state.fieldNoteAttachments;
    if (!panel || panel.busy || (!file && !currentImage)) return;
    const revision = this._noteAttachmentRevision;
    const imageId = this.state.imageId; // Capture exactly the image selected when the user clicks.
    this.setState({ fieldNoteAttachments: { ...panel, busy: true, error: undefined, message: undefined } });
    let writer: __esri.FeatureLayer | undefined;
    let loginSnapshot: typeof this._routingLoginView = null;
    try {
      if (this.sharedNotesUrl() !== panel.url) throw new Error("The enterprise layer changed. Reopen attachments before uploading.");
      if (!this.state.isGeneratingRoute) { this.rememberRoutingLoginView(); loginSnapshot = this._routingLoginView; }
      const layer: __esri.FeatureLayer = new this.ArcGISModules.FeatureLayer({ url: panel.url });
      writer = layer;
      const items = await uploadEnterpriseNoteAttachment(layer, panel, () => currentImage
        ? prepareCurrentImageAttachment(imageId, selectedId => this.fetchMapillaryJson(`${GRAPH_API.BASE}/${encodeURIComponent(selectedId)}?fields=thumb_2048_url`, this.accessToken), fetch)
        : file);
      if (revision === this._noteAttachmentRevision && !this._sharedNotesDisposed) this.setState({ fieldNoteAttachments: { ...panel, items, busy: false, message: "Attachment added." } });
      this._sharedNotesLayer?.refresh();
    } catch (error) {
      if (revision === this._noteAttachmentRevision && !this._sharedNotesDisposed) this.setState({ fieldNoteAttachments: { ...panel, busy: false, error: `${(error as Error).message} Reopen attachments to check whether the file arrived before uploading again.` } });
    } finally {
      writer?.destroy();
      if (loginSnapshot && this._routingLoginView === loginSnapshot && !this._sharedNotesDisposed) {
        const view = this.state.jimuMapView?.view; if (view) await this.restoreRoutingLoginView(view);
        if (this._routingLoginExpiry) clearTimeout(this._routingLoginExpiry);
        this._routingLoginExpiry = setTimeout(() => { if (this._routingLoginView === loginSnapshot) this._routingLoginView = null; this._routingLoginExpiry = null; }, 15000);
      }
    }
  };

  private downloadFieldNoteAttachment = async (id: number) => {
    const panel: FieldNoteAttachments | null | undefined = this.state.fieldNoteAttachments;
    if (!panel || panel.busy || !panel.items.some(item => item.id === id)) return;
    try {
      const [request] = await loadArcGISJSAPIModules(["esri/request"]);
      const response = await request(`${panel.url}/${panel.objectId}/attachments/${id}`, { responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a"); link.href = url; link.download = panel.items.find(item => item.id === id)?.name || "attachment"; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) { if (!this._sharedNotesDisposed) this.showToast(this._t('appAttachmentDownloadFailedCheckYourAccessOrConnection'), 5000); }
  };

  /** Restore via the existing storage helper, then refresh both note renderers after state commits. */
  private loadFieldNotesFromStorage() { this._localNoteCollection.load(); }

  /**
   * Persists the current array of field notes to browser LocalStorage.
   * @param notes Array of field note objects to be serialized.
   */
  private saveFieldNotesToStorage(notes: FieldNote[]) {
    return persistLocalNotes(this.FIELD_NOTES_STORAGE_KEY, notes);
  }

  /**
   * Toggles annotation mode on/off.
   * When active, clicks on the map are intercepted to create new field notes.
   */
  private toggleAnnotationMode = () => this._fieldNoteDraft.toggle();
  /**
   * Draws one projected marker at the selected map location
   * while the field note form is open.
   * The marker uses an orange/amber color and continuously pulses
   * smoothly to indicate the pending note location without replacing SDK symbols.
   * Supports both 2D and 3D map views. In 3D mode, the marker can
   * optionally be placed at the specified altitude.
   * @param lon - Longitude of the selected location
   * @param lat - Latitude of the selected location
   * @param alt - Optional altitude/elevation for 3D views
   */
  private drawPendingNoteGraphic(lon: number, lat: number, alt?: number) {
    const view = this.state.jimuMapView?.view;
    if (!view || !this.ArcGISModules) return;

    this.clearPendingNoteGraphic();

    const is3D = view.type === "3d";

    const geom: any = {
      type: "point",
      longitude: lon,
      latitude: lat,
      spatialReference: { wkid: 4326 },
    };
    if (is3D && alt !== undefined) {
      geom.z = alt;
      geom.hasZ = true;
    }

    const host = view.container as HTMLElement;
    if (!host?.appendChild) return;
    this._pendingNoteMarker = new PendingNoteMarker({
      createElement: () => document.createElement("div"),
      createPoint: geometry => new this.ArcGISModules.Point(geometry),
      now: () => performance.now(),
      requestFrame: callback => requestAnimationFrame(callback),
      cancelFrame: handle => cancelAnimationFrame(handle),
      isVisible: () => (this._fieldNoteMap.group?.visible ?? this._fieldNoteMap.visible) !== false,
    });
    this._pendingNoteMarker.start(view, host, geom);
  }

  /** Release the pending overlay and animation before closing the form or replacing its map. */
  private clearPendingNoteGraphic() {
    this._pendingNoteMarker?.stop();
    this._pendingNoteMarker = null;
  }

  /**
   * Handles map clicks while in annotation mode.
   * Triggers ripple feedback, drops temporary pin, and opens note modal.
   * @param lon Longitude of the clicked point (WGS84).
   * @param lat Latitude of the clicked point (WGS84).
   * @param alt Optional altitude in meters (from 3D point cloud or terrain).
   */
  private handleAnnotationMapClick = (lon: number, lat: number, alt?: number) => this._fieldNoteDraft.open(lon, lat, alt);
  /**
   * Submits and saves a pending field note to state, LocalStorage, and 2D/3D renderers.
   * @param category Selected category for the note.
   * @param note Optional description or comment text.
   */
  private submitFieldNote = (category: string, note: string, share = false) => this._fieldNoteDraft.submit(category, note, share);
  /**
   * Cancels the currently pending field note creation and closes the entry modal.
   */
  private cancelPendingFieldNote = () => { const pending = this.state.pendingFieldNote; if (pending?.attachmentId) void deleteDetectionCrop(pending.attachmentId).catch(() => { }); this._fieldNoteDraft.cancel(); };
  /**
   * Deletes a field note by its unique identifier and synchronizes state, storage, and graphics.
   * @param id Unique identifier of the note to remove.
   */
  private deleteFieldNote = (id: string) => this._localNoteCollection.remove(id);
  /**
   * Clears local notes by persisting an empty array and refreshing map/viewer graphics.
   * The existing button owns confirmation; Enterprise notes remain unchanged.
   */
  private clearAllFieldNotes = () => this._localNoteCollection.clear();  /**
   * Centers the ArcGIS map on the selected note and opens its native popup.
   * @param note The target field note to focus.
   */
  private focusFieldNote = (note: FieldNote) => {
    if (!validDetectionNoteLocation(note)) return;
    ++this._mapClickRevision;
    this._focusedViewerNote = this.state.fieldNotes.some(item => item.id === note.id) ? null : note;
    this.updateViewerFieldNoteMarkers();
    const view = this.state.jimuMapView?.view;
    if (!view) return;
    // Selection is a transient highlight; it never creates a saved local copy.
    void this._fieldNoteMap.focusNote(note)
      .catch(() => this.showToast(this._owned('Selected note marker could not be displayed. Try Show on map again.')));
    this.navigateMapView(view, { center: [note.lon, note.lat], zoom: Math.max(view.zoom, 18) }, { animate: true, duration: 600 });

  };

  /** Open the linked capture through normal image navigation, using its camera position. */
  private openFieldNoteImage = async (note: FieldNote) => {
    const imageId = note.imageId;
    if (!imageId || imageId === this.state.imageId) return;
    const click = ++this._mapClickRevision;
    const selection = this._selectionRequestId;
    const view = this.state.jimuMapView?.view;
    const current = () => click === this._mapClickRevision && selection === this._selectionRequestId &&
      this.state.jimuMapView?.view === view && !view?.destroyed && this.props.state !== 'CLOSED' && this.props.visible !== false;
    try {
      const knownSequence = this._liveSequenceFrames.find(imageId) && this._liveSequenceFrames.sequenceId;
      const image = knownSequence ? { id: imageId, sequence: knownSequence } :
        await this.fetchMapillaryJson(`${GRAPH_API.BASE}/${encodeURIComponent(imageId)}?fields=id,sequence`, this.accessToken);
      if (!current()) return;
      if (!image?.sequence || String(image.id) !== imageId) throw new Error('Linked image unavailable.');
      this._focusedViewerNote = this.state.fieldNotes.some(item => item.id === note.id) ? null : note;
      await this.loadSequenceById(image.sequence, imageId);
    } catch {
      if (current()) this.showToast(this._owned('The linked image could not be opened.'));
    }
  };

  /**
   * Renders all stored field notes as diamond-shaped graphic markers on the ArcGIS map view.
   * Orange diamonds denote manual entries, while green diamonds indicate AI detections.
   */
  private async drawFieldNoteGraphics() { await this._fieldNoteMap.draw(); await this._fieldNoteMap.drawWorkspace(); }

  /** Receive only authorized loaded results; the notes feature owns auth/search. */
  private updateWorkspaceMapNotes = (notes: FieldNote[], categories: readonly { name: string; color: string }[], workspaceName: string) => {
    if (this._focusedViewerNote?.workspace && !notes.some(note => note.id === this._focusedViewerNote!.id)) { this._focusedViewerNote = null; this.updateViewerFieldNoteMarkers(); }
    void this._fieldNoteMap.setWorkspaceNotes(notes, categories, workspaceName)
      .catch(() => this.showToast(this._owned('Workspace markers could not be displayed. Refresh contributions to retry.')));
    this.syncMapLegendLayer();
  };

  /**
   * Synchronizes and renders field notes in the Mapillary panoramic/perspective viewer.
   * Uses a custom WebGL renderer (field-notes-renderer) instead of DOM SimpleMarkers
   * to ensure proper 3D positioning, distance scaling, and alignment with Point Cloud data.
   */
  private detectionNoteReference(note: FieldNote) {
    const saved = attachmentMetadata(note.note).reference; if (saved?.detectionId) return saved;
    if (note.source !== 'mapillary-detection' || !note.detectionId || String(note.imageId) !== String(this.state.imageId) || this._detectionImageData?.imageId !== String(note.imageId)) return null;
    const det = this._detectionImageData.data?.data?.find((item: any) => String(item.id) === String(note.detectionId));
    const bounds = det?.geometry ? detectionThumbnailBounds(decodeAndNormalizeGeometry(det.geometry)) : undefined;
    return bounds ? { imageId: String(note.imageId), detectionId: note.detectionId, bounds } : null;
  }
  /** Refresh viewer note markers from current note/image state without transferring map-layer ownership. */
  private updateViewerFieldNoteMarkers = () => {
    if (!this.mapillaryViewer) return;

    // Cleanup: Disable Mapillary's built-in MarkerComponent to prevent conflicts
    try {
      const markerComponent = this.mapillaryViewer.getComponent("marker");
      if (markerComponent) markerComponent.removeAll();
    } catch (e) { }

    this._detectionViewerMarkers?.dispose(); this._detectionViewerMarkers = null;
    const markerNotes = this._focusedViewerNote ? [...this.state.fieldNotes, this._focusedViewerNote] : this.state.fieldNotes;
    const anchored = markerNotes.map(note => ({ note, ref: this.detectionNoteReference(note) })).filter(item => item.ref && item.ref.imageId === String(this.state.imageId));
    if (anchored.length && this.viewerContainer.current) this._detectionViewerMarkers = new PanoramaDetectionLabels(this.mapillaryViewer, this.viewerContainer.current, anchored.map(item => ({ id: item.note.id, text: '', marker: true, point: [item.ref!.bounds.x + item.ref!.bounds.width / 2, item.ref!.bounds.y + item.ref!.bounds.height / 2] })), true);
    const relevant = (selectViewerFieldNotes(this.state.fieldNotes, this.state.sequenceImages, this.state.imageId, FIELD_NOTE_CONFIG.VIEWER_MAX_DIST_M, distanceMeters) ?? []).filter(note => note.source !== 'mapillary-detection' && !this.detectionNoteReference(note));

    if (relevant.length === 0) {
      if ((this as any)._fieldNotesRendererActive) {
        try {
          this.mapillaryViewer.removeCustomRenderer("field-notes-renderer");
        } catch (e) { }
        (this as any)._fieldNotesRendererActive = false;
        (this as any)._fieldNotesViewerRenderer = null;
        this.mapillaryViewer.resize();
      }
      return;
    }

    if (!(this as any)._fieldNotesRendererActive) {
      this.addFieldNotesViewerRenderer(relevant);
    } else if ((this as any)._fieldNotesViewerRenderer) {
      (this as any)._fieldNotesViewerRenderer.updatePositions(relevant);
      this.mapillaryViewer.resize();
    }
  };

  /**
   * Attaches a custom MapillaryJS WebGL renderer that draws 3D diamond-shaped field note markers.
   * Employs Manhattan-distance fragment shaping, perspective size scaling, and geodetic-to-ENU projection.
   * @param relevantNotes Array of field notes within the viewing threshold.
   */
  private addFieldNotesViewerRenderer(relevantNotes: any[]) {
    if (!this.mapillaryViewer) return;

    const renderer: any = createFieldNoteViewerRenderer(relevantNotes, {
      getRelevantNotesOnReference: () => {
        return selectViewerFieldNotes(this.state.fieldNotes, this.state.sequenceImages, this.state.imageId, 60, distanceMeters)?.filter(note => note.source !== 'mapillary-detection' && !this.detectionNoteReference(note));
      },
      getPointCloudVisible: () => this.state.pointCloudVisible,
      getBaseAltitude: () => this._baseAlt,
      getPixelRatio: () => window.devicePixelRatio || 1,
      project: geodeticToEnu,
    });

    try {
      this.mapillaryViewer.addCustomRenderer(renderer);
      (this as any)._fieldNotesRendererActive = true;
      (this as any)._fieldNotesViewerRenderer = renderer;
      this.mapillaryViewer.resize();
    } catch (e) {
      console.warn("Could not attach field notes renderer:", e);
    }
  }

  /**
   * Exports all recorded field notes as a 3D GeoJSON FeatureCollection file.
   * Preserves longitude, latitude, and altitude [lon, lat, alt] coordinates.
   */
  private exportFieldNotes = () => this._fieldNoteFiles.export();
  /**
   * Imports field notes from an external GeoJSON file.
   * Parses 3D coordinates (coordinates[2]) or properties.alt, skips duplicates by ID,
   * and updates application state, storage, and renderers.
   * @param file The GeoJSON file selected by the user.
   */
  private importFieldNotesFile = (file: File) => this._fieldNoteFiles.import(file);
  // #endregion FIELD NOTES

  // #region SOLAR & SHADOW MODELING

  /** Keep the map-layer lifetime independent from viewer rendering and native lighting resources. */
  private ensureSolarMapOverlay(): SolarMapOverlay<__esri.GraphicsLayer, __esri.MapView | __esri.SceneView> {
    return this._solarMapOverlay ??= new SolarMapOverlay();
  }
  /** Bind solar-mode transitions to React scheduling and existing tool/resource owners. */
  private readonly _solarModeHost: SolarModeHost = {
    enabled: () => this.props.config.enableSolar === true,
    setState: (updater, callback) => this.setState(updater, callback),
    active: () => this.state.isSolarMode,
    clearMeasurement: () => this.clearMeasurement(),
    clearSight: () => this.clearSight(),
    clearViewshed: () => this.clearViewshed(),
    clearLasso: () => this.clearLasso(),
    notifyEnabled: () => this.showToast(this._t('appSolarModelingEnabledSunPositionComputedFromPhotoMetadata'), 3000),
    update: () => this.updateSolarGraphics(),
    clear: () => this.clearSolarGraphics(),
  };

  /** Toggle solar presentation through the feature while retaining React updater/callback timing. */
  private toggleSolarMode = () => toggleSolarMode(this._solarModeHost);

  /** Removes both the ArcGIS shadow lines and the WebGL Sun */
  private clearSolarGraphics = () => {
    const solarView = this.ensureSolarMapOverlay().clear(this.state.jimuMapView?.view);
    this._solarViewer?.detach(this.mapillaryViewer);

    this._solarSceneLighting?.restore(solarView);
  };

  /** Bind solar modeling to live context, localized feedback and existing resource owners. */
  private readonly _solarModelHost: SolarModelHost<__esri.GraphicsLayer, __esri.MapView | __esri.SceneView> = {
    enabled: () => this.props.config.enableSolar === true,
    state: () => this.state,
    overlay: () => this.ensureSolarMapOverlay(),
    notify: reason => reason === 'missing-timestamp'
      ? this.showToast(this._t('appCannotModelSolarDataImageIsMissingATimestamp'), 3000)
      : this.showToast(this._t('appSunWasBelowTheHorizonWhenThisPhotoWas'), 4000),
    clearPhotoSun: () => this._solarViewer?.detach(this.mapillaryViewer),
    currentPhoto: id => {
      const frame = this._liveSequenceFrames?.current;
      return frame?.id === id && frame.captured_at ? frame : undefined;
    },
    loadModules: ids => loadArcGISJSAPIModules(ids),
    graphic: () => this.ArcGISModules.Graphic,
    viewerSun: sun => this.ensureSolarViewerOwner().update(this.mapillaryViewer, sun.azimuth, sun.altitude),
    sceneLighting: (view, date, current) => this.ensureSolarSceneLighting().update(view as any, date, current),
  };

  /** Update solar modeling through its feature workflow and existing resource owners. */
  private updateSolarGraphics = () => updateSolarModel(this._solarModelHost);

  /** Bind viewer rendering dependencies once; sun position is supplied by solar modeling. */
  private ensureSolarViewerOwner(): SolarViewerRenderer {
    return this._solarViewer ??= new SolarViewerRenderer(() => RenderPass.Opaque, () => window.devicePixelRatio || 1);
  }

  /** Keep native lighting and delayed ShadowCast creation under one resource owner. */
  private ensureSolarSceneLighting(): SolarSceneLighting {
    return this._solarSceneLighting ??= new SolarSceneLighting(
      () => loadArcGISJSAPIModules(["esri/widgets/ShadowCast/ShadowCastViewModel"]),
      error => console.error("ShadowCast settings error:", error),
      source => this._presentation.text(source),
    );
  }
  // #endregion SOLAR & SHADOW MODELING

  // #region ELEVATION PROFILE
  /** Bind profile mode to React, route readiness, localized feedback and existing cone drawing. */
  private readonly _profileModeHost: ProfileModeHost = {
    enabled: () => this.props.config.enableElevationProfile === true,
    active: () => this.state.isElevationProfileActive,
    setActive: (active, callback) => this.setState({ isElevationProfileActive: active }, callback),
    resetRouteFailure: () => { this._fullRouteFailure = ''; },
    update: () => this.updateElevationProfile(),
    complete: () => !!this._liveSequenceFrames.complete,
    notify: complete => { if (!complete) this.showToast(<OwnedMessage source={"Loading route for elevation profile…"} />, 2500); },
    clear: () => this.clearElevationProfile(),
    state: () => this.state,
    coneLength: () => this.coneLengths[this.zoomStepIndex],
    coneSpread: () => this.coneSpreads[this.zoomStepIndex],
    bearing: () => this._lastBearing,
    clearCone: () => this.clearConeGraphics(),
    drawCone: (lon, lat, bearing, length, spread) => this.drawCone(lon, lat, bearing, length, spread),
  };

  /** Toggle the profile and redraw its current cone through the elevation feature. */
  private toggleElevationProfile = () => toggleProfileMode(this._profileModeHost);

  private clearElevationProfile = () => {
    this._fullRouteTask?.controller.abort(); this._fullRouteTask = null;
    if (!this._liveSequenceFrames.complete && this.state.sequenceId) this._liveSequenceFrames.setLocal(this.state.sequenceId, this._liveSequenceFrames.local);
    if (this.state.sequenceRouteLoading) this.setState({ sequenceRouteLoading: false, sequenceRouteProgress: undefined });
    this._elevationProfile?.clear(this.state.jimuMapView?.view);
  };

  /** Bind SDK factories once; profile resources and pending updates belong to this owner. */
  private ensureElevationProfileOwner(): ElevationProfileController {
    this._elevationProfile ??= new ElevationProfileController(
      ids => loadArcGISJSAPIModules(ids), () => this.ArcGISModules.Graphic, () => this._profileFlowHost, this._presentation
    );
    return this._elevationProfile;
  }

  /** Bind route preparation to live context and the existing profile resource owner. */
  private readonly _sequenceProfileHost: SequenceProfileHost<__esri.MapView | __esri.SceneView> = {
    state: () => this.state,
    enabled: () => this.props.config.enableElevationProfile === true,
    complete: () => this._liveSequenceFrames.complete,
    ensureRoute: () => this.ensureFullSequenceRoute(),
    clear: () => this.clearElevationProfile(),
    disable: () => this.setState({ isElevationProfileActive: false }),
    notifyInsufficientRoute: () => this.showToast(this._t('appThisSequenceNeedsAtLeastTwoLocatedImagesFor'), 3000),
    notifyUnavailable: () => this.showToast(this._t('appElevationProfileUnavailable'), 4000),
    update: (view, images, current) => this.ensureElevationProfileOwner().update(view, images, current),
    indicator: () => this.updateProfileIndicator(),
    warn: error => console.warn("[Mapillary profile] Could not generate the current sequence profile:", error),
  };

  /** Prepare the current sequence route and delegate profile generation to the elevation feature. */
  private updateElevationProfile = () => updateSequenceProfile(this._sequenceProfileHost);

  /** Forward the current frame to the elevation chart's presentation module. */
  private updateProfileIndicator = () => {
    const confirmed = this.state.isElevationProfileActive && this._profileConfirmedViewer === this.mapillaryViewer &&
      this._profileConfirmedImageId === String(this.state.imageId) ? this._profileConfirmedImageId : null;
    this._elevationProfile?.track(confirmed);
  };
  // #endregion ELEVATION PROFILE

  // #region Playback Management
  /**
   * Bypasses 403 Forbidden frames.
   * When Mapillary natively halts on a dead image, this function takes over,
   * loops forward until it finds a healthy image, and resumes native playback.
   */
  private _playbackRecoveryTask: { owner: AbortController | null; promise: Promise<void> } | null = null;
  private forceSkipNext = async () => {
    const owner = this._selectionAbort;
    if (this._playbackRecoveryTask?.owner === owner) return this._playbackRecoveryTask.promise;
    const entry = { owner, promise: skipUnavailableSequenceFrames(this._playbackRecoveryHost) };
    this._playbackRecoveryTask = entry;
    try { await entry.promise; } finally { if (this._playbackRecoveryTask === entry) this._playbackRecoveryTask = null; }
  };

  /** Stop native playback and future recovery candidates, then refresh paused nearby imagery. */
  private stopSafePlayback = () => {
    stopSequencePlayback(this._playbackRecoveryHost);
  };

  /** Bind live playback intent and viewer readers once; recovery snapshots sequence data per attempt. */
  private readonly _playbackRecoveryHost: PlaybackRecoveryHost = {
    getState: () => ({ sequenceImages: this.state.sequenceImages, imageId: this.state.imageId, sequenceId: this.state.sequenceId, recoveryKey: this._selectionAbort }),
    getOrderedImages: async () => {
      const id = this.state.sequenceId, signal = this._selectionAbort?.signal;
      if (!id || !signal) return [];
      const ids = await this._sequenceDemand.ids(id, signal);
      return ids.map(imageId => ({ id: imageId }));
    },
    getViewer: () => this.mapillaryViewer,
    isPaused: () => this._userPaused,
    setPaused: paused => {
      this._userPaused = paused;
      this.setState(state => state.imagePlaybackActive === !paused ? null : { imagePlaybackActive: !paused });
      this._places?.controller.sync();
      this._backgroundRequests?.setLimit(paused ? 2 : 1);
    },
    refreshNearbyAfterPause: () => this.refreshNearbyAfterPause(),
    warn: (...args) => console.warn(...args),
  };
  //#endregion Playback Management

  private readonly _arcGISModuleInitialization = new ArcGISModuleInitialization({
    ready: () => !!this.ArcGISModules?.VectorTileLayer,
    load: ids => loadArcGISJSAPIModules(ids),
    publish: modules => {
      this.ArcGISModules = modules;
      if (this._minimapRequested) this.syncMinimapMount();
    },
    loaded: () => this.log("ArcGIS API modules loaded"),
  });

  /** Share lazy SDK initialization; callers retain their existing post-await lifecycle guards. */
  private ensureArcGISModules(): Promise<void> {
    return this._arcGISModuleInitialization.ensure();
  }

  private dismissIntro = () => {
    if (this._introDismissTimer !== null) clearTimeout(this._introDismissTimer);
    this._introDismissTimer = null;
    this.setState({ showIntro: false });
  };

  /**
   * Initialize SDK dependencies, preset coverage and deferred sprite catalogs for this widget instance.
   * Check the startup revision after awaits so unmount cannot be followed by late listener, layer or DOM attachment.
   * Mapillary JS is imported by the bundle; it is not fetched from a CDN here.
   */
  async componentDidMount() {
    if (this._sceneTrial === 'sceneOnly') { this.syncSequenceDiagnostics(); return; }
    this.observeIconTiles?.();
    const startup = mountWidget(this.widgetStartupHost());
    const revision = this._startupRevision;
    await startup;
    if (!this._startupDisposed && revision === this._startupRevision && this.state?.showIntro) {
      this.checkFiltersLoaded();
    }
  }

  /** Bind live startup slots and concrete host operations without creating another startup revision or abort owner. */
  private widgetStartupHost(): WidgetStartupHost {
    const widget = this;
    return {
      get introDismissTimer() { return widget._introDismissTimer; },
      set introDismissTimer(value) { widget._introDismissTimer = value; },
      get overrideStyleSheet() { return widget._overrideStyleSheet; },
      set overrideStyleSheet(value) { widget._overrideStyleSheet = value; },
      get sequenceVisibilityChange() { return widget._sequenceVisibilityChange; },
      get spritePreloadTimer() { return widget._spritePreloadTimer; },
      set spritePreloadTimer(value) { widget._spritePreloadTimer = value; },
      get startupAbort() { return widget._startupAbort; },
      set startupAbort(value) { widget._startupAbort = value; },
      get startupDisposed() { return widget._startupDisposed; },
      set startupDisposed(value) { widget._startupDisposed = value; },
      get startupRevision() { return widget._startupRevision; },
      set startupRevision(value) { widget._startupRevision = value; },
      ensureAlwaysOnCoverageLayer: (...args) => this.ensureAlwaysOnCoverageLayer(...args),
      ensureArcGISModules: (...args) => this.ensureArcGISModules(...args),
      getUserIdFromUsername: (...args) => this.getUserIdFromUsername(...args),
      get handleFullscreenChange() { return widget.handleFullscreenChange; },
      get handleNudgeKeyDown() { return widget.handleNudgeKeyDown; },
      get handleNudgeKeyUp() { return widget.handleNudgeKeyUp; },
      get handleWindowResize() { return widget.handleWindowResize; },
      initMapillaryLayer: (...args) => this.initMapillaryLayer(...args),
      initMapillaryObjectsLayer: (...args) => this.initMapillaryObjectsLayer(...args),
      initMapillaryTrafficSignsLayer: (...args) => this.initMapillaryTrafficSignsLayer(...args),
      initializePlacesLifecycle: (...args) => this.initializePlacesLifecycle(...args),
      installCoverageAlignmentDiagnostic: (...args) => this.installCoverageAlignmentDiagnostic(...args),
      loadFieldNotesFromStorage: (...args) => this.loadFieldNotesFromStorage(...args),
      log: (...args) => this.log(...args),
      get viewer() { return widget.mapillaryViewer; },
      preloadObjectOptions: (...args) => this.preloadObjectOptions(...args),
      preloadTrafficSignOptions: (...args) => this.preloadTrafficSignOptions(...args),
      get resizeObserver() { return widget.resizeObserver; },
      set resizeObserver(value) { widget.resizeObserver = value; },
      restoreSequenceCache: (...args) => this.restoreSequenceCache(...args),
      applyPresets: presets => this.setState(presets),
      setCreator: username => this.setState({ turboFilterUsername: username }),
      enableNativeCoverage: () => this.setState({ turboModeActive: true }),
      syncMapLegendLayer: (...args) => this.syncMapLegendLayer(...args),
      syncSequenceDiagnostics: (...args) => this.syncSequenceDiagnostics(...args),
      syncSharedFieldNotes: (...args) => this.syncSharedFieldNotes(...args),
      get tooltipDiv() { return widget.tooltipDiv; },
      set tooltipDiv(value) { widget.tooltipDiv = value; },
      updateOrganizationName: (...args) => this.updateOrganizationName(...args),
      get config() { return widget.props.config; },
      container: () => this.viewerContainer.current,
      overrideStyles,
    };
  }

  /** Selection updates touch tile filters only; frame playback within one sequence does no style work. */
  private updateNativeSequenceSelection() {
    if (!this.state.turboModeActive) return;
    if (this.state.isLoading || this._imageryOpeningRequest != null) { this._nativeSequenceSelection.cancelPending('selected'); return; }
    this._nativeSequenceSelection.select(this.state.selectedSequenceId || this.state.sequenceId || null);
  }

  /**
   * Reconcile feature demand and configuration changes with the currently active view and viewer.
   * Handle close/reopen, fullscreen resize observation and background-work priority without owning feature implementation details.
   */
  // React may commit the portal before the active view or SDK is available.
  // Only start once per mount, including while view.when() is pending.
  private syncMinimapMount(previouslyVisible?: boolean) {
    const { isFullscreen, showMinimap, jimuMapView } = this.state;
    const container = this.minimapContainer.current;
    if (isFullscreen && previouslyVisible && !showMinimap) {
      if (this.minimapRotationTimer != null) clearTimeout(this.minimapRotationTimer);
      this.minimapRotationTimer = null;
      this._directionHighlight?.detachMinimap();
    }
    if (!isFullscreen || !showMinimap || !container || !jimuMapView?.view?.map || !this.ArcGISModules) return;
    if (this._minimapMount?.container === container && this._minimapMount.owner === jimuMapView) {
      if (previouslyVisible === false && this._minimapReady) {
        // Reuse the view and respect manual pan, zoom and follow preferences.
        this.updateMinimapTracking();
        this._directionHighlight?.syncMinimap();
      }
      return;
    }
    void this.createMinimap();
  }

  componentDidUpdate(prevProps: AllWidgetProps<any>, prevState: State) {
    if(this.tomography?.active && (!this.state.pointCloudVisible ||
       (!this.state.cloudGpu && this.state.cloudDisplay.target!=='photo'))){
      this.tomography.reset();
      this.mapillaryViewer?.triggerRerender?.();
    }
    if(prevState.cloudGpu && !this.state.cloudGpu && this.state.cloudDisplay?.nearGround && this.state.cloudDisplay.target!=='photo')
      this.changeCloudDisplay({nearGround:false});
    if(prevState.cloudGpu && !this.state.cloudGpu && this.state.cloudDisplay?.liveFocus)
      this.changeCloudDisplay({liveFocus:false});
    if(prevState.imagePlaybackActive && !this.state.imagePlaybackActive)
      this._pointCloudAcquisition?.settlePlayback?.();
    if(prevState.isViewshedMode!==this.state.isViewshedMode)
      this._rings?.setSubdued?.(!!this.state.isViewshedMode);
    if(this.pendingImageObserver || (this.state.isViewshedMode && !prevState.isViewshedMode))
      this.syncInitialObserver(!!prevState.isViewshedMode);
    if(prevState.isViewshedMode!==this.state.isViewshedMode || prevState.imageId!==this.state.imageId){
      this.photoAngles=undefined;
      if(this.state.isViewshedMode)this.redrawPhoto?.();
    }
    if(this.objectForms?.enabled && !this.objectForms.active){
      this.objectForms.reset();
      if(!this.state.cloudDisplay.enhancedMode)this.objectForms.enabled=false;
    }
    this.syncObstacles?.();
    this.syncObjectDetections?.();
    this.projectObserver?.();this.projectObject?.();
    this.syncLassoPopup();
    this.syncSceneOutlines();
    this.syncPhotoOutlines();
    if ((prevState.dimLasso || this.state.dimLasso) &&
        (prevState.dimLasso !== this.state.dimLasso || prevState.isLassoMode !== this.state.isLassoMode ||
         !!prevState.lassoSelectionCount !== !!this.state.lassoSelectionCount ||
         !!prevState.lassoSelectedObjectIds.length !== !!this.state.lassoSelectedObjectIds.length ||
         prevState.pointCloudSceneFocus?.mode !== this.state.pointCloudSceneFocus?.mode)) {
      this.applyCloudAppearance(false,false);
      this.redrawPhoto();
    }
    if (this.state.cloudInspection && (!this.state.pointCloudVisible || this.state.pointCloudPrevious ||
        this.state.pointCloudLoading || this.state.imageId!==this.state.cloudInspection.imageId ||
        prevState.jimuMapView?.view!==this.state.jimuMapView?.view || prevState.cloudGpu!==this.state.cloudGpu ||
        prevState.pointCloudSceneFocus!==this.state.pointCloudSceneFocus)) this.dismissCloudPoint();
    if (this.state.cloudGpu) {
      if (this.gpuSession && this.gpuSession.view!==this.state.jimuMapView?.view) this.stopGpu();
      if (!this.gpuSupported(true)) this.changeCloudGpu(false);
      else if (prevState.isLassoMode!==this.state.isLassoMode || prevState.isMeasureMode!==this.state.isMeasureMode ||
          prevState.isSightMode!==this.state.isSightMode || prevState.isViewshedMode!==this.state.isViewshedMode) {
        this.updatePointCloudDisplay();
        if (this.state.isLassoMode) this.markGpuPoint(-1);
      }
    } else if (this.state.cloudAuto && (prevState.cloudDisplay?.heightRange !== this.state.cloudDisplay?.heightRange ||
        prevState.pointCloudGroundMode !== this.state.pointCloudGroundMode ||
        prevState.pointCloudSceneFocus !== this.state.pointCloudSceneFocus ||
        prevState.isMeasureMode !== this.state.isMeasureMode || prevState.isLassoMode !== this.state.isLassoMode ||
        prevState.isSightMode !== this.state.isSightMode || prevState.isViewshedMode !== this.state.isViewshedMode ||
        prevState.cloudDisplay?.target !== this.state.cloudDisplay?.target ||
        prevState.cloudDisplay?.comparing !== this.state.cloudDisplay?.comparing ||
        prevState.pointCloudColorMode !== this.state.pointCloudColorMode)) {
      const owner = this._pointCloudMapLayer;
      if (owner?.updating) void owner.pending.then(() => {
        if (this._pointCloudMapLayer === owner) this.resumeCloudGpu();
      });
      else queueMicrotask(this.resumeCloudGpu);
    }
    if (this.state.coverageRestore && (prevState.imageId !== this.state.imageId ||
        (prevState.pointCloudVisible && !this.state.pointCloudVisible))) this.setState({coverageRestore:undefined});
    if(prevState.pointCloudFollowImages!==this.state.pointCloudFollowImages || prevState.imageId!==this.state.imageId){
      this.alignedImage=undefined;this.livePose=undefined;
      if(prevState.pointCloudFollowImages!==this.state.pointCloudFollowImages){
        this.cancelPhotoAlignment?.();
        if(!this.state.pointCloudFollowImages && this._pointCloudViewerRenderer?.ready)
          this._pointCloudViewerRenderer.prepareReplacementAlignment?.(this.alignPhoto);
      }
      if(this.state.pointCloudFollowImages && this._pointCloudViewerRenderer?.photoOffset)
        this._pointCloudViewerRenderer.setPhotoOffset(undefined);
      if(this.state.pointCloudVisible)this.mapillaryViewer?.triggerRerender?.();
    }
    if(!this.state.cloudGpu || !this.state.pointCloudVisible || prevState.jimuMapView?.view!==this.state.jimuMapView?.view){
      this.chase?.stop();this.livePose=undefined;
    }
    if (prevState.imageId !== this.state.imageId || this.state.pointCloudPrevious) {
      if (this.state.pointCloudSceneFocus?.mode === 'photo' || this.gpuSession?.indexedFocus==='selection' || this.gpuSession?.indexedFocus==='hide') this.clearPointCloudSceneFocus();
      this.cancelPhotoAlignment?.();
      this.photoPending = false;
      if (this._pointCloudViewerRenderer?.photoOffset && this._pointCloudViewerRenderer.setPhotoOffset(undefined)) this.redrawPhoto();
    } else if (this.photoPending && !this.state.pointCloudLoading) this.alignPhoto();
    if (this.stopPhotoPreview && (prevState.imageId !== this.state.imageId || this.state.pointCloudLoading ||
        this.state.pointCloudPrevious || prevState.jimuMapView?.view !== this.state.jimuMapView?.view ||
        prevState.pointCloudSceneFocus?.clusterKey !== this.state.pointCloudSceneFocus?.clusterKey)) this.stopPhotoPreview();
    if (this._sceneTrial === 'sceneOnly') {
      if (prevProps.id !== this.props.id) this._sequenceDiagnostics.clear(prevProps.id);
      if (prevProps.id !== this.props.id || prevProps.state !== this.props.state) this.syncSequenceDiagnostics();
      return;
    }
    if (prevState.jimuMapView?.view !== this.state.jimuMapView?.view) this._sequenceDiagnostics?.viewChanged?.();
    if (prevState.widgetTheme !== this.state.widgetTheme ||
        prevProps.config.widgetTheme !== this.props.config.widgetTheme ||
        prevProps.config.allowUserThemeChoice !== this.props.config.allowUserThemeChoice) {
      const theme = this.getWidgetTheme();
      if (this.tooltipDiv) appearance.applyWidgetThemeVariables(this.tooltipDiv, theme);
      this.nerfSiteLayer?.hoverPreview?.setTheme(theme);
      this.nerfPlayer?.setTheme(theme);
    }
    if (this._minimapRequested) {
      if (!prevState.showMinimap && this.state.showMinimap && this._minimapMount?.failed) {
        this._minimapMount = undefined;
      }
      this.syncMinimapMount(prevState.showMinimap);
      if (this.state.showMinimap && (!prevState.showMinimap || prevState.sequenceId !== this.state.sequenceId)) {
        this.selectMinimapSequence?.(this.state.sequenceId ?? null);
      }
    }
    reconcileWidgetUpdate(prevProps, prevState, this.widgetUpdateHost());
    if (prevProps.config !== this.props.config || prevState.jimuMapView !== this.state.jimuMapView ||
        prevProps.state !== this.props.state || prevProps.visible !== this.props.visible ||
        prevState.nerfHidden !== this.state.nerfHidden) this.syncNerfSite();
  }

  /** Bind live update inputs, UI commits and feature operations while retaining concrete resource ownership. */
  private widgetUpdateHost(): WidgetUpdateHost<__esri.MapView | __esri.SceneView, JimuMapView> {
    const widget = this;
    return {
      get backgroundRequests() { return widget._backgroundRequests; },
      get coverageAnalysisCurrent() { return widget._coverageAnalysis.currentCheck; },
      get detectionLayers() { return widget._detectionLayers; },
      get imageryOpeningRequest() { return widget._imageryOpeningRequest; },
      get nearbyDemandVisible() { return widget._nearbyDemandVisible; },
      set nearbyDemandVisible(value) { widget._nearbyDemandVisible = value; },
      get nearbyDiscovery() { return widget._nearbyDiscovery; },
      get nearbyPointerInside() { return widget._nearbyPointerInside; },
      set nearbyPointerInside(value) { widget._nearbyPointerInside = value; },
      get placesVectorLayer() { return widget._placesVectorLayer; },
      get routeGeneration() { return widget._routeGeneration; },
      translate: (...args) => this._t(...args),
      announceNearbyFrames: (...args) => this.announceNearbyFrames(...args),
      cancelCaptureRouteGeneration: (...args) => this.cancelCaptureRouteGeneration(...args),
      cancelCoverageAnalysis: (...args) => this.cancelCoverageAnalysis(...args),
      claimCurrentImagePresentation: (...args) => this.claimCurrentImagePresentation(...args),
      cleanupWidgetEnvironment: (...args) => this.cleanupWidgetEnvironment(...args),
      clearElevationProfile: (...args) => this.clearElevationProfile(...args),
      clearSolarGraphics: (...args) => this.clearSolarGraphics(...args),
      get debouncedTurboFilter() { return widget.debouncedTurboFilter; },
      disableTurboCoverageLayer: (...args) => this.disableTurboCoverageLayer(...args),
      drawFieldNoteGraphics: (...args) => this.drawFieldNoteGraphics(...args),
      enableTurboCoverageLayer: (...args) => this.enableTurboCoverageLayer(...args),
      getTurboOrganizationId: (...args) => this.getTurboOrganizationId(...args),
      getUserIdFromUsername: (...args) => this.getUserIdFromUsername(...args),
      initMapillaryLayer: (...args) => this.initMapillaryLayer(...args),
      initMapillaryObjectsLayer: (...args) => this.initMapillaryObjectsLayer(...args),
      initMapillaryTrafficSignsLayer: (...args) => this.initMapillaryTrafficSignsLayer(...args),
      log: (...args) => this.log(...args),
      get mapillaryObjectsLayer() { return widget.mapillaryObjectsLayer; },
      get mapillaryTrafficSignsLayer() { return widget.mapillaryTrafficSignsLayer; },
      get mapillaryVTLayer() { return widget.mapillaryVTLayer; },
      get viewer() { return widget.mapillaryViewer; },
      nearbyPanelVisible: (...args) => this.nearbyPanelVisible(...args),
      onActiveViewChange: (...args) => this.onActiveViewChange(...args),
      get props() { return widget.props; },
      refreshNearbyAfterPause: (...args) => this.refreshNearbyAfterPause(...args),
      resetOrganizationSelection: (...args) => this.resetOrganizationSelection(...args),
      get resizeObserver() { return widget.resizeObserver; },
      set resizeObserver(value) { widget.resizeObserver = value; },
      scheduleOrganizationName: (...args) => this.scheduleOrganizationName(...args),
      restoreReopenState: (patch, after) => this.setState(patch, after),
      setSolarInactive: () => this.setState({ isSolarMode: false }),
      setElevationInactive: () => this.setState({ isElevationProfileActive: false }),
      setOrganization: (value, after) => this.setState({ turboFilterOrganization: value }, after),
      setCreator: (value, after) => this.setState({ turboFilterUsername: value }, after),
      setStartDate: (value, after) => this.setState({ turboFilterStartDate: value }, after),
      setEndDate: (value, after) => this.setState({ turboFilterEndDate: value }, after),
      setTravelMethod: (value, after) => this.setState({ turboFilterOnFoot: value }, after),
      setPanorama: (value, after) => this.setState({ turboFilterIsPano: value }, after),
      setColorByDate: (value, after) => this.setState({ turboColorByDate: value }, after),
      showToast: (...args) => this.showToast(...args),
      get state() { return widget.state; },
      syncMapLegendLayer: (...args) => this.syncMapLegendLayer(...args),
      syncPlaces: (...args) => this.syncPlaces(...args),
      syncSceneTerrain: (...args) => this.syncSceneTerrain(...args),
      syncSequenceDiagnostics: (...args) => this.syncSequenceDiagnostics(...args),
      syncSharedFieldNotes: (...args) => this.syncSharedFieldNotes(...args),
      toggleMapillaryObjects: (...args) => this.toggleMapillaryObjects(...args),
      toggleMapillaryTrafficSigns: (...args) => this.toggleMapillaryTrafficSigns(...args),
      updateElevationProfile: (...args) => this.updateElevationProfile(...args),
      updateNativeSequenceSelection: (...args) => this.updateNativeSequenceSelection(...args),
      updatePointCloudDisplay: (...args) => this.updatePointCloudDisplay(...args),
      updateProfileIndicator: (...args) => this.updateProfileIndicator(...args),
      container: () => this.viewerContainer.current,
      placesSourceKey,
      organizationFilterId,
    };
  }

  /** Invalidate startup before teardown, abort its work and release its deferred timers and injected stylesheet. */
  private disposeStartupResources() {
    disposeWidgetStartup(this.widgetStartupHost());
  }

  /**
   * Invalidate startup and feature owners before removing instance listeners, observers and shared-map presentation.
   * This is the final teardown path; minimize/close cleanup is handled separately.
   */
  componentWillUnmount() {
    this.vegetationRequest?.controller.abort();
    this.obstacleAnalysis?.dispose();
    this.poses?.clear();this.chase?.stop();
    this.tomography?.reset();
    this.cloudScan?.reset();
    this.semanticController?.dispose();
    this.lassoJob?.abort?.(); this.lassoJob=undefined;
    this.syncLassoPopup(true);
    this.photoOutlineWatch?.remove();
    this.sceneOutlines?.remove();
    this.sceneOutlines=undefined;
    this.stopGpu?.();
    if (this.compareTimer !== undefined) clearTimeout(this.compareTimer);
    this._fullscreenTransition = undefined;
    this._turboTileCache.clear();
    this._tileWorker?.clear();
    if (this._sceneTrial === 'sceneOnly') { this.clearSequenceDiagnostics(); return; }
    this.disposeStartupResources();
    this.releaseIconObserver?.();
    this._minimapRequested = false;
    if (this._minimapMount || this.minimapView) this.destroyMinimap(false);
    this._directionDiscovery?.cancel();
    this.releasePanoramaHeadingRenderer();
    this.clearNerfSite();
    this._explorerLayerControls?.clear();
    this._explorerLayerControls = null;
    unmountWidget(this.widgetTeardownHost());
  }

  private getWidgetTheme(): appearance.WidgetTheme {
    const config = this.props.config;
    return appearance.resolveWidgetTheme(config.widgetTheme,
      appearance.canSelectVisitorTheme(config.allowUserThemeChoice), this.state.widgetTheme);
  }

  private nerfSiteLayer?: {
    view: __esri.MapView | __esri.SceneView;
    map: __esri.SceneView["map"];
    layer: __esri.GraphicsLayer;
    sites: readonly NerfCatalogSite[];
    signature: string;
    cancelThumbnails: (() => void)[];
    orderHandle?: { remove(): void };
    hoverPreview?: ReturnType<typeof attachNerfHoverPreview>;
    previewContent?: HTMLElement;
  };

  private nerfPlayer?: ReturnType<typeof openNerfPlayer>;
  private closeNerfChoices?: () => void;

  private clearNerfSite() {
    this.closeNerfChoices?.();
    this.nerfPlayer?.close();
    const owner = this.nerfSiteLayer;
    this.nerfSiteLayer = undefined;
    if (!owner) return;
    if (owner.previewContent && !owner.view.destroyed && owner.view.popup?.content === owner.previewContent) owner.view.closePopup();
    owner.cancelThumbnails.forEach(cancel => cancel());
    owner.orderHandle?.remove();
    owner.hoverPreview?.remove();
    owner.map.remove(owner.layer);
    owner.layer.destroy();
  }

  private syncNerfSite() {
    const view = this.state.jimuMapView?.view;
    const config = this.props.config;
    if (!config.enableNerfSite || (this.canToggleNerf() && this.state.nerfHidden)) {
      if (this.nerfSiteLayer) this.clearNerfSite();
      return;
    }
    const saved = configuredNerfSite(config);
    const savedSlug = saved ? new URL(saved.url).searchParams.get("nerf") : null;
    const matchesSaved = (site: NerfCatalogSite) => !!savedSlug && !!site.url &&
      new URL(site.url).searchParams.get("nerf") === savedSlug;
    const sites = nerfCatalog.map(site => saved && matchesSaved(site)
      ? { ...site, ...saved, url: site.url, video: saved.video ?? site.video, thumbnail: saved.thumbnail ?? site.thumbnail }
      : site);
    if (saved && !nerfCatalog.some(matchesSaved)) sites.push({ ...saved, relatedIds: nerfRelatedImageIds(saved.url) });
    const modules = this.ArcGISModules;
    if (!view || view.destroyed || !view.map || !sites.length || !modules ||
        this.props.state === "CLOSED" || this.props.visible === false) {
      this.clearNerfSite();
      return;
    }
    sites.sort((left, right) => Number(!!left.foreground) - Number(!!right.foreground));
    const signature = JSON.stringify(sites);
    if (this.nerfSiteLayer?.view === view && this.nerfSiteLayer.map === view.map && this.nerfSiteLayer.signature === signature) return;
    this.clearNerfSite();

    const { GraphicsLayer, Graphic, Point } = modules;
    const scene = view.type === "3d";
    const layer = new GraphicsLayer({ id: `mapillary-nerf-site-${this.props.id}`, title: this._owned("Mapillary NeRF"), popupEnabled: false,
      ...(scene ? { elevationInfo: { mode: "relative-to-scene", offset: 3, unit: "meters" } } : {}),
    }) as __esri.GraphicsLayer;
    const symbol = (href?: string) => scene ? {
      type: "point-3d",
      symbolLayers: [{
        type: "icon", size: 26,
        resource: href ? { href } : { primitive: "circle" },
        ...(href ? {} : { material: { color: "#247b54" }, outline: { color: "#e4f6ed", size: 2 } }),
      }],
    } : href
      ? { type: "picture-marker", url: href, width: 26, height: 26 }
      : { type: "simple-marker", style: "circle", size: 14, color: "#247b54",
          outline: { color: "#e4f6ed", width: 2 } };
    const owner: NonNullable<typeof this.nerfSiteLayer> = {
      view, map: view.map, layer, sites, signature, cancelThumbnails: [],
    };
    this.nerfSiteLayer = owner;
    sites.forEach((site, index) => {
      const marker = new Graphic({
        geometry: new Point({ longitude: site.longitude, latitude: site.latitude, spatialReference: { wkid: 4326 } }),
        symbol: symbol(),
        attributes: { nerfSiteIndex: index, nerfForeground: site.foreground === true },
      }) as __esri.Graphic;
      layer.add(marker);
      if (site.thumbnail) owner.cancelThumbnails.push(loadNerfMarkerThumbnail(site.thumbnail, href => {
        if (this.nerfSiteLayer === owner && !view.destroyed) marker.symbol = symbol(href) as unknown as __esri.Graphic["symbol"];
      }));
    });
    owner.map.add(layer);
    owner.hoverPreview = attachNerfHoverPreview(view, layer, sites, this._owned, this.getWidgetTheme());
    let orderQueued = false;
    owner.orderHandle = owner.map.layers.on("change", () => {
      if (orderQueued) return;
      orderQueued = true;
      // Coverage, the active sequence, and the selection pulse can reorder in one update.
      queueMicrotask(() => {
        orderQueued = false;
        if (this.nerfSiteLayer !== owner || view.destroyed || view.map !== owner.map) return;
        const layers = owner.map.layers.toArray();
        const index = layers.indexOf(layer);
        // Keep all NeRF layers above the operational layers without competing with other widget instances.
        if (index >= 0 && layers.slice(index + 1).some(item => !item.id.startsWith("mapillary-nerf-site-"))) {
          owner.map.reorder(layer, layers.length - 1);
        }
      });
    });

  }

  private openNerfSite(view: __esri.MapView | __esri.SceneView, graphic: __esri.Graphic,
    overlapping: readonly __esri.Graphic[] = []): boolean {
    const owner = this.nerfSiteLayer;
    if (!owner || owner.view !== view || graphic.layer !== owner.layer || !owner.layer.visible || view.destroyed) return false;
    const site = owner.sites[graphic.attributes?.nerfSiteIndex];
    if (!site) return false;
    const choices = overlapping.filter(marker => marker.layer === owner.layer &&
      owner.sites[marker.attributes?.nerfSiteIndex]);
    if (choices.length > 1) {
      this.closeNerfChoices?.();
      this.closeNerfChoices = showNerfMarkerChoices(
        choices.map(marker => owner.sites[marker.attributes.nerfSiteIndex]), this._owned,
        index => { if (this.nerfSiteLayer === owner) this.openNerfSite(view, choices[index]); },
        () => { this.closeNerfChoices = undefined; }, this.getWidgetTheme());
      return true;
    }
    if (site.video) {
      this.nerfPlayer?.close();
      const relatedIds = site.relatedIds;
      this.nerfPlayer = openNerfPlayer({
        ...site,
        video: site.video,
        loadRelated: this.accessToken && relatedIds.length ? signal =>
          fetchNerfRelatedImages(relatedIds, this.accessToken, signal) : undefined,
        loadNearby: this.accessToken ? signal =>
          findNerfNearbyImages(site.latitude, site.longitude, this.accessToken, signal) : undefined,
        onNearbyImage: image => {
          if (this.nerfSiteLayer !== owner || view.destroyed || this.state.jimuMapView?.view !== view) return;
          void this.loadSequenceById(image.sequence, image.id).catch(error => this.log("Could not open nearby NeRF imagery", error));
        },
      }, this._owned,
        () => { this.nerfPlayer = undefined; }, this.getWidgetTheme());
      return true;
    }
    const content = document.createElement("div");
    if (site.thumbnail) {
      const image = document.createElement("img");
      image.alt = "";
      image.referrerPolicy = "no-referrer";
      image.style.cssText = "display:block;width:100%;max-height:180px;object-fit:cover;border-radius:8px;margin-bottom:10px";
      image.onerror = () => image.remove();
      image.src = site.thumbnail;
      content.append(image);
    }
    const link = document.createElement("a");
    link.textContent = this._owned("Open 360° on Mapillary");
    if (!site.url) return false;
    link.href = site.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    content.append(link);
    const heading = document.createElement("h3");
    heading.textContent = site.title;
    content.prepend(heading);
    owner.previewContent = content;
    void Promise.resolve(view.openPopup({ title: this._owned("Mapillary NeRF"), content,
      location: graphic.geometry as __esri.Point })).catch(error => this.log("Could not open the NeRF preview", error));
    return true;
  }

  /** Reattach enabled detection coverage and legend presentation to the newly active ArcGIS view. */
  private restoreMapillaryFeatureLayersForView(jmv: JimuMapView) {
    this.syncNerfSite();
    this.syncMapLegendLayer();
    const view = jmv.view;
    this.syncExplorerLayerControls(view);
    if (this.state.trafficSignsActive) void this.syncMapFeatureCoverage("signs");

    if (this.state.objectsActive) void this.syncMapFeatureCoverage("objects");
    this.syncDetectionLayerAvailability();

  }

  /** Bind restoration operations for this committed view without starting work while binding. */
  private activeViewStartupHost(view: __esri.MapView | __esri.SceneView, jmv: JimuMapView): ActiveViewStartupHost<__esri.MapView | __esri.SceneView> {
    return {
      restored: () => this._sharedStateRestoreComplete,
      flying: () => this._isFlyInActive,
      currentView: () => this.state.jimuMapView?.view,
      goTo: (target, options) => view.goTo(target as any, options),
      modules: () => this.ensureArcGISModules(),
      camera: () => this.restoreRoutingLoginView(view),
      attachCoverage: () => this.ensureAlwaysOnCoverageLayer(),
      coverage: () => this.enableTurboCoverageLayer(),
      graphics: () => this.restoreMapGraphics(),
      places: () => this.syncPlaces(),
      optionalTools: () => {
        if (this._pointCloudAcquisition.result && this.state.pointCloudVisible) {
          if (view.type === "3d") this.renderPointCloudMapLayer(true);
          else this.clearPointCloud(true);
        }
        if (this.state.isSightMode && view.type === "3d") void this.ensureSightOwner().activate();
        if (this.state.isMeasureMode && (this.state.measurePoints.length || this._pointCloudHits.retainedMeasurements.length)) void this.updateMeasurementGraphics();
        if (this.state.isElevationProfileActive) void this.updateElevationProfile();
        void this.syncSharedFieldNotes();
      },
      featureLayers: () => this.restoreMapillaryFeatureLayersForView(jmv),
      finishPresentation: () => {
        const image = this._liveSequenceFrames.current || this._liveSequenceFrames.find(this.state.imageId);
        if (view.type === "3d" && image && String(image.id) === String(this.state.imageId))
          this.drawCone(image.lon, image.lat, this._lastBearing || 0, this.coneLengths[this.zoomStepIndex], this.coneSpreads[this.zoomStepIndex]);
        this.updateUrlWithCurrentImage(this.state.imageId ?? undefined);
      },
      stationary: () => this._stationaryUrlBindings.bind(view),
      warn: (message, error) => console.warn(message, error),
    };
  }

  /** Bind existing feature owners to transfer phases; binding itself performs no cleanup. */
  private activeViewTransferHost(): ActiveViewTransferHost<__esri.MapView | __esri.SceneView> {
    return {
      beforeTransfer: view => {
        if (this._routeGeneration.pending && (view !== this.state.jimuMapView?.view || !this._routeGeneration.current())) this.cancelCaptureRouteGeneration();
        this._hoverPreviewStatus?.clear();
        this._coverageAlignmentDiagnostic?.clearHover();
      },
      terrain: view => this.syncSceneTerrain(view),
      resetStartup: () => {
        this._sharedStartupImageId = null; this._sharedStartupBearing = null;
        this._startupUrlParameters ??= readSharedLinkParameters();
        this._isFlyInActive = false;
      },
      tools: view => {
        this.cancelFocusWait?.();
        this._pointCloudAdaptiveDisplay?.dispose();
        this._lasso?.clear();
        this._viewshed?.onViewChange(view);
        this._sight?.onViewChange(view);
        this._measurement?.onViewChange(view);
        this._pointCloudAcquisition.cancel('view-transfer');
        this.highlightPointCloudMapSelection(null);
        this._pointCloudMapLayer?.invalidate();
        this._rings?.onViewChange(view);
      },
      detachInteractions: () => {
        this._pendingCoverageHover?.clear();
        this._coverageHoverResume?.dispose(); this._coverageHoverResume = null; this._coverageHoverHandler = null;
        ++this._mapClickRevision;
        if (this.mapClickHandle) {
          try {
            this.mapClickHandle.remove();
          } catch (e) { }
          this.mapClickHandle = null;
        }
        if (this.pointerMoveHandle) {
          try {
            this.pointerMoveHandle.remove();
          } catch (e) { }
          this.pointerMoveHandle = null;
        }
        this._stationaryUrlBindings.clear();
      },
      currentView: () => this.state.jimuMapView?.view,
      turboActive: () => this.state.turboModeActive,
      disableCoverage: () => this.disableTurboCoverageLayer(false),
      log: message => this.log(message),
      clearAnalysis: () => this.clearViewDependentAnalysis(),
      presentation: (view, previousView) => {
        this.clearSharedNotesView();
        if (previousView?.map !== view.map) {
          this.clearMapLegendLayer();
          this._explorerLayerControls?.clear();
        }
        this.clearSolarGraphics();
        this.clearActiveSequenceLayer();
        this.clearGreenPulse();
        this.clearClickRipples();
        this.clearTurboHover();
        this._elevationProfile?.clear(view, true);
        this._nativeCurrentImageMarker?.clear();
        this._screenDirectionCone?.clear();
        this._cameraCone?.dispose(view);
      },
      requests: () => {
        this._nativeSequenceSelection.detach();
        this._sharedTileRequests.clear(); this._sequenceTileIndex.clear();
        this._hoverSequenceTiming?.cancel(); this._hoverTimingAbort?.abort();
        this._hoverTimingTarget = null;
        this._reverseAddressEnrichment.cancel(); this._backgroundRequests.clear();
        this._timeTravelAvailability?.clear(); this._cachedSequencePreview?.clear();
        this.clearFieldNotesGroup();
      },
      claim: view => this.claimCurrentImagePresentation(view),
    };
  }

  /** Bind committed-view startup and existing view attachments without starting them while binding. */
  private activeViewAttachmentHost(view: __esri.MapView | __esri.SceneView, jmv: JimuMapView): ActiveViewAttachmentHost<__esri.MapView | __esri.SceneView> {
    return {
      commit: ready => this.setState({ jimuMapView: jmv, pointCloudLoading: false }, ready),
      whenReady: ready => view.when(ready),
      restore: context => restoreActiveView(context, this.activeViewStartupHost(view, jmv)),
      shared: current => this.restoreSharedStateWhenReady(view, current),
      zoom: () => this._viewZoomBindings.bind(view),
      turbo: () => {
        this.setState({ turboModeActive: true });
        this._loadedTurboFiltersKey = "";
        this._turboViewBindings.bind(view);
      },
      layerOrder: () => this.enforceMapillaryLayerOrder(view),
      warn: (message, error) => console.warn(message, error),
    };
  }

  /** Capture click identity and preview before any hit test or pointer movement. */
  private prepareMapClick(view: __esri.MapView | __esri.SceneView, evt: __esri.ViewClickEvent): PreparedMapClick | undefined {

    this._coverageFrameLookup?.releaseHandoff?.();
    this._pendingCoverageHover?.clear();
    if (this.props.state === "CLOSED" || this.props.visible === false) return;
    if (this._isFlyInActive) (view as any).animation?.stop();
    this._sharedStartupImageId = null; this._sharedStartupBearing = null; this._isFlyInActive = false; this._sharedStateRestoreComplete = true;
    this.claimCurrentImagePresentation?.(view);
    if (this._workspaceNoteLocation?.active) {
      evt.stopPropagation(); const point = view.toMap(evt);
      this._workspaceNoteLocation.consume(view, point ? { lon: point.longitude, lat: point.latitude } : null);
      return;
    }
    this._fieldNoteMap.clearHighlight();
    this._coverageHoverResume?.leave();
    // Claim the click before any await. SDK hit tests cannot be aborted, so
    // late results must lose ownership before they can open imagery or tools.
    const clickRevision = this._mapClickRevision = (this._mapClickRevision ?? 0) + 1;
    const clickCurrent = () => this._mapClickRevision === clickRevision &&
      this.state.jimuMapView?.view === view && !view.destroyed && this.props.state !== "CLOSED" &&
      (!this._currentImagePresentation || this._currentImagePresentation.owns(view.map));
    this._turboClickPickAbort?.abort();
    this._placesVectorLayer?.cancelPick();
    this._mapFeatureClickAbort?.abort();
    if (this.state.coverageFrameResolving) this.setState({ coverageFrameResolving: false });
    this._placesExploreAbort?.abort(); this._placesExploreAbort = null;
    if (!this.state.routePickMode && !this.state.isAnnotationMode && view.type === '3d' &&
        this._solarSceneLighting?.pickExposure(view as any, evt)) {
      evt.stopPropagation();
      return;
    }
    const clickStartedAt = performance.now();
    // Freeze the individual preview identity before hit tests or pointer movement.
    const coverageRevisionAtClick = this._turboRequestCount;
    let reuseCurrent: (() => boolean) | undefined;
    const coverageClickCurrent = () => clickCurrent() && (!reuseCurrent || reuseCurrent()) &&
      this.state.turboModeActive && !!this.turboCoverageLayer &&
      this._turboRequestCount === coverageRevisionAtClick;
    const hoveredPoint = this._coverageSelectionTargets.snapshot(this.coverageSelectionContext(), evt,
      TURBO_LIMITS.pickRadiusPx, geometry => view.toScreen(geometry));
    const previewMetadata = hoveredPoint && this._turboMetadataCache.get(hoveredPoint.imageId);
    const sameOpenPanorama = hoveredPoint && this.mapillaryViewer &&
      String(this.state.imageId) === hoveredPoint.imageId &&
      this._currentImageBearing?.read(this.mapillaryViewer, hoveredPoint.imageId) !== undefined;
    const panoramaBearing = hoveredPoint && view.zoom >= ZOOM.TILE_FETCH &&
      String(previewMetadata?.id) === hoveredPoint.imageId && previewMetadata?.is_pano === true && !sameOpenPanorama
      ? hoverPreviewBearing(previewMetadata) : undefined;
    const pointPreviewAtClick = hoveredPoint ? new this.ArcGISModules.Graphic({
      geometry: hoveredPoint.geometry, attributes: {
        image_id: hoveredPoint.imageId,
        sequence_id: hoveredPoint.sequenceId || previewMetadata?.sequence
      }
    }) : null;
    // Coverage representatives may display a different frame from the picked tile.
    const hoverPixel = this._turboHoverGraphic?.geometry ? view.toScreen(this._turboHoverGraphic.geometry as __esri.Point) : null;
    const previewImageId = this._currentHoveredFeatureId;
    const displayedImageId = this._turboHoverInfoAbort && !this._turboHoverInfoAbort.signal.aborted &&
      this._renderedCoveragePreviewOwner === this._turboHoverInfoAbort
      ? visibleImageryHoverId(this.tooltipDiv) : undefined;
    const hover = this._turboHoveredScreen;
    const currentHover = view.type !== '2d' || hover?.revision === undefined || (hover.view === view &&
      hover.revision === coverageRevisionAtClick && hover.zoom === view.zoom && view.stationary === true &&
      !view.interacting && this.turboCoverageLayer?.visible === true);
    const provisional = !!this._provisionalSceneOwner && this._provisionalSceneOwner === this._turboHoverInfoAbort;
    const experiment = this._previewClick && view.zoom >= 6 && view.zoom < 10;
    const target = this._coverageFrameHoverTarget;
    let visible = displayedImageId;
    let ready: string | undefined;
    let pending = false;
    if (experiment && !pointPreviewAtClick) {
      visible = undefined;
      if (hover?.validContext && hover.view === view && hover.revision === coverageRevisionAtClick &&
          hover.sequence && target?.sequenceId === hover.sequence && hoverPixel &&
          Math.hypot(evt.x - hover.x, evt.y - hover.y) <= TURBO_LIMITS.pickRadiusPx &&
          Math.hypot(evt.x - hoverPixel.x, evt.y - hoverPixel.y) <= TURBO_LIMITS.pickRadiusPx &&
          previewImageId && this._turboHoverGraphic?.geometry && coverageClickCurrent()) {
        const current = () => view.stationary === true && !view.interacting && hover.zoom === view.zoom &&
          this.turboCoverageLayer?.visible === true && !!hover.validContext?.();
        if (current()) {
          // A provisional card may be visible while the nearer frame is still loading.
          const shown = displayedImageId || (provisional && !this._turboHoverInfoAbort?.signal.aborted
            ? visibleImageryHoverId(this.tooltipDiv) : undefined);
          const valid = (id: string) => {
            const meta = this._turboMetadataCache.get(id);
            return !meta?.error && !this._captureAvailability?.reason(id) &&
              (meta?.sequence == null || String(meta.sequence) === target.sequenceId);
          };
          if (shown && valid(shown)) visible = shown;
          if (!visible) {
            const id = this._coverageFrameLookup?.peek(view, target.sequenceId, target.location) || target.adaptiveId;
            if (id && valid(id)) ready = id;
            else if (!id) pending = !!this._coverageFrameLookup?.hasPending(view, target.sequenceId, target.location);
          }
          if (visible || ready || pending) reuseCurrent = current;
        }
      }
    }
    const canReuse = experiment ? !!reuseCurrent : !provisional && !hover?.previewOnly && currentHover;
    const coveragePreviewAtClick = pointPreviewAtClick || (canReuse && this.state.turboModeActive && view.zoom < 14 && this.state.jimuMapView?.view === view &&
      this._turboHoveredScreen && hoverPixel && previewImageId && this._turboHoverGraphic?.geometry &&
      (evt.x - hoverPixel.x) ** 2 + (evt.y - hoverPixel.y) ** 2 <= TURBO_LIMITS.pickRadiusPx ** 2
      ? new this.ArcGISModules.Graphic({
        geometry: this._turboHoverGraphic.geometry.clone?.() || this._turboHoverGraphic.geometry,
        attributes: {
          image_id: visible || ready || previewImageId,
          sequence_id: experiment ? target?.sequenceId : (displayedImageId && this._turboMetadataCache.get(displayedImageId)?.sequence) ||
            this._coverageFrameHoverTarget?.sequenceId || this._turboMetadataCache.get(previewImageId)?.sequence,
          turbo_representative: true,
          turbo_displayed_preview: !!visible, turbo_resolved_preview: !!ready
        }
      })
      : null);

    const point = (view.toMap(evt) || coveragePreviewAtClick?.geometry) as PreparedMapClick['point'];
    if (!point) return;

    // A stable regional line still requires nearest-frame resolution below.
    const regionalPreview = !!coveragePreviewAtClick && !pointPreviewAtClick && !visible && !ready &&
      view.type === '2d' && view.zoom >= 6 && view.zoom < 14 && hover?.revision !== undefined &&
      !!hover.sequence && hover.sequence === this._coverageFrameHoverTarget?.sequenceId &&
      (evt.x - hover.x) ** 2 + (evt.y - hover.y) ** 2 <= TURBO_LIMITS.pickRadiusPx ** 2;
    const bareRegionalClick = !hover && !coveragePreviewAtClick && !previewImageId && view.type === '2d' &&
      view.zoom >= 6 && view.zoom < 14 && view.stationary === true && !view.interacting &&
      this.turboCoverageLayer?.visible === true && coverageClickCurrent();
    return { point, pointPreviewAtClick, coveragePreviewAtClick, regionalPreview, bareRegionalClick, clickCurrent, coverageClickCurrent, clickStartedAt, panoramaBearing };
  }

  /** Bind only click-policy capabilities; live getters retain ownership checks after awaits. */
  private mapClickDispatchHost(view: __esri.MapView | __esri.SceneView): MapClickHost {
    const widget = this;
    return {
      cachedSequence: id => {
        const data = this._turboMetadataCache.get(String(id));
        return data && String(data.id) === String(id) && typeof data.sequence === 'string' ? data.sequence : undefined;
      },
      notifyRateLimit: retryAt => this.showToast(this._t('appMapillaryBusy', {
        seconds: Math.max(1, Math.ceil((retryAt - Date.now()) / 1000))
      }), 4000),
      view,
      prepare: evt => {
        const prepared=this.prepareMapClick(view,evt);
        if(prepared && view.type==='3d' && this.objectForms?.pointer(view.container as HTMLElement,evt.x,evt.y,true)){
          evt.stopPropagation();return;
        }
        return prepared;
      },
      measureSync: this._sequenceDiagnostics?.measureSync,
      beginPick: start => this._sequenceDiagnostics?.beginPick?.(start),
      reportPick: this._sequenceDiagnostics?.reportPick,
      holdFramePriority: signal => this._backgroundRequests?.holdForeground(signal),
      retainFrame: (sequence, location) => this._coverageFrameLookup?.retainPending(view, sequence, location),
      get currentView() { return widget.state.jimuMapView?.view; },
      get routePickMode() { return widget.state.routePickMode; },
      get isAnnotationMode() { return widget.state.isAnnotationMode; },
      get placesActive() { return widget.state.placesActive; },
      get trafficSignsActive() { return widget.state.trafficSignsActive; },
      get objectsActive() { return widget.state.objectsActive; },
      get turboModeActive() { return widget.state.turboModeActive; },
      get sequenceId() { return widget.state.sequenceId; },
      get sequenceImages() { return widget.state.sequenceImages; },
      get annotationPicker() { return widget._annotationCloudPick; },
      get places() { return widget._places; },
      get tilePlaces() { return widget._placesVectorLayer; },
      get sharedNotesLayer() { return widget._sharedNotesLayer; },
      get activeRouteLayer() {
        const overlay = widget._activeSequenceOverlay;
        return overlay?.view === view ? overlay?.layer : undefined;
      },
      get solarOverlayLayer() { return widget._solarMapOverlay?.layer; },
      get fieldNotes() { return widget._fieldNoteMap; },
      get pointCloudMapLayer() { return widget._pointCloudMapLayer; },
      get objectLayer() { return widget.mapillaryObjectsFeatureLayer; },
      get signLayer() { return widget.mapillaryTrafficSignsFeatureLayer; },
      get sharedNotesPopup() { return widget._sharedNotesPopupHandle; },
      set sharedNotesPopup(value) { widget._sharedNotesPopupHandle = value; },
      get nerfLayer() { return widget.nerfSiteLayer?.view === view ? widget.nerfSiteLayer.layer : undefined; },
      openNerfSite: (graphic, overlapping) => this.openNerfSite(view, graphic, overlapping),
      get gpuClick() { return widget.gpuSession?.node ? widget.gpuPick : undefined; },
      get cloudHits() { return widget._pointCloudHits; },
      get tilePlacesOwner() { return widget._placesTilesOwner; },
      get sequenceCache() { return widget.sequenceCoordsCache; },
      get selectionRevision() { return widget._selectionRequestId; },
      get selectionAbort() { return widget._selectionAbort; },
      get featureAbort() { return widget._mapFeatureClickAbort; },
      set featureAbort(value) { widget._mapFeatureClickAbort = value; },
      get hoverAbort() { return widget._turboHoverPickAbort; },
      get coverageAbort() { return widget._turboClickPickAbort; },
      set coverageAbort(value) { widget._turboClickPickAbort = value; },
      get coverageLayer() { return widget.turboCoverageLayer; },
      get coverageLayerView() { return widget.turboCoverageLayerView; },
      get highlight() { return widget.highlightHandle; },
      set highlight(value) { widget.highlightHandle = value; },
      get accessToken() { return widget.accessToken; },
      get frames() { return widget._liveSequenceFrames; },
      get selectionTargets() { return widget._coverageSelectionTargets; },
      setRoutePoint: (...args) => this.setRoutePoint(...args),
      setState: (...args) => this.setState(...args),
      openFieldNoteAttachments: (...args) => this.openFieldNoteAttachments(...args),
      openSharedFieldNoteEditor: (...args) => this.openSharedFieldNoteEditor(...args),
      offerNoteObjectChoice: (...args) => this.offerNoteObjectChoice(...args),
      applyPopupDocking: view => this.applyMapPopupDocking(view),
      showPlacesHit: (...args) => this.showPlacesHit(...args),
      placesBusy: (...args) => this.placesBusy(...args),
      showToast: (...args) => this.showToast(...args),
      text: (...args) => this._t(...args),
      nearestCoverageImage: (...args) => this.nearestCoverageImage(...args),
      loadSequenceById: (...args) => this.loadSequenceById(...args),
      pickMapFeature: (point, target, signal) => this.pickMapFeature(point, target, signal, true),
      openPickedMapDetection: (...args) => this.openPickedMapDetection(...args),
      pickTurboGraphic: (point, target, signal) => this.pickTurboGraphic(point, target, signal, TURBO_LIMITS.pickRadiusPx, true, true),
      pickTurboRepresentative: (...args) => this.pickTurboRepresentative(...args),
      getTurboOrganizationId: (...args) => this.getTurboOrganizationId(...args),
      drawClickRipple: (...args) => this.drawClickRipple(...args),
      updateTurboPickWarning: (...args) => this.updateTurboPickWarning(...args),
      auditLine: this._lineAudit && view.zoom >= 6 && view.zoom < 10 && this._sequenceDiagnostics?.reportEarlyFrame
        ? (location, id, point) => this._lineAudit?.set(location, { id, lon: point.longitude, lat: point.latitude }) : undefined,
      ensureCoverageFrameLookup: (...args) => this.ensureCoverageFrameLookup(...args),
      ownedText: (...args) => this._owned(...args),
      coverageSelectionContext: (...args) => this.coverageSelectionContext(...args),
      getCoverageDisplayPosition: (...args) => this.getCoverageDisplayPosition(...args),
      toGeographic: geometry => webMercatorUtils.webMercatorToGeographic(geometry) as PreparedMapClick['point'],
    };
  }

  /** Bind live hover capabilities; timer/container lifetime remains inside the interaction factory. */
  private mapHoverHost(): MapHoverHost {
    const widget = this;
    return {
      get currentView() { return widget.state.jimuMapView?.view; },
      get closed() { return widget.props.state === "CLOSED"; },
      get turboModeActive() { return widget.state.turboModeActive; },
      hoverForms:(x,y)=>{
        const view=widget.state.jimuMapView?.view;
        return !!(view?.type==='3d' && widget.objectForms?.pointer(view.container as HTMLElement,x,y));
      },
      get touchHover() { return widget._coverageTouchHover; },
      set touchHover(value) { widget._coverageTouchHover = value; },
      get workspaceLocation() { return widget._workspaceNoteLocation; },
      samplePointer: widget._coverageTilePrefetch?.enabled ? (x, y, at) => {
        const current = widget.state.jimuMapView?.view;
        if (current) widget._coverageTilePrefetch?.sample?.(current, x, y, at);
      } : undefined,
      forgetPointer: widget._coverageTilePrefetch?.enabled ? () => widget._coverageTilePrefetch.forget() : undefined,
      suppressScenePointer: widget._sceneTrial === 'hoverOff',
      suppressMapPointer: widget._freezeMode === 'hoverOff',
      get reportHover() { return widget._sequenceDiagnostics?.reportPick; },
      get hoverResume() { return widget._coverageHoverResume; },
      set hoverResume(value) { widget._coverageHoverResume = value; },
      get hoverHandler() { return widget._coverageHoverHandler; },
      set hoverHandler(value) { widget._coverageHoverHandler = value; },
      get alignment() { return widget._coverageAlignmentDiagnostic; },
      get hoverAbort() { return widget._turboHoverPickAbort; },
      set hoverAbort(value) { widget._turboHoverPickAbort = value; },
      get hoveredScreen() { return widget._turboHoveredScreen; },
      get leaveCleanup() { return widget._turboMapLeaveCleanup; },
      set leaveCleanup(value) { widget._turboMapLeaveCleanup = value; },
      get places() { return widget._places; },
      get tilePlaces() { return widget._placesVectorLayer; },
      get tooltip() { return widget.tooltipDiv; },
      get detailsTimer() { return widget._hoverTimeout; },
      set detailsTimer(value) { widget._hoverTimeout = value; },
      get hoveredId() { return widget._currentHoveredFeatureId; },
      set hoveredId(value) { widget._currentHoveredFeatureId = value; },
      get coverageRevision() { return widget._turboRequestCount; },
      get coverageLayer() { return widget.turboCoverageLayer; },
      get previewStatus() { return widget._hoverPreviewStatus; },
      get pendingHover() { return widget._pendingCoverageHover; },
      get gpuHover() { return widget.gpuSession?.node ? widget.gpuPick : undefined; },
      clearGpuHover: ()=>widget.markGpuPoint?.(-1),
      get cloudMap() { return widget._pointCloudMapLayer; },
      get cloudRenderer() { return widget._pointCloudViewerRenderer; },
      get viewer() { return widget.mapillaryViewer; },
      get tilePlacesOwner() { return widget._placesTilesOwner; },
      clearTurboHoverDetails: (...args) => this.clearTurboHoverDetails(...args),
      clearTurboHover: (...args) => this.clearTurboHover(...args),
      highlightSequenceOnVTL: (...args) => this.highlightSequenceOnVTL(...args),
      pickTurboRepresentative: (...args) => {
        this._sequenceDiagnostics?.interaction?.();
        if (this._nativeCoverageLoading?.()) this._sequenceDiagnostics?.reportPick?.('hoverDuringUpdate');
        const pick = this.pickTurboRepresentative(...args);
        const probe = this._sequenceDiagnostics?.probeCoverage;
        const [screen, view, signal] = args;
        const layer = this.turboCoverageLayer;
        const geo = this._sequenceDiagnostics?.probeGeo;
        if ((probe || geo) && layer && view.zoom >= 6 && view.zoom < 14) {
          const zoom = view.zoom, revision = this._turboRequestCount;
          const token = this.accessToken;
          const current = () => !signal.aborted && !view.destroyed && view.stationary === true &&
            !view.interacting && view.zoom === zoom && this.state.jimuMapView?.view === view &&
            layer === this.turboCoverageLayer && layer.visible && this._turboRequestCount === revision && token === this.accessToken;
          void probe?.(layer, zoom, current, () => view.hitTest(screen, { include: [layer] }), pick,
            graphic => this._pickSources.get(graphic), screen, (geometry, vertex) =>
              view.toScreen(new this.ArcGISModules.Point({ x: vertex[0], y: vertex[1],
                spatialReference: geometry.spatialReference, ...(view.type === '3d' ? { z: vertex[2] ?? 0 } : {}) })),
            (point, scoped) => scoped ? view.hitTest(point, { include: [layer] }) : view.hitTest(point));
          if (geo && zoom < 12 && token && !graphCooldownActive(token)) {
            const preview = this._sequenceDiagnostics?.geoPreviewEnabled;
            if (preview && (view.type !== '3d' || zoom >= 10)) return pick;
            const started = performance.now();
            // Graph samples cannot substantiate every vector-tile filter.
            const filtered = () => {
              const filters = this.getTurboFilters();
              return filters.creatorId != null || filters.organizationId != null || filters.onFoot != null ||
                filters.startTime != null || filters.endTime != null || filters.isPano != null ||
                filters.selectedYear || filters.qualityActive;
            };
            const eligible = () => current() && !filtered() && !graphCooldownActive(token) &&
              (!preview || this._pendingCoverageHover.owns(signal));
            if (!eligible()) return pick;
            void geo(signal, current, pick, async requestSignal => {
              const count = (key: string) => this._sequenceDiagnostics?.reportPick?.(key);
              if (!eligible()) { count('geoIneligible'); return; }
              const ground = view.toMap(screen) as __esri.Point | null;
              const lon = ground?.longitude, lat = ground?.latitude;
              if (lon == null || lat == null || !Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lat) > 85) {
                count('geoGroundMiss'); return;
              }
              const limits = geographicLimits(zoom, !!preview);
              const dy = limits.radius / 111320, dx = dy / Math.cos(lat * Math.PI / 180);
              if (Math.abs(lon) + dx > 180) { count('geoDateLine'); return; }
              const bbox = [lon-dx, lat-dy, lon+dx, lat+dy].join(',');
              const response = await graphRequest('background',
                `${GRAPH_API.BASE}/images?fields=id,sequence,geometry,thumb_256_url&bbox=${bbox}&limit=20`,
                { signal: requestSignal, headers: { Authorization: `OAuth ${token}` } });
              if (!response.ok) throw new Error('Geographic probe failed');
              const data = await response.json();
              if (!current() || requestSignal.aborted) return;
              if (!eligible()) { count('geoIneligible'); return; }
              if (preview && Array.isArray(data?.data)) for (const row of data.data.slice(0, 20))
                this._hoverArtwork?.remember(token, row?.id, row?.thumb_256_url, 'geo');
              const result = geographicCandidate(data?.data, limits, !!preview,
                (x, y) => distanceMeters(lat, lon, y, x), (x, y) => {
                  const xy = lonLatToWebMercator(x, y);
                  if (!xy) return NaN;
                  const pixel = view.toScreen(new this.ArcGISModules.Point({ ...xy, z: ground?.z ?? 0 }));
                  return pixel ? Math.hypot(screen.x - pixel.x, screen.y - pixel.y) : NaN;
                }, count);
              if (!result) return;
              const { thumbnail, ...candidate } = result;
              if (preview && thumbnail && !requestSignal.aborted && eligible()) {
                this._pendingCoverageHover.preview(signal, thumbnail, this._owned('Nearby preview'),
                  () => !requestSignal.aborted && eligible(), key => {
                    this._sequenceDiagnostics?.reportPick?.(key);
                    if (key !== 'geoPreviewShown') return;
                    const shown = performance.now();
                    this._sequenceDiagnostics?.reportRegionalTiming?.('geoPreviewReady', shown - started);
                    void pick.then(result => {
                      if (result && !signal.aborted && current())
                        this._sequenceDiagnostics?.reportRegionalTiming?.('geoPreviewLead', performance.now() - shown);
                    }, () => {});
                  });
              }
              return candidate;
            });
          }

        }
        return pick;
      },
      pickTurboGraphic: (...args) => {
        this._sequenceDiagnostics?.interaction?.();
        if (this._nativeCoverageLoading?.()) this._sequenceDiagnostics?.reportPick?.('hoverDuringUpdate');
        return this.pickTurboGraphic(...args);
      },
      updateTurboHover: (...args) => this.updateTurboHover(...args),
      get nerfHover() { return widget.nerfSiteLayer?.view === widget.state.jimuMapView?.view
        ? widget.nerfSiteLayer?.hoverPreview : undefined; },
      hitTestHoverLayers: (...args) => this.hitTestHoverLayers(...args),
      pickMapFeature: (...args) => this.pickMapFeature(...args),
      log: (...args) => this.log(...args),
      placesBusy: (...args) => this.placesBusy(...args),
      updateTurboPickWarning: (...args) => this.updateTurboPickWarning(...args),
      text: (...args) => this._t(...args),
    };
  }

  /**
   * Transfer widget interactions and feature resources to the incoming Experience Builder map view.
   * Retire old handlers and view-bound work before registering replacements.
   * View/startup revisions guard delayed shared-link restoration and SDK hit-test results after a view transfer.
   */
  private onActiveViewChange = (jmv: JimuMapView) => {
    const transfer = this._activeViewTransfer.begin(jmv?.view);
    if (!transfer) return;
    const { view } = transfer;
    this._activeViewTransfer.attach(transfer, this.activeViewAttachmentHost(view, jmv));

    const hoverHandler = createMapHoverHandler(view, this.mapHoverHost());

    // CLICK HANDLER
    this.mapClickHandle = view.on("click", evt => dispatchMapClick(evt, this.mapClickDispatchHost(view)));

    // HOVER HANDLER
    this.pointerMoveHandle = view.on("pointer-move", this._coverageHoverHandler = hoverHandler);
  };

  // #region MAP GRAPHICS
  // All methods that draw or remove graphics on the ArcGIS map view.
  // - drawPulsingPoint → animates active image point (green).
  // - drawClickRipple → shows short-lived red ripple at click.
  // - drawPoint → draws static red point for clicked location.
  // - drawCone → draws camera direction cone based on bearing.
  private _retainedPlaybackMarkerId: string | null = null;

  private drawPulsingPoint(lon: number, lat: number, baseColor: any = [0, 255, 0, 1], imageId = this.state.imageId, reuseDuringPlayback = false) {
    const view = this.state.jimuMapView?.view;
    if (!view || !this.ArcGISModules || !Number.isFinite(lon) || !Number.isFinite(lat)) return null;
    if (this._currentImagePresentation && !this._currentImagePresentation.owns(view.map)) return null;
    const anchor = this.getCoverageDisplayPosition(String(imageId), lon, lat);
    if (!this._explorerLayerControls) this.syncExplorerLayerControls(view);
    const graphic = this.ensureSelectionPulseOwner().show(view, anchor, lon, lat, baseColor, imageId, false, reuseDuringPlayback);
    this._retainedPlaybackMarkerId = reuseDuringPlayback && imageId != null ? String(imageId) : null;
    graphic.visible = this.explorerLayerVisible('currentView');
    {
      try { this.ensureScreenDirectionCone()?.showMarker(view, anchor.lon, anchor.lat, baseColor, String(imageId), reuseDuringPlayback); }
      catch (error) { console.warn('[Mapillary] Combined marker unavailable; using native marker', error); }
    }
    if (this._imageInformationHost.isPaused()) this._imageInformationPositionChanged?.();
    if (this.state.turboModeActive && imageId) void this.resolveNativeImageAnchor(String(imageId), lon, lat);
    return graphic;
  }

  /** Bind selection identity and host factories once; factories are used only when drawing. */
  private ensureSelectionPulseOwner(): SelectionPulse<__esri.Graphic, __esri.GraphicsLayer, __esri.MapView | __esri.SceneView> {
    const widget = this;
    return this._selectionPulse ??= new SelectionPulse(
      { get graphic() { return widget.currentGreenGraphic; }, set graphic(value) { widget.currentGreenGraphic = value; } },
      { point: properties => new this.ArcGISModules.Point(properties), layer: properties => new this.ArcGISModules.GraphicsLayer(properties), graphic: properties => new this.ArcGISModules.Graphic(properties), overlay: () => typeof document !== "undefined" ? document.createElement("div") : null },
      { request: callback => requestAnimationFrame(callback), cancel: frame => cancelAnimationFrame(frame), now: () => performance.now(), clearInterval: handle => clearInterval(handle) },
    );
  }

  /**
   * Unified ripple animation for clicks, warnings, and annotations.
   * @param lon Longitude (WGS84)
   * @param lat Latitude (WGS84)
   * @param rgb RGB array [R, G, B]: defaults to red [255, 0, 0]
   * @param initialAlpha Starting opacity:defaults to 0.5
   * @param outlineWidth Outline border width: defaults to 1
   */
  private drawClickRipple(lon: number, lat: number, rgb: [number, number, number] = [255, 0, 0], initialAlpha = 0.5, outlineWidth = 1) {
    if (!this.ArcGISModules) return;
    this._clickRippleAnimations ??= new ClickRippleAnimations(
      () => this.state.jimuMapView?.view, properties => new this.ArcGISModules.Graphic(properties),
      { request: callback => requestAnimationFrame(callback), cancel: frame => cancelAnimationFrame(frame), now: () => performance.now() },
    );
    this._clickRippleAnimations.draw(lon, lat, rgb, initialAlpha, outlineWidth);
  }

  private clearClickRipples() {
    this._clickRippleAnimations?.dispose();
  }

  /**
   * Ensure the sequence layer belongs to the current view without rebuilding its graphics.
   * Used only by legacy coverage; native Turbo selection stays in the tile style.
   */
  private ensureActiveSequenceLayer(view: __esri.MapView | __esri.SceneView): __esri.GraphicsLayer {
    this._activeSequenceOverlay ??= new ActiveSequenceOverlay(properties => new this.ArcGISModules.GraphicsLayer(properties));
    if (this._activeSequenceOverlay.view !== view) this.clearActiveSequenceLayer();
    const layer = this._activeSequenceOverlay.ensure(view);
    layer.visible = this.explorerLayerVisible('sequence');
    return layer;
  }

  private clearActiveSequenceLayer() {
    this._sequenceMarkerAbort?.abort(); this._sequenceMarkerAbort = null; this._sequenceMarkerKey = ''; this._liveSequenceLine = null;
    this._activeSequenceOverlay?.dispose();
  }

  /** Draw a legacy sequence point; retain batching and deduplication, and skip Turbo coverage. */
  private drawPointWithoutRemoving(lon: number, lat: number, color: any = [0, 0, 255, 1], sequenceId?: string, imageId?: string, deferred?: __esri.Graphic[]) {
    const { jimuMapView } = this.state;
    if (!jimuMapView || !this.ArcGISModules || this.state.turboModeActive) return;

    const { Graphic } = this.ArcGISModules;

    const graphic = new Graphic(legacySequencePointProperties(lon, lat, color, jimuMapView.view.type === "3d", sequenceId, imageId));

    (graphic as any).__isActiveSequencePoint = true;
    if (sequenceId && color[0] === 0 && color[1] === 0 && color[2] === 255) {
      const layer = this.ensureActiveSequenceLayer(jimuMapView.view);
      const key = imageId ? `${sequenceId}:${imageId}` : `${sequenceId}:${lon}:${lat}`;
      const existing = this._activeSequenceOverlay!.points.get(key);
      if (existing) { existing.geometry = graphic.geometry; existing.symbol = graphic.symbol; }
      else { if (deferred) deferred.push(graphic); else layer.add(graphic); this._activeSequenceOverlay!.points.set(key, graphic); }
    } else this._ownedMapResources.addGraphic(jimuMapView.view, graphic);
  }

  /** Replace the clicked-location marker through the existing owned map-resource path. */
  private drawPoint(lon: number, lat: number) {
    const { jimuMapView } = this.state;
    if (!jimuMapView || !this.ArcGISModules) return;

    const { Graphic } = this.ArcGISModules;

    // Remove existing clicked location marker
    if (this.clickedLocationGraphic) {
      jimuMapView.view.graphics.remove(this.clickedLocationGraphic);
      this.clickedLocationGraphic = null;
    }

    const graphic = new Graphic(clickedLocationPointProperties(lon, lat));

    (graphic as any).__isSequenceOverlay = true;

    this._ownedMapResources.addGraphic(jimuMapView.view, graphic);
    this.clickedLocationGraphic = graphic;
  }

  /**
   * Removes ALL graphics tagged __isCone from the view.
   * Must be called instead of (or before) view.graphics.remove(this.currentConeGraphic).
   */
  private clearConeGraphics() {
    this._nativeCurrentImageMarker?.hideCone();
    this._screenDirectionCone?.hideCone();
    this.ensureCameraConeOwner().clear(this.state.jimuMapView?.view);
  }

  /** Ensures the camera cone layer exists and hugs the terrain at any elevation */
  private ensureConeLayer(): __esri.GraphicsLayer | null {
    const { jimuMapView } = this.state;
    if (!jimuMapView || !this.ArcGISModules?.GraphicsLayer) return null;
    const layer = this.ensureCameraConeOwner().ensure(jimuMapView.view);
    layer.visible = this.explorerLayerVisible('currentView');
    return layer;
  }

  private ensureScreenDirectionCone(): ScreenDirectionCone | NativeCurrentImageMarker | null {
    if (typeof document === 'undefined') return null;
    const visible = () => this.explorerLayerVisible('currentView');
    if (this.state.jimuMapView?.view.type === '3d') {
      return this._nativeCurrentImageMarker ??= new NativeCurrentImageMarker(
        {
          point: p => new this.ArcGISModules.Point(p), mesh: p => new this.ArcGISModules.Mesh(p),
          layer: p => new this.ArcGISModules.GraphicsLayer(p), graphic: p => new this.ArcGISModules.Graphic(p),
          element: () => document.createElement('div')
        },
        { request: cb => requestAnimationFrame(cb), cancel: frame => cancelAnimationFrame(frame) },
        (presented, view) => {
          if (this._selectionPulse?.view === view && this._selectionPulse.layer && this._selectionPulse.layer.visible === presented)
            this._selectionPulse.layer.visible = !presented;
        }, visible);
    }
    return this._screenDirectionCone ??= new ScreenDirectionCone(
      properties => new this.ArcGISModules.Point(properties), () => document.createElement('div'),
      { request: callback => requestAnimationFrame(callback), cancel: frame => cancelAnimationFrame(frame) },
      (presented, view) => {
        if (this._selectionPulse?.view === view && this._selectionPulse.layer) {
          const visible = !presented;
          if (this._selectionPulse.layer.visible !== visible) this._selectionPulse.layer.visible = visible;
        }
      }, undefined, visible,
      view => this._edgeFollowPan?.view === view && this._edgeFollowPan?.map === view.map);
  }

  /** Bind the SDK factory once; clearing before SDK readiness does not construct a layer. */
  private ensureCameraConeOwner(): CameraConeGraphics<__esri.Graphic, __esri.GraphicsLayer, __esri.MapView | __esri.SceneView> {
    return this._cameraCone ??= new CameraConeGraphics(properties => new this.ArcGISModules.GraphicsLayer(properties));
  }

  private _edgeFollowPan?: {
    view: __esri.MapView | __esri.SceneView;
    map: __esri.MapView["map"];
    latest?: { id: string; lon: number; lat: number };
  };

  /** Keep visible by default; explicit lock reuses the existing center/direction navigation. */
  private syncMapToImage(activeImg: { id: string; lon: number; lat: number }, view: __esri.MapView | __esri.SceneView) {
    if(view.type==='3d' && (view.interacting || (this.state.cloudGpu && this.state.cloudDisplay?.chaseCamera) ||
      (this.state.pointCloudFollowImages && this.state.pointCloudAutoPaused)))return;
    if (this.props.config.syncMapWithImage !== true || this._isFlyInActive) return;
    const locked = this.state.lockToImage;
    const pending = this._edgeFollowPan;
    if (pending?.view === view && pending.map === view.map) {
      if (!locked) {
        pending.latest = activeImg;
        return;
      }
      this._edgeFollowPan = undefined;
    }
    const followAnchor = this.getCoverageDisplayPosition(String(activeImg.id), activeImg.lon, activeImg.lat);
    const followPoint = followAnchor.geometry || new this.ArcGISModules.Point({ longitude: followAnchor.lon, latitude: followAnchor.lat });
    if (shouldRecenterImage(view, followPoint, locked)) {
      const position = this.props.config.syncMapPosition || "center";
      // Profile tracking follows the image position without letting goTo resolve a new zoom.
      const followScale = view.scale;
      // Inset-triggered following should glide even during sequence playback.
      // Lock mode retains immediate tracking while playing; the SDK honors reduced motion.
      const followOptions = locked
        ? { animate: this._userPaused, duration: this._userPaused ? 300 : 0 }
        : { animate: true, duration: 450, easing: "ease-in-out" };

      const navigate = (target: any) => {
        if (locked) {
          this.navigateMapView(view, target, followOptions);
          return;
        }
        const pan: NonNullable<typeof this._edgeFollowPan> = { view, map: view.map };
        const viewer = this.mapillaryViewer, sequenceId = this.state.sequenceId;
        this._edgeFollowPan = pan;
        this.navigateMapView(view, target, followOptions, completed => {
          if (this._edgeFollowPan !== pan) return;
          this._edgeFollowPan = undefined;
          const latest = pan.latest;
          if (completed && latest && latest.id !== activeImg.id &&
            String(latest.id) === String(this.state.imageId) && this.state.sequenceId === sequenceId &&
            this.mapillaryViewer === viewer && this.state.jimuMapView?.view === view &&
            view.map === pan.map && !view.destroyed && !this.state.lockToImage) {
            this.syncMapToImage(latest, view);
          }
        });
      };

      const targetPoint = new this.ArcGISModules.Point({
        longitude: activeImg.lon,
        latitude: activeImg.lat,
      });

      // 3D SCENE: GPS NAVIGATION MODE
      if (view.type === "3d") {
        const camera = sceneFollowCamera(view, activeImg.lon, activeImg.lat);
        if (camera) navigate(camera);
      }
      else {
        followMapImage2D<__esri.Point>(
          targetPoint,
          position,
          followScale,
          () => view.extent,
          point => webMercatorUtils.geographicToWebMercator(point) as __esri.Point | null,
          properties => new this.ArcGISModules.Point(properties) as __esri.Point,
          navigate,
        );
      }
    }
  }

  /**
   * Draws a camera view cone polygon at the given location and bearing.
   * 2D: flat orange polygon (draped onto layer)
   * 3D: a low wedge with 3D edge lines and draped ground fill.
   * Uses this.ensureConeLayer() with elevationInfo { mode: "relative-to-ground" }
   * so that the cone is always rendered on the terrain surface regardless of elevation.
   */
  /** Share one pending frame across zoom, camera and existing bearing updates. */
  private requestConeRedraw(view: __esri.MapView | __esri.SceneView): void {
    if (this.state.jimuMapView?.view !== view || view.destroyed || this._coneRedrawRaf != null) return;
    this._coneRedrawRaf = requestAnimationFrame(() => {
      this._coneRedrawRaf = null;
      if (this.state.jimuMapView?.view !== view || view.destroyed) return;
      const image = this._liveSequenceFrames.current || this._liveSequenceFrames.find(this.state.imageId);
      if (image && String(image.id) === String(this.state.imageId))
        this.drawCone(image.lon, image.lat, this._lastBearing || 0, this.coneLengths[this.zoomStepIndex], this.coneSpreads[this.zoomStepIndex]);
    });
  }

  private drawCone(lon: number, lat: number, heading: number, radiusMeters = 5, spreadDeg = 60) {
    const view = this.state.jimuMapView?.view;
    if (!view || !this.ArcGISModules || ![lon, lat, heading, radiusMeters, spreadDeg].every(Number.isFinite) || radiusMeters <= 0 || spreadDeg <= 0 || spreadDeg >= 180) return null;
    if (this._currentImagePresentation && !this._currentImagePresentation.owns(view.map)) return null;
    if (this.mapillaryViewer) {
      const confirmed = this._currentImageBearing?.read(this.mapillaryViewer, this.state.imageId);
      if (confirmed === undefined) {
        // The bearing event will redraw the active playback frame once its camera is confirmed.
        if (this._userPaused || this._retainedPlaybackMarkerId !== String(this.state.imageId)) this.clearConeGraphics();
        return null;
      }
      heading = this._sharedStartupBearing ?? confirmed;
    }
    const screenCone = this.ensureScreenDirectionCone();
    if (screenCone) {
      const anchor = this.getCoverageDisplayPosition(String(this.state.imageId), lon, lat);
      if (this._cameraCone?.graphic || this._cameraCone?.parts.length) this._cameraCone.clear(view);
      try { screenCone.show(view, anchor.lon, anchor.lat, heading, radiusMeters, spreadDeg); }
      catch (error) { screenCone.clear(); console.warn('[Mapillary] Direction fan unavailable', error); }
      return null;
    }
    // Non-DOM fallback retains the bounded native ground indicator.
    let displayRadius = coneDisplayRadius(radiusMeters, view.zoom);
    const anchor = this.getCoverageDisplayPosition(String(this.state.imageId), lon, lat);
    const center = lonLatToWebMercator(anchor.lon, anchor.lat);
    if (!center) return null;
    if (view.type === "3d") {
      // Sample only currently rendered ground; never fetch heights or touch the pulse.
      const angle = heading * Math.PI / 180;
      const mercatorScale = 1 / Math.max(0.01, Math.cos(anchor.lat * Math.PI / 180));
      const measured = projectedConeRadius(radiusMeters, metres => {
        try {
          const point = new this.ArcGISModules.Point({
            x: center.x + metres * mercatorScale * Math.sin(angle),
            y: center.y + metres * mercatorScale * Math.cos(angle), spatialReference: { wkid: 3857 }
          });
          const ground = renderedGroundPoint(view, point, properties => new this.ArcGISModules.Point(properties));
          return ground ? view.toScreen(ground) : null;
        } catch { return null; }
      });
      if (measured !== null) displayRadius = measured;
    }
    // A direction indicator must not become a large ground footprint at close zoom.
    const maxPixels = Math.max(40, Math.min(96, Math.min(view.width || 384, view.height || 384) * 0.25));
    const scene = view.type === '3d', angle = heading * Math.PI / 180;
    const mercatorScale = 1 / Math.max(0.01, Math.cos(anchor.lat * Math.PI / 180));
    const bounded = displayRadius > 0 ? capConeFootprint(displayRadius, spreadDeg, scene, maxPixels, (distance, offset, up) => {
      try {
        const theta = angle + offset * Math.PI / 180;
        const point = new this.ArcGISModules.Point({ x: center.x + distance * mercatorScale * Math.sin(theta), y: center.y + distance * mercatorScale * Math.cos(theta), spatialReference: { wkid: 3857 } });
        if (!scene) return view.toScreen(point);
        const ground = renderedGroundPoint(view, point, properties => new this.ArcGISModules.Point(properties));
        if (!ground) return null;
        return view.toScreen(new this.ArcGISModules.Point({ x: ground.x, y: ground.y, z: ground.z + up, spatialReference: ground.spatialReference }));
      } catch { return null; }
    }) : 0;
    if (bounded !== null) displayRadius = bounded;
    else {
      // Missing terrain/projection: retain a conservative zoom-derived ground cap.
      const resolution = view.type === '2d' && Number.isFinite(view.resolution) && view.resolution > 0 ? view.resolution : 156543.03392804097 / 2 ** view.zoom;
      const metresPerPixel = resolution / mercatorScale;
      if (Number.isFinite(metresPerPixel) && metresPerPixel > 0) displayRadius = Math.min(displayRadius, maxPixels * metresPerPixel / 2);
    }
    if (!displayRadius) { this.clearConeGraphics(); return null; }
    const layer = this.ensureConeLayer();
    if (!layer) return null;
    const graphic = this.ensureCameraConeOwner().render(view, layer, center, anchor.lat,
      heading, displayRadius, spreadDeg, view.type === "3d", properties => new this.ArcGISModules.Graphic(properties),
      properties => new this.ArcGISModules.Mesh(properties));

    // Keep selection above the cone without removing/readding animated graphics.
    if (this._selectionPulse?.layer && this._selectionPulse?.view === view) view.map.reorder(this._selectionPulse?.layer, view.map.layers.length - 1);
    return graphic;
  }

  /**
   * Removes the current pulsing green graphic from the map and clears
   * its animation interval.
   */
  private clearGreenPulse() {
    this._retainedPlaybackMarkerId = null;
    this._nativeCurrentImageMarker?.hideMarker();
    this._screenDirectionCone?.hideMarker();
    this._nativeImageAnchorAbort?.abort(); this._nativeImageAnchorAbort = null; this._nativeImageAnchorKey = '';
    this.ensureSelectionPulseOwner().dispose();
  }

  /** Synchronize the bookmark URL from the current map viewport and image ID.
   * Legacy image-coordinate arguments remain accepted but are intentionally unused.
   * Parameter formatting, parent-history access and warning behavior live in browserUrlState.
   */
  private updateUrlWithCurrentImage(imageId?: string | null, _imageLat?: number, _imageLon?: number, restoredCenter?: URLSearchParams) {
    // Do not overwrite the incoming 2D/3D bookmark with the host's provisional view.
    if (!this._sharedStateRestoreComplete) return;
    syncBrowserUrl(imageId, this._browserUrlStateHost, restoredCenter);
  }

  /** Bind live browser/map readers once; the navigation module owns the serialization contract. */
  private readonly _browserUrlStateHost: BrowserUrlStateHost<__esri.Point> = {
    getView: () => this.state.jimuMapView?.view,
    toGeographic: center => webMercatorUtils.webMercatorToGeographic(center) as __esri.Point | null,
    getWindow: () => window,
    getBearing: () => this._lastBearing,
    warn: error => console.warn("Could not synchronize URL state:", error),
  };

  /** Hover keeps a neon green line from native Mapillary tiles, independent of blue selection. */
  private highlightSequenceOnVTL(sequenceId: string | null) {
    const startedAt = performance.now();
    const view = this.state.jimuMapView?.view;
    const isolated = view?.type === '3d' && this._sequenceDiagnostics?.isolateSceneHover === true;
    // Clear any previous native target, including refreshes. The point and ring
    // remain owned by the projected hover overlay until the pointer leaves.
    const work = this._nativeSequenceSelection.hover(isolated ? null : sequenceId);
    const previous = this._hoverTimingTarget;
    if (previous?.sequenceId === sequenceId && previous.view === view && previous.work === work && !this._hoverTimingAbort?.signal.aborted)
      return previous.completion;
    this._hoverSequenceTiming?.cancel(); this._hoverTimingAbort?.abort();
    const controller = new AbortController(); this._hoverTimingAbort = controller;
    if (isolated && sequenceId) this._sequenceDiagnostics?.reportPick?.('sceneHoverSuppressed');
    const measurement = sequenceId && !isolated ? this._sequencePerformance?.begin('hover-highlight', startedAt) : undefined;
    this._hoverSequenceTiming = measurement;
    const stages = measurement && view?.type === '2d'
      ? this._sequenceDiagnostics?.hoverStages?.begin(startedAt, controller.signal) : undefined;
    if (sequenceId) this._sequencePerformance?.count('hoverRequests');
    const completion = Promise.resolve(work).then(async () => {
      if (!measurement || controller.signal.aborted || !view || view.destroyed || this.state.jimuMapView?.view !== view) return;
      if (view.type === '3d') {
        const layer = view.map.findLayerById(`mapillary-cached-hover-${sequenceId}`) as __esri.VectorTileLayer | undefined;
        if (!layer?.visible) { measurement.cancel(); return; }
        const report = this._sequenceDiagnostics?.reportRegionalTiming;
        const attached = performance.now();
        report?.('hoverLayerDispatch', attached - startedAt);
        // Time only the synchronous setup, excluding the asynchronous wait.
        const measure = this._sequenceDiagnostics?.measureHighlight;
        await (measure ? measure('hover', 'readySetup', () => this.waitForTurboCoverageReady(view, layer, controller.signal))
          : this.waitForTurboCoverageReady(view, layer, controller.signal));
        if (!controller.signal.aborted && this.state.jimuMapView?.view === view)
          report?.('hoverLayerReadyWait', performance.now() - attached);
      }
      stages?.ready();
      // Measure SDK readiness plus the following visible browser frame, not style assignment alone.
      await this.waitForSequencePaint(controller.signal);
      if (this._hoverSequenceTiming === measurement && !controller.signal.aborted) {
        stages?.finish();
        measurement.finish();
      }
    }).catch(() => { measurement?.cancel(); });
    const feedbackAt = sequenceId && view?.type === '3d' ? startedAt : undefined;
    this._hoverTimingTarget = { sequenceId, view, work, completion, feedbackAt };
    if (feedbackAt != null && !isolated) {
      void completion.then(() => {
        const target = this._hoverTimingTarget;
        if (target?.completion === completion) target.feedbackAt = undefined;
      });
    }
    return completion;
  }

  /** Yield two animation frames for presentation; reject cancellation or a document hidden at entry. */
  private waitForSequencePaint(signal: AbortSignal): Promise<void> {
    return waitForSequencePaint(signal);
  }

  // #region UTILITIES
  // Misc helpers used across the widget.

  // Fetch ID from Username
  private async getUserIdFromUsername(username: string): Promise<number | null> {
    return resolveCreatorId(username, this.accessToken, this._userIdCache);
  }

  /**
   * Enrich the current image address as optional background work.
   * Abort the prior lookup and publish only while the originating image and view remain current.
   * @param lat Image latitude in WGS84 degrees.
   * @param lon Image longitude in WGS84 degrees.
   */
  private fetchReverseGeocode = (lat: number, lon: number) => this._reverseAddressEnrichment.run(lat, lon);

  /*
   * Displays a zoom warning.
   * @param message Text to display
   * @param duration Time in ms. If 0, the message stays indefinitely until cleared manually.
   */
  private showZoomWarning(message: string, duration: number = TIMING.WARNING_DEFAULT_MS) {
    this._zoomWarningTimer.show(message, duration);
  }

  // Manual clearing also resets the warning action, unlike automatic expiry.
  private clearZoomWarning() {
    this._zoomWarningTimer.clear();
  }

  /**
   * Displays a temporary "no image available" message to the user.
   * Message auto-dismisses after 4 seconds.
   */
  private showNoImageMessage() {
    this.setState({
      noImageMessageVisible: true,
      isLoading: false,
    });
    // Automatically hide after fade (4 seconds)
    setTimeout(() => {
      this.setState({ noImageMessageVisible: false });
    }, 4000);
  }

  // Immediately hides the "no image available" message.
  private clearNoImageMessage() {
    this.setState({ noImageMessageVisible: false });
  }

  /**
   * Applies the configured camera center offset to the Mapillary viewer.
   * Uses cameraX/cameraY from widget config, defaulting to [0.5, 0.5]
   * (standard horizon center) if values are absent.
   * Called on every image change and window resize to ensure
   * the viewport stays correctly aligned regardless of widget dimensions.
   */
  private applyCustomCameraAngle = () => {
    const x = this.props.config.cameraX ?? 0.5;
    const y = this.props.config.cameraY ?? 0.5;

    if (this.mapillaryViewer) {
      this.mapillaryViewer.setCenter([x, y]);
    }
  };

  /**
   * Official Mapillary Time Travel Logic:
   * 1. Distance < 12 meters.
   * 2. Compass Angle Difference < 22.5°.
   * 3. Must be from a different date (to be "Time Travel").
   */
  private readonly _timeTravelPreviewLoader = createTimeTravelPreviewLoader();
  private loadTimeTravelPreview = (imageId: string, signal: AbortSignal, comparison?: SharedComparison) => this._timeTravelPreviewLoader(imageId, this.accessToken, signal, comparison);

  private checkForTimeTravel = (currentImageId: string, image?: TravelImage | null): Promise<void> => {
    this._timeTravelAvailability ??= new TimeTravelAvailability(() => this.accessToken, (imageId, hasTimeTravel) => {
      if (String(this.state.imageId) === imageId) this.setState({ hasTimeTravel });
    }, (work, signal) => this.runSequenceBackground(work, signal), 2200, 8000);
    return this._timeTravelAvailability.update(String(currentImageId), image);
  };

  /**
   * Displays a temporary toast notification.
   * @param message - React node content to display inside the toast
   * @param duration - Time in milliseconds before the toast disappears (default: 4000ms)
   */
  private showToast(message: React.ReactNode, duration: number = 4000, owner?: "point-cloud-progress") {
    this._toastNotifications.show(message, duration, owner);
  }
  /** Center on the matching sequence frame, retaining minimum zoom, animation and feedback. */
  private handleCenterMap = () => {
    const { imageId, sequenceImages, jimuMapView } = this.state;
    if (!imageId || !jimuMapView) return;

    const currentImg = sequenceImages.find((img) => img.id === imageId);
    if (currentImg) {
      this.navigateMapView(jimuMapView.view,
        {
          center: [currentImg.lon, currentImg.lat],
          zoom: Math.max(jimuMapView.view.zoom, 17),
        },
        { animate: true, duration: 800 },
      );

      this.showToast(
        mapCenteredFeedback(() => this._t('appMapCenteredOnCurrentFrame')),
      );
    }
  };
  private _headingRendererViewer: Viewer | null = null;
  private _headingPanoramaId: string | null = null;
  private _headingImageRevision = 0;
  private _headingFrame: number | null = null;
  private _headingSampleAt = -Infinity;
  private _panoramaTiltBaseline?: {
    view: __esri.SceneView; imageId: string; pitch: number; lastPitch: number; tilt: number; appliedTilt: number;
  };

  private hasPanoramaHeading(): boolean {
    return !!this._headingRendererViewer && this._headingRendererViewer === this.mapillaryViewer &&
      this._headingPanoramaId !== null && this._headingPanoramaId === String(this.state.imageId);
  }

  private releasePanoramaHeadingRenderer(): void {
    if (this._headingFrame !== null) cancelAnimationFrame(this._headingFrame);
    this._headingFrame = null;
    try { this._headingRendererViewer?.removeCustomRenderer("mapillary-panorama-heading"); } catch { /* Viewer already disposed. */ }
    this._headingRendererViewer = null;
    this._headingPanoramaId = null;
    this._headingSampleAt = -Infinity;
    this._panoramaTiltBaseline = undefined;
    this._nativeCurrentImageMarker?.setFanHeightScale(1);
    this._headingImageRevision++;
  }

  private syncPanoramaHeadingRenderer(): void {
    const viewer = this.mapillaryViewer;
    if (viewer && viewer === this._headingRendererViewer) return;
    this.releasePanoramaHeadingRenderer();
    const revision = this._headingImageRevision;
    if (!viewer) return;

    try {
      viewer.addCustomRenderer({
        id: "mapillary-panorama-heading",
        renderPass: RenderPass.Opaque,
        onAdd() {},
        // Direction comes from each view matrix, independent of the local origin.
        onReference() {},
        onRemove() {},
        render: (_context, matrix) => this.samplePanoramaHeading(viewer, matrix),
      });
      this._headingRendererViewer = viewer;
      void viewer.getImage().then(image => {
        if (this._headingRendererViewer !== viewer || this._headingImageRevision !== revision) return;
        this._headingPanoramaId = image?.cameraType === "spherical" ? String(image.id) : null;
        if (this._headingPanoramaId) viewer.resize();
      }).catch(() => { /* The next image event can confirm the active panorama. */ });
    } catch (error) { this.log("Panorama camera orientation is unavailable", error); }
  }

  private samplePanoramaHeading(viewer: Viewer, matrix: ArrayLike<number>): void {
    const view = this.state.jimuMapView?.view;
    if (view?.type !== "3d" || view.destroyed || this._isFlyInActive || !this.hasPanoramaHeading()) return;
    const up = -matrix[10], horizontal = Math.hypot(matrix[2], matrix[6]);
    if (!Number.isFinite(up) || !Number.isFinite(horizontal) || Math.hypot(up, horizontal) <= 1e-6) return;
    const pitch = Math.atan2(up, horizontal) * 180 / Math.PI;
    const imageId = this._headingPanoramaId;
    if (imageId === null) return;

    let baseline = this._panoramaTiltBaseline;
    let tiltRebased = false;
    if (this.state.syncHeading) {
      const tilt = view.camera.tilt;
      if (!baseline || baseline.view !== view || baseline.imageId !== imageId) {
        baseline = this._panoramaTiltBaseline = { view, imageId, pitch, lastPitch: pitch, tilt, appliedTilt: tilt };
      } else if (view.interacting || Math.abs(baseline.appliedTilt - tilt) >= 0.5) {
        // Use the last rendered pitch so a manual map tilt cannot consume the next panorama drag.
        const reference = view.interacting ? pitch : baseline.lastPitch;
        tiltRebased = !view.interacting;
        baseline = this._panoramaTiltBaseline = { view, imageId, pitch: reference, lastPitch: pitch, tilt, appliedTilt: tilt };
      }
      baseline.lastPitch = pitch;
    }

    const now = performance.now();
    if (!tiltRebased && now - this._headingSampleAt < 80) return;
    this._headingSampleAt = now;
    if (this._nativeCurrentImageMarker) {
      const heightDelta = Math.max(-0.4, Math.min(0.4, pitch * 0.014));
      this._nativeCurrentImageMarker.setFanHeightScale(Math.round((1 + heightDelta) * 10) / 10);
    }
    if (!baseline || !this.state.syncHeading || view.interacting || this._edgeFollowPan?.view === view ||
        this._headingFrame !== null) return;
    const heading = panoramaSceneHeading(matrix) ?? view.camera.heading;
    const headingChanged = sceneHeadingChanged(view.camera.heading, heading);
    const image = this._liveSequenceFrames.find(imageId) ??
      this.state.sequenceImages.find(frame => String(frame.id) === imageId);
    const anchor = image && Number.isFinite(image.lon) && Number.isFinite(image.lat)
      ? this.getCoverageDisplayPosition(String(imageId), image.lon, image.lat)
      : undefined;
    const makePoint = (properties: __esri.PointProperties) => new this.ArcGISModules.Point(properties);
    const ground = anchor && renderedGroundPoint(view, makePoint({
      longitude: anchor.lon, latitude: anchor.lat, spatialReference: { wkid: 4326 },
    }), makePoint);
    const tilt = briefPanoramaTilt(up, horizontal, baseline.pitch, baseline.tilt);
    if (!headingChanged && Math.abs(tilt - view.camera.tilt) < 0.5) return;
    this._headingFrame = requestAnimationFrame(() => {
      this._headingFrame = null;
      if (this.mapillaryViewer !== viewer || this.state.jimuMapView?.view !== view || view.destroyed ||
          view.interacting || this._isFlyInActive || this._edgeFollowPan?.view === view ||
          !this.state.syncHeading || !this.hasPanoramaHeading() || this._headingPanoramaId !== imageId ||
          this._panoramaTiltBaseline !== baseline || Math.abs(view.camera.tilt - baseline.appliedTilt) >= 0.5) return;
      const current = view.camera;
      const camera = current.clone();
      const position = current.position;
      camera.heading = heading;
      camera.tilt = tilt;
      const screen = ground && view.toScreen(ground);
      // Follow an on-screen marker at its current pixel offset. A manual pan
      // becomes the next starting composition without saving screen coordinates.
      if (anchor && Number.isFinite(ground?.z) && screen &&
          screen.x >= 0 && screen.x <= view.width && screen.y >= 0 && screen.y <= view.height &&
          [position.longitude, position.latitude, position.z].every(Number.isFinite)) {
        const target = { longitude: anchor.lon, latitude: anchor.lat, altitude: ground.z };
        const currentOffset = geodeticToEnu(position.longitude, position.latitude, position.z,
          target.longitude, target.latitude, target.altitude);
        if (currentOffset.every(Number.isFinite) && Math.hypot(...currentOffset) > 0.1) {
          let offset = panoramaOrbitOffset(currentOffset, current, camera);
          if (offset.z <= 0) {
            camera.tilt = current.tilt;
            offset = panoramaOrbitOffset(currentOffset, current, camera);
          }
          if (offset.z > 0) {
            const next = enuToWgs84(offset, target);
            camera.position = makePoint({
              longitude: next.lon, latitude: next.lat, z: next.alt, spatialReference: { wkid: 4326 },
            });
          }
        }
      } else if (ground) {
        camera.tilt = current.tilt;
      }
      if (camera.tilt === current.tilt && !headingChanged) return;
      baseline.appliedTilt = camera.tilt;
      view.camera = camera;
    });
  }

  /** Toggle camera/map heading synchronization and publish its existing feedback. */
  private handleToggleSyncHeading = () => {
    const newSyncHeading = !this.state.syncHeading;
    this._panoramaTiltBaseline = undefined;
    this.setState({ syncHeading: newSyncHeading });

    this.showToast(
      headingSyncFeedback(newSyncHeading, key => this._t(key)),
    );
  };

  // Helper for Debug Logging
  private log = (...args: any[]) => {
    if (this.props.config.debugMode) {
      // Adds a prefix so you can easily filter in Chrome DevTools
      console.log("%c[Mapillary Widget]", "color: #37d582; font-weight: bold;", ...args);
    }
  };

  /** Schedule nearby discovery for the paused frame; expanded requests widen the sample on demand.
   * @param immediate Bypass the normal discovery delay when the tray first opens.
   * @param expanded Search the larger sample requested by the user.
   */
  private refreshNearbyAfterPause = (immediate = false, expanded = false) => {
    const image = this._liveSequenceFrames.find(String(this.state.imageId)) || this.state.sequenceImages.find((img: { id: string; lat: number; lon: number }) => String(img.id) === this.state.imageId);
    if (image && this._userPaused) this.fetchNearbyImages(image.lat, image.lon, String(image.id), immediate, expanded);
  };
  private _nearbyDemandVisible = false;
  private _nearbyPointerInside = false;
  private nearbyPanelVisible = () => !!this.state.nearbyStripOpen && this.state.imageTrayTab !== 'object' &&
    this.props.state !== 'CLOSED' && this.props.visible !== false && !this.state.isLoading && this._imageryOpeningRequest == null &&
    (!this._currentImagePresentation || !!this.state.jimuMapView?.view?.map && this._currentImagePresentation.owns(this.state.jimuMapView.view.map));
  /**
   * Schedule nearby discovery around the display anchor only while the nearby panel is eligible.
   * The discovery owner controls debounce, interaction pauses and request cancellation.
   * @param lat Anchor latitude in WGS84 degrees.
   * @param lon Anchor longitude in WGS84 degrees.
   * @param imageId Current capture excluded by discovery.
   * @param immediate Request discovery without the usual scheduling delay.
   * @param expanded Use the larger user-requested discovery sample.
   */
  private fetchNearbyImages(lat: number, lon: number, imageId: string, immediate = false, expanded = false) {
    if (!this.nearbyPanelVisible()) return;
    this._nearbyDiscovery ??= new NearbyImageDiscovery({
      getState: () => this.state,
      update: patch => this.setState(patch),
      isPaused: () => this._userPaused,
      isVisible: () => this.nearbyPanelVisible(),
      isInteracting: () => this._nearbyPointerInside,
      getToken: () => this.accessToken,
      isInitialLoad: () => this._isInitialImageLoad,
      markInitialLoadComplete: () => { this._isInitialImageLoad = false; },
      runBackground: (work, signal) => this.runSequenceBackground(work, signal),
    });
    const anchor = this.getCoverageDisplayPosition(String(imageId), lon, lat);
    this._nearbyDiscovery.schedule(anchor.lat, anchor.lon, imageId, immediate, expanded);
  }

  private readonly _nearbyImageSelection = new NearbyImageSelection<__esri.MapView | __esri.SceneView>({
    viewer: () => this.mapillaryViewer,
    selection: () => this._selectionRequestId,
    view: () => this.state.jimuMapView?.view,
    cancelDiscovery: () => this._nearbyDiscovery?.cancel(),
    select: id => { this.highlightNearbyPin(null); this._nearbySelectedId = id; this.forceUpdate(); },
    heading: (heading, view) => { this._lastBearing = heading; if (view) this.requestConeRedraw(view); if (this._minimapReady) this.updateMinimapTracking(); },
    warn: error => this.log('[Mapillary nearby] Image selection failed:', error),
  });

  /** Open a tray capture; the owner restores heading only for the current selection. */
  private selectNearbyImage(img: NearbyImage): Promise<void> {
    return this._nearbyImageSelection.open(img);
  }

  /**
   * Places or removes a temporary highlight pin on the ArcGIS map to indicate
   * the geographic position of a hovered nearby-image thumbnail.
   * Only one pin exists at a time, calling this method always removes the
   * previous graphic before adding a new one. Pass `null` to clear the pin
   * without adding a replacement (e.g. on mouse-leave).
   * @param img - The nearby image whose coordinates should be pinned, or
   *              `null` to remove the existing pin.
   */
  private highlightNearbyPin(img: NearbyImage | null) {
    this._nearbyHoverAbort?.abort(); this._nearbyHoverAbort = null;
    this._nearbyHighlight ??= new NearbyImageHighlight<__esri.Graphic>();
    const view = this.state.jimuMapView?.view, pose = img && nearbyImagePose(img);
    if (!view || !img || !pose || String(img.id) === String(this.state.imageId) || (this._currentImagePresentation && !this._currentImagePresentation.owns(view.map))) {
      this._nearbyHighlight.update(view, this.ArcGISModules, this.state, null); return;
    }
    const context = this.coverageSelectionContext();
    const anchor = this._coverageSelectionTargets.anchor(context, String(img.id));
    if (anchor || !context.enabled || !context.individual) {
      this._nearbyHighlight.update(view, this.ArcGISModules, this.state, img, anchor ? { lon: anchor.lon, lat: anchor.lat } : undefined); return;
    }
    // Resolve the exact ID from shared coverage bytes before displaying a new
    // preview; nearby API coordinates must never snap to a neighbouring image.
    this._nearbyHighlight.clear();
    const controller = new AbortController(); this._nearbyHoverAbort = controller;
    void this.resolveNearbyPreviewAnchor(view, img, pose, controller);
  }

  /**
   * Resolve the exact nearby capture in native coverage before drawing its hover pin.
   * Abort/view/selection checks prevent a departed thumbnail from publishing a late marker.
   */
  private async resolveNearbyPreviewAnchor(view: __esri.MapView | __esri.SceneView, img: NearbyImage, pose: { lon: number; lat: number }, controller: AbortController): Promise<void> {
    const context = { ...this.coverageSelectionContext() }, token = this.accessToken;
    const current = () => this._nearbyHoverAbort === controller && !controller.signal.aborted && this.state.jimuMapView?.view === view && !view.destroyed &&
      this.accessToken === token && this.state.turboModeActive && this.props.state !== 'CLOSED' && this.props.visible !== false &&
      (!this._currentImagePresentation || this._currentImagePresentation.owns(view.map)) &&
      this.coverageSelectionContext().revision === context.revision && this.coverageSelectionContext().layer === context.layer;
    try {
      const zoom = ZOOM.TILE_FETCH, n = 2 ** zoom, latitude = Math.max(-85.05112878, Math.min(85.05112878, pose.lat));
      const x = Math.max(0, Math.min(n - 1, Math.floor((pose.lon + 180) / 360 * n))), y = Math.max(0, Math.min(n - 1, Math.floor((1 - Math.asinh(Math.tan(latitude * Math.PI / 180)) / Math.PI) / 2 * n)));
      const tiles: [number, number, number][] = [[x, y, zoom]];
      for (const [key] of this._turboTileCache.snapshot()) {
        const [z, tx, ty] = key.split('/').map(Number); if (z === zoom && Math.abs(tx - x) <= 1 && Math.abs(ty - y) <= 1 && (tx !== x || ty !== y)) tiles.push([tx, ty, z]);
      }
      for (const tile of tiles) {
        if (!current()) return;
        const [tx, ty, z] = tile, buffer = this._turboTileCache.get(`${z}/${tx}/${ty}`) ?? await this.runSequenceBackground(signal => this.getTurboTileBuffer(tile, signal, false, undefined, false, false, 'nearbyPreview'), controller.signal);
        if (!current()) return; if (!buffer.byteLength) continue;
        let decoded: VectorTile | undefined;
        const decode = () => decoded ??= new VectorTile(new Pbf(new Uint8Array(buffer)));
        const index = this._sequenceTileIndex.has(buffer) ? await this.getSequenceTileIndex(buffer, controller.signal, false, decode, 'nearbyPreview') : await this.runSequenceBackground(signal => this.getSequenceTileIndex(buffer, signal, false, decode, 'nearbyPreview'), controller.signal); if (!current()) return;
        const point = nativeImageAnchor(buffer, index, decode, tile, String(img.id));
        if (!point) continue;
        this._coverageSelectionTargets.retain(this.coverageSelectionContext(), String(img.id), new this.ArcGISModules.Point({ ...point, spatialReference: { wkid: 3857 } })); break;
      }
    } catch (error) { if (current() && (error as any)?.name !== 'AbortError') this.log('[Mapillary nearby] Coverage alignment unavailable:', error); }
    if (current()) {
      const anchor = this.getCoverageDisplayPosition(String(img.id), pose.lon, pose.lat);
      this._nearbyHighlight?.update(view, this.ArcGISModules, this.state, img, anchor);
    }
  }

  private getFeatureZoomThresholds(view: __esri.MapView | __esri.SceneView) {
    return {
      coverage: ZOOM.FEATURES_COVERAGE,

      interactive: ZOOM.FEATURES_INTERACTIVE,
    };
  }

  // #endregion UTILITIES

  // Main UI rendering logic
  // Contains 3 key zones:
  //   1. Map + Viewer area
  //   2. Overlay controls (sequence selector, info, legend)
  //   3. Fullscreen mode portal
  // Conditional rendering is used for:
  //   - Spinner overlay (isLoading)
  //   - Initial empty message
  //   - Sequence dropdown (availableSequences.length > 1)
  //   - Info box + legend (only when image loaded)
  private _runtimeLocale: LocaleValue | null = null;
  private get _presentation() { return this._runtimeLocale?.presentation || englishPresentation; }
  private _owned = (source: string, values?: Record<string, string | number>) => this._runtimeLocale?.owned(source, values) ?? englishPresentation.text(source, values);
  private _presentationHandle: { remove(): void } | null = null;
  private _presentationOwner: unknown = null;
  /** Subscribe to committed presentation changes and release the prior subscription; refresh callbacks do not select data. */
  private bindPresentation = (locale: LocaleValue) => {
    if (this._presentationOwner === locale.presentation) return;
    this._presentationHandle?.remove(); this._presentationOwner = locale.presentation;
    this._presentationHandle = locale.presentation.onChange(() => this.refreshPresentation());
  };
  private _localizedCloudSummary?: () => string;
  /** Refresh visible localized summaries, legends and popup labels without replacing their data sources. */
  private refreshPresentation() {
    const summary = this._localizedCloudSummary?.(); if (summary && this.state.pointCloudVisible) this.setState({ pointCloudSummary: summary });
    this._explorerLayerControls?.refreshLocale();
    this._mapSymbolLegend?.refreshLocale(); this._places?.refreshLocale(); this._elevationProfile?.refreshLocale();
    const layer = this._sharedNotesLayer as any;
    if (layer && !layer.destroyed) {
      const popup = layer.popupTemplate;
      if (popup) { popup.title = this._owned(popup.title); for (const section of popup.content?.toArray?.() || (Array.isArray(popup.content) ? popup.content : [])) for (const info of section.fieldInfos || []) if (info.label) info.label = this._owned(info.label); for (const action of popup.actions?.toArray?.() || popup.actions || []) if (action.title) action.title = this._owned(action.title); }
      const renderer = layer.renderer?.clone?.(); if (renderer?.uniqueValueInfos) { renderer.uniqueValueInfos = renderer.uniqueValueInfos.map((entry: any) => ({ ...entry, label: this._owned(entry.label) })); layer.renderer = renderer; }
    }
  }
  private _t = (key: MessageKey, values?: Record<string, string | number>) => this._runtimeLocale?.t(key, values) ?? message(en, key, values);
  /** Supply the active locale to the runtime render adapter; side-effectful presentation refresh follows locale commit. */
  private renderLocaleContent = (locale: LocaleValue) => { this._runtimeLocale = locale; return this.renderLocalizedContent(); };
  /** Provide widget-scoped localization and delegate layout orchestration to the localized render adapter. */
  render() {
    if (this._sceneTrial === 'sceneOnly') {
      // Observe the host map without initializing imagery, attaching layers or
      // registering click/hover handlers. A full reload restores normal startup.
      const id = this.props.useMapWidgetIds?.[0];
      return id ? <div style={widgetLayout.mapConnectionHost}>
        <JimuMapViewComponent useMapWidgetId={id} onActiveViewChange={this.observeSceneOnly} />
      </div> : null;
    }
    return <WidgetLocaleProvider key={this.props.id} appLocale={this.props.intl?.locale} widgetId={this.props.id}
      defaultLanguage={this.props.config.widgetLanguage || "auto"} allowUserChoice={this.props.config.allowUserLanguageChoice !== false}><LocaleContent render={this.renderLocaleContent} onCommit={this.bindPresentation} /></WidgetLocaleProvider>;
  }

  /**
   * Compose existing feature panels and stateless viewer views from live state and callbacks.
   * Keep SDK containers ref-owned and empty; fullscreen portal ownership remains here rather than in feature views.
   */
  private renderLocalizedContent() {
    const mapWidgetId = this.props.useMapWidgetIds?.[0];

    const allowUserThemeChoice = appearance.canSelectVisitorTheme(this.props.config.allowUserThemeChoice);
    const widgetTheme = appearance.resolveWidgetTheme(this.props.config.widgetTheme, allowUserThemeChoice, this.state.widgetTheme);
    const appearanceStyle = appearance.widgetThemeStyles[widgetTheme];

    // This is the viewer container. It will be placed either in normal widget or fullscreen portal.
    const sceneAvailable=this.sceneLassoAvailable();
    const sceneLasso=sceneAvailable && (this.state.cloudDisplay.target==='scene' || !!this.state.sceneLasso);
    const pointsForHistory=this._filteredPointCloudPoints;
    const edits=this.gpuSession?.hideHistory;
    const visibility=sceneAvailable && !this.state.pointCloudSceneFocus && !this.gpuSession?.sourceNumber &&
      edits?.points===pointsForHistory ? edits : undefined;
    const selectionRedo=this.lassoSelections.redoCount(pointsForHistory);
    const redoCount=selectionRedo+(visibility ? this.lassoSelections.visibilityRedoCount(visibility.future) : 0);
    const undoEdit=this.lassoSelections.canUndo(pointsForHistory) ? ()=>this.undoLasso()
      : !this.lassoSelections.polygon(pointsForHistory) && visibility?.past.length ? this.undoHide : undefined;
    const redoEdit=selectionRedo ? ()=>this.undoLasso('redo') : visibility?.future.length ? this.redoHide : undefined;
    const lassoFeedback=this.lassoSelections.feedback(this._filteredPointCloudPoints);
    const coveragePresentation = this.getCoverageBarPresentation();
    const viewerSurface = (
      <ViewerSurface folderUrl={this.props.context?.folderUrl}
        preparing={this.state.showIntro && !this.state.filtersLoaded}
        guidance={mapWidgetId && !this.state.imageId ? coveragePresentation : undefined}
        onGuideAction={action => void this.handleTurboWarningAction(action)}
        observerRef={this.state.isViewshedMode?this.observerPin:undefined} observerLabel={this.showObserverLabel?this._owned('Observer'):undefined}
        viewerRef={this.viewerContainer} measurementRef={this.measureLabelRef}
        t={this._t} imageId={this.state.imageId} isLoading={this.state.isLoading}
        turboLoading={this.state.turboLoading} featuresLoading={this.state.featuresLoading}
        noImageMessageVisible={this.state.noImageMessageVisible}
        lasso={{
          contours: this.state.isLassoMode && this.state.pointCloudVisible && !this.state.pointCloudLoading &&
            !this.state.pointCloudPrevious && this.state.cloudDisplay?.target!=='scene' && !this.state.cloudDisplay?.comparing
            ? this.photoOutlineRef : undefined,
          previewRef:this.lassoPreviewRef,
          ...this.lassoSelections?.outline(this._filteredPointCloudPoints,this.state.lassoPolygon,this.state.lassoOperation),
          active: this.state.isLassoMode && (!this.sceneLassoAvailable?.() || (!this.state.sceneLasso && this.state.cloudDisplay.target!=='scene') || !!this.state.lassoDepthPicking), polygon: this.state.lassoPolygon,
          drawingRef:this.bindPhotoLasso,
          onStart: this.state.lassoDepthPicking ? this.handleLassoDepthPick : this.handleLassoStart, onMove: this.handleLassoMove,
          onEnd: this.handleLassoEnd, onCancel: this.handleLassoCancel
        }}
        loading={{
          selectionKey: `${this._mapClickRevision}/${this._selectionRequestId}`,
          loading: this.state.isLoading || !!this.state.coverageFrameResolving,
          hasImage: !!this._lastSuccessfulSelection, representative: !!this.state.imageryRepresentative,
          resolving: !!this.state.coverageFrameResolving || !!this._selectionRetry?.nearestToClick,
          progress: this.state.sequenceRouteProgress, onCancel: this.cancelNearestFrameSelection
        }}>
        {/* IMAGE UTILITY GROUP */}
        {this.state.imageId && (
          <ImageUtilityGroup
            widgetThemePreference={this.state.widgetTheme} onWidgetThemeChange={allowUserThemeChoice ? this.setWidgetTheme : undefined}
            appearanceStyle={appearanceStyle}
            hideTimeTravel={this.props.config.hideTimeTravel}
            hideShareButton={this.props.config.hideShareButton}
            hideImageDownload={this.props.config.hideImageDownload}
            hideSyncHeadingButton={this.state.isFullscreen || this.props.config.hideSyncHeadingButton}
            hideCenterMapButton={this.state.isFullscreen || this.props.config.hideCenterMapButton}
            hasTimeTravel={this.state.hasTimeTravel}
            isDownloading={this.state.isDownloading}
            syncHeading={this.state.syncHeading}
            mapFollowEnabled={this.props.config.syncMapWithImage === true && !this.state.isFullscreen}
            hideMapFollowButton={this.props.config.hideMapFollowButton}
            lockToImage={this.state.lockToImage}
            onToggleImageLock={() => this.setState(previous => ({ lockToImage: !previous.lockToImage }), () => {
              const view = this.state.jimuMapView?.view;
              const image = this._liveSequenceFrames.current || this._liveSequenceFrames.find(this.state.imageId);
              if (this.state.lockToImage && view && image && String(image.id) === String(this.state.imageId)) this.syncMapToImage(image, view);
            })}
            is3D={this.state.jimuMapView?.view?.type === "3d"}
            imageId={this.state.imageId}
            sequenceImages={this.state.sequenceImages}
            loadTimeTravelPreview={this.loadTimeTravelPreview}
            sharedComparison={!this._incomingComparisonOpened && this._startupUrlParameters
              ? readSharedComparison(this._startupUrlParameters) : undefined}
            onOpenSharedComparison={this.markIncomingComparisonOpened}
            onShareComparison={this.copyComparisonLink}
            onAddComparisonNote={this.addComparisonToWorkspace}
            onTimeTravel={(lat, lon, imageId) => {
              const url = `https://www.mapillary.com/app/time-travel?lat=${lat}&lng=${lon}&z=17&pKey=${imageId}&focus=photo`;
              window.open(url, "_blank", "noopener,noreferrer");
            }}
            onShare={this.copyShareLink}
            onDownload={this.downloadActiveImage}
            onToggleSyncHeading={this.handleToggleSyncHeading}
            onCenterMap={this.handleCenterMap}
            hidePointCloud={this.state.isFullscreen || this.props.config.hidePointCloud}
            pointCloudLoading={this.state.pointCloudLoading}
            pointCloudSummary={this.state.pointCloudSummary}
            pointCloudIncomplete={this.state.pointCloudIncomplete}
            onRetryPointCloud={this.retryPointCloud}
            pointCloudAutoPaused={!!this.state.pointCloudAutoPaused}
            pointCloudActive={!!this._pointCloudAcquisition.active}
            pointCloudVisible={this.state.pointCloudVisible}
            pointCloudAvailable={this.state.pointCloudAvailable}
            pointCloudFollowImages={!!this.state.pointCloudFollowImages}
            onPointCloudFollowImagesChange={(enabled: boolean) => {
              this._pointCloudAcquisition.resetFailures();
              this.setState({ pointCloudFollowImages: enabled, pointCloudAutoPaused: false });
              if (!enabled) this._pointCloudAcquisition.cancelFollow();
            }}
            onTogglePointCloud={this.togglePointCloud}
          />
        )}

        {/* NEARBY CAPTURES BOTTOM STRIP */}
        {this.state.nearbyStripOpen && <ImageTray state={this.state}
          selectedNearbyId={this._nearbySelectedId} formatLocale={this._runtimeLocale?.formatLocale}
          t={this._runtimeLocale?.t ?? this._t} owned={this._runtimeLocale?.owned ?? this._owned}
          onChangeTab={tab => { this.highlightNearbyPin(null); if (tab === 'object') this.revealDetectionTools(); this.setState({ imageTrayTab: tab }); }}
          onSearchMore={(expanded = true) => this.refreshNearbyAfterPause(true, expanded)}
          onClose={() => { this.highlightNearbyPin(null); this.setState({ nearbyStripOpen: false }); }}
          onNearbyPointerEnter={event => { if (event.pointerType === 'mouse' || event.pointerType === 'pen') this._nearbyPointerInside = true; }}
          onNearbyPointerLeave={() => { this._nearbyPointerInside = false; this._nearbyDiscovery?.flush(); }}
          onSelectNearby={this.selectTrayImage} onHighlightNearby={this.highlightTrayImage}
          onSelectAssociated={this._handleSelectAlternateImage}
          onRetryAssociated={() => { const location = this.state.selectedFeatureLocation; const id = this.state.selectedFeatureMetadata?.id; if (location && id) void this.fetchAlternateImages(id, location.lat, location.lon); }} />}
      </ViewerSurface>
    );
    const viewerArea = (
      <React.Fragment>
        {viewerSurface}
        {this.state.isFullscreen && this.renderCloudPointCard()}
        <style>{widgetLayout.toastRules}</style>
        {this.state.cloudStreaming && !this.state.pointCloudLoading && (
          <span role="status" style={{position:'absolute',top:8,left:8,zIndex:5,pointerEvents:'none',
            fontSize:11,padding:'4px 8px',borderRadius:6,color:'#edfff9',background:'rgba(18,29,32,.88)'}}>
            <span aria-hidden="true" style={{color:'#60e5b6'}}>● </span><OwnedMessage source={"Loading point cloud…"} />
          </span>
        )}
        {this.state.pointCloudLoading ? (
          <PointCloudProgressToast cancelLabel={this._t('uiCancel')} onCancel={this.togglePointCloud}>
            {this.state.toastMessage || <OwnedMessage source={this.loadingCoverage==='street'?'Loading street sequence…':
              this.loadingCoverage==='area'?(this.state.cloudArea?.mode==='all'?'Loading max coverage…':'Loading surrounding area…'):'Loading point cloud…'} />}
          </PointCloudProgressToast>
        ) : this.state.toastMessage && (
          <div className="mly-toast" role="status" aria-atomic="true" style={widgetLayout.toastContainer}>
            <div style={widgetLayout.toastMessage}>{this.state.toastMessage}</div>
          </div>
        )}
      </React.Fragment>
    );

    /**
     * NORMAL MODE BLOCK (inside widget bounds)
     */
    const coverageNoticeVisible = !!this.state.zoomWarningMessage && this.shouldShowCoverageNotice();
    const coverageBarVisible = this.shouldShowCoverageBar();
    const coverageBarHint = this.getCoverageBarHint(false, coveragePresentation);
    const guideContext = this.getExplorerGuideContext();
    const coverageHelpId = `${this.props.id || "mapillary"}-coverage-help`;

    const dismissDetection = () => this.setState({showTrafficSignsFilterBox:false,showObjectsFilterBox:false});
    const filterView = (coverage: boolean, onDismiss=dismissDetection) => (
          <FilterBar onDismiss={onDismiss}
            appearanceStyle={appearanceStyle}
            detectionLabelZoom={this.state.currentZoom}
            detectionAreaView={this.state.jimuMapView?.view}
            loadAreaDetectionCategories={this.loadAreaDetectionCategories}
            loadDetectionThumbnails={this.loadDetectionThumbnails}
            signSpriteScale={this.state.signSpriteScale || 1}
            objectSpriteScale={this.state.objectSpriteScale || 1}
            signLabels={this.state.signLabels === true} objectLabels={this.state.objectLabels === true}
            onDetectionLabelsChange={this.changeDetectionLabels}
            signReduceOverlap={this.state.signReduceOverlap === true} objectReduceOverlap={this.state.objectReduceOverlap === true}
            onDetectionOverlapChange={this.changeDetectionOverlap}
            signDisplayMode={this.state.signDisplayMode || 'selected'} objectDisplayMode={this.state.objectDisplayMode || 'selected'}
            onDetectionDisplayModeChange={this.changeDetectionDisplayMode}
            signOpacity={this.state.signOpacity ?? 1} objectOpacity={this.state.objectOpacity ?? 1}
            onDetectionOpacityChange={this.changeDetectionOpacity} onDetectionDisplayReset={this.resetDetectionDisplay}
            onSpriteScaleChange={this.changeMapFeatureSpriteScale}
            showTurboFilterBox={coverage}
            showTrafficSignsFilterBox={!coverage && this.state.showTrafficSignsFilterBox}
            showObjectsFilterBox={!coverage && this.state.showObjectsFilterBox}
            turboFilterUsername={this.state.turboFilterUsername}
            turboFilterOrganization={this.state.turboFilterOrganization}
            onTurboOrganizationChange={value => this.changeCoverageOrganization(value)}
            onTurboOrganizationEnter={() => this.changeCoverageOrganization(this.state.turboFilterOrganization, true)}
            onTurboOrganizationClear={() => this.changeCoverageOrganization("", true)}
            turboFilterStartDate={this.state.turboFilterStartDate}
            turboFilterEndDate={this.state.turboFilterEndDate}
            turboFilterIsPano={this.state.turboFilterIsPano}
            turboFilterOnFoot={this.state.turboFilterOnFoot}
            onTurboTravelMethodChange={this.changeTravelMethod}
            turboColorByDate={this.state.turboColorByDate}
            turboModeActive={this.state.turboModeActive}
            turboCreator={this.props.config.turboCreator}
            turboOrganization={this.props.config.turboOrganization}
            trafficSignsSelectedCodes={this.state.trafficSignsSelectedCodes}
            objectsSelectedCodes={this.state.objectsSelectedCodes}
            onTrafficSignCategoriesChange={this.onTrafficSignCategoriesChange}
            onObjectCategoriesChange={this.onObjectCategoriesChange}
            trafficSignsFilterValue={this.state.trafficSignsFilterValue}
            trafficSignsOptions={this.state.trafficSignsOptions}
            objectsFilterValue={this.state.objectsFilterValue}
            objectsOptions={this.state.objectsOptions}
            onTurboUsernameChange={(val) => this.setState({ turboFilterUsername: val }, () => this.debouncedTurboFilter())}
            onTurboUsernameEnter={() => {
              this.debouncedTurboFilter.cancel?.();
              const val = this.state.turboFilterUsername.trim();
              if (this.state.jimuMapView && this.state.turboModeActive) {
                if (val) this.enableTurboCoverageLayer(val);
                else this.enableTurboCoverageLayer();
              }
            }}
            onTurboUsernameClear={() => this.setState({ turboFilterUsername: "" }, () => this.enableTurboCoverageLayer())}
            onTurboStartDateChange={(dateString) => this.setState({ turboFilterStartDate: dateString }, () => this.debouncedTurboFilter())}
            onTurboEndDateChange={(dateString) => this.setState({ turboFilterEndDate: dateString }, () => this.debouncedTurboFilter())}
            onTurboIsPanoChange={(newVal) => {
              this.setState({ turboFilterIsPano: newVal }, () => {
                if (this.state.turboModeActive) { void this.enableTurboCoverageLayer(); return; }
                const rebuild = async () => {
                  let creatorId: number | undefined = undefined;
                  const username = this.state.turboFilterUsername?.trim();
                  if (username) creatorId = (await this.getUserIdFromUsername(username)) || undefined;
                  this.rebuildCoverageLayer(
                    creatorId,
                    this.state.turboFilterStartDate || undefined,
                    this.state.turboFilterEndDate || undefined,
                    newVal,
                    this.state.qualityViewActive,
                    this.state.selectedQualityBand,
                  );
                  if (this.state.turboModeActive) await this.enableTurboCoverageLayer();
                };
                rebuild();
              });
            }}
            onTurboColorByDateChange={(val) => this.setState({ turboColorByDate: val }, () => this.debouncedTurboFilter())}
            onTrafficSignsFilterChange={async (selected: FilterOption) => {
              this.setState({ trafficSignsFilterValue: selected }, async () => {
                if (!this.state.jimuMapView) return;
                const newName = selected.value;
                let filterCode = newName;
                if (newName !== DEFAULT_FILTER_LABELS.TRAFFIC_SIGNS) {
                  const spriteData = await loadSpriteMetadata(`${this.spriteUrls.TRAFFIC_SIGNS}.json`);
                  const code = Object.keys(spriteData).find((c) => formatTrafficSignName(c) === newName);
                  filterCode = code || newName;
                }
                this.filterTrafficSignsVTLayer(filterCode);
              });
            }}
            onObjectsFilterChange={async (selected: FilterOption) => {
              this.setState({ objectsFilterValue: selected }, async () => {
                if (!this.state.jimuMapView) return;
                const newName = selected.value;
                let filterCode = newName;
                if (newName !== DEFAULT_FILTER_LABELS.OBJECTS) {
                  const spriteData = await loadSpriteMetadata(`${this.spriteUrls.OBJECTS}.json`);
                  const code = Object.keys(spriteData).find((c) => (objectNameMap[c] || c) === newName);
                  filterCode = code || newName;
                }
                this.filterObjectsVTLayer(filterCode);
              });
            }}
          />
    );
    const normalMode = (
      <MobileViewerPane memory={this.viewerSnap} notes={this.state.fieldNotesListOpen} active={(!!this.state.imageId || this.state.fieldNotesListOpen) && this.props.state !== 'CLOSED'}
        theme={appearanceStyle}
        label={this.state.fieldNotesListOpen ? this._t("uiNotes") + " · " + this._owned("Resize image viewer") : this._owned("Resize image viewer")}>
      <div
        dir={this._runtimeLocale?.direction || "ltr"} lang={this._runtimeLocale?.formatLocale || "en-US"} className={`widget-mapillary jimu-widget ${this.state.showAiTags ? "" : "hide-mly-tags"}`}
        style={{ ...widgetLayout.widgetContainer, ...appearanceStyle, minHeight:0, flex:"1 1 0" }}
      >
        {/* wraping this logic component in display:none so it doesn't break the Flex layout */}
        <div style={widgetLayout.mapConnectionHost}>{mapWidgetId ? <JimuMapViewComponent useMapWidgetId={mapWidgetId} onActiveViewChange={this.onActiveViewChange} /> : null}</div>

        {/* showing error only if strictly needed,
                    separate from the logic component
                    missing map widget warning overlay*/}
        {!mapWidgetId && (
          <div style={widgetLayout.missingMapContainer}>
            <div style={widgetLayout.missingMapCard}>
              <div style={widgetLayout.missingMapIcon}>
                <Icons.Warning size={36} />
              </div>

              <h3 style={widgetLayout.missingMapTitle}> {this._t('appMapConnectionRequired')} </h3>

              <p style={widgetLayout.missingMapText}> {this._t('appTheMapillaryExplorerNeedsToBeLinkedToA')} </p>

              <div style={widgetLayout.missingMapInstructionsBox}>
                <div style={widgetLayout.missingMapInstructionsTitle}> {this._t('appHowToFix')} </div>
                <ol style={widgetLayout.missingMapInstructionsList}>
                  <li>
                    {this._t('appOpenThisWidgetS')} <b> {this._t('appSettings')} </b>  {this._t('appPanel')} </li>
                  <li>
                    {this._t('appGoToThe')} <b> {this._t('appSource')} </b>  {this._t('appTab')} </li>
                  <li>
                    {this._t('appClick')} <b> {this._t('appSelectMapWidget')} </b>
                  </li>
                  <li> {this._t('appSelectYourTargetMapName')} </li>
                </ol>
              </div>
            </div>
          </div>
        )}

        {/* Empty React-owned host: the SDK profile reserves its own space above imagery on mobile. */}
        <div ref={this.setProfileFlowHost} className="mly-profile-flow-dock" style={widgetLayout.profileFlowDock} />
        <div className="mx-frame">
        <div className="mx-shell">
          {/* Control Bar */}
          <ControlBar filterCount={guideContext.length}
            detectionPanel={done=>filterView(false,done)}
            onDismissDetection={dismissDetection}
            coveragePanel={this.state.showTurboFilterBox ? filterView(true) : null}
            sequenceHost={this.viewerContainer}
            hasFrame={!!this.state.imageId}
            onTransportIntent={this.recordTransportIntent}
            signSpritesStatus={this.state.signSpritesStatus} objectSpritesStatus={this.state.objectSpritesStatus}
            hideTurboFilter={this.props.config.hideTurboFilter}
            onToggleNerf={this.canToggleNerf() ? this.toggleNerf : undefined}
            nerfActive={!this.state.nerfHidden}
            enablePlaces={this.props.config.enablePlaces === true || !!this._placesVectorLayer}
            placesAvailable={!!this._placesVectorLayer || !!placesSourceKey(this.props.config)}
            placesActive={this.state.placesActive} placesPanelOpen={this.state.placesPanelOpen}
            onTogglePlaces={this.togglePlaces} onTogglePlacesPanel={() => this.setState(previous => ({ placesPanelOpen: !previous.placesPanelOpen }))}
            enableTrafficSigns={this.props.config.enableTrafficSigns}
            enableMapillaryObjects={this.props.config.enableMapillaryObjects}
            isFullscreen={this.state.isFullscreen}
            tilesActive={this.state.tilesActive}
            turboModeActive={this.state.turboModeActive}
            showTurboFilterBox={this.state.showTurboFilterBox}
            trafficSignsActive={this.state.trafficSignsActive}
            showTrafficSignsFilterBox={this.state.showTrafficSignsFilterBox}
            objectsActive={this.state.objectsActive}
            showObjectsFilterBox={this.state.showObjectsFilterBox}
            jimuMapView={this.state.jimuMapView}
            onToggleFullscreen={this.toggleFullscreen}
            onToggleTurboFilter={() => {
              if (!this.state.turboModeActive) return;
              this.setState((prev) => ({ showTurboFilterBox: !prev.showTurboFilterBox, showObjectsFilterBox:false, showTrafficSignsFilterBox:false }));
            }}
            onToggleTrafficSigns={this.toggleMapillaryTrafficSigns}
            onToggleTrafficSignsFilter={() => {
              if (!this.state.trafficSignsActive) return;
              this.setState((prev) => ({ showTrafficSignsFilterBox: !prev.showTrafficSignsFilterBox, showObjectsFilterBox:false, showTurboFilterBox:false }));
            }}
            onToggleObjects={this.toggleMapillaryObjects}
            onToggleObjectsFilter={() => {
              if (!this.state.objectsActive) return;
              this.setState((prev) => ({ showObjectsFilterBox: !prev.showObjectsFilterBox, showTrafficSignsFilterBox:false, showTurboFilterBox:false }));
            }}
          />
        <div className="mly-viewer-workspace" style={widgetLayout.viewerWorkspace}>
          {viewerArea}

          <FieldNotesOverlay state={this.state} settings={this.props.config} appearanceStyle={appearanceStyle}
            detectionActions={{
              onChoose: this.chooseDetectionNoteLocation,
              onCancel: this.cancelDetectionNoteLocation,
              onClose: this.dismissViewerDetection,
            }}
            panelActions={{
              onLoadWorkspaceComparison: this.loadTimeTravelPreview,
              onLoadDetectionPreview: this.loadDetectionPreview,
              onLoadDetectionAttachment: this.loadDetectionNoteAttachment,
              onDetectionDraftFinished: this.finishDetectionWorkspaceMarker,
              onDetectionDraftLocation: this.moveDetectionWorkspaceMarker,
              onClearDetectionWorkspaceDraft: this.clearDetectionWorkspaceDraft,
              onLoadEnterpriseNotes: this.loadEnterpriseNotesPage,
              loadEnterpriseIdentityManager: this.loadEnterpriseIdentityManager,
              onAttachments: note => void this.openFieldNoteAttachments(note),
              onUploadAttachment: this.uploadFieldNoteAttachment,
              onDownloadAttachment: this.downloadFieldNoteAttachment,
              onCloseAttachments: this.closeFieldNoteAttachments,
              onEditNote: this.editLocalFieldNote,
              onEditSharedNote: note => void this.openSharedFieldNoteEditor(note),
              onSaveEdit: this.saveFieldNoteEdit,
              onCancelEdit: this.cancelFieldNoteEdit,
              onShareNote: this.publishFieldNote,
              onRetrySharedDisplay: () => void this.syncSharedFieldNotes(true),
              onSubmitNote: this.submitFieldNote,
              onCancelPending: this.cancelPendingFieldNote,
              onDeleteNote: this.deleteFieldNote,
              onClearAll: this.clearAllFieldNotes,
              onExport: this.exportFieldNotes,
              onImportFile: this.importFieldNotesFile,
              onFocusNote: this.focusFieldNote,
              onOpenLinkedImage: this.openFieldNoteImage,
              onWorkspaceMapChange: this.updateWorkspaceMapNotes,
              onWorkspacePickLocation: this.requestWorkspaceNoteLocation,
              onCloseList: () => this.setState({ fieldNotesListOpen: false }),
            }}
          />

          {this.state.placesActive && <PlacesOverlay
            panelOpen={this.state.placesPanelOpen} selection={this.getPlacesOverlaySelection()}
            tileLayer={this._placesVectorLayer} tileFamily={this.state.placesTileCategory}
            getLocalOrigin={() => this.placesListOrigin()}
            panel={{
              status: this.state.placesStatus, places: this.state.placesList,
              hoveredId: this.state.placesHoveredId, revealRequest: this.state.placesRevealRequest,
              autoUpdate: this.state.placesAutoUpdate, tileLoading: this.state.placesSourceLoading,
              onShowOnMap: this.showListedPlaceOnMap, onGoToArea: this.goToPlacesArea,
              onTileQuality: this.setPlacesTileQuality, onTileFamily: this.setPlacesTileCategory,
              onAutoUpdate: this.setPlacesAutoUpdate,
              onAreaSearch: text => this._places?.controller.setSearchText(text),
              onLoadMore: () => this._places?.controller.loadMore(),
              onPreviousResults: () => this._places?.controller.previousPage(),
              onSearch: () => this._places?.controller.searchArea(),
              onHover: id => this._places?.setHover(id),
              onSelect: id => this._places?.open([], id, false, 'list'),
              onRetry: () => this._places?.controller.retry(),
              onClose: () => this.setState({ placesPanelOpen: false }),
            }}
          />}

          {/* Splash Screen */}
          <SplashScreen folderUrl={this.props.context?.folderUrl} showIntro={this.state.showIntro} filtersLoaded={this.state.filtersLoaded} onDismiss={this.dismissIntro} />


        </div>
          {/* INFO BOX */}
          {!this.state.isFullscreen && <InfoBox
            renderPointDetails={this.state.cloudInspection ? expand=>this.renderCloudPointCard(expand) : undefined}
            playbackActive={!this._userPaused}
            imageInformationHost={this._imageInformationHost} imageInformationViewer={this.mapillaryViewer}
            imageInformationMapView={this.state.jimuMapView?.view}
            imageInformationActive={this.props.state !== 'CLOSED' && this.props.visible !== false}
            detectionToolsRequest={this._detectionToolsRequest}
            hideInfoBox={this.props.config.hideInfoBox}
            imageId={this.state.imageId}
            address={this.state.address}
            currentZoom={this.state.currentZoom}
            jimuMapViewZoom={this.state.jimuMapView?.view?.zoom}
            qualityViewType={this.state.jimuMapView?.view?.type === '2d' ? '2d' : this.state.jimuMapView?.view?.type === '3d' ? '3d' : undefined}
            sequenceImages={this.state.sequenceImages}
            turboModeActive={this.state.turboModeActive}
            turboColorByDate={this.state.turboColorByDate}
            turboYearLegend={this.state.turboYearLegend}
            selectedTurboYear={this.state.selectedTurboYear}
            trafficSignsActive={this.state.trafficSignsActive}
            objectsActive={this.state.objectsActive}
            detectionsActive={this.state.detectionsActive}
            showAiTags={this.state.showAiTags}
            detectionExplorer={this.state.detectionExplorer}
            detectionSummary={this.state.detectionSummary}
            onChangeDetectionExplorer={this.changeDetectionExplorer}
            alternateImages={this.state.alternateImages}
            isFetchingAlternates={this.state.isFetchingAlternates}
            accessToken={this.accessToken}
            onYearLegendClick={this.handleYearLegendClick}
            mapFeatureExportLoading={this.state.mapFeatureExportLoading}
            onDownloadFeatures={this.downloadCurrentFeatures}
            onToggleDetections={this.toggleDetections}
            onToggleAiTags={this.toggleAiTags}
            onCloseAlternates={() => this.setState({ alternateImages: [], targetDetectionId: null })}
            onSelectAlternateImage={this._handleSelectAlternateImage}
            coverageAnalysisLoading={this.state.coverageAnalysisLoading}
            coverageAnalysisProgress={this.state.coverageAnalysisProgress}
            coverageAnalysisOfferRegion={this.state.coverageAnalysisOfferRegion}
            coverageAnalysisOfferSmallerArea={this.state.coverageAnalysisOfferSmallerArea}
            coverageAnalysisMeter={this.state.coverageAnalysisMeter}
            onCancelCoverageAnalysis={this.stopCoverageFromPanel}
            coverageResult={this.state.coverageResult}
            coverageSegmentsVisible={this.state.coverageSegmentsVisible}
            turboPointsAvailable={!!this.turboCoverageLayer && !this.state.turboLoading}
            turboMinZoom={ZOOM.TURBO_MIN}
            hiddenCoverageTiers={this.state.hiddenCoverageTiers}
            onToggleCoverageTier={this.toggleCoverageTier}
            onToggleCoverageSegments={this.toggleCoverageSegments}
            onRunCoverageAnalysis={this.runCoverageAnalysis}
            onRunRegionalCoverageAnalysis={this.runRegionalCoverageAnalysis}
            onRetryFailedCoverageTiles={this.retryFailedCoverageTiles}
            onRunSmallerCoverageAnalysis={this.runSmallerCoverageAnalysis}
            hideCoverageAnalysis={this.props.config.hideCoverageAnalysis}
            onDismissCoverageResult={() => {
              this.clearCoverageSegments(true);
              this.setState({ coverageResult: null });
            }}
            onCopyCoordinates={this.copyImageCoordinates}
            pointCloudSummary={this.state.pointCloudSummary}
            pointCloudIncomplete={this.state.pointCloudIncomplete}
            pointCloudAutoPaused={!!this.state.pointCloudAutoPaused}
            pointCloudPrevious={!!this.state.pointCloudPrevious}
            onRetryPointCloud={this.retryPointCloud}
            onMaxCoverage={this.toggleMaxCoverage}
            canRestoreCoverage={!!this.state.coverageRestore && this.state.coverageRestore.image === this.state.imageId}
            pointCloudScope={this._pointCloudAcquisition.result?.scope}
            pointCloudCatalog={this.state.pointCloudCatalog?.imageId === this.state.imageId ? this.state.pointCloudCatalog : undefined}
            onLoadRemainingPointCloud={() => void this.changeCoverage("area")}
            inspectSourceOrientation={(key,photo)=>this.inspectSource(key,true,false,photo)}
            onPreviewSourceHeight={this.previewSourceHeight}
            onFocusPointCloudCluster={this.focusPointCloudCluster}
            pointCloudSourceImageId={this._pointCloudAcquisition.result?.sourceImageId}
            onExpandPointCloud={() => void this.changeCoverage("street")}
            onCapturePointCloud={() => void this.changeCoverage("capture")}
            onFindNearbyPointCloud={() => void this.loadPointCloudLayer(false, false, "nearby")}
            pointCloudLoading={this.state.pointCloudLoading}
            pointCloudAdaptive={!!this.state.pointCloudAdaptive}
            onPointCloudAdaptiveChange={(enabled: boolean) => this.setState({ pointCloudAdaptive: enabled })}
            pointCloudVisible={this.state.pointCloudVisible}
            pointCloudSceneFocus={this.state.pointCloudSceneFocus}
            pointCloudLassoCount={this.state.lassoSelectedObjectIds.length}
            hasLassoDrawing={!!this.state.lassoPolygon?.length || !!selectionRedo}
            lassoHistory={lassoFeedback ? this.lassoSelections.history(this._filteredPointCloudPoints) : undefined}
            onLassoVisibility={(id,visible)=>{
              if (this.lassoSelections.setVisible(this._filteredPointCloudPoints,id,visible)) this.forceUpdate();
            }}
            lassoFeedback={lassoFeedback}
            lassoOperation={this.state.lassoOperation ?? 'replace'}
            onLassoOperation={lassoOperation=>this.setState({lassoOperation})}
            dimLasso={this.state.dimLasso}
            onDimLasso={dimLasso=>this.setState({dimLasso})}
            onUndoHide={this.gpuSession?.hideHistory?.past.length ? this.undoHide : undefined}
            onRedoHide={this.gpuSession?.hideHistory?.future.length ? this.redoHide : undefined}
            previewHidden={!!this.gpuSession?.previewHidden}
            onPreviewHidden={this.previewHiddenPoints}
            hiddenPointCount={this.gpuSession?.hiddenRows?.size}
            onRestoreArea={sceneAvailable && !this.state.pointCloudSceneFocus && !this.gpuSession?.sourceNumber ? this.startRestoreArea : undefined}
            onRestoreHiddenPoints={this.gpuSession?.hiddenRows?.size ? this.restoreHiddenPoints : undefined}
            onEditSession={sceneAvailable && !this.state.pointCloudSceneFocus && !this.gpuSession?.sourceNumber
              ? this.editSession : undefined}
            onPickLassoSeed={this.pickLassoSeed}
            onScanNoise={sceneAvailable && !this.state.pointCloudSceneFocus && !this.gpuSession?.sourceNumber ? this.scanLassoNoise : undefined}
            onHideLassoPoints={this.state.isLassoMode && this.sceneLassoAvailable?.() &&
              !this.state.pointCloudSceneFocus && this._pointCloudViewerRenderer?.ready &&
              this.lassoSelections.exportIndices(this._filteredPointCloudPoints,this.state.lassoPolygon)?.length
              ? this.hideLassoPoints : undefined}
            onFrameLasso={this.state.cloudGpu && this.gpuSession?.resident && !this.state.pointCloudPrevious &&
              !this.state.pointCloudLoading && this.state.cloudDisplay.target!=='photo' && !this.state.cloudDisplay.comparing
              ? ()=>void this.frameCloud(this.state.lassoSelectedObjectIds) : undefined}
            onUndoLasso={undoEdit}
            exportingLasso={this.state.exportingLasso}
            cleanCropCount={this._filteredPointCloudPoints.length-(this.gpuSession?.hiddenRows?.size ?? 0)}
            onExportCleanCrop={sceneAvailable ? this.exportCleanCrop : undefined}
            onExportLasso={!this.sourceHeightPreview && !this.state.pointCloudLoading && !this.state.pointCloudPrevious &&
              this.lassoSelections.exportIndices(this._filteredPointCloudPoints,this.state.lassoPolygon)?.length
              ? this.exportLasso : undefined}
            sceneLasso={sceneLasso}
            onLassoSurface={sceneLasso=>this.setState({sceneLasso,depthChoice:undefined,depthReport:undefined,lassoDepthPicking:false})}
            onSceneLasso={sceneAvailable ? this.startSceneLasso : undefined}
            lassoRedoCount={redoCount}
            onRedoLasso={redoEdit}
            onRestoreLasso={id=>this.undoLasso(id)}
            outlineMode={this.lassoSelections.outlineMode}
            onOutlineMode={mode=>{
              this.lassoSelections.outlineMode=mode;
              this.forceUpdate();
            }}
            onAllLassoVisibility={visible=>{
              this.lassoSelections.setAllVisible(this._filteredPointCloudPoints,visible);
              this.forceUpdate();
            }}
            footprintView={this.state.jimuMapView?.view?.type==='3d' && this.state.pointCloudVisible &&
              !this.state.pointCloudPrevious && !this.state.pointCloudLoading && !this.sourceHeightPreview &&
              !this.state.cloudDisplay.comparing && this.state.cloudDisplay.target!=='photo' &&
              this.lassoSelections.polygon(this._filteredPointCloudPoints)===this.state.lassoPolygon
              ? this.state.jimuMapView.view as __esri.SceneView : undefined}
            drawFootprint={this.drawFootprint}
            lassoHeights={this.state.lassoHeights}
            lassoSelectionCount={this.state.lassoSelectionCount}
            depthChoice={this.state.depthChoice}
            depthReport={this.state.depthReport}
            onDepthChoice={this.chooseDepth}
            lassoDepth={this.state.lassoDepth}
            onLassoDepthChange={this.calculateLassoSelection}
            lassoDepthPicking={this.state.lassoDepthPicking}
            onToggleLassoDepthPick={this.toggleLassoDepthPick}
            onFocusPointCloudScene={this.focusPointCloudScene}
            onClearPointCloudSceneFocus={()=>{
              if(this.state.cloudDisplay.liveFocus)this.changeCloudDisplay({liveFocus:false});
              this.clearPointCloudSceneFocus();
            }}
            pointCloudCorridorPointCount={this._filteredPointCloudPoints.length}
            isMeasureMode={this.state.isMeasureMode}
            measurePoints={this.state.measurePoints}
            measurementUnit={this.state.measurementUnit}
            measurementRows={measurementDetails(this.state.measurePoints, this.state.measurementUnit)?.rows}
            onMeasurementUnit={measurementUnit => this.setState({ measurementUnit }, () => void this.updateMeasurementGraphics())}
            onToggleMeasureMode={this.toggleMeasureMode}
            onMeasurementFile={this.measurementFileAction}
            measurementEdit={{...this._pointCloudHits.measurementEdit,
              checkSupport: () => {
                const result=this._pointCloudAcquisition.result;
                return result && result.imageId===this.state.imageId && !this.state.pointCloudLoading && !this.state.pointCloudPrevious
                  ? this._pointCloudHits.endpointSupport(result,pointCloudNeighbors) : [];
              },
              distances: this._pointCloudHits.retainedMeasurements.map(pair =>
                measurementDetails(pair, this.state.measurementUnit)?.rows[0][1] ?? '—')}}
            onMeasurementAction={action => this._pointCloudHits.measurementAction(action)}
            onClearMeasurement={() => this._pointCloudHits.measurementAction('clear')}
            isLassoMode={this.state.isLassoMode}
            onToggleLassoMode={this.toggleLassoMode}
            onClearLasso={this.state.lassoPolygon.length || selectionRedo ? ()=>this.clearLasso() : undefined}
            showCalibrationPanel={this.state.showCalibrationPanel}
            measurePhotoPoint={this.measurePhotoPoint}
            inspectPhotoPoint={this.inspectPhotoPoint}
            inspectPhotoHost={this.viewerContainer.current}
            inspectPhotoImage={this.state.imageId}
            cloudDisplay={this.state.cloudDisplay}
            cloudGpu={!!this.state.cloudGpu}
            rendererHealth={this.rendererHealth?.()}
            cloudAuto={!!this.state.cloudAuto}
            enableLiveFocus={this.enableLiveFocus}
            changeCloudGpu={this.selectCloudRenderer}
            sampleCloudMotion={this.sampleCloudMotion}
            frameCloud={()=>this.frameCloud()}
            objectFormsRevision={this.objectFormsRevision} objectForms={this.getObjectForms?.()} frameObject={this.frameObject}
            tomography={this.getTomography?.()}
            replayScan={()=>this.cloudScan?.replay()}
            scanPaused={this._userPaused===false || !!(this.state.isMeasureMode || this.state.isLassoMode ||
              this.state.isSightMode || this.state.isViewshedMode || this.state.cloudInspection)}
            changeCloudDisplay={this.changeCloudDisplay}
            pointCloudColorMode={this.state.pointCloudColorMode}
            pointCloudGroundMode={this.state.pointCloudGroundMode}
            cloudShortcutsDisabled={this.state.cloudShortcutsDisabled}
            onCloudShortcutsChange={enabled => this.setState({ cloudShortcutsDisabled: !enabled })}
            onToggleCloudColor={() => this.toggleKeyboardCloudColor()}
            onToggleCloudGround={() => this.toggleKeyboardGroundMode()}
            nudgeStep={this.state.nudgeStep}
            onToggleCalibrationPanel={this.toggleCalibrationPanel}
            onJoystickNudge={this.handleJoystickNudge}
            onResetCalibration={this.resetCalibration}
            onSetNudgeStep={(step) => this.setState({ nudgeStep: step })}
            cloudArea={this.state.cloudArea}
            onGuidePreview={(axis, metres) => {
              const area = this.state.cloudArea;
              if (!area || area.mode === 'all' || !this.state.pointCloudVisible) return;
              const session=this.gpuSession;
              if (session?.resident && session.view===this.state.jimuMapView?.view) {
                session.node?.setArea(
                  area.mode==='radius' && metres!=null ? {...area,radius:metres} : area,
                  axis==='length' && metres!=null ? metres : this.state.pointCloudLength,
                  axis==='width' && metres!=null ? metres : this.state.pointCloudWidth,
                  metres!=null);
              }
              if (!area.guides) return;
              void this.ensureRingsOwner().draw(this.state.pointCloudLength,
                metres == null ? undefined : {axis, metres});
            }}
            onCloudAreaChange={area => {
              const previous = this.state.cloudArea;
              this.setState({cloudArea: area}, () => {
                if (previous?.mode === area.mode && previous.radius === area.radius) {
                  this.drawConcentricRings(this.state.pointCloudLength);
                } else this._pointCloudCrop.changeLength(this.state.pointCloudLength);
              });
            }}
            pointCloudLength={this.state.pointCloudLength}
            pointCloudMaxLength={this.state.pointCloudMaxLength}
            pointCloudActualLength={this.state.pointCloudActualLength}
            pointCloudWidth={this.state.pointCloudWidth}
            pointCloudMaxWidth={this.state.pointCloudMaxWidth}
            pointCloudActualWidth={this.state.pointCloudActualWidth}
            onWidthChange={this.handlePointCloudWidthChange}
            onLengthChange={this.handlePointCloudLengthChange}
            pointCloudExportLoading={!!this.state.pointCloudExportLoading || !!this.state.exportingLasso}
            onDownloadPointCloud={this.downloadPointCloud}
            obstacles={{
              progress:this._viewshed?.sdkAnalysis && this.state.isViewshedMode ? this.obstacleAnalysis?.progress : undefined,
              observerAtCurrentImage:!!this._viewshed?.sdkAnalysis && this.state.imageId!=null &&
                this._viewshed.markerImageId===String(this.state.imageId),
              observerLabel:this._viewshed?.sdkAnalysis ? this._owned(
                this._viewshed.markerImageId==null?'Manual point':
                this._viewshed.markerImageId===String(this.state.imageId)?'Current image marker':'Previous image marker') : undefined,
              coverageMode:this.obstacleAnalysis?.coverageMode,
              setCoverageMode:this.obstacleAnalysis?.hasCoverage ?
                active=>this.obstacleAnalysis?.setCoverageMode(active):undefined,
              visibleGapPercent:this._viewshed?.sdkAnalysis?this.obstacleAnalysis?.visibleGapPercent:undefined,
              useImageObserver:this._viewshed?.markerImageId!==String(this.state.imageId) && this.state.imageId && !this.state.pointCloudLoading && !this.state.pointCloudPrevious &&
                this.state.jimuMapView?.view?.type==='3d' ? this.useImageObserver : undefined,
              buildingPercent:this.obstacleAnalysis?.buildingPercent,
              inspect:this.obstacleAnalysis?.inspect,
              toggleInspect:()=>{
                const owner=this.obstacleAnalysis;
                if(owner){owner.inspect=!owner.inspect;this.forceUpdate();}
              },
              retry:()=>this.obstacleAnalysis?.retry(),
              radius:this.viewshedRadius,
              target:this.visibilityTarget,customHeight:this.customHeight,
              setTarget:(mode,height)=>{
                this.visibilityTarget=mode;
                if(height!=null && Number.isFinite(height))this.customHeight=Math.max(.1,Math.min(10,height));
                this.forceUpdate();
              },
              bridgeTrees:this.bridgeTrees,toggleTrees:()=>{this.bridgeTrees=!this.bridgeTrees;this.forceUpdate();},
              showSector:this.showSector,toggleSector:()=>{this.showSector=!this.showSector;this.updateSector();this.forceUpdate();},
              showObserverLabel:this.showObserverLabel,
              toggleObserverLabel:()=>{this.showObserverLabel=!this.showObserverLabel;this.forceUpdate();},
              sectorRef:this.bindSector,
              setRadius:radius=>{this.viewshedRadius=radius;this.forceUpdate();},
              percent:this._viewshed?.sdkAnalysis && this.state.isViewshedMode ? this.obstacleAnalysis?.visiblePercent : undefined,
              groundCoverage:this._viewshed?.sdkAnalysis && this.state.isViewshedMode ? this.obstacleAnalysis?.groundCoverage : undefined,
              enabled:!!this.state.cloudDisplay.enhancedMode && (this.obstacleAnalysis?.enabled??true),
              objects:this.obstacleAnalysis?.objects??false,
              message:this.state.cloudDisplay.enhancedMode || this.state.isViewshedMode ? this.obstacleAnalysis?.message : 'Legacy · Esri only',
              toggle:objects=>{
                const owner=this.obstacleAnalysis;
                if(!owner)return;
                if(objects)owner.objects=!owner.objects;else owner.enabled=!owner.enabled;
                this.forceUpdate();
              }
            }}
            isSightMode={this.state.isSightMode}
            sightObserver={this.state.sightObserver}
            sightTargets={this.state.sightTargets}
            isViewshedMode={this.state.isViewshedMode}
            onToggleViewshedMode={this.toggleViewshedMode}
            onClearViewshed={this.clearViewshed}
            onToggleSightMode={this.toggleSightMode}
            onClearSight={this.clearSight}
            enableQualityView={this.props.config.enableQualityView}
            qualityViewActive={this.state.qualityViewActive}
            onToggleQualityView={this.toggleQualityView}
            qualityLayers={this.state.qualityLayers}
            onQualityLayerToggle={this.handleQualityLayerToggle}
            selectedQualityBand={this.state.selectedQualityBand}
            onQualityLegendClick={this.handleQualityLegendClick}
            nearbyCount={this.state.nearbyImages?.length ?? 0}
            nearbyLoading={!!this.state.nearbyLoading}
            nearbyStripOpen={!!this.state.nearbyStripOpen}
            onToggleNearbyStrip={() => this.setState((prev) => ({ nearbyStripOpen: !(prev.nearbyStripOpen && prev.imageTrayTab !== "object"), imageTrayTab: "nearby", fieldNotesListOpen: false }))}
            fieldNotesCount={this.state.fieldNotes.length}
            isAnnotationMode={this.state.isAnnotationMode}
            fieldNotesListOpen={this.state.fieldNotesListOpen}
            onToggleAnnotationMode={this.toggleAnnotationMode}
            onToggleFieldNotesList={() => this.setState((prev) => ({ fieldNotesListOpen: !prev.fieldNotesListOpen, nearbyStripOpen: false }))}
            isGeneratingRoute={this.state.isGeneratingRoute}
            routeData={this.state.routeData}
            onGenerateRoute={this.generateCaptureRoute}
            onClearRoute={this.clearCaptureRoute}
            onDownloadRouteGPX={this.downloadRouteGPX}
            routePreviewHost={this.state.jimuMapView?.view && this.ArcGISModules ? {
              view: this.state.jimuMapView.view, interactionElement: this.viewerContainer.current, registerStop: stop => { this._stopRoutePreview = stop; return () => { if (this._stopRoutePreview === stop) this._stopRoutePreview = null; }; }, createLayer: properties => new this.ArcGISModules.GraphicsLayer(properties),
              createGraphic: properties => new this.ArcGISModules.Graphic(properties)
            } : undefined}
            routeStartPoint={this.state.routeStartPoint}
            routeEndPoint={this.state.routeEndPoint}
            routeSpareMinutes={this.state.routeSpareMinutes}
            routePickMode={this.state.routePickMode}
            runtimeRoutingEngine={["world", "osrm"].includes(this.getEffectiveRoutingEngine()) ? (this.getEffectiveRoutingEngine() as "world" | "osrm") : null}
            onChangeRuntimeRoutingEngine={this.handleRuntimeRoutingEngineChange}
            runtimeTravelMode={this.state.routeTravelMode}
            onChangeRuntimeTravelMode={this.handleRuntimeTravelModeChange}
            travelModeAvailability={
              this.getEffectiveRoutingEngine() === "world"
                ? {
                  drive: true,
                  walk: true,
                  bike: false,
                  bikeReason: "ArcGIS World Route does not provide a cycling travel mode.",
                }
                : {
                  drive: true,
                  walk: false,
                  bike: false,
                  walkReason: "Walking is not enabled for this OSRM server.",
                  bikeReason: "Cycling is not enabled for this OSRM server.",
                }
            }
            onSetRoutePickMode={(mode) => this.setState({ routePickMode: mode })}
            onChangeSpareMinutes={(mins) => {
              if (Number.isFinite(mins) && !this.state.isGeneratingRoute) this.setState({ routeSpareMinutes: Math.min(120, Math.max(5, Math.round(mins / 5) * 5)) });
            }}
            routeGenerationProgress={this.state.routeGenerationProgress}
            onResetRoutePoints={this.resetRoutePoints}
            enableSolar={this.props.config.enableSolar === true}
            enableElevationProfile={this.props.config.enableElevationProfile === true}
            isSolarMode={this.state.isSolarMode}
            onToggleSolarMode={this.toggleSolarMode}
            onOpenSolarSettings={this.state.jimuMapView?.view?.type === "3d" ? trigger => this._solarSceneLighting?.showSettings(trigger) : undefined}
            isElevationProfileActive={this.state.isElevationProfileActive}
            onToggleElevationProfile={this.toggleElevationProfile}
          />}
        </div>
        </div>
        <CoverageGuide
          openingGuidance={!!mapWidgetId && showsOpening(this.state, !!this.state.coverageFrameResolving)
            && !(this.state.showIntro && !this.state.filtersLoaded && !coveragePresentation.action && !coveragePresentation.busy)}
          t={this._t} visible={coverageBarVisible} version={this.props.manifest?.version} status={coveragePresentation}
          stage={this.state.imageId ? "image" : (this.state.jimuMapView?.view?.zoom ?? 0) < 6 ? "overview" :
            (this.state.jimuMapView?.view?.zoom ?? 0) < ZOOM.TILE_FETCH ? "sequences" : "points"}
          usesOverture={this.props.config.enablePlaces === true || this.state.coverageResult?.roadSource === 'overture'}
          usesOpenStreetMap={!!this.state.coverageResult && !this.state.coverageResult.roadSource && !this.props.config.coverageRoadEndpoint?.trim()}
          exploringFeatures={!!(this.state.trafficSignsActive || this.state.objectsActive)}
          settings={guideContext} mouseHint={coverageBarHint}
          touchHint={coverageBarVisible ? this.getCoverageBarHint(true, coveragePresentation) : ""}
          helpOpen={!!this.state.coverageHelpOpen} helpId={coverageHelpId}
          helpButtonRef={this._coverageHelpButton} helpPanelRef={this._focusCoverageHelp}
          travelMethodFiltered={this.state.turboFilterOnFoot !== undefined} turboActive={!!this.state.turboModeActive}
          noticesHidden={coverageBarVisible && !!this.state.coverageHelpOpen && !this.shouldShowCoverageNotice()}
          warningVisible={coverageNoticeVisible && !this.state.turboWarningIsHelp} warningMessage={this.state.zoomWarningMessage}
          selectionError={this.state.selectionError} retryAt={this.state.selectionRetryAt} canRetry={this.state.selectionCanRetry}
          onAction={action => void this.handleTurboWarningAction(action)}
          onToggleHelp={() => this.state.coverageHelpOpen ? this.closeCoverageHelp() : this.setState({ coverageHelpOpen: true })}
          onCloseHelp={() => this.closeCoverageHelp()} onHideNotices={() => this.hideCoverageNotices()}
          onRetryImage={() => void this.retrySelectedImage()}
          onDismissImageError={() => this.setState({ selectionError: undefined })}
        />
      </div>
      </MobileViewerPane>
    );

    /**
     * FULLSCREEN MODE BLOCK (portal to body)
     */
    const fullscreenImage = this.state.sequenceImages.find(image => image.id === this.state.imageId)
      || this._lastSuccessfulSelection?.sequenceImages.find(image => image.id === this.state.imageId);
    const summaryId = this.state.isFullscreen && !this.props.config.hideInfoBox && !this.state.isLoading &&
      this._profileConfirmedViewer === this.mapillaryViewer && this._profileConfirmedImageId === this.state.imageId
      ? this.state.imageId : null;
    const summary = summaryId ? {
      ...normalizeImageInformation(summaryId, this._turboMetadataCache.peek(summaryId)),
      ...(this._fullscreenSummary?.id === summaryId ? this._fullscreenSummary : {})
    } : undefined;
    const fullscreenMode = ReactDOM.createPortal(
      <FullscreenViewer appearanceStyle={appearanceStyle} direction={this._runtimeLocale?.direction || "ltr"}
        formatLocale={this._runtimeLocale?.formatLocale || "en-US"}
        showMinimap={this.state.showMinimap} minimapExpanded={this.state.minimapExpanded}
        contributor={summary?.contributor} captureTime={summary ? summary.capturedAt ?? fullscreenImage?.captured_at : undefined}
        quality={summary?.quality == null ? undefined : coverageQualityBand(summary.quality)}
        hideInfoBox={this.props.config.hideInfoBox} address={this.state.address} image={fullscreenImage}
        compact={this.state.minimapCompact} coverageHidden={this.state.minimapCoverageHidden}
        onToggleCoverage={this.toggleMinimapCoverage}
        onToggleCompact={() => this.setState(prev => ({ minimapCompact: !prev.minimapCompact }))}
        headingUp={this.state.minimapHeadingUp} onToggleOrientation={this.toggleMinimapOrientation}
        minimapPaused={this.state.minimapPaused} onToggleFollow={this.toggleMinimapFollow} onZoomMap={this.zoomMinimap}
        minimapRef={this.minimapContainer} t={this._t} onExit={this.toggleFullscreen}
        onToggleMinimap={() => this.setState(prev => ({ showMinimap: !prev.showMinimap }))}
        onToggleExpanded={() => this.setState(prev => ({ minimapExpanded: !prev.minimapExpanded }))}
        onCopyCoordinates={(lat, lon) => this.copyImageCoordinates(lat, lon)}>{viewerArea}</FullscreenViewer>,
      document.body,
    );
    /** Return either normal or fullscreen layout */
    return <WidgetChoices>{this.state.isFullscreen ? fullscreenMode : normalMode}</WidgetChoices>;
  }
}
