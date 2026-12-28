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
    border: "1px solid var(--mly-theme-border, #638974)",
    borderRadius: "8px",
    overflow: "hidden",
    boxShadow: "0 4px 16px rgba(0,0,0,.24)",
    zIndex: 10001,
    visibility: showMinimap ? 'visible' : 'hidden',
    opacity: showMinimap ? 1 : 0,
    pointerEvents: showMinimap ? 'auto' : 'none',
    transition: "opacity 0.25s ease, transform 0.25s ease",
    transform: showMinimap ? 'translateY(0) scale(1)' : 'translateY(20px) scale(0.95)',
});

export const responsiveCss = `
          /* Keep SDK controls inside the physical safe area, including RTL layouts. */
          .mly-fullscreen-viewer .mapillary-sequence-container {
            top: calc(14px + env(safe-area-inset-top, 0px));
          }
          .mly-fullscreen-viewer .mapillary-zoom-container {
            right: calc(14px + env(safe-area-inset-right, 0px));
            bottom: calc(90px + env(safe-area-inset-bottom, 0px));
          }
          .mly-fullscreen-viewer .mapillary-zoom-container.mapillary-zoom-compact {
            bottom: calc(58px + env(safe-area-inset-bottom, 0px));
          }
          .mly-fullscreen-viewer .mapillary-bearing-indicator-container {
            right: calc(10px + env(safe-area-inset-right, 0px));
            bottom: calc(34px + env(safe-area-inset-bottom, 0px));
          }
          .mly-fullscreen-viewer .mapillary-bearing-indicator-container.mapillary-bearing-compact {
            right: calc(2px + env(safe-area-inset-right, 0px));
            bottom: calc(16px + env(safe-area-inset-bottom, 0px));
          }
          @media (min-width: 769px) {
            .mly-fullscreen-viewer .minimap-container {
              left: max(30px, calc(8px + env(safe-area-inset-left, 0px))) !important;
              bottom: max(30px, calc(8px + env(safe-area-inset-bottom, 0px))) !important;
            }
            .mly-fullscreen-viewer .mly-capture-card {
              top: calc(12px + env(safe-area-inset-top, 0px));
              right: calc(12px + env(safe-area-inset-right, 0px));
            }
          }
          @media (min-width: 769px) and (max-height: 440px) {
            /* Keep the lower left corner clear of the vertical fullscreen rail. */
            .mly-fullscreen-viewer .minimap-container {
              max-height: calc(100dvh - 144px - env(safe-area-inset-top, 0px) - max(30px, 8px + env(safe-area-inset-bottom, 0px))) !important;
            }
          }
          @media (max-width: 400px) {
            .mly-fullscreen-viewer .mly-fullscreen-imagery .mapillary-sequence-container {
              --mly-playback-left: calc(116px + env(safe-area-inset-left, 0px));
              --mly-playback-right: calc(8px + env(safe-area-inset-right, 0px));
            }
          }
          .mly-mini-north { font-size: 13px; font-weight: 700; }
          .mly-fullscreen-viewer .mly-frame-summary {
            position: absolute; top: calc(12px + env(safe-area-inset-top, 0px)); left: calc(64px + env(safe-area-inset-left, 0px));
            z-index: 10002; display: flex; align-items: center; gap: 9px; box-sizing: border-box;
            max-width: calc(50% - 160px - env(safe-area-inset-left, 0px)); padding: 6px 10px; border-radius: 6px;
            background: var(--mly-theme-chrome, #14251deb); color: var(--mly-theme-text, #edf7f0);
            font: 12px/1.4 system-ui,sans-serif; white-space: nowrap; pointer-events: none;
          }
          .mly-frame-summary > * { overflow: hidden; text-overflow: ellipsis; }
          .mly-frame-summary bdi { font-weight: 600; flex-shrink: 3; }
          .mly-frame-summary [data-band]::before {
            content: ''; display: inline-block; width: 7px; height: 7px; margin-inline-end: 4px;
            border-radius: 50%; background: #8491a3;
          }
          .mly-frame-summary [data-band="good"]::before { background: #35af6d; }
          .mly-frame-summary [data-band="fair"]::before { background: #f5a623; }
          .mly-frame-summary [data-band="poor"]::before { background: #ef4356; }
          .mly-capture-card { display: contents; }
          @media (max-width: 768px) {
            .mly-fullscreen-viewer[data-idle="true"]:not(:has(:focus-visible)) .mly-capture-card > .mly-frame-summary { opacity: 0; }
          }
          .mly-frame-summary svg, .mly-fullscreen-location svg { display: none; }
          @media (min-width: 769px) {
            .mly-fullscreen-viewer.mly-minimap-expanded.mly-minimap-visible .mly-capture-card { display: none; }
            .mly-fullscreen-viewer .mly-capture-card {
              display: block; position: absolute; z-index: 10002;
              width: max-content; max-width: min(380px, calc(50% - 108px - env(safe-area-inset-right, 0px)));
              padding: 4px 10px; border-radius: 7px; box-sizing: border-box;
              color: var(--mly-theme-text, #edf7f0); background: var(--mly-theme-chrome, #14251deb);
              box-shadow: 0 2px 8px #0003; font: 12px/1.4 system-ui,sans-serif;
            }
            .mly-capture-card .mly-fullscreen-location, .mly-capture-card .mly-frame-summary {
              display: flex; align-items: center; position: static; max-width: none;
              background: transparent; padding: 3px 0; gap: 4px 10px; font-size: inherit;
              pointer-events: inherit; border-radius: 0;
            }
            .mly-capture-card .mly-fullscreen-location > div { flex: 1; min-width: 0; font-weight: 600; }
            .mly-capture-card .mly-fullscreen-location button {
              white-space: nowrap; font-variant-numeric: tabular-nums; min-height: 24px;
            }
            .mly-capture-card button:is(:hover,:focus-visible) { text-decoration: underline; }
            .mly-capture-card .mly-fullscreen-location + .mly-frame-summary {
              border-top: 1px solid var(--mly-theme-border, #ffffff38); padding-top: 6px;
            }
            .mly-capture-card .mly-frame-summary { flex-wrap: wrap; }
            .mly-capture-card .mly-frame-summary bdi { max-width: 15ch; }
            .mly-capture-card .mly-frame-summary [data-band] { margin-inline-start: auto; }
            .mly-capture-card svg {
              display: inline-block; vertical-align: -2px; margin-inline-end: 4px;
              width: 13px; height: 13px; stroke: currentColor; fill: none; stroke-width: 1.5; opacity: .85;
            }
          }
          @media (min-width: 769px) and (max-width: 959px) {
            .mly-capture-card .mly-quality-prefix { display: none; }
          }
          .mly-mini-caption { display: none; }
          /* Keep metadata outside the SDK viewport so attribution retains its own space. */
          .mly-fullscreen-viewer .minimap-container .mly-frame-summary {
            position: static; max-width: none; padding: 5px 7px; border-radius: 0;
            background: var(--mly-theme-panel, #14251d); font-size: 11px; gap: 2px 9px;
            flex-wrap: wrap;
          }
          .mly-fullscreen-viewer .minimap-container .mly-frame-summary > span {
            overflow: visible; white-space: normal; overflow-wrap: anywhere;
          }
          .mly-minimap-expanded .minimap-container:has(> .mly-frame-summary) {
            display: grid; grid-template-rows: var(--mly-map-header-height) auto minmax(0, 1fr);
            grid-template-columns: minmax(0, 1fr);
          }
          .mly-minimap-expanded .minimap-container > .mly-frame-summary {
            grid-row: 2; padding-top: 0; padding-inline-end: 8px;
          }
          .mly-minimap-expanded .minimap-container > .mly-frame-summary bdi { max-width: 45%; }
          .mly-fullscreen-viewer.mly-minimap-expanded .mly-frame-summary ~ .mly-fullscreen-map-viewport {
            grid-row: 3; margin-top: 0 !important; height: 100% !important; min-height: 0;
          }
          .mly-minimap-expanded .mly-frame-summary + .mly-mini-nav { grid-row: 3; top: 6px; }
          @media (max-width: 768px) {
            .mly-fullscreen-viewer .mly-quality-prefix,
            .mly-fullscreen-viewer.mly-minimap-visible > .mly-capture-card > .mly-frame-summary { display: none; }
            .mly-fullscreen-viewer:not(.mly-minimap-visible) > .mly-capture-card > .mly-frame-summary {
              top: calc(8px + env(safe-area-inset-top, 0px)); left:auto;
              right:calc(8px + env(safe-area-inset-right, 0px));
              width:fit-content;max-width:min(138px,calc(50vw - 64px - env(safe-area-inset-right,0px)));
              flex-wrap:wrap;gap:1px 5px;font-size:11px;line-height:1.3;padding:4px 6px;
            }
            @media (max-width:375px) {
              .mly-fullscreen-viewer:not(.mly-minimap-visible) > .mly-capture-card > .mly-frame-summary {
                top:calc(48px + env(safe-area-inset-top,0px));max-width:132px;
              }
            }
            .mly-fullscreen-viewer:not(.mly-minimap-visible) > .mly-capture-card > .mly-frame-summary > span {
              overflow: visible; white-space: normal; overflow-wrap: anywhere;
            }
            .mly-fullscreen-viewer:not(.mly-minimap-visible):has(.mapillary-sequence-controls-expanded, .mapillary-sequence-playback:not(:empty), .mapillary-sequence-timeline:not(:empty)) > .mly-capture-card > .mly-frame-summary {
              top: calc(110px + env(safe-area-inset-top, 0px));
            }
            .mly-fullscreen-viewer.mly-minimap-visible:not(.mly-minimap-expanded) .minimap-container:has(> .mly-mini-caption) {
              height: auto !important;
            }
            .mly-fullscreen-viewer.mly-minimap-visible:not(.mly-minimap-expanded) .minimap-container:has(> .mly-mini-caption) > .mly-fullscreen-map-viewport {
              height: 112px !important;
            }
            .mly-mini-caption { display: block; }
            .mly-fullscreen-viewer .mly-mini-caption .mly-frame-summary {
              font-size: 10px; justify-content: space-between; column-gap: 4px;
            }
            .mly-fullscreen-viewer:not(.mly-minimap-expanded) .mly-frame-summary bdi {
              flex: 0 0 100%; text-align: start; font-size: 11px;
            }
            .mly-fullscreen-viewer[data-idle="true"]:not(:has(:focus-visible)) .mly-mini-caption { display: none; }
          }
          .mly-fullscreen-viewer[data-idle="true"]:not(:has(:focus-visible))
          :is(.mapillary-zoom-container,.mapillary-bearing-indicator-container,.mly-fullscreen-controls,.mly-capture-card,.minimap-container .mly-frame-summary,.mly-mini-nav,.mly-fullscreen-map-header,.mly-fullscreen-map-expand,.glass-image-utility-panel:not(:has([aria-haspopup="dialog"][aria-expanded="true"])),.mapillary-sequence-container:not(:has(.mapillary-sequence-controls-expanded))):not(:hover) {
            opacity: 0 !important; pointer-events: none !important;
          }
          /* SDK children explicitly enable hit testing even when their parent does not. */
          .mly-fullscreen-viewer[data-idle="true"]:not(:has(:focus-visible))
          :is(.mapillary-zoom-container,.mapillary-bearing-indicator-container):not(:hover) * {
            pointer-events: none !important;
          }
          @media (prefers-reduced-motion: no-preference) {
            .mly-fullscreen-viewer[data-idle="true"] :is(.mapillary-zoom-container,.mapillary-bearing-indicator-container,.mly-fullscreen-controls,.mly-capture-card,.minimap-container .mly-frame-summary,.mly-mini-nav,.mly-fullscreen-map-header,.mly-fullscreen-map-expand,.glass-image-utility-panel:not(:has([aria-haspopup="dialog"][aria-expanded="true"])),.mapillary-sequence-container:not(:has(.mapillary-sequence-controls-expanded))) {
              transition: opacity 180ms ease;
            }
          }
          @media (min-width: 769px) {
            .mly-fullscreen-viewer .minimap-container[data-compact="true"] {
              width: 240px !important; height: 160px !important;
            }
          }
          .mly-fullscreen-viewer .mly-mini-nav {
            position: absolute; left: 6px; top: calc(var(--mly-map-header-height, 0px) + 6px);
            z-index: 10001; display: flex; direction: ltr; overflow: hidden;
            background: var(--mly-theme-panel, #14251d); color: var(--mly-theme-text, #e2ece7);
            border-radius: 6px; box-shadow: 0 1px 4px #0004;
          }
          .mly-fullscreen-viewer .mly-mini-nav button {
            display: grid; place-items: center; width: 30px; height: 30px; padding: 0;
            border: 0; background: transparent; color: inherit; font: 18px/1 sans-serif; cursor: pointer;
          }
          @media (pointer: fine) {
            .mly-fullscreen-viewer .mly-mini-nav button { width: 26px; height: 26px; font-size: 16px; }
            .mly-fullscreen-viewer .mly-mini-nav button svg { width: 15px; height: 15px; }
          }
          .mly-mini-nav button + button { border-left: 1px solid var(--mly-theme-border, #ffffff30) !important; }
          .mly-fullscreen-viewer .mly-mini-nav button[data-coverage="true"],
          .mly-fullscreen-viewer .mly-mini-nav button[data-heading="true"],
          .mly-fullscreen-viewer .mly-mini-nav button[data-paused="false"] { background: #174f39; color: #a1f7d0; }
          .mly-fullscreen-viewer .mly-mini-nav button[data-paused="true"] { background: #ffca69; color: #34240a; }
          .mly-fullscreen-viewer .mly-mini-nav button:is(:focus-visible,:hover) { outline: 2px solid currentColor; outline-offset: -3px; }
          @media (max-width: 768px) {
            /* Thumbnail space is reserved for follow, orientation and expand. */
            .mly-fullscreen-viewer:not(.mly-minimap-expanded) .mly-mini-nav button:nth-child(n+3) { display: none; }
          }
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
          .mly-fullscreen-viewer.mly-minimap-expanded .glass-image-utility-panel { display: none !important; }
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
