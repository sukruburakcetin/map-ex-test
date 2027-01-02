export type PointCloudScope = 'capture' | 'street' | 'nearby' | 'area';

/** Live host surface; sequence positions are borrowed from the captured frame state. */
export interface PointCloudAcquisitionView { type?: string; destroyed?: boolean; map?: unknown; }
export interface PointCloudSequencePosition { id: string; lon: number; lat: number; }
export interface PointCloudAcquisitionState<V> {
  view: V | null | undefined;
  imageId: string | null;
  sequenceImages: PointCloudSequencePosition[];
  fullscreen: boolean;
  visible: boolean;
  loading: boolean;
  follow: boolean;
  paused: boolean;
}
export interface PointCloudLoadSession<V> {
  imageId: string;
  view: V;
  sequenceImages: PointCloudSequencePosition[];
  automatic: boolean;
  forceDiscovery: boolean;
  scope?: PointCloudScope;
  source?: { key: string; imageId?: string; relation: 'capture' | 'component' | 'sequence' | 'nearby' };
  signal: AbortSignal;
  /** Commit/progress guard: includes abort, host map existence and live image/view identity. */
  current(): boolean;
  /** Stop successful late progress at the same point as the previous commit path. */
  finishProgress(): void;
}
export interface PointCloudAcquisitionDependencies<V, R> {
  playing?():boolean;
  windowFor?(id:string):PointCloudSequencePosition[]|undefined;
  covers?(result:R,id:string):boolean;
  anchor?(result:R,id:string):R|undefined;
  onStreaming?(active:boolean):void;
  defaultScope?: PointCloudScope;
  read(): PointCloudAcquisitionState<V>;
  readSequence(): { complete: PointCloudSequencePosition[] | null; sequenceId: string | null };
  nearby(sequenceId: string, imageId: string, signal: AbortSignal): Promise<PointCloudSequencePosition[]>;
  loadTransport(session: PointCloudLoadSession<V>, corridor: PointCloudSequencePosition[], progress: (status: string) => void): Promise<R | null>;
  onContext(imageId: string, corridor: PointCloudSequencePosition[]): void;
  onContextError(error: unknown): void;
  onStart(scope:PointCloudScope): void;
  /** Synchronous commit: do not defer result retention/UI work into another promise. */
  onResult(result: R | null, session: PointCloudLoadSession<V>): void;
  onProgress(status: string, session: PointCloudLoadSession<V>): void;
  onError(error: unknown, session: PointCloudLoadSession<V>): void;
  onFinish(): void;
  onWrongView(): void;
  onPrevious(previous: boolean): void;
  onCloseForBrowsing(): void;
  /** Borrow the current scene-edit barrier; SDK edits cannot be cancelled by transport abort. */
  waitForMapEdits(): Promise<void>;
  schedule(callback: () => void, delay: number): ReturnType<typeof setTimeout>;
  cancelTimer(handle: ReturnType<typeof setTimeout>): void;
}
export type PointCloudCancellation = 'clear' | 'cleanup' | 'fullscreen' | 'view-transfer';

/** Owns load serialization, abort/deadline state, follow scheduling and retained result identity.
 * UI/geometry commits remain synchronous host callbacks. Layer edits, GL rendering,
 * cluster caching and geometry policy keep their existing independent owners.
 */
export class PointCloudAcquisition<V extends PointCloudAcquisitionView, R extends { imageId: string; sourceImageId?:string; scope?:PointCloudScope }> {
  private controller: AbortController | null = null;
  private request = 0;
  private queueVersion = 0;
  private task: Promise<void> | null = null;
  private followTimer: ReturnType<typeof setTimeout> | null = null;
  private modeActive = false;
  private failures = 0;
  private retained: R | null = null;

  /** Bind live state/SDK adapters once per widget; no work starts during construction. */
  constructor(private readonly dependencies: PointCloudAcquisitionDependencies<V, R>) {}

  /** Full, unfiltered result; exports/calibration borrow this same reference. */
  get result(): R | null { return this.retained; }

  /** Mode intent can remain active while a previous cloud is still displayed. */
  get active(): boolean { return this.modeActive; }

