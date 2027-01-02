/** @jsx jsx */
/** Point-cloud display controls only. InfoBox retains their independent visibility guards. */
import { OwnedMessage } from '../../i18n/WidgetLocale';
import { useWidgetLocale } from '../../i18n/WidgetLocale';
import { React, jsx } from 'jimu-core';
import type { InfoBoxProps } from '../../components/types';
import { getCloudAdaptiveButtonStyle, getCloudAdaptiveTrackStyle, getCloudAdaptiveThumbStyle, getCloudStatusCardStyle, cloudPreviousBadgeStyle, cloudStatusSummaryStyle, cloudStatusDetailsStyle, getCloudStatusRetryStyle } from '../../styles/pointCloudControls';

export const CloudInfoIcon = () => (
  <svg aria-hidden="true" focusable="false" width="15" height="15" viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="8.25" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="10" cy="6.25" r="1.15" fill="currentColor" />
    <path d="M10 9.5v4.3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export function CloudHelp({note}:{note:string}){
  const [pinned,pin]=React.useState(false);
  const [preview,show]=React.useState(false);
  const close=()=>{show(false);pin(false);};
  return <span className="mx-cloud-help" onMouseEnter={()=>show(true)} onMouseLeave={()=>show(false)}>
    <button type="button" aria-label={note} aria-expanded={pinned || preview}
      onFocus={()=>show(true)} onBlur={()=>show(false)}
      onClick={()=>{show(false);pin(!pinned);}}
      onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();close();}}}>
      <CloudInfoIcon/>
    </button>
    {(preview || pinned) && <span className={pinned?'mx-inline-note':undefined} role="tooltip">{note}</span>}
  </span>;
}

export type PointCloudAdaptiveControlProps = Pick<InfoBoxProps, 'cloudGpu' | 'pointCloudAdaptive' | 'onPointCloudAdaptiveChange'> & { count: number; paused: boolean };

/** Forward the existing adaptive toggle; display sampling and scene behavior remain parent-owned. */
export const PointCloudAdaptiveControl: React.FC<PointCloudAdaptiveControlProps> = props => {
 const { t, formatLocale } = useWidgetLocale();

  const { pointCloudAdaptive, onPointCloudAdaptiveChange } = props;
  const percent = props.paused || props.count < 5000 ? 100 : props.count <= 15000 ? 50 :
    props.count <= 40000 ? 25 : props.count <= 100000 ? 15 : 10;
  const pct=(value:number)=>(value/100).toLocaleString(formatLocale,{style:'percent',maximumFractionDigits:1});
  const motion=props.cloudGpu && props.count>15000
    ? pct(props.count>40000 ? 12.5 : 25)+'–'+pct(50) : pct(percent);
  return (<div className="mx-adaptive-control" style={{overflowWrap:'anywhere'}}>
<button className="mly-text-action"
            type="button" role="switch" aria-checked={!!pointCloudAdaptive}
            aria-label={t('uiAdaptiveSceneDisplay')}
            title={t('uiAdaptiveSceneDisplayFewerScenePointsWhileNavigating')}
            onClick={() => onPointCloudAdaptiveChange?.(!pointCloudAdaptive)}
            style={{...getCloudAdaptiveButtonStyle(pointCloudAdaptive),marginTop:0,width:"100%"}}>
            <span><span className="mx-case">{t('uiAdaptive').toLowerCase()}</span></span>
            <span aria-hidden="true" style={getCloudAdaptiveTrackStyle(pointCloudAdaptive)}><span style={getCloudAdaptiveThumbStyle(pointCloudAdaptive)} /></span>
          </button>
          {pointCloudAdaptive && <small role="status" style={{display:'block',marginBlock:4}}>
            {props.paused ? 'Ⅱ · ' + t('uiFull') : t('cloudMotion', {percent:motion})}
          </small>}
  </div>);
};

