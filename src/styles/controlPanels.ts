/** Control-panel static styles. Keep CSS text and style-tag injection order unchanged. */
export const controlBarInteractionCss = `.glass-control-panel button[class], .glass-control-panel button[class]:hover, .glass-control-panel.glass-control-panel .unified-control-buttons-filters, .glass-control-panel.glass-control-panel .unified-control-buttons-filters.is-hoverable:hover, .glass-image-utility-panel .utility-button, .glass-image-utility-panel .utility-button:hover { transform: none !important; transition: background-color 140ms ease, box-shadow 140ms ease, border-color 140ms ease !important; } .glass-control-panel button svg, .glass-image-utility-panel .utility-button svg { transform: none !important; transition: none !important; }`;

/** Scoped rail rules override legacy sidebar sizing without affecting viewer utilities. */
export const controlBarCompactCss = `
.glass-control-panel.mly-control-rail {
  --mly-rail-target: 34px;
  --mly-rail-height: 34px;
  position: absolute; top: 4px; z-index: 10003;
  display: flex; flex-direction: column; align-items: center;
  width: calc(var(--mly-rail-target) + 6px); box-sizing: border-box;
  max-height: calc(100% - 8px) !important; overflow-y: auto; overflow-x: hidden;
  gap: 2px !important; padding: 2px; scrollbar-width: thin;
  scrollbar-color: var(--mly-theme-border, #6c9c83) transparent; overscroll-behavior: contain;
  border: 1px solid var(--mly-theme-rail-border, var(--mly-theme-border, rgba(170,205,188,.24))); border-radius: 10px;
  background: var(--mly-theme-rail-surface, var(--mly-theme-chrome, rgba(18,31,27,.68)));
  backdrop-filter: var(--mly-theme-control-filter, blur(8px)); -webkit-backdrop-filter: var(--mly-theme-control-filter, blur(8px)); color: var(--mly-theme-text, #e7f3ec);
  box-shadow: 0 3px 12px rgba(0,0,0,.24);
}
.glass-control-panel.mly-control-rail::-webkit-scrollbar { display: block; width: 3px; }
.glass-control-panel.mly-control-rail::-webkit-scrollbar-thumb { background: var(--mly-theme-border, #6c9c83); border-radius: 3px; }
.mly-control-rail > *, .mly-control-rail .mly-rail-button { flex-shrink: 0; }
.mly-control-rail .mly-rail-group { gap: 1px; padding: 0; }
.mly-control-rail .mly-rail-divider { height: 1px; width: 18px; margin: 2px 0; background: var(--mly-theme-rail-divider, var(--mly-theme-border, rgba(170,205,188,.25))); }
.mly-control-rail .mly-rail-button {
  position: relative; width: var(--mly-rail-target); height: var(--mly-rail-height);
  min-width: var(--mly-rail-target); min-height: var(--mly-rail-height);
  box-sizing: border-box; display: flex; align-items: center; justify-content: center;
  padding: 0; margin: 0; border: 1px solid transparent; border-radius: 8px;
  background: transparent; color: var(--mly-theme-text, #d8e9df); cursor: pointer; touch-action: manipulation;
}
.mly-control-rail .mly-rail-button[aria-pressed="true"],
.mly-control-rail .mly-rail-button[aria-expanded="true"] {
  background: var(--mly-theme-selected, rgba(77,142,103,.23)); border-color: var(--mly-theme-border, rgba(150,210,174,.32)); color: var(--mly-theme-text, #fff);
}
.mly-control-rail .mly-rail-button:disabled { opacity: .4; cursor: default; }
.mly-control-rail .mly-rail-button:focus-visible { outline: 2px solid var(--mly-theme-accent, #c1ffda); outline-offset: -3px; }
.mly-control-rail .mly-rail-button svg { width: 18px !important; height: 18px !important; pointer-events: none; }
.mly-control-rail .mly-rail-filter svg { width: 14px !important; height: 14px !important; }
.mly-control-rail .mly-rail-check { position: absolute; right: 1px; bottom: 0; font-size: 9px; line-height: 14px; font-weight: 700; pointer-events: none; }
@media (hover: hover) and (pointer: fine) {
  .mly-control-rail .mly-rail-button:enabled:hover { background: var(--mly-theme-hover, rgba(129,180,149,.18)); }
}
/* Compact phone, touch and narrow embedded viewers without changing desktop sizing. */
@media (any-pointer: coarse), (max-width: 480px) {
  .glass-control-panel.mly-control-rail {
    --mly-rail-target: 28px; --mly-rail-height: 28px;
    gap: 1px !important; border-radius: 8px;
  }
  .mly-control-rail .mly-rail-button { border-radius: 6px; }
  .mly-control-rail .mly-rail-filter { height: 24px; min-height: 24px; }
  .mly-control-rail .mly-rail-button svg { width: 16px !important; height: 16px !important; }
  .mly-control-rail .mly-rail-filter svg { width: 12px !important; height: 12px !important; }
  .mly-control-rail .mly-rail-divider { margin: 1px 0; }
}
@container (max-width: 480px) {
  .glass-control-panel.mly-control-rail {
    --mly-rail-target: 28px; --mly-rail-height: 28px;
    gap: 1px !important; border-radius: 8px;
  }
  .mly-control-rail .mly-rail-button { border-radius: 6px; }
  .mly-control-rail .mly-rail-filter { height: 24px; min-height: 24px; }
  .mly-control-rail .mly-rail-button svg { width: 16px !important; height: 16px !important; }
  .mly-control-rail .mly-rail-filter svg { width: 12px !important; height: 12px !important; }
  .mly-control-rail .mly-rail-divider { margin: 1px 0; }
}
@container mly-viewer-pane (max-width: 280px) or (max-height: 200px) {
  .glass-control-panel.mly-control-rail {
    --mly-rail-target: 24px;
    --mly-rail-height: 24px;
    width: calc(var(--mly-rail-target) + 4px);
    padding: 1px;
  }
  .mly-control-rail .mly-rail-button svg { width: 14px !important; height: 14px !important; }
  .mly-control-rail .mly-rail-filter svg { width: 12px !important; height: 12px !important; }
  .mly-control-rail .mly-rail-button img { max-width: 16px; max-height: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .mly-control-rail button[class] { transition: none !important; }
}
`;

