/** A picked sample stores shifted WGS84 map degrees and relative map z separately
 * from raw SfM degrees and source altitude (meters, datum unverified). Never nudge raw data.
 */
export interface MeasurementPoint { mapLon: number; mapLat: number; mapZ: number; rawLon: number; rawLat: number; alt: number; }
export interface MeasurementReference { lng: number; lat: number; alt: number; }
export interface MeasurementLabel { innerText: string; style: { display: string; left: string; top: string }; }
type ScreenPoint={x:number;y:number};

/** CSS pixels. Keep a small dead band around zoom thresholds. */
export function measurementTier(distance:number, previous=-1) {
  const thresholds=[30,80,160];
  if (previous>=0 && distance>=(thresholds[previous-1] ?? 0)-4 &&
      distance<(thresholds[previous] ?? Infinity)+4) return previous;
  return distance<30 ? 0 : distance<80 ? 1 : distance<160 ? 2 : 3;
}

export function measurementLayout(a:ScreenPoint,b:ScreenPoint,width:number,height:number,
  labelWidth:number,labelHeight:number,tier:number,previous=-1) {
  const dx=b.x-a.x,dy=b.y-a.y,distance=Math.hypot(dx,dy);
  const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
  const w=labelWidth/2,h=labelHeight/2,margin=6;
  if (width<2*(w+margin) || height<2*(h+margin)) return;
  const nx=distance ? -dy/distance : 0,ny=distance ? dx/distance : 1;
  const extent=w*Math.abs(nx)+h*Math.abs(ny);
  const gap=tier===0 ? 32 : tier===1 ? 24 : 14;
  let best: {x:number;y:number;side:number;score:number}|undefined;
  // Try both sides of the projected line and the four compass directions.
  // Short measurements also need room for both eight-pixel marker radii.
  const consider=(side:number,ox:number,oy:number)=>{
    const x=Math.max(w+margin,Math.min(width-w-margin,mx+ox));
    const y=Math.max(h+margin,Math.min(height-h-margin,my+oy));
    if ((Math.abs(x-a.x)<w+11 && Math.abs(y-a.y)<h+11) ||
        (Math.abs(x-b.x)<w+11 && Math.abs(y-b.y)<h+11)) return;
    const clearance=Math.abs((x-mx)*nx+(y-my)*ny)-extent;
    const score=Math.hypot(x-mx,y-my)+(clearance<5 ? 200 : 0)+
      (y>my ? 10 : 0)+(side===previous ? -8 : 0);
    if (!best || score<best.score) best={x,y,side,score};
  };
  consider(0,0,-h-gap);
  consider(1,0,h+gap);
  consider(2,w+gap,0);
  consider(3,-w-gap,0);
  consider(4,nx*(extent+gap),ny*(extent+gap));
  consider(5,-nx*(extent+gap),-ny*(extent+gap));
  if (!best) return;
  const x=mx-best.x,y=my-best.y;
  const scale=1/Math.max(Math.abs(x)/w,Math.abs(y)/h);
  const length=Math.hypot(x,y)*(1-scale);
  return {x:best.x,y:best.y,side:best.side,angle:Math.atan2(y,x),
    startX:x*scale,startY:y*scale,leader:tier<2 ? Math.max(0,length-(distance<22?10:2)) : 0};
}

