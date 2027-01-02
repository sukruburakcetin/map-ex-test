import { React } from 'jimu-core';
import { WidgetLocaleContext } from '../../i18n/WidgetLocale';

interface Props {
  details?:Array<[string,string]>;
  expand?:()=>void;
  fullscreen?:boolean;
  sample?:object;
  countNearby?:()=>number[];
  height:string;
  localHeight?:string;
  distance:string;
  altitude:string;
  altitudeLabel:string;
  source:string;
  lat:string;
  lon:string;
  close:()=>void;
  copy:()=>void;
  locate?:()=>void;
  isolate?:()=>void;
}

const rules=`
.mly-point-dock{color:var(--mly-theme-text);font:inherit;font-size:.8125rem;line-height:1.4;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;pointer-events:auto}
.mly-point-dock .mly-point-card{padding:2px 0 10px;border-block-end:1px solid var(--mly-theme-border);margin-block-end:8px}
.mly-point-dock.pc-fullscreen{position:absolute;inset-inline-start:8px;top:clamp(48px,12%,76px);width:min(290px,calc(100% - 64px));max-height:max(44px,calc(100% - 144px));overflow:auto;overscroll-behavior:contain;background:var(--mly-theme-panel);border:1px solid var(--mly-theme-border);border-radius:6px;z-index:45}
.pc-fullscreen .mly-point-card{padding:6px 10px;margin:0;border:0}
.mx-shell>.mx-inspector:not(.is-open):has(>.pc-summary){width:max-content!important;max-width:calc(100% - 12px);margin:6px}
.mx-shell:not(:has(.mx-transport)):has(.mapillary-sequence-stepper)>.mx-inspector:not(.is-open):has(>.pc-summary){margin-block-start:52px}
.pc-summary{display:flex;align-items:stretch;min-width:0;overflow:auto;overscroll-behavior:contain}
.pc-summary button{display:flex;align-items:center;justify-content:center;gap:8px;background:transparent;color:var(--mly-theme-text);font:inherit;cursor:pointer;min-block-size:var(--mx-target,36px);min-width:var(--mx-target,36px);padding:4px;border:0}
.pc-summary .pc-reopen{min-width:0;padding-inline:10px;flex-wrap:wrap;gap:4px 10px;border-inline-end:1px solid var(--mly-theme-border)}
.pc-summary bdi{font-weight:600}
.pc-summary .pc-reopen svg,.mly-point-card header>svg{color:var(--mly-theme-accent)}
.pc-summary button:focus-visible{outline:2px solid var(--mly-theme-accent);outline-offset:-3px}
.pc-summary button:hover{background:var(--mly-theme-chrome)}
.mly-point-card button{color:inherit;font:inherit;cursor:pointer;min-height:36px;border-radius:4px;border:1px solid var(--mly-theme-border);background:var(--mly-theme-chrome);padding:5px 8px}
.mly-point-card button:hover{background:var(--mly-theme-input)}
.mly-point-card button:focus-visible{outline:2px solid var(--mly-theme-accent);outline-offset:-3px}
.mly-point-card header,.mly-point-card .pc-line{display:flex;align-items:center;gap:8px;justify-content:space-between}
.mly-point-card header strong{flex:1;font-size:14px}
.mly-point-card header button{background:transparent;border:0;min-width:36px;display:grid;place-items:center}
.mly-point-card .pc-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.mly-point-card .pc-stats{padding:8px 0 10px;border-bottom:1px solid var(--mly-theme-border)}
.mly-point-card .pc-stats b{display:block;font-size:20px;font-weight:600}
.mly-point-card .pc-stats span,.mly-point-card .pc-line span{font-size:12px;color:var(--mly-theme-muted)}
.mly-point-card .pc-line{margin:8px 0;align-items:baseline}
.mly-point-card .pc-line bdi{text-align:end;min-width:0}
.mly-point-card .pc-density{box-sizing:border-box;width:100%;margin:4px 0 10px;padding:8px;border:1px solid var(--mly-theme-border);border-radius:4px;background:var(--mly-theme-chrome)}
.mly-point-card .pc-density summary{cursor:pointer;color:var(--mly-theme-text);font-size:12px}
.mly-point-card .pc-density summary b{float:inline-end;color:var(--mly-theme-text);font-variant-numeric:tabular-nums}
.mly-point-card .pc-density small{display:block;color:var(--mly-theme-muted);font-size:11px;line-height:1.4}
.mly-point-card .pc-density .pc-line{margin:5px 0}
.mly-point-card button.pc-density{font-size:12px}
.mly-point-card .pc-pair>*{min-width:0;white-space:normal;overflow-wrap:anywhere}
.mly-point-card .pc-copy{min-width:0;white-space:normal}
.mly-point-card .pc-copy bdi{min-width:0;overflow-wrap:anywhere}
.mly-point-card .pc-line b{text-align:end;font-weight:500}
.mly-point-card .pc-copy{display:flex;align-items:center;justify-content:space-between;width:100%;gap:4px;margin-bottom:8px;font-size:12px}
.mly-point-card svg{flex:none}
.mly-point-card .pc-more.pc-folded{display:none}
.mly-point-card .pc-pair button:only-child{grid-column:1/-1}
.mly-point-card .pc-line b,.mly-point-card .pc-line span{min-width:0}
@media (pointer:coarse){.mly-point-card button,.pc-summary button{min-block-size:44px}}
`;

