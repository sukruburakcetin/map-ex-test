/** @jsx jsx */
import { CloudInfoIcon } from './PointCloudStatusSection';
import { useWidgetLocale } from '../../i18n/WidgetLocale';
import { React, jsx } from 'jimu-core';
import type { InfoBoxProps } from '../../components/types';
import { cloudCorridorButtonStyle, cloudCorridorDividerStyle, cloudCorridorPanelStyle,
  cloudCorridorHeaderStyle, cloudCorridorHelpButtonStyle, cloudCorridorHelpPanelStyle,
  cloudCorridorTitleStyle, cloudCorridorHintStyle, cloudCorridorSliderStyle,
  cloudCorridorScaleStyle } from '../../styles/pointCloudControls';

export type PointCloudCorridorControlsProps = Pick<InfoBoxProps, 'cloudArea' | 'onCloudAreaChange' | 'pointCloudLength' | 'pointCloudMaxLength' | 'pointCloudActualLength' | 'onLengthChange' | 'pointCloudWidth' | 'pointCloudMaxWidth' | 'pointCloudActualWidth' | 'onWidthChange' | 'pointCloudCorridorPointCount'> & {
 sliderDragValue: number | null;
 sliderDragWidthValue: number | null;
 onLengthDragChange: (value: number | null) => void;
 onWidthDragChange: (value: number | null) => void;
};

const rangeKeys = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);

/** Preview continuous input, then apply the expensive cloud update once per gesture. */
function useCorridorRange(preview: (value: number | null) => void, apply?: (value: number) => void) {
  const gesture = React.useRef<"pointer" | "key" | null>(null);
  const draft = React.useRef<number | null>(null);
  // A drilldown can close before pointerup. Release the transient GPU clip.
  const latestPreview = React.useRef(preview);
  latestPreview.current = preview;
  React.useEffect(() => () => {
    if (draft.current != null) latestPreview.current(null);
  }, []);
  const commit = (value: number) => apply?.(value);
  function finish(cancel = false) {
    const value = draft.current;
    gesture.current = null;
    draft.current = null;
    if (value == null) return;
    preview(null);
    if (!cancel) commit(value);
  }
  return {
    onPointerDown: () => { gesture.current = "pointer"; },
    onPointerUp: () => finish(),
    onPointerCancel: () => finish(true),
    onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (!rangeKeys.has(event.key)) return;
      event.stopPropagation();
      gesture.current = "key";
    },
    onKeyUp: (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (gesture.current === "key" && rangeKeys.has(event.key)) finish();
    },
    onBlur: () => finish(),
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      const value = event.currentTarget.valueAsNumber;
      // Assistive technology can change a range without pointer or keyboard events.
      if (gesture.current == null) return commit(value);
      draft.current = value;
      preview(value);
    },
  };
}

function CorridorAxis({bounded, label, min, max, value, draft, preview, apply, decrease, increase}: {
  bounded?: boolean; label: string; min: number; max: number; value: number; draft: number | null;
  preview: (n:number | null)=>void; apply: (n:number)=>void; decrease: string; increase: string;
}) {
  const {t,presentation} = useWidgetLocale();
  const last = React.useRef(max);
  const events = useCorridorRange(preview,apply);
  const full = value <= 0;
  const current = draft ?? (full ? max : value);
  const metres = (n:number) => presentation.number(n) + ' ' + t('uiM');
  const active = full && draft == null;
  const step = (direction:number) => apply(full ? max : Math.min(max,Math.max(min,value+direction*5)));
  return <div role="group" aria-label={label} style={{fontSize:10,minWidth:0}}>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:3,marginBottom:3,flexWrap:'wrap'}}>
      <strong style={{flex:'1 1 42px',lineHeight:1.2}}>{label}</strong>
      {!bounded && <button className="mly-text-action" type="button" aria-pressed={full} aria-label={label+' · '+t('uiFull')}
        style={{...cloudCorridorButtonStyle,width:'auto',height:'auto',minHeight:24,maxWidth:'100%',padding:'2px 5px',
          fontSize:10,background:full?'var(--mly-action-active)':'transparent',
          color:full?'var(--mly-theme-accent, #53dc9b)':'inherit',
          borderColor:full?'currentColor':'var(--mly-theme-border, #638974)'}}
        onClick={()=>{if(!full)last.current=value;apply(full?Math.min(max,last.current):0);}}>{t('uiFull')}</button>}
    </div>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:2}}>
      <button type="button" aria-label={decrease} disabled={!full && current<=min} onClick={()=>step(-1)}
        style={{...cloudCorridorButtonStyle,opacity:!full && current<=min ? .4 : 1}}>−</button>
      <bdi style={{fontSize:11,fontWeight:650,fontVariantNumeric:'tabular-nums',color:'var(--mly-theme-accent, #53dc9b)'}}>
        {active ? t('uiFull') : metres(current)}
      </bdi>
      <button type="button" aria-label={increase} disabled={full || current>=max} onClick={()=>step(1)}
        style={{...cloudCorridorButtonStyle,opacity:full || current>=max ? .4 : 1}}>+</button>
    </div>
    <input className="point-cloud-slider" type="range" aria-label={label} min={min} max={max} step={5}
      value={current} aria-valuetext={active?t('uiFull'):metres(current)}
      {...events} style={{...cloudCorridorSliderStyle,opacity:active ? .45 : 1}}/>
    <div style={{...cloudCorridorScaleStyle,marginTop:0}}><bdi>{metres(min)}</bdi><bdi>{metres(max)}</bdi></div>
  </div>;
}

