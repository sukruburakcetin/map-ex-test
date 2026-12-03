import type { CSSProperties } from "react";

export const overlay: CSSProperties = {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    background: "#000",
    zIndex: 9999,
    display: "flex",
    flexDirection: "column",
    containerType: "size",
    containerName: "mly-viewer-pane"
};

export const getMinimapContainerStyle = (showMinimap: boolean): CSSProperties => ({
    position: 'absolute',
    bottom: '30px',
    left: '30px',
    width: '330px',
    height: '220px',
    background: "rgba(20, 20, 20, 0.4)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    border: "1px solid rgba(255, 255, 255, 0.15)",
    borderRadius: "5px",
    overflow: "hidden",
    boxShadow: `
        0 8px 32px 0 rgba(0, 0, 0, 0.6),
        inset 0 0 0 1px rgba(255, 255, 255, 0.05)
    `,
    zIndex: 10001,
    visibility: showMinimap ? 'visible' : 'hidden',
    opacity: showMinimap ? 1 : 0,
    pointerEvents: showMinimap ? 'auto' : 'none',
    transition: "all 0.4s cubic-bezier(0.165, 0.84, 0.44, 1)",
    transform: showMinimap ? 'translateY(0) scale(1)' : 'translateY(20px) scale(0.95)',
});