export const imageUtilityInteractionCss = `.glass-control-panel button[class], .glass-control-panel button[class]:hover, .glass-image-utility-panel .utility-button, .glass-image-utility-panel .utility-button:hover { transform: none !important; transition: background-color 140ms ease, box-shadow 140ms ease, border-color 140ms ease !important; } .glass-control-panel button svg, .glass-image-utility-panel .utility-button svg { transform: none !important; transition: none !important; }`;

export const pointCloudModeCss = `.mapillary-point-cloud-mode > summary { display: flex !important; visibility: visible !important; opacity: 1 !important; } .mapillary-point-cloud-mode > summary::-webkit-details-marker { display: none; }`;

export const imageUtilityPanelStyle = {
            position: "absolute",
            bottom: "22px",
            right: "55px",
            zIndex: 10000,
            gap: "3px",
            padding: "1px 3px 1px 2px",
            background: "rgba(20, 20, 20, 0.4)",
            backdropFilter: "var(--mly-theme-control-filter, blur(1px))",
            WebkitBackdropFilter: "var(--mly-theme-control-filter, blur(1px))",
            borderRadius: "12px",
            boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.30)",
        } as const;

/** Scoped dock rules take precedence over legacy utility grids and fullscreen offsets. */
export const utilityDockCss = `
.mx-image-tools {
  position:absolute;inset:0;pointer-events:none;z-index:10000;
  display:flex;align-items:end;color:var(--mly-theme-text);font-size:13px;
}
.mx-image-tools button {
  display:flex;align-items:center;justify-content:center;gap:5px;min-height:44px;
  border:0;border-radius:4px;background:transparent;font:inherit;color:inherit;
  cursor:pointer;overflow-wrap:anywhere;line-height:1.25;padding:4px 7px
}
@media (hover:hover) and (pointer:fine) {
  .mx-image-tools button:enabled:hover {background:var(--mly-theme-hover,var(--mly-theme-control))}
}
.mx-tool-grid button:enabled[aria-pressed=true] {box-shadow:inset 0 -2px var(--mx-action)}
.mx-image-tools button:enabled:is(:active,[aria-pressed=true]) {
  background:var(--mly-theme-selected);color:var(--mx-action)
}
.mx-image-tools button:disabled {opacity:.55;cursor:default}
.mx-image-tools button:focus-visible {outline:2px solid var(--mx-action);outline-offset:-3px}
.mx-tools-launch {
  position:absolute;left:6px;bottom:24px;display:flex;pointer-events:auto;
  max-width:calc(100% - 66px);background:var(--mly-theme-panel);border:1px solid var(--mx-line);border-radius:6px
}
.mx-tools-launch button {min-width:44px}
.mx-image-tools .mx-tools-launch {
  background:transparent;border:0;isolation:isolate
}
.mx-tools-launch::before {
  content:"";position:absolute;inset:4px;z-index:-1;background:var(--mly-theme-panel);
  border:1px solid var(--mx-line);border-radius:6px
}
.mx-tools-launch button[data-active] {color:var(--mx-action)}
.mx-image-tools[data-open] .mx-tools-launch {display:none}
.mx-shell:has(.mx-image-tools[data-open]) .mx-inspector:not(.is-open) {visibility:hidden}
.mx-tool-sheet {
  min-inline-size:0;scroll-padding-block-start:46px;
  pointer-events:auto;box-sizing:border-box;width:100%;max-height:100%;overflow:auto;
  scrollbar-color:var(--mx-line) transparent;scrollbar-width:thin;overscroll-behavior:contain;
  background:var(--mly-theme-panel);border-top:1px solid var(--mx-line)
}
.mx-sheet-header {
  display:flex;align-items:center;gap:6px;padding-inline-start:10px;position:sticky;top:0;
  background:var(--mly-theme-panel);border-bottom:1px solid var(--mx-line);z-index:1
}
.mx-sheet-header button {min-width:44px;font-size:21px}
.mx-sheet-header strong {font-size:.9375rem;line-height:1.35;font-weight:600;flex:1;min-width:0;overflow-wrap:anywhere}
.mx-tools-launch button {width:44px}
.mx-tools-launch button[data-active]::after {
  content:"";position:absolute;top:8px;right:8px;width:6px;height:6px;border-radius:50%;background:currentColor
}
.mx-tool-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:4px;gap:3px}
.mx-tool-grid button > span {max-inline-size:100%;white-space:normal;overflow-wrap:anywhere}
.mx-tool-grid button {flex-direction:column;gap:4px;min-width:0;font-size:.8125rem;line-height:1.35}
.mx-tool-grid button svg {width:17px;height:17px}
.mx-image-tools .mx-sheet-page {position:static!important;width:100%!important;max-height:none!important;
  overflow:visible;border:none;box-shadow:none;background:transparent}
.mx-sheet-page select,.mx-sheet-page button {min-height:44px!important}
/* Use available viewer space, including split and landscape views. */
.mx-tool-grid:has(> button:nth-child(4):last-child) {grid-template-columns:repeat(2,minmax(0,1fr))}
@container mly-viewer-pane (width < 288px) {
  .mx-tool-grid {grid-template-columns:repeat(2,minmax(0,1fr))}
}
@container mly-viewer-pane (width >= 400px) {
  .mx-tool-grid:has(> button:nth-child(4):last-child),
  .mx-tool-grid:has(> button:nth-child(7)):not(:has(> button:nth-child(9))) {
    grid-template-columns:repeat(4,minmax(0,1fr))
  }
}
@container mly-viewer-pane (height < 130px) {
  .mx-tool-sheet .mx-sheet-header {position:static}
  .mx-tool-sheet {scroll-padding-block-start:0}
}
@container mly-viewer-pane (height <= 200px) {.mx-tool-sheet {height:100%}}

.glass-image-utility-panel.mly-utility-dock {
  position: absolute; z-index: 10000; top: auto !important; left: auto !important; right: 56px !important; bottom: 44px !important;
  display: flex !important; flex-wrap: wrap; align-items: center; justify-content: center; grid-template-columns: none !important;
  width: max-content; max-width: calc(100% - 100px); box-sizing: border-box;
  gap: 2px !important; padding: 3px !important; border: 1px solid var(--mly-theme-border, #95bea044); border-radius: 9px !important;
  background: var(--mly-theme-chrome, rgba(20,40,31,.83)) !important; backdrop-filter: var(--mly-theme-control-filter, blur(8px)); box-shadow: 0 3px 12px #0003 !important;
}
.glass-image-utility-panel.mly-utility-dock .utility-button {
  position: relative; flex: 0 0 auto; width: 30px !important; height: 30px !important; box-sizing: border-box; margin: 0;
  display: flex; align-items: center; justify-content: center; gap: 4px; padding: 0; border: 1px solid transparent; border-radius: 6px;
  background: transparent; color: var(--mly-theme-text, #d6e9de); cursor: pointer; touch-action: manipulation;
  transform: none !important; filter: none !important; box-shadow: none !important; transition: background-color 120ms ease !important;
}
.glass-image-utility-panel.mly-utility-dock .utility-button svg { width: 16px !important; height: 16px !important; transform: none !important; pointer-events: none; }
.glass-image-utility-panel.mly-utility-dock .utility-button[aria-pressed="true"], .glass-image-utility-panel.mly-utility-dock .utility-button:not(.mly-dock-collapse)[aria-expanded="true"] { background: var(--mly-theme-selected, #39654b); border-color: var(--mly-theme-border, #8dc4a166); color: var(--mly-theme-text, #f0fff4); }
.glass-image-utility-panel.mly-utility-dock .utility-button:disabled { opacity: .35; cursor: default; }
.glass-image-utility-panel.mly-utility-dock .mly-dock-cloud { flex-direction: column; gap: 0; }
.glass-image-utility-panel.mly-utility-dock .mly-dock-cloud.is-loading { flex-direction: row; gap: 6px; width: 70px !important; font: 10px "Segoe UI",sans-serif; background: var(--mly-theme-control, #365743); }
.mly-dock-mode { font: 6px/1 "Segoe UI",sans-serif; color: var(--mly-theme-muted, #c9ebd4); }
.mly-dock-divider { width: 1px; height: 16px; margin: 0 1px; background: var(--mly-theme-border, #a6cbb533); }
.mly-dock-download-dot { position: absolute; right: 3px; bottom: 3px; width: 4px; height: 4px; background: var(--mly-theme-accent,#b0e3c1); border-radius: 50%; }
@keyframes mly-dock-spin { to { transform: rotate(360deg); } }
.mly-dock-spinner { flex: 0 0 8px; width: 8px; height: 8px; border: 1px solid #b5d4bd55; border-top-color: var(--mly-theme-accent, #d7f4df); border-radius: 50%; animation: mly-dock-spin 1s linear infinite; }
.mly-utility-popover { box-sizing: border-box; overflow: auto; overscroll-behavior: contain; padding: 4px; border: 1px solid var(--mly-theme-border, #648b73); border-radius: 8px; background: var(--mly-theme-panel, #192f24); box-shadow: 0 5px 18px #0005; color: var(--mly-theme-text, #e1eee5); font-family: "Segoe UI",sans-serif; }
.mly-utility-popover button { width: 100%; box-sizing: border-box; display: flex; align-items: center; gap: 5px; min-height: 30px; padding: 4px 5px; margin: 0; border: 0; border-radius: 5px; background: transparent; color: inherit; font: inherit; font-size: var(--mly-theme-utility-size, 12px); text-align: start; cursor: pointer; overflow-wrap: anywhere; }
.mly-utility-popover .mly-dock-heading {
  display:flex; align-items:center; justify-content:space-between; gap:4px;
  padding-inline-start:5px; margin-bottom:3px; padding-bottom:3px;
  font-size:12px; line-height:1.3; overflow-wrap:anywhere;
  border-bottom:1px solid var(--mly-theme-border,#648b73);
}
.mly-utility-popover .mly-dock-close { width:28px; min-height:28px; padding:0; justify-content:center; flex:none; }
.mly-utility-popover button > svg { flex:none; }
.mly-utility-popover[role=dialog] {
  scrollbar-width:thin;scrollbar-color:var(--mly-theme-border) transparent;
  padding:0 8px 8px;overflow-x:hidden;scroll-padding-top:46px;
  background:var(--mly-theme-panel);border-radius:6px
}
.mly-utility-popover[role=dialog] .mly-dock-heading {
  position:sticky;top:0;z-index:1;background:inherit;min-height:38px;
  padding:2px 0 2px 5px;margin-bottom:4px;font-size:13px
}
.mly-utility-popover[role=dialog] button.mly-text-action {
  padding:5px 6px!important;gap:9px;min-height:34px;font-size:13px!important
}
.mly-utility-popover[role=dialog] .mly-utility-preference {
  margin-top:4px;gap:4px;padding:4px 5px;font-size:12px;color:var(--mly-theme-muted)
}
.mly-utility-popover[role=dialog] .mly-utility-preference select {
  width:100%;min-width:0;box-sizing:border-box;font-size:13px
}
.mly-utility-popover[role=dialog]::-webkit-scrollbar {width:5px}
.mly-utility-popover[role=dialog]::-webkit-scrollbar-thumb {background:var(--mly-theme-border);border-radius:4px}
@media (pointer:coarse) {
  .mly-utility-popover .mly-dock-close { width:36px; min-height:36px; }
  .mly-utility-popover button.mly-text-action { min-height:38px; }
}
.mly-utility-popover button:disabled { opacity: .5; cursor: default; }
.mly-utility-popover button[aria-pressed="true"] { color: var(--mly-theme-accent, #bcf0cd); background: var(--mly-theme-selected, #31543d); }
.mly-dock-mode-options { margin-top: 4px; padding-top: 5px; border-top: 1px solid #ffffff16; }
.mly-dock-choice { width: 10px; flex-shrink: 0; }
.mly-utility-popover button:focus-visible, .mly-utility-dock button:focus-visible { outline: 2px solid var(--mly-theme-accent, #c5f6d6); outline-offset: -2px; }
@media (hover:hover) { .glass-image-utility-panel.mly-utility-dock .utility-button:enabled:hover, .mly-utility-popover button:enabled:hover { background: var(--mly-theme-hover, #7db18d33); } }
.mly-dock-cloud-group { display: flex; align-items: center; gap: 0; }
.glass-image-utility-panel.mly-utility-dock .mly-dock-mode-trigger { width: 18px !important; border-left: 1px solid var(--mly-theme-border, #a6cbb533); }
.glass-image-utility-panel.mly-utility-dock .mly-dock-mode-trigger svg { width: 10px !important; height: 10px !important; }
.mly-dock-option-copy { display: flex; flex-direction: column; gap: 2px; }
.mly-dock-option-copy small { font-size: 11px; line-height: 1.3; color: var(--mly-theme-muted, #a9c1b2); }
@media (max-width: 768px), (pointer: coarse) {
  .glass-image-utility-panel.mly-utility-dock { display: grid !important; grid-template-columns: repeat(3,max-content) !important; top: auto !important; left: auto !important; right: 56px !important; bottom: 18px !important; gap: 1px !important; padding: 2px !important; }
  .glass-image-utility-panel.mly-utility-dock .utility-button { width: 22px !important; height: 22px !important; }
  .glass-image-utility-panel.mly-utility-dock .utility-button svg { width: 13px !important; height: 13px !important; }
  .glass-image-utility-panel.mly-utility-dock .mly-dock-divider { display: none; }
  .glass-image-utility-panel.mly-utility-dock .mly-dock-cloud-group { grid-column: span 2; justify-self: stretch; }
  .glass-image-utility-panel.mly-utility-dock .mly-dock-mode-trigger { width: 18px !important; border-left: 0; }
  .glass-image-utility-panel.mly-utility-dock .mly-dock-cloud.is-loading { width: 70px !important; }
  .glass-image-utility-panel.mly-utility-dock > .utility-button:not(:last-child)::after,
  .glass-image-utility-panel.mly-utility-dock .mly-dock-cloud-group::after { content: none; display: none; }
  .glass-image-utility-panel.mly-utility-dock .mly-dock-cloud-group { position: relative; }

}
@container (max-width: 480px) {
  .glass-image-utility-panel.mly-utility-dock { display: grid !important; grid-template-columns: repeat(3,max-content) !important; top: auto !important; left: auto !important; right: 56px !important; bottom: 18px !important; gap: 1px !important; padding: 2px !important; }
  .glass-image-utility-panel.mly-utility-dock .utility-button { width: 22px !important; height: 22px !important; }
  .glass-image-utility-panel.mly-utility-dock .utility-button svg { width: 13px !important; height: 13px !important; }
  .glass-image-utility-panel.mly-utility-dock .mly-dock-divider { display: none; }
  .glass-image-utility-panel.mly-utility-dock .mly-dock-cloud-group { grid-column: span 2; justify-self: stretch; }
  .glass-image-utility-panel.mly-utility-dock .mly-dock-mode-trigger { width: 18px !important; border-left: 0; }
  .glass-image-utility-panel.mly-utility-dock .mly-dock-cloud.is-loading { width: 70px !important; }
  .glass-image-utility-panel.mly-utility-dock > .utility-button:not(:last-child)::after,
  .glass-image-utility-panel.mly-utility-dock .mly-dock-cloud-group::after { content: none; display: none; }
  .glass-image-utility-panel.mly-utility-dock .mly-dock-cloud-group { position: relative; }

}
/* Scale with the local viewer width; reserve extra clearance for the full-size compass. */
@media (max-width: 480px) {
  .glass-image-utility-panel.mly-utility-dock { right: clamp(40px, 10cqw, 46px) !important; }
  .mly-viewer-workspace:not(.mly-fullscreen-viewer):has(.mapillary-bearing-indicator-container:not(.mapillary-bearing-compact)) .glass-image-utility-panel.mly-utility-dock { right: 52px !important; }
}
@container (max-width: 480px) {
  .glass-image-utility-panel.mly-utility-dock { right: clamp(40px, 10cqw, 46px) !important; }
  .mly-viewer-workspace:not(.mly-fullscreen-viewer):has(.mapillary-bearing-indicator-container:not(.mapillary-bearing-compact)) .glass-image-utility-panel.mly-utility-dock { right: 52px !important; }
}
/* Retain the original fullscreen mobile location below the minimap. */
@media (max-width: 768px) {
  .mly-fullscreen-viewer:not(.mly-minimap-expanded) .glass-image-utility-panel.mly-utility-dock { top: calc(178px + env(safe-area-inset-top,0px)) !important; left: calc(8px + env(safe-area-inset-left,0px)) !important; right: auto !important; bottom: auto !important; }
}
@media (max-width: 768px) and (max-height: 440px) {
  .mly-fullscreen-viewer:not(.mly-minimap-expanded) .glass-image-utility-panel.mly-utility-dock { top: calc(78px + env(safe-area-inset-top,0px)) !important; left: calc(114px + env(safe-area-inset-left,0px)) !important; }
}

/* A translated Cancel label may grow while the normal icon retains its exact geometry. */
.glass-image-utility-panel.mly-utility-dock:has(.mly-dock-cloud.is-loading) { display:flex !important; flex-wrap:wrap; }
.glass-image-utility-panel.mly-utility-dock .mly-dock-cloud-group:has(.is-loading) { min-width:0; max-width:100%; flex:0 1 auto; }
.glass-image-utility-panel.mly-utility-dock .mly-dock-cloud.is-loading { width:auto !important; height:auto !important; min-height:30px; max-width:calc(100% - 18px); }

/* Keep the fold control at the physical right edge of the open mobile dock. */
.glass-image-utility-panel.mly-utility-dock[data-mobile="true"] .utility-button.mly-dock-collapse[aria-expanded="true"] {
  grid-column: -2;
  justify-self: end;
  margin-left: auto;
  width: 24px !important;
  height: 24px !important;
}
.glass-image-utility-panel.mly-utility-dock[data-mobile="true"]:dir(rtl) .utility-button.mly-dock-collapse[aria-expanded="true"] {
  grid-column: 1;
  justify-self: start;
}
.glass-image-utility-panel.mly-utility-dock[data-mobile="true"].is-collapsed { display: flex !important; width: max-content; }
.glass-image-utility-panel.mly-utility-dock.is-collapsed > .utility-button:not(.mly-dock-collapse),
.glass-image-utility-panel.mly-utility-dock.is-collapsed > .mly-dock-divider,
.glass-image-utility-panel.mly-utility-dock.is-collapsed > .mly-dock-cloud-group { display: none !important; }
.glass-image-utility-panel.mly-utility-dock.is-collapsed > .mly-dock-cloud-group:has(> .is-loading) { display: flex !important; }
.glass-image-utility-panel.mly-utility-dock.is-collapsed .mly-dock-mode-trigger { display: none !important; }
.glass-image-utility-panel.mly-utility-dock[data-mobile="true"].is-collapsed .mly-dock-collapse { position: relative; top: auto; left: auto; width: 26px !important; height: 26px !important; border-color: transparent; background: transparent; }
.glass-image-utility-panel.mly-utility-dock[data-mobile="true"].is-collapsed .mly-dock-collapse svg {
  width: 18px !important;
  height: 18px !important;
}
.glass-image-utility-panel.mly-utility-dock.is-collapsed .utility-button::after, .glass-image-utility-panel.mly-utility-dock.is-collapsed .mly-dock-cloud-group::after { display: none; }
@container mly-viewer-pane (max-width: 280px) or (max-height: 200px) {
  .glass-image-utility-panel.mly-utility-dock {
    gap: 1px !important;
    padding: 1px !important;
  }
  .glass-image-utility-panel.mly-utility-dock .utility-button {
    width: 22px !important;
    height: 22px !important;
  }
  .glass-image-utility-panel.mly-utility-dock .utility-button svg {
    width: 13px !important;
    height: 13px !important;
  }
  .glass-image-utility-panel.mly-utility-dock[data-mobile="true"].is-collapsed .mly-dock-collapse {
    width: 24px !important;
    height: 24px !important;
  }
  .glass-image-utility-panel.mly-utility-dock .mly-dock-mode-trigger { width: 18px !important; }
  .glass-image-utility-panel.mly-utility-dock .mly-dock-cloud.is-loading {
    width: auto !important;
    height: auto !important;
  }
}
/* Keep the compact launcher reachable while the viewer reserves space for native controls. */
.mx-shell .glass-image-utility-panel.mly-utility-dock[data-mobile="true"] {
  --mx-dock-size:32px;
  max-width:calc(100% - 64px);
  max-height:calc(100% - 32px);
  overflow:auto;
  overscroll-behavior:contain;
  scrollbar-width:thin;
  scrollbar-color:var(--mly-theme-border) transparent;
}
.mx-shell .glass-image-utility-panel.mly-utility-dock[data-mobile="true"] .utility-button {
  min-width:var(--mx-dock-size)!important;min-height:var(--mx-dock-size)!important;
}
.mx-shell .glass-image-utility-panel.mly-utility-dock[data-mobile="true"] .utility-button:not(.mly-dock-mode-trigger) svg {
  width:16px!important;height:16px!important;
}
@media(any-pointer:coarse) {
  .mx-shell .glass-image-utility-panel.mly-utility-dock[data-mobile="true"] {--mx-dock-size:44px}
  .mly-utility-popover :is(button,select) {min-height:44px!important;min-width:44px!important}
}
/* Embedded image tools share the command bar's sizing and states.
   Fullscreen has separate minimap and idle positioning. */
.mx-shell .mly-viewer-workspace:not(.mly-fullscreen-viewer) .glass-image-utility-panel.mly-utility-dock {
  display:flex!important; flex-flow:row wrap; align-content:flex-start;
  width:max-content; max-width:calc(100% - 64px); max-height:max(calc(var(--mx-target) + 6px),100% - 80px);
  bottom:26px!important; right:54px!important; overflow:auto; overscroll-behavior:contain;
  padding:2px!important; gap:2px!important; border:1px solid var(--mx-line);
  border-radius:6px!important; background:var(--mly-theme-panel)!important;
  backdrop-filter:none!important; box-shadow:0 2px 6px #0003!important
}
.mx-shell .mly-viewer-workspace:not(.mly-fullscreen-viewer) .mly-utility-dock .utility-button {
  min-width:var(--mx-target)!important; min-height:var(--mx-target)!important;
  border-radius:4px; color:var(--mly-theme-text)
}
.mx-shell .mly-viewer-workspace .mly-utility-dock .mly-dock-cloud-group {flex:none}
.mx-shell .mly-viewer-workspace .glass-image-utility-panel.mly-utility-dock .utility-button.mly-dock-cloud:not(.is-loading) {
  width:auto!important;min-width:46px!important;height:auto!important;padding:2px 4px;gap:1px
}
.mx-shell .mly-viewer-workspace .mly-utility-dock .mly-dock-mode {
  font-size:10px;line-height:14px;flex:none;max-width:8em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis
}
.mx-shell .mly-viewer-workspace .mly-utility-dock .utility-button:enabled:is(:active,[aria-pressed=true],[aria-expanded=true]:not(.mly-dock-collapse)) {
  background:var(--mly-theme-selected)!important; color:var(--mx-action)!important
}
.mx-shell .mly-viewer-workspace .mly-utility-dock .utility-button:focus-visible {
  outline:2px solid var(--mx-action)!important; outline-offset:-2px
}
.mly-dock-collapsed-active { position: absolute; right: 1px; bottom: 1px; width: 4px; height: 4px; border-radius: 50%; background: var(--mly-theme-accent, #8ae7ab); }
.mly-fullscreen-viewer .glass-image-utility-panel.mly-utility-dock.mly-dock-direct {
  display: flex !important;
  flex-flow: column nowrap;
  width: max-content;
}
.mly-fullscreen-viewer.mly-minimap-expanded .glass-image-utility-panel.mly-utility-dock { display: none !important; }
@media (prefers-reduced-motion: reduce) { .mly-dock-spinner { animation: none; } .glass-image-utility-panel.mly-utility-dock .utility-button { transition: none !important; } }
`;

