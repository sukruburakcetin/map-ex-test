/** @jsx jsx */
import { useWidgetLocale } from '../i18n/WidgetLocale';
import { React, jsx } from "jimu-core";
import { DetectionDisplayControls } from '../features/detections/DetectionDisplayControls';
import { CategoryMultiSelect } from '../features/detections/CategoryMultiSelect';
import { GlassDatePicker } from './GlassDatePicker';
import { GlassSelect } from "../components/GlassSelect";

import { FilterBarProps } from "./types";
import { organizationFilterId } from "../utils/organizationFilter";

type PanelProps = FilterBarProps & {onDismiss:()=>void};
export const FilterBar: React.FC<PanelProps> = props => props.showTurboFilterBox
    ? <CoverageFilters {...props}/> : <DetectionFilters {...props}/>;

// Coverage filters represent local calendar days, not UTC instants.
function localDate(key:string) {
    const value = new Date(key+'T00:00:00');
    return Number.isFinite(value.getTime()) ? value : null;
}
function dateKey(date:Date|null) {
    return date ? [String(date.getFullYear()).padStart(4,'0'),String(date.getMonth()+1).padStart(2,'0'),
        String(date.getDate()).padStart(2,'0')].join('-') : '';
}

function CoverageFilters(p:FilterBarProps) {
    const {t,owned} = useWidgetLocale();
    const invalid = organizationFilterId(p.turboOrganization || p.turboFilterOrganization) === -1;
    const from = p.turboFilterStartDate || '', to = p.turboFilterEndDate || '';
    const textField = (organization:boolean) => {
        const label = organization ? t('organizationId') : t('username');
        const fixed = organization ? p.turboOrganization : p.turboCreator;
        const value = fixed || (organization ? p.turboFilterOrganization : p.turboFilterUsername);
        const clear = organization ? t('clearOrganization') : t('uiClear')+' · '+label;
        return <div>
          <span>{label}</span>
          <div className="mx-entry">
            <input type="text" aria-label={label} inputMode={organization?'numeric':'text'}
              title={organization ? (fixed ? t('organizationFixed') : t('organizationHelp')) : label}
              value={value} readOnly={!!fixed} aria-invalid={organization && invalid}
              onChange={e=>(organization?p.onTurboOrganizationChange:p.onTurboUsernameChange)(e.currentTarget.value)}
              onKeyDown={e=>{
                if (!fixed && e.key==='Enter' && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  (organization?p.onTurboOrganizationEnter:p.onTurboUsernameEnter)();
                }
              }}/>
            {!fixed && value && <button type="button" title={clear} aria-label={clear}
              onClick={e=>{
                e.currentTarget.parentElement?.querySelector('input')?.focus();
                (organization?p.onTurboOrganizationClear:p.onTurboUsernameClear)();
              }}>
              <svg width="16" height="16" aria-hidden="true" viewBox="0 0 16 16"><path d="M3 3l10 10M3 13L13 3" stroke="currentColor" strokeWidth="1.6"/></svg>
            </button>}
          </div>
          {fixed && <small>{organization?t('organizationFixed'):owned('Set by the app owner.')}</small>}
          {organization && invalid && <small role="alert">{t('appEnterAValidOrganizationId')}</small>}
        </div>;
    };
    return <div className="mx-fields">
      <style>{coverageCss}</style>
      {textField(false)}
      {textField(true)}
      <div className="mx-dates">
        <GlassDatePicker selected={localDate(from)} maxDate={localDate(to)} isClearable
          placeholderText={t('start')} onChange={date=>p.onTurboStartDateChange(dateKey(date))}/>
        <GlassDatePicker selected={localDate(to)} minDate={localDate(from)} isClearable
          placeholderText={t('end')} onChange={date=>p.onTurboEndDateChange(dateKey(date))}/>
      </div>
      {from && to && from>to && <small role="alert">{owned('End date must be on or after start date.')}</small>}
      <div role="group" aria-label={t('pano')}>
        {t('pano')}
        <div className="mx-pano">{[undefined,true,false].map((value,i)=>
          <button key={i} type="button" aria-pressed={p.turboFilterIsPano===value}
            onClick={()=>p.onTurboIsPanoChange(value)}>{[t('all'),'360°',t('flat')][i]}</button>)}</div>
      </div>
      <label>{t('travelMethod')}
        <select title={t('travelHelp')} value={p.turboFilterOnFoot===undefined?'any':p.turboFilterOnFoot?'foot':'other'}
          onChange={e=>p.onTurboTravelMethodChange?.(e.currentTarget.value==='any'?undefined:e.currentTarget.value==='foot')}>
          <option value="any">{t('any')}</option><option value="foot">{t('onFoot')}</option><option value="other">{t('otherTravel')}</option>
        </select>
      </label>
      <label className="mx-color"><input type="checkbox" checked={!!p.turboColorByDate}
        onChange={e=>p.onTurboColorByDateChange(e.currentTarget.checked)}/>{t('dateColor').replace(/\s*[:：]\s*$/, '')}</label>
    </div>;
}

