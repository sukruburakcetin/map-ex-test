/** Route controls and result presentation; services, route scoring and waypoint state remain runtime-owned. */
import type { React } from 'jimu-core';
import type { InfoBoxProps } from '../components/types';
const text = "var(--mly-theme-text, #effaf4)";
const muted = "var(--mly-theme-muted, #b5d7c6)";
const panel = "var(--mly-theme-panel, #10231c)";
const control = "var(--mly-theme-control, #18382b)";
const input = "var(--mly-theme-input, #0d2019)";
const selected = "var(--mly-theme-selected, #1b4936)";
const border = "var(--mly-theme-border, #5d8871)";
const accent = "var(--mly-theme-accent, #53dc9b)";
const danger = "var(--mly-theme-danger, #ffb6a6)";
export const routeControlsStyle: React.CSSProperties = {
    marginTop: 0, minWidth: 0, border: `1px solid ${border}`, borderRadius: 6, padding: 4,
    background: panel, color: text, colorScheme: "var(--mly-theme-color-scheme, dark)",
};
export const routeFocusCss = `
.mly-route-controls .mly-route-timing {
    container: mly-route-time / inline-size;
    width: 100%;
}
.mly-route-controls .mly-route-timing-actions {
    display: grid;
    grid-template-columns: 24px minmax(0, 1fr) 24px;
    grid-template-areas: "decrease preset increase";
    gap: 2px;
}
.mly-route-controls .mly-route-timing-actions > .mly-route-step-decrease { grid-area: decrease; }
.mly-route-controls .mly-route-timing-actions > .mly-route-step-increase { grid-area: increase; }
.mly-route-controls .mly-route-timing-actions > .mly-route-preset {
    grid-area: preset;
    overflow-wrap: normal;
    white-space: nowrap;
}
@container mly-route-time (max-width: 105px) {
    .mly-route-controls .mly-route-timing-actions {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        grid-template-areas: "preset preset" "decrease increase";
    }
}
.mly-route-controls .mly-route-action {
    box-sizing: border-box;
    min-width: 0;
    min-height: 30px;
    padding: 3px 2px;
    border: 1px solid var(--mly-theme-border, #5d8871);
    border-radius: var(--mly-action-radius, 5px);
    background: var(--mly-theme-control, #18382b);
    color: var(--mly-theme-text, #effaf4);
    font-size: 10px;
    font-weight: 700;
    line-height: 1.25;
    box-shadow: none;
    cursor: pointer;
}
.mly-route-controls .mly-route-step { font-size: 14px; }
.mly-route-controls .mly-route-preset { background: var(--mly-theme-selected, #1b4936); }
.mly-route-controls .mly-route-action:disabled { opacity: .5; cursor: default; box-shadow: none; }
.mly-route-controls .mly-route-action:enabled:active { border-color: var(--mly-theme-accent, #53dc9b); }
@media (hover: hover) {
    .mly-route-controls .mly-route-action:enabled:hover {
        background: var(--mly-theme-hover, #24533d);
    }
}

.mly-route-controls :is(button, select, input):focus-visible,
.mly-route-extra-time-dialog button:focus-visible {
    outline: 2px solid var(--mly-theme-accent, #53dc9b);
    outline-offset: -2px;
}
`;
export const routeHeadingStyle: React.CSSProperties = { fontSize: 11, fontWeight: 700, margin: "0 0 3px", overflowWrap: "anywhere" };
export const routeChoiceRowStyle: React.CSSProperties = {
    display: "grid",
    gap: 2,
    marginBottom: 3,
};
export const routeChoiceLabelStyle: React.CSSProperties = {
    fontSize: 10,
    color: muted,
};
export const routeOptionStyle: React.CSSProperties = { color: text };
export const routeModeGroupStyle: React.CSSProperties = {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
};
export const routeDraftStyle: React.CSSProperties = { display: "flex", flexDirection: "column", gap: "3px" };
export const routePointButtonsStyle: React.CSSProperties = {
    display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 68px), 1fr))", gap: "2px",
};
export const routeClearPointsStyle: React.CSSProperties = {
    width: "100%", minHeight: 28, boxSizing: "border-box", overflowWrap: "anywhere",
    padding: "3px 2px",
    fontSize: 11,
    fontWeight: 600,
    borderRadius: "5px",
    border: `1px solid ${border}`,
    background: control,
    color: text,
    cursor: "pointer",
};
export const routeBudgetStyle: React.CSSProperties = { display: "flex", alignItems: "center", flexDirection: "column", gap: "1px", background: input, borderRadius: "3px", padding: "2px 3px" };
export const routeBudgetLabelStyle: React.CSSProperties = { fontSize: 10, color: muted, textAlign: "center", overflowWrap: "anywhere" };
export const routeGenerateLabelStyle: React.CSSProperties = { position: "relative", zIndex: 1, textAlign: "center" };
export const routeResultStyle: React.CSSProperties = {
    background: input,
    borderRadius: "6px",
    padding: "4px",
    fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere",
    border: `1px solid ${border}`,
    lineHeight: 1.2,
};
export const routeResultHeaderStyle: React.CSSProperties = {
    display: "grid",
    gap: 2,
    fontSize: 10,
    color: accent,
    fontWeight: 700,
    marginBottom: 3,
};
export const routeResultDurationStyle: React.CSSProperties = {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: "1px 4px",
    color: text,
};
export const routeResultDistanceStyle: React.CSSProperties = {
    fontWeight: 700,
};
export const routeUsefulCoverageStyle: React.CSSProperties = {
    background: selected,
    borderRadius: "3px",
    padding: "2px 3px",
    textAlign: "center",
    marginBottom: "3px",
};
export const routeMetricLabelStyle: React.CSSProperties = {
    fontSize: 10,
    color: muted,
    fontWeight: 600,
};
export const routeUsefulDistanceStyle: React.CSSProperties = {
    fontSize: 12,
    color: text,
    fontWeight: 700,
};
export const routeRealizationStyle: React.CSSProperties = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    fontSize: 10,
    marginBottom: "2px",
};
export const routeMutedLabelStyle: React.CSSProperties = {
    color: muted,
};
export const routeMetricValueStyle: React.CSSProperties = {
    color: text,
    fontWeight: 700,
};
export const routeBreakdownStyle: React.CSSProperties = {
    display: "grid",
    gridAutoFlow: "column",
    gridAutoColumns: "minmax(0, 1fr)",
    gap: 2,
};
export const routeMissingStyle: React.CSSProperties = {
    minWidth: 0,
    background: control,
    borderRadius: 3,
    padding: "2px 1px",
    textAlign: "center",
    overflowWrap: "anywhere",
};
export const routeMissingLabelStyle: React.CSSProperties = {
    fontSize: 10,
    color: danger,
    fontWeight: 700,
};
export const routeBreakdownValueStyle: React.CSSProperties = {
    fontSize: 10,
    color: text,
    fontWeight: 700,
};
export const routeStaleStyle = routeMissingStyle;
export const routeStaleLabelStyle: React.CSSProperties = {
    fontSize: 10,
    color: accent,
    fontWeight: 700,
};
export const routeExtraTimeStyle: React.CSSProperties = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: "3px",
    paddingTop: "2px",
    borderTop: `1px solid ${border}`,
    fontSize: 10,
};
export const routeExtraTimeLabelStyle: React.CSSProperties = {
    color: muted,
};
export const routeResultActionsStyle: React.CSSProperties = {
    display: "flex",
    gap: "3px",
    marginTop: "3px",
};
export const routeGpxStyle: React.CSSProperties = {
    flex: 1,
    background: selected,
    color: text,
    border: `1px solid ${border}`,
    borderRadius: "2px",
    fontSize: 10,
    fontWeight: "bold",
    cursor: "pointer",
    padding: "2px 0",
};
export const routeResetStyle: React.CSSProperties = {
    background: control,
    color: text,
    border: "none",
    borderRadius: "2px",
    fontSize: 10,
    cursor: "pointer",
    padding: "2px 5px",
};
export function getRouteEngineSelectStyle(isGeneratingRoute: boolean | undefined): React.CSSProperties {
    return {
        flex: 1,
        minWidth: 0,
        minHeight: 26,
        borderRadius: "2px",
        border: `1px solid ${border}`,
        background: control,
        color: text,
        fontSize: 10,
        padding: "2px 3px",
        cursor: isGeneratingRoute ? "wait" : "pointer",
    };
}
export function getRouteModeSelectStyle(isGeneratingRoute: boolean | undefined): React.CSSProperties {
    return {
        width: "100%",
        minWidth: 0,
        minHeight: 26,
        borderRadius: "2px",
        border: `1px solid ${border}`,
        background: control,
        color: text,
        fontSize: 10,
        padding: "2px 3px",
        cursor: isGeneratingRoute ? "wait" : "pointer",
    };
}
export function getRouteStartButtonStyle(routePickMode: InfoBoxProps["routePickMode"], hasPoint: boolean): React.CSSProperties {
    return {
        flex: 1,
        borderInlineStart: "3px solid #2ecc71",
        background: routePickMode === "start" || hasPoint ? selected : undefined,
    };
}
export function getRouteEndButtonStyle(routePickMode: InfoBoxProps["routePickMode"], hasPoint: boolean): React.CSSProperties {
    return {
        flex: 1,
        borderInlineStart: "3px solid #e74c3c",
        background: routePickMode === "end" || hasPoint ? selected : undefined,
    };
}
export function getRouteProgressStyle(routeGenerationProgress: NonNullable<InfoBoxProps["routeGenerationProgress"]>): React.CSSProperties {
    return {
        position: "absolute",
        left: 0,
        top: 0,
        bottom: 0,
        width: `${Math.min(100, (routeGenerationProgress.usedMinutes / routeGenerationProgress.budgetMinutes) * 100)}%`,
        background: accent,
        opacity: 0.23,
        transition: "width 0.25s ease-out",
        zIndex: 0,
    };
}
export function getRouteExtraTimeValueStyle(extraDurationMinutes: number, requestedExtraMinutes: number): React.CSSProperties {
    return {
        color: extraDurationMinutes > requestedExtraMinutes ? danger : text,
        fontWeight: 700,
    };
}

