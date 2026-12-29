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
  const settings = React.useRef<HTMLButtonElement>(null);
  React.useEffect(()=>{
    const root = sequenceHost.current;
    const button = settings.current;
    if (!state?.expanded || !hasFrame || !root || !button) return;
    const doc = button.ownerDocument;
    const dismiss = () => {
      const live = transport(root);
      if (live?.expanded && live.enabled[3]) live.buttons[3].click();
    };
    const outside = (event:Event) => {
      const target = event.target as Node;
      if (event.type==='focusin' && !(target as Element).closest?.('.mx-floating')) return;
      if (!button.contains(target) && !root.querySelector('.mapillary-sequence-container')?.contains(target)) dismiss();
    };
    const escape = (event:KeyboardEvent) => {
      if (event.key!=='Escape' || event.defaultPrevented ||
          (event.target as Element)?.closest?.('.mapillary-image-tray,.mx-inspector,.mly-notes-sheet,.mx-draft') ||
          button.closest('.mx-shell')?.querySelector('.mx-floating') ||
          !button.closest('.mx-shell')?.contains(event.target as Node)) return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
      button.focus();
    };
    doc.addEventListener('pointerdown',outside,true);
    doc.addEventListener('focusin',outside,true);
    doc.addEventListener('keydown',escape,true);
    return ()=>{
      doc.removeEventListener('pointerdown',outside,true);
      doc.removeEventListener('focusin',outside,true);
      doc.removeEventListener('keydown',escape,true);
    };
  },[state?.expanded,hasFrame,sequenceHost]);
  if (!state || !hasFrame) return null;
  const labels=[owned('Previous frame'),state.playing?owned('Stop playback'):owned('Play sequence'),t('uiNextFrame'),owned('Playback speed and timeline')];
  const paths=['M17 5L9 12l8 7M5 5v14',state.playing?'M6 6h12v12H6z':'M7 4l12 8-12 8z','M7 5l8 7-8 7M19 5v14','M4 8h7m4 0h5M4 16h3m4 0h9M11 5v6h4V5zM7 13v6h4v-6z'];
  return <div className="mx-transport" role="group" dir="ltr" aria-label={t('uiSelectedSequence')}>
    {labels.map((label,index)=><button key={index} ref={index===3?settings:undefined} type="button" title={label} aria-label={label}
      className={index===1?"mx-play":undefined} data-playing={index===1 && state.playing || undefined}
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
  filterCount?: number;
  coveragePanel: React.ReactNode;
  detectionPanel: (done:()=>void)=>React.ReactNode;
  onDismissDetection: ()=>void;
}> = (p) => {
  const {t, owned} = useWidgetLocale();
  const panelId = React.useId();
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
  const available = p.enableTrafficSigns !== false || p.enableMapillaryObjects !== false || p.enablePlaces || !!p.onToggleNerf;
  const floating = React.useRef<HTMLElement>(null);
  React.useEffect(()=>{
    const panel = floating.current;
    if (!open || !available || !panel) return;
    const doc = panel.ownerDocument;
    const outside = (event:Event) => {
      const target = event.target as Node;
      if (!panel.contains(target) && !trigger.current?.contains(target)) setOpen(false);
    };
    doc.addEventListener('pointerdown',outside,true);
    doc.addEventListener('focusin',outside,true);
    return ()=>{
      doc.removeEventListener('pointerdown',outside,true);
      doc.removeEventListener('focusin',outside,true);
    };
  },[open,available]);
  const filterCount = p.turboModeActive ? p.filterCount || 0 : 0;
  const filterLabel = filterCount ? t('appCoverageFilterCount',{count:filterCount}) : t('uiCoverageFilters');
  const activeLayers = [
    p.enableTrafficSigns !== false && p.trafficSignsActive,
    p.enableMapillaryObjects !== false && p.objectsActive,
    p.enablePlaces && p.placesActive,
    !!p.onToggleNerf && p.nerfActive
  ].filter(Boolean).length;
  const layersLabel = activeLayers ? layers+' ('+activeLayers+')' : layers;
  const row = (label:string, active:boolean, toggle:()=>void, filter?:()=>void,
    expanded=false, status?:string, places=false) => {
    const hint = places ? t('uiFilterNearbyPlaces') : t('uiFilterLayer',{label});
    return <div className="mx-layer">
      <button className="mly-text-action mly-compact-action" type="button" aria-pressed={active} disabled={places && !p.placesAvailable}
        title={places && !p.placesAvailable ? t('uiNearbyPlacesUnavailable') : label}
        data-mly-places-toggle={places ? "true" : undefined} onClick={toggle}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="2" y="2" width="16" height="16" rx="3"/>{active && <path d="M5 10l3 3 7-7"/>}
        </svg><span className="mx-layer-label">{label}</span>
      </button>
      {filter && <button type="button" aria-label={hint} title={hint} disabled={!active}
        aria-expanded={expanded} onClick={()=>{close();filter();}}><Icons.Filter size={16} color="currentColor"/></button>}
      {active && (status==='loading'||status==='error') && <small role="status">
        {status==='loading'?t('appLoadingFeatures'):owned('Icons could not load. Toggle off and on to retry.')}
      </small>}
    </div>;
  };
  return <>
    <style>{viewerCompactPlaybackCss}{mapSpriteLoadingCss}{controlBarInteractionCss}{controlBarCompactCss}{shell}</style>
    <div className="mx-commands" role="group" aria-label={t('uiMapControls')}
      onKeyDown={e=>{
        if(e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
        if (['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) {
          // The playback group stays LTR within an RTL toolbar. Follow actual positions.
          const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled'))
            .filter(button => button.getClientRects().length);
          if (!buttons.length) return;
          let next = e.key==='Home' ? buttons[0] : buttons[buttons.length-1];
          if (e.key.startsWith('Arrow')) {
            const ordered = buttons.map(button=>({button,rect:button.getBoundingClientRect()}))
              .sort((a,b)=>Math.abs(a.rect.top-b.rect.top)>12 ? a.rect.top-b.rect.top : a.rect.left-b.rect.left);
            const index = ordered.findIndex(item=>item.button===e.target);
            if (index<0) return;
            next = ordered[(index+(e.key==='ArrowRight'?1:-1)+ordered.length)%ordered.length].button;
          }
          e.preventDefault();
          e.stopPropagation();
          next.focus();
          return;
        }
        if(e.key!=='Escape') return;
        if(open) close();
        else if(filtering) closeFilters();
        else if(detecting) finishDetection();
        else if(more && moreButton.current?.getClientRects().length) {
          setMore(false);
          moreButton.current.focus();
        } else return;
        e.stopPropagation();
      }}>
      {!filtering && !detecting && <SequenceCommands sequenceHost={p.sequenceHost} hasFrame={p.hasFrame} onTransportIntent={p.onTransportIntent}/>}
      <button type="button" className="mx-more" data-active={!more && (!!activeLayers || !!filterCount && !p.hideTurboFilter) || undefined} ref={moreButton} aria-expanded={more}
        title={more?t('uiSelectedSequence'):t('uiMapControls')} aria-label={more?t('uiSelectedSequence'):t('uiMapControls')}
        onClick={()=>setMore(value=>!value)}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          {more ? <path d="M11 4l-8 8 8 8 2-2-5-5h13v-2H8l5-5z"/> : <path d="M3 10h4v4H3zM10 10h4v4h-4zM17 10h4v4h-4z"/>}
        </svg>
      </button>
      <button className="mx-size" type="button" aria-label={fullscreen} title={fullscreen} onClick={p.onToggleFullscreen}>
        <Icons.Maximize size={18} color="currentColor"/>
      </button>
      {!p.hideTurboFilter && <button className="mly-text-action mly-compact-action" ref={filterButton} type="button" data-active={!!filterCount || undefined} aria-label={filterLabel}
        title={p.turboModeActive?filterLabel:t('uiCoverageFiltersUnavailable')}
        disabled={!p.turboModeActive} aria-expanded={filtering} aria-controls={filtering ? panelId+"-coverage" : undefined}
        onClick={()=>{setOpen(false);p.onToggleTurboFilter();}}>
        <Icons.Filter size={17} color="currentColor"/><span>{filterCount ? filterLabel : owned('Filters')}</span>
      </button>}
      {available && <button type="button" ref={trigger} data-active={!!activeLayers || undefined} title={layersLabel} aria-label={layersLabel}
        aria-expanded={!!(open || detecting)} aria-controls={detecting ? panelId+"-detection" : open ? panelId+"-layers" : undefined} onClick={()=>{if(detecting)p.onDismissDetection();if(filtering)p.onToggleTurboFilter();setOpen(!open);}}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>
        </svg><span>{layersLabel}</span>
      </button>}
    </div>
    {detecting && <section id={panelId+"-detection"} key={p.showTrafficSignsFilterBox?'signs':'objects'} className="mx-layers mx-detection-panel"
      aria-label={p.showTrafficSignsFilterBox?t('signFilters'):t('objectFilters')}
      onKeyDown={e=>{if(e.key==='Escape'&&!e.defaultPrevented){e.stopPropagation();finishDetection();}}}>
      <header>{p.showTrafficSignsFilterBox?t('uiTrafficSigns'):t('uiObjects')}
        <button className="mly-text-action mly-compact-action" type="button" onClick={finishDetection}>{t('uiClose')}</button></header>
      {p.detectionPanel(finishDetection)}
    </section>}
    {filtering && <section id={panelId+"-coverage"} className="mx-layers mx-coverage" aria-label={t('uiCoverageFilters')}
      onKeyDown={e=>{if(e.key==='Escape' && !e.defaultPrevented){e.stopPropagation();closeFilters();}}}>
      <header>{t('uiCoverageFilters')}<button className="mly-text-action mly-compact-action" type="button" autoFocus onClick={closeFilters}>{t('uiClose')}</button></header>
      {p.coveragePanel}
    </section>}
    {open && available && <section id={panelId+"-layers"} ref={floating} className="mx-layers mx-floating" aria-label={layers}
      onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();close();}}}>
      <header>{layers}<button className="mly-text-action mly-compact-action" autoFocus type="button" onClick={close}>{t('uiClose')}</button></header>
      {p.enableTrafficSigns!==false && row(t('uiTrafficSigns'),!!p.trafficSignsActive,p.onToggleTrafficSigns,p.onToggleTrafficSignsFilter,p.showTrafficSignsFilterBox,p.signSpritesStatus)}
      {p.enableMapillaryObjects!==false && row(t('uiObjects'),!!p.objectsActive,p.onToggleObjects,p.onToggleObjectsFilter,p.showObjectsFilterBox,p.objectSpritesStatus)}
      {p.onToggleNerf && row(owned('Mapillary NeRF'),!!p.nerfActive,p.onToggleNerf)}
      {p.enablePlaces && row(t('uiNearbyPlaces'),!!p.placesActive,()=>p.onTogglePlaces?.(),()=>p.onTogglePlacesPanel?.(),!!p.placesPanelOpen,undefined,true)}
    </section>}
  </>;
};

