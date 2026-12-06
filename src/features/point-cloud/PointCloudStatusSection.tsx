/** @jsx jsx */
/** Point-cloud display controls only. InfoBox retains their independent visibility guards. */
import { OwnedMessage } from '../../i18n/WidgetLocale';
import { useWidgetLocale } from '../../i18n/WidgetLocale';
import { React, jsx } from 'jimu-core';
import type { InfoBoxProps } from '../../components/types';
import { getCloudAdaptiveButtonStyle, getCloudAdaptiveTrackStyle, getCloudAdaptiveThumbStyle, getCloudStatusCardStyle, cloudPreviousBadgeStyle, cloudStatusSummaryStyle, cloudStatusDetailsStyle, getCloudStatusRetryStyle } from '../../styles/pointCloudControls';

export type PointCloudAdaptiveControlProps = Pick<InfoBoxProps, 'pointCloudAdaptive' | 'onPointCloudAdaptiveChange'>;

/** Forward the existing adaptive toggle; display sampling and scene behavior remain parent-owned. */
export const PointCloudAdaptiveControl: React.FC<PointCloudAdaptiveControlProps> = props => {
 const { t, locale } = useWidgetLocale();

  const { pointCloudAdaptive, onPointCloudAdaptiveChange } = props;
  return (
<button className="mly-text-action"
            type="button" role="switch" aria-checked={!!pointCloudAdaptive}
            aria-label={t('uiAdaptiveSceneDisplay')}
            title={t('uiAdaptiveSceneDisplayFewerScenePointsWhileNavigating')}
            onClick={() => onPointCloudAdaptiveChange?.(!pointCloudAdaptive)}
            style={getCloudAdaptiveButtonStyle(pointCloudAdaptive)}>
            <span> {t('uiAdaptive')} </span>
            <span aria-hidden="true" style={getCloudAdaptiveTrackStyle(pointCloudAdaptive)}><span style={getCloudAdaptiveThumbStyle(pointCloudAdaptive)} /></span>
          </button>
  );
};

export type PointCloudStatusProps = Pick<InfoBoxProps, 'pointCloudIncomplete' | 'pointCloudPrevious' | 'pointCloudLoading' | 'pointCloudAutoPaused' | 'onRetryPointCloud' | 'pointCloudScope' | 'pointCloudSourceImageId' | 'onExpandPointCloud' | 'onCapturePointCloud' | 'onFindNearbyPointCloud' | 'pointCloudCatalog' | 'onLoadRemainingPointCloud' | 'onFocusPointCloudCluster'> & { pointCloudSummary: string };