/** One layout owner per viewer registration. Measure the DOM only on text/size changes. */
function measurementCallout() {
  let tier=-1,side=-1,width=0,height=0,text:string|null=null;
  let leader:HTMLSpanElement|undefined;
  return (label:HTMLDivElement,a:ScreenPoint,b:ScreenPoint,canvas:{clientWidth:number;clientHeight:number})=>{
    const next=measurementTier(Math.hypot(a.x-b.x,a.y-b.y),tier);
    const changed=leader?.parentElement!==label;
    if (changed) {
      leader=label.ownerDocument.createElement('span');
      leader.setAttribute('aria-hidden','true');
      leader.style.cssText='position:absolute;height:1px;background:#ffe85c;box-shadow:0 0 2px #161616;transform-origin:left center;pointer-events:none';
      label.appendChild(leader);
      side=-1;
    }
    label.style.display='block';
    if (changed || next!==tier || label.textContent!==text || !width || !height) {
      tier=next;
      text=label.textContent;
      label.style.width='max-content';
      label.style.whiteSpace='pre';
      label.style.fontSize=(tier===3?13:tier===2?12:11)+'px';
      label.style.lineHeight='1.3';
      label.style.padding=tier===0?'2px 5px':tier===1?'3px 6px':'4px 8px';
      width=label.offsetWidth;
      height=label.offsetHeight;
    }
    const placement=measurementLayout(a,b,canvas.clientWidth,canvas.clientHeight,width,height,tier,side);
    if (!placement || !leader) { label.style.display='none'; return; }
    side=placement.side;
    label.style.left=placement.x+'px';
    label.style.top=placement.y+'px';
    leader.style.display=placement.leader ? 'block' : 'none';
    leader.style.left='calc(50% + '+placement.startX+'px)';
    leader.style.top='calc(50% + '+placement.startY+'px)';
    leader.style.width=placement.leader+'px';
    leader.style.transform='rotate('+placement.angle+'rad)';
  };
}

type MeasurementGL = WebGLRenderingContext | WebGL2RenderingContext;
export interface MeasurementRendererCallbacks {
  id: string; renderPass: number;
  onAdd(viewer: unknown, reference: MeasurementReference, context: MeasurementGL): void;
  onReference(viewer: unknown, reference: MeasurementReference): void;
  onRemove(viewer: unknown, context: MeasurementGL): void;
  render(context: MeasurementGL, viewMatrix: number[] | Float32Array, projectionMatrix: number[] | Float32Array): void;
}
export interface MeasurementViewer {
  addCustomRenderer(renderer: MeasurementRendererCallbacks): unknown;
  removeCustomRenderer(id: string): unknown;
  resize(): void;
}
export interface MeasurementViewerDependencies {
  readKept?(): readonly MeasurementPoint[][];
  readPoints(): readonly MeasurementPoint[];
  readPhotoShift?(): number;
  readPhotoOffset?(): {east?:number;north?:number} | undefined;
  readLabel(): MeasurementLabel | null;
  readCanvas(): { clientWidth: number; clientHeight: number } | null;
  readPixelRatio(): number;
  toEnu(lon: number, lat: number, altitude: number, referenceLon: number, referenceLat: number, referenceAltitude: number): number[];
  warn(...args: unknown[]): void;
}
interface MeasurementRendererState extends MeasurementRendererCallbacks {
  _gl: MeasurementGL | null; _program: WebGLProgram | null;
  _positionBuffer: WebGLBuffer | null; _colorBuffer: WebGLBuffer | null;
  _modelMatrix: Float32Array; _currentReference: MeasurementReference | null; _vertexCount: number;
  _uViewMatrixLoc: WebGLUniformLocation | null; _uProjectionMatrixLoc: WebGLUniformLocation | null;
  _uModelMatrixLoc: WebGLUniformLocation | null; _uPixelRatioLoc: WebGLUniformLocation | null;
  _uIsPointLoc: WebGLUniformLocation | null; _aPositionLoc: number; _aColorLoc: number;
  updatePositions(points: readonly MeasurementPoint[]): void;
}

/** Owns the measurement GL registration on its creating viewer. SDK callbacks own
 * GL creation/deletion; this class adds no animation loop, timer or point-cloud copy.
 */
export class MeasurementViewerRenderer {
  private viewer: MeasurementViewer | null = null;
  private renderer: MeasurementRendererState | null = null;
  /** Bind lazy readers once; React state and DOM nodes are borrowed only when needed. */
  constructor(private readonly dependencies: MeasurementViewerDependencies) {}

