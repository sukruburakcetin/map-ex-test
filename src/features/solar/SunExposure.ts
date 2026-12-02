import { getSunPosition } from '../../utils/geoUtils';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
export interface ScreenPoint { x: number; y: number }
export interface ExposureView {
  on(type: 'pointer-move' | 'pointer-leave', callback: (event: ScreenPoint) => void): { remove(): void };
  toMap(point: ScreenPoint): { longitude?: number; latitude?: number } | null;
  stationary?: boolean;
  updating?: boolean;
}
export interface ExposureModel {
  date: Date;
  startTimeOfDay: number;
  endTimeOfDay: number;
  utcOffset: number;
  state: 'ready' | 'disabled';
  getDuration(point: ScreenPoint): Promise<number>;
}

export function daylightDuration(model: ExposureModel, latitude: number, longitude: number): number {
  const { date, startTimeOfDay: start, endTimeOfDay: end, utcOffset } = model;
  if (![latitude, longitude, date.getTime(), start, end, utcOffset].every(Number.isFinite) || end <= start) return NaN;
  const midnight = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - utcOffset * HOUR;
  let daylight = 0;
  for (let from = start; from < end; from += MINUTE) {
    const width = Math.min(MINUTE, end - from);
    if (getSunPosition(midnight + from + width / 2, latitude, longitude).altitude > 0) daylight += width;
  }
  return daylight;
}

/** Samples the latest point only, with one in-flight ArcGIS read. */
export class SunExposure {
  private handles: { remove(): void }[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;
  private target: ScreenPoint | null = null;
  private running = false;
  private revision = 0;
  constructor(private view: ExposureView, private model: ExposureModel, private report: (minutes: number | null) => void) {}

  enable(): void {
    if (this.handles.length) return;
    this.handles = [this.view.on('pointer-move', event => this.pick(event)),
      this.view.on('pointer-leave', () => this.reset())];
  }

  pick(point: ScreenPoint): boolean {
    if (!this.handles.length || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return false;
    this.target = { x: point.x, y: point.y };
    this.invalidate();
    return true;
  }

  invalidate(): void {
    this.revision++;
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
    if (!this.running && this.target) this.timer = setTimeout(() => void this.sample(), 160);
  }

  reset(): void {
    this.target = null;
    this.invalidate();
    this.report(null);
  }

  disable(): void {
    this.handles.forEach(handle => handle.remove());
    this.handles = [];
    this.reset();
  }

  private async sample(): Promise<void> {
    this.timer = undefined;
    const target = this.target, revision = this.revision;
    if (!target) return;
    this.running = true;
    try {
      if (this.model.state !== 'ready' || this.view.stationary === false || this.view.updating === true) {
        this.report(null);
        return;
      }
      const mapPoint = this.view.toMap(target);
      const { latitude, longitude } = mapPoint || {};
      if (latitude == null || longitude == null) { this.report(null); return; }
      const daylight = daylightDuration(this.model, latitude, longitude);
      if (!Number.isFinite(daylight)) { this.report(null); return; }
      const shadow = daylight > 0 ? await this.model.getDuration(target) : 0;
      if (revision === this.revision) this.report(Number.isFinite(shadow) && shadow >= 0
        ? Math.round(Math.max(0, daylight - shadow) / MINUTE) : null);
    } catch {
      if (revision === this.revision) this.report(null);
    } finally {
      this.running = false;
      if (revision !== this.revision && this.target) this.invalidate();
    }
  }
}
