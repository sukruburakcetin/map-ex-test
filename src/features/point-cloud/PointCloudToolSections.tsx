/** @jsx jsx */
import { useWidgetLocale } from '../../i18n/WidgetLocale';
import { React, jsx } from 'jimu-core';
import type { InfoBoxProps } from '../../components/types';
import { cloudMeasurePanelStyle, cloudToolToggleStyle, cloudMeasureHeadingStyle, cloudMeasureTrackStyle, cloudMeasureThumbStyle, cloudToolHelpStyle, cloudToolNextStepStyle, cloudToolClearStyle, cloudLassoPanelStyle, cloudLassoHeadingStyle, cloudLassoTrackStyle, cloudLassoThumbStyle, cloudSightPanelStyle, cloudSightHeadingStyle, cloudSightTrackStyle, cloudSightThumbStyle, cloudViewshedPanelStyle, cloudViewshedHeadingStyle, cloudViewshedTrackStyle, cloudViewshedThumbStyle } from '../../styles/pointCloudTools';

export type PointCloudMeasureToolsProps = Pick<InfoBoxProps, 'isMeasureMode' | 'measurePoints' | 'measurementUnit' | 'measurementRows' | 'onMeasurementFile' | 'measurementEdit' | 'onMeasurementAction' | 'onMeasurementUnit' | 'onToggleMeasureMode' | 'onClearMeasurement'> & {children?:React.ReactNode};

type CheckSupport = NonNullable<NonNullable<InfoBoxProps['measurementEdit']>['checkSupport']>;

function EndpointSupport({check}: {check:CheckSupport}) {
  const {owned}=useWidgetLocale();
  const [rows,setRows]=React.useState<ReturnType<CheckSupport>>([]);
  return <details style={{marginBlock:6,overflowWrap:'anywhere'}}
    onToggle={event=>{if (event.currentTarget.open) setRows(check());}}>
    <summary style={{cursor:'pointer'}}>{owned('Point support')}</summary>
    {!rows.length && <small>{owned('Cloud unavailable.')}</small>}
    {rows.map((row,index)=><div key={index} style={{paddingBlock:5,borderBottom:'1px solid currentColor'}}>
      <strong>{owned(index ? 'End' : 'Start')} · {owned(!row ? 'Unmatched' :
        !row.total ? 'Isolated' : row.close < 2 ? 'Sparse' : 'Clustered')}</strong>
      {row && <div style={{fontVariantNumeric:'tabular-nums'}}>
        <div>{owned('Within 20 cm')} · {row.close}</div>
        <div>{owned('Within 1 m')} · {row.total}</div>
        {row.nearest!==null && <div>{owned('Nearest')} · {row.nearest<0.01 ? '<1' : Math.round(row.nearest*100)} cm</div>}
      </div>}
    </div>)}
    {rows[0]?.source!=null && rows[1]?.source!=null && rows[0].source!==rows[1].source &&
      <div role="status">{owned('Different sources. Check alignment.')}</div>}
    <small>{owned('Other points from the same source, including hidden points. Density alone cannot verify accuracy.')}</small>
  </details>;
}

function CopyMeasurement({ text }: { text: string }) {
  const { owned } = useWidgetLocale();
  const [status, setStatus] = React.useState<'idle' | 'copied' | 'manual'>('idle');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
    } catch { setStatus('manual'); }
  };
  return <>
    <button type="button" className="mly-text-action" onClick={copy} style={{ width: '100%', color: 'inherit' }}>
      <span aria-live="polite">{owned(status === 'copied' ? 'Copied' : 'Copy')}</span>
    </button>
    {status === 'manual' && <textarea aria-label={owned('Measurement')} readOnly value={text}
      onFocus={e => e.currentTarget.select()} style={{ width: '100%' }} />}
  </>;
}

/** Show the supplied measurement progress and forward toggle/clear actions; no distances are calculated here.
 * InfoBox retains the point-cloud visibility guard. No tool state or event subscriptions are owned here.
 */
