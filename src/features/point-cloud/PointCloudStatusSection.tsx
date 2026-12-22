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

export type PointCloudStatusProps = Pick<InfoBoxProps, 'pointCloudIncomplete' | 'pointCloudPrevious' | 'pointCloudLoading' | 'pointCloudAutoPaused' | 'onRetryPointCloud' | 'pointCloudScope' | 'pointCloudSourceImageId' | 'onExpandPointCloud' | 'onCapturePointCloud' | 'onFindNearbyPointCloud' | 'pointCloudCatalog' | 'onLoadRemainingPointCloud' | 'onFocusPointCloudCluster' | 'pointCloudSceneFocus' | 'onClearPointCloudSceneFocus' | 'inspectSourceOrientation' | 'onPreviewSourceHeight' | 'pointCloudCorridorPointCount'> & { inspect?: boolean; pointCloudSummary: string };

type Catalog = NonNullable<PointCloudStatusProps['pointCloudCatalog']>;
const pageSize = 3;
const control: React.CSSProperties = {
  minWidth: 0, minHeight: 26, padding: '2px', border: '1px solid var(--mly-theme-border, #638974)',
  borderRadius: 4, background: 'var(--mly-theme-control, #203531)', color: 'inherit',
  font: 'inherit', cursor: 'pointer', overflowWrap: 'anywhere'
};
const bar: React.CSSProperties = { display: 'grid', gridTemplateColumns: '24px minmax(0,1fr) 24px', gap: 2, alignItems: 'center', textAlign: 'center', marginBlock: 3 };

