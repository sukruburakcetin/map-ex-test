import { normalizeImageInformation } from '../image-information/ImageInformation';
import type { TurboPoint } from '../../utils/turboCoverageUtils';

export const COVERAGE_POSITION_BATCH_SIZE = 50;

/** Enrich one batch while keeping coverage available when Graph metadata is unavailable. */
export async function resolveCoveragePositions(
  points: readonly TurboPoint[],
  signal: AbortSignal,
  load: (ids: string[], signal: AbortSignal) => Promise<Record<string, unknown>>,
): Promise<TurboPoint[]> {
  if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
  if (!points.length) return [];
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal.addEventListener('abort', cancel, { once: true });
  const deadline = setTimeout(cancel, 2000);
  try {
    const metadata = await load(points.map(point => point.imageId), controller.signal);
    return points.map(point => {
      const row = metadata?.[point.imageId] as { id?: unknown } | undefined;
      const position = String(row?.id) === point.imageId
        ? normalizeImageInformation(point.imageId, row).processedPosition : null;
      return position ? { ...point, ...position } : point;
    });
  } catch {
    return [...points];
  } finally {
    clearTimeout(deadline);
    signal.removeEventListener('abort', cancel);
    if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
  }
}