export const responsiveCss = `
          .mly-map-expand-corner, .mly-map-collapse-chevron { display: none; }
          .mly-fullscreen-imagery { display: contents; }
          .mly-fullscreen-viewer:not(.mly-minimap-expanded) .mly-fullscreen-map-header { display: none; }
          .mly-fullscreen-viewer.mly-minimap-expanded .minimap-container {
            width: min(420px, calc(100% - 24px)) !important; max-width: 420px !important;
            height: min(280px, 42dvh) !important;
          }
          .mly-fullscreen-viewer.mly-minimap-expanded .minimap-container { --mly-map-header-height: 36px; }
          .mly-fullscreen-viewer.mly-minimap-expanded .mly-fullscreen-map-viewport {
            height: calc(100% - var(--mly-map-header-height)) !important;
            margin-top: var(--mly-map-header-height) !important;
          }
          .mly-fullscreen-viewer .mly-fullscreen-map-header {
            align-items: center;
            gap: 5px;
            height: var(--mly-map-header-height) !important;
            padding-block: 0 !important;
            font-variant-numeric: tabular-nums;
          }
          .mly-fullscreen-viewer.mly-minimap-expanded .mly-fullscreen-map-header { display: flex; }
          .mly-fullscreen-map-address { flex: 1 1 auto; min-width: 0; }
          .mly-fullscreen-map-coordinates { flex: 0 0 auto; white-space: nowrap; }
          .mly-fullscreen-viewer:not(.mly-minimap-expanded) .minimap-container > .mly-fullscreen-map-expand {
            top: 0 !important;
            right: 0 !important;
            width: 44px !important;
            height: 44px !important;
            justify-content: flex-end !important;
            align-items: flex-start !important;
            padding: 3px 3px 0 0 !important;
            box-sizing: border-box;
            border: 0 !important;
            border-radius: 0 !important;
            background: transparent !important;
            color: var(--mly-theme-text, #edf7f0) !important;
          }
          .mly-fullscreen-viewer:not(.mly-minimap-expanded) .mly-fullscreen-map-expand::before {
            content: "";
            position: absolute;
            top: 0;
            right: 0;
            width: 32px;
            height: 32px;
            background: var(--mly-theme-panel, #14251d);
            clip-path: polygon(0 0, 100% 0, 100% 100%);
            pointer-events: none;
          }
          .mly-fullscreen-viewer:not(.mly-minimap-expanded) .mly-fullscreen-map-expand:focus-visible {
            outline: 2px solid var(--mly-theme-accent, #edf7f0);
            outline-offset: -3px;
          }
          .mly-fullscreen-viewer:not(.mly-minimap-expanded) .mly-map-expand-standard { display: none; }
          .mly-fullscreen-viewer:not(.mly-minimap-expanded) .mly-map-expand-corner {
            display: block;
            position: relative;
            width: 12px;
            height: 12px;
            pointer-events: none;
          }
          .mly-fullscreen-viewer.mly-minimap-expanded .mly-fullscreen-map-header {
            padding-right: 44px !important;
          }
          .mly-fullscreen-viewer.mly-minimap-expanded .mly-fullscreen-map-expand {
            top: 0 !important;
            right: 0 !important;
            width: 38px !important;
            height: var(--mly-map-header-height) !important;
            border: 0 !important;
            border-left: 1px solid var(--mly-theme-border, #ffffff45) !important;
            border-radius: 0 !important;
            background: transparent !important;
            color: var(--mly-theme-text, #edf7f0) !important;
          }
          .mly-fullscreen-viewer.mly-minimap-expanded .mly-map-collapse-standard { display: none; }
          .mly-fullscreen-viewer.mly-minimap-expanded .mly-map-collapse-chevron { display: block; }
          .mly-fullscreen-viewer.mly-minimap-expanded .mly-fullscreen-map-expand:focus-visible {
            outline: 2px solid var(--mly-theme-accent, #edf7f0);
            outline-offset: -3px;
          }
          .mly-fullscreen-viewer.mly-minimap-expanded .glass-image-utility-panel, .mly-fullscreen-viewer.mly-minimap-expanded .mly-fullscreen-location { display: none !important; }
          .mly-fullscreen-location { position: absolute; top: 12px; right: 12px; max-width: 200px; z-index: 10002; padding: 5px 7px; border-radius: 6px; background: var(--mly-theme-chrome, #14251ddd); color: var(--mly-theme-text, #e2ece7); font-size: 10px; }
          .mly-fullscreen-location button { padding: 3px 0; background: none; border: 0; color: var(--mly-theme-muted, #bdd8c8); cursor: pointer; font: inherit; }
          /* Keep mobile perspective navigation clear of widget overlays. */
          @media (max-width: 768px) {
            .mly-fullscreen-viewer .minimap-container {
              top: calc(90px + env(safe-area-inset-top, 0px)) !important;
              bottom: auto !important; left: calc(8px + env(safe-area-inset-left, 0px)) !important;
              width: min(30vw, 112px) !important; max-width: 112px !important;
              height: 78px !important; border-radius: 8px !important;
            }
            .mly-fullscreen-viewer .glass-image-utility-panel {
              top: calc(178px + env(safe-area-inset-top, 0px)) !important;
              bottom: auto !important; right: auto !important;
              left: calc(8px + env(safe-area-inset-left, 0px)) !important;
              padding: 3px !important; gap: 3px !important;
              border-radius: 9px !important; background: var(--mly-theme-chrome, rgba(20, 27, 24, 0.48)) !important;
              box-shadow: 0 2px 8px #0003 !important;
            }
            .mly-fullscreen-viewer .mapillary-point-cloud-mode > div[role="group"] {
              left: calc(100% + 6px) !important; right: auto !important;
              top: 0 !important; bottom: auto !important;
            }
            .mly-fullscreen-viewer .glass-image-utility-panel .utility-button {
              width: 24px !important; height: 24px !important;
            }
            .mly-fullscreen-viewer .glass-image-utility-panel .utility-button svg {
              width: 14px !important; height: 14px !important;
            }
          }
          @media (max-width: 768px) and (max-height: 440px) {
            .mly-fullscreen-viewer .minimap-container {
              top: calc(78px + env(safe-area-inset-top, 0px)) !important;
              width: 96px !important; height: 64px !important;
            }
            .mly-fullscreen-viewer .glass-image-utility-panel {
              top: calc(78px + env(safe-area-inset-top, 0px)) !important;
              left: calc(114px + env(safe-area-inset-left, 0px)) !important;
            }
          }
          @media (max-width: 768px) {
            .mly-fullscreen-viewer {
              --mly-fullscreen-left: calc(8px + env(safe-area-inset-left, 0px));
              --mly-fullscreen-gap: 8px;
              --mly-fullscreen-rail-height: 34px;
              --mly-fullscreen-thumbnail-width: min(144px, 38vw);
              --mly-fullscreen-thumbnail-right: calc(var(--mly-fullscreen-left) + var(--mly-fullscreen-thumbnail-width) + 2px);
            }
            .mly-fullscreen-viewer .mly-fullscreen-location { display: none; }
            .mly-fullscreen-viewer.mly-minimap-expanded .minimap-container {
              top: var(--mly-expanded-minimap-top, calc(48px + env(safe-area-inset-top, 0px))) !important;
              left: 0 !important;
              right: 0 !important;
              margin-inline: auto;
              width: min(420px, calc(100% - 24px - 2 * max(env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px)))) !important;
              max-width: none !important;
              --mly-map-header-height: 32px;
            }
            .mly-fullscreen-viewer:not(.mly-minimap-expanded) [data-has-image-coordinates="true"] > .mly-fullscreen-map-viewport {
              height: calc(100% - var(--mly-map-header-height)) !important;
              margin-top: var(--mly-map-header-height) !important;
            }
            .mly-fullscreen-viewer:not(.mly-minimap-expanded) .minimap-container {
              top: calc(8px + env(safe-area-inset-top, 0px) + var(--mly-fullscreen-rail-height) + var(--mly-fullscreen-gap)) !important;
              left: var(--mly-fullscreen-left) !important;
              width: var(--mly-fullscreen-thumbnail-width) !important;
              max-width: none !important;
              height: 112px !important;
            }
            .mly-fullscreen-viewer:not(.mly-minimap-expanded) .minimap-container[data-has-image-coordinates="true"] {
              --mly-map-header-height: 24px;
              height: 136px !important;
            }
            .mly-fullscreen-viewer:not(.mly-minimap-expanded) .mly-fullscreen-map-header {
              display: flex;
              gap: 3px;
              padding-inline: 5px !important;
            }
            .mly-fullscreen-viewer:not(.mly-minimap-expanded) .mly-fullscreen-map-address {
              font-size: 9px;
            }
            .mly-fullscreen-viewer:not(.mly-minimap-expanded) .mly-fullscreen-map-coordinates {
              font-size: 8.5px;
            }
            .mly-fullscreen-viewer:not(.mly-minimap-expanded) [data-has-image-coordinates="true"] > .mly-fullscreen-map-expand {
              top: calc(var(--mly-map-header-height) + 3px) !important;
            }
            .mly-fullscreen-viewer.mly-minimap-visible:not(.mly-minimap-expanded) .mapillary-sequence-container {
              --mly-playback-left: calc(var(--mly-fullscreen-thumbnail-right) + var(--mly-fullscreen-gap));
              --mly-playback-right: calc(var(--mly-fullscreen-gap) + env(safe-area-inset-right, 0px));
              left: var(--mly-playback-left);
              right: var(--mly-playback-right);
              width: auto;
            }
            .mly-fullscreen-viewer:not(.mly-minimap-expanded) .minimap-container[data-has-image-coordinates="true"] {
              --mly-map-header-height: 20px;
              height: 132px !important;
            }
            .mly-fullscreen-viewer:not(.mly-minimap-expanded) .minimap-container .mly-fullscreen-map-header {
              gap: 3px;
              padding-inline: 5px !important;
              -webkit-text-size-adjust: 100%;
              text-size-adjust: 100%;
            }
            .mly-fullscreen-viewer:not(.mly-minimap-expanded) .minimap-container .mly-fullscreen-map-address {
              font-size: 8px !important;
              line-height: 1.2;
            }
            .mly-fullscreen-viewer:not(.mly-minimap-expanded) .minimap-container .mly-fullscreen-map-coordinates {
              font-size: 7.5px !important;
              line-height: 1.2;
            }
            .mly-fullscreen-viewer:not(.mly-minimap-expanded) .minimap-container[data-has-image-coordinates="true"] > .mly-fullscreen-map-expand {
              top: var(--mly-map-header-height) !important;
            }
          }
        `;