export type PointCloudStatusProps = Pick<InfoBoxProps, 'pointCloudIncomplete' | 'pointCloudPrevious' | 'pointCloudLoading' | 'pointCloudAutoPaused' | 'onRetryPointCloud' | 'pointCloudScope' | 'pointCloudSourceImageId' | 'onExpandPointCloud' | 'onCapturePointCloud' | 'onFindNearbyPointCloud' | 'pointCloudCatalog' | 'onLoadRemainingPointCloud' | 'onFocusPointCloudCluster' | 'pointCloudSceneFocus' | 'onClearPointCloudSceneFocus' | 'inspectSourceOrientation' | 'onPreviewSourceHeight' | 'pointCloudCorridorPointCount'> & { quick?: React.ReactNode; date?: number; maximum?: React.ReactNode; coverage?: boolean; openCoverage?: () => void; inspect?: boolean; pointCloudSummary: string };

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
  const [technical, setTechnical] = React.useState(false);
  const [photoFailed, setPhotoFailed] = React.useState(false);
  const restorePhoto = React.useRef<(() => void) | undefined>(undefined);
  React.useEffect(() => {
    setTechnical(false);
    setPair(report?.photoPreview?.comparison);
    setPhotoFailed(false);
    setPhotoActive(!!report?.photoPreview?.active);
    return () => { restorePhoto.current?.(); restorePhoto.current = undefined; };
  }, [pane, report, busy, focus?.clusterKey]);
  const stats = focus?.comparison;
  const fit = report?.diagnostics?.camera.centerFit;
  const number = (n: number) => n.toLocaleString(formatLocale, { maximumFractionDigits: 1 });
  const angles = (values: number[]) => values.map(v => number(v) + '°').join(' / ');
  const item = { ...control, display: 'block', width: '100%', marginTop: 3 };
  const toggle = (name: 'list' | 'info' | 'angles' | 'photo', text: string) =>
    <button className="mly-text-action" type="button" style={item} aria-expanded={pane === name} onClick={() => {
      if ((name === 'angles' || name === 'photo') && pane !== name && focus?.clusterKey) setReport(inspect?.(focus.clusterKey,name === 'photo'));
      setPane(pane === name ? null : name);
    }}>{pane === name ? '▾ ' : '▸ '}{text}</button>;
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
  return <div style={{ marginTop: 0, overflowWrap: 'anywhere' }}>
    <div style={{display:'flex', gap:2}}>
      <button className="mly-text-action" type="button" style={{ ...control, flex: 1 }} aria-pressed={!focus}
        disabled={busy || !clear} onClick={() => { setPane(null); clear?.(); }}>{!focus ? '◉ ' : ''}{owned('All sources')}</button>
      <button type="button" className="mly-cloud-guide" style={{...control,flex:'0 0 24px',minHeight:24}} aria-label={t('uiToolsDetails')} aria-expanded={pane === 'info'}
        onClick={() => setPane(pane === 'info' ? null : 'info')}><CloudInfoIcon /></button>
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
            <small>
              {photoActive && report.photoPreview.active && !restorePhoto.current &&
                <strong>✓ {t('uiPoiAutoShort')} · </strong>}
              {report.photoPreview.cameraPath && <span>{t('cloudPathEstimate')} · </span>}
              {owned(photoActive && report.photoPreview.active && !restorePhoto.current ? 'All sources' : 'Selected capture only')}
            </small>
            <button className="mly-text-action" type="button" style={item} disabled={busy} aria-pressed={photoActive} onClick={() => {
              if (photoActive) {
                if (restorePhoto.current) restorePhoto.current();
                else report.photoPreview?.restore?.();
                restorePhoto.current = undefined;
                setPair(undefined);
                setPhotoActive(false);
              } else {
                restorePhoto.current = report.photoPreview?.start(setPair);
                setPhotoActive(!!restorePhoto.current);
                setPhotoFailed(!restorePhoto.current);
              }
            }}>{owned(photoActive ? 'Restore photo overlay' : 'Preview photo offset')}</button>

            {photoActive && <small style={{display:'block'}}>{owned('Approximate only. Do not measure in preview.')}</small>}
            {photoFailed && <small role="status">{owned('The photo view is not ready. Try again in a moment.')}</small>}
          </div> : report?.photoCheck ? <small>{report.photoCheck.activeShift != null
            ? t('uiPoiAutoShort')+' · '+number(report.photoCheck.activeShift)+' m' : t('cloudNoShift')}</small>
            : !report?.photoVisibility && <small>{owned('Unavailable')}</small>}
          {report?.photoVisibility && <>
            {report.photoVisibility.difference != null && Math.abs(report.photoVisibility.difference) >= 3 &&
              <small>{t('cloudCheckHeight')} <bdi>{number(report.photoVisibility.difference)} m</bdi></small>}
            <button className="mly-text-action" type="button" style={item} disabled={busy || !!restorePhoto.current} onClick={() => {
              const hidden = report.photoVisibility?.toggle();
              if (hidden !== undefined && report.photoVisibility)
                setReport({...report, photoVisibility:{...report.photoVisibility, hidden}});
            }}>{t(report.photoVisibility.hidden ? 'cloudShowPhotoSource' : 'cloudHidePhotoSource')}</button>
          </>}
      </div>}
      <details key={focus.preview ? 'preview' : 'scene'} open={!!focus.preview || pane === 'angles'}
        style={{marginBlock:4}} onToggle={event => {
          if (!event.currentTarget.open && pane === 'angles') setPane(null);
        }}>
        <summary style={{cursor:'pointer',paddingBlock:5}}>{owned('Scene alignment')}</summary>
        {focus.preview && preview && <React.Fragment>
          <button className="mly-text-action" type="button" style={item} disabled={busy}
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
          <button className="mly-text-action" type="button" aria-pressed={!!focus.heightPreview} style={item} onClick={() => preview()}>
            {owned(focus.heightPreview ? 'Restore height' : 'Preview at ground')}
          </button>}
        {!focus.showingOriginal && focus.pitchPreview && <button className="mly-text-action" type="button" style={item} aria-pressed={true}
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
              <button className="mly-text-action" type="button" style={item} onClick={() => preview(false,true)}>{owned('Preview pitch')} <bdi>{report.eligiblePitch < 0 ? '+' : ''}{number(-report.eligiblePitch)}°</bdi></button>}
            {report.eligiblePitch === undefined && <small>{owned('Pitch not verified')}</small>}
            <small style={{display:'block'}}>{owned('Estimated surface, not verified road grade.')}</small>
          </React.Fragment> : owned('No reliable plane')}
        </div>}
      </details>
      {(((pane === 'angles' || pane === 'photo') && report) || (focus.preview && stats)) && <details key={pane} open={technical} onToggle={event => setTechnical(event.currentTarget.open)}
        style={{marginBlock:5,maxHeight:'min(36vh, 260px)',overflowY:'auto',overflowWrap:'anywhere'}}>
        <summary style={{cursor:'pointer',paddingBlock:5}}>{t('imageInfoTechnical')}</summary>
        {technical && <React.Fragment>
          {pane === 'photo' && report?.photoCheck && <div>
            <strong>{owned('Selected capture')} · n = {report.photoCheck.samples}</strong>
            {report.photoCheck.match && <div>{owned(report.photoCheck.match==='id'?'Camera matched by image ID':'Camera matched by position')}</div>}
            {report.photoCheck.horizontal != null && <div>{owned('Horizontal correction')} <bdi>{number(report.photoCheck.horizontal)} m</bdi></div>}
            <div>{owned('Camera above estimated floor')} <bdi>{report.photoCheck.clearance == null ? '—' : number(report.photoCheck.clearance)+' m'}</bdi></div>
            <div>{owned('Cells fitting plane')} <bdi>{report.support}/{report.cells}</bdi></div>
            {report.photoCheck.peerSupport && <div>{owned('Same connected component')} · <bdi>{report.photoCheck.peerSupport.join('/')}</bdi></div>}
            <div>{t('cloudPitchGap')} <bdi>{report.photoCheck.pitch == null ? '—' : number(report.photoCheck.pitch)+'°'}</bdi></div>
            {!report.photoCheck.strong && <small>{owned('Pitch not verified')}</small>}
          </div>}
          {pane === 'photo' && report?.photoPreview && <div>
            {owned('Photo alignment')} · <bdi>{number(report.photoPreview.shift)} m</bdi>
          </div>}
          {pane === 'photo' && photoActive && pair && <div style={{overflowWrap:'anywhere',marginBlock:5}}>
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
            <button className="mly-text-action" type="button" title={available ? owned('Load this source only') : title} aria-label={available ? title + ' · ' + owned('Load this source only') : title} aria-pressed={selected}
              disabled={busy || !ready || !isolate} style={{ ...control, flex: 1, textAlign: 'start', opacity: ready ? 1 : .7 }}
              onClick={() => { if (!available) setPane(null); if (!selected) isolate?.(entry.key); }}>
              <span aria-hidden="true">{available ? '↓' : ready ? selected ? '◉' : '○' : entry.status === 'failed' ? '!' : '–'}</span> <bdi>#{number}</bdi>
              <span style={{display:'block'}}>{available ? owned('Load only') : !ready ? status : entry.relation === 'nearby' ? t('uiNearby') : entry.relation === 'capture' ? owned('Selected') : relation}</span>
            </button>
            <button type="button" className="mly-cloud-guide" style={{...control,flex:'0 0 24px',minHeight:24}} aria-expanded={expanded} aria-label={t('uiToolsDetails') + ' · ' + title}
              onClick={() => setDetail(expanded ? undefined : entry.key)}>{expanded ? '▾' : '▸'}</button>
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
 const { t, owned, formatLocale } = useWidgetLocale();


  const { pointCloudSummary, pointCloudIncomplete, pointCloudPrevious, pointCloudLoading, pointCloudAutoPaused, onRetryPointCloud } = props;
  const {pointCloudScope, pointCloudSourceImageId, onExpandPointCloud, onCapturePointCloud, onFindNearbyPointCloud} = props;
  const currentScope = pointCloudPrevious ? undefined : pointCloudScope;

  const catalog = !pointCloudPrevious ? props.pointCloudCatalog : undefined;
  const entries = catalog?.entries ?? [];
  const loaded = entries.filter(e => e.status === 'loaded').length;
  const failed = entries.some(e => e.status === 'failed');
  const remaining = entries.some(e => e.status === 'available');
  const focus = props.pointCloudSceneFocus;
  const active = focus?.mode === 'cluster' ? entries.findIndex(e => e.key === focus.clusterKey) : -1;
  if (props.inspect && catalog) return <div className="mly-source-compact" style={{...getCloudStatusCardStyle(false),width:"100%",marginTop:0,padding:4}}>
    {pointCloudLoading && <div role="status"><OwnedMessage source="Loading point cloud…" /></div>}
    <ReconstructionManager key={JSON.stringify([catalog.imageId,focus?.clusterKey])} inspect={props.inspectSourceOrientation} catalog={catalog} busy={pointCloudLoading} focus={focus}
      total={props.pointCloudCorridorPointCount} preview={props.onPreviewSourceHeight}
      isolate={props.onFocusPointCloudCluster} clear={props.onClearPointCloudSceneFocus}/>
  </div>;
  const choices = [
    {id:'capture', label:t('cloudCurrent'), help:t('cloudInitialHelp'), run:onCapturePointCloud},
    {id:'street', label:t('cloudStreet'), help:t('cloudStreetHelp'), run:onExpandPointCloud},
    {id:'area', label:t('cloudArea'), help:t('cloudAreaHelp'), run:props.onLoadRemainingPointCloud}
  ];
  const card = {...getCloudStatusCardStyle(pointCloudIncomplete),width:'100%',overflowWrap:'anywhere' as const};
  const current = choices.find(c=>c.id===currentScope);
  if (props.coverage && currentScope) return <div style={card} className="mx-coverage-tiers">
    {catalog && <strong>{loaded} {owned('loaded')} · {entries.length} {owned('discovered')}</strong>}
    {choices.map(c=><div className="mx-help-row" key={c.id}><button className="mly-text-action mx-tier" type="button" style={{...control,width:'100%',marginBlock:0}}
      aria-pressed={c===current} disabled={pointCloudLoading || !c.run || (c===current && !(c.id==='area' && (failed || remaining || catalog?.partial || pointCloudIncomplete || entries.some(e=>e.status==='deferred'))))}
      onClick={c.run}><span>{c.label}</span>
      <small>{owned(c.id==='capture'?'1 source · Fast':c.id==='street'?'Along road':'Neighborhood')}</small></button><CloudHelp note={c.help}/></div>)}
    {props.maximum}
            {catalog && <div style={{overflowWrap:'anywhere',marginTop:4}}>
              {entries.some(e=>e.status==='deferred') && <div><OwnedMessage source="Loading limit reached"/></div>}
              {entries.some(e=>e.status==='empty') && <div><OwnedMessage source="Some sources have no points"/></div>}
              {active >= 0 && <div>
                <strong><OwnedMessage source="Source {value0} isolated" values={{value0:active+1}}/></strong>
                {focus?.preview && <div><OwnedMessage source="Approximate only. Do not measure in preview."/></div>}
                <button className="mly-text-action" type="button" style={{...control,width:'100%'}} onClick={props.onClearPointCloudSceneFocus}><OwnedMessage source="All sources"/></button>
              </div>}
            </div>}
    <details><summary style={cloudStatusSummaryStyle}>{t('imageInfoTechnical')}</summary>
      <div style={cloudStatusDetailsStyle}><OwnedMessage source={String(pointCloudSummary ?? '')}/></div>
    </details>
  </div>;
  return (
    <div style={card}>
      {pointCloudPrevious && <div style={cloudPreviousBadgeStyle}>{t('uiPreviousImageCloud')}</div>}
      {currentScope ? <>
        <div className="mly-cloud-brief">
          {props.date != null && Number.isFinite(new Date(props.date).getTime()) &&
            <bdi className="mx-photo-date">{new Date(props.date).toLocaleDateString(formatLocale,{month:'short',year:'numeric',timeZone:'UTC'})}</bdi>}
          <strong title={pointCloudSourceImageId}>{current?.label ?? owned('Nearby capture')}</strong>
          <div role="status">{pointCloudLoading ? owned('Loading point cloud…') :
            t('cloudVisibleCount',{count:(props.pointCloudCorridorPointCount ?? 0).toLocaleString(formatLocale)})}</div>
          <div className="mly-cloud-brief-actions">
            <button className="mly-text-action" type="button" data-task-page="cloud-coverage" onClick={props.openCoverage}>{owned('Data Coverage')} <span aria-hidden="true">›</span></button>
            <CloudHelp note={current?.help ?? t('cloudInitialHelp')}/>
          </div>
          {props.quick}
        </div>
        {pointCloudIncomplete && <small>{t('uiPartial')}</small>}
      </> : <>
        <OwnedMessage source={String(pointCloudSummary ?? '')}/>
        {pointCloudIncomplete && onFindNearbyPointCloud && <button className="mly-text-action" type="button" disabled={pointCloudLoading} style={control} onClick={onFindNearbyPointCloud}>{owned('Find Nearby 3D')}</button>}
      </>}
            {pointCloudIncomplete && (pointCloudAutoPaused || !catalog || (!remaining && !failed && !entries.some(e=>e.status==='deferred'))) && <button className="mly-text-action" type="button" title={t('uiRetryMissingDiscoveryDownloadsTheDataBudgetsStill')} disabled={pointCloudLoading} onClick={onRetryPointCloud} style={getCloudStatusRetryStyle(pointCloudLoading)}>{pointCloudLoading ? t('uiRetrying') : pointCloudAutoPaused ? t('uiResume') : t('uiRetry')}</button>}
          </div>
  );
};