export const mapSpriteLoadingCss=`
.mly-control-rail:not(:focus-within) + .mly-rail-caption { display:none; }
.mly-rail-caption {
  position:absolute; z-index:10004; pointer-events:none; user-select:none;
  top:var(--mly-viewer-edge, 4px); left:52px; box-sizing:border-box;
  max-width:min(224px, calc(100% - 60px)); padding:6px 9px;
  border:1px solid var(--mly-theme-border,#5d8871); border-radius:6px;
  background:var(--mly-theme-panel,#10231c); color:var(--mly-theme-text,#effaf4);
  font:600 12px/1.35 "Segoe UI",system-ui,sans-serif;
  overflow-wrap:anywhere; text-align:start;
}
@container mly-viewer-pane (max-width: 280px) {
  .mly-rail-caption { left:40px; max-width:calc(100% - 46px); padding:4px 6px; }
}
.mly-control-rail .mly-rail-error {
  background:var(--mly-theme-danger,#ffb6a6); color:var(--mly-theme-panel,#10231c);
  border-radius:50%; width:13px; height:13px; line-height:13px; text-align:center; font-size:11px;
}

.mly-rail-loading {position:absolute;right:2px;top:2px;width:9px;height:9px;box-sizing:border-box;border:2px solid var(--mly-theme-border,#5d8871);border-top-color:var(--mly-theme-accent, #e1fff0);border-radius:50%;animation:mlySpriteSpin .8s linear infinite;}
@keyframes mlySpriteSpin {to {transform:rotate(360deg);}}
@media(prefers-reduced-motion:reduce){.mly-rail-loading{animation:none;border-color:var(--mly-theme-accent,#53dc9b);border-right-color:transparent;}}
`;


