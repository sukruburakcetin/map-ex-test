import type { CSSProperties } from 'react';
export const coverageNoticeStyles = {
    container: { position: "relative", flex: "0 0 28px", width: "100%", height: 28, minHeight: 28, maxHeight: 28, boxSizing: "border-box", overflow: "visible", display: "flex", alignItems: "center", gap: 6, padding: "0 6px", background: "var(--mly-theme-panel, #142126)", color: "var(--mly-theme-text, #fff)", fontFamily: '"Inter", "Segoe UI", sans-serif', fontSize: 11, lineHeight: 1.4, zIndex: 60 } as CSSProperties,
    statusIcon: { width: 18, height: 18, flexShrink: 0, objectFit: "cover", borderRadius: 4 } as CSSProperties,
    secondary: { flexShrink: 1, minWidth: 0, fontSize: 10, color: "var(--mly-theme-muted, #9cb6ad)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } as CSSProperties,
    logo: { width: 22, height: 22, flexShrink: 0, objectFit: "cover", borderRadius: 6 } as CSSProperties,
    status: { minWidth: 0, flex: "1 1 0", display: "flex", alignItems: "center", gap: 6, overflow: "hidden" } as CSSProperties,
    title: { minWidth: 0, fontSize: 12, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } as CSSProperties,
    helpButton: { display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, width: 26, height: 24, minWidth: 24, padding: 0, border: 0, borderRadius: 6, background: "transparent", color: "var(--mly-theme-muted, #b0c3cb)", fontSize: 11, whiteSpace: "nowrap", cursor: "pointer", touchAction: "manipulation" } as CSSProperties,
    helpPanel: { position: "absolute", top: 8, left: "50%", transform: "translateX(-50%)", width: "min(420px, calc(100% - 16px))", maxHeight: "calc(100% - 52px)", overflowY: "auto", overflowWrap: "anywhere", overscrollBehavior: "contain", padding: "6px 12px 10px", boxSizing: "border-box", border: "1px solid var(--mly-theme-border, rgba(145,217,181,0.3))", borderRadius: 8, background: "var(--mly-theme-panel, #142126)", color: "var(--mly-theme-text, #fff)", boxShadow: "0 6px 24px rgba(0,0,0,0.4)", zIndex: 1000 } as CSSProperties,
    brand: { fontSize: 9, fontWeight: 600, letterSpacing: "0.25px", color: "var(--mly-theme-accent, #91d9b5)" } as CSSProperties,
    close: { flexShrink: 0, width: 36, height: 36, padding: 0, border: 0, borderRadius: 6, background: "transparent", color: "var(--mly-theme-muted, #c6d5dc)", fontSize: 20, cursor: "pointer", touchAction: "manipulation" } as CSSProperties,
    optOut: { display: "flex", alignItems: "center", gap: 8, minHeight: 36, fontSize: 11, color: "var(--mly-theme-muted, #bdcdd3)", cursor: "pointer", touchAction: "manipulation", marginTop: 6 } as CSSProperties,
    action: { flexShrink: 0, height: 24, padding: "0 5px", border: 0, borderRadius: 6, background: "transparent", color: "var(--mly-theme-accent, #b5edcf)", fontSize: 10, whiteSpace: "nowrap", cursor: "pointer", touchAction: "manipulation" } as CSSProperties,
};

export const busyIcon: CSSProperties = { flexShrink: 0, display: 'block' };
export const helpIcon: CSSProperties = { display: 'block', flexShrink: 0, pointerEvents: 'none' };
export const helpHeader: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 };
export const helpBrand: CSSProperties = { display: 'flex', alignItems: 'center', gap: 6 };
export const helpVersion: CSSProperties = { color: "var(--mly-theme-muted, #9cb6ad)", fontSize: 10, lineHeight: 1.3 };
export const lineLegendRow: CSSProperties = { display: 'flex', alignItems: 'center', gap: 7 };
export const pointLegendRow: CSSProperties = { ...lineLegendRow, marginTop: 3 };
export const lineSwatch: CSSProperties = { width: 18, borderTop: '2px solid #739dff', flexShrink: 0 };
export const pointSwatch: CSSProperties = {
  width: 6,
  height: 6,
  margin: '0 6px',
  borderRadius: '50%',
  background: 'blue',
  border: '1px solid #e3da30',
  flexShrink: 0,
};
export const turboPointSwatch: CSSProperties = { ...pointSwatch, border: '1px solid white' };
export const legendDescription: CSSProperties = { margin: '5px 0 0' };
export const settingsList: CSSProperties = { margin: '4px 0', paddingLeft: 18 };
export const optOutCheckbox: CSSProperties = { margin: 0, width: 16, height: 16, accentColor: 'var(--mly-theme-accent, #91d9b5)' };

