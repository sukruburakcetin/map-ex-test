import type { PointCloudPoint } from '../../utils/pointCloudUtils';

type PointCloudGL = WebGLRenderingContext | WebGL2RenderingContext;

/** Mapillary reference origin: longitude/latitude in degrees, altitude in metres. */
export interface PointCloudReference { lng: number; lat: number; alt: number; }
export interface PointCloudAppearance {
  colorFor?: (point: PointCloudPoint) => readonly number[];
  colorMode: string;
  baseAltitude: number;
  nudgeZ: number;
  groundMode: boolean;
}
/** Live inputs are read when colors change; no Widget or React state is retained. */
export interface PointCloudRendererDependencies {
  makePass?():import('./edlPostProcess').EnhancedPass | undefined;
  redraw?():void;
  readAppearance(): PointCloudAppearance;
  readResident?(): {points: readonly PointCloudPoint[]; originalIndex(index:number):number} | undefined;
  readDisplay?(): import('./pointCloudMapPolicy').CloudDisplay;
  projectionChanged?():void;
  sectorFrame?(v:number[]|Float32Array,p:number[]|Float32Array,ref:PointCloudReference):void;
  syncFrame?(v:number[]|Float32Array,p:number[]|Float32Array,ref:PointCloudReference):Float32Array|null|undefined;
  cameraHeightChanged?(eye:number,east:number,north:number,reference:PointCloudReference):void;
  readPixelRatio(): number;
  readOpaquePass(): number;
  groundHeightMeters: number;
  toEnu(lon: number, lat: number, altitude: number, referenceLon: number, referenceLat: number, referenceAltitude: number): number[];
  warn(...args: unknown[]): void;
}
/** Minimal SDK registration boundary. The SDK invokes onRemove to release GL state. */
export interface PointCloudRendererViewer {
  addCustomRenderer(renderer: PointCloudRendererCallbacks): unknown;
  removeCustomRenderer(id: string): unknown;
}
interface PointCloudRendererCallbacks {
  id: string;
  renderPass: number;
  onAdd(viewer: unknown, reference: PointCloudReference, context: PointCloudGL): void;
  onReference(viewer: unknown, reference: PointCloudReference): void;
  onRemove(viewer: unknown, context: PointCloudGL): void;
  render(context: PointCloudGL, viewMatrix: number[] | Float32Array, projectionMatrix: number[] | Float32Array): void;
}
interface PointCloudRendererState extends PointCloudRendererCallbacks {
  retire(): void;
  _gl: PointCloudGL | null;
  _program: WebGLProgram | null;
  _hoverPositions?: Float32Array;
  _photoIndices?: Uint16Array | Uint32Array;
  _positionBuffer: WebGLBuffer | null;
  _highlightBuffer: WebGLBuffer | null;
  _pinnedBuffer: WebGLBuffer | null;
  _pinnedPoint: PointCloudPoint | null;
  _colorBuffer: WebGLBuffer | null;
  _lassoBuffer: WebGLBuffer | null;
  _vertexCount: number;
  _nearMask?:(index:number)=>boolean;
  _heightMask?: (alt: number) => boolean;
  _previewHidden?:boolean;
  _focus?: Pick<ReadonlySet<PointCloudPoint>,'has'>;
  _excluded?: ReadonlySet<number>;
  _photoSource?: number;
  _offset?: PhotoOffset;
  _firstFrame?: () => void;
  _modelMatrix: Float32Array;
  _points: PointCloudPoint[];
  _selectedIndex: number;
  _currentReference: PointCloudReference | null;
  _uViewMatrixLoc: WebGLUniformLocation | null;
  _uProjectionMatrixLoc: WebGLUniformLocation | null;
  _uModelMatrixLoc: WebGLUniformLocation | null;
  _uIsHighlightDrawLoc: WebGLUniformLocation | null;
  _uPixelRatioLoc: WebGLUniformLocation | null;
  _pixelRatio: number;
  _aPositionLoc: number;
  _aColorLoc: number;
  _aLassoLoc: number;
  _lastViewMatrix: Float32Array | null;
  _lastProjMatrix: Float32Array | null;
  previewGroup(group:ReadonlySet<number>):void | (()=>void);
  updateLasso(indices: number[]): void;
  updateColors(modeOnly?: boolean): void;
  updatePoints(points: PointCloudPoint[]): void;
  setHighlight(index: number): void;
  updateHighlightBuffer(): void;
  updatePinnedBuffer(): void;
}
type PhotoOffset = { readonly source: number; readonly shift: number; readonly east?: number; readonly north?: number; readonly matchedPose?: boolean };
export interface PointCloudProjection {
  readonly nearMask?:(index:number)=>boolean;
  readonly offset?: PhotoOffset;
  readonly heightMask?: (alt: number) => boolean;
  readonly focus?: Pick<ReadonlySet<PointCloudPoint>,'has'>;
  readonly excluded?: ReadonlySet<number>;
  readonly photoSource?: number;
  readonly viewMatrix: Float32Array;
  readonly projectionMatrix: Float32Array;
  readonly reference: PointCloudReference;
}

/** Owns one point-cloud renderer registration and its SDK callback state.
 * Map/crop geometry, acquisition, point order and lasso hit testing stay with their
 * existing callers. Reuse this owner for replacement clouds; it adds no requests,
 * animation loops, resize calls, or scheduling to the playback/render path.
 */
export class PointCloudViewerRenderer {
  private viewer: PointCloudRendererViewer | null = null;
  private renderer: PointCloudRendererState | null = null;
  private active = false;
  /** Bind SDK conversion and live appearance readers once for this widget instance. */
  constructor(private readonly dependencies: PointCloudRendererDependencies) {}

  /** True only after registration and the SDK's first reference/context callback.
   * This preserves the previous gate used before replacing an existing point set.
   */
  get ready(): boolean { return !!(this.active && this.renderer?._gl && this.renderer._currentReference); }

