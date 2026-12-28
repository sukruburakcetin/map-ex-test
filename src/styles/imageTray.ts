import type { CSSProperties } from "react";
export const nearbyContainer: CSSProperties = {
  position: "absolute",
  height: "auto",
  boxSizing: "border-box",
  bottom: 0,
  left: 0,
  right: 0,
  zIndex: 999999990,
  background: "var(--mly-theme-panel, rgba(12,12,12,0.92))",
  backdropFilter: "none",
  borderTop: "1px solid var(--mly-theme-border, rgba(255,255,255,0.1))",
  padding: "6px 8px",
  display: "flex",
  flexDirection: "column",
  gap: "4px",
  animation: "nearbySlideUp 0.2s ease-out",
};
export const responsiveCss = `
                            .mapillary-image-tray { --tray-image-height:104px; --nearby-caption-height:18px; --tray-card-width:clamp(140px,25vw,220px); }
                            @media(max-width:600px),(max-height:500px) { .mapillary-image-tray { --tray-image-height:76px; --tray-card-width:160px; } }

                             .mapillary-image-tray button:focus-visible { outline:2px solid var(--mly-theme-accent, #05a056); outline-offset:-2px; }
                            .mapillary-image-tray :is(.mapillary-nearby-card,.mapillary-associated-card):focus-visible {
                                outline: 3px double white; outline-offset: -4px; border-color: black !important;
                            }
                            .mapillary-image-tray [role=tab][aria-selected=true] { box-shadow: inset 0 -2px currentColor; }
                            @media (hover:hover) {
                                .mapillary-image-tray :is(.mapillary-nearby-card,.mapillary-associated-card):hover { border-color: var(--mly-theme-accent,#53dc9b) !important; }
                            }
                            @media (prefers-reduced-motion:reduce) { .mapillary-image-tray { animation:none !important; } }
                            @media (forced-colors:active) { .mapillary-image-tray button:focus-visible { outline-color:Highlight !important; } }
                            @media (hover:hover) and (prefers-reduced-motion:no-preference) {
                                .mapillary-nearby-card img, .mx-object-hover { transition: transform 0.12s; }
                                .mapillary-nearby-card:hover img, .mapillary-associated-card:hover .mx-object-hover { transform: scale(1.04); }
                            }
  .mapillary-image-tray { container: mx-filmstrip / inline-size; max-height:100%; overflow-y:auto }
  .mx-film:not([hidden]) { display:flex; align-items:stretch; gap:3px }
  .mx-film > div {
    flex:1 1 auto!important; min-width:0;
    --tray-image-height:92px; --nearby-caption-height:22px; --tray-card-width:min(100%,172px);
    font-variant-numeric:tabular-nums;
  }
  .mx-film .mx-film-edge { flex:none; display:grid; place-items:center; width:var(--mx-target,32px);
    padding:0; border:0; background:none; color:var(--mly-theme-text); cursor:pointer; border-radius:4px }
  .mx-film .mx-film-edge[aria-disabled=true] {opacity:.38;cursor:default}
  .mx-film .mx-film-edge[aria-disabled=false]:hover {background:var(--mly-theme-control);color:var(--mly-theme-accent)}
  .mx-film:dir(rtl) svg {transform:scaleX(-1)}
  .mx-film :is(.mapillary-nearby-card,.mapillary-associated-card) { border:0!important; border-radius:4px!important }
  .mx-film :is(.mapillary-nearby-card,.mapillary-associated-card) > span:last-child {font-size:.75rem!important;background:transparent!important}
  .mx-film :is(.mapillary-nearby-card,.mapillary-associated-card) > span:last-child span:last-child {max-width:100%;overflow:hidden;text-overflow:ellipsis}
  .mx-film :is(.mapillary-nearby-card,.mapillary-associated-card) img[hidden] {display:none!important}
  .mx-film :is(.mapillary-nearby-card,.mapillary-associated-card)[aria-current=true]::after {
    content:"✓"; position:absolute; z-index:2; inset:0; text-align:end; padding:3px 5px;
    border:2px solid var(--mly-theme-accent); border-radius:inherit; color:white;
    font:bold 15px system-ui; text-shadow:0 1px 2px black; pointer-events:none
  }
  .mx-film :is(.mapillary-nearby-card,.mapillary-associated-card)[aria-current=true]::before {
    content:""; position:absolute; inset-block-start:0; inset-inline-end:0;
    background:#10191e; width:25px; height:25px; border-end-start-radius:5px; z-index:1
  }
  .mx-film :is(.mapillary-nearby-card,.mapillary-associated-card)[aria-current=true] {background:var(--mly-theme-selected)!important}
  .mx-film :is(.mapillary-nearby-card,.mapillary-associated-card):focus-visible {outline:2px dashed var(--mly-theme-text)!important;outline-offset:-4px!important}
  .mx-film :is(.mapillary-nearby-card,.mapillary-associated-card) > span:first-child {position:relative}
  .mx-film :is(.mapillary-nearby-card,.mapillary-associated-card):focus-visible > span:first-child::after {
    content:""; position:absolute; inset:4px; pointer-events:none; z-index:3;
    outline:2px dashed var(--mly-theme-text); outline-offset:-2px;
    box-shadow:inset 0 0 0 2px var(--mly-theme-panel)
  }
  @media (forced-colors:active) {
    .mx-film :is(.mapillary-nearby-card,.mapillary-associated-card):focus-visible > span:first-child::after {outline-color:Highlight}
  }
  @container mx-filmstrip (width < 480px) {
    .mx-film > div {--tray-image-height:76px;--tray-card-width:min(100%,134px)}
    .mx-film :is(.mapillary-nearby-card,.mapillary-associated-card) > span:last-child span:first-child {display:none}
    .mx-film :is(.mapillary-nearby-card,.mapillary-associated-card) > span:last-child span:last-child {margin-inline:auto!important}
  }
  @container mx-filmstrip (width < 230px) { .mx-film .mx-film-edge {display:none} }
  .mx-object-hover { display:block; position:relative }
  .mx-object-photo { container-type:size; direction:ltr }
  .mapillary-nearby-card img:not([hidden]) + .mx-missing-photo {display:none}
  .mx-missing-photo { padding:4px; box-sizing:border-box; text-align:center; overflow-wrap:anywhere; display:grid; place-items:center; height:100%; font-size:.75rem; white-space:normal }
  .mx-object-zoom { margin-inline-start:auto; display:grid; place-items:center; cursor:pointer; background:none;
    border:0; color:var(--mly-theme-text); min-width:var(--mx-target,32px); min-height:var(--mx-target,32px) }
  .mx-object-zoom:hover {color:var(--mly-theme-accent)}
  .mx-film-header {position:sticky;top:0;z-index:3;background:var(--mly-theme-panel)!important}
  .mx-film-header button {min-block-size:var(--mx-target,32px);box-sizing:border-box}
  .mx-film-header button:last-child:not([role=tab]) {min-inline-size:var(--mx-target,32px)}
  .mx-film-header > [role=tablist] {flex:1 1 0;min-width:0}
  .mx-film-header [role=tab] {white-space:normal;overflow-wrap:anywhere;min-inline-size:0}
  @container mx-filmstrip (width < 480px) {
    .mx-film-header {gap:2px!important}
    .mx-film-header > [role=tablist] {display:grid!important;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:2px!important}
    .mx-film-header [role=tab] {padding:2px!important;line-height:1.2}
    .mx-film-header > button:not(:last-child) {max-inline-size:32%;white-space:normal;overflow-wrap:anywhere}
  }
  @container mx (height < 340px) {
    .mapillary-image-tray {padding:2px 5px!important;gap:2px!important}
    .mx-film > div {--tray-image-height:64px;--nearby-caption-height:18px;--tray-card-width:min(100%,114px)}
    .mx-film:not([hidden]) {gap:2px}
  }
  @media (forced-colors:active) {
    .mapillary-image-tray .mx-film button:focus-visible {outline:2px dashed Highlight!important;outline-offset:-4px!important}
    .mapillary-image-tray [role=tab][aria-selected=true] {text-decoration:underline;text-underline-offset:3px}
    .mapillary-image-tray .mx-film button[aria-current=true]::after {border-color:Highlight;color:HighlightText}
    .mapillary-image-tray .mx-film button[aria-current=true]::before {background:Highlight}
  }
  @keyframes nearbySlideUp {
                                from { transform: translateY(100%); opacity: 0; }
                                to   { transform: translateY(0);    opacity: 1; }
                            }
                        `;
