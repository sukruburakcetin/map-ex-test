/** @jsx jsx */
import { React, jsx } from "jimu-core";
import { OwnedMessage, type LocaleValue } from "../../i18n/WidgetLocale";
import { MAPILLARY_IMAGE } from "../../utils/mapillary-image-base64";
import * as guideStyles from "../../styles/coverageGuide";
const { coverageNoticeStyles } = guideStyles;

type CoverageGuideStage = "overview" | "sequences" | "points" | "image";
type CoverageGuideAction = "show" | "data" | "tilt" | "zoom" | "retry";

export interface CoverageGuideStatus {
  text: string;
  action?: CoverageGuideAction;
  label?: string;
  busy?: boolean;
  shortLabel?: string;
  overviewHint?: boolean;
}

interface CoverageGuideProps {
  openingGuidance?: boolean;
  t: LocaleValue["t"];
  visible: boolean;
  usesOverture?: boolean;
  usesOpenStreetMap?: boolean;
  version?: string;
  status: CoverageGuideStatus;
  stage?: CoverageGuideStage;
  exploringFeatures?: boolean;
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
  retryAt?: number;
  canRetry?: boolean;
  onAction(action: CoverageGuideAction): void;
  onToggleHelp(): void;
  onCloseHelp(): void;
  onHideNotices(): void;
  onRetryImage(): void;
  onDismissImageError(): void;
}

function nextCoverageStep(status: CoverageGuideStatus, stage: CoverageGuideStage, turboActive: boolean): string {
  if (status.busy) return "Wait for the current operation to finish. The status below shows what the widget is doing.";
  switch (status.action) {
    case "show":
      return stage === "image"
        ? "Use the bottom bar action to zoom toward the current image."
        : "Use Find imagery to open a capture in this view. You can also search for an address or place.";
    case "data":
      return stage === "image"
        ? "Use the bottom bar action to zoom in far enough to select traffic signs and objects."
        : "Use Find imagery to open a capture and zoom in far enough to select traffic signs and objects.";
    case "tilt":
      return "Use Reduce tilt to look down at the map and make coverage points easier to select.";
    case "zoom":
      return stage === "image"
        ? "Use the bottom bar action to zoom closer to the current image."
        : "Use Find imagery to open a nearby capture that matches your filters.";
    case "retry":
      return "Use Retry to try loading coverage again.";
  }
  if (stage === "image") return "Select another map point or press Play in the viewer to follow the street.";
  if (!turboActive) return "Select a visible image point to open its street-level capture.";
  if (stage === "overview") return "Select an overview dot or search for an address or place to find imagery.";
  if (stage === "sequences") return "Select a coverage line to open imagery from that sequence.";
  return "Select a coverage point to open its street-level capture.";
}

// Keep the clock local to the error panel. Never retry automatically.
function RetryCountdown({ t, until, retry, dismiss }: {
  t: LocaleValue["t"]; until: number; retry(): void; dismiss(): void;
}) {
  const remaining = () => Math.max(0, Math.ceil((until - Date.now()) / 1000));
  const [seconds, setSeconds] = React.useState(remaining);
  React.useEffect(() => {
    if (!seconds) return;
    const timer = window.setTimeout(() => setSeconds(remaining()), Math.min(1000, Math.max(1, until - Date.now())));
    return () => window.clearTimeout(timer);
  }, [seconds, until]);
  return <div className="mly-image-selection-alert">
    <div className="mly-image-selection-message">{seconds ? t('appMapillaryBusy', { seconds }) : t('appRetryImage')}</div>
    <div className="mly-image-selection-actions">
      <button className="mly-text-action mly-retry-image" type="button" disabled={seconds > 0} onClick={retry}>{t('appRetryImage')}</button>
      <button className="mly-text-action" type="button" onClick={dismiss}>{t('appDismiss')}</button>
    </div>
  </div>;
}