  /** Current index in the filtered viewer point array; -1 clears the highlight. */
  private memberCache?:{ids:Uint16Array;id:number;indices:number[]};
  objectSamples(forms:import('./objectForms').ObjectForms){
    const r=this.renderer,xyz=r?._hoverPositions,v=r?._lastViewMatrix,p=r?._lastProjMatrix;
    if(!r || !xyz || !v || !p || !forms.selected || !this.ready)return [];
    const ids=forms.idsFor(r._points);
    if(!ids)return [];
    if(this.memberCache?.ids!==ids || this.memberCache.id!==forms.selected){
      const indices:number[]=[];
      for(let i=0;i<ids.length;i++)if(ids[i]===forms.selected)indices.push(i);
      this.memberCache={ids,id:forms.selected,indices};
    }
    // Same crop indices and aligned positions as photoHover. Only transform
    // selected rows when the camera moves.
    const m=new Float64Array(16),samples:Float64Array[]=[];
    for(let col=0;col<16;col+=4)for(let row=0;row<4;row++){
      for(let k=0;k<4;k++)m[col+row]+=p[k*4+row]*v[col+k];
    }
    for(const index of this.memberCache.indices){
      const point=r._points[index];
      if(r._nearMask?.(index) || r._heightMask?.(point.alt) || r._excluded?.has(point.sourceCluster??-1) ||
        (r._focus && !r._focus.has(point)) || (r._photoSource!=null && point.sourceCluster!==r._photoSource))continue;
      const i=(r._photoIndices?.[index]??index)*3;
      const a=xyz[i]+r._modelMatrix[12],b=xyz[i+1]+r._modelMatrix[13],c=xyz[i+2]+r._modelMatrix[14];
      const clip=new Float64Array(4);
      for(let j=0;j<4;j++)clip[j]=m[j]*a+m[4+j]*b+m[8+j]*c+m[12+j];
      samples.push(clip);
    }
    return samples;
  }
  /** Pick in the same aligned ENU buffer used for the photo draw. */
  photoHover(x:number,y:number,width:number,height:number,radius=6, eligible?:(point:PointCloudPoint,index:number)=>boolean,
      assist?:{smart:boolean; outcome?:(value:'moved'|'confirmed'|'fallback')=>void; preview?:(dx:number,dy:number,selected:boolean)=>void}):number {
    const r=this.renderer, xyz=r?._hoverPositions, v=r?._lastViewMatrix, p=r?._lastProjMatrix;
    if (!r || !xyz || !v || !p || !width || !height || !this.ready) return -1;
    const m=new Float64Array(16);
    for (let col=0;col<16;col+=4) for (let row=0;row<4;row++) {
      for (let k=0;k<4;k++) m[col+row]+=p[k*4+row]*v[col+k];
    }
    let best=-1, limit=radius*radius, depth=Infinity;
    const candidates=assist ? [] as {index:number;dx:number;dy:number;distance:number;z:number}[] : undefined;
    const window2=assist?.preview ? Math.max(limit,18*18) : limit;
    for (let index=0;index<r._points.length;index++) {
      const i=(r._photoIndices?.[index] ?? index)*3;
      const a=xyz[i]+r._modelMatrix[12], b=xyz[i+1]+r._modelMatrix[13], c=xyz[i+2]+r._modelMatrix[14];
      const w=m[3]*a+m[7]*b+m[11]*c+m[15];
      if (w<=0) continue;
      const dx=((m[0]*a+m[4]*b+m[8]*c+m[12])/w+1)*width/2-x;
      if (dx*dx>(assist ? window2 : limit)) continue;
      const dy=(1-(m[1]*a+m[5]*b+m[9]*c+m[13])/w)*height/2-y;
      const distance=dx*dx+dy*dy;
      const z=(m[2]*a+m[6]*b+m[10]*c+m[14])/w;
      if (distance>(assist ? window2 : limit) || !(z>=-1 && z<=1)) continue;
      const point=r._points[index];
      if (!point || r._nearMask?.(index) || r._heightMask?.(point.alt) || r._excluded?.has(point.sourceCluster ?? -1) ||
          (r._focus && !r._focus.has(point)) || (r._photoSource!==undefined && r._photoSource!==point.sourceCluster)) continue;
      if (eligible && (!eligible(point,index) || Math.abs(dx+x-width/2)>width/2 || Math.abs(dy+y-height/2)>height/2)) continue;
      if (distance<=radius*radius) candidates?.push({index,dx,dy,distance,z});
      assist?.preview?.(dx,dy,false);
      if (distance>limit || (distance===limit && z>=depth)) continue;
      best=index; limit=distance; depth=z;
    }
    if (best>=0 && candidates) {
      if (assist?.smart) {
        // Only consider visible samples very close to the exact pick. Bound pairwise work.
        const anchor=r._points[best], east=111320*Math.cos(anchor.lat*Math.PI/180);
        const separation=(a:PointCloudPoint,b:PointCloudPoint)=>
          ((a.lon-b.lon)*east)**2+((a.lat-b.lat)*111320)**2+(a.alt-b.alt)**2;
        const local=candidates.filter(c=>c.distance<=(Math.sqrt(limit)+3)**2 &&
          r._points[c.index].sourceCluster===anchor.sourceCluster &&
          separation(anchor,r._points[c.index])<=0.25)
          .sort((a,b)=>a.distance-b.distance || a.z-b.z).slice(0,32);
        let outcome:'moved'|'confirmed'|'fallback'='fallback';
        for (const c of local) {
          let support=0;
          for (const other of local) {
            if (other!==c && separation(r._points[c.index],r._points[other.index])<=0.04) support++;
          }
          if (support>=2) { outcome=c.index===best?'confirmed':'moved'; best=c.index; break; }
        }
        assist.outcome?.(outcome);
      }
      const chosen=candidates.find(c=>c.index===best);
      if (chosen) assist?.preview?.(chosen.dx,chosen.dy,true);
    }
    return best;
  }

  get selectedIndex(): number { return this.renderer?._selectedIndex ?? -1; }

  /** Last rendered projection for synchronous lasso hit testing.
   * Matrices/reference are borrowed read-only views, not new copies. SDK render
   * callbacks retain the existing matrix snapshots. Detach retains those snapshots
   * until replacement, matching the old runtime's cached-renderer lifetime.
   */
  getProjection(includePreview = true): PointCloudProjection | null {
    const renderer = this.renderer;
    if (!renderer?._lastViewMatrix || !renderer._lastProjMatrix || !renderer._currentReference) return null;
    if (includePreview && renderer._photoSource !== undefined) {
      // Lasso needs the same V * translate(0,0,dz) used by the GPU.
      const viewMatrix = renderer._lastViewMatrix.slice();
      for (let i=0;i<4;i++) viewMatrix[12+i] += viewMatrix[8+i]*renderer._modelMatrix[14];
      return {viewMatrix, nearMask:renderer._nearMask,heightMask:renderer._heightMask, photoSource:renderer._photoSource, projectionMatrix:renderer._lastProjMatrix, reference:renderer._currentReference};
    }
    return { ...(renderer._nearMask ? {nearMask:renderer._nearMask} : {}), ...(includePreview && renderer._heightMask ? {heightMask:renderer._heightMask} : {}), ...(includePreview && renderer._excluded ? {excluded:renderer._excluded} : {}), ...(includePreview && renderer._focus ? {focus: renderer._focus} : {}), ...(includePreview && renderer._offset ? {offset: renderer._offset} : {}), viewMatrix: renderer._lastViewMatrix, projectionMatrix: renderer._lastProjMatrix, reference: renderer._currentReference };
  }

  prepareReplacementAlignment(callback:()=>void){
    const r=this.renderer;
    if(r)r._firstFrame=()=>queueMicrotask(()=>{if(this.active && this.renderer===r && this.ready)callback();});
  }

  prepareReplacement(firstFrame: () => void) {
    const r = this.renderer;
    if (!r) return;
    r._previewHidden=false;
    r._focus = undefined;
    r._excluded = undefined;
    r._offset = undefined;
    r._modelMatrix[12]=r._modelMatrix[13]=0;
    r._firstFrame = () => queueMicrotask(() => {
      if (this.active && this.renderer === r && this.ready) firstFrame();
    });
  }

  setPhotoFocus(points?: Pick<ReadonlySet<PointCloudPoint>,'has'>): boolean {
    const r = this.renderer;
    if (!this.active || !r || r._focus === points) return false;
    r._previewHidden=false;
    r._focus = points;
    r.updateColors();
    return true;
  }

  previewHidden(enabled:boolean) {
    const r=this.renderer;
    if (!this.active || !r || !r._focus) return false;
    if (!!r._previewHidden!==enabled) {
      r._previewHidden=enabled;
      r.updateColors();
    }
    return true;
  }

  photoExcluded(source: number) { return !!this.renderer?._excluded?.has(source); }

  togglePhotoSource(source: number) {
    const r = this.renderer;
    if (!this.active || !r || r._photoSource !== undefined || !Number.isInteger(source) || source < 0) return;
    const next = new Set(r._excluded);
    if (!next.delete(source)) next.add(source);
    r._excluded = next.size ? next : undefined;
    r.updateColors();
    return next.has(source);
  }

