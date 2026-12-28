/** @jsx jsx */
import { firstWeekday } from '../i18n/core';
import { React, jsx } from "jimu-core";
import { WidgetLocaleContext } from '../i18n/WidgetLocale';
import ReactDOM from "react-dom";
import { NAV_BTN, dateWrapperStyle, getDateTriggerStyle, dateIconStyle, dateLabelStyle, dateClearStyle, dateCalendarStyle, dateYearNavigationStyle, dateYearLabelStyle, dateMonthNavigationStyle, dateMonthLabelStyle, dateWeekHeaderGridStyle, dateWeekHeaderStyle, dateDayGridStyle, getDateDayStyle, dateTodaySectionStyle, dateTodayButtonStyle } from '../styles/glassDatePicker';

// Types
interface GlassDatePickerProps {
    floatingMenu?: boolean;
    appearanceStyle?: React.CSSProperties;
    selected: Date | null;
    minDate?: Date | null;
    maxDate?: Date | null;
    onChange: (date: Date | null) => void;
    placeholderText?: string;
    isClearable?: boolean;
    disabled?: boolean;
    dateFormat?: string;
    popperPlacement?: string;
    popperProps?: any;
    portalId?: string;
    customInput?: React.ReactElement;
}

interface GlassDatePickerState {
    open: boolean;
    viewYear: number;
    viewMonth: number;
    cursorDay: number;
}

// Helpers


function daysInMonth(year: number, month: number): number {
    return new Date(year, month + 1, 0).getDate();
}

function firstDayOfMonth(year: number, month: number): number {
    return new Date(year, month, 1).getDay();
}

// Presentation styles live in styles/glassDatePicker.ts.

