interface PendingView {
  container?: unknown;
  destroyed?: boolean;
  width?: number;
  height?: number;
  stationary?: boolean;
  watch?(property: 'stationary', callback: (stationary: boolean) => void): { remove(): void };
}
/** Neutral lookup feedback. Cold scene lookups can reveal the existing dots before delayed status. */
export class PendingCoverageHover<V extends PendingView> {
  private pending: { view: V; x: number; y: number; signal: AbortSignal; immediate: boolean; pointerAt?: number; finish(): void } | null = null;
  private element: HTMLElement | null = null;
  private parent: HTMLElement | null = null;
  private busy = false;
  constructor(private readonly current: (view: V) => boolean, private readonly create: () => HTMLElement | null,
    private readonly onFrame?: (elapsed: number) => void) {}

  private nearby?: { card: HTMLElement; dispose(): void };

  owns(signal: AbortSignal): boolean {
    return this.pending?.signal === signal && !signal.aborted && this.current(this.pending.view);
  }

  // A passive hint, scoped to the pending lookup. It never receives an image ID.
  preview(signal: AbortSignal, url: string, label: string, valid: () => boolean,
      outcome: (key: 'geoPreviewShown' | 'geoPreviewFailed' | 'geoPreviewInterrupted') => void): void {
    const token = this.pending;
    if (!token || !this.owns(signal) || this.nearby || !valid() || !/^https:\/\//i.test(url)) return;
    const host = token.view.container as HTMLElement;
    const card = this.create();
    if (!card || !host?.isConnected) return;
    const image = card.ownerDocument.createElement('img');
    image.alt = '';
    image.referrerPolicy = 'no-referrer';
    image.decoding = 'async';
    image.style.cssText = 'width:100%;height:112px;display:block;object-fit:contain;background:#10221e';
    card.textContent = label;
    card.style.cssText = 'position:absolute;pointer-events:none;z-index:9;background:#142e26;color:white;font:600 13px/28px system-ui;text-align:center;border-radius:9px;overflow:hidden;box-shadow:0 3px 12px #0004';
    card.appendChild(image);
    let loading = true;
    const dispose = () => {
      if (this.nearby?.card !== card) return;
      this.nearby = undefined;
      image.onload = image.onerror = null;
      image.removeAttribute('src');
      card.remove();
      if (loading) outcome('geoPreviewInterrupted');
    };
    this.nearby = { card, dispose };
    image.onerror = () => { loading = false; dispose(); outcome('geoPreviewFailed'); };
    image.onload = () => {
      if (this.nearby?.card !== card || !this.owns(signal) || !valid() || !host.isConnected) return dispose();
      const width = token.view.width || host.clientWidth, height = token.view.height || host.clientHeight;
      if (width < 160 || height < 150) return dispose();
      const w = Math.min(200, width - 8);
      const offset = (at: number, size: number, limit: number) =>
        Math.max(4, at + size + 16 <= limit ? at + 12 : at - size - 12);
      Object.assign(card.style, { width: w+'px', left: offset(token.x,w,width)+'px', top: offset(token.y,140,height)+'px' });
      loading = false;
      this.hide();
      host.appendChild(card);
      outcome('geoPreviewShown');
    };
    image.src = url;
  }

  reveal(signal: AbortSignal): void {
    const token = this.pending;
    if (!token || token.signal !== signal || token.immediate || signal.aborted) return;
    token.immediate = true;
    this.render();
    if (this.onFrame && token.pointerAt != null && typeof requestAnimationFrame === 'function') {
      const start = token.pointerAt;
      requestAnimationFrame(() => {
        if (this.pending === token && !signal.aborted && this.current(token.view) && this.element?.style.display === 'block')
          this.onFrame?.(performance.now() - start);
      });
    }
  }

  begin(view: V, point: { x: number; y: number }, signal: AbortSignal, pointerAt?: number): () => void {
    this.pending?.finish();
    if (signal.aborted || view.stationary === false || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return () => {};
    let movement: { remove(): void } | undefined;
    const finish = () => {
      signal.removeEventListener('abort', finish);
      movement?.remove();
      movement = undefined;
      if (this.pending !== token) return;
      this.nearby?.dispose();
      this.pending = null; this.hide();
    };
    const token = { view, x: point.x, y: point.y, signal, finish, immediate: false, pointerAt };
    this.pending = token; signal.addEventListener('abort', finish, { once: true });
    movement = view.watch?.('stationary', stationary => { if (!stationary) finish(); });
    if (signal.aborted || this.pending !== token) finish();
    else this.render();
    return finish;
  }
  loading(busy: boolean): void { this.busy = busy; this.render(); }
  clear(): void { this.pending?.finish(); this.element?.remove(); this.element = null; this.parent = null; }
  private hide(): void { if (this.element) this.element.style.display = 'none'; }
  private render(): void {
    const pending = this.pending;
    if (this.nearby?.card.isConnected) return;
    if ((!this.busy && !pending?.immediate) || !pending || pending.signal.aborted || pending.view.destroyed || !this.current(pending.view)) { this.hide(); return; }
    const host = pending.view.container as HTMLElement | null;
    if (!host || typeof host.appendChild !== 'function' || host.isConnected === false) { this.hide(); return; }
    if (this.parent !== host) { this.element?.remove(); this.element = null; this.parent = host; }
    if (!this.element) {
      const element = this.create(); if (!element) return;
      element.setAttribute('aria-hidden', 'true'); element.setAttribute('data-mapillary-pending-hover', 'true');
      Object.assign(element.style, { position: 'absolute', pointerEvents: 'none', zIndex: '9', width: '28px', height: '16px', borderRadius: '8px',
        background: 'rgba(14,32,28,0.85)', border: '1px solid rgba(157,206,184,0.45)' });
      element.innerHTML = '<svg width="28" height="16" viewBox="0 0 28 16" xmlns="http://www.w3.org/2000/svg"><g fill="#b8d8ca"><circle cx="7" cy="8" r="1.5"/><circle cx="14" cy="8" r="1.5"/><circle cx="21" cy="8" r="1.5"/></g></svg>';
      host.appendChild(element); this.element = element;
    }
    const width = pending.view.width || host.clientWidth, height = pending.view.height || host.clientHeight;
    const left = width > 0 ? Math.max(2, Math.min(pending.x + 12, width - 32)) : pending.x + 12;
    const top = height > 0 ? Math.max(2, Math.min(pending.y + 12, height - 20)) : pending.y + 12;
    Object.assign(this.element.style, { left: `${left}px`, top: `${top}px`, display: 'block' });
  }
}

// Only the opt-in preview uses relaxed distances. Shadow measurements retain their baseline.
export function geographicLimits(zoom: number, preview: boolean) {
  if (!preview || zoom < 6 || zoom >= 10) return zoom < 9
    ? { radius: 500, pixels: 6 } : { radius: 250, pixels: 3 };
  return { radius: [3000, 2000, 1000, 500][Math.floor(zoom) - 6], pixels: zoom < 9 ? 10 : 6 };
}

export function geographicCandidate(rows: unknown, limits: ReturnType<typeof geographicLimits>, preview: boolean,
    distance: (lon: number, lat: number) => number, projectDistance: (lon: number, lat: number) => number,
    count: (key: string) => void) {
  if (!Array.isArray(rows)) { count('geoMalformedResponse'); return; }
  if (!rows.length) { count('geoEmptyResponse'); return; }
  let winner: { sequence: string; image: string; metres: number; hasThumbnail: boolean; thumbnail: string } | undefined;
  let best = Infinity;
  for (const row of rows.slice(0, 20)) {
    count('geoRows');
    const coords = row?.geometry?.coordinates;
    if (!row?.id || !row.sequence || !Array.isArray(coords) ||
        !Number.isFinite(coords[0]) || !Number.isFinite(coords[1]) ||
        Math.abs(coords[0]) > 180 || Math.abs(coords[1]) > 90) { count('geoInvalidRow'); continue; }
    const metres = distance(coords[0], coords[1]);
    if (!(metres <= limits.radius)) { count('geoOutsideRadius'); continue; }
    const thumbnail = typeof row.thumb_256_url === 'string' ? row.thumb_256_url : '';
    if (preview && !/^https:\/\//i.test(thumbnail)) { count('geoMissingThumbnail'); continue; }
    const delta = projectDistance(coords[0], coords[1]);
    if (!Number.isFinite(delta)) { count('geoProjectionMiss'); continue; }
    if (delta > limits.pixels) { count('geoOutsidePixels'); continue; }
    if (delta < best || (delta === best && winner && metres < winner.metres)) {
      best = delta;
      winner = { sequence: String(row.sequence), image: String(row.id), metres, hasThumbnail: !!thumbnail, thumbnail };
    }
  }
  return winner;
}
