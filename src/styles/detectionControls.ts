import type { React } from 'jimu-core';
/** Action hover is transient CSS; pressed appearance belongs only to toggle state. */
const button:React.CSSProperties={boxSizing:'border-box',marginTop:0,padding:'4px 6px',width:'100%',minHeight:28,
 display:'flex',alignItems:'center',justifyContent:'center',gap:5,fontSize:11,lineHeight:1.3,fontWeight:600,
 color:'var(--mly-theme-text,#effaf4)',border:'1px solid var(--mly-theme-border,#5d8871)',borderRadius:'var(--mly-action-radius, 5px)',background:'var(--mly-theme-control,#18382b)',cursor:'pointer',
 transition:'background-color 120ms ease,border-color 120ms ease',pointerEvents:'auto'};
export const detectionExportButtonStyle:React.CSSProperties={...button};
export const detectionExportLabelStyle:React.CSSProperties={fontWeight:700,minWidth:0,overflow:'hidden',textOverflow:'ellipsis'};
export function detectionOverlayButtonStyle(active:boolean):React.CSSProperties{return {...button,background:active?'var(--mly-theme-selected,#1b4936)':button.background};}
export const detectionOverlayLabelStyle:React.CSSProperties={fontSize:11,fontWeight:700};
export function detectionLabelsButtonStyle(active:boolean):React.CSSProperties{return {...button,background:active?'var(--mly-theme-selected,#1b4936)':button.background};}
export const detectionControlsCss=`
.mly-info-panel .mly-info-more .mly-detection-export > span { white-space:normal !important; overflow-wrap:anywhere; }
.mly-detection-button[aria-pressed=true] { box-shadow:inset 3px 0 var(--mly-theme-accent,#53dc9b); }
[dir=rtl] .mly-detection-button[aria-pressed=true] { box-shadow:inset -3px 0 var(--mly-theme-accent,#53dc9b); }
.mly-detection-button > svg { flex-shrink:0; width:12px; height:12px; }
.mly-detection-button:focus-visible { outline:2px solid var(--mly-theme-accent,#53dc9b); outline-offset:-2px; }
.mly-detection-button:disabled { opacity:.55; cursor:wait; }
@media (hover:hover) and (pointer:fine) {
 .mly-info-panel .mly-detection-button:enabled:not([aria-pressed=true]):hover { background:var(--mly-theme-hover,#24533d) !important; }

}
`;
