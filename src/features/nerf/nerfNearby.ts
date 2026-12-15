import { graphRequest } from '../../services/mapillary/graphJson';
import type { NearbyImage } from '../../components/types';
import { nearestNearbyImages } from '../imagery/nearbyDiscovery';
import { GRAPH_API } from '../../utils/constants';

export interface NerfNearbyImage {
  id: string;
  sequence: string;
  thumbnail: string;
  contributor?: string;
}

type NearbyCandidate = NearbyImage & { sequence?: string };

async function fetchNearbyCandidates(latitude: number, longitude: number, radius: number, token: string,
  signal: AbortSignal): Promise<NearbyCandidate[]> {
  const latitudeDelta = radius / 111320;
  const longitudeDelta = Math.min(0.04, latitudeDelta / Math.max(0.01, Math.cos(latitude * Math.PI / 180)));
  const bbox = [
    Math.max(-180, longitude - longitudeDelta), Math.max(-90, latitude - latitudeDelta),
    Math.min(180, longitude + longitudeDelta), Math.min(90, latitude + latitudeDelta),
  ].join(',');
  const url = new URL(`${GRAPH_API.BASE}/images`);
  url.searchParams.set('bbox', bbox);
  url.searchParams.set('limit', '40');
  url.searchParams.set('fields', 'id,sequence,thumb_256_url,geometry,computed_geometry,creator');
  const response = await graphRequest('nerf', url, { headers: { Authorization: `OAuth ${token}` }, signal });
  if (!response.ok) throw new Error('Nearby imagery unavailable');
  const { data } = await response.json();
  if (!Array.isArray(data)) throw new Error('Unexpected nearby imagery response');
  return data;
}

function selectNearbyCards(images: NearbyCandidate[], latitude: number, longitude: number): NerfNearbyImage[] {
  const cards: NerfNearbyImage[] = [];
  const sequences = new Set<string>();
  const ranked = nearestNearbyImages(images, latitude, longitude, '', images.length) as NearbyCandidate[];
  for (const image of ranked) {
    const sequence = image.sequence;
    if (!sequence || sequences.has(sequence) || !image.thumb_256_url?.startsWith('https://')) continue;
    sequences.add(sequence);
    cards.push({ id: String(image.id), sequence, thumbnail: image.thumb_256_url, contributor: image.creator?.username });
    if (cards.length === 3) break;
  }
  return cards;
}

export async function findNerfNearbyImages(latitude: number, longitude: number, token: string,
  signal: AbortSignal): Promise<NerfNearbyImage[]> {
  const local = await fetchNearbyCandidates(latitude, longitude, 120, token, signal);
  const cards = selectNearbyCards(local, latitude, longitude);
  if (cards.length === 3) return cards;
  try {
    const wider = await fetchNearbyCandidates(latitude, longitude, 350, token, signal);
    return selectNearbyCards([...local, ...wider], latitude, longitude);
  } catch (error) {
    if (signal.aborted || !cards.length) throw error;
    return cards;
  }
}
