/** @jsx jsx */
import { CloudInfoIcon } from './PointCloudStatusSection';
import { OwnedMessage } from '../../i18n/WidgetLocale';
import { useWidgetLocale } from '../../i18n/WidgetLocale';
import { React, jsx } from 'jimu-core';
import type { InfoBoxProps } from '../../components/types';
import { cloudCorridorButtonStyle, cloudCorridorDividerStyle, cloudCorridorPanelStyle, cloudCorridorHeaderStyle, cloudCorridorHelpButtonStyle, cloudCorridorHelpPanelStyle, cloudCorridorTitleStyle, cloudCorridorHintStyle, cloudCorridorHeadingStyle, cloudCorridorAxisStyle, cloudCorridorStepRowStyle, cloudCorridorLengthValueStyle, cloudCorridorLengthIncreaseStyle, cloudCorridorSliderTrackStyle, cloudCorridorLengthMarkerStyle, cloudCorridorSliderStyle, cloudCorridorScaleStyle, cloudCorridorScaleMaximumStyle, cloudCorridorWidthDecreaseStyle, cloudCorridorWidthValueStyle, cloudCorridorWidthIncreaseStyle, cloudCorridorWidthMarkerStyle } from '../../styles/pointCloudControls';

export type PointCloudCorridorControlsProps = Pick<InfoBoxProps, 'pointCloudLength' | 'pointCloudMaxLength' | 'pointCloudActualLength' | 'onLengthChange' | 'pointCloudWidth' | 'pointCloudMaxWidth' | 'pointCloudActualWidth' | 'onWidthChange' | 'pointCloudCorridorPointCount'> & {
 sliderDragValue: number | null;
 sliderDragWidthValue: number | null;
 onLengthDragChange: (value: number | null) => void;
 onWidthDragChange: (value: number | null) => void;
};

const rangeKeys = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);

