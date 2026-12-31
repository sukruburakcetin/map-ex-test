/** @jsx jsx */
import { useWidgetLocale } from '../../i18n/WidgetLocale';
import { React, jsx } from 'jimu-core';
import * as Icons from '../../components/Icons';
import type { InfoBoxProps } from '../../components/types';
import { calibrationPanelStyle, calibrationToggleStyle, calibrationHeadingStyle, calibrationIconStyle, calibrationDisclosureStyle, calibrationBodyStyle, calibrationStepsStyle, calibrationFineStepStyle, calibrationHiddenRadioStyle, calibrationCoarseStepStyle, calibrationPadStyle, calibrationNudgeButtonStyle, calibrationResetStyle, calibrationVerticalRowStyle, calibrationVerticalButtonStyle } from '../../styles/pointCloudCalibration';

export type PointCloudCalibrationControlsProps = Pick<InfoBoxProps, 'showCalibrationPanel' | 'nudgeStep' | 'onToggleCalibrationPanel' | 'onJoystickNudge' | 'onResetCalibration' | 'onSetNudgeStep'> & {
};

/** Display calibration steps and forward axis/direction, reset and disclosure actions unchanged.
 * Runtime owns alignment offsets and scene updates. InfoBox retains cloud visibility and supplies
 * the existing shared joystick style for compatibility with legacy style layouts.
 */
export const PointCloudCalibrationControls: React.FC<PointCloudCalibrationControlsProps> = ({ showCalibrationPanel, nudgeStep, onToggleCalibrationPanel, onJoystickNudge, onResetCalibration, onSetNudgeStep }) => { const { t, owned } = useWidgetLocale(); return (
<div className="mly-cloud-calibration"
              style={calibrationPanelStyle(showCalibrationPanel)}
            >
              <button className="mly-text-action mly-calibration-toggle" type="button" aria-expanded={!!showCalibrationPanel}
                onClick={onToggleCalibrationPanel}
                title={t('uiCalibratePointCloudGpsDrift')}
                style={calibrationToggleStyle}
              >
                <span className="mly-tool-heading" style={calibrationHeadingStyle(showCalibrationPanel)}>
                  <Icons.Crosshair size={12} style={calibrationIconStyle} />
                  <span className="mly-tool-text"> <span className="mx-case">{t('uiCalibrate').toLowerCase()}</span> </span>
                </span>
                <span aria-hidden="true" style={calibrationDisclosureStyle}>{showCalibrationPanel ? "▾" : "▸"}</span>
              </button>

              {showCalibrationPanel && (
                <div style={calibrationBodyStyle}>
                  {/* Step size toggle */}
                  <div style={calibrationStepsStyle}>
                    <label style={calibrationFineStepStyle(nudgeStep)}>
                      <input type="radio" checked={nudgeStep === 0.1} onChange={() => onSetNudgeStep?.(0.1)} style={calibrationHiddenRadioStyle} />  {t('ui01m')} </label>
                    <label style={calibrationCoarseStepStyle(nudgeStep)}>
                      <input type="radio" checked={nudgeStep === 1.0} onChange={() => onSetNudgeStep?.(1.0)} style={calibrationHiddenRadioStyle} />  {t('ui10m')} </label>
                  </div>

                  {/* Micro D-Pad */}
                  <div style={calibrationPadStyle}>
                    <div />
                    <button type="button" aria-label={owned("Nudge Forward")} aria-keyshortcuts="T" onClick={() => onJoystickNudge?.("y", 1)} style={calibrationNudgeButtonStyle}>
                      ▲ <kbd aria-hidden="true">T</kbd>
                    </button>
                    <div />
                    <button type="button" aria-label={owned("Nudge Left")} aria-keyshortcuts="F" onClick={() => onJoystickNudge?.("x", -1)} style={calibrationNudgeButtonStyle}>
                      ◀ <kbd aria-hidden="true">F</kbd>
                    </button>
                    <button className="mly-text-action mly-calibration-reset"
                      title={t('uiResetCalibration')} aria-label={t('uiResetCalibration')} onClick={onResetCalibration}
                      style={calibrationResetStyle}
                    >
                       {t('uiRst')} </button>
                    <button type="button" aria-label={owned("Nudge Right")} aria-keyshortcuts="H" onClick={() => onJoystickNudge?.("x", 1)} style={calibrationNudgeButtonStyle}>
                      ▶ <kbd aria-hidden="true">H</kbd>
                    </button>
                    <div />
                    <button type="button" aria-label={owned("Nudge Back")} aria-keyshortcuts="G" onClick={() => onJoystickNudge?.("y", -1)} style={calibrationNudgeButtonStyle}>
                      ▾ <kbd aria-hidden="true">G</kbd>
                    </button>
                    <div />
                  </div>

                  {/* Vertical Z-controls */}
                  <div style={calibrationVerticalRowStyle}>
                    <button className="mly-text-action" type="button" aria-label={owned("Nudge Down")} aria-keyshortcuts="V" onClick={() => onJoystickNudge?.("z", -1)} style={calibrationVerticalButtonStyle}>
                       {t('uiZ')} <kbd aria-hidden="true">V</kbd></button>
                    <button className="mly-text-action" type="button" aria-label={owned("Nudge Up")} aria-keyshortcuts="R" onClick={() => onJoystickNudge?.("z", 1)} style={calibrationVerticalButtonStyle}>
                       {t('uiZ2')} <kbd aria-hidden="true">R</kbd></button>
                  </div>
                </div>
              )}
            </div>
); };