export const PointCloudMeasureTools: React.FC<PointCloudMeasureToolsProps> = ({ children, isMeasureMode, measurePoints, onMeasurementFile, measurementEdit, onMeasurementAction, measurementRows, measurementUnit, onMeasurementUnit, onToggleMeasureMode, onClearMeasurement }) => {
  const { t, owned } = useWidgetLocale();
  const summary = [owned('Approximate measurements from reconstructed points.'),
    ...(measurementRows ?? []).map(([name, value]) => owned(name) + '  ' + value)].join('\n');
  const kept = measurementEdit?.distances ?? [];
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
                  <span className="mly-tool-text"><span className="mx-case">{t('uiMeasure').toLowerCase()}</span><small>{owned('Distance & height')}</small></span>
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
                <div className="mx-analysis" style={cloudToolHelpStyle}>
                  {children}
                  {measurementEdit?.endpoint !== undefined && (
                    <div role="status" style={cloudToolNextStepStyle}>
                      {owned(measurementEdit.endpoint === 0 ? 'Pick a new start point.' : 'Pick a new end point.')}
                    </div>
                  )}
                  {measurementEdit?.endpoint === undefined && pointCount < 2 && (
                    <div role="status" style={cloudToolNextStepStyle}>
                      {owned(pointCount === 0 ? 'Select the first cloud point.' : 'Select the second cloud point.')}
                    </div>
                  )}
                  {!!measurementRows?.length && (
                    <dl className="mx-reading" role="status" aria-atomic="true">
                      {measurementRows.filter(([key]) => key === '3D distance' || key === 'Grade').map(([key,value]) =>
                        <div key={key}><dt>{owned(key)}</dt><dd dir="ltr">{value}</dd></div>)}
                    </dl>
                  )}
                  {measurementRows && (
                    <details style={{ textAlign: 'start', fontVariantNumeric: 'tabular-nums' }}>
                      <summary style={{ cursor: 'pointer' }}>{owned('Details')}</summary>
                      <label style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
                        {owned('Units')}
                        <select value={measurementUnit} onChange={e => onMeasurementUnit?.(e.currentTarget.value === 'ft' ? 'ft' : 'm')}>
                          <option value="m">m</option>
                          <option value="ft">ft</option>
                        </select>
                      </label>
                      <dl style={{ margin: '6px 0' }}>
                        {measurementRows.map(([name, value]) => (
                          <div key={name} style={{ display: 'flex', flexWrap: 'wrap', gap: '0 4px', justifyContent: 'space-between', marginBottom: 4 }}>
                            <dt>{owned(name)}</dt>
                            <dd dir="ltr" style={{ margin: 0, marginInlineStart: 'auto', fontWeight: 600 }}>{value}</dd>
                          </div>
                        ))}
                      </dl>
                      <CopyMeasurement key={summary} text={summary} />
                    </details>
                  )}
                  {onMeasurementAction && (pointCount > 0 || measurementEdit?.canUndo) && (
                    <div className="mx-endpoints">
                      {([0, 1] as const).slice(0, pointCount).map(index => {
                        const active = measurementEdit?.endpoint === index;
                        return <button key={index} type="button" className="mly-text-action mly-coverage-action"
                          aria-pressed={active} onClick={() => onMeasurementAction(index)}
                          style={{ whiteSpace: 'normal', minWidth: 0 }}>
                          <span aria-hidden="true" style={{ color: index ? '#ff56ff' : '#00ffff' }}>● </span>
                          {owned(active ? 'Cancel edit' : index ? 'Edit end' : 'Edit start')}
                        </button>;
                      })}
                      {measurementEdit?.canUndo && <button type="button" className="mly-text-action mly-coverage-action"
                        onClick={() => onMeasurementAction('undo')}>{owned('Undo')}</button>}
                    </div>
                  )}
                  {onMeasurementAction && pointCount === 2 &&
                    <button type="button" className="mly-text-action mly-coverage-action"
                      disabled={kept.length >= 20} style={{ width: '100%', whiteSpace: 'normal' }}
                      onClick={() => onMeasurementAction('keep')}>{owned('Keep')}</button>}
                  {onMeasurementAction && kept.length > 0 && (
                    <details style={{ marginBlock: 5 }}>
                      <summary style={{ cursor: 'pointer' }}>{owned('Kept')} · {kept.length}/20</summary>
                      <small>{owned('Cleared when Measure closes.')}</small>
                      {pointCount === 1 && <small>{owned('Finish or clear the current pick to open a pair.')}</small>}
                      <div className="mx-kept">
                        {kept.map((distance, index) => (
                          <div key={index} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
                            <button type="button" className="mly-text-action mly-coverage-action"
                              style={{ flex: '1 1 48px', minWidth: 0, whiteSpace: 'normal', overflowWrap: 'anywhere' }}
                              disabled={pointCount === 1} title={owned('Open measurement')}
                              onClick={() => onMeasurementAction({open: index})}>
                              <bdi>#{index + 1} · {distance}</bdi>
                            </button>
                            <button type="button" className="mly-text-action" style={{ minHeight: 26, minWidth: 24 }}
                              aria-label={owned('Remove measurement') + ' ' + (index + 1)}
                              onClick={() => onMeasurementAction({remove: index})}>×</button>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                  {pointCount > 0 && measurementEdit?.checkSupport &&
                    <EndpointSupport key={measurementEdit.revision} check={measurementEdit.checkSupport}/>}
                  {onMeasurementFile && (
                    <details style={{ marginBlock: 5 }}>
                      <summary style={{ cursor: 'pointer' }}>{owned('Save & export')}</summary>
                      <div style={{ display: 'grid', gap: 4, marginTop: 4 }}>
                        <small>{owned('One set per image in this browser. Includes active and kept pairs.')}</small>
                        {pointCount === 1 && <small>{owned('Finish or clear the current pick first.')}</small>}
                        {(['save', 'restore', 'delete', 'csv', 'geojson'] as const).map(action => (
                          <button key={action} type="button" className="mly-text-action mly-coverage-action"
                            style={{ minWidth: 0, whiteSpace: 'normal', overflowWrap: 'anywhere' }}
                            disabled={action !== 'restore' && action !== 'delete' && (pointCount === 1 || (!pointCount && !kept.length))}
                            onClick={() => onMeasurementFile(action)}>
                            {owned(({save:'Save locally', restore:'Restore', delete:'Delete saved', csv:'CSV (m)', geojson:'GeoJSON (m)'})[action])}
                          </button>
                        ))}
                      </div>
                    </details>
                  )}
                  {pointCount > 0 && (
                    <button className="mly-text-action"
                      onClick={onClearMeasurement}
                      data-cloud-clear="" type="button"
                    style={cloudToolClearStyle}
                    >
                       {t('uiClear')==='CLEAR'?'Clear':t('uiClear')} </button>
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
  const { t, owned } = useWidgetLocale();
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
                  <span className="mly-tool-text"><span className="mx-case">{t('uiLasso').toLowerCase()}</span><small>{owned('Select region')}</small></span>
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
                    >{t('uiClear')==='CLEAR'?'Clear':t('uiClear')}</button>
                  )}
                </div>
              )}
            </div>
); };

export type PointCloudSightToolsProps = Pick<InfoBoxProps, 'isSightMode' | 'sightObserver' | 'sightTargets' | 'onToggleSightMode' | 'onClearSight'>;

/** Show observer/target guidance and forward toggle/clear actions; ray calculations stay runtime-owned.
 * InfoBox retains the point-cloud visibility guard. No tool state or event subscriptions are owned here.
 */
export const PointCloudSightTools: React.FC<PointCloudSightToolsProps> = ({ isSightMode, sightObserver, sightTargets, onToggleSightMode, onClearSight }) => { const { t, owned, presentation } = useWidgetLocale(); return (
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
                  <span className="mly-tool-text"><span className="mx-case">{t('uiSight').toLowerCase()}</span><small>{owned('Line of sight')}</small></span>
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
                <div className="mx-analysis" style={cloudToolHelpStyle}>
                  <div role="status" style={cloudToolNextStepStyle}>
                    {!!sightTargets?.length && <strong className="mx-targets">
                      {owned('Targets')} · <bdi>{presentation.number(sightTargets.length)}</bdi>
                    </strong>}
                    {owned(!sightObserver ? 'Select a cloud point on the map for the observer.'
                      : sightTargets?.length ? 'Select another cloud point to add a target.'
                      : 'Select a cloud point on the map for the target.')}
                  </div>
                  {(sightObserver || (sightTargets && sightTargets.length > 0)) && (
                    <button className="mly-text-action"
                      onClick={onClearSight}
                      data-cloud-clear="" type="button"
                    style={cloudToolClearStyle}
                    >
                       {t('uiClear')==='CLEAR'?'Clear':t('uiClear')} </button>
                  )}
                </div>
              )}
            </div>
); };

