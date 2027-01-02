/** @jsx jsx */
/** @jsxFrag React.Fragment */
import { lassoModes } from '../features/point-cloud/lassoProjection';
import { hasImageToolsContent } from './info-box/infoBoxVisibility';
import { imageInformationCss } from '../styles/infoBox';
import { ImageInformationSection, imageInformationPageLabels, type ImageInformationPage } from '../features/image-information/ImageInformationSection';
import { ENABLE_ENHANCED_POINT_CLOUD, CLOUD_DEFAULT, cloudRoles, cloudDistances, type CloudColor } from '../features/point-cloud/pointCloudMapPolicy';
import { WidgetLocaleContext } from '../i18n/WidgetLocale';
import { React, jsx } from 'jimu-core';
import { cloudMeasurePanelStyle, cloudToolToggleStyle, cloudMeasureHeadingStyle,
  cloudMeasureTrackStyle, cloudMeasureThumbStyle } from '../styles/pointCloudTools';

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
import { getCloudAdaptiveButtonStyle, getCloudAdaptiveTrackStyle, getCloudAdaptiveThumbStyle } from '../styles/pointCloudControls';
import { CloudHelp, PointCloudAdaptiveControl, PointCloudStatus } from '../features/point-cloud/PointCloudStatusSection';
import { PointCloudMeasureTools, PointCloudLassoTools, PointCloudSightTools, PointCloudViewshedTools } from '../features/point-cloud/PointCloudToolSections';
import { RouteControls, RoutePointControls } from '../features/routing/RouteControls';
import { SolarToolsSection } from '../features/solar/SolarToolsSection';

import { inspectorWorkspaceCss, infoPanelShellStyle, infoControlsViewportStyle, infoStatusCardStyle, infoPanelResponsiveCss, infoDetailsCss, infoTaskNavigationCss } from '../styles/infoBox';


/** Extra-time presets are owned by features/routing/RouteControls.tsx. */

type SliceControl=NonNullable<InfoBoxProps['tomography']>;
function SliceSummary({control,display,image,rows}:{control:SliceControl;display:typeof CLOUD_DEFAULT;image:unknown;rows:unknown}){
  const {owned,formatLocale}=React.useContext(WidgetLocaleContext);
  const [items,setItems]=React.useState<string[]>([]);
  React.useEffect(()=>control.watchSummary(stats=>{
    if(!stats){setItems(old=>old.length?[]:old);return;}
    const {count,max,trees,buildings,classified}=stats;
    const parts=[owned('In slice')+' '+count.toLocaleString(formatLocale)+' '+owned('pts')];
    if(count && classified){
      if(Number.isFinite(max))parts.push(owned('Max HAG')+' '+max.toFixed(1)+' m');
      parts.push(owned('Trees')+' '+Math.round(trees*100/count)+'%',owned('Buildings')+' '+Math.round(buildings*100/count)+'%');
    }
    setItems(parts);
  }),[control,display,image,rows,owned,formatLocale]);
  return <output className="mx-slice-stats" aria-label={owned('In slice')}>
    {items.length ? items.map((part,index)=><span key={index}>{part}</span>) :
      <span>{owned(control.running?'Summary on pause':'Updating…')}</span>}
  </output>;
}

function useSliceActive(control?:SliceControl){
  const [active,setActive]=React.useState(!!control?.active);
  React.useEffect(()=>{
    let previous=!!control?.active;
    setActive(previous);
    return control?.subscribe(()=>{
      if(previous!==control.active){previous=control.active;setActive(previous);}
    });
  },[control]);
  return active;
}

function ActiveToolBadge({control,enabled}:{control?:SliceControl;enabled:boolean}){
  const {owned}=React.useContext(WidgetLocaleContext);
  const slicing=useSliceActive(control);
  return enabled || slicing ? <small className="mx-tool-active">{owned('Active')}</small> : null;
}

function SpatialSlicing({control,height,children}:{control?:SliceControl;height:boolean;children?:React.ReactNode}){
  const {owned}=React.useContext(WidgetLocaleContext);
  const active=useSliceActive(control);
  const [open,setOpen]=React.useState(false);
  return <div className="mly-cloud-tool-card">
    <button type="button" className="mly-text-action mx-slice-toggle" data-cloud-tool-toggle=""
      aria-expanded={open} onClick={()=>setOpen(!open)}>
      <span className="mly-tool-heading">
        <span className="mly-tool-text">{owned('Spatial slicing')}<small>{owned('Tomography & height cut')}</small></span>
      </span>
      {(active || height) && <small className="mx-tool-active">{owned('Active')}</small>}
      <span aria-hidden="true">{open?'▾':'▸'}</span>
    </button>
    {open && <div className="mly-cloud-display mx-cloud-slicing">{children}</div>}
  </div>;
}

function SliceStatus({control,height,clear}:{control?:SliceControl;height:boolean;clear:()=>void}){
  const {owned}=React.useContext(WidgetLocaleContext);
  const active=useSliceActive(control);
  if(!active && !height)return null;
  const title=owned(active && height?'Tomography + height active':active?'Tomography active':'Height slice active');
  return <button type="button" className="mly-text-action mx-slice-clear" aria-label={title+' · '+owned('Clear slices')}
    onClick={()=>{if(control?.active)control.toggle();if(height)clear();}}>{title} <span aria-hidden="true">×</span></button>;
}

function TomographyControls({control,blocked,children}:{children?:React.ReactNode;control:NonNullable<InfoBoxProps['tomography']>;blocked:string}){
  const {owned}=React.useContext(WidgetLocaleContext);
  const slider=React.useRef<HTMLInputElement>(null),value=React.useRef<HTMLSpanElement>(null);
  const [,refresh]=React.useReducer((n:number)=>n+1,0);
  React.useEffect(()=>{
    let active=control.active,running=control.running,ghost=control.ghost,width=control.thickness;
    return control.subscribe(()=>{
      if(slider.current)slider.current.value=String(control.offset);
      if(value.current)value.current.textContent=control.offset.toFixed(1)+' m';
      if(active===control.active && running===control.running && ghost===control.ghost && width===control.thickness)return;
      active=control.active;running=control.running;ghost=control.ghost;width=control.thickness;
      refresh();
    });
  },[control]);
  const title=owned('Tomography slice');
  return <div role="group" aria-label={title} style={{display:'grid',gap:6,minWidth:0}}>
    <button type="button" className="mly-text-action" disabled={!!blocked && !control.active}
      aria-pressed={control.active} onClick={()=>control.toggle()}>{title}</button>
    {blocked && <small>{owned(blocked)}</small>}
    {control.active && <>
      {children}
      <label style={{display:'grid',gap:3}}>
        <span style={{display:'flex',justifyContent:'space-between'}}>{owned('Position')}
          <span ref={value} dir="ltr" style={{fontVariantNumeric:'tabular-nums'}}>{control.offset.toFixed(1)} m</span>
        </span>
        <input ref={slider} aria-label={owned('Position (m)')} type="range" dir="ltr" min={-80} max={80} step={.1}
          defaultValue={control.offset} style={{width:'100%',margin:0}}
          onInput={e=>control.scrub(e.currentTarget.valueAsNumber)}/>
      </label>
      <div dir="ltr" style={{display:'flex',justifyContent:'space-between',fontSize:11}}>
        <span>−80 m</span><button type="button" className="mly-text-action" onClick={()=>control.scrub(0)}>{owned('Center')}</button><span>+80 m</span>
      </div>
      <small>{owned('Thickness')}</small>
      <div role="group" aria-label={owned('Thickness')} style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:4}}>
        {[3,5,8].map(m=><button type="button" className="mly-text-action" key={m}
          aria-pressed={control.thickness===m} onClick={()=>control.setThickness(m)}>{m} m</button>)}
      </div>
      <button type="button" className="mly-text-action" onClick={()=>control.sweep()}>
        <span aria-hidden="true">{control.running?'Ⅱ':'▶'}</span> {owned(control.running?'Pause sweep':'Auto-Sweep')}
      </button>
      <button type="button" className="mly-text-action" aria-pressed={control.ghost}
        onClick={()=>control.toggleGhost()}>{owned('Ghost context')}</button>
    </>}
  </div>;
}

function MotionCheck({sample,rendererHealth:health,cloudAuto,cloudGpu:gpu,changeCloudGpu}: Pick<InfoBoxProps,'rendererHealth'|'cloudAuto'|'cloudGpu'|'changeCloudGpu'> & {sample:NonNullable<InfoBoxProps['sampleCloudMotion']>}) {
  const {t,owned,presentation} = React.useContext(WidgetLocaleContext);
  const [hidden,setHidden] = React.useState(false);
  const [report,setReport] = React.useState<string | null>('');
  const cancel = React.useRef<(() => void) | undefined>(undefined);
  React.useEffect(()=>()=>cancel.current?.(),[]);
  const stop=()=>{cancel.current?.();cancel.current=undefined;setReport('');};
  const metrics = report?.startsWith('{') ? JSON.parse(report) as {medianMs:number; p95Ms:number} : undefined;
  return <details onToggle={e=>{if(!e.currentTarget.open)stop();}}>
    <summary style={{cursor:'pointer'}}>{t('cloudBench')}</summary>
    <select aria-label={t('cloudBench')} style={{width:'100%'}} disabled={report===null}
      value={cloudAuto?'auto':gpu?'gpu':'layer'} onChange={e=>{
        changeCloudGpu?.(e.target.value as 'auto'|'layer'|'gpu');setReport('');
      }}>
      <option value="auto">{t('uiPoiAutoShort')} · {gpu?'GPU':'FeatureLayer'}</option>
      <option value="layer">FeatureLayer</option><option value="gpu">GPU · β</option>
    </select>
    {health && <div style={{fontSize:'0.9em',overflowWrap:'anywhere',lineHeight:1.35,marginBlock:4}}>
      <div role="status">
        <strong>{owned(health.status)}</strong>
        <div>{presentation.number(health.points)} {owned('points')}</div>
        {health.resident && <div>{owned('GPU buffers resident')}</div>}
        {health.reason && <div>{owned(health.reason)}</div>}
        {health.blocker && <div>{owned(health.blocker)}</div>}
      </div>
      {health.retry && <button type="button" className="mly-text-action" disabled={report===null}
        style={{width:'100%',height:'auto',whiteSpace:'normal'}} onClick={()=>{setReport('');health.retry?.();}}>
        {owned('Retry GPU')}
      </button>}
    </div>}
    <label style={{display:'block',fontSize:'0.8em'}}>
      <input className="mx-guides" type="checkbox" checked={hidden} disabled={report===null}
        onChange={e=>{setHidden(e.target.checked);setReport('');}}/> {t('cloudGpuTrial')}
    </label>
    <small>{t('cloudBenchHelp')}</small>
    <button className="mly-text-action" type="button" style={{width:'100%'}} onClick={()=>{
      if(report===null)return stop();
      setReport(null);
      cancel.current=sample(setReport,hidden);
    }}>{report===null?t('cloudStopBench'):t('cloudStartBench')}</button>
    {metrics && <div role="status" dir="ltr" style={{fontVariantNumeric:'tabular-nums'}}>
      <div>P50 · {metrics.medianMs} ms</div><div>P95 · {metrics.p95Ms} ms</div>
    </div>}
    {report && (metrics ? <textarea readOnly aria-label={t('cloudBench')} rows={6}
      value={report} onFocus={e=>e.currentTarget.select()}
      style={{width:'100%',boxSizing:'border-box',fontSize:11,color:'inherit',background:'var(--mly-theme-panel)'}}/> :
      <small role="status">{report}</small>)}
  </details>;
}

function CloudHeightFilter({range,change,ground}: {
  range: typeof CLOUD_DEFAULT.heightRange;
  change: NonNullable<InfoBoxProps['changeCloudDisplay']>;
  ground?: boolean;
}) {
  const {t,owned} = React.useContext(WidgetLocaleContext);
  const [values,setValues] = React.useState(() => [String(range?.[0] ?? ''),String(range?.[1] ?? '')]);
  const numeric = values.map(v=>v.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632))
    .replace(/[٫,]/g,'.').replace('−','-'));
  const [min,max] = numeric.map(v=>v ? Number(v) : null);
  const invalid = numeric.some(v=>v.trim() && !/^[+-]?(?:\d+(?:[.,]\d{0,2})?|[.,]\d{1,2})$/.test(v.trim())) ||
    [min,max].some(v=>v != null && !Number.isFinite(v)) ||
    (min != null && max != null && min > max);
  const apply = () => {
    if (!invalid) change({heightRange:min == null && max == null ? undefined : [min,max]});
  };
  return <div className="mly-cloud-display"><details>
    <summary style={{cursor:'pointer',paddingBlock:5}}>{owned('Height from cloud floor (m)')}
      {range && <span dir="ltr" style={{display:'inline-block',marginInlineStart:4,padding:'1px 5px',borderRadius:6,
        background:'var(--mly-action-active)',color:'var(--mly-theme-text)',border:'1px solid var(--mly-theme-accent)',
        fontSize:10,fontWeight:600}}>{range[0] ?? '…'} – {range[1] ?? '…'} m</span>}
    </summary>
    <small>{owned('Relative to the estimated cloud floor. Both height filters apply when enabled.')}</small>
    {ground && <div><small>{t('appGroundMode')} &lt; 1.5 m</small></div>}
    {values.map((v,index)=><label key={index} style={{display:'block'}}>
      {index ? t('cloudUpper') : t('cloudLower')}
      <input type="text" inputMode="text" value={v} placeholder="—" maxLength={12}
        style={{width:'100%',boxSizing:'border-box',background:'var(--mly-theme-control)',color:'inherit',border:'1px solid var(--mly-theme-border)',borderRadius:4,padding:4}}
        onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();apply();}}}
        onChange={e=>setValues(index ? [values[0],e.currentTarget.value] : [e.currentTarget.value,values[1]])}/>
    </label>)}
    {invalid && <small role="alert">{t('cloudHeightError')}</small>}
    <button className="mly-text-action" type="button" style={{width:'100%',marginBlock:4}} disabled={!!invalid || (min==null && max==null)} onClick={apply}>{t('cloudApplyRange')}</button>
    <button className="mly-text-action" type="button" style={{width:'100%'}} onClick={()=>{setValues(['','']);change({heightRange:undefined});}}>{t('uiClear')}</button>
  </details></div>;
}

function SceneDraw({start,mode,visibleOnly}: {visibleOnly:boolean;start:NonNullable<InfoBoxProps['onSceneLasso']>;
    mode:NonNullable<InfoBoxProps['lassoOperation']>}) {
  const {owned}=React.useContext(WidgetLocaleContext);
  const [armed,setArmed]=React.useState(false);
  React.useEffect(()=>{
    if (armed) return start(mode,()=>setArmed(false),visibleOnly);
  },[armed,start,mode,visibleOnly]);
  return <React.Fragment>
    <button className="mly-text-action" type="button" aria-pressed={armed} onClick={()=>setArmed(!armed)}
      style={{borderInlineStart:'3px solid '+lassoModes[mode].color}}>
      {owned(armed?'Cancel':'Draw in 3D')}
    </button>
  </React.Fragment>;
}

function CloudRange({label,min,max,value,step,display,change,disabled=false}:{
  label:string;min:number;max:number;value:number;step:number;display:string;change:(n:number)=>void;disabled?:boolean;
}) {
  const slide=(event:React.PointerEvent<HTMLInputElement>)=>{
    const input=event.currentTarget, rect=input.getBoundingClientRect();
    if (!input.hasPointerCapture(event.pointerId) || rect.width<=16) return;
    const x=(event.clientX-rect.left-8)/(rect.width-16);
    const ratio=getComputedStyle(input).direction==='rtl' ? 1-x : x;
    const n=Number((min+Math.round((max-min)*Math.max(0,Math.min(1,ratio))/step)*step).toFixed(1));
    if (n!==value) change(Math.max(min,Math.min(max,n)));
  };
  return <label className="mly-cloud-range">
    <span>{label}</span><bdi>{display}</bdi>
    <input type="range" min={min} max={max} step={step} value={value} disabled={disabled}
      aria-label={label} aria-valuetext={display}
      onPointerDown={e=>{
        if (e.button!==0 || !e.isPrimary) return;
        e.preventDefault();e.stopPropagation();
        e.currentTarget.focus({preventScroll:true});
        e.currentTarget.setPointerCapture(e.pointerId);
        slide(e);
      }} onPointerMove={slide}
      onChange={e=>change(e.currentTarget.valueAsNumber)}/>
  </label>;
}

