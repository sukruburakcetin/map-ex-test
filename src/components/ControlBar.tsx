/** @jsx jsx */
/** @jsxFrag React.Fragment */
import { React, jsx } from "jimu-core";
import { useWidgetLocale } from "../i18n/WidgetLocale";
import { viewerCompactPlaybackCss, mapSpriteLoadingCss, controlBarInteractionCss, controlBarCompactCss } from "../styles/controlPanels";
import * as Icons from "./Icons";
import type { ControlBarProps } from "./types";

type TransportProps = {
  sequenceHost: {readonly current: HTMLDivElement | null};
  hasFrame: boolean;
  onTransportIntent: () => void;
};

// Mirror the SDK's actual edges, including reverse playback and end-of-sequence.
// Unknown markup falls back to native controls. Never reparent SDK nodes.
function transport(root: HTMLElement) {
  const stepper = root.querySelector('.mapillary-sequence-stepper');
  if (!stepper) return null;
  const find = (name:string) => stepper.querySelector<HTMLElement>(
    '.mapillary-sequence-'+name+',.mapillary-sequence-'+name+'-highlight,.mapillary-sequence-'+name+'-inactive');
  const prev = find('step-prev'), next = find('step-next'), stop = find('stop');
  const play = stop || find('play');
  const options = stepper.parentElement?.querySelector<HTMLElement>('.mapillary-sequence-expander-button');
  if (!prev || !next || !play || !options) return null;
  const buttons = [prev,play,next,options];
  const enabled = buttons.map(node => !node.className.includes('-inactive'));
  const expanded = !!options.closest('.mapillary-sequence-controls-expanded');
  return {buttons,enabled,expanded,playing:!!stop,
    key:enabled.map(Number).join('') + Number(!!stop) + Number(expanded)};
}

const SequenceCommands = React.memo(function SequenceCommands({sequenceHost,hasFrame,onTransportIntent}:TransportProps) {
  const {owned,t} = useWidgetLocale();
  const [state,setState] = React.useState<Pick<NonNullable<ReturnType<typeof transport>>, 'enabled'|'expanded'|'playing'> | null>(null);
  React.useEffect(()=>{
    const root = sequenceHost.current;
    if (!root || !hasFrame || typeof MutationObserver==='undefined' || !globalThis.CSS?.supports?.('selector(:has(*))')) {
      setState(null);
      return;
    }
    let key:string|undefined;
    const sync = () => {
      const current = transport(root);
      if (key !== current?.key) { key=current?.key; setState(current ? {enabled:current.enabled,expanded:current.expanded,playing:current.playing} : null); }
    };
    setState(null);
    sync();
    const win = root.ownerDocument.defaultView;
    const selector = '.mapillary-sequence-container';
    let pending:number|undefined;
    const containsSequence = (node:Node) => node.nodeType===1 &&
      ((node as Element).matches(selector) || !!(node as Element).querySelector(selector));
    const observer = new MutationObserver(records=>{
      if (pending!==undefined) return;
      const changed = records.some(r=>{
        if ((r.target as Element).closest?.(selector)) return true;
        if (r.type==='attributes') return r.oldValue?.split(/\s+/).includes(selector.slice(1));
        return Array.from(r.addedNodes).some(containsSequence) || Array.from(r.removedNodes).some(containsSequence);
      });
      if (!changed) return;
      if (!win) return sync();
      pending=win.requestAnimationFrame(()=>{pending=undefined;sync();});
    });
    observer.observe(root,{childList:true,subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['class']});
    return ()=>{
      observer.disconnect();
      if (pending!==undefined) win?.cancelAnimationFrame(pending);
    };
  },[sequenceHost,hasFrame]);
  if (!state || !hasFrame) return null;
  const labels=[owned('Previous frame'),state.playing?owned('Stop playback'):owned('Play sequence'),t('uiNextFrame'),owned('Playback speed and timeline')];
  const paths=['M17 5L9 12l8 7M5 5v14',state.playing?'M6 6h12v12H6z':'M7 4l12 8-12 8z','M7 5l8 7-8 7M19 5v14','M4 8h7m4 0h5M4 16h3m4 0h9M11 5v6h4V5zM7 13v6h4v-6z'];
  return <div className="mx-transport" role="group" dir="ltr" aria-label={t('uiSelectedSequence')}>
    {labels.map((label,index)=><button key={index} type="button" title={label} aria-label={label}
      disabled={!state.enabled[index]} aria-expanded={index===3?state.expanded:undefined}
      onClick={()=>{
        const live=sequenceHost.current && transport(sequenceHost.current);
        if (!live?.enabled[index] || (index===1 && live.playing!==state.playing)) return;
        if (index!==3) onTransportIntent();
        live.buttons[index].click();
      }}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill={index===1?'currentColor':'none'} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d={paths[index]}/></svg>
    </button>)}
  </div>;
});

