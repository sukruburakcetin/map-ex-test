import { solarPanelCss } from '../../styles/solarPanel';
import { SunExposure, type ExposureModel, type ExposureView, type ScreenPoint } from './SunExposure';

const MINUTE = 60000;
const HOUR = 60 * MINUTE;
type ShadowMode = 'threshold' | 'duration' | 'discrete';
interface ShadowColor { toHex(): string; a: number }
interface ColorOptions { get color(): ShadowColor; set color(value: ShadowColor | number[]); }
export interface SolarShadowModel extends ExposureModel {
  visualizationType: ShadowMode;
  thresholdOptions: ColorOptions & { value: number; minValue: number; maxValue: number; contextEnabled: boolean };
  durationOptions: ColorOptions & { mode: 'continuous' | 'hourly' };
  discreteOptions: ColorOptions & { interval: number; intervalOptions?: { toArray(): number[] } };
  start(): void;
  destroy(): void;
}

/** A compact form backed by the public ArcGIS ShadowCast view model. */
export class SolarSettingsPanel {
  readonly element: HTMLDivElement;
  private readonly date: HTMLInputElement;
  private settingsTrigger: HTMLElement | null = null;
  private exposure: SunExposure | null = null;
  private exposureActive = false;

  constructor(doc: Document, model: SolarShadowModel, text: (source: string) => string, view?: ExposureView) {
    const element = doc.createElement('div');
    element.className = 'mly-shadow-settings';
    this.element = element;
    const style = doc.createElement('style');
    style.textContent = solarPanelCss;
    const header = doc.createElement('div');
    header.className = 'mly-shadow-header';
    const title = doc.createElement('strong');
    title.textContent = text('Solar');
    const close = doc.createElement('button');
    close.type = 'button';
    close.className = 'mly-shadow-close';
    close.textContent = '×';
    close.setAttribute('aria-label', text('Close'));
    const hide = () => {
      element.hidden = true;
      this.exposure?.disable();
      this.settingsTrigger?.focus();
      this.settingsTrigger = null;
    };
    close.onclick = hide;
    element.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.stopPropagation();
        hide();
      }
    });
    header.append(title, close);
    const body = doc.createElement('div');
    body.className = 'mly-shadow-body';
    const field = (label: string, input: HTMLInputElement | HTMLSelectElement) => {
      const row = doc.createElement('label');
      const caption = doc.createElement('span');
      caption.textContent = text(label);
      row.append(caption, input);
      return row;
    };
    const input = (type: string, value: string) => {
      const control = doc.createElement('input');
      control.type = type;
      control.value = value;
      return control;
    };
    const select = (items: [string, string][], value: string) => {
      const control = doc.createElement('select');
      for (const [key, label] of items) {
        const option = doc.createElement('option');
        option.value = key; option.textContent = text(label);
        control.append(option);
      }
      control.value = value;
      return control;
    };
    this.date = input('date', '');
    this.setDate(model.date);
    this.date.onchange = () => {
      const date = new Date(this.date.value + 'T12:00:00');
      if (Number.isFinite(date.getTime())) model.date = date;
      this.setDate(model.date);
    };
    const localTime = (value: number) => {
      const minutes = Math.min(1439, Math.floor(value / MINUTE));
      return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    };
    const start = input('time', localTime(model.startTimeOfDay));
    const end = input('time', localTime(model.endTimeOfDay));
    const readTime = (value: string) => {
      if (!value) return NaN;
      const [hours, minutes] = value.split(':').map(Number);
      return hours * HOUR + minutes * MINUTE;
    };
    start.onchange = () => {
      const value = readTime(start.value);
      if (value < model.endTimeOfDay) model.startTimeOfDay = value;
      start.value = localTime(model.startTimeOfDay);
      this.exposure?.reset();
    };
    end.onchange = () => {
      const value = readTime(end.value);
      if (value > model.startTimeOfDay) model.endTimeOfDay = value;
      end.value = localTime(model.endTimeOfDay);
      this.exposure?.reset();
    };
    const time = doc.createElement('div');
    time.className = 'mly-shadow-time';
    time.append(field('Start time', start), field('End time', end));

    const mode = select([['threshold', 'Areas above threshold'], ['duration', 'Shadow duration'], ['discrete', 'Discrete shadows']], model.visualizationType);
    const options = doc.createElement('div');
    options.className = 'mly-shadow-options';
    const renderOptions = () => {
      options.replaceChildren();
      const active = model.visualizationType;
      const settings = active === 'threshold' ? model.thresholdOptions : active === 'duration' ? model.durationOptions : model.discreteOptions;
      if (active === 'threshold') {
        const values = model.thresholdOptions;
        const threshold = input('number', String(values.value / HOUR));
        threshold.min = String(values.minValue / HOUR); threshold.max = String(values.maxValue / HOUR); threshold.step = '0.5';
        threshold.onchange = () => {
          if (threshold.checkValidity() && threshold.value) values.value = Number(threshold.value) * HOUR;
          threshold.value = String(values.value / HOUR);
        };
        const context = input('checkbox', '');
        context.checked = values.contextEnabled;
        context.onchange = () => { values.contextEnabled = context.checked; };
        options.append(field('Threshold (hours)', threshold), field('Discrete context shadows', context));
      } else if (active === 'duration') {
        const gradient = select([['continuous', 'Continuous'], ['hourly', 'Hourly']], model.durationOptions.mode);
        gradient.onchange = () => { model.durationOptions.mode = gradient.value as 'continuous' | 'hourly'; };
        options.append(field('Gradient style', gradient));
      } else {
        const values = model.discreteOptions;
        // ArcGIS supplies both interval and intervalOptions in milliseconds.
        const intervals = values.intervalOptions?.toArray() || [15, 30, 60, 120, 180].map(minutes => minutes * MINUTE);
        const interval = select(intervals.map(value => [String(value), `${value / MINUTE} ${text('min')}`]), String(values.interval));
        interval.onchange = () => { values.interval = Number(interval.value); };
        options.append(field('Time interval', interval));
      }
      const color = input('color', settings.color.toHex());
      color.onchange = () => {
        const rgb = color.value.slice(1).match(/.{2}/g)?.map(value => parseInt(value, 16));
        if (rgb?.length === 3) settings.color = [...rgb, settings.color.a];
      };
      options.append(field('Color', color));
    };
    mode.onchange = () => { model.visualizationType = mode.value as ShadowMode; renderOptions(); };
    renderOptions();
    const visualization = field('Visualization', mode);
    const advanced = doc.createElement('details');
    advanced.className = 'mly-shadow-advanced';
    const summary = doc.createElement('summary');
    summary.textContent = text('Advanced Settings');
    advanced.append(summary, visualization, options);
    element.append(style, header, body);
    body.append(field('Date', this.date), time, advanced);
    if (view && typeof model.getDuration === 'function') {
      const toggle = doc.createElement('button');
      toggle.type = 'button';
      toggle.className = 'mly-shadow-exposure-toggle';
      toggle.textContent = text('Sun exposure');
      toggle.setAttribute('aria-pressed', 'false');
      const result = doc.createElement('div');
      result.hidden = true;
      result.className = 'mly-sun-exposure-result';
      const heading = doc.createElement('strong');
      heading.textContent = text('Estimated direct sunlight');
      const value = doc.createElement('div');
      result.append(heading, value);
      const prompt = text('Hover or tap a surface to estimate sunlight.');
      const format = new Intl.NumberFormat();
      this.exposure = new SunExposure(view, model, minutes => {
        value.textContent = minutes === null ? prompt : format.format(minutes) + ' ' + text('min');
      });
      toggle.onclick = () => {
        const active = this.exposureActive = !this.exposureActive;
        toggle.setAttribute('aria-pressed', String(active));
        result.hidden = !active;
        advanced.hidden = active;
        if (active) {
          model.visualizationType = 'duration';
          value.textContent = prompt;
          this.exposure?.enable();
        } else {
          this.exposure?.disable();
          model.visualizationType = mode.value as ShadowMode;
        }
      };
      body.insertBefore(toggle, advanced);
      body.insertBefore(result, advanced);
    }
  }

  show(trigger?: HTMLElement): void {
    this.settingsTrigger = trigger ?? null;
    this.element.hidden = false;
    if (this.exposureActive) this.exposure?.enable();
    if (trigger) this.element.querySelector<HTMLButtonElement>('.mly-shadow-close')?.focus();
  }

  pickExposure(point: ScreenPoint): boolean { return this.exposure?.pick(point) ?? false; }

  dispose(): void { this.exposure?.disable(); }

  setDate(date: Date): void {
    if (!date || !Number.isFinite(date.getTime())) return;
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    this.date.value = value;
    this.exposure?.reset();
  }
}
