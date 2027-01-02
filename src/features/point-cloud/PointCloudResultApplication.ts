import { pointCloudCorridorBasis, pointCloudLengthExtent, pointCloudWidthExtent, estimatePointCloudFloor, filterPointCloudCorridor } from './pointCloudGeometry';
import { pointCloudCorridorCount, summarizePointCloud } from '../../utils/pointCloudUtils';
import type { PointCloudPoint, PointCloudResult } from '../../utils/pointCloudUtils';
import type { PointCloudLoadSession } from './PointCloudAcquisition';

export interface PointCloudResultState {
  pointCloudFollowImages?: boolean;
  cloudDisplay?: {enhancedMode?:number};
  cloudArea?: import('./pointCloudGeometry').CloudArea;
  pointCloudLength: number;
  pointCloudWidth: number;
  pointCloudActualLength: number;
  isLassoMode: boolean;
}
export interface PointCloudResultPatch {
  pointCloudActualLength?: number; pointCloudActualWidth?: number; pointCloudMaxLength?: number;
  pointCloudLoading?: boolean; pointCloudVisible?: boolean; pointCloudAvailable?: boolean;
  pointCloudPrevious?: boolean; pointCloudAutoPaused?: boolean; pointCloudIncomplete?: boolean; pointCloudSummary?: string;
}
export interface PointCloudResultDependencies {
  readState(): PointCloudResultState;
  settledGpu?(): boolean;
  /** Full retained result stays acquisition-owned; no second full-cloud store is created. */
  readAcquisition(): { result: PointCloudResult | null; retain(result: PointCloudResult): void; resetFailures(): void };
  /** Shifted map camera position in WGS84 degrees. */
  readCamera(): { lon: number; lat: number };
  setCamera(lon: number, lat: number): void;
  readBearing(): number;
  clearLasso(): void;
  resetOffsets(): void;
  /** Source altitude meters; the original floor estimator supplies no datum conversion. */
  setBaseAltitude(altitude: number): void;
  setState(patch: PointCloudResultPatch): void;
  renderMap(silent: boolean): void;
  drawRings(radius: number): void;
  setFilteredPoints(points: PointCloudPoint[]): void;
  clearMapSelection?(): void;
  readViewerRenderer(): { readonly ready: boolean; setHighlight(index: number): void; setPinnedPoint?(point: PointCloudPoint | null): void; updatePoints(points: PointCloudPoint[]): void } | null;
  resizeViewer(): void;
  prepareReplacement?(): void;
  attachViewer(result: PointCloudResult, imageId: string): void;
  recordIssue(message: string, automatic: boolean, toast?: string): void;
  notifyLoaded(result: PointCloudResult, points: PointCloudPoint[]): void;
  config: { FETCH_LENGTH: number; FETCH_WIDTH: number; LENGTH_MAX: number };
}

// Auto may reuse a reconstruction at a new shot. A cloud-wide percentile can
// belong to another street or datum. Validate before changing any live owner.
function followFloor(result:PointCloudResult,lon:number,lat:number,prior?:number,source?:number):number|undefined {
  const scale=111320*Math.cos(lat*Math.PI/180);
  const near:number[]=[],middle:number[]=[],outer:number[]=[];
  for(const p of result.points){
    if(source!=null && p.sourceCluster!==source)continue;
    const r2=((p.lon-lon)*scale)**2+((p.lat-lat)*111320)**2;
    if(r2>900 || !Number.isFinite(r2) || !Number.isFinite(p.alt))continue;
    (r2<25?near:r2<225?middle:outer).push(p.alt);
  }
  const eye=result.captureCenter?.match==='id'?result.captureCenter.alt:undefined;
  const plausible=(z:number)=>(eye==null || (eye-z>=.5 && eye-z<=5)) &&
    (prior==null || Math.abs(z-prior)<=3);
  // Expand locally if the nearest samples belong to another elevation band.
  const sample:number[]=[];
  for(const ring of [near,middle,outer]){
    for(const z of ring)if(plausible(z))sample.push(z);
    if(sample.length>50)break;
  }
  if(sample.length<12)return;
  sample.sort((a,b)=>a-b);
  const floor=sample[Math.floor(sample.length*.05)];
  // Without an independent anchor, a detached lower tail is ambiguous.
  if(eye==null && prior==null && sample[Math.floor(sample.length*.25)]-floor>4)return;
  // Even a dense low pocket can be disconnected from most of the street.
  // Do not lift a whole neighborhood on the strength of that pocket.
  let above=0;
  for(const ring of [near,middle,outer])for(const z of ring)if(z>floor+8)above++;
  if(above>.8*(near.length+middle.length+outer.length))return;
  return floor;
}

