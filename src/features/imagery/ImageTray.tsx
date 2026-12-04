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
  const nearbyLabel = <OwnedMessage source="Nearby ({value0})" values={{ value0: String(state.nearbyImages?.length ?? 0) }} />;
  return (
    <div className="mapillary-image-tray" style={styles.nearbyContainer}>
      <style>{styles.responsiveCss}</style>
      <div style={styles.nearbyHeader}>
        {state.selectedFeatureMetadata ? (
          <div role="tablist" aria-label={t("appImageSources")} style={styles.tabs}>
            {(["nearby", "object"] as const).map((tab) => {
              const selected = (state.imageTrayTab || "nearby") === tab;
              return (
                <button className="mly-text-action" key={tab} role="tab" aria-selected={selected}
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
        {(state.nearbyImages ?? []).map((img) => {
          // Pending clicks highlight immediately without replacing the current image ID.
          const isCurrent = selectedNearbyId
            ? img.id === selectedNearbyId
            : img.id === state.imageId;
          const creator = img.creator?.username ?? "";
          const date = new Date(img.captured_at).toLocaleDateString(
            formatLocale,
            {
              year: "numeric",
              month: "short",
            },
          );
          return (
            <div
              key={img.id}
              className="mapillary-nearby-card"
              onClick={() => {
                void onSelectNearby(img);
              }}
              onMouseEnter={() => onHighlightNearby(img)}
              onMouseLeave={() => onHighlightNearby(null)}
              style={styles.nearbyCard(isCurrent)}
            >
              <div style={styles.nearbyPhoto}>
                <img
                  src={img.thumb_512_url ?? img.thumb_256_url}
                  alt=""
                  loading="lazy"
                  style={styles.nearbyThumbnail}
                />
              </div>
              <div style={styles.caption}>
                <div dir="auto" title={creator || undefined} style={styles.creator}>{creator}</div>
                <div style={styles.captureDate}>{date}</div>
              </div>
            </div>
          );
        })}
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
            <button className="mly-text-action" onClick={onRetryAssociated}>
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
        {state.alternateImages.map((img) => (
          <button
            className="mapillary-associated-card"
            type="button"
            key={img.id}
            onClick={() => void onSelectAssociated(img)}
            aria-label={owned("Open associated image {value0}", {
              value0: String(img.id),
            })}
            title={`${img.detectionLabel || "Detected object"} · ${Number.isFinite(img.capturedAt) ? new Date(img.capturedAt).toLocaleDateString(formatLocale) : t("appDateUnavailable")}`}
            style={styles.associatedCard(img.id === state.imageId)}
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
                {Number.isFinite(img.capturedAt)
                  ? new Date(img.capturedAt).toLocaleDateString(formatLocale, { year: "numeric", month: "short", day: "numeric" })
                  : t("appDateUnavailable")}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