/** Keep SDK playback controls and their expanded panels inside the compact viewer lane. */
export const viewerCompactPlaybackCss = `
/* SDK 4.1.2 owns the bearing transforms, target sizes and compact layout. */
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) :is(.mapillary-zoom-container, .mapillary-bearing-indicator-container) {
  --mly-nav-surface: var(--mly-theme-panel, #10231c);
  --mly-nav-ink: var(--mly-theme-text, #effaf4);
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-zoom-container >
  :is(.mapillary-zoom-in-button, .mapillary-zoom-out-button, .mapillary-zoom-in-button-inactive, .mapillary-zoom-out-button-inactive),
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-bearing-indicator-container
  :is(.mapillary-bearing-indicator-background-circle, .mapillary-bearing-indicator-background-arrow) {
  background-color: var(--mly-nav-surface);
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-zoom-container
  :is(.mapillary-zoom-in-button, .mapillary-zoom-out-button):hover {
  background-color: var(--mly-theme-hover, #24533d);
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-zoom-container
  :is(.mapillary-zoom-in-icon, .mapillary-zoom-out-icon) {
  filter: var(--mly-theme-playback-icon, none);
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-bearing-indicator-background {
  opacity: 1;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-bearing-north {
  border-bottom-color: var(--mly-nav-ink);
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-bearing-indicator-container svg [stroke="#fff" i] {
  stroke: var(--mly-nav-ink);
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-bearing-indicator-container svg [fill="#fff" i] {
  fill: var(--mly-nav-ink);
}

:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container {
  --mly-playback-gap: 6px;
  --mly-playback-surface: var(--mly-theme-panel, #11271e);
  --mly-playback-divider: inset 1px 0 var(--mly-theme-rail-divider, var(--mly-theme-border, #ffffff24));
  --mly-playback-edge: var(--mly-viewer-edge, 6px);
  --mly-playback-rail: 34px;
  --mly-playback-start: calc(var(--mly-playback-edge) + var(--mly-playback-rail) + var(--mly-playback-gap));
  --mly-playback-end: var(--mly-playback-gap);
  --mly-playback-bar: min(100%, 96px);
  --mly-playback-row: 24px;
  --mly-playback-row-gap: 3px;
  --mly-playback-stepper: calc(var(--mly-playback-bar) * .75);
  width: auto;
  direction: ltr;
  container: mly-playback / inline-size;
  /* The SDK lays out previous/play/next in physical left-to-right order. */
  --mly-playback-left: var(--mly-playback-start);
  --mly-playback-right: var(--mly-playback-end);
  --mly-playback-footprint: var(--mly-playback-bar);
  --mly-playback-center: clamp(calc(var(--mly-playback-footprint) / 2),
    calc((100% + var(--mly-playback-right) - var(--mly-playback-left)) / 2),
    calc(100% - var(--mly-playback-footprint) / 2));
  left: var(--mly-playback-left);
  right: var(--mly-playback-right);
}
.mly-viewer-workspace:has(> .mly-info-panel.is-open) .mapillary-sequence-container {
  --mly-playback-end: calc(112px + var(--mly-playback-edge) + var(--mly-playback-gap));
}
.mly-viewer-workspace:has(> .mly-info-panel.is-open.is-wide) .mapillary-sequence-container {
  --mly-playback-end: calc(168px + var(--mly-playback-edge) + var(--mly-playback-gap));
}
.mly-viewer-workspace:has(> .mly-info-panel[dir="rtl"]) .mapillary-sequence-container {
  --mly-playback-left: max(var(--mly-playback-start), var(--mly-playback-end));
  --mly-playback-right: var(--mly-playback-gap);
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container:has(> :is(
  .mapillary-sequence-controls-expanded, .mapillary-sequence-playback:not(:empty), .mapillary-sequence-timeline:not(:empty)
)) {
  --mly-playback-footprint: min(100%, 144px);
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container > .mapillary-sequence-stepper {
  left: calc(var(--mly-playback-center) - var(--mly-playback-bar) / 2);
  width: var(--mly-playback-stepper) !important;
  height: var(--mly-playback-row) !important;
  transform: none !important;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container > .mapillary-sequence-controls {
  left: calc(var(--mly-playback-center) + var(--mly-playback-bar) / 2);
  width: calc(var(--mly-playback-bar) * .25) !important;
  height: var(--mly-playback-row) !important;
  transform: translateX(-100%) !important;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-controls > .mapillary-sequence-expander-button {
  position: absolute;
  inset: 0;
  width: 100%;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-expander-bar {
  max-height: 12px;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-controls:not(.mapillary-sequence-controls-expanded) >
  :is(.mapillary-sequence-playback-button, .mapillary-sequence-timeline-button) {
  display: none;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-controls-expanded >
  :is(.mapillary-sequence-playback-button, .mapillary-sequence-timeline-button) {
  position: absolute;
  top: calc(var(--mly-playback-row) + var(--mly-playback-row-gap));
  width: 200%;
  height: var(--mly-playback-row);
  border-radius: 5px;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-controls-expanded > .mapillary-sequence-playback-button { right: 200%; }
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-controls-expanded > .mapillary-sequence-timeline-button { right: 0; }
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-stepper .mapillary-sequence-icon {
  background-position:center;
  max-width: 12px;
  max-height: 12px;
}
/* The SDK uses relative 50% offsets. Center each glyph once, even in
   the flex toolbar, and stack alternate states in the same grid cell. */
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container
  :is(.mapillary-sequence-playback-button,.mapillary-sequence-timeline-button,
      .mapillary-sequence-switch-button,.mapillary-sequence-switch-button-inactive,.mapillary-sequence-close-button) {
  display:grid;
  place-items:center;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container
  :is(.mapillary-sequence-fast-icon,.mapillary-sequence-fast-icon-gray,
      .mapillary-sequence-timeline-icon,.mapillary-sequence-timeline-icon-gray,
      .mapillary-sequence-switch-icon,.mapillary-sequence-close-icon) {
  grid-area:1 / 1;
  position:static;
  transform:none;
  background-position:center;
  width:16px;
  height:16px;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container >
  :is(.mapillary-sequence-playback, .mapillary-sequence-timeline):not(:empty) {
  top: calc(2 * (var(--mly-playback-row) + var(--mly-playback-row-gap))) !important;
  left: var(--mly-playback-center);
  width: min(var(--mly-playback-footprint), clamp(96px, 65cqw, 148px));
  max-width: none;
  min-width: 0;
  height: auto;
  padding: 2px;
  box-sizing: border-box;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: var(--mly-playback-row);
  border-radius: 6px;
  background: var(--mly-playback-surface);
  transform: translateX(-50%) !important;
  transition: none;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container > .mapillary-sequence-timeline:not(:empty) {
  grid-template-columns: minmax(0, 1fr) var(--mly-playback-row);
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) :is(.mapillary-sequence-playback, .mapillary-sequence-timeline):not(:empty)
  > :is(.mapillary-sequence-speed-container, .mapillary-sequence-position-container, .mapillary-sequence-position-container-inactive) {
  display: flex;
  align-items: center;
  min-width: 0;
  padding: 0 5px;
  box-sizing: border-box;
  background: transparent;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-playback > .mapillary-sequence-speed-container {
  grid-column: 1 / -1;
  grid-row: 1;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-playback > :is(.mapillary-sequence-slow-container, .mapillary-sequence-fast-container) {
  display: none;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) :is(.mapillary-sequence-speed, .mapillary-sequence-position) {
  width: 100% !important;
  margin: 0;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) :is(.mapillary-sequence-playback, .mapillary-sequence-timeline)
  > :is(.mapillary-sequence-switch-button, .mapillary-sequence-switch-button-inactive, .mapillary-sequence-close-button) {
  width: 100%;
  height: var(--mly-playback-row);
}
@container mly-viewer-pane (width > 280px) {
  .mly-viewer-workspace:has(> .mly-info-panel:not(.is-open)) .mapillary-sequence-container {
    --mly-playback-end: calc(112px + var(--mly-playback-edge) + var(--mly-playback-gap));
  }
  .mly-viewer-workspace:has(> .mly-info-panel:not(.is-open).is-wide) .mapillary-sequence-container {
    --mly-playback-end: calc(168px + var(--mly-playback-edge) + var(--mly-playback-gap));
  }
}
@container mly-playback (min-width: 120px) {
  :is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container > .mapillary-sequence-playback:not(:empty) {
    grid-template-columns: var(--mly-playback-row) minmax(0, 1fr) var(--mly-playback-row);
  }
  :is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-playback > .mapillary-sequence-speed-container {
    grid-column: 2;
    grid-row: 1;
  }
}
/* The SDK embeds white artwork. Darken only the glyphs on light surfaces. */
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container
  :is(.mapillary-sequence-icon, .mapillary-sequence-fast-icon, .mapillary-sequence-fast-icon-gray,
      .mapillary-sequence-timeline-icon, .mapillary-sequence-timeline-icon-gray,
      .mapillary-sequence-switch-icon, .mapillary-sequence-close-icon) {
  filter: var(--mly-theme-playback-icon, none);
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-expander-bar {
  background-color: var(--mly-theme-text, white);
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container
  :is(.mapillary-sequence-switch-button, .mapillary-sequence-switch-button-inactive, .mapillary-sequence-close-button) {
  background-color: var(--mly-theme-control, #18382b);
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container
  :is(.mapillary-sequence-switch-button, .mapillary-sequence-close-button):hover {
  background-color: var(--mly-theme-hover, #256048);
}
/* The SDK supplies inline corner radii and animates button widths. Keep
   each hit target in a single cell, including during expansion. */
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container >
  :is(.mapillary-sequence-stepper, .mapillary-sequence-controls) {
  background: transparent;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container >
  :is(.mapillary-sequence-stepper, .mapillary-sequence-controls) > div {
  background-color: var(--mly-playback-surface);
  border-radius: 0 !important;
  box-shadow: var(--mly-playback-divider);
  transition: background-color 120ms ease;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-stepper > div {
  width: 100%;
  min-width: 0;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container > .mapillary-sequence-stepper > div:first-child {
  border-radius: 6px 0 0 6px !important;
  box-shadow: none;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container > .mapillary-sequence-controls > .mapillary-sequence-expander-button {
  border-radius: 0 6px 6px 0 !important;
}
:is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container >
  :is(.mapillary-sequence-stepper, .mapillary-sequence-controls) > div:is(:hover,:focus-visible,[class*="-highlight"]):not([class*="-inactive"]) {
  background-color: var(--mly-theme-hover, #256048);
}
@container mly-playback (width < 144px) {
  .mapillary-sequence-container > .mapillary-sequence-controls-expanded > .mapillary-sequence-playback-button {
    border-radius: 6px 0 0 6px !important;
    box-shadow: none;
  }
  .mapillary-sequence-container > .mapillary-sequence-controls-expanded > .mapillary-sequence-timeline-button {
    border-radius: 0 6px 6px 0 !important;
  }
}
/* Fit the expanded options beside the stepper whenever the actual lane has room. */
@container mly-playback (min-width: 144px) {
  :is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container:has(> .mapillary-sequence-controls-expanded) > .mapillary-sequence-stepper {
    left: calc(var(--mly-playback-center) - 72px);
  }
  :is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container > .mapillary-sequence-controls-expanded {
    left: calc(var(--mly-playback-center) + 72px);
    width: 72px !important;
  }
  :is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container > .mapillary-sequence-controls-expanded > div {
    position: static;
    width: 100%;
    min-width: 0;
    height: var(--mly-playback-row);
  }
  :is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container:has(> .mapillary-sequence-controls-expanded) >
    :is(.mapillary-sequence-playback, .mapillary-sequence-timeline):not(:empty) {
    top: calc(var(--mly-playback-row) + var(--mly-playback-row-gap)) !important;
    width: 144px;
  }
}
@container mly-viewer-pane (max-width: 280px) {
  .mly-viewer-workspace:has(> .mly-info-panel.is-open:not(.is-wide)) .mapillary-sequence-container {
    --mly-playback-end: calc(104px + var(--mly-playback-edge) + var(--mly-playback-gap));
  }
  .mly-viewer-workspace:has(> .mly-info-panel:not(.is-open)) .mapillary-sequence-container {
    top: 30px;
  }
}
@container mly-viewer-pane (max-width: 280px) or ((max-width: 480px) and (max-height: 200px)) {
  :is(.mly-viewer-workspace, .mly-fullscreen-imagery) .mapillary-sequence-container { --mly-playback-rail: 28px; }
}
@container mly-viewer-pane (max-width: 300px) {
  /* Keep a usable playback lane even with the InfoBox in wide mode. */
  .mly-viewer-workspace:has(.mapillary-sequence-stepper) > .mly-info-panel.is-open.is-wide {
    max-width: calc(100cqw - 120px);
  }
  .mly-viewer-workspace:has(> .mly-info-panel.is-open.is-wide) .mapillary-sequence-container {
    --mly-playback-end: calc(min(168px, 100cqw - 120px) + var(--mly-playback-edge) + var(--mly-playback-gap));
  }
}
@container mly-viewer-pane (max-width: 240px) {
  .mly-viewer-workspace:has(.mapillary-sequence-stepper) > .mly-info-panel.is-open.is-wide > :is(.mly-info-header, .mly-info-body) {
    zoom: 1;
  }
}
@container mly-viewer-pane (max-width: 280px) and (max-height: 200px) {
  .mly-viewer-workspace:has(> .mly-info-panel:not(.is-open)) .mapillary-sequence-container {
    top: 38px;
  }
}
`;

