/** Calendar presentation. Date logic, handlers and measured portal placement remain component-owned. */
import type { React } from 'jimu-core';

const ACCENT = "var(--mly-theme-accent,#53dc9b)";

export const NAV_BTN: React.CSSProperties = {
    background: "none",
    border: "none",
    color: "var(--mly-theme-text,#effaf4)", minWidth: 26, minHeight: 26,
    cursor: "pointer",
    fontSize: "14px",
    padding: "0 5px",
    lineHeight: 1,
    borderRadius: "3px",
};

export const dateWrapperStyle: React.CSSProperties = { position: "relative", display: "inline-flex", alignItems: "center", gap: 2 };

export function getDateTriggerStyle(open: boolean, selected: Date | null, disabled: boolean): React.CSSProperties { return {
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "3px 7px",
                        background: open ? "var(--mly-theme-selected, #31543d)" : "var(--mly-theme-control, #173d2b)",
                        border: `1px solid ${open ? "var(--mly-theme-accent, #37d582)" : "var(--mly-theme-border, #456b58)"}`,
                        borderRadius: "5px",
                        color: selected ? "var(--mly-theme-text, #edf7f0)" : "var(--mly-theme-muted, #c2d7ca)",
                        fontSize: "12px",
                        cursor: disabled ? "not-allowed" : "pointer",
                        opacity: disabled ? 0.5 : 1,
                        pointerEvents: disabled ? "none" as const : "auto" as const,
                        whiteSpace: "nowrap" as const,
                        transition: "background-color 120ms ease",
                        userSelect: "none" as const,
                        WebkitUserSelect: "none" as const,
                    }; }

export const dateIconStyle: React.CSSProperties = { fontSize: "10px", lineHeight: 1 };

export const dateLabelStyle: React.CSSProperties = { fontSize: "10px", lineHeight: 1 };

export const dateClearStyle: React.CSSProperties = {
                                width: 24, height: 24, padding: 0, borderRadius: 5, border: "1px solid var(--mly-theme-border,#5d8871)",
                                color: "var(--mly-theme-text,#effaf4)",
                                fontSize: "10px",
                                lineHeight: 1,
                                cursor: "pointer",
                            };

export const dateCalendarStyle: React.CSSProperties = {
                            position: "absolute",
                            bottom: "calc(100% + 6px)",
                            left: "50%",
                            transform: "translateX(-50%)",
                            zIndex: 10002,
                            width: "168px",
                            background: "var(--mly-theme-panel,#10231c)", boxShadow: "0 4px 16px #0003", fontFamily: "Segoe UI,system-ui,sans-serif",
                            border: "1px solid var(--mly-theme-border,#5d8871)",
                            borderRadius: "10px",
                            padding: "8px 8px 6px",
                            userSelect: "none" as const,
                            WebkitUserSelect: "none" as const,
                            
                        };

export const dateYearNavigationStyle: React.CSSProperties = {
                            display: "flex", alignItems: "center",
                            justifyContent: "space-between", marginBottom: "5px"
                        };

export const dateYearLabelStyle: React.CSSProperties = { color: "var(--mly-theme-text,#effaf4)", fontSize: "11px", fontWeight: 700 };

export const dateMonthNavigationStyle: React.CSSProperties = {
                            display: "flex", alignItems: "center",
                            justifyContent: "space-between", marginBottom: "8px"
                        };

export const dateMonthLabelStyle: React.CSSProperties = { color: ACCENT, fontSize: "10px", fontWeight: 600, letterSpacing: "0.4px" };

export const dateWeekHeaderGridStyle: React.CSSProperties = { display: "grid", gridTemplateColumns: "repeat(7, minmax(0,1fr))", marginBottom: "3px" };

export const dateWeekHeaderStyle: React.CSSProperties = {
                                    fontSize: "10px",
                                    color: "var(--mly-theme-muted,#b5d7c6)",
                                    textAlign: "center",
                                    fontWeight: 700,
                                    padding: "1px 0",
                                };

export const dateDayGridStyle: React.CSSProperties = { display: "grid", gridTemplateColumns: "repeat(7, minmax(0,1fr))", gap: "2px" };

export function getDateDayStyle(bg: string, isSelected: boolean, isToday: boolean): React.CSSProperties { return {
                                            textAlign: "center",
                                            padding: "2px 0", minWidth: 0, minHeight: 26, boxSizing: "border-box",
                                            fontSize: "12px",
                                            borderRadius: "4px",
                                            cursor: "pointer",
                                            background: bg,
                                            color: isSelected
                                                ? "#fff"
                                                : isToday
                                                ? ACCENT
                                                : "var(--mly-theme-text,#effaf4)",
                                            fontWeight: isSelected || isToday ? 700 : 400,
                                            border: isToday && !isSelected
                                                ? "1px solid var(--mly-theme-border,#5d8871)"
                                                : "1px solid transparent",
                                            transition: "background 0.08s",
                                            lineHeight: 1.2,
                                        }; }

export const dateTodaySectionStyle: React.CSSProperties = {
                            marginTop: "7px",
                            borderTop: "1px solid var(--mly-theme-border,#5d8871)",
                            paddingTop: "5px"
                        };

export const dateTodayButtonStyle: React.CSSProperties = {
                                    width: "100%",
                                    background: "var(--mly-theme-control,#18382b)",
                                    border: "1px solid var(--mly-theme-border,#5d8871)",
                                    borderRadius: "5px",
                                    color: ACCENT,
                                    fontSize: "12px",
                                    cursor: "pointer",
                                    padding: "3px 0",
                                    fontWeight: 600,
                                    letterSpacing: "0.3px",
                                };