export const header: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 6,
  minHeight: 24,
  flexShrink: 0,
  fontSize: 11,
  lineHeight: 1.3,
  color: "var(--mly-theme-text, #e1eee5)",
  background: "var(--mly-theme-input, #14251e)",
  borderRadius: 5,
  paddingInline: 4,
};
export const nearbyHeader: CSSProperties = {
  ...header,
  flexWrap: "wrap",
  rowGap: 3,
  background: "transparent",
  minHeight: 22,
  paddingInline: 1,
};
export const nearbyTitle: CSSProperties = {
  fontSize: 11,
  overflowWrap: "anywhere",
  fontWeight: 600,
  color: "var(--mly-theme-accent, #8bdbb7)",
};
export const tabs: CSSProperties = { display: "flex", flexWrap: "wrap", gap: 4, maxWidth: "100%" };
/** Apply the active-tab color without changing button geometry. */
export function tab(selected: boolean): CSSProperties {
  return {
    background: "none",
    border: 0,
    color: selected ? "var(--mly-theme-accent, #8bdbb7)" : "var(--mly-theme-muted, #bbb)",
    fontSize: 11,
    padding: "4px",
    cursor: "pointer",
  };
}
export const searchMore: CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  padding: "2px 5px",
  border: "1px solid var(--mly-theme-border, #648b73)",
  borderRadius: 4,
  background: "var(--mly-theme-control, #214233)",
  color: "var(--mly-theme-text, #e1eee5)",
  cursor: "pointer",
};
export const close: CSSProperties = {
  marginInlineStart: "auto",
  display: "grid",
  placeItems: "center",
  flexShrink: 0,
  width: 24,
  height: 24,
  background: "var(--mly-theme-control, #214233)",
  border: "1px solid var(--mly-theme-border, #648b73)",
  borderRadius: 4,
  color: "var(--mly-theme-text, #e1eee5)",
  cursor: "pointer",
  fontSize: 13,
  padding: 0,
  lineHeight: 1,
};
export const nearbyClose: CSSProperties = {
  ...close,
  height: 24,
  background: "transparent",
  borderColor: "transparent",
  fontSize: 12,
};
/** Hide the nearby panel without unmounting its scroll container. */
export function nearbyRow(hidden: boolean): CSSProperties {
  return {
    display: hidden ? "none" : "flex",
    flex: "0 0 auto",
    boxSizing: "border-box",
    // Reserve space for the card border and a native horizontal scrollbar in either tab.
    height: "calc(var(--tray-image-height) + 18px)",
    alignItems: "flex-start",
    overflowY: "hidden",
    gap: "5px",
    overflowX: "auto",
    scrollSnapType: "x mandatory",
    scrollbarWidth: "thin",
    scrollbarColor: "var(--mly-theme-border, rgba(255,255,255,0.2)) transparent",
    paddingBottom: "4px",
  };
}
export const nearbyLoading: CSSProperties = {
  alignSelf: "center",
  overflowWrap: "anywhere",
  fontSize: ".8125rem",
  padding: 8,
  color: "var(--mly-theme-muted, #b5ccbf)",
};
/** Highlight the pending capture while the current viewer image is unchanged. */
export function nearbyCard(isCurrent: boolean): CSSProperties {
  return {
    padding: 0,
    font: "inherit",
    textAlign: "start",
    background: "transparent",
    flex: "0 0 auto",
    width: "var(--tray-card-width)",
    boxSizing: "border-box",
    scrollSnapAlign: "start",
    cursor: "pointer",
    borderRadius: "5px",
    overflow: "hidden",
    border: isCurrent ? "2px solid var(--mly-theme-accent, #05a056)" : "2px solid var(--mly-theme-border, #648b73)",
    position: "relative",
  };
}
export const nearbyPhoto: CSSProperties = {
  display: "block",
  height: "calc(var(--tray-image-height) - var(--nearby-caption-height))",
  background: "var(--mly-theme-input, #14251e)",
  overflow: "hidden",
};
export const nearbyThumbnail: CSSProperties = {
  width: "100%",
  height: "100%",
  objectFit: "cover",
  display: "block",
};
export const caption: CSSProperties = {
  height: "var(--nearby-caption-height)",
  display: "flex",
  alignItems: "center",
  gap: 6,
  boxSizing: "border-box",
  background: "var(--mly-theme-control, #214233)",
  padding: "2px 5px",
  fontSize: 10,
  color: "var(--mly-theme-text, #e1eee5)",
  lineHeight: 1.3,
};
export const creator: CSSProperties = {
  minWidth: 0,
  fontWeight: 600,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};
