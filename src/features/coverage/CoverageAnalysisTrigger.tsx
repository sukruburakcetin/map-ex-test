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
  const helpId = React.useId();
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

  const showHelp = canRun && !coverageResult && !props.coverageAnalysisOfferSmallerArea;

  return (
    <React.Fragment>
      {/* Coverage Analysis button */}
      <div
        className="mly-coverage-analysis-trigger" style={showHelp ? { ...coverageAnalysisTriggerRowStyle, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 4 } : coverageAnalysisTriggerRowStyle}
      >
        <button className="mly-text-action mly-compact-action mly-coverage-analysis-button mly-coverage-action"
          type="button" disabled={!canRun} aria-busy={!!coverageAnalysisLoading}
          onClick={onRunCoverageAnalysis}
          aria-label={label}
          aria-describedby={showHelp ? helpId : undefined}
          title={canRun || seconds > 0 ? label : tooltip}
        >
          {coverageAnalysisLoading && <span className="mly-coverage-analysis-spinner" aria-hidden="true" style={coverageAnalysisTriggerSpinnerStyle} />}
          <span className="mly-coverage-analysis-label">{label}</span>
        </button>
        {showHelp && <p id={helpId} className="mly-drilldown-action-help">
          <OwnedMessage source="Checks street imagery in this map area." />
        </p>}
      </div>
      {props.coverageAnalysisOfferSmallerArea && props.onRunSmallerCoverageAnalysis && !coverageAnalysisLoading && (
        <div className="mly-coverage-retry">
          <p role="status">
            {props.coverageAnalysisOfferRegion
              ? t('appCoverageTooMuchRoadData')
              : t('appCenterMapForCoverage')}
          </p>
          {props.coverageAnalysisOfferRegion && props.onRunRegionalCoverageAnalysis && (
            <button className="mly-text-action mly-compact-action mly-coverage-action" type="button" disabled={!canRun} onClick={props.onRunRegionalCoverageAnalysis}>
              <span>{t('appAnalyzeCoverageInTiles')}</span>
            </button>
          )}
          <button className="mly-text-action mly-compact-action mly-coverage-action" type="button" disabled={!canRun} onClick={props.onRunSmallerCoverageAnalysis}>
            <span>{t('appAnalyzeSmallerCoverageArea')}</span>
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
