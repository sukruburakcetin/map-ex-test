/** @jsx jsx */
import { useWidgetLocale } from '../i18n/WidgetLocale';
import { React, jsx } from "jimu-core";
import * as Icons from "./Icons";
import { fullscreenControlRailCss } from "../styles/fullscreenViewer";
import { controlBarInteractionCss, controlBarCompactCss } from "../styles/controlPanels";

interface FullscreenControlsProps {
    showMinimap: boolean;
    onExit: () => void;
    onToggleMinimap: () => void;
}

// One trailing timer, no React updates on pointer movement.
export function watchFullscreenIdle(root: HTMLElement) {
    const win = root.ownerDocument.defaultView!;
    let last = win.performance.now();
    let timer: number | undefined;
    const check = () => {
        const remaining = 3500 - (win.performance.now() - last);
        if (remaining > 0) timer = win.setTimeout(check, remaining);
        else {
            timer = undefined;
            root.dataset.idle = 'true';
        }
    };
    const wake = () => {
        last = win.performance.now();
        if (timer == null) {
            delete root.dataset.idle;
            timer = win.setTimeout(check, 3500);
        }
    };
    const events = ['pointermove', 'pointerdown', 'wheel', 'focusin', 'keydown'];
    for (const event of events) root.addEventListener(event, wake, { capture: true, passive: true });
    wake();
    return () => {
        for (const event of events) root.removeEventListener(event, wake, true);
        if (timer != null) win.clearTimeout(timer);
        delete root.dataset.idle;
    };
}

/** Keep portal controls consistent with the slim viewer rail. */
export const FullscreenControls: React.FC<FullscreenControlsProps> = ({ showMinimap, onExit, onToggleMinimap }) => {
    const { t } = useWidgetLocale();
    const [autoHide, setAutoHide] = React.useState(false);
    const rail = React.useRef<HTMLDivElement>(null);
    React.useEffect(() => {
        const root = rail.current?.closest<HTMLElement>('.mly-fullscreen-viewer');
        if (autoHide && root) return watchFullscreenIdle(root);
    }, [autoHide]);
    return (
    <div ref={rail} className="glass-control-panel mly-control-rail mly-fullscreen-controls" role="group" aria-label={t('uiFullscreenControls')}>
        <style>{controlBarInteractionCss}{controlBarCompactCss}{fullscreenControlRailCss}</style>
        <button type="button" className="mly-rail-button" title={t('uiExitFullscreen')} aria-label={t('uiExitFullscreen')} onClick={onExit}>
            <Icons.Minimize color="currentColor" size={18}/>
        </button>
        <span className="mly-rail-divider" aria-hidden="true"/>
        <button type="button" className="mly-rail-button" title={showMinimap ? t('uiHideMinimap') : t('uiShowMinimap')}
            aria-label={showMinimap ? t('uiHideMinimap') : t('uiShowMinimap')} aria-pressed={showMinimap} onClick={onToggleMinimap}>
            {showMinimap ? <Icons.MapOpen size={18}/> : <Icons.MapClosed size={18}/>}
        </button>
        <button type="button" className="mly-rail-button" aria-pressed={autoHide}
            title={t('uiFullscreenAutoHide')} aria-label={t('uiFullscreenAutoHide')} onClick={() => setAutoHide(value => !value)}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M1 10Q10 -3 19 10Q10 23 1 10Z"/><circle cx="10" cy="10" r="3"/>
                {autoHide && <path d="M2 2L18 18" strokeWidth="2"/>}
            </svg>
        </button>
    </div>
); };