export const captureDate: CSSProperties = {
  marginInlineStart: "auto",
  flexShrink: 0,
  whiteSpace: "nowrap",
  color: "var(--mly-theme-muted, #b5ccbf)",
};
export const associatedStatus: CSSProperties = { ...nearbyLoading, alignSelf: "center" };
/** Share the tray card geometry with Nearby while retaining native button behavior. */
export function associatedCard(selected: boolean): CSSProperties {
  return {
    ...nearbyCard(selected),
    padding: 0,
    background: "var(--mly-theme-control, #214233)",
    textAlign: "start",
  };
}
export const associatedPreview: CSSProperties = {
  ...nearbyPhoto,
  display: "block",
  position: "relative",
};
/** Size the photo and outline in the same coordinates. Leave context around large boxes. */
export function associatedImageFrame(ratio:number, box?: {x:number;y:number;width:number;height:number}): CSSProperties {
  if (!ratio) return {display:"block",width:"100%",lineHeight:0};
  const fit = 100;
  const width = box
    ? `min(${Math.max(100,Math.min(300,72/box.width))}cqw, ${ratio*Math.max(100,Math.min(300,72/box.height))}cqh)`
    : `min(${fit}cqw, ${ratio*fit}cqh)`;
  // For a smaller image both limits coincide at the centre. Otherwise clamp to its edges.
  const shift = (center:number,unit:string) =>
    `clamp(min(-50%, calc(50${unit} - 100%)), ${-100*center}%, max(-50%, -50${unit}))`;
  return {
    position:"absolute",left:"50%",top:"50%",width,lineHeight:0,
    transform:`translate(${shift(box ? box.x+box.width/2 : .5,"cqw")}, ${shift(box ? box.y+box.height/2 : .5,"cqh")})`
  };
}
export const associatedThumbnail: CSSProperties = {
  width: "100%",
  height: "auto",
  display: "block",
};
export const detectionOutline: CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  pointerEvents: "none",
};
