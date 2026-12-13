import type { React } from 'jimu-core';
/** Point-cloud tool presentation. Runtime owns picking, measurement and selection resources. */
export function cloudMeasurePanelStyle(isMeasureMode: boolean | undefined): React.CSSProperties {
    return {
        marginTop: "4px",
        background: isMeasureMode ? "rgba(25, 25, 25, 0.85)" : "rgba(20, 20, 20, 0.6)",
        backdropFilter: "blur(10px)",
        borderRadius: "6px",
        padding: "5px",
        width: "96px",
        border: isMeasureMode ? "1px solid rgba(30, 144, 255, 0.5)" : "1px solid rgba(255, 255, 255, 0.15)",
        boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
        display: "flex",
        flexDirection: "column",
        pointerEvents: "auto",
        boxSizing: "border-box",
    };
}
export const cloudToolToggleStyle: React.CSSProperties = { gap: "4px", minHeight: 16,
    background: "none",
    border: "none",
    padding: 0,
    margin: 0,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    cursor: "pointer",
    color: "white",
};
export function cloudMeasureHeadingStyle(isMeasureMode: boolean | undefined): React.CSSProperties { return { display: "inline-flex", alignItems: "center", gap: "4px", whiteSpace: "nowrap", fontSize: "10px", fontWeight: 600, color: isMeasureMode ? "#1e90ff" : "rgba(255,255,255,0.7)" }; }
export const cloudToolIconStyle: React.CSSProperties = { flexShrink: 0, marginRight: 0, verticalAlign: "bottom" };
export function cloudMeasureTrackStyle(isMeasureMode: boolean | undefined): React.CSSProperties {
    return { flexShrink: 0,
        width: "16px",
        height: "8px",
        borderRadius: "4px",
        background: isMeasureMode ? "var(--mly-theme-check, #37d582)" : "var(--mly-theme-border, #727272)",
        position: "relative",
    };
}
export function cloudMeasureThumbStyle(isMeasureMode: boolean | undefined): React.CSSProperties {
    return {
        position: "absolute",
        top: "1px",
        left: isMeasureMode ? "9px" : "1px",
        width: "6px",
        height: "6px",
        borderRadius: "50%",
        background: "var(--mly-theme-panel, white)",
        transition: "left 0.2s",
    };
}
export const cloudToolHelpStyle: React.CSSProperties = { marginTop: "4px", fontSize: "11px", lineHeight: 1.35, overflowWrap: "anywhere", color: "var(--mly-theme-muted, #b9d4c4)", textAlign: "start" };
export const cloudToolNextStepStyle: React.CSSProperties = {
  color: "var(--mly-theme-text, #e0eee5)",
  fontSize: 10,
  lineHeight: 1.4,
  textAlign: "start",
  overflowWrap: "anywhere",
};
export const cloudToolClearStyle: React.CSSProperties = {
    marginTop: "5px",
    width: "100%",
    background: "rgba(255,0,0,0.2)",
    border: "1px solid rgba(255,0,0,0.4)",
    color: "#ffcccc",
    borderRadius: "3px",
    padding: "2px 0",
    fontSize: "10px",
    cursor: "pointer",
    fontWeight: 600,
};
export function cloudLassoPanelStyle(isLassoMode: boolean | undefined): React.CSSProperties {
    return {
        marginTop: "4px",
        background: isLassoMode ? "rgba(25, 25, 25, 0.85)" : "rgba(20, 20, 20, 0.6)",
        backdropFilter: "blur(10px)",
        borderRadius: "6px",
        padding: "5px",
        width: "96px",
        border: isLassoMode ? "1px solid rgba(0, 255, 255, 0.5)" : "1px solid rgba(255, 255, 255, 0.15)",
        boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
        display: "flex",
        flexDirection: "column",
        pointerEvents: "auto",
        boxSizing: "border-box",
    };
}
export function cloudLassoHeadingStyle(isLassoMode: boolean | undefined): React.CSSProperties { return { display: "inline-flex", alignItems: "center", gap: "4px", whiteSpace: "nowrap", fontSize: "10px", fontWeight: 600, color: isLassoMode ? "#00ffff" : "rgba(255,255,255,0.7)" }; }
export function cloudLassoTrackStyle(isLassoMode: boolean | undefined): React.CSSProperties {
    return { flexShrink: 0,
        width: "16px",
        height: "8px",
        borderRadius: "4px",
        background: isLassoMode ? "var(--mly-theme-check, #37d582)" : "var(--mly-theme-border, #727272)",
        position: "relative",
    };
}
export function cloudLassoThumbStyle(isLassoMode: boolean | undefined): React.CSSProperties {
    return {
        position: "absolute",
        top: "1px",
        left: isLassoMode ? "9px" : "1px",
        width: "6px",
        height: "6px",
        borderRadius: "50%",
        background: "var(--mly-theme-panel, white)",
        transition: "left 0.2s",
    };
}

