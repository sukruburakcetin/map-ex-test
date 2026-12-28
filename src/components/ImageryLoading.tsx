/** @jsx jsx */
import { OwnedMessage } from '../i18n/WidgetLocale';
import { useWidgetLocale } from '../i18n/WidgetLocale';
import { React, jsx } from "jimu-core";
import { getImageryLoadingOverlayStyle, imageryLoadingAnimationCss, imageryLoadingCardStyle, imagerySpinnerStyle, imageryLoadingTextStyle, imageryResolvingCardStyle, imageryResolvingSpinnerStyle } from '../styles/imageryLoading';

export const ImageryLoading: React.FC<{ loading: boolean; hasImage: boolean; representative?: boolean 
  selectionKey?: string; resolving?: boolean; progress?: string; onCancel?: () => void}> = ({ loading, hasImage, representative, resolving, progress, onCancel, selectionKey}) => {
 const { t } = useWidgetLocale();

    const overlayRef = React.useRef<HTMLDivElement>(null);
    const cardRef = React.useRef<HTMLDivElement>(null);
    // A newer request can replace an older one without loading ever becoming false.
    const [slow, setSlow] = React.useState(false);
    React.useLayoutEffect(() => {
        setSlow(false);
        if (!loading) return;
        const timer = setTimeout(() => setSlow(true), 2000);
        return () => clearTimeout(timer);
    }, [loading, selectionKey]);
    React.useLayoutEffect(() => {
        const overlay = overlayRef.current;
        const card = cardRef.current;
        const surface = overlay?.parentElement;
        if (!loading || !hasImage || !overlay || !card || !surface) return;

        let dock: HTMLElement | null = null;
        const gap = 8;
        const placeToast = () => {
            overlay.style.removeProperty("--mly-imagery-dock-clearance");

            const obstacle = dock?.getBoundingClientRect();
            if (!obstacle?.width || !obstacle.height || !overlay.offsetWidth || !overlay.offsetHeight) return;

            const bounds = overlay.getBoundingClientRect();
            const natural = card.getBoundingClientRect();
            const scaleX = bounds.width / overlay.offsetWidth;
            const scaleY = bounds.height / overlay.offsetHeight;
            if (!scaleX || !scaleY) return;
            const horizontalGap = gap * scaleX;
            const verticalGap = gap * scaleY;
            if (natural.right + horizontalGap <= obstacle.left || natural.left - horizontalGap >= obstacle.right ||
                natural.bottom + verticalGap <= obstacle.top || natural.top - verticalGap >= obstacle.bottom) return;

            overlay.style.setProperty("--mly-imagery-dock-clearance", `${(bounds.bottom - obstacle.top + verticalGap) / scaleY}px`);
        };

        const sizes = new ResizeObserver(placeToast);
        const dockChanges = new MutationObserver(placeToast);
        const updateDock = () => {
            const next = surface.querySelector<HTMLElement>(".mly-utility-dock");
            if (next !== dock) {
                if (dock) sizes.unobserve(dock);
                dockChanges.disconnect();
                dock = next;
                if (dock) {
                    sizes.observe(dock);
                    dockChanges.observe(dock, { attributes: true, attributeFilter: ["class", "style", "hidden"] });
                }
            }
            placeToast();
        };
        const children = new MutationObserver(updateDock);
        children.observe(surface, { childList: true });
        sizes.observe(overlay);
        updateDock();

        return () => {
            children.disconnect();
            dockChanges.disconnect();
            sizes.disconnect();
            overlay.style.removeProperty("--mly-imagery-dock-clearance");
        };
    }, [loading, hasImage, representative, resolving, progress, slow, t]);

    if (!loading) return null;
    let representativeText: React.ReactNode;
    if (representative && !resolving && !slow) {
        const message = t('uiOpeningRepresentativeImageryZoomCloserToChooseA');
        const separator = message.indexOf("·");
        representativeText = separator < 0 ? message : (
            <React.Fragment>
                <span className="mly-imagery-loading-title">{message.slice(0, separator).trim()}</span>
                {" "}
                <span className="mly-imagery-loading-hint">{message.slice(separator + 1).trim()}</span>
            </React.Fragment>
        );
    }
    return <div ref={overlayRef} className="mly-imagery-loading-overlay" style={getImageryLoadingOverlayStyle(hasImage)}>
      <style>{imageryLoadingAnimationCss}</style>
      <div ref={cardRef} role="status" aria-live="polite" style={resolving ? imageryResolvingCardStyle : imageryLoadingCardStyle}>
        <span aria-hidden="true" className="mly-imagery-spinner" style={resolving ? imageryResolvingSpinnerStyle : imagerySpinnerStyle} />
        <span style={imageryLoadingTextStyle}>
          {slow ? <React.Fragment>{t('uiOpeningImageryTakingLongerThanUsual')}{resolving && progress && <bdi> · {progress}</bdi>}</React.Fragment>
            : resolving ? <OwnedMessage source="Finding nearest frame{value0}" values={{ value0: progress ? ` · ${progress}` : "…" }} />
            : representative ? representativeText
            : t('uiOpeningStreetImagery')}
        </span>
        {resolving && onCancel && <button type="button" onClick={onCancel} className="mly-imagery-cancel mly-text-action"> {t('uiCancel')} </button>}
      </div>
    </div>;
};
