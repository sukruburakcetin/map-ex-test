/** Shared hover-card tokens. DOM construction stays in the imagery feature. */
export const imageryHoverCardStyles = {
  shell: { position: 'fixed', pointerEvents: 'none', maxWidth: 'calc(100vw - 16px)', padding: '10px', fontWeight: '400', overflowWrap: 'anywhere', boxSizing: 'border-box', borderRadius: '10px', border: '1px solid var(--mly-theme-border, rgba(157,206,184,0.24))', background: 'var(--mly-theme-panel, rgba(14,32,28,0.96))', color: 'var(--mly-theme-text, #e8f2ed)', boxShadow: '0 4px 16px rgba(0,0,0,0.22)', fontFamily: "'Segoe UI',system-ui,sans-serif", fontSize: '12px', lineHeight: '1.4', zIndex: '2147483646', overflow: 'hidden', display: 'none' },
  creator: { display: 'flex', alignItems: 'center', gap: '7px', minWidth: '0', fontSize: '13px', fontWeight: '600', color: 'var(--mly-theme-text, #e8f2ed)' },
  name: { minWidth: '0', unicodeBidi: 'isolate', fontWeight: '600', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  date: { display: 'flex', gap: '7px', alignItems: 'center', color: 'var(--mly-theme-muted, #aec7bb)', marginTop: '3px', fontSize: '12px', fontVariantNumeric: 'tabular-nums' },
  preview: { width: '100%', height: 'var(--mly-preview-height, 120px)', marginTop: '8px', borderRadius: '6px', textAlign: 'center', overflow: 'hidden', background: 'var(--mly-theme-input, #1c3930)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--mly-theme-muted, #aec7bb)', fontSize: '12px' },
  image: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },
} as const;

/** Initial hidden tooltip shell; rich hover-card styling is applied by the existing imagery renderer. */
export const imageryTooltipStyle = {
  position: "fixed",
  pointerEvents: "none",
  background: "rgba(0,0,0,0.7)",
  color: "#fff",
  padding: "4px 8px",
  borderRadius: "4px",
  zIndex: 999,
  fontSize: "11px",
  display: "none",
  maxWidth: "250px",
} as const;
