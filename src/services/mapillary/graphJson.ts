type Source = 'click' | 'metadata' | 'background' | 'sequenceDemand' | 'route' | 'imageInfo' | 'thumbnail' | 'hover' | 'nearby' | 'timeTravel' | 'pointCloud' | 'nerf' | 'detections';
const counts = () => ({ started: 0, limited: 0, lastBackoffMs: 0, retryAfterUsed: 0, fallbackUsed: 0, suppressed: 0, joined: 0, reorderedJoins: 0 });
const metrics = new Map<Source, ReturnType<typeof counts>>();
function stats(source: Source) {
  if (!metrics.has(source)) metrics.set(source, counts());
  return metrics.get(source)!;
}

// Shared across widget instances using the same credential. Never export request keys.
const cooldowns = new Map<string, number>();
export function graphCooldownActive(token: string): boolean {
  return (cooldowns.get(token) ?? 0) > Date.now();
}
export function graphSnapshot() {
  const now = Date.now();
  let cooldownMs = 0;
  for (const [key, until] of cooldowns) {
    if (until <= now) cooldowns.delete(key);
    else cooldownMs = Math.max(cooldownMs, until - now);
  }
  return { cooldownMs, sources: Object.fromEntries(Array.from(metrics, ([source, value]) => [source, { ...value }])) };
}
export function resetGraphStats() { metrics.clear(); }

function backoff(header?: string | null) {
  const value = header?.trim();
  if (!value) return undefined;
  const ms = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - Date.now();
  return Number.isFinite(ms) ? Math.max(0, ms) : undefined;
}

/** Only widget Graph GETs use this gate. Drop stale work instead of replaying a queue after a 429. */
export async function graphRequest(source: Source, input: string | URL, init: RequestInit = {}): Promise<Response> {
  if (init.signal?.aborted) throw cancelled();
  const key = new Headers(init.headers).get('Authorization')?.replace(/^OAuth /i, '') ||
    new URL(String(input)).searchParams.get('access_token') || '';
  const until = cooldowns.get(key) ?? 0;
  if (until > Date.now()) {
    stats(source).suppressed++;
    throw Object.assign(new Error('Mapillary rate limit active'), { status: 429, retryAt: until });
  }
  cooldowns.delete(key);
  stats(source).started++;
  const priority: 'high' | 'auto' | 'low' = source === 'click' ? 'high' : source === 'metadata' ? 'auto' : 'low';
  const options = { priority, ...init };
  const response = await fetch(input, options);
  if (response.status === 429) {
    stats(source).limited++;
    const suggested = backoff(response.headers?.get('Retry-After'));
    stats(source)[suggested === undefined ? 'fallbackUsed' : 'retryAfterUsed']++;
    const delay = suggested ?? 60000;
    stats(source).lastBackoffMs = delay;
    const retryAt = Math.max(cooldowns.get(key) ?? 0, Date.now() + delay);
    cooldowns.set(key, retryAt);
    // A throttled lookup must never be cached as an empty result.
    throw Object.assign(new Error('Mapillary request failed (429)'), { status: 429, retryAt });
  }
  return response;
}

const cancelled = () => new DOMException('Cancelled', 'AbortError');
type Flight = { url: string; controller: AbortController; users: number; result: Promise<any> };
const pending = new Map<string, Flight>();

// Only flat field lists on a single image are order independent. Preserve
// pagination URLs, nested fields and all other request semantics verbatim.
function metadataKey(url: string) {
  const match = /^(https:\/\/graph\.mapillary\.com\/\d+\?fields=)([a-zA-Z0-9_,]+)$/.exec(url);
  return match ? match[1] + match[2].split(',').sort().join(',') : url;
}

/** Each reader can leave independently. Only the last cancellation stops the transport. */
export async function fetchGraphJson(url: string, accessToken: string, signal?: AbortSignal, source: Source = 'metadata'): Promise<any> {
  if (signal?.aborted) throw cancelled();
  const key = JSON.stringify([accessToken, metadataKey(url)]);
  let flight = pending.get(key);
  if (!flight) {
    const controller = new AbortController();
    const result = readGraph(url, accessToken, controller.signal, source).finally(() => {
      if (pending.get(key)?.controller === controller) pending.delete(key);
    });
    flight = { url, controller, result, users: 0 };
    pending.set(key, flight);
  } else {
    stats(source).joined++;
    if (flight.url !== url) stats(source).reorderedJoins++;
  }
  const current = flight;
  current.users++;
  return new Promise((resolve, reject) => {
    const abort = () => {
      if (--current.users === 0 && pending.get(key) === current) {
        pending.delete(key);
        current.controller.abort();
      }
      reject(cancelled());
    };
    signal?.addEventListener('abort', abort, { once: true });
    current.result.then(resolve, reject).finally(() => signal?.removeEventListener('abort', abort));
  });
}

/** Authenticated Mapillary Graph JSON transport shared by runtime features. */

/**
 * Fetch JSON with a 12-second timeout per attempt and at most one transient retry.
 * Uses OAuth request headers. Caller aborts stop retries; HTTP/API failures propagate
 * with their status. Every attempt removes its abort listener and timeout.
 * @param url Graph endpoint or validated pagination URL supplied by the caller.
 * @param accessToken Application access token; never logged by this helper.
 * @param signal Optional caller cancellation signal.
 */
async function readGraph(url: string, accessToken: string, signal: AbortSignal, source: Source): Promise<any> {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
      const controller = new AbortController();
      const abort = () => controller.abort(); signal?.addEventListener("abort", abort, { once: true });
      const timeout = setTimeout(abort, 12000);
      try {
        const response = await graphRequest(source, url, { headers: { Authorization: `OAuth ${accessToken}` }, signal: controller.signal });
        if (!response.ok) throw Object.assign(new Error(`Mapillary request failed (${response.status})`), { status: response.status });
        const data = await response.json();
        if (data.error) throw Object.assign(new Error("Mapillary could not return image data"), { status: data.error.code === 190 ? 401 : 400 });
        return data;
      } catch (error) {
        if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
        const status = (error as any)?.status;
        const transient = !status && ((error as any)?.name === "TypeError" || (error as any)?.name === "AbortError") || status >= 500;
        if (attempt === 1 || !transient) throw error;
      } finally { clearTimeout(timeout); signal?.removeEventListener("abort", abort); }
      await new Promise(resolve => setTimeout(resolve, 400));
    }
    throw new Error("Mapillary request failed");
  }
