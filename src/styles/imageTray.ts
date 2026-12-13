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
  backdropFilter: "blur(10px)",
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
                                .mapillary-nearby-card img { transition: transform 0.12s; }
                                .mapillary-nearby-card:hover img { transform: scale(1.04); }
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
  fontSize: 11,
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
/** Move the full-width photo and outline together, keeping the crop within the image. */
export function associatedImageFrame(focusY: number): CSSProperties {
  const y = Number.isFinite(focusY) ? Math.max(0, Math.min(1, focusY)) : 0.5;
  const halfPreview = `calc((${nearbyPhoto.height}) / 2)`;
  return {
    position: "absolute",
    top: "50%",
    insetInline: 0,
    lineHeight: 0,
    transform: `translateY(clamp(min(calc(${halfPreview} - 100%), -50%), ${-y * 100}%, max(calc(-1 * ${halfPreview}), -50%)))`,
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
