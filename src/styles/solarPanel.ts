/** Self-contained controls for the widget-owned ShadowCast form. */
export const solarPanelCss = `
.mly-shadow-settings {
  display:flex; flex-direction:column; box-sizing:border-box; width:min(224px, 54vw); max-height:min(340px, 52vh);
  margin-block-start:34px; overflow:hidden;
  color:var(--calcite-color-text-1,#242424); background:var(--calcite-color-foreground-1,#fff);
  border:1px solid var(--calcite-color-border-2,#ccc); border-radius:7px; box-shadow:0 3px 10px #0003;
  font:12px/1.25 system-ui,sans-serif;
}
.mly-shadow-settings[hidden] { display:none; }
.mly-shadow-settings.is-compact {
  position:absolute; z-index:5; inset-block-start:48px; inset-inline:44px;
  width:min(224px, calc(100% - 88px)); max-height:calc(100% - 58px);
  margin:0 auto;
}
.mly-shadow-header {
  display:flex; align-items:center; justify-content:space-between; gap:6px;
  flex-shrink:0; padding:4px 8px; border-bottom:1px solid var(--calcite-color-border-2,#ccc);
}
.mly-shadow-settings .mly-shadow-close { width:26px; height:26px; padding:0; border-color:transparent; font-size:17px; line-height:1; }
.mly-shadow-body { display:grid; gap:6px; padding:7px 8px; min-height:0; overflow:auto; overscroll-behavior:contain; container-type:inline-size; }
.mly-shadow-advanced > summary { padding-block:4px; cursor:pointer; font-weight:600; }
.mly-shadow-advanced[open] > :not(summary) { margin-block-start:5px; }
.mly-shadow-settings label, .mly-shadow-options { display:grid; gap:3px; min-width:0; }
.mly-shadow-options { gap:7px; }
.mly-shadow-time { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:5px; }
@container (max-width: 150px) { .mly-shadow-time { grid-template-columns:minmax(0,1fr); } }
.mly-shadow-settings :is(input,select) {
  box-sizing:border-box; width:100%; min-width:0; min-height:26px; padding:3px 4px;
  border:1px solid var(--calcite-color-border-input,#aaa); border-radius:4px;
  background:inherit; color:inherit; font:inherit;
}
.mly-shadow-settings [hidden] { display:none !important; }
.mly-shadow-settings button { padding:4px; font:inherit; color:inherit; background:transparent; border:1px solid #aaa; border-radius:4px; cursor:pointer; }
.mly-shadow-settings button[aria-pressed="true"] { background:#fff1c2; color:#302300; border-color:#b58222; }
.mly-sun-exposure-result { display:grid; gap:3px; }
.mly-shadow-settings input[type="checkbox"] { width:16px; min-height:16px; margin:0; }
.mly-shadow-settings input[type="color"] { width:42px; }
`;