/** Preserved waypoint controls remain usable independently of coverage-analysis results. */
export const routePointsCardStyle: React.CSSProperties = {
    marginTop: "4px",
    width: "100%",
    minWidth: 0,
    maxWidth: "100%",
    padding: "4px",
    boxSizing: "border-box",
    background: panel,
    backdropFilter: "blur(8px)",
    borderRadius: "6px",
    border: `1px solid ${border}`,
    boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
    pointerEvents: "auto",
};
export const routePointsHeadingStyle: React.CSSProperties = {
    fontSize: 10,
    fontWeight: 700,
    color: muted,
    textAlign: "center",
    marginBottom: "3px",
};
export const routePointsRowStyle: React.CSSProperties = {
    display: "flex",
    gap: "2px",
    marginBottom: "3px",
};
export const routePointsClearStyle: React.CSSProperties = {
    width: "100%",
    borderRadius: "3px",
    border: `1px solid ${border}`,
    background: control,
    color: text,
    fontSize: 10,
    fontWeight: 600,
    padding: "3px 0",
    cursor: "pointer",
};
export function getRoutePointAStyle(hasPoint: boolean): React.CSSProperties {
    return {
        flex: 1,
        textAlign: "center",
        padding: "2px 0",
        borderRadius: "2px",
        background: hasPoint ? selected : control,
        color: hasPoint ? text : muted,
        fontSize: 10,
        fontWeight: 700,
    };
}
export function getRoutePointBStyle(hasPoint: boolean): React.CSSProperties {
    return {
        flex: 1,
        textAlign: "center",
        padding: "2px 0",
        borderRadius: "2px",
        background: hasPoint ? selected : control,
        color: hasPoint ? text : muted,
        fontSize: 10,
        fontWeight: 700,
    };
}