function ReconstructionManager({ catalog, focus, isolate, clear, busy, preview, total, inspect }: {
  inspect?: PointCloudStatusProps['inspectSourceOrientation'];
  catalog: Catalog;
  focus: PointCloudStatusProps['pointCloudSceneFocus'];
  isolate: PointCloudStatusProps['onFocusPointCloudCluster'];
  clear: PointCloudStatusProps['onClearPointCloudSceneFocus'];
  busy?: boolean; preview?: PointCloudStatusProps['onPreviewSourceHeight']; total?: number;
}) {
  const { t, owned, direction } = useWidgetLocale();
  const { formatLocale } = useWidgetLocale();
  const [pane, setPane] = React.useState<'list' | 'info' | 'angles' | null>(null);
  const [report, setReport] = React.useState<import('./pointCloudGeometry').SourceOrientation>();
  const number = (n: number) => n.toLocaleString(formatLocale, { maximumFractionDigits: 1 });
  const angles = (values: number[]) => values.map(v => number(v) + '°').join(' / ');
  const item = { ...control, display: 'block', width: '100%', marginTop: 3 };
  const toggle = (name: 'list' | 'info' | 'angles', text: string) =>
    <button type="button" style={item} aria-expanded={pane === name} onClick={() => {
      if (name === 'angles' && pane !== name && focus?.clusterKey) setReport(inspect?.(focus.clusterKey));
      setPane(pane === name ? null : name);
    }}>{pane === name ? '− ' : '+ '}{text}</button>;
  const [filter, setFilter] = React.useState('all');
  const [page, setPage] = React.useState(() => Math.max(0, Math.floor(catalog.entries.findIndex(e => e.key === focus?.clusterKey) / pageSize)));
  const [detail, setDetail] = React.useState<string>();
  const { rows, loaded, failed } = React.useMemo(() => {
    const rows = catalog.entries.map((entry, i) => ({ entry, number: i + 1 }));
    return { rows, loaded: rows.filter(row => row.entry.status === 'loaded'), failed: rows.filter(row => row.entry.status === 'failed') };
  }, [catalog.entries]);
  const visible = filter === 'loaded' ? loaded : filter === 'failed' ? failed : rows;
  const pages = Math.max(1, Math.ceil(visible.length / pageSize));
  const current = Math.min(page, pages - 1);
  const active = focus?.mode === 'cluster' ? loaded.findIndex(row => row.entry.key === focus.clusterKey) : -1;
  const statuses = { available: 'Available', loaded: 'Loaded', failed: 'Failed', empty: 'Empty', deferred: 'Deferred' };
  const relations = { capture: 'Selected capture', component: 'Same connected component', sequence: 'Same sequence', nearby: 'Nearby capture' };
  const previous = direction === 'rtl' ? '›' : '‹';
  const next = direction === 'rtl' ? '‹' : '›';
  const summary = owned('Inspect sources');
  const go = (index: number) => { setPage(index); setDetail(undefined); };
  const step = (delta: number) => {
    const target = loaded[active + delta];
    if (!target || busy || !isolate) return;
    const index = visible.indexOf(target);
    if (index >= 0) go(Math.floor(index / pageSize));
    setPane(null);
    isolate(target.entry.key);
  };
  return <div style={{ marginTop: 4, overflowWrap: 'anywhere' }}>
    <div style={{display:'flex', gap:2}}>
      <button type="button" style={{ ...control, flex: 1 }} aria-pressed={!focus}
        disabled={busy || !clear} onClick={() => { setPane(null); clear?.(); }}>{!focus ? '◉ ' : ''}{owned('All sources')}</button>
      <button type="button" style={{...control,flex:'0 0 24px'}} aria-label={t('uiToolsDetails')} aria-expanded={pane === 'info'}
        onClick={() => setPane(pane === 'info' ? null : 'info')}>ⓘ</button>
    </div>
    {pane === 'info' && <div style={{marginBlock:4}}>
      {owned('Compare 3D data from different captures. Only the scene display changes.')}
      {active >= 0 && focus && <div>
        {owned('In area: {value0} points', {value0: number(focus.count)})}
        {!!total && <div>{(focus.count/total).toLocaleString(formatLocale,{style:'percent',maximumFractionDigits:1})} · {owned('of retained points')}</div>}
        {focus.lowHeight !== undefined && <div>{owned('Low height (5%): {value0} m', {value0: number(focus.lowHeight)})}</div>}
      </div>}
    </div>}
    {active >= 0 && <div style={bar}>
      <button style={control} type="button" aria-label={owned('Isolate in Scene') + ' · ' + t('featurePreviousPage')} disabled={busy || !isolate || active === 0} onClick={() => step(-1)}>{previous}</button>
      <bdi>#{loaded[active].number}</bdi>
      <button style={control} type="button" aria-label={owned('Isolate in Scene') + ' · ' + t('featureNextPage')} disabled={busy || !isolate || active === loaded.length - 1} onClick={() => step(1)}>{next}</button>
    </div>}
    {active >= 0 && focus && <div style={{marginBottom:4}}>
      {focus.lowHeight !== undefined && Math.abs(focus.lowHeight) >= 1 && preview &&
        <button type="button" aria-pressed={!!focus.heightPreview} style={item} onClick={() => preview()}>
          {owned(focus.heightPreview ? 'Restore height' : 'Preview at ground')}
        </button>}
      {focus.pitchPreview && <button type="button" style={item} aria-pressed={true}
        onClick={() => preview?.(false,true)}>{owned('Restore pitch')}</button>}
      {focus.preview && <small>{owned('Approximate only. Do not measure in preview.')}</small>}
      {inspect && toggle('angles',owned('Check tilt'))}
      {pane === 'angles' && <div role="status" style={{marginBlock:4}}>
        {report && <div>{owned('Height range')}: {number(report.range)} m</div>}
        {report?.source ? <React.Fragment>
          <div>{owned('Forward / right')}</div>
          <b>{owned('Source')}</b><div><bdi>{angles(report.matchedSource ?? report.source)}</bdi></div>
          <b>{owned('With terrain')}</b><div><bdi>{report.scene ? angles(report.scene) : owned('Unavailable')}</bdi></div>
          <div>{owned('Terrain samples')}: {report.terrainCells ?? 0}/{report.support}</div>
          <div>{owned('Cells fitting plane')}: {report.support}/{report.cells}</div>
          <div>{owned('Camera path')}: <bdi>{report.camera?.pitch === undefined ? owned('Unavailable') : number(report.camera.pitch) + '°'} ({report.camera?.matched ?? 0})</bdi></div>
          {report.eligiblePitch !== undefined && !focus?.pitchPreview && preview &&
            <button type="button" style={item} onClick={() => preview(false,true)}>{owned('Preview pitch')} <bdi>{number(-report.eligiblePitch)}°</bdi></button>}
          {report.eligiblePitch === undefined && <small>{owned('Pitch not verified')}</small>}
          <small style={{display:'block'}}>{owned('Estimated surface, not verified road grade.')}</small>
        </React.Fragment> : owned('No reliable plane')}
      </div>}
    </div>}
    {toggle('list',summary + ' (' + rows.length + ')')}
    {pane === 'list' && <React.Fragment>
      {catalog.searching && <div>{owned('Searching for related reconstructions…')}</div>}
      {catalog.partial && <div>{owned('Discovery or loading was incomplete. Check the entries below.')}</div>}
      <select style={{ ...control, width: '100%', marginBlock: 3 }} value={filter} aria-label={summary}
        onChange={e => { setFilter(e.currentTarget.value); go(0); }}>
        <option value="all">{t('uiAll')} ({rows.length})</option>
        <option value="loaded">{owned('Loaded')} ({loaded.length})</option>
        <option value="failed">{owned('Failed')} ({failed.length})</option>
      </select>
      {visible.slice(current * pageSize, (current + 1) * pageSize).map(({ entry, number }) => {
        const expanded = detail === entry.key;
        const selected = active >= 0 && loaded[active].entry.key === entry.key;
        const status = owned(statuses[entry.status]);
        const relation = owned(relations[entry.relation]);
        const title = '#' + number + ' · ' + relation + ' · ' + status;
        const ready = entry.status === 'loaded';
        return <div key={entry.key}>
          <div style={{ display: 'flex', gap: 2, marginBottom: 2 }}>
            <button type="button" title={title} aria-label={title} aria-pressed={selected}
              disabled={busy || !ready || !isolate} style={{ ...control, flex: 1, textAlign: 'start', opacity: ready ? 1 : .7 }}
              onClick={() => { setPane(null); if (!selected) isolate?.(entry.key); }}>
              <span aria-hidden="true">{ready ? selected ? '◉' : '○' : entry.status === 'failed' ? '!' : '–'}</span> <bdi>#{number}</bdi>
              <span style={{display:'block'}}>{!ready ? status : entry.relation === 'nearby' ? t('uiNearby') : entry.relation === 'capture' ? owned('Selected') : relation}</span>
            </button>
            <button type="button" style={{...control,flex:'0 0 24px'}} aria-expanded={expanded} aria-label={t('uiToolsDetails') + ' · ' + title}
              onClick={() => setDetail(expanded ? undefined : entry.key)}>{expanded ? '−' : '+'}</button>
          </div>
          {expanded && <div style={{ padding: '2px 3px 6px', userSelect: 'text' }}>
            {relation} · {status}
            {entry.imageId && <div>{owned('Capture {value0}', { value0: entry.imageId })}</div>}
            {entry.reason && <div>{owned(entry.reason)}</div>}
          </div>}
        </div>;
      })}
      {!visible.length && <div>{owned('Empty')}</div>}
      {pages > 1 && <div style={bar}>
        <button type="button" style={control} aria-label={t('featurePreviousPage')} disabled={!current} onClick={() => go(current - 1)}>{previous}</button>
        <bdi>{current + 1}/{pages}</bdi>
        <button type="button" style={control} aria-label={t('featureNextPage')} disabled={current + 1 >= pages} onClick={() => go(current + 1)}>{next}</button>
      </div>}
    </React.Fragment>}
  </div>;
}

