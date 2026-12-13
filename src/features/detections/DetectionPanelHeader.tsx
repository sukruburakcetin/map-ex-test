/** @jsx jsx */
import { React, jsx } from 'jimu-core';
import { useWidgetLocale } from '../../i18n/WidgetLocale';

interface Props {
  children: React.ReactNode;
  onClose(): void;
  inset: number;
}

/** Keep the dismiss action beside the title, even when the summary wraps. */
export function DetectionPanelHeader({children,onClose,inset}: Props) {
  const {t} = useWidgetLocale();
  const label = t('featureCloseDisplay');
  return <div className="mly-detection-header" style={{
    display:'flex', alignItems:'center', gap:6, flexShrink:0,
    position:'sticky', top:-inset, zIndex:2, background:'inherit',
    marginTop:-inset, paddingTop:inset, paddingBottom:2
  }}>
    <style>{`
      :is(.mly-category-menu,.mly-detection-display-menu) {
        --mly-dialog-focus:var(--mly-theme-accent,#b4f3ca);
        color-scheme:var(--mly-theme-color-scheme,dark);
        font-variant-numeric:tabular-nums;
      }
      :is(.mly-category-menu,.mly-detection-display-menu) .mly-detection-header {
        border-bottom:1px solid var(--mly-theme-border,#648b73);
        padding-bottom:6px!important;
      }
      :is(.mly-category-menu,.mly-detection-display-menu) .mly-detection-header strong {
        font-size:13px; font-weight:650; line-height:1.35;
      }
      :is(.mly-category-menu,.mly-detection-display-menu) :is(input,select,button):focus-visible {
        outline:2px solid var(--mly-dialog-focus); outline-offset:-2px;
      }
      @media (forced-colors:active) {
        :is(.mly-category-menu,.mly-detection-display-menu) { --mly-dialog-focus:Highlight; }
      }
      .mly-detection-header .mly-panel-close {
        display:grid; place-items:center; flex:none; width:28px; height:28px;
        padding:0!important; border:0; border-radius:6px; color:inherit;
        background:transparent; cursor:pointer; margin-block:-3px
      }
      .mly-detection-header .mly-panel-close:hover {
        background:var(--mly-theme-selected,#286744)
      }
      .mly-detection-header .mly-panel-close:focus-visible {
        outline:2px solid currentColor; outline-offset:1px
      }
      @media (pointer:coarse),(max-width:600px) {
        :is(.mly-category-menu,.mly-detection-display-menu) {
        --mly-dialog-focus:var(--mly-theme-accent,#b4f3ca);
        color-scheme:var(--mly-theme-color-scheme,dark);
        font-variant-numeric:tabular-nums;
      }
      :is(.mly-category-menu,.mly-detection-display-menu) .mly-detection-header {
        border-bottom:1px solid var(--mly-theme-border,#648b73);
        padding-bottom:6px!important;
      }
      :is(.mly-category-menu,.mly-detection-display-menu) .mly-detection-header strong {
        font-size:13px; font-weight:650; line-height:1.35;
      }
      :is(.mly-category-menu,.mly-detection-display-menu) :is(input,select,button):focus-visible {
        outline:2px solid var(--mly-dialog-focus); outline-offset:-2px;
      }
      @media (forced-colors:active) {
        :is(.mly-category-menu,.mly-detection-display-menu) { --mly-dialog-focus:Highlight; }
      }
      .mly-detection-header .mly-panel-close {width:44px;height:44px;margin-block:0}
      }
    `}</style>
    <div style={{flex:1,minWidth:0,overflowWrap:'anywhere'}}>{children}</div>
    <button type="button" className="mly-panel-close" aria-label={label} title={label} onClick={onClose}>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"
        stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
        <path d="M3.5 3.5l9 9m0-9l-9 9"/>
      </svg>
    </button>
  </div>;
}
