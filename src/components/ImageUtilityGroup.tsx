/** @jsx jsx */
import { React, jsx } from "jimu-core";
import { useWidgetLocale, LanguageChoice } from '../i18n/WidgetLocale';
import ReactDOM from "react-dom";
import { TimeTravelPreview } from "./TimeTravelPreview";
import { isWidgetTheme } from '../styles/appearance';
import { utilityDockCss, utilityPreferenceCss } from '../styles/controlPanels';
import * as Icons from "./Icons";
import { ImageUtilityGroupProps } from "./types";
import { mobileFullscreenUtilityQuery, observeFullscreenUtility } from "./fullscreenUtilityPlacement";

/** Compact viewer actions. SDK work remains in the supplied runtime callbacks. */
export const ImageUtilityGroup: React.FC<ImageUtilityGroupProps> = props => {
    const {t,owned,locale,direction,allowSwitch} = useWidgetLocale();
    const [travelOpen, setTravelOpen] = React.useState(false);
    const [comparison, setComparison] = React.useState<ImageUtilityGroupProps['sharedComparison']>();
    const launcher = React.useRef<HTMLButtonElement>(null);
    const travelTrigger = React.useRef<HTMLButtonElement>(null);
    const closeTravel = React.useCallback(() => { setTravelOpen(false); (travelTrigger.current ?? launcher.current)?.focus(); }, []);
    const [open, setOpen] = React.useState<"more" | "cloud" | null>(null);
    const [wideFold, setWideFold] = React.useState(() => {
        try { return sessionStorage.getItem('mly-utility-collapsed-v1') === '1'; } catch { return false; }
    });
    const [compactFold, setCompactFold] = React.useState(() => {
        try { return sessionStorage.getItem('mly-utility-compact-v1') !== '0'; } catch { return true; }
    });
    const foldButton = React.useRef<HTMLButtonElement>(null);
    const focusFirst = React.useRef(false);
    const [mobile, setMobile] = React.useState(false);
    const [layout, setLayout] = React.useState<'single'|'dock'>('dock');
    const [sheet, setSheet] = React.useState(false);
    const compact = layout !== 'dock';
    const sheetReturn = React.useRef<{ page: 'more' | 'cloud'; top: number } | null>(null);
    const enterPage = (page: 'more' | 'cloud') => {
        sheetReturn.current = { page, top: dock.current?.querySelector<HTMLElement>('.mx-tool-sheet')?.scrollTop ?? 0 };
        setOpen(page);
    };
    const restoreLauncher = React.useRef(false);
    React.useLayoutEffect(() => {
        if (!sheet && restoreLauncher.current) {
            restoreLauncher.current = false;
            if (!travelOpen) launcher.current?.focus({preventScroll:true});
        }
    }, [sheet, travelOpen]);
    const dismissSheet = () => {
        setOpen(null);
        setSheet(false);
        restoreLauncher.current = true;
    };
    const [mobileFullscreen, setMobileFullscreen] = React.useState(false);
    const [position, setPosition] = React.useState({ left: 0, top: 0, width: 224, maxHeight: 360 });
    const dock = React.useRef<HTMLDivElement>(null);
    const trigger = React.useRef<HTMLButtonElement>(null);
    const menu = React.useRef<HTMLDivElement>(null);
    const menuId = React.useId();
    const currentImage = props.sequenceImages.find(image => image.id === props.imageId);
    const cloudOn = !!(props.pointCloudVisible || props.pointCloudActive);
    const cloudBlocked = props.pointCloudAvailable === false && !props.pointCloudLoading && !cloudOn;
    const cloudMode = props.is3D && !props.hidePointCloud;
    const hasMore = allowSwitch || !!props.onWidgetThemeChange || !props.hideShareButton || !props.hideImageDownload;
    const close = (focus = false) => {
        setOpen(null);
        if (focus && !compact) trigger.current?.focus();
    };
    React.useLayoutEffect(() => { setSheet(false); setOpen(null); }, [layout, props.imageId, props.is3D]);
    React.useLayoutEffect(() => {
        if (!compact || !sheet) {
            sheetReturn.current = null;
            return;
        }
        const root = dock.current;
        const panel = root?.querySelector<HTMLElement>('.mx-tool-sheet');
        const previous = !open && sheetReturn.current;
        const origin = previous && panel?.querySelector<HTMLButtonElement>('[data-sheet-page="' + previous.page + '"]');
        if (panel) panel.scrollTop = previous && origin ? previous.top : 0;
        if (origin) {
            sheetReturn.current = null;
            origin.focus({preventScroll:true});
        } else {
            panel?.querySelector<HTMLButtonElement>('.mx-sheet-header button')?.focus({preventScroll:true});
        }
        const outside = (event:Event) => {
            if (!root?.contains(event.target as Node)) { setSheet(false); setOpen(null); }
        };
        document.addEventListener('pointerdown', outside);
        document.addEventListener('focusin', outside);
        return () => {
            document.removeEventListener('pointerdown', outside);
            document.removeEventListener('focusin', outside);
        };
    }, [compact, sheet, open]);
    const hasMapTools = (!!props.mapFollowEnabled && !props.hideMapFollowButton) || !props.hideCenterMapButton;
    const hasNavigation = hasMapTools || (!props.hideTimeTravel && props.hasTimeTravel);
    const hasSceneTools = props.is3D && (!props.hideSyncHeadingButton || !props.hidePointCloud);
    const directFullscreenTools = mobileFullscreen && !hasMapTools && !hasSceneTools;
    const toolCount = [
        !props.hideCenterMapButton,
        props.mapFollowEnabled && !props.hideMapFollowButton,
        !props.hideTimeTravel && props.hasTimeTravel,
        props.is3D && !props.hideSyncHeadingButton,
        cloudMode,
        hasMore,
    ].filter(Boolean).length;
    const canCollapse = !directFullscreenTools && (mobile ? toolCount + Number(!!cloudMode) > 1 : toolCount >= 4);
    const collapsed = mobile ? compactFold : wideFold;
    const fold = (next:boolean) => {
        setOpen(null);
        if (mobile) setCompactFold(next);
        else setWideFold(next);
        try { sessionStorage.setItem(mobile ? 'mly-utility-compact-v1' : 'mly-utility-collapsed-v1', next ? '1' : '0'); } catch { /* In-memory state still works. */ }
    };
    const dockCollapsed = canCollapse && collapsed;
    const toolsActive = !!props.isDownloading || !!(props.mapFollowEnabled && !props.hideMapFollowButton && props.lockToImage) || (props.is3D && !props.hidePointCloud && cloudOn) || (props.is3D && !props.hideSyncHeadingButton && props.syncHeading);
    React.useLayoutEffect(() => {
        const host = dock.current?.parentElement;
        if (!host) return;
        const frame = host.closest<HTMLElement>('.mx-frame');
        const fullscreenQuery = window.matchMedia(mobileFullscreenUtilityQuery);
        const update = () => {
            setMobileFullscreen(fullscreenQuery.matches && !!host.closest('.mly-fullscreen-viewer'));
            const { width, height } = host.getBoundingClientRect();
            const embedded = host.closest('.mly-viewer-workspace') && !host.closest('.mly-fullscreen-viewer');
            // Opening the inspector changes the photo pane, not the device class.
            const frameWidth = frame?.clientWidth || width;
            const compactPane = frameWidth <= 600 || width < 340 || height <= 200;
            setLayout(embedded && width > 0 && height > 0 && compactPane ? 'single' : 'dock');
            setMobile(embedded ? compactPane : window.matchMedia('(max-width: 480px)').matches ||
                (width > 0 && width <= 480));
        };
        update();
        const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
        observer?.observe(host);
        if (frame) observer?.observe(frame);
        window.addEventListener('resize', update);
        fullscreenQuery.addEventListener('change', update);
        return () => {
            observer?.disconnect();
            window.removeEventListener('resize', update);
            fullscreenQuery.removeEventListener('change', update);
        };
    }, [hasNavigation, hasSceneTools, hasMore]);
    React.useLayoutEffect(() => {
        if (!compact && dock.current) return observeFullscreenUtility(dock.current);
    }, [hasNavigation, hasSceneTools, hasMore, travelOpen, compact]);
    React.useLayoutEffect(() => {
        if (compact) return;
        if (dockCollapsed) {
            if (open || dock.current?.contains(document.activeElement)) foldButton.current?.focus({preventScroll:true});
            setOpen(null);
        } else if (focusFirst.current) {
            dock.current?.querySelector<HTMLButtonElement>('button.utility-button:not(.mly-dock-collapse):enabled')?.focus({preventScroll:true});
        }
        focusFirst.current = false;
    }, [dockCollapsed]);


    React.useLayoutEffect(() => { setOpen(null); setTravelOpen(false); setComparison(undefined); }, [props.imageId, props.is3D, props.hideTimeTravel]);
    React.useEffect(() => {
        const shared = props.sharedComparison;
        if (!shared || props.hideTimeTravel || !props.loadTimeTravelPreview || shared.imageId !== props.imageId) return;
        props.onOpenSharedComparison?.();
        setOpen(null);
        setComparison(shared);
        setTravelOpen(true);
    }, [props.sharedComparison, props.imageId, props.hideTimeTravel, props.loadTimeTravelPreview, props.onOpenSharedComparison]);
    React.useEffect(() => { if ((open === "more" && !hasMore) || (open === "cloud" && !cloudMode)) setOpen(null); }, [open, hasMore, cloudMode]);
    React.useLayoutEffect(() => {
        if (compact || !open || !trigger.current || !menu.current || !dock.current) return;
        const anchor = trigger.current.getBoundingClientRect();
        const bounds = dock.current.parentElement?.getBoundingClientRect();
        const left = Math.max(8, bounds?.left ?? 0), right = Math.min(window.innerWidth - 8, bounds?.right ?? window.innerWidth);
        const top = Math.max(8, bounds?.top ?? 0), bottom = Math.min(window.innerHeight - 8, bounds?.bottom ?? window.innerHeight);
        const width = Math.max(0, Math.min(224, right - left));
        const dockBounds = dock.current.getBoundingClientRect();
        const aboveSpace = Math.max(0, dockBounds.top - top - 6), belowSpace = Math.max(0, bottom - dockBounds.bottom - 6);
        // When vertical space is scarce, place the whole dialog beside the dock.
        const roomLeft = dockBounds.left - left >= width + 6;
        const roomRight = right - dockBounds.right >= width + 6;
        const beside = (roomLeft || roomRight) &&
            (directFullscreenTools || Math.max(aboveSpace, belowSpace) < 96);
        const maxHeight = Math.max(0, Math.min(360, bottom - top,
            beside ? bottom - top : Math.max(40, aboveSpace, belowSpace)));
        // Measure wrapping at the final width before anchoring the panel.
        menu.current.style.width = width + 'px';
        const height = Math.min(menu.current.scrollHeight + 2, maxHeight);
        const above = aboveSpace >= height || aboveSpace >= belowSpace;
        const menuLeft = beside
            ? (roomLeft ? dockBounds.left - width - 6 : dockBounds.right + 6)
            : anchor.right - width;
        const menuTop = beside ? anchor.bottom - height : above ? dockBounds.top - height - 6 : dockBounds.bottom + 6;
        setPosition({ width, maxHeight, left: Math.max(left, Math.min(menuLeft, right - width)),
            top: Math.max(top, Math.min(menuTop, bottom - height)) });
        if (!menu.current.contains(document.activeElement)) {
            const first = menu.current.querySelector<HTMLElement>('button:not(:disabled):not(.mly-dock-close), select:not(:disabled)');
            (first ?? menu.current.querySelector<HTMLButtonElement>('.mly-dock-close'))?.focus({preventScroll: true});
        }
    }, [open, props.isDownloading, cloudMode, locale, allowSwitch, props.onWidgetThemeChange, directFullscreenTools]);
    React.useEffect(() => {
        if (!open || compact) return;
        const outside = (event: Event) => {
            if (!menu.current?.contains(event.target as Node) && !dock.current?.contains(event.target as Node)) setOpen(null);
        };
        const escape = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            if (CSS.supports('selector(select:open)') && menu.current?.querySelector('select:open')) return;
            event.preventDefault();
            event.stopPropagation();
            setOpen(null);
            trigger.current?.focus();
        };
        const dismiss = () => setOpen(null);
        const scroll = (event: Event) => { if (!menu.current?.contains(event.target as Node)) setOpen(null); };
        const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
            if (!trigger.current?.getBoundingClientRect().width) setOpen(null);
        }) : null;
        if (dock.current) observer?.observe(dock.current);
        document.addEventListener('pointerdown', outside);
        document.addEventListener('focusin', outside);
        document.addEventListener('keydown', escape, true);
        document.addEventListener('scroll', scroll, true);
        document.addEventListener('visibilitychange', dismiss);
        window.addEventListener('resize', dismiss);
        return () => {
            observer?.disconnect();
            document.removeEventListener('pointerdown', outside);
            document.removeEventListener('focusin', outside);
            document.removeEventListener('keydown', escape, true);
            document.removeEventListener('scroll', scroll, true);
            document.removeEventListener('visibilitychange', dismiss);
            window.removeEventListener('resize', dismiss);
        };
    }, [open]);

    const cloudLabel = props.pointCloudLoading ? t('cancelCloud') : cloudOn ? t('closeCloud') : cloudBlocked ? t('noCloud') : t('loadCloud');
    if (!hasNavigation && !hasSceneTools && !hasMore && !travelOpen) return null;
    const travelPreview = <>
        {travelOpen && props.imageId && props.loadTimeTravelPreview && <TimeTravelPreview key={props.imageId} appearanceStyle={props.appearanceStyle} imageId={props.imageId} load={props.loadTimeTravelPreview} onClose={closeTravel} comparison={comparison}
            onAddNote={currentImage&&props.onAddComparisonNote&&!props.hideShareButton
                ? (pair,title,description)=>props.onAddComparisonNote!(pair,{lon:currentImage.lon,lat:currentImage.lat},title,description)
                : undefined}
            onShare={props.hideShareButton ? undefined : props.onShareComparison}
            onExternal={() => { if (currentImage && props.imageId) props.onTimeTravel(currentImage.lat, currentImage.lon, props.imageId); }}/>}
    </>;
    const options = <>
            {open === "more" && <React.Fragment><style>{utilityPreferenceCss}</style><LanguageChoice/></React.Fragment>}
            {open === "more" && props.onWidgetThemeChange && <label className="mly-utility-preference">
                {owned("Appearance")}
                <select aria-label={owned("Appearance")} value={props.widgetThemePreference ?? ""}
                    onChange={event => { const theme = event.currentTarget.value; if (theme === "") props.onWidgetThemeChange?.(); else if (isWidgetTheme(theme)) props.onWidgetThemeChange?.(theme); }}>
                    <option value="">{owned("Use app default")}</option>
                    <option value="graphite">{owned("Graphite")}</option>
                    <option value="green">{owned("Mapillary Green")}</option>
                    <option value="dark">{owned("Dark")}</option>
                    <option value="light">{owned("Porcelain")}</option>
                    <option value="high-contrast">{owned("High Contrast")}</option>
                    <option value="sandstone">{owned("Sandstone")}</option>
                    <option value="slate">{owned("Slate")}</option>
                </select>
            </label>}
            {open === "cloud" && <div role="group" aria-label={t('cloudOptions')}>
                {[{ label: t('currentImage'), detail: t('currentOnly'), follow: false }, { label: t('followImages'), detail: t('followDetail'), follow: true }].map(mode => <button className="mly-text-action" key={mode.label} type="button" aria-label={mode.label} aria-describedby={`${menuId}-${mode.follow ? "follow" : "current"}`} aria-pressed={!!props.pointCloudFollowImages === mode.follow}
                    onClick={() => { close(true); if (!!props.pointCloudFollowImages !== mode.follow) props.onPointCloudFollowImagesChange?.(mode.follow); }}><span className="mly-dock-choice" aria-hidden="true">{!!props.pointCloudFollowImages === mode.follow ? '✓' : ''}</span><span className="mly-dock-option-copy"><span>{mode.label}</span><small id={`${menuId}-${mode.follow ? "follow" : "current"}`}>{mode.detail}</small></span></button>)}
            </div>}
    </>;
    if (compact) {
        const action = (label:string, icon:React.ReactNode, run:()=>void, disabled=false, pressed?:boolean) =>
            <button className="mly-text-action mly-compact-action" type="button" disabled={disabled} aria-pressed={pressed} onClick={() => { dismissSheet(); run(); }}>
                {icon}<span>{label}</span>
            </button>;
        const center = !props.hideCenterMapButton && action(t('centerMap'), <Icons.Crosshair size={17}/>, props.onCenterMap);
        const preferences = allowSwitch || !!props.onWidgetThemeChange;
        return <div ref={dock} lang={locale} dir={direction} className="mx-image-tools" data-open={sheet || undefined}
            onKeyDown={event => {
                if (!sheet || event.key !== 'Escape' || event.defaultPrevented) return;
                event.stopPropagation();
                if (open) setOpen(null); else dismissSheet();
            }}>
            <style>{utilityDockCss}</style>
            <div className="mx-tools-launch">
                <button type="button" aria-label={t('uiImageTools')} ref={launcher} aria-expanded={sheet} aria-controls={sheet ? menuId : undefined}
                    title={toolsActive ? t('showToolsActive') : t('imageActions')} data-active={toolsActive || undefined}
                    onClick={() => setSheet(true)}>
                    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" stroke="currentColor" fill="none" strokeWidth="1.6"><path d="M2 5h16M2 10h16M2 15h16M6 3v4m7 1v4m-5 1v4"/></svg>
                </button>
            </div>
            {sheet && <section id={menuId} aria-label={t('uiImageTools')} className="mx-tool-sheet">
                <div className="mx-sheet-header">
                    {open && <button type="button" onClick={() => setOpen(null)} aria-label={owned('Back')}>{direction==='rtl'?'›':'‹'}</button>}
                    <strong>{open==='cloud'?t('cloudMode'):open? t('moreActions'):t('uiImageTools')}</strong>
                    <button type="button" onClick={dismissSheet} aria-label={t('uiClose')}>×</button>
                </div>
                {open ? <div className="mly-utility-popover mx-sheet-page">{options}</div> :
                <div className="mx-tool-grid">
                    {center}
                    {props.mapFollowEnabled && !props.hideMapFollowButton && action(t('lockImage'),<span aria-hidden="true">⌖</span>,()=>props.onToggleImageLock?.(),false,!!props.lockToImage)}
                    {props.is3D && !props.hideSyncHeadingButton && action(t('followHeading'),<Icons.CompassUnlocked color="currentColor"/>,props.onToggleSyncHeading,false,props.syncHeading)}
                    {cloudMode && action(cloudLabel,<Icons.PointCloud size={17}/>,props.onTogglePointCloud,cloudBlocked,cloudOn || !!props.pointCloudLoading)}
                    {cloudMode && <button className="mly-text-action mly-compact-action" type="button" data-sheet-page="cloud" onClick={() => enterPage('cloud')}>{t('cloudMode')} ›</button>}
                    {!props.hideTimeTravel && props.hasTimeTravel && action(t('timeTravel'),<Icons.TimeTravel size={17}/>,()=>{
                        if (!currentImage || !props.imageId) return;
                        if (props.loadTimeTravelPreview) { setComparison(undefined); setTravelOpen(true); }
                        else props.onTimeTravel(currentImage.lat,currentImage.lon,props.imageId);
                    },!currentImage)}
                    {!props.hideShareButton && action(t('shareView'),<Icons.Share size={17}/>,props.onShare)}
                    {!props.hideImageDownload && action(props.isDownloading?t('downloading'):t('downloadImage'),<Icons.Download size={17}/>,props.onDownload,!!props.isDownloading)}
                    {preferences && <button className="mly-text-action mly-compact-action" type="button" data-sheet-page="more" onClick={() => enterPage('more')}>{props.onWidgetThemeChange?owned('Appearance'):t('moreActions')} ›</button>}
                </div>}
            </section>}
            {travelPreview}
        </div>;
    }
    return <div lang={locale} ref={dock} onKeyDown={event=>{
        if (event.key!=='Escape' || event.defaultPrevented || open || travelOpen || !canCollapse || dockCollapsed ||
            !event.currentTarget.contains(event.target as Node)) return;
        event.stopPropagation();
        foldButton.current?.focus({preventScroll:true});
        fold(true);
    }} dir={direction} className={`glass-image-utility-panel mly-utility-dock${dockCollapsed ? ' is-collapsed' : ''}${directFullscreenTools ? ' mly-dock-direct' : ''}`} data-mobile={mobile ? 'true' : undefined} role="group" aria-label={t('imageActions')}>
        <style>{utilityDockCss}</style>
        {!props.hideCenterMapButton && <button type="button" className="utility-button" title={t('centerMap')} aria-label={t('centerMap')} onClick={props.onCenterMap}><Icons.Crosshair size={16}/></button>}
        {props.mapFollowEnabled && !props.hideMapFollowButton && <button type="button" className="utility-button" aria-label={t('lockImage')} aria-pressed={!!props.lockToImage}
            title={props.lockToImage ? t('lockOn') : t('lockOff')}
            onClick={props.onToggleImageLock}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d={props.lockToImage ? 'M8 10V6a4 4 0 0 1 8 0v4' : 'M8 10V6a4 4 0 0 1 8 0'}/></svg></button>}
        {!props.hideTimeTravel && props.hasTimeTravel && <button ref={travelTrigger} type="button" className="utility-button" aria-haspopup="dialog" aria-expanded={travelOpen} title={t('otherDates')} aria-label={t('timeTravel')} disabled={!currentImage}
            onClick={() => { if (currentImage && props.imageId) { if (props.loadTimeTravelPreview) { setOpen(null); setComparison(undefined); setTravelOpen(true); } else props.onTimeTravel(currentImage.lat, currentImage.lon, props.imageId); } }}><Icons.TimeTravel size={16}/></button>}
        {hasNavigation && hasSceneTools && <span className="mly-dock-divider" aria-hidden="true"/>}
        {props.is3D && !props.hideSyncHeadingButton && <button type="button" className="utility-button" aria-label={t('followHeading')} aria-pressed={props.syncHeading}
            title={props.syncHeading ? t('keepNorth') : t('followHeading')} onClick={props.onToggleSyncHeading}>{props.syncHeading ? <Icons.CompassLocked color="currentColor" style={{ filter: "none" }} /> : <Icons.CompassUnlocked color="currentColor" />}</button>}
        {props.is3D && !props.hidePointCloud && <div className="mly-dock-cloud-group" role="group" aria-label={t('cloudControls')}><button type="button" className="utility-button mly-dock-cloud"
            aria-label={cloudLabel} title={props.pointCloudLoading ? cloudLabel : cloudOn ? t('cloudTitle',{mode:props.pointCloudAutoPaused ? t('paused') : props.pointCloudFollowImages ? t('followImages') : t('currentImage')}) : cloudLabel}
            aria-pressed={cloudOn || !!props.pointCloudLoading} disabled={cloudBlocked} onClick={props.onTogglePointCloud}>
            <span className="mly-cloud-icon" aria-hidden="true">
                <Icons.PointCloud size={16}/>
                {props.pointCloudLoading && <span className="mly-dock-spinner"/>}
            </span>
            <span className="mly-dock-mode" aria-hidden="true">
                {props.pointCloudAutoPaused ? t('paused') : props.pointCloudFollowImages ? t('auto') : t('image')}
            </span>
        </button>
        <button type="button" className="utility-button mly-dock-mode-trigger" aria-label={t('chooseCloudMode')}
            title={t('cloudModeTitle',{mode:props.pointCloudFollowImages ? t('followImages') : t('currentImage')})}
            aria-haspopup="dialog" aria-expanded={open === 'cloud'} aria-controls={open === 'cloud' ? menuId : undefined}
            onClick={event => { trigger.current = event.currentTarget; setOpen(value => value === 'cloud' ? null : 'cloud'); }}>
            <svg aria-hidden="true" width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={open === 'cloud' ? "M3 7.5 6 4.5 9 7.5" : "M3 4.5 6 7.5 9 4.5"}/></svg>
        </button></div>}
        {hasMore && <button type="button" className="utility-button" title={t('moreActions')} aria-label={t('moreActions')} aria-haspopup="dialog" aria-expanded={open === "more"} aria-controls={open === "more" ? menuId : undefined}
            onClick={event => { trigger.current = event.currentTarget; setOpen(value => value === "more" ? null : "more"); }}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="currentColor"><circle cx="4" cy="9" r="1.3"/><circle cx="9" cy="9" r="1.3"/><circle cx="14" cy="9" r="1.3"/></svg>{props.isDownloading && <span className="mly-dock-download-dot" aria-hidden="true"/>}</button>}
        {canCollapse && <button type="button" ref={foldButton} className="utility-button mly-dock-collapse" aria-label={collapsed ? (toolsActive ? t('showToolsActive') : t('showTools')) : t('hideTools')}
            title={collapsed ? t('showTools') : t('hideTools')} aria-expanded={!collapsed}
            onClick={event => { focusFirst.current = collapsed && event.detail === 0; fold(!collapsed); }}>
            {collapsed ? (
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                    <path d="M2.5 5h15m-15 5h15m-15 5h15M7 3v4m6 1v4m-5 1v4"/>
                </svg>
            ) : (
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 4l4 4-4 4"/>
                </svg>
            )}
            {collapsed && toolsActive && <span className="mly-dock-collapsed-active" aria-hidden="true"/>}
        </button>}
        {travelPreview}
        {open && ((open === "more" && hasMore) || (open === "cloud" && cloudMode)) && ReactDOM.createPortal(<div lang={locale} dir={direction} ref={menu} id={menuId} role="dialog" aria-label={open === "cloud" ? t('cloudMode') : t('moreActions')} className="mly-utility-popover" style={{ ...props.appearanceStyle, ...position, position: 'fixed', zIndex: 2147483000 }}>
            <div className="mly-dock-heading">
                <strong>{open === "cloud" ? t('cloudMode') : t('moreActions')}</strong>
                <button type="button" className="mly-dock-close" aria-label={t('uiClose')} title={t('uiClose')} onClick={() => close(true)}>
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                        <path d="M3.5 3.5l9 9m0-9l-9 9"/>
                    </svg>
                </button>
            </div>
            {open === "more" && !props.hideShareButton && <button className="mly-text-action" type="button" onClick={() => { close(true); props.onShare(); }}><Icons.Share size={15}/><span>{t('shareView')} </span></button>}
            {open === "more" && !props.hideImageDownload && <button className="mly-text-action" type="button" disabled={props.isDownloading} onClick={() => { close(true); props.onDownload(); }}><Icons.Download size={15}/><span>{props.isDownloading ? t('downloading') : t('downloadImage')}</span></button>}
            {options}
        </div>, document.fullscreenElement || document.body)}
    </div>;
};
