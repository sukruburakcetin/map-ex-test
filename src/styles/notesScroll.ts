/** Scoped, visible scrollbars: no global map/viewer scrollbar overrides.
 * Standards properties serve Firefox/current Chromium; WebKit rules cover older
 * embedded engines. Forced colors retains the browser's accessible colors.
 */
export const notesScrollCss = `
/* One control/body scale across sources, including host form-style overrides. */
.mly-notes-sheet { --mly-notes-text-size:11px; --mly-notes-heading-size:12px; --mly-notes-meta-size:10px; font-size:var(--mly-notes-text-size); line-height:1.4; }
.mly-notes-sheet :is(input, textarea)::placeholder { color: var(--mly-theme-muted, #a6b4ad); opacity: 1; }
.mly-notes-sheet :is(input, select, textarea) { color-scheme: var(--mly-theme-color-scheme, dark); }
.mly-notes-sheet :is(label, p, summary, button, input, select, textarea, code) { font-size:var(--mly-notes-text-size) !important; line-height:1.4 !important; }

.mly-notes-sheet *, .mly-notes-scroll {
  scrollbar-width: thin;
  scrollbar-color: rgba(171,205,187,.4) transparent;
}
.mly-notes-sheet *::-webkit-scrollbar, .mly-notes-scroll::-webkit-scrollbar { width:6px; height:6px; }
.mly-notes-sheet *::-webkit-scrollbar-track, .mly-notes-scroll::-webkit-scrollbar-track { background:transparent; }
.mly-notes-sheet *::-webkit-scrollbar-thumb, .mly-notes-scroll::-webkit-scrollbar-thumb { background:rgba(171,205,187,.4); border-radius:6px; }
.mly-notes-sheet *::-webkit-scrollbar-thumb:hover, .mly-notes-scroll::-webkit-scrollbar-thumb:hover { background:rgba(190,224,206,.7); }
.mly-notes-sheet *::-webkit-scrollbar-button, .mly-notes-scroll::-webkit-scrollbar-button { display:none; width:0; height:0; }
.mly-notes-scroll { scrollbar-gutter:stable; }
.mly-workspace-scroll > * { flex-shrink:0; }
@media (forced-colors: active) { .mly-notes-sheet *, .mly-notes-scroll { scrollbar-color:auto; } }


/* Height changes keep bottom:0 anchored, so the sheet grows north without scaling content. */
.mly-notes-sheet { transition: height 320ms cubic-bezier(.22,.72,.22,1); }
.mly-notes-context { display:flex; flex-wrap:wrap; align-items:center; gap:2px 12px; min-width:0; flex-shrink:0; }
.mly-notes-context:empty { display:none; }
.mly-notes-context > [role="status"] { display:flex; align-items:center; flex-wrap:wrap; gap:4px; }
.mly-notes-context .mly-enterprise-account { padding:0 !important; }
.mly-notes-sheet :is(.mly-notes-context,.mly-notes-toolbar) button.mly-text-action { margin:0; padding-block:2px !important; min-block-size:26px; }
/* Source tabs and content use the sheet's shared horizontal inset. */
.mly-notes-tabs {
  display:flex; flex-wrap:wrap; align-items:stretch; align-self:flex-start; flex-shrink:0; gap:3px;
  box-sizing:border-box; max-inline-size:100%; padding:3px;
  background:var(--mly-theme-input, #14251d);
  border:1px solid var(--mly-theme-border, #3c5145); border-radius:9px;
}
.mly-notes-tabs > .mly-notes-source-tab {
  display:inline-flex; align-items:center; justify-content:center; gap:5px; min-inline-size:0;
  min-block-size:28px; max-inline-size:100%; margin:0; padding:3px 9px; border:1px solid transparent;
  border-radius:6px; background:transparent; color:var(--mly-theme-muted, #a6b4ad);
  font:inherit; font-weight:600; cursor:pointer; overflow-wrap:anywhere;
}
.mly-notes-tabs > .mly-notes-source-tab:hover { color:var(--mly-theme-text, #d4e7dc); background:var(--mly-theme-control, #263c31); }
.mly-notes-tabs > .mly-notes-source-tab[aria-selected="true"] {
  color:var(--mly-theme-text, #d4e7dc); background:var(--mly-theme-selected, #214d35);
  border-color:var(--mly-theme-accent, #75b990);
}
.mly-notes-tabs > .mly-notes-source-tab:focus-visible { outline:2px solid var(--mly-theme-accent, #75b990); outline-offset:-2px; }
.mly-notes-source-count {
  flex:none; min-inline-size:1.4em; padding-inline:3px; border-radius:999px;
  background:var(--mly-theme-panel, #102019); color:var(--mly-theme-text, #d4e7dc);
  font-variant-numeric:tabular-nums; font-size:.9em; text-align:center;
}
@media (forced-colors: active) {
  .mly-notes-tabs > .mly-notes-source-tab[aria-selected="true"] { border-color:Highlight; color:Highlight; }
}

.mly-notes-sheet .mly-notes-search-row { gap:4px 8px; }
.mly-notes-sheet .mly-notes-search-row :is(input,select) { min-height:28px; margin:0; padding-block:3px; }
.mly-notes-sheet .mly-notes-search-row .mly-notes-sort { flex:0 1 auto; }
.mly-notes-sr-label { position:absolute !important; width:1px !important; height:1px !important; padding:0 !important; margin:-1px !important; overflow:hidden !important; clip-path:inset(50%) !important; white-space:nowrap !important; border:0 !important; }
@media (prefers-reduced-motion: reduce) { .mly-notes-sheet { transition:none !important; animation:none !important; } }
.mx-notes-heading {display:flex;align-items:center;gap:8px;padding-inline-end:46px}
.mx-notes-heading strong {font-size:.9375rem;overflow-wrap:anywhere}
.mx-notes-heading .mx-notes-expand {flex:1 1 auto!important;min-width:44px;width:auto!important;padding:4px!important}
.mx-shell .mly-notes-sheet {
  --mly-notes-text-size:.8125rem; --mly-notes-heading-size:.9375rem; --mly-notes-meta-size:.75rem;
  background:var(--mly-theme-panel)!important;border-radius:0!important;backdrop-filter:none!important;
  overflow-y:auto!important;overscroll-behavior:contain;}
/* Mobile uses the pane grip so the map remains available at every stop. */
[data-mobile-notes] .mx-shell .mly-notes-sheet {height:100%!important;transition:none!important}
[data-mobile-notes] .mx-shell .mx-notes-heading .mx-notes-expand {display:none!important}
.mx-shell .mly-notes-sheet .mly-notes-tabs {align-self:stretch;border:0;background:transparent;padding:0;gap:4px}
.mx-shell .mly-notes-tabs .mly-notes-source-tab {flex:1 1 auto;min-block-size:var(--mx-target);border-radius:4px}
.mx-shell .mly-notes-sheet .mx-notes-heading {min-height:var(--mx-target)!important}
.mx-shell .mly-notes-sheet .mx-notes-heading button {min-height:var(--mx-target)!important;min-width:var(--mx-target)!important}
.mx-shell .mly-notes-sheet > :is([role=tabpanel],div:has(>.mly-workspace)) {min-height:100px!important}
.mx-shell .mx-draft {
  box-sizing:border-box; max-height:100%;overflow:auto;overscroll-behavior:contain;
  width:min(380px,100%)!important;background:var(--mly-theme-panel)!important;
  color:var(--mly-theme-text)!important;box-shadow:none!important;border-radius:4px!important;
  border:1px solid var(--mx-line);font-size:.875rem;
}
.mx-draft > * {flex-shrink:0;min-width:0;overflow-wrap:anywhere}
.mx-draft > div:last-child {flex-wrap:wrap}
.mx-draft :is(select,textarea) {display:block;width:100%;min-width:0;box-sizing:border-box;margin-top:4px}
.mx-shell .mx-draft :is(button,select,textarea,label) {font-size:.875rem!important;min-height:var(--mx-target)}
.mx-shell :is(.mly-notes-sheet,.mx-draft) :is(button,select,input,textarea):focus-visible {outline:2px solid var(--mx-action);outline-offset:-2px}
@container mx (width < 800px) or (height < 380px) {
  .mx-shell>.mly-viewer-workspace:has(.mly-notes-sheet:not([hidden]),.mx-draft) ~ .mx-inspector {display:none!important}
}
@container mx (width >= 800px) and (height >= 380px) {
  .mx-shell>.mly-viewer-workspace:has(.mly-notes-sheet:not([hidden]),.mx-draft) ~ .mx-inspector:is(:not(.is-open),[data-short-menu]) {display:none!important}
}
@container mly-viewer-pane (max-height:380px) {
  .mx-shell .mly-notes-sheet {height:100%!important}
  .mx-shell .mx-notes-heading .mx-notes-expand {display:none!important}
  .mx-shell .mx-draft {padding:10px!important}
}
@media(any-pointer:coarse) {
  .mx-shell .mly-notes-sheet :is(button,select,input:not([type=checkbox])) {min-block-size:44px!important;min-inline-size:44px}
}

.mx-shell .mx-note-editor {
  width:min(380px,100%)!important;max-height:100%!important;border:1px solid var(--mx-line);
  border-radius:4px!important;overscroll-behavior:contain;overflow-wrap:anywhere
}
.mx-shell .mx-note-editor > strong,.mx-shell .mx-draft > div:first-child {font-size:1rem!important}
.mx-shell .mx-note-editor > div {font-size:.8125rem!important;color:var(--mly-theme-muted)!important}
.mx-shell .mx-note-editor label {font-size:.875rem!important;min-width:0}
.mx-note-editor label small {display:block;text-align:end;font-size:.75rem;color:var(--mly-theme-muted);font-variant-numeric:tabular-nums}
.mx-shell :is(.mx-note-editor,.mx-draft) :is(select,textarea,button) {
  font-size:.875rem!important;box-sizing:border-box;min-height:var(--mx-target);max-width:100%;
  white-space:normal;overflow-wrap:anywhere
}
.mx-shell .mx-note-editor :is(select,textarea) {width:100%;display:block;margin-block-start:4px}
.mx-shell .mx-note-editor :focus-visible {outline:2px solid var(--mx-action);outline-offset:-2px}
.mx-shell .mx-note-save,.mx-shell .mx-note-editor fieldset > div:last-child {
  display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(100%,7rem),1fr));gap:6px
}
.mx-shell .mx-note-actions {display:contents}
.mx-shell .mx-note-scope {
  display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(100%,6rem),1fr));gap:4px!important
}
.mx-shell :is(.mx-note-scope,.mx-note-actions) button {
  font:inherit;font-size:.8125rem!important;min-height:var(--mx-target);white-space:normal!important;overflow-wrap:anywhere
}
.mx-shell .mx-note-scope button {
  border:1px solid var(--mx-line);border-radius:4px;background:transparent;color:var(--mly-theme-text);cursor:pointer
}
.mx-shell .mx-note-scope button[aria-pressed=true] {
  background:var(--mly-theme-control);color:var(--mx-action);box-shadow:inset 0 -2px currentColor;font-weight:600
}
@media(forced-colors:active){.mx-shell .mx-note-scope button[aria-pressed=true]{border-color:Highlight;text-decoration:underline}}
`;