function CloudBrush({start,scene,restore=false,operation,changeOperation}:{start:NonNullable<InfoBoxProps['onRestoreArea']>;
    scene:boolean;restore?:boolean;operation?:NonNullable<InfoBoxProps['lassoOperation']>;changeOperation?:InfoBoxProps['onLassoOperation']}) {
  const {owned}=React.useContext(WidgetLocaleContext);
  const [stroke,setStroke]=React.useState(0);
  const armed=stroke>0;
  const [mode,setMode]=React.useState(restore?'area':'select');
  const [radius,setRadius]=React.useState(16);
  const action=restore?'restore':mode==='hide'?'hide':'select';
  const size=mode==='area'?0:radius;
  React.useEffect(()=>{
    if (!stroke) return;
    // Rebind after React commits the new selection and hidden-row mask.
    const release=start(scene,repeat=>setStroke(repeat ? stroke+1 : 0),size,action,!!size);
    const stop=()=>setStroke(0);
    const key=(event:KeyboardEvent)=>{if (event.key==='Escape') stop();};
    window.addEventListener('keydown',key,true);
    window.addEventListener('blur',stop);
    return ()=>{
      window.removeEventListener('keydown',key,true);
      window.removeEventListener('blur',stop);
      if (release) release();
    };
  },[stroke,start,scene,size,action]);
  return <React.Fragment>
    <select aria-label={owned('Action')} disabled={armed}
      value={mode==='select' && changeOperation ? operation : mode}
      onChange={e=>{
        const value=e.currentTarget.value;
        if (changeOperation && Object.prototype.hasOwnProperty.call(lassoModes,value)) {
          changeOperation(value as keyof typeof lassoModes);
          setMode('select');
        } else setMode(value);
      }}>
      {restore ? <option value="area">{owned('Restore area')}</option> : changeOperation ?
        <optgroup label={owned('Select')}>
          {(['replace','add','subtract','intersect'] as const).map(key=>
            <option key={key} value={key}>{lassoModes[key].symbol} {owned(lassoModes[key].label)}</option>)}
        </optgroup> : <option value="select">{owned('Select')} · {owned('Replace')}</option>}
      {restore ? <option value="restore">{owned('Restore brush')}</option> : <option value="hide">{owned('Hide')}</option>}
    </select>
    {!!size && <CloudRange label={owned('Radius')} min={4} max={64} step={1} value={radius}
      display={radius+' px'} change={setRadius} disabled={armed}/>}
    <button className="mly-text-action" type="button" aria-pressed={armed} onClick={()=>setStroke(armed?0:1)}
      style={{borderInlineStart:'3px solid '+(restore?'#ff86be':action==='hide'?'#ff806c':'#ffe344')}}>
      {owned(armed?'Cancel':size?'Brush':'Restore area')} · {owned(scene?'Scene':'Photo')}
    </button>

  </React.Fragment>;
}

type NoiseScan=NonNullable<InfoBoxProps['onScanNoise']>;
type GroupMeasure=NonNullable<NonNullable<Awaited<ReturnType<NoiseScan>>>['stats']>;

function GroupStats({measure,chosen}:{measure:GroupMeasure;chosen?:readonly number[]}) {
  const {owned,formatLocale}=React.useContext(WidgetLocaleContext);
  const [open,setOpen]=React.useState(false);
  const [oriented,setOriented]=React.useState(false);
  const [report,setReport]=React.useState<{oriented:boolean;measure:GroupMeasure;chosen?:readonly number[];values:Awaited<ReturnType<GroupMeasure>>}>();
  const current=report?.measure===measure && report.chosen===chosen && report.oriented===oriented ? report : undefined;
  React.useEffect(()=>{
    if (!open || current) return;
    let stopped=false;
    const timer=setTimeout(async ()=>{
      const values=await measure(chosen,()=>stopped,oriented).catch(()=>undefined);
      if (!stopped) setReport({measure,chosen,values,oriented});
    },100);
    return ()=>{stopped=true;clearTimeout(timer);};
  },[open,current,measure,chosen,oriented]);
  const v=current?.values;
  const row=(label:string,value?:number,unit=' m')=>(
    <div className="mly-stat-row" style={{paddingBlock:1}}>
      <span>{owned(label)}</span>
      <bdi style={{marginInlineStart:'auto'}}>{value===undefined?'—':value.toLocaleString(formatLocale,{maximumFractionDigits:2})+unit}</bdi>
    </div>
  );
  return <details className="mly-cloud-stats" onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary>{owned('Group stats')}</summary>
    {open && <div aria-live="polite" aria-busy={!current}>
      <label style={{display:'flex',alignItems:'center',gap:4,margin:0}}>
        <input type="checkbox" checked={oriented} style={{margin:0}} onChange={e=>setOriented(e.currentTarget.checked)}/>
        {owned('Oriented')}
      </label>
      {v ? <React.Fragment>
        {row('Mean height',v.mean)}
        {v.box ? <React.Fragment>
          {row('Length',v.box.length)}
          {row('Width',v.box.width)}
          {row('Bearing',v.box.bearing,'°')}
        </React.Fragment> : <React.Fragment>
          {row('East–west',v.width)}
          {row('North–south',v.depth)}
        </React.Fragment>}
        {row('Elevation range',v.range)}
      </React.Fragment> : current ? owned('Unavailable') : '…'}
    </div>}
  </details>;
}

function NoiseReview({scan,selection,review,pick,sceneOnly}:{pick:InfoBoxProps['onPickLassoSeed'];sceneOnly:boolean;scan:NonNullable<InfoBoxProps['onScanNoise']>;
    selection:InfoBoxProps['lassoHeights'];review:()=>void}) {
  const {owned,presentation}=React.useContext(WidgetLocaleContext);
  const [mode,setMode]=React.useState('isolated');
  const connected=mode!=='isolated',seeded=mode==='seed';
  const [armed,setArmed]=React.useState<boolean|undefined>();
  const [radius,setRadius]=React.useState(0.5);
  const [minimum,setMinimum]=React.useState(1);
  const [busy,setBusy]=React.useState(false);
  const [error,setError]=React.useState(false);
  const [result,setResult]=React.useState<Awaited<ReturnType<typeof scan>>>();
  const [index,setIndex]=React.useState(0);
  const [pinned,setPinned]=React.useState<number[]>([]);
  const [isolate,setIsolate]=React.useState(false);
  const sizes=result?.sizes;
  const chosen=React.useMemo(()=>sizes ? (pinned.includes(index) ? pinned : [...pinned,index]) : undefined,
    [sizes,pinned,index]);
  const kept=sizes && chosen ? chosen.reduce((sum,i)=>sum+sizes[i],0) : result?.count;
  const revision=React.useRef(0);
  React.useEffect(()=>{
    setResult(undefined);setError(false);setBusy(false);setArmed(undefined);
    return ()=>{revision.current++;};
  },[selection,scan,radius,minimum,mode,sceneOnly]);
  const run=async(seed?:number)=>{
    const token=++revision.current;
    if (busy) {setBusy(false);return;}
    setIndex(0);setPinned([]);setError(false);setResult(undefined);setBusy(true);
    try {
      const value=await scan(radius,minimum,()=>token!==revision.current,connected,seed);
      if (token===revision.current) {setResult(value);setError(!value);}
    } catch {
      if (token===revision.current) setError(true);
    } finally {if (token===revision.current) setBusy(false);}
  };
  React.useEffect(()=>{
    if (armed===undefined || !pick) return;
    const token=revision.current;
    return pick(armed,row=>{
      if (token!==revision.current) return;
      setArmed(undefined);
      if (row!==undefined) void run(row);
    });
  },[armed,pick]);
  React.useEffect(()=>{if (!result) setIsolate(false);},[result]);
  React.useEffect(()=>result?.preview?.(chosen,isolate),[result,chosen,isolate]);
  const waiting=armed!==undefined;
  return <React.Fragment>
    <select aria-label={owned('Action')} value={mode} disabled={busy || waiting}
      onChange={e=>setMode(e.currentTarget.value)}>
      <option value="isolated">{owned('Isolated')}</option>
      <option value="connected">{owned('Connected')}</option>
      {pick && <option value="seed">{owned('Pick point')}</option>}
    </select>
    {!sizes && <small>{owned(seeded?'Pick a yellow point to find its group.':connected?'Find the largest group linked in 3D.':'Flag points below the minimum neighbour count.')}</small>}
    <CloudRange label={owned('Radius')} min={0.1} max={2} step={0.1} value={radius}
      change={setRadius} display={presentation.number(radius)+' m'} disabled={busy || waiting}/>
    {!connected && <CloudRange label={owned('Min. neighbours')} min={1} max={8} step={1} value={minimum}
      change={setMinimum} display={String(minimum)} disabled={busy || waiting}/>}
    {sizes ? null : seeded && !busy && !waiting ?
      <div style={{display:'grid',gridTemplateColumns:sceneOnly?'1fr':'repeat(2,minmax(0,1fr))',gap:2}}>
        {(sceneOnly?[true]:[false,true]).map(scene=><button className="mly-text-action mly-compact-action" key={String(scene)} type="button"
          onClick={()=>{setResult(undefined);setError(false);setArmed(scene);}}>{owned(scene?'Scene':'Photo')}</button>)}
      </div> :
      <button className="mly-text-action" type="button" onClick={()=>waiting?setArmed(undefined):void run()}>{owned(busy || waiting?'Cancel':'Scan selection')}</button>}
    {error && <small role="alert">{owned('Unavailable')}</small>}
    {result && <React.Fragment>
      {sizes ? <React.Fragment>
        <div style={{display:'grid',gridTemplateColumns:'26px minmax(0,1fr) 26px',alignItems:'center',gap:2}}>
          <button type="button" aria-label={owned('Previous group')}
            onClick={()=>setIndex((index+sizes.length-1)%sizes.length)}>‹</button>
          <strong role="status" style={{textAlign:'center',fontVariantNumeric:'tabular-nums'}}>
            {index+1} / {sizes.length}
          </strong>
          <button type="button" aria-label={owned('Next group')}
            onClick={()=>setIndex((index+1)%sizes.length)}>›</button>
        </div>
        <label style={{display:'flex',gap:4,alignItems:'center',margin:0}}>
          <input type="checkbox" style={{margin:0}} checked={pinned.includes(index)}
            onChange={e=>setPinned(e.currentTarget.checked ? [...pinned,index] : pinned.filter(i=>i!==index))}/>
          {owned('Pin')} · {presentation.number(sizes[index])}
        </label>
        <strong role="status">{owned('Keep')} · {presentation.number(kept!)} / {presentation.number(result.total)}</strong>
      </React.Fragment> :
      <strong role="status">{owned(seeded?'Picked group':connected?'Largest group':'Isolated')} · {presentation.number(result.count)} / {presentation.number(result.total)}</strong>}
      {result.stats && <GroupStats measure={result.stats} chosen={chosen}/>}
      {result.preview && <label style={{display:'flex',alignItems:'center',gap:4,margin:0}}>
        <input type="checkbox" checked={isolate} style={{margin:0}} onChange={e=>setIsolate(e.currentTarget.checked)}/>
        {owned('Isolate in 3D')}
      </label>}
      {result.preview && (!isolate || !sceneOnly) && <div style={{display:'flex',flexWrap:'wrap',gap:4,fontSize:11}}>
        <span><b style={{color:'#00ffff'}}>●</b> {owned('Keep')}</span>
        <span><b style={{color:'#ffe600'}}>●</b> {owned('Deselect')}</span>
      </div>}
      {connected && !result.count && <small>{owned('No linked points. Increase the radius.')}</small>}
      {!connected && result.count>0 && <small>{owned('Check wires and edges before hiding.')}</small>}
      {kept===result.total ? <small>{owned('All selected points match.')}</small> :
        result.count>0 && <button className="mly-text-action" type="button" onClick={()=>{
          if (result.select(chosen)) review(); else {setResult(undefined);setError(true);}
        }}>{owned(chosen && chosen.length>1?'Keep groups':connected?'Keep group':'Select isolated')}</button>}
      {result.preview && <button className="mly-text-action" type="button" onClick={()=>setResult(undefined)}>{owned('Cancel')}</button>}
    </React.Fragment>}
  </React.Fragment>;
}

const shareColors=['#21be98','#ef6578','#ae95e5','#8796a1'];
function VisibilitySummary({title,values,bind,note}:{title:string;note?:string;values?:number[];bind?:NonNullable<InfoBoxProps['obstacles']>['sectorRef']}){
  const {owned}=React.useContext(WidgetLocaleContext);
  const root=React.useRef<HTMLDivElement>(null);
  const gap=React.useRef<HTMLDivElement>(null);
  const limited=React.useRef<HTMLSpanElement>(null);
  const gapValue=React.useRef<HTMLElement>(null);
  // Camera motion updates just the four widths and labels, without widget renders.
  React.useLayoutEffect(()=>{
    const bars=root.current!.querySelectorAll<HTMLElement>('[data-share]');
    const labels=root.current!.querySelectorAll<HTMLElement>('[data-value]');
    const paint=(shares?:number[])=>{
      const missing=shares?.[4];
      if(gap.current && gapValue.current){
        if(gap.current.hidden!==(missing==null))gap.current.hidden=missing==null;
        const value=gapValue.current;
        const coverage=missing==null?undefined:Math.max(0,Math.min(100,100-missing));
        const low=coverage!=null && Number(coverage.toFixed(1))<50;
        if(limited.current && limited.current.hidden===low)limited.current.hidden=!low;
        const text=coverage==null?'':coverage>0 && coverage<.05?'<0.1%':
          coverage>99.95 && coverage<100?'>99.9%':Number(coverage.toFixed(1))+'%';
        if(value.textContent!==text)value.textContent=text;
      }
      for(let i=0;i<4;i++){
        const v=Math.max(0,Math.min(100,shares?.[i]??0));
        const label=!shares?'—':v>0 && v<.05?'<0.1%':v>99.95 && v<100?'>99.9%':Number(v.toFixed(1))+'%';
        const width=v.toFixed(2)+'%';
        if(labels[i].textContent!==label)labels[i].textContent=label;
        if(bars[i].dataset.share!==width){
          bars[i].dataset.share=width;
          bars[i].style.width=width;
        }
      }
    };
    paint(values);
    bind?.(paint);
    return ()=>bind?.();
  },[values,bind]);
  return <div ref={root} role="group" aria-label={title} style={{display:'grid',gap:4,minWidth:0,paddingBlock:2,fontSize:12,lineHeight:1.4,fontVariantNumeric:'tabular-nums'}}>
    <div style={{display:"flex",alignItems:"center",gap:4}}><strong>{title}</strong>{note && <CloudHelp note={note}/>}</div>
    <div aria-hidden="true" style={{height:7,borderRadius:4,overflow:'hidden',display:'flex',background:'var(--mly-theme-control)'}}>
      {shareColors.map(color=><span key={color} data-share="" style={{background:color}}/>)}
    </div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,114px),1fr))',gap:'4px 8px'}}>
      {['Visible','Blocked','Buildings','Unknown'].map((label,i)=>
        <span key={label} style={{display:'grid',gridTemplateColumns:'7px minmax(0,1fr) max-content',alignItems:'center',gap:3}}>
          <span aria-hidden="true" style={{width:7,height:7,borderRadius:2,background:shareColors[i]}}/>
          <span style={{overflowWrap:'anywhere'}}>{owned(label)} </span><strong data-value="" style={{whiteSpace:'nowrap',textAlign:'right'}}/>
        </span>)}
    </div>
    <div ref={gap} hidden>
      <span style={{display:'flex',alignItems:'center',gap:4}}>
        {owned('SfM sample coverage')}
        <CloudHelp note={owned('Share of modeled visible ground in 2 m cells with at least one non-noise point at any height. Amber marks coverage below 50%. A sample cannot confirm a clear path. The coverage map also includes blocked ground.')}/>
        <span style={{marginInlineStart:'auto',whiteSpace:'nowrap'}}>
          <span ref={limited} hidden role="img" aria-label={owned('Limited sample coverage')} style={{color:'#efb548',marginInlineEnd:4}}>●</span>
          <strong ref={gapValue} data-sfm-gap=""/>
        </span>
      </span>
    </div>
  </div>;
}

type ViewshedWork=NonNullable<NonNullable<InfoBoxProps['obstacles']>['progress']>;
function ViewshedProgress({work}:{work:ViewshedWork}){
  const {owned}=React.useContext(WidgetLocaleContext);
  // Only this small readout repaints during local ray tracing.
  const [,tick]=React.useReducer((n:number)=>n+1,0);
  React.useEffect(()=>{
    const timer=setInterval(tick,300);
    return ()=>clearInterval(timer);
  },[]);
  const {done,total,started,first,latest}=work;
  const now=performance.now();
  const elapsed=Math.floor((now-started)/1000);
  const finishing=total>0 && done===total;
  const percent=done && total?Math.floor(100*done/total):undefined;
  // Exclude setup from throughput. Stop predicting if the current batch stalls.
  const average=done>=2?(latest-first)/(done-1):0;
  const remaining=average*(total-done)-(now-latest);
  const estimate=average>0 && remaining>0 && now-latest<Math.max(2000,average*3);
  const label=owned(finishing?'Drawing viewshed':done?'Sampling visibility':'Preparing viewshed');
  const time=estimate?'≈ '+Math.ceil(remaining/1000)+' '+owned('s left'):
    elapsed>0?elapsed+' '+owned('s elapsed'):owned('Estimating…');
  return <div style={{background:'var(--mly-theme-control)',borderRadius:8,padding:'8px 10px',display:'grid',gap:6,
    fontSize:12,fontVariantNumeric:'tabular-nums'}}>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:6}}>
      <strong role="status">{label}</strong>
      <span style={{whiteSpace:'nowrap'}}>{time}</span>
    </div>
    <div style={{display:'flex',gap:8,alignItems:'center'}}>
      <progress aria-label={label} max={100} value={percent}
        style={{width:'100%',minWidth:0,flex:1,height:7,accentColor:'var(--mly-theme-accent,#53dcad)'}}/>
      {percent!=null && <bdi>{percent}%</bdi>}
    </div>
  </div>;
}

