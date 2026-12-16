/** Last-pointer bookkeeping only. Share a single cancellable replay between readiness and interrupted navigation. */
export interface HoverPointerSnapshot { x:number; y:number; native?:{clientX?:number;clientY?:number;buttons?:number;pointerType?:string;timeStamp?:number} }
type Timer=ReturnType<typeof setTimeout>;
export class CoverageHoverResume {
 report?: (event: string) => void;
 private point:HoverPointerSnapshot|null=null;
 private sampleTime = NaN;
 private slowMs = 0;
 private version=0;
 private lastReady:number|null=null;
 private timer:Timer|null=null;
 private disposed=false;
 constructor(private readonly view:unknown,
  private readonly canReplay:(revision:number,point:HoverPointerSnapshot)=>boolean,
  private readonly replay:(point:HoverPointerSnapshot)=>void,
  private readonly clock:{request(callback:()=>void):Timer;cancel(timer:Timer):void}={request:callback=>setTimeout(callback,0),cancel:timer=>clearTimeout(timer)}){}
 /** Use only consecutive physical mouse events. Replays omit the native timestamp. */
 move(point:HoverPointerSnapshot, measure = false):number | undefined {
  if(this.disposed)return;
  const previous = this.point, priorTime = this.sampleTime, priorSlow = this.slowMs;
  this.leave();
  if(!Number.isFinite(point.x)||!Number.isFinite(point.y))return;
  this.point={x:point.x,y:point.y,native:point.native?{clientX:point.native.clientX,clientY:point.native.clientY,buttons:point.native.buttons}:undefined};
  const native = point.native;
  if (!measure || native?.pointerType !== 'mouse' || native.buttons ||
      typeof native.timeStamp !== 'number' || !Number.isFinite(native.timeStamp)) return;
  this.sampleTime = native.timeStamp;
  const dt = this.sampleTime - priorTime;
  if (!previous || !(dt > 0 && dt <= 80)) return;
  const distance2 = (point.x - previous.x) ** 2 + (point.y - previous.y) ** 2;
  // CSS pixels per millisecond. A single brief deceleration is insufficient.
  if (distance2 >= (0.8 * dt) ** 2) return 200;
  if (distance2 <= (0.12 * dt) ** 2) {
    this.slowMs = priorSlow + dt;
    if (priorSlow > 0 && this.slowMs >= 32) return 70;
  } else if (distance2 > (0.45 * dt) ** 2) {
    return;
  }
  return 120;
 }
 ready(view:unknown,revision:number):void {
  if(this.disposed||view!==this.view||(this.lastReady!==null&&revision<=this.lastReady))return;
  this.lastReady=revision;
  this.schedule(revision);
 }
 /** The dispatcher consumes one suspension per settle. A pending refresh owns its own replay. */
 settled(view:unknown,revision:number):void {
  if(this.disposed||view!==this.view||revision!==this.lastReady||this.timer!==null)return;
  this.schedule(revision);
 }
 private schedule(revision:number):void {
  if(this.timer!==null){this.clock.cancel(this.timer);this.report?.('hoverReplayCancelled');}
  this.timer=null;
  const point=this.point,version=this.version;
  if(!point)return;
  this.report?.('hoverReplayQueued');
  this.timer=this.clock.request(()=>{
   this.timer=null;
   if(this.disposed||version!==this.version||!this.canReplay(revision,point)){
    this.report?.('hoverReplayBlocked');
    return;
   }
   this.report?.('hoverReplayDispatched');
   this.replay(point);
  });
 }
 leave():void {this.sampleTime=NaN;this.slowMs=0;++this.version;this.point=null;if(this.timer!==null){this.clock.cancel(this.timer);this.report?.('hoverReplayCancelled');}this.timer=null;}
 dispose():void {this.leave();this.disposed=true;}
}