/** Present cloud diagnostics and forward Retry/Resume; no request, formatting policy or mode state is owned here. */
export const PointCloudStatus: React.FC<PointCloudStatusProps> = props => {
 const { t, locale } = useWidgetLocale();

  const { pointCloudSummary, pointCloudIncomplete, pointCloudPrevious, pointCloudLoading, pointCloudAutoPaused, onRetryPointCloud } = props;
  const {pointCloudScope, pointCloudSourceImageId, onExpandPointCloud, onCapturePointCloud, onFindNearbyPointCloud} = props;
  const currentScope = pointCloudPrevious ? undefined : pointCloudScope;
  const action = currentScope === 'capture' ? onExpandPointCloud : currentScope ? onCapturePointCloud : onFindNearbyPointCloud;
  const catalog = !pointCloudPrevious ? props.pointCloudCatalog : undefined;
  const statuses = { available: 'Available', loaded: 'Loaded', failed: 'Failed', empty: 'Empty', deferred: 'Deferred' };
  const relations = { capture: 'Selected capture', component: 'Same connected component', sequence: 'Same sequence', nearby: 'Nearby capture' };
  const loaded = catalog?.entries.filter(entry => entry.status === 'loaded').length ?? 0;
  const remaining = catalog?.entries.some(entry => entry.status === 'available' || entry.status === 'failed' || entry.status === 'deferred');
  const actionLabel = currentScope === 'capture' ? 'Expand Along Street' : currentScope ? 'Back to Selected Capture' : 'Find Nearby 3D';
  return (
<div role="status" style={getCloudStatusCardStyle(pointCloudIncomplete)}>
            {pointCloudPrevious && <div style={cloudPreviousBadgeStyle}> {t('uiPreviousImageCloud')} </div>}
            <details>
              <summary title={pointCloudSummary} style={cloudStatusSummaryStyle}> {t('uiCloud')} {pointCloudIncomplete ? t('uiPartial') : t('uiLoaded')}</summary>
              <div style={cloudStatusDetailsStyle}>{<OwnedMessage source={String(pointCloudSummary ?? "")}/>}</div>
            </details>
            {currentScope === 'capture' && <div><OwnedMessage source="Selected capture only" /></div>}
            {currentScope === 'area' && <div><OwnedMessage source="Nearby reconstructions" /></div>}
            {currentScope === 'street' && <div><OwnedMessage source="Along this sequence" /></div>}
            {currentScope === 'nearby' && <div title={pointCloudSourceImageId}>
              <OwnedMessage source="Nearby capture {value0}" values={{ value0: pointCloudSourceImageId ?? "" }} />
            </div>}
            {action && (currentScope || pointCloudIncomplete) &&
              <button className="mly-text-action" type="button" disabled={pointCloudLoading}
                onClick={action} style={getCloudStatusRetryStyle(pointCloudLoading)}><OwnedMessage source={actionLabel} /></button>}
            {catalog && <details>
              <summary style={cloudStatusSummaryStyle}><OwnedMessage source="Reconstructions {value0}/{value1}"
                values={{ value0: loaded, value1: catalog.entries.length }} /></summary>
              {catalog.searching && <div><OwnedMessage source="Searching for related reconstructions…" /></div>}
              {catalog.partial && <div><OwnedMessage source="Discovery or loading was incomplete. Check the entries below." /></div>}
              <ul style={{ listStyle: 'none', padding: 0, margin: '3px 0', overflowWrap: 'anywhere' }}>
                {catalog.entries.map((entry, index) => (
                  <li key={entry.key} style={{ marginBottom: 3 }}>
                    <div><OwnedMessage source="{value0} · {value1}" values={{ value0: index + 1, value1: statuses[entry.status] }} /></div>
                    <div><OwnedMessage source={relations[entry.relation]} /></div>
                    {entry.imageId && <div><OwnedMessage source="Capture {value0}" values={{ value0: entry.imageId }} /></div>}
                    {entry.reason && <div><OwnedMessage source={entry.reason} /></div>}
                    {entry.status === 'loaded' && props.onFocusPointCloudCluster && (
                      <button className="mly-text-action" type="button" disabled={pointCloudLoading}
                        style={getCloudStatusRetryStyle(pointCloudLoading)} onClick={() => props.onFocusPointCloudCluster?.(entry.key)}>
                        <OwnedMessage source="Isolate in Scene" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </details>}
            {catalog && !catalog.searching && (remaining || catalog.partial) && props.onLoadRemainingPointCloud && (
              <button className="mly-text-action" type="button" disabled={pointCloudLoading}
                style={getCloudStatusRetryStyle(pointCloudLoading)} onClick={props.onLoadRemainingPointCloud}>
                <OwnedMessage source="Load Remaining" />
              </button>
            )}
            {pointCloudIncomplete && <button className="mly-text-action" type="button" title={t('uiRetryMissingDiscoveryDownloadsTheDataBudgetsStill')} disabled={pointCloudLoading} onClick={onRetryPointCloud} style={getCloudStatusRetryStyle(pointCloudLoading)}>{pointCloudLoading ? t('uiRetrying') : pointCloudAutoPaused ? t('uiResume') : t('uiRetry')}</button>}
          </div>
  );
};
