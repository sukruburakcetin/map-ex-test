/** @jsx jsx */
import { useWidgetLocale } from '../../i18n/WidgetLocale';
import { React, jsx } from 'jimu-core';
import * as Icons from '../Icons';
import type { InfoBoxProps } from '../types';
import { infoStatusAddressStyle, infoStatusGlobeStyle } from '../../styles/infoBox';

export type StatusSummaryProps = Pick<InfoBoxProps, 'currentZoom' | 'jimuMapViewZoom' | 'address' | 'onCopyCoordinates'> & {
 currentImg: InfoBoxProps['sequenceImages'][number] | null | undefined;
};

/** Location and expandable six-decimal coordinates.
 * InfoBox selects the current image; coordinate clicks forward original numeric values to
 * the runtime clipboard callback.
 */
export const StatusSummary: React.FC<StatusSummaryProps> = ({ address, onCopyCoordinates, currentImg }) => {
 const { t } = useWidgetLocale();
 return (
<React.Fragment>
              {/* Address */}
              {address && (
                <div style={infoStatusAddressStyle}>
                  <Icons.Globe size={12} style={infoStatusGlobeStyle} />
                  {address}
                </div>
              )}

              {/* Coordinates */}
              {currentImg && (
                <details className="mly-image-coordinates"><summary> {t('uiCoordinates')} </summary>
                  <button type="button" className="mly-coordinate-card mly-text-action" disabled={!onCopyCoordinates}
                    title={t('uiClickOrTapToCopyLatitudeLongitude')}
                    aria-label={t('uiCopyCoordinates',{lat:currentImg.lat.toFixed(6),lon:currentImg.lon.toFixed(6)})}
                    onClick={() => onCopyCoordinates?.(currentImg.lat, currentImg.lon)}>
                    <span className="mly-coordinate-value" aria-label={t('uiLatitude',{lat:currentImg.lat.toFixed(6)})}>
                      <span>{Math.abs(currentImg.lat).toFixed(6)}<small>°</small></span>
                      <span className="mly-coordinate-direction">{currentImg.lat < 0 ? t('uiS') : t('uiN')}</span>
                    </span>
                    <span className="mly-coordinate-value" aria-label={t('uiLongitude',{lon:currentImg.lon.toFixed(6)})}>
                      <span>{Math.abs(currentImg.lon).toFixed(6)}<small>°</small></span>
                      <span className="mly-coordinate-direction">{currentImg.lon < 0 ? t('uiW') : t('uiE')}</span>
                    </span>
                  </button>
                </details>
              )}

</React.Fragment>
 );
};
