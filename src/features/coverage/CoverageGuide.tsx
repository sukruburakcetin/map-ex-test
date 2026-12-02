/** @jsx jsx */
import { React, jsx } from "jimu-core";
import { OwnedMessage, type LocaleValue } from "../../i18n/WidgetLocale";
import { MAPILLARY_IMAGE } from "../../utils/mapillary-image-base64";
import * as guideStyles from "../../styles/coverageGuide";
const { coverageNoticeStyles } = guideStyles;

type CoverageGuideAction = "show" | "data" | "tilt" | "zoom" | "retry";

export interface CoverageGuideStatus {
  text: string;
  action?: CoverageGuideAction;
  label?: string;
  busy?: boolean;
}

interface CoverageGuideProps {
  t: LocaleValue["t"];
  visible: boolean;
  usesOverture?: boolean;
  usesOpenStreetMap?: boolean;
  version?: string;
  status: CoverageGuideStatus;
  settings: string[];
  mouseHint: string;
  touchHint: string;
  helpOpen: boolean;
  helpId: string;
  helpButtonRef: React.Ref<HTMLButtonElement>;
  helpPanelRef: React.Ref<HTMLDivElement>;
  travelMethodFiltered: boolean;
  turboActive: boolean;
  noticesHidden: boolean;
  warningVisible: boolean;
  warningMessage?: string;
  selectionError?: string;
  canRetry?: boolean;
  onAction(action: CoverageGuideAction): void;
  onToggleHelp(): void;
  onCloseHelp(): void;
  onHideNotices(): void;
  onRetryImage(): void;
  onDismissImageError(): void;
}

