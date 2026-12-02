import type { CSSProperties } from "react";
export const container: CSSProperties = {
  position: "absolute",
  height: "var(--tray-height)",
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
export const nearbyContainer: CSSProperties = { ...container, height: "auto" };
export const responsiveCss = `
                            .mapillary-image-tray { --tray-height:176px; --tray-image-height:104px; --nearby-caption-height:18px; --tray-card-width:clamp(140px,25vw,220px); }
                            @media(max-width:600px),(max-height:500px) { .mapillary-image-tray { --tray-height:148px; --tray-image-height:76px; --tray-card-width:160px; } }

                            .mapillary-nearby-card img, .mapillary-associated-image-frame { transition: transform 0.12s; }
                            @media (hover:hover) and (prefers-reduced-motion:no-preference) {
                                .mapillary-nearby-card:hover img, .mapillary-associated-card:hover .mapillary-associated-image-frame { transform: scale(1.04); }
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
  fontSize: "9px",
  color: "var(--mly-theme-text, #e1eee5)",
  background: "var(--mly-theme-input, #14251e)",
  borderRadius: 5,
  paddingInline: 4,
};
export const nearbyHeader: CSSProperties = {
  ...header,
  background: "transparent",
  minHeight: 22,
  paddingInline: 1,
};
export const nearbyTitle: CSSProperties = {
  fontSize: 10,
  fontWeight: 600,
  color: "var(--mly-theme-accent, #8bdbb7)",
};
export const tabs: CSSProperties = { display: "flex", gap: 8 };
/** Apply the active-tab color without changing button geometry. */
export function tab(selected: boolean): CSSProperties {
  return {
    background: "none",
    border: 0,
    color: selected ? "var(--mly-theme-accent, #8bdbb7)" : "var(--mly-theme-muted, #bbb)",
    padding: "6px",
    cursor: "pointer",
  };
}
export const searchMore: CSSProperties = {
  fontSize: 9,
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
  height: 22,
  background: "transparent",
  borderColor: "transparent",
  fontSize: 12,
};
/** Hide the nearby panel without unmounting its scroll container. */
export function nearbyRow(hidden: boolean): CSSProperties {
  return {
    display: hidden ? "none" : "flex",
    flex: "0 1 auto",
    minHeight: 0,
    alignItems: "flex-start",
    overflowY: "hidden",
    gap: "5px",
    overflowX: "auto",
    scrollSnapType: "x mandatory",
    scrollbarWidth: "thin",
    scrollbarColor: "var(--mly-theme-border, rgba(255,255,255,0.2)) transparent",
    paddingBottom: "6px",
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
    flex: "0 0 auto",
    width: "var(--tray-card-width)",
    scrollSnapAlign: "start",
    cursor: "pointer",
    borderRadius: "5px",
    overflow: "hidden",
    border: isCurrent ? "2px solid var(--mly-theme-accent, #05a056)" : "2px solid var(--mly-theme-border, #648b73)",
    position: "relative",
  };
}
export const nearbyPhoto: CSSProperties = {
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
/** Hide the associated panel without discarding its scroll position. */
export function associatedRow(visible: boolean): CSSProperties {
  return {
    display: visible ? "flex" : "none",
    gap: 6,
    flex: "1 1 0",
    minHeight: 0,
    overflowX: "auto",
    overflowY: "hidden",
    alignItems: "flex-start",
    color: "var(--mly-theme-text, #ddd)",
    fontSize: 12,
  };
}
export const associatedStatus: CSSProperties = { alignSelf: "center" };
/** Mark the associated capture currently displayed in the viewer. */
export function associatedCard(selected: boolean): CSSProperties {
  return {
    flex: "0 0 auto",
    width: "var(--tray-card-width)",
    padding: 0,
    background: "var(--mly-theme-control, #182321)",
    color: "var(--mly-theme-text, #ddd)",
    border: selected ? "2px solid var(--mly-theme-accent, #05a056)" : "2px solid transparent",
    borderRadius: 5,
    overflow: "hidden",
    cursor: "pointer",
  };
}
export const associatedPreview: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  height: "var(--tray-image-height)",
  overflow: "hidden",
  background: "var(--mly-theme-panel, #0f1618)",
};
export const associatedImageFrame: CSSProperties = {
  display: "inline-block",
  position: "relative",
  lineHeight: 0,
};
export const associatedThumbnail: CSSProperties = {
  width: "auto",
  height: "auto",
  maxWidth: "var(--tray-card-width)",
  maxHeight: "var(--tray-image-height)",
  display: "block",
};
export const detectionOutline: CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  pointerEvents: "none",
};
export const associatedCaption: CSSProperties = {
  display: "block",
  padding: "3px 4px",
  height: 20,
  boxSizing: "border-box",
  fontSize: 10,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
};