const coverageCss = `
.mx-shell .mx-coverage {container:mx-filters / inline-size;overflow:hidden;display:flex;flex-direction:column;min-height:0}
.mx-coverage header {flex:none;overflow-wrap:anywhere}
.mx-fields {display:grid;grid-template-columns:minmax(0,1fr);gap:12px;padding:10px 14px;overflow:auto;overscroll-behavior:contain;font-size:.875rem;line-height:1.4;overflow-wrap:anywhere}
.mx-fields label {display:block;margin:0;font:inherit;color:inherit;min-width:0}
.mx-fields :is(input:not([type=checkbox]),select) {display:block;box-sizing:border-box;min-width:0;width:100%;min-height:var(--mx-target);margin-top:4px;padding:4px 7px;background:var(--mly-theme-input);color:inherit;border:1px solid var(--mx-line);border-radius:4px;font:inherit}
.mx-fields input[readonly] {background:var(--mly-theme-control)}
.mx-fields :is(input,select):focus-visible {outline:2px solid var(--mx-action);outline-offset:1px}
.mx-fields .mx-entry,.mx-fields .mx-pano,.mx-fields .mx-color {display:flex;align-items:center;gap:4px}
.mx-fields .mx-entry input {flex:1}
.mx-fields .mx-entry button {margin-top:4px}
.mx-fields .mx-pano {margin-top:4px;flex-wrap:wrap}
.mx-shell .mx-fields .mx-pano button {flex:1 1 auto;min-inline-size:var(--mx-target);max-width:100%;white-space:normal;border:1px solid var(--mx-line)}
.mx-shell .mx-fields .mx-pano button[aria-pressed=true] {border-color:var(--mx-action);font-weight:700;box-shadow:inset 0 0 0 1px var(--mx-action)}
.mx-fields .mx-color {min-height:var(--mx-target);gap:8px;cursor:pointer}
.mx-fields input[type=checkbox] {width:18px;height:18px;accent-color:var(--mly-theme-check)}
.mx-fields small {display:block;margin-top:3px;font-size:.8125rem}
.mx-dates {display:grid;gap:8px;grid-template-columns:minmax(0,1fr)}
.mx-dates > div {min-width:0;display:flex!important;flex-wrap:wrap}
.mx-dates > div > button:first-child {flex:1;min-width:0;justify-content:flex-start!important;align-items:center!important;gap:8px!important;text-align:start}
.mx-dates > div > button:first-child svg {display:block;flex:none;width:16px;height:16px;margin:0;align-self:center}

.mx-dates > div > button:first-child span {display:block;font-size:14px!important;line-height:20px!important;padding-block-start:1px;white-space:normal;overflow-wrap:anywhere}
.mx-dates > div > button {min-height:var(--mx-target)!important}
.mx-dates > div:has(.mly-date-popup) {grid-column:1/-1}
.mx-dates .mly-date-popup {
  position:static!important;transform:none!important;width:100%!important;box-sizing:border-box;
  margin-top:4px;box-shadow:none!important;min-width:0;font-variant-numeric:tabular-nums
}
.mx-shell .mx-dates .mly-date-popup button {padding:0;min-inline-size:0;min-block-size:30px;touch-action:manipulation}
.mx-dates .mly-date-popup [aria-disabled=true] {opacity:.4;cursor:default}
.mx-dates .mly-date-popup button:not([aria-disabled=true]):hover {background:var(--mly-theme-hover)!important}
.mx-dates .mly-date-popup button:focus-visible {outline:2px solid currentColor;outline-offset:-2px}
.mx-dates .mly-date-popup span {font-size:13px!important}
.mx-fields {scrollbar-width:thin;scrollbar-color:var(--mly-theme-muted) transparent;scroll-padding-block:8px}
@container mx (height < 420px) {
  .mx-fields {padding:6px 10px;gap:8px}
  .mx-dates {gap:8px}
}
@container mx-filters (min-width:340px) {.mx-dates {grid-template-columns:repeat(2,minmax(0,1fr))}}
@container mx-filters (min-width:540px) {.mx-fields {grid-template-columns:repeat(2,minmax(0,1fr))}.mx-dates {grid-column:1/-1}}
`;

