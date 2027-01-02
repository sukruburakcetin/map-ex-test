/** @jsx jsx */
import { React, jsx } from "jimu-core";
import * as styles from "../styles/viewerSurface";
import { ImageryLoading } from "./ImageryLoading";
import { nextSplashScene } from "../styles/splashScreen";
import { useWidgetLocale } from "../i18n/WidgetLocale";
import type { LocaleValue } from "../i18n/WidgetLocale";

const observerStyles = {
  pin: {position:'absolute',zIndex:12,pointerEvents:'none',
        transform:'translate(-50%,-100%)',textAlign:'center'},
  label: {display:'block',background:'#10323ae6',color:'white',fontSize:11,lineHeight:'15px',fontWeight:600,
          padding:'1px 6px',borderRadius:6,border:'1px solid #42e9ff99'},
  stem: {display:'block',width:2,height:8,background:'white',margin:'auto'},
  dot: {display:'block',margin:'-5px auto',width:10,height:10,borderRadius:'50%',background:'#00bfd7',
          border:'2px solid white',boxShadow:'0 0 0 4px #00d7f055,0 1px 5px #000'}
} as const;

export interface ViewerSurfaceProps {
  folderUrl?: string;
  preparing?: boolean;
  guidance?: import('../features/coverage/CoverageGuide').CoverageGuideStatus;
  onGuideAction?: (action: NonNullable<import('../features/coverage/CoverageGuide').CoverageGuideStatus['action']>) => void;
  children: React.ReactNode;
  viewerRef: React.Ref<HTMLDivElement>;
  observerRef?: React.Ref<HTMLDivElement>;
  observerLabel?:string;
  measurementRef: React.Ref<HTMLDivElement>;
  t: LocaleValue["t"];
  imageId: string | null;
  isLoading: boolean;
  turboLoading?: boolean;
  featuresLoading?: boolean;
  noImageMessageVisible: boolean;
  loading: React.ComponentProps<typeof ImageryLoading>;
  lasso: {
    drawingRef?: React.Ref<SVGSVGElement>;
    previewRef?:React.Ref<SVGPolygonElement>;
    contours?: React.Ref<SVGSVGElement>;
    active: boolean;
    outline?: string;
    completed?: boolean;
    hidden?: boolean;
    prior?: readonly {id:number;path:string;color:string}[];
    polygon: readonly [number, number][];
    onStart: React.PointerEventHandler<SVGSVGElement>;
    onMove: React.PointerEventHandler<SVGSVGElement>;
    onEnd: React.PointerEventHandler<SVGSVGElement>;
    onCancel: React.PointerEventHandler<SVGSVGElement>;
  };
}
/** The viewer and coverage footer share one test for who presents the next action. */
export function showsOpening(state: Pick<ViewerSurfaceProps, "imageId" | "isLoading" | "turboLoading" | "noImageMessageVisible">, resolving: boolean) {
  return !state.imageId && !state.isLoading && !resolving && !state.turboLoading && !state.noImageMessageVisible;
}

