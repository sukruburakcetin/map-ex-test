/** @jsx jsx */
import { browseButtons } from '../../utils/browseButtons';
import { React, jsx } from "jimu-core";
import * as styles from "../../styles/imageTray";
import { OwnedMessage, type LocaleValue } from "../../i18n/WidgetLocale";
import type { NearbyImage, AssociatedImage } from "../../components/types";
/** Only the image-tray fields; SDK, request and selection ownership stay in the widget. */
const browseImages = browseButtons('button.mapillary-nearby-card,button.mapillary-associated-card');
export interface ImageTrayState {
  imageTrayTab?: "nearby" | "object";
  selectedFeatureMetadata?: {
    id: string;
  };
  nearbyCanExpand?: boolean;
  nearbyFailure?: { imageId: string; expanded: boolean } | null;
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
  onSearchMore(expanded?: boolean): void;
  onClose(): void;
  onNearbyPointerEnter: React.PointerEventHandler<HTMLDivElement>;
  onNearbyPointerLeave(): void;
  onSelectNearby(image: NearbyImage): void | Promise<void>;
  onHighlightNearby(image: NearbyImage | null): void;
  onSelectAssociated(image: AssociatedImage): void | Promise<void>;
  onRetryAssociated(): void;
}
function validBox(box: AssociatedImage["detectionBounds"]) {
  return box && box.x >= 0 && box.y >= 0 && box.width > 0 && box.height > 0 &&
    box.x + box.width <= 1 && box.y + box.height <= 1 ? box : undefined;
}

