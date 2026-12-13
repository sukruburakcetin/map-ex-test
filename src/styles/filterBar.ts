import type { CSSProperties } from "react";

export const filterInputStyle: CSSProperties = {
    background: "var(--mly-theme-input,#10241c)",
    border: "1px solid var(--mly-theme-border, #456b58)",
    borderRadius: "5px",
    paddingBlock: 4, paddingInlineStart: 6, paddingInlineEnd: 24,
    color: "var(--mly-theme-text, #edf7f0)",
    fontSize: "12px",
    width: "110px",
    transition: "border-color 120ms ease"
};

export const filterLabelStyle: CSSProperties = {
    fontSize: '10px',
    color: 'var(--mly-theme-text, #e1f2e8)',
    fontWeight: 500
};

export const filterPanelCss = `
.mly-filter-panel { position:relative; container-type:inline-size; display:flex; align-items:center; width:100%; max-width:100%; min-width:0; height:30px; flex:0 0 30px; box-sizing:border-box; padding:1px 3px; background:var(--mly-theme-panel, linear-gradient(135deg,#142d26,#10231e)); color:var(--mly-theme-text, #e1f2e8); pointer-events:auto; z-index:10001; }
.mly-filter-panel.has-overflow { height:36px; flex-basis:36px; }
.mly-filter-scroll-wrap { position:relative; flex:1 1 0; min-width:0; height:28px; }
.mly-filter-panel.has-overflow .mly-filter-scroll-wrap { height:34px; }
.mly-filter-panel .mly-filter-scroll { width:100%; min-width:0; height:28px; overflow-x:auto; overflow-y:hidden; scrollbar-width:none !important; -ms-overflow-style:none; overscroll-behavior-x:contain; touch-action:pan-x pan-y; }
.mly-filter-panel.has-overflow .mly-filter-scroll { scroll-padding-inline:12px; }
.mly-filter-panel .mly-filter-scroll::-webkit-scrollbar { display:none !important; width:0 !important; height:0 !important; }
.mly-filter-panel .mly-filter-scroll::-webkit-scrollbar-button { display:none !important; width:0 !important; height:0 !important; }
.mly-filter-progress { position:absolute; left:0; right:0; bottom:0; height:6px; cursor:pointer; touch-action:none; border-radius:2px; outline-offset:0; }
.mly-filter-progress::before { content:""; position:absolute; left:0; right:0; top:2px; height:2px; background:rgba(106,167,133,.18); border-radius:1px; }
.mly-filter-progress > span { display:block; position:absolute; top:2px; height:2px; border-radius:1px; background:#548b70; cursor:grab; }
.mly-filter-progress:active > span { cursor:grabbing; }
.mly-filter-progress:focus-visible { outline:1px solid var(--mly-theme-accent, #76dba5); }

.mly-filter-scroll:focus-visible, .mly-filter-panel button:focus-visible, .mly-filter-panel input:focus-visible, .mly-filter-panel select:focus-visible { outline:2px solid var(--mly-theme-accent, #76dba5) !important; outline-offset:-2px; }
.mly-filter-row { display:flex; align-items:center; justify-content:center; gap:5px; width:max-content; min-width:100%; height:28px; box-sizing:border-box; }
.mly-filter-group { display:flex; align-items:center; gap:6px; flex:0 0 auto; height:28px; padding:0 4px; box-sizing:border-box; border:1px solid var(--mly-theme-border, #416756); border-radius:6px; background:var(--mly-theme-control, #1b392d); }
.mly-filter-panel[lang="ar"] .mly-filter-group { direction:rtl; text-align:start; }
.mly-filter-group label { margin:0 !important; min-height:0; line-height:1; }
.mly-filter-group input[type="text"]::placeholder { color:var(--mly-theme-muted, #b5ccbf); opacity:1; }
.mly-filter-date-toggle:focus-within:has(input:focus-visible) { outline:2px solid var(--mly-theme-accent, #76dba5); outline-offset:1px; }
.mly-filter-group input[type="text"] { height:24px !important; min-height:24px !important; padding-top:0 !important; padding-bottom:0 !important; box-sizing:border-box; border-radius:5px !important; border-color:var(--mly-theme-border, #456b58) !important; background:var(--mly-theme-input, #122c22) !important; }
.mly-filter-group select { display:block; height:24px !important; min-height:24px !important; max-height:24px !important; box-sizing:border-box; margin:0; border:1px solid var(--mly-theme-border, #507d64) !important; border-radius:5px; padding:0 4px !important; font-size:10px !important; line-height:normal; background:var(--mly-theme-control, #173d2b) !important; color:var(--mly-theme-text, #edf7f0); color-scheme:var(--mly-theme-color-scheme, dark); }
.mly-filter-group .mly-filter-travel select { width:88px; min-width:0; }
.mly-filter-size { height:24px; white-space:nowrap; }
.mly-filter-size select { width:64px; min-width:64px; flex:0 0 64px; }
.mly-filter-group--features { max-width:min(220px, calc(100vw - 24px)); max-width:min(220px, calc(100vw - 24px), 100cqw); gap:5px; padding:0; border:0; background:transparent; }
.mly-filter-group--features > div:first-child { flex:1 1 auto !important; width:auto !important; min-width:0; }
.mly-filter-group--features button:is(.mly-category-trigger,.mly-detection-display-trigger) {
    display:flex; align-items:center; height:26px; min-height:26px; padding:0 7px;
    border:1px solid var(--mly-theme-border, #507d64); border-radius:6px;
    background:var(--mly-theme-control, #173d2b); color:var(--mly-theme-text, #edf7f0);
    font:inherit; font-size:10px; cursor:pointer;
}
.mly-filter-group--features button:is(.mly-category-trigger,.mly-detection-display-trigger):is(:hover,[aria-expanded="true"]) {
    background:var(--mly-theme-hover, #2d6247) !important;
}
.mly-filter-group--features .mly-category-trigger { width:100%; gap:5px; }
.mly-filter-group--features button.mly-category-trigger .mly-category-summary { flex:1 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap !important; text-align:start; }
.mly-filter-group--features .mly-category-trigger[data-filtered="true"] { border-color:var(--mly-theme-accent, #74c397); background:var(--mly-theme-selected, #31543d); }
.mly-filter-group--features .mly-detection-display-trigger { width:26px; justify-content:center; padding:0 !important; }
.mly-filter-group--features button svg { flex:none; }
.mly-filter-group--features [role="combobox"] { height:24px; min-height:24px; max-height:24px; padding:0 6px; border-color:var(--mly-theme-border, #507d64); border-radius:5px; background:var(--mly-theme-control, #173d2b); }
.mly-filter-group button { box-sizing:border-box; }
.mly-filter-group :is(input.glass-input-placeholder:not(:placeholder-shown):not([aria-invalid=true]),select[data-filtered=true],button[data-filtered=true]) {
    border-color: var(--mly-theme-accent,#53dc9b) !important;
    background: var(--mly-theme-selected,#1b4936) !important;
}
.mly-filter-group .glass-input-placeholder + button {
    width:24px; height:24px; padding:0!important; font-size:12px!important; align-items:center;
    justify-content:center; border-radius:5px;
}
.mly-filter-group .glass-input-placeholder + button:hover { color:var(--mly-theme-text,#effaf4)!important; }
.mly-filter-group .mly-filter-pano button[aria-pressed=true] { font-weight:700; }
.mly-date-popup button:focus-visible { outline:2px solid currentColor; outline-offset:-2px; }
.mly-date-popup button:not([aria-pressed=true]):hover { background:var(--mly-theme-hover,#24533d)!important; }
.mly-date-popup { font-variant-numeric:tabular-nums; overscroll-behavior:contain; scroll-padding-block:6px; }
.mly-date-popup :is(.day-cell,.today-btn) { font-size:12px!important; }
@media (any-pointer: coarse) {
    .mly-date-popup button { min-height:32px!important; touch-action:manipulation; }
    .mly-date-popup button:not(.day-cell):not(.today-btn) { min-width:32px; }
    .mly-date-popup :is(.day-cell,.today-btn) { font-size:14px!important; }
}
.mly-filter-dates { display:flex; align-items:center; gap:3px; }
.mly-filter-dates button { height:24px; min-height:24px; max-height:24px; padding:0 5px; border-color:var(--mly-theme-border, #456b58); background:var(--mly-theme-control, #173d2b); }
.mly-filter-pano button { height:24px; min-height:24px; padding:0 5px; }
.mly-filter-panel > .mly-filter-nav { position:absolute; z-index:1; top:1px; display:grid; place-items:center; width:13px; height:28px; min-width:0; min-height:0; padding:0; border:0; background:linear-gradient(var(--mly-filter-edge-fade), var(--mly-theme-panel, #142d26) 60%, transparent); color:var(--mly-theme-text, #d6f5e3); cursor:pointer; }
.mly-filter-panel > .mly-filter-nav[data-edge="left"] { left:2px; --mly-filter-edge-fade:to right; }
.mly-filter-panel > .mly-filter-nav[data-edge="right"] { right:2px; --mly-filter-edge-fade:to left; }
.mly-filter-panel > .mly-filter-nav:disabled { display:none; }
`;
