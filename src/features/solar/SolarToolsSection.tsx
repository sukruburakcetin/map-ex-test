/** @jsx jsx */
import { useWidgetLocale } from '../../i18n/WidgetLocale';
import { React, jsx } from 'jimu-core';
import type { InfoBoxProps } from '../../components/types';
import { solarPanelStyle, solarToggleStyle, solarHeadingStyle, solarTrackStyle, solarThumbStyle, solarDescriptionStyle } from '../../styles/solarControls';

export type SolarToolsSectionProps = Pick<InfoBoxProps, 'isSolarMode' | 'onToggleSolarMode' | 'onOpenSolarSettings'>;

/** Display the solar switch and active-mode explanation; forward clicks without owning model state.
 * InfoBox retains the feature-enabled visibility guard. Rendering starts no calculations or requests.
 */
export const SolarToolsSection: React.FC<SolarToolsSectionProps> = ({ isSolarMode, onToggleSolarMode, onOpenSolarSettings }) => { const { t, locale } = useWidgetLocale(); return (
<div
            style={solarPanelStyle(isSolarMode)}
          >
            <button className="mly-text-action"
              onClick={onToggleSolarMode}
              title={t('uiToggleSolarGlareShadowModeling')}
              style={solarToggleStyle}
            >
              <span style={solarHeadingStyle(isSolarMode)}>
                {t('uiSolar')}
              </span>
              <div
                style={solarTrackStyle(isSolarMode)}
              >
                <div
                  style={solarThumbStyle(isSolarMode)}
                />
              </div>
            </button>

            {isSolarMode && onOpenSolarSettings && (
              <button className="mly-text-action" type="button"
                style={{ width: '100%', marginTop: 4, color: 'inherit', background: 'transparent', border: '1px solid currentColor', borderRadius: 4 }}
                onClick={event => onOpenSolarSettings(event.currentTarget)}>
                {t('appSettings')}
              </button>
            )}

            {isSolarMode && (
              <div style={solarDescriptionStyle}>
                 {t('uiSunAmpShadowPositionModeledBasedOnExact')} </div>
            )}
          </div>
); };
