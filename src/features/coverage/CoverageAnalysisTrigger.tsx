/** @jsx jsx */
/** Controlled coverage-analysis launch button. Results, cancellation, requests and map updates remain parent-owned. */
import { OwnedMessage, useWidgetLocale } from '../../i18n/WidgetLocale';
import { useCoverageAnalysisSeconds } from './coverageAnalysisMeter';
import { React, jsx } from 'jimu-core';
import type { InfoBoxProps } from '../../components/types';
import { coverageAnalysisTriggerRowStyle, coverageAnalysisTriggerSpinnerStyle } from '../../styles/coverageAnalysis';

export type CoverageAnalysisTriggerProps = Pick<InfoBoxProps, 'currentZoom' | 'jimuMapViewZoom' | 'turboPointsAvailable' | 'coverageAnalysisLoading' | 'coverageAnalysisMeter' | 'coverageResult' | 'onRunCoverageAnalysis' | 'coverageAnalysisOfferSmallerArea' | 'onRunSmallerCoverageAnalysis' | 'coverageAnalysisOfferRegion' | 'onRunRegionalCoverageAnalysis'> & { turboMinZoom: number };

/** Preserve zoom/point/loading gates, and tooltip priority. */
export const CoverageAnalysisTrigger: React.FC<CoverageAnalysisTriggerProps> = props => {
 const { t, presentation } = useWidgetLocale();

  const { currentZoom, jimuMapViewZoom, turboPointsAvailable, coverageAnalysisLoading, coverageResult, onRunCoverageAnalysis, turboMinZoom } = props;
  const meter = props.coverageAnalysisMeter;
  const seconds = useCoverageAnalysisSeconds(meter?.kind === 'cooldown' ? meter : undefined) ?? 0;
  const zoom = currentZoom ?? jimuMapViewZoom ?? 0;
  const belowZoom = zoom < turboMinZoom;
  const noPoints = !turboPointsAvailable;
  const canRun = !belowZoom && !noPoints && !coverageAnalysisLoading && seconds === 0;

  const tooltip = coverageAnalysisLoading
    ? t('uiAnalysing')
    : belowZoom
      ? `Zoom in to street level (≥ ${turboMinZoom}) first`
      : noPoints
        ? t('uiNoCoveragePointsLoadedInThisArea')
        : t('uiRunStreetCoverageAnalysis');

  const label = coverageAnalysisLoading ? t('uiAnalysing')
    : belowZoom ? t('uiZoomInToAnalyse')
    : noPoints ? t('uiWaitingForCoverage')
    : coverageResult ? t('uiRunNewAnalysis') : t('uiAnalyseCoverage');

  return (
    <React.Fragment>
      {/* Coverage Analysis button */}
      <div
        className="mly-coverage-analysis-trigger" style={coverageAnalysisTriggerRowStyle}
      >
        <button className="mly-coverage-analysis-button mly-coverage-action"
          type="button" disabled={!canRun} aria-busy={!!coverageAnalysisLoading}
          onClick={onRunCoverageAnalysis}
          aria-label={label}
          title={canRun || seconds > 0 ? label : tooltip}
        >
          {coverageAnalysisLoading && <span className="mly-coverage-analysis-spinner" aria-hidden="true" style={coverageAnalysisTriggerSpinnerStyle} />}
          <span className="mly-coverage-analysis-label">{label}</span>
        </button>
      </div>
      {props.coverageAnalysisOfferSmallerArea && props.onRunSmallerCoverageAnalysis && !coverageAnalysisLoading && (
        <div className="mly-coverage-retry">
          <p role="status">
            {props.coverageAnalysisOfferRegion
              ? <OwnedMessage source="Too much road data. Try tiles or center the map for a smaller area." />
              : <OwnedMessage source="Center the map on the streets to analyze." />}
          </p>
          {props.coverageAnalysisOfferRegion && props.onRunRegionalCoverageAnalysis && (
            <button className="mly-coverage-action" type="button" disabled={!canRun} onClick={props.onRunRegionalCoverageAnalysis}>
              <span><OwnedMessage source="Analyze in Tiles" /></span>
            </button>
          )}
          <button className="mly-coverage-action" type="button" disabled={!canRun} onClick={props.onRunSmallerCoverageAnalysis}>
            <span><OwnedMessage source="Analyze Smaller Area" /></span>
          </button>
        </div>
      )}
      {!canRun && !coverageAnalysisLoading && <div role="status" aria-live={seconds > 0 ? "off" : "polite"} style={{ fontSize: 10, lineHeight: 1.35, color: "var(--mly-theme-muted, #b5ccbf)", padding: "3px 4px", boxSizing: "border-box" }}>
        {seconds > 0
          ? <OwnedMessage source="Try again in {value0} seconds." values={{ value0: presentation.number(seconds) }} />
          : belowZoom ? t('uiMoveCloserToAnalyseTheseStreets') : t('uiWaitingForCoverageToFinishLoading')}
      </div>}
    </React.Fragment>
  );
};