export const ControlBar: React.FC<ControlBarProps & TransportProps & {
  coveragePanel: React.ReactNode;
  detectionPanel: (done:()=>void)=>React.ReactNode;
  onDismissDetection: ()=>void;
}> = (p) => {
  const {t, owned} = useWidgetLocale();
  const [more,setMore] = React.useState(false);
  const moreButton = React.useRef<HTMLButtonElement>(null);
  const [open,setOpen] = React.useState(false);
  const filterButton = React.useRef<HTMLButtonElement>(null);
  const filtering = !!p.showTurboFilterBox && !p.hideTurboFilter && !!p.turboModeActive;
  const closeFilters = () => { p.onToggleTurboFilter(); filterButton.current?.focus(); };
  const trigger = React.useRef<HTMLButtonElement>(null);
  const close = () => { setOpen(false); trigger.current?.focus(); };
  const detecting = p.showTrafficSignsFilterBox || p.showObjectsFilterBox;
  const finishDetection = () => {p.onDismissDetection(); trigger.current?.focus();};
  const fullscreen = p.isFullscreen ? t('uiExitFullscreen') : t('uiFullscreen');
  const layers = owned('Layers');
  const available = p.enableTrafficSigns !== false || p.enableMapillaryObjects !== false || p.enablePlaces;
  const row = (label:string, active:boolean, toggle:()=>void, filter:()=>void,
    expanded:boolean, status?:string, places=false) => {
    const hint = places ? t('uiFilterNearbyPlaces') : t('uiFilterLayer',{label});
    return <div className="mx-layer">
      <button type="button" aria-pressed={active} disabled={places && !p.placesAvailable}
        title={places && !p.placesAvailable ? t('uiNearbyPlacesUnavailable') : label}
        data-mly-places-toggle={places ? "true" : undefined} onClick={toggle}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="2" y="2" width="16" height="16" rx="3"/>{active && <path d="M5 10l3 3 7-7"/>}
        </svg>{label}
      </button>
      <button type="button" aria-label={hint} title={hint} disabled={!active}
        aria-expanded={expanded} onClick={()=>{close();filter();}}><Icons.Filter size={18} color="currentColor"/></button>
      {active && (status==='loading'||status==='error') && <small role="status">
        {status==='loading'?t('appLoadingFeatures'):owned('Icons could not load. Toggle off and on to retry.')}
      </small>}
    </div>;
  };
  return <>
    <style>{viewerCompactPlaybackCss}{mapSpriteLoadingCss}{controlBarInteractionCss}{controlBarCompactCss}{shell}</style>
    <div className="mx-commands" role="group" aria-label={t('uiMapControls')}
      onKeyDown={e=>{
        if(e.key!=='Escape' || e.defaultPrevented) return;
        if(open) close();
        else if(filtering) closeFilters();
        else if(detecting) finishDetection();
        else if(more && moreButton.current?.getClientRects().length) {
          setMore(false);
          moreButton.current.focus();
        } else return;
        e.stopPropagation();
      }}>
      {!open && !filtering && !detecting && <SequenceCommands sequenceHost={p.sequenceHost} hasFrame={p.hasFrame} onTransportIntent={p.onTransportIntent}/>}
      <button type="button" className="mx-more" ref={moreButton} aria-expanded={more}
        title={more?t('uiSelectedSequence'):t('uiMapControls')} aria-label={more?t('uiSelectedSequence'):t('uiMapControls')}
        onClick={()=>setMore(value=>!value)}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          {more ? <path d="M11 4l-8 8 8 8 2-2-5-5h13v-2H8l5-5z"/> : <path d="M3 10h4v4H3zM10 10h4v4h-4zM17 10h4v4h-4z"/>}
        </svg>
      </button>
      <button className="mx-size" type="button" aria-label={fullscreen} title={fullscreen} onClick={p.onToggleFullscreen}>
        <Icons.Maximize size={18} color="currentColor"/>
      </button>
      {!p.hideTurboFilter && <button ref={filterButton} type="button" aria-label={t('uiCoverageFilters')}
        title={p.turboModeActive?t('uiCoverageFilters'):t('uiCoverageFiltersUnavailable')}
        disabled={!p.turboModeActive} aria-expanded={filtering}
        onClick={()=>{setOpen(false);p.onToggleTurboFilter();}}>
        <Icons.Filter size={17} color="currentColor"/><span>{owned('Filters')}</span>
      </button>}
      {available && <button type="button" ref={trigger} title={layers} aria-label={layers}
        aria-expanded={open || detecting} onClick={()=>{if(detecting)p.onDismissDetection();if(filtering)p.onToggleTurboFilter();setOpen(!open);}}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>
        </svg><span>{layers}</span>
      </button>}
    </div>
    {detecting && <section key={p.showTrafficSignsFilterBox?'signs':'objects'} className="mx-layers mx-detection-panel"
      aria-label={p.showTrafficSignsFilterBox?t('signFilters'):t('objectFilters')}
      onKeyDown={e=>{if(e.key==='Escape'&&!e.defaultPrevented){e.stopPropagation();finishDetection();}}}>
      <header>{p.showTrafficSignsFilterBox?t('uiTrafficSigns'):t('uiObjects')}
        <button type="button" onClick={finishDetection}>{t('uiClose')}</button></header>
      {p.detectionPanel(finishDetection)}
    </section>}
    {filtering && <section className="mx-layers mx-coverage" aria-label={t('uiCoverageFilters')}
      onKeyDown={e=>{if(e.key==='Escape' && !e.defaultPrevented){e.stopPropagation();closeFilters();}}}>
      <header>{t('uiCoverageFilters')}<button type="button" autoFocus onClick={closeFilters}>{t('uiClose')}</button></header>
      {p.coveragePanel}
    </section>}
    {open && available && <section className="mx-layers" aria-label={layers}
      onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();close();}}}>
      <header>{layers}<button type="button" onClick={close}>{t('uiClose')}</button></header>
      {p.enableTrafficSigns!==false && row(t('uiTrafficSigns'),!!p.trafficSignsActive,p.onToggleTrafficSigns,p.onToggleTrafficSignsFilter,p.showTrafficSignsFilterBox,p.signSpritesStatus)}
      {p.enableMapillaryObjects!==false && row(t('uiObjects'),!!p.objectsActive,p.onToggleObjects,p.onToggleObjectsFilter,p.showObjectsFilterBox,p.objectSpritesStatus)}
      {p.enablePlaces && row(t('uiNearbyPlaces'),!!p.placesActive,()=>p.onTogglePlaces?.(),()=>p.onTogglePlacesPanel?.(),!!p.placesPanelOpen,undefined,true)}
    </section>}
  </>;
};