function LassoWorkspace({tools,depth,canIsolate,selectionIsolated,visible=true}: {
  visible?:boolean;
  tools:InfoBoxProps; depth:React.ReactNode; canIsolate:boolean; selectionIsolated:boolean;
}) {
  const {owned,t,presentation}=React.useContext(WidgetLocaleContext);
  const polygons=tools.outlineMode!=='hidden';
  const previousOutline=React.useRef<'both'|'original'|'latest'>('both');
  const polygonRef=React.useRef<HTMLButtonElement>(null);
  const [section,setSection]=React.useState('Select');
  const depthMode=tools.depthChoice?.mode ?? 'all';
  const visibleOnly=depthMode==='surface';
  const report=tools.depthReport;
  const depthLabels={all:'All',auto:'Auto',surface:'Surface',manual:'Manual'};
  const depthColors={all:'var(--mly-theme-muted,#b9d4c4)',auto:'#51cb91',surface:'#64b8ff',manual:'#ffbb58'};
  const count=tools.lassoSelectionCount;
  const sections=['Select'];
  if (tools.onRestoreArea) sections.push('Brush');
  if (depth || report) sections.push('Depth');
  if (tools.onRedoHide || tools.onUndoHide || tools.onRestoreHiddenPoints || tools.onHideLassoPoints || selectionIsolated || canIsolate || (count && tools.onDimLasso) ||
      (tools.pointCloudLassoCount && tools.onFrameLasso)) sections.push('View');
  if (count && tools.lassoHeights) sections.push('Inspect');
  if (count && tools.onScanNoise) sections.push('Noise');
  if (tools.lassoHistory?.length && tools.onLassoVisibility) sections.push('History');
  if (tools.onEditSession) sections.push('Session');
  if ((count && tools.onExportLasso) || tools.onExportCleanCrop) sections.push('Export');
  const active=sections.includes(section) ? section : 'Select';
  React.useEffect(()=>{
    if (section!==active) setSection(active);
  },[active,section]);
  React.useEffect(()=>{
    if (visible && active==='View' && tools.previewHidden) {
      const stop=tools.onPreviewHidden;
      return ()=>stop?.(false);
    }
  },[visible,active,tools.previewHidden,tools.onPreviewHidden]);
  const mode=count==null ? 'replace' : tools.lassoOperation ?? 'replace';
  const next=lassoModes[mode];
  const last=tools.lassoFeedback;
  const redo=owned('Redo')+(tools.lassoRedoCount ? ' · '+tools.lassoRedoCount : '');
  return <div className="mly-lasso-workspace">
    <div className="mly-lasso-header" role="group" aria-label={t('uiLasso')}>
      <div className="mly-lasso-summary">
        <button type="button" className="mly-text-action mly-compact-action mly-lasso-exit" ref={polygonRef}
          aria-label={owned('Show polygons')} aria-pressed={polygons} disabled={!tools.onOutlineMode}
          title={owned('Show or hide completed polygons without changing selected points')}
          onClick={()=>{
            if(tools.outlineMode && tools.outlineMode!=='hidden') previousOutline.current=tools.outlineMode;
            tools.onOutlineMode?.(polygons?'hidden':previousOutline.current);
          }}>
          {owned('Polygons')} · {owned(polygons?'On':'Off')}
        </button>
      </div>
      {(tools.hasLassoDrawing || count!=null || tools.onUndoLasso || tools.onRedoLasso) &&
        <div className="mly-lasso-actions">
          <button type="button" aria-label={owned('Undo')} title={owned('Undo')}
            disabled={!tools.onUndoLasso} onClick={tools.onUndoLasso}>↶</button>
          <button type="button" aria-label={redo} title={redo}
            disabled={!tools.onRedoLasso} onClick={tools.onRedoLasso}>↷
            {!!tools.lassoRedoCount && <small aria-hidden="true">{tools.lassoRedoCount}</small>}
          </button>
          <button type="button" aria-label={t('uiClear')} title={t('uiClear')}
            disabled={!tools.onClearLasso} data-cloud-clear="" onClick={event=>{
              if (!event.detail) polygonRef.current?.focus({preventScroll:true});
              tools.onClearLasso?.();
            }}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M1 4h14M6 4V2h4v2M3 4l1 10h8l1-10M6.5 6v6M9.5 6v6"/>
            </svg>
          </button>
        </div>}
      {sections.length>1 && <select aria-label={owned('Lasso section')} value={active}
        onChange={event=>{
          if (tools.lassoDepthPicking) tools.onToggleLassoDepthPick?.();
          setSection(event.currentTarget.value);
        }}>
        {sections.map(name=><option key={name} value={name}>{owned(name)}</option>)}
      </select>}
    </div>
    <div className="mly-lasso-body" key={active}>
        {(active==='Select' || active==='Brush') && tools.onSceneLasso && tools.cloudDisplay?.target!=='scene' &&
          <div role="group" aria-label={owned('Draw on')} style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:2}}>
            {[false,true].map(scene=><button className="mly-text-action mly-compact-action" key={String(scene)} type="button"
              aria-pressed={scene===!!tools.sceneLasso} onClick={()=>{if (scene!==!!tools.sceneLasso) tools.onLassoSurface?.(scene);}}
              style={{paddingInline:1,background:scene===!!tools.sceneLasso?'var(--mly-theme-primary,#087451)':undefined,
                color:scene===!!tools.sceneLasso?'white':undefined}}>
              {owned(scene?'Scene':'Photo')}
            </button>)}
          </div>}
      {tools.onDepthChoice && (active==='Select' || active==='Brush' || (active==='View' && tools.previewHidden)) &&
        <React.Fragment>
          <label className="mly-depth-choice">
            {owned('Depth')}
            <select aria-label={owned('Depth')} value={depthMode}
              style={{borderInlineStart:'3px solid '+depthColors[depthMode]}}
              onChange={e=>{
                const mode=e.currentTarget.value as keyof typeof depthLabels;
                const apply=active==='Select' && !tools.sceneLasso;
                tools.onDepthChoice?.(mode==='manual' ? {mode,range:apply && tools.lassoDepth ? tools.lassoDepth.range : [0,100]} : {mode},apply);
              }}>
              {(['all','auto','surface','manual'] as const).map(m=><option key={m} value={m}>{owned(depthLabels[m])}</option>)}
            </select>
          </label>
          {tools.depthChoice?.mode==='manual' && <div className="mly-depth-limits">
            {(['Near','Far'] as const).map((label,i)=>{
              const choice=tools.depthChoice;
              if (choice?.mode!=='manual') return null;
              const [lo,hi]=choice.range;
              return <label key={label}>{owned(label)} (m)
                <input key={choice.range[i]} type="number" min={0} step={0.1} defaultValue={choice.range[i]}
                  onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}
                  onBlur={e=>{
                    const value=e.currentTarget.valueAsNumber;
                    if (!Number.isFinite(value) || value<0 || (i ? value<lo : value>hi)) {
                      e.currentTarget.value=String(choice.range[i]);return;
                    }
                    if (value!==choice.range[i]) tools.onDepthChoice?.({mode:'manual',range:i?[lo,value]:[value,hi]},active==='Select' && !tools.sceneLasso);
                  }}/>
              </label>;
            })}
          </div>}
          {report && active!=='View' && <button type="button" className="mly-text-action mly-compact-action mly-depth-report"
            onClick={()=>setSection('Depth')} title={owned('Latest stroke')}>
            {owned(depthLabels[report.mode])} · {presentation.number(report.count)} / {presentation.number(report.total)}
            {report.range && <bdi>{presentation.number(report.range[0])}–{presentation.number(report.range[1])} m</bdi>}
          </button>}
        </React.Fragment>}
      {active==='Select' && <React.Fragment>
        {count==null && !tools.sceneLasso && <small className="mx-draw-hint">
          <strong>{owned('View imagery')} · </strong>{owned('Draw around points in the photo.')}
        </small>}
        {last && <div style={{borderInlineStart:'3px solid '+lassoModes[last.mode].color,paddingInlineStart:4}}>
          {owned(lassoModes[last.mode].label)} · {presentation.number(last.before)} → {presentation.number(count ?? 0)}
        </div>}
        {count!=null && tools.onLassoOperation && <div role="group" aria-label={owned('Next lasso')}>
          <div>{owned('Next lasso')} · <b>{owned(next.label)}</b></div>
          <div className="mly-lasso-modes">
            {(['replace','add','subtract','intersect'] as const).map(mode=>{
              const {label,symbol,color}=lassoModes[mode];
              const pressed=next===lassoModes[mode];
              return <button className="mly-text-action mly-compact-action" key={mode} type="button" title={owned(label)} aria-label={owned(label)}
                aria-pressed={pressed} onClick={()=>tools.onLassoOperation?.(mode)}
                style={{background:pressed?color:'#122b27',color:pressed?'#102520':color}}>
                {symbol}<span>{owned(label)}</span>
              </button>;
            })}
          </div>
        </div>}
        {tools.sceneLasso && tools.onSceneLasso && visible &&
          <SceneDraw key={mode+JSON.stringify(tools.depthChoice)} start={tools.onSceneLasso} mode={mode} visibleOnly={visibleOnly}/>}
        {tools.lassoSelectionCount === 0 &&
          <span role="status" style={{ fontSize: 10 }}>{owned("No points selected.")}</span>}
        {!!tools.lassoSelectionCount && !tools.pointCloudLassoCount &&
          <span role="status" style={{ fontSize: 10 }}>{owned("Photo points selected. Scene points are unavailable.")}</span>}
      </React.Fragment>}
      {active==='Brush' && visible && tools.onRestoreArea &&
        <CloudBrush key={JSON.stringify([tools.sceneLasso,tools.depthChoice])} start={tools.onRestoreArea} scene={!!tools.sceneLasso} operation={mode} changeOperation={count!=null ? tools.onLassoOperation : undefined}/>}
      {active==='View' && <React.Fragment>
        {tools.onHideLassoPoints && <button type="button" className="mly-text-action"
          style={{whiteSpace:'normal',height:'auto',minHeight:30}} onClick={tools.onHideLassoPoints}>
          {owned('Hide selected')}
        </button>}
        {(tools.onUndoHide || tools.onRedoHide) &&
          <div className="mly-lasso-modes" role="group" aria-label={owned('Hidden points')}
            style={{gridTemplateColumns:'repeat(2,minmax(0,1fr))'}}>
            <label style={{gridColumn:'1 / -1',display:'flex',gap:3,alignItems:'center',margin:0}}>
              {!!tools.hiddenPointCount && tools.onPreviewHidden &&
                <input type="checkbox" checked={!!tools.previewHidden} style={{margin:0,flexShrink:0}}
                  aria-label={owned('Preview hidden points')} onChange={e=>tools.onPreviewHidden?.(e.currentTarget.checked)}/>}
              <span style={{minWidth:0,overflowWrap:'anywhere',color:tools.previewHidden?'#ff86be':undefined}}>
                {owned(tools.hiddenPointCount?'Preview hidden':'Hidden')} · {presentation.number(tools.hiddenPointCount ?? 0)}
              </span>
            </label>
          </div>}
        {visible && tools.previewHidden && tools.onRestoreArea &&
          <CloudBrush key={JSON.stringify([tools.sceneLasso,tools.depthChoice])} restore start={tools.onRestoreArea} scene={!!tools.sceneLasso}/>}
        {tools.onRestoreHiddenPoints && <button type="button" className="mly-text-action"
          style={{whiteSpace:'normal',height:'auto',minHeight:30}} onClick={tools.onRestoreHiddenPoints}>
          {owned('Restore all')}
        </button>}
        {!!tools.lassoSelectionCount && tools.onDimLasso &&
          <label style={{display:'flex',alignItems:'center',gap:4,margin:0}}>
            <input type="checkbox" checked={!!tools.dimLasso}
              onChange={event=>tools.onDimLasso?.(event.currentTarget.checked)}/>
            {owned('Dim others')}
          </label>}
        {!!tools.pointCloudLassoCount && tools.onFrameLasso &&
          <button type="button" className="mly-text-action mly-coverage-action"
            style={{whiteSpace:'normal',height:'auto',minHeight:30}} onClick={tools.onFrameLasso}>
            {owned('Frame selection')}
          </button>}
        {(selectionIsolated || canIsolate) &&
          <button type="button" className={selectionIsolated ? "mly-text-action" : "mly-text-action mly-coverage-action"}
            onClick={selectionIsolated ? tools.onClearPointCloudSceneFocus : () => tools.onFocusPointCloudScene?.("selection")}>
            {owned(selectionIsolated ? "Clear Scene Focus" : "Isolate Selection")}
          </button>}
      </React.Fragment>}
      {active==='Depth' && (depth || (report && <React.Fragment>
        <strong>{owned('Latest stroke')} · {owned(depthLabels[report.mode])}</strong>
        <span>{presentation.number(report.count)} / {presentation.number(report.total)}</span>
        {report.range && <bdi>{presentation.number(report.range[0])}–{presentation.number(report.range[1])} m</bdi>}
        <small>{owned('Change depth before the next stroke.')}</small>
      </React.Fragment>))}
      {active==='Noise' && visible && tools.onScanNoise &&
        <NoiseReview pick={tools.onPickLassoSeed} sceneOnly={tools.cloudDisplay?.target==='scene'} selection={tools.lassoHeights} scan={tools.onScanNoise} review={()=>setSection('View')}/>}
      {active==='Inspect' && tools.lassoHeights && <React.Fragment>
        <LassoHeights stats={tools.lassoHeights}/>
        <LassoSpatial stats={tools.lassoHeights} footprintView={tools.footprintView} drawFootprint={tools.drawFootprint}/>
      </React.Fragment>}
      {active==='History' && tools.lassoHistory && <React.Fragment>
        <strong>{owned('History')} · {presentation.number(tools.lassoHistory.length)}</strong>
        {tools.onOutlineMode && <select aria-label={owned('Outlines')} value={tools.outlineMode ?? 'both'}
          onChange={event=>{
            const mode=event.currentTarget.value;
            if (mode==='restore') {
              tools.onAllLassoVisibility?.(true);
              tools.onOutlineMode?.('both');
            } else if (mode==='both' || mode==='original' || mode==='latest' || mode==='hidden') {
              tools.onOutlineMode?.(mode);
            }
          }}>
          <option value="both">{owned('Both views')}</option>
          <option value="original">{owned('Original only')}</option>
          <option value="latest">{owned('Latest')}</option>
          <option value="hidden">{owned('Hidden')}</option>
          {tools.onAllLassoVisibility && tools.lassoHistory.some(e=>!e.visible) &&
            <option value="restore">{owned('Show all')}</option>}
        </select>}
        <div>
          {tools.lassoHistory.slice().reverse().map(({id,mode,before,count,visible,path,scene},index)=>{
            const {color,label}=lassoModes[mode];
            return <div key={id}><label style={{display:'flex',gap:4,alignItems:'center',margin:0,
              padding:'4px 0 4px 3px',borderLeft:'3px solid '+color,cursor:'pointer'}}>
              {(path || scene) && <input type="checkbox" checked={visible} style={{margin:0,flexShrink:0}}
                onChange={e=>tools.onLassoVisibility?.(id,e.currentTarget.checked)}/>}
              <span style={{minWidth:0,whiteSpace:'normal',overflowWrap:'anywhere'}}>
                {index===0 && <strong>{owned('Latest')}<br/></strong>}
                {!path && owned('Scene')+' · '}{owned(label)}<br/>
                {presentation.number(before)} → {presentation.number(count)}
              </span>
            </label>
            {index>0 && tools.onRestoreLasso &&
              <button className="mly-text-action mly-compact-action" type="button" style={{width:'100%',font:'inherit',padding:2,minHeight:24,whiteSpace:'normal'}}
                onClick={()=>tools.onRestoreLasso?.(id)}>
                {owned('Restore')}
              </button>}
            </div>;
          })}
        </div>
        <small>{owned('Checkboxes control outlines. Restore changes the selection.')}</small>
      </React.Fragment>}
      {active==='Session' && tools.onEditSession && <React.Fragment>
        <strong>{owned('This browser')}</strong>
        <small>{owned('Selected')} · {presentation.number(count ?? 0)}<br/>
          {owned('Hidden')} · {presentation.number(tools.hiddenPointCount ?? 0)}</small>
        <button className="mly-text-action" type="button" disabled={!count && !tools.hiddenPointCount}
          onClick={()=>tools.onEditSession?.('save')}>{owned('Save edits')}</button>
        <button className="mly-text-action" type="button" onClick={()=>tools.onEditSession?.('restore')}>{owned('Restore edits')}</button>
        <button className="mly-text-action" type="button" onClick={()=>tools.onEditSession?.('delete')}>{owned('Delete saved edits')}</button>
        <small>{owned('Restore on the same image and crop.')}</small>
      </React.Fragment>}
      {active==='Export' && <React.Fragment>
        {tools.onExportCleanCrop && <React.Fragment>
          <strong>{owned('Cleaned crop')} · {presentation.number(tools.cleanCropCount ?? 0)}</strong>
          <small>{owned('Hidden')} · {presentation.number(tools.hiddenPointCount ?? 0)}</small>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(58px,100%),1fr))",gap:3}} role="group" aria-label={owned('Cleaned crop')}>
            {(['las','ply','csv','geojson'] as const).map(format=>
              <button className="mly-text-action mly-compact-action" key={format} type="button" disabled={!tools.cleanCropCount || tools.pointCloudExportLoading}
                onClick={()=>tools.onExportCleanCrop?.(format)}>
                {format==='geojson'?'GeoJSON':format.toUpperCase()}
              </button>)}
          </div>
          {!tools.cleanCropCount && <small>{owned('All points are hidden.')}</small>}
        </React.Fragment>}
        {!!count && tools.onExportLasso && <React.Fragment>
          <strong>{owned('Export selection')} · {presentation.number(count)}</strong>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(58px,100%),1fr))",gap:3}} role="group" aria-label={owned('Export selection')}>
            {(['csv','geojson'] as const).map(format=>
              <button className="mly-text-action mly-compact-action" key={format} type="button" disabled={tools.pointCloudExportLoading}
                onClick={()=>tools.onExportLasso?.(format)}>
                {format==='csv'?'CSV':'GeoJSON'}
              </button>)}
          </div>
        </React.Fragment>}
        {tools.exportingLasso && <span role="status">{owned('Exporting…')}</span>}
      </React.Fragment>}
    </div>
  </div>;
}