  /** Preserve the existing toggle policy when a delayed automatic load is pending. */
  get following(): boolean { return !!this.followTimer; }

  /** Accept only where the host previously assigned its validated result, without copying points. */
  private expandedScope?: 'area'|'street';
  retain(result: R): void {
    this.retained = result;
    // Playback previews must leave the last successful coverage choice intact.
    if(!this.streaming)this.expandedScope=result.scope==='street'||result.scope==='area'?result.scope:undefined;
  }

  /** Drop retained data after map teardown; callers keep the established clear ordering. */
  releaseResult(): void { this.retained = null; this.expandedScope=undefined; }

  /** Reset activation/failure intent at the beginning of cloud clear, before SDK teardown. */
  stopMode(): void { this.expandedScope=undefined; this.modeActive = false; this.failures = 0; }

  /** Manual retry or a successful complete load starts a fresh automatic-failure count. */
  resetFailures(): void { this.failures = 0; }

  /** Count only automatic failures with follow enabled; the UI owns paused presentation state. */
  recordIssue(automatic: boolean): boolean {
    const follow = this.dependencies.read().follow;
    if (automatic && follow) this.failures = (this.failures || 0) + 1;
    return automatic && follow && this.failures >= 3;
  }

  private stream?: {view:V; sequence:string|null; latest:string; busy:boolean; ready?:R;
    controller?:AbortController; attempted?:string; last?:string; direction?:number};
  private streaming=false;
  get committingStream(){return this.streaming;}
  private stopStream(){
    const s=this.stream;
    if(!s)return;
    this.stream=undefined;
    if(s.controller){s.controller.abort();this.dependencies.onStreaming?.(false);}
  }

  // A single transport and one replaceable destination. A completed prediction
  // is retained only until we need it or invalidate this playback generation.
  private advanceStream(imageId:string,view:V){
    const d=this.dependencies,sequence=d.readSequence().sequenceId;
    if(this.stream && (this.stream.view!==view || this.stream.sequence!==sequence))this.stopStream();
    if(!this.stream){
      if(this.followTimer)this.dependencies.cancelTimer(this.followTimer);
      this.followTimer=null;
      this.stream={view,sequence,latest:imageId,busy:false};
    }
    const s=this.stream;
    s.latest=imageId;
    if(s.busy)return;
    const valid=()=>{
      const a=d.read();
      return this.stream===s && a.view===view && !view.destroyed && !!view.map &&
        a.follow && !a.fullscreen && !a.paused && d.playing?.() &&
        d.readSequence().sequenceId===sequence && !!(this.modeActive || a.visible);
    };
    const run=async()=>{
      while(valid()){
        const a=d.read(),id=s.latest;
        if(a.imageId!==id)return;
        const frames=d.windowFor?.(id) ?? d.readSequence().complete ?? a.sequenceImages;
        const index=frames.findIndex(x=>String(x.id)===id);
        const last=s.last ?? this.retained?.imageId;
        const prior=last ? frames.findIndex(x=>String(x.id)===last) : -1;
        if(index>=0 && prior>=0 && prior!==index){
          const sign=Math.sign(index-prior);
          if(s.direction && s.direction!==sign){s.ready=undefined;s.attempted=undefined;}
          s.direction=sign;
        }
        s.last=id;
        const covered=(key:string)=>!!this.retained && d.covers!(this.retained,key);
        const need=!covered(id);
        let target=id;
        if(!need){
          if(s.ready || index<0 || !s.direction)return;
          const ahead=frames[index+3*s.direction] ?? frames[index+s.direction];
          if(!ahead || covered(String(ahead.id)))return;
          target=String(ahead.id);
        }
        if(s.ready){
          const result=d.anchor!(s.ready,id);
          // Keep a useful prediction through a hole between reconstructions.
          // Never apply it to the wrong frame, or retain it after passing it.
          if(!result && s.direction && index>=0){
            const lead=(frames.findIndex(x=>String(x.id)===s.ready!.imageId)-index)*s.direction;
            if(lead>0 && lead<=3 && frames[index+lead*s.direction])return;
          }
          s.ready=undefined;
          if(result && valid() && d.read().imageId===id){
            const signal=new AbortController().signal;
            this.streaming=true;
            try{
              d.onContext(id,frames);
              d.onResult(result,{imageId:id,view,automatic:true,forceDiscovery:false,
                scope:d.defaultScope,sequenceImages:frames,signal,
                current:()=>!!valid() && d.read().imageId===id,finishProgress:()=>{}});
            }finally{this.streaming=false;}
            await d.waitForMapEdits();
            if(id===s.latest)return;
            continue;
          }
        }
        if(s.attempted===target)return;
        s.attempted=target;
        const controller=s.controller=new AbortController();
        const deadline=d.schedule(()=>controller.abort(),90000);
        const session:PointCloudLoadSession<V>={imageId:target,view,automatic:true,forceDiscovery:false,
          scope:d.defaultScope,sequenceImages:frames,signal:controller.signal,
          current:()=>!!valid() && !controller.signal.aborted,finishProgress:()=>{}};
        d.onStreaming?.(true);
        try{
          const result=await d.loadTransport(session,frames,()=>{});
          if(!valid())return;
          if(result && !controller.signal.aborted)s.ready=result;
          else if(target===s.latest && d.read().imageId===target)d.onResult(null,session);
        }catch(error){
          if(valid() && target===s.latest && d.read().imageId===target)d.onError(error,session);
        }finally{
          d.cancelTimer(deadline);
          s.controller=undefined;
          if(this.stream===s)d.onStreaming?.(false);
        }
      }
    };
    s.busy=true;
    const prior=this.task;
    const task=Promise.resolve(prior).catch(()=>{}).then(run).catch(error=>{
      if(valid())console.warn('Point cloud streaming failed',error);
    });
    this.task=task;
    void task.finally(()=>{
      s.busy=false;
      if(this.task===task)this.task=null;
      if(valid() && s.latest!==s.last && d.read().imageId===s.latest)this.advanceStream(s.latest,view);
    });
  }

