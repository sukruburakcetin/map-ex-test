/** @jsx jsx */
import { React, jsx } from "jimu-core";
import * as styles from "../styles/viewerSurface";
import { ImageryLoading } from "./ImageryLoading";
import * as Icons from "./Icons";
import type { LocaleValue } from "../i18n/WidgetLocale";
export interface ViewerSurfaceProps {
  guidance?: import('../features/coverage/CoverageGuide').CoverageGuideStatus;
  onGuideAction?: (action: NonNullable<import('../features/coverage/CoverageGuide').CoverageGuideStatus['action']>) => void;
  children: React.ReactNode;
  viewerRef: React.Ref<HTMLDivElement>;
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
/** Keep React overlays outside the SDK-owned viewer node; refs and interaction owners remain external. */
export function ViewerSurface({
  children,
  guidance, onGuideAction, viewerRef,
  measurementRef,
  t,
  imageId,
  isLoading,
  turboLoading,
  featuresLoading,
  noImageMessageVisible,
  loading,
  lasso,
}: ViewerSurfaceProps) {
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
      <div ref={measurementRef} style={styles.measurement}></div>
      {featuresLoading && (
        <div style={styles.featuresLoadingBadge}>
          <div style={styles.featuresLoadingSpinner} />
          <span style={styles.featuresLoadingText}>
            {" "}
            {t("appLoadingFeatures")}{" "}
          </span>
        </div>
      )}

      {/* Loading feedback preserves the previous image while the selection opens. */}
      <ImageryLoading {...loading} />
      {!imageId && !isLoading && !turboLoading && !noImageMessageVisible && (
        <div style={{...styles.initialStateContainer, background:"var(--mly-theme-panel)", backdropFilter:"none", WebkitBackdropFilter:"none",transition:"none",overflowY:"auto",justifyContent:"flex-start"}}>
          <div style={{margin:"auto",padding:"12px 18px",maxWidth:"100%",textAlign:"center",overflowWrap:"anywhere",color:"var(--mly-theme-text)"}}>
            <div style={{fontSize:"1rem",fontWeight:600,lineHeight:1.35}}>
              {guidance?.text || t("appClickAPointToViewImagery")}
            </div>
            {guidance?.action && guidance.label && !guidance.busy &&
              <button type="button" className="mx-find" onClick={()=>{
                if (guidance.action) onGuideAction?.(guidance.action);
              }}>{guidance.label}</button>}
          </div>
        </div>
      )}
      {noImageMessageVisible && (
        <div style={styles.noImageContainer}>
          <div className="no-image-card" style={styles.noImageContent}>
            <div style={styles.noImageIcon}>
              <Icons.NoImage size={32} />
            </div>

            <span> {t("appNoNearbyMapillaryImageryFound")} </span>
          </div>
        </div>
      )}

      {children}
    </div>
  );
}
