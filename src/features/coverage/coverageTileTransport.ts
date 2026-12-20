/** Stable widget bindings; cache/request ownership remains with the caller. */
type ResourceSample = (entry?: Pick<PerformanceResourceTiming, 'startTime' | 'requestStart' | 'responseStart' | 'responseEnd'>) => void;
export interface TileNetworkSample {
  attempt(): void;
  bodyReady?(buffer: ArrayBuffer): void;
  headers(started: number, status: number): void;
  resource: ResourceSample;
  finish(aborted: boolean, bytes?: number): void;
}
export interface CoverageTileTransportHost {
  getToken(): string;
  begin(): { finish(): void; cancel(): void; mark?(phase: string, key?: string): void } | undefined;
  count(): void;
  resourceTiming?(): ((url: string, start: number, sample?: ResourceSample) => void) | undefined;
  publish(key: string, buffer: ArrayBuffer): void;
}

/** Existing bounded tile transport, including retry and token-valid cache publication. */
export async function fetchCoverageTile(tile: [number, number, number], signal: AbortSignal, token: string, urlTemplate: string, host: CoverageTileTransportHost, prefetch = false, click = false, network?: TileNetworkSample): Promise<ArrayBuffer> {
  const [x, y, z] = tile, key = `${z}/${x}/${y}`;
  const url = `${urlTemplate.replace("{z}", String(z)).replace("{x}", String(x)).replace("{y}", String(y))}?access_token=${token}`;
  let published: number | undefined;
  const timing = host.begin();
  timing?.mark?.('tile', key);
  host.count();
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
      try {
        const options: RequestInit & { priority?: "low" | "high" } = { signal };
        if (click) options.priority = "high";
        else if (prefetch) options.priority = "low";
        const report = host.resourceTiming?.();
        network?.attempt();
        const started = report || network ? performance.now() : 0;
        timing?.mark?.('headers');
        const response = await fetch(url, options);
        network?.headers(started, response.status);
        timing?.mark?.('received');
        if (response.status === 204 || response.status === 404) {
          if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
          const empty = new ArrayBuffer(0);
          if (host.getToken() !== token) throw new DOMException("Cancelled", "AbortError");
          host.publish(key, empty); published = 0; timing?.finish();
          return empty;
        }
        if (!response.ok) {
          if (attempt === 0 && (response.status === 429 || response.status >= 500)) {
            timing?.mark?.('retryReason', response.status === 429 ? '429' : 'server');
            await new Promise(resolve => setTimeout(resolve, 200));
            continue;
          }
          const error = new Error(`Turbo tile ${key}: HTTP ${response.status}`) as Error & { status: number };
          error.status = response.status;
          throw error;
        }
        timing?.mark?.('body');
        const buffer = await response.arrayBuffer();
        try { network?.bodyReady?.(buffer); } catch { /* Diagnostics must never retry a completed body. */ }
        if (report) {
          try { if (network) report(url, started, network.resource); else report(url, started); } catch { /* Optional metrics cannot trigger retries. */ }
        }
        timing?.mark?.('publish');
        if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
        if (host.getToken() !== token) throw new DOMException("Cancelled", "AbortError");
        host.publish(key, buffer); published = buffer.byteLength; timing?.finish();
        return buffer;
      } catch (err) {
        const status = (err as any)?.status;
        if (signal.aborted || (err as any)?.name === "AbortError" || attempt === 1 || (status && status !== 429 && status < 500)) throw err;
        timing?.mark?.('retryReason', 'transport');
        await new Promise(resolve => setTimeout(resolve, 200));
      }
    }
    throw new Error(`Turbo tile ${key} could not load`);
  } finally {
    if (signal.aborted) timing?.mark?.('aborted');
    timing?.cancel();
    network?.finish(signal.aborted, published);
  }
}
