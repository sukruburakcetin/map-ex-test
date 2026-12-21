/** @jsx jsx */
/** Quality toggle and band legend presentation only; coverage state and rebuilds remain parent-owned. */
import { useWidgetLocale } from '../../i18n/WidgetLocale';
import { React, jsx } from 'jimu-core';
import * as Icons from '../../components/Icons';
import type { InfoBoxProps } from '../../components/types';
import { qualityToolsSectionStyle, qualityToolsButtonStyle, qualityToolsLegendStyle, qualityToolsRangeStyle, getQualityToolsLabelStyle, getQualityToolsTrackStyle, getQualityToolsKnobStyle, getQualityToolsBandStyle, getQualityToolsSwatchStyle, getQualityToolsBandLabelStyle } from '../../styles/qualityTools';

export type QualityToolsSectionProps = Pick<InfoBoxProps, 'qualityLayers' | 'onQualityLayerToggle' | 'qualityViewActive' | 'onToggleQualityView' | 'selectedQualityBand' | 'onQualityLegendClick' | 'currentZoom' | 'jimuMapViewZoom' | 'qualityViewType'> & { hideToggle?: boolean };

const QualityLayerHelp = () => {
  const { t } = useWidgetLocale();
  const [pinned, pin] = React.useState(false);
  const [preview, show] = React.useState(false);
  return <React.Fragment>
    <button type="button" aria-label={t('uiQualityLayerHelp')} aria-expanded={pinned || preview}
      onMouseLeave={() => show(false)} onBlur={() => { show(false); pin(false); }}
      onMouseEnter={() => show(true)} onFocus={() => show(true)}
      onClick={() => { show(false); pin(!pinned); }}
      onKeyDown={e => { if (e.key === 'Escape') { show(false); pin(false); } }}
      style={{ background: 'transparent', color: 'inherit', border: 0, cursor: 'pointer', padding: 0, width: 24, height: 28, display: 'grid', placeItems: 'center' }}>
      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor">
        <circle cx="8" cy="8" r="6.5" /><path d="M8 7v5M8 4v1.5" strokeWidth="1.6" />
      </svg>
    </button>
    {(pinned || preview) && <div style={{ gridColumn: '1 / -1', fontSize: 11, lineHeight: 1.35, overflowWrap: 'anywhere' }}>{t('uiQualityLayerHelp')}</div>}
  </React.Fragment>;
};

/** Presentation thresholds, adjustable independently for each view type. */
export const QUALITY_HINT_ZOOM = { '2d': 6, '3d': 8 } as const;

