import { parseOverpassRoads, type RoadSegment } from '../../utils/geoUtils';
import type { TurboBbox } from '../../utils/turboCoverageUtils';
import { maxRegionalTileSegments } from './regionalCoverage';
import { overtureRoadWorkerSource } from './overtureRoadWorkerSource';

const release = '2026-10-21.0';
export const maxViewportSpanDegrees = 0.20;

function areaLimitError(message: string): Error {
  const error = new Error(message);
  error.name = 'OvertureAreaLimitError';
  return error;
}

/** One sequential reader per run. A regional reader retains the index and recent Parquet reads between tiles. */
export function createOvertureRoadReader(signal: AbortSignal, walking: boolean, regional = false) {
  let worker: Worker | undefined;
  let pending: ((error: unknown) => void) | undefined;
  let closed = false;
  const close = () => {
    closed = true;
    signal.removeEventListener('abort', close);
    worker?.terminate();
    worker = undefined;
    pending?.(new DOMException('Cancelled', 'AbortError'));
  };
  signal.addEventListener('abort', close, { once: true });

  async function read(bbox: TurboBbox): Promise<RoadSegment[]> {
    if (signal.aborted || closed) throw new DOMException('Cancelled', 'AbortError');
    if (pending) throw new Error('Overture is already reading a tile.');
    const [west, south, east, north] = bbox;
    if (!bbox.every(Number.isFinite) || west < -180 || east > 180 || south < -90 || north > 90 ||
        west >= east || south >= north) throw new Error('Overture analysis requires a valid geographic viewport.');
    const spanLimit = maxViewportSpanDegrees + 1e-9;
    if (east - west > spanLimit || north - south > spanLimit) {
      throw areaLimitError('Overture analysis area is too large. Zoom in and try again.');
    }

    if (!worker) {
      const url = URL.createObjectURL(new Blob([overtureRoadWorkerSource], { type: 'text/javascript' }));
      try { worker = new Worker(url, { type: 'module' }); }
      finally { URL.revokeObjectURL(url); }
    }
    const reader = worker;
    return new Promise((resolve, reject) => {
      const segments: RoadSegment[] = [];
      const finish = () => { clearTimeout(timeout); pending = undefined; };
      const fail = (error: unknown) => { finish(); reject(error); };
      const reset = (message: string) => {
        reader.terminate();
        worker = undefined;
        fail(new Error(message));
      };
      const timeout = setTimeout(() => {
        reset('Overture road lookup timed out.');
        // Terminating the regional reader also discards its download accounting.
        if (regional) close();
      }, 45_000);
      pending = fail;
      reader.onerror = () => { reset('Could not start the Overture road reader.'); if (regional) close(); };
      reader.onmessageerror = () => { reset('Could not read the Overture road response.'); if (regional) close(); };
      reader.onmessage = ({ data }) => {
        try {
          if (!Array.isArray(data?.elements)) {
            const message = typeof data?.error === 'string' ? data.error : 'Overture returned incomplete road data.';
            throw data?.areaLimit === true ? areaLimitError(message) : new Error(message);
          }
          for (const segment of parseOverpassRoads(data)) segments.push(segment);
          if (data.partial === true) return;
          finish();
          resolve(segments);
        } catch (error) { fail(error); }
      };
      try { reader.postMessage({ release, bbox, walking, regional, segmentLimit: maxRegionalTileSegments }); }
      catch (error) { fail(error); }
    });
  }
  return { read, close };
}

export async function fetchOvertureRoads(bbox: TurboBbox, signal: AbortSignal, walking = false): Promise<RoadSegment[]> {
  const reader = createOvertureRoadReader(signal, walking);
  try { return await reader.read(bbox); }
  finally { reader.close(); }
}
