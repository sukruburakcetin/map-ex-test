/** @jsx jsx */
import { React, jsx } from "jimu-core";
import * as styles from "../../styles/imageTray";
import { OwnedMessage, type LocaleValue } from "../../i18n/WidgetLocale";
import type { NearbyImage, AssociatedImage } from "../../components/types";
/** Only the image-tray fields; SDK, request and selection ownership stay in the widget. */
export interface ImageTrayState {
  imageTrayTab?: "nearby" | "object";
  selectedFeatureMetadata?: {
    id: string;
  };
  nearbyCanExpand?: boolean;
  nearbyLoading?: boolean;
  nearbyImages?: NearbyImage[];
  alternateImages: AssociatedImage[];
  alternateImagesError?: string;
  isFetchingAlternates: boolean;
  imageId: string | null;
}
export interface ImageTrayProps {
  state: Readonly<ImageTrayState>;
  selectedNearbyId?: string | null;
  formatLocale?: string;
  t: LocaleValue["t"];
  owned: LocaleValue["owned"];
  onChangeTab(tab: "nearby" | "object"): void;
  onSearchMore(): void;
  onClose(): void;
  onNearbyPointerEnter: React.PointerEventHandler<HTMLDivElement>;
  onNearbyPointerLeave(): void;
  onSelectNearby(image: NearbyImage): void | Promise<void>;
  onHighlightNearby(image: NearbyImage | null): void;
  onSelectAssociated(image: AssociatedImage): void | Promise<void>;
  onRetryAssociated(): void;
}
/** Present nearby/associated captures; keep both rows mounted to retain their scroll positions. */
export function ImageTray({
  state,
  selectedNearbyId,
  formatLocale,
  t,
  owned,
  onChangeTab,
  onSearchMore,
  onClose,
  onNearbyPointerEnter,
  onNearbyPointerLeave,
  onSelectNearby,
  onHighlightNearby,
  onSelectAssociated,
  onRetryAssociated,
}: ImageTrayProps) {
  const isNearby = state.imageTrayTab !== "object";
  // Both rows stay mounted for scroll continuity. Rebuild each row independently.
  const { nearbyImages, alternateImages, imageId } = state;
  const currentNearbyId = selectedNearbyId || imageId;
  const nearbyCards = React.useMemo(() => {
    let month: Intl.DateTimeFormat | undefined;
    return (nearbyImages ?? []).map((img, index) => {
      // Pending clicks highlight immediately without replacing the current image ID.
      const isCurrent = img.id === currentNearbyId;
      const creator = img.creator?.username ?? "";
      const captured = new Date(img.captured_at);
      const date = Number.isFinite(captured.getTime())
        ? (month ??= new Intl.DateTimeFormat(formatLocale, { year: "numeric", month: "short" })).format(captured)
        : captured.toLocaleDateString(formatLocale);
      return (
        <button type="button"
          aria-current={isCurrent ? "true" : undefined}
          aria-label={[t("appNearbyImages"), index + 1, creator, date].filter(Boolean).join(" · ")}
          key={img.id}
          className="mapillary-nearby-card"
          onClick={() => {
            void onSelectNearby(img);
          }}
          onMouseEnter={() => onHighlightNearby(img)}
          onMouseLeave={() => onHighlightNearby(null)}
          style={styles.nearbyCard(isCurrent)}
        >
          <span style={styles.nearbyPhoto}>
            <img
              src={img.thumb_512_url ?? img.thumb_256_url}
              alt=""
              loading="lazy"
              style={styles.nearbyThumbnail}
            />
          </span>
          <span style={styles.caption}>
            <span dir="auto" title={creator || undefined} style={styles.creator}>{creator}</span>
            <span style={styles.captureDate}>{date}</span>
          </span>
        </button>
      );
    });
  }, [nearbyImages, currentNearbyId, formatLocale, t, onSelectNearby, onHighlightNearby]);
  const associatedCards = React.useMemo(() => {
    let numeric: Intl.DateTimeFormat | undefined;
    let day: Intl.DateTimeFormat | undefined;
    return alternateImages.map((img) => {
      const captured = new Date(img.capturedAt);
      const valid = Number.isFinite(img.capturedAt) && Number.isFinite(captured.getTime());
      const titleDate = valid
        ? (numeric ??= new Intl.DateTimeFormat(formatLocale)).format(captured)
        : t("appDateUnavailable");
      const captionDate = valid
        ? (day ??= new Intl.DateTimeFormat(formatLocale, { year: "numeric", month: "short", day: "numeric" })).format(captured)
        : titleDate;
      return (
        <button
          className="mly-text-action mly-compact-action mapillary-associated-card"
          aria-current={img.id === imageId ? "true" : undefined}
          type="button"
          key={img.id}
          onClick={() => void onSelectAssociated(img)}
          aria-label={owned("Open associated image {value0}", {
            value0: String(img.id),
          })}
          title={`${img.detectionLabel || "Detected object"} · ${titleDate}`}
          style={styles.associatedCard(img.id === imageId)}
        >
          <span style={styles.associatedPreview}>
            <span style={styles.associatedImageFrame(
              img.detectionBounds ? img.detectionBounds.y + img.detectionBounds.height / 2 : 0.5,
            )}>
              <img
                src={img.thumbUrl}
                alt={t("appAssociatedCameraCapture")}
                loading="lazy"
                style={styles.associatedThumbnail}
              />
              {img.detectionBounds && (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 1 1"
                  preserveAspectRatio="none"
                  style={styles.detectionOutline}
                >
                  <rect
                    {...img.detectionBounds}
                    fill="none"
                    stroke="#111"
                    strokeWidth={4}
                    vectorEffect="non-scaling-stroke"
                  />
                  <rect
                    {...img.detectionBounds}
                    fill="none"
                    stroke="#ffe45e"
                    strokeWidth={2}
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              )}
            </span>
          </span>
          <span style={styles.caption}>
            <span dir="auto" style={styles.creator}>
              {img.detectionBounds ? t("appOutlined") : t("appOutlineUnavailable")}
            </span>
            <span style={styles.captureDate}>
              {captionDate}
            </span>
          </span>
        </button>
      );
    });
  }, [alternateImages, imageId, formatLocale, t, owned, onSelectAssociated]);
  const handleTabKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const { key, currentTarget } = event;
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
    event.preventDefault();
    event.stopPropagation();
    // With two tabs either arrow reaches the other source, including in RTL.
    const index = key === "Home" ? 0 : key === "End" ? 1 : isNearby ? 1 : 0;
    const next = currentTarget.querySelectorAll<HTMLButtonElement>('button[role="tab"]')[index];
    if (!next || event.repeat) return;
    next.focus({ preventScroll: true });
    if (next.getAttribute("aria-selected") !== "true") next.click();
  };
  const nearbyLabel = <OwnedMessage source="Nearby ({value0})" values={{ value0: String(state.nearbyImages?.length ?? 0) }} />;
  return (
    <div className="mapillary-image-tray" style={styles.nearbyContainer}
      onKeyDown={event => {
        if (event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}>
      <style>{styles.responsiveCss}</style>
      <div style={styles.nearbyHeader}>
        {state.selectedFeatureMetadata ? (
          <div role="tablist" onKeyDown={handleTabKey} aria-label={t("appImageSources")} style={styles.tabs}>
            {(["nearby", "object"] as const).map((tab) => {
              const selected = (state.imageTrayTab || "nearby") === tab;
              return (
                <button className="mly-text-action" key={tab} type="button" role="tab" tabIndex={selected ? 0 : -1} aria-selected={selected}
                  onClick={() => onChangeTab(tab)} style={styles.tab(selected)}>
                  {tab === "nearby" ? nearbyLabel :
                    <OwnedMessage source="Selected object ({value0})" values={{ value0: String(state.alternateImages.length) }} />}
                </button>
              );
            })}
          </div>
        ) : <span style={styles.nearbyTitle}>{nearbyLabel}</span>}
        {isNearby && state.nearbyCanExpand && (
          <button
            className="mly-text-action"
            type="button"
            disabled={!!state.nearbyLoading}
            title={t("appNearbySearchMoreHint")}
            onClick={onSearchMore}
            style={styles.searchMore}
          >
            {t("appNearbySearchMore")}
          </button>
        )}
        <button type="button" onClick={onClose} style={styles.nearbyClose} aria-label={t("uiClose")} title={t("uiClose")}>
          ✕
        </button>
      </div>

      {/* Rows stay mounted while switching tabs, preserving independent scroll positions. */}
      <div
        role="tabpanel"
        aria-label={t("appNearbyImages")}
        aria-busy={!!state.nearbyLoading}
        onPointerEnter={onNearbyPointerEnter}
        onPointerLeave={onNearbyPointerLeave}
        style={styles.nearbyRow(state.imageTrayTab === "object")}
      >
        {state.nearbyLoading && !state.nearbyImages?.length && (
          <span role="status" style={styles.nearbyLoading}>
            {t("appNearbyLoadingCaptures")}
          </span>
        )}
        {nearbyCards}
      </div>
      <div
        role="tabpanel"
        aria-label={t("appSelectedObjectImages")}
        aria-busy={state.isFetchingAlternates}
        style={styles.nearbyRow(isNearby || !state.selectedFeatureMetadata)}
      >
        {state.isFetchingAlternates && (
          <span style={styles.associatedStatus} role="status">
            {" "}
            {t("appLoadingAssociatedImages")}{" "}
          </span>
        )}
        {state.alternateImagesError && (
          <span style={styles.associatedStatus} role="alert">
            {<OwnedMessage source={String(state.alternateImagesError ?? "")} />}{" "}
            <button className="mly-text-action" type="button" onClick={onRetryAssociated}>
              {" "}
              {t("appRetry")}{" "}
            </button>
          </span>
        )}
        {!state.isFetchingAlternates &&
          !state.alternateImagesError &&
          !state.alternateImages.length && (
            <span>
              {" "}
              {t("appNoAssociatedImagesAvailableSelectASignOrObject")}{" "}
            </span>
          )}
        {associatedCards}
      </div>
    </div>
  );
}