//  Component
export class GlassDatePicker extends React.PureComponent<GlassDatePickerProps, GlassDatePickerState> {
    static contextType = WidgetLocaleContext;
    declare context: React.ContextType<typeof WidgetLocaleContext>;
    private menuRef = React.createRef<HTMLDivElement>();
    private openingScrollLeft?: number;
    private closeFloatingMenu = (event?: Event) => {
        if (!this.state.open || !this.props.floatingMenu || (event?.target instanceof Node && this.menuRef.current?.contains(event.target))) return;
        // Focusing a partially visible trigger can queue a scroll before click.
        if (event?.target instanceof HTMLElement && event.target.classList.contains("mly-filter-scroll") &&
            event.target.scrollLeft === this.openingScrollLeft) return;
        this.setState({ open: false });
    };
    private renderFloatingMenu = (menu: React.ReactNode) => this.props.floatingMenu
        ? ReactDOM.createPortal(menu, document.fullscreenElement || document.body) : menu;
    private floatingMenuStyle = (): React.CSSProperties => {
        const rect = this.wrapperRef.current?.getBoundingClientRect();
        if (!this.props.floatingMenu || !rect) return {};
        const width = Math.min(window.matchMedia?.("(any-pointer: coarse)")?.matches ? 296 : 248, Math.max(0, window.innerWidth - 16));
        const above = rect.top > window.innerHeight - rect.bottom;
        return { position: "fixed", left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)), right: "auto", width,
            top: above ? "auto" : rect.bottom + 6, bottom: above ? window.innerHeight - rect.top + 6 : "auto",
            transform: "none", zIndex: 2147483647, maxHeight: Math.max(0, Math.min(344, above ? rect.top - 14 : window.innerHeight - rect.bottom - 14)), overflowY: "auto", boxSizing: "border-box" };
    };
    private trigger = React.createRef<HTMLButtonElement>();
    private focusTrigger = () => this.trigger.current?.focus({ preventScroll: true });
    private focusDay = () => this.menuRef.current?.querySelector<HTMLButtonElement>('.day-cell[tabindex="0"]')?.focus();
    private calendarKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            this.setState({ open: false }, this.focusTrigger);
            return;
        }
        if (!(event.target as HTMLElement).classList.contains("day-cell")) return;
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (['Home','End','PageUp','PageDown'].includes(event.key)) {
            event.preventDefault();
            event.stopPropagation();
            const {viewYear, viewMonth, cursorDay} = this.state;
            const day = Math.min(cursorDay, daysInMonth(viewYear, viewMonth));
            const date = new Date(viewYear, viewMonth, day);
            if (event.key === 'Home' || event.key === 'End') {
                const offset = (date.getDay() - firstWeekday(this.context.formatLocale) + 7) % 7;
                date.setDate(day - offset + (event.key === 'End' ? 6 : 0));
            } else {
                const delta = (event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1);
                date.setMonth(viewMonth + delta, 1);
                date.setDate(Math.min(day, daysInMonth(date.getFullYear(),date.getMonth())));
            }
            this.setState({viewYear:date.getFullYear(),viewMonth:date.getMonth(),cursorDay:date.getDate()},this.focusDay);
            return;
        }
        const rtl = this.context.direction === "rtl";
        const step = event.key === "ArrowLeft" ? (rtl ? 1 : -1) : event.key === "ArrowRight" ? (rtl ? -1 : 1)
            : event.key === "ArrowUp" ? -7 : event.key === "ArrowDown" ? 7 : 0;
        if (!step) return;
        event.preventDefault();
        event.stopPropagation();
        const { viewYear, viewMonth, cursorDay } = this.state;
        const next = new Date(viewYear, viewMonth, Math.min(cursorDay, daysInMonth(viewYear, viewMonth)) + step);
        this.setState({ viewYear: next.getFullYear(), viewMonth: next.getMonth(), cursorDay: next.getDate() }, this.focusDay);
    };
    private wrapperRef = React.createRef<HTMLDivElement>();

    constructor(props: GlassDatePickerProps) {
        super(props);
        const now = props.selected ?? new Date();
        this.state = {
            open: false,
            viewYear: now.getFullYear(),
            viewMonth: now.getMonth(),
            cursorDay: 1,
        };
    }

    componentDidMount() {
        document.addEventListener("mousedown", this.handleOutside);
        document.addEventListener("scroll", this.closeFloatingMenu, true);
        window.addEventListener("resize", this.closeFloatingMenu);
        document.addEventListener("fullscreenchange", this.closeFloatingMenu);
    }

    componentWillUnmount() {
        document.removeEventListener("mousedown", this.handleOutside);
        document.removeEventListener("scroll", this.closeFloatingMenu, true);
        window.removeEventListener("resize", this.closeFloatingMenu);
        document.removeEventListener("fullscreenchange", this.closeFloatingMenu);
    }

    componentDidUpdate(prev: GlassDatePickerProps) {
        if (prev.selected?.getTime() !== this.props.selected?.getTime() && this.props.selected) {
            this.setState({
                viewYear: this.props.selected.getFullYear(),
                viewMonth: this.props.selected.getMonth(),
            });
        }
    }

    private handleOutside = (e: MouseEvent) => {
        if (this.wrapperRef.current && !this.wrapperRef.current.contains(e.target as Node) && !this.menuRef.current?.contains(e.target as Node)) {
            this.setState({ open: false });
        }
    };

    private toggle = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.props.disabled) return;
        this.openingScrollLeft = this.wrapperRef.current?.closest(".mly-filter-scroll")?.scrollLeft;
        const now = new Date();
        const date = this.props.selected ?? (this.outsideRange(now) ?
            (this.props.minDate && now < this.props.minDate ? this.props.minDate : this.props.maxDate ?? now) : now);
        this.setState({ open: !this.state.open, cursorDay: date.getDate(), viewYear: date.getFullYear(), viewMonth: date.getMonth() },
            () => { if (this.state.open) this.focusDay(); });
    };

    private clear = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        this.props.onChange(null);
        this.setState({ open: false }, this.focusTrigger);
    };

    private prevMonth = (e: React.MouseEvent) => {
        e.stopPropagation();
        this.setState(prev => {
            let m = prev.viewMonth - 1, y = prev.viewYear;
            if (m < 0) { m = 11; y--; }
            return { viewMonth: m, viewYear: y };
        });
    };

    private nextMonth = (e: React.MouseEvent) => {
        e.stopPropagation();
        this.setState(prev => {
            let m = prev.viewMonth + 1, y = prev.viewYear;
            if (m > 11) { m = 0; y++; }
            return { viewMonth: m, viewYear: y };
        });
    };

    private prevYear = (e: React.MouseEvent) => {
        e.stopPropagation();
        this.setState(prev => ({ viewYear: prev.viewYear - 1 }));
    };

    private nextYear = (e: React.MouseEvent) => {
        e.stopPropagation();
        this.setState(prev => ({ viewYear: prev.viewYear + 1 }));
    };

    private outsideRange(date: Date) {
        const {minDate,maxDate} = this.props;
        const day = new Date(date.getFullYear(),date.getMonth(),date.getDate());
        return !!((minDate && day < minDate) || (maxDate && day > maxDate));
    }

    private selectDay = (e: React.MouseEvent, day: number) => {
        e.stopPropagation();
        const d = new Date(this.state.viewYear, this.state.viewMonth, day);
        if (this.outsideRange(d)) return;
        this.props.onChange(d);
        this.setState({ open: false, cursorDay: 1 }, this.focusTrigger);
    };

    render() {
        const { t, formatLocale:locale } = this.context;
        const { selected, isClearable, placeholderText = t('date'), disabled = false } = this.props;
        const weekStart = firstWeekday(locale);
        const weekday = new Intl.DateTimeFormat(locale,{weekday:'short'});
        const dayLabel = this.state.open ? new Intl.DateTimeFormat(locale,{weekday:"long",year:"numeric",month:"long",day:"numeric"}) : null;
        const number = this.state.open ? new Intl.NumberFormat(locale,{useGrouping:false}) : null;
        const weekdays = Array.from({length:7}, (_,i) => weekday.format(new Date(2024,0,7+(i+weekStart)%7)));
        const { open, viewYear, viewMonth, cursorDay } = this.state;

        const label      = selected ? new Intl.DateTimeFormat(locale).format(selected) : placeholderText;
        const totalDays  = daysInMonth(viewYear, viewMonth);
        const firstDay   = (firstDayOfMonth(viewYear, viewMonth) - weekStart + 7) % 7;
        const selDay     = selected?.getDate();
        const selMonth   = selected?.getMonth();
        const selYear    = selected?.getFullYear();
        const today      = new Date();

        // Build grid: leading nulls + day numbers + trailing nulls
        const cells: (number | null)[] = [];
        for (let i = 0; i < firstDay; i++) cells.push(null);
        for (let d = 1; d <= totalDays; d++) cells.push(d);
        while (cells.length % 7 !== 0) cells.push(null);

        return (
            <div
                ref={this.wrapperRef}
                style={dateWrapperStyle}
            >
                {/* Trigger button */}
                <button className="mly-text-action" ref={this.trigger} aria-expanded={open} aria-haspopup="dialog"
                    disabled={disabled} data-filtered={!!selected} aria-label={selected ? placeholderText + " · " + label : placeholderText}
                    type="button"
                    onClick={this.toggle}
                    style={getDateTriggerStyle(open, selected, disabled)}
                    title={placeholderText}
                >
                    <svg style={dateIconStyle} aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2" y="3" width="12" height="11" rx="2"/><path d="M2 7h12M5 1v4m6-4v4"/></svg>
                    <span style={dateLabelStyle}>{selected ? placeholderText + " · " + label : label}</span>
                </button>
                {isClearable && selected && <button type="button" disabled={disabled}
                    aria-label={t('uiClear') + " · " + placeholderText} onClick={this.clear} style={dateClearStyle}>×</button>}

                {/* Calendar panel (absolute child, opens upward) */}
                {open && this.renderFloatingMenu(
                    <div dir={this.context.direction} ref={this.menuRef} className="mly-date-popup"
                        role="dialog" aria-label={placeholderText} onKeyDown={this.calendarKey}
                        onBlur={event => {
                            const next = event.relatedTarget as Node | null;
                            if (next && !event.currentTarget.contains(next) && !this.wrapperRef.current?.contains(next)) this.setState({open:false});
                        }}
                        onClick={e => e.stopPropagation()}
                        style={{ ...this.props.appearanceStyle, ...dateCalendarStyle, ...this.floatingMenuStyle() }}
                    >
                        {/* Year navigation */}
                        <div style={dateYearNavigationStyle}>
                            <button type="button" aria-label={t('previousYear')} onClick={this.prevYear} style={NAV_BTN}>{this.context.direction==='rtl'?'»':'«'}</button>
                            <span aria-live="polite" style={dateYearLabelStyle}>
                                {new Intl.NumberFormat(locale,{useGrouping:false}).format(viewYear)}
                            </span>
                            <button type="button" aria-label={t('nextYear')} onClick={this.nextYear} style={NAV_BTN}>{this.context.direction==='rtl'?'«':'»'}</button>
                        </div>

                        {/* Month navigation */}
                        <div style={dateMonthNavigationStyle}>
                            <button type="button" aria-label={t('previousMonth')} onClick={this.prevMonth} style={NAV_BTN}>{this.context.direction==='rtl'?'›':'‹'}</button>
                            <span aria-live="polite" style={dateMonthLabelStyle}>
                                {new Intl.DateTimeFormat(locale,{month:'long'}).format(new Date(viewYear,viewMonth,1))}
                            </span>
                            <button type="button" aria-label={t('nextMonth')} onClick={this.nextMonth} style={NAV_BTN}>{this.context.direction==='rtl'?'‹':'›'}</button>
                        </div>

                        {/* Day-of-week headers */}
                        <div style={dateWeekHeaderGridStyle}>
                            {weekdays.map(d => (
                                <div key={d} style={dateWeekHeaderStyle}>
                                    {d}
                                </div>
                            ))}
                        </div>

                        {/* Day cells */}
                        <div style={dateDayGridStyle}>
                            {cells.map((day, idx) => {
                                if (day === null) return <div key={`_${idx}`} />;

                                const isSelected = day === selDay && viewMonth === selMonth && viewYear === selYear;
                                const isToday    = day === today.getDate()
                                    && viewMonth === today.getMonth()
                                    && viewYear  === today.getFullYear();
                                const bg = isSelected ? "var(--mly-theme-primary,#007747)" : isToday ? "var(--mly-theme-selected,#1b4936)" : "transparent";
                                return (
                                    <button type="button" className="day-cell" key={day}
                                        aria-label={dayLabel!.format(new Date(viewYear,viewMonth,day))}
                                        aria-disabled={this.outsideRange(new Date(viewYear,viewMonth,day)) || undefined}
                                        aria-current={isToday ? "date" : undefined} aria-pressed={isSelected}
                                        tabIndex={day === Math.min(cursorDay,totalDays) ? 0 : -1}
                                        onClick={e => this.selectDay(e, day)}
                                        style={getDateDayStyle(bg, isSelected, isToday)}
                                    >
                                        {number!.format(day)}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Today shortcut */}
                        <div style={dateTodaySectionStyle}>
                            <button
                                type="button"
                                disabled={this.outsideRange(today)} className="today-btn mly-text-action"
                                onClick={e => {
                                    e.stopPropagation();
                                    const t = new Date();
                                    this.props.onChange(t);
                                    this.setState({
                                        open: false,
                                        viewYear: t.getFullYear(),
                                        viewMonth: t.getMonth()
                                    }, this.focusTrigger);
                                }}
                                style={dateTodayButtonStyle}
                            >
                                {t('today')}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        );
    }
}
