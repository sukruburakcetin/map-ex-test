/** @jsx jsx */
import { useWidgetLocale } from '../../i18n/WidgetLocale';
import { React, jsx } from 'jimu-core';
import type { InfoBoxProps } from '../../components/types';
import { elevationPanelStyle, elevationToggleStyle, elevationHeadingStyle, elevationTrackStyle, elevationThumbStyle } from '../../styles/elevationControls';

export type ElevationToolsSectionProps = Pick<InfoBoxProps, 'isElevationProfileActive' | 'onToggleElevationProfile'>;

/** Display the elevation-profile switch and forward clicks without owning profile state.
 * InfoBox retains feature and sequence-length visibility guards. Rendering starts no sampling or requests.
 */
export const ElevationToolsSection: React.FC<ElevationToolsSectionProps> = ({ isElevationProfileActive, onToggleElevationProfile }) => { const { t, locale } = useWidgetLocale(); return (
<div
              style={elevationPanelStyle(isElevationProfileActive)}
            >
              <button className="mly-text-action"
                onClick={onToggleElevationProfile}
                title={t('uiToggleElevationProfileAlongSequence')}
                style={elevationToggleStyle}
              >
                <span
                  style={elevationHeadingStyle(isElevationProfileActive)}
                >
                  {t('uiProfile')}
                </span>
                <div
                  style={elevationTrackStyle(isElevationProfileActive)}
                >
                  <div
                    style={elevationThumbStyle(isElevationProfileActive)}
                  />
                </div>
              </button>
            </div>
); };