export function PointDetailsCard(props:Props) {
  const {t,owned}=React.useContext(WidgetLocaleContext);
  const [nearby,setNearby]=React.useState<{sample:object;counts:number[]} | null>(null);
  const [open,setOpen]=React.useState(!props.fullscreen);
  React.useEffect(()=>{
    const escape=(e:KeyboardEvent)=>{
      if (e.key==='Escape' && !e.defaultPrevented) {
        e.preventDefault();
        e.stopPropagation();
        props.close();
      }
    };
    document.addEventListener('keydown',escape);
    return ()=>document.removeEventListener('keydown',escape);
  },[props.close]);
  const icon=(path:string,stroke='currentColor')=><svg width="18" height="18" viewBox="0 0 24 24"
    fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path}/></svg>;
  const label=props.localHeight!=null ? owned('Above local ground') : t('cloudCardHeight');
  if (props.expand) return <div className="mly-point-dock pc-summary">
    <style>{rules}</style>
    <button type="button" className="mly-text-action pc-reopen" onClick={props.expand} aria-expanded={false}
      aria-label={[t('cloudPointDetails'),label,props.localHeight ?? props.height,t('cloudHorizontal'),props.distance].join(' · ')}>
      <span>{label} <bdi>{props.localHeight ?? props.height}</bdi></span>
      <span>{t('cloudHorizontal')} <bdi>{props.distance}</bdi></span>
      {icon('M9 6l6 6-6 6')}
    </button>
    <button type="button" aria-label={t('uiClose')+' · '+t('cloudPointDetails')} onClick={props.close}>{icon('M6 6l12 12M18 6L6 18')}</button>
  </div>;
  return <div className={'mly-point-dock'+(props.fullscreen?' pc-fullscreen':'')}
    onKeyDown={e=>{if (e.key==='Escape') {e.stopPropagation(); e.preventDefault(); props.close();}}}>
    <style>{rules}</style>
    <section className="mly-point-card" aria-label={t('cloudPointDetails')} onClick={e=>e.stopPropagation()}>
      <header>
        {icon('M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6')}
        <strong>{t('cloudPointDetails')}</strong>
        <button type="button" className="pc-expand" aria-label={t('cloudPointDetails')} aria-expanded={open}
          onClick={()=>setOpen(!open)}>{icon(open?'M6 9l6 6 6-6':'M6 15l6-6 6 6')}</button>
        <button type="button" aria-label={t('uiClose')+' · '+t('cloudPointDetails')} onClick={props.close}>{icon('M6 6l12 12M18 6L6 18')}</button>
      </header>
      <div className="pc-pair pc-stats" role="status" aria-atomic="true">
        <div><b>{props.localHeight ?? props.height}</b><span>{props.localHeight != null ? owned('Above local ground') : t('cloudCardHeight')}</span></div>
        <div><b>{props.distance}</b><span>{t('cloudHorizontal')}</span></div>
      </div>
      <div className={open?"pc-more":"pc-more pc-folded"}>
        <div className="pc-line"><span>{t('appSource')}</span><bdi>{props.source}</bdi></div>
        {!!props.details?.length && <details className="pc-density">
          <summary>{owned('Classification')}</summary>
          {props.details.map(([name,value])=><div key={name} className="pc-line"><span>{owned(name)}</span><bdi>{value}</bdi></div>)}
        </details>}
        {props.localHeight != null && <div className="pc-line"><span>{owned('Height from cloud reference')}</span><b>{props.height}</b></div>}
        <div className="pc-line"><span>{props.altitudeLabel}</span><b>{props.altitude}</b></div>
        {props.sample && props.countNearby && (nearby && nearby.sample===props.sample
          ? <details className="pc-density">
              <summary><b>{nearby.counts[2]}</b>{owned('Points within 1 m')}</summary>
              {[0.25,0.5,1,2].map((radius,i)=><div key={radius} className="pc-line">
                <span>{radius} m</span><b>{nearby.counts[i]}</b>
              </div>)}
              <small>{owned('Full cloud, including this point and hidden points. Counts do not indicate accuracy.')}</small>
            </details>
          : <button type="button" className="mly-text-action pc-density" onClick={()=>setNearby({sample:props.sample!,counts:props.countNearby!()})}>
              {owned('Count nearby points')}
            </button>)}
        <button type="button" className="pc-copy" onClick={props.copy}
          aria-label={t('uiCopyCoordinates',{lat:props.lat,lon:props.lon})} title={t('uiCopyCoordinates',{lat:props.lat,lon:props.lon})}>
          <bdi dir="ltr">{props.lat}, {props.lon}</bdi>
          {icon('M9 9h11v12H9z M5 15H3V3h11v2')}
        </button>
        <div className="pc-pair">
          {props.locate && <button className="mly-text-action" type="button" onClick={props.locate}>{t('uiShowOnMap')}</button>}
          {props.isolate && <button className="mly-text-action" type="button" onClick={props.isolate}>{t('cloudIsolateSource')}</button>}
        </div>
      </div>
    </section>
  </div>;
}
