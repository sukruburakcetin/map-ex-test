/** Shared hover-card tokens. DOM construction stays in the imagery feature. */
export const imageryHoverCardStyles = {
  shell: { position: 'fixed', pointerEvents: 'none', maxWidth: 'calc(100vw - 16px)', padding: '0', fontWeight: '400', overflowWrap: 'anywhere', boxSizing: 'border-box', borderRadius: '8px', border: '1px solid var(--mly-theme-border, rgba(157,206,184,0.24))', background: 'var(--mly-theme-panel, rgba(14,32,28,0.96))', color: 'var(--mly-theme-text, #e8f2ed)', boxShadow: '0 2px 8px rgba(0,0,0,0.18)', fontFamily: "'Segoe UI',system-ui,sans-serif", fontSize: '12px', lineHeight: '1.4', zIndex: '2147483646', overflow: 'hidden', display: 'none' },
  creator: { display: 'flex', alignItems: 'center', gap: '6px', minWidth: '0', height: '32px', padding: '0 9px', boxSizing: 'border-box', fontSize: '12px', fontWeight: '600', color: 'var(--mly-theme-text, #e8f2ed)' },
  name: { minWidth: '0', unicodeBidi: 'isolate', fontWeight: '600', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  date: { marginInlineStart: 'auto', flexShrink: '0', maxWidth: '58%', color: 'var(--mly-theme-muted, #aec7bb)', fontWeight: '400', fontSize: '12px', fontVariantNumeric: 'tabular-nums' },
  preview: { width: '100%', height: 'var(--mly-preview-height, 120px)', textAlign: 'center', overflow: 'hidden', background: 'var(--mly-theme-input, #1c3930)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--mly-theme-muted, #aec7bb)', fontSize: '12px' },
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