/** Present cloud diagnostics and forward Retry/Resume; no request, formatting policy or mode state is owned here. */
export const PointCloudStatus: React.FC<PointCloudStatusProps> = props => {
 const { t, locale } = useWidgetLocale();

  const { pointCloudSummary, pointCloudIncomplete, pointCloudPrevious, pointCloudLoading, pointCloudAutoPaused, onRetryPointCloud } = props;
  const {pointCloudScope, pointCloudSourceImageId, onExpandPointCloud, onCapturePointCloud, onFindNearbyPointCloud} = props;
  const currentScope = pointCloudPrevious ? undefined : pointCloudScope;
  const action = currentScope === 'capture' ? onExpandPointCloud : currentScope ? onCapturePointCloud : onFindNearbyPointCloud;
  const catalog = !pointCloudPrevious ? props.pointCloudCatalog : undefined;
  const entries = catalog?.entries ?? [];
  const loaded = entries.filter(e => e.status === 'loaded').length;
  const failed = entries.some(e => e.status === 'failed');
  const remaining = entries.some(e => e.status === 'available');
  const focus = props.pointCloudSceneFocus;
  const active = focus?.mode === 'cluster' ? entries.findIndex(e => e.key === focus.clusterKey) : -1;
  if (props.inspect && catalog) return <div style={getCloudStatusCardStyle(false)}>
    <ReconstructionManager key={JSON.stringify([catalog.imageId,focus?.clusterKey])} inspect={props.inspectSourceOrientation} catalog={catalog} busy={pointCloudLoading} focus={focus}
      total={props.pointCloudCorridorPointCount} preview={props.onPreviewSourceHeight}
      isolate={props.onFocusPointCloudCluster} clear={props.onClearPointCloudSceneFocus}/>
  </div>;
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
            {catalog && <div style={{overflowWrap:'anywhere',marginTop:4}}>
              <OwnedMessage source="{value0}/{value1} sources loaded" values={{value0:loaded,value1:entries.length}}/>
              {entries.some(e=>e.status==='deferred') && <div><OwnedMessage source="Loading limit reached"/></div>}
              {entries.some(e=>e.status==='empty') && <div><OwnedMessage source="Some sources have no points"/></div>}
              {active >= 0 && <div>
                <strong><OwnedMessage source="Source {value0} isolated" values={{value0:active+1}}/></strong>
                {focus?.preview && <div><OwnedMessage source="Approximate only. Do not measure in preview."/></div>}
                <button type="button" style={{...control,width:'100%'}} onClick={props.onClearPointCloudSceneFocus}><OwnedMessage source="All sources"/></button>
              </div>}
            </div>}
            {catalog && !catalog.searching && (remaining || failed) && props.onLoadRemainingPointCloud && (
              <button className="mly-text-action" type="button" disabled={pointCloudLoading}
                style={getCloudStatusRetryStyle(pointCloudLoading)} onClick={props.onLoadRemainingPointCloud}>
                <OwnedMessage source={remaining ? 'Load Remaining' : 'Retry failed sources'} />
              </button>
            )}
            {pointCloudIncomplete && (pointCloudAutoPaused || !catalog || (!remaining && !failed && !entries.some(e=>e.status==='deferred'))) && <button className="mly-text-action" type="button" title={t('uiRetryMissingDiscoveryDownloadsTheDataBudgetsStill')} disabled={pointCloudLoading} onClick={onRetryPointCloud} style={getCloudStatusRetryStyle(pointCloudLoading)}>{pointCloudLoading ? t('uiRetrying') : pointCloudAutoPaused ? t('uiResume') : t('uiRetry')}</button>}
          </div>
  );
};
