import { parquetMetadataAsync, parquetReadObjects } from 'https://cdn.jsdelivr.net/npm/hyparquet@1.33.2/+esm';
import { compressors } from 'https://cdn.jsdelivr.net/npm/hyparquet-compressors@1.1.3/+esm';

const maxBytes = 32 * 1024 * 1024;
const maxDecodedRows = 500_000;
const maxRoads = 12_000;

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

self.onmessage = async ({ data: { files, bbox } }) => {
  const metrics = { rangeRequests: 0, parquetBytesRequested: 0, parquetBytesReceived: 0, rowGroupsRead: 0, rowGroupsSkipped: 0, candidateRows: 0 };
  const roads = [];
  try {
    for (const source of files) {
      const file = rangeFile(source, metrics);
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
