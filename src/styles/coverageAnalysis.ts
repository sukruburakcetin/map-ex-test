/** Coverage-analysis trigger presentation; analysis scheduling and result state remain runtime-owned. */
import type { React } from 'jimu-core';
export const coverageAnalysisTriggerRowStyle: React.CSSProperties = {
    width: "100%",
    minWidth: 0,
    marginTop: "4px",
    marginBottom: "6px",
    borderTop: "1px solid var(--mly-theme-border, #5d8871)",
    paddingTop: "4px",
    paddingInline: "4px",
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
};
export const coverageAnalysisTriggerSpinnerStyle: React.CSSProperties = {
    width: "8px",
    height: "8px",
    border: "1.5px solid rgba(255,255,255,0.2)",
    borderTopColor: "var(--mly-theme-accent, #53dc9b)",
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
    flexShrink: 0,
};
/** Coverage-analysis progress and results card; routing is composed by the parent. */
export const coverageResultsPanelStyle: React.CSSProperties = {
    marginTop: 0,
    padding: "4px 5px 5px",
    borderRadius: "6px",
    background: "var(--mly-theme-panel, #10231c)",
    border: "1px solid var(--mly-theme-border, #5d8871)",
    backdropFilter: "blur(5px)",
    pointerEvents: "auto",
    width: "100%",
    minWidth: 0,
    maxWidth: "100%",
    boxSizing: "border-box",
};
export const coverageResultsHeaderStyle: React.CSSProperties = {
    fontSize: "11px",
    fontWeight: 600,
    color: "var(--mly-theme-text, #effaf4)",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottom: "1px solid var(--mly-theme-border, #5d8871)",
    marginBottom: "3px",
    marginTop: 0,
    gap: 2,
};
export const coverageResultsTitleStyle: React.CSSProperties = {
    minWidth: 0, fontSize: 10, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
};
export const coverageResultsDismissStyle: React.CSSProperties = {
    display: "grid", placeItems: "center", flexShrink: 0, boxSizing: "border-box",
    width: 24, height: 24, padding: 0, borderRadius: 5,
    marginInlineEnd: -3, border: 0,
    background: "transparent", color: "var(--mly-theme-text, #effaf4)",
    cursor: "pointer", fontSize: 16, lineHeight: 1,
};
export const coverageResultsProgressStyle: React.CSSProperties = { textAlign: "left", fontSize: "11px", lineHeight: 1.4, color: "var(--mly-theme-muted, #b5d7c6)", padding: "1px 0 3px", overflowWrap: "anywhere" };
export const coverageResultsDotsStyle: React.CSSProperties = { display: "inline-block", width: "12px", textAlign: "left" };
export const coverageResultsCancelStyle: React.CSSProperties = { display: "block", width: "100%", boxSizing: "border-box", margin: "0", minHeight: 24, fontSize: "11px", padding: "3px 6px", background: "var(--mly-theme-control, #18382b)", color: "var(--mly-theme-text, #effaf4)", border: "1px solid var(--mly-theme-border, #5d8871)", borderRadius: "4px", cursor: "pointer" };
export const coverageResultsTierRowStyle: React.CSSProperties = { marginBottom: "3px" };
export const coverageResultsTierLineStyle: React.CSSProperties = { display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "11px" };
export const coverageResultsTierLabelGroupStyle: React.CSSProperties = { display: "flex", alignItems: "center", gap: "3px" };
export const coverageResultsTierLabelStyle: React.CSSProperties = { color: "var(--mly-theme-text, #effaf4)", fontWeight: 500 };
export const coverageResultsTierAgeStyle: React.CSSProperties = { color: "var(--mly-theme-muted, #b5d7c6)" };
export const coverageResultsTierPercentStyle: React.CSSProperties = { fontWeight: 700, color: "var(--mly-theme-text, #effaf4)" };
export const coverageResultsTierDistanceStyle: React.CSSProperties = { textAlign: "right", fontSize: "10px", color: "var(--mly-theme-muted, #b5d7c6)", marginTop: "1px" };
export const coverageResultsBarStyle: React.CSSProperties = {
    height: "4px",
    borderRadius: "2px",
    background: "var(--mly-theme-control, #18382b)",
    display: "flex",
    overflow: "hidden",
    marginBottom: "5px",
};
export const coverageResultsTotalsStyle: React.CSSProperties = { textAlign: "center", marginBottom: "5px" };
export const coverageResultsCoveredStyle: React.CSSProperties = { fontWeight: 800, fontSize: "13px", color: "var(--mly-theme-text, #effaf4)" };
export const coverageResultsSegmentsStyle: React.CSSProperties = { fontSize: "10px", color: "var(--mly-theme-muted, #b5d7c6)" };
export function getCoverageResultsTierDotStyle(color: string): React.CSSProperties { return { width: 5, height: 5, borderRadius: "50%", background: color, flexShrink: 0 }; }
export function getCoverageResultsBarPartStyle(percent: number, color: string): React.CSSProperties { return { width: `${percent}%`, background: color }; }
/** Primary actions share the viewer palette and wrap in narrow panels. */
export const coverageActionCss = `
.mly-info-scroll:has(> .mly-coverage-results) .mly-coverage-analysis-trigger { margin-bottom: 3px !important; }

.mly-info-panel button.mly-coverage-action {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    width: 100%;
    box-sizing: border-box;
    min-height: 32px;
    padding: 4px 5px;
    border: 1px solid #0004;
    border-radius: 6px;
    background: var(--mly-theme-primary, #007747);
    box-shadow: inset 0 1px #fff3, 0 1px 2px #0004;
    color: #fff;
    font: inherit;
    font-size: 11px;
    font-weight: 700;
    line-height: 1.3;
    text-align: center;
    white-space: normal;
    overflow-wrap: anywhere;
    cursor: pointer;
    transition: background-color 140ms ease, border-color 140ms ease;
}
.mly-coverage-action > span { min-width: 0; overflow-wrap: anywhere; }
.mly-info-panel button.mly-coverage-action:disabled {
    background: var(--mly-theme-control, #18382b);
    color: var(--mly-theme-muted, #b5d7c6);
    border-color: var(--mly-theme-border, #5d8871);
    box-shadow: none;
    cursor: default;
}
.mly-info-panel button.mly-coverage-action:focus-visible {
    outline: 2px solid var(--mly-theme-accent, #53dc9b);
    outline-offset: -2px;
}
.mly-info-panel .mly-coverage-analysis-trigger:has(+ .mly-coverage-retry) { margin-bottom: 1px !important; }
.mly-info-panel .mly-coverage-retry {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 3px;
    padding: 1px 4px 3px;
    box-sizing: border-box;
    width: 100%;
}
.mly-coverage-retry p { margin: 0; font-size: 10px; line-height: 1.25; }
.mly-info-panel .mly-coverage-retry button.mly-coverage-action { min-height: 26px; padding-block: 2px; }
.mly-info-panel .mly-coverage-retry button > span { overflow-wrap: break-word !important; }
.mly-info-panel .mly-coverage-attribution {
    display: block;
    margin-top: 2px;
    color: var(--mly-theme-muted, #b5d7c6);
    font-size: 9px;
    line-height: 1.2;
}
.mly-coverage-results .mly-coverage-map-toggle { margin-top: 3px; }
.mly-coverage-action.mly-route-generate { position: relative; overflow: hidden; }
.mly-info-panel button.mly-coverage-action[aria-busy="true"]:disabled { cursor: wait; }
@media (hover: hover) {
    .mly-info-panel button.mly-coverage-action:enabled:hover {
        background: color-mix(in srgb, var(--mly-theme-primary, #007747) 88%, black);
    }
}
.mly-info-panel button.mly-coverage-action:enabled:active {
    box-shadow: inset 0 2px 3px #0005;
}
@media (prefers-reduced-motion: reduce) {
    .mly-info-panel button.mly-coverage-action { transition: none; }
    .mly-coverage-analysis-trigger .mly-coverage-analysis-spinner { animation: none !important; }
}
@media (forced-colors: active) {
    .mly-info-panel button.mly-coverage-action:focus-visible { outline-color: Highlight; }
}
`;
