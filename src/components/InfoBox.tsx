/** @jsx jsx */
/** @jsxFrag React.Fragment */
import { hasImageToolsContent } from './info-box/infoBoxVisibility';
import { imageInformationCss } from '../styles/infoBox';
import { ImageInformationSection } from '../features/image-information/ImageInformationSection';
import { WidgetLocaleContext } from '../i18n/WidgetLocale';
import { React, jsx } from 'jimu-core';

import type { InfoBoxProps } from './types';

import { ScrollDiscoveryFooter } from './info-box/ScrollDiscoveryFooter';
import { StatusSummary } from './info-box/StatusSummary';

import { CoverageAnalysisResults } from '../features/coverage/CoverageAnalysisResults';
import { coverageActionCss } from '../styles/coverageAnalysis';
import { CoverageAnalysisTrigger } from '../features/coverage/CoverageAnalysisTrigger';
import { CoverageYearLegend } from '../features/coverage/CoverageYearLegend';
import { QualityToolsSection } from '../features/coverage/QualityToolsSection';
import { DetectionToolsSection } from '../features/detections/DetectionToolsSection';
import { ElevationToolsSection } from '../features/elevation/ElevationToolsSection';
import { PointCloudCalibrationControls } from '../features/point-cloud/PointCloudCalibrationControls';
import { PointCloudCorridorControls } from '../features/point-cloud/PointCloudCorridorControls';
import { PointCloudElevationLegend } from '../features/point-cloud/PointCloudElevationLegend';
import { PointCloudExportControls } from '../features/point-cloud/PointCloudExportControls';
import { PointCloudAdaptiveControl, PointCloudStatus } from '../features/point-cloud/PointCloudStatusSection';
import { PointCloudMeasureTools, PointCloudLassoTools, PointCloudSightTools, PointCloudViewshedTools } from '../features/point-cloud/PointCloudToolSections';
import { RouteControls, RoutePointControls } from '../features/routing/RouteControls';
import { SolarToolsSection } from '../features/solar/SolarToolsSection';

import { infoPanelShellStyle, infoControlsViewportStyle, infoStatusCardStyle, infoPanelResponsiveCss, infoDetailsCss } from '../styles/infoBox';


/** Extra-time presets are owned by features/routing/RouteControls.tsx. */

interface InfoBoxState {
  detailsOpen: boolean;
  toolsOpen: boolean;
  wide: boolean;
  isOverflowing: boolean;
  canScrollDown: boolean;
  canScrollUp: boolean;
  sliderDragValue: number | null;
  pointCloudExportFormat?: "csv" | "ply" | "las";
  sliderDragWidthValue: number | null;
}
/**
 * Compose status and feature controls while owning their scroll viewport.
 * Overflow observation, slider drafts and export-format selection stay here;
 * child sections display supplied state and runtime callbacks own SDK operations.
 */
export class InfoBox extends React.PureComponent<InfoBoxProps, InfoBoxState> {
 static contextType = WidgetLocaleContext;
 declare context: React.ContextType<typeof WidgetLocaleContext>;

  private toolsDetailsRef=React.createRef<HTMLDetailsElement>();
  private detectionControlsRef=React.createRef<HTMLDivElement>();
  private revealDetectionTools=()=>{
    this.setState({detailsOpen:true},()=>{
      if(this.toolsDetailsRef.current)this.toolsDetailsRef.current.open=true;
      this.detectionControlsRef.current?.scrollIntoView({block:'nearest',inline:'nearest'});
      this.checkOverflow();
    });
  };
  private panelToggleRef = React.createRef<HTMLButtonElement>();
  private scrollResizeObserver: ResizeObserver | null = null;
  private observedScrollContainer: HTMLDivElement | null = null;
  private observeScrollContainer = () => {
    const target = this.scrollContainerRef.current;
    if (target === this.observedScrollContainer) return;
    this.scrollResizeObserver?.disconnect(); this.scrollResizeObserver = null;
    this.observedScrollContainer = target;
    if (target && typeof ResizeObserver !== "undefined") {
      this.scrollResizeObserver = new ResizeObserver(this.checkOverflow);
      this.scrollResizeObserver.observe(target);
    }
  };
  private scrollContainerRef = React.createRef<HTMLDivElement>();

