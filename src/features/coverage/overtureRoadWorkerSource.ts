/** The module worker is created on demand. Pinned readers load in the worker, outside the ExB bundle. */
export const overtureRoadWorkerSource = String.raw`import { parquetMetadataAsync, parquetReadObjects } from 'https://cdn.jsdelivr.net/npm/hyparquet@1.33.2/+esm';
import { compressors } from 'https://cdn.jsdelivr.net/npm/hyparquet-compressors@1.1.3/+esm';

const maxBytes = 64 * 1024 * 1024;
const maxDecodedRows = 500_000;
const maxRoads = 30_000;

function areaLimit(message) {
  const error = new Error(message);
  error.name = 'OvertureAreaLimitError';
  return error;
}

const stacMaxBytes = 8 * 1024 * 1024;
const roadBucket = 'overturemaps-us-west-2';

const stacRoot = 'https://stac.overturemaps.org/';

async function readIndexBytes(response, limit, label) {
  if (!response.ok || !response.body) throw new Error('Overture ' + label + ' returned HTTP ' + response.status + '.');
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new Error('Overture ' + label + ' exceeded its download limit.');
    }
    chunks.push(value);
  }
  return new Blob(chunks).arrayBuffer();
}

async function loadRoadIndex(metrics) {
  const bytes = await readIndexBytes(await fetch(stacRoot + 'catalog.json'), 2 * 1024 * 1024, 'STAC catalog');
  const catalog = JSON.parse(new TextDecoder().decode(bytes));
  const releases = new Set();
  function add(id) {
    if (typeof id === 'string' && /^\d{4}-\d{2}-\d{2}\.\d+$/.test(id)) releases.add(id);
  }
  add(catalog.latest);
  for (const link of catalog.links || []) {
    if (!['child','latest'].includes(link?.rel) || typeof link.href !== 'string') continue;
    let url;
    try { url = new URL(link.href, stacRoot); } catch { continue; }
    if (url.origin === new URL(stacRoot).origin) url.pathname.split('/').forEach(add);
  }
  const candidates = [...releases].sort((a,b) => b.localeCompare(a,'en',{numeric:true}));
  if (!candidates.length) throw new Error('Overture STAC catalog contains no dated releases.');
  // Pin one working release for the entire regional run, including its S3 prefix.
  for (const release of candidates.slice(0,3)) {
    const response = await fetch(stacRoot + release + '/collections.parquet');
    if (response.status === 404 || response.status === 410) {
      await response.body?.cancel();
      continue;
    }
    const file = await readIndexBytes(response, stacMaxBytes, 'STAC index');
    metrics.indexBytesReceived += file.byteLength;
    const rows = await parquetReadObjects({ file, compressors, columns: ['type', 'collection', 'bbox', 'assets'] });
    const segments = rows.filter(row => row.type === 'Feature' && row.collection === 'segment');
    if (!segments.length) throw new Error('The Overture STAC index lists no segment files.');
    metrics.indexedSegmentFiles = segments.length;
    metrics.release = release;
    return {release, segments};
  }
  throw new Error('No road index is available for the latest Overture releases. Try again later.');
}

function selectRoadFiles(segments, release, bbox) {
  const files = new Set();
  const prefix = '/release/' + release + '/theme=transportation/type=segment/';
  for (const row of segments) {
    const bounds = row.bbox;
    if (!bounds || ![bounds.xmin, bounds.xmax, bounds.ymin, bounds.ymax].every(Number.isFinite)) {
      throw new Error('A segment file in the STAC index is missing valid bounds.');
    }
    if (!overlaps(bounds, bbox)) continue;
    const href = row.assets?.aws?.alternate?.s3?.href;
    const location = typeof href === 'string' ? new URL(href) : null;
    if (location?.protocol !== 's3:' || location.host !== roadBucket ||
        !location.pathname.startsWith(prefix) || !location.pathname.endsWith('.parquet')) {
      throw new Error('Unexpected road file location in the STAC index.');
    }
    files.add('https://' + roadBucket + '.s3.us-west-2.amazonaws.com' + location.pathname);
  }
  return files;
}

async function roadFileSize(url) {
  const response = await fetch(url, { method: 'HEAD' });
  const size = Number(response.headers.get('content-length'));
  if (!response.ok || !Number.isSafeInteger(size) || size <= 0) {
    throw new Error('Could not read selected Overture road file size (HTTP ' + response.status + ').');
  }
  return size;
}

function rangeFile({ url, size }, metrics, budget) {
  // A later Parquet read can overlap the footer or an adjacent column range.
  const recent = [];
  return {
    byteLength: size,
    async slice(start, end = size) {
      const length = end - start;
      if (length === 0) return new ArrayBuffer(0);
      const cached = recent.find(entry => entry.start <= start && entry.end >= end);
      if (cached) return cached.bytes.slice(start - cached.start, end - cached.start);
      if (metrics.parquetBytesRequested + length > budget) {
        throw areaLimit('Overture reads exceeded the download budget.');
      }
      metrics.parquetBytesRequested += length;
      metrics.rangeRequests++;
      const response = await fetch(url, { headers: { Range: 'bytes=' + start + '-' + (end - 1) } });
      if (response.status !== 206) {
        await response.body?.cancel();
        throw new Error('Expected a partial response from Overture (HTTP 206); received HTTP ' + response.status + '.');
      }
      if (!response.body) throw new Error('Overture returned an incomplete byte range.');
      const reader = response.body.getReader();
      const buffer = new Uint8Array(length);
      let received = 0;
      let complete = false;
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) {
            complete = true;
            break;
          }
          metrics.parquetBytesReceived += value.byteLength;
          if (value.byteLength > length - received) throw new Error('Overture returned more bytes than requested.');
          buffer.set(value, received);
          received += value.byteLength;
        }
      } finally {
        if (!complete) void reader.cancel().catch(() => {});
        reader.releaseLock();
      }
      if (received !== length) throw new Error('Overture returned an incomplete byte range.');
      const bytes = buffer.buffer;
      if (length <= 2 * 1024 * 1024) {
        recent.push({ start, end, bytes: bytes.slice(0) });
        if (recent.length > 4) recent.shift();
      }
      return bytes;
    },
  };
}

function overlaps(bounds, [west, south, east, north]) {
  return bounds.xmin <= east && bounds.xmax >= west && bounds.ymin <= north && bounds.ymax >= south;
}

function mayOverlap(group, bbox) {
  const bounds = {};
  for (const column of group.columns) {
    const metadata = column.meta_data;
    if (metadata?.path_in_schema[0] !== 'bbox') continue;
    const key = metadata.path_in_schema[1];
    const statistics = metadata.statistics;
    const value = key?.endsWith('min') ? statistics?.min_value : statistics?.max_value;
    if (Number.isFinite(value)) bounds[key] = value;
  }
  return ['xmin', 'xmax', 'ymin', 'ymax'].some(key => bounds[key] === undefined) || overlaps(bounds, bbox);
}

// Clip each line segment against the viewport. A feature BBOX alone can produce false positives.
function lineIntersects(line, [west, south, east, north]) {
  for (let i = 1; i < line.length; i++) {
    const [x, y] = line[i - 1];
    const dx = line[i][0] - x;
    const dy = line[i][1] - y;
    let lo = 0;
    let hi = 1;
    for (const [p, q] of [[-dx, x - west], [dx, east - x], [-dy, y - south], [dy, north - y]]) {
      if (p < 0) lo = Math.max(lo, q / p);
      else if (p > 0) hi = Math.min(hi, q / p);
      else if (q < 0) { lo = Infinity; break; }
    }
    if (lo <= hi) return true;
  }
  return false;
}

// Keep original endpoints, and count only edges owned by this half-open tile.
function regionalLineParts(line, [west, south, east, north]) {
  const parts = [];
  let part;
  for (let i = 1; i < line.length; i++) {
    const x = (line[i - 1][0] + line[i][0]) / 2;
    const y = (line[i - 1][1] + line[i][1]) / 2;
    if (x < west || x >= east || y < south || y >= north) {
      part = undefined;
      continue;
    }
    if (!part) {
      part = [line[i - 1]];
      parts.push(part);
    }
    part.push(line[i]);
  }
  return parts;
}

const walkingExcludedClasses = new Set(['motorway', 'trunk', 'bridleway']);

// Screen whole-segment access. Time, direction and partial restrictions need a routing engine.
function isWalkingSegment(row) {
  const footRules = (row.access_restrictions ?? []).filter(rule => {
    if (rule.between && (rule.between[0] !== 0 || rule.between[1] !== 1)) return false;
    const conditions = Object.entries(rule.when ?? {}).filter(([, value]) => value != null);
    return conditions.length === 0 || (conditions.length === 1 && rule.when.mode?.includes('foot'));
  });
  if (footRules.some(rule => rule.access_type === 'denied')) return false;
  return !walkingExcludedClasses.has(row.class) ||
    footRules.some(rule => rule.when?.mode?.includes('foot') &&
      (rule.access_type === 'allowed' || rule.access_type === 'designated'));
}

const metrics = { indexBytesReceived: 0, rangeRequests: 0, parquetBytesRequested: 0, parquetBytesReceived: 0 };
const openFiles = new Map();
const decodedGroups = new Map();
let roadIndex;

self.onmessage = async ({ data: { bbox, walking, regional, segmentLimit } }) => {
  const columns = ['id', 'class', 'subtype', 'bbox', 'geometry'];
  if (walking) columns.push('access_restrictions');
  const elements = [];
  const seenRoadIds = new Set();
  let vertexCount = 0;
  let candidateRows = 0;
  let segmentCount = 0;
  let batchVertices = 0;
  const batchSize = 4096;
  const flush = () => {
    self.postMessage({ elements: elements.splice(0), partial: true });
    batchVertices = 0;
  };
  try {
    roadIndex ??= await loadRoadIndex(metrics);
    const files = selectRoadFiles(roadIndex.segments, roadIndex.release, bbox);
    for (const url of files) {
      let opened = openFiles.get(url);
      if (!opened) {
        const file = rangeFile({ url, size: await roadFileSize(url) }, metrics, regional ? maxBytes * 3 : maxBytes);
        opened = { file, metadata: await parquetMetadataAsync(file) };
      }
      openFiles.delete(url);
      openFiles.set(url, opened);
      if (openFiles.size > 4) openFiles.delete(openFiles.keys().next().value);
      const { file, metadata } = opened;
      let rowStart = 0;
      for (const group of metadata.row_groups) {
        const start = rowStart;
        rowStart += Number(group.num_rows);
        if (!mayOverlap(group, bbox)) continue;
        candidateRows += rowStart - start;
        if (candidateRows > (regional ? maxDecodedRows * 2 : maxDecodedRows)) {
          throw areaLimit('Overture row scan limit reached.');
        }
        const cacheKey = url + ':' + start + ':' + walking;
        let rows = decodedGroups.get(cacheKey);
        if (!rows) rows = await parquetReadObjects({ file, metadata, compressors, rowStart: start, rowEnd: rowStart, columns });
        if (regional && rows.length <= 50_000) {
          decodedGroups.delete(cacheKey);
          decodedGroups.set(cacheKey, rows);
          if (decodedGroups.size > 3) decodedGroups.delete(decodedGroups.keys().next().value);
        }
        for (const row of rows) {
          if (row.subtype !== 'road' || !row.bbox || !overlaps(row.bbox, bbox) ||
              (walking && !isWalkingSegment(row))) continue;
          if (typeof row.id !== 'string' || !row.id) throw new Error('Missing Overture road identifier.');
          if (seenRoadIds.has(row.id)) continue;
          seenRoadIds.add(row.id);
          const geometry = row.geometry;
          const lines = geometry?.type === 'LineString' ? [geometry.coordinates]
            : geometry?.type === 'MultiLineString' ? geometry.coordinates : [];
          if (!lines.length) throw new Error('Unexpected geometry for an overlapping Overture road.');
          for (const line of lines) {
            if (line.length < 2 || line.some(([lon, lat]) =>
              !Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90)) {
              throw new Error('Invalid Overture road coordinates.');
            }
            const parts = regional ? regionalLineParts(line, bbox) : lineIntersects(line, bbox) ? [line] : [];
            for (const part of parts) {
              vertexCount += part.length;
              if (!regional) {
                if (elements.length >= maxRoads) throw areaLimit('Overture road geometry count limit reached.');
                if (vertexCount > 100_000) throw areaLimit('Overture road vertex limit reached.');
              }
              segmentCount += part.length - 1;
              if (regional && segmentCount > segmentLimit) {
                throw areaLimit('Tile segment limit: ' + segmentCount + ' / ' + segmentLimit + '.');
              }

              const stride = regional ? batchSize - 1 : part.length;
              // A shared endpoint preserves the crossing edge between transfer batches.
              for (let offset = 0; offset < part.length - 1; offset += stride) {
                const geometry = part.slice(offset, regional ? offset + batchSize : part.length).map(([lon, lat]) => ({ lon, lat }));
                elements.push({ type: 'way', tags: { highway: row.class || 'residential' }, geometry });
                batchVertices += geometry.length;
                if (regional && batchVertices >= batchSize) flush();
              }
            }
          }
        }
      }
    }
    self.postMessage({ elements, metrics });
  } catch (error) {
    self.postMessage({ error: error.message, areaLimit: error.name === 'OvertureAreaLimitError', metrics });
  }
};
`;
