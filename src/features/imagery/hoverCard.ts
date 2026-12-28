import { Presentation, englishPresentation } from '../../i18n/PresentationText';
import { imageryHoverCardStyles as styles } from '../../styles/imageryHoverCard';
/** Small theme-colored vector icons; no font downloads or external assets. */
function creatorIcon(doc: Document): SVGSVGElement | HTMLSpanElement {
  if (typeof doc.createElementNS !== 'function') { const span = doc.createElement('span'); span.textContent = '◉'; return span; }
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [key, value] of Object.entries({ viewBox: '0 0 24 24', width: '14', height: '14', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'aria-hidden': 'true' })) svg.setAttribute(key, value);
  const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a8 8 0 0 1 16 0v2');
  svg.appendChild(path); svg.style.flexShrink = '0'; return svg;
}
type HoverBounds = { left: number; right: number; top: number; bottom: number };
// A notice may arrive after the last pointer event.
const anchors = new WeakMap<HTMLElement, { bounds: HoverBounds; x: number; y: number }>();
const notices = new WeakMap<HTMLElement, string>();
interface RetainedHoverImage { sequenceOwner?: AbortSignal; id: string; url: string; image: HTMLImageElement; preview: HTMLElement }
// One current thumbnail per tooltip host. Detached/changed cards cannot reuse it.
const retainedHoverImages = new WeakMap<HTMLElement, RetainedHoverImage>();
interface PreviewSwap {
  signal: AbortSignal;
  current(): boolean;
  held?(): void;
  replaced?(): void;
}
interface PendingSwap {
  signal: AbortSignal;
  id: string;
  url: string;
  image: HTMLImageElement;
  release(): void;
}
const pendingSwaps = new WeakMap<HTMLElement, PendingSwap>();

// Retain only already-loaded small thumbnails. Fresh metadata must still supply the exact image ID/URL.
const decodedHoverImages = new WeakMap<HTMLElement, Map<string, HTMLImageElement>>();
const decodedKey = (id: string, url: string): string => JSON.stringify([id, url]);
export function hasDecodedHoverImage(host: HTMLElement | null | undefined, id: string, url: string): boolean {
  const image = host && decodedHoverImages.get(host)?.get(decodedKey(id, url));
  return !!image && image.complete && image.naturalWidth > 0 && image.naturalHeight > 0;
}

function recallDecoded(host: HTMLElement, id: string, url: string): HTMLImageElement | undefined {
  if (!id || !url) return;
  const cache = decodedHoverImages.get(host), key = decodedKey(id, url), image = cache?.get(key);
  if (!image) return;
  cache!.delete(key);
  if (!image.complete || image.naturalWidth <= 0) return;
  cache!.set(key, image);
  return image;
}
function rememberDecoded(host: HTMLElement, id: string, url: string, image: HTMLImageElement, report?: (event: string) => void): void {
  if (!id || !url || !image.complete || image.naturalWidth <= 0 || image.naturalHeight <= 0 ||
    image.naturalWidth > 512 || image.naturalHeight > 512 || image.naturalWidth * image.naturalHeight > 256 * 512) {
    report?.('thumbnailNotRetained');
    return;
  }
  report?.(image.naturalWidth > 256 ? 'thumbnailWideStored' : 'thumbnailStored');
  let cache = decodedHoverImages.get(host);
  if (!cache) decodedHoverImages.set(host, cache = new Map());
  const key = decodedKey(id, url); cache.delete(key); cache.set(key, image);
  // Keep the original worst-case pixel budget. Smaller images allow more revisits.
  let pixels = 0;
  for (const item of cache.values()) pixels += item.naturalWidth * item.naturalHeight;
  while (cache.size > 12 || pixels > 4 * 256 * 512) {
    const oldest = cache.keys().next().value!;
    report?.('thumbnailEvicted');
    const retired = cache.get(oldest)!; cache.delete(oldest);
    pixels -= retired.naturalWidth * retired.naturalHeight;
    retired.onload = null; retired.onerror = null;
  }
}
// Pending images are detached until load. Drop their callbacks before replacing the card.
function retireThumbnail(host: HTMLElement): void {
  pendingSwaps.get(host)?.release();
  const current = retainedHoverImages.get(host);
  if (!current) return;
  current.image.onload = null;
  current.image.onerror = null;
  retainedHoverImages.delete(host);
}

/** Release live bindings before detaching nodes, preserving the bounded decoded cache. */
export function hideImageryHoverCard(host: HTMLElement, l10n: Presentation): void {
  retireThumbnail(host);
  if (host.firstChild || host.style.display !== 'none') l10n.release(host);
  notices.delete(host);
  anchors.delete(host);
  host.style.display = 'none';
  host.textContent = '';
}