/** Point-cloud tool presentation. Runtime owns picking, measurement and selection resources. */
export function cloudSightPanelStyle(isSightMode: boolean | undefined): React.CSSProperties {
    return {
        marginTop: "4px",
        background: isSightMode ? "rgba(25, 25, 25, 0.85)" : "rgba(20, 20, 20, 0.6)",
        backdropFilter: "blur(10px)",
        borderRadius: "6px",
        padding: "5px",
        width: "96px",
        border: isSightMode ? "1px solid rgba(168, 85, 247, 0.5)" : "1px solid rgba(255, 255, 255, 0.15)",
        boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
        display: "flex",
        flexDirection: "column",
        pointerEvents: "auto",
        boxSizing: "border-box",
    };
}
export function cloudSightHeadingStyle(isSightMode: boolean | undefined): React.CSSProperties { return { display: "inline-flex", alignItems: "center", gap: "4px", whiteSpace: "nowrap", fontSize: "10px", fontWeight: 600, color: isSightMode ? "#a855f7" : "rgba(255,255,255,0.7)" }; }
export function cloudSightTrackStyle(isSightMode: boolean | undefined): React.CSSProperties {
    return { flexShrink: 0,
        width: "16px",
        height: "8px",
        borderRadius: "4px",
        background: isSightMode ? "var(--mly-theme-check, #37d582)" : "var(--mly-theme-border, #727272)",
        position: "relative",
    };
}
export function cloudSightThumbStyle(isSightMode: boolean | undefined): React.CSSProperties {
    return {
        position: "absolute",
        top: "1px",
        left: isSightMode ? "9px" : "1px",
        width: "6px",
        height: "6px",
        borderRadius: "50%",
        background: "var(--mly-theme-panel, white)",
        transition: "left 0.2s",
    };
}
export function cloudViewshedPanelStyle(isViewshedMode: boolean | undefined): React.CSSProperties {
    return {
        marginTop: "4px",
        background: isViewshedMode ? "rgba(25, 25, 25, 0.85)" : "rgba(20, 20, 20, 0.6)",
        backdropFilter: "blur(10px)",
        borderRadius: "6px",
        padding: "5px",
        width: "96px",
        border: isViewshedMode ? "1px solid rgba(255, 85, 85, 0.5)" : "1px solid rgba(255, 255, 255, 0.15)",
        boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
        display: "flex",
        flexDirection: "column",
        pointerEvents: "auto",
        boxSizing: "border-box",
    };
}
export function cloudViewshedHeadingStyle(isViewshedMode: boolean | undefined): React.CSSProperties { return { display: "inline-flex", alignItems: "center", gap: "4px", whiteSpace: "nowrap", fontSize: "10px", fontWeight: 600, color: isViewshedMode ? "#ff5555" : "rgba(255,255,255,0.7)" }; }
export function cloudViewshedTrackStyle(isViewshedMode: boolean | undefined): React.CSSProperties {
    return { flexShrink: 0,
        width: "16px",
        height: "8px",
        borderRadius: "4px",
        background: isViewshedMode ? "var(--mly-theme-check, #37d582)" : "var(--mly-theme-border, #727272)",
        position: "relative",
    };
}
export function cloudViewshedThumbStyle(isViewshedMode: boolean | undefined): React.CSSProperties {
    return {
        position: "absolute",
        top: "1px",
        left: isViewshedMode ? "9px" : "1px",
        width: "6px",
        height: "6px",
        borderRadius: "50%",
        background: "var(--mly-theme-panel, white)",
        transition: "left 0.2s",
    };
}