/** Keep React overlays outside the SDK-owned viewer node; refs and interaction owners remain external. */
export function ViewerSurface({
  children,
  folderUrl, preparing, guidance, onGuideAction, viewerRef,
  measurementRef,observerRef,observerLabel,
  t,
  imageId,
  isLoading,
  turboLoading,
  featuresLoading,
  noImageMessageVisible,
  loading,
  lasso,
}: ViewerSurfaceProps) {
  const { locale } = useWidgetLocale();
  const opening = showsOpening({imageId, isLoading, turboLoading, noImageMessageVisible}, !!loading.loading);
  const selected = React.useRef<string | undefined>(undefined);
  const [scene, setScene] = React.useState<string>();
  const [loaded, setLoaded] = React.useState(false);
  React.useEffect(() => {
    if (!opening || !folderUrl || selected.current === folderUrl) return;
    selected.current = folderUrl;
    let storage: Storage | undefined;
    try { storage = window.localStorage; } catch { /* Storage is optional in embeds. */ }
    setLoaded(false);
    setScene(nextSplashScene(folderUrl, document.baseURI, storage));
  }, [opening, folderUrl]);
  const city = scene?.split("/").pop()?.split(".")[0] ?? "";
  const waiting = preparing && !guidance?.action && !guidance?.busy;
  return (
    <div style={styles.container}>
      {/* This empty div is controlled by Mapillary, React will never touch its internals */}
      <div dir="ltr" ref={viewerRef} style={styles.viewer} />
      {lasso.contours && <svg ref={lasso.contours} aria-hidden="true"
        style={styles.contours}/>}
      {lasso.active && (
        <svg
          ref={lasso.drawingRef}
          style={styles.lasso}
          onPointerDown={lasso.onStart}
          onPointerMove={lasso.onMove}
          onPointerUp={lasso.onEnd}
          onPointerLeave={lasso.onEnd}
          onPointerCancel={lasso.onCancel}
        >
          {lasso.prior?.map(entry=>
            <polygon key={entry.id} points={entry.path} pointerEvents="none" fill="none"
              stroke={entry.color} strokeWidth="1.5" opacity={0.6} strokeLinejoin="round"
              filter="drop-shadow(0 0 1px #00181c)"/>)}
          {!lasso.hidden && lasso.polygon.length > 0 && (
            <polygon
              ref={lasso.completed ? undefined : lasso.previewRef}
              points={lasso.polygon.map((p) => `${p[0]},${p[1]}`).join(" ")}
              fill={lasso.outline ?? "cyan"} fillOpacity={0.05}
              stroke={lasso.outline ?? "cyan"} strokeLinejoin="round"
              strokeWidth="2" filter={lasso.completed ? "drop-shadow(0 0 1px #00181c)" : undefined}
              strokeDasharray={lasso.completed ? undefined : "4 2"}
            />
          )}
        </svg>
      )}
      {observerRef && <div ref={observerRef} hidden style={observerStyles.pin}>
        {observerLabel && <React.Fragment><span style={observerStyles.label}>{observerLabel}</span>
        <span style={observerStyles.stem}/></React.Fragment>}
        <span style={observerStyles.dot}/>
      </div>}
      <div ref={measurementRef} style={styles.measurement}></div>
      {featuresLoading && !loading.loading && !noImageMessageVisible && (
        <div role="status" style={{...styles.featuresLoadingBadge,background:'var(--mly-theme-panel)',width:'max-content',maxWidth:'94%',whiteSpace:'normal',overflowWrap:'anywhere',boxSizing:'border-box'}}>
          <style>{`@media(prefers-reduced-motion:reduce){.mx-feature-spinner{animation:none!important}}`}</style>
          <div aria-hidden="true" className="mx-feature-spinner" style={{...styles.featuresLoadingSpinner,borderColor:'var(--mly-theme-border)',borderTopColor:'var(--mly-theme-accent)'}} />
          <span style={{...styles.featuresLoadingText,color:'var(--mly-theme-text)',fontSize:'.8125rem'}}>
            {" "}
            {t("appLoadingFeatures")}{" "}
          </span>
        </div>
      )}

      {/* Loading feedback preserves the previous image while the selection opens. */}
      <ImageryLoading {...loading} />
      {opening && (
        <div className="mx-opening" data-art={loaded || undefined} style={{...styles.initialStateContainer, background:"var(--mly-theme-panel)", backdropFilter:"none", WebkitBackdropFilter:"none",transition:"none",overflowY:"auto",justifyContent:"flex-start"}}>
          <style>{`
            .mx-opening { container: mx-start / size; scrollbar-color:var(--mly-theme-border) transparent; scrollbar-width:thin }
            .mx-opening-copy { margin:auto; flex:none; box-sizing:border-box; padding:16px; max-inline-size:min(100%,26rem);
              text-align:center; overflow-wrap:anywhere; color:var(--mly-theme-text); line-height:1.4 }
            .mx-opening-copy strong { display:block; font-size:1.125rem; font-weight:600; margin-block-end:5px }
            .mx-opening-copy [role=status] { font-size:.875rem; color:var(--mly-theme-muted) }
            .mx-opening-copy svg { display:block; margin:0 auto 12px; color:var(--mly-theme-accent) }
            .mx-opening .mx-opening-copy button.mx-find { display:inline-flex; align-items:center; justify-content:center;
              background:var(--mly-theme-accent); color:var(--mly-theme-panel); margin-block-start:14px; padding:7px 16px;
              min-block-size:40px; max-inline-size:100%; box-sizing:border-box; white-space:normal; overflow-wrap:anywhere;
              border:1px solid transparent; border-radius:4px; font-size:.875rem; font-weight:600; cursor:pointer }
            .mx-opening-copy button.mx-find:hover { text-decoration:underline; text-underline-offset:3px }
            .mx-opening-copy button.mx-find:focus-visible { outline:2px solid currentColor; outline-offset:-4px }
            @media (any-pointer:coarse) { .mx-opening .mx-opening-copy button.mx-find { min-block-size:44px } }
            @container mx-start (max-height:265px) { .mx-opening-copy svg { height:38px; margin-bottom:6px } }
            @container mx-start (max-height:205px) or (max-width:230px) {
              .mx-opening-copy svg { display:none }
              .mx-opening-copy { padding:10px }
            }
            @container mx-start (max-height:145px) { .mx-opening-copy strong { display:none } }
            .mx-opening .mx-scene { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; pointer-events:none; opacity:0 }
            .mx-opening[data-art] .mx-scene { opacity:1 }
            .mx-opening[data-art]::after { content:""; position:absolute; inset:0; pointer-events:none;
              background:linear-gradient(to top,#081117fa 0%,#081117cf 48%,#08111722 100%) }
            .mx-opening[data-art] .mx-opening-copy { position:relative; z-index:1; margin:auto 0 0; align-self:flex-start;
              text-align:start; color:white; padding:clamp(16px,5cqi,52px); max-inline-size:min(100%,35rem);
              background:linear-gradient(to top,#08111788,#08111766 85%,transparent) }
            .mx-opening[data-art] .mx-opening-copy strong { font-size:.875rem; color:#93f4d1 }
            .mx-opening[data-art] [role=status] { color:#f4f8fa }
            .mx-opening[data-art] button.mx-find { background:#60e6b3; color:#10221d }
            .mx-opening-motto { font-weight:650; font-size:clamp(1.25rem,5cqi,2.5rem); line-height:1.12; margin-block-end:12px }
            .mx-scene-credit { position:absolute; z-index:1; inset-inline-end:12px; bottom:10px; color:white; pointer-events:none; font-size:.75rem }
            @container mx-start (min-width:560px) {
              .mx-opening[data-art]::after { background:linear-gradient(to right,#081117eb,#081117b8 64%,#08111711),linear-gradient(to top,#081117e6,transparent 30%) }
              .mx-opening[data-art]:dir(rtl)::after { transform:scaleX(-1) }
              .mx-opening[data-art] .mx-opening-copy { margin-block:auto; max-inline-size: min(68%,35rem); background:none }
            }
            @container mx-start (max-width:559px) or (max-height:300px) { .mx-scene-credit { display:none } }
            @container mx-start (max-height:235px) {
              .mx-opening[data-art] .mx-opening-copy { padding:12px; background:#081117b8; width:100% }
              .mx-opening-motto { font-size:1.125rem; margin-bottom:5px }
            }
            @container mx-start (max-height:155px) { .mx-opening-motto { display:none } }
            @media(prefers-reduced-motion:no-preference) {
              .mx-opening .mx-scene { transition:opacity 180ms ease-out }
              .mx-opening .mx-find { animation:mx-ready 180ms ease-out }
              @keyframes mx-ready { from {opacity:.65} to {opacity:1} }
            }
          `}</style>
          {scene && <img key={scene} className="mx-scene" alt="" decoding="async" src={scene}
            onLoad={() => setLoaded(true)} onError={() => { setLoaded(false); setScene(undefined); }} />}
          {loaded && destinations[city] && <small className="mx-scene-credit">
            {captions[locale.split("-")[0]] || "Illustration"} · <bdi>{destinations[city]}</bdi>
          </small>}
          <div className="mx-opening-copy">
            {!loaded && !guidance?.busy && guidance?.action !== "retry" && (
              <svg width="96" height="60" viewBox="0 0 96 60" aria-hidden="true" focusable="false" fill="none" stroke="currentColor">
                <path stroke="var(--mly-theme-border)" d="M4 34 54 4M25 55 86 18M14 12 76 49M5 21 59 54M35 7 90 40"/>
                <path d="M43 35 53 6Q70 9 80 25Z" fill="currentColor" fillOpacity=".16"/>
                <path d="M12 54 43 35" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 6"/>
                <circle cx="43" cy="35" r="6" fill="currentColor" stroke="var(--mly-theme-panel)" strokeWidth="2"/>
              </svg>
            )}
            <strong>{t("uiMapillaryExplorer")}</strong>
            {loaded && <div className="mx-opening-motto">{t("uiFindYourPointOfView")}</div>}
            <div role="status" aria-atomic="true">
              {waiting ? t("uiPreparingYourTools") : guidance?.text || t("appClickAPointToViewImagery")}
            </div>
            {guidance?.action && guidance.label && !guidance.busy &&
              <button type="button" className="mly-text-action mx-find" onClick={()=>{
                if (guidance.action) onGuideAction?.(guidance.action);
              }}>{guidance.label}</button>}
          </div>
        </div>
      )}
      {noImageMessageVisible && !loading.loading && (
        <div style={{...styles.noImageContainer,background:'var(--mly-theme-panel)',backdropFilter:'none',WebkitBackdropFilter:'none',overflowY:'auto',alignItems:'flex-start'}}>
          <div role="status" aria-atomic="true" style={{margin:'auto',padding:'10px 14px',textAlign:'center',lineHeight:1.4,overflowWrap:'anywhere',color:'var(--mly-theme-text)'}}>
            <strong>{t("appNoNearbyMapillaryImageryFound")}</strong>
            <div style={{fontSize:'.875rem',color:'var(--mly-theme-muted)'}}>{t("uiTryANearbyAreaOrZoomCloser")}</div>
          </div>
        </div>
      )}

      {children}
    </div>
  );
}

const destinations: Record<string, string> = {
  istanbul: "Istanbul, Türkiye", "new-york": "New York, USA", paris: "Paris, France",
  lisbon: "Lisbon, Portugal", tokyo: "Tokyo, Japan", "cape-town": "Cape Town, South Africa"
};
const captions: Record<string, string> = {
  ar:"رسم توضيحي", de:"Illustration", es:"Ilustración", fr:"Illustration", it:"Illustrazione",
  ja:"イラスト", ko:"일러스트", pt:"Ilustração", tr:"İllüstrasyon", zh:"插圖"
};
