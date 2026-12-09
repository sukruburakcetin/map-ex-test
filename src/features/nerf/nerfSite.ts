export const supremeCourtNerfSite = {
  nerfSiteTitle: 'US Supreme Court, Washington, DC',
  nerfSiteLatitude: '38.8906',
  nerfSiteLongitude: '-77.0044',
  nerfSiteUrl: 'https://www.mapillary.com/app/?lat=21.17120472949243&lng=-23.71105989758007&z=2.41171875&nerf=washington-dc-supreme-court-1',
  nerfSiteThumbnail: '',
  nerfSiteVideo: '',
};

export interface NerfSiteSettings {
  enableNerfSite?: boolean;
  nerfSiteTitle?: string;
  nerfSiteLatitude?: string;
  nerfSiteLongitude?: string;
  nerfSiteUrl?: string;
  nerfSiteThumbnail?: string;
  nerfSiteVideo?: string;
}

function httpsUrl(value?: string): URL | undefined {
  try {
    const url = new URL(value?.trim() || '');
    if (url.protocol === 'https:' && !url.username && !url.password) return url;
  } catch {
    // Builder inputs can be incomplete while the author is typing.
  }
}

export function configuredNerfSite(settings: NerfSiteSettings) {
  const title = settings.nerfSiteTitle?.trim();
  const latitude = Number(settings.nerfSiteLatitude?.trim() || NaN);
  const longitude = Number(settings.nerfSiteLongitude?.trim() || NaN);
  const url = httpsUrl(settings.nerfSiteUrl);
  if (!settings.enableNerfSite || !title || !Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180 || !url ||
      !['mapillary.com', 'www.mapillary.com'].includes(url.hostname) || url.port ||
      !(url.pathname === '/app' || url.pathname.startsWith('/app/')) || !url.searchParams.get('nerf')?.trim()) return null;
  if (url.pathname.startsWith('/app/user/')) url.pathname = '/app/';
  return { title, latitude, longitude, url: url.href, thumbnail: httpsUrl(settings.nerfSiteThumbnail)?.href, video: httpsUrl(settings.nerfSiteVideo)?.href };
}

/** Mapillary's signed Facebook CDN media can include a hex Unix expiry in seconds. */
export function nerfMediaExpiresAt(value: string): number | undefined {
  const url = httpsUrl(value);
  if (!url || !/(^|\.)fbcdn\.net$/i.test(url.hostname)) return;
  const expiry = url.searchParams.get('oe');
  if (expiry && /^[0-9a-f]{8}$/i.test(expiry)) return Number.parseInt(expiry, 16) * 1000;
}

export function isNerfMediaExpired(value: string): boolean {
  return (nerfMediaExpiresAt(value) ?? Infinity) <= Date.now();
}

export function nerfTourLabel(site: { video?: string; url?: string; playback?: 'flat' | '360' }): string | undefined {
  if (!site.video) return site.url ? 'On Mapillary' : undefined;
  if (isNerfMediaExpired(site.video)) return 'Tour link expired';
  return site.playback === 'flat' ? 'Recorded tour' : 'Interactive 360°';
}

/** A canvas natively masks the supplied thumbnail for an ArcGIS billboard icon. */
export function loadNerfMarkerThumbnail(url: string, onReady: (href: string) => void): () => void {
  if (isNerfMediaExpired(url)) return () => {};
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.referrerPolicy = 'no-referrer';
  image.onload = () => {
    const size = 80;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const crop = Math.min(image.naturalWidth, image.naturalHeight);
    if (!ctx || !crop) return;
    ctx.beginPath();
    ctx.arc(40, 40, 37, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(image, (image.naturalWidth - crop) / 2, (image.naturalHeight - crop) / 2, crop, crop, 0, 0, size, size);
    ctx.strokeStyle = '#e4f6ed';
    ctx.lineWidth = 7;
    ctx.stroke();
    onReady(canvas.toDataURL());
  };
  image.src = url;
  return () => { image.onload = null; };
}
