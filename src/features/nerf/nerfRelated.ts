import { graphRequest } from '../../services/mapillary/graphJson';
import { GRAPH_API } from '../../utils/constants';
import type { NerfNearbyImage } from './nerfNearby';

const relatedImagesBySite = new Map<string, readonly string[]>([
  ['washington-dc-supreme-court-1', ['269535228311517', '484531439468002', '407402547535866']],
]);

export function nerfRelatedImageIds(siteUrl: string): readonly string[] {
  const slug = new URL(siteUrl).searchParams.get('nerf');
  return (slug && relatedImagesBySite.get(slug)) || [];
}

export async function fetchNerfRelatedImages(ids: readonly string[], token: string, signal: AbortSignal): Promise<NerfNearbyImage[]> {
  const results = await Promise.allSettled(ids.map(async id => {
    const url = new URL(GRAPH_API.image(encodeURIComponent(id)));
    url.searchParams.set('fields', 'id,sequence,thumb_256_url,thumb_512_url,creator');
    const response = await graphRequest('nerf', url, { headers: { Authorization: `OAuth ${token}` }, signal });
    if (!response.ok) throw new Error('Related image unavailable');
    const image = await response.json();
    const thumbnail = image.thumb_256_url || image.thumb_512_url;
    if (String(image.id) !== id || typeof image.sequence !== 'string' || !image.sequence ||
        typeof thumbnail !== 'string' || !thumbnail.startsWith('https://')) throw new Error('Invalid related image metadata');
    return { id, sequence: image.sequence, thumbnail, contributor: image.creator?.username };
  }));
  if (signal.aborted) throw signal.reason;
  const images = results.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);
  if (!images.length && ids.length) throw new Error('Related images unavailable');
  return images;
}