const shell = `
.mx-shell .mx-detection-panel {container:mx-detection / inline-size;overflow:auto;min-height:0;overscroll-behavior:contain;font-size:.875rem;overflow-wrap:anywhere}
.mx-switch {display:flex;gap:4px;padding:4px 8px;border-bottom:1px solid var(--mx-line)}
.mx-switch button {flex:1;white-space:normal;line-height:1.35}
.mx-shell .mx-switch button[aria-pressed=true] {box-shadow:inset 0 -2px var(--mx-action);font-weight:600}
.mx-editor [hidden] {display:none!important}
.mx-catalog {display:flex;flex-direction:column;gap:8px;padding:8px;font:inherit}
.mx-shell .mx-catalog .mly-category-options {max-height:none!important;overflow:visible!important;flex:none!important}
.mx-shell .mx-catalog .mly-category-actions {position:sticky;bottom:0;background:var(--mly-theme-panel);padding-bottom:6px;z-index:2}
.mx-shell .mx-editor :is(input[type=search],select,.mly-category-option,input[type=range]) {min-height:var(--mx-target);max-width:100%;box-sizing:border-box}
.mx-shell .mx-category-search {flex-wrap:wrap}
.mx-shell .mx-category-search input {flex:1 1 8rem!important}
.mx-shell .mx-category-search select {flex:1 1 7rem;width:auto!important}
.mx-shell .mx-category-search button {min-width:var(--mx-target)}
.mx-shell .mx-catalog input[type=search]::-webkit-search-cancel-button {display:none}
.mx-shell .mx-catalog .mly-category-option {scroll-margin-block:6px calc(var(--mx-target) + 24px)}
.mx-shell .mx-catalog .mly-category-option:focus-within {outline:2px solid var(--mx-action);outline-offset:-2px}
.mx-shell .mx-catalog .mly-category-pagination {font-variant-numeric:tabular-nums}
@container mx (height < 230px) or (420px <= height < 560px) {
  .mx-shell .mx-catalog .mly-category-actions {position:static}
}
@container mx-detection (width < 300px) {
  .mx-shell .mx-catalog .mly-category-pagination {grid-template-columns:repeat(2,minmax(0,1fr))!important}
  .mx-shell .mx-catalog .mly-category-pagination small {grid-column:1/-1;grid-row:1}
}
.mx-shell .mx-editor :is(input,select):focus-visible {outline:2px solid var(--mx-action);outline-offset:-2px}
.mx-frame { flex:1 1 0; min-height:0; container:mx / size; position:relative; }
.mx-shell {
  --mx-target:32px; --mx-line:var(--mly-theme-border); --mx-action:var(--mly-theme-accent);
  display:grid; grid-template-columns:minmax(0,1fr); grid-template-rows:auto minmax(0,1fr);
  height:100%; background:var(--mly-theme-panel);color:var(--mly-theme-text);font:inherit;
}
.mx-shell>.mly-viewer-workspace {grid-area:2/1;}
.mx-commands,.mx-layers header,.mx-layer {display:flex;align-items:center;border-bottom:1px solid var(--mx-line);padding:2px 6px;gap:4px}
.mx-commands {grid-area:1/1/2/-1;background:var(--mly-theme-chrome);border-color:var(--mly-theme-rail-divider,var(--mx-line))}
.mx-shell .mx-commands button {position:relative;font-variant-numeric:tabular-nums}
.mx-shell .mx-commands button[data-active=true]::after {
  content:""; position:absolute; inset-block-start:3px; inset-inline-end:3px;
  width:6px;height:6px;border-radius:50%;background:var(--mx-action);outline:1px solid var(--mly-theme-chrome)
}
.mx-shell .mx-commands button[aria-expanded=true] {box-shadow:inset 0 -2px var(--mx-action)}
.mx-shell .mx-commands .mx-transport button.mx-play:enabled {color:var(--mx-action);background:var(--mly-theme-selected)}
.mx-shell .mx-commands .mx-transport button.mx-play:enabled:is(:active,[data-playing=true]) {background:var(--mx-action);color:var(--mly-theme-panel)}
.mx-shell .mx-commands .mx-transport button:last-child:not(:active,:focus-visible,[aria-expanded=true])::before {
  content:"";position:absolute;left:0;top:23%;height:54%;width:1px;background:var(--mly-theme-rail-divider,var(--mx-line))
}
@container mx (width >= 490px) { .mx-shell .mx-commands {padding-inline:6px;gap:3px} }
@container mx (width >= 490px) { .mx-shell .mx-commands button[data-active=true]::after {display:none} }
.mx-shell .mx-commands .mx-transport button.mx-play:focus-visible {outline-color:currentColor}
@media(forced-colors:active) { .mx-shell .mx-commands button[data-active=true]::after {background:ButtonText;forced-color-adjust:none} }
.mx-commands button span {white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mx-commands {flex-wrap:wrap;gap:0;padding-inline:2px;min-width:0}
.mx-shell .mx-commands > button:has(span) {flex:0 1 auto;max-inline-size:calc((100% - var(--mx-target) - 8px) / 2)}
@container mx (width >= 490px) {
  .mx-shell .mx-commands:has(.mx-transport) > button:has(span) {
    max-inline-size:calc((100% - 5 * var(--mx-target) - 24px) / 2)
  }
}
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
.mx-shell :is(.mx-commands,.mx-layers) button:enabled:is([aria-expanded=true],[aria-pressed=true]) {
  background:var(--mly-theme-control);color:var(--mx-action)
}
@media (hover:hover) and (pointer:fine) {
  .mx-shell :is(.mx-commands,.mx-layers) button:enabled:hover {
    background:var(--mly-theme-hover,var(--mly-theme-control));color:var(--mx-action)
  }
  .mx-shell .mx-commands .mx-transport button.mx-play:enabled:hover {background:var(--mx-action);color:var(--mly-theme-panel)}
}
.mx-shell :is(.mx-commands,.mx-layers) button:disabled {opacity:.55;cursor:default}
.mx-shell :is(.mx-commands,.mx-layers) svg {flex:none}
.mx-shell :is(.mx-commands,.mx-layers) button:focus-visible,.mx-shell .mx-find:focus-visible {outline:2px solid var(--mx-action);outline-offset:-2px}
.mx-layers {grid-area:2/1;overflow:auto;overscroll-behavior:contain;scrollbar-color:var(--mx-line) transparent}
.mx-layers header {justify-content:space-between;padding-inline-start:14px;font-size:.9375rem;line-height:1.35;font-weight:600;overflow-wrap:anywhere}
.mx-shell .mx-layers > header > button {max-inline-size:50%;white-space:normal;font-size:.8125rem;font-weight:500;line-height:1.35}
@container mx (height < 150px) {
  .mx-shell > .mx-floating header {position:static}
  /* Keep one scroll region when the header would consume most of the panel. */
  .mx-shell > .mx-layers.mx-coverage {overflow:auto}
  .mx-shell > .mx-coverage .mx-fields {flex:none;overflow:visible}
}
.mx-layer {flex-wrap:wrap;padding-block:5px}
.mx-shell .mx-layer button:first-child {font-size:.8125rem;gap:8px;min-inline-size:0;white-space:normal;flex:1 1 0;text-align:start;justify-content:flex-start}
.mx-shell .mx-layer .mx-layer-label {
  display:block;min-width:0;line-height:1.25;position:relative;top:.06em
}
.mx-layer small {flex-basis:100%;padding-inline:8px}
.mx-layers:not(.mx-floating) + .mly-viewer-workspace {visibility:hidden;pointer-events:none}
.mx-shell button.mx-find {margin-top:12px;background:var(--mly-theme-text);color:var(--mly-theme-panel);font-weight:600}
.mx-prepare {position:absolute;inset:0;display:grid;place-items:center;background:var(--mly-theme-panel);pointer-events:none;z-index:5}
@container mx (width < 340px) {.mx-commands button span {display:none}}
.mx-shell .mx-commands button {box-sizing:border-box}
@container mx (width <= 600px) or (height <= 360px) {
  .mx-shell .mx-commands {padding-block:0}
  .mx-shell .mx-commands button svg {max-width:16px;max-height:16px}
  .mx-shell .mx-commands .mx-transport {align-items:center}
  .mx-shell .mx-commands .mx-transport button {align-items:center;justify-content:center}
  .mx-shell .mx-commands .mx-transport button.mx-play {border:3px solid transparent;background-clip:padding-box!important}
  .mx-shell .mx-commands button {min-block-size:min(39px,var(--mx-target))}
}
.mx-shell .mx-commands button.mx-more {display:none}
/* Seven controls plus two 2px insets. Keep More available in narrow desktop embeds too. */
  @container mx (width < 228px) {
    .mx-shell .mx-commands:has(.mx-transport) button.mx-more {display:inline-flex}
    .mx-shell .mx-commands:has(.mx-transport) .mx-more[aria-expanded=false] ~ button,
    .mx-shell .mx-commands:has(.mx-more[aria-expanded=true]) .mx-transport {display:none}
    .mx-shell .mx-commands:dir(rtl) .mx-more[aria-expanded=true] svg {transform:scaleX(-1)}
  }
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
  .mx-layers:not(.mx-floating) + .mly-viewer-workspace {visibility:visible;pointer-events:auto}
}
/* The status bar takes up to 44px outside the measured frame. */
@container mx (width >= 800px) and (height >= 380px) {
  .mx-shell {grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto minmax(0,1fr)}
  .mx-layers:not(.mx-floating) + .mly-viewer-workspace {visibility:visible;pointer-events:auto}
  .mx-layers {grid-area:2/2;width:clamp(288px,32cqw,352px);max-height:none;border-top:0;border-inline-start:1px solid var(--mx-line)}
}

.mx-shell {position:relative;--mx-inspector-card-width:clamp(254px,30cqw,300px)}
.mx-shell :is(.mx-commands,.mx-layers) button:enabled:active {
  background:var(--mly-theme-selected);color:var(--mx-action);box-shadow:none
}
@media (prefers-reduced-motion:reduce) {
  .mx-shell :is(.mx-commands,.mx-layers,.mapillary-image-tray) button {transition:none!important;animation:none!important}
  .mx-shell .mx-film > div {scroll-behavior:auto!important}
}
.mx-shell > .mx-layers.mx-floating {
  position:absolute; grid-area:2/1/3/2; inset-block-start:6px; inset-inline-end:6px;
  inline-size:min(248px,calc(100% - 12px)); max-block-size:calc(100% - 12px); box-sizing:border-box;
  background:var(--mly-theme-panel); border:1px solid var(--mly-theme-border); border-radius:6px;
  z-index:10100; box-shadow:0 4px 12px #0003; scrollbar-width:thin; overflow-wrap:anywhere
}
.mx-floating header {position:sticky;top:0;background:var(--mly-theme-panel);z-index:1}
.mx-floating .mx-layer:last-child {border-bottom:0}
.mx-floating .mx-layer button:first-child {min-inline-size:0;white-space:normal}
/* The transport lives above imagery. Center SDK options on the whole pane. */
.mx-shell:has(.mx-transport) .mly-viewer-workspace .mapillary-sequence-container {
  left:0!important;right:0!important;width:auto!important;--mx-options-height:min(36px,var(--mx-target))
}
.mx-shell:has(.mx-transport) .mly-viewer-workspace .mapillary-sequence-container > .mapillary-sequence-controls-expanded {
  position:absolute;top:4px;left:50%;transform:translateX(-50%)!important;
  display:flex; width:min(100%,88px)!important; height:var(--mx-options-height)!important;
  border-radius:5px;background:var(--mly-theme-panel);box-shadow:0 2px 6px #0003
}
.mx-shell:has(.mx-transport) .mly-viewer-workspace .mapillary-sequence-container > .mapillary-sequence-controls-expanded >
:is(.mapillary-sequence-playback-button,.mapillary-sequence-timeline-button) {
  position:static;display:flex;align-items:center;justify-content:center;flex:1;min-width:0;height:100%;width:auto;border-radius:4px!important
}
.mx-shell:has(.mx-transport) .mly-viewer-workspace .mapillary-sequence-container:has(> .mapillary-sequence-controls-expanded) >
:is(.mapillary-sequence-playback,.mapillary-sequence-timeline):not(:empty) {
  top:calc(var(--mx-options-height) + 8px)!important;left:50%;width:min(100%,176px);
  background:var(--mly-theme-panel);border:1px solid var(--mx-line)
}
`;