const DetectionFilters: React.FC<PanelProps> = ({
    onDismiss,
    appearanceStyle,
    signSpriteScale = 1, objectSpriteScale = 1, onSpriteScaleChange,
    detectionLabelZoom, detectionAreaView, loadAreaDetectionCategories, loadDetectionThumbnails,
    signLabels = false, objectLabels = false, onDetectionLabelsChange,
    signReduceOverlap = false, objectReduceOverlap = false, onDetectionOverlapChange,
    signDisplayMode = 'selected', objectDisplayMode = 'selected', onDetectionDisplayModeChange,
    signOpacity = 1, objectOpacity = 1, onDetectionOpacityChange, onDetectionDisplayReset,
    trafficSignsSelectedCodes = null, objectsSelectedCodes = null, onTrafficSignCategoriesChange, onObjectCategoriesChange,
    showTrafficSignsFilterBox,
    showObjectsFilterBox,
    trafficSignsFilterValue,
    trafficSignsOptions,
    objectsFilterValue,
    objectsOptions,
    onTrafficSignsFilterChange,
    onObjectsFilterChange,
}) => {
    const {t,owned} = useWidgetLocale();
    const [display,setDisplay] = React.useState(false);
    const changeDisplayMode = (kind:'signs'|'objects',mode:'selected'|'highlight') => {
      try{if(sessionStorage.getItem('mlyDisplayDebug')==='1')console.info('[Mapillary display mode]',JSON.stringify({stage:'filter-bar',kind,requested:mode,hasCallback:typeof onDetectionDisplayModeChange==='function'}));}catch{}
      onDetectionDisplayModeChange?.(kind,mode);
    };
    const signOptions = React.useMemo(() => (trafficSignsOptions || []).map(option => option.label === 'All traffic signs' ? {...option,label:t('uiAllSigns')} : {...option,label:owned(option.label)}), [trafficSignsOptions,t,owned]);
    const pointOptions = React.useMemo(() => (objectsOptions || []).map(option => option.label === 'All points' ? {...option,label:t('uiAllPoints')} : {...option,label:owned(option.label)}), [objectsOptions,t,owned]);
    if (!showTrafficSignsFilterBox && !showObjectsFilterBox) {
        return null;
    }

    return (
        <div className="mx-detection">
          <div className="mx-switch" role="group" aria-label={showTrafficSignsFilterBox?t('signFilters'):t('objectFilters')}>
            <button className="mly-text-action mly-compact-action" type="button" autoFocus aria-pressed={!display} onClick={()=>setDisplay(false)}>{owned('Categories')}</button>
            {onSpriteScaleChange && <button className="mly-text-action mly-compact-action" type="button" aria-pressed={display} onClick={()=>setDisplay(true)}>{t('featureDisplay')}</button>}
          </div>
            {/* TRAFFIC SIGN FILTERS */}
            {showTrafficSignsFilterBox && (
                <div className="mx-editor" role="group" aria-label={t('signFilters')}>
                    <div hidden={display}>
                    {onTrafficSignCategoriesChange ? <CategoryMultiSelect onDismiss={onDismiss} kind="signs" areaView={detectionAreaView} loadAreaCategories={loadAreaDetectionCategories} loadThumbnails={loadDetectionThumbnails} appearanceStyle={appearanceStyle} label={t('signFilters')} allLabel={t('uiAllSigns')} options={signOptions} selected={trafficSignsSelectedCodes} onChange={onTrafficSignCategoriesChange}/> : <GlassSelect label={t('signFilters')} floatingMenu compact
                        value={trafficSignsFilterValue}
                        onChange={onTrafficSignsFilterChange}
                        options={signOptions}
                        accentColor="#63c38e"
                        menuPlacement="top"
                    />}
                    </div>
                    {display && onSpriteScaleChange && <DetectionDisplayControls onDismiss={()=>setDisplay(false)} mapView={detectionAreaView} appearanceStyle={appearanceStyle} zoom={detectionLabelZoom} label={t('sign')} scale={signSpriteScale} opacity={signOpacity} labels={signLabels} onLabels={enabled=>onDetectionLabelsChange?.('signs',enabled)} reduceOverlap={signReduceOverlap} onOverlap={reduce=>onDetectionOverlapChange?.('signs',reduce)} mode={signDisplayMode} onMode={mode=>changeDisplayMode('signs',mode)} onScale={value=>onSpriteScaleChange('signs',value)} onOpacity={value=>onDetectionOpacityChange?.('signs',value)} onReset={()=>onDetectionDisplayReset?.('signs')} />}
                </div>
            )}

            {/* OBJECT FILTERS */}
            {showObjectsFilterBox && (
                <div className="mx-editor" role="group" aria-label={t('objectFilters')}>
                    <div hidden={display}>
                    {onObjectCategoriesChange ? <CategoryMultiSelect onDismiss={onDismiss} kind="objects" areaView={detectionAreaView} loadAreaCategories={loadAreaDetectionCategories} loadThumbnails={loadDetectionThumbnails} appearanceStyle={appearanceStyle} label={t('objectFilters')} allLabel={t('featureAllObjects')} options={pointOptions} selected={objectsSelectedCodes} onChange={onObjectCategoriesChange}/> : <GlassSelect label={t('objectFilters')} floatingMenu compact
                        value={objectsFilterValue}
                        onChange={onObjectsFilterChange}
                        options={pointOptions}
                        accentColor="#63c38e"
                        menuPlacement="top"
                    />}
                    </div>
                    {display && onSpriteScaleChange && <DetectionDisplayControls onDismiss={()=>setDisplay(false)} mapView={detectionAreaView} appearanceStyle={appearanceStyle} zoom={detectionLabelZoom} label={t('object')} scale={objectSpriteScale} opacity={objectOpacity} labels={objectLabels} onLabels={enabled=>onDetectionLabelsChange?.('objects',enabled)} reduceOverlap={objectReduceOverlap} onOverlap={reduce=>onDetectionOverlapChange?.('objects',reduce)} mode={objectDisplayMode} onMode={mode=>changeDisplayMode('objects',mode)} onScale={value=>onSpriteScaleChange('objects',value)} onOpacity={value=>onDetectionOpacityChange?.('objects',value)} onReset={()=>onDetectionDisplayReset?.('objects')} />}
                </div>
            )}
        </div>
    );
};