export const PointCloudCorridorControls: React.FC<PointCloudCorridorControlsProps> = props => {
  const {t, owned, presentation} = useWidgetLocale();
  const titleId = React.useId();
  const area = props.cloudArea ?? {mode: 'street', radius: 50, guides: true};
  const change = props.onCloudAreaChange;
  const modes = ['radius', 'street', 'all'] as const;
  const labels = {radius: t('cloudRadius'), street: t('cloudStreetMode'), all: t('uiAll')};
  return (<div
                  style={cloudCorridorPanelStyle} role="group" aria-labelledby={titleId}
                >
                  <div style={cloudCorridorHeaderStyle}>
                    <div style={{ minWidth: 0 }}>
                      <div id={titleId} style={cloudCorridorTitleStyle}>{owned('Visible area')}</div>
                      {props.pointCloudCorridorPointCount !== undefined && (
                        <div style={cloudCorridorHintStyle}>
                          {owned('{count} points', { count: presentation.number(props.pointCloudCorridorPointCount) })}
                        </div>
                      )}
                    </div>
                    <details>
                      <summary className="mly-cloud-guide" aria-label={owned('About the visible area')} style={cloudCorridorHelpButtonStyle}>
                        <CloudInfoIcon />
                      </summary>
                      <div style={{ ...cloudCorridorHelpPanelStyle, ...cloudCorridorHintStyle }}>
                        {area.mode === 'street' ? owned('Map guides follow these limits. Each value applies on both sides of the image. Full removes that axis limit.') : t('cloudLoadedOnly')}
                      </div>
                    </details>
                  </div>
    {change && <div style={{display:'flex',flexWrap:'wrap',gap:3,marginBlock:4}}>
      {modes.map(mode => <button key={mode} type="button" className="mly-text-action"
        aria-pressed={mode === area.mode}
        style={{...cloudCorridorButtonStyle,flex:'1 1 48px',width:'auto',minHeight:26,height:'auto',
          padding:'4px',background:mode === area.mode ? 'var(--mly-action-active, #21664c)' : 'transparent'}}
        onClick={() => change({...area,mode})}>{labels[mode]}</button>)}
    </div>}
    {area.mode === 'all' && <div style={cloudCorridorHintStyle}>{t('cloudLoadedOnly')}</div>}
    {area.mode === 'radius' && <CorridorAxis bounded key="radius" label={labels.radius} min={10} max={200}
      value={area.radius} draft={props.sliderDragValue} preview={props.onLengthDragChange}
      apply={radius => change?.({...area,radius})}
      decrease={labels.radius+' −5 '+t('uiM')} increase={labels.radius+' +5 '+t('uiM')} />}
    {area.mode === 'street' && <React.Fragment>
    <div style={{...cloudCorridorHintStyle,marginBlock:3}}>{t('cloudEachSide')}</div>
    <CorridorAxis label={t('cloudAlong')} min={10} max={props.pointCloudMaxLength}
      value={props.pointCloudLength} draft={props.sliderDragValue} preview={props.onLengthDragChange}
      apply={props.onLengthChange} decrease={t('uiDecreaseLengthBy5m')} increase={t('uiIncreaseLengthBy5m')} />
    {props.pointCloudWidth != null && props.onWidthChange && <React.Fragment>
      <div style={cloudCorridorDividerStyle}/>
      <CorridorAxis label={t('cloudAcross')} min={5} max={props.pointCloudMaxWidth ?? 80}
        value={props.pointCloudWidth} draft={props.sliderDragWidthValue} preview={props.onWidthDragChange}
        apply={props.onWidthChange} decrease={t('uiDecreaseWidthBy5m')} increase={t('uiIncreaseWidthBy5m')} />
    </React.Fragment>}
    </React.Fragment>}
    {change && area.mode !== 'all' && <label style={{display:'flex',alignItems:'center',gap:4,fontSize:11,minHeight:28}}>
      <input type="checkbox" checked={area.guides} onChange={event => change({...area,guides:event.currentTarget.checked})}/>
      {t('cloudGuides')}
    </label>}
  </div>);
};