  constructor(props: InfoBoxProps) {
    super(props);
    this.state = {
      detailsOpen: false,
      toolsOpen: false,
      wide: false,
      isOverflowing: false,
      canScrollDown: false,
      canScrollUp: false,
      sliderDragValue: null,
      sliderDragWidthValue: null,
    };
  }

  /** Observe viewport resizing after its ref is available; use the same callback for scroll and resize. */
  componentDidMount() {
    this.checkOverflow();
    if(this.props.detectionToolsRequest)this.revealDetectionTools();
    window.addEventListener("resize", this.checkOverflow);
    this.observeScrollContainer();
  }

  componentDidUpdate(previous:InfoBoxProps) {
    this.observeScrollContainer();
    if (!hasImageToolsContent(this.props)) {
      if (this.state.detailsOpen || this.state.toolsOpen) this.setState({ detailsOpen: false, toolsOpen: false });
      return;
    }
    this.checkOverflow();
    if(this.props.detectionToolsRequest&&previous.detectionToolsRequest!==this.props.detectionToolsRequest)this.revealDetectionTools();
  }

  /** Release every resize subscription owned by this panel before its viewport is discarded. */
  componentWillUnmount() {
    window.removeEventListener("resize", this.checkOverflow); this.scrollResizeObserver?.disconnect(); this.scrollResizeObserver = null; this.observedScrollContainer = null;
  }

  checkOverflow = () => {
    if (this.scrollContainerRef.current) {
      const { scrollHeight, clientHeight, scrollTop } = this.scrollContainerRef.current;

      const isOverflowing = scrollHeight > clientHeight + 1;
      const atBottom = Math.abs(scrollHeight - clientHeight - scrollTop) <= 2;

      const canScrollDown = isOverflowing && !atBottom;
      const canScrollUp = isOverflowing && scrollTop > 2;

      if (this.state.isOverflowing !== isOverflowing || this.state.canScrollDown !== canScrollDown || this.state.canScrollUp !== canScrollUp) {
        this.setState({ isOverflowing, canScrollDown, canScrollUp });
      }
    }
  };

