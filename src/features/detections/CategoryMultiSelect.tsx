/** @jsx jsx */
import { React, jsx } from 'jimu-core';
import ReactDOM from 'react-dom';
import { DetectionPanelHeader } from './DetectionPanelHeader';
import { isMapInteraction } from './mapPanelEvents';
import { useWidgetLocale } from '../../i18n/WidgetLocale';
import type { SpriteThumbnail } from '../../utils/spriteUtils';
import type { FilterOption } from '../../components/types';
import { categorySearchIndex, rankCategoryMatches } from './categorySearch';
import { sameCategorySelection, type CategorySelection } from './categorySelection';
function thumbnail(icon: SpriteThumbnail | string | undefined, size: number) {
  if (!icon) return null;
  if (typeof icon === 'string') return <img src={icon} alt="" width={size} height={size}/>;
  return <span aria-hidden="true" style={{
    display:'inline-block', flexShrink:0, width:size, height:size,
    backgroundImage:'url(' + JSON.stringify(icon.url) + ')', backgroundRepeat:'no-repeat',
    backgroundSize: icon.columns * size + 'px ' + icon.rows * size + 'px',
    backgroundPosition: -icon.column * size + 'px ' + -icon.row * size + 'px',
  }}/>;
}

const PAGE_SIZE = 40;
const CATEGORY_POPUP_WIDTH = 280;
const SELECTED_COLUMNS = 4;
const SELECTED_ROW_HEIGHT = 28;
const SELECTED_VIEWPORT_ROWS = 3;
interface Props { appearanceStyle?: React.CSSProperties; label: string; allLabel: string; kind: 'signs' | 'objects'; options: readonly FilterOption[]; selected: CategorySelection; onChange(value: CategorySelection): void;
  loadThumbnails?: (kind: 'signs' | 'objects', codes: readonly string[], signal: AbortSignal) => Promise<ReadonlyMap<string, SpriteThumbnail>>;
  areaView?: __esri.MapView | __esri.SceneView;
  loadAreaCategories?: (kind: 'signs' | 'objects', signal: AbortSignal) => Promise<ReadonlySet<string> | null>;
}
/** Local draft + explicit Apply: checkbox/search/page changes never touch map layers.
 * Search covers the full catalog; only 40 rows/images are mounted per page.
 */
