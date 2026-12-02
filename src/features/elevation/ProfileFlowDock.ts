/** Move the optional mobile profile into widget-owned flow, never onto the map. */
export interface DockedProfileWidget { container?: HTMLElement | string | null; }
export interface ProfileDockView {
  destroyed?: boolean;
  ui: { add(widget: any, position: string): unknown; remove(widget: any): unknown };
}
export class ProfileFlowDock {
  private registered: HTMLElement | DockedProfileWidget | null = null;
  private host: HTMLElement | null = null;
  private disposed = false;
  constructor(private readonly view: ProfileDockView, private readonly widget: DockedProfileWidget,
    private readonly getHost: () => HTMLElement | null) {}

  place(mobile: boolean): void {
    if (this.disposed || this.view.destroyed) return;
    const node = this.widget.container;
    const host = mobile ? this.getHost() : null;
    if (host?.isConnected && node && typeof node !== 'string') {
      if (this.registered) { this.view.ui.remove(this.registered); this.registered = null; }
      if (this.host && this.host !== host) this.host.style.display = 'none';
      this.host = host;
      host.style.display = 'block';
      if (node.parentElement !== host) host.appendChild(node);
      return;
    }
    // The SDK manages the UI position, while the supplied DOM container keeps
    // its identity through a map/pane transition.
    if (!this.registered) {
      const target = node && typeof node !== 'string' ? node : this.widget;
      this.view.ui.add(target, 'top-leading');
      this.registered = target;
    }
    if (this.host) this.host.style.display = 'none';
    this.host = null;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.host) this.host.style.display = 'none';
    if (this.registered && !this.view.destroyed) this.view.ui.remove(this.registered);
    const node = this.widget.container;
    if (node && typeof node !== 'string') node.remove();
    this.host = null; this.registered = null;
  }
}

/** Use map/viewport width, including touch landscape; narrow desktop sidebars stay desktop. */
export function useFlowProfile(map: HTMLElement | null, dock: HTMLElement | null, win: Window): boolean {
  if (!dock?.isConnected) return false;
  const width = Math.min(map?.clientWidth || win.innerWidth, win.innerWidth);
  return win.innerWidth <= 768 || width <= 900 && win.matchMedia('(pointer: coarse)').matches;
}
