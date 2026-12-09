import { applyWidgetThemeVariables, type WidgetTheme } from '../../styles/appearance';
import type { NerfCatalogSite } from './nerfCatalog';
import { createNerf360Badge, nerfMarkerHits } from './nerfMarkerChoices';
import { isNerfMediaExpired, nerfTourLabel } from './nerfSite';

export function attachNerfHoverPreview(
  view: __esri.MapView | __esri.SceneView,
  layer: __esri.GraphicsLayer,
  sites: readonly NerfCatalogSite[],
  text: (source: string, values?: Record<string, string | number>) => string,
  theme: WidgetTheme,
) {
  const container = view.container;
  if (!container) return;

  const card = document.createElement('div');
  card.hidden = true;
  card.setAttribute('aria-hidden', 'true');
  card.style.cssText = 'position:fixed;z-index:1500;pointer-events:none;box-sizing:border-box;width:192px;' +
    'overflow:hidden;border:1px solid var(--mly-theme-border,#547464);border-radius:10px;' +
    'background:var(--mly-theme-panel,#14271f);color:var(--mly-theme-text,#f1faf5);' +
    'box-shadow:0 6px 20px #0006;font:600 11px/1.35 system-ui,sans-serif';
  const setTheme = (next: WidgetTheme) => applyWidgetThemeVariables(card, next);
  setTheme(theme);
  const photo = document.createElement('img');
  photo.alt = '';
  photo.referrerPolicy = 'no-referrer';
  photo.style.cssText = 'display:block;width:100%;aspect-ratio:16/9;object-fit:cover';
  const imageArea = document.createElement('div');
  imageArea.style.position = 'relative';
  photo.onerror = () => { imageArea.style.display = 'none'; };
  const badge = createNerf360Badge();
  imageArea.append(photo, badge);
  const label = document.createElement('div');
  label.style.cssText = 'padding:7px 9px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
  card.append(imageArea, label);
  document.body.append(card);

  let activeCount = 0;
  let activeSite: NerfCatalogSite | undefined;
  let inFlight: ReturnType<typeof view.hitTest> | undefined;
  let disposed = false;
  let revision = 0;

  const hide = () => {
    activeSite = undefined;
    card.hidden = true;
    photo.removeAttribute('src');
  };
  const reset = () => {
    revision++;
    hide();
  };
  const show = (site: NerfCatalogSite, anchor: { x: number; y: number }, count: number) => {
    if (site === activeSite && count === activeCount) return;
    activeSite = site;
    activeCount = count;
    label.textContent = count > 1 ? text('{count} NeRF tours', { count }) : site.title;
    const thumbnail = site.thumbnail && !isNerfMediaExpired(site.thumbnail) ? site.thumbnail : undefined;
    imageArea.style.display = thumbnail ? 'block' : 'none';
    badge.style.display = count === 1 && nerfTourLabel(site) === 'Interactive 360°' ? '' : 'none';
    if (thumbnail) photo.src = thumbnail;
    else photo.removeAttribute('src');

    const rect = container.getBoundingClientRect();
    const left = Math.max(0, rect.left);
    const right = Math.min(window.innerWidth, rect.right);
    const top = Math.max(0, rect.top);
    const bottom = Math.min(window.innerHeight, rect.bottom);
    const width = Math.min(192, right - left - 12);
    if (width <= 0 || bottom <= top) {
      hide();
      return;
    }
    card.style.width = `${width}px`;
    card.hidden = false;
    const x = rect.left + anchor.x;
    const y = rect.top + anchor.y;
    const height = card.offsetHeight;
    const above = y - height - 22;
    card.style.left = `${Math.max(left + 6, Math.min(x - width / 2, right - width - 6))}px`;
    card.style.top = `${Math.max(top + 6, Math.min(above >= top + 6 ? above : y + 22, bottom - height - 6))}px`;
  };

  const pick = async (screen: { x: number; y: number }, signal: AbortSignal): Promise<boolean> => {
    const requestRevision = revision;
    const cancelled = () => disposed || signal.aborted || requestRevision !== revision || view.destroyed;
    while (inFlight && !cancelled()) await inFlight.catch(() => undefined);
    if (cancelled()) return false;
    if (!view.stationary || !layer.visible) {
      hide();
      return false;
    }

    try {
      inFlight = view.hitTest(screen, { include: [layer] });
      const response = await inFlight;
      if (cancelled() || !view.stationary || !layer.visible) return false;
      const hits = nerfMarkerHits(response.results.flatMap(hit => hit.type === 'graphic' ? [hit] : []), layer);
      const marker = hits[0];
      const site = marker && sites[marker.attributes?.nerfSiteIndex];
      if (site && marker.geometry?.type === 'point') {
        const anchor = view.toScreen(marker.geometry as __esri.Point);
        if (anchor && Number.isFinite(anchor.x) && Number.isFinite(anchor.y)) show(site, anchor, hits.length);
        else hide();
        return true;
      }
    } catch {
      // A failed NeRF hit test can fall through to ordinary map hover.
    } finally {
      inFlight = undefined;
    }
    if (!cancelled()) hide();
    return false;
  };

  const handles = [
    view.on('pointer-leave', reset),
    view.on('pointer-down', reset),
    view.watch('stationary', (stationary: boolean) => { if (!stationary) reset(); }),
    layer.watch('visible', (visible: boolean) => { if (!visible) reset(); }),
  ];
  window.addEventListener('blur', reset);
  window.addEventListener('resize', reset);
  window.addEventListener('scroll', reset, true);

  const remove = () => {
    disposed = true;
    reset();
    handles.forEach(handle => handle.remove());
    window.removeEventListener('blur', reset);
    window.removeEventListener('resize', reset);
    window.removeEventListener('scroll', reset, true);
    card.remove();
  };
  return { pick, remove, setTheme };
}