/** Native select in the viewer's More menu. The menu carries the active theme across its portal. */
export const utilityPreferenceCss = `
.mly-utility-preference { display:grid; gap:var(--mly-theme-utility-gap, 4px); min-inline-size:0; margin:0; padding:4px; font-size:var(--mly-theme-utility-size, 11px); }
.mly-utility-preference > label { display:grid; gap:4px; min-inline-size:0; }
.mly-utility-preference select {
  width: 100%; min-width: 0; box-sizing: border-box; min-height: 30px;
  padding: 6px 8px; font: inherit; border-radius: 5px;
  color: var(--mly-theme-text, #e1eee5);
  background: var(--mly-theme-input, #14281f);
  border: 1px solid var(--mly-theme-border, #648b73);
  color-scheme: var(--mly-theme-color-scheme, dark);
}
.mly-utility-preference select:focus-visible {
  outline: 2px solid var(--mly-theme-accent, #c5f6d6); outline-offset: 1px;
}
.mly-utility-preference select option {
  color: var(--mly-theme-text, #e1eee5);
  background: var(--mly-theme-panel, #192f24);
}
@supports (appearance: base-select) and (inline-size: anchor-size(width)) {
  .mly-utility-preference select:not(:disabled),
  .mly-utility-preference select::picker(select) { appearance: base-select; }
  .mly-utility-preference select::picker(select) {
    inline-size: anchor-size(width); min-inline-size: 0; max-inline-size: anchor-size(width);
    box-sizing:border-box; max-block-size:min(260px, 50dvh); overflow:auto;
    margin:4px 0; padding:3px; border:1px solid var(--mly-theme-border, #648b73); border-radius:5px;
    color:var(--mly-theme-text, #e1eee5); background:var(--mly-theme-panel, #192f24);
    font:inherit;
  }
  .mly-utility-preference .mly-language-select::picker(select) {
    scrollbar-width:thin;
    scrollbar-color:var(--mly-theme-border, #648b73) transparent;
  }
  @supports selector(.mly-language-select::picker(select)::-webkit-scrollbar) {
    .mly-utility-preference .mly-language-select::picker(select) {
      scrollbar-width:auto;
      scrollbar-color:auto;
    }
    .mly-utility-preference .mly-language-select::picker(select)::-webkit-scrollbar { width:4px; }
    .mly-utility-preference .mly-language-select::picker(select)::-webkit-scrollbar-thumb {
      background:var(--mly-theme-border, #648b73);
      border-radius:3px;
    }
  }
  .mly-utility-preference select option { padding:5px; white-space:normal; overflow-wrap:anywhere; }
  .mly-utility-preference select option:checked { background:var(--mly-theme-selected, #31543d); }
  .mly-utility-preference select option:is(:hover,:focus-visible) {
    outline:1px solid var(--mly-theme-accent, #c5f6d6); outline-offset:-1px;
  }
}
`;
