/** @jsx jsx */
import { useWidgetLocale } from '../../i18n/WidgetLocale';
import { jsx } from 'jimu-core';

// The renderers interpolate within each interval. Give short intervals the
// same room as long ones so the negative range stays legible on narrow panels.
const stops = [
  [-0.5, '#0000ff'], [0, '#00ffff'], [2.5, '#00ff00'], [7, '#ffff00'], [15, '#ff0000']
] as const;
const ramp = 'linear-gradient(to right, ' +
  stops.map(([,color],i) => color+' '+(10+i*20)+'%').join(', ') + ')';

export function PointCloudElevationLegend({local=false}:{local?:boolean} = {}) {
  const { t, owned, formatLocale } = useWidgetLocale();
  const title=local ? owned('Estimated height above local ground (m)') : t('cloudRelativeHeight');
  return (
    <div role="group" aria-label={title} style={{lineHeight:1.4}}>
      <small>{title}</small>
      <div dir="ltr" style={{display:'grid', gridTemplateColumns:'repeat(5,minmax(0,1fr))',
        fontSize:'.75rem', fontVariantNumeric:'tabular-nums', textAlign:'center', marginBlock:'5px 3px'}}>
        <div aria-hidden="true" style={{gridColumn:'1 / -1', background:ramp, height:6, borderRadius:2}} />
        {stops.map(([height]) => (
          <span key={height} style={{fontWeight:height === 0 ? 700 : 500, overflowWrap:'anywhere'}}>
            <span aria-hidden="true" style={{display:'block', margin:'1px auto', width:height === 0 ? 2 : 1,
              height:4, background:'currentColor', opacity:height === 0 ? 1 : .55}} />
            <bdi dir="ltr">{height === -0.5 ? '≤' : height === 15 ? '≥' : ''}{height.toLocaleString(formatLocale)}</bdi>
          </span>
        ))}
      </div>
      <small style={{display:'block', color:'var(--mly-theme-muted)', overflowWrap:'anywhere'}}>
        {local ? <span><span style={{display:'inline-block',width:9,height:9,background:'#9197a2',marginInlineEnd:4}}/>{owned('Gray means local ground is unknown. Filters, statistics and exports keep the cloud reference.')}</span> : owned('Zero is the estimated floor for the cloud. Road points can fall below it on slopes.')}
      </small>
    </div>
  );
}
