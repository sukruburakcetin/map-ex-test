import { graphRequest } from '../../services/mapillary/graphJson';
/** Cached creator-ID resolution for coverage username filters. */
import { GRAPH_API } from '../../utils/constants';

type CreatorCache = Map<string, number | null>;
const scopes = new WeakMap<CreatorCache, {
  token: string;
  pending: Map<string, Promise<number | null>>;
}>();

/**
 * Resolve one username through the existing image/creator query and cache its result.
 * Cached nulls and non-OK HTTP responses remain negative cache entries; thrown
 * request/parse failures return null without populating the cache. No retries added.
 * @param cache Widget-owned creator cache, retained across calls.
 */
export async function resolveCreatorId(username: string, accessToken: string, cache: Map<string, number | null>): Promise<number | null> {
    if (!username) return null;
    let scope = scopes.get(cache);
    if (!scope || scope.token !== accessToken) {
      if (scope) cache.clear();
      scope = { token: accessToken, pending: new Map() };
      scopes.set(cache, scope);
    }
    if (cache.has(username)) return cache.get(username)!;
    const pending = scope.pending;
    const existing = pending.get(username);
    if (existing) return existing;
    const task = lookupCreator(username, accessToken, cache, () => scopes.get(cache) === scope)
      .finally(() => pending.delete(username));
    pending.set(username, task);
    return task;
}

async function lookupCreator(username: string, accessToken: string, cache: CreatorCache,
  current: () => boolean): Promise<number | null> {
    const url = `${GRAPH_API.BASE}/images?creator_username=${encodeURIComponent(username)}&limit=1&fields=creator&access_token=${accessToken}`;
    try {
      const response = await graphRequest('metadata', url);
      if (!response.ok) {
        if (current()) cache.set(username, null);
        return null;
      }
      const data = await response.json();
      const id = data.data?.length > 0 ? parseInt(data.data[0].creator.id, 10) : null;
      if (current()) cache.set(username, id);
      return id;
    } catch {
      return null;
    }
  }