/** Release retained pixels/callbacks on widget cleanup. Target leave preserves bounded warm reuse. */
export function clearImageryHoverCardCache(host: HTMLElement | null | undefined, l10n: Presentation = englishPresentation): void {
  if (!host) return;
  l10n.release(host);
  retireThumbnail(host);
  for (const image of decodedHoverImages.get(host)?.values() || []) { image.onload = null; image.onerror = null; }
  decodedHoverImages.delete(host);
}


/** Build a non-interactive preview with textContent and stable dimensions.
 * Same-image enrichment keeps the existing loading/decoded image; target changes
 * never borrow another target's pixels. A pixel-budgeted host-owned decoded-image cache makes exact revisits immediate.
 */
export function renderImageryHoverCard(host: HTMLElement, data: any, fallbackDate?: unknown, loading = false, l10n: Presentation = englishPresentation, onSettled?: () => void, notice?: string, onThumbnailShown?: () => void, thumbnailLabel?: string, report?: (event: string) => void, unavailable = false, onImageSource?: () => void,
  swap?: PreviewSwap, prepared?: { image: HTMLImageElement; failed: boolean }): void {
  const id = data?.id == null ? '' : String(data.id);
  const url = typeof data?.thumb_256_url === 'string' ? data.thumb_256_url : '';
  const previous = retainedHoverImages.get(host);
  const reuse = !!id && !!url && previous?.id === id && previous.url === url &&
    previous.preview.parentNode === host && host.style.display !== 'none' &&
    (!previous.image.complete || previous.image.naturalWidth > 0);
  const recalled = reuse ? undefined : recallDecoded(host, id, url);
  // Only the same hover may retain its labelled sequence card. Stage the
  // actual img node so committing the photo and its text never reassigns src.
  if (swap && !thumbnailLabel && !prepared && previous && previous.sequenceOwner === swap.signal &&
      previous.preview.parentNode === host && previous.image.parentNode === previous.preview && host.style.display !== 'none') {
    if (swap.signal.aborted || !swap.current()) return;
    if (id && url && !reuse && !recalled && !notice) {
      const old = pendingSwaps.get(host);
      const same = old?.signal === swap.signal && old.id === id && old.url === url;
      const image = same ? old.image : host.ownerDocument.createElement('img');
      old?.release();
      const release = () => {
        if (pendingSwaps.get(host) !== pending) return;
        pendingSwaps.delete(host);
        swap.signal.removeEventListener('abort', abort);
        image.onload = image.onerror = null;
      };
      const abort = () => {
        if (pendingSwaps.get(host) === pending) hideImageryHoverCard(host, l10n);
      };
      const pending: PendingSwap = { signal: swap.signal, id, url, image, release };
      const commit = (failed: boolean) => {
        if (pendingSwaps.get(host) !== pending) return;
        release();
        if (swap.signal.aborted || retainedHoverImages.get(host) !== previous ||
            previous.preview.parentNode !== host || host.style.display === 'none' || !swap.current()) return;
        swap.replaced?.();
        renderImageryHoverCard(host, data, fallbackDate, loading, l10n, onSettled, notice, onThumbnailShown,
          undefined, report, unavailable, undefined, undefined, { image, failed });
      };
      pendingSwaps.set(host, pending);
      swap.signal.addEventListener('abort', abort, { once: true });
      image.decoding = 'async';
      const ready = () => {
        if (typeof image.decode !== 'function') { commit(false); return; }
        // Keep the old card through async decoding. A loaded image remains
        // usable if the optional decode hint rejects.
        void image.decode().then(() => commit(false), () => commit(!image.naturalWidth));
      };
      image.onload = ready;
      image.onerror = () => commit(true);
      if (!same) {
        swap.held?.();
        report?.('thumbnailSourceSet');
        onImageSource?.();
        image.src = url;
      } else if (image.complete && image.naturalWidth) ready();
      return;
    }
    swap.replaced?.();
  }
  retireThumbnail(host);
  Object.assign(host.style, styles.shell); if (!host.style.width || host.style.width === 'max-content') host.style.width = '240px'; host.style.display = 'block'; host.setAttribute('role', 'tooltip');
  l10n.release(host); l10n.bind(host,'dir',()=>l10n.locale==='ar'?'rtl':'ltr'); host.textContent = ''; const doc = host.ownerDocument;
  const portal = doc.fullscreenElement || doc.body;
  if (portal && host.parentNode !== portal) portal.appendChild(host);
  if (notice) {
    notices.set(host, notice);
    const anchor = anchors.get(host);
    if (anchor) renderMapFeatureHoverLabel(host, notice, anchor.bounds, anchor.x, anchor.y);
    else {
      host.style.width = 'max-content';
      host.style.padding = '6px 9px';
      host.textContent = notice;
    }
    onSettled?.();
    return;
  }
  if (notices.delete(host)) {
    const anchor = anchors.get(host);
    if (anchor) positionImageryHoverCard(host, anchor.bounds, anchor.x, anchor.y);
  }
  const user = doc.createElement('div'); Object.assign(user.style, styles.creator);
  const userIcon = creatorIcon(doc); userIcon.setAttribute('aria-hidden', 'true'); userIcon.style.color = 'var(--mly-theme-accent, #83c9a5)';
  const name = doc.createElement('b'); Object.assign(name.style, styles.name); l10n.bind(name,"textContent",()=>data?.creator?.username || (loading ? l10n.text("Loading image details…") : l10n.text("Creator unavailable")));
  user.appendChild(userIcon);
  user.appendChild(name);
  if (data?.is_pano === true) {
    const badge = doc.createElement('span');
    badge.textContent = '360°';
    Object.assign(badge.style, {
      position: 'absolute', insetInlineEnd: '6px', top: '6px',
      padding: '2px 6px', borderRadius: '5px', background: 'var(--mly-theme-control, #27463b)',
      color: 'var(--mly-theme-text, #fff)', fontSize: '12px', fontWeight: '600', lineHeight: '1.25',
    });
    host.appendChild(badge);
  }
  const label = doc.createElement('span'); Object.assign(label.style, styles.name, styles.date);
  const raw = data?.captured_at ?? fallbackDate;
  const captured = new Date(typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : raw as any);
  l10n.bind(label,"textContent",()=>raw && Number.isFinite(captured.getTime()) ? l10n.date(captured,{ year: 'numeric', month: 'short', day: 'numeric' }) : loading ? l10n.text("Preparing preview") : l10n.text("Capture date unavailable"));
  user.appendChild(label);
  if (!url) report?.(loading ? 'previewPendingMetadata' : 'previewMissingUrl');
  const preview = doc.createElement('div'); Object.assign(preview.style, styles.preview); l10n.bind(preview,"textContent",()=>loading || data?.thumb_256_url ? l10n.text("Loading preview…") : unavailable ? l10n.text("This image is unavailable. Choose another point.") : l10n.text("Preview unavailable")); host.appendChild(preview);
  host.appendChild(user);
  if (data?.thumb_256_url) {
    if (!prepared) report?.(reuse ? 'thumbnailLiveReuse' : recalled ? 'thumbnailRestored' : 'thumbnailSourceSet');
    const image = prepared?.image ?? (reuse ? previous!.image : recalled || doc.createElement('img'));
    Object.assign(image.style, styles.image); image.decoding = 'async';
    const retained = { id, url, image, preview, sequenceOwner: thumbnailLabel ? swap?.signal : undefined }; retainedHoverImages.set(host, retained);
    const current = () => retainedHoverImages.get(host) === retained && preview.parentNode === host;
    const show = () => {
      if (!current()) return;
      preview.textContent = '';
      preview.appendChild(image);
      // Only attached nodes are reachable by presentation.release(host).
      l10n.bind(image, "alt", () => l10n.text("Street imagery preview"));
      if (thumbnailLabel) {
        preview.style.position = 'relative';
        const badge = doc.createElement('span');
        badge.textContent = thumbnailLabel;
        Object.assign(badge.style, {
          position: 'absolute', insetInlineEnd: '6px', bottom: '6px', maxWidth: 'calc(100% - 12px)',
          boxSizing: 'border-box', padding: '2px 6px', borderRadius: '4px', fontWeight: '600',
          background: 'var(--mly-theme-control, #27463b)', color: 'var(--mly-theme-text, #fff)',
          border: '1px solid var(--mly-theme-border, #5d8871)',
        });
        preview.appendChild(badge);
      }
      // Retained images must not pin the completed request or its callbacks.
      image.onload = null;
      image.onerror = null;
      rememberDecoded(host, id, url, image, report);
      onThumbnailShown?.();
      onSettled?.();
    };
    image.onload = show;
    const fail = () => {
      if (!current()) return;
      report?.('thumbnailError');
      retireThumbnail(host);
      // The final metadata render owns the definitive URL and settlement.
      if (loading) return;
      l10n.bind(preview, "textContent", () => l10n.text("Preview unavailable"));
      onSettled?.();
    };
    image.onerror = fail;
    if (prepared) { if (prepared.failed) fail(); else show(); }
    else if (reuse || recalled) { if (image.complete && image.naturalWidth > 0) show(); }
    else {
      onImageSource?.();
      image.src = data.thumb_256_url;
    }
  } else if (!loading) onSettled?.();
}
/** Return the capture whose thumbnail is currently shown in the hover card. */
export function visibleImageryHoverId(host: HTMLElement | null | undefined): string | undefined {
  // The retained photo is provisional and cannot become the click target.
  if (host && (pendingSwaps.has(host) || retainedHoverImages.get(host)?.sequenceOwner)) return;
  if (!host || host.style.display === 'none') return;
  const retained = retainedHoverImages.get(host);
  if (retained?.preview.parentNode === host && retained.image.parentNode === retained.preview) return retained.id;
}