  /** Preserve empty/add/update/resize behavior; a replaced viewer gets a fresh registration. */
  sync(viewer: MeasurementViewer | null): void {
    if (this.viewer && this.viewer !== viewer) this.detach(false);
    if (!viewer) return;
    const points = this.dependencies.readPoints();
    if (!points.length && !this.dependencies.readKept?.().length) { this.detach(); return; }
    if (!this.renderer) this.attach(viewer);
    else { this.renderer.updatePositions(points); viewer.resize(); }
  }

  /** Remove from the original viewer even after its host reference is lost/replaced.
   * Normal clear redraws; viewer teardown skips resize. SDK invokes onRemove for GL deletion.
   */
  detach(resize = true): void {
    const viewer = this.viewer;
    if (viewer && this.renderer) {
      try { viewer.removeCustomRenderer('measurement-line-renderer'); } catch (_) {}
      this.viewer = null; this.renderer = null;
      if (resize) viewer.resize();
    }
    const label = this.dependencies.readLabel();
    if (label) label.style.display = 'none';
  }

  /** Keep shader source, transparent pass, ENU conversion and GL operation order intact. */
  private attach(viewer: MeasurementViewer): void {
    const vsSource = `
            attribute vec3 aPosition;
            attribute vec3 aColor;
            varying vec3 vColor;
            uniform mat4 uViewMatrix;
            uniform mat4 uProjectionMatrix;
            uniform mat4 uModelMatrix;
            uniform float uPixelRatio;

            void main(void) {
                gl_Position = uProjectionMatrix * uViewMatrix * uModelMatrix * vec4(aPosition, 1.0);
                gl_PointSize = 16.0 * uPixelRatio;
                vColor = aColor;
            }
        `;

    const fsSource = `
            precision mediump float;
            uniform float uIsPoint;
            varying vec3 vColor;

            void main(void) {
                if (uIsPoint > 0.5) {
                    vec2 coord = gl_PointCoord - vec2(0.5);
                    float dist = length(coord);
                    if (dist > 0.5) discard;
                    if (dist > 0.35) {
                        gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0);
                    } else {
                        gl_FragColor = vec4(vColor, 1.0);
                    }
                } else {
                    gl_FragColor = vec4(1.0, 1.0, 0.0, 1.0);
                }
            }
        `;

    const dependencies = this.dependencies;
    const callout=measurementCallout();
    let keptVertices = 0;

    const renderer: MeasurementRendererState = {
      id: "measurement-line-renderer",
      // RenderPass: 3 is Transparent Mode. It forces this renderer to draw
      // LAST, directly on top of the Opaque Point Cloud (Pass 2) and Image (Pass 1).
      renderPass: 3,
      _gl: null,
      _program: null,
      _positionBuffer: null,
      _colorBuffer: null,
      _modelMatrix: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
      _currentReference: null,
      _vertexCount: 0,
      _uViewMatrixLoc: null, _uProjectionMatrixLoc: null, _uModelMatrixLoc: null,
      _uPixelRatioLoc: null, _uIsPointLoc: null, _aPositionLoc: -1, _aColorLoc: -1,

      onAdd(viewer: unknown, reference: MeasurementReference, context: WebGLRenderingContext) {
        const gl = context;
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
        this._program = program;

        this._uViewMatrixLoc = gl.getUniformLocation(program, "uViewMatrix");
        this._uProjectionMatrixLoc = gl.getUniformLocation(program, "uProjectionMatrix");
        this._uModelMatrixLoc = gl.getUniformLocation(program, "uModelMatrix");
        this._uPixelRatioLoc = gl.getUniformLocation(program, "uPixelRatio");
        this._uIsPointLoc = gl.getUniformLocation(program, "uIsPoint");
        this._aPositionLoc = gl.getAttribLocation(program, "aPosition");
        this._aColorLoc = gl.getAttribLocation(program, "aColor");

        this._positionBuffer = gl.createBuffer()!;
        this._colorBuffer = gl.createBuffer()!;

        this.updatePositions(dependencies.readPoints());
      },

      onReference(viewer: unknown, reference: MeasurementReference) {
        this._currentReference = reference;
        this.updatePositions(dependencies.readPoints());
      },

      updatePositions(pts: readonly MeasurementPoint[]) {
        const gl = this._gl;
        if (!gl || !this._positionBuffer || !this._colorBuffer || !this._currentReference) return;

        this._vertexCount = pts.length;
        const kept = dependencies.readKept?.() ?? [];
        keptVertices = kept.length * 2;
        if (keptVertices) pts = [...pts, ...kept.flat()];
        if (pts.length === 0) return;

        const positions = new Float32Array(pts.length * 3);
        const colors = new Float32Array(pts.length * 3);

        pts.forEach((pt, i) => {
          const enu = dependencies.toEnu(pt.rawLon, pt.rawLat, pt.alt, this._currentReference!.lng, this._currentReference!.lat, this._currentReference!.alt);
          positions[i * 3] = enu[0];
          positions[i * 3 + 1] = enu[1];
          positions[i * 3 + 2] = enu[2];

          if (i === 0) {
            colors[i * 3] = 0.0;
            colors[i * 3 + 1] = 1.0;
            colors[i * 3 + 2] = 1.0;
          } else {
            colors[i * 3] = 1.0;
            colors[i * 3 + 1] = 0.0;
            colors[i * 3 + 2] = 1.0;
          }
        });

        gl.bindBuffer(gl.ARRAY_BUFFER, this._positionBuffer);
        // Switch to DYNAMIC_DRAW to stop graphics drivers from failing during fast updates
        gl.bufferData(gl.ARRAY_BUFFER, positions, gl.DYNAMIC_DRAW);

        gl.bindBuffer(gl.ARRAY_BUFFER, this._colorBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, colors, gl.DYNAMIC_DRAW);
      },

      onRemove(viewer: any, context: WebGLRenderingContext) {
        const gl = context;
        if (this._program) gl.deleteProgram(this._program);
        if (this._positionBuffer) gl.deleteBuffer(this._positionBuffer);
        if (this._colorBuffer) gl.deleteBuffer(this._colorBuffer);
        this._gl = null;
      },

      render(context: WebGLRenderingContext, viewMatrix: number[] | Float32Array, projectionMatrix: number[] | Float32Array) {
        const gl = context;
        const program = this._program;
        if (!program || !this._positionBuffer || (!this._vertexCount && !keptVertices)) return;

        gl.useProgram(program);

        // Auto alignment may finish after either pick. Read the current shift
        // on each photo draw so existing anchors also follow a reset or preview.
        const offset=dependencies.readPhotoOffset?.();
        this._modelMatrix[12]=offset?.east ?? 0;
        this._modelMatrix[13]=offset?.north ?? 0;
        this._modelMatrix[14] = dependencies.readPhotoShift?.() ?? 0;
        gl.uniformMatrix4fv(this._uViewMatrixLoc, false, viewMatrix);
        gl.uniformMatrix4fv(this._uProjectionMatrixLoc, false, projectionMatrix);
        gl.uniformMatrix4fv(this._uModelMatrixLoc, false, this._modelMatrix);
        gl.uniform1f(this._uPixelRatioLoc, dependencies.readPixelRatio());

        gl.enableVertexAttribArray(this._aPositionLoc);
        gl.bindBuffer(gl.ARRAY_BUFFER, this._positionBuffer);
        gl.vertexAttribPointer(this._aPositionLoc, 3, gl.FLOAT, false, 0, 0);

        gl.enableVertexAttribArray(this._aColorLoc);
        gl.bindBuffer(gl.ARRAY_BUFFER, this._colorBuffer);
        gl.vertexAttribPointer(this._aColorLoc, 3, gl.FLOAT, false, 0, 0);

        // ROBUST RENDERING STATE
        // Disable depth testing completely so it draws ON TOP of the imagery and point cloud
        gl.disable(gl.DEPTH_TEST);

        // Enable Blending for crisp anti-aliased points
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

        // Independent segments share one draw. Only the active pair gets handles and text.
        if (keptVertices) {
          gl.uniform1f(this._uIsPointLoc, 0);
          gl.lineWidth(1);
          gl.drawArrays(gl.LINES, this._vertexCount, keptVertices);
        }
        if (!this._vertexCount) {
          const label = dependencies.readLabel();
          if (label) label.style.display = 'none';
        }
        // Draw the active line over retained segments.
        if (this._vertexCount === 2) {
          gl.uniform1f(this._uIsPointLoc, 0.0);
          gl.lineWidth(3.0);
          gl.drawArrays(gl.LINES, 0, 2);
        }

        // 2. Draw the Cyan & Magenta anchor points on top
        gl.uniform1f(this._uIsPointLoc, 1.0);
        gl.drawArrays(gl.POINTS, 0, this._vertexCount);

        // RESTORE RENDERING STATE
        // Protects Mapillary JS from breaking after our draw cycle
        gl.disable(gl.BLEND);
        gl.enable(gl.DEPTH_TEST);

        gl.disableVertexAttribArray(this._aPositionLoc);
        gl.disableVertexAttribArray(this._aColorLoc);

        const label = dependencies.readLabel();
        // DYNAMIC HTML TEXT TRACKING
        if (this._vertexCount === 2 && label) {
          const pts = dependencies.readPoints();
          const p1 = pts[0];
          const p2 = pts[1];

          if (this._currentReference && p1 && p2) {
            const transform = (m: number[] | Float32Array, v: number[]) => [
              m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12] * v[3],
              m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13] * v[3],
              m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14] * v[3],
              m[3] * v[0] + m[7] * v[1] + m[11] * v[2] + m[15] * v[3],
            ];

            const enu1 = dependencies.toEnu(p1.rawLon, p1.rawLat, p1.alt, this._currentReference!.lng, this._currentReference!.lat, this._currentReference!.alt);
            const enu2 = dependencies.toEnu(p2.rawLon, p2.rawLat, p2.alt, this._currentReference!.lng, this._currentReference!.lat, this._currentReference!.alt);

            const canvas=dependencies.readCanvas();
            if (!canvas?.clientWidth || !canvas.clientHeight) { label.style.display='none'; return; }
            const project=(x:number,y:number,z:number)=>{
              const eye=transform(viewMatrix,[x+this._modelMatrix[12],y+this._modelMatrix[13],z+this._modelMatrix[14],1]);
              const clip=transform(projectionMatrix,eye);
              if (!(clip[3]>0)) return;
              const u=clip[0]/clip[3],v=clip[1]/clip[3];
              if (!(Math.abs(u)<=1 && Math.abs(v)<=1)) return;
              return {x:(u+1)*canvas.clientWidth/2,y:(1-v)*canvas.clientHeight/2};
            };
            const mid=project((enu1[0]+enu2[0])/2,(enu1[1]+enu2[1])/2,(enu1[2]+enu2[2])/2);
            const a=project(enu1[0],enu1[1],enu1[2]), b=project(enu2[0],enu2[1],enu2[2]);
            if (!mid && !a && !b) { label.style.display='none'; return; }
            if ('ownerDocument' in label) {
              const anchor=(mid ?? a ?? b)!;
              callout(label as HTMLDivElement,a ?? anchor,b ?? anchor,canvas);
            } else if (mid) {
              // Non-DOM hosts expose only the projected anchor.
              label.style.left=mid.x+'px';
              label.style.top=mid.y+'px';
              label.style.display='block';
            } else label.style.display='none';
          }
        } else if (label) {
          label.style.display = "none";
        }
      },
    };

    try {
      viewer.addCustomRenderer(renderer);
      this.viewer = viewer; this.renderer = renderer;
      viewer.resize();
    } catch (error) { this.dependencies.warn('Could not attach measurement renderer:', error); }
  }
}
