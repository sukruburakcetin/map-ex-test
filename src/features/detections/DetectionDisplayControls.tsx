/** @jsx jsx */
import { React, jsx } from 'jimu-core';
import { useWidgetLocale } from '../../i18n/WidgetLocale';

interface Props { onDismiss: () => void; mapView?: __esri.MapView | __esri.SceneView; appearanceStyle?: React.CSSProperties; zoom?: number; labels?: boolean; onLabels?(enabled:boolean):void; reduceOverlap?: boolean; onOverlap?(reduce:boolean):void; mode?: 'selected' | 'highlight'; onMode?(value: 'selected' | 'highlight'):void; label: string; scale: number; opacity: number; onScale(value: number): void; onOpacity(value: number): void; onReset(): void; }
/** User-opened local styling controls; no map listeners or data requests. */
export function DetectionDisplayControls({onDismiss:close,zoom,label,scale,opacity,onScale,onOpacity,onReset,mode='selected',onMode,reduceOverlap=false,onOverlap,labels=false,onLabels}: Props) {
  const {t,owned,direction,formatLocale}=useWidgetLocale();
  const percent=(v:number)=>new Intl.NumberFormat(formatLocale,{style:'percent',maximumFractionDigits:0}).format(v);
  const opacityPct=Math.round(opacity*100);
  const opacityName=label+' · '+owned('Opacity');
  const button:React.CSSProperties={minHeight:36,padding:'5px 7px',border:'1px solid var(--mly-theme-border, #648b7366)',borderRadius:5,color:'inherit',background:'var(--mly-theme-control, #244633)',font:'inherit',cursor:'pointer'};
  return <div role="group" aria-label={label} dir={direction} className="mly-detection-display-menu" style={{padding:12}}>
      <style>{`.mly-detection-display-menu button{font:inherit!important;min-width:0;white-space:normal;overflow-wrap:anywhere}.mly-detection-display-menu .mly-detection-size-options button{white-space:nowrap;overflow-wrap:normal;padding-inline:3px!important}.mly-detection-display-menu input{box-sizing:border-box;max-width:100%}
        .mly-detection-display-menu button[aria-pressed=true]{box-shadow:inset 0 0 0 1px currentColor;font-weight:600!important}
        .mly-detection-display-menu label,.mly-detection-display-menu output{font:inherit!important;color:inherit}
        .mly-detection-display-menu output{font-weight:600!important}
        @media(hover:hover){.mly-detection-display-menu button:enabled:hover{background:var(--mly-theme-hover,#24533d)!important}}
        .mly-detection-display-menu .mly-detection-size-options{font-variant-numeric:tabular-nums}
        .mly-detection-display-menu output{float:inline-end;color:inherit;padding:0;font-variant-numeric:tabular-nums}
        @container mx-detection (max-width:310px){.mly-detection-size-options{grid-template-columns:repeat(3,1fr)!important}}
        @media(any-pointer:coarse){.mly-detection-display-menu button{min-height:44px!important}}`}</style>
      <div style={{marginTop:10}}>{t('size')}</div>
      <div role="group" aria-label={t('iconSize',{label})} className="mly-detection-size-options" style={{display:'grid',gridTemplateColumns:'repeat(5,minmax(0,1fr))',gap:4,marginTop:4}}>{[.75,1,1.25,1.5,2].map(value=><button key={value} type="button" className="mly-text-action" aria-pressed={value===scale} onClick={()=>onScale(value)} style={{...button,background:value===scale?'var(--mly-theme-selected, #347852)':'var(--mly-theme-control, #244633)'}}>{percent(value)}</button>)}</div>
      <div role="group" aria-label={opacityName} style={{marginBlock:10}}>
        <div>{owned('Opacity')} <output>{percent(opacity)}</output></div>
        <div style={{display:'grid',gridTemplateColumns:'auto minmax(0,1fr) auto',gap:6,alignItems:'center',marginTop:4}}>
          <button type="button" style={{...button,minWidth:'var(--mx-target,36px)'}} aria-label={opacityName+' − '+percent(.05)}
            disabled={opacityPct<=20} onClick={()=>onOpacity(Math.max(20,opacityPct-5)/100)}>−</button>
          <input aria-label={opacityName} aria-valuetext={percent(opacity)} type="range" min="20" max="100" step="5" value={opacityPct}
            onChange={event=>onOpacity(Number(event.target.value)/100)} style={{margin:0,width:'100%',minWidth:0,minHeight:32,accentColor:'var(--mly-theme-check, #63c38e)'}}/>
          <button type="button" style={{...button,minWidth:'var(--mx-target,36px)'}} aria-label={opacityName+' + '+percent(.05)}
            disabled={opacityPct>=100} onClick={()=>onOpacity(Math.min(100,opacityPct+5)/100)}>+</button>
        </div>
      </div>
      <div style={{paddingTop:10,borderTop:'1px solid var(--mly-theme-border, #648b73)'}}>{owned('Category display')}</div>
      <div role="group" aria-label={owned('Category display')} style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6,marginTop:8}}>
        {(['selected','highlight'] as const).map(value=><button key={value} type="button" className="mly-text-action" aria-pressed={mode===value} onClick={()=>{try{if(sessionStorage.getItem('mlyDisplayDebug')==='1')console.info('[Mapillary display mode]',JSON.stringify({stage:'button',requested:value,current:mode,hasCallback:typeof onMode==='function'}));}catch{}onMode?.(value);}} style={{...button,background:mode===value?'var(--mly-theme-selected, #347852)':'var(--mly-theme-control, #244633)'}}>{mode===value && <span aria-hidden="true">✓ </span>}{owned(value==='selected'?'Selected only':'Highlight matches')}</button>)}
      </div>
      {mode==='highlight'&&<div style={{fontSize:11,opacity:.75,marginTop:6}}>{owned('Dimmed categories provide context. Only selected categories can be opened or exported.')}</div>}
      <div style={{marginTop:10}}>{owned('Icon overlap')}</div>
      <div role="group" aria-label={owned('Icon overlap')} style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6,marginTop:4}}>
        {[false,true].map(reduce=><button key={String(reduce)} type="button" className="mly-text-action" aria-pressed={reduce===reduceOverlap} onClick={()=>onOverlap?.(reduce)} style={{...button,background:reduce===reduceOverlap?'var(--mly-theme-selected, #347852)':'var(--mly-theme-control, #244633)'}}>{reduce===reduceOverlap && <span aria-hidden="true">✓ </span>}{owned(reduce?'Reduce overlap':'Show all icons')}</button>)}
      </div>
      <button className="mly-text-action mly-compact-action" type="button" role="switch" aria-checked={labels} onClick={()=>onLabels?.(!labels)}
        style={{...button,display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,width:'100%',marginTop:8,textAlign:'start',paddingInline:0,background:'transparent',border:0}}>
        {owned('Show labels at zoom 18+')}
        <span aria-hidden="true" style={{display:'flex',flex:'none',alignItems:'center',justifyContent:labels?'flex-end':'flex-start',width:32,height:18,boxSizing:'border-box',borderRadius:12,border:'1px solid currentColor',padding:2,background:labels?'var(--mly-theme-check,#63c38e)':'transparent'}}>
          <span style={{width:12,height:12,borderRadius:'50%',background:labels?'var(--mly-theme-input,#10241c)':'currentColor'}}/>
        </span>
      </button>
      {labels && (zoom === undefined || zoom < 18) && <div role="status" style={{fontSize:11,opacity:.8,marginTop:6}}>{owned('Zoom to 18+ to see labels.')}</div>}
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6,marginTop:12,paddingTop:10,borderTop:'1px solid var(--mly-theme-border, #648b73)'}}><button type="button" className="mly-text-action" onClick={onReset} style={{...button,background:'transparent',borderColor:'transparent'}}><span aria-hidden="true">↺ </span>{t('featureResetDisplay')}</button><button type="button" className="mly-text-action" onClick={close} style={{...button,background:'var(--mly-theme-check,#63c38e)',color:'var(--mly-theme-input,#10241c)'}}>{t('featureDone')}</button></div>
  </div>;
}