  settlePlayback(){
    if(!this.stream)return;
    this.stopStream();
    const a=this.dependencies.read();
    // A predicted reconstruction can carry the displayed ID after re-anchoring.
    // On pause compare the original acquisition as well as the displayed ID.
    const source=this.retained?.sourceImageId ?? this.retained?.imageId;
    if(a.imageId && a.follow && !a.paused && !a.fullscreen &&
       (this.retained?.imageId!==a.imageId || source!==a.imageId || (this.expandedScope && this.retained?.scope!==this.expandedScope)))
      this.onImage(a.imageId);
  }
  /** Stop speculative playback and delayed follow, leaving explicit loads alone. */
  cancelFollow(): void {
    this.stopStream();
    if (this.followTimer) this.dependencies.cancelTimer(this.followTimer);
    this.followTimer = null;
  }

  /** Preserve each host transition's cancellation scope rather than treating them as interchangeable.
   * Fullscreen/clear also invalidate queued starts. View transfer/clear release the
   * controller reference. Outstanding SDK work remains in the serialized task until
   * it settles; the request revision rejects stale progress, errors and commits.
   */
  cancel(reason: PointCloudCancellation): void {
    if (reason === 'clear') this.queueVersion = (this.queueVersion || 0) + 1;
    this.controller?.abort();
    if (reason === 'clear' || reason === 'view-transfer') this.controller = null;
    ++this.request;
    if (reason === 'fullscreen') this.queueVersion = (this.queueVersion || 0) + 1;
    this.cancelFollow();
  }

  /** Coalesce confirmed frame changes using the existing 250 ms follow delay.
   * Fullscreen updates the previous-image flag only. Browsing without follow closes
   * the cloud; an automatic pause leaves the current cloud and scheduling untouched.
   */
  onImage(imageId: string): void {
    const state = this.dependencies.read();
    if(!this.dependencies.playing?.() || state.fullscreen || state.paused || !state.follow)this.stopStream();
    const previous = !!this.retained && this.retained.imageId !== imageId;
    if (state.fullscreen) { this.dependencies.onPrevious(previous); return; }
    if (!this.modeActive && !state.visible && !state.loading) return;
    if (!state.follow) { this.dependencies.onCloseForBrowsing(); return; }
    this.dependencies.onPrevious(previous);
    if (state.paused) return;
    if(this.dependencies.playing?.() && this.dependencies.covers && this.dependencies.anchor &&
       state.view?.type==='3d' && (this.retained || this.modeActive)){
      this.advanceStream(imageId,state.view);
      return;
    }
    this.controller?.abort(); ++this.request;
    if (this.followTimer) this.dependencies.cancelTimer(this.followTimer);
    this.followTimer = this.dependencies.schedule(() => {
      this.followTimer = null;
      const live = this.dependencies.read();
      if (!live.fullscreen && !live.paused && live.follow && live.imageId === imageId && (this.modeActive || live.visible || live.loading)) void this.load(true,false,this.expandedScope);
    }, 250);
  }