  render() {
    const { isOverflowing } = this.state;
    const {
      hideInfoBox,
      turboCreator,
      turboOrganization,
      turboOrganizationName,
      imageId,
      address,
      currentZoom,
      jimuMapViewZoom,
      sequenceImages,
      turboModeActive,
      turboColorByDate,
      turboYearLegend,
      selectedTurboYear,
      trafficSignsActive,
      objectsActive,
      detectionsActive,
      showAiTags,
      onYearLegendClick,
      onDownloadFeatures,
      onToggleDetections,
      onToggleAiTags,
      coverageAnalysisLoading,
      coverageAnalysisProgress,
      coverageAnalysisMeter,
      onCancelCoverageAnalysis,
      coverageResult,
      coverageSegmentsVisible,
      onToggleCoverageSegments,
      onRunCoverageAnalysis,
      onDismissCoverageResult,
      turboPointsAvailable,
      turboMinZoom = 16,
      hideCoverageAnalysis,
      pointCloudVisible,
      isMeasureMode,
      measurePoints,
      onToggleMeasureMode,
      onClearMeasurement,
      isLassoMode,
      onToggleLassoMode,
      onClearLasso,
      isSightMode,
      sightObserver,
      sightTargets,
      onToggleSightMode,
      onClearSight,
      isViewshedMode,
      onToggleViewshedMode,
      onClearViewshed,
      showCalibrationPanel,
      nudgeStep,
      onToggleCalibrationPanel,
      onJoystickNudge,
      onResetCalibration,
      onSetNudgeStep,
      pointCloudColorMode,
      onDownloadPointCloud,
      qualityViewActive,
      onToggleQualityView,
      selectedQualityBand,
      onQualityLegendClick,
      nearbyCount,
      nearbyLoading,
      nearbyStripOpen,
      onToggleNearbyStrip,
      fieldNotesCount,
      isAnnotationMode,
      fieldNotesListOpen,
      onToggleAnnotationMode,
      onToggleFieldNotesList,
      isSolarMode,
      onToggleSolarMode,
      routeData,
      isGeneratingRoute,
      onGenerateRoute,
      onDownloadRouteGPX,
      routeStartPoint,
      routeEndPoint,
      routeSpareMinutes,
      routePickMode,
      onSetRoutePickMode,
      onChangeSpareMinutes,
      onResetRoutePoints,
      runtimeRoutingEngine,
      onChangeRuntimeRoutingEngine,
      runtimeTravelMode,
      onChangeRuntimeTravelMode,
      travelModeAvailability,
      routeGenerationProgress,
    } = this.props;

    if (!hasImageToolsContent(this.props)) return null;

    const currentImg = imageId && sequenceImages.length > 0 ? sequenceImages.find((img) => img.id === imageId) : null;

    return (
      <div
        className={`mly-info-panel${this.state.detailsOpen ? " is-open" : ""}${this.state.wide ? " is-wide" : ""}`}
        onKeyDown={event => { if (event.key === "Escape" && this.state.detailsOpen) { event.stopPropagation(); this.setState({ detailsOpen: false }, () => this.panelToggleRef.current?.focus()); } }}
        dir={this.context.direction}
        style={infoPanelShellStyle(isOverflowing, this.context.direction)}
      >
        <style>{infoPanelResponsiveCss}{infoDetailsCss}{imageInformationCss}{coverageActionCss}</style>
        <div className="mly-info-header">
        <button ref={this.panelToggleRef} type="button" className="mly-info-toggle"
          aria-expanded={this.state.detailsOpen} aria-label={this.state.detailsOpen ? this.context.t('uiCloseImageDetailsAndTools') : this.context.t('uiOpenImageDetailsAndTools')}
          onClick={() => this.setState(previous => ({ detailsOpen: !previous.detailsOpen }))}>
          <span className="mly-info-location" title={!hideInfoBox && address ? address : this.context.t('uiImageTools')}>{!hideInfoBox && address ? address : this.context.t('uiImageTools')}</span>
          <span aria-hidden="true">{this.state.detailsOpen ? "−" : "+"}</span>
        </button>
        <button type="button" className="mly-info-width-toggle" hidden={!this.state.detailsOpen}
          aria-label={this.state.wide ? this.context.t('uiUseCompactPanelWidth') : this.context.t('uiWidenDetailsPanel')}
          title={this.state.wide ? this.context.t('uiCompactWidth') : this.context.t('uiWiderView')} aria-pressed={this.state.wide}
          onClick={() => this.setState(previous => ({ wide: !previous.wide }))}>
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d={this.state.wide ? "M1 8h5m-2-2 2 2-2 2m11-2h-5m2-2-2 2 2 2" : "M6 8H1m2-2L1 8l2 2m7-2h5m-2-2 2 2-2 2"}/>
          </svg>
        </button>
        </div>
        <div className="mly-info-body" hidden={!this.state.detailsOpen}>
        <div
          ref={this.scrollContainerRef}
          className="mly-info-scroll"
          tabIndex={0} role="region" aria-label={this.context.t('uiToolsDetails')}
          onScroll={this.checkOverflow}
          style={infoControlsViewportStyle(isOverflowing)}
        >
          {/* STATUS CARD */}
          {!hideInfoBox && (
            <div
              className="info-box"
              style={infoStatusCardStyle}
            >
              <div className="mly-info-quick" role="group" aria-label={this.context.t('uiImageActions')}>
                {!hideCoverageAnalysis && <button className="mly-text-action" type="button" aria-label={this.context.t('uiColorCoverageByQuality')} aria-pressed={!!qualityViewActive} title={this.context.t('uiColorCoverageByQuality')} onClick={onToggleQualityView}><span className="mly-quick-label">{this.context.t('uiQuality')}</span><span className="mly-quick-state" aria-hidden="true"/></button>}
                {imageId && <button className="mly-text-action" type="button" aria-label={this.context.t('uiNearbyImages')} aria-expanded={!!nearbyStripOpen} title={this.context.t('uiNearbyImages')} onClick={onToggleNearbyStrip}><span className="mly-quick-label">{this.context.t('uiNearby')}</span><span className="mly-quick-count">{nearbyLoading ? "…" : nearbyCount || ""}</span></button>}
                <button className="mly-text-action" type="button" aria-label={isAnnotationMode ? this.context.t('uiStopAddingNotes') : this.context.t('uiAddNote')} aria-pressed={!!isAnnotationMode} onClick={onToggleAnnotationMode}>{isAnnotationMode ? this.context.t('uiFinishNote') : this.context.t('uiNote')}</button>
                <button className="mly-text-action" type="button" aria-label={this.context.t('uiViewNotes')} aria-expanded={!!fieldNotesListOpen} onClick={onToggleFieldNotesList}> {this.context.t('uiNotes')} <span className="mly-quick-count">{fieldNotesCount || ""}</span></button>
              </div>

              {!hideCoverageAnalysis && <QualityToolsSection hideToggle qualityViewType={this.props.qualityViewType} currentZoom={currentZoom} jimuMapViewZoom={jimuMapViewZoom} qualityViewActive={qualityViewActive} onToggleQualityView={onToggleQualityView} selectedQualityBand={selectedQualityBand} onQualityLegendClick={onQualityLegendClick} />}

              {/* Turbo year legend */}
              {turboModeActive && turboColorByDate && turboYearLegend && turboYearLegend.length > 0 && (
                <CoverageYearLegend turboYearLegend={turboYearLegend} selectedTurboYear={selectedTurboYear} onYearLegendClick={onYearLegendClick} />
              )}
            </div>
          )}

          <details ref={this.toolsDetailsRef} className="mly-info-more" onToggle={event => { const toolsOpen = event.currentTarget.open; if (toolsOpen !== this.state.toolsOpen) this.setState({ toolsOpen }); }}><summary> {this.context.t('uiToolsDetails')} </summary>
              {!hideInfoBox && <div className="info-box"><StatusSummary currentImg={currentImg} currentZoom={currentZoom} jimuMapViewZoom={jimuMapViewZoom} address={null} turboCreator={turboCreator} turboOrganization={turboOrganization} turboOrganizationName={turboOrganizationName} onCopyCoordinates={this.props.onCopyCoordinates} /><ImageInformationSection host={this.props.imageInformationHost} viewer={this.props.imageInformationViewer} mapView={this.props.imageInformationMapView} active={this.state.detailsOpen && this.state.toolsOpen && this.props.imageInformationActive !== false} /></div>}
              {!hideInfoBox && turboModeActive && !hideCoverageAnalysis && <CoverageAnalysisTrigger coverageAnalysisOfferRegion={this.props.coverageAnalysisOfferRegion} onRunRegionalCoverageAnalysis={this.props.onRunRegionalCoverageAnalysis} coverageAnalysisOfferSmallerArea={this.props.coverageAnalysisOfferSmallerArea} onRunSmallerCoverageAnalysis={this.props.onRunSmallerCoverageAnalysis} coverageAnalysisMeter={coverageAnalysisMeter} currentZoom={currentZoom} jimuMapViewZoom={jimuMapViewZoom} turboPointsAvailable={turboPointsAvailable} coverageAnalysisLoading={coverageAnalysisLoading} coverageResult={coverageResult} onRunCoverageAnalysis={onRunCoverageAnalysis} turboMinZoom={turboMinZoom} />}

          {/* 3D TAPE MEASURE */}
          {pointCloudVisible && (
            <PointCloudMeasureTools isMeasureMode={isMeasureMode} measurePoints={measurePoints} onToggleMeasureMode={onToggleMeasureMode} onClearMeasurement={onClearMeasurement} />
          )}

          {/* 3D LASSO SELECTION */}
          {/* This panel allows users to draw a 2D shape over the panoramic image to select 3D points */}
          {pointCloudVisible && (
            <PointCloudLassoTools isLassoMode={isLassoMode} onToggleLassoMode={onToggleLassoMode} onClearLasso={onClearLasso} />
          )}

          {/* 3D LINE OF SIGHT */}
          {pointCloudVisible && (
            <PointCloudSightTools isSightMode={isSightMode} sightObserver={sightObserver} sightTargets={sightTargets} onToggleSightMode={onToggleSightMode} onClearSight={onClearSight} />
          )}

          {/* 3D VIEWSHED ANALYSIS */}
          {pointCloudVisible && (
            <PointCloudViewshedTools isViewshedMode={isViewshedMode} onToggleViewshedMode={onToggleViewshedMode} onClearViewshed={onClearViewshed} />
          )}

          {/* POINT CLOUD CALIBRATION MICRO-JOYSTICK */}
          {pointCloudVisible && (
            <PointCloudCalibrationControls
              showCalibrationPanel={showCalibrationPanel}
              nudgeStep={nudgeStep}
              onToggleCalibrationPanel={onToggleCalibrationPanel}
              onJoystickNudge={onJoystickNudge}
              onResetCalibration={onResetCalibration}
              onSetNudgeStep={onSetNudgeStep}
            />
          )}

          {/* POINT CLOUD ELEVATION HEATMAP LEGEND */}
          {pointCloudVisible && pointCloudColorMode === "elevation" && (
            <PointCloudElevationLegend />
          )}

          {/* POINT CLOUD LENGTH + WIDTH SLIDERS */}

          {this.props.pointCloudVisible && <PointCloudAdaptiveControl pointCloudAdaptive={this.props.pointCloudAdaptive} onPointCloudAdaptiveChange={this.props.onPointCloudAdaptiveChange} />}

          {this.props.pointCloudSummary && <PointCloudStatus pointCloudSummary={this.props.pointCloudSummary} pointCloudIncomplete={this.props.pointCloudIncomplete} pointCloudPrevious={this.props.pointCloudPrevious} pointCloudLoading={this.props.pointCloudLoading} pointCloudAutoPaused={this.props.pointCloudAutoPaused} onRetryPointCloud={this.props.onRetryPointCloud} />}

          {this.props.pointCloudVisible && <PointCloudCorridorControls
            pointCloudLength={this.props.pointCloudLength}
            pointCloudMaxLength={this.props.pointCloudMaxLength}
            pointCloudActualLength={this.props.pointCloudActualLength}
            onLengthChange={this.props.onLengthChange}
            pointCloudWidth={this.props.pointCloudWidth}
            pointCloudMaxWidth={this.props.pointCloudMaxWidth}
            pointCloudActualWidth={this.props.pointCloudActualWidth}
            onWidthChange={this.props.onWidthChange}
            sliderDragValue={this.state.sliderDragValue}
            sliderDragWidthValue={this.state.sliderDragWidthValue}
            onLengthDragChange={value => this.setState({ sliderDragValue: value })}
            onWidthDragChange={value => this.setState({ sliderDragWidthValue: value })}
          />}

          {/* POINT CLOUD EXPORT */}
          {pointCloudVisible && (
            <PointCloudExportControls
              format={this.state.pointCloudExportFormat || "csv"}
              onFormatChange={format => this.setState({ pointCloudExportFormat: format })}
              pointCloudExportLoading={this.props.pointCloudExportLoading}
              onDownloadPointCloud={onDownloadPointCloud}
            />
          )}

          {/* SOLAR GLARE & SHADOW MODELING */}
          {this.props.enableSolar === true && <SolarToolsSection isSolarMode={isSolarMode} onToggleSolarMode={onToggleSolarMode} />}

          {/* ELEVATION PROFILE WIDGET TOGGLE */}
          {this.props.enableElevationProfile === true && !!imageId && (
            <ElevationToolsSection isElevationProfileActive={this.props.isElevationProfileActive} onToggleElevationProfile={this.props.onToggleElevationProfile} />
          )}

          <div ref={this.detectionControlsRef} style={{display:"grid",gap:4,minWidth:0,paddingInline:4,paddingBottom:4,boxSizing:"border-box"}}>
          <DetectionToolsSection
            trafficSignsActive={trafficSignsActive}
            objectsActive={objectsActive}
            imageId={imageId}
            detectionsActive={detectionsActive}
            showAiTags={showAiTags}
            detectionExplorer={this.props.detectionExplorer}
            detectionSummary={this.props.detectionSummary}
            onChangeDetectionExplorer={this.props.onChangeDetectionExplorer}
            mapFeatureExportLoading={this.props.mapFeatureExportLoading}
            onDownloadFeatures={onDownloadFeatures}
            onToggleDetections={onToggleDetections}
            onToggleAiTags={onToggleAiTags}
          />
          </div>

          </details>

          {(coverageAnalysisLoading || coverageResult) && (
            <CoverageAnalysisResults onRetryFailedCoverageTiles={this.props.onRetryFailedCoverageTiles} coverageAnalysisLoading={coverageAnalysisLoading} coverageAnalysisProgress={coverageAnalysisProgress} coverageAnalysisMeter={coverageAnalysisMeter} onCancelCoverageAnalysis={onCancelCoverageAnalysis} coverageResult={coverageResult} coverageSegmentsVisible={coverageSegmentsVisible} onToggleCoverageSegments={onToggleCoverageSegments} onDismissCoverageResult={onDismissCoverageResult}
              renderRoutingControls={() => (coverageSegmentsVisible && (
                        <RouteControls routePreviewHost={this.props.routePreviewHost} runtimeRoutingEngine={runtimeRoutingEngine} isGeneratingRoute={isGeneratingRoute} onChangeRuntimeRoutingEngine={onChangeRuntimeRoutingEngine} runtimeTravelMode={runtimeTravelMode} onChangeRuntimeTravelMode={onChangeRuntimeTravelMode} travelModeAvailability={travelModeAvailability} routeData={routeData} routePickMode={routePickMode} onSetRoutePickMode={onSetRoutePickMode} routeStartPoint={routeStartPoint} routeEndPoint={routeEndPoint} onResetRoutePoints={onResetRoutePoints} routeSpareMinutes={routeSpareMinutes} onChangeSpareMinutes={onChangeSpareMinutes} onGenerateRoute={onGenerateRoute} routeGenerationProgress={routeGenerationProgress} onDownloadRouteGPX={onDownloadRouteGPX} />
                      ))} />
          )}

          {/* PERSISTENT ROUTE POINT CONTROLS
                        ------------------------------------------------------------
                        A/B coordinates can survive a 2D ↔ 3D map switch even though
                        the old coverage analysis is intentionally discarded.

                        This gives the user a way to remove those preserved points
                        without having to run Street Coverage Analysis again.
                    */}
          {!coverageResult && !coverageAnalysisLoading && !routeData && (routeStartPoint || routeEndPoint) && (
            <RoutePointControls routeStartPoint={routeStartPoint} routeEndPoint={routeEndPoint} onResetRoutePoints={onResetRoutePoints} />
          )}
        </div>

        {(this.state.canScrollDown || this.state.canScrollUp) && <ScrollDiscoveryFooter canScrollDown={this.state.canScrollDown} canScrollUp={this.state.canScrollUp} isOverflowing={isOverflowing} scrollContainerRef={this.scrollContainerRef} />}
        </div>

      </div>
    );
  }
}
