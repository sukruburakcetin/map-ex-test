/** Retained point-cloud CSV encoding; UI feedback and downloads belong to the export coordinator. */
import type { PointCloudPoint } from '../../utils/pointCloudUtils';

/**
 * Encode every retained point with existing geographic/nudge math and RGB handling.
 * Preserve column order, precision and default colors. Yield every 4096 points
 * so CSV preparation does not monopolize the browser's event loop.
 * @param points Retained cloud points; never the sampled display subset.
 * @param nudgeX East offset in metres.
 * @param nudgeY North offset in metres.
 * @param nudgeZ Elevation offset in metres; source vertical datum is unchanged.
 * @param cameraLat Camera latitude in degrees, used for longitude conversion.
 */
export async function buildPointCloudCsv(points: readonly PointCloudPoint[], nudgeX: number, nudgeY: number, nudgeZ: number, cameraLat: number): Promise<string> {
    // 1. Calculate the user's active Nudge calibration
    const nudgeLat = nudgeY / 111320;
    const nudgeLon = nudgeX / (111320 * Math.cos((cameraLat * Math.PI) / 180));

    // 2. Build the standard CSV Headers
    let csvContent = "Longitude,Latitude,Elevation,R,G,B\n";

    // 3. Loop through all points and format them
    let exportIndex = 0;
    for (const p of points) {
      if (++exportIndex % 4096 === 0) await new Promise(resolve => setTimeout(resolve, 0));
      // Apply calibration offsets
      const finalLon = (p.lon + nudgeLon).toFixed(7);
      const finalLat = (p.lat + nudgeLat).toFixed(7);
      const finalZ = (p.alt + nudgeZ).toFixed(3);

      // Format colors safely (Mapillary sometimes uses 0-1 floats or 0-255 ints)
      let pr = p.r ?? 160,
        pg = p.g ?? 160,
        pb = p.b ?? 160;
      if (pr <= 1 && pg <= 1 && pb <= 1 && (pr > 0 || pg > 0 || pb > 0)) {
        pr = Math.round(pr * 255);
        pg = Math.round(pg * 255);
        pb = Math.round(pb * 255);
      }

      csvContent += `${finalLon},${finalLat},${finalZ},${pr},${pg},${pb}\n`;
    }

    return csvContent;
}

/** Export the exact combined photo selection, including samples without scene IDs.
 * GeoJSON stays 2D because reconstructed altitudes have no guaranteed ellipsoid datum.
 */
export async function buildLassoFile(format:'csv'|'geojson', points:readonly PointCloudPoint[],
    indices:readonly number[], calibration:{east:number;north:number;up:number;latitude:number;base:number},
    sources:readonly {relation:string}[], current:()=>boolean):Promise<Blob | undefined> {
  if (!indices.length || !current()) return;
  const csv=format==='csv';
  const dx=calibration.east/(111320*Math.cos(calibration.latitude*Math.PI/180));
  const dy=calibration.north/111320;
  const chunks:string[]=[csv
    ? 'longitude,latitude,altitude_m,estimated_height_m,r,g,b,source_number,source_relation\r\n'
    : '{"type":"FeatureCollection","features":['];
  const byte=(n:number)=>Math.max(0,Math.min(255,Math.round(n)));
  let chunk='';
  for (let i=0;i<indices.length;i++) {
    if (i && i%4096===0) {
      chunks.push(chunk);
      chunk='';
      await new Promise<void>(resolve=>setTimeout(resolve,0));
      if (!current()) return;
    }
    const p=points[indices[i]];
    const x=p.lon+dx, y=p.lat+dy;
    const altitude=p.alt+calibration.up, height=p.alt-calibration.base+calibration.up;
    if (![x,y,altitude,height].every(Number.isFinite) || Math.abs(y)>90)
      throw Error('Invalid lasso coordinates');
    const lon=Math.abs(x)<=180 ? x : ((x+180)%360+360)%360-180;
    const source=p.sourceCluster ?? -1;
    const number=Number.isSafeInteger(source) && source>=0 ? source+1 : null;
    const role=number===null ? undefined : sources[source]?.relation;
    const relation=role && ['capture','component','sequence','nearby'].includes(role) ? role : null;
    const r0=p.r??160,g0=p.g??160,b0=p.b??160;
    const scale=Math.max(r0,g0,b0)<=1 ? 255 : 1;
    const r=byte(r0*scale),g=byte(g0*scale),b=byte(b0*scale);
    if (csv) {
      chunk+=[lon,y,altitude,height,r,g,b,number,relation].join(',')+'\r\n';
    } else {
      chunk+=(i?',':'')+JSON.stringify({type:'Feature',geometry:{type:'Point',coordinates:[lon,y]},
        properties:{altitude_m:altitude,estimated_height_m:height,r,g,b,source_number:number,source_relation:relation}});
    }
  }
  chunks.push(chunk);
  if (!csv) chunks.push(']}');
  return new Blob(chunks,{type:csv?'text/csv;charset=utf-8':'application/geo+json'});
}