/** Embedded coverage status, explorer help, and imagery-selection feedback. */
export function CoverageGuide({
  t, visible, version, status, settings, mouseHint, touchHint, helpOpen, helpId, helpButtonRef, helpPanelRef,
  usesOverture, usesOpenStreetMap, travelMethodFiltered, turboActive, noticesHidden, warningVisible, warningMessage, selectionError, canRetry,
  onAction, onToggleHelp, onCloseHelp, onHideNotices, onRetryImage, onDismissImageError,
}: CoverageGuideProps) {
  const displayVersion = version?.replace(/^(\d+\.\d+)\.0$/, "$1");
  const filtersLabel = settings.length ? t('appCoverageFilterCount', { count: settings.length }) : undefined;
  const helpLabel = t('appCoverageHelp');
  const action = status.action;
  const shortLabel = action === "show" ? t("appZoomCloser") : undefined;
  return (
    <React.Fragment>
      <style>{guideStyles.coverageBarCss}</style>
      {visible && (
        <div className="mly-coverage-notice" style={coverageNoticeStyles.container}>
          <img className="mly-coverage-logo" src={MAPILLARY_IMAGE} alt="" aria-hidden="true" style={coverageNoticeStyles.statusIcon} />
          <div role="status" aria-live="polite" aria-atomic="true" style={coverageNoticeStyles.status}>
            {status.busy && <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true" style={guideStyles.busyIcon}>
              <circle cx="8" cy="8" r="6" fill="none" stroke="#436052" strokeWidth="2" />
              <path d="M8 2 A6 6 0 0 1 14 8" fill="none" stroke="#91d9b5" strokeWidth="2" strokeLinecap="round">
                <animateTransform attributeName="transform" type="rotate" from="0 8 8" to="360 8 8" dur="0.9s" repeatCount="indefinite" />
              </path>
            </svg>}
            <span style={coverageNoticeStyles.title} title={status.text}>{status.text}</span>
          </div>
          <span className="mly-coverage-context-hint" style={coverageNoticeStyles.secondary}>
            <span className="mly-coverage-mouse-hint">{mouseHint}</span>
            <span className="mly-coverage-touch-hint">{touchHint}</span>
          </span>
          {action && (
            <button className={shortLabel ? "mly-coverage-bar-action mly-coverage-action-has-short" : "mly-coverage-bar-action"}
              type="button" aria-label={status.label} title={status.label} onClick={() => onAction(action)}
              style={{ ...coverageNoticeStyles.action, height: "auto", flexShrink: 1, paddingBlock: 4 }}>
              {shortLabel ? <>
                <span className="mly-coverage-action-full">{status.label}</span>
                <span className="mly-coverage-action-short">{shortLabel}</span>
              </> : status.label}
            </button>
          )}
          {filtersLabel && (
            <details className="mly-coverage-filters" onKeyDown={event => {
              if (event.key !== 'Escape' || !event.currentTarget.open) return;
              event.stopPropagation();
              event.currentTarget.open = false;
              event.currentTarget.querySelector('summary')?.focus();
            }}>
              <summary className="mly-coverage-filter-count" title={filtersLabel}>{filtersLabel}</summary>
              <div className="mly-coverage-filters-panel">
                <strong>{t('uiCoverageFilters')}</strong>
                <ul className="mly-coverage-active-settings" style={guideStyles.settingsList}>
                  {settings.map(item => <li key={item}><bdi>{item}</bdi></li>)}
                </ul>
              </div>
            </details>
          )}
          <button ref={helpButtonRef} className="mly-coverage-help-button" type="button"
            aria-controls={helpId} aria-expanded={helpOpen} onClick={onToggleHelp}
            aria-label={helpLabel} title={helpLabel}
            style={coverageNoticeStyles.helpButton}>
            <svg className="mly-coverage-help-icon" aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" style={guideStyles.helpIcon}><circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3" /><circle cx="8" cy="4.75" r="0.75" fill="currentColor" /><path d="M8 7.25v4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
          </button>
        </div>
      )}
      {selectionError && (
        <div role="alert" style={guideStyles.selectionAlert}>
          <div style={coverageNoticeStyles.message}>{<OwnedMessage source={String(selectionError ?? "")} />}</div>
          <div style={guideStyles.selectionActions}>
            {canRetry && <button className="mly-text-action" type="button" onClick={onRetryImage} style={coverageNoticeStyles.action}> {t('appRetryImage')} </button>}
            <button className="mly-text-action" type="button" aria-label={t('appDismissImageError')} onClick={onDismissImageError} style={coverageNoticeStyles.action}> {t('appDismiss')} </button>
          </div>
        </div>
      )}
      {visible && helpOpen && (
        <div id={helpId} className="mly-coverage-help" role="dialog" aria-label={t('appCoverageHelp')} aria-modal="false" tabIndex={-1} ref={helpPanelRef} onKeyDown={event => { if (event.key === "Escape") onCloseHelp(); }} style={coverageNoticeStyles.helpPanel}>
          <div style={guideStyles.helpHeader}>
            <div style={guideStyles.helpBrand}>
              <img src={MAPILLARY_IMAGE} alt="" aria-hidden="true" style={coverageNoticeStyles.logo} />
              <div>
                <div style={coverageNoticeStyles.brand}>{t('appMapillaryExplorerGuide')}</div>
                {displayVersion && <div style={guideStyles.helpVersion}><bdi dir="ltr">v{displayVersion}</bdi></div>}
              </div>
            </div>
            <button type="button" aria-label={t('appCloseCoverageHelp')} onClick={onCloseHelp} style={coverageNoticeStyles.close}>×</button>
          </div>
          <div style={guideStyles.helpStatus}><strong>{status.text}</strong></div>
          <div style={coverageNoticeStyles.message}>{travelMethodFiltered ? t('appTravelMethodCoverageStartsAtRegionalZoomZoomCloser') : t('appAtTheFarthestZoomsHoverAnOverviewDotTo')} {t('appAtRegionalZoomsClickACoverageLineToOpen')} </div>
          <div aria-label={t('appSelectedSequenceSymbols')} style={guideStyles.helpSection}>
            <div style={guideStyles.lineLegendRow}><span aria-hidden="true" style={guideStyles.lineSwatch} /><span> {t('appBlueLineSelectedSequence')} </span></div>
            <div style={guideStyles.pointLegendRow}><span aria-hidden="true" style={turboActive ? guideStyles.turboPointSwatch : guideStyles.pointSwatch} /><span>{turboActive ? t('appBlueCirclesSelectedSequence') : t('appBlueDotsNearbyFrames2')}</span></div>
            <p style={guideStyles.legendDescription}>{turboActive ? t('appBlueCirclesBelongToTheActiveSequenceItsFaint') : t('appMoreImageryMayContinueBeyondTheDotsSelectCoverage')}</p>
          </div>
          {warningVisible && <p style={coverageNoticeStyles.message}>{<OwnedMessage source={String(warningMessage ?? "")} />}</p>}
          <label style={coverageNoticeStyles.optOut}>
            <input type="checkbox" checked={noticesHidden} onChange={event => { if (event.currentTarget.checked) onHideNotices(); }} style={guideStyles.optOutCheckbox} />
            <span> {t('appHideTheGuideBarUntilThePageIsRefreshed')} </span>
          </label>
          <details className="mly-guide-licenses" style={guideStyles.helpSection}>
            <summary>{t('appLicensesAndAttribution')}</summary>
            <ul style={guideStyles.settingsList}>
              <li>Mapillary Explorer · <a href="https://github.com/sukruburakcetin/map-ex-test/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT</a></li>
              <li>Mapillary · <a href="https://www.mapillary.com/terms" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a></li>
              {usesOverture && <li><a href="https://docs.overturemaps.org/attribution/" target="_blank" rel="noopener noreferrer">Overture Maps</a></li>}
              {usesOpenStreetMap && <li><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a></li>}
            </ul>
          </details>
        </div>
      )}
    </React.Fragment>
  );
}