  /** Total photo-only ENU translation for overlays that keep raw sample heights.
   * Auto shifts the cloud vertices. Temporary source preview shifts the model. */
  get photoVerticalShift(): number {
    const r=this.active ? this.renderer : null;
    return r ? (r._offset?.shift ?? 0) + r._modelMatrix[14] : 0;
  }

  get photoOffset() { return this.active ? this.renderer?._offset : undefined; }

  // Rebuild only the photo positions and markers. Preserve lasso flags and point IDs.
  setPhotoOffset(offset?: PhotoOffset): boolean {
    const r = this.renderer;
    if (!this.ready || !r?._currentReference || r._photoSource !== undefined) return false;
    if (offset && (!Number.isInteger(offset.source) || offset.source < 0 ||
        !Number.isFinite(offset.shift) || Math.abs(offset.shift) > (offset.matchedPose ? 9010 : 30))) return false;
    const east=offset?.east ?? 0, north=offset?.north ?? 0;
    if (!Number.isFinite(east) || !Number.isFinite(north) || Math.hypot(east,north)>10) return false;
    const previous=r._offset;
    if (previous?.source === offset?.source && previous?.shift === offset?.shift &&
        previous?.east === offset?.east && previous?.north === offset?.north) return true;
    r._offset = offset;
    r._modelMatrix[12]=east;
    r._modelMatrix[13]=north;
    if ((previous?.shift ?? 0)!==(offset?.shift ?? 0)) r.onReference(this.viewer, r._currentReference);
    else this.dependencies.projectionChanged?.();
    return true;
  }

  /** Restrict the photo to one capture without changing point order or source data. */
  previewPhoto(source: number, shift: number): (() => void) | undefined {
    const renderer = this.renderer;
    if (!renderer || !this.ready || renderer._offset || renderer._excluded?.has(source) || renderer._photoSource !== undefined ||
        !Number.isInteger(source) || source < 0 || !Number.isFinite(shift) ||
        !renderer._points.some(p => p.sourceCluster === source)) return;
    renderer._photoSource = source;
    renderer._modelMatrix[14] = shift;
    renderer.updateColors();
    let restored = false;
    return () => {
      if (restored) return;
      restored = true;
      renderer._photoSource = undefined;
      renderer._modelMatrix[14] = 0;
      if (this.active && this.renderer === renderer) renderer.updateColors();
    };
  }

  /** Sample raw geometry independently of any display correction. The SDK reference is the ENU origin, not the eye.
   * The renderer uses an identity model matrix and column-major WebGL matrices.
   * Report projected centers, not pixel visibility or semantic sky detection. */
  inspectProjection(selected: number, entries: readonly {relation: string}[] = [], photoShift?: number, evidence?: readonly PointCloudPoint[]) {
    const projection = this.getProjection(false), renderer = this.renderer;
    if (!this.ready || !renderer || !projection) return {status:'viewerNotReady'};
    const {reference:r,viewMatrix:v,projectionMatrix:p} = projection;
    if (v.length !== 16 || p.length !== 16 || ![...v,...p,r.alt,r.lat,r.lng].every(Number.isFinite))
      return {status:'invalidProjection'};
    const dot = (i:number,j:number) => v[i]*v[j]+v[i+1]*v[j+1]+v[i+2]*v[j+2];
    const rigid = [0,4,8].every(i=>Math.abs(dot(i,i)-1)<.001) &&
      [dot(0,4),dot(0,8),dot(4,8),v[3],v[7],v[11],v[15]-1].every(x=>Math.abs(x)<.001);
    if (!rigid) return {status:'nonRigidView'};
    const eye = [0,4,8].map(i=>-(v[i]*v[12]+v[i+1]*v[13]+v[i+2]*v[14]));
    const appearance = this.dependencies.readAppearance();
    const points = evidence ?? renderer._points;
    const buckets = new Map<number,{alts:number[]; up:number[]; inFrame:number; upperHalf:number; masked:number}>();
    const count = Math.min(points.length,2048);
    // One activation snapshot. Use the same selected points, mask and matrices
    // for both projections, including points that enter or leave the frame.
    const dz = photoShift != null && Number.isFinite(photoShift) ? Math.fround(photoShift) : undefined;
    const paired = {tested:0, both:0, entered:0, exited:0, after:0, upper:0};
    let invalid = 0;
    for (let i=0;i<count;i++) {
      const a = points[Math.floor((i+.5)*points.length/count)];
      if (![a.rawLon,a.rawLat,a.alt].every(Number.isFinite)) { invalid++; continue; }
      let enu: number[];
      try { enu = this.dependencies.toEnu(a.rawLon,a.rawLat,a.alt,r.lng,r.lat,r.alt); }
      catch { invalid++; continue; }
      if (!enu || ![enu[0],enu[1],enu[2]].every(Number.isFinite)) { invalid++; continue; }
      const index = a.sourceCluster ?? -1;
      let b = buckets.get(index);
      if (!b) { b={alts:[],up:[],inFrame:0,upperHalf:0,masked:0}; buckets.set(index,b); }
      b.alts.push(a.alt);
      b.up.push(enu[2]-eye[2]);
      if (appearance.groundMode && a.alt-appearance.baseAltitude+appearance.nudgeZ >= (this.dependencies.groundHeightMeters||1.5)) {
        b.masked++; continue;
      }
      const row = (j:number) => v[j]*enu[0]+v[j+4]*enu[1]+v[j+8]*enu[2]+v[j+12];
      const x=row(0),y=row(1),z=row(2);
      const clip = (j:number) => p[j]*x+p[j+4]*y+p[j+8]*z+p[j+12];
      const cx=clip(0), cy=clip(1), cz=clip(2), w=clip(3);
      const inside = (x:number,y:number,z:number,w:number) =>
        w>0 && Math.abs(x)<=w && Math.abs(y)<=w && Math.abs(z)<=w;
      const original = inside(cx,cy,cz,w);
      if (original) {
        b.inFrame++;
        if (cy>0) b.upperHalf++;
      }
      if (dz !== undefined && index === selected) {
        paired.tested++;
        const delta = (j:number) => dz*(p[j]*v[8]+p[j+4]*v[9]+p[j+8]*v[10]);
        const py = cy+delta(1);
        const preview = inside(cx+delta(0),py,cz+delta(2),w+delta(3));
        if (preview) {
          paired.after++;
          if (py>0) paired.upper++;
          if (original) paired.both++; else paired.entered++;
        } else if (original) paired.exited++;
      }
    }
    const round=(n:number)=>Math.round(n*100)/100;
    const sources = Array.from(buckets,([index,b])=>{
      b.alts.sort((a,b)=>a-b); b.up.sort((a,b)=>a-b);
      const k=Math.floor(.05*b.up.length);
      return {source:index<0?null:index+1,relation:entries[index]?.relation ?? 'unknown',inspected:index===selected,
        sampled:b.up.length,masked:b.masked,inFrame:b.inFrame,upperHalf:b.upperHalf,
        altitude05:round(b.alts[k]),aboveEye05:round(b.up[k]),aboveEye50:round(b.up[Math.floor(.5*b.up.length)])};
    }).sort((a,b)=>(a.source??0)-(b.source??0));
    const eyeAltitude = r.alt+eye[2];
    const source = sources.find(s=>s.inspected);
    const summarize = (inFrame:number,upperHalf:number,offset:number) => ({
      inFrame,upperHalf,lowerHalf:inFrame-upperHalf,
      upperPct:inFrame ? round(100*upperHalf/inFrame) : null,
      lowerPct:inFrame ? round(100*(inFrame-upperHalf)/inFrame) : null,
      offsetM:round(offset),eyeAboveFloorM:round(eyeAltitude-appearance.baseAltitude-offset)
    });
    const comparison = dz !== undefined && source ? {
      source:source.source, tested:paired.tested, masked:source.masked,
      both:paired.both,entered:paired.entered,exited:paired.exited,
      original:summarize(source.inFrame,source.upperHalf,0),
      preview:summarize(paired.after,paired.upper,dz)
    } : undefined;
    return {status:'sampled',comparison,referenceAltitude:round(r.alt),eyeAltitudeApprox:round(eyeAltitude),
      estimatedFloor:round(appearance.baseAltitude),eyeAboveFloorApprox:round(eyeAltitude-appearance.baseAltitude),
      points:points.length,sampled:count,invalid,sources};
  }

