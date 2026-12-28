/** @jsx jsx */
import { browseButtons } from '../utils/browseButtons';
import { React, jsx } from 'jimu-core';
import { useWidgetLocale } from '../i18n/WidgetLocale';
import ReactDOM from 'react-dom';
import { Maximize, Minimize } from './Icons';
import type { SharedComparison, TravelCapture, TravelPreview } from '../features/imagery/timeTravelPreview';
interface Props { imageId: string; load: (id: string, signal: AbortSignal, comparison?: SharedComparison) => Promise<TravelPreview>; onClose: () => void; onExternal?: () => void; noteLink?: {href?: string}; appearanceStyle?: React.CSSProperties; comparison?: SharedComparison; onShare?(comparison: SharedComparison): Promise<boolean>; onAddNote?(comparison: SharedComparison,title:string,description:string): boolean; }

const browseDates = browseButtons('button.mly-travel-date-mark');
export const TimeTravelPreview: React.FC<Props> = ({imageId,load,onClose,onExternal,noteLink,appearanceStyle,comparison,onShare,onAddNote}) => {
 const {t,owned,formatLocale:locale,direction} = useWidgetLocale();
 const date = (value:number) => Number.isFinite(value) ? new Intl.DateTimeFormat(locale,{year:'numeric',month:'short',day:'numeric'}).format(value) : t('dateUnavailable');
 const [data,setData]=React.useState<TravelPreview|null>(null),[error,setError]=React.useState(''),[retry,setRetry]=React.useState(0);
 const [selected,setSelected]=React.useState(1),[compare,setCompare]=React.useState(false),[split,setSplit]=React.useState(50),[failed,setFailed]=React.useState<string[]>([]);
 const [timeline,setTimeline]=React.useState(false);
 const [timelineCaptureId,setTimelineCaptureId]=React.useState<string|null>(null);
 const activeDateMark=React.useRef<HTMLButtonElement>(null);
 const [start,setStart]=React.useState(0);
 const [noteBlocked,setNoteBlocked]=React.useState(false);
 const [copyStatus,setCopyStatus]=React.useState<'pending'|'copied'|'failed'|null>(null);
 // Expand the existing portal without triggering the host's native fullscreen lifecycle.
 const [expanded,setExpanded]=React.useState(false);
 const [fill,setFill]=React.useState(true);
 const [portalHost]=React.useState(()=>document.fullscreenElement||document.body);
 const dialog=React.useRef<HTMLDivElement>(null),titleId=React.useId();

 React.useEffect(()=>{
  const controller=new AbortController();setData(null);setError('');setSelected(1);setStart(0);setSplit(50);setCompare(false);setFailed([]);setTimeline(false);setTimelineCaptureId(null);
  load(imageId,controller.signal,comparison).then(result=>{
   if(controller.signal.aborted)return;
   if(comparison){
    const captures=[result.current,...result.alternatives];
    const baseline=captures.findIndex(capture=>capture.id===comparison.startId);
    const related=captures.findIndex(capture=>capture.id===comparison.compareId);
    if(baseline<0||related<0){setError('load');return;}
    setStart(baseline);setSelected(related);setSplit(comparison.split);setCompare(true);
   }
   setData(result);
  }).catch(()=>{if(!controller.signal.aborted)setError('load')});
  return ()=>controller.abort();
 },[imageId,load,retry,comparison]);
 React.useEffect(()=>{
  const previous=document.activeElement as HTMLElement;dialog.current?.querySelector<HTMLButtonElement>('button')?.focus();
  return ()=>{if(previous?.isConnected)previous.focus({preventScroll:true})};
 },[]);
 React.useEffect(()=>{
  const key=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){
     if(dialog.current?.querySelector('.mx-choice-list'))return;
     event.preventDefault();event.stopImmediatePropagation();
     if(expanded)setExpanded(false);else onClose();
   }
   if(event.key==='Tab'){
    const items=Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),select,input,a[href]')||[]),first=items[0],last=items[items.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
   }
  };document.addEventListener('keydown',key,true);
  return ()=>document.removeEventListener('keydown',key,true);
 },[onClose,expanded]);
 const captures=data?[data.current,...data.alternatives]:[];
 const starting=captures[start],candidate=captures[selected];
 const datedCaptures=captures.filter(capture=>Number.isFinite(capture.capturedAt))
  .sort((a,b)=>a.capturedAt-b.capturedAt || a.id.localeCompare(b.id));
 const timelineIndex=Math.max(0,datedCaptures.findIndex(capture=>capture.id===(timelineCaptureId??data?.current.id)));
 const timelineCapture=datedCaptures[timelineIndex];
 const hasModes=datedCaptures.length>1;
 const previewFailures=(timeline ? [timelineCapture] : [starting,candidate])
   .filter(item=>item && failed.includes(item.url)).map(item=>item.url);
 React.useEffect(()=>{
  if(timeline)activeDateMark.current?.scrollIntoView({block:'nearest',inline:'nearest'});
 },[timeline,timelineCapture?.id]);
 const fullscreenLabel=expanded?t('travelExitFullscreen'):t('travelEnterFullscreen');
 const FullscreenIcon=expanded?Minimize:Maximize;
 const externalAction=noteLink
  ? noteLink.href&&<a className="mly-travel-external" href={noteLink.href} target="_blank" rel="noopener noreferrer">{owned('Open in new tab')} ↗</a>
  : onExternal&&<button className="mly-text-action mly-compact-action mly-travel-external" type="button" onClick={onExternal}>{t('exploreMapillary')}</button>;
 const image=(url:string,label:string)=>failed.includes(url)?<div className="mly-travel-missing">{t('previewUnavailable')} </div>:<img src={url} alt={label} decoding="async" onError={()=>setFailed(old=>old.includes(url)?old:[...old,url])}/>;
 const attribution=(capture:TravelCapture, side:'left'|'right', label:string)=><div
  className={`mly-travel-attribution mly-travel-attribution-${side}`} dir={direction} aria-label={label}>
  {capture.creator&&<bdi className="mly-travel-contributor" title={capture.creator}>{capture.creator}</bdi>}
  <span>{date(capture.capturedAt)}</span>
 </div>;
 return ReactDOM.createPortal(<div dir={direction} style={appearanceStyle} className={expanded?"mly-travel-backdrop mly-travel-expanded":"mly-travel-backdrop"} onClick={event=>{if(event.target===event.currentTarget)onClose()}}>
  <style>{`
.mly-travel-backdrop{box-sizing:border-box;position:fixed;inset:0;z-index:2147483100;background:rgba(0,0,0,.48);display:flex;align-items:center;justify-content:center;padding:16px}
.mly-travel-dialog{box-sizing:border-box;width:min(660px,100%);max-height:calc(100dvh - 32px);overflow:auto;overscroll-behavior:contain;background:var(--mly-theme-panel,#182b22);color:var(--mly-theme-text,#edf7f0);border:1px solid var(--mly-theme-border,#648b73);border-radius:9px;box-shadow:0 16px 56px #0005;padding:clamp(10px,2vw,14px);font:13px/1.35 system-ui,sans-serif;color-scheme:var(--mly-theme-color-scheme,dark)}
.mly-travel-dialog--modes{height:min(620px,calc(100dvh - 32px));display:flex;flex-direction:column}
.mly-travel-dialog--modes > :not(.mly-travel-frame){flex-shrink:0}
.mly-travel-expanded{padding:0;background:var(--mly-theme-panel,#182b22)}
.mly-travel-expanded .mly-travel-dialog{width:100%;height:100%;max-height:100%;border-radius:0;display:flex;flex-direction:column}
.mly-travel-dialog header,.mly-travel-dialog footer,.mly-travel-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.mly-travel-dialog header{justify-content:flex-start;margin-bottom:10px}
.mly-travel-dialog h2{font-size:16px;font-weight:650;margin:0}
.mly-travel-dialog button,.mly-travel-dialog select,.mly-travel-dialog a.mly-travel-external{font:inherit;border:1px solid var(--mly-theme-border,#648b73);border-radius:7px;padding:4px 8px;background:var(--mly-theme-input,#14281f);color:inherit}
.mly-travel-dialog button{cursor:pointer}
.mly-travel-dialog .mly-travel-fullscreen{display:grid;place-items:center;width:30px;height:30px;padding:0}
.mly-travel-dialog a.mly-travel-external{text-decoration:none}
.mly-travel-dialog :is(button,select,input,a):focus-visible{outline:2px solid var(--mly-theme-accent,#c5f6d6);outline-offset:2px}
.mly-travel-dialog button:disabled{opacity:.55;cursor:default}
.mly-travel-dialog .mly-travel-primary{background:var(--mly-theme-primary,#006b50);border-color:transparent;color:white;font-weight:600}
.mly-travel-dialog header > .mly-travel-actions{margin-inline-start:auto}
.mly-travel-dialog header > .mly-travel-modes{border:0;padding:0;background:transparent}
.mly-travel-dialog header > .mly-travel-modes button{flex:1 0 auto;border:0;border-radius:3px;background:transparent;color:var(--mly-theme-muted,#b5ccbf)}
.mly-travel-dialog header > .mly-travel-modes button[aria-pressed=true]{box-shadow:inset 0 -2px var(--mly-theme-accent,#53dc9b);color:var(--mly-theme-text,#fff);background:var(--mly-theme-selected,#31543d)}
.mly-travel-dialog :is(button,select,a.mly-travel-external):not([role=option]){min-height:32px;box-sizing:border-box}
.mly-travel-dialog :is(a,button).mly-travel-external{display:inline-flex;align-items:center;border:0;background:transparent;color:var(--mly-theme-accent,#53dc9b)}
.mly-travel-dialog .mly-travel-captures{gap:6px 16px;margin-block-end:10px}
.mly-travel-dialog .mly-travel-start-date{min-height:32px;font-variant-numeric:tabular-nums}
.mly-travel-dialog,.mly-travel-dialog .mly-travel-date-marks{scrollbar-width:thin;scrollbar-color:var(--mly-theme-muted,#90a4aa) transparent}
@media(any-hover:hover){
 .mly-travel-dialog :is(button:enabled:not([role=option]),select:enabled,a.mly-travel-external):hover{box-shadow:inset 0 0 0 1px var(--mly-theme-accent,#53dc9b)}
}
@media(max-width:540px){
 .mly-travel-dialog header > .mly-travel-modes{order:3;flex-basis:100%}
 .mly-travel-dialog .mly-travel-captures--compare{grid-template-columns:minmax(0,1fr)}
 .mly-travel-captures--compare > .mly-travel-field:first-child{display:flex;align-items:center;gap:8px}
 .mly-travel-dialog .mly-travel-start-date{min-height:0}
}
@media(any-pointer:coarse){
 .mly-travel-dialog :is(button,select,a.mly-travel-external):not([role=option]){min-height:44px;min-width:44px}
}
.mly-travel-captures{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));align-items:start;gap:4px 8px;margin-block-end:6px}
.mly-travel-captures--compare{grid-template-columns:minmax(95px,max-content) minmax(0,1fr)}
@media(max-width:480px){.mly-travel-captures--compare{grid-template-columns:1fr}}
.mly-travel-expanded .mly-travel-captures{inline-size:min(100%,660px);align-self:flex-start}
.mly-travel-expanded .mly-travel-related > label{max-inline-size:280px}
.mly-travel-dialog .mly-travel-field{display:grid;gap:3px;min-width:0;margin:0}
.mly-travel-field > span{font-size:.9em;color:var(--mly-theme-muted,#b5ccbf)}
.mly-travel-dialog .mly-travel-field select,.mly-travel-start-date{box-sizing:border-box;display:block;width:100%;min-width:0;min-height:30px;margin:0}
.mly-travel-dialog .mly-travel-related{display:flex;align-items:end;flex-wrap:wrap;gap:6px}
.mly-travel-related > label{flex:1 1 150px}
.mly-travel-use-capture{min-height:30px;max-width:100%;overflow-wrap:anywhere;text-align:start}
.mly-travel-start-date{display:flex;align-items:center;padding:3px 8px 3px 0;font-weight:600}
.mly-travel-dialog .mly-travel-slider-field{margin:4px 0 0}
.mly-travel-slider-field input{min-height:24px}
.mly-travel-dialog .mly-travel-slider-field input{box-sizing:border-box;width:100%;max-width:none;margin:0}
.mly-travel-actions .mly-travel-external{margin-inline-start:auto}
@media(max-width:480px){.mly-travel-actions .mly-travel-external{margin-inline-start:0}}
.mly-travel-dialog option{background:var(--mly-theme-input,#14281f);color:var(--mly-theme-text,#edf7f0)}
.mly-travel-frame{position:relative;aspect-ratio:16/9;background:#16201d;overflow:hidden;border-radius:7px}
.mly-travel-dialog--modes .mly-travel-frame,.mly-travel-expanded .mly-travel-frame{flex:1 0 min(26dvh,180px);aspect-ratio:auto;min-height:0}
.mly-travel-frame img{display:block;width:100%;height:100%;object-fit:contain}
.mly-travel-dialog[data-image-fit="fill"] .mly-travel-frame img{object-fit:cover;object-position:center}
.mly-travel-layer{position:absolute;inset:0;background:#16201d}
.mly-travel-line{position:absolute;top:0;bottom:0;width:2px;background:white;box-shadow:0 0 0 1px #0009}
.mly-travel-attribution{position:absolute;bottom:6px;pointer-events:none;display:flex;flex-wrap:wrap;gap:0 6px;max-width:calc(50% - 9px);padding:3px 6px;box-sizing:border-box;border-radius:4px;color:#fff;background:#000d;font-size:clamp(10px,1.6vw,12px);line-height:1.35}
.mly-travel-attribution-left{left:6px}
.mly-travel-attribution-right{right:6px;justify-content:flex-end}
.mly-travel-contributor{min-width:0;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-weight:600}
.mly-travel-dialog p{margin:6px 0;color:var(--mly-theme-muted,#b5ccbf)}
.mly-travel-dialog footer{margin-top:8px}
.mly-travel-slider{display:block;width:100%;accent-color:var(--mly-theme-accent,#8bdbb7)}
.mly-travel-missing,.mly-travel-status{display:grid;place-items:center}
.mly-travel-missing{height:100%;color:white}
.mly-travel-status{min-height:68px}
.mx-preview-retry{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;color:var(--mly-theme-danger)}
.mly-travel-dialog :is(.mx-preview-retry,[role=alert]) button{min-height:32px}
@media(any-pointer:coarse){.mly-travel-dialog :is(.mx-preview-retry,[role=alert]) button{min-height:44px;min-width:44px}}
.mly-travel-modes{display:inline-flex;align-self:center;gap:2px;flex-wrap:wrap;padding:2px;border:1px solid var(--mly-theme-border,#648b73);border-radius:9px;background:var(--mly-theme-input,#14281f)}
.mly-travel-modes button{border-color:transparent}
@media(max-width:420px){.mly-travel-dialog header > .mly-travel-modes{order:3;flex-basis:100%}}
.mly-travel-modes button[aria-pressed="true"]{background:var(--mly-theme-selected,#31543d);border-color:var(--mly-theme-accent,#c5f6d6)}
.mly-travel-timeline{min-width:0;margin-block-start:10px}
.mly-travel-timeline-date{font-weight:600;margin-block-end:4px}
.mly-travel-date-marks{display:flex;overflow-x:auto;scrollbar-width:thin;gap:4px;padding:4px;overscroll-behavior-x:contain}
.mly-travel-dialog .mly-travel-date-mark{position:relative;flex:1 0 auto;white-space:nowrap;padding:5px 9px}
.mly-travel-dialog .mly-travel-date-mark[aria-current="date"]{background:var(--mly-theme-selected,#31543d);border-color:var(--mly-theme-accent,#c5f6d6)}
@media(any-pointer:coarse){.mly-travel-dialog .mly-travel-date-mark,.mly-travel-dialog .mly-travel-slider{min-height:44px}}
.mly-travel-dialog .mly-travel-date-mark:focus-visible{outline:2px solid currentColor;outline-offset:-2px}
.mly-travel-date-mark::before{content:"";display:block;margin:0 auto 4px;width:7px;height:7px;border:1px solid currentColor;border-radius:50%}
.mly-travel-date-mark[aria-current="date"]::before{background:currentColor}
`}</style>
  <div lang={locale} ref={dialog} className={hasModes?"mly-travel-dialog mly-travel-dialog--modes":"mly-travel-dialog"} data-image-fit={fill?"fill":"fit"} role="dialog" aria-modal="true" aria-labelledby={titleId}>
   <header><h2 id={titleId}>{t('timeTravel')}</h2>
    {hasModes&&<div className="mly-travel-modes" role="group" aria-label={t('travelViewMode')}>
    <button className="mly-text-action mly-compact-action" type="button" aria-pressed={!timeline} onClick={()=>setTimeline(false)}>{t('travelComparisonMode')}</button>
    <button className="mly-text-action mly-compact-action" type="button" aria-pressed={timeline} onClick={()=>setTimeline(true)}>{t('travelTimelineMode')}</button>
   </div>}
    <div className="mly-travel-actions">
    {data&&<div className="mly-travel-modes" role="group" aria-label={owned('Image fit')}>
     <button className="mly-text-action mly-compact-action" type="button" aria-pressed={!fill} onClick={()=>setFill(false)}>{owned('Fit')}</button>
     <button className="mly-text-action mly-compact-action" type="button" aria-pressed={fill} onClick={()=>setFill(true)}>{owned('Fill')}</button>
    </div>}
    {candidate&&<button type="button" className="mly-travel-fullscreen" aria-label={fullscreenLabel} title={fullscreenLabel} onClick={()=>setExpanded(value=>!value)}>
     <FullscreenIcon size={16} color="currentColor" aria-hidden="true" focusable="false"/>
    </button>}
    {noteLink?<button className="mly-text-action mly-compact-action" type="button" onClick={onClose}>{owned('Back to note')}</button>:
     <button type="button" aria-label={t('closeTravel')} onClick={onClose}>✕</button>}
   </div></header>
   {!data&&!error&&<div role="status" className="mly-travel-status">{t('loadingCaptures')} </div>}
   {error&&<div role="alert"><p>{comparison?t('travelSharedError'):t('travelError')}</p><button className="mly-text-action" type="button" onClick={()=>{
     dialog.current?.querySelector<HTMLButtonElement>('.mly-travel-actions > button:last-child')?.focus({preventScroll:true});
     setRetry(v=>v+1);
   }}>{t('retry')} </button></div>}
   {previewFailures.length>0 && <div className="mx-preview-retry">
    <span role="status">{t('previewUnavailable')}</span>
    <button type="button" className="mly-text-action" onClick={()=>{
      const target=dialog.current?.querySelector<HTMLElement>(timeline ? '.mly-travel-timeline input' : compare ? '.mly-travel-slider-field input' : '.mly-travel-related select');
      (target ?? dialog.current?.querySelector<HTMLButtonElement>('button'))?.focus({preventScroll:true});
      setFailed(previous=>previous.filter(url=>!previewFailures.includes(url)));
    }}>{t('retry')}</button>
   </div>}
   {data&&!candidate&&<React.Fragment>
    <div dir="ltr" className="mly-travel-frame">
     {image(data.current.url,t('travelStartingImage'))}
     {attribution(data.current,'left',t('travelStartingImage'))}
    </div>
    <p role="status">{t('noCaptures')}</p>
   </React.Fragment>}
   {timeline&&timelineCapture&&<React.Fragment>
    <div dir="ltr" className="mly-travel-frame">
     {image(timelineCapture.url,date(timelineCapture.capturedAt))}
     {attribution(timelineCapture,'left',date(timelineCapture.capturedAt))}
    </div>
    <div className="mly-travel-timeline">
     <div className="mly-travel-timeline-date">{date(timelineCapture.capturedAt)}</div>
     <input className="mly-travel-slider" type="range" min="0" max={datedCaptures.length-1} value={timelineIndex}
      aria-label={t('travelBrowseDates')} aria-valuetext={date(timelineCapture.capturedAt)}
      onChange={event=>setTimelineCaptureId(datedCaptures[Number(event.target.value)].id)}/>
     <div className="mly-travel-date-marks" onKeyDown={browseDates} role="group" aria-label={t('travelBrowseDates')}>
      {datedCaptures.map((capture,index)=><button key={capture.id} type="button" className="mly-travel-date-mark"
       ref={index===timelineIndex?activeDateMark:undefined} aria-current={index===timelineIndex?'date':undefined}
       onClick={()=>setTimelineCaptureId(capture.id)}>{date(capture.capturedAt)}</button>)}
     </div>
    </div>
   </React.Fragment>}
   {!timeline&&starting&&candidate&&<React.Fragment>
    <div className="mly-travel-captures mly-travel-captures--compare">
     <div className="mly-travel-field">
      <span>{t('travelStartingImage')}</span><div className="mly-travel-start-date">{date(starting.capturedAt)}</div>
     </div>
     <div className="mly-travel-field mly-travel-related">
     <label className="mly-travel-field"><span>{compare?t('travelCompareTo'):t('relatedCapture')}</span>
     <select value={selected} onChange={event=>setSelected(Number(event.target.value))}>
      {captures.map((item,index)=>index!==start&&<option value={index} key={item.id}>
       {index===0?t('travelViewerImageDate',{date:date(item.capturedAt)}):!Number.isFinite(item.distance)?date(item.capturedAt):
        t('captureOption',{date:date(item.capturedAt),distance:new Intl.NumberFormat(locale,{maximumFractionDigits:0}).format(item.distance)})}
       {item.pano?' · '+t('panorama'):''}
      </option>)}
     </select>
     </label>
     <button type="button" className="mly-text-action mly-compact-action mly-travel-use-capture" disabled={failed.includes(candidate.url)}
      aria-label={t('travelUseStartingImage',{date:date(candidate.capturedAt)})}
      onClick={()=>{setStart(selected);setSelected(start);setCompare(true);}}>
      {owned('Set as starting image')}
     </button>
     </div>
    </div>
    <div dir="ltr" className="mly-travel-frame">
     {compare?<React.Fragment>
      {image(starting.url,t('travelStartingImage'))}
      <div className="mly-travel-layer" style={{clipPath:`inset(0 0 0 ${100-split}%)`}}>{image(candidate.url,t('travelComparisonImage'))}</div>
      <div className="mly-travel-line" style={{left:`clamp(0px, ${100-split}%, calc(100% - 2px))`}}/>
      {split<100&&attribution(starting,'left',t('travelStartingImage'))}
      {split>0&&attribution(candidate,'right',t('travelComparisonImage'))}
     </React.Fragment>:<React.Fragment>
      {image(starting.url,t('travelStartingImage'))}
      {attribution(starting,'left',t('travelStartingImage'))}
     </React.Fragment>}
    </div>
    {compare&&<label className="mly-travel-field mly-travel-slider-field"><input dir="ltr" className="mly-travel-slider" type="range" min="0" max="100" value={100-split} onChange={event=>setSplit(100-Number(event.target.value))} aria-label={owned('Comparison divider')}/></label>}
    <p>{t('compareNote')} {(candidate.pano||starting.pano)?' '+t('panoramaNote'):''}</p>
    <div className="mly-travel-actions">
     <button type="button" className="mly-text-action mly-compact-action mly-travel-primary" disabled={!compare&&(failed.includes(candidate.url)||failed.includes(starting.url))} onClick={()=>setCompare(value=>!value)}>{compare?t('previewOnly'):start===0?t('compareCurrent'):t('travelCompareImages')}</button>
     {compare&&onShare&&<button className="mly-text-action mly-compact-action" type="button" disabled={failed.includes(starting.url)||failed.includes(candidate.url)}
      onClick={async()=>{
       setCopyStatus('pending');
       try {setCopyStatus(await onShare({imageId,startId:starting.id,compareId:candidate.id,split})?'copied':'failed');}
       catch {setCopyStatus('failed');}
      }}>{t('travelCopyLink')}</button>}
     {compare&&onAddNote&&<button className="mly-text-action mly-compact-action" type="button" disabled={failed.includes(starting.url)||failed.includes(candidate.url)} onClick={()=>{
      const pair={imageId,startId:starting.id,compareId:candidate.id,split};
      const details=[t('travelStartingImageDate',{date:date(starting.capturedAt)}),t('relatedDate',{date:date(candidate.capturedAt)})].join('\n');
      if(onAddNote(pair,t('timeTravel'),details))onClose();else setNoteBlocked(true);
     }}>{owned('Add to workspace note')}</button>}
     {externalAction}
    </div>
    {noteBlocked&&<p role="alert">{owned('Could not open a workspace draft. Finish any open note draft and check that the current capture has a map location.')}</p>}
    {copyStatus&&<p role="status">{t(copyStatus==='pending'?'travelCopyingLink':copyStatus==='copied'?'travelLinkCopied':'travelLinkCopyFailed')}</p>}
   </React.Fragment>}
   {!candidate&&externalAction&&<footer>{externalAction}</footer>}
  </div>
 </div>,portalHost);
};
