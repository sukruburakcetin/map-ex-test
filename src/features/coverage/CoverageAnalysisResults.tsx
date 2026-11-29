/** @jsx jsx */
/** @jsxFrag React.Fragment */
/** Controlled coverage progress/results card; analysis, routing state and SDK resources remain parent-owned. */
import { canRetryRegionalTile, isRegionalCapacityFailure } from './regionalCoverage';
import { OwnedMessage, useWidgetLocale } from '../../i18n/WidgetLocale';
import { useCoverageAnalysisSeconds } from './coverageAnalysisMeter';
import { React, jsx } from 'jimu-core';
import type { InfoBoxProps } from '../../components/types';
import { coverageResultsPanelStyle, coverageResultsHeaderStyle, coverageResultsTitleStyle, coverageResultsDismissStyle, coverageResultsProgressStyle, coverageResultsDotsStyle, coverageResultsCancelStyle, coverageResultsTierRowStyle, coverageResultsTierLineStyle, coverageResultsTierLabelGroupStyle, getCoverageResultsTierDotStyle, coverageResultsTierLabelStyle, coverageResultsTierAgeStyle, coverageResultsTierPercentStyle, coverageResultsTierDistanceStyle, coverageResultsBarStyle, getCoverageResultsBarPartStyle, coverageResultsTotalsStyle, coverageResultsCoveredStyle, coverageResultsSegmentsStyle } from '../../styles/coverageAnalysis';

export type CoverageAnalysisResultsProps = Pick<InfoBoxProps, 'coverageAnalysisLoading' | 'coverageAnalysisProgress' | 'coverageAnalysisMeter' | 'onCancelCoverageAnalysis' | 'coverageResult' | 'coverageSegmentsVisible' | 'onToggleCoverageSegments' | 'onDismissCoverageResult' | 'onRetryFailedCoverageTiles'> & {
  /** Render after the ready coverage card. */
  renderRoutingControls: () => React.ReactNode;
};