/** Preview continuous input, then apply the expensive cloud update once per gesture. */
function useCorridorRange(max: number, preview: (value: number | null) => void, apply?: (value: number) => void) {
  const gesture = React.useRef<"pointer" | "key" | null>(null);
  const draft = React.useRef<number | null>(null);
  const commit = (value: number) => apply?.(value >= max ? 0 : value);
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

export const PointCloudCorridorControls: React.FC<PointCloudCorridorControlsProps> = props => {
 const { t, owned, presentation, locale } = useWidgetLocale();
 const titleId = React.useId();

const { pointCloudLength, pointCloudMaxLength, pointCloudActualLength, onLengthChange, pointCloudWidth, pointCloudMaxWidth, pointCloudActualWidth, onWidthChange } =
                props;

              const lengthStep = 5;
              const lengthSliderMax = pointCloudMaxLength + lengthStep;
              const isLengthFull = pointCloudLength <= 0;
              const lengthSliderValue = isLengthFull ? lengthSliderMax : pointCloudLength;

              const handleLengthDec = () => {
                if (isLengthFull) {
                  onLengthChange(pointCloudMaxLength);
                } else {
                  const next = pointCloudLength - lengthStep;
                  onLengthChange(next < 10 ? 10 : next);
                }
              };
              const handleLengthInc = () => {
                if (isLengthFull) return;
                const next = pointCloudLength + lengthStep;
                onLengthChange(next > pointCloudMaxLength ? 0 : next);
              };

              const hasWidth = pointCloudWidth !== undefined && !!onWidthChange;
              const minWidth = 5;
              const maxWidth = pointCloudMaxWidth ?? 80;
              const widthStep = 5;
              const widthValue = pointCloudWidth ?? minWidth;
              const widthSliderMax = maxWidth + widthStep;
              const isWidthFull = (pointCloudWidth as number) <= 0 || widthValue >= widthSliderMax;
              const widthSliderValue = isWidthFull ? widthSliderMax : widthValue;

              const handleWidthDec = () => {
                if (!onWidthChange) return;
                if (isWidthFull) {
                  onWidthChange(maxWidth);
                } else {
                  onWidthChange(Math.max(minWidth, widthValue - widthStep));
                }
              };
              const handleWidthInc = () => {
                if (!onWidthChange) return;
                const next = widthValue + widthStep;
                onWidthChange(next > maxWidth ? 0 : next);
              };

              const lengthEvents = useCorridorRange(lengthSliderMax, props.onLengthDragChange, onLengthChange);
              const widthEvents = useCorridorRange(widthSliderMax, props.onWidthDragChange, onWidthChange);
              const valueText = (value: number, max: number, actual: number) => value >= max
                ? actual > 0 ? owned("FULL (~{value0}m)", { value0: presentation.number(actual) }) : t("uiFull")
                : presentation.number(value) + " " + t("uiM");
              const btnBase = cloudCorridorButtonStyle;

              const divider = <div style={cloudCorridorDividerStyle} />;

              return (
                <div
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
                        {owned('Map guides follow these limits. Each value applies on both sides of the image. Full removes that axis limit.')}
                      </div>
                    </details>
                  </div>
                  {/* LENGTH sub-section */}
                  <div style={cloudCorridorHeadingStyle}>
                     {t('uiLength')} <span style={cloudCorridorAxisStyle}> {t('uiNS')} </span>
                  </div>
                  <div style={cloudCorridorStepRowStyle}>
                    <button
                      type="button" aria-label={t('uiDecreaseLengthBy5m')}
                      title={t('uiDecreaseLengthBy5m')}
                      disabled={lengthSliderValue <= 10}
                      onClick={handleLengthDec}
                      style={btnBase}
                    >
                      &#8722;
                    </button>
                    <div style={cloudCorridorLengthValueStyle(isLengthFull)}>
                      {props.sliderDragValue != null
                        ? props.sliderDragValue >= lengthSliderMax
                          ? <OwnedMessage source={"FULL (~{value0}m)"} values={{value0:String(pointCloudActualLength)}}/>
                          : `${props.sliderDragValue}m`
                        : isLengthFull
                          ? <OwnedMessage source={"FULL (~{value0}m)"} values={{value0:String(pointCloudActualLength)}}/>
                          : `${pointCloudLength}m`}
                    </div>
                    <button
                      type="button" aria-label={t('uiIncreaseLengthBy5m')}
                      title={isLengthFull ? t('uiAlreadyAtFullLength') : t('uiIncreaseLengthBy5m')}
                      disabled={isLengthFull}
                      onClick={handleLengthInc}
                      style={cloudCorridorLengthIncreaseStyle(isLengthFull, btnBase)}

                    >
                      +
                    </button>
                  </div>
                  <div style={cloudCorridorSliderTrackStyle}>
                    <div
                      style={cloudCorridorLengthMarkerStyle(pointCloudMaxLength, lengthSliderMax)}
                    />
                    <input
                      className="point-cloud-slider"
                      type="range"
                      aria-label={t('uiLength')}
                      min={10}
                      max={lengthSliderMax}
                      step={lengthStep}
                      value={props.sliderDragValue ?? lengthSliderValue}
                      aria-valuetext={valueText(props.sliderDragValue ?? lengthSliderValue, lengthSliderMax, pointCloudActualLength)}
                      {...lengthEvents}
                      style={cloudCorridorSliderStyle}
                    />
                  </div>
                  <div style={cloudCorridorScaleStyle}>
                    <span> {t('ui10m2')} </span>
                    <span style={cloudCorridorScaleMaximumStyle}>{pointCloudMaxLength} {t('uiM')} </span>
                    <span> {t('uiFull')} </span>
                  </div>

                  {/* WIDTH sub-section */}
                  {hasWidth && (
                    <React.Fragment>
                      {divider}
                      <div style={cloudCorridorHeadingStyle}>
                         {t('uiWidth')} <span style={cloudCorridorAxisStyle}> {t('uiEW')} </span>
                      </div>
                      <div style={cloudCorridorStepRowStyle}>
                        <button
                          type="button" aria-label={t('uiDecreaseWidthBy5m')}
                          title={t('uiDecreaseWidthBy5m')}
                          disabled={widthSliderValue <= minWidth}
                          onClick={handleWidthDec}
                          style={cloudCorridorWidthDecreaseStyle(widthSliderValue, minWidth, btnBase)}
                        >
                          &#8722;
                        </button>
                        <div style={cloudCorridorWidthValueStyle(isWidthFull)}>
                          {props.sliderDragWidthValue != null
                            ? props.sliderDragWidthValue >= widthSliderMax
                              ? <OwnedMessage source={"FULL (~{value0}m)"} values={{value0:String(pointCloudActualWidth)}}/>
                              : `${props.sliderDragWidthValue}m`
                            : isWidthFull
                              ? <OwnedMessage source={"FULL (~{value0}m)"} values={{value0:String(pointCloudActualWidth)}}/>
                              : `${widthValue}m`}
                        </div>
                        <button
                          type="button" aria-label={t('uiIncreaseWidthBy5m')}
                          title={isWidthFull ? t('uiAlreadyAtFullWidth') : t('uiIncreaseWidthBy5m')}
                          disabled={isWidthFull}
                          onClick={handleWidthInc}
                          style={cloudCorridorWidthIncreaseStyle(isWidthFull, btnBase)}
                        >
                          +
                        </button>
                      </div>
                      <div style={cloudCorridorSliderTrackStyle}>
                        <div
                          style={cloudCorridorWidthMarkerStyle(minWidth, maxWidth, widthSliderMax)}
                        />
                        <input
                          className="point-cloud-slider"
                          type="range"
                          aria-label={t('uiWidth')}
                          min={minWidth}
                          max={widthSliderMax}
                          step={widthStep}
                          value={props.sliderDragWidthValue ?? widthSliderValue}
                          aria-valuetext={valueText(props.sliderDragWidthValue ?? widthSliderValue, widthSliderMax, pointCloudActualWidth)}
                          {...widthEvents}
                          style={cloudCorridorSliderStyle}
                        />
                      </div>
                      <div style={cloudCorridorScaleStyle}>
                        <span>{minWidth} {t('uiM')} </span>
                        <span style={cloudCorridorScaleMaximumStyle}>{maxWidth} {t('uiM')} </span>
                        <span> {t('uiFull')} </span>
                      </div>
                    </React.Fragment>
                  )}
                </div>
              );
};