/** Embedded coverage status, explorer help, and imagery-selection feedback. */
export function CoverageGuide({
  t, visible, openingGuidance, version, status, stage = "points", exploringFeatures, settings, mouseHint, touchHint, helpOpen, helpId, helpButtonRef, helpPanelRef,
  usesOverture, usesOpenStreetMap, travelMethodFiltered, turboActive, noticesHidden, warningVisible, warningMessage, selectionError, retryAt, canRetry,
  onAction, onToggleHelp, onCloseHelp, onHideNotices, onRetryImage, onDismissImageError,
}: CoverageGuideProps) {
  const displayVersion = version?.replace(/^(\d+\.\d+)\.0$/, "$1");
  const filtersLabel = settings.length ? t('appCoverageFilterCount', { count: settings.length }) : undefined;
  const helpLabel = t('appCoverageHelp');
  const action = status.action;
  // Keep the guide useful when the compact bar hides pointer instructions.
  const showInputHint = helpOpen && !status.busy && !selectionError && mouseHint && touchHint &&
    (action === "data" || ((!action || action === "zoom" || action === "show") &&
      (exploringFeatures || (turboActive && (stage === "points" || stage === "sequences")))));
  const shortLabel = action === "show" ? status.shortLabel ?? t("appZoomCloser") : undefined;
  return (
    <React.Fragment>
      <style>{guideStyles.coverageBarCss}</style>
      {visible && (
        <div className="mly-coverage-notice" data-opening={openingGuidance || undefined} style={coverageNoticeStyles.container}>
          {!openingGuidance && <React.Fragment>
            <div role="status" aria-live="polite" aria-atomic="true" style={coverageNoticeStyles.status}>
              {status.busy && <svg className="mly-coverage-busy" width="12" height="12" viewBox="0 0 16 16" aria-hidden="true" style={guideStyles.busyIcon}>
                <circle cx="8" cy="8" r="6" fill="none" stroke="var(--mly-theme-border)" strokeWidth="2" />
                <path d="M8 2 A6 6 0 0 1 14 8" fill="none" stroke="var(--mly-theme-accent)" strokeWidth="2" strokeLinecap="round">
                  <animateTransform attributeName="transform" type="rotate" from="0 8 8" to="360 8 8" dur="0.9s" repeatCount="indefinite" />
                </path>
              </svg>}
              <span style={coverageNoticeStyles.title} title={status.text}>{status.text}</span>
            </div>
            <span className="mly-coverage-context-hint" style={coverageNoticeStyles.secondary}>
              <span className="mly-coverage-mouse-hint">{mouseHint}</span>
              <span className="mly-coverage-touch-hint">{touchHint}</span>
            </span>
            {action && !status.busy && (
              <button className={shortLabel ? "mly-coverage-bar-action mly-coverage-action-has-short" : "mly-coverage-bar-action"}
                type="button" aria-label={status.label} title={status.label} onClick={() => onAction(action)}
                style={{ ...coverageNoticeStyles.action, height: "auto", flexShrink: 1, paddingBlock: 4 }}>
                {shortLabel ? <>
                  <span className="mly-coverage-action-full">{status.label}</span>
                  <span className="mly-coverage-action-short">{shortLabel}</span>
                </> : status.label}
              </button>
            )}
          </React.Fragment>}
          {filtersLabel && (
            <details className="mly-coverage-filters" onKeyDown={event => {
              if (event.key !== 'Escape' || !event.currentTarget.open) return;
              event.stopPropagation();
              event.currentTarget.open = false;
              event.currentTarget.querySelector('summary')?.focus();
            }}>
              <summary className="mly-coverage-filter-count" title={filtersLabel}>{filtersLabel}</summary>
              <div className="mly-coverage-filters-panel">
                {settings.length > 1 && <strong>{t('uiCoverageFilters')}</strong>}
                <ul className="mly-coverage-active-settings">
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
            {openingGuidance && <span className="mx-guide-label">{helpLabel}</span>}
          </button>
        </div>
      )}
      {selectionError && retryAt && canRetry
        ? <RetryCountdown key={retryAt} t={t} until={retryAt} retry={onRetryImage} dismiss={onDismissImageError} />
        : selectionError && (
        <div className="mly-image-selection-alert" role="alert">
          <div className="mly-image-selection-message"><OwnedMessage source={selectionError} /></div>
          <div className="mly-image-selection-actions">
            {canRetry && <button className="mly-text-action mly-retry-image" type="button" onClick={onRetryImage}> {t('appRetryImage')} </button>}
            <button className="mly-text-action" type="button" aria-label={t('appDismissImageError')} onClick={onDismissImageError}> {t('appDismiss')} </button>
          </div>
        </div>
      )}
      {visible && helpOpen && (
        <div id={helpId} className="mly-coverage-help" role="dialog" aria-label={t('appCoverageHelp')} aria-modal="false" tabIndex={-1} ref={helpPanelRef} onKeyDown={event => { if (event.key === "Escape") { event.stopPropagation?.(); onCloseHelp(); } }} style={coverageNoticeStyles.helpPanel}>
          <div style={guideStyles.helpHeader}>
            <h2 className="mly-coverage-help-title"><OwnedMessage source="Map and imagery guide" /></h2>
            <button type="button" aria-label={t('appCloseCoverageHelp')} onClick={onCloseHelp} style={coverageNoticeStyles.close}>×</button>
          </div>
          <section className="mly-coverage-next">
            <h3><OwnedMessage source="What to do now" /></h3>
            {stage === "overview" && status.overviewHint && !status.busy && <p>{t("uiOpenOverviewPoint")}</p>}
            <p>{selectionError && !status.busy && !action
              ? t('appSelectAnotherPointToExplore')
              : showInputHint ? <>
                  <span className="mly-coverage-mouse-hint">{mouseHint}</span>
                  <span className="mly-coverage-touch-hint">{touchHint}</span>
                </>
              : <OwnedMessage source={nextCoverageStep(status, stage, turboActive)} />}</p>
            {action && status.label && !status.busy && (
              <button type="button" className="mly-text-action mly-compact-action mly-guide-next-action" onClick={() => {
                onCloseHelp();
                onAction(action);
              }}>{status.label}</button>
            )}
          </section>
          <section className="mly-coverage-bar-explained">
            <h3><OwnedMessage source="Reading the bottom bar" /></h3>
            <dl>
              <div>
                <dt><OwnedMessage source="Current status" /></dt>
                <dd>{status.text}</dd>
              </div>
              {status.label && action && (
                <div>
                  <dt><OwnedMessage source="Current action" /></dt>
                  <dd>{status.label}</dd>
                </div>
              )}
              <div>
                <dt>{filtersLabel ?? t('uiCoverageFilters')}</dt>
                <dd>
                  {filtersLabel
                    ? <OwnedMessage source="The count shows how many filters limit the coverage you see. Select it to review the filters." />
                    : <OwnedMessage source="No coverage filters are active. Use the filter controls to narrow what appears on the map." />}
                </dd>
              </div>
            </dl>
            {settings.length > 0 && <ul className="mly-coverage-help-active-filters">
              {settings.map(item => <li key={item}><bdi>{item}</bdi></li>)}
            </ul>}
          </section>
          {warningVisible && warningMessage && warningMessage !== status.text && (
            <p className="mly-coverage-help-warning"><OwnedMessage source={warningMessage} /></p>
          )}
          <details className="mly-coverage-help-section">
            <summary><OwnedMessage source="What the map symbols mean" /></summary>
            <p>{travelMethodFiltered
              ? t('appTravelMethodCoverageStartsAtRegionalZoomZoomCloser')
              : <OwnedMessage source={turboActive
                ? "Overview dots and coverage lines show where imagery is available. At closer zoom, individual points mark captures you can open."
                : "Image points mark street-level captures you can open."} />}</p>
            <div style={guideStyles.lineLegendRow}><span aria-hidden="true" style={guideStyles.lineSwatch} /><span>{t('appBlueLineSelectedSequence')}</span></div>
            <div style={guideStyles.pointLegendRow}><span aria-hidden="true" style={turboActive ? guideStyles.turboPointSwatch : guideStyles.pointSwatch} /><span>{turboActive ? t('appBlueCirclesSelectedSequence') : t('appBlueDotsNearbyFrames2')}</span></div>
            <p style={guideStyles.legendDescription}>{turboActive ? t('appBlueCirclesBelongToTheActiveSequenceItsFaint') : t('appMoreImageryMayContinueBeyondTheDotsSelectCoverage')}</p>
          </details>
          <details className="mly-coverage-help-section mly-guide-licenses">
            <summary><OwnedMessage source="About the widget" /></summary>
            <div style={guideStyles.helpBrand}>
              <img src={MAPILLARY_IMAGE} alt="" aria-hidden="true" style={coverageNoticeStyles.logo} />
              <div>
                <div style={coverageNoticeStyles.brand}>{t('appMapillaryExplorerGuide')}</div>
                {displayVersion && <div style={guideStyles.helpVersion}><bdi dir="ltr">v{displayVersion}</bdi></div>}
              </div>
            </div>
            <h3>{t('appLicensesAndAttribution')}</h3>
            <ul style={guideStyles.settingsList}>
              <li>Mapillary Explorer · <a href="https://github.com/sukruburakcetin/map-ex-test/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT</a></li>
              <li>Mapillary · <a href="https://www.mapillary.com/terms" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a></li>
              {usesOverture && <li><a href="https://docs.overturemaps.org/attribution/" target="_blank" rel="noopener noreferrer">Overture Maps</a></li>}
              {usesOpenStreetMap && <li><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a></li>}
            </ul>
            <label style={coverageNoticeStyles.optOut}>
              <input type="checkbox" checked={noticesHidden} onChange={event => { if (event.currentTarget.checked) onHideNotices(); }} style={guideStyles.optOutCheckbox} />
              <span>{t('appHideTheGuideBarUntilThePageIsRefreshed')}</span>
            </label>
          </details>
        </div>
      )}
    </React.Fragment>
  );
}
