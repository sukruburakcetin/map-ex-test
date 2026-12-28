import { React } from 'jimu-core';
import { WidgetLocaleContext } from '../../i18n/WidgetLocale';

interface Props {
  sample?:object;
  countNearby?:()=>number[];
  height:string;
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
.mly-point-dock{position:absolute;inset:0;pointer-events:none;container-type:size;z-index:45}
.mly-point-card{position:absolute;inset-inline-start:14px;bottom:72px;width:min(298px,calc(100% - 28px));max-height:calc(100% - 84px);overflow:auto;overscroll-behavior:contain;pointer-events:auto;box-sizing:border-box;background:#10261ff7;color:#f4fbf7;border:1px solid #477768;border-radius:14px;padding:10px 12px 12px;box-shadow:0 6px 22px #00140e45;font:13px/1.35 system-ui,sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.mly-point-card button{color:inherit;font:inherit;cursor:pointer;min-height:36px;border-radius:8px;border:1px solid #487464;background:#193e32;padding:5px 8px}
.mly-point-card button:hover{background:#235544}
.mly-point-card button:focus-visible{outline:2px solid #72ecdb;outline-offset:-3px}
.mly-point-card header,.mly-point-card .pc-line{display:flex;align-items:center;gap:8px;justify-content:space-between}
.mly-point-card header strong{flex:1;font-size:14px}
.mly-point-card header button{background:transparent;border:0;min-width:36px;display:grid;place-items:center}
.mly-point-card .pc-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.mly-point-card .pc-stats{padding:8px 0 10px;border-bottom:1px solid #335449}
.mly-point-card .pc-stats b{display:block;font-size:20px;font-weight:600}
.mly-point-card .pc-stats span,.mly-point-card .pc-line span{font-size:12px;color:#b7d6c9}
.mly-point-card .pc-line{margin:8px 0;align-items:baseline}
.mly-point-card .pc-line bdi{text-align:end;min-width:0}
.mly-point-card .pc-density{box-sizing:border-box;width:100%;margin:4px 0 10px;padding:8px;border:1px solid #335449;border-radius:8px;background:#16372e}
.mly-point-card .pc-density summary{cursor:pointer;color:#c1e5d4;font-size:12px}
.mly-point-card .pc-density summary b{float:inline-end;color:#fff;font-variant-numeric:tabular-nums}
.mly-point-card .pc-density small{display:block;color:#bdd9cd;font-size:11px;line-height:1.4}
.mly-point-card .pc-density .pc-line{margin:5px 0}
.mly-point-card button.pc-density{font-size:12px}
.mly-point-card .pc-pair>*{min-width:0;white-space:normal;overflow-wrap:anywhere}
.mly-point-card .pc-copy{min-width:0;white-space:normal}
.mly-point-card .pc-copy bdi{min-width:0;overflow-wrap:anywhere}
.mly-point-card .pc-line b{text-align:end;font-weight:500}
.mly-point-card .pc-copy{display:flex;align-items:center;justify-content:space-between;width:100%;gap:4px;margin-bottom:8px;font-size:12px}
.mly-point-card svg{flex:none}
.mly-point-card .pc-expand{display:none}
@container (max-width:520px) or (max-height:400px){
 .mly-point-card{inset-inline:8px;bottom:60px;width:auto;max-height:calc(100% - 68px);padding:6px 10px 8px}
 .mly-point-card .pc-expand{display:grid}
 .mly-point-card .pc-stats{padding:0 0 3px;border:0}
 .mly-point-card .pc-stats b{font-size:17px}
 .mly-point-card .pc-more.pc-folded{display:none}
}
@container (min-width:521px) and (min-height:401px){.mly-point-card .pc-more.pc-folded{display:block}}
`;

export function PointDetailsCard(props:Props) {
  const {t,owned}=React.useContext(WidgetLocaleContext);
  const [nearby,setNearby]=React.useState<{sample:object;counts:number[]} | null>(null);
  const [open,setOpen]=React.useState(false);
  React.useEffect(()=>{
    const escape=(e:KeyboardEvent)=>{
      if (e.key==='Escape' && !e.defaultPrevented) {
        e.preventDefault();
        e.stopPropagation();
        props.close();
      }
    };
    document.addEventListener('keydown',escape,true);
    return ()=>document.removeEventListener('keydown',escape,true);
  },[props.close]);
  const icon=(path:string,stroke='currentColor')=><svg width="18" height="18" viewBox="0 0 24 24"
    fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path}/></svg>;
  return <div className="mly-point-dock">
    <style>{rules}</style>
    <section className="mly-point-card" aria-label={t('cloudPointDetails')} onClick={e=>e.stopPropagation()}>
      <header>
        {icon('M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6','#53e1f6')}
        <strong>{t('cloudPointDetails')}</strong>
        <button type="button" className="pc-expand" aria-label={t('cloudPointDetails')} aria-expanded={open}
          onClick={()=>setOpen(!open)}>{icon(open?'M6 9l6 6 6-6':'M6 15l6-6 6 6')}</button>
        <button type="button" aria-label={t('uiClose')} onClick={props.close}>{icon('M6 6l12 12M18 6L6 18')}</button>
      </header>
      <div className="pc-pair pc-stats" role="status" aria-atomic="true">
        <div><b>{props.height}</b><span>{t('cloudCardHeight')}</span></div>
        <div><b>{props.distance}</b><span>{t('cloudHorizontal')}</span></div>
      </div>
      <div className={open?"pc-more":"pc-more pc-folded"}>
        <div className="pc-line"><span>{t('appSource')}</span><bdi>{props.source}</bdi></div>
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