  /** Serialize acquisitions, dropping obsolete queued starts and waiting for map edit settlement.
   * Abort the current transport before waiting. Native/worker work must settle;
   * a replacement is never allowed to overlap the previous map-edit barrier.
   */
  async load(automatic = false, forceDiscovery = false, scope = this.dependencies.defaultScope ?? 'street', source?: PointCloudLoadSession<V>['source']): Promise<void> {
    this.cancelFollow();
    const { imageId, view } = this.dependencies.read();
    const version = this.queueVersion = (this.queueVersion || 0) + 1;
    const previous = this.task;
    this.controller?.abort();
    if (previous) await previous.catch(() => {});
    const live = this.dependencies.read();
    if (version !== this.queueVersion || imageId !== live.imageId || view !== live.view) return;
    const task = (async () => { await this.perform(automatic, forceDiscovery, scope, source); await this.dependencies.waitForMapEdits(); })();
    this.task = task;
    try { await task; } finally { if (this.task === task) this.task = null; }
  }

  /** Own one 90-second request deadline through acquisition and the synchronous host commit.
   * Abort suppresses success/progress. Error reporting intentionally uses the old
   * revision/image/view guard without the abort test, so current timeouts are shown.
   */
  private async perform(automatic: boolean, forceDiscovery: boolean, scope: PointCloudScope, source?: PointCloudLoadSession<V>['source']): Promise<void> {
    const { view, imageId, sequenceImages } = this.dependencies.read();
    if (!view?.map || view.destroyed || !imageId) return;
    if (view.type !== '3d') { this.dependencies.onWrongView(); return; }
    this.controller?.abort();
    const controller = new AbortController(); this.controller = controller;
    const request = ++this.request;
    const relevant = () => {
      const live = this.dependencies.read();
      return request === this.request && live.imageId === imageId && live.view === view && !view.destroyed;
    };
    let progressEnabled = true;
    const session: PointCloudLoadSession<V> = {
      imageId, view, sequenceImages, automatic, forceDiscovery, ...(source ? { source } : {}), ...(scope !== 'street' ? { scope } : {}), signal: controller.signal,
      current: () => relevant() && !controller.signal.aborted && !!view.map,
      finishProgress: () => { progressEnabled = false; },
    };
    const deadline = this.dependencies.schedule(() => controller.abort(), 90000);
    this.modeActive = true;
    this.dependencies.onStart(scope);
    try {
      const sequence = this.dependencies.readSequence();
      let corridor = sequence.complete || sequenceImages;
      const needsSequence = scope === 'street' || scope === 'area';
      if (needsSequence && !sequence.complete && sequence.sequenceId) {
        try {
          const nearby = await this.dependencies.nearby(sequence.sequenceId, imageId, controller.signal);
          if (nearby.length) corridor = nearby;
        } catch (error) {
          if (!session.current()) return;
          this.dependencies.onContextError(error);
        }
      }
      if (!session.current()) return;
      if (needsSequence) this.dependencies.onContext(imageId, corridor);
      const result = await this.dependencies.loadTransport(session, corridor, status => {
        if (!progressEnabled || !session.current()) return;
        this.dependencies.onProgress(status, session);
      });
      if (!session.current()) return;
      this.dependencies.onResult(result, session);
    } catch (error) {
      if (relevant()) this.dependencies.onError(error, session);
    } finally {
      this.dependencies.cancelTimer(deadline);
      if (request === this.request) {
        this.controller = null;
        if (!view.destroyed && this.dependencies.read().view === view) this.dependencies.onFinish();
      }
    }
  }
}
