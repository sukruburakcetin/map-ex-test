import type { React } from 'jimu-core';
/** Calibration presentation; the caller supplies the existing shared joystick button style. */
export function calibrationPanelStyle(showCalibrationPanel: boolean | undefined): React.CSSProperties {
    return {
        marginTop: "4px",
        background: "var(--mly-theme-panel, #142126)",
        backdropFilter: "blur(10px)",
        borderRadius: "6px",
        padding: "5px",
        width: "96px",
        border: showCalibrationPanel ? "1px solid var(--mly-theme-accent, #37d582)" : "1px solid var(--mly-theme-border, #638974)",
        boxShadow: "none",
        display: "flex",
        flexDirection: "column",
        pointerEvents: "auto",
        boxSizing: "border-box",
    };
}
export const calibrationToggleStyle: React.CSSProperties = { gap: "4px", minHeight: 16,
    background: "none",
    border: "none",
    padding: 0,
    margin: 0,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    cursor: "pointer",
    color: "var(--mly-theme-text, #edf5f0)",
};
export function calibrationHeadingStyle(showCalibrationPanel: boolean | undefined): React.CSSProperties { return { display: "inline-flex", alignItems: "center", gap: "4px", whiteSpace: "nowrap", fontSize: "10px", fontWeight: 600, color: showCalibrationPanel ? "var(--mly-theme-accent, #37d582)" : "var(--mly-theme-text, #edf5f0)" }; }
export const calibrationIconStyle: React.CSSProperties = { flexShrink: 0, marginRight: 0, verticalAlign: "middle" };
export const calibrationDisclosureStyle: React.CSSProperties = { fontSize: "10px", color: "var(--mly-theme-muted, #b9d4c4)" };
export const calibrationBodyStyle: React.CSSProperties = { marginTop: "6px", display: "flex", flexDirection: "column", gap: "4px" };
export const calibrationStepsStyle: React.CSSProperties = { display: "flex", justifyContent: "space-between", fontSize: "10px", background: "var(--mly-theme-input, #152c22)", padding: "3px", borderRadius: "3px" };
export function calibrationFineStepStyle(nudgeStep: number | undefined): React.CSSProperties { return { cursor: "pointer", color: nudgeStep === 0.1 ? "var(--mly-theme-accent, #37d582)" : "var(--mly-theme-text, #edf5f0)" }; }
export const calibrationHiddenRadioStyle: React.CSSProperties = { display: "none" };
export function calibrationCoarseStepStyle(nudgeStep: number | undefined): React.CSSProperties { return { cursor: "pointer", color: nudgeStep === 1.0 ? "var(--mly-theme-accent, #37d582)" : "var(--mly-theme-text, #edf5f0)" }; }
export const calibrationPadStyle: React.CSSProperties = { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "2px", justifyItems: "center", marginTop: "2px" };
export const calibrationNudgeButtonStyle: React.CSSProperties = {
    background: 'rgba(255,255,255,0.1)',
    border: '1px solid rgba(255,255,255,0.3)',
    color: 'white',
    borderRadius: '3px',
    width: '20px',
    height: '20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    fontSize: '10px',
    padding: 0,
    transition: 'background 0.1s'
};

export const calibrationResetStyle: React.CSSProperties = { ...calibrationNudgeButtonStyle, fontSize: "10px", background: "rgba(255,0,0,0.3)", borderColor: "rgba(255,0,0,0.5)", fontWeight: "bold" };
export const calibrationVerticalRowStyle: React.CSSProperties = { display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--mly-theme-border, #638974)", paddingTop: "4px", marginTop: "2px" };
export const calibrationVerticalButtonStyle: React.CSSProperties = { ...calibrationNudgeButtonStyle, width: "32px", fontSize: "10px" };