  /** Upload the supplied ordered subset using unshifted WGS84 positions.
   * Raw lon/lat are degrees; altitude and the SDK reference are metres. The
   * existing buffer update also clears lasso flags for the replaced index space.
   */
  updatePoints(points: PointCloudPoint[]): void { this.renderer?.updatePoints(points); }

  /** Re-read current color/ground/calibration inputs and upload the same RGBA policy. */
  updateColors(modeOnly = false): void { this.renderer?.updateColors(modeOnly); }

  previewGroup(group:ReadonlySet<number>) { return this.renderer?.previewGroup(group); }

  /** Upload lasso flags indexed into the filtered viewer point array, not ObjectIDs. */
  updateLasso(indices: number[]): void { this.renderer?.updateLasso(indices); }

  /** Update one viewer highlight; callers retain their existing resize policy. */
  setHighlight(index: number): void { this.renderer?.setHighlight(index); }

  /** Keep click selection independent of the transient filtered-array hover index. */
  setPinnedPoint(point: PointCloudPoint | null): void {
    if (!this.renderer || this.renderer._pinnedPoint === point) return;
    this.renderer._pinnedPoint = point;
    this.renderer.updatePinnedBuffer();
  }

  /** Replace the previous registration before constructing the next callback object.
   * Point arrays retain identity/order. A failed registration keeps the prior
   * cached callback state and warning behavior, without claiming an active owner.
   */
  attach(viewer: PointCloudRendererViewer | null, points: PointCloudPoint[], firstFrame?: () => void): boolean {
    if (!viewer) return false;
    this.detach();
    const renderer = this.createRenderer(points);
    if (firstFrame) renderer._firstFrame = () => queueMicrotask(() => {
      if (this.active && this.renderer === renderer && this.ready) firstFrame();
    });
    try {
      viewer.addCustomRenderer(renderer);
      this.viewer = viewer; this.renderer = renderer; this.active = true;
      return true;
    } catch (error) {
      renderer.retire();
      this.dependencies.warn('Could not attach point cloud viewer renderer:', error);
      return false;
    }
  }

  /** Unregister from the viewer that accepted the renderer, including replacement.
   * Mapillary owns invoking onRemove. Repeated detach is inert; a throwing SDK
   * removal still releases registration intent and preserves the existing warning.
   */
  detach(): void {
    if (!this.viewer || !this.active) return;
    const renderer=this.renderer;
    this.active=false;
    this.renderer=null;
    const viewer=this.viewer;
    this.viewer=null;
    try { viewer.removeCustomRenderer('point-cloud-renderer'); }
    catch (error) { this.dependencies.warn('Could not remove point cloud viewer renderer:', error); }
    finally { renderer?.retire(); }
  }

  /** Build the original shaders and SDK callbacks without changing GL math/order.
   * Geometry conversion is injected so the same Mapillary SDK function is used.
   */
  private createRenderer(points: PointCloudPoint[]): PointCloudRendererState {
    let enhanced:import('./edlPostProcess').EnhancedPass|undefined;
    const vsSource = `
            attribute vec3 aPosition;
            attribute vec4 aColor;
            uniform mat4 uViewMatrix;
            uniform mat4 uProjectionMatrix;
            uniform mat4 uModelMatrix;
            uniform float uIsHighlightDraw;
            uniform float uPixelRatio;
            varying float vIsHighlight;
            varying vec3 vColor;
            varying float vAlpha;

            void main(void) {
                vec4 cameraPosition = uViewMatrix * uModelMatrix * vec4(aPosition, 1.0);
                gl_Position = uProjectionMatrix * cameraPosition;
                if (uIsHighlightDraw > 2.5) {
                    gl_PointSize = uIsHighlightDraw - 3.0;
                    vIsHighlight = -2.0;
                } else if (uIsHighlightDraw < 0.0) {
                    gl_PointSize = -uIsHighlightDraw;
                    vIsHighlight = -1.0;
                } else if (uIsHighlightDraw > 0.5) {
                    gl_PointSize = 16.0 * uPixelRatio;
                    if (uIsHighlightDraw > 1.5) gl_PointSize = 20.0 * uPixelRatio;
                    vIsHighlight = uIsHighlightDraw;
                } else {
                    gl_PointSize = mix(1.65, 1.0, smoothstep(3.0, 32.0, length(cameraPosition.xyz))) * uPixelRatio;
                    vIsHighlight = 0.0;
                }
                vColor = aColor.rgb / 255.0;
                vAlpha = aColor.a / 255.0; // Pass the Alpha channel to the fragment shader
            }
        `;

    const fsSource = `
            precision mediump float;
            varying float vIsHighlight;
            varying vec3 vColor;
            varying float vAlpha;

            void main(void) {
                // If Ground Mode sets Alpha to 0, kill the pixel instantly!
                if (vAlpha < 0.5) {
                    discard;
                }

                vec2 coord = gl_PointCoord - vec2(0.5);
                float dist = length(coord);

                if (dist > 0.5) discard;

                if (vIsHighlight < 0.0) {
                    gl_FragColor = vec4(dist > 0.36 ? vec3(0.07,0.09,0.10) : vIsHighlight < -1.5 ? vec3(0.0,1.0,1.0) : vec3(1.0,0.902,0.0),1.0);
                } else if (vIsHighlight > 0.5) {
                    // Open space around the center dot keeps the hovered detail visible.
                    if (dist > 0.48 || (dist > 0.16 && dist < 0.31)) discard;

                    vec3 markerColor = vIsHighlight > 1.5
                        ? vec3(0.48, 0.91, 0.98)
                        : vec3(1.0, 0.78, 0.36);
                    vec3 edge = vec3(0.14, 0.10, 0.07);
                    float dotFill = 1.0 - smoothstep(0.10, 0.15, dist);
                    float ringFill = smoothstep(0.32, 0.36, dist) *
                        (1.0 - smoothstep(0.43, 0.47, dist));
                    gl_FragColor = vec4(mix(edge, markerColor, max(dotFill, ringFill)), 1.0);
                } else {
                    // Soft point splatting for a dense cloud look
                    float alpha = (0.5 - dist) * 2.0;
                    gl_FragColor = vec4(vColor, alpha * 0.95);
                }
            }
        `;

    const dependencies = this.dependencies;
    const geodeticToEnu = dependencies.toEnu;
    // The selected source establishes the camera altitude. All points are already
    // geodetic and use the same ENU origin, including points without a source ID.
    const photoDelta = (offset: PhotoOffset | undefined) => offset?.shift ?? 0;
    let retired=false;
    let byteColors = false;
    // Only explicit palette switches may reuse the previous upload. All other
    // refreshes (including in-place point changes) invalidate the alternate.
    let activeMode: string | undefined;
    let activeFilter: string | undefined;
    let alternate: {buffer: WebGLBuffer; bytes: boolean; mode: string} | undefined;
    let maskHag:Float32Array|undefined;
    let maskIndices:Uint16Array|Uint32Array|undefined;
    let full: readonly PointCloudPoint[] | undefined;
    let elements: WebGLBuffer | null = null;
    let selectedBuffer: WebGLBuffer | null = null;
    let selected: number[] = [], dirtySelection = false;
    let groupPreview:ReadonlySet<number>|undefined;
    let pages: {base:number;start:number;count:number;candidate:boolean}[] = [];

    // Mapillary shares the current VAO. Its element binding belongs to the host.
    const withElements = (gl:PointCloudGL, action:()=>void) => {
      const previous=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
      try { action(); }
      finally { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,previous); }
    };

