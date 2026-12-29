/** @jsx jsx */
import { OwnedMessage } from '../i18n/WidgetLocale';
import { WidgetLocaleContext } from '../i18n/WidgetLocale';
import { React, jsx } from "jimu-core";
import ReactDOM from "react-dom";
import { base, controlStyle, menuStyle, optionStyle, chevron } from '../styles/glassSelect';

// Types
export interface GlassSelectOption {
    value: string;
    label: string;
    iconUrl: string | null;
}

interface GlassSelectProps {
    label?: string;
    floatingMenu?: boolean;
    compact?: boolean;
    value: GlassSelectOption;
    onChange: (option: GlassSelectOption) => void;
    options: GlassSelectOption[];
    accentColor?: string;       // e.g. '#FFA500' or '#FF3C3C'
    menuPlacement?: "top" | "bottom";
    menuPortalTarget?: Element; // kept for API compat, not needed
}


// Presentation styles live in styles/glassSelect.ts.

let listSerial = 0;
export class GlassSelect extends React.PureComponent<
    GlassSelectProps,
    { open: boolean; hoveredIdx: number; searchQuery: string }
> {
 static contextType = WidgetLocaleContext;
 declare context: React.ContextType<typeof WidgetLocaleContext>;

    private listId = 'mly-filter-options-' + ++listSerial;
    private trigger = React.createRef<HTMLDivElement>();
    private restore = () => this.trigger.current?.focus({preventScroll:true});
    private reveal = () => this.menuRef.current?.querySelector<HTMLElement>('[data-current]')?.scrollIntoView?.({block:'nearest'});
    private menuRef = React.createRef<HTMLDivElement>();
    private closeFloatingMenu = (event?: Event) => {
        if (!this.state.open || !this.props.floatingMenu || (event?.target instanceof Node && this.menuRef.current?.contains(event.target))) return;
        if (document.activeElement === this.searchRef.current && this.searchRef.current) this.restore();
        this.setState({ open: false });
    };
    private renderFloatingMenu = (menu: React.ReactNode) => this.props.floatingMenu
        ? ReactDOM.createPortal(menu, document.fullscreenElement || document.body) : menu;
    private floatingMenuStyle = (): React.CSSProperties => {
        const rect = this.containerRef.current?.getBoundingClientRect();
        if (!this.props.floatingMenu || !rect) return {};
        const width = Math.min(Math.max(240, rect.width), window.innerWidth - 16);
        // Clear the entire filter strip, including its scrollbar and border.
        const panel = this.containerRef.current?.closest('.mly-filter-panel')?.getBoundingClientRect();
        const anchorTop = panel?.top ?? rect.top, anchorBottom = panel?.bottom ?? rect.bottom;
        const gap = panel ? 8 : 6;
        const spaceAbove = Math.max(0, anchorTop - gap - 8);
        const spaceBelow = Math.max(0, window.innerHeight - anchorBottom - gap - 8);
        const above = panel
            ? ((this.props.menuPlacement ?? 'top') === 'top' ? spaceAbove >= Math.min(120, spaceBelow) : spaceAbove > spaceBelow && spaceBelow < 120)
            : rect.top > 250;
        return { position: "fixed", left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)), right: "auto", width,
            top: above ? "auto" : anchorBottom + gap, bottom: above ? window.innerHeight - anchorTop + gap : "auto",
            transform: "none", zIndex: 2147483647, isolation: "isolate",
            maxHeight: Math.min(250, above ? spaceAbove : spaceBelow), overflowY: "auto", overflowX: "hidden", boxSizing: "border-box" };
    };
    private containerRef = React.createRef<HTMLDivElement>();
    private searchRef = React.createRef<HTMLInputElement>();

    state: { open: boolean; hoveredIdx: number; searchQuery: string } = {
        open: false,
        hoveredIdx: -1,
        searchQuery: "",
    };

    componentDidMount() {
        if (this.state.open) this.attachMenuListeners();
    }

    componentDidUpdate(previous: GlassSelectProps, state: { open: boolean }) {
        if (state.open === this.state.open && previous.floatingMenu === this.props.floatingMenu) return;
        if (state.open) this.detachMenuListeners();
        if (!this.state.open) return;
        this.attachMenuListeners();
    }

    private attachMenuListeners() {
        document.addEventListener("mousedown", this.handleOutsideClick);
        if (!this.props.floatingMenu) return;
        document.addEventListener("scroll", this.closeFloatingMenu, true);
        window.addEventListener("resize", this.closeFloatingMenu);
    }

    componentWillUnmount() {
        this.detachMenuListeners();
    }

    private detachMenuListeners() {
        document.removeEventListener("mousedown", this.handleOutsideClick);
        document.removeEventListener("scroll", this.closeFloatingMenu, true);
        window.removeEventListener("resize", this.closeFloatingMenu);
    }

    private handleOutsideClick = (e: MouseEvent) => {
        if (this.containerRef.current && !this.containerRef.current.contains(e.target as Node) && !this.menuRef.current?.contains(e.target as Node)) {
            this.setState({ open: false, searchQuery: "" });
        }
    };

    private toggle = (last = false) => {
        const { options, value } = this.props;
        const index = options.findIndex(o => o.value === value?.value);
        this.setState(prev => ({ open: !prev.open, searchQuery: "",
            hoveredIdx: last ? options.length - 1 : Math.max(0,index) }), () => {
            if (!this.state.open) return;
            this.searchRef.current?.focus({preventScroll:true});
            this.reveal();
        });
    };

    private select = (opt: GlassSelectOption) => {
        this.setState({ open: false, searchQuery: "" }, this.restore);
        this.props.onChange(opt);
    };

    render() {
        const {
            value,
            options,
            accentColor = "#37d582",
            menuPlacement = "top",
        } = this.props;

        const { open, hoveredIdx, searchQuery } = this.state;

        const filtered = searchQuery
            ? options.filter(o => o.label.toLowerCase().includes(searchQuery.toLowerCase()))
            : options;

        const active = open && filtered[hoveredIdx] ? this.listId + '-' + hoveredIdx : undefined;
        const name = this.props.label || value?.label || this.context.t('uiSearch');
        const keys = (event: React.KeyboardEvent<HTMLElement>) => {
            if (event.nativeEvent.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
            const key = event.key;
            const typing = event.target === this.searchRef.current;
            if (open && (key === 'Tab' || key === 'Escape')) {
                if (key === 'Escape') { event.preventDefault(); event.stopPropagation(); }
                this.restore();
                this.setState({open:false,searchQuery:''});
                return;
            }
            const choose = key === 'Enter' || (!typing && key === ' ');
            if (!choose && !['ArrowDown','ArrowUp'].includes(key) &&
                !(open && !typing && ['Home','End'].includes(key))) return;
            event.preventDefault();
            event.stopPropagation();
            if (!open) { this.toggle(key === 'ArrowUp'); return; }
            if (choose) {
                if (filtered[hoveredIdx]) this.select(filtered[hoveredIdx]);
                return;
            }
            const last = filtered.length - 1;
            const next = key === 'Home' ? 0 : key === 'End' ? last :
                hoveredIdx + (key === 'ArrowDown' ? 1 : -1);
            this.setState({hoveredIdx:Math.min(last,Math.max(0,next))},this.reveal);
        };

        return (
            <div onKeyDown={keys} ref={this.containerRef} style={{ ...base, ...(this.props.compact ? { width: `clamp(190px, ${Math.max(190, (value?.label?.length || 0) * 5.3 + 48)}px, 320px)`, flexShrink: 0 } : {}) }}>
                {/* Control (trigger) */}
                <div
                    style={{ ...controlStyle(accentColor, open), background: "#182127", outlineOffset: "-2px" }}
                    ref={this.trigger} tabIndex={0} onClick={() => this.toggle()}
                    aria-label={name + (value?.label && name !== value.label ? ' · ' + value.label : '')}
                    aria-controls={open ? this.listId : undefined}
                    aria-activedescendant={options.length <= 6 ? active : undefined}
                    role="combobox"
                    aria-expanded={open}
                    title={value?.label}
                >
                    {/* Selected value label */}
                    <div style={{ display: "flex", alignItems: "center", gap: "5px", overflow: "hidden", flex: 1 }}>
                        {value?.iconUrl && (
                            <img
                                src={value.iconUrl}
                                alt=""
                                style={{ width: 14, height: 14, objectFit: "contain", flexShrink: 0 }}
                            />
                        )}
                        <span style={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            color: "#fff",
                            fontSize: "13px",
                        }}>
                            {value?.label ?? <OwnedMessage source={"Select…"}/>}
                        </span>
                    </div>
                    <div style={chevron(open, accentColor)} />
                </div>

                {/* Dropdown menu */}
                {open && this.renderFloatingMenu(
                    <div ref={this.menuRef} dir={this.context.direction} className="mly-filter-floating-menu" style={{ ...menuStyle(accentColor, menuPlacement), ...this.floatingMenuStyle() }}>
                        {/* Search input */}
                        {options.length > 6 && (
                            <div style={{ position:"sticky", top:0, background:"#182127", zIndex:1, padding: "4px 6px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                                <input
                                    ref={this.searchRef} role="combobox" aria-expanded="true"
                                    aria-label={this.context.t('uiSearch') + ' · ' + name}
                                    aria-autocomplete="list" aria-controls={this.listId} aria-activedescendant={active}
                                    type="text"
                                    value={searchQuery}
                                    onChange={e => this.setState({ searchQuery: e.target.value, hoveredIdx: 0 }, this.reveal)}
                                    placeholder={this.context.t('uiSearch')}
                                    onClick={e => e.stopPropagation()}
                                    style={{
                                        width: "100%",
                                        background: "rgba(255,255,255,0.07)",
                                        border: `1px solid ${accentColor}44`,
                                        borderRadius: "4px",
                                        color: "#fff",
                                        fontSize: "13px",
                                        padding: "3px 6px",
                                        outlineOffset: "1px",
                                        boxSizing: "border-box",
                                    }}
                                />
                            </div>
                        )}

                        <div role="listbox" id={this.listId} aria-label={name}>
                        {filtered.length === 0 ? (
                            <div role="status" style={{ padding: "8px", color: "#e5ebef", fontSize: "13px", textAlign: "center" }}>
                                 {this.context.t('uiNoResults')} </div>
                        ) : (
                            filtered.map((opt, idx) => (
                                <div
                                    key={opt.value} id={this.listId + '-' + idx}
                                    role="option" aria-selected={opt.value === value?.value}
                                    data-current={hoveredIdx === idx || undefined}
                                    style={{ ...optionStyle(hoveredIdx === idx, opt.value === value?.value, accentColor), fontSize: "13px", whiteSpace: "normal",
                                        scrollMarginTop:options.length > 6 ? 36 : 0, outline:hoveredIdx === idx ? "2px solid currentColor" : undefined, outlineOffset:-2 }}
                                    onMouseEnter={() => this.setState({ hoveredIdx: idx })}
                                    onMouseDown={e => e.preventDefault()} onClick={() => this.select(opt)}
                                    title={opt.label}
                                >
                                    {opt.iconUrl && (
                                        <img
                                            src={opt.iconUrl}
                                            alt=""
                                            style={{ width: 14, height: 14, objectFit: "contain", flexShrink: 0 }}
                                        />
                                    )}
                                    <span style={{ whiteSpace: "normal", overflowWrap: "anywhere", lineHeight: 1.4 }}>
                                        {opt.label}
                                    </span>
                                </div>
                            ))
                        )}
                        </div>
                    </div>
                )}
            </div>
        );
    }
}
