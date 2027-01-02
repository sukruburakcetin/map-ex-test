import type { React } from 'jimu-core';
/** InfoBox status presentation. Keep layout values aligned with the existing compact status card. */
export const infoStatusHeaderStyle: React.CSSProperties = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "3px",
    opacity: 0.8,
    fontSize: "11px",
    borderBottom: "1px solid rgba(255,255,255,0.2)",
    paddingBottom: "4px",
};
export const infoStatusTitleStyle: React.CSSProperties = { fontWeight: 600, fontSize: "10px" };
export const infoStatusSearchStyle: React.CSSProperties = { marginRight: "2px", marginLeft: "2px" };
export const infoStatusZoomStyle: React.CSSProperties = { fontSize: "10px" };
export const infoStatusAddressStyle: React.CSSProperties = { display:"flex", alignItems:"flex-start", gap:6, padding:"6px 4px 2px", fontSize:".8125rem", lineHeight:1.4, overflowWrap:"anywhere", color: "var(--mly-theme-accent, #37d582)", fontWeight: 500 };
export const infoStatusGlobeStyle: React.CSSProperties = { flex:"none", marginTop:"calc(.7em - 6px)" };
export const infoStatusCoordinatesStyle: React.CSSProperties = { display: "flex", flexDirection: "column", gap: "2px", width: "100%", opacity: 0.9, padding: "2px 0", background: "transparent", border: "none", borderRadius: 3, color: "inherit", font: "inherit", textAlign: "left", cursor: "copy", userSelect: "text" };
export const infoStatusCoordinateRowStyle: React.CSSProperties = { display: "flex", alignItems: "center" };
export const infoStatusCoordinateLabelStyle: React.CSSProperties = { width: "25px", fontSize: "10px", color: "var(--mly-theme-muted, #aaa)" };
/** Discovery footer styles; compact-container overrides remain in the InfoBox shell. */
export function infoFooterPanelStyle(isOverflowing: boolean, canScrollDown: boolean): React.CSSProperties { return { pointerEvents: "auto", width: 96, boxSizing: "border-box", marginTop: 3, marginRight: isOverflowing ? 4 : 0, alignSelf: "flex-end", flexShrink: 0, borderRadius: 5, border: "1px solid var(--mly-theme-border, rgba(167,213,190,0.25))", background: "var(--mly-theme-chrome, rgba(18,31,27,0.94))", boxShadow: canScrollDown ? "0 -5px 8px var(--mly-theme-chrome, rgba(18,31,27,0.35))" : "none" }; }
export const infoFooterRowStyle: React.CSSProperties = { display: "grid", gap: 2, minWidth: 0 };
export function infoFooterUpStyle(canScrollDown: boolean): React.CSSProperties { return { flex: canScrollDown ? "0 0 22px" : "1 1 auto", minWidth: 0, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", minHeight: 26, padding: "3px 2px", border: "none", background: "transparent", borderRadius: 4, color: "var(--mly-theme-text, #d6ebdf)", fontSize: 10, cursor: "pointer" }; }
export const infoFooterDownStyle: React.CSSProperties = { minWidth: 0, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", gap: 2, textAlign: "center", flex: "1 1 auto", minHeight: 26, padding: "3px 2px", border: "none", background: "transparent", borderRadius: 4, color: "var(--mly-theme-text, #d6ebdf)", fontSize: 10, cursor: "pointer", whiteSpace: "normal" };
export const infoFooterHintCss = `
            @keyframes mly-info-more-hint { 50% { transform: translateY(2px); } }
            .mly-info-more-hint { display: inline-block; animation: mly-info-more-hint 800ms ease-out 2; }
            @media (prefers-reduced-motion: reduce) { .mly-info-more-hint { animation: none; } }
          `;

/** InfoBox shell, viewport and status-card geometry. Overflow observation stays component-owned. */
export function infoPanelShellStyle(_isOverflowing: boolean, direction: 'ltr' | 'rtl' = 'ltr'): React.CSSProperties {
    return {
        position: "absolute",
        top: "2px",
        right: direction === "rtl" ? "auto" : "4px",
        left: direction === "rtl" ? "4px" : "auto",
        direction,
        textAlign: "start",
        zIndex: 10002,
        maxHeight: "calc(100% - 170px)",
        display: "flex",
        flexDirection: "column",
        pointerEvents: "none",
    };
}
export function infoControlsViewportStyle(isOverflowing: boolean): React.CSSProperties {
    return {
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        pointerEvents: "auto",
        minHeight: 0,
        flexShrink: 1,
        overflowY: "auto",
        overflowX: "hidden",
        paddingRight: isOverflowing ? "4px" : "0px",
    };
}
export const infoStatusCardStyle: React.CSSProperties = { boxSizing: "border-box",
    fontSize: "11px",
    color: "var(--mly-theme-text, #e8f2ed)",
    background: "var(--mly-theme-panel, #10251e)",
    overflowWrap: "anywhere",
    borderRadius: "6px",
    width: "96px",
    textAlign: "start",
    padding: "5px",
    boxShadow: "0 4px 15px rgba(0, 0, 0, 0.3)",
    border: "1px solid var(--mly-theme-border, #517562)",
    pointerEvents: "auto",
};
export const infoPanelResponsiveCss = `
          @container (max-width: 480px) {
            .mly-info-panel { max-height: calc(100% - 124px) !important; }
            .mly-info-footer { margin-top: 1px !important; border-color: rgba(167,213,190,0.1) !important; background: var(--mly-theme-chrome, rgba(18,31,27,0.5)) !important; box-shadow: none !important; }
            .mly-info-footer button { min-height: 20px !important; padding: 1px 2px !important; font-size: 10px !important; }
            .mly-info-more-hint { animation: none !important; }
          }
        `;

/** Location header and responsive tool-card typography. */
export const infoDetailsCss = `
.mly-info-panel { --mly-info-inset: 4px; container: mly-info / inline-size; min-width: 0; box-sizing: border-box; font-family: "Segoe UI", system-ui, sans-serif; font-size: 11px; line-height: 1.4; width: 112px; max-width: calc(100% - 44px); gap: 0; border-radius: 8px; overflow: hidden; box-shadow: 0 3px 10px #0003; }
.mly-info-toggle { pointer-events: auto; width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 4px; padding: 4px 5px; min-height: 28px; border: 0; border-radius: 5px; background: var(--mly-theme-chrome, rgba(18,31,27,.7)); backdrop-filter: blur(8px); color: var(--mly-theme-text, #d6f1df); font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; }
.mly-info-location { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mly-info-body { min-height: 0; display: flex; flex-direction: column; pointer-events: auto; border-radius: 0; background: var(--mly-theme-chrome, rgba(18,31,27,.62)); backdrop-filter: blur(8px); padding: 0; }
.mly-info-body[hidden] { display: none; }
.mly-info-panel .mly-info-scroll { align-items: stretch !important; padding-right: 0 !important; }
.mly-info-panel .info-box { width: 100% !important; max-width: none !important; padding: 4px var(--mly-info-inset) !important; background: transparent !important; box-shadow: none !important; border: 0 !important; font-size: 11px !important; }
.mly-info-panel .info-box button { font-size: 11px !important; min-height: 26px; line-height: 1.3; }
.mly-info-panel .info-box button > span { font-size: inherit !important; }
.mly-info-panel .mly-image-coordinates summary, .mly-info-panel .mly-info-more summary { cursor: pointer; padding: 6px 4px; font-size: 11px; color: var(--mly-theme-muted, #c7dfd0); }
.mly-info-panel .mly-info-more { border-top: 1px solid var(--mly-theme-border, #ffffff16); margin-top: 3px; }
.mly-info-panel .mly-info-section,
.mly-info-panel .mly-info-coverage { min-width:0; border-top:1px solid var(--mly-theme-border, #ffffff26); }
.mly-info-panel .mly-info-section > summary { cursor:pointer; padding:5px 6px; font-size:11px; font-weight:600; line-height:1.35; overflow-wrap:anywhere; }
.mly-info-panel .mly-info-section { padding-inline:4px; box-sizing:border-box; }
.mly-info-panel .mly-info-scene > summary { padding-inline:3px; font-size:10px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.mly-info-panel .mly-info-footer { width: 100% !important; margin-right: 0 !important; }
.mly-info-panel .mly-info-footer button { min-height: 24px !important; font-size: 10px !important; }
.mly-info-panel button:focus-visible, .mly-info-panel summary:focus-visible { outline: 2px solid var(--mly-theme-accent, #b4f3ca); outline-offset: -2px; }

.mly-info-panel .mly-info-quick { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 3px; }
.mly-info-panel .mly-info-quick button { min-width: 0; min-height: 32px; padding: 4px 2px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; border: 0; border-radius: 4px; background: var(--mly-theme-control, rgba(255,255,255,.055)); color: var(--mly-theme-text, #d9e5de); font: inherit; font-size: 11px !important; font-weight: 600; line-height: 1.3; cursor: pointer; }
.mly-info-panel .mly-info-quick button[aria-pressed="true"], .mly-info-panel .mly-info-quick button[aria-expanded="true"] { background: var(--mly-theme-selected, rgba(57,168,111,.24)); color: var(--mly-theme-accent, #a3f2c1); box-shadow: inset 0 -2px var(--mly-theme-accent, #56c18a); }
.mly-info-panel .mly-info-quick button.mly-text-action { padding-inline: 2px !important; box-sizing: border-box; }
.mly-info-panel .mly-info-quick button.mly-text-action .mly-quick-label { display: block; min-width: 0; max-width: 100%; white-space: normal !important; overflow-wrap: anywhere !important; }
.mly-info-panel .mly-quick-count { font-size: 10px; line-height: 1; color: var(--mly-theme-accent, #96dcb1); }
.mly-info-panel .mly-quick-count:empty { display: none; }
.mly-info-panel .mly-info-quick .mly-quick-nearby {
  flex-flow: row wrap;
  align-content: center;
  gap: 2px;
}
.mly-info-panel .mly-info-quick .mly-quick-nearby .mly-quick-count:not(:empty) {
  padding: 1px 2px;
  border-radius: 3px;
  background: color-mix(in srgb, currentColor 12%, transparent);
  font-size: 0.82em !important;
  font-variant-numeric: tabular-nums;
}
.mly-info-panel .mly-info-quick button:has(.mly-quick-state) { position: relative; }
.mly-info-panel .mly-quick-state { position: absolute; inset-block-end: 4px; width: 10px; height: 2px; border-radius: 2px; background: #ffffff4a; }
.mly-info-panel [aria-pressed="true"] .mly-quick-state { background: var(--mly-theme-accent, #77e9a9); }
.mly-info-panel .mly-info-more { margin-top: 0; }
.mly-info-panel .mly-info-more > summary { padding: 5px 4px; font-size: 11px; font-weight: 600; }
@media (hover:hover) { .mly-info-panel .mly-info-quick button:hover { background: var(--mly-theme-hover, #ffffff20); } }

.mly-info-panel .mly-coordinate-card { width: 100%; box-sizing: border-box; text-align: start; cursor: copy; font: inherit; margin: 0 0 4px; padding: 5px 4px; border: 1px solid var(--mly-theme-border, #8ab89b2e); border-radius: 5px; background: linear-gradient(145deg,var(--mly-theme-control, rgba(120,175,143,.09)),var(--mly-theme-input, rgba(10,23,17,.22))); }
.mly-info-panel .mly-coordinate-value { display: flex; align-items: baseline; justify-content: space-between; gap: 2px; color: var(--mly-theme-text, #e0eee5); font-size: 11px; line-height: 1.5; font-variant-numeric: tabular-nums; flex-wrap: wrap; }
.mly-info-panel .mly-coordinate-value small { font-size: 10px; color: var(--mly-theme-muted, #a9c8b6); padding-left: 1px; }
.mly-info-panel .mly-coordinate-direction { color: var(--mly-theme-accent, #8ed4ac); font-size: 10px; font-weight: 600; }
.mly-info-panel .mly-coordinate-card:focus-visible { outline: 2px solid var(--mly-theme-accent, #8ed4ac); outline-offset: 1px; }
.mly-info-panel .mly-coordinate-value > span:first-child { direction: ltr; unicode-bidi: isolate; }
.mly-info-panel .mly-coordinate-card:disabled { opacity: .45; cursor: default; }
@media (hover:hover) { .mly-info-panel .mly-coordinate-card:enabled:hover { border-color: var(--mly-theme-accent, #8ed4ac); background: var(--mly-theme-hover, #24533d); } }


.mly-info-header { display: flex; flex-shrink: 0; background: var(--mly-theme-chrome, rgba(18,31,27,.7)); }
.mly-info-panel.is-open .mly-info-toggle { padding-inline-start: var(--mly-info-inset); }
.mly-info-header .mly-info-toggle { flex: 1; min-width: 0; width: auto; background: transparent; }
.mly-info-width-toggle { pointer-events: auto; flex: 0 0 20px; display: flex; align-items: center; justify-content: center; padding: 0; border: 0; border-left: 1px solid #ffffff12; background: transparent; color: var(--mly-theme-muted, #b9d4c4); cursor: pointer; }
.mly-info-width-toggle[hidden] { display: none; }
.mly-info-panel.is-wide { width: 168px; }
.mly-info-panel.is-wide .mly-info-more > div { width: 100% !important; box-sizing: border-box; }
@media (hover:hover) { .mly-info-width-toggle:hover { background: #ffffff12; } }

/* Keep disclosures short; their content must not reserve empty card space. */
.mly-info-panel .mly-info-more > summary, .mly-info-panel .mly-image-coordinates > summary { padding: 5px 4px; margin: 0; min-height: 0; line-height: 1.35; overflow-wrap: anywhere; }
.mly-info-panel .mly-info-more > .info-box { margin: 0 !important; padding: 0 4px !important; min-height: 0 !important; height: auto !important; }
.mly-info-panel .mly-image-coordinates { margin: 0; padding: 0; }
/* Scale the content in layout so inline type, icons, spacing and hit areas grow
 * together. Keep the outer width and height constraints in viewer coordinates. */
.mly-info-panel.is-wide > :is(.mly-info-header, .mly-info-body) { zoom: 1.25; }
.mly-info-panel.is-wide .mly-cloud-export > button { width: 100% !important; }
@media (max-width: 480px) {
  .mly-info-panel { max-height: min(58%, calc(100% - 12px)) !important; }
  .mly-info-panel .info-box button { min-height: 24px; }
}
.mly-info-panel:not(.is-open) {
  /* Inline-size containment would hide the header's intrinsic width. */
  container-type: normal;
  width: var(--mly-info-playback-width, max-content);
  min-width: min(88px, calc(100% - 44px));
  max-width: min(112px, calc(100% - 44px));
}
.mly-info-panel.is-wide:not(.is-open) {
  max-width: min(168px, calc(100% - 44px));
}
.mly-info-panel:not(.is-open) .mly-info-toggle { gap: 8px; }
.mly-info-panel:not(.is-open) .mly-info-toggle > [aria-hidden="true"] { flex: 0 0 auto; }
@container mly-viewer-pane (max-width: 480px) {
  .mly-info-panel:not(.is-open) { min-width: min(64px, calc(100% - 44px)); }
}
@container (max-width: 480px) {
  .mly-info-panel { max-height: min(58%, calc(100% - 12px)) !important; }
  .mly-info-panel .info-box button { min-height: 24px; }
}

/* Medium-height split panes need a proportional cap even above the phone width. */
@container mly-viewer-pane (width > 480px) and (height > 200px) {
  .mly-info-panel.is-open {
    max-height: max(calc(100% - 170px), min(68%, 220px, calc(100% - 64px))) !important;
  }
  .mly-info-panel .mly-info-scroll { overscroll-behavior-y: contain; }
}
/* Leave room below the panel for image navigation and let the tools scroll. */
@container mly-viewer-pane (max-height: 200px) {
  .mly-info-panel { max-height: max(34px, min(68%, calc(100% - 50px))) !important; }
  .mly-info-panel .mly-info-toggle,
  .mly-info-panel .mly-info-width-toggle { min-height: 34px; }
  .mly-info-panel .mly-info-width-toggle { flex-basis: 28px; }
  .mly-info-panel .mly-info-scroll { overscroll-behavior-y: contain; }
}

/* Compact expanded tools on the smallest panes. Explicit wide mode keeps its width. */
@container mly-viewer-pane (max-width: 280px) {
  .mly-info-panel.is-open:not(.is-wide) { width: clamp(92px, 40cqw, 104px); }
}
@container mly-viewer-pane (max-width: 280px) and (max-height: 200px) {
  .mly-info-panel.is-open { max-height: max(34px, min(62%, calc(100% - 64px))) !important; }
}

/* Analysis/routing cards fit their actual parent in every host and input mode.
 * Named queries measure the infobox itself, including a compact Widget Controller. */
.mly-info-panel :is(.mly-coverage-results,.mly-route-controls,.mly-route-points) { width: 100% !important; max-width: 100%; min-width: 0; box-sizing: border-box; flex-shrink: 0; }
.mly-info-panel :is(.mly-coverage-results,.mly-route-controls,.mly-route-points) :is(div,span,label,button,select) { min-width: 0; box-sizing: border-box; }
.mly-info-panel :is(.mly-coverage-results,.mly-route-controls,.mly-route-points) button { max-width: 100%; white-space: normal; overflow-wrap: anywhere; }
.mly-info-panel .mly-coverage-tier-line { display: grid !important; grid-template-columns: minmax(0,1fr) auto; gap: 3px; }
.mly-info-panel .mly-coverage-tier-label { overflow-wrap: anywhere; }
.mly-info-panel .mly-coverage-tier-label > div { flex-shrink: 0; }
.mly-info-panel .mly-coverage-tier-percent { white-space: nowrap; }
.mly-info-panel .mly-route-controls .mly-route-pick-buttons > button { overflow-wrap: normal; word-break: normal; }
.mly-info-panel .mly-route-choice select { width: 100%; max-width: 100%; }
.mly-info-panel .mly-route-metric-row { flex-wrap: wrap; gap: 2px 4px; }
.mly-info-panel .mly-route-result-actions { display: grid !important; grid-template-columns: minmax(0,1fr) auto; }
@container mly-info (max-width: 115px) {
 .mly-route-choice { display: grid !important; grid-template-columns: minmax(0,1fr); gap: 2px !important; }
 .mly-route-choice select { min-height: 24px; }
 .mly-route-pick-buttons button { min-height: 24px; }
 .mly-route-metric-row { align-items: flex-start !important; }
}

/* Every disclosure tool shares the infobox content width, including its scrollbar gutter. */
.mly-info-panel :is(.mly-info-more, .mly-info-section) { min-width: 0; max-width: 100%; }
.mly-info-panel :is(.mly-info-more, .mly-info-section) > :not(summary) { width: 100% !important; max-width: 100%; min-width: 0; box-sizing: border-box; flex-shrink: 0; }
.mly-info-panel :is(.mly-info-more, .mly-info-section) :is(div,span,label,button,select,input) { min-width: 0; box-sizing: border-box; }
.mly-info-panel :is(.mly-info-more, .mly-info-section) :is(button,select,input[type="range"]) { max-width: 100%; }
.mly-info-panel :is(.mly-info-more, .mly-info-section) button { white-space: normal; overflow-wrap: anywhere; }
.mly-info-panel :is(.mly-info-more, .mly-info-section) button > span { white-space: normal !important; overflow-wrap: anywhere; }
/* Task cards use separate accents and surfaces while inheriting theme text. */
.mly-info-panel :is(.mly-info-coverage, .mly-info-route, .mly-info-point-cloud, .mly-info-scene, .mly-cloud-settings, .mly-cloud-tools) {
  border: 1px solid var(--mly-theme-border, #ffffff26);
  border-radius: 6px;
  padding-inline: 4px;
}
.mly-info-panel :is(.mly-info-coverage, .mly-info-route, .mly-info-point-cloud, .mly-info-scene) {
  margin-block: 5px 0;
  border-inline-start: 3px solid var(--mly-task-accent);
  background: color-mix(in srgb, var(--mly-task-accent) 14%, var(--mly-theme-chrome, #11271e));
}
.mly-info-panel .mly-info-coverage { --mly-task-accent: #429e73; padding-block: 3px; }
.mly-info-panel .mly-info-route { --mly-task-accent: #5b91d1; margin-block-start: 4px; }
.mly-info-panel .mly-info-point-cloud { --mly-task-accent: #b48a45; }
.mly-info-panel .mly-info-scene { --mly-task-accent: #9a7dbb; }
.mly-info-panel .mly-cloud-tools {
  background: var(--mly-theme-chrome, #11271e);
  display: grid;
  gap: 3px;
  margin-block: 4px;
  padding: 2px;
}
.mly-info-panel .mly-cloud-tools > * { backdrop-filter: none !important; width: 100% !important; margin-block: 0 !important; padding-inline: 3px !important; }
.mly-info-panel .mly-cloud-tools .mly-tool-heading { gap: 3px; }
.mly-info-panel .mly-cloud-tools .mly-tool-text { font-size: 11px; line-height: 1.3; overflow-wrap: anywhere; }
@container mly-info (max-width: 125px) {
  .mly-info-panel .mly-cloud-tools .mly-tool-heading > svg { display: none; }
  .mly-info-panel .mly-cloud-tools .mly-tool-text { overflow-wrap: anywhere; }
}
.mly-info-panel .mly-cloud-settings {
  background: var(--mly-theme-control, #18382b);
  margin-block: 4px;
}
.mly-info-panel .mly-cloud-settings > summary { padding: 4px 2px; font-size: 10px; }
.mly-info-panel .mly-cloud-settings[open] { padding-block-end: 4px; }
.mly-info-panel .mly-cloud-calibration { box-shadow: none !important; }
.mly-info-panel .mly-cloud-calibration .mly-calibration-toggle { padding-inline: 2px !important; }
.mly-info-panel .mly-calibration-toggle .mly-tool-heading { gap: 3px; }
.mly-info-panel .mly-calibration-toggle .mly-tool-text { font-size: 10px; }
@container mly-info (max-width: 125px) {
  .mly-info-panel .mly-calibration-toggle .mly-tool-heading > svg { display: none; }
}
.mly-info-panel .mly-cloud-calibration .mly-calibration-reset {
  font-size: 10px !important;
  white-space: normal;
  overflow-wrap: anywhere;
  line-height: 1.25;
  min-height: 26px;
  width: 100%;
  padding: 0 1px;
}
.mly-info-panel .mly-cloud-export > :is(button,select) { width: 100% !important; }
.mly-info-panel .mly-info-footer button { min-width: 0; box-sizing: border-box; text-align: center; }
/* Keep icon/text spacing while permitting labels to wrap independently of switches. */
.mly-info-panel :is(.mly-info-more, .mly-info-section) .mly-tool-heading { display: inline-flex !important; align-items: center; gap: 5px; flex: 1; min-width: 0; text-align: left; }
.mly-info-panel :is(.mly-info-more, .mly-info-section) .mly-tool-heading > svg { flex: 0 0 auto; }
.mly-info-panel :is(.mly-info-more, .mly-info-section) .mly-tool-text { display: block; min-width: 0; line-height: 1.3; }
/* Width expansion is available in narrow controllers and on touch screens too. */
.mly-info-width-toggle { flex-basis: 24px; min-height: 28px; }
`;

/** Scoped definition-list reset protects the compact card from Experience Builder typography. */
export const imageInformationCss = `
.mly-info-panel .mly-info-body { overflow: hidden; flex: 1 1 auto; }
.mly-info-panel .mly-info-scroll { flex: 1 1 auto; scrollbar-width: thin; scrollbar-color: var(--mly-theme-muted, GrayText) transparent; }
/* Chromium uses native thickness when standard scrollbar settings are non-auto. */
@supports selector(::-webkit-scrollbar) {
  @media (forced-colors: none) {
    .mly-info-panel .mly-info-scroll { scrollbar-width: auto; scrollbar-color: auto; }
    .mly-info-panel .mly-info-scroll::-webkit-scrollbar { width: 4px; }
    .mly-info-panel .mly-info-scroll::-webkit-scrollbar-track { background: transparent; }
    .mly-info-panel .mly-info-scroll::-webkit-scrollbar-thumb {
      background: var(--mly-theme-muted, GrayText);
      background: color-mix(in srgb, var(--mly-theme-muted, GrayText) 70%, transparent);
      border-radius: 4px;
    }
    .mly-info-panel .mly-info-scroll::-webkit-scrollbar-thumb:hover { background: var(--mly-theme-text, CanvasText); }
    .mly-info-panel .mly-info-scroll::-webkit-scrollbar-button { display: none; }
  }
}
@media (forced-colors: active) {
  .mly-info-panel .mly-info-scroll { scrollbar-color: auto; }
}
.mly-info-panel .mly-info-scroll > * { flex-shrink: 0; }
.mly-info-panel .mly-info-scroll:focus-visible { outline: 1px solid var(--mly-theme-accent, #b4f3ca); outline-offset: -1px; }
.mly-image-information { margin: 0 !important; padding: 0 !important; min-width: 0; color: var(--mly-theme-text, #d9e5de); font: 11px/1.4 "Segoe UI", system-ui, sans-serif; text-align: start; }
.mly-image-information-content { margin: 2px 4px 4px; padding: 4px; border: 1px solid var(--mly-theme-border, #8ab89b2e); border-radius: 5px; background: var(--mly-theme-input, #0a171136); min-width: 0; overflow-wrap: anywhere; }
.mly-image-information .mly-image-information-content dl { display: block; margin: 0 !important; padding: 0 !important; font: inherit !important; color: var(--mly-theme-text, #e0eee5) !important; }
.mly-image-information-row {
  margin: 0; padding: 4px 0;
  border-bottom: 1px solid var(--mly-theme-border, #5d8871);
  border-color: color-mix(in srgb, var(--mly-theme-border, #5d8871) 42%, transparent);
}
.mly-image-information-row:first-child { padding-top: 0; }
.mly-image-information-row:last-child { border-bottom: 0; padding-bottom: 0; }
.mly-image-information .mly-image-information-row dt, .mly-image-information .mly-image-information-row dd { display: block; float: none; width: auto; max-width: 100%; min-width: 0; margin: 0 !important; padding: 0 !important; font: inherit !important; line-height: 1.3 !important; overflow-wrap: anywhere; white-space: normal; }
.mly-image-information .mly-image-information-row dt { color: var(--mly-theme-muted, #a9c8b6) !important; font-size: 10px !important; font-weight: 500 !important; }
.mly-image-information .mly-image-information-row dd {
  color: var(--mly-theme-text, #e0eee5) !important;
  font-weight: 600 !important;
  font-variant-numeric: tabular-nums !important;
}
@container mly-info (min-width: 150px) {
  .mly-info-panel .mly-image-information { font-size: 12px; }
  .mly-image-information .mly-image-information-row dt { font-size: 11px !important; }
}
.mly-image-information .mly-text-action { min-height: 26px; text-align: start; overflow-wrap: anywhere; white-space: normal; }
/* Image Info card surface and overview. */
.mly-image-information .mly-image-information-content dl.mx-capture {
  --capture-ink: var(--mly-theme-accent,#60e4bf);
  display:grid;grid-template-columns:minmax(0,1fr) fit-content(39%);align-items:center;
  gap:12px 10px;padding:14px 12px !important;border-radius:12px;
  background:color-mix(in srgb,var(--capture-ink) 6%,var(--mly-theme-panel,#14191d));
}
.mx-capture :is(dt,dd) {
  margin:0!important;padding:0!important;float:none;width:auto;white-space:normal;
  text-align:start;overflow-wrap:anywhere;line-height:1.35;font-variant-numeric:tabular-nums
}
.mx-capture dt {color:var(--mly-theme-muted,#b7c5c6);font-size:.75rem;font-weight:500}
.mx-capture dd {color:var(--mly-theme-text,#edf5f3);font-size:.875rem;font-weight:600}
.mx-capture-date dd bdi {display:block}
.mx-capture-date dd bdi:first-child {font-size:1.19rem;letter-spacing:-.02em;font-weight:650;margin-block:3px}
.mx-capture-date dd bdi+bdi {font-size:.8125rem;font-weight:450}
.mx-capture-format dt {position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
.mx-capture-format dd {display:grid;justify-items:center;gap:5px;text-align:center;color:var(--capture-ink);font-size:.75rem}
.mx-capture-format svg {width:54px;max-width:100%;height:auto}
.mx-capture-fact {grid-column:1/-1;position:relative;padding-inline-start:26px}
.mx-capture-date+.mx-capture-fact,.mx-capture-format+.mx-capture-fact {
  padding-block-start:12px;border-block-start:1px solid color-mix(in srgb,currentColor 14%,transparent)
}
.mx-capture-fact svg {position:absolute;inset-inline-start:0;width:17px;height:17px;fill:none;stroke:var(--capture-ink);stroke-width:1.7;stroke-linecap:round}
.mx-capture-fact dd {margin-block-start:2px!important;user-select:text}
.mx-capture-fact bdi[dir=ltr] {font-family:ui-monospace,monospace;font-size:.8125rem;font-weight:500}
.mx-capture-fact .mx-location-value {display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.mx-location-value button {display:grid;place-items:center;min-width:32px;min-height:32px;margin-inline-start:auto;border:0;border-radius:6px;background:var(--mly-theme-control);cursor:pointer}
.mx-location-value button:hover {background:var(--mly-theme-hover)}
.mx-capture-fact .mx-location-value svg {position:static}
.mly-info-panel .mly-image-information .mx-capture-links {grid-template-columns:minmax(0,1fr);gap:2px}
.mx-inspector .mly-info-scroll .mx-capture-links .mly-task-link {
  min-height:40px;padding:7px 10px;border:0;border-radius:7px;font-weight:550
}
.mx-inspector .mly-info-scroll .mx-capture-links .mly-task-chevron {color:var(--mly-theme-accent,#60e4bf)}
.mx-inspector .mx-capture-links .mly-task-link:focus-visible {outline:2px solid var(--mly-theme-accent);outline-offset:-2px}
.mx-inspector .mly-info-scroll .mx-capture-links .mly-task-link:is(:hover,:focus-visible) {background:var(--mly-theme-hover);color:var(--mly-theme-accent)}
@container mx-image-data (max-width:224px) {
  .mly-image-information .mly-image-information-content dl.mx-capture {grid-template-columns:minmax(0,1fr);padding:10px!important;gap:9px}
  .mx-capture-format dd {display:flex;text-align:start;gap:8px;align-items:center}
  .mx-capture-format svg {width:30px;flex:none}
}
@media(pointer:coarse){.mx-inspector .mly-info-scroll .mx-capture-links .mly-task-link{min-height:44px}}

`;

/** Task navigation keeps the location header and each page's scroll area independent. */
export const infoTaskNavigationCss = `
/* Shared dimensions are scoped to widget actions, leaving SDK controls alone. */
.mly-info-panel {
  --mly-action-radius: 5px;
  --mly-action-gap: 4px;
  --mly-action-focus: var(--mly-theme-text, #effaf4);
  --mly-action-active: var(--mly-theme-selected, #1b4936);
}
.mly-info-panel.is-open[style*="--mly-info-dock-limit"] {
  max-height: var(--mly-info-dock-limit) !important;
}
.mly-info-panel :is(.mly-task-list, .mly-task-content) { width: 100%; min-width: 0; box-sizing: border-box; }
.mly-task-content > .info-box + .mly-info-detection-actions:has(> .mly-detection-button) { margin-block-start: 6px; }
.mly-info-panel .mly-task-list { display: grid; padding: 0 3px 4px; }
.mly-info-panel :is(.mly-task-link, .mly-task-back) {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 3px;
  padding: 5px 4px;
  min-height: 32px;
  border: 0;
  border-block-start: 1px solid var(--mly-theme-border, #ffffff26);
  background: transparent;
  color: var(--mly-theme-text, #effaf4);
  font: inherit;
  font-size: 12px;
  text-align: start;
  cursor: pointer;
  overflow-wrap: anywhere;
}
.mly-info-panel .mly-task-back {
  justify-content: flex-start;
  flex-shrink: 0;
  font-weight: 650;
  background: var(--mly-theme-control, #18382b);
  border-block-start-color: transparent;
}
.mly-info-panel .mly-task-back .mly-task-chevron {
  color: var(--mly-theme-accent, #53dc9b);
  font-weight: 700;
}
.mly-info-panel .mly-task-caption {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 2px 4px;
  text-wrap: pretty;
}
.mly-info-panel .mly-task-caption > * {
  min-width: 0;
  max-width: 100%;
}
.mly-info-panel .mly-task-link {
  gap: 2px;
  padding-inline: 2px;
  font-size: 11px;
  overflow-wrap: break-word;
}
.mly-info-panel .mly-task-link > span:first-child { min-width: 0; line-height: 1.35; overflow-wrap: anywhere; }
@container mly-info (max-width: 105px) {
  .mly-info-panel .mly-task-list { padding-inline: 1px; }
  .mly-info-panel .mly-task-link {
    padding-inline: 1px;
    gap: 1px;
    font-size: 11px;
  }
}
@media (width > 480px) and (hover: hover) and (pointer: fine) {
  .mly-info-panel .mly-task-link {
    gap: 2px;
    padding-inline: 2px;
    font-size: 12px;
    font-weight: 500;
  }
}
.mly-info-panel .mly-home-tasks { padding-inline: var(--mly-info-inset); }
.mly-info-panel .mly-home-tasks .mly-task-link {
  padding-inline: 0;
  padding-inline-start: 1px;
  border-block-start-color: color-mix(in srgb, var(--mly-theme-border, #ffffff26) 50%, transparent);
}
.mly-info-panel .mly-task-link .mly-task-chevron { color: var(--mly-theme-muted, #aec7bb); }
.mly-info-panel .mly-task-link:is(:hover,:focus-visible) .mly-task-chevron { color: currentColor; }
.mly-info-panel .mly-task-chevron { flex-shrink: 0; font-size: 16px; line-height: 1; }
.mly-info-panel[dir="rtl"] .mly-task-chevron { transform: scaleX(-1); }
.mly-info-panel :is(.mly-task-link, .mly-task-back):hover { background: var(--mly-theme-hover, #24533d); }
.mly-info-panel :is(.mly-info-coverage, .mly-task-content.mly-info-section, .mly-task-content.mly-info-route) {
  width: 100%;
  box-sizing: border-box;
  background: transparent;
  border: 0;
  margin: 0;
  padding: 4px;
}
.mly-info-panel .mly-info-coverage .mly-coverage-results { box-shadow: none !important; border: 0 !important; }
.mly-info-panel .mly-info-coverage .mly-coverage-map-toggle {
  background: var(--mly-theme-control, #18382b) !important;
  color: var(--mly-theme-text, #effaf4);
  border-color: var(--mly-theme-border, #5d8871);
  box-shadow: none;
}
.mly-info-panel :is(.mly-info-coverage, .mly-info-route, .mly-info-point-cloud) {
  font-variant-numeric: tabular-nums;
}
.mly-info-panel .mly-coverage-clear {
  width: 100%;
  min-height: 30px;
  padding: 3px 4px;
  border: 0;
  background: transparent;
  color: var(--mly-theme-text, #effaf4);
  font: inherit;
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
  overflow-wrap: anywhere;
}
.mly-info-panel .mly-task-content .mly-cloud-tools { border: 0; padding-inline: 0; background: transparent; }
.mly-info-panel .mly-cloud-navigation .mly-task-link {
  min-height: 28px;
  padding-block: 3px;
  font-weight: 600;
}
.mly-info-panel .mly-cloud-active-tool {
  padding: 1px 3px;
  border-radius: 4px;
  font-size: 10px;
  line-height: 1.25;
  font-weight: 600;
  color: var(--mly-theme-text, #effaf4);
  background: var(--mly-theme-selected, #1b4936);
  overflow-wrap: anywhere;
}
@container mly-info (max-width: 112px) {
  .mly-info-panel .mly-cloud-navigation .mly-task-link { font-size: 11px; gap: 1px; padding-inline: 0; }
  .mly-info-panel .mly-task-caption { column-gap: 2px; }
  .mly-info-panel .mly-cloud-active-tool { padding-inline: 2px; }
}
.mly-info-panel .mly-task-content.mly-info-point-cloud {
  box-sizing: border-box;
  padding-block: 4px 8px;
}
.mly-info-panel .mly-task-content.mly-info-point-cloud.mly-cloud-settings {
  display: grid;
  gap: 5px;
}
.mly-info-panel .mly-cloud-settings > :is(button, div) {
  width: 100% !important;
  margin-block: 0 !important;
  box-sizing: border-box;
}
.mly-info-panel .mly-cloud-shortcut-switch {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 3px;
  min-height: 26px;
  padding: 3px 4px;
  text-align: start;
  font: inherit;
  font-size: 10px;
}
.mly-info-panel .mly-info-point-cloud button.mly-cloud-shortcut-switch[aria-checked="true"] {
  background: var(--mly-action-active) !important;
}
.mly-info-panel .mly-cloud-shortcut-switch[aria-checked="true"] kbd {
  background: var(--mly-theme-primary, #007747);
  color: white;
}
.mly-info-panel .mly-cloud-settings kbd {
  display: inline-block;
  padding-inline: 2px;
  border-radius: 3px;
  background: var(--mly-theme-panel, #142126);
  font: inherit;
  font-family: monospace;
  font-size: 10px;
  white-space: nowrap;
}
.mly-info-panel .mly-cloud-calibration button kbd { padding-inline: 0; font-size: 10px; background: transparent; }
.mly-info-panel .mly-cloud-shortcuts {
  font-size: 10px;
  line-height: 1.35;
}
.mly-info-panel .mly-cloud-shortcuts summary { cursor: pointer; padding-block: 3px; }
.mly-info-panel .mly-cloud-shortcuts dl {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: 3px;
  margin: 3px 0 4px;
}
.mly-info-panel .mly-cloud-shortcuts dd { margin: 0; overflow-wrap: anywhere; }
.mly-info-panel .mly-cloud-export {
  display: grid;
  gap: var(--mly-action-gap);
}
.mly-info-panel button.mly-cloud-export-button {
  min-height: 27px;
  padding-block: 2px;
  font-size: 10px;
}
.mly-info-panel .mly-info-point-cloud :is(button, select):not(.mly-task-link, .mly-coverage-action, [data-cloud-tool-toggle]) {
  background: var(--mly-theme-control, #18382b) !important;
  color: var(--mly-theme-text, #effaf4) !important;
  border: 1px solid var(--mly-theme-border, #5d8871) !important;
  border-radius: var(--mly-action-radius);
  box-shadow: none;
}
.mly-info-panel .mly-task-content.mly-cloud-compact {
  container-type: inline-size;
  padding-block: 3px 5px;
  overflow-wrap: anywhere;
}
.mly-info-panel .mly-cloud-compact > div {
  min-width: 0;
  font-size: 10px;
  font-size: clamp(10px, 10cqi, 12px);
  line-height: 1.32;
}
.mly-info-panel .mly-source-compact :is(button,select) {
  font-size: inherit;
  line-height: 1.25;
  padding-block: 2px;
}
.mly-info-panel .mly-cloud-compact .mly-focus-row {
  display: grid;
  grid-template-columns: minmax(0,1fr) 24px;
  align-items: center;
  gap: 3px;
  box-sizing: border-box;
}
.mly-info-panel .mly-focus-row details { display: contents; }
.mly-info-panel .mly-focus-row details > p { grid-column: 1 / -1; }
.mly-info-panel .mly-cloud-compact summary.mly-cloud-guide {
  cursor: pointer;
  list-style: none;
  color: var(--mly-theme-text, #effaf4);
}
.mly-info-panel .mly-cloud-guide::-webkit-details-marker { display: none; }
.mly-info-panel .mly-cloud-compact details[open] > summary.mly-cloud-guide {
  background: var(--mly-theme-hover, #24533d) !important;
}
.mly-info-panel .mly-cloud-display {
  display: grid;
  grid-template-columns: minmax(0,1fr);
  gap: 4px;
  padding: 3px;
}
.mly-info-panel .mly-cloud-display .mly-cloud-target {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
}
.mly-info-panel .mly-cloud-target button { flex: 1 0 auto; max-width: 100%; }
.mly-info-panel .mly-cloud-display :is(button, select, input) {
  min-width: 0;
  box-sizing: border-box;
  font: inherit;
  min-height: 26px;
  padding: 2px;
  cursor: pointer;
  overflow-wrap: anywhere;
}
.mly-info-panel .mly-cloud-display :is(select,input) {
  display: block;
  width: 100%;
  margin: 0;
  accent-color: var(--mly-theme-check, #38c593);
}
.mly-info-panel .mly-cloud-display label { margin: 0; min-width: 0; }
.mly-info-panel .mly-cloud-display bdi { float: inline-end; font-weight: 650; }
.mly-info-panel .mx-cloud-actions {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
.mx-cloud-actions>div {display:grid;grid-column:1/-1;grid-template-columns:1fr auto;gap:4px}
.mx-cloud-actions>div button+button {width:var(--mx-target,36px);display:grid;place-items:center}
.mly-info-panel .mx-cloud-fold {border-block-start:1px solid var(--mx-line,var(--mly-theme-border));min-width:0}
.mly-info-panel .mx-cloud-fold>summary {padding:8px 0;cursor:pointer;font-weight:600;overflow:auto}
.mly-info-panel .mx-cloud-fold>summary bdi {font-size:.82em;color:var(--mly-theme-muted);font-weight:500;padding:2px 5px;border-radius:12px;background:var(--mly-theme-control)}
.mly-info-panel .mx-cloud-fold[open]>summary,.mx-cloud-fold>summary:hover {color:var(--mx-action,var(--mly-theme-accent))}
.mly-info-panel .mx-cloud-slicing {padding-block:6px;gap:6px}
.mly-info-panel .mly-cloud-tool-list button.mx-slice-toggle {display:flex;align-items:center;justify-content:space-between;width:100%;padding:0;border:0!important;background:transparent!important;color:inherit;font-weight:600}
.mx-slice-toggle .mly-tool-heading {display:inline-flex;align-items:center}
.mx-slice-toggle small {font-weight:500;color:var(--mx-action,var(--mly-theme-accent));margin-inline-end:4px}
.mx-slice-toggle[aria-expanded=true]>svg {color:var(--mx-action,var(--mly-theme-accent))}
.mly-info-panel .mx-slice-stats {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,115px),1fr));gap:3px 8px;min-width:0;font-size:.83em;line-height:1.45;font-variant-numeric:tabular-nums;color:var(--mly-theme-text);overflow-wrap:anywhere}
.mx-slice-stats>span:only-child {grid-column:1/-1}
.mly-info-panel .mly-cloud-display .mx-slice-clear {border-radius:18px;justify-self:start;padding-inline:10px;color:var(--mx-action,var(--mly-theme-accent));border:1px solid currentColor}
.mx-cloud-field {min-width:0;display:grid;grid-template-columns:minmax(0,1fr)}
.mx-cloud-caption {display:flex;position:relative;align-items:center;gap:3px;min-width:0;flex-wrap:wrap}
.mx-cloud-caption bdi {margin-inline-start:auto}
.mx-cloud-field .mx-cloud-help {display:inline-flex;align-items:center;flex:none}
.mx-shell .mx-inspector .mly-info-scroll .mly-info-point-cloud .mx-cloud-help button,
.mly-info-panel .mly-info-point-cloud .mx-cloud-field .mx-cloud-help button {display:grid;place-items:center;min-width:24px!important;width:24px;height:24px;min-height:24px!important;background:transparent!important;border:0!important;box-shadow:none!important;color:var(--mly-theme-muted);padding:0!important}
.mx-shell .mx-inspector .mly-info-scroll .mly-info-point-cloud .mx-cloud-help button:is(:focus,:hover),
.mly-info-panel .mly-info-point-cloud .mx-cloud-field .mx-cloud-help button:is(:focus,:hover) {color:var(--mx-action,var(--mly-theme-accent))!important;background:var(--mly-theme-control)!important}
.mx-cloud-caption .mx-cloud-help button {margin:0!important;line-height:0!important}
.mx-cloud-caption .mx-cloud-help svg {display:block;width:16px;height:16px;transform:translateY(-2px)}
.mx-cloud-help [role=tooltip] {position:absolute;z-index:6;inset-inline-start:0;top:100%;width:min(230px,100%);box-sizing:border-box;border-radius:6px;background:var(--mly-theme-panel,#14191d);color:var(--mly-theme-text);padding:8px;border:1px solid var(--mx-line,var(--mly-theme-border));box-shadow:0 4px 14px #0003;font-size:.85em;line-height:1.45}
.mx-cloud-fold .mx-cloud-help [role=tooltip] {bottom:100%;top:auto}
@container mly-info (min-width:420px) {
  .mly-info-panel .mx-cloud-actions {grid-template-columns:1.5fr 1fr 1fr}
  .mx-cloud-actions>div {grid-column:auto}
}
.mly-info-panel .mly-cloud-swatch {
  display:inline-block; width:9px; height:9px; border-radius:50%; margin-inline-end:4px;
}
.mly-info-panel .mly-cloud-ramp { height:6px; border-radius:4px; }
.mly-info-panel .mly-cloud-brief { container-type: inline-size; }
.mly-info-panel .mly-cloud-brief > strong,
.mly-info-panel .mly-cloud-brief > [role="status"] {
  display: block;
  font-size: 10px;
  font-size: clamp(10px, 10cqi, 12px);
  line-height: 1.32;
  letter-spacing: -0.015em;
  overflow-wrap: anywhere;
}
.mly-info-panel .mly-cloud-brief > [role="status"] {
  opacity: .9;
  font-variant-numeric: tabular-nums;
}
.mly-info-panel .mly-cloud-brief-actions {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 24px;
  align-items: center;
  gap: 3px;
  margin-top: 4px;
}
.mly-info-panel .mly-cloud-brief-actions button {
  font: inherit;
  font-size: 10px;
  min-width: 0;
  min-height: 24px;
  padding: 2px;
  line-height: 1.2;
  cursor: pointer;
  overflow-wrap: anywhere;
}
.mly-info-panel .mly-info-point-cloud :is(.mly-cloud-brief-actions,.mly-source-compact,.mly-focus-row) :is(button,summary).mly-cloud-guide {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border-radius: 50%;
  background: transparent !important;
  border-color: transparent !important;
}
.mly-info-panel .mly-info-point-cloud :is(.mly-cloud-brief-actions,.mly-source-compact,.mly-focus-row) :is(button,summary).mly-cloud-guide:hover {
  background: var(--mly-theme-hover, #24533d) !important;
}
.mly-info-panel .mly-info-point-cloud button[data-cloud-clear] {
  color: var(--mly-theme-danger, #ffb6a6) !important;
}
/* Hover is transient. Keep a separate, persistent selected treatment. */
.mly-info-panel .mly-quality-legend button {
  border-radius: var(--mly-action-radius) !important;
}
@media (hover: hover) {
  .mly-info-panel .mly-info-point-cloud button:where(:not(.mly-task-link, .mly-coverage-action, [data-cloud-tool-toggle], [aria-pressed=true], [aria-checked=true], [aria-expanded=true])):enabled:hover,
  .mly-info-panel :is(.mly-coverage-map-toggle,.mly-coverage-clear,.mly-quality-legend button):enabled:hover,
  .mly-info-panel .mly-cloud-tool-card:has([data-cloud-tool-toggle]:enabled:hover) {
    background: var(--mly-theme-hover, #24533d) !important;
  }
}
.mly-info-panel :is(.mly-info-quick,.mly-quality-legend,.mly-info-coverage,.mly-info-point-cloud)
  button:is([aria-pressed="true"],[aria-checked="true"],[aria-expanded="true"]):enabled:not([data-cloud-tool-toggle],.mly-task-link) {
  background: var(--mly-action-active) !important;
  color: var(--mly-theme-text, #effaf4) !important;
  box-shadow: inset 0 -2px var(--mly-theme-accent, #53dc9b) !important;
}
.mly-info-panel :is(.mly-coverage-map-toggle,.mly-quality-legend button,.mly-info-quick button,.mly-route-action,.mly-detection-button):focus-visible {
  outline: 2px solid var(--mly-action-focus);
  outline-offset: -2px;
}
@media (forced-colors: active) {
  .mly-info-panel button:is([aria-pressed="true"],[aria-checked="true"],[aria-expanded="true"]) {
    text-decoration: underline;
  }
  .mly-info-panel button:focus-visible { outline-color: Highlight !important; }
}
.mly-info-panel .mly-info-point-cloud :is(button, select):disabled { opacity: 0.55; cursor: default; }
.mly-info-panel .mly-info-point-cloud :is(button, input, select, summary):focus-visible {
  outline: 2px solid var(--mly-theme-text, #effaf4);
  outline-offset: -2px;
}
.mly-info-panel .mly-cloud-tool-card {
  background: var(--mly-theme-control, #18382b) !important;
  border-color: var(--mly-theme-border, #5d8871) !important;
  box-shadow: none !important;
}
.mly-info-panel .mly-cloud-tool-card:has([data-cloud-tool-toggle][aria-pressed="true"]) {
  background: var(--mly-action-active) !important;
  border-color: var(--mly-theme-accent, #53dc9b) !important;
}
.mly-info-panel .mly-cloud-tool-card .mly-tool-heading { color: var(--mly-theme-text, #effaf4) !important; }
.mly-info-panel .mly-cloud-depth input[type="range"] { accent-color: var(--mly-theme-primary, #007747); }
.mly-info-panel .mly-task-content .mly-cloud-tool-list { margin: 0; padding: 0; gap: var(--mly-action-gap); }
/* Size labels against the actual row after panel zoom and scrollbar space. */
.mly-info-panel .mly-cloud-tool-list { container: cloud-tools / inline-size; grid-template-columns: minmax(0, 1fr); }
.mly-info-panel .mly-lasso-workspace {
  container: lasso / inline-size; display:grid; grid-template-columns:minmax(0,1fr); gap:5px;
  font-size:11px; line-height:1.35; overflow-wrap:anywhere;
}
.mly-info-panel .mly-lasso-header, .mly-info-panel .mly-lasso-body {
  display:grid; grid-template-columns:minmax(0,1fr); gap:4px; min-width:0;
}
.mly-info-panel .mly-lasso-body {
  grid-auto-rows:max-content; max-height:min(230px,40vh); overflow-y:auto; overflow-x:hidden; overscroll-behavior:contain;
  padding-inline-end:3px; scrollbar-width:thin; scrollbar-color:var(--mly-theme-muted,#a8cbb4) transparent;
}
@supports selector(::-webkit-scrollbar) {
  @media (forced-colors:none) {
    .mly-info-panel .mly-lasso-body { scrollbar-width:auto; scrollbar-color:auto; }
    .mly-info-panel .mly-lasso-body::-webkit-scrollbar { width:5px; }
    .mly-info-panel .mly-lasso-body::-webkit-scrollbar-thumb { background:var(--mly-theme-muted,#a8cbb4); border-radius:6px; }
    .mly-info-panel .mly-lasso-body::-webkit-scrollbar-button { display:none; }
  }
}
.mly-info-panel .mly-depth-choice, .mly-info-panel .mly-depth-limits {
  display:grid; grid-template-columns:auto minmax(0,1fr); gap:4px; align-items:center; font-size:11px; margin:0;
}
.mly-info-panel .mly-depth-limits { grid-template-columns:repeat(2,minmax(0,1fr)); }
.mly-info-panel .mly-depth-limits label { margin:0; min-width:0; }
.mly-info-panel .mly-depth-limits input {
  width:100%; min-width:0; padding:2px; font:inherit; color:inherit; background:var(--mly-theme-input,#11271e);
  border:1px solid var(--mly-theme-border,#638377); border-radius:4px;
}
.mly-info-panel .mly-lasso-workspace button.mly-depth-report {
  height:auto; min-height:max-content; font-size:11px; font-variant-numeric:tabular-nums; display:grid; text-align:start; overflow-wrap:anywhere;
}
.mly-info-panel .mly-depth-report bdi { color:var(--mly-theme-muted,#b9d4c4); }
.mly-info-panel .mly-cloud-stats {
  font-size:11px; line-height:1.35; min-width:0; overflow-wrap:anywhere; padding:5px;
  background:var(--mly-theme-input,#11271e); border:1px solid var(--mly-theme-border,#638377); border-radius:5px;
}
.mly-info-panel .mly-cloud-stats summary { cursor:pointer; font-weight:600; padding-block:4px; }
.mly-info-panel .mly-cloud-stats small { display:block; color:var(--mly-theme-muted,#b9d4c4); margin-block:4px; font-size:10px; }
.mly-info-panel .mly-stat-row {
  display:flex; flex-wrap:wrap; gap:2px; align-items:baseline; padding-block:3px;
  border-bottom:1px solid var(--mly-theme-border,#638377);
}
.mly-info-panel .mly-stat-row bdi, .mly-info-panel .mly-cloud-range bdi {
  font-variant-numeric:tabular-nums; color:var(--mly-theme-accent,#53dc9b); font-weight:600;
}
.mly-info-panel .mly-lasso-body .mly-cloud-range {
  display:grid; grid-template-columns:minmax(0,1fr) auto; margin:0; min-width:0;
  font-size:11px; line-height:1.25; user-select:none; overflow-wrap:anywhere;
}
.mly-info-panel .mly-lasso-body .mly-cloud-range input[type="range"] {
  grid-column:1/-1; pointer-events:auto; cursor:ew-resize; touch-action:none; width:100%; height:24px;
  min-width:0; padding:0; margin:0; accent-color:var(--mly-theme-accent,#53dc9b); background:transparent;
}
@media (forced-colors:none) {
  .mly-info-panel .mly-cloud-range input[type="range"] { appearance:none; }
  .mly-info-panel .mly-cloud-range input::-webkit-slider-runnable-track { height:4px; background:var(--mly-theme-muted,#a8cbb4); border-radius:4px; }
  .mly-info-panel .mly-cloud-range input::-webkit-slider-thumb { appearance:none; width:16px; height:16px; margin-top:-6px; border-radius:50%; background:var(--mly-theme-accent,#53dc9b); border:1px solid var(--mly-theme-chrome,#11271e); }
  .mly-info-panel .mly-cloud-range input::-moz-range-track { height:4px; background:var(--mly-theme-muted,#a8cbb4); }
  .mly-info-panel .mly-cloud-range input::-moz-range-thumb { background:var(--mly-theme-accent,#53dc9b); width:15px; height:15px; border-radius:50%; }
}
.mly-info-panel .mly-lasso-workspace :is(button,select) {
  box-sizing:border-box; min-width:0; max-width:100%; min-height:26px;
  padding:2px 3px; border:1px solid var(--mly-theme-border,#638377); border-radius:4px; font:inherit;
  color:inherit; background:var(--mly-theme-chrome,#11271e); cursor:pointer; white-space:normal;
}
.mly-info-panel .mly-lasso-workspace button:disabled { opacity:.48; cursor:default; }
.mly-info-panel .mly-lasso-workspace button:enabled:hover { border-color:currentColor; }
.mly-info-panel .mly-lasso-summary {
  display:flex; flex-wrap:wrap; align-items:center; gap:3px 5px; grid-column:1 / -1;
}
.mly-info-panel .mly-lasso-summary > button { flex:1 0 auto; }
.mly-info-panel .mly-lasso-summary strong {
  margin-inline-start:auto; font-variant-numeric:tabular-nums; max-width:100%;
}
.mly-info-panel .mly-lasso-summary strong::before {
  content:""; display:inline-block; width:7px; height:7px; margin-inline-end:4px;
  border-radius:50%; background:#ffe344; box-shadow:0 0 0 1px #102520;
}
.mly-info-panel .mly-lasso-workspace :is(button,select):focus-visible {
  outline:2px solid var(--mly-theme-accent,#53dc9b); outline-offset:-2px;
}
.mly-info-panel .mly-lasso-body { scroll-padding-block:4px; }
.mly-info-panel .mly-depth-limits input { box-sizing:border-box; }
@container lasso (max-width:159px) {
  .mly-info-panel .mly-lasso-count-label {
    position:absolute; width:1px; height:1px; clip-path:inset(50%); overflow:hidden;
  }
}
@container lasso (min-width:190px) {
  .mly-info-panel .mly-lasso-header:has(.mly-lasso-actions):has(select) {
    grid-template-columns:92px minmax(0,1fr);
  }
}
@container lasso (max-width:109px) {
  .mly-info-panel .mly-depth-choice, .mly-info-panel .mly-depth-limits { grid-template-columns:minmax(0,1fr); }
}
.mly-info-panel .mly-lasso-workspace .mly-lasso-exit { text-align:start; font-weight:650; }
.mly-info-panel .mly-lasso-actions, .mly-info-panel .mly-lasso-modes {
  display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:2px;
}
.mly-info-panel .mly-lasso-modes { grid-template-columns:repeat(2,minmax(0,1fr)); margin-top:3px; }
.mly-info-panel .mly-lasso-workspace :is(.mly-lasso-actions,.mly-lasso-modes) button {
  display:flex; align-items:center; justify-content:center; gap:2px; padding:0; font-size:16px;
}
.mly-info-panel .mly-lasso-actions button:has(small) { flex-wrap:wrap; gap:1px; }
.mly-info-panel .mly-lasso-actions small { font-size:10px; font-variant-numeric:tabular-nums; }
.mly-info-panel .mly-lasso-actions button:last-child { color:#ffa899; }
.mly-info-panel .mly-lasso-modes button span { display:none; font-size:11px; }
@container lasso (min-width:106px) {
  .mly-info-panel .mly-lasso-modes { grid-template-columns:repeat(4,minmax(0,1fr)); }
}
@container lasso (min-width:200px) {
  .mly-info-panel .mly-lasso-modes { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .mly-info-panel .mly-lasso-modes button span { display:inline; }
}
.mly-info-panel .mly-cloud-tool-list > * { box-sizing: border-box; min-width: 0; }
.mly-info-panel .mly-cloud-tool-list button[data-cloud-tool-toggle] {
  padding-inline: 3px !important;
  gap: 3px !important;
  text-align: start;
}
.mly-info-panel .mly-cloud-tool-list .mly-tool-heading { flex: 1; min-width: 0; gap: 3px !important; }
.mly-info-panel .mly-cloud-tool-list [data-cloud-tool-toggle] .mly-tool-text {text-transform:none;font-weight:600;letter-spacing:normal;line-height:1.3;white-space:normal}
.mly-info-panel .mly-cloud-tool-list .mly-tool-text { min-width: 0; text-align: start; text-wrap: pretty; }
@container cloud-tools (max-width: 114px) {
  .mly-info-panel .mly-cloud-tool-list .mly-tool-heading > svg { display: none; }
}
@container cloud-tools (max-width: 94px) {
  .mly-info-panel .mly-cloud-tool-list button[data-cloud-tool-toggle] { padding-inline: 0 !important; }
  .mly-info-panel .mly-cloud-tool-list .mly-tool-text { font-size: 10px; }
}
.mly-info-panel .mly-cloud-tool-list > .mly-cloud-lasso-actions {
  display: grid;
  gap: 4px;
  padding-inline: 0 !important;
}
.mly-info-panel .mly-cloud-page-heading {
  margin: 0 0 4px;
  padding-inline: 3px;
  line-height: 1.25;
  font-size: 11px;
  font-weight: 650;
}
.mly-info-panel .mly-drilldown-action-help {
  margin: 0;
  color: var(--mly-theme-muted, #b9d4c4);
  font-size: 11px;
  line-height: 1.35;
  text-align: start;
  overflow-wrap: anywhere;
}
.mly-info-panel .mly-cloud-focus-actions button {
  min-height: 26px;
  padding-block: 2px;
  font-size: 10px;
}
.mly-info-panel .mly-cloud-depth {
  display: grid;
  gap: 5px;
  min-width: 0;
  font-size: 10px;
}
.mly-info-panel .mly-cloud-depth input[type="range"] { display: block; width: 100%; margin: 0; }
.mly-info-panel .mly-cloud-depth button {
  min-width: 0;
  min-height: 26px;
  padding: 2px;
  font: inherit;
  overflow-wrap: normal;
}
@media (max-width: 480px), (any-pointer: coarse) {
  .mly-info-panel { font-size: 10px; }
  .mly-info-panel :is(.mly-info-toggle, .mly-task-back) { font-size: 11px; }
  .mly-info-panel :is(.mly-task-link, .mly-task-back) { min-height: 30px; padding-block: 2px; }
  .mly-info-panel .mly-info-quick button { font-size: 10px !important; }
  .mly-info-panel .mly-info-coverage {
    --mly-coverage-card-padding: 2px 2px 3px;
    --mly-coverage-copy-size: 10px;
    --mly-coverage-copy-leading: 1.25;
    --mly-coverage-copy-padding: 0 0 2px;
    --mly-coverage-tier-gap: 2px;
    --mly-coverage-total-size: 12px;
  }
  .mly-info-panel .mly-info-coverage :is(.mly-coverage-scan, .mly-coverage-classification-progress) { margin-block: 3px 4px; }
  .mly-info-panel .mly-info-coverage button.mly-coverage-action { font-size: 10px; }
  .mly-info-panel .mly-image-information { font-size: 10px; line-height: 1.3; }
  .mly-info-panel .mly-task-content :is(.info-box, .info-box button) { font-size: 10px !important; }
  .mly-info-panel .mly-task-content :is(.mly-info-section > summary, .mly-image-coordinates > summary) { font-size: 10px; }
}
@media (any-pointer: coarse) {
  .mly-info-panel :is(.mly-info-quick button, .mly-task-link, .mly-task-back, .mly-cloud-export > button, .mly-cloud-export > select, .mly-calibration-reset) { min-height: 34px; }
  @container mly-info (width < 100px) {
    .mly-info-panel .mly-info-quick { grid-template-columns: 1fr; }
  }
}
`;

/** A sibling of the SDK workspace. The panel stays mounted while picking in the photo. */
export const inspectorWorkspaceCss = `
.mx-shell > .mx-inspector.mly-info-panel {
  grid-area:2/1; position:relative!important; inset:auto!important; z-index:1!important;
  max-height:100%!important; min-height:0; font:inherit; font-size:.875rem;
  color:var(--mly-theme-text); background:var(--mly-theme-panel); box-shadow:none;
  --mly-info-inset:8px; --mly-action-gap:6px;
}
/* Opening artwork and native playback menus own the top edge. */
.mx-shell:has(.mx-opening) > .mx-inspector:not(.is-open),
.mx-shell:has(.mapillary-sequence-controls-expanded) > .mx-inspector:not(.is-open) {display:none!important}
@container mx (width <= 600px) {
  .mx-shell > .mx-inspector:not(.is-open) .mly-info-header button {
    min-block-size:36px; font-size:.8125rem; padding:2px 4px
  }
}
.mx-shell > .mx-inspector:not(.is-open) {
  place-self:start end; margin:4px; max-width:50%; border-radius:4px; border:1px solid var(--mx-line);
}
.mx-shell > .mx-inspector.is-open {
  width:100%!important; max-width:none!important; border-radius:0; pointer-events:auto;
}
.mx-shell > .mx-inspector > :is(.mly-info-header,.mly-info-body) {
  zoom:1; background:transparent; backdrop-filter:none; min-width:0;
}
.mx-inspector .mly-info-header { align-items:center; gap:4px; padding-inline:4px; }
.mx-inspector.is-open .mly-info-header { border-block-end:1px solid var(--mx-line); }
.mx-inspector .mly-info-header strong {font-size:.9375rem;line-height:1.35;font-weight:600;flex:1; min-width:0; padding-inline-start:4px; white-space:nowrap; text-overflow:ellipsis; overflow:hidden}
.mx-inspector .mly-info-header button {
  display:inline-flex;align-items:center;justify-content:center;background:transparent;color:inherit;
  border:0;cursor:pointer;pointer-events:auto;min-inline-size:var(--mx-target);min-block-size:var(--mx-target);
  font:inherit;font-weight:500;gap:4px;padding:4px;
}
.mx-inspector .mly-info-header .mly-info-toggle {flex:0 1 auto;max-width:100%;color:var(--mx-action)}
.mx-inspector.is-open .mly-info-header .mly-info-toggle {max-width:54%;font-size:.8125rem;line-height:1.4}
.mx-inspector .mly-info-header .mly-info-width-toggle {display:none}
.mx-shell > .mx-inspector:not(.is-open):has(.mx-undo) {width:max-content;max-width:calc(100% - 12px)}
.mx-inspector .mx-undo {flex-shrink:0}
.mx-inspector[dir=rtl] .mx-back svg {transform:scaleX(-1)}
.mx-inspector .mly-info-header button:enabled:hover {background:var(--mly-theme-hover)}
.mx-inspector :is(button,select,input,summary):focus-visible {outline:2px solid var(--mx-action);outline-offset:-2px}
.mx-shell > .mx-inspector .mly-info-scroll {
  padding:6px 10px 10px!important;overscroll-behavior:contain; font-variant-numeric:tabular-nums;
}
.mx-shell > .mx-inspector .mly-info-scroll > * {flex-shrink:0;min-width:0}
.mx-inspector .mly-info-scroll .mly-task-content.mly-info-point-cloud,
.mx-inspector .mly-info-scroll .mly-cloud-tool-card {
  width:100%!important;max-width:none!important;margin:0!important;box-sizing:border-box;
  border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;padding:0!important;
}
.mx-inspector .mly-info-scroll .mly-cloud-tool-card {border-block-end:1px solid var(--mx-line)!important;padding-block:4px!important}
.mx-inspector .mly-info-scroll :is(.mly-task-link,.mly-cloud-tool-card .mly-tool-text,.mly-lasso-workspace,.mly-cloud-display) {
  font-size:.875rem!important;line-height:1.4;overflow-wrap:anywhere;
}
.mx-shell .mx-inspector .mly-info-scroll :is(.mly-task-link,.mly-info-point-cloud button,.mly-info-point-cloud select,.mly-info-point-cloud input[type=range]) {
  min-height:var(--mx-target)!important;box-sizing:border-box;
}
.mx-shell .mx-inspector .mly-info-scroll .mly-info-point-cloud :is(button,select) {
  font-size:.8125rem!important;line-height:1.3!important;max-width:100%;
}
.mx-inspector .mly-info-scroll .mly-lasso-body {max-height:none;overflow:visible;padding:0}
.mx-inspector .mly-info-scroll .mly-lasso-header {grid-template-columns:minmax(0,1fr)!important;gap:6px}
.mx-inspector .mly-info-scroll .mly-lasso-actions {gap:6px}
.mx-inspector .mly-info-scroll .mly-lasso-actions button {min-width:var(--mx-target)}
.mx-inspector .mly-info-scroll .mly-cloud-target button {flex:1 1 0;min-width:0}
.mx-inspector .mly-info-scroll .mly-cloud-navigation {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:4px 12px}
.mx-inspector .mly-info-scroll .mly-cloud-navigation .mly-task-link {padding:6px 4px;border-block-start:0;border-block-end:1px solid var(--mx-line)}
.mx-shell > .mx-layers:not(.mx-floating) ~ .mx-inspector.mly-info-panel {display:none!important}
@container mx (height < 380px) or ((width < 800px) and (height < 420px)) {
  .mx-shell:has(> .mx-floating) > .mx-inspector.is-open {visibility:hidden;pointer-events:none}
  .mx-shell:not(:has(> .mx-layers)) > .mly-viewer-workspace:not(:has(.mly-notes-sheet:not([hidden]),.mx-draft)):has(~ .mx-inspector.is-open) {visibility:hidden;pointer-events:none}
}
@container mx (height >= 420px) {
  .mx-shell > .mx-inspector.is-open {grid-area:3/1;height:40cqh;border-block-start:1px solid var(--mx-line)}
}
.mx-shell:has(> .mx-floating) > .mx-inspector:not(.is-open) {visibility:hidden;pointer-events:none}
/* The status bar takes up to 44px outside the measured frame. */
@container mx (width >= 800px) and (height >= 380px) {
  .mx-shell > .mx-inspector.is-open {grid-area:2/2;width:clamp(288px,32cqw,352px)!important;height:auto;border-block-start:0;border-inline-start:1px solid var(--mx-line)}
  .mx-shell > .mx-inspector.is-open.is-wide {width:min(420px,calc(100cqw - 480px))!important}
  .mx-inspector .mly-info-header .mly-info-width-toggle {display:inline-flex}
  .mx-shell:has(> .mx-inspector.is-open[data-short-menu]) > .mx-layers.mx-floating {
    inset-inline-end:calc(var(--mx-inspector-card-width) + 14px)
  }
  .mx-shell > .mx-inspector.is-open[data-short-menu] {
    grid-area:2/1;place-self:start end;margin:6px;box-sizing:border-box;
    height:fit-content!important;max-height:calc(100% - 12px)!important;
    width:var(--mx-inspector-card-width)!important;border:1px solid var(--mx-line);
    border-radius:6px;box-shadow:0 3px 12px #0003
  }
  .mx-shell > .mx-inspector[data-short-menu] .mly-info-scroll .mly-cloud-tool-card {padding-block:3px!important}
}
@media(any-pointer:coarse) {
  .mx-shell .mx-inspector .mly-info-point-cloud :is(button,select) {min-inline-size:44px}
}
.mx-shell .mx-inspector :is(.mly-info-coverage,.mly-info-route,.mly-info-scene,.mly-route-controls,.mly-coverage-results) {
  width:100%!important;box-sizing:border-box;border:0!important;padding:0!important;
  background:transparent!important;box-shadow:none!important;overflow-wrap:anywhere;
}
.mx-shell .mx-inspector :is(.mly-info-coverage,.mly-info-scene,.mly-route-controls) {
  display:flex;flex-direction:column;gap:8px;font-size:.875rem!important;
}
.mx-shell .mx-inspector :is(.mly-info-coverage,.mly-info-route,.mly-info-scene,.mly-info-quick) :is(button,select) {
  min-height:var(--mx-target)!important;height:auto!important;font-size:.8125rem!important;
  line-height:1.35!important;white-space:normal;overflow-wrap:anywhere;
}
.mx-shell .mx-inspector .mly-info-quick {grid-template-columns:repeat(auto-fit,minmax(min(100%,94px),1fr));gap:6px}
.mx-shell .mx-inspector .mly-route-choice > span {font-size:.8125rem!important}
.mx-shell .mx-inspector .mly-route-choice select {width:100%;box-sizing:border-box;padding-inline:6px!important}
.mx-shell .mx-inspector .mly-route-timing-actions {
  grid-template-columns:var(--mx-target) minmax(0,1fr) var(--mx-target);gap:6px
}
.mx-shell .mx-inspector .mly-route-timing-actions .mly-route-step {width:100%!important}
.mx-shell .mx-inspector .mly-route-extra-time-dialog {margin-block:8px;border-block:1px solid var(--mx-line);padding-block:6px}
.mx-shell .mx-inspector .mly-route-extra-time-dialog button {min-width:var(--mx-target)}
.mx-shell .mx-inspector .mly-route-pick-buttons {gap:6px!important}
.mx-shell .mx-inspector .mly-coverage-results .mly-coverage-tier-line {min-height:24px;font-variant-numeric:tabular-nums}
.mx-shell {color-scheme:var(--mly-theme-color-scheme,normal)}
.mx-shell :is(.mx-inspector,.mx-layers,.mly-notes-sheet,.mx-draft) :focus-visible,
.mx-shell button.mx-find:focus-visible {outline:2px solid currentColor!important;outline-offset:-3px}
@media (forced-colors:active) {
  .mx-shell :is(.mx-commands,.mx-layers,.mx-inspector) button:is([aria-expanded=true],[aria-pressed=true]) {
    text-decoration:underline;box-shadow:none;border:1px solid Highlight
  }
  .mx-shell :is(.mx-commands,.mx-layers,.mx-inspector) :focus-visible {outline-color:Highlight!important}
}
@media (prefers-reduced-motion:reduce) {
  .mx-shell :is(.mx-commands,.mx-inspector,.mx-layers,.mly-notes-sheet,.mx-draft),
  .mx-shell :is(.mx-commands,.mx-inspector,.mx-layers,.mly-notes-sheet,.mx-draft) * {
    transition-duration:0s!important;animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important
  }
}
.mx-inspector .mx-draw-hint {font-size:.8125rem;line-height:1.4;color:var(--mly-theme-muted)}
.mx-inspector .mx-draw-hint strong {display:none}
@container mx (height < 380px) or ((width < 800px) and (height < 420px)) {
  .mx-inspector .mx-draw-hint strong {display:inline;color:var(--mly-theme-text)}
}
.mx-inspector .mly-lasso-summary .mly-lasso-exit {min-width:0;flex:1 1 auto;overflow-wrap:anywhere;white-space:normal}
@container lasso (min-width:240px) {
  .mx-inspector .mly-info-scroll .mly-lasso-header:not(:has(.mly-lasso-actions)):has(> select) {
    grid-template-columns:minmax(0,1fr) minmax(0,1.3fr)!important;
  }
  .mx-inspector .mly-lasso-header:not(:has(.mly-lasso-actions)):has(> select) .mly-lasso-summary {grid-column:1}
  .mx-inspector .mly-lasso-header > select {min-width:0;width:100%}
}

.mx-inspector .mly-lasso-body :is(.mly-cloud-depth,.mly-cloud-range) {
  font-size:.8125rem;line-height:1.35;font-variant-numeric:tabular-nums
}
.mx-inspector .mly-info-header strong.mx-lasso-title {white-space:normal;overflow-wrap:anywhere}
.mx-inspector .mx-depth-value,.mx-inspector .mly-cloud-range bdi {font-size:.875rem;font-weight:650}
.mx-depth-chart {display:flex;align-items:end;gap:1px;height:28px;border-block-end:1px solid var(--mx-line)}
.mx-depth-chart span {flex:1;position:relative;background:var(--mly-theme-border)}
.mx-depth-chart i {position:absolute;inset-block:0;background:var(--mx-action)}
.mx-inspector .mx-depth-axis,.mx-inspector .mx-depth-help {font-size:.75rem;color:var(--mly-theme-muted)}
.mx-depth-axis {display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px}
.mx-inspector .mly-lasso-actions button:last-child {color:var(--mly-theme-danger)}
@container lasso (min-width:248px) {
  .mx-inspector .mly-info-scroll .mly-lasso-header:has(.mly-lasso-actions) {grid-template-columns:minmax(0,1fr) 144px!important}
  .mx-inspector .mly-lasso-header:has(.mly-lasso-actions) .mly-lasso-summary {grid-column:1}
  .mx-inspector .mly-lasso-header:has(.mly-lasso-actions) > select {grid-column:1/-1}
}
@container mx (width >= 800px) and (height >= 620px) {
  .mx-inspector .mly-lasso-workspace,.mx-inspector .mly-lasso-body .mly-cloud-depth {gap:10px}
  .mx-inspector .mly-lasso-body :is(.mly-cloud-depth,.mly-cloud-range) {font-size:.875rem}
  .mx-inspector .mx-depth-value,.mx-inspector .mly-cloud-range bdi {font-size:1rem}
  .mx-depth-chart {height:54px}
  .mx-inspector .mly-info-scroll .mly-cloud-tool-card {padding-block:10px!important}
}
@media(forced-colors:active) {
  .mx-depth-chart span {forced-color-adjust:none;background:GrayText}
  .mx-depth-chart i {background:Highlight}
}

.mx-inspector .mx-analysis {
  display:grid;grid-template-columns:minmax(0,1fr);gap:6px;
  font-size:.8125rem!important;line-height:1.4!important;font-variant-numeric:tabular-nums
}
.mx-inspector .mx-analysis > [role=status] {
  font-size:.875rem!important;color:var(--mly-theme-text)!important;overflow-wrap:anywhere
}
.mx-analysis .mx-targets {display:block;margin-bottom:4px;color:var(--mx-action)}
.mx-analysis .mx-reading,.mx-analysis .mx-endpoints {
  display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,112px),1fr));gap:6px;margin:0
}
.mx-analysis .mx-reading dt {font-size:.8125rem;font-weight:400;color:var(--mly-theme-muted)}
.mx-analysis .mx-reading dd {font-size:1rem;font-weight:650;margin:0;text-align:match-parent}
.mx-analysis details {border-block-start:1px solid var(--mx-line);margin:0!important}
.mx-analysis summary {box-sizing:border-box;min-height:var(--mx-target);padding-block:calc((var(--mx-target) - 20px)/2);color:var(--mly-theme-text);font-weight:600}
.mx-analysis details[open] summary {color:var(--mx-action)}
.mx-inspector .mx-analysis small,.mx-inspector .mx-measure-note {color:var(--mly-theme-muted);font-size:.8125rem;line-height:1.4}
.mx-inspector .mx-analysis button[data-cloud-clear] {
  background:transparent!important;color:var(--mly-theme-danger)!important;border:1px solid var(--mx-line)!important;margin:0!important
}
.mx-inspector .mx-analysis button[data-cloud-clear]:hover {background:var(--mly-theme-hover)!important}
.mx-analysis .mx-kept button:last-child {min-width:var(--mx-target)!important;color:var(--mly-theme-danger)}
.mx-analysis .mx-kept > div {border-block-end:1px solid var(--mx-line);padding-block:3px}
.mx-inspector .mx-analysis .mx-endpoints button[aria-pressed=true] {box-shadow:inset 0 0 0 2px var(--mx-action)}
@container mx (width >= 800px) and (height >= 620px) {
  .mx-inspector .mx-analysis {gap:10px;font-size:.875rem!important}
  .mx-inspector .mx-analysis .mx-reading dd {font-size:1.125rem}
}

/* Use the actual inspector width, including in a stacked or widened pane. */
.mx-inspector .mly-info-scroll .mly-home-tasks,
.mx-inspector .mly-info-scroll .mly-info-quick {
  display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr));
  gap:4px;min-width:0;padding-inline:0;
}
.mx-inspector .mly-info-scroll .mly-info-quick {
  grid-template-columns:repeat(auto-fit,minmax(min(100%,6.5rem),1fr))
}
/* Four peers stay balanced at intermediate inspector widths. */
.mx-shell .mx-inspector .mly-info-scroll .mly-info-quick:has(> button:nth-child(4):last-child) {
  grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:1fr
}
.mx-shell .mx-inspector .mly-info-scroll .mly-info-quick button,
.mx-shell .mx-inspector .mly-info-scroll :is(.mly-image-coordinates summary,.mly-coordinate-card) {
  box-sizing:border-box;min-height:var(--mx-target)!important;
  font-size:.8125rem!important;line-height:1.4;white-space:normal!important;overflow-wrap:anywhere
}
.mx-inspector .mly-info-scroll .mly-home-tasks .mly-task-link {
  min-width:0;gap:6px;padding:6px 4px;border-block-start:0;
  border-block-end:1px solid var(--mx-line);text-align:start
}
.mx-inspector .mly-home-tasks .mly-task-caption {min-width:0;flex:1}
.mx-inspector .mly-home-tasks .mly-cloud-active-tool {font-size:.8125rem;color:var(--mx-action)}
.mx-shell .mx-inspector .mly-task-content.mly-info-more {border-top:0;margin-top:0}
.mx-inspector .mly-info-more .info-box {overflow-wrap:anywhere;font-size:.875rem;line-height:1.4}
.mx-inspector .mly-image-coordinates summary {padding-block:calc((var(--mx-target) - 18px)/2);cursor:pointer}
.mx-inspector .mly-info-scroll .mly-coordinate-card {background:var(--mly-theme-input);padding:6px 8px}
.mx-inspector .mly-coordinate-card .mly-coordinate-value {font-size:.875rem;direction:ltr}
.mx-inspector .mly-coordinate-card .mly-coordinate-direction {font-size:.8125rem}
.mx-inspector .mly-image-information .mly-image-information-content {
  container:mx-image-data / inline-size;
  margin:0 0 8px;padding:0 4px;border:0;background:transparent
}
/* Image Info details inherit the overview surface, with paired measurements. */
.mly-image-information .mly-image-information-content dl.mx-capture.mx-meta {
  grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:13px 12px
}
.mly-image-information dl.mx-meta .mly-image-information-row {
  grid-column:1/-1;position:relative;min-width:0;display:block;padding:0;border:0
}
.mly-image-information dl.mx-meta .mly-image-information-row dt {
  font-size:.75rem!important;font-weight:500!important;line-height:1.4!important
}
.mly-image-information dl.mx-meta .mly-image-information-row dd {
  margin-block-start:3px!important;font-size:.875rem!important;line-height:1.4!important;user-select:text
}
.mly-image-information dl.mx-meta .mly-image-information-row:first-child {
  padding-inline-end:52px;min-height:42px
}
.mx-meta dt svg {position:absolute;inset-inline-end:0;top:2px;width:44px;color:var(--capture-ink)}
.mly-image-information dl.mx-meta .mly-image-information-row:first-child:not(:only-child) {
  padding-block-end:12px;border-block-end:1px solid color-mix(in srgb,currentColor 14%,transparent)
}
.mly-image-information dl.mx-meta .mly-image-information-row:first-child dd {
  font-size:1.125rem!important;font-weight:650!important;letter-spacing:-.015em
}
.mly-image-information dl.mx-meta .mx-meta-code bdi {
  font:500 .8125rem/1.5 ui-monospace,monospace;letter-spacing:normal;overflow-wrap:anywhere
}
@container mx-image-data (min-width:260px) {
  .mly-image-information dl.mx-meta .mly-image-information-row.mx-meta-pair:not(:first-child) {grid-column:auto}
}
@container mx-image-data (max-width:224px) {
  .mx-meta dt svg {display:none}
  .mly-image-information dl.mx-meta .mly-image-information-row:first-child {padding-inline-end:0}
}


.mx-inspector .mly-coverage-results {
  --mly-coverage-copy-size:.8125rem;
  --mly-coverage-total-size:1rem;
  font-variant-numeric:tabular-nums;
}
.mx-inspector .mx-coverage-total,.mx-inspector .mx-coverage-tier {
  display:flex;align-items:baseline;justify-content:space-between;
  flex-wrap:wrap;gap:2px 12px;text-align:start!important
}
.mx-inspector .mx-coverage-tier {
  padding-block:4px;border-block-end:1px solid var(--mx-line)
}
.mx-inspector .mx-coverage-tier > div {flex:1 1 12rem;min-width:0}
.mx-inspector .mx-coverage-tier > div:last-child,
.mx-inspector .mx-coverage-total > div:last-child {font-size:.8125rem!important;line-height:1.4}
.mx-inspector .mx-route-draft {gap:6px!important}
.mx-shell .mx-inspector .mly-route-pick-buttons {
  grid-template-columns:repeat(auto-fit,minmax(min(100%,6.5rem),1fr))!important
}
.mx-inspector .mx-route-result {
  display:grid;grid-template-columns:minmax(0,1fr);gap:6px;
  padding:0!important;border:0!important;background:transparent!important;line-height:1.4!important
}
.mx-inspector .mx-route-summary,.mx-inspector .mx-route-gain > div,
.mx-inspector .mx-route-breakdown > div > div,.mx-inspector .mx-route-result .mly-route-metric-row {
  font-size:.8125rem!important;overflow-wrap:anywhere
}
.mx-inspector .mx-route-summary > div,
.mx-inspector .mx-route-gain > div:last-child {font-size:1rem!important;font-weight:650}
.mx-inspector .mx-route-gain {padding:6px!important;text-align:start!important}
.mx-inspector .mx-route-breakdown {
  grid-auto-flow:row!important;grid-template-columns:repeat(auto-fit,minmax(min(100%,7rem),1fr));gap:6px!important
}
.mx-inspector .mx-route-breakdown:empty {display:none}
.mx-inspector .mx-route-breakdown > div {padding:5px!important;text-align:start!important}
.mx-inspector .mx-route-result .mly-route-result-actions > button:last-child {
  min-width:var(--mx-target)!important;color:var(--mly-theme-danger)!important
}
@container mx (width >= 800px) and (height >= 620px) {
  .mx-inspector .mx-route-result,.mx-inspector .mx-route-draft {gap:10px!important}
  .mx-inspector .mx-coverage-tier {padding-block:7px}
  .mx-inspector .mly-coverage-results {--mly-coverage-total-size:1.125rem;--mly-coverage-copy-size:.875rem}
}

/* Keep the active analysis easy to resume without adding another toolbar. */
.mx-inspector .mly-info-scroll :is(.mly-home-tasks,.mly-cloud-navigation) .mly-task-link:has(.mly-cloud-active-tool) {
  border-inline-start:3px solid var(--mx-action); padding-inline:8px;
  background:var(--mly-theme-selected); color:var(--mly-theme-text)
}
.mx-inspector .mly-home-tasks [data-task-page="cloud-tools"] {grid-column:1/-1}
.mx-inspector .mly-info-scroll .mly-task-link .mly-cloud-active-tool {
  color:var(--mx-action);font-size:.8125rem;line-height:1.35;white-space:normal;overflow-wrap:anywhere
}
.mx-inspector .mly-info-scroll .mly-task-link:hover {background:var(--mly-theme-hover)}
.mx-inspector .mly-info-scroll .mly-task-chevron {font-size:1.125rem}
.mx-inspector .mly-info-scroll :is(.mly-home-tasks,.mly-cloud-navigation) .mly-task-link {
  border-block-end-color:var(--mly-theme-rail-divider,var(--mx-line))
}
.mx-inspector .mly-info-scroll .mly-lasso-header > select {
  width:100%;min-width:0;max-width:100%;font-size:.875rem
}
@container lasso (min-width:440px) {
  .mx-inspector .mly-info-scroll .mly-lasso-header:has(.mly-lasso-actions):has(> select) {
    grid-template-columns:minmax(0,1fr) 144px minmax(0,1.2fr)!important;align-items:center
  }
  .mx-inspector .mly-lasso-header:has(.mly-lasso-actions) > select {grid-column:3}
}
/* Shared point-cloud navigation and controls */
.mx-inspector .mly-info-scroll nav.mly-cloud-navigation {grid-template-columns:minmax(0,1fr);gap:0}
.mx-inspector .mly-cloud-navigation .mly-task-caption {flex:1;min-width:0;justify-content:space-between;align-items:center}
.mx-inspector .mx-nav-value {margin-inline-start:auto;color:var(--mly-theme-muted);font-size:.86em;font-weight:400;overflow-wrap:anywhere}
.mx-engineering {margin:12px 4px 3px;color:var(--mly-theme-muted);font-size:.84em;font-weight:600;letter-spacing:.025em}
.mx-photo-date,.mx-inspector .mx-tool-active {background:var(--mly-theme-selected);color:var(--mx-action);padding:2px 6px;border-radius:12px;font-size:.84em;font-weight:600}
.mx-photo-date {float:inline-end;margin-inline-start:4px;font-size:11px}
.mx-presets {display:flex;flex-wrap:wrap;gap:3px;margin-block:6px 2px}
.mx-shell .mx-inspector .mly-info-scroll .mly-info-point-cloud .mx-presets button {
  flex:1 1 auto;width:auto!important;min-width:0;max-width:100%;font-size:12px!important;
  padding:3px!important;border-radius:6px;line-height:1.25;overflow-wrap:anywhere;
  border:1px solid var(--mx-line);color:var(--mly-theme-text);background:var(--mly-theme-control)
}
.mx-shell .mx-inspector .mly-info-scroll .mx-presets button:enabled:hover {background:var(--mly-theme-hover)}
.mx-shell .mx-inspector .mly-info-scroll .mly-info-point-cloud :is(.mx-presets button[aria-pressed=true],button.mx-tier[aria-pressed=true],button[data-live-primary]) {
  color:var(--mx-action)!important;background:var(--mly-theme-selected)!important;border:1px solid var(--mx-action)!important;opacity:1!important
}
.mx-inspector .mx-case {display:inline-block;text-transform:none}
.mx-inspector .mx-case::first-letter {text-transform:uppercase}
.mx-inspector .mly-cloud-tool-list button[data-cloud-tool-toggle] .mly-tool-text {text-transform:none;letter-spacing:normal;white-space:normal;line-height:1.4}
.mx-inspector .mly-cloud-tool-list button[data-cloud-tool-toggle] {min-height:48px!important}
.mx-inspector .mly-cloud-tool-list .mly-tool-heading {flex:1;min-width:0}
.mx-inspector .mly-cloud-tool-list .mly-tool-text small,.mx-inspector [data-live-primary] small,.mx-inspector .mx-tier small {display:block;color:var(--mly-theme-muted);font-size:.84em;font-weight:400;line-height:1.4}
.mx-shell .mx-inspector .mly-info-scroll .mly-info-point-cloud button.mx-tier {display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;text-align:start;padding-inline:7px!important}
.mx-shell .mx-inspector .mly-info-scroll .mly-info-point-cloud button[data-live-primary] {display:block;text-align:start;padding:8px!important;white-space:normal}
.mx-inspector .mly-info-point-cloud button[data-live-primary][aria-pressed=true] {box-shadow:inset 3px 0 var(--mx-action)!important}
.mx-shell .mx-inspector .mly-info-scroll .mly-info-point-cloud button.mx-snapshot {background:transparent!important;border:1px solid var(--mx-line)!important}
.mx-adaptive,.mx-inspector .mly-focus-row {position:relative}
.mx-adaptive {display:grid;grid-template-columns:minmax(0,1fr) 24px;align-items:center;gap:4px}
.mx-adaptive-control,.mx-coverage-actions {display:contents}
.mx-adaptive-control > small {grid-column:1/-1;grid-row:2;margin:0!important}
.mx-adaptive > .mx-cloud-help,.mx-adaptive > .mx-cloud-help > button {grid-column:2;grid-row:1}
.mx-inspector .mx-coverage-tiers {display:grid;grid-template-columns:minmax(0,1fr);gap:6px;padding:8px!important}
.mx-inspector .mx-coverage-tiers .mx-help-row {gap:6px}
.mx-inspector .mx-coverage-tiers .mx-tier > span {display:grid;grid-template-columns:1em 1fr;gap:3px;align-items:center}
.mx-inspector .mx-coverage-tiers .mx-tier > span::before {content:''}
.mx-inspector .mx-coverage-tiers .mx-tier[aria-pressed=true] > span::before {content:'✓'}
.mx-inspector :is(.mx-adaptive,.mx-help-row,.mly-cloud-brief-actions) .mx-cloud-help:not(:has(.mx-inline-note)) {display:grid;place-items:center}
.mx-shell .mx-inspector .mly-info-scroll .mly-info-point-cloud :is(.mx-adaptive,.mx-help-row,.mly-cloud-brief-actions) .mx-cloud-help button {
  display:grid;place-items:center;margin:0!important;padding:0!important;min-height:24px!important;height:24px!important;line-height:0!important
}
.mx-inspector .mx-coverage-tiers .mx-inline-note {margin:0!important;padding:8px!important;line-height:1.45}
.mx-inspector .mx-coverage-tiers .mx-help-row > .mx-cloud-help > button {grid-column:2;grid-row:1}
.mx-inspector .mly-info-point-cloud details > summary:not(.mly-cloud-guide) {list-style:none;cursor:pointer}
.mx-inspector .mly-info-point-cloud details > summary:not(.mly-cloud-guide)::-webkit-details-marker {display:none}
.mx-inspector .mly-info-point-cloud details > summary:not(.mly-cloud-guide)::before {content:'▸';display:inline-block;width:1em;color:var(--mx-action)}
.mx-inspector .mly-info-point-cloud details[open] > summary:not(.mly-cloud-guide)::before {content:'▾'}
.mx-inspector .mly-info-point-cloud input.mx-guides {accent-color:var(--mx-action,var(--mly-theme-accent));width:16px;height:16px;cursor:pointer}

.mx-inspector :is(.mx-help-row,.mly-cloud-brief-actions) {
  display:grid!important;grid-template-columns:minmax(0,1fr) 24px;align-items:center;gap:4px;position:relative
}
.mx-inspector .mx-sfm-legend {
  display:grid;grid-template-columns:9px minmax(0,max-content) 24px 1fr;
  align-items:center;gap:5px;position:relative;min-width:0;
}
.mx-inspector .mx-sfm-legend > small {overflow-wrap:anywhere}
.mx-inspector .mx-sfm-legend > .mx-cloud-help {display:contents}
.mx-inspector .mx-sfm-legend .mx-inline-note {min-width:0;overflow-wrap:anywhere;box-sizing:border-box}
.mx-inspector .mx-cloud-help:has(.mx-inline-note) {display:contents}
.mx-inspector .mx-cloud-help [role=tooltip].mx-inline-note {
  position:static;grid-column:1/-1;flex-basis:100%;width:100%;color:var(--mly-theme-muted);
  box-shadow:none;background:var(--mly-theme-control);font-weight:400;white-space:normal
}
.mx-inspector :is(.mx-cloud-caption,.mx-cloud-field):has(.mx-inline-note) {flex-wrap:wrap}
.mx-inspector .mly-cloud-tool-list .mly-tool-text small {margin-inline-start:12px;margin-block-start:2px}
.mx-inspector .mly-cloud-tool-list .mly-cloud-tool-card:has(>button[aria-pressed=true],>button[aria-expanded=true]) {
  border-inline-start:2px solid var(--mx-action)!important;background:transparent!important;padding-inline-start:6px!important
}
.mx-inspector .mly-cloud-tool-list .mly-cloud-tool-card > :not(button:first-child) {margin-inline-start:12px;max-width:calc(100% - 12px)!important}
.mx-inspector .mx-analysis .mx-help-row {color:var(--mly-theme-muted);font-size:.85em;margin-block:4px}
`;
