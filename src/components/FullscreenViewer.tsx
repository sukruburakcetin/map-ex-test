/** @jsx jsx */
import { React, jsx } from "jimu-core";
import * as styles from "../styles/fullscreenViewer";
import { viewerCompactPlaybackCss } from "../styles/controlPanels";
import { observeExpandedMinimapTop } from "./expandedMinimapPosition";
import { FullscreenControls } from "./FullscreenControls";
import * as Icons from "./Icons";
import type { LocaleValue } from "../i18n/WidgetLocale";
export interface FullscreenViewerProps {
  children: React.ReactNode;
  appearanceStyle?: React.CSSProperties;
  direction: "ltr" | "rtl";
  formatLocale: string;
  showMinimap: boolean;
  minimapExpanded?: boolean;
  hideInfoBox?: boolean;
  address: string | null;
  image?: {
    lat: number;
    lon: number;
  } | null;
  minimapRef: React.Ref<HTMLDivElement>;
  t: LocaleValue["t"];
  onExit(): void;
  onToggleMinimap(): void;
  onToggleExpanded(): void;
  onCopyCoordinates(lat: number, lon: number): void | Promise<void>;
}
/** Fullscreen chrome only; the runtime retains portal, viewer and ArcGIS lifecycle ownership. */
export function FullscreenViewer({
  children,
  appearanceStyle,
  direction,
  formatLocale,
  showMinimap,
  minimapExpanded,
  hideInfoBox,
  address,
  image,
  minimapRef,
  t,
  onExit,
  onToggleMinimap,
  onToggleExpanded,
  onCopyCoordinates,
}: FullscreenViewerProps) {
  const fullscreen = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    if (showMinimap && minimapExpanded && fullscreen.current) {
      return observeExpandedMinimapTop(fullscreen.current);
    }
  }, [showMinimap, minimapExpanded]);
  const overlayStyle = { ...styles.overlay, ...appearanceStyle };
  return (
    <div
      ref={fullscreen}
      dir={direction}
      lang={formatLocale}
      className={`mly-fullscreen-viewer${minimapExpanded ? " mly-minimap-expanded" : ""}${showMinimap ? " mly-minimap-visible" : ""}`}
      style={overlayStyle}
    >
      <style>{viewerCompactPlaybackCss}{styles.responsiveCss}</style>
      <div className={`mly-fullscreen-imagery${showMinimap && !minimapExpanded ? " mly-viewer-workspace" : ""}`}>
        {children}
      </div>
      <FullscreenControls
        showMinimap={showMinimap}
        onExit={onExit}
        onToggleMinimap={onToggleMinimap}
      />

      {!hideInfoBox && image && (
        <div className="mly-fullscreen-location">
          <div
            title={address || t("currentImage")}
            style={styles.locationTitle}
          >
            {address || t("currentImage")}
          </div>
          <button
            type="button"
            title={t("appCopyLatitudeAndLongitude")}
            aria-label={t("appCopyCurrentImageCoordinates")}
            onClick={() => void onCopyCoordinates(image.lat, image.lon)}
          >
            {image.lat.toFixed(6)}, {image.lon.toFixed(6)}
          </button>
        </div>
      )}
      {/* Minimap frame keeps React controls separate from ArcGIS-managed content. */}
      <div
        className="minimap-container"
        style={styles.getMinimapContainerStyle(showMinimap)}
        data-has-image-coordinates={!hideInfoBox && !!image ? "true" : undefined}
      >
        {(minimapExpanded || (!hideInfoBox && image)) && (
          <div className="mly-fullscreen-map-header" style={styles.minimapHeader}>
            <div
              title={address || t("currentImage")}
              className="mly-fullscreen-map-address"
              style={styles.locationTitle}
            >
              {address || t("currentImage")}
            </div>
            {!hideInfoBox && image && (
              <button
                type="button"
                title={t("appCopyLatitudeAndLongitude")}
                aria-label={t("appCopyCurrentImageCoordinates")}
                onClick={() => void onCopyCoordinates(image.lat, image.lon)}
                className="mly-fullscreen-map-coordinates"
                style={styles.coordinatesButton}
              >
                {image.lat.toFixed(6)}, {image.lon.toFixed(6)}
              </button>
            )}
          </div>
        )}
        <div ref={minimapRef} className="mly-fullscreen-map-viewport" style={styles.minimapViewport(minimapExpanded)} />
        <button
          type="button"
          aria-label={
            minimapExpanded ? t("appCollapseMinimap") : t("appExpandMinimap")
          }
          aria-expanded={!!minimapExpanded}
          title={
            minimapExpanded ? t("appCollapseMinimap") : t("appExpandMinimap")
          }
          onClick={onToggleExpanded}
          className="mly-fullscreen-map-expand"
          style={styles.expandButton}
        >
          {minimapExpanded ? (
            <>
              <Icons.Minimize className="mly-map-collapse-standard" size={16} color="currentColor" aria-hidden="true" focusable="false" />
              <svg className="mly-map-collapse-chevron" width="16" height="16" viewBox="0 0 16 16"
                fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
                aria-hidden="true" focusable="false">
                <path d="m4 10 4-4 4 4" />
              </svg>
            </>
          ) : (
            <>
              <Icons.Maximize className="mly-map-expand-standard" size={16} color="currentColor" aria-hidden="true" focusable="false" />
              <svg className="mly-map-expand-corner" width="15" height="15" viewBox="0 0 16 16"
                fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                aria-hidden="true" focusable="false">
                <path d="M9.5 2h4.5v4.5M6.5 14H2V9.5" />
              </svg>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