/** Synchronously apply a result already validated by acquisition's current-request guard.
 * This feature owns no request, timer, cloud cache, SDK edit queue or GL renderer.
 * Preserve state/read order: extents, retention/calibration, floor, map/rings, viewer, status/feedback.
 */
export class PointCloudResultApplication {
  private readonly floors=new WeakMap<PointCloudResult,number>();
  constructor(private readonly dependencies: PointCloudResultDependencies) {}

  /** Apply borrowed full-cloud points; initial viewer subset keeps their original order/identity.
   * Automatic same-cluster loads preserve meter offsets, comparing URLs without query strings.
   * Auto uses the same normalized image ID for both preflight and floor sampling.
   */
  apply<V>(result: PointCloudResult | null, session: PointCloudLoadSession<V>): void {
    const d = this.dependencies;
    const { imageId, sequenceImages, automatic: isAutoLoading } = session;
    if (!result) { d.recordIssue('Cloud unavailable for this image. Try the next image or retry.', isAutoLoading); return; }
    const targetImage = sequenceImages.find(img => String(img.id) === String(imageId));
    const targetLocation = targetImage || result.mapImageLocation || result.computedImageLocation;
    // A stationary exact image can use the same GPU budget as opening it
    // directly. Retain the corridor guard during streaming and layer edits.
    const exactGpu=(result.scope==='capture' || result.scope==='area' || result.scope==='street') && result.sourceImageId===imageId && d.settledGpu?.();
    if (isAutoLoading && !exactGpu && d.readState().pointCloudFollowImages && pointCloudCorridorCount(result, targetLocation.lon, targetLocation.lat, d.readBearing(), d.readState().pointCloudLength, d.readState().pointCloudWidth, 100000, d.readState().cloudArea) > 100000) {
      d.recordIssue('This scene corridor exceeds 100,000 points. Reduce length/width or load manually. The next image can still be followed.', true);
      return;
    }
    const state=d.readState();
    const expanded=result.scope==='area' || result.scope==='street';
    const guard=!!state.cloudDisplay?.enhancedMode && (expanded || isAutoLoading || state.pointCloudFollowImages);
    const activeImage = guard ? targetImage : sequenceImages.find(img => img.id === imageId);
    let validated:number|undefined;
    if(guard){
      const last=d.readAcquisition().result;
      const origin=last?.mapImageLocation ?? last?.computedImageLocation;
      const same=last && origin && last.sfmClusterUrl.split('?')[0]===result.sfmClusterUrl.split('?')[0] &&
        Math.hypot((targetLocation.lon-origin.lon)*111320*Math.cos(origin.lat*Math.PI/180),
          (targetLocation.lat-origin.lat)*111320)<=30;
      const prior=same && last?this.floors.get(last):undefined;
      if(expanded){
        // A coverage change must not change the scene origin. Source indices
        // follow the catalog, including failed and deferred reconstructions.
        const capture=result.reconstructions?.findIndex(entry=>entry.relation==='capture') ?? -1;
        const pinned=last?.imageId===result.imageId && last.scope!=='nearby' ? prior : undefined;
        const eye=result.captureCenter?.match==='id'?result.captureCenter.alt:undefined;
        if(pinned!=null && (eye==null || (eye-pinned>=.5 && eye-pinned<=5))){
          validated=pinned;
        }else if(capture>=0){
          validated=followFloor(result,targetLocation.lon,targetLocation.lat,undefined,capture);
        }else{
          validated=followFloor(result,targetLocation.lon,targetLocation.lat,prior);
        }
        if(validated!=null){
          // Check the expanded footprint too, including sources outside the
          // local sampling rings. Never rewrite source Z or photo coordinates.
          let above=0,below=0;
          for(const point of result.points){
            const h=point.alt-validated;
            if(h>8)above++;
            if(h< -5)below++;
          }
          if(above>result.points.length*.8 || below>result.points.length*.8)validated=undefined;
        }
      }else{
        validated=followFloor(result,targetLocation.lon,targetLocation.lat,prior);
      }
      if(validated==null){
        d.recordIssue(expanded
          ? 'Coverage unchanged. Ground elevation does not agree across sources. Try Current photo.'
          : 'Cloud skipped because ground elevation could not be verified. Try the next image.',isAutoLoading);
        return;
      }
    }
    d.setCamera(activeImage ? activeImage.lon : (result.mapImageLocation || result.computedImageLocation).lon,
      activeImage ? activeImage.lat : (result.mapImageLocation || result.computedImageLocation).lat);
    let camera = d.readCamera();
    const actualLength = pointCloudLengthExtent(result.points, camera.lon, camera.lat, d.config.FETCH_LENGTH);
    const basis = pointCloudCorridorBasis(d.readBearing());
    camera = d.readCamera();
    const actualWidth = pointCloudWidthExtent(result.points, camera.lon, camera.lat, basis, d.config.FETCH_WIDTH);
    d.setState({ pointCloudActualLength: actualLength, pointCloudActualWidth: actualWidth });
    const previous = d.readAcquisition().result;
    const preserveCalibration = (isAutoLoading || ((result.scope === 'street' || result.scope === 'area') && previous?.imageId === result.imageId)) &&
      previous?.sfmClusterUrl.split('?')[0] === result.sfmClusterUrl.split('?')[0];
    if (d.readAcquisition().result && d.readState().isLassoMode) d.clearLasso();
    if (previous?.imageId !== result.imageId || previous?.scope !== result.scope || previous?.sourceImageId !== result.sourceImageId) {
      d.readViewerRenderer()?.setPinnedPoint?.(null);
      d.clearMapSelection?.();
    }
    d.readAcquisition().retain(result);
    if (!preserveCalibration) d.resetOffsets();
    d.setState({ pointCloudMaxLength: d.config.LENGTH_MAX });
    camera = d.readCamera();
    const floor=validated ?? estimatePointCloudFloor(result.points, camera.lon, camera.lat);
    if(Number.isFinite(floor))this.floors.set(result,floor);
    d.setBaseAltitude(floor);
    d.renderMap(true);
    d.drawRings(d.readState().pointCloudLength <= 0 ? d.readState().pointCloudActualLength : d.readState().pointCloudLength);
    const currentLength = d.readState().pointCloudLength;
    const halfWidth = d.readState().pointCloudWidth;
    camera = d.readCamera();
    const initialPoints = filterPointCloudCorridor(result.points, camera.lon, camera.lat, basis, currentLength, halfWidth, d.readState().cloudArea);
    d.setFilteredPoints(initialPoints);
    if (d.readViewerRenderer()?.ready) {
      d.prepareReplacement?.();
      d.readViewerRenderer()!.setHighlight(-1);
      d.readViewerRenderer()!.updatePoints(initialPoints);
      d.resizeViewer();
    } else d.attachViewer({ ...result, points: initialPoints }, imageId);
    d.setState({ pointCloudLoading: false, pointCloudVisible: true, pointCloudAvailable: true,
      pointCloudPrevious: false, pointCloudAutoPaused: false, pointCloudIncomplete: !!result.diagnostics?.partial,
      pointCloudSummary: summarizePointCloud(result, initialPoints.length) });
    session.finishProgress();
    d.notifyLoaded(result, initialPoints);
    if (result.diagnostics?.partial) d.recordIssue('Some cloud data could not be loaded for this image. ' + summarizePointCloud(result, initialPoints.length), isAutoLoading, 'Cloud partly loaded. Check the cloud status card for details and recovery.');
    else { d.readAcquisition().resetFailures(); d.setState({ pointCloudAutoPaused: false }); }
  }
}