function LassoSpatial({stats,footprintView,drawFootprint}: Pick<InfoBoxProps,'footprintView'|'drawFootprint'> &
    {stats: NonNullable<InfoBoxProps['lassoHeights']>}) {
  const {owned,formatLocale}=React.useContext(WidgetLocaleContext);
  const [open,setOpen]=React.useState(false);
  type Values=Awaited<ReturnType<typeof stats.spatial>>;
  const [report,setReport]=React.useState<{selection:typeof stats;values:Values} | null>(null);
  const current=report?.selection===stats ? report : null;
  React.useEffect(()=>{
    if (!open || current) return;
    let cancelled=false;
    const timer=setTimeout(async ()=>{
      const values=await stats.spatial(()=>cancelled);
      if (!cancelled) setReport({selection:stats,values});
    },120);
    return ()=>{cancelled=true;clearTimeout(timer);};
  },[open,current,stats]);
  const v=current?.values;
  const [showFootprint,setShowFootprint]=React.useState(false);
  React.useEffect(()=>{
    if (open && showFootprint && footprintView && v?.ring.length && drawFootprint) {
      return drawFootprint(footprintView,v.ring);
    }
  },[open,showFootprint,footprintView,drawFootprint,v]);
  const number=(n:number)=>n.toLocaleString(formatLocale,{maximumFractionDigits:2});
  const row=(label:string,value:number|undefined,unit:string)=>(
    <div className="mly-stat-row">
      <span>{owned(label)}</span>
      <bdi style={{marginInlineStart:'auto',fontVariantNumeric:'tabular-nums'}}>
        {value===undefined ? '—' : (value>0 && value<0.01 ? '< '+number(0.01) : number(value))+' '+unit}
      </bdi>
    </div>
  );
  return <details className="mly-cloud-stats"
      onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary style={{cursor:'pointer'}}>{owned('Spatial statistics')}</summary>
    <div aria-busy={open && !current}>
      {v ? <React.Fragment>
        <small>{owned('Samples')} · {number(v.count)}</small>
        {row('East–west',v.width,'m')}
        {row('North–south',v.depth,'m')}
        {row('Elevation range',v.range,'m')}
        {row('Footprint',v.area,'m²')}
        {footprintView && drawFootprint && v.ring.length>0 &&
          <label style={{display:'flex',alignItems:'center',gap:4,margin:'4px 0',whiteSpace:'normal',cursor:'pointer'}}>
            <input type="checkbox" style={{margin:0,flexShrink:0}} checked={showFootprint}
              onChange={e=>setShowFootprint(e.currentTarget.checked)}/>
            <span style={{minWidth:0}}>{owned('Show footprint in 3D')}</span>
          </label>}
        {row('Density',v.density,'pts/m²')}
        <small>{owned('Approximate horizontal footprint includes gaps between points.')}</small>
        {v.density===undefined && <div><small>{owned('Too small or narrow to estimate density.')}</small></div>}
      </React.Fragment> : current ? owned('Unavailable') : '…'}
    </div>
  </details>;
}

function LassoHeights({stats}: {stats: NonNullable<InfoBoxProps['lassoHeights']>}) {
  const {t,owned,formatLocale} = React.useContext(WidgetLocaleContext);
  const [open,setOpen] = React.useState(false);
  const [report,setReport] = React.useState<{selection:typeof stats; values:ReturnType<typeof stats.distribution>} | null>(null);
  const values = report?.selection === stats ? report.values : undefined;
  React.useEffect(()=>{
    if (!open || values) return;
    const timer = setTimeout(()=>setReport({selection:stats,values:stats.distribution()}),120);
    return ()=>clearTimeout(timer);
  },[open,stats,values]);
  const row = (name:string, value:number) => (
    <div key={name} className="mly-stat-row">
      <span>{name}</span><bdi style={{fontVariantNumeric:'tabular-nums',marginInlineStart:'auto'}}>
        {value.toLocaleString(formatLocale,{maximumFractionDigits:2})}
      </bdi>
    </div>
  );
  return <div className="mly-cloud-stats">
    <strong>{t('cloudRelativeHeight')}</strong>
    {row(t('cloudLower'),stats.min)}
    {row(t('cloudAverage'),stats.mean)}
    {row(t('cloudUpper'),stats.max)}
    <details onToggle={e=>setOpen(e.currentTarget.open)}>
      <summary>{owned('Distribution')}</summary>
      <div aria-busy={!values}>
      {values ? <React.Fragment>
        {row('P5',values.p05)}
        {row(owned('Median'),values.median)}
        {row('P95',values.p95)}
        {row(owned('P95 − P5'),values.spread)}
        {row(owned('Std. dev.'),values.deviation)}
        <small>{owned('P5 to P95 describes the middle 90% of heights.')}</small>
      </React.Fragment> : '…'}
      </div>
    </details>
  </div>;
}

function PhotoPointTool({host, pick, measuring, revision}: {revision?:number; measuring?: boolean; host: HTMLElement; pick: NonNullable<InfoBoxProps['measurePhotoPoint']>}) {
  const {t,owned} = React.useContext(WidgetLocaleContext);
  const [armed,setArmed] = React.useState(false);
  const [smart,setSmart] = React.useState(false);
  React.useEffect(()=>setArmed(false),[revision]);
  React.useEffect(() => {
    if (!armed) return;
    const target = host.ownerDocument.createElement('div');
    Object.assign(target.style,{position:'absolute',inset:'0',zIndex:'1000',cursor:'crosshair',touchAction:'none'});
    const cancel = () => setArmed(false);
    const escape = (e:KeyboardEvent) => { if(e.key === 'Escape') { e.stopPropagation(); cancel(); } };
    const lens=host.ownerDocument.createElement('canvas');
    lens.width=lens.height=144;
    lens.setAttribute('aria-hidden','true');
    lens.style.cssText='display:none;position:absolute;pointer-events:none;width:144px;height:144px;border-radius:50%;background:#10261ff5;border:2px solid #cfebe2;box-shadow:0 2px 10px #0006';
    let timer:ReturnType<typeof setTimeout>;
    const hide=()=>{clearTimeout(timer);lens.style.display='none';};
    const hover=(e:PointerEvent)=>{
      hide();
      const rect=target.getBoundingClientRect();
      if (rect.width<160 || rect.height<160) return;
      const x=e.clientX-rect.left,y=e.clientY-rect.top;
      const radius=e.pointerType==='touch'?18:10;
      timer=setTimeout(()=>{
        const ctx=lens.getContext('2d');
        if (!ctx) return;
        const clamp=(v:number,max:number)=>Math.max(4,Math.min(v,max-152));
        lens.style.left=clamp(x>rect.width/2?x-176:x+28,rect.width)+'px';
        lens.style.top=clamp(y>rect.height/2?y-168:y+24,rect.height)+'px';
        lens.style.display='block';
        ctx.clearRect(0,0,144,144);
        ctx.strokeStyle='#a9cabb';
        ctx.beginPath();ctx.moveTo(60,72);ctx.lineTo(84,72);ctx.moveTo(72,60);ctx.lineTo(72,84);ctx.stroke();
        pick(x,y,rect.width,rect.height,radius,{smart,preview:(dx,dy,selected)=>{
          ctx.beginPath();ctx.arc(72+dx*4,72+dy*4,selected?5:2,0,Math.PI*2);
          ctx.fillStyle=selected?'#ffe344':'#6ee6dc';ctx.fill();
          if (selected) {ctx.strokeStyle='#111';ctx.stroke();}
        }});
      },85);
    };
    if (measuring) {
      target.appendChild(lens);
      target.onpointermove=hover;
      target.onpointerleave=hide;
    }
    let start: PointerEvent | undefined;
    target.onpointerdown = e => {
      e.stopPropagation();
      if (e.isPrimary && e.button === 0) { start=e; if (measuring) hover(e); target.setPointerCapture(e.pointerId); }
    };
    target.onpointercancel = () => { hide(); start=undefined; };
    // Consume the generated click before removing the overlay. On touch devices
    // removing it on pointerup can send the click to the viewer underneath.
    target.onpointerup = e => e.stopPropagation();
    target.onclick = e => {
      e.stopPropagation();
      e.preventDefault();
      if (!start) return;
      const radius = start.pointerType === 'touch' ? 18 : 10;
      const moved = Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY);
      start=undefined;
      hide();
      if (moved > 8) return;
      const rect=target.getBoundingClientRect();
      cancel();
      if (measuring && smart) pick(e.clientX-rect.left,e.clientY-rect.top,rect.width,rect.height,radius,{smart});
      else pick(e.clientX-rect.left,e.clientY-rect.top,rect.width,rect.height,radius);
    };
    target.onmousedown = target.onmouseup = e => e.stopPropagation();
    target.ontouchstart = target.ontouchend = e => e.stopPropagation();
    host.appendChild(target);
    host.ownerDocument.addEventListener('keydown',escape,true);
    return () => { hide(); target.remove(); host.ownerDocument.removeEventListener('keydown',escape,true); };
  },[armed,host,pick,smart,measuring]);
  if (measuring) return <div>
    <label style={{display:'flex',flexWrap:'wrap',gap:4,fontSize:11,alignItems:'center'}}>
      {owned('Photo snap')}
      <select style={{maxWidth:'100%'}} value={smart?'smart':'exact'} onChange={e=>setSmart(e.currentTarget.value==='smart')}>
        <option value="exact">{owned('Exact')}</option>
        <option value="smart">{owned('Supported')}</option>
      </select>
    </label>
    <button type="button" className="mly-text-action mly-coverage-action"
    aria-pressed={armed} onClick={()=>setArmed(!armed)} style={{whiteSpace:'normal',width:'100%'}}>
    {armed ? owned('Cancel photo pick') : owned('Pick in photo')}
  </button></div>;
  return <div className="mly-cloud-tool-card" style={cloudMeasurePanelStyle(armed)}>
    <button type="button" className="mly-text-action" data-cloud-tool-toggle="" style={cloudToolToggleStyle}
      aria-pressed={armed} title={armed ? t('cloudTapPoint') : t('cloudInspectPoint')} onClick={()=>setArmed(!armed)}>
      <span className="mly-tool-heading" style={{...cloudMeasureHeadingStyle(armed),whiteSpace:'normal'}}>
        <span className="mly-tool-text">{t('cloudInspectShort')}<small>{owned('Point coordinates')}</small></span>
      </span>
      <span aria-hidden="true" style={cloudMeasureTrackStyle(armed)}><span style={{...cloudMeasureThumbStyle(armed),display:'block'}}/></span>
    </button>
    {armed && <small role="status">{t('cloudTapPoint')}</small>}
  </div>;
}

type CloudToolPage = 'cloud-display' | 'cloud-coverage' | 'cloud-sources' | 'cloud-area' | 'cloud-focus' | 'cloud-tools' | 'cloud-settings';
const isCloudToolPage = (page: InfoBoxPage): page is CloudToolPage =>
  page === 'cloud-display' || page === 'cloud-coverage' || page === 'cloud-sources' || page === 'cloud-area' || page === 'cloud-focus' || page === 'cloud-tools' || page === 'cloud-settings';

type InfoBoxPage = 'home' | 'details' | 'coverage' | 'route' | 'cloud' | CloudToolPage | 'scene' | ImageInformationPage;

interface InfoBoxState {
  detailsOpen: boolean;
  page: InfoBoxPage;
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