/** Preserve progress/status text, rounded percentages, tier order and callbacks without owning state or effects. */
export const CoverageAnalysisResults: React.FC<CoverageAnalysisResultsProps> = props => {
 const { t, locale, presentation, owned } = useWidgetLocale();

  const { coverageAnalysisLoading, coverageAnalysisProgress, onCancelCoverageAnalysis, coverageResult, coverageSegmentsVisible, onToggleCoverageSegments, onDismissCoverageResult, renderRoutingControls } = props;
  const meter = props.coverageAnalysisMeter;
  const seconds = useCoverageAnalysisSeconds(coverageAnalysisLoading ? meter : undefined);
  const percent = meter?.kind === 'classification' ? meter.percent : undefined;
  const stageLabel = (coverageAnalysisProgress || t('uiAnalysing')).replace(/(?:…|\.{3})+\s*$/, "");
  return (
    <>
<div
              className={`mly-coverage-results${coverageAnalysisLoading ? " is-loading" : ""}`}
              style={coverageResultsPanelStyle}
            >
              {/* Header */}
              <div
                style={coverageResultsHeaderStyle}
              >
                <span role="heading" aria-level={3} title={t('uiStreetCoverage')} style={coverageResultsTitleStyle}>{t('uiStreetCoverage')}</span>
                {!coverageAnalysisLoading && <button type="button" aria-label={t('uiDismissStreetCoverageResults')}
                  onClick={onDismissCoverageResult}
                  style={coverageResultsDismissStyle}
                >
                  ×
                </button>}
              </div>

              {coverageAnalysisLoading && (
                <>
                  <style>{`
      @keyframes mly-coverage-scan { from { transform: translateX(-110%); } to { transform: translateX(330%); } }
      .mly-coverage-results.is-loading > div:first-child { border-bottom: 0 !important; min-height: 22px; margin: 0 !important;  }
      .mly-coverage-scan { height: 3px; border-radius: 3px; overflow: hidden; background: var(--mly-theme-control, #18382b); margin: 3px 0 7px; }
      .mly-coverage-scan > span { display: block; width: 32%; height: 100%; border-radius: inherit; background: linear-gradient(90deg,transparent,var(--mly-theme-accent, #53dc9b),transparent); animation: mly-coverage-scan 1.5s ease-in-out infinite; }
      .mly-coverage-classification-progress { display: block; width: 100%; height: 6px; margin: 3px 0 7px; accent-color: var(--mly-theme-accent, #53dc9b); }
      .mly-coverage-results.is-loading button:hover { background: var(--mly-theme-hover, #24533d) !important; }
      @media (prefers-reduced-motion: reduce) { .mly-coverage-scan > span { animation: none; margin: 0 auto; } }
    `}</style>

                  <div style={coverageResultsProgressStyle}>
                    <div role="status" aria-live="polite">{stageLabel}</div>
                    {seconds !== undefined && meter?.kind === 'elapsed' && <div aria-live="off">
                      <OwnedMessage source="{value0} s elapsed" values={{ value0: presentation.number(seconds) }} />
                    </div>}
                    {percent !== undefined && <div aria-hidden="true">
                      {new Intl.NumberFormat(locale, { style: "percent" }).format(percent / 100)}
                    </div>}
                  </div>
                  {percent === undefined
                    ? <div className="mly-coverage-scan" aria-hidden="true"><span/></div>
                    : <progress className="mly-coverage-classification-progress" aria-label={stageLabel} value={percent} max={100} />}
                  <button className="mly-text-action" type="button" onClick={onCancelCoverageAnalysis} style={coverageResultsCancelStyle}> {t('uiCancel')} </button>
                </>
              )}

              {coverageResult && (!coverageAnalysisLoading || !coverageResult.regionalTiles?.some(tile => tile.status !== 'complete')) &&
                (() => {
                  const r = coverageResult;
                  const tiles = r.regionalTiles;
                  const completedTiles = tiles?.filter(tile => tile.status === 'complete').length ?? 0;
                  const failedTiles = tiles?.filter(tile => tile.status === 'failed') ?? [];
                  const pendingTiles = (tiles?.length ?? 0) - completedTiles - failedTiles.length;
                  const regionTooLarge = failedTiles.some(tile => isRegionalCapacityFailure(tile.failure));
                  const failureReasons = Array.from(new Set(failedTiles.map(tile => tile.failure)
                    .filter(reason => reason && !isRegionalCapacityFailure(reason))));
                  const partial = !!tiles && completedTiles < tiles.length;
                  const total = r.totalCount || 1;
                  const freshPct = Math.round((r.freshCount / total) * 100);
                  const agingPct = Math.round((r.agingCount / total) * 100);
                  const stalePct = Math.round((r.staleCount / total) * 100);
                  const nonePct = Math.round((r.noneCount / total) * 100);

                  const row = (color: string, label: string, age: string, pct: number, km: number) => (
                    <div style={coverageResultsTierRowStyle}>
                      <div className="mly-coverage-tier-line" style={coverageResultsTierLineStyle}>
                        <div className="mly-coverage-tier-label" style={coverageResultsTierLabelGroupStyle}>
                          <div style={getCoverageResultsTierDotStyle(color)} />
                          <span style={coverageResultsTierLabelStyle}>{label}</span>
                          <span style={coverageResultsTierAgeStyle}>{age}</span>
                        </div>
                        <span className="mly-coverage-tier-percent" style={coverageResultsTierPercentStyle}>{pct}%</span>
                      </div>
                      <div style={coverageResultsTierDistanceStyle}>{km}  {t('uiKm')} </div>
                    </div>
                  );

                  return (
                    <React.Fragment>
                      {coverageAnalysisLoading && <div style={coverageResultsProgressStyle}><OwnedMessage source="Previous result" /></div>}
                      {partial ? <div role="status" style={coverageResultsProgressStyle}>
                        <div><OwnedMessage source="{value0} of {value1} tiles complete"
                          values={{ value0: presentation.number(completedTiles), value1: presentation.number(tiles?.length ?? 0) }} /></div>
                        {failedTiles.length > 0 && <div><OwnedMessage source="{value0} failed"
                          values={{ value0: presentation.number(failedTiles.length) }} /></div>}
                        {regionTooLarge && <div><OwnedMessage source="Region exceeds the analysis limit. Try a smaller area." /></div>}
                        {failureReasons.map(reason => reason && <div key={reason}>{owned(reason)}</div>)}
                        {pendingTiles > 0 && <div><OwnedMessage source="{value0} pending"
                          values={{ value0: presentation.number(pendingTiles) }} /></div>}
                        {failedTiles.some(canRetryRegionalTile) && !coverageAnalysisLoading && props.onRetryFailedCoverageTiles && (
                          <button className="mly-coverage-action mly-coverage-map-toggle" type="button" onClick={props.onRetryFailedCoverageTiles}>
                            <span><OwnedMessage source="Retry Failed Tiles" /></span>
                          </button>
                        )}
                      </div> : <>
                      {/* Totals */}
                      <div style={coverageResultsTotalsStyle}>
                        <div style={coverageResultsCoveredStyle}>{r.percentCovered} {t('uiCovered')} </div>
                        <div style={coverageResultsSegmentsStyle}>
                          {r.coveredCount} / {r.totalCount}  {t('uiSegments')} </div>
                      </div>

                      {/* Segmented Colored Bar */}
                      <div
                        style={coverageResultsBarStyle}
                      >
                        {freshPct > 0 && <div style={getCoverageResultsBarPartStyle(freshPct, "#37d582")} />}
                        {agingPct > 0 && <div style={getCoverageResultsBarPartStyle(agingPct, "#ffc107")} />}
                        {stalePct > 0 && <div style={getCoverageResultsBarPartStyle(stalePct, "#ff6e32")} />}
                        {nonePct > 0 && <div style={getCoverageResultsBarPartStyle(nonePct, "#dc3232")} />}
                      </div>

                      {/* Data Rows */}
                      {row("#37d582", "Fresh", "(<2y)", freshPct, r.freshKm)}
                      {row("#ffc107", "Aging", "(2-4y)", agingPct, r.agingKm)}
                      {row("#ff6e32", "Stale", "(>4y)", stalePct, r.staleKm)}
                      {row("#dc3232", "None", "", nonePct, r.noneKm)}

                      </>}

                      {/* Toggle Button */}
                      <button className="mly-coverage-action mly-coverage-map-toggle"
                        type="button" aria-pressed={!!coverageSegmentsVisible}
                        onClick={onToggleCoverageSegments}
                      >
                        <span>{coverageSegmentsVisible ? t('uiHideMap') : t('uiShowMap')}</span>
                      </button>
                      {r.roadSource === 'overture' && (
                        <a href="https://docs.overturemaps.org/attribution/" target="_blank" rel="noopener noreferrer"
                          className="mly-coverage-attribution"
                          title={owned("Road data © Overture Maps contributors")}
                          aria-label={owned("Road data © Overture Maps contributors")}>
                          © Overture Maps
                        </a>
                      )}

                    </React.Fragment>
                  );
                })()}
            </div>
    {coverageResult && !coverageAnalysisLoading && !coverageResult.regionalTiles?.some(tile => tile.status !== 'complete') ? renderRoutingControls() : null}
    </>
  );
};
