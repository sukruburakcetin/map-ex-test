/** Distinguish old hover-card cache entries from completed bearing lookups. */
export function needsHoverBearingMetadata(data: any): boolean {
 if (!data) return true;
 if (data.__hoverBearingLoaded === true) return false;
 if (Number.isFinite(data.computed_compass_angle) || Number.isFinite(data.compass_angle)) return false;
 return !(Object.prototype.hasOwnProperty.call(data,'computed_compass_angle') &&
          Object.prototype.hasOwnProperty.call(data,'compass_angle'));
}
/** Keep the hover card intact when enrichment responses omit optional fields. */
export function mergeHoverBearingMetadata(cached: any, response: any, imageId: string): any {
 if (!response || response.error || String(response.id) !== imageId) throw new Error('Hover metadata image mismatch');
 return { ...cached, ...response, __hoverBearingLoaded: true };
}
/** The map preview belongs to its capture, independently of live viewer readiness/heading. */
export function hoverPreviewBearing(data: any, _viewerHeading?: unknown): number | undefined {
 const bearing = Number.isFinite(data?.computed_compass_angle) ? data.computed_compass_angle
  : Number.isFinite(data?.compass_angle) ? data.compass_angle : undefined;
 return bearing === undefined ? undefined : ((bearing % 360) + 360) % 360;
}

/** Artwork only. Reads never extend the lifetime of a signed image URL. */
export class HoverArtwork {
  private token = '';
  private entries = new Map<string, { url: string; until: number; source: 'geo' | 'detection' | 'hover'; kind?: 'signs' | 'objects' }>();
  constructor(private now = Date.now) {}
  clear() { this.entries.clear(); this.token = ''; }
  remember(token: string, id: unknown, url: unknown, source: 'geo' | 'detection' | 'hover', kind?: 'signs' | 'objects') {
    if (!token || typeof url !== 'string' || !/^https:\/\//i.test(url) ||
        !(typeof id === 'string' || Number.isSafeInteger(id)) || !/^\d+$/.test(String(id))) return;
    if (this.token !== token) { this.clear(); this.token = token; }
    const now = this.now();
    let until = now + 120000;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return;
      const oe = parsed.searchParams.get('oe');
      if (oe && /^[0-9a-f]{8}$/i.test(oe)) until = Math.min(until, parseInt(oe, 16) * 1000 - 5000);
    } catch { return; }
    if (until <= now) return;
    const key = String(id);
    this.entries.delete(key);
    if (this.entries.size >= 128) this.entries.delete(this.entries.keys().next().value!);
    this.entries.set(key, { url, source, until, ...(kind ? { kind } : {}) });
  }
  // Read-only diagnostic probe. Never clear, refresh or reorder the real cache.
  peek(token: string, id: string) {
    const entry = token === this.token ? this.entries.get(id) : undefined;
    return entry && entry.until > this.now() ? entry : undefined;
  }
  read(token: string, id: string) {
    if (token !== this.token) { this.clear(); return; }
    const entry = this.entries.get(id);
    if (!entry) return;
    if (entry.until <= this.now()) { this.entries.delete(id); return; }
    return entry;
  }
  // A prior hover may supply pixels only for a confirmed ID. Never start a
  // speculative download with this URL or displace another usable source.
  rememberHover(token: string, id: string, data: any) {
    if (data?.error || String(data?.id) !== id || !data?.thumb_256_url) return;
    const prior = this.read(token, id);
    if (!prior || prior.source === 'hover') this.remember(token, id, data.thumb_256_url, 'hover');
  }
  discard(id: string, url: string) {
    if (this.entries.get(id)?.url === url) this.entries.delete(id);
  }
}