const shell = `
.mx-shell .mx-detection-panel {container:mx-detection / inline-size;overflow:auto;min-height:0;overscroll-behavior:contain;font-size:.875rem;overflow-wrap:anywhere}
.mx-switch {display:flex;gap:4px;padding:4px 8px;border-bottom:1px solid var(--mx-line)}
.mx-switch button {flex:1}
.mx-shell .mx-switch button[aria-pressed=true] {box-shadow:inset 0 -2px var(--mx-action);font-weight:600}
.mx-editor [hidden] {display:none!important}
.mx-catalog {display:flex;flex-direction:column;gap:8px;padding:8px;font:inherit}
.mx-shell .mx-catalog .mly-category-options {max-height:clamp(128px,36cqh,320px)!important;overscroll-behavior:auto!important}
.mx-shell .mx-catalog .mly-category-actions {position:sticky;bottom:0;background:var(--mly-theme-panel);padding-bottom:6px;z-index:2}
.mx-shell .mx-editor :is(input[type=search],select,.mly-category-option,input[type=range]) {min-height:var(--mx-target);max-width:100%;box-sizing:border-box}
.mx-shell .mx-editor :is(input,select):focus-visible {outline:2px solid var(--mx-action);outline-offset:-2px}
.mx-frame { flex:1 1 0; min-height:0; container:mx / size; position:relative; }
.mx-shell {
  --mx-target:32px; --mx-line:var(--mly-theme-border); --mx-action:var(--mly-theme-accent);
  display:grid; grid-template-columns:minmax(0,1fr); grid-template-rows:auto minmax(0,1fr);
  height:100%; background:var(--mly-theme-panel);color:var(--mly-theme-text);font:inherit;
}
.mx-shell>.mly-viewer-workspace {grid-area:2/1;}
.mx-commands,.mx-layers header,.mx-layer {display:flex;align-items:center;border-bottom:1px solid var(--mx-line);padding:2px 6px;gap:4px}
.mx-commands {grid-area:1/1/2/-1}
.mx-commands button span {white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mx-commands {flex-wrap:wrap;gap:0;padding-inline:2px}
.mx-commands .mx-size {margin-inline-end:auto}
.mx-transport {display:flex;flex:none}
.mx-commands:has(.mx-transport) .mx-size {margin-inline-end:0;margin-inline-start:auto}
.mx-shell .mx-commands .mx-transport button,.mx-shell .mx-commands button.mx-size {padding-inline:4px}
.mx-shell:has(.mx-transport) .mly-viewer-workspace .mapillary-sequence-stepper,
.mx-shell:has(.mx-transport) .mly-viewer-workspace .mapillary-sequence-expander-button {display:none!important}
@container mx (width < 490px) {
  .mx-commands:has(.mx-transport) button span {display:none}
  .mx-shell .mx-commands button {padding-inline:4px}
}
@container mx (width < 312px) {
  .mx-commands:has(.mx-transport) {justify-content:center}
}
.mx-shell :is(.mx-commands,.mx-layers) button,.mx-shell button.mx-find {
  display:inline-flex;align-items:center;justify-content:center;gap:6px;min-inline-size:var(--mx-target);
  min-block-size:var(--mx-target);padding:4px 8px;background:transparent;color:inherit;
  border:0;border-radius:4px;font:inherit;font-size:.875rem;line-height:1.3;cursor:pointer;overflow-wrap:anywhere;
}
.mx-shell :is(.mx-commands,.mx-layers) button:is([aria-expanded=true],[aria-pressed=true],:enabled:hover) {
  background:var(--mly-theme-control);color:var(--mx-action)
}
.mx-shell :is(.mx-commands,.mx-layers) button:disabled {opacity:.55;cursor:default}
.mx-shell :is(.mx-commands,.mx-layers) svg {flex:none}
.mx-shell :is(.mx-commands,.mx-layers) button:focus-visible,.mx-shell .mx-find:focus-visible {outline:2px solid var(--mx-action);outline-offset:-2px}
.mx-layers {grid-area:2/1;overflow:auto;overscroll-behavior:contain;scrollbar-color:var(--mx-line) transparent}
.mx-layers header {justify-content:space-between;padding-inline-start:14px;font-weight:600}
.mx-layer {flex-wrap:wrap;padding-block:5px}
.mx-layer button:first-child {flex:1 1 0;text-align:start;justify-content:flex-start}
.mx-layer small {flex-basis:100%;padding-inline:8px}
.mx-layers + .mly-viewer-workspace {visibility:hidden;pointer-events:none}
.mx-shell button.mx-find {margin-top:12px;background:var(--mly-theme-text);color:var(--mly-theme-panel);font-weight:600}
.mx-prepare {position:absolute;inset:0;display:grid;place-items:center;background:var(--mly-theme-panel);pointer-events:none;z-index:5}
@container mx (width < 340px) {.mx-commands button span {display:none}}
.mx-shell .mx-commands button {box-sizing:border-box}
.mx-shell .mx-commands button.mx-more {display:none}
@media(any-pointer:coarse) {
  .mx-shell {--mx-target:44px}
  @container mx (width < 312px) {
    .mx-shell .mx-commands:has(.mx-transport) button.mx-more {display:inline-flex}
    .mx-shell .mx-commands:has(.mx-transport) .mx-more[aria-expanded=false] ~ button,
    .mx-shell .mx-commands:has(.mx-more[aria-expanded=true]) .mx-transport {display:none}
    .mx-shell .mx-commands:dir(rtl) .mx-more[aria-expanded=true] svg {transform:scaleX(-1)}
  }
}
@container mx (height >= 420px) {
  .mx-shell {grid-template-rows:auto minmax(0,1fr) auto}
  .mx-layers {grid-area:3/1;max-height:40cqh;border-top:1px solid var(--mx-line)}
  .mx-layers + .mly-viewer-workspace {visibility:visible;pointer-events:auto}
}
@container mx (width >= 800px) and (height >= 440px) {
  .mx-shell {grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto minmax(0,1fr)}
  .mx-layers {grid-area:2/2;width:clamp(288px,32cqw,352px);max-height:none;border-top:0;border-inline-start:1px solid var(--mx-line)}
}
`;
