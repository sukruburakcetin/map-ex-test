import { applyWidgetThemeVariables, type WidgetTheme } from '../../styles/appearance';
import type { NerfCatalogSite } from './nerfCatalog';
import { isNerfMediaExpired, nerfTourLabel } from './nerfSite';

export function nerfMarkerHits(
  results: readonly { graphic?: __esri.Graphic }[],
  layer: __esri.GraphicsLayer,
): __esri.Graphic[] {
  const hits = new Map<number, __esri.Graphic>();
  for (const { graphic } of results) {
    const index = graphic?.attributes?.nerfSiteIndex;
    if (graphic?.layer === layer && Number.isInteger(index)) hits.set(index, graphic);
  }
  return [...hits.values()].sort((left, right) =>
    Number(right.attributes.nerfForeground === true) - Number(left.attributes.nerfForeground === true));
}

export function createNerf360Badge(): HTMLSpanElement {
  const badge = document.createElement('span');
  badge.textContent = '360°';
  badge.setAttribute('aria-hidden', 'true');
  badge.style.cssText = 'position:absolute;top:4px;right:4px;padding:1px 4px;border-radius:4px;' +
    'border:1px solid var(--mly-theme-border,#547464);background:var(--mly-theme-control,#18382b);' +
    'color:var(--mly-theme-text,#effaf4);font:600 10px/1.3 system-ui,sans-serif';
  return badge;
}

export function showNerfMarkerChoices(
  sites: readonly NerfCatalogSite[],
  text: (source: string) => string,
  onSelect: (index: number) => void,
  onClose: () => void,
  theme: WidgetTheme,
): () => void {
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', text('Choose a NeRF tour'));
  dialog.style.cssText = 'width:min(380px,calc(100vw - 24px));max-height:70vh;box-sizing:border-box;' +
    'padding:14px;border:1px solid var(--mly-theme-border,#547464);border-radius:12px;' +
    'background:var(--mly-theme-panel,#14271f);color:var(--mly-theme-text,#f1faf5);color-scheme:var(--mly-theme-color-scheme,dark)';
  applyWidgetThemeVariables(dialog, theme);
  const header = document.createElement('header');
  header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px';
  const heading = document.createElement('h2');
  heading.textContent = text('Choose a NeRF tour');
  heading.style.cssText = 'font-size:1rem;margin:0';
  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.textContent = '×';
  closeButton.setAttribute('aria-label', text('Close'));
  closeButton.style.cssText = 'width:30px;height:30px;border:1px solid var(--mly-theme-border,#547464);border-radius:7px;' +
    'background:var(--mly-theme-control,#203b31);color:inherit;cursor:pointer;font:inherit';
  header.append(heading, closeButton);

  const list = document.createElement('div');
  list.style.cssText = 'display:grid;gap:6px';
  sites.forEach((site, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.style.cssText = 'display:flex;align-items:center;gap:9px;min-height:44px;padding:5px;' +
      'border:1px solid var(--mly-theme-border,#547464);border-radius:7px;background:var(--mly-theme-control,#203b31);color:inherit;text-align:start;cursor:pointer;font:inherit';
    if (site.thumbnail && !isNerfMediaExpired(site.thumbnail)) {
      const thumbnail = document.createElement('span');
      thumbnail.style.cssText = 'position:relative;flex:none';
      const image = document.createElement('img');
      image.alt = '';
      image.referrerPolicy = 'no-referrer';
      image.style.cssText = 'display:block;width:56px;height:36px;object-fit:cover;border-radius:4px';
      image.onerror = () => thumbnail.remove();
      thumbnail.append(image);
      if (nerfTourLabel(site) === 'Interactive 360°') thumbnail.append(createNerf360Badge());
      image.src = site.thumbnail;
      button.append(thumbnail);
    }
    const label = document.createElement('span');
    label.textContent = site.title;
    const tourLabel = nerfTourLabel(site);
    if (tourLabel) {
      button.setAttribute('aria-label', `${site.title} · ${text(tourLabel)}`);
      if (tourLabel === 'Tour link expired' || tourLabel === 'On Mapillary') button.title = text(tourLabel);
    }
    button.append(label);
    button.onclick = () => { close(); onSelect(index); };
    list.append(button);
  });
  dialog.append(header, list);
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    if (dialog.open) dialog.close();
    dialog.remove();
    onClose();
  }
  closeButton.onclick = close;
  dialog.onclose = close;
  (document.fullscreenElement || document.body).append(dialog);
  try {
    dialog.showModal();
  } catch (error) {
    close();
    throw error;
  }
  return close;
}