export const locationTitle: CSSProperties = {
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};
export const minimapHeader: CSSProperties = {
  position: "absolute",
  top: 0,
  left: 0,
  right: 0,
  height: 36,
  padding: "3px 36px 3px 8px",
  boxSizing: "border-box",
  background: "var(--mly-theme-panel, #14251d)",
  color: "var(--mly-theme-text, #e2ece7)",
  fontSize: 10,
};
export const coordinatesButton: CSSProperties = {
  padding: 0,
  border: 0,
  background: "none",
  color: "var(--mly-theme-muted, #bdd8c8)",
  font: "inherit",
  cursor: "pointer",
};
/** Reserve space for the expanded header outside the ArcGIS-owned viewport. */
export function minimapViewport(
  minimapExpanded: boolean | undefined,
): CSSProperties {
  return {
    width: "100%",
    height: minimapExpanded ? "calc(100% - 36px)" : "100%",
    marginTop: minimapExpanded ? 36 : 0,
  };
}
export const expandButton: CSSProperties = {
  position: "absolute",
  top: 3,
  right: 3,
  zIndex: 10002,
  width: 26,
  height: 26,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  border: "1px solid var(--mly-theme-border, #ffffff45)",
  borderRadius: 4,
  background: "var(--mly-theme-chrome, #17251ede)",
  color: "var(--mly-theme-text, #edf7f0)",
  cursor: "pointer",
};

export const fullscreenControlRailCss = `
          .glass-control-panel.mly-control-rail.mly-fullscreen-controls {
            top: calc(8px + env(safe-area-inset-top, 0px));
            left: calc(8px + env(safe-area-inset-left, 0px));
            max-height: calc(100% - 16px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) !important;
          }
          @media (max-width: 768px) {
            .glass-control-panel.mly-control-rail.mly-fullscreen-controls {
              --mly-rail-target: 28px;
              --mly-rail-height: 28px;
              flex-direction: row;
              width: max-content;
              height: var(--mly-fullscreen-rail-height);
            }
            .mly-fullscreen-controls > .mly-rail-divider {
              width: 1px;
              height: 18px;
              margin: 0 2px;
            }
          }
        `;