/** Anchor once beside the hover target, clamped to the widget/viewport and its available width. */
export function positionImageryHoverCard(host: HTMLElement, bounds: HoverBounds, x: number, y: number): void {
  anchors.set(host, { bounds, x, y });
  const notice = notices.get(host);
  if (notice && host.style.display !== 'none' && host.textContent === notice) {
    return renderMapFeatureHoverLabel(host, notice, bounds, x, y);
  }
  const viewport = host.ownerDocument.defaultView || { innerWidth: bounds.right, innerHeight: bounds.bottom };
  const left = Math.max(8, bounds.left), top = Math.max(8, bounds.top);
  const right = Math.max(left, Math.min(viewport.innerWidth - 8, bounds.right)), bottom = Math.max(top, Math.min(viewport.innerHeight - 8, bounds.bottom));
  const width = Math.min(240, Math.max(0, right - left)), height = Math.min(154, Math.max(0, bottom - top));
  // Reserve the 32px caption and two border pixels without measuring on pointer moves.
  // Compare inline values only, without forcing a layout measurement.
  const style = host.style;
  const preview = Math.max(0, Math.min(120, height - 34)) + 'px';
  const cardLeft = Math.max(left, Math.min(x + 16 + width <= right ? x + 16 : x - width - 16, right - width));
  const cardTop = Math.max(top, Math.min(y + 16 + height > bottom && y - 16 - height >= top ? y - 16 - height : y + 16, bottom - height));
  if (style.getPropertyValue?.('--mly-preview-height') !== preview) style.setProperty?.('--mly-preview-height', preview);
  if (style.width !== width + 'px') style.width = width + 'px';
  if (style.maxHeight !== bottom - top + 'px') style.maxHeight = bottom - top + 'px';
  if (style.left !== cardLeft + 'px') style.left = cardLeft + 'px';
  if (style.top !== cardTop + 'px') style.top = cardTop + 'px';
}