export type PointCloudViewshedToolsProps = Pick<InfoBoxProps, 'isViewshedMode' | 'onToggleViewshedMode' | 'onClearViewshed'> & {placed?:boolean;children?:React.ReactNode};

/** Show viewshed instructions and forward toggle/clear actions; blind-spot calculations stay runtime-owned.
 * InfoBox retains the point-cloud visibility guard. No tool state or event subscriptions are owned here.
 */
export const PointCloudViewshedTools: React.FC<PointCloudViewshedToolsProps> = ({ isViewshedMode, onToggleViewshedMode, onClearViewshed,placed,children }) => { const { t, locale, owned } = useWidgetLocale(); return (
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
                  <span className="mly-tool-text"><span className="mx-case">{t('uiViewshed').toLowerCase()}</span><small>{owned('Visible area')}</small></span>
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
                <div className="mx-analysis" style={cloudToolHelpStyle}>
                   <div role="status">{placed ? owned('Click another point to move the observer.') : t('uiClickCloudToCalculateBlindSpots')}</div>
                   {children}
                   <button className="mly-text-action"
                    onClick={onClearViewshed}
                    data-cloud-clear="" type="button"
                    style={cloudToolClearStyle}
                  >
                     {t('uiClear')==='CLEAR'?'Clear':t('uiClear')} </button>
                </div>
              )}
            </div>
); };
