/** @jsx jsx */
import { useWidgetLocale } from '../../i18n/WidgetLocale';
import { React, jsx } from 'jimu-core';
import * as Icons from '../../components/Icons';
import type { InfoBoxProps } from '../../components/types';
import { cloudMeasurePanelStyle, cloudToolToggleStyle, cloudMeasureHeadingStyle, cloudToolIconStyle, cloudMeasureTrackStyle, cloudMeasureThumbStyle, cloudToolHelpStyle, cloudToolNextStepStyle, cloudToolClearStyle, cloudLassoPanelStyle, cloudLassoHeadingStyle, cloudLassoTrackStyle, cloudLassoThumbStyle, cloudSightPanelStyle, cloudSightHeadingStyle, cloudSightTrackStyle, cloudSightThumbStyle, cloudViewshedPanelStyle, cloudViewshedHeadingStyle, cloudViewshedTrackStyle, cloudViewshedThumbStyle } from '../../styles/pointCloudTools';

export type PointCloudMeasureToolsProps = Pick<InfoBoxProps, 'isMeasureMode' | 'measurePoints' | 'onToggleMeasureMode' | 'onClearMeasurement'>;

/** Show the supplied measurement progress and forward toggle/clear actions; no distances are calculated here.
 * InfoBox retains the point-cloud visibility guard. No tool state or event subscriptions are owned here.
 */
export const PointCloudMeasureTools: React.FC<PointCloudMeasureToolsProps> = ({ isMeasureMode, measurePoints, onToggleMeasureMode, onClearMeasurement }) => {
  const { t, owned } = useWidgetLocale();
  const pointCount = measurePoints?.length ?? 0;
  return (
<div
              className="mly-cloud-tool-card"
              style={cloudMeasurePanelStyle(isMeasureMode)}
            >
              <button className="mly-text-action"
                onClick={onToggleMeasureMode}
                aria-pressed={!!isMeasureMode}
                title={t('uiToggle3dTapeMeasure')}
                type="button"
                data-cloud-tool-toggle=""
                style={cloudToolToggleStyle}
              >
                <span className="mly-tool-heading" style={cloudMeasureHeadingStyle(isMeasureMode)}>
                  <Icons.Measure size={12} style={cloudToolIconStyle} />
                  <span className="mly-tool-text"> {t('uiMeasure')} </span>
                </span>
                <div
                  style={cloudMeasureTrackStyle(isMeasureMode)}
                >
                  <div
                    style={cloudMeasureThumbStyle(isMeasureMode)}
                  />
                </div>
              </button>

              {isMeasureMode && (
                <div style={cloudToolHelpStyle}>
                  {pointCount < 2 && (
                    <div role="status" style={cloudToolNextStepStyle}>
                      {owned(pointCount === 0 ? 'Select the first cloud point on the map.' : 'Select the second cloud point on the map.')}
                    </div>
                  )}
                  {pointCount > 0 && (
                    <button className="mly-text-action"
                      onClick={onClearMeasurement}
                      data-cloud-clear=""
                    style={cloudToolClearStyle}
                    >
                       {t('uiClear')} </button>
                  )}
                </div>
              )}
            </div>
); };

export type PointCloudLassoToolsProps = Pick<InfoBoxProps, 'isLassoMode' | 'hasLassoDrawing' | 'lassoSelectionCount' | 'onToggleLassoMode' | 'onClearLasso'>;

/** Show lasso instructions and forward toggle/clear actions; drawing and selection stay runtime-owned.
 * InfoBox retains the point-cloud visibility guard. No tool state or event subscriptions are owned here.
 */
export const PointCloudLassoTools: React.FC<PointCloudLassoToolsProps> = ({
  isLassoMode, hasLassoDrawing, lassoSelectionCount, onToggleLassoMode, onClearLasso,
}) => {
  const { t } = useWidgetLocale();
  const completed = lassoSelectionCount != null;
  return (
<div
              className="mly-cloud-tool-card"
              style={cloudLassoPanelStyle(isLassoMode)}
            >
              <button className="mly-text-action"
                onClick={onToggleLassoMode}
                aria-pressed={!!isLassoMode}
                title={t('uiToggleLassoPointSelection')}
                type="button"
                data-cloud-tool-toggle=""
                style={cloudToolToggleStyle}
              >
                <span className="mly-tool-heading" style={cloudLassoHeadingStyle(isLassoMode)}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={cloudToolIconStyle}>
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM12 22c-5.52 0-10-4.48-10-10S6.48 2 12 2s10 4.48 10 10-4.48 10-10 10z" />
                    <circle cx="12" cy="12" r="3" fill="currentColor" />
                  </svg>
                  <span className="mly-tool-text"> {t('uiLasso')} </span>
                </span>
                <div
                  style={cloudLassoTrackStyle(isLassoMode)}
                >
                  <div
                    style={cloudLassoThumbStyle(isLassoMode)}
                  />
                </div>
              </button>

              {isLassoMode && (
                <div style={cloudToolHelpStyle}>
                  {!completed && <span>{t('uiDrawOnImageToSelect')}</span>}
                  {(hasLassoDrawing || completed) && (
                    <button type="button" className="mly-text-action" data-cloud-clear=""
                      onClick={event => {
                        if (event.detail === 0) {
                          event.currentTarget.closest('.mly-cloud-tool-card')
                            ?.querySelector<HTMLButtonElement>('[data-cloud-tool-toggle]')?.focus({ preventScroll: true });
                        }
                        onClearLasso?.();
                      }}
                      style={cloudToolClearStyle}
                    >{t('uiClear')}</button>
                  )}
                </div>
              )}
            </div>
); };

