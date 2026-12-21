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
  minimapPaused?: boolean;
  compact?: boolean;
  coverageHidden?: boolean;
  onToggleCoverage(): void;
  onToggleCompact(): void;
  headingUp?: boolean;
  onToggleOrientation(): void;
  onToggleFollow(): void;
  onZoomMap(step: number): void;
  contributor?: string | null;
  captureTime?: number | null;
  quality?: 'good' | 'fair' | 'poor' | 'unscored';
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
  compact, coverageHidden, onToggleCoverage, onToggleCompact,
  minimapExpanded, headingUp, onToggleOrientation, minimapPaused, onToggleFollow, onZoomMap,
  hideInfoBox, contributor, captureTime, quality,
  address,
  image,
  minimapRef,
  t,
  onExit,
  onToggleMinimap,
  onToggleExpanded,
  onCopyCoordinates,
}: FullscreenViewerProps) {
  const date = React.useMemo(() => {
    if (captureTime == null || !Number.isFinite(new Date(captureTime).getTime())) return '';
    return new Date(captureTime).toLocaleDateString(formatLocale, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  }, [captureTime, formatLocale]);
  const coverageLabel = coverageHidden ? t("uiMiniShowCoverage") : t("uiMiniHideCoverage");
  const sizeLabel = compact ? t("uiMiniStandard") : t("uiMiniCompact");
  const orientationLabel = headingUp ? t("uiMiniNorthUp") : t("uiMiniHeadingUp");
  const followLabel = minimapPaused ? t("uiMapResume") : t("uiMapPause");
  const fullscreen = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    if (showMinimap && minimapExpanded && fullscreen.current) {
      return observeExpandedMinimapTop(fullscreen.current);
    }
  }, [showMinimap, minimapExpanded]);
  const rating = quality && t(({ good: 'uiGood', fair: 'uiFair', poor: 'uiPoor', unscored: 'uiUnscored' } as const)[quality]);
  const summary = !hideInfoBox && (contributor || date || quality) ? (
    <div className="mly-frame-summary">
      {contributor && <bdi title={contributor}>
        <svg aria-hidden="true" viewBox="0 0 16 16"><circle cx="8" cy="5" r="3"/><path d="M2.5 14a5.5 5 0 0 1 11 0"/></svg>
        {contributor}
      </bdi>}
      {date && <span title={date}>
        <svg aria-hidden="true" viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="11" rx="2"/><path d="M5 1v4m6-4v4M2 7h12"/></svg>
        {date}
      </span>}
      {rating && <span data-band={quality} title={t('uiQuality') + ' · ' + rating}>
        <span className="mly-quality-prefix">{t('uiQuality')} · </span>{rating}
      </span>}
    </div>
  ) : null;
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

      {!hideInfoBox && (image || summary) && (
        <div className="mly-capture-card">
          {image && (
            <div className="mly-fullscreen-location">
              <div
                title={address || t("currentImage")}
                style={styles.locationTitle}
              >
                {address || t("currentImage")}
              </div>
              <button
                type="button" dir="ltr"
                title={t("appCopyLatitudeAndLongitude")}
                aria-label={t("appCopyCurrentImageCoordinates")}
                onClick={() => void onCopyCoordinates(image.lat, image.lon)}
              >
                <svg aria-hidden="true" viewBox="0 0 16 16"><circle cx="8" cy="8" r="5"/><path d="M8 0v4m0 8v4M0 8h4m8 0h4"/></svg>
                {image.lat.toFixed(6)}, {image.lon.toFixed(6)}
              </button>
            </div>
          )}
          {!(showMinimap && minimapExpanded) && summary}
        </div>
      )}
      {/* Minimap frame keeps React controls separate from ArcGIS-managed content. */}
      <div
        className="minimap-container"
        data-compact={!!compact && !minimapExpanded}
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
        {showMinimap && minimapExpanded && summary}
        <div className="mly-mini-nav">
          <button type="button" title={followLabel} aria-label={followLabel} onClick={onToggleFollow}
            data-paused={!!minimapPaused}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7">
              <circle cx="10" cy="10" r="6.4" />
              <path d="M10 0v4M10 16v4M0 10h4M16 10h4" />
              {!minimapPaused && <circle cx="10" cy="10" r="2.5" fill="currentColor" stroke="none" />}
            </svg>
          </button>
          <button type="button" title={orientationLabel} aria-label={orientationLabel}
            data-heading={!!headingUp} onClick={onToggleOrientation}>
            {headingUp ? (
              <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="currentColor">
                <path d="M10 1L18 18L10 14L2 18Z" />
              </svg>
            ) : <span aria-hidden="true" className="mly-mini-north">N</span>}
          </button>
          <button type="button" title={coverageLabel} aria-label={coverageLabel}
            data-coverage={!coverageHidden} onClick={onToggleCoverage}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
              <path d="M2 7l8-4 8 4-8 4zM2 11l8 4 8-4M2 15l8 4 8-4" />
              {coverageHidden && <path d="M2 2l16 16" strokeWidth="2.3" />}
            </svg>
          </button>
          {!minimapExpanded && <button type="button" title={sizeLabel} aria-label={sizeLabel}
            className="mly-mini-size" onClick={onToggleCompact}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="1.5" y="3" width="17" height="14" rx="2" />
              <rect x="4" y={compact ? 6 : 9} width={compact ? 11 : 7} height={compact ? 8 : 5} fill="currentColor" stroke="none" />
            </svg>
          </button>}
          <button type="button" title={t("uiMiniZoomOut")} aria-label={t("uiMiniZoomOut")} onClick={() => onZoomMap(-1)}>−</button>
          <button type="button" title={t("uiMiniZoomIn")} aria-label={t("uiMiniZoomIn")} onClick={() => onZoomMap(1)}>+</button>
        </div>
        <div ref={minimapRef} className="mly-fullscreen-map-viewport" style={styles.minimapViewport(minimapExpanded)} />
        {showMinimap && !minimapExpanded && summary && <div className="mly-mini-caption">{summary}</div>}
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