export const CategoryMultiSelect = React.memo(function CategoryMultiSelect({ appearanceStyle, label, allLabel, kind, options, selected, onChange, areaView, loadAreaCategories, loadThumbnails }: Props) {
  const { t, owned, formatLocale, direction } = useWidgetLocale();
  const trigger = React.useRef<HTMLButtonElement>(null), menu = React.useRef<HTMLDivElement>(null), search = React.useRef<HTMLInputElement>(null);
  const id = React.useId();
  const selectedStackId = `${id}-selected-stack`;
  const [open, setOpen] = React.useState(false), [query, setQuery] = React.useState(''), [page, setPage] = React.useState(0);
  const [draft, setDraft] = React.useState<ReadonlySet<string> | null>(null);
  const [position, setPosition] = React.useState<React.CSSProperties>({});
  const [areaRetry, setAreaRetry] = React.useState(0);
  const [thumbnailRetry, setThumbnailRetry] = React.useState(0);
  const [thumbnailError, setThumbnailError] = React.useState(false);
  const [thumbnails, setThumbnails] = React.useState<ReadonlyMap<string, SpriteThumbnail>>(new Map());
  const [selectedExpanded, setSelectedExpanded] = React.useState(false);
  const [selectedScrollRow, setSelectedScrollRow] = React.useState(0);
  const [inArea, setInArea] = React.useState(false);
  const pendingAreaDraft = React.useRef(false);
  const [areaResult, setAreaResult] = React.useState<ReadonlySet<string> | 'loading' | 'closer' | 'error'>('loading');
  React.useEffect(() => {
    if (!open || !inArea || !areaView || !loadAreaCategories) return;
    let request: AbortController | undefined;
    const refresh = () => {
      request?.abort();
      setAreaResult('loading');
      if (areaView.destroyed || areaView.stationary === false) return;
      const current = request = new AbortController();
      void loadAreaCategories(kind, current.signal).then(codes => {
        if (!current.signal.aborted) setAreaResult(codes ?? 'closer');
      }).catch(() => {
        if (!current.signal.aborted) setAreaResult('error');
      });
    };
    const watcher = areaView.watch('stationary', refresh);
    refresh();
    return () => { watcher.remove(); request?.abort(); };
  }, [open, inArea, areaView, loadAreaCategories, kind, areaRetry]);
  const rows = React.useMemo(() => {
    const catalog = options.filter(option => !!option.code), labels = new Map<string,number>();
    catalog.forEach(option => labels.set(option.label,(labels.get(option.label)||0)+1));
    return catalog.map(option => ({ option, code: option.code!, duplicate: (labels.get(option.label)||0)>1, index: categorySearchIndex(option.label,option.code!,formatLocale) }));
  }, [options, formatLocale]);
  const areaEnabled = inArea && !!areaView && !!loadAreaCategories;
  const areaRows = React.useMemo(() => areaEnabled
    ? (typeof areaResult === 'string' ? [] : rows.filter(row => areaResult.has(row.code)))
    : rows, [areaEnabled, areaResult, rows]);
  React.useEffect(() => {
    if (!open || !areaEnabled || !pendingAreaDraft.current || typeof areaResult === 'string' || !rows.length) return;
    // Seed the draft once. Later scans only update the list the user can browse.
    pendingAreaDraft.current = false;
    if (areaRows.length) setDraft(previous => previous ?? new Set(areaRows.map(row => row.code)));
  }, [open, areaEnabled, areaResult, areaRows, rows.length]);
  const allAreaSelected = areaEnabled && draft !== null && areaRows.every(row => draft.has(row.code));
  const [group, setGroup] = React.useState('');
  const groups = React.useMemo(() => {
    const buckets = new Map<string, typeof areaRows>();
    if (open) for (const row of areaRows) {
      const key = row.code.split('--', 1)[0];
      const bucket = buckets.get(key);
      if (bucket) bucket.push(row);
      else buckets.set(key, [row]);
    }
    return buckets;
  }, [open, areaRows]);
  const groupNames: Record<string,string> = {
    regulatory:t('featureGroupRegulatory'), warning:t('featureGroupWarning'),
    information:t('featureGroupInformation'), complementary:t('featureGroupComplementary'),
    object:t('featureGroupObject'), marking:t('featureGroupMarking'), construction:t('featureGroupConstruction')
  };
  const scopedRows = group ? groups.get(group) : areaRows;
  const matches = React.useMemo(() => rankCategoryMatches(scopedRows ?? [],query,formatLocale), [scopedRows,query,formatLocale]);
  const scoped = Boolean(group || query.trim());
  const narrow = draft === null || (allAreaSelected && draft.size === areaRows.length);
  const selectMatches = () => {
    const next = new Set<string>(narrow ? [] : draft);
    matches.forEach(row => next.add(row.code));
    setDraft(next);
  };
  React.useEffect(() => {
    const list = menu.current?.querySelector('.mly-category-options');
    if (list) list.scrollTop = 0;
  }, [group, query, areaEnabled]);
  const areaMessage = !areaEnabled ? undefined : areaResult === 'loading' ? owned('Checking this map area…') :
    areaResult === 'closer' ? owned('Zoom closer to find categories in this map area.') :
    areaResult === 'error' ? owned('Could not check this map area.') :
    !areaRows.length ? owned('No categories found in this map area.') : undefined;
  const numbers = React.useMemo(() => new Intl.NumberFormat(formatLocale), [formatLocale]);
  const currentPage = Math.min(page, Math.max(0, Math.ceil(matches.length / PAGE_SIZE) - 1)), offset = currentPage * PAGE_SIZE;
  const visibleRows = React.useMemo(() => matches.slice(offset, offset + PAGE_SIZE), [matches, offset]);
  const selectedRows = React.useMemo(() => draft ? rows.filter(row => draft.has(row.code)) : [], [draft, rows]);
  const selectedRowCount = Math.ceil(selectedRows.length / SELECTED_COLUMNS);
  const firstSelectedRow = Math.max(0, Math.min(selectedScrollRow, selectedRowCount - SELECTED_VIEWPORT_ROWS) - 1);
  const lastSelectedRow = Math.min(selectedRowCount, firstSelectedRow + SELECTED_VIEWPORT_ROWS + 2);
  const previewCount = selectedRows.length > SELECTED_COLUMNS ? SELECTED_COLUMNS - 1 : SELECTED_COLUMNS;
  const selectedIcons = React.useMemo(() => selectedExpanded
    ? selectedRows.slice(firstSelectedRow * SELECTED_COLUMNS, lastSelectedRow * SELECTED_COLUMNS)
    : selectedRows.slice(0, previewCount), [previewCount, selectedExpanded, selectedRows, firstSelectedRow, lastSelectedRow]);
  const thumbnailCodes = React.useMemo(() => [...new Set([...visibleRows, ...selectedIcons]
    .filter(row => !row.option.iconUrl).map(row => row.code))], [visibleRows, selectedIcons]);
  React.useEffect(() => {
    if (!open || !loadThumbnails || !thumbnailCodes.length) return;
    const request = new AbortController();
    setThumbnailError(false);
    void loadThumbnails(kind, thumbnailCodes, request.signal)
      .then(icons => { if (!request.signal.aborted) setThumbnails(icons); })
      .catch(() => { if (!request.signal.aborted) setThumbnailError(true); });
    return () => request.abort();
  }, [open, loadThumbnails, kind, thumbnailCodes, thumbnailRetry]);
  const selection: CategorySelection = draft === null ? null : [...draft];
  const dirty = !sameCategorySelection(selected, selection);
  const categoryLabel = t(kind === 'signs' ? 'uiTrafficSigns' : 'uiObjects');
  const summary = selected === null ? allLabel : `${categoryLabel} · ${selected.length === 0
    ? t('featureNoneSelected') : t('featureSelectedCount', {count: numbers.format(selected.length)})}`;
  const singleCategory = selected?.length === 1 ? rows.find(row=>row.code===selected[0])?.option.label ?? selected[0] : '';
  const triggerLabel = singleCategory ? `${summary} (${singleCategory})` : summary;
  const close = React.useCallback((focus = false) => { setOpen(false); if (focus) trigger.current?.focus({preventScroll:true}); }, []);
  const place = React.useCallback(() => {
    const anchor = trigger.current; if (!anchor) return;
    const win = anchor.ownerDocument.defaultView || window, viewport = win.visualViewport;
    const leftBound = viewport?.offsetLeft || 0, topBound = viewport?.offsetTop || 0, width = viewport?.width || win.innerWidth, height = viewport?.height || win.innerHeight;
    const rect = (anchor.closest('.mly-filter-group--features') || anchor).getBoundingClientRect();
    if (win.innerWidth <= 600) {
      const bottomEdge = rect.top-topBound >= 276 ? Math.min(topBound+height-8,rect.top-8) : topBound+height-8;
      const sheetHeight = Math.min(480, bottomEdge-topBound-8, Math.max(260, height * .64));
      setPosition({position:'fixed',left:leftBound+8,top:bottomEdge-sheetHeight,width:width-16,height:sheetHeight,maxHeight:height-16});
      return;
    }
    const above = rect.top - topBound - 16, below = topBound + height - rect.bottom - 16;
    const available = Math.max(above, below), opensAbove = above >= below;
    const vertical: React.CSSProperties = available >= 220
      ? opensAbove ? {bottom:win.innerHeight-rect.top+8} : {top:rect.bottom+8}
      : {top:topBound+8};
    const popupWidth = Math.min(CATEGORY_POPUP_WIDTH, width - 16);
    const anchorEdge = direction === 'rtl' ? rect.right - popupWidth : rect.left;
    const popupLeft = Math.max(leftBound + 8, Math.min(anchorEdge, leftBound + width - popupWidth - 8));
    setPosition({position:'fixed',left:popupLeft,...vertical,width:popupWidth,maxHeight:Math.max(80,Math.min(420,available>=220?available:height-16))});
  }, [direction]);
  const show = () => { pendingAreaDraft.current = inArea && selected === null; setDraft(selected === null ? null : new Set(selected)); setSelectedExpanded(false); setQuery(''); setGroup(''); setPage(0); setAreaResult('loading'); setSelectedScrollRow(0); setThumbnailError(false); place(); setOpen(true); };
  React.useEffect(() => {
    if (!open) return;
    const doc = trigger.current?.ownerDocument || document, win = doc.defaultView || window;
    const contains = (target: EventTarget | null) => target instanceof Node && (menu.current?.contains(target) || trigger.current?.contains(target));
    const outside = (event: Event) => { if (!contains(event.target) && !isMapInteraction(event, areaView)) close(); };
    const scrolled = (event: Event) => {
      if (isMapInteraction(event, areaView) || (event.target instanceof Node && menu.current?.contains(event.target))) return;
      // Native focus/RTL scrolling can move the trigger strip while opening.
      // Keep the portal anchored instead of dismissing the new dialog.
      if (event.target instanceof Node && trigger.current && event.target.contains(trigger.current)) place();
      else close();
    };
    const key = (event: KeyboardEvent) => { if (event.key==='Escape') { event.preventDefault(); event.stopPropagation(); close(true); } };
    doc.addEventListener('pointerdown',outside,true); doc.addEventListener('focusin',outside); doc.addEventListener('scroll',scrolled,true); doc.addEventListener('keydown',key,true);
    win.addEventListener('resize',place); win.visualViewport?.addEventListener('resize',place); win.visualViewport?.addEventListener('scroll',place); if(win.innerWidth>600) search.current?.focus();
    return () => { doc.removeEventListener('pointerdown',outside,true);doc.removeEventListener('focusin',outside);doc.removeEventListener('scroll',scrolled,true);doc.removeEventListener('keydown',key,true);win.removeEventListener('resize',place);win.visualViewport?.removeEventListener('resize',place);win.visualViewport?.removeEventListener('scroll',place); };
  }, [open,close,place,areaView]);
  const toggle = (code: string) => setDraft(previous => {
    // The first edit to All starts from the area catalog, independent of search and paging.
    const next = new Set(previous ?? areaRows.map(row => row.code));
    if (next.has(code)) next.delete(code);
    else next.add(code);
    return next.size === rows.length ? null : next;
  });
  const action: React.CSSProperties = {font:'inherit',padding:'4px 7px',border:'1px solid var(--mly-theme-border, #648b7366)',borderRadius:4,background:'var(--mly-theme-control, #244633)',color:'var(--mly-theme-text, #e0eee5)',cursor:'pointer'};
  return <div dir={direction} className="mly-category-select" style={{minWidth:0,flexShrink:0}} onClick={event=>event.stopPropagation()} onPointerDown={event=>event.stopPropagation()} onKeyDown={event=>event.stopPropagation()}>
    <button ref={trigger} className="mly-text-action mly-category-trigger" data-filtered={selected!==null} type="button" aria-label={`${label}: ${triggerLabel}`} aria-haspopup="dialog" aria-expanded={open} aria-controls={open?id:undefined} title={`${label}: ${triggerLabel}`}
      onClick={()=>open?close(true):show()} onKeyDown={event=>{if(!open&&['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();show();}}}>
      <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
        <path d="M2 3h12L9.5 8v4l-3 1V8z"/>
      </svg>
      <span className="mly-category-summary">{summary}</span>
      <svg aria-hidden="true" viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="m3 4.5 3 3 3-3"/>
      </svg>
    </button>
    {open && ReactDOM.createPortal(<div ref={menu} id={id} dir={direction} lang={formatLocale} role="dialog" aria-label={label} className={`mly-category-menu${Number(position.height)<260?' mly-category-menu--short':''}`} style={{...appearanceStyle,...position,zIndex:2147483647,boxSizing:'border-box',background:'var(--mly-theme-panel, #162b22)',color:'var(--mly-theme-text, #e0eee5)',border:'1px solid var(--mly-theme-border, #648b73)',borderRadius:8,boxShadow:'0 4px 16px #0003',padding:8,display:'flex',flexDirection:'column',gap:6,overflowY:'auto',font:'12px/1.35 "Segoe UI",sans-serif'}} onClick={event=>event.stopPropagation()} onPointerDown={event=>event.stopPropagation()} onKeyDown={event=>event.stopPropagation()}>
      <style>{`
.mly-category-menu *{box-sizing:border-box}
.mly-category-menu .mly-category-menu-title{font-size:12px;flex-wrap:wrap}
.mly-category-menu .mly-category-menu-title [role=status]{font-size:11px;opacity:.85}
.mly-category-menu .mly-category-scope{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));flex:none;padding:3px;gap:3px;background:var(--mly-theme-input,#10241c);border-radius:7px}
.mly-category-menu .mly-category-scope button,.mly-category-menu .mly-category-selection-bar button,.mly-category-menu .mly-category-actions button:first-child,.mly-category-menu .mly-category-menu-title button{background:transparent!important;border-color:transparent!important}
.mly-category-menu .mly-category-scope button[aria-pressed=true],.mly-category-menu button:enabled:hover,.mly-category-menu .mly-category-option:hover,.mly-category-menu .mly-category-option:focus-within{background:var(--mly-theme-selected,#286744)!important}
.mly-category-menu .mly-category-scope button[aria-pressed=true]{box-shadow:inset 0 0 0 1px currentColor;font-weight:600!important}
.mly-category-menu .mly-category-actions button:last-child:enabled{background:var(--mly-theme-check,#63c38e)!important;color:var(--mly-theme-input,#10241c)!important;font-weight:700!important}
.mly-category-menu .mly-category-option:not(:has(input:focus-visible)) .mly-category-code{display:none!important}
.mly-category-menu .mly-category-option .mly-category-code{overflow-wrap:anywhere}
.mly-category-menu .mly-category-options .mly-category-option{border-bottom-color:color-mix(in srgb,var(--mly-theme-border,#648b73) 32%,transparent);border-radius:4px}
.mly-category-menu .mly-category-selection-bar button:enabled:not(.mly-selected-disclosure){text-decoration:underline;text-underline-offset:3px}

.mly-category-menu label{color:var(--mly-theme-text, #e0eee5)!important;font:inherit!important}
.mly-category-menu input[type=checkbox]{appearance:none!important;-webkit-appearance:none!important;display:inline-grid!important;place-items:center;position:static!important;opacity:1!important;margin:0!important;width:15px!important;height:15px!important;border:1px solid var(--mly-theme-border, #87b89a88)!important;border-radius:3px!important;background:var(--mly-theme-input, #10241c)!important;flex-shrink:0;justify-self:center;cursor:pointer}
.mly-category-menu input[type=checkbox]::after{content:'';width:8px;height:5px;border-left:2px solid var(--mly-theme-input, #10271b);border-bottom:2px solid var(--mly-theme-input, #10271b);transform:translateY(-1px) rotate(-45deg);opacity:0}
.mly-category-menu input[type=checkbox]:checked{background:var(--mly-theme-check, #63c38e)!important;border-color:var(--mly-theme-check, #63c38e)!important}
.mly-category-menu input[type=checkbox]:checked::after{opacity:1}
.mly-category-menu button{font:inherit}
.mly-category-menu button:disabled{opacity:.62;cursor:default}
.mly-category-menu input[type=search]::placeholder{color:var(--mly-theme-muted,#b5d7c6);opacity:1}
.mly-category-menu .mly-category-pagination small{font-size:11px;color:var(--mly-theme-muted,#b5d7c6)}
.mly-category-menu .mly-category-option small{font-size:10px!important;color:var(--mly-theme-muted,#b5d7c6);opacity:1!important}
.mly-category-menu input[type=checkbox]:focus-visible{outline-offset:1px}
.mly-category-menu .mly-category-option:focus-within{outline:2px solid var(--mly-dialog-focus);outline-offset:-2px}
.mly-category-menu img{flex-shrink:0}
.mly-category-menu .mly-category-option{display:grid;grid-template-columns:16px 24px minmax(0,1fr);align-items:center;gap:8px;margin:0;padding:5px 0;min-height:32px;border-bottom:1px solid var(--mly-theme-border, #ffffff12);cursor:pointer;overflow-wrap:anywhere}
.mly-category-menu .mly-category-icon{display:flex;align-items:center;justify-content:center;width:24px;height:20px}
.mly-category-menu .mly-category-icon img{object-fit:contain}
@media(max-width:600px){
.mly-category-menu{font:13px/1.3 "Segoe UI",sans-serif!important;-webkit-text-size-adjust:100%;text-size-adjust:100%;padding:8px!important;border-radius:12px!important;overflow-y:auto!important;gap:4px!important}
.mly-category-menu button{font:13px/1.25 "Segoe UI",sans-serif!important;min-height:44px!important;padding:4px 6px!important}
.mly-category-menu input[type=search]{min-height:44px!important;height:44px!important;line-height:1.25!important;padding:6px!important}
.mly-category-menu .mly-category-selection-bar{margin-top:6px; margin-bottom:2px}
.mly-category-menu>strong{font-size:14px!important;line-height:20px!important}
.mly-category-menu .mly-category-pagination small{font-size:11px!important;line-height:1.2!important}
.mly-category-menu .mly-category-actions{padding-top:4px!important}
.mly-category-menu input[type=search]{font-size:16px!important;box-sizing:border-box}
.mly-category-menu .mly-category-option{min-height:44px;padding:4px 0;box-sizing:border-box}
.mly-category-menu .mly-category-options{min-height:44px!important;max-height:none!important}
}
@media(max-width:600px){
.mly-category-menu--short{font-size:12px!important;padding:6px!important;gap:3px!important;overflow-y:auto!important}
.mly-category-menu--short button,.mly-category-menu--short input[type=search]{min-height:36px!important}
}
/* Keep the same scrollbar treatment on the panel and its nested lists. */
:is(.mly-category-menu,.mly-category-options,.mly-selected-stack){scrollbar-width:thin;scrollbar-color:var(--mly-theme-border, #648b73) transparent}
@supports selector(::-webkit-scrollbar){
  :is(.mly-category-menu,.mly-category-options,.mly-selected-stack){scrollbar-width:auto!important;scrollbar-color:auto!important}
  :is(.mly-category-menu,.mly-category-options,.mly-selected-stack)::-webkit-scrollbar{width:4px;height:4px}
  :is(.mly-category-menu,.mly-category-options,.mly-selected-stack)::-webkit-scrollbar-track{background:transparent}
  :is(.mly-category-menu,.mly-category-options,.mly-selected-stack)::-webkit-scrollbar-thumb{background:var(--mly-theme-border, #648b73);border-radius:4px}
  :is(.mly-category-menu,.mly-category-options,.mly-selected-stack)::-webkit-scrollbar-thumb:hover{background:var(--mly-theme-muted, #9cb6ad)}
  :is(.mly-category-menu,.mly-category-options,.mly-selected-stack)::-webkit-scrollbar-button{display:none;width:0;height:0}
}
.mly-category-menu .mly-selected-disclosure{display:flex;align-items:center;justify-content:flex-end;min-width:0;gap:6px;padding:2px 4px!important;border:0;border-radius:4px;background:transparent;color:inherit;text-align:end;cursor:pointer}
.mly-category-menu .mly-selected-disclosure:hover{background:var(--mly-theme-selected, #286744)}
.mly-category-menu .mly-selected-caret{flex:none;width:6px;height:6px;border-inline-end:1px solid currentColor;border-block-end:1px solid currentColor;transform:rotate(45deg)}
.mly-category-menu .mly-selected-disclosure[aria-expanded=true] .mly-selected-caret{transform:rotate(225deg)}
.mly-category-menu .mly-selected-stack{flex-shrink:0;min-width:0;overflow-y:auto;overscroll-behavior:contain}
.mly-category-menu .mly-selected-icons{display:grid;grid-template-columns:repeat(${SELECTED_COLUMNS},minmax(0,1fr));grid-auto-rows:${SELECTED_ROW_HEIGHT}px;gap:0 4px;margin:0;padding:0 2px;list-style:none}
.mly-category-menu .mly-selected-icons li{min-width:0;display:flex;align-items:center}
.mly-category-menu .mly-selected-chip{display:flex;align-items:center;justify-content:space-between;gap:4px;width:100%;min-width:0;height:24px;min-height:24px!important;padding:1px 5px!important;border:1px solid var(--mly-theme-border, #648b73);border-radius:6px;background:var(--mly-theme-input, #10241c);color:inherit;cursor:pointer}
.mly-category-menu .mly-selected-chip:hover{background:var(--mly-theme-selected, #286744)}
.mly-category-menu .mly-selected-chip img{width:24px;max-width:calc(100% - 14px);height:18px;object-fit:contain}
.mly-category-menu .mly-selected-placeholder{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mly-category-menu .mly-selected-chip-close{flex:none;color:var(--mly-theme-muted, #aec8ba);font-size:14px;line-height:1}
@media(forced-colors:active){
  .mly-category-menu input[type=checkbox]{appearance:auto!important;-webkit-appearance:checkbox!important;background:Canvas!important;border-color:ButtonText!important}
  .mly-category-menu input[type=checkbox]::after{display:none}
  .mly-category-menu input[type=checkbox]:checked{background:Highlight!important;border-color:Highlight!important}
  :is(.mly-category-menu,.mly-category-options,.mly-selected-stack){scrollbar-color:auto!important}
  :is(.mly-category-menu,.mly-category-options,.mly-selected-stack)::-webkit-scrollbar-thumb{background:ButtonText}
}
`}</style>
      <DetectionPanelHeader inset={8} onClose={()=>close(true)}>
        <div className="mly-category-menu-title" style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,flexShrink:0}}>
          <strong>{label}</strong>
          {areaEnabled && !areaMessage && <span role="status">{t('featureAreaCount',{count:numbers.format(areaRows.length)})}</span>}
          {selected!==null&&<button type="button" className="mly-text-action" style={action}
            disabled={draft===null} onClick={()=>setDraft(null)}>{t('featureClearFilters')}</button>}
        </div>
      </DetectionPanelHeader>
      {areaView && loadAreaCategories && <div className="mly-category-scope" role="group" aria-label={label}>
        {[false,true].map(local=><button className="mly-text-action mly-compact-action" key={String(local)} type="button" style={action}
          aria-pressed={inArea===local} onClick={()=>{
            if (local === inArea) return;
            pendingAreaDraft.current = local && draft === null;
            setAreaResult('loading');
            setInArea(local);
            setPage(0);
          }}>{local ? owned('This map area') : t('featureAllCategories')}</button>)}
      </div>}
      <div style={{display:'flex',gap:6,flexShrink:0}}>
        <input ref={search} type="search" maxLength={256} aria-label={t('featureSearchCategories')} placeholder={t('featureSearchCategories')} value={query} onChange={event=>{setQuery(event.target.value);setPage(0);}} style={{flexShrink:0,minWidth:0,flex:1,padding:6,border:'1px solid var(--mly-theme-border, #648b73)',borderRadius:4,background:'var(--mly-theme-input, #0e2118)',color:'inherit',font:'inherit'}}/>
        {(group || Array.from(groups.keys()).some(key => Object.prototype.hasOwnProperty.call(groupNames,key))) &&
          <select aria-label={t('featureAllGroups')} value={group} onChange={event=>{setGroup(event.target.value);setPage(0);}}
            style={{width:'44%',minWidth:0,padding:4,border:'1px solid var(--mly-theme-border, #648b73)',borderRadius:4,background:'var(--mly-theme-input, #0e2118)',color:'var(--mly-theme-text, #e0eee5)',font:'inherit'}}>
            <option value="">{t('featureAllGroups')}</option>
            {Array.from(new Set([...groups.keys(), ...(group?[group]:[])])).map(key=>
              <option key={key} value={key}>{groupNames[key] ?? key} ({numbers.format(groups.get(key)?.length ?? 0)})</option>)}
          </select>}
      </div>
      <div className="mly-category-selection-bar" style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',alignItems:'stretch',gap:6,flexShrink:0}}>
        <button type="button" className="mly-text-action" style={action} disabled={scoped ? !matches.length || (!narrow && matches.every(row=>draft?.has(row.code))) : !areaRows.length || allAreaSelected} title={scoped || areaEnabled ? undefined : t('featureSelectAllHint')}
          onClick={scoped || areaEnabled ? selectMatches : ()=>setDraft(null)}>
          {scoped ? t('featureSelectMatches',{count:numbers.format(matches.length)}) : areaEnabled ? owned('Select all in area') : t('featureSelectAll')}</button>
        <button type="button" className="mly-text-action" style={action} disabled={!rows.length || draft?.size===0} onClick={()=>setDraft(new Set())}>{t('featureClearSelection')}</button>
        {selectedRows.length > SELECTED_COLUMNS && draft !== null
          ? <button type="button" className="mly-text-action mly-compact-action mly-selected-disclosure"
            title={selectedExpanded ? owned('Collapse selected thumbnails') : owned('Expand selected thumbnails')}
            aria-expanded={selectedExpanded} aria-controls={selectedStackId} onClick={()=>{
              setSelectedScrollRow(0);
              setSelectedExpanded(value=>!value);
            }}>
            {t('featureSelectedCount',{count:numbers.format(draft.size)})}
            <span className="mly-selected-caret" aria-hidden="true"/>
          </button>
          : <span role="status" style={{display:'flex',alignItems:'center',justifyContent:'flex-end',textAlign:'end',minWidth:0,overflowWrap:'anywhere'}}>{draft===null?allLabel:t('featureSelectedCount',{count:numbers.format(draft.size)})}</span>}
      </div>
      {selectedRows.length > 0 && <div id={selectedStackId} key={String(selectedExpanded)} className="mly-selected-stack"
        style={{maxHeight:SELECTED_ROW_HEIGHT * SELECTED_VIEWPORT_ROWS}}
        onScroll={event=>setSelectedScrollRow(Math.floor(event.currentTarget.scrollTop / SELECTED_ROW_HEIGHT))}>
        <ul className="mly-selected-icons" aria-label={owned('Selected categories')} style={{
          paddingBlockStart:selectedExpanded ? firstSelectedRow * SELECTED_ROW_HEIGHT : 0,
          paddingBlockEnd:selectedExpanded ? (selectedRowCount - lastSelectedRow) * SELECTED_ROW_HEIGHT : 0,
        }}>
          {selectedIcons.map((row,index)=>{
            const name = row.duplicate ? `${row.option.label} (${row.code})` : row.option.label;
            const icon = row.option.iconUrl || thumbnails.get(row.code);
            return <li key={row.code} aria-setsize={selectedRows.length}
              aria-posinset={firstSelectedRow * SELECTED_COLUMNS + index + 1}>
              <button type="button" className="mly-selected-chip" title={name}
                aria-label={owned('Remove {value0}', {value0:name})} onClick={event=>{
                  const item = event.currentTarget.parentElement;
                  const neighbor = item?.nextElementSibling ?? item?.previousElementSibling;
                  const focus = neighbor?.querySelector<HTMLButtonElement>('button') ?? search.current;
                  focus?.focus();
                  toggle(row.code);
                }}>
                {icon ? thumbnail(icon, 18) :
                  <span className="mly-selected-placeholder" aria-hidden="true">{row.code.slice(row.code.lastIndexOf('--') + 2)}</span>}
                <span className="mly-selected-chip-close" aria-hidden="true">×</span>
              </button>
            </li>;
          })}
          {!selectedExpanded && selectedRows.length > previewCount && <li>
            <button type="button" className="mly-selected-chip" style={{justifyContent:'center'}}
              aria-label={owned('Expand selected thumbnails')} onClick={()=>{
                menu.current?.querySelector<HTMLButtonElement>('.mly-selected-disclosure')?.focus();
                setSelectedExpanded(true);
              }}>
              +{numbers.format(selectedRows.length - previewCount)}
            </button>
          </li>}
        </ul>
      </div>}
      {thumbnailError && thumbnailCodes.length > 0 && <button type="button" className="mly-text-action" style={action}
        onClick={()=>setThumbnailRetry(value=>value+1)}>{owned('Retry thumbnails')}</button>}
      <div className="mly-category-options" role="group" aria-label={label} style={{overflowY:'auto',overscrollBehavior:'contain',minHeight:48,maxHeight:220,flex:'1 1 auto',scrollbarGutter:'stable',paddingInlineEnd:4}} onKeyDown={event=>{if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){const inputs=Array.from(event.currentTarget.querySelectorAll<HTMLInputElement>('input[type=checkbox]')),index=inputs.indexOf(event.target as HTMLInputElement);if(index>=0){event.preventDefault();inputs[event.key==='Home'?0:event.key==='End'?inputs.length-1:Math.max(0,Math.min(inputs.length-1,index+(event.key==='ArrowDown'?1:-1)))]?.focus();}}}}>
        {!rows.length ? <span role="status">{t('featureLoadingCategories')}</span> : areaMessage ? <div>
          <span role="status">{areaMessage}</span>
          {areaResult==='error' && <button type="button" className="mly-text-action" style={action}
            onClick={()=>setAreaRetry(value=>value+1)}>{owned('Retry scan')}</button>}
        </div> : !matches.length ? <span role="status">{t('featureNoCategoryMatches')}</span> : visibleRows.map(row=><label className="mly-category-option" key={row.code} title={row.code}>
          <input type="checkbox" aria-label={row.duplicate?`${row.option.label} (${row.code})`:row.option.label} checked={draft===null || draft.has(row.code)} onChange={()=>toggle(row.code)}/>
          <span className="mly-category-icon" aria-hidden="true">{thumbnail(row.option.iconUrl || thumbnails.get(row.code), 20)}</span><span className="mly-category-option-text" style={{minWidth:0}}>{group && row.option.label.startsWith(groupNames[group]+': ') ? row.option.label.slice(groupNames[group].length+2) : row.option.label}<small className={row.duplicate?'':'mly-category-code'} style={{display:'block',fontSize:9,opacity:.7}}>{row.code}</small></span>
        </label>)}
      </div>
      {matches.length > PAGE_SIZE && <div className="mly-category-pagination" style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) auto minmax(0,1fr)',alignItems:'stretch',gap:6,flexShrink:0}}>
        <button type="button" className="mly-text-action" style={action} disabled={currentPage===0} onClick={()=>{setPage(currentPage-1);if(menu.current)menu.current.querySelector('.mly-category-options')!.scrollTop=0;}}>{t('featurePreviousPage')}</button>
        <small style={{display:'flex',alignItems:'center',justifyContent:'center',textAlign:'center'}}>{t('featureCategoryPage',{start:numbers.format(matches.length?offset+1:0),end:numbers.format(Math.min(offset+PAGE_SIZE,matches.length)),total:numbers.format(matches.length)})}</small>
        <button type="button" className="mly-text-action" style={action} disabled={offset+PAGE_SIZE>=matches.length} onClick={()=>{setPage(currentPage+1);if(menu.current)menu.current.querySelector('.mly-category-options')!.scrollTop=0;}}>{t('featureNextPage')}</button>
      </div>}
      <div className="mly-category-actions" style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:6,paddingTop:6,borderTop:'1px solid var(--mly-theme-border, #ffffff18)',flexShrink:0}}>
        <button type="button" className="mly-text-action" style={action} onClick={()=>close(true)}>{t('uiCancel')}</button>
        <button type="button" className="mly-text-action" style={{...action,background:'var(--mly-theme-selected, #286744)',opacity:dirty?1:.65}} aria-label={t('featureApplySelection')} disabled={!dirty} onClick={()=>onChange(selection===null?null:Object.freeze([...selection]))}>{t('featureApplySelection')}{draft && ' ('+numbers.format(draft.size)+')'}</button>
      </div>
    </div>,trigger.current?.ownerDocument.fullscreenElement || trigger.current?.ownerDocument.body || document.body)}
  </div>;
});