const featureLabelSizes = new WeakMap<HTMLElement, { text: string; maxWidth: number; maxHeight: number; width: number; height: number }>();

/** The shared tooltip also hosts image previews. Reset preview dimensions for a
 * text-only feature label; measure once per label/available width, then reuse it.
 */
export function renderMapFeatureHoverLabel(host: HTMLElement, text: string,
  bounds: { left: number; right: number; top: number; bottom: number }, x: number, y: number): void {
  const doc = host.ownerDocument, viewport = doc.defaultView || { innerWidth: bounds.right, innerHeight: bounds.bottom };
  const left = Math.max(8, bounds.left), top = Math.max(8, bounds.top);
  const right = Math.max(left, Math.min(viewport.innerWidth - 8, bounds.right));
  const bottom = Math.max(top, Math.min(viewport.innerHeight - 8, bounds.bottom));
  const maxWidth = right - left, maxHeight = bottom - top, previous = featureLabelSizes.get(host);
  const reuse = previous?.text === text && previous.maxWidth === maxWidth && previous.maxHeight === maxHeight && host.style.width === 'max-content';
  const portal = doc.fullscreenElement || doc.body;
  if (portal && host.parentNode !== portal) portal.appendChild(host);
  if (!reuse) Object.assign(host.style, styles.shell, {
    padding: '6px 9px', borderRadius: '6px', fontWeight: '600', width: 'max-content', maxWidth: `${maxWidth}px`,
    maxHeight: `${bottom - top}px`, height: 'auto', whiteSpace: 'normal', overflowWrap: 'anywhere' });
  if (!reuse || host.textContent !== text) host.textContent = text;
  host.style.display = 'block'; host.setAttribute('role', 'tooltip');
  const measured = reuse ? previous : host.getBoundingClientRect();
  const width = Math.min(measured.width, maxWidth), height = Math.min(measured.height, bottom - top);
  featureLabelSizes.set(host, { text, maxWidth, maxHeight, width, height });
  Object.assign(host.style, {
    left: `${Math.max(left, Math.min(x + 15 + width <= right ? x + 15 : x - width - 15, right - width))}px`,
    top: `${Math.max(top, Math.min(y + 15, bottom - height))}px`,
  });
}