    // Keep _points and all public indices in crop order. Only GL attributes
    // and the CPU position mirror are stored in original reconstruction order.
    const prepareCrop = (r:PointCloudRendererState, gl:PointCloudGL) => {
      const previous=full;
      full=undefined;
      r._photoIndices=undefined;
      const source=dependencies.readResident?.();
      if (!source || !source.points.length || r._aLassoLoc>=0) return false;
      const rows=r._points, all=source.points;
      const wide=all.length>65535;
      if (wide && !('createVertexArray' in gl) && !gl.getExtension('OES_element_index_uint')) return false;
      let identity=rows.length===all.length;
      if (identity && rows!==all) {
        for (let i=0;i<rows.length;i++) {
          if (rows[i]!==all[i]) { identity=false; break; }
        }
      }
      if (!identity && rows.length) {
        const ids=wide ? new Uint32Array(rows.length) : new Uint16Array(rows.length);
        for (let i=0;i<rows.length;i++) {
          const id=source.originalIndex(i);
          if (!Number.isInteger(id) || id<0 || id>=all.length || all[id]!==rows[i]) return false;
          ids[i]=id;
        }
        elements ??= gl.createBuffer();
        if (!elements) return false;
        let complete=false;
        withElements(gl,()=>{
          gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ids,gl.DYNAMIC_DRAW);
          complete=gl.getBufferParameter(gl.ELEMENT_ARRAY_BUFFER,gl.BUFFER_SIZE)===ids.byteLength;
        });
        if (!complete) return false;
        r._photoIndices=ids;
      }
      full=all;
      return previous===full;
    };

    const photoPositions = (rows: readonly PointCloudPoint[], reference: PointCloudReference, offset?: PhotoOffset) => {
      const positions = new Float32Array(rows.length * 3);
      const shift = photoDelta(offset);
      let i=0;
      for (const p of rows) {
        const enu = geodeticToEnu(p.rawLon, p.rawLat, p.alt, reference.lng, reference.lat, reference.alt);
        positions[i++]=enu[0];
        positions[i++]=enu[1];
        positions[i++]=enu[2]+shift;
      }
      return positions;
    };
    let previousFilters:unknown[]=[];
    const changed=(old:Float32Array|null,next:number[]|Float32Array)=>{
      if (!old || old.length!==next.length) return true;
      for (let i=0;i<old.length;i++) if (old[i]!==Math.fround(next[i])) return true;
      return false;
    };
    const renderer: PointCloudRendererState = {
      id: "point-cloud-renderer",
      renderPass: dependencies.readOpaquePass(),
      _gl: null,
      _program: null,
      _positionBuffer: null,
      _highlightBuffer: null,
      _pinnedBuffer: null,
      _pinnedPoint: null,
      _vertexCount: 0,
      _modelMatrix: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
      _points: points,
      _selectedIndex: -1,
      _currentReference: null,
      _uViewMatrixLoc: null,
      _uProjectionMatrixLoc: null,
      _uModelMatrixLoc: null,
      _uIsHighlightDrawLoc: null,
      _uPixelRatioLoc: null,
      _pixelRatio: dependencies.readPixelRatio(),
      _aPositionLoc: -1,
      _colorBuffer: null as WebGLBuffer | null,
      _aColorLoc: -1,
      // Cache the last matrices for the getProjection() lasso contract.
      _lastViewMatrix: null as Float32Array | null,
      _lastProjMatrix: null as Float32Array | null,
      _lassoBuffer: null as WebGLBuffer | null,
      _aLassoLoc: -1,

      /** Upload 0/1 lasso flags in the current point-index space.
       * Only shaders with an active selection attribute need a flag buffer.
       */
      previewGroup(group) {
        if (!selected.length) return;
        groupPreview=group;
        dirtySelection=true;
        return ()=>{
          if (groupPreview!==group) return;
          groupPreview=undefined;
          dirtySelection=true;
        };
      },
      updateLasso(indices: number[]) {
        groupPreview=undefined;
        const gl = this._gl;
        if (!this._lassoBuffer) {
          selected=indices.filter(i=>Number.isInteger(i) && i>=0 && i<this._vertexCount);
          dirtySelection=true;
          return;
        }
        if (!gl) return;
        const data = new Float32Array(this._vertexCount);
        for (const idx of indices) {
          if (idx >= 0 && idx < this._vertexCount) data[idx] = 1.0;
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, this._lassoBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      },

      /** Read live appearance once per upload; retain the original height bands and alpha cutoff. */
      updateColors(modeOnly = false) {
        const gl = this._gl;
        if (!gl || !this._colorBuffer) return;

        const appearance = dependencies.readAppearance();
        const mode = appearance.colorMode;
        const base = appearance.baseAltitude;
        const nudgeZ = appearance.nudgeZ;
        const isGroundMode = appearance.groundMode;
        const range = dependencies.readDisplay?.()?.heightRange;
        const cacheable = !appearance.colorFor && (mode === 'rgb' || mode === 'elevation');
        const filter = [base,nudgeZ,isGroundMode,range?.[0],range?.[1]].join('|');
        if (modeOnly && cacheable && activeMode && activeFilter === filter) {
          if (activeMode === mode) return;
          const previous = {buffer:this._colorBuffer, bytes:byteColors, mode:activeMode};
          if (alternate?.mode === mode) {
            this._colorBuffer = alternate.buffer;
            byteColors = alternate.bytes;
            activeMode = mode;
            alternate = previous;
            return;
          }
          // An allocation failure leaves the original single-buffer path usable.
          const next = gl.createBuffer();
          if (next) {
            alternate = previous;
            this._colorBuffer = next;
          }
        } else if (alternate) {
          gl.deleteBuffer(alternate.buffer);
          alternate = undefined;
        }
        activeMode = cacheable ? mode : undefined;
        const filters=[filter,this._excluded,this._focus,this._photoSource,this._modelMatrix[14]];
        const filterChanged=filters.some((value,i)=>value!==previousFilters[i]);
        previousFilters=filters;
        activeFilter = filter;
        // Match the stored scene attribute exactly, independently of photo camera correction.
        const limit = dependencies.groundHeightMeters || 1.5;
        if (filterChanged) this._heightMask = range || isGroundMode ? (alt: number) => {
          if (isGroundMode && alt-base+nudgeZ >= limit) return true;
          if (!range) return false;
          const height = Number((alt - base + nudgeZ).toFixed(2));
          return (range[0] != null && height < range[0]) || (range[1] != null && height > range[1]);
        } : undefined;


        // The shader divides by 255. Keep integer channels unnormalized and
        // promote once if a custom palette or source needs fractional values.
        const colorPoints=full ?? this._points;
        let colors: Uint8Array | Float32Array = new Uint8Array(colorPoints.length * 4);
        let packed = true;
        const isByte = (v: number) => Number.isInteger(v) && v >= 0 && v <= 255;
        let channel = 0;
        for (const p of colorPoints) {
          const relH = p.alt - base + nudgeZ;

          // Alpha flag: 255 = visible, 0 = hidden (Ground Mode)
          const masked=this._focus && !this._focus.has(p);
          const preview=masked && this._previewHidden;
          const hidden = this._heightMask?.(p.alt) || this._excluded?.has(p.sourceCluster ?? -1) || (masked && !preview) || this._photoSource !== undefined && p.sourceCluster !== this._photoSource;
          const a = hidden ? 0 : 255;

          let r: number, g: number, b: number;
          if (preview) { r=255; g=51; b=153; }
          else if (appearance.colorFor) {
            const c = appearance.colorFor(p);
            r = c[0];
            g = c[1];
            b = c[2];
          } else if (mode === "elevation") {
            if (relH <= -0.5) {
              r = 0;
              g = 0;
              b = 255;
            } else if (relH <= 0.0) {
              r = 0;
              g = Math.round(((relH - -0.5) / 0.5) * 255);
              b = 255;
            } else if (relH <= 2.5) {
              r = 0;
              g = 255;
              b = Math.round((1 - (relH - 0.0) / 2.5) * 255);
            } else if (relH <= 7.0) {
              r = Math.round(((relH - 2.5) / 4.5) * 255);
              g = 255;
              b = 0;
            } else if (relH <= 15.0) {
              r = 255;
              g = Math.round((1 - (relH - 7.0) / 8.0) * 255);
              b = 0;
            } else {
              r = 255;
              g = 0;
              b = 0;
            }

          } else {
            r = p.r ?? 160;
            g = p.g ?? 160;
            b = p.b ?? 160;
          }
          if (packed && (!isByte(r) || !isByte(g) || !isByte(b))) {
            const floats = new Float32Array(colors.length);
            floats.set(colors.subarray(0, channel));
            colors = floats;
            packed = false;
          }
          colors[channel++] = r;
          colors[channel++] = g;
          colors[channel++] = b;
          colors[channel++] = a;
        }

        gl.bindBuffer(gl.ARRAY_BUFFER, this._colorBuffer);
        byteColors = packed;
        gl.bufferData(gl.ARRAY_BUFFER, colors, gl.DYNAMIC_DRAW);
        if (filterChanged) dependencies.projectionChanged?.();
      },

      /** Reuse resident attributes for a crop, or rebuild compact buffers when required. */
      updatePoints(filteredPoints: PointCloudPoint[]) {
        const gl = this._gl;
        if (!gl || !this._positionBuffer || !this._colorBuffer || !this._currentReference) return;

        if (this._selectedIndex>=0 && this._points[this._selectedIndex]!==filteredPoints[this._selectedIndex])
          this._selectedIndex=-1;
        selected=[];groupPreview=undefined;
        this._points = filteredPoints;
        this._vertexCount = filteredPoints.length;

        if (prepareCrop(this,gl)) return;
        // First resident upload, cloud replacement, or compact fallback.
        const positions = photoPositions(full ?? this._points, this._currentReference, this._offset);
        gl.bindBuffer(gl.ARRAY_BUFFER, this._positionBuffer);
        this._hoverPositions = positions;
        gl.bufferData(gl.ARRAY_BUFFER, this._hoverPositions, gl.DYNAMIC_DRAW);

        // Rebuild color buffer for the new subset
        this.updateColors();

        // [4.5.0 Update] Wipe the lasso buffer cleanly when slider crops the array
        // Prevents index-out-of-bounds WebGL crashes
        if (this._lassoBuffer) {
          gl.bindBuffer(gl.ARRAY_BUFFER, this._lassoBuffer);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this._vertexCount), gl.DYNAMIC_DRAW);
        }
      },

      /** Retain the selected filtered-array index and update its separate position buffer. */
      setHighlight(index: number) {
        this._selectedIndex = this._points[index] ? index : -1;
        this.updateHighlightBuffer();
      },

      /** Convert the selected raw WGS84 point to reference-relative ENU metres when ready. */
      updateHighlightBuffer() {
        const gl = this._gl;
        if (!gl || !this._highlightBuffer || !this._currentReference || this._selectedIndex < 0) return;

        const p = this._points[this._selectedIndex];
        if (!p) return;

        const enu = geodeticToEnu(p.rawLon, p.rawLat, p.alt, this._currentReference.lng, this._currentReference.lat, this._currentReference.alt);

        gl.bindBuffer(gl.ARRAY_BUFFER, this._highlightBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([enu[0], enu[1], enu[2] + photoDelta(this._offset)]), gl.DYNAMIC_DRAW);
      },

      updatePinnedBuffer() {
        const gl = this._gl;
        const point = this._pinnedPoint;
        const reference = this._currentReference;
        if (!gl || !point || !reference) return;
        this._pinnedBuffer ??= gl.createBuffer();
        if (!this._pinnedBuffer) return;
        const enu = geodeticToEnu(point.rawLon, point.rawLat, point.alt, reference.lng, reference.lat, reference.alt);
        gl.bindBuffer(gl.ARRAY_BUFFER, this._pinnedBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([enu[0], enu[1], enu[2] + photoDelta(this._offset)]), gl.DYNAMIC_DRAW);
      },

      /** SDK attachment callback: compile the existing shaders and allocate buffers in original order. */
      onAdd(viewer: unknown, reference: PointCloudReference, context: PointCloudGL) {
        if (retired) return;
        if (this._gl) this.onRemove(viewer,this._gl);
        const gl = context;
        alternate = undefined;
        activeMode = undefined;
        this._gl = gl;
        this._currentReference = reference;

        const compile = (type: number, src: string) => {
          const s = gl.createShader(type)!;
          gl.shaderSource(s, src);
          gl.compileShader(s);
          return s;
        };

        const vs = compile(gl.VERTEX_SHADER, vsSource);
        const fs = compile(gl.FRAGMENT_SHADER, fsSource);
        const program = gl.createProgram()!;
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        gl.deleteShader?.(vs);
        gl.deleteShader?.(fs);
        this._program = program;

        this._uViewMatrixLoc = gl.getUniformLocation(program, "uViewMatrix");
        this._uProjectionMatrixLoc = gl.getUniformLocation(program, "uProjectionMatrix");
        this._uModelMatrixLoc = gl.getUniformLocation(program, "uModelMatrix");
        this._uIsHighlightDrawLoc = gl.getUniformLocation(program, "uIsHighlightDraw");
        this._aPositionLoc = gl.getAttribLocation(program, "aPosition");
        this._aColorLoc = gl.getAttribLocation(program, "aColor");
        // [4.5.0 Update] Bind the lasso attribute
        this._aLassoLoc = gl.getAttribLocation(program, "aLasso");
        this._uPixelRatioLoc = gl.getUniformLocation(program, "uPixelRatio");
        this._pixelRatio = dependencies.readPixelRatio();

        full=undefined;
        elements=null;
        prepareCrop(this,gl);
        const positions = photoPositions(full ?? this._points, reference, this._offset);
        this._vertexCount = this._points.length;

        this._positionBuffer = gl.createBuffer()!;
        gl.bindBuffer(gl.ARRAY_BUFFER, this._positionBuffer);
        this._hoverPositions = positions;
        gl.bufferData(gl.ARRAY_BUFFER, this._hoverPositions, gl.STATIC_DRAW);

        this._colorBuffer = gl.createBuffer()!;
        this.updateColors(); // Generate initial RGBA array

        this._highlightBuffer = gl.createBuffer()!;
        gl.bindBuffer(gl.ARRAY_BUFFER, this._highlightBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 0]), gl.DYNAMIC_DRAW);

        // A map hit may precede the SDK's first GL frame.
        if (this._selectedIndex >= 0) this.updateHighlightBuffer();

        // Lasso projection and hit testing are independent of the photo shader.
        // A missing or optimized-out attribute never consumes selection flags.
        this._lassoBuffer = this._aLassoLoc >= 0 ? gl.createBuffer() : null;
        if (this._lassoBuffer) {
          gl.bindBuffer(gl.ARRAY_BUFFER, this._lassoBuffer);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this._vertexCount), gl.DYNAMIC_DRAW);
        }
        this.updatePinnedBuffer();
      },

      /** SDK reference change: rebuild positions/highlight in the new ENU origin without reordering points. */
      onReference(viewer: unknown, reference: PointCloudReference) {
        if (retired) return;
        this._currentReference = reference;
        dependencies.projectionChanged?.();
        const gl = this._gl;
        if (!gl || !this._positionBuffer) return;

        const positions = photoPositions(full ?? this._points, reference, this._offset);
        gl.bindBuffer(gl.ARRAY_BUFFER, this._positionBuffer);
        this._hoverPositions = positions;
        gl.bufferData(gl.ARRAY_BUFFER, this._hoverPositions, gl.STATIC_DRAW);

        this.updateHighlightBuffer();
        this.updatePinnedBuffer();
      },

      // Terminal registration cleanup. SDK context changes alone retain the cloud for re-add.
      retire() {
        retired=true;
        if (this._gl) this.onRemove(null,this._gl);
        this._points=[];
        this._vertexCount=0;
        this._firstFrame=undefined;
        this._pinnedPoint=null;
        this._focus=undefined;
        this._excluded=undefined;
        maskHag=undefined;maskIndices=undefined;this._nearMask=undefined;this._heightMask=undefined;
        selected=[];groupPreview=undefined;
        previousFilters=[];
      },

      onRemove(viewer: unknown, context: PointCloudGL) {
        const gl = context;
        if (this._gl!==context) return;
        enhanced?.dispose();
        enhanced=undefined;
        if (selectedBuffer) gl.deleteBuffer(selectedBuffer);
        selectedBuffer=null;
        dirtySelection=true;
        pages=[];
        if (elements) gl.deleteBuffer(elements);
        elements=null;
        full=undefined;
        this._photoIndices=undefined;
        this._hoverPositions=undefined;
        if (this._program) gl.deleteProgram(this._program);
        if (this._positionBuffer) gl.deleteBuffer(this._positionBuffer);
        if (this._highlightBuffer) gl.deleteBuffer(this._highlightBuffer);
        if (this._pinnedBuffer) gl.deleteBuffer(this._pinnedBuffer);
        this._pinnedBuffer = null;
        if (alternate) gl.deleteBuffer(alternate.buffer);
        alternate = undefined;
        activeMode = undefined;
        if (this._colorBuffer) gl.deleteBuffer(this._colorBuffer);
        if (this._lassoBuffer) gl.deleteBuffer(this._lassoBuffer);
        this._lassoBuffer = null;
        this._positionBuffer=this._highlightBuffer=this._colorBuffer=null;
        this._uViewMatrixLoc=this._uProjectionMatrixLoc=this._uModelMatrixLoc=null;
        this._uIsHighlightDrawLoc=this._uPixelRatioLoc=null;
        this._currentReference=null;
        this._lastViewMatrix=this._lastProjMatrix=null;
        this._gl = null;
        this._program = null;
      },

      /** Snapshot camera matrices and draw points/highlight with the original depth and attribute order. */
      render(context: PointCloudGL, viewMatrix: number[] | Float32Array, projectionMatrix: number[] | Float32Array) {
        if (this._gl!==context) return;
        if(this._currentReference)dependencies.sectorFrame?.(viewMatrix,projectionMatrix,this._currentReference);
        const aligned=this._currentReference && this._photoSource===undefined
          ? dependencies.syncFrame?.(viewMatrix,projectionMatrix,this._currentReference) : undefined;
        if(aligned===null){this._lastViewMatrix=null;return;}
        if(aligned)viewMatrix=aligned;
        // [4.5.0 Update] Intercept and cache matrices for the outside Raycaster
        const moved=changed(this._lastViewMatrix,viewMatrix);
        const zoomed=changed(this._lastProjMatrix,projectionMatrix);
        // Keep previous snapshots immutable for in-flight selections.
        if (moved) this._lastViewMatrix = new Float32Array(viewMatrix);
        if (zoomed) this._lastProjMatrix = new Float32Array(projectionMatrix);
        if (moved || zoomed) dependencies.projectionChanged?.();
        if (!aligned && this._currentReference && dependencies.cameraHeightChanged && this._vertexCount) {
          const v = viewMatrix;
          const eye = this._currentReference.alt - (v[8]*v[12]+v[9]*v[13]+v[10]*v[14]);
          if (Number.isFinite(eye)) dependencies.cameraHeightChanged(eye,
            -(v[0]*v[12]+v[1]*v[13]+v[2]*v[14]),-(v[4]*v[12]+v[5]*v[13]+v[6]*v[14]),this._currentReference);
        }
        if (this._firstFrame && this._vertexCount) {
          const run = this._firstFrame;
          this._firstFrame = undefined;
          run();
        }
        const gl = context;
        const program = this._program;
        if (!program || !this._positionBuffer || this._vertexCount === 0) return;

        const display = dependencies.readDisplay?.();
        if (!display?.enhancedMode && enhanced) { enhanced.dispose(); enhanced=undefined; }
        if (display?.comparing || display?.target === 'scene') return;
        const size = display?.size ?? 1;
        const opacity = (display?.opacity ?? 100)/100;
        gl.useProgram(program);

        gl.uniformMatrix4fv(this._uViewMatrixLoc, false, viewMatrix);
        gl.uniformMatrix4fv(this._uProjectionMatrixLoc, false, projectionMatrix);
        gl.uniformMatrix4fv(this._uModelMatrixLoc, false, this._modelMatrix);
        if (this._uPixelRatioLoc) gl.uniform1f(this._uPixelRatioLoc, this._pixelRatio * size);

        gl.uniform1f(this._uIsHighlightDrawLoc, 0.0);

        gl.enableVertexAttribArray(this._aPositionLoc);
        gl.bindBuffer(gl.ARRAY_BUFFER, this._positionBuffer);
        gl.vertexAttribPointer(this._aPositionLoc, 3, gl.FLOAT, false, 0, 0);

        if (this._aColorLoc >= 0 && this._colorBuffer) {
          gl.enableVertexAttribArray(this._aColorLoc);
          gl.bindBuffer(gl.ARRAY_BUFFER, this._colorBuffer);

          gl.vertexAttribPointer(this._aColorLoc, 4, byteColors ? gl.UNSIGNED_BYTE : gl.FLOAT, false, 0, 0);
        }

        // [4.5.0 Update] Tell GPU how to read the Lasso selection flags
        if (this._aLassoLoc >= 0 && this._lassoBuffer) {
          gl.enableVertexAttribArray(this._aLassoLoc);
          gl.bindBuffer(gl.ARRAY_BUFFER, this._lassoBuffer);
          gl.vertexAttribPointer(this._aLassoLoc, 1, gl.FLOAT, false, 0, 0);
        }

        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(false);
        const drawPoints = () => {
          const ids=this._photoIndices;
          if (!ids) return gl.drawArrays(gl.POINTS,0,this._vertexCount);
          withElements(gl,()=>gl.drawElements(gl.POINTS,ids.length,
            ids instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT,0));
        };
        if (display?.enhancedMode && !this._previewHidden && !enhanced) enhanced=dependencies.makePass?.();
        const handled=!this._previewHidden && display?.enhancedMode && enhanced?.render(gl,{
          space:this._currentReference ? {reference:this._currentReference,toEnu:geodeticToEnu} : undefined,
          display,draw:drawPoints,redraw:()=>dependencies.redraw?.(),
          position:this._positionBuffer,mask:this._colorBuffer,bytes:byteColors,
          projection:projectionMatrix,view:viewMatrix,model:this._modelMatrix,
          diameter:this._pixelRatio*size,opacity,rows:full ?? this._points
        });
        const hag=handled && display?.nearGround ? enhanced?.localHag : undefined;
        if(handled && display?.nearGround){
          const indices=this._photoIndices;
          if(!this._nearMask || maskHag!==hag || maskIndices!==indices){
            maskHag=hag;maskIndices=indices;
            this._nearMask=index=>!hag || !(hag[indices?.[index] ?? index]<1.5);
          }
        }else if(this._nearMask){
          maskHag=undefined;maskIndices=undefined;this._nearMask=undefined;
        }
        if (handled) {
          // Continue through the original selection and marker passes below.
        } else if (opacity < 1) {
          // The SDK shares this context. Restore its blend settings before drawing markers.
          const enabled = gl.isEnabled(gl.BLEND);
          const color = gl.getParameter(gl.BLEND_COLOR);
          const src = gl.getParameter(gl.BLEND_SRC_RGB), dst = gl.getParameter(gl.BLEND_DST_RGB);
          const srcA = gl.getParameter(gl.BLEND_SRC_ALPHA), dstA = gl.getParameter(gl.BLEND_DST_ALPHA);
          gl.enable(gl.BLEND);
          gl.blendColor(0,0,0,opacity);
          gl.blendFuncSeparate(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA,gl.ZERO,gl.ONE);
          try { drawPoints(); }
          finally {
            gl.blendFuncSeparate(src,dst,srcA,dstA);
            gl.blendColor(color[0],color[1],color[2],color[3]);
            if (!enabled) gl.disable(gl.BLEND);
          }
        } else drawPoints();
        // Draw selected positions from the existing cloud buffers, outside the opacity pass.
        if (selected.length && this._colorBuffer && this._aColorLoc >= 0) {
          const previous=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);
          selectedBuffer ??= gl.createBuffer();
          if (selectedBuffer) {
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,selectedBuffer);
            const bindPage=(base:number)=>{
              gl.bindBuffer(gl.ARRAY_BUFFER,this._positionBuffer);
              gl.vertexAttribPointer(this._aPositionLoc,3,gl.FLOAT,false,0,base*12);
              gl.bindBuffer(gl.ARRAY_BUFFER,this._colorBuffer);
              gl.vertexAttribPointer(this._aColorLoc,4,byteColors?gl.UNSIGNED_BYTE:gl.FLOAT,false,0,base*(byteColors?4:16));
            };
            try {
              if (dirtySelection) {
                // WebGL 1 need not expose 32-bit indices. Rebase batches at 64K boundaries.
                const ids=new Uint32Array(selected.length);
                let split=0,end=ids.length;
                for (const row of selected) {
                  const id=this._photoIndices?.[row] ?? row;
                  if (groupPreview?.has(row)) ids[--end]=id;
                  else ids[split++]=id;
                }
                pages=[];
                const partition=(start:number,limit:number,candidate:boolean)=>{
                  if ((full?.length ?? this._vertexCount)>65535) ids.subarray(start,limit).sort();
                  while (start<limit) {
                    const base=Math.floor(ids[start]/65536)*65536;
                    let stop=start+1;
                    while (stop<limit && ids[stop]<base+65536) stop++;
                    pages.push({base,start,count:stop-start,candidate});
                    start=stop;
                  }
                };
                partition(0,split,false);
                partition(split,ids.length,true);
                gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ids),gl.DYNAMIC_DRAW);
                dirtySelection=false;
              }
              const diameter=Math.max(3,10-2.25*Math.log10(Math.max(1,selected.length/10)));
              gl.uniform1f(this._uIsHighlightDrawLoc,-diameter*this._pixelRatio);
              for (const page of pages) {
                if (page.candidate) gl.uniform1f(this._uIsHighlightDrawLoc,3+diameter*this._pixelRatio);
                if (page.base || page.candidate) bindPage(page.base);
                gl.drawElements(gl.POINTS,page.count,gl.UNSIGNED_SHORT,page.start*2);
              }
            } finally {
              if (pages.some(page=>page.base)) bindPage(0);
              gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,previous);
            }
          }
        }
        gl.depthMask(true);

        const source = this._photoSource;
        const pinned = this._pinnedPoint && !this._heightMask?.(this._pinnedPoint.alt) && !this._excluded?.has(this._pinnedPoint.sourceCluster ?? -1) && (!this._focus || this._focus.has(this._pinnedPoint)) && (source === undefined || this._pinnedPoint.sourceCluster === source) ? this._pinnedBuffer : null;
        const hover = this._selectedIndex >= 0 && !this._nearMask?.(this._selectedIndex) && !this._heightMask?.(this._points[this._selectedIndex]?.alt) && !this._excluded?.has(this._points[this._selectedIndex]?.sourceCluster ?? -1) && (!this._focus || this._focus.has(this._points[this._selectedIndex])) && (source === undefined || this._points[this._selectedIndex]?.sourceCluster === source) && (!pinned || this._points[this._selectedIndex] !== this._pinnedPoint)
          ? this._highlightBuffer : null;
        if (hover || pinned) {
          if (size !== 1 && this._uPixelRatioLoc) gl.uniform1f(this._uPixelRatioLoc, this._pixelRatio);
          gl.uniform1f(this._uIsHighlightDrawLoc, hover ? 1.0 : 2.0);
          gl.bindBuffer(gl.ARRAY_BUFFER, hover ?? pinned);
          gl.vertexAttribPointer(this._aPositionLoc, 3, gl.FLOAT, false, 0, 0);
          gl.disableVertexAttribArray(this._aColorLoc);
          gl.vertexAttrib4f(this._aColorLoc, 255, 255, 0, 255);
          gl.disable(gl.DEPTH_TEST);
          gl.drawArrays(gl.POINTS, 0, 1);
          if (hover && pinned) {
            gl.uniform1f(this._uIsHighlightDrawLoc, 2.0);
            gl.bindBuffer(gl.ARRAY_BUFFER, pinned);
            gl.vertexAttribPointer(this._aPositionLoc, 3, gl.FLOAT, false, 0, 0);
            gl.drawArrays(gl.POINTS, 0, 1);
          }
          gl.enable(gl.DEPTH_TEST);
        }

        gl.disableVertexAttribArray(this._aPositionLoc);
        if (this._aColorLoc >= 0) gl.disableVertexAttribArray(this._aColorLoc);
        // [4.5.0 Update] Cleanup
        if (this._aLassoLoc >= 0) gl.disableVertexAttribArray(this._aLassoLoc);
      },
    };

    return renderer;
  }
}