/** Keep legend colors/ranges, selected-band indication and original callbacks; no effects or SDK work occur here. */
export const QualityToolsSection: React.FC<QualityToolsSectionProps> = props => {
 const { t } = useWidgetLocale();

  const { qualityViewActive, onToggleQualityView, selectedQualityBand, onQualityLegendClick, currentZoom, jimuMapViewZoom, qualityViewType } = props;
  const zoom = Number.isFinite(jimuMapViewZoom) ? jimuMapViewZoom : currentZoom;
  const threshold = qualityViewType ? QUALITY_HINT_ZOOM[qualityViewType] : undefined;
  const mode = props.qualityLayers ?? 'both';
  const belowImages = !Number.isFinite(zoom) || zoom! < 14;
  const showZoomNotice = qualityViewActive && (mode === 'image' ? belowImages : !Number.isFinite(zoom) || zoom! < (threshold ?? 6));
  const mixed = !selectedQualityBand || (Array.isArray(selectedQualityBand) && selectedQualityBand.length > 1);
  const regional = mixed && zoom != null && zoom >= 6 && zoom < 14;
  if (props.hideToggle && !qualityViewActive) return null;
  return (
    <div
      style={props.hideToggle ? { marginTop: 3 } : qualityToolsSectionStyle}
    >
      {!props.hideToggle && <button className="mly-text-action"
        type="button" aria-label={t('uiColorCoverageByQuality')} aria-pressed={!!qualityViewActive}
        onClick={onToggleQualityView}
        title={qualityViewActive ? t('uiQualityLayerHelp') : t('uiQualityViewOffClickToColourCoverageLines')}
        style={qualityToolsButtonStyle}
      >
        <span
          style={getQualityToolsLabelStyle(qualityViewActive)}
        >
          <Icons.Star size={10} color={qualityViewActive ? "#F5A623" : "rgba(255,255,255,0.7)"} filled={qualityViewActive} />
           {t('uiMapQuality')} </span>
        <div
          style={getQualityToolsTrackStyle(qualityViewActive)}
        >
          <div
            style={getQualityToolsKnobStyle(qualityViewActive)}
          />
        </div>
      </button>}

      {qualityViewActive && props.onQualityLayerToggle && (
        <div role="group" aria-label={t('uiQualityLayers')} style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr)) 24px', gap: 3 }}>
          {(['image', 'sequence'] as const).map(layer => {
            const image = layer === 'image';
            const active = mode === 'both' || mode === layer;
            const label = image ? t('uiQualityImages') : t('uiQualitySequences');
            const hint = image && belowImages ? label + ' (14+) · ' + t('uiZoomCloserForImageDetail') : label;
            return (
              <button key={layer} type="button" title={hint} aria-label={hint} aria-pressed={active}
                aria-disabled={mode === layer} onClick={() => { if (mode !== layer) props.onQualityLayerToggle?.(layer); }}
                style={{ display: 'grid', placeItems: 'center', minWidth: 0, height: 28, padding: 0, border: 0, borderRadius: 4,
                  cursor: mode === layer ? 'default' : 'pointer', color: active ? 'var(--mly-theme-accent, #8fe8bd)' : 'var(--mly-theme-muted, #a7bdb4)',
                  background: active ? 'var(--mly-theme-selected, #20553f)' : 'var(--mly-theme-control, #19372c)',
                  boxShadow: active ? 'inset 0 -2px var(--mly-theme-accent, #56c18a)' : 'none' }}>
                <svg aria-hidden="true" width="22" height="16" viewBox="0 0 22 16" fill="currentColor">
                  {image ? <g><circle cx="4" cy="11" r="2.4" /><circle cx="11" cy="5" r="2.4" /><circle cx="18" cy="9" r="2.4" /></g>
                    : <path d="M2 11L10 5L20 9" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />}
                </svg>
              </button>
            );
          })}
          <QualityLayerHelp />
        </div>
      )}

      {qualityViewActive && (showZoomNotice || regional) && (
        <div role="status" style={{ marginTop: 4, padding: '3px 5px', borderInlineStart: '2px solid #F5A623', background: 'rgba(245,166,35,0.10)', color: 'var(--mly-theme-text, #fff0ce)', fontSize: 11, lineHeight: 1.35, overflowWrap: 'anywhere' }}>
           {showZoomNotice ? t('uiZoomCloserForImageDetail') : t('uiQualityOverlapHint')} </div>
      )}

      {qualityViewActive && (
        <div className="mly-quality-legend" style={qualityToolsLegendStyle}>
          {(
            [
              ["#35AF6D", t('uiGood'), "≥0.70", "good"],
              ["#F5A623", t('uiFair'), "0.45–0.70", "fair"],
              ["#D0021B", t('uiPoor'), "0.10–0.45", "poor"],
              ["#8491A3", t('uiUnscored'), "N/A", "unscored"],
            ] as [string, string, string, "good" | "fair" | "poor" | "unscored"][]
          ).map(([color, label, range, band]) => {
            const isSelected = !!selectedQualityBand?.includes(band);
            const last = isSelected && (!Array.isArray(selectedQualityBand) || selectedQualityBand.length === 1);
            return (
              <button className="mly-text-action mly-compact-action" type="button" aria-pressed={isSelected}
                key={band}
                onClick={() => onQualityLegendClick(band)}
                title={(band === 'unscored' ? t('uiGreyScoreUnavailable') + ' ' : '') + (last ? t('uiClickToShowAllQualityBands') : (isSelected ? '− ' : '+ ') + label)}
                style={getQualityToolsBandStyle(isSelected)}
              >
                <span style={regional && band === 'unscored' && (!selectedQualityBand || selectedQualityBand.includes(band))
                  ? { ...getQualityToolsSwatchStyle(color), background: 'none', height: 0, borderTop: '2px dashed ' + color }
                  : getQualityToolsSwatchStyle(color)} />
                <span style={getQualityToolsBandLabelStyle(isSelected)}>{label}</span>
                {range && <span style={qualityToolsRangeStyle}>{range}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
