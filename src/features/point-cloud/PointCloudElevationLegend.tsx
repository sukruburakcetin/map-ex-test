/** @jsx jsx */
import { useWidgetLocale } from '../../i18n/WidgetLocale';
import { jsx } from 'jimu-core';

// Equal-width keys represent individual color stops, not a linear distance axis.
const stops = [
  [-0.5, '#0000ff'], [0, '#00ffff'], [2.5, '#00ff00'], [7, '#ffff00'], [15, '#ff0000']
] as const;

export function PointCloudElevationLegend() {
  const { t, formatLocale } = useWidgetLocale();
  return (
    <div>
      <small>{t('cloudRelativeHeight')}</small>
      <div dir="ltr" style={{display:'flex', justifyContent:'space-between', gap: '2px', fontSize:'0.78em'}}>
        {stops.map(([height, color]) => (
          <span key={height} style={{flex:'1 0 auto', textAlign:'center', whiteSpace:'nowrap'}}>
            <span aria-hidden="true" style={{display:'block', background:color, height:5, borderRadius:2, marginBlock:'3px'}} />
            <bdi>{height.toLocaleString(formatLocale)}{height === 15 ? '+' : ''}</bdi>
          </span>
        ))}
      </div>
    </div>
  );
}
