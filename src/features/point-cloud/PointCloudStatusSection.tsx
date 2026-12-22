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
  const [pane, setPane] = React.useState<'list' | 'info' | 'angles' | 'photo' | null>(null);
  const [report, setReport] = React.useState<import('./pointCloudGeometry').SourceOrientation>();
  const [pair,setPair] = React.useState<import('./pointCloudGeometry').PhotoComparison>();
  const [photoActive, setPhotoActive] = React.useState(false);
  const [photoFailed, setPhotoFailed] = React.useState(false);
  const restorePhoto = React.useRef<(() => void) | undefined>(undefined);
  React.useEffect(() => {
    setPair(undefined);
    setPhotoFailed(false);
    setPhotoActive(false);
    return () => { restorePhoto.current?.(); restorePhoto.current = undefined; };
  }, [pane, report, busy, focus?.clusterKey]);
  const stats = focus?.comparison;
  const fit = report?.diagnostics?.camera.centerFit;
  const number = (n: number) => n.toLocaleString(formatLocale, { maximumFractionDigits: 1 });
  const angles = (values: number[]) => values.map(v => number(v) + '°').join(' / ');
  const item = { ...control, display: 'block', width: '100%', marginTop: 3 };
  const toggle = (name: 'list' | 'info' | 'angles' | 'photo', text: string) =>
    <button type="button" style={item} aria-expanded={pane === name} onClick={() => {
      if ((name === 'angles' || name === 'photo') && pane !== name && focus?.clusterKey) setReport(inspect?.(focus.clusterKey));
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
      {!focus.showingOriginal && focus.lowHeight !== undefined && <div>{owned('Low height (5%): {value0} m', {value0: number(focus.lowHeight)})}</div>}
      </div>}
    </div>}
    {active >= 0 && <div style={bar}>
      <button style={control} type="button" aria-label={owned('Isolate in Scene') + ' · ' + t('featurePreviousPage')} disabled={busy || !isolate || active === 0} onClick={() => step(-1)}>{previous}</button>
      <bdi>#{loaded[active].number}</bdi>
      <button style={control} type="button" aria-label={owned('Isolate in Scene') + ' · ' + t('featureNextPage')} disabled={busy || !isolate || active === loaded.length - 1} onClick={() => step(1)}>{next}</button>
    </div>}
    {active >= 0 && focus && <div style={{marginBottom:4}}>
      {inspect && toggle('photo',owned('Photo alignment'))}
      {pane === 'photo' && <div role="status">
          {report?.photoPreview ? <div style={{marginBlock:5}}>
            <button type="button" style={item} disabled={busy} aria-pressed={photoActive} onClick={() => {
              if (photoActive) {
                restorePhoto.current?.();
                restorePhoto.current = undefined;
                setPair(undefined);
                setPhotoActive(false);
              } else {
                restorePhoto.current = report.photoPreview?.start(setPair);
                setPhotoActive(!!restorePhoto.current);
                setPhotoFailed(!restorePhoto.current);
              }
            }}>{owned(photoActive ? 'Restore photo overlay' : 'Preview photo offset')}</button>
            <small>{owned('Selected capture only')} · <bdi>{number(report.photoPreview.shift)} m</bdi></small>
            {photoActive && <small style={{display:'block'}}>{owned('Approximate only. Do not measure in preview.')}</small>}
            {photoFailed && <small role="status">{owned('The photo view is not ready. Try again in a moment.')}</small>}
          </div> : <small>{owned('Unavailable')}</small>}
        {photoActive && pair && <div style={{overflowWrap:'anywhere',marginBlock:5}}>
          <small>{owned('Original → preview')} · n = {pair.tested}</small>
          {([
            [owned('In frame'),pair.original.inFrame,pair.preview.inFrame,''],
            [owned('Upper half'),pair.original.upperPct,pair.preview.upperPct,'%'],
            [owned('Lower half'),pair.original.lowerPct,pair.preview.lowerPct,'%'],
            [owned('Camera clearance'),pair.original.eyeAboveFloorM,pair.preview.eyeAboveFloorM,' m']
          ] as const).map(([label,a,b,unit])=><div key={label}>{label}
            <div dir="ltr"><bdi>{a == null ? '—' : number(a)+unit} → {b == null ? '—' : number(b)+unit}</bdi></div>
          </div>)}
        </div>}
      </div>}
      <div style={{marginTop:6,fontWeight:600}}>{owned('Scene alignment')}</div>
      {focus.preview && preview && <React.Fragment>
        <button type="button" style={item} disabled={busy}
          onClick={() => preview(false,false,true)}>
          {owned(focus.showingOriginal ? 'Show preview' : 'Show original')}
        </button>
        {!focus.showingOriginal && stats && <div style={{marginBlock:4}}>
          {stats.choice && <div role="status">
            {stats.choice.applied === 'camera' ? owned('Estimated camera pivot') : owned('Camera pivot skipped. Using low height.')}
          </div>}
          {stats.large && <strong>{owned('Large shift')}</strong>}

        </div>}
        <small style={{display:'block'}}>{owned('Geographic accuracy unverified.')}</small>
      </React.Fragment>}
      {!focus.showingOriginal && focus.lowHeight !== undefined && Math.abs(focus.lowHeight) >= 1 && preview &&
        <button type="button" aria-pressed={!!focus.heightPreview} style={item} onClick={() => preview()}>
          {owned(focus.heightPreview ? 'Restore height' : 'Preview at ground')}
        </button>}
      {!focus.showingOriginal && focus.pitchPreview && <button type="button" style={item} aria-pressed={true}
        onClick={() => preview?.(false,true)}>{owned('Restore pitch')}</button>}
      {focus.preview && !focus.showingOriginal && <small>{owned('Approximate only. Do not measure in preview.')}</small>}
      {inspect && toggle('angles',owned('Check tilt'))}
      {pane === 'angles' && <div role="status" style={{marginBlock:4}}>
        {report?.source ? <React.Fragment>
          <div>{owned('Source')}: <bdi>{number(report.source[0])}°</bdi></div>
          {report.camera?.pitch === undefined && fit?.pitchDeg != null ? <React.Fragment>
            <div>{owned('Camera centers')}: <bdi>{number(fit.pitchDeg)}° ({fit.inliers})</bdi></div>
            {fit.differenceDeg != null && <div>Δ <bdi>{number(fit.differenceDeg)}°</bdi></div>}
            <div>{t('uiPoiConfidence')}: {owned(fit.confidence === 'strong' ? 'Strong' : 'Moderate')}</div>
            {report.eligiblePitch !== undefined && !focus?.showingOriginal && !focus?.pitchPreview &&
              <small style={{display:'block'}}>{owned('Approximate only. Do not measure in preview.')}</small>}
          </React.Fragment> :
          <div>{owned('Camera path')}: <bdi>{report.camera?.pitch === undefined ? owned('Unavailable') : number(report.camera.pitch) + '°'} ({report.camera?.matched ?? 0})</bdi></div>}
          {report.eligiblePitch !== undefined && !focus?.showingOriginal && !focus?.pitchPreview && preview &&
            <button type="button" style={item} onClick={() => preview(false,true)}>{owned('Preview pitch')} <bdi>{report.eligiblePitch < 0 ? '+' : ''}{number(-report.eligiblePitch)}°</bdi></button>}
          {report.eligiblePitch === undefined && <small>{owned('Pitch not verified')}</small>}
          <small style={{display:'block'}}>{owned('Estimated surface, not verified road grade.')}</small>
        </React.Fragment> : owned('No reliable plane')}
      </div>}
      {(((pane === 'angles' || pane === 'photo') && report) || (focus.preview && stats)) && <details style={{marginBlock:5,overflowWrap:'anywhere'}}>
        <summary style={{cursor:'pointer'}}>{t('imageInfoTechnical')}</summary>
        {focus.preview && stats && <React.Fragment>
          <b>{owned('Preview shift')} · n = {stats.samples}</b>
          <div>{owned('Horizontal')} P95 <bdi>{number(stats.horizontal95)} m</bdi></div>
          <div>{owned('Vertical')} P95 <bdi>{number(stats.vertical95)} m</bdi></div>
          <div>{owned('Above scene ground')} P05</div>
          <bdi dir="ltr">{number(stats.floorBefore)} → {number(stats.floorAfter)} m</bdi>
          {stats.pivots && <div>
            <b>{owned('Rotation pivots')}</b>
            {(['current','camera','minimum'] as const).map(key => {
              const row = stats.pivots?.[key];
              const label = key === 'current' ? owned('Low height pivot') : key === 'camera' ? owned('Estimated camera') : owned('Minimum RMS');
              return <details key={key} style={{marginBlock:4}}>
                <summary style={{cursor:'pointer'}}>{label} · {row ? <bdi>P95 {number(row.horizontal95)} m</bdi> : owned('Unavailable')}</summary>
                {row && <React.Fragment>
                  <div>{owned('Horizontal')} P50 / P95 / max</div>
                  <bdi dir="ltr">{[row.horizontalMedian,row.horizontal95,row.horizontalMax].map(number).join(' / ')} m</bdi>
                  <div>{owned('Mean forward / right')}</div>
                  <bdi dir="ltr">{number(row.forwardMean)} / {number(row.lateralMean)} m</bdi>
                  <div>{owned('Camera shift')}: {row.anchorHorizontal == null ? owned('Unavailable') : <bdi>{number(row.anchorHorizontal)} m</bdi>}</div>
                  <div>{owned('Above scene ground')} P05 <bdi>{number(row.floor05)} m</bdi></div>
                </React.Fragment>}
              </details>;
            })}
          </div>}
        </React.Fragment>}
        {(pane === 'angles' || pane === 'photo') && report && <React.Fragment>
          <div>{owned('Height range')}: {number(report.range)} m</div>
          <div>{owned('Forward / right')}</div>
          {report.source && <div>{owned('Source')} <bdi>{angles(report.matchedSource ?? report.source)}</bdi></div>}
          <div>{owned('With terrain')} <bdi>{report.scene ? angles(report.scene) : owned('Unavailable')}</bdi></div>
          <div>{owned('Terrain samples')}: {report.terrainCells ?? 0}/{report.support}</div>
          <div>{owned('Cells fitting plane')}: {report.support}/{report.cells}</div>
          <details>
            <summary style={{cursor:'pointer'}}>JSON</summary>
            <pre dir="ltr" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',userSelect:'text',fontSize:'11px'}}>
              {JSON.stringify({...report.diagnostics, photoComparison: photoActive ? pair : undefined, preview: focus.preview ? stats : undefined},null,1)}
            </pre>
          </details>
        </React.Fragment>}
      </details>}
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
        const available = entry.status === 'available';
        const ready = entry.status === 'loaded' || available;
        return <div key={entry.key}>
          <div style={{ display: 'flex', gap: 2, marginBottom: 2 }}>
            <button type="button" title={available ? owned('Load this source only') : title} aria-label={available ? title + ' · ' + owned('Load this source only') : title} aria-pressed={selected}
              disabled={busy || !ready || !isolate} style={{ ...control, flex: 1, textAlign: 'start', opacity: ready ? 1 : .7 }}
              onClick={() => { if (!available) setPane(null); if (!selected) isolate?.(entry.key); }}>
              <span aria-hidden="true">{available ? '↓' : ready ? selected ? '◉' : '○' : entry.status === 'failed' ? '!' : '–'}</span> <bdi>#{number}</bdi>
              <span style={{display:'block'}}>{available ? owned('Load only') : !ready ? status : entry.relation === 'nearby' ? t('uiNearby') : entry.relation === 'capture' ? owned('Selected') : relation}</span>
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
    {pointCloudLoading && <div role="status"><OwnedMessage source="Loading point cloud…" /></div>}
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