/** Render with the guide so the status bar is compact while map modules load. */
export const coverageBarCss = `
.mly-guide-licenses > summary { cursor: pointer; }
.mly-guide-licenses a { color: inherit; text-decoration: underline; }
    .mly-image-selection-alert {
        position:absolute; inset-block-start:clamp(40px, 16%, 95px); left:50%; transform:translateX(-50%);
        inline-size:min(276px, calc(100% - 92px)); max-block-size:64%; overflow:auto;
        box-sizing:border-box; padding:7px 9px 4px;
        border:1px solid var(--mly-theme-border, #52736b); border-radius:8px;
        background:var(--mly-theme-panel, #142126); color:var(--mly-theme-text, #fff);
        box-shadow:0 4px 14px #0004; font:11px/1.4 "Inter", "Segoe UI", sans-serif;
        overflow-wrap:anywhere; z-index:1100;
    }
    .mly-image-selection-actions { display:flex; flex-wrap:wrap; gap:0 4px; margin-block-start:3px; }
    .mly-image-selection-actions button {
        min-block-size:28px; max-inline-size:100%; padding:2px 5px; border:0; border-radius:5px;
        background:transparent; color:var(--mly-theme-accent, #b5edcf);
        font:inherit; cursor:pointer; touch-action:manipulation;
    }
    .mly-image-selection-actions button:hover { background:var(--mly-theme-hover, #203531); }
    .mly-image-selection-actions button.mly-retry-image {
        background:var(--mly-theme-primary,#007747); color:white; font-weight:600;
    }
    .mly-image-selection-actions button.mly-retry-image:hover { text-decoration:underline; }
    .mly-image-selection-actions button:focus-visible { outline:2px solid currentColor; outline-offset:-2px; }
    @container (max-width:300px) {
        .mly-image-selection-alert {
            left:auto; right:auto; inset-inline:46px 8px; transform:none; inline-size:auto;
        }
    }
    @media (any-pointer:coarse) {
        .mly-image-selection-actions button { min-block-size:44px; min-inline-size:44px; }
    }
    .mly-coverage-help { font:11px/1.45 "Inter", "Segoe UI", sans-serif; }
    .mly-coverage-help {
        scrollbar-width:thin;
        scrollbar-color:var(--mly-theme-border, #648b73) transparent;
    }
    @media (forced-colors: none) {
        @supports selector(::-webkit-scrollbar) {
            .mly-coverage-help { scrollbar-width:auto; scrollbar-color:auto; }
            .mly-coverage-help::-webkit-scrollbar { width:4px; }
            .mly-coverage-help::-webkit-scrollbar-track { background:transparent; }
            .mly-coverage-help::-webkit-scrollbar-thumb { background:var(--mly-theme-border, #648b73); border-radius:4px; }
            .mly-coverage-help::-webkit-scrollbar-thumb:hover { background:var(--mly-theme-muted, #9cb6ad); }
            .mly-coverage-help::-webkit-scrollbar-button { display:none; }
        }
    }
    @media (forced-colors: active) {
        .mly-coverage-help { scrollbar-color:auto; }
    }
    .mly-coverage-help h2, .mly-coverage-help h3, .mly-coverage-help p { margin:0; }
    .mly-coverage-help-title { font-size:14px; line-height:1.3; font-weight:650; }
    .mly-coverage-help h3 { font-size:11px; line-height:1.35; font-weight:650; }
    .mly-coverage-next {
        padding:8px 9px; border:1px solid var(--mly-theme-border, #52736b);
        border-radius:6px; background:var(--mly-theme-control, #203531);
    }
    .mly-coverage-next p { font-size:12px; line-height:1.4; }
    .mly-coverage-next .mly-guide-next-action {
        display:block; box-sizing:border-box; max-inline-size:100%; margin-block-start:6px;
        min-block-size:32px; padding:4px 10px; border:1px solid transparent; border-radius:5px;
        color:white; background:var(--mly-theme-primary,#007747); cursor:pointer;
        font:inherit; font-size:12px; font-weight:600; white-space:normal; overflow-wrap:anywhere;
    }
    .mly-coverage-help .mly-guide-next-action:focus-visible { outline:2px solid white; outline-offset:-4px; }
    @media (hover:hover) {
        .mly-coverage-next .mly-guide-next-action:hover { background:color-mix(in srgb,var(--mly-theme-primary,#007747) 88%,black); }
    }
    @media (any-pointer:coarse) { .mly-coverage-next .mly-guide-next-action { min-block-size:44px; } }
    @media (forced-colors:active) { .mly-coverage-help .mly-guide-next-action:focus-visible { outline-color:Highlight; } }
    .mly-coverage-next > h3 { color:var(--mly-theme-accent, #91d9b5); margin-block-end:3px; }
    .mly-coverage-bar-explained { margin-block:10px 6px; }
    .mly-coverage-bar-explained dl { margin:4px 0 0; }
    .mly-coverage-bar-explained dl > div {
        display:grid; grid-template-columns:minmax(0, 30%) minmax(0, 1fr);
        gap:6px; padding-block:4px; border-block-start:1px solid var(--mly-theme-border, #52736b);
    }
    .mly-coverage-bar-explained dt { font-weight:600; }
    .mly-coverage-bar-explained dd { margin:0; color:var(--mly-theme-muted, #9cb6ad); }
    .mly-coverage-help-active-filters {
        list-style:none; margin:0; padding:4px 7px; border-radius:4px;
        background:var(--mly-theme-input, #14251e); color:var(--mly-theme-muted, #9cb6ad);
    }
    .mly-coverage-help-active-filters li + li { margin-block-start:2px; }
    .mly-coverage-help .mly-coverage-help-warning {
        margin-block:6px; padding-inline-start:7px;
        border-inline-start:2px solid var(--mly-theme-border, #52736b);
        color:var(--mly-theme-muted, #9cb6ad);
    }
    .mly-coverage-help-section { border-block-start:1px solid var(--mly-theme-border, #52736b); }
    .mly-coverage-help-section > summary { cursor:pointer; padding-block:5px; font-weight:600; }
    .mly-coverage-help-section > summary:focus-visible { outline:2px solid var(--mly-theme-accent, #91d9b5); outline-offset:-2px; }
    .mly-coverage-help-section > p, .mly-coverage-help-section > h3 { margin-block:4px; color:var(--mly-theme-muted, #9cb6ad); }
    @media (prefers-reduced-motion:reduce) {
        .mly-coverage-notice .mly-coverage-busy { display:none !important; }
    }
    .mly-coverage-touch-hint { display:none; }
    @media (pointer:coarse) { .mly-coverage-mouse-hint { display:none; } .mly-coverage-touch-hint { display:inline; } }
    @container (max-width:900px) { .mly-coverage-context-hint { display:none; } }
    .mly-coverage-filters { flex:0 0 auto; min-inline-size:0; max-inline-size:28%; }
    .mly-coverage-filter-count {
        padding:3px 5px; border-radius:4px; color:var(--mly-theme-accent, #b5edcf);
        cursor:pointer; list-style:none; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
    }
    .mly-coverage-filter-count::-webkit-details-marker { display:none; }
    .mly-coverage-filter-count:focus-visible { outline:2px solid currentColor; outline-offset:-2px; }
    .mly-coverage-filters[open] > summary, .mly-coverage-filter-count:hover { background:var(--mly-theme-chrome, #203531); }
    .mly-coverage-filters-panel {
        position:absolute; inset-inline-end:30px; bottom:calc(100% + 4px);
        inline-size:max-content; max-inline-size:min(270px, calc(100% - 36px));
        max-block-size:min(32cqb, 240px); overflow:auto;
        box-sizing:border-box; padding:4px 7px; background:var(--mly-theme-panel, #142126);
        border:1px solid var(--mly-theme-border, #52736b); border-radius:7px;
        box-shadow:0 4px 14px #0004; overflow-wrap:anywhere; user-select:text;
    }
    .mly-coverage-active-settings { list-style:none; margin:0; padding:0; }
    .mly-coverage-filters-panel > strong + .mly-coverage-active-settings { margin-block-start:3px; }
    .mly-coverage-active-settings li + li { margin-block-start:2px; }
    .mly-coverage-notice button:focus-visible, .mly-coverage-help button:focus-visible { outline:2px solid var(--mly-theme-accent, #91d9b5); outline-offset:-2px; }
    @container (max-width:600px) {
        .mly-coverage-logo { width:14px !important; height:14px !important; margin-inline-end:2px; }
        .mly-coverage-notice { height:24px !important; min-height:24px !important; max-height:24px !important; flex-basis:24px !important; gap:4px !important; padding:0 4px !important; }
        .mly-coverage-notice [role="status"] > span:last-child { font-size:12px !important; }
        .mly-coverage-notice button { min-width:24px; font-size:12px !important; }
        .mly-coverage-notice button[aria-label="Dismiss coverage message"] { width:30px !important; font-size:18px !important; }
    }

    @container (max-width:400px) {
        .mly-coverage-notice:has(.mly-coverage-bar-action) > .mly-coverage-logo { display:none; }
    }
    @container (max-width:280px) {
        .mly-coverage-logo { display:none; }
    }

    /* Reserve only the host grip's 15px footprint when Explorer is in a resizable panel. */
    .jimu-floating-panel:has(.resizer-0.bottom-right) .mly-coverage-notice {
        padding-right:15px !important;
        pointer-events:none;
    }
    .jimu-floating-panel:has(.resizer-0.bottom-right) .mly-coverage-notice :is(button, .mly-coverage-filters) { pointer-events:auto; }
    .jimu-floating-panel:has(.mly-coverage-notice) .resizer-0.bottom-right {
        z-index:61;
        cursor:nwse-resize;
    }

    .mly-coverage-bar-action {
        box-sizing: border-box;
        flex: 0 1 auto;
        min-inline-size: 24px;
        max-inline-size: 60%;
        line-height: 1.35;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .mly-viewer-workspace:has(> .mly-intro) ~ .mly-coverage-notice::before {
        content:"";
        position:absolute;
        inset-inline:0;
        inset-block-start:-1px;
        block-size:1px;
        background:inherit;
        pointer-events:none;
    }

    .mly-coverage-action-short { display: none; }
    @container (max-width:280px) {
        .mly-coverage-action-has-short .mly-coverage-action-full { display: none; }
        .mly-coverage-action-short { display: inline; }
    }

    .mly-coverage-notice { border-block-start:1px solid var(--mly-theme-rail-divider,var(--mly-theme-border)) }
    .mly-coverage-notice .mly-coverage-help-button[aria-expanded=true],
    .mly-coverage-notice .mly-coverage-help-button:hover { color:var(--mly-theme-accent)!important }
    .mly-coverage-notice[data-opening] .mly-coverage-help-button {
      width:auto!important; min-width:0!important; max-width:100%; flex:0 1 auto!important;
      margin-inline-start:auto; gap:5px; padding-inline:4px!important; font-size:12px!important
    }
    .mly-coverage-notice[data-opening] .mly-coverage-help-icon {flex:none}
    .mly-coverage-notice[data-opening] .mx-guide-label {overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .mly-coverage-notice[data-opening] .mly-coverage-filters {max-inline-size:48%}
    .mly-coverage-notice[data-opening] .mly-coverage-filters-panel {inset-inline:4px auto}
    .mly-coverage-notice .mly-coverage-bar-action {max-inline-size:42%;overflow:hidden;text-overflow:ellipsis;font-size:12px!important}
    @media(any-pointer:coarse) {
      .mly-coverage-notice {min-height:44px!important;max-height:44px!important;flex-basis:44px!important}
      .mly-coverage-notice :is(button,summary) {min-block-size:44px;min-inline-size:44px;box-sizing:border-box}
      .mly-coverage-notice summary {line-height:38px}
    }
    @media(any-pointer:coarse) {
      @container (width <= 600px) or (height <= 360px) {
        .mly-coverage-notice {height:32px!important;min-height:32px!important;max-height:32px!important;flex-basis:32px!important}
        .mly-coverage-notice :is(button,summary) {min-block-size:31px}
        .mly-coverage-notice summary {line-height:25px}
      }
    }
`;
