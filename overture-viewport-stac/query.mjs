import { parquetMetadataAsync, parquetReadObjects } from 'https://cdn.jsdelivr.net/npm/hyparquet@1.33.2/+esm';
import { compressors } from 'https://cdn.jsdelivr.net/npm/hyparquet-compressors@1.1.3/+esm';

const maxBytes = 32 * 1024 * 1024;
const maxDecodedRows = 500_000;
const maxRoads = 12_000;

const stacMaxBytes = 8 * 1024 * 1024;
const roadBucket = 'overturemaps-us-west-2';

async function selectRoadFiles(release, bbox, metrics) {
  const started = performance.now();
  const response = await fetch('https://stac.overturemaps.org/' + encodeURIComponent(release) + '/collections.parquet');
  if (!response.ok || !response.body) throw new Error('Overture STAC index returned HTTP ' + response.status + '.');
  const reader = response.body.getReader();
  const chunks = [];
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    metrics.indexBytesReceived += value.byteLength;
    if (metrics.indexBytesReceived > stacMaxBytes) {
      await reader.cancel();
      throw new Error('Overture STAC index exceeded the 8 MiB test budget.');
    }
    chunks.push(value);
  }
  const file = await new Blob(chunks).arrayBuffer();
  const rows = await parquetReadObjects({ file, compressors, columns: ['type', 'collection', 'bbox', 'assets'] });
  const segments = rows.filter(row => row.type === 'Feature' && row.collection === 'segment');
  if (!segments.length) throw new Error('The Overture STAC index lists no segment files.');
  metrics.indexedSegmentFiles = segments.length;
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
  metrics.selectedFiles = files.size;
  metrics.indexMs = Math.round(performance.now() - started);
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

function rangeFile({ url, size }, metrics) {
  return {
    byteLength: size,
    async slice(start, end = size) {
      const length = end - start;
      if (length === 0) return new ArrayBuffer(0);
      if (metrics.parquetBytesRequested + length > maxBytes) {
        throw new Error('Parquet reads exceeded the 32 MiB test budget.');
      }
      metrics.parquetBytesRequested += length;
      metrics.rangeRequests++;
      const response = await fetch(url, { headers: { Range: 'bytes=' + start + '-' + (end - 1) } });
      if (response.status !== 206) {
        await response.body?.cancel();
        throw new Error('Expected a partial response from Overture (HTTP 206); received HTTP ' + response.status + '.');
      }
      const bytes = await response.arrayBuffer();
      metrics.parquetBytesReceived += bytes.byteLength;
      if (bytes.byteLength !== length) throw new Error('Overture returned an incomplete byte range.');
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

self.onmessage = async ({ data: { release, bbox } }) => {
  const metrics = { indexBytesReceived: 0, rangeRequests: 0, parquetBytesRequested: 0, parquetBytesReceived: 0, rowGroupsRead: 0, rowGroupsSkipped: 0, candidateRows: 0 };
  const roads = [];
  try {
    const files = await selectRoadFiles(release, bbox, metrics);
    self.postMessage({ phase: 'Reading selected road files…' });
    for (const url of files) {
      const file = rangeFile({ url, size: await roadFileSize(url) }, metrics);
      const metadata = await parquetMetadataAsync(file);
      let rowStart = 0;
      for (const group of metadata.row_groups) {
        const start = rowStart;
        rowStart += Number(group.num_rows);
        if (!mayOverlap(group, bbox)) { metrics.rowGroupsSkipped++; continue; }
        metrics.rowGroupsRead++;
        metrics.candidateRows += rowStart - start;
        if (metrics.candidateRows > maxDecodedRows) throw new Error('Too many candidate rows for the browser test.');
        const rows = await parquetReadObjects({
          file, metadata, compressors, rowStart: start, rowEnd: rowStart,
          columns: ['id', 'subtype', 'class', 'bbox', 'geometry'],
        });
        for (const row of rows) {
          if (row.subtype !== 'road' || !row.bbox || !overlaps(row.bbox, bbox)) continue;
          const geometry = row.geometry;
          const lines = geometry?.type === 'LineString' ? [geometry.coordinates]
            : geometry?.type === 'MultiLineString' ? geometry.coordinates : [];
          if (!lines.length) throw new Error('Unexpected geometry for an overlapping Overture road.');
          if (!lines.some(line => lineIntersects(line, bbox))) continue;
          roads.push({ id: row.id, class: row.class, geometry });
          if (roads.length > maxRoads) throw new Error('Too many matching roads for the browser test.');
        }
      }
    }
    self.postMessage({ roads, ...metrics });
  } catch (error) {
    self.postMessage({ error: error.message, metrics });
  }
};
