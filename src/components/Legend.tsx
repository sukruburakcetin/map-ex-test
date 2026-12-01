/** @jsx jsx */
import { useWidgetLocale } from '../i18n/WidgetLocale';
import { React, jsx } from "jimu-core";
import { legendCircleStyle, legendRowStyle, legendTextStyle, compactButtonStyle } from "../styles/legend";
import { LegendProps } from "./types";

/** Compact legend for the map symbols used during exploration. */
export const Legend: React.FC<LegendProps> = ({ turboModeActive, onClearCache, hasFieldNotes }) => {
    const { t } = useWidgetLocale();
    const line = (color: string) => <span aria-hidden="true" style={{ width: 12, borderTop: `2px solid ${color}`, flexShrink: 0 }} />;
    const dot = (color: string) => <span aria-hidden="true" style={{ ...legendCircleStyle(color), border: "1px solid white" }} />;
    const cone = <span aria-hidden="true" style={{ width: 10, height: 9, background: "#ffb300", clipPath: "polygon(0 0, 100% 0, 50% 100%)", flexShrink: 0 }} />;
    const diamondMarker = (
        <span style={{
            width: "6.5px",
            height: "6.5px",
            backgroundColor: "#f5a623",
            border: "1px solid white",
            transform: "rotate(45deg)",
            display: "inline-block",
            flexShrink: 0,
            margin: "0 2px"
        }} />
    );

    return (
        <div
            className="legend-container"
            style={{
                position: "absolute",
                bottom: "2px",
                left: "4px",
                background: "rgba(0, 0, 0, 0.30)",
                backdropFilter: "blur(5px)",
                borderRadius: "4px",
                padding: "4px 6px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
                border: "1px solid rgba(255,255,255,0.1)",
                zIndex: 999,
                pointerEvents: "auto",
                display: "flex",
                flexDirection: "column"
            }}
        >
            <div style={{
                opacity: 0.4,
                fontSize: "8px",
                fontWeight: 700,
                marginBottom: "2px",
                color: "white",
                textTransform: "none",
                letterSpacing: "1px",
                borderBottom: "1px solid rgba(255,255,255,0.1)",
                paddingBottom: "3px"
            }}> {t('uiLegend')} </div>

            <div style={{ display: "flex", flexDirection: "column" }}>
                {turboModeActive && (
                    <div style={legendRowStyle}>{line("#35AF6D")}{dot("#35AF6D")}<span style={legendTextStyle}>{t('uiCoverage')}</span></div>
                )}
                <div style={legendRowStyle}>{line("#0000ff")}{dot("#0000ff")}<span style={legendTextStyle}>{t('uiSelectedSequence')}</span></div>
                <div style={legendRowStyle}>{dot("#00ff00")}{cone}<span style={legendTextStyle}>{t('uiCurrentView')}</span></div>
                {hasFieldNotes && <div style={legendRowStyle}>{diamondMarker}<span style={legendTextStyle}>{t('uiFieldNote')}</span></div>}
                {!turboModeActive && <button className="mly-text-action" onClick={onClearCache} style={compactButtonStyle}>{t('uiClearCache')}</button>}
            </div>
        </div>
    );
};