  private taskBackRef = React.createRef<HTMLButtonElement>();
  private coverageParent: 'cloud-area'|'cloud' = 'cloud';
  private toolsParent: 'home'|'cloud' = 'cloud';
  private routeParent: 'home'|'coverage' = 'coverage';
  private pageScroll: Partial<Record<InfoBoxPage, number>> = {};
  private showPage = (page: InfoBoxPage, returnTo?: InfoBoxPage, revealPanel = false) => {
    if (page === 'cloud-coverage') this.coverageParent = this.state.page === 'cloud-area' ? 'cloud-area' : 'cloud';
    if (page === 'cloud-tools') this.toolsParent = this.state.page === 'home' ? 'home' : 'cloud';
    if (page === 'route') this.routeParent = this.state.page === 'home' ? 'home' : 'coverage';
    if (this.state.page === 'cloud-sources' && page !== 'cloud-sources') this.props.onPreviewSourceHeight?.(true);
    if (this.state.page === 'cloud-tools' && page !== 'cloud-tools' && this.props.lassoDepthPicking) {
      this.props.onToggleLassoDepthPick?.();
    }
    const scroll = this.scrollContainerRef.current;
    if (scroll) this.pageScroll[this.state.page] = scroll.scrollTop;
    this.setState({ page, detailsOpen: revealPanel || this.state.detailsOpen, sliderDragValue: null, sliderDragWidthValue: null }, () => {
      const viewport = this.scrollContainerRef.current;
      const focus = returnTo ? viewport?.querySelector<HTMLButtonElement>(`[data-task-page="${returnTo}"]`) :
        this.taskBackRef.current;
      if (!revealPanel) (focus || this.panelToggleRef.current)?.focus({ preventScroll: true });
      if (viewport) {
        viewport.scrollTop = this.pageScroll[page] ?? 0;
        if (returnTo) focus?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      this.checkOverflow();
    });
  };

  private detectionControlsRef = React.createRef<HTMLDivElement>();
  private revealDetectionTools = () => {
    this.setState({ detailsOpen: true, page: 'details' }, () => {
      this.detectionControlsRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      this.checkOverflow();
    });
  };
  private panelToggleRef = React.createRef<HTMLButtonElement>();
  private panelRef = React.createRef<HTMLDivElement>();
  private scrollResizeObserver: ResizeObserver | null = null;
  private observedScrollContainer: HTMLDivElement | null = null;
  private observedWorkspace: HTMLElement | null = null;
  private observedDock: HTMLElement | null = null;
  private updatePanelLayout = () => {
    const panel = this.panelRef.current;
    const workspace = this.observedWorkspace;
    const dock = this.observedDock;
    if (panel && workspace && dock?.dataset.mobile === 'true' && dock.getClientRects().length) {
      const viewerBounds = workspace.getBoundingClientRect();
      const panelBounds = panel.getBoundingClientRect();
      const dockBounds = dock.getBoundingClientRect();
      const overlaps = panelBounds.left < dockBounds.right && dockBounds.left < panelBounds.right;
      const bottom = overlaps ? Math.min(viewerBounds.bottom, dockBounds.top) : viewerBounds.bottom;
      const scale = workspace.offsetHeight ? viewerBounds.height / workspace.offsetHeight || 1 : 1;
      const maxHeight = `${Math.max(0, Math.floor((bottom - panelBounds.top) / scale - 8))}px`;
      if (panel.style.getPropertyValue('--mly-info-dock-limit') !== maxHeight) {
        panel.style.setProperty('--mly-info-dock-limit', maxHeight);
      }
    } else {
      panel?.style.removeProperty('--mly-info-dock-limit');
    }
    this.checkOverflow();
  };
  private observeScrollContainer = () => {
    const target = this.scrollContainerRef.current;
    const workspace = this.panelRef.current?.closest<HTMLElement>('.mly-viewer-workspace') ?? null;
    const dock = workspace?.querySelector<HTMLElement>('.mly-utility-dock') ?? null;
    if (target === this.observedScrollContainer && workspace === this.observedWorkspace && dock === this.observedDock) return false;
    this.scrollResizeObserver?.disconnect();
    this.scrollResizeObserver = null;
    this.observedScrollContainer = target;
    this.observedWorkspace = workspace;
    this.observedDock = dock;
    if (target && typeof ResizeObserver !== "undefined") {
      this.scrollResizeObserver = new ResizeObserver(this.updatePanelLayout);
      this.scrollResizeObserver.observe(target);
      if (workspace && dock) {
        this.scrollResizeObserver.observe(workspace);
        this.scrollResizeObserver.observe(dock);
      }
    }
    return true;
  };
  private scrollContainerRef = React.createRef<HTMLDivElement>();

  constructor(props: InfoBoxProps) {
    super(props);
    this.state = {
      detailsOpen: false,
      page: 'home',
      wide: false,
      isOverflowing: false,
      canScrollDown: false,
      canScrollUp: false,
      sliderDragValue: null,
      sliderDragWidthValue: null,
    };
  }

  /** Observe viewer, dock and scroll changes after the elements have mounted. */
  componentDidMount() {
    this.updateCollapsedWidth();
    this.observeScrollContainer();
    this.updatePanelLayout();
    if (this.props.detectionToolsRequest) this.revealDetectionTools();
    window.addEventListener('resize', this.updatePanelLayout);
  }

  getSnapshotBeforeUpdate(previous: InfoBoxProps, previousState: InfoBoxState): number | null {
    if (!previous.playbackActive && this.props.playbackActive && !previousState.detailsOpen && !this.state.detailsOpen) {
      return this.panelRef.current?.offsetWidth ?? null;
    }
    return null;
  }

  private updateCollapsedWidth(previousWidth?: number | null) {
    const panel = this.panelRef.current;
    if (!panel) return;
    if (!this.props.playbackActive || this.state.detailsOpen) {
      panel.style.removeProperty('--mly-info-playback-width');
    } else if (!panel.style.getPropertyValue('--mly-info-playback-width')) {
      const width = previousWidth || panel.offsetWidth;
      if (width > 0) panel.style.setProperty('--mly-info-playback-width', `${width}px`);
    }
  }

  componentDidUpdate(previous: InfoBoxProps, _previousState: InfoBoxState, previousWidth?: number | null) {
    this.updateCollapsedWidth(previousWidth);
    if (this.state.detailsOpen && this.props.renderPointDetails && !previous.renderPointDetails && this.scrollContainerRef.current)
      this.scrollContainerRef.current.scrollTop=0;
    const layoutChanged = this.observeScrollContainer();
    if (!hasImageToolsContent(this.props)) {
      if (this.state.detailsOpen || this.state.page !== 'home') this.setState({ detailsOpen: false, page: 'home' });
      return;
    }
    if (this.state.page==='details' && !this.props.trafficSignsActive && !this.props.objectsActive) {
      this.showPage('home','details');
      return;
    }
    if (isCloudToolPage(this.state.page) && (!this.props.pointCloudVisible ||
      (this.state.page === 'cloud-sources' && (!this.props.pointCloudCatalog || this.props.pointCloudPrevious || this.props.pointCloudLoading)) ||
      (this.state.page === 'cloud-focus' && !this.props.onFocusPointCloudScene))) {
      this.showPage('cloud', this.state.page);
      return;
    }
    // These tasks live on the photo surface, which the short inspector replaces.
    if (this.state.detailsOpen && (
      (this.props.fieldNotesListOpen && !previous.fieldNotesListOpen) ||
      (this.props.isAnnotationMode && !previous.isAnnotationMode) ||
      (this.props.nearbyStripOpen && !previous.nearbyStripOpen)
    )) {
      this.setState({detailsOpen:false});
      return;
    }
    if (layoutChanged) this.updatePanelLayout();
    else this.checkOverflow();
    if (this.props.detectionToolsRequest && previous.detectionToolsRequest !== this.props.detectionToolsRequest) this.revealDetectionTools();
    else if (this.props.pointCloudVisible && !previous.pointCloudVisible) this.showPage('cloud', undefined, true);
  }

  componentWillUnmount() {
    window.removeEventListener('resize', this.updatePanelLayout);
    this.scrollResizeObserver?.disconnect();
  }

  checkOverflow = () => {
    if (this.scrollContainerRef.current) {
      const { scrollHeight, clientHeight, scrollTop } = this.scrollContainerRef.current;

      // A visible footer occupies space that would otherwise be available to the list.
      const adaptive = this.panelRef.current?.style.getPropertyValue('--mly-info-dock-limit');
      const footer = adaptive ? this.scrollContainerRef.current.parentElement?.querySelector<HTMLElement>('.mly-info-footer') : null;
      const footerSpace = footer ? footer.offsetHeight + (parseFloat(getComputedStyle(footer).marginTop) || 0) : 0;
      const isOverflowing = scrollHeight > clientHeight + footerSpace + 1;
      const atBottom = Math.abs(scrollHeight - clientHeight - scrollTop) <= 2;

      const canScrollDown = isOverflowing && !atBottom;
      const canScrollUp = isOverflowing && scrollTop > 2;

      if (this.state.isOverflowing !== isOverflowing || this.state.canScrollDown !== canScrollDown || this.state.canScrollUp !== canScrollUp) {
        this.setState({ isOverflowing, canScrollDown, canScrollUp });
      }
    }
  };

  private lassoDepthRangeLabel([near, far]: NonNullable<InfoBoxProps["lassoDepth"]>["range"]) {
    const { owned, presentation } = this.context;
    return owned("{value0}–{value1} m", { value0: presentation.number(near), value1: presentation.number(far) });
  }

  private renderLassoDepth(depth: NonNullable<InfoBoxProps["lassoDepth"]>) {
    const { range: [near, far], bins, count, total } = depth;
    const min=Math.min(depth.bounds[0],near),max=Math.max(depth.bounds[1],far);
    const { owned, presentation } = this.context;
    const peak = Math.max(1, ...bins);
    const binWidth = (depth.bounds[1] - depth.bounds[0]) / Math.max(1,bins.length);
    const metres = (value: number) => owned("{value0} m", { value0: presentation.number(value) });
    const change = this.props.onLassoDepthChange;
    return (
      <div className="mly-cloud-depth">

        <strong className="mx-depth-value">
          {owned(({auto:'Auto',surface:'Surface',manual:'Manual',all:'All'})[depth.mode ?? 'all'])} · {this.lassoDepthRangeLabel(depth.mode==='surface' && this.props.depthReport?.range || depth.range)}
        </strong>
        <span role="status">{owned("{value0} of {value1} lasso points", {
          value0: presentation.number(count), value1: presentation.number(total),
        })}</span>
        <button type="button" className="mly-text-action" aria-pressed={!!this.props.lassoDepthPicking}
          onClick={this.props.onToggleLassoDepthPick}>
          {owned(this.props.lassoDepthPicking ? "Cancel" : "Pick Depth")}
        </button>
        {this.props.lassoDepthPicking && <span role="status">{owned("Click a point inside the photo lasso.")}</span>}
        <div className="mly-cloud-depth">
            <div aria-hidden="true" className="mx-depth-chart">
              {bins.map((size,index)=>{
                const start=depth.bounds[0]+index*binWidth;
                const selected=binWidth>0
                  ? Math.max(0,Math.min(1,(far-start)/binWidth)-Math.max(0,(near-start)/binWidth))
                  : Number(start>=near && start<=far);
                const offset=binWidth>0 ? Math.max(0,(near-start)/binWidth) : 0;
                return <span key={index} style={{height:size/peak*100+'%'}}>
                  {selected>0 && <i style={{insetInlineStart:offset*100+'%',width:selected*100+'%'}}/>}
                </span>;
              })}
            </div>
            <div className="mx-depth-axis" aria-hidden="true">
              <bdi>{metres(depth.bounds[0])}</bdi><bdi>{metres(depth.bounds[1])}</bdi>
            </div>
            <CloudRange label={owned('Near')} min={min} max={max} step={0.1} value={near} display={metres(near)}
              change={n=>change?.([Math.min(n,far),far])}/>
            <CloudRange label={owned('Far')} min={min} max={max} step={0.1} value={far} display={metres(far)}
              change={n=>change?.([near,Math.max(n,near)])}/>
            <button type="button" className="mly-text-action" disabled={near === min && far === max && (!depth.mode || depth.mode==='all')}
              aria-label={owned("Reset Depth Range")} onClick={() => change?.(depth.bounds)}>{owned("Reset")}</button>
            <small className="mx-depth-help">{owned("Approximate distance from the photo camera")} · {owned("Depth applies to the latest lasso.")}</small>
        </div>
      </div>
    );
  }

  render() {
    const { isOverflowing } = this.state;
    const {
      hideInfoBox,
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

    const showCoverageTrigger = !hideInfoBox && turboModeActive && !hideCoverageAnalysis;
    const currentImg = imageId && sequenceImages.length > 0 ? sequenceImages.find((img) => img.id === imageId) : null;
    const hasDetections = !!(trafficSignsActive || objectsActive);
    const hasImageInfo = !hideInfoBox && !!((imageId && this.props.imageInformationHost) || currentImg || address);
    const hasCoverage = !!(showCoverageTrigger || coverageAnalysisLoading || coverageResult);
    const hasCloud = !!(pointCloudVisible || this.props.pointCloudSummary);
    const hasScene = this.props.enableSolar === true || !!(this.props.enableElevationProfile === true && imageId);
    if (!imageId && !hasCoverage && !hasScene && !hasCloud && !trafficSignsActive && !objectsActive &&
        !this.props.routeStartPoint && !this.props.routeEndPoint && !turboColorByDate) return null;
    const canPlanRoute = !!(coverageResult && !coverageAnalysisLoading && coverageSegmentsVisible &&
      !coverageResult.regionalTiles?.some(tile => tile.status !== 'complete'));
    const selectionIsolated = this.props.pointCloudSceneFocus?.mode === "selection";
    const canIsolate = !this.props.pointCloudPrevious && !!this.props.pointCloudLassoCount && !!this.props.onFocusPointCloudScene;
    const lassoDepth = pointCloudVisible && isLassoMode && !this.props.pointCloudPrevious ? this.props.lassoDepth : undefined;
    let { page } = this.state;
    if (isCloudToolPage(page) && (!pointCloudVisible || (page === 'cloud-focus' && !this.props.onFocusPointCloudScene))) page = 'cloud';
    if (page === 'cloud-sources' && (!this.props.pointCloudCatalog || this.props.pointCloudPrevious || this.props.pointCloudLoading)) page = 'cloud';
    if (page === 'route' && !canPlanRoute) page = 'coverage';
    if ((page === 'details' && !hasDetections) || (page === 'coverage' && !hasCoverage) || (page === 'cloud' && !hasCloud) || (page === 'scene' && !hasScene)) page = 'home';
    const isImageInformationPage = (target: InfoBoxPage): target is ImageInformationPage =>
      Object.prototype.hasOwnProperty.call(imageInformationPageLabels, target);
    if (isImageInformationPage(page) && !hasImageInfo) page = 'home';
    const imageInformationPage = isImageInformationPage(page) ? page : null;
    const parentPage = page === 'cloud-coverage' ? this.coverageParent : page === 'cloud-tools' ? this.toolsParent : isCloudToolPage(page) ? 'cloud' : page === 'route' ? this.routeParent : page === 'image-info' ? 'home' : imageInformationPage ? 'image-info' : 'home';
    const labels = {
      home: this.context.t('uiImageTools'),
      details: this.context.owned('Detections'),
      coverage: this.context.t('uiStreetCoverage'),
      route: this.context.t('appPlanRoute'),
      cloud: this.context.t('appInfoPointCloud'),
      'cloud-coverage': this.context.owned('Data Coverage'),
      'cloud-sources': this.context.owned('Inspect sources'),
      'cloud-display': this.context.t('cloudDisplay'),
      'cloud-area': this.context.owned('Visible Area'),
      'cloud-focus': this.context.owned('Focus'),
      'cloud-tools': this.context.owned('Tools'),
      'cloud-settings': this.context.owned('Settings & Export'),
      scene: this.context.t('appInfoSceneAnalysis'),
    };
    const pageLabel = (target: InfoBoxPage) => isImageInformationPage(target) ?
      this.context.t(imageInformationPageLabels[target]) : labels[target];
    const activeCloudTool = !pointCloudVisible ? undefined : isLassoMode ? this.context.t('uiLasso') :
      isMeasureMode ? this.context.owned('Measure') : isSightMode ? this.context.owned('Sight') :
      isViewshedMode ? this.context.owned('Viewshed') : undefined;
    const display = this.props.cloudDisplay ?? CLOUD_DEFAULT;
    const change = this.props.changeCloudDisplay;
    const health=this.props.rendererHealth;
    const liveOn=!!(display.liveFocus && display.enhancedMode && this.props.cloudGpu && display.target!=='photo');
    const scanBlocker=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'Reduced motion is enabled.' :
      this.props.scanPaused ? 'Scans pause during playback and inspection.' :
      display.comparing || this.props.pointCloudPrevious ? 'Scan waits for the current cloud.' :
      display.target==='scene' && !this.props.cloudGpu ? 'Select GPU under Performance to scan in 3D.' : '';
    const liveBlocker=health?.liveBlocker ?? health?.blocker;
    const liveHint=liveOn ? (health && health.status!=='Ready' ? health.status : '') :
      liveBlocker || health?.reason || 'Highlight points visible from your current camera.';
    const area = this.props.cloudArea;
    const unlimited = area?.mode === 'all' || (area?.mode !== 'radius' &&
      this.props.pointCloudLength === 0 && this.props.pointCloudWidth === 0);
    const areaLoaded = this.props.pointCloudScope === 'area';
    const catalog = this.props.pointCloudCatalog;
    const {owned}=this.context;
    const groundOn=display.enhancedMode ? !!display.nearGround : !!this.props.pointCloudGroundMode;
    const groundBlocked=!!display.enhancedMode && display.target!=='photo' && !this.props.cloudGpu;
    const groundName=owned(display.enhancedMode?'Near-ground view':'Ground Mode');
    const groundStatus=groundOn && <button type="button" className="mly-text-action mx-slice-clear"
      onClick={this.props.onToggleCloudGround}>{groundName} ×</button>;
    const toggleLive=()=>liveOn ? change?.({liveFocus:false}) :
      this.props.enableLiveFocus ? this.props.enableLiveFocus() : change?.({liveFocus:true});
    const rendering=['Legacy / Original','True RGB · EDL','Semantic · EDL','Elevation · Viridis','Elevation · Turbo','Quality · Confidence'];
    const focus=this.props.pointCloudSceneFocus;
    const source=page==='cloud' && focus?.mode==='cluster' ? catalog?.entries.findIndex(e=>e.key===focus.clusterKey) ?? -1 : -1;
    const quick=ENABLE_ENHANCED_POINT_CLOUD && change && page==='cloud' &&
      <div className="mx-presets" role="group" aria-label={owned('Rendering')}>
        {([1,2,4,5] as const).map(mode=><button className="mly-text-action" type="button" key={mode} title={owned(rendering[mode])}
          aria-pressed={display.enhancedMode===mode} onClick={()=>change({enhancedMode:mode})}>
          {owned(({1:'RGB',2:'Semantic',4:'Turbo',5:'Quality'})[mode])}</button>)}
        {this.props.onFocusPointCloudScene && <button className="mly-text-action" type="button" aria-pressed={liveOn}
          disabled={!liveOn && !!liveBlocker} title={owned(liveHint || 'Live focus')} onClick={toggleLive}>{owned('Focus')}</button>}
      </div>;
    const completeArea=areaLoaded && !this.props.pointCloudLoading && !this.props.pointCloudIncomplete &&
      !catalog?.partial && !catalog?.entries.some(e=>e.status!=='loaded' && e.status!=='empty');
    const maximum=completeArea && unlimited;
    const coverageShortcut = page==='cloud-coverage' && !this.props.pointCloudPrevious && this.props.pointCloudScope &&
      <div className="mx-coverage-actions">
        {this.props.onMaxCoverage &&
          <div className="mx-help-row" style={{borderBlockStart:'1px solid var(--mly-theme-border)',paddingBlockStart:6}}><button className="mly-text-action mx-tier" type="button" data-max-coverage=""
            disabled={this.props.pointCloudLoading || maximum || this.props.canRestoreCoverage}
            onClick={this.props.onMaxCoverage}>
            <span>{this.context.t('cloudMaxArea')}</span>
            <small>{owned(maximum?'Already at max':completeArea?'Remove crop':'Load + show all')}</small>
          </button><CloudHelp note={owned('Surrounding area keeps your current extent. Max coverage also sets the extent to All. Other filters still apply.')}/></div>}
        {this.props.onMaxCoverage && this.props.canRestoreCoverage &&
          <button type="button" className="mly-text-action" disabled={this.props.pointCloudLoading}
            onClick={this.props.onMaxCoverage}>{this.context.t('cloudRestoreArea')}</button>}
      </div>;
    // Viewshed clears Measure and Sight on entry. Release it on the reverse
    // transition too, using its normal cleanup callback before the next tool.
    const switchPointer = (toggle?:()=>void) => isViewshedMode && toggle
      ? () => { onToggleViewshedMode?.(); toggle(); }
      : toggle;
    const resumeLabel = isLassoMode && this.props.lassoSelectionCount != null
      ? activeCloudTool + ' · ' + this.context.presentation.number(this.props.lassoSelectionCount)
      : activeCloudTool;
    const taskButton = (target: InfoBoxPage, activeTool?: React.ReactNode) => (
      <button className="mly-task-link" type="button" data-task-page={target} onClick={() => this.showPage(target)}>
        <span className="mly-task-caption"><span>{pageLabel(target)}</span>{activeTool && (page==='cloud' ? <span className="mx-nav-value">{activeTool}</span> :
          <small className="mly-cloud-active-tool">{activeTool}</small>)}</span><span className="mly-task-chevron" aria-hidden="true">›</span>
      </button>
    );

    const inCloud = page === 'cloud' || isCloudToolPage(page);
    const opened = this.state.detailsOpen;
    const resumeLasso = page === 'cloud-tools' && isLassoMode;
    const dismissLabel = imageId ? this.context.owned('View imagery') : this.context.t('uiClose');
    const caption = inCloud ? resumeLabel || labels.cloud :
      !hideInfoBox && address ? address : labels.home;
    const title = resumeLasso ? caption : page==='cloud-settings' ? owned('Settings') : pageLabel(page);
    const options=this.props.obstacles;
    const obstacleControls=options && <>
      <button type="button" className="mly-text-action" aria-pressed={options.enabled}
        disabled={!display.enhancedMode} onClick={()=>options.toggle(false)}>
        {owned('SfM obstacles')} · {owned(options.enabled?'On':'Off')}
      </button>
      <div className="mx-help-row">
        <button type="button" className="mly-text-action" disabled={!options.enabled}
          aria-pressed={options.objects} onClick={()=>options.toggle(true)}>
          {owned('Incl. street objects')} · {owned(options.objects?'On':'Off')}
        </button>
        <CloudHelp note={owned('Include transient street objects such as parked vehicles from capture date')}/>
      </div>
    </>;
    const obstacleRow=options && <div style={{display:'grid',gap:5,paddingBlock:isViewshedMode?'4px 0':'4px 8px'}}>
      {isViewshedMode && options.setRadius && <>
        {options.observerLabel && <small style={{display:'flex',justifyContent:'space-between',gap:6,flexWrap:'wrap'}}>
          <span>{owned('Observer')}</span><strong>{options.observerLabel}</strong>
        </small>}
        <button className="mly-text-action" type="button" disabled={!options.useImageObserver}
          onClick={options.useImageObserver} title={owned('Place observer 1.5 m above ground at the selected image')}>
          {owned('Use current image marker')}
        </button>
      </>}
      {isViewshedMode && options.setRadius ? <>
      <details open className="mx-visibility-settings">
        <summary style={{cursor:'pointer',paddingBlock:8,fontWeight:600}}>{owned('Analysis settings')}</summary>
        <div style={{display:'grid',gap:5}}>
        {options.setTarget && <>
          <small>{owned('Visibility target')}</small>
          <div role="group" aria-label={owned('Visibility target')} style={{display:'flex',gap:4}}>
            {['ground','eye','custom'].map((mode,i)=><button key={mode} type="button" className="mly-text-action"
              style={{flex:1,paddingInline:3}} aria-pressed={options.target===mode}
              onClick={()=>options.setTarget?.(mode)}>{owned(['Ground','Eye level','Custom'][i])}</button>)}
          </div>
          {options.target==='custom'?<label style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
            {owned('Height (m)')}
            <input type="number" min={0.1} max={10} step={0.1} style={{width:76}}
              defaultValue={options.customHeight} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}
              onBlur={e=>{
                const el=e.currentTarget;
                const h=Number.isFinite(el.valueAsNumber)?Math.min(10,Math.max(.1,el.valueAsNumber)):options.customHeight;
                el.value=String(h);options.setTarget?.('custom',h);
              }}/>
          </label>:<small>{options.target==='eye'?'1.5':'0.12'} m {owned('above ground')}</small>}
        </>}
        <div style={{display:'flex',alignItems:'center',gap:4}}><small>{owned('Radius')}</small><CloudHelp note={owned('The dashed blue line marks the viewshed radius.')}/></div>
        <div role="group" aria-label={owned('Radius')} style={{display:'flex',gap:4}}>
          {[50,80,120].map(radius=><button className="mly-text-action" type="button" key={radius} style={{flex:1}}
            aria-pressed={options.radius===radius} onClick={()=>options.setRadius?.(radius)}>{radius} m</button>)}
        </div>
        {obstacleControls}
        {options.setTarget && <>
          {options.enabled && <button type="button" className="mly-text-action" aria-pressed={!!options.bridgeTrees}
            title={owned('Bridge one metre gaps between tree voxels at the same height')} onClick={options.toggleTrees}>
            {owned('Vegetation')} · {owned(options.bridgeTrees?'Conservative':'Standard')}</button>}
        </>}
        </div>
      </details>
      <details open className="mx-visibility-results">
        <summary style={{cursor:'pointer',paddingBlock:8,fontWeight:600}}>{owned('Visibility results')}</summary>
        <div style={{display:'grid',gap:6}}>
        {!!options.groundCoverage && options.setCoverageMode && <>
          <div role="group" aria-label={owned('Ground overlay')} style={{display:'flex',gap:4}}>
            {[false,true].map(coverage=><button type="button" key={String(coverage)}
              className="mly-text-action" style={{flex:1}} aria-pressed={!!options.coverageMode===coverage}
              onClick={()=>options.setCoverageMode?.(coverage)}>
              {owned(coverage?'Coverage':'Visibility')}
            </button>)}
          </div>
          {options.coverageMode ?
            <small>{owned('Teal shows sampled ground, including blocked areas. Blue-gray marks gaps.')}</small> :
            <div className="mx-sfm-legend">
              <span aria-hidden="true" style={{width:9,height:9,borderRadius:2,background:'#7594ad'}}/>
              <small>{owned('No SfM samples')}</small>
              <CloudHelp note={owned('Blue-gray marks modeled visible ground with no local SfM samples. Unrecorded obstacles may block the view.')}/>
            </div>}
        </>}
        {!!options.groundCoverage && <VisibilitySummary title={owned('360° visibility')}
          values={[options.percent??0,options.groundCoverage-(options.percent??0)-(options.buildingPercent??0),
            options.buildingPercent??0,100-options.groundCoverage,...(options.visibleGapPercent==null?[]:[options.visibleGapPercent])]}/>}
        {options.toggleSector && <>
          <button type="button" className="mly-text-action" aria-pressed={!!options.showSector}
            onClick={options.toggleSector}>{owned(options.observerAtCurrentImage?'Show camera FOV':'Show viewing direction')} · {owned(options.showSector?'On':'Off')}</button>
        </>}
        {options.showSector && !!options.groundCoverage && <>
          <VisibilitySummary title={owned(options.observerAtCurrentImage?'Camera field of view':'Viewing direction')} bind={options.sectorRef}
            note={owned(options.observerAtCurrentImage
              ? 'Percentages describe the amber sector from the current image marker.'
              : 'The amber sector starts at the selected observer and follows the photo heading. Percentages are measured from the observer.')}/>
        </>}
        {!!options.groundCoverage && options.groundCoverage<100 && <small>{owned('Uncolored areas have insufficient elevation data.')}</small>}
        </div>
      </details>

      </> : obstacleControls}
      {options.progress ? <ViewshedProgress work={options.progress}/> :
        options.message && (!isViewshedMode || !options.groundCoverage) &&
        <small role="status" style={{background:'var(--mly-theme-control)',borderRadius:8,padding:'5px 8px',
          fontVariantNumeric:'tabular-nums',lineHeight:1.35}}>{options.message}</small>}
      {isViewshedMode && <details className="mx-viewshed-diagnostics" style={{borderTop:'1px solid var(--mly-theme-control)',marginTop:4}}>
        <summary style={{cursor:'pointer',paddingBlock:9,fontWeight:600}}>
          {owned('Advanced diagnostics')}
          {options.inspect && <small style={{marginInlineStart:8}}>{owned('Buildings on')}</small>}
        </summary>
        <div style={{display:'grid',gap:7,paddingBottom:5}}>
          {options.toggleInspect && <button type="button" className="mly-text-action"
            disabled={options.groundCoverage==null || !!options.progress}
            aria-pressed={!!options.inspect} onClick={options.toggleInspect}>{owned('Show analyzed buildings')}</button>}
          {options.inspect && <small style={{lineHeight:1.45}}>
            {owned('Scene highlights show whole buildings intersecting the radius. Purple shows modeled geometry. Orange shows approximate bounds.')}
          </small>}
          {options.toggleObserverLabel && <button type="button" className="mly-text-action" aria-pressed={options.showObserverLabel}
            onClick={options.toggleObserverLabel}>{owned('Photo observer label')} · {owned(options.showObserverLabel?'On':'Off')}</button>}
          {options.retry && <button className="mly-text-action" type="button"
            disabled={options.groundCoverage==null || !!options.progress}
            onClick={options.retry}>{owned('Refresh terrain and buildings')}</button>}
          {!!options.groundCoverage && options.message && !options.progress && <div style={{display:'grid',gap:3,lineHeight:1.4}}>
            <strong>{owned('Analysis data sources')}</strong>
            <small>{options.message}</small>
          </div>}
        </div>
      </details>}
    </div>;

    const togglePanel = () => this.setState(previous => ({detailsOpen:!previous.detailsOpen}),
      () => (this.panelToggleRef.current ?? this.panelRef.current?.querySelector<HTMLButtonElement>('.pc-reopen'))?.focus({preventScroll:true}));
    const point = this.props.renderPointDetails?.(opened ? undefined : () => {
      this.setState({detailsOpen:true},()=>{
        const viewport=this.scrollContainerRef.current;
        if (viewport) viewport.scrollTop=0;
        viewport?.querySelector<HTMLButtonElement>('.pc-expand')?.focus({preventScroll:true});
        this.checkOverflow();
      });
    });
    const backLabel=resumeLasso ? owned('Exit Lasso')+' · '+owned('Tools') : owned('Back')+' · '+pageLabel(parentPage);
    const back = () => {
      if (!resumeLasso || !onToggleLassoMode) return this.showPage(parentPage, page);
      if ((this.props.hasLassoDrawing || this.props.lassoSelectionCount!=null || this.props.lassoHistory?.length) &&
          !window.confirm(owned('Exit Lasso and clear the selection and drawing history?'))) return;
      onToggleLassoMode();
      if(this.scrollContainerRef.current) this.scrollContainerRef.current.scrollTop=0;
      this.taskBackRef.current?.focus({preventScroll:true});
    };
    return (
      <div ref={this.panelRef} data-inspector-page={page}
        data-short-menu={opened && !point && !this.state.wide && page==='home' || undefined}
        className={`mly-info-panel mx-inspector${opened ? " is-open" : ""}${this.state.wide ? " is-wide" : ""}`}
        onKeyDown={event => {
          if (event.defaultPrevented || event.key !== "Escape" || !opened || !event.currentTarget.contains(event.target as Node)) return;
          event.stopPropagation();
          if (page !== 'home') back();
          else togglePanel();
        }}
        dir={this.context.direction}
        style={infoPanelShellStyle(isOverflowing, this.context.direction)}
      >
        <style>{infoPanelResponsiveCss}{infoDetailsCss}{imageInformationCss}{coverageActionCss}{infoTaskNavigationCss}{inspectorWorkspaceCss}</style>
        {!opened && point ? point : <div className="mly-info-header">
          {opened && page !== 'home' && <button ref={this.taskBackRef} type="button" className="mx-back"
            aria-label={backLabel} title={backLabel} onClick={back}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M13 4l-6 6 6 6"/></svg>
          </button>}
          {opened && <strong title={title} className={resumeLasso ? "mx-lasso-title" : undefined} role={resumeLasso ? 'status' : undefined} aria-atomic={resumeLasso}>{title}</strong>}
          <button ref={this.panelToggleRef} type="button" className="mly-info-toggle"
            aria-expanded={opened} title={opened ? this.context.t('uiCloseImageDetailsAndTools') : inCloud || caption===labels.home ? caption : labels.home+' · '+caption}
            aria-label={opened ? dismissLabel : this.context.t('uiOpenImageDetailsAndTools')+' · '+caption}
            onClick={togglePanel}>
            <span className="mly-info-location">{opened ? dismissLabel : caption}</span>
            {!opened && <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.5"><path d="M2 8h12M8 2v12"/></svg>}
          </button>
          {!opened && resumeLasso && this.props.onUndoLasso &&
            <button type="button" className="mx-undo" onClick={this.props.onUndoLasso}
              title={this.context.owned('Undo')} aria-label={this.context.owned('Undo')}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d="M7 4L3 8l4 4M3 8h9a5 5 0 0 1 5 5v3"/>
              </svg>
            </button>}
          {opened && <button type="button" className="mly-info-width-toggle"
            aria-label={this.state.wide ? this.context.t('uiUseCompactPanelWidth') : this.context.t('uiWidenDetailsPanel')}
            title={this.state.wide ? this.context.t('uiCompactWidth') : this.context.t('uiWiderView')} aria-pressed={this.state.wide}
            onClick={() => this.setState(previous => ({ wide: !previous.wide }))}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
              <path d={this.state.wide ? "M1 8h5m-2-2 2 2-2 2m11-2h-5m2-2-2 2 2 2" : "M6 8H1m2-2L1 8l2 2m7-2h5m-2-2 2 2-2 2"}/>
            </svg>
          </button>}
        </div>}
        <div className="mly-info-body" hidden={!opened}>
        <div
          ref={this.scrollContainerRef}
          className="mly-info-scroll"
          tabIndex={0} role="region" aria-label={title}
          onScroll={this.checkOverflow}
          style={infoControlsViewportStyle(isOverflowing)}
        >
          {opened && point}
          {/* STATUS CARD */}
          {page === 'home' && !hideInfoBox && (
            <div
              className="info-box"
              style={infoStatusCardStyle}
            >
              <div className="mly-info-quick" role="group" aria-label={this.context.t('uiImageActions')}>
                {!hideCoverageAnalysis && <button className="mly-text-action" type="button" aria-label={this.context.t('uiColorCoverageByQuality')} aria-pressed={!!qualityViewActive} title={this.context.t('uiColorCoverageByQuality')} onClick={onToggleQualityView}><span className="mly-quick-label">{this.context.t('uiQuality')}</span><span className="mly-quick-state" aria-hidden="true"/></button>}
                {imageId && <button className="mly-text-action mly-quick-nearby" type="button" aria-label={this.context.t('uiNearbyImages')} aria-expanded={!!nearbyStripOpen} title={this.context.t('uiNearbyImages')} onClick={onToggleNearbyStrip}><span className="mly-quick-label">{this.context.t('uiNearby')}</span><span className="mly-quick-count">{nearbyLoading ? "…" : nearbyCount || ""}</span></button>}
                <button className="mly-text-action" type="button" aria-label={isAnnotationMode ? this.context.t('uiStopAddingNotes') : this.context.t('uiAddNote')} aria-pressed={!!isAnnotationMode} onClick={onToggleAnnotationMode}>{isAnnotationMode ? this.context.t('uiFinishNote') : this.context.t('uiNote')}</button>
                <button className="mly-text-action" type="button" aria-label={this.context.t('uiViewNotes')} aria-expanded={!!fieldNotesListOpen} onClick={onToggleFieldNotesList}> {this.context.t('uiNotes')} <span className="mly-quick-count">{fieldNotesCount || ""}</span></button>
              </div>

              {!hideCoverageAnalysis && <QualityToolsSection hideToggle qualityLayers={this.props.qualityLayers} onQualityLayerToggle={this.props.onQualityLayerToggle} qualityViewType={this.props.qualityViewType} currentZoom={currentZoom} jimuMapViewZoom={jimuMapViewZoom} qualityViewActive={qualityViewActive} onToggleQualityView={onToggleQualityView} selectedQualityBand={selectedQualityBand} onQualityLegendClick={onQualityLegendClick} />}

              {/* Turbo year legend */}
              {turboModeActive && turboColorByDate && turboYearLegend && turboYearLegend.length > 0 && (
                <CoverageYearLegend turboYearLegend={turboYearLegend} selectedTurboYear={selectedTurboYear} onYearLegendClick={onYearLegendClick} />
              )}
            </div>
          )}

          {page === 'home' && <nav className="mly-task-list mly-home-tasks" aria-label={labels.home}>
            {activeCloudTool && taskButton('cloud-tools', resumeLabel)}
            {hasImageInfo && taskButton('image-info')}
            {hasDetections && taskButton('details')}
            {hasCoverage && taskButton('coverage')}
            {canPlanRoute && taskButton('route')}
            {hasCloud && taskButton('cloud')}
            {hasScene && taskButton('scene')}
          </nav>}

          {page === 'details' && <section className="mly-task-content mly-info-more" aria-label={labels.details}>


          <div ref={this.detectionControlsRef} className="mly-info-detection-actions" style={{display:"grid",gap:4,minWidth:0,paddingInline:4,paddingBottom:4,boxSizing:"border-box"}}>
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

          </section>}

          {imageInformationPage && (!this.props.imageInformationHost || !imageId ?
            <div className="info-box"><StatusSummary currentImg={currentImg} currentZoom={currentZoom}
              jimuMapViewZoom={jimuMapViewZoom} address={address} onCopyCoordinates={this.props.onCopyCoordinates}/></div> :
            <ImageInformationSection
            address={address} sequencePosition={currentImg} imageId={imageId}
            onCopyCoordinates={this.props.onCopyCoordinates}
            host={this.props.imageInformationHost}
            viewer={this.props.imageInformationViewer}
            mapView={this.props.imageInformationMapView}
            page={imageInformationPage}
            active={this.state.detailsOpen && this.props.imageInformationActive !== false}
            renderPageLink={taskButton}
          />)}

          {page === 'coverage' && (
            <section className="mly-info-coverage" aria-label={this.context.t('uiStreetCoverage')}>
              {showCoverageTrigger && <CoverageAnalysisTrigger coverageAnalysisOfferRegion={this.props.coverageAnalysisOfferRegion} onRunRegionalCoverageAnalysis={this.props.onRunRegionalCoverageAnalysis} coverageAnalysisOfferSmallerArea={this.props.coverageAnalysisOfferSmallerArea} onRunSmallerCoverageAnalysis={this.props.onRunSmallerCoverageAnalysis} coverageAnalysisMeter={coverageAnalysisMeter} currentZoom={currentZoom} jimuMapViewZoom={jimuMapViewZoom} turboPointsAvailable={turboPointsAvailable} coverageAnalysisLoading={coverageAnalysisLoading} coverageResult={coverageResult} onRunCoverageAnalysis={onRunCoverageAnalysis} turboMinZoom={turboMinZoom} />}
              {(coverageAnalysisLoading || coverageResult) && (
                <CoverageAnalysisResults hiddenCoverageTiers={this.props.hiddenCoverageTiers} onToggleCoverageTier={this.props.onToggleCoverageTier} onRetryFailedCoverageTiles={this.props.onRetryFailedCoverageTiles} coverageAnalysisLoading={coverageAnalysisLoading} coverageAnalysisProgress={coverageAnalysisProgress} coverageAnalysisMeter={coverageAnalysisMeter} onCancelCoverageAnalysis={onCancelCoverageAnalysis} coverageResult={coverageResult} coverageSegmentsVisible={coverageSegmentsVisible} onToggleCoverageSegments={onToggleCoverageSegments} />
              )}
              {canPlanRoute && taskButton('route')}
              {coverageResult && !coverageAnalysisLoading && (
                <button className="mly-text-action mly-compact-action mly-coverage-clear" type="button" onClick={() => {
                  this.taskBackRef.current?.focus({ preventScroll: true });
                  const viewport = this.scrollContainerRef.current;
                  if (viewport) viewport.scrollTop = 0;
                  onDismissCoverageResult();
                }}>{this.context.t('uiDismissStreetCoverageResults')}</button>
              )}
            </section>
          )}

          {page === 'route' && <section className="mly-task-content mly-info-route" aria-label={labels.route}>
            <RouteControls hideHeading routePreviewHost={this.props.routePreviewHost} runtimeRoutingEngine={runtimeRoutingEngine} isGeneratingRoute={isGeneratingRoute} onChangeRuntimeRoutingEngine={onChangeRuntimeRoutingEngine} runtimeTravelMode={runtimeTravelMode} onChangeRuntimeTravelMode={onChangeRuntimeTravelMode} travelModeAvailability={travelModeAvailability} routeData={routeData} routePickMode={routePickMode} onSetRoutePickMode={onSetRoutePickMode} routeStartPoint={routeStartPoint} routeEndPoint={routeEndPoint} onResetRoutePoints={onResetRoutePoints} routeSpareMinutes={routeSpareMinutes} onChangeSpareMinutes={onChangeSpareMinutes} onGenerateRoute={onGenerateRoute} routeGenerationProgress={routeGenerationProgress} onDownloadRouteGPX={onDownloadRouteGPX} />
          </section>}

          {page === 'cloud-display' && change && <section className="mly-task-content mly-info-point-cloud mly-cloud-compact" aria-label={labels['cloud-display']}>
            <div className="mly-cloud-display">
              <div className="mly-cloud-target" role="group" aria-label={labels['cloud-display']}>
                {(['photo','scene','both'] as const).map(target =>
                  <button className="mly-text-action" key={target} type="button" aria-pressed={display.target===target}
                    onClick={()=>change({target,comparing:false})}>
                    {target==='photo' ? this.context.t('cloudPhoto') : target==='scene' ? '3D' : this.context.t('cloudBoth')}
                  </button>)}
              </div>
              {groundStatus}
              {!!display.enhancedMode && <SliceStatus control={this.props.tomography} height={!!display.hagRange} clear={()=>change({hagRange:undefined})}/>}
              {ENABLE_ENHANCED_POINT_CLOUD && <div className="mx-cloud-field">
                <div className="mx-cloud-caption">{this.context.owned('Rendering')}
                <CloudHelp note={display.enhancedMode ? this.context.owned(display.enhancedMode===5 ? 'Estimated from local point density and neighboring voxels. RGB while loading or unavailable.' : 'Estimated classes and height above ground. RGB while loading or unavailable.')+' '+this.context.owned('Requires WebGL2. Unsupported views keep original colors.') : this.context.owned('Original renderer and color controls.')}/>
                </div>
                <select aria-label={this.context.owned('Rendering')} value={display.enhancedMode ?? 0}
                  onChange={e=>change({enhancedMode:Number(e.currentTarget.value) as 0|1|2|3|4|5})}>
                  {rendering.slice(1).map((label,index)=>
                    <option key={index+1} value={index+1}>{owned(label)}</option>)}
                  <optgroup label={owned('Compatibility')}>
                    <option value="0">{owned(rendering[0])}</option>
                  </optgroup>
                </select>
              </div>}
              {ENABLE_ENHANCED_POINT_CLOUD && display.enhancedMode===5 && <div>
                <div className="mly-cloud-ramp" style={{background:'linear-gradient(to right,#ec354e 20%,#f09e0c 30% 60%,#009384 70%)'}}/>
                <div dir="ltr" style={{display:'flex',justifyContent:'space-between',gap:4}}>
                  <small>{this.context.owned('Sparse / Low')}</small>
                  <small>{this.context.owned('Dense / High')}</small>
                </div>
              </div>}
              {ENABLE_ENHANCED_POINT_CLOUD && display.enhancedMode ? <>
                {display.enhancedMode===4 && <div>
                  <div className="mly-cloud-ramp" style={{background:'linear-gradient(to right,#30123b,#4685fa,#1ae4b6,#a4fc3c,#faba39,#e3440a,#7a0403)'}}/>
                  <div dir="ltr" style={{display:'flex',justifyContent:'space-between'}}><span>0 m</span><span>≥ 15 m</span></div>
                </div>}
                {display.enhancedMode===3 && <div>
                  <small>{this.context.owned('Height above ground (m)')}</small>
                  <div className="mly-cloud-ramp" style={{background:'linear-gradient(to right,#440154,#414487,#2a788e,#22a884,#7ad151,#fde725)'}}/>
                  <div dir="ltr" style={{display:'flex',justifyContent:'space-between'}}><span>≤ −0.5</span><span>≥ 15</span></div>
                </div>}
              </> : <>
              <label>{this.context.t('appColorMode')}
                <select value={pointCloudColorMode} onChange={e=>change({},e.currentTarget.value as CloudColor)}>
                  <option value="rgb">{this.context.t('appTrueRgb')}</option>
                  <option value="local">{this.context.owned('Height above local ground')}</option>
                  <option value="elevation">{this.context.owned('Height Classification')}</option>
                  <option value="distance">{this.context.t('cloudDistance')}</option>
                  <option value="source">{this.context.t('appSource')}</option>
                  <option value="mono">{this.context.t('cloudMono')}</option>
                </select>
              </label>
              {(pointCloudColorMode === 'elevation' || pointCloudColorMode === 'local') && <PointCloudElevationLegend local={pointCloudColorMode==='local'} />}
              {pointCloudColorMode === 'distance' && <div>
                <div dir="ltr" className="mly-cloud-ramp" style={{background:'linear-gradient(to right,' + cloudDistances.map(d=>d.color+' '+d.value+'%').join(',') + ')'}}/>
                <div dir="ltr" style={{display:'flex',justifyContent:'space-between'}}><span>0 m</span><span>100+ m</span></div>
              </div>}
              {pointCloudColorMode === 'source' && <details>
                <summary>{this.context.t('appSource')}</summary>
                {([['capture','Selected capture'],['sequence','Same sequence'],['component','Same connected component'],['nearby','Nearby capture']] as const).map(([key,label])=>
                  <div key={key}><span aria-hidden="true" className="mly-cloud-swatch" style={{background:cloudRoles[key]}}/>{this.context.owned(label)}</div>)}
              </details>}
              </>}
              <label>{this.context.t('cloudSize')} <bdi>{display.size}×</bdi>
                <input type="range" min={1} max={5} step={1} value={display.size}
                  onChange={e=>change({size:e.currentTarget.valueAsNumber})}/>
              </label>
              <label>{this.context.t('cloudOpacity')} <bdi>{display.opacity}%</bdi>
                <input type="range" min={10} max={100} step={5} value={display.opacity}
                  onChange={e=>change({opacity:e.currentTarget.valueAsNumber})}/>
              </label>
              {ENABLE_ENHANCED_POINT_CLOUD && this.props.objectForms && <>
                <div className="mx-help-row">
                  <button type="button" className="mly-text-action" role="switch"
                    disabled={!display.enhancedMode || !this.props.cloudGpu || display.target==='photo'}
                    aria-checked={this.props.objectForms.enabled && !!display.enhancedMode}
                    style={{...getCloudAdaptiveButtonStyle(this.props.objectForms.enabled),width:'100%'}}
                    onClick={()=>this.props.objectForms?.toggle()}>
                    {this.context.owned('Tree crowns (3D)')}
                    <span>{this.context.owned(this.props.objectForms.enabled && display.enhancedMode?'On':'Off')}</span>
                  </button>
                  <CloudHelp note={owned('Select a crown to inspect its estimated height. Full, Dim and Hide control points in both the scene and the photo.')}/>
                </div>
                {this.props.objectForms.active && <div role="group" aria-label={this.context.owned('Cloud visibility in the scene and photo')}
                  style={{display:'flex',alignItems:'center',gap:4,marginBottom:4}}>
                  <small>{owned('Cloud')}</small>
                  {(['full','dim','hide'] as const).map(mode=>{
                    const pressed=this.props.objectForms?.cloudMode===mode;
                    return <button key={mode} type="button" aria-pressed={pressed} className="mly-text-action"
                      style={{...getCloudAdaptiveButtonStyle(pressed),flex:1,width:'auto',justifyContent:'center'}}
                      onClick={()=>this.props.objectForms?.setCloudMode(mode)}>
                      {owned(mode==='full'?'Full':mode==='dim'?'Dim':'Hide')}
                    </button>;
                  })}
                </div>}
                <small>{!display.enhancedMode || !this.props.cloudGpu || display.target==='photo'
                  ?this.context.owned('Requires enhanced 3D GPU rendering.')
                  :this.props.objectForms.enabled && (!this.props.objectForms.active?this.context.owned('Paused'):
                    this.props.objectForms.selected?this.props.objectForms.label(this.props.objectForms.selected):
                    this.props.objectForms.rows.length?this.props.objectForms.boxes.length/12+' '+this.context.owned('tree candidates'):
                    this.context.owned('Waiting for 3D classification'))}</small>
                {this.props.objectForms.active && !!this.props.objectForms.rows.length && <details style={{marginBlock:6,fontSize:'0.85em'}}>
                  <summary style={{cursor:'pointer'}}>{owned('Cloud source')}</summary>
                  <div>{owned('Photo ID')} · {this.props.imageId}</div>
                  <div>{owned('Source ID')} · {this.props.pointCloudSourceImageId ?? '—'}</div>
                  <div>{owned('Coverage')} · {this.props.pointCloudScope ?? '—'}</div>
                  <div>{owned('Corridor points')} · {this.props.pointCloudCorridorPointCount}</div>
                  <div>{owned('Classification rows')} · {this.props.objectForms.rows.length}</div>
                  <div>{owned('Tree candidates')} · {this.props.objectForms.boxes.length/12}</div>
                  {this.props.pointCloudScope==='capture' && this.props.onRetryPointCloud &&
                    <button type="button" className="mly-text-action" onClick={this.props.onRetryPointCloud}>{owned('Reload current capture')}</button>}
                </details>}
                {!!this.props.objectForms.selected && this.props.objectForms.active && (() => {
                  const checks=this.props.objectForms?.diagnostics?.();
                  return checks?.length ? <details style={{marginBlock:6,fontSize:'0.85em'}}>
                    <summary style={{cursor:'pointer'}}>{this.context.owned('Advanced diagnostics')}</summary>
                    {checks.map(([name,value])=><div key={name} style={{display:'grid',gridTemplateColumns:'1fr 1.25fr',gap:6,marginTop:4,overflowWrap:'anywhere'}}>
                      <span>{this.context.owned(name)}</span><bdi style={{textAlign:'end'}}>{value}</bdi>
                    </div>)}
                  </details> : null;
                })()}
                {!!this.props.objectForms.selected && this.props.objectForms.active &&
                  <button type="button" className="mly-text-action" onClick={this.props.frameObject}>{this.context.owned('Frame in photo')}</button>}
              </>}
              {ENABLE_ENHANCED_POINT_CLOUD && !!display.enhancedMode && display.target!=='scene' && <>
                <div className="mx-help-row">
                  <button type="button" className="mly-text-action" role="switch" aria-checked={!!display.photoContrast}
                    style={{...getCloudAdaptiveButtonStyle(display.photoContrast),width:'100%'}}
                    onClick={()=>change({photoContrast:!display.photoContrast})}>
                    {this.context.owned('Photo contrast')}
                    <span aria-hidden="true" style={getCloudAdaptiveTrackStyle(display.photoContrast)}>
                      <span style={getCloudAdaptiveThumbStyle(display.photoContrast)}/>
                    </span>
                  </button>
                  <CloudHelp note={owned('Dims the photo behind the points to make them easier to see. Use Background dimming to adjust the effect.')}/>
                </div>
                {display.photoContrast && <label>{this.context.owned('Background dimming')} <bdi>{display.photoDim ?? 25}%</bdi>
                  <input type="range" min={0} max={70} step={5} value={display.photoDim ?? 25}
                    onChange={e=>change({photoDim:e.currentTarget.valueAsNumber})}/>
                </label>}
              </>}
            <div className="mx-adaptive"><PointCloudAdaptiveControl cloudGpu={this.props.cloudGpu} count={this.props.pointCloudCorridorPointCount ?? 0}
              paused={!!(this.props.pointCloudSceneFocus || isMeasureMode || isLassoMode || isSightMode || isViewshedMode)}
              pointCloudAdaptive={this.props.pointCloudAdaptive} onPointCloudAdaptiveChange={this.props.onPointCloudAdaptiveChange} />
              <CloudHelp note={owned('Reduces the number of points drawn during navigation to target 60 FPS. Full detail returns at rest.')}/>
            </div>
              <div className="mx-cloud-actions">
                <div>
              <button className="mly-text-action" type="button" disabled={display.target==='photo' || display.comparing || this.props.pointCloudPrevious}
                onClick={this.props.frameCloud}>{this.context.t('cloudFrame')}</button>
                {ENABLE_ENHANCED_POINT_CLOUD && !!display.enhancedMode && (
                  <button className="mly-text-action" type="button" aria-label={this.context.owned('Replay scan')}
                    title={this.context.owned('Replay scan')} style={{padding:0,minWidth:0}}
                    disabled={!display.enhancedMode || !this.props.replayScan || !!scanBlocker}
                    onClick={this.props.replayScan}>
                    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 4v6h6M3.5 10a9 9 0 1 1 1 7"/>
                    </svg>
                  </button>
                )}</div>
              <button className="mly-text-action" type="button" aria-pressed={display.comparing} onClick={()=>change({comparing:!display.comparing})}>
                {display.comparing ? this.context.t('cloudRestore') : this.context.t('cloudCompare')}
              </button>
              <button className="mly-text-action" type="button" onClick={()=>{if(this.props.objectForms?.enabled)this.props.objectForms.toggle();this.props.tomography?.reset();change({...CLOUD_DEFAULT,scanOnModeChange:false,nearGround:false,enhancedMode:ENABLE_ENHANCED_POINT_CLOUD ? 1 : 0,photoContrast:false,photoDim:25,hiddenClasses:0,dimGround:false,hideSky:true,hagRange:undefined,edlStrength:1.5,edlRadius:2},'rgb');this.props.onPointCloudAdaptiveChange?.(false);}}>
                {this.context.t('cloudReset')}
              </button>
              </div>
              {ENABLE_ENHANCED_POINT_CLOUD && !!display.enhancedMode && <>
                <details className="mx-cloud-fold" key={display.enhancedMode===2?'semantic':'classes'} open={display.enhancedMode===2}>
                  <summary>{this.context.owned('Classes & Noise')}
                    <bdi>{[1,2,3,4].filter(id=>!((display.hiddenClasses??0)&(1<<id))).length+Number(display.hideSky!==false)+Number(!!display.dimGround)}/6 {this.context.owned('active')}</bdi>
                  </summary>
                <div role="group" aria-label={this.context.owned('Visible classes')} style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:5}}>
                  {(['Trees','Buildings','Ground','Objects','Hide sky noise','Dim ground'] as const).map((name,i)=>{
                    const bit=1<<[3,2,1,4,0,0][i];
                    const active=i===4 ? display.hideSky!==false : i===5 ? !!display.dimGround : !((display.hiddenClasses??0)&bit);
                    return <button type="button" key={name} className="mly-text-action" aria-pressed={active}
                      style={{borderRadius:18,minHeight:34,padding:'4px 6px',fontSize:'0.85em',whiteSpace:'normal'}}
                      onClick={()=>change(i===4?{hideSky:!active}:i===5?{dimGround:!active}:{hiddenClasses:(display.hiddenClasses??0)^bit})}>
                      {active && <span aria-hidden="true">✓ </span>}{this.context.owned(name)}
                    </button>;
                  })}
                </div>
                </details>
                <details className="mx-cloud-fold">
                  <summary>{this.context.owned('Lighting & Scan')}
                    <bdi>{display.target!=='photo' && this.props.cloudGpu && 'EDL '+(display.edlStrength??1.5).toFixed(1)+' · '}
                      {this.context.owned(display.scanMode==='off'?'Off':display.scanMode==='load'?'On load':'Auto')}</bdi>
                  </summary>
                  <div className="mly-cloud-display">
                {display.target!=='photo' && (this.props.cloudGpu ? <>
                <label>{this.context.owned('3D EDL strength')} <bdi>{(display.edlStrength ?? 1.5).toFixed(1)}</bdi>
                  <input type="range" min={0} max={4} step={0.1} value={display.edlStrength ?? 1.5}
                    onChange={e=>change({edlStrength:e.currentTarget.valueAsNumber})}/>
                </label>
                <div className="mx-cloud-field">
                  <div className="mx-cloud-caption">{this.context.owned('EDL radius')}
                  <CloudHelp note={this.context.owned('Radius sets the pixel distance for depth shading in 3D. Larger values spread shading across wider gaps. Requires WebGL2.')}/>
                    <bdi>{display.edlRadius ?? 2} px</bdi>
                  </div>
                  <input aria-label={this.context.owned('EDL radius')} type="range" min={1} max={5} step={1}
                    disabled={display.edlStrength===0} value={display.edlRadius ?? 2}
                    onChange={e=>change({edlRadius:e.currentTarget.valueAsNumber})}/>
                </div>
                </> : <small>{this.context.owned('Select GPU under Performance to enable 3D lighting.')}</small>)}
                <div className="mx-cloud-field" role="group" aria-label={this.context.owned('Scan reveal')}>
                  <div className="mx-cloud-caption">{this.context.owned('Scan reveal')}
                    <CloudHelp note={this.context.owned('On load previews the scan and repeats it for new clouds. Automatic also scans after Frame cloud and when leaving Legacy. Use Replay for a manual scan.')}/>
                  </div>
                <div style={{display:'grid',gridTemplateColumns:'minmax(0,.7fr) minmax(0,1.1fr) minmax(0,1.45fr)',gap:3}}>
                  {(['off','load','auto'] as const).map((mode,i)=>
                    <button key={mode} className="mly-text-action" type="button" disabled={!display.enhancedMode}
                      style={{padding:'5px 2px',minWidth:0,minHeight:36,whiteSpace:'normal',overflowWrap:'anywhere',fontSize:'.8rem'}}
                      aria-pressed={(display.scanMode ?? 'auto')===mode}
                      onClick={()=>{if((display.scanMode ?? 'auto')!==mode)change({scanMode:mode});}}>
                      {this.context.owned(['Off','On load','Automatic'][i])}
                    </button>)}
                </div>
                <button type="button" className="mly-text-action" role="switch"
                  aria-checked={!!display.scanOnModeChange} disabled={display.scanMode==='off' || !!scanBlocker}
                  onClick={()=>change({scanOnModeChange:!display.scanOnModeChange})}>
                  {owned('Replay on mode change')} · {owned(display.scanOnModeChange && display.scanMode!=='off'?'On':'Off')}
                </button>
                {scanBlocker && <small role="status">{this.context.owned(scanBlocker)}</small>}
                </div>
                  </div>
                </details>
              </>}
              {this.props.sampleCloudMotion && display.target!=='photo' && !display.comparing &&
                <MotionCheck rendererHealth={this.props.rendererHealth} cloudAuto={this.props.cloudAuto} cloudGpu={this.props.cloudGpu} changeCloudGpu={this.props.changeCloudGpu} key={this.props.inspectPhotoImage} sample={this.props.sampleCloudMotion}/>}
            </div>
          </section>}

          {page === 'cloud-area' && <section className="mly-task-content mly-info-point-cloud mly-cloud-compact" aria-label={labels['cloud-area']}>
            <PointCloudCorridorControls
              cloudArea={area}
              onCloudAreaChange={this.props.onCloudAreaChange}
              pointCloudCorridorPointCount={this.props.pointCloudCorridorPointCount}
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
              onLengthDragChange={value => {
                this.setState({sliderDragValue:value});
                this.props.onGuidePreview?.('length',value);
              }}
              onWidthDragChange={value => {
                this.setState({sliderDragWidthValue:value});
                this.props.onGuidePreview?.('width',value);
              }}
            />
            {change && <CloudHeightFilter key={display.heightRange?.join(':') ?? 'all'} range={display.heightRange}
              change={change} ground={this.props.pointCloudGroundMode}/>}
            {this.props.onToggleCloudGround && <div className="mx-help-row">
              <button type="button" className="mly-text-action mly-cloud-shortcut-switch" role="switch"
                aria-checked={groundOn} disabled={groundBlocked && !groundOn}
                aria-keyshortcuts={this.props.cloudShortcutsDisabled ? undefined : 'X'} onClick={this.props.onToggleCloudGround}>
                <span>{groundName}</span><bdi>{owned(groundOn?'On':'Off')}</bdi>
              </button>
              <CloudHelp note={owned(groundBlocked?'Choose Photo or enable GPU under Performance.':display.enhancedMode ?
                'Shows points below 1.5 m above estimated local ground. Other filters still apply.' :
                'Shows points below 1.5 m relative to the estimated cloud floor.')}/>
            </div>}
            {this.props.pointCloudSummary && !this.props.pointCloudPrevious &&
              <div className="mx-area-coverage-link" style={{paddingBlockStart:10}}>
                {taskButton('cloud-coverage',catalog?.entries.length ?
                  <bdi>{catalog.entries.filter(entry=>entry.status==='loaded').length}/{catalog.entries.length}</bdi> : undefined)}
              </div>}
          </section>}

          {page === 'cloud-focus' && <section className="mly-task-content mly-info-point-cloud mly-cloud-compact" aria-label={labels['cloud-focus']}>
            <div className="mly-cloud-tools mly-cloud-focus-actions">
              {ENABLE_ENHANCED_POINT_CLOUD && change && <>
                <div style={{display:'grid',gap:6,gridColumn:'1 / -1',minWidth:0}}>
                  <button type="button" className="mly-text-action"
                    data-live-primary=""
                    disabled={!liveOn && !!liveBlocker} aria-pressed={liveOn}
                    onClick={toggleLive}>
                    {owned('Live focus')} · {owned(liveOn?'On':'Off')}
                    <small>{owned('Real-time GPU spotlight synced with camera')}</small>
                  </button>
                  {liveHint && (liveOn || liveBlocker || health?.reason) && <small role="status">{owned(liveHint)}</small>}
                </div>
                {liveOn && <>
                    <div style={{display:'flex',gap:4}}>
                      {(['spotlight','isolate'] as const).map(style=><button type="button" className="mly-text-action" key={style}
                        aria-pressed={(display.focusStyle ?? 'spotlight')===style} onClick={()=>change({focusStyle:style})}>
                        {this.context.owned(style==='spotlight'?'Spotlight':'Isolate')}</button>)}
                    </div>
                    {!liveHint && <span role="status">{this.context.owned('Live GPU focus')}</span>}
                    <button type="button" className="mly-text-action" aria-pressed={!!display.chaseCamera}
                      onClick={()=>change({chaseCamera:!display.chaseCamera})}>{this.context.owned('Chase camera (3D)')}</button>
                  </>}
                {display.liveFocus && !this.props.pointCloudSceneFocus && <button type="button" className="mly-text-action"
                  onClick={this.props.onClearPointCloudSceneFocus}>{this.context.owned('Clear Scene Focus')}</button>}
              </>}
              <div className="mly-focus-row">
                <button className="mly-text-action mx-snapshot" type="button"
                  disabled={!!this.props.pointCloudPrevious}
                  title={this.context.t('cloudFocusHelp')}
                  onClick={() => this.props.onFocusPointCloudScene?.("photo")}>
                  {owned("Snapshot Photo View")}
                </button>
                <CloudHelp note={this.context.t('cloudFocusHelp')}/>
              </div>
              {this.props.pointCloudSceneFocus && <>
                <span role="status" style={{ fontSize: 10, overflowWrap: "anywhere" }}>
                  {this.props.pointCloudSceneFocus.pending ? this.context.t('appWorkspaceUpdatingResults') : this.context.owned("{value0} points in focus", { value0: this.context.presentation.number(this.props.pointCloudSceneFocus.count) })}
                </span>
                {this.props.pointCloudSceneFocus.mode === 'photo' && !this.props.pointCloudSceneFocus.pending &&
                  this.props.pointCloudSceneFocus.count === this.props.pointCloudCorridorPointCount &&
                  <p role="status" className="mly-drilldown-action-help">{this.context.t('cloudAllInFrame')}</p>}
                <button className="mly-text-action" type="button" onClick={this.props.onClearPointCloudSceneFocus}>
                  {this.context.owned("Clear Scene Focus")}
                </button>
              </>}
            </div>
          </section>}

          {page === 'cloud-tools' && <section className="mly-task-content mly-info-point-cloud mly-cloud-tools-page" aria-label={labels['cloud-tools']}>

            <div className="mly-cloud-tools mly-cloud-tool-list">
              {isLassoMode ? <LassoWorkspace tools={this.props} visible={this.state.detailsOpen} canIsolate={!!canIsolate}
                selectionIsolated={selectionIsolated} depth={lassoDepth && this.renderLassoDepth(lassoDepth)}/> :
                <React.Fragment>
                  {!activeCloudTool && !this.props.pointCloudLoading && !this.props.pointCloudPrevious &&
                    display.target !== 'scene' && !display.comparing && this.props.inspectPhotoHost && this.props.inspectPhotoPoint &&
                    <PhotoPointTool key={this.props.inspectPhotoImage} host={this.props.inspectPhotoHost} pick={this.props.inspectPhotoPoint}/>}
                  <PointCloudLassoTools isLassoMode={isLassoMode} onToggleLassoMode={onToggleLassoMode} onClearLasso={onClearLasso}
                    hasLassoDrawing={this.props.hasLassoDrawing} lassoSelectionCount={this.props.lassoSelectionCount} />
                  <PointCloudMeasureTools onMeasurementFile={this.props.onMeasurementFile} measurementEdit={this.props.measurementEdit} onMeasurementAction={this.props.onMeasurementAction}
                    measurementRows={this.props.measurementRows} measurementUnit={this.props.measurementUnit}
                    onMeasurementUnit={this.props.onMeasurementUnit} isMeasureMode={isMeasureMode} measurePoints={measurePoints} onToggleMeasureMode={switchPointer(onToggleMeasureMode)} onClearMeasurement={onClearMeasurement} >
                  {isMeasureMode && !isLassoMode && !this.props.pointCloudLoading && !this.props.pointCloudPrevious &&
                    display.target !== 'scene' && !display.comparing && display.opacity !== 0 &&
                    this.props.inspectPhotoHost && this.props.measurePhotoPoint &&
                    <PhotoPointTool measuring key={this.props.inspectPhotoImage} revision={this.props.measurementEdit?.revision}
                      host={this.props.inspectPhotoHost} pick={this.props.measurePhotoPoint}/>}
                  <div className="mx-help-row"><span>{owned('Measurement accuracy')}</span>
                    <CloudHelp note={owned('Approximate measurements from reconstructed points.')}/>
                  </div>
                  </PointCloudMeasureTools>
                  <PointCloudSightTools isSightMode={isSightMode} sightObserver={sightObserver} sightTargets={sightTargets} onToggleSightMode={switchPointer(onToggleSightMode)} onClearSight={onClearSight} />
                  {isSightMode && obstacleRow}
                  <PointCloudViewshedTools placed={!!options?.observerLabel || options?.groundCoverage!=null} isViewshedMode={isViewshedMode} onToggleViewshedMode={onToggleViewshedMode} onClearViewshed={onClearViewshed}>{obstacleRow}</PointCloudViewshedTools>
            {ENABLE_ENHANCED_POINT_CLOUD && change && !activeCloudTool && !isLassoMode &&
              <SpatialSlicing control={this.props.tomography} height={!!display.hagRange}>
              {ENABLE_ENHANCED_POINT_CLOUD && this.props.tomography &&
                <TomographyControls control={this.props.tomography} blocked={
                  !display.enhancedMode ? 'Choose an enhanced rendering mode to enable slicing.' :
                  display.target!=='photo' && !this.props.cloudGpu ? 'Select GPU under Performance or switch to Photo.' :
                  !pointCloudVisible ? 'Load a point cloud first.' : ''}>
                  <SliceSummary control={this.props.tomography} display={display} image={this.props.imageId} rows={this.props.pointCloudCorridorPointCount}/>
                </TomographyControls>}
                {!!display.enhancedMode && <>
                <button className="mly-text-action" type="button" aria-pressed={!!display.hagRange}
                  onClick={()=>change({hagRange:display.hagRange?undefined:[0,35]})}>
                  {this.context.owned('Height above local ground (HAG, m)')} <bdi>{display.hagRange?.join(' – ') ?? this.context.owned('Off')}</bdi>
                </button>
                {display.hagRange && (['Minimum','Maximum'] as const).map((label,i)=>
                  <label key={label}>{this.context.owned(label)} <bdi>{display.hagRange![i]} m</bdi>
                    <input type="range" min={0} max={35} step={.1} value={display.hagRange![i]}
                      onChange={e=>{
                        const [lo,hi]=display.hagRange!,v=e.currentTarget.valueAsNumber;
                        change({hagRange:i?[lo,Math.max(lo,v)]:[Math.min(v,hi),hi]});
                      }}/>
                  </label>)}
                </>}
              </SpatialSlicing>}
                </React.Fragment>}
            </div>
          </section>}

          {page === 'cloud-settings' && <section className="mly-task-content mly-info-point-cloud mly-cloud-settings" aria-label={labels['cloud-settings']}>
            <PointCloudCalibrationControls
              showCalibrationPanel={showCalibrationPanel}
              nudgeStep={nudgeStep}
              onToggleCalibrationPanel={onToggleCalibrationPanel}
              onJoystickNudge={onJoystickNudge}
              onResetCalibration={onResetCalibration}
              onSetNudgeStep={onSetNudgeStep}
            />
            <PointCloudExportControls
              format={this.state.pointCloudExportFormat || "csv"}
              onFormatChange={format => this.setState({ pointCloudExportFormat: format })}
              pointCloudExportLoading={this.props.pointCloudExportLoading}
              onDownloadPointCloud={onDownloadPointCloud}
            />
            <details className="mly-cloud-shortcuts" onToggle={this.checkOverflow}>
              <summary>{this.context.owned("Keyboard Shortcuts")}</summary>
              {this.props.onCloudShortcutsChange && (
                <label style={{ display: "flex", alignItems: "center", gap: 4, minHeight: 28, cursor: "pointer" }}>
                  <input type="checkbox" checked={!this.props.cloudShortcutsDisabled}
                    onChange={event => this.props.onCloudShortcutsChange?.(event.currentTarget.checked)} />
                  {this.context.owned("Keyboard Shortcuts")}
                </label>
              )}
              <dl>
                {display.enhancedMode ? <>
                  <dt><kbd>C</kbd></dt><dd>{owned('Next rendering mode')}</dd>
                  <dt><kbd>Shift + C</kbd></dt><dd>{owned('Previous rendering mode')}</dd>
                </> : <><dt><kbd>C</kbd></dt><dd>{owned('RGB / Height Classification')}</dd></>}
                <dt><kbd>X</kbd></dt><dd>{groundName}</dd>
                <dt><kbd>T</kbd> / <kbd>G</kbd></dt><dd>{this.context.owned("Forward / Back")}</dd>
                <dt><kbd>F</kbd> / <kbd>H</kbd></dt><dd>{this.context.owned("Left / Right")}</dd>
                <dt><kbd>R</kbd> / <kbd>V</kbd></dt><dd>{this.context.owned("Up / Down")}</dd>
              </dl>
              <div>{this.context.owned("Nudge 0.2 m per step. Hold Shift for 1 m.")}</div>
            </details>
          </section>}

          {(page === 'cloud' || page === 'cloud-sources' || page === 'cloud-coverage') && (
            <section className={`mly-task-content mly-info-section mly-info-point-cloud${page !== 'cloud' ? ' mly-cloud-compact' : ''}`} aria-label={pageLabel(page)}>
              {this.props.pointCloudSummary && <PointCloudStatus quick={quick} date={currentImg?.captured_at} maximum={page==='cloud-coverage' && coverageShortcut} coverage={page === 'cloud-coverage'}
                openCoverage={() => this.showPage('cloud-coverage')}
                pointCloudSummary={this.props.pointCloudSummary} pointCloudIncomplete={this.props.pointCloudIncomplete} pointCloudPrevious={this.props.pointCloudPrevious} pointCloudLoading={this.props.pointCloudLoading} pointCloudAutoPaused={this.props.pointCloudAutoPaused} onRetryPointCloud={this.props.onRetryPointCloud} pointCloudScope={this.props.pointCloudScope} pointCloudSourceImageId={this.props.pointCloudSourceImageId}
                onExpandPointCloud={this.props.onExpandPointCloud} onCapturePointCloud={this.props.onCapturePointCloud} onFindNearbyPointCloud={this.props.onFindNearbyPointCloud}
                inspectSourceOrientation={this.props.inspectSourceOrientation} inspect={page === 'cloud-sources'} onPreviewSourceHeight={this.props.onPreviewSourceHeight}
                pointCloudCorridorPointCount={this.props.pointCloudCorridorPointCount}
                pointCloudCatalog={this.props.pointCloudCatalog} onLoadRemainingPointCloud={this.props.onLoadRemainingPointCloud}
                pointCloudSceneFocus={this.props.pointCloudSceneFocus} onClearPointCloudSceneFocus={this.props.onClearPointCloudSceneFocus}
                onFocusPointCloudCluster={this.props.onFocusPointCloudCluster} />}
              {page==='cloud' && groundStatus}
              {page==='cloud' && !!display.enhancedMode && <SliceStatus control={this.props.tomography} height={!!display.hagRange} clear={()=>change?.({hagRange:undefined})}/>}
              {pointCloudVisible && page === 'cloud' && <>
                <nav className="mly-task-list mly-cloud-navigation" aria-label={labels.cloud}>
                  {change && taskButton('cloud-display',owned(rendering[display.enhancedMode ?? 0]))}
                  {!!this.props.onFocusPointCloudScene && taskButton('cloud-focus',owned(liveOn ?
                    display.focusStyle==='isolate'?'Live Isolate':'Live Spotlight' : focus?.mode==='photo'?'Snapshot':'Off'))}
                  {taskButton('cloud-area',area?.mode==='radius' ? this.context.t('cloudRadius')+' · '+area.radius+' m' :
                    unlimited ? this.context.t('uiAll') : owned('Corridor'))}
                  <div className="mx-engineering">{owned('Engineering & Diagnostics')}</div>
                  {taskButton('cloud-tools',<ActiveToolBadge control={display.enhancedMode?this.props.tomography:undefined}
                    enabled={!!activeCloudTool || !!(display.enhancedMode && display.hagRange)}/>)}
                  {catalog && !this.props.pointCloudPrevious && !this.props.pointCloudLoading &&
                    taskButton('cloud-sources',source>=0?'#'+(source+1):this.context.t('uiAll')+' ('+catalog.entries.length+')')}
                  {taskButton('cloud-settings')}
                </nav>
              </>}
            </section>
          )}

          {page === 'scene' && (
            <section className="mly-task-content mly-info-section mly-info-scene" aria-label={labels.scene}>
              {this.props.enableSolar === true && <SolarToolsSection isSolarMode={isSolarMode} onToggleSolarMode={onToggleSolarMode} onOpenSolarSettings={this.props.onOpenSolarSettings} />}
              {this.props.enableElevationProfile === true && !!imageId && (
                <ElevationToolsSection isElevationProfileActive={this.props.isElevationProfileActive} onToggleElevationProfile={this.props.onToggleElevationProfile} />
              )}
            </section>
          )}

          {/* PERSISTENT ROUTE POINT CONTROLS
                        ------------------------------------------------------------
                        A/B coordinates can survive a 2D ↔ 3D map switch even though
                        the old coverage analysis is intentionally discarded.

                        This gives the user a way to remove those preserved points
                        without having to run Street Coverage Analysis again.
                    */}
          {page === 'home' && !coverageResult && !coverageAnalysisLoading && !routeData && (routeStartPoint || routeEndPoint) && (
            <RoutePointControls routeStartPoint={routeStartPoint} routeEndPoint={routeEndPoint} onResetRoutePoints={onResetRoutePoints} />
          )}
        </div>

        {page === 'home' && (this.state.canScrollDown || this.state.canScrollUp) && <ScrollDiscoveryFooter canScrollDown={this.state.canScrollDown} canScrollUp={this.state.canScrollUp} isOverflowing={isOverflowing} scrollContainerRef={this.scrollContainerRef} />}
        </div>

      </div>
    );
  }
}
