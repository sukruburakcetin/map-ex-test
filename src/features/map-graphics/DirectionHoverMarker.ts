/** Ground-aligned static navigation target and bearing cone. */
export interface DirectionMarkerGraphic { symbol: any; geometry?: any; visible?: boolean; }
export interface DirectionMarkerView<G> {
 type: string;
 graphics: { add(graphic: G): unknown; remove(graphic: G): unknown };
}
export interface DirectionMarkerMinimap<G> {
 graphics: { forEach(callback: (graphic: G) => void): void; indexOf(graphic: G): number; reorder(graphic: G, index: number): unknown };
 add(graphic: G): unknown; remove(graphic: G): unknown;
}
interface GroundMarker {
 showMarker(view: any, lon: number, lat: number, color: any, imageId: string): void;
 show?(view: any, lon: number, lat: number, heading: number, metres: number, spread: number): void;
 hideCone?(): void;
 clear(): void;
}
export interface DirectionMarkerHost<G> {
 getView(): DirectionMarkerView<G> | null | undefined;
 getMinimap(): DirectionMarkerMinimap<G> | null;
 minimapCone?(lon: number, lat: number, heading: number): unknown;
 createGraphic(properties: any): G;
 createGroundMarker?(presented: (visible: boolean) => void): GroundMarker;
}
export class DirectionHoverMarker<G extends DirectionMarkerGraphic> {
 graphic: G | null = null;
 private view: DirectionMarkerView<G> | null = null;
 private minimap: DirectionMarkerMinimap<G> | null = null;
 private minimapGraphic: G | null = null;
 private target: {lon: number; lat: number; bearing?: number} | null = null;
 private miniCone: G | null = null;
 private ground: GroundMarker | null = null;
 constructor(private readonly host: DirectionMarkerHost<G>) {}
 draw(view: DirectionMarkerView<G>, image: {id: string; lon: number; lat: number; bearing?: number}): void {
  const geometry={type:'point',longitude:image.lon,latitude:image.lat,spatialReference:{wkid:4326}};
  const symbol=view.type==='3d'?{
   type:'point-3d',symbolLayers:[{type:'icon',resource:{primitive:'circle'},material:{color:[255,193,7,1]},size:12,
    outline:{color:'white',size:2},occludedVisibility:{mode:'visible'}}]
  }:{type:'simple-marker',style:'circle',color:[255,193,7,1],size:12,outline:{color:'white',width:2}};
  // Reposition the existing target without rebuilding its Graphic or display owner.
  if(this.view===view && this.graphic){
   this.graphic.geometry=geometry;
   this.target=image; this.syncMinimap();
   this.showGroundTarget(view,image);
   return;
  }
  this.clear();this.view=view;
  const graphic=this.host.createGraphic({geometry,symbol});
  this.graphic=graphic;view.graphics.add(graphic);
  this.target=image; this.syncMinimap();
  // Keep the static native marker until the screen overlay has a valid anchor.
  try {
   this.ground=this.host.createGroundMarker?.(presented=>{if(this.graphic===graphic)graphic.visible=!presented})||null;
   this.showGroundTarget(view,image);
  } catch {this.ground?.clear();this.ground=null;graphic.visible=true;}
 }
 detachMinimap(): void {
  if(this.minimapGraphic)this.minimap?.remove(this.minimapGraphic);
  if(this.miniCone)this.minimap?.remove(this.miniCone);
  this.minimapGraphic=null;this.miniCone=null;this.minimap=null;
 }
 syncMinimap(): void {
  const layer=this.host.getMinimap(), image=this.target;
  if(layer!==this.minimap)this.detachMinimap();
  if(!layer || !image || !this.graphic)return;
  this.minimap=layer;
  if(!this.minimapGraphic){
   this.minimapGraphic=this.host.createGraphic({geometry:this.graphic.geometry,symbol:{
    type:'simple-marker',style:'circle',color:[255,193,7,1],size:12,outline:{color:'white',width:2}}});
   layer.add(this.minimapGraphic);
  }else this.minimapGraphic.geometry=this.graphic.geometry;
  const cone=Number.isFinite(image.bearing)
   ? this.host.minimapCone?.(image.lon,image.lat,((image.bearing!%360)+360)%360) : undefined;
  if(!cone){
   if(this.miniCone)layer.remove(this.miniCone);
   this.miniCone=null;
  }else if(this.miniCone)this.miniCone.geometry=cone;
  else{
   this.miniCone=this.host.createGraphic({geometry:cone,symbol:{type:'simple-fill',
    color:[255,179,0,.55],outline:{color:'#ff9800',width:1}}});
   layer.add(this.miniCone);
   // Keep both disks above the hover fan, including when the targets are close.
   let first=layer.graphics.indexOf(this.minimapGraphic);
   layer.graphics.forEach(g=>{if(g.symbol?.type==='simple-marker')first=Math.min(first,layer.graphics.indexOf(g));});
   layer.graphics.reorder(this.miniCone,first);
  }
 }
 private showGroundTarget(view: DirectionMarkerView<G>, image: {id: string; lon: number; lat: number; bearing?: number}): void {
  this.ground?.showMarker(view,image.lon,image.lat,[255,193,7,1],image.id);
  if(Number.isFinite(image.bearing)) this.ground?.show?.(view,image.lon,image.lat,((image.bearing!%360)+360)%360,6,50);
  else this.ground?.hideCone?.();
 }
 clear(): void {
  this.ground?.clear();this.ground=null;
  if(this.graphic)this.view?.graphics.remove(this.graphic);
  this.detachMinimap();this.target=null;this.graphic=null;this.view=null;
 }
}