export type PointCloudSightToolsProps = Pick<InfoBoxProps, 'isSightMode' | 'sightObserver' | 'sightTargets' | 'onToggleSightMode' | 'onClearSight'>;

/** Show observer/target guidance and forward toggle/clear actions; ray calculations stay runtime-owned.
 * InfoBox retains the point-cloud visibility guard. No tool state or event subscriptions are owned here.
 */
export const PointCloudSightTools: React.FC<PointCloudSightToolsProps> = ({ isSightMode, sightObserver, sightTargets, onToggleSightMode, onClearSight }) => { const { t, owned } = useWidgetLocale(); return (
<div
              className="mly-cloud-tool-card"
              style={cloudSightPanelStyle(isSightMode)}
            >
              <button className="mly-text-action"
                onClick={onToggleSightMode}
                aria-pressed={!!isSightMode}
                title={t('uiToggle3dLineOfSight')}
                type="button"
                data-cloud-tool-toggle=""
                style={cloudToolToggleStyle}
              >
                <span className="mly-tool-heading" style={cloudSightHeadingStyle(isSightMode)}>
                  <Icons.Eye size={12} style={cloudToolIconStyle} />
                  <span className="mly-tool-text"> {t('uiSight')} </span>
                </span>
                <div
                  style={cloudSightTrackStyle(isSightMode)}
                >
                  <div
                    style={cloudSightThumbStyle(isSightMode)}
                  />
                </div>
              </button>

              {isSightMode && (
                <div style={cloudToolHelpStyle}>
                  <div role="status" style={cloudToolNextStepStyle}>
                    {owned(!sightObserver ? 'Select a cloud point on the map for the observer.'
                      : sightTargets?.length ? 'Select another cloud point to add a target.'
                      : 'Select a cloud point on the map for the target.')}
                  </div>
                  {(sightObserver || (sightTargets && sightTargets.length > 0)) && (
                    <button className="mly-text-action"
                      onClick={onClearSight}
                      data-cloud-clear=""
                    style={cloudToolClearStyle}
                    >
                       {t('uiClear')} </button>
                  )}
                </div>
              )}
            </div>
); };

export type PointCloudViewshedToolsProps = Pick<InfoBoxProps, 'isViewshedMode' | 'onToggleViewshedMode' | 'onClearViewshed'>;

/** Show viewshed instructions and forward toggle/clear actions; blind-spot calculations stay runtime-owned.
 * InfoBox retains the point-cloud visibility guard. No tool state or event subscriptions are owned here.
 */
export const PointCloudViewshedTools: React.FC<PointCloudViewshedToolsProps> = ({ isViewshedMode, onToggleViewshedMode, onClearViewshed }) => { const { t, locale } = useWidgetLocale(); return (
<div
              className="mly-cloud-tool-card"
              style={cloudViewshedPanelStyle(isViewshedMode)}
            >
              <button className="mly-text-action"
                onClick={onToggleViewshedMode}
                aria-pressed={!!isViewshedMode}
                title={t('uiToggle3dViewshedBlindSpotAnalysis')}
                type="button"
                data-cloud-tool-toggle=""
                style={cloudToolToggleStyle}
              >
                <span className="mly-tool-heading" style={cloudViewshedHeadingStyle(isViewshedMode)}>
                  <Icons.Viewshed size={12} style={cloudToolIconStyle} />
                  <span className="mly-tool-text"> {t('uiViewshed')} </span>
                </span>
                <div
                  style={cloudViewshedTrackStyle(isViewshedMode)}
                >
                  <div
                    style={cloudViewshedThumbStyle(isViewshedMode)}
                  />
                </div>
              </button>

              {isViewshedMode && (
                <div style={cloudToolHelpStyle}>
                   {t('uiClickCloudToCalculateBlindSpots')} <button className="mly-text-action"
                    onClick={onClearViewshed}
                    data-cloud-clear=""
                    style={cloudToolClearStyle}
                  >
                     {t('uiClear')} </button>
                </div>
              )}
            </div>
); };