function ObjectPreview({image, zoom, fallback}: {image:AssociatedImage; zoom:boolean; fallback:string}) {
  const [ratio,setRatio] = React.useState(0);
  const box = validBox(image.detectionBounds);
  const failed = ratio < 0 || !image.thumbUrl;
  return <span className="mx-object-photo" style={styles.associatedPreview}>
    {failed ? <span className="mx-missing-photo">{fallback}</span> :
      <span style={styles.associatedImageFrame(ratio,zoom ? box : undefined)}>
        <span className="mx-object-hover" style={{transformOrigin: box
          ? `${(box.x + box.width / 2) * 100}% ${(box.y + box.height / 2) * 100}%`
          : "center"}}>
          <img src={image.thumbUrl} alt="" loading="lazy" decoding="async"
            onError={()=>setRatio(-1)}
            onLoad={({currentTarget:img})=>setRatio(img.naturalHeight ? img.naturalWidth/img.naturalHeight : -1)}
            style={styles.associatedThumbnail}/>
          {box && ratio > 0 && <svg aria-hidden="true" viewBox="0 0 1 1" preserveAspectRatio="none" style={styles.detectionOutline}>
            <rect {...box} fill="none" stroke="#111" strokeWidth={4} vectorEffect="non-scaling-stroke"/>
            <rect {...box} fill="none" stroke="#ffe45e" strokeWidth={2} vectorEffect="non-scaling-stroke"/>
          </svg>}
        </span>
      </span>}
  </span>;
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
  const trayId = React.useId();
  const tray = React.useRef<HTMLDivElement>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  React.useLayoutEffect(() => {
    const host = tray.current?.closest(".mx-shell, .mly-fullscreen-imagery");
    const active = host?.ownerDocument.activeElement;
    if (active && host?.contains(active) && !tray.current?.contains(active)) opener.current = active as HTMLElement;
  }, []);
  const closeTray = () => {
    const node = tray.current;
    if (node?.contains(node.ownerDocument.activeElement)) {
      const host = node.closest(".mx-shell, .mly-fullscreen-imagery");
      const target = opener.current;
      if (target && host?.contains(target)) target.focus({preventScroll:true});
      if (node.contains(node.ownerDocument.activeElement))
        host?.querySelector<HTMLElement>(".mly-info-toggle, .mx-commands .mx-size")?.focus({preventScroll:true});
    }
    onClose();
  };
  const isNearby = !state.selectedFeatureMetadata || state.imageTrayTab !== "object";
  // Both rows stay mounted for scroll continuity. Rebuild each row independently.
  const { nearbyImages, alternateImages, imageId } = state;
  const failure = !state.nearbyLoading && state.nearbyFailure?.imageId===imageId ? state.nearbyFailure : null;
  const currentNearbyId = selectedNearbyId || imageId;
  const strip = React.useRef<HTMLDivElement>(null);
  const objects = React.useRef<HTMLDivElement>(null);
  const [zoom,setZoom] = React.useState(true);
  const count = isNearby ? nearbyImages?.length ?? 0 : alternateImages.length;
  const activeId = isNearby ? currentNearbyId : imageId;
  const [edges, setEdges] = React.useState(0);
  React.useEffect(() => {
    const row = isNearby ? strip.current : objects.current;
    if (!row || count < 2) return;
    let previousEdges = -1;
    const sync = () => {
      const offset = Math.abs(row.scrollLeft);
      const next = (offset > 1 ? 1 : 0) | (row.scrollWidth - row.clientWidth - offset > 1 ? 2 : 0);
      if (next === previousEdges) return;
      previousEdges = next;
      setEdges(next);
    };
    sync();
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(sync);
    observer?.observe(row);
    row.addEventListener("scroll", sync, {passive:true});
    return () => { observer?.disconnect(); row.removeEventListener("scroll",sync); };
  }, [isNearby,count]);
  React.useEffect(() => {
    const row = isNearby ? strip.current : objects.current;
    if (!row || !activeId) return;
    const active = row.querySelector<HTMLElement>('[aria-current="true"]');
    if (!active) return;
    const bounds = row.getBoundingClientRect(), item = active.getBoundingClientRect();
    if (item.left < bounds.left || item.right > bounds.right)
      row.scrollLeft += item.left - bounds.left - (row.clientWidth - item.width)/2;
  }, [activeId,isNearby,isNearby ? nearbyImages : alternateImages]);
  const page = (forward:boolean) => {
    const row = isNearby ? strip.current : objects.current;
    if (!row) return;
    const direction = getComputedStyle(row).direction === 'rtl' ? -1 : 1;
    const stride = (row.querySelector(".mapillary-nearby-card,.mapillary-associated-card")?.getBoundingClientRect().width || 1) + 5;
    row.scrollLeft += direction * (forward ? 1 : -1) * stride * Math.max(1,Math.floor(row.clientWidth/stride));
  };
  const edge = (forward:boolean) => {
    const label = forward ? owned("Next results") : owned("Previous results");
    const inactive = !(edges & (forward ? 2 : 1));
    return <button type="button" className="mx-film-edge" aria-label={label} title={label}
      aria-disabled={inactive} tabIndex={inactive ? -1 : 0} aria-controls={trayId+(isNearby ? "-panel-nearby" : "-panel-object")} onClick={()=>{ if (!inactive) page(forward); }}>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d={forward ? "M6 3l5 5-5 5" : "M10 3L5 8l5 5"}/>
      </svg>
    </button>;
  };
  const nearbyCards = React.useMemo(() => {
    let month: Intl.DateTimeFormat | undefined;
    return (nearbyImages ?? []).map((img, index) => {
      // Pending clicks highlight immediately without replacing the current image ID.
      const isCurrent = img.id === currentNearbyId;
      const creator = img.creator?.username ?? "";
      const captured = new Date(img.captured_at);
      const date = Number.isFinite(img.captured_at) && Number.isFinite(captured.getTime())
        ? (month ??= new Intl.DateTimeFormat(formatLocale, { year: "numeric", month: "short", day: "numeric" })).format(captured)
        : t("appDateUnavailable");
      return (
        <button type="button"
          aria-current={isCurrent ? "true" : undefined}
          aria-label={[t("appNearbyImages"), index + 1, creator, date].filter(Boolean).join(" · ")}
          key={img.id}
          title={[creator,date].filter(Boolean).join(" · ")}
          className="mly-text-action mly-compact-action mapillary-nearby-card"
          onClick={() => {
            void onSelectNearby(img);
          }}
          onFocus={() => onHighlightNearby(img)}
          onBlur={() => onHighlightNearby(null)}
          onMouseEnter={() => onHighlightNearby(img)}
          onMouseLeave={() => onHighlightNearby(null)}
          style={styles.nearbyCard(isCurrent)}
        >
          <span style={styles.nearbyPhoto}>
            {(img.thumb_256_url || img.thumb_512_url) && <img
              key={JSON.stringify([img.thumb_256_url,img.thumb_512_url])}
              src={img.thumb_256_url || img.thumb_512_url || undefined}
              decoding="async"
              onError={event => {
                const node = event.currentTarget;
                if (img.thumb_512_url && node.getAttribute("src") !== img.thumb_512_url)
                  node.src = img.thumb_512_url;
                else node.hidden = true;
              }}
              alt=""
              loading="lazy"
              style={styles.nearbyThumbnail}
            />}
            <span className="mx-missing-photo">{t("previewUnavailable")}</span>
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
          aria-label={[owned("Open associated image {value0}", {
            value0: String(img.id),
          }), captionDate, img.detectionLabel, validBox(img.detectionBounds) ? t("appOutlined") : t("appOutlineUnavailable")].filter(Boolean).join(" · ")}
          title={`${img.detectionLabel || t("appAssociatedCameraCapture")} · ${titleDate}`}
          style={styles.associatedCard(img.id === imageId)}
        >
          <ObjectPreview key={img.thumbUrl} image={img} zoom={zoom} fallback={t("previewUnavailable")}/>
          <span style={styles.caption}>
            <span dir="auto" style={styles.creator}>
              {validBox(img.detectionBounds) ? t("appOutlined") : t("appOutlineUnavailable")}
            </span>
            <span style={styles.captureDate}>
              {captionDate}
            </span>
          </span>
        </button>
      );
    });
  }, [alternateImages, imageId, formatLocale, t, owned, onSelectAssociated, zoom]);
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
    <div ref={tray} className="mapillary-image-tray" style={styles.nearbyContainer}
      onKeyDown={event => {
        if (event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        closeTray();
      }}>
      <style>{styles.responsiveCss}{`
        .mapillary-image-tray .mx-film > div > :is([role=status],[role=alert]) {
          font-size:.8125rem!important;line-height:1.35;white-space:normal;overflow-wrap:anywhere;max-height:100%;overflow:auto;box-sizing:border-box
        }
        .mapillary-image-tray [role=alert] button {min-height:var(--mx-target,32px);color:var(--mly-theme-accent);text-decoration:underline}
        .mapillary-image-tray .mx-film > div button:focus-visible {outline:3px solid var(--mly-theme-accent,#53dc9b);outline-offset:-4px;box-shadow:inset 0 0 0 5px #10231c}
      `}</style>
      <div className="mx-film-header" style={styles.nearbyHeader}>
        {state.selectedFeatureMetadata ? (
          <div role="tablist" onKeyDown={handleTabKey} aria-label={t("appImageSources")} style={styles.tabs}>
            {(["nearby", "object"] as const).map((tab) => {
              const selected = (state.imageTrayTab || "nearby") === tab;
              return (
                <button className="mly-text-action" key={tab} type="button" role="tab" id={trayId+"-tab-"+tab} aria-controls={trayId+"-panel-"+tab} tabIndex={selected ? 0 : -1} aria-selected={selected}
                  onClick={() => onChangeTab(tab)} style={styles.tab(selected)}>
                  {tab === "nearby" ? nearbyLabel :
                    <OwnedMessage source="Selected object ({value0})" values={{ value0: String(state.alternateImages.length) }} />}
                </button>
              );
            })}
          </div>
        ) : <span style={styles.nearbyTitle}>{nearbyLabel}</span>}
        {!isNearby && alternateImages.some(img=>validBox(img.detectionBounds)) &&
          <button className="mx-object-zoom" type="button" onClick={()=>setZoom(value=>!value)}
            title={t(zoom?"uiMiniZoomOut":"uiMiniZoomIn")} aria-label={t(zoom?"uiMiniZoomOut":"uiMiniZoomIn")}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <circle cx="8" cy="8" r="6"/><path d="M12.5 12.5L18 18M5 8H11"/>{!zoom && <path d="M8 5V11"/>}
            </svg>
          </button>}
        {isNearby && failure ?
          <span role="alert" style={{...styles.nearbyLoading,display:'flex',alignItems:'center',gap:6,flexWrap:'wrap'}}>
            {t("appNearbyImages")} · {t("imageInfoUnavailable")}
            <button type="button" className="mly-text-action" style={styles.searchMore}
              onClick={()=>{strip.current?.focus({preventScroll:true});onSearchMore(failure.expanded);}}>
              {t("appRetry")}
            </button>
          </span>
          : isNearby && state.nearbyLoading && !!nearbyImages?.length ?
          <span role="status" style={styles.nearbyLoading}>{t("appNearbyLoadingCaptures")}</span>
          : isNearby && state.nearbyCanExpand && (
          <button
            className="mly-text-action"
            type="button"
            disabled={!!state.nearbyLoading}
            title={t("appNearbySearchMoreHint")}
            onClick={()=>{strip.current?.focus({preventScroll:true});onSearchMore();}}
            style={styles.searchMore}
          >
            {t("appNearbySearchMore")}
          </button>
        )}
        <button type="button" onClick={closeTray} style={styles.nearbyClose} aria-label={t("uiClose")} title={t("uiClose")}>
          ✕
        </button>
      </div>

      {/* Rows stay mounted while switching tabs, preserving independent scroll positions. */}
      <div className="mx-film" hidden={!isNearby}>
        {isNearby && count > 1 && edge(false)}
      <div ref={strip} tabIndex={-1}
        role={state.selectedFeatureMetadata ? "tabpanel" : "group"} onKeyDown={browseImages}
        id={trayId+"-panel-nearby"} aria-labelledby={state.selectedFeatureMetadata ? trayId+"-tab-nearby" : undefined}
        aria-label={state.selectedFeatureMetadata ? undefined : t("appNearbyImages")}
        aria-busy={!!state.nearbyLoading}
        onPointerEnter={onNearbyPointerEnter}
        onPointerLeave={onNearbyPointerLeave}
        style={styles.nearbyRow(!isNearby)}
      >
        {state.nearbyLoading && !state.nearbyImages?.length && (
          <span role="status" style={styles.nearbyLoading}>
            {t("appNearbyLoadingCaptures")}
          </span>
        )}
        {!failure && !state.nearbyLoading && !state.nearbyImages?.length && (
          <span role="status" style={styles.associatedStatus}>{t("appNoNearbyMapillaryImageryFound")}</span>
        )}
        {nearbyCards}
      </div>
        {isNearby && count > 1 && edge(true)}
      </div>
      <div className="mx-film" hidden={isNearby || !state.selectedFeatureMetadata}>
        {!isNearby && count > 1 && edge(false)}
      <div ref={objects} tabIndex={-1}
        role={state.selectedFeatureMetadata ? "tabpanel" : "group"} onKeyDown={browseImages}
        id={trayId+"-panel-object"} aria-labelledby={state.selectedFeatureMetadata ? trayId+"-tab-object" : undefined}
        aria-label={state.selectedFeatureMetadata ? undefined : t("appSelectedObjectImages")}
        aria-busy={state.isFetchingAlternates}
        style={styles.nearbyRow(isNearby || !state.selectedFeatureMetadata)}
      >
        {state.isFetchingAlternates && (
          <span style={styles.associatedStatus} role="status">
            {" "}
            {t("appLoadingAssociatedImages")}{" "}
          </span>
        )}
        {!state.isFetchingAlternates && state.alternateImagesError && (
          <span style={styles.associatedStatus} role="alert">
            {<OwnedMessage source={String(state.alternateImagesError ?? "")} />}{" "}
            <button className="mly-text-action" type="button" onClick={()=>{
              objects.current?.focus({preventScroll:true});
              onRetryAssociated();
            }}>
              {" "}
              {t("appRetry")}{" "}
            </button>
          </span>
        )}
        {!state.isFetchingAlternates &&
          !state.alternateImagesError &&
          !state.alternateImages.length && (
            <span role="status" style={styles.associatedStatus}>
              {" "}
              {t("appNoAssociatedImagesAvailableSelectASignOrObject")}{" "}
            </span>
          )}
        {associatedCards}
      </div>
        {!isNearby && count > 1 && edge(true)}
      </div>
    </div>
  );
}
