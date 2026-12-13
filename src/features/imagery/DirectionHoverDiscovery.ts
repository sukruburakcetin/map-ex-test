import { GRAPH_API } from '../../utils/constants';

/** Navigation image coordinates are WGS84 decimal degrees. */
export interface DirectionHoverImage { id: string; lon: number; lat: number; }
export interface DirectionHoverState {
  sequenceImages: readonly DirectionHoverImage[];
  availableSequences?: readonly { sequenceId: string; images: readonly DirectionHoverImage[] }[];
}
export interface DirectionHoverDiscoveryHost {
  getState(): DirectionHoverState;
  getToken(): string;
  hasMarker(): boolean;
  clearMarker(): void;
  drawMarker(image: DirectionHoverImage): void;
  log(...args: any[]): void;
  fetch: typeof fetch;
}

/** Owns navigation-target identity, lookup order and the instance coordinate cache.
 * Runtime keeps SDK readiness and event subscriptions; marker rendering has its own owner.
 * One current lookup, with a bounded cache of completed coordinates.
 */
export class DirectionHoverDiscovery {
  private hoveredId: string | null = null;
  private readonly coordinates = new Map<string, { lon: number; lat: number }>();
  private request?: AbortController;
  private token?: string;

  cancel(): void {
    this.hoveredId = null;
    this.request?.abort();
    this.request = undefined;
  }
  private readonly host: DirectionHoverDiscoveryHost;
  constructor(host: DirectionHoverDiscoveryHost) { this.host = host; }

  /** Resolve one hover using active sequence, other loaded sequences, cache, then API.
   * An unchanged ID with a visible marker does no work; mouseout clears the marker.
   */
  handle(hoveredId: string | null): void {
    const token = this.host.getToken();
    if (token !== this.token) {
      this.cancel();
      this.coordinates.clear();
      this.token = token;
    }
    // Prevent redundant animation restarts
    // If the ID hasn't changed and we are already showing a graphic, do nothing.
    if (this.hoveredId === hoveredId && this.host.hasMarker()) {
      return;
    }
    if (this.hoveredId !== hoveredId) this.cancel();
    this.hoveredId = hoveredId;

    // Clear previous hover graphic
    if (!this.request) this.host.clearMarker();

    if (!hoveredId) return;

    const state = this.host.getState();
    // Search strategy:
    let hoveredImg: { id: string; lon: number; lat: number } | undefined;

    // Strategy 1: Current active sequence
    hoveredImg = state.sequenceImages.find((img) => img.id === hoveredId);

    // Strategy 2: Search in all available sequences
    if (!hoveredImg && state.availableSequences && state.availableSequences.length > 0) {
      for (const seq of state.availableSequences) {
        hoveredImg = seq.images.find((img) => img.id === hoveredId);
        if (hoveredImg) {
          this.host.log(`Found hover target in sequence: ${seq.sequenceId}`);
          break;
        }
      }
    }

    const cached = this.coordinates.get(hoveredId);
    if (!hoveredImg && cached) {
      this.coordinates.delete(hoveredId);
      this.coordinates.set(hoveredId, cached);
      hoveredImg = { id:hoveredId, ...cached };
    }

    // Strategy 3: Fetch from API if not found locally
    if (!hoveredImg) {
      if (this.request) return;
      this.host.log(`Image not in loaded sequences, fetching from API: ${hoveredId}`);
      this.fetchAndHighlightImage(hoveredId);
      return;
    }

    // A loaded sequence can become available while a request is pending.
    this.request?.abort();
    this.request = undefined;
    this.host.drawMarker(hoveredImg);
  }

  /** Fetch only id/geometry, cache successful coordinates, and draw only a still-hovered ID.
   * Check identity even if a transport ignores abort or the user revisits the same ID.
   * Failures retain the existing warning/error messages and do not retry automatically.
   */
  private async fetchAndHighlightImage(imageId: string): Promise<void> {
    const request = this.request = new AbortController();
    const current = () => this.request === request && !request.signal.aborted &&
      this.hoveredId === imageId && this.token === this.host.getToken();
    try {
      const response = await this.host.fetch(`${GRAPH_API.BASE}/${imageId}?fields=id,geometry`, { headers: { Authorization: `OAuth ${this.token}` }, signal:request.signal });
      if (!current()) return;

      if (!response.ok) {
        console.warn(`Failed to fetch image ${imageId}`);
        return;
      }

      const data = await response.json();
      if (!current() || (data.id != null && String(data.id) !== imageId)) return;
      const coords = data.geometry?.coordinates;

      if (!coords) {
        console.warn(`No coordinates for image ${imageId}`);
        return;
      }

      const hoveredImg = {
        id: imageId,
        lon: coords[0],
        lat: coords[1],
      };
      if (this.coordinates.size >= 256) this.coordinates.delete(this.coordinates.keys().next().value!);
      this.coordinates.set(imageId, { lon: hoveredImg.lon, lat: hoveredImg.lat });
      this.host.drawMarker(hoveredImg);
    } catch (error) {
      if (current()) console.error(`Error fetching image ${imageId}:`, error);
    } finally {
      if (this.request === request) this.request = undefined;
    }
  }
}
