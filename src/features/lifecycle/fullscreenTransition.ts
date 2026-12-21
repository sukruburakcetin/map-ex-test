interface ImageLocation {
  lon: number;
  lat: number;
}

interface TransitionViewer {
  getBearing(): Promise<number>;
  getCenter(): Promise<number[]>;
  getImage(): Promise<{ id: string }>;
  remove(): void;
}

interface FullscreenTransitionHost<View> {
  isCurrent(): boolean;
  readonly fullscreen: boolean;
  readonly imageId: string | null;
  imageLocation(imageId: string): ImageLocation | undefined;
  readonly container: HTMLElement | null;
  readonly minimapOpen: boolean;
  readonly mapView: View | undefined;
  bearing: number;
  viewer: TransitionViewer | null;
  prepareEntry(): void;
  clearMapFeedback(): void;
  destroyMinimap(): void;
  detachViewerTools(): void;
  commitLayout(fullscreen: boolean, restore: () => Promise<void>): void;
  createViewer(container: HTMLElement, imageId: string): void;
  bindViewer(): void;
  restoreMapFeedback(location: ImageLocation, bearing: number): void;
  restoreViewerTools(imageId: string, center?: [number, number]): void;
  createMinimap(): void;
  centerMap(view: View, location: ImageLocation): PromiseLike<unknown>;
  reportMapCentered(location: ImageLocation): void;
  finishExit(): void;
}

const wait = (milliseconds: number) => new Promise<void>(resolve => setTimeout(resolve, milliseconds));

async function readCenter(viewer: TransitionViewer, imageId: string): Promise<[number, number] | undefined> {
  try {
    const [image, [x, y]] = await Promise.all([viewer.getImage(), viewer.getCenter()]);
    if (String(image.id) === imageId && Number.isFinite(x) && Number.isFinite(y)) return [x, y];
  } catch {
    // The viewer may not have a confirmed image yet.
  }
}

/** Move between the embedded and portal mounts using the existing viewer recreation path. */
export async function transitionFullscreen<View>(host: FullscreenTransitionHost<View>): Promise<void> {
  const entering = !host.fullscreen;
  if (entering) host.prepareEntry();

  let bearing = host.bearing || 0;
  const outgoing = host.viewer;
  // A superseding transition owns its own cleanup. If only the viewer
  // changed, the existing fullscreen layout still needs its minimap.
  const interrupted = () => {
    if (!entering && host.isCurrent() && host.fullscreen) host.createMinimap();
  };
  host.clearMapFeedback();

  if (!entering && host.minimapOpen) {
    host.destroyMinimap();
    await wait(200);
  }

  if (!host.isCurrent() || host.viewer !== outgoing) return interrupted();
  // Playback can advance during the minimap shutdown delay.
  const imageId = host.imageId;
  const location = imageId ? host.imageLocation(imageId) : undefined;
  let center: [number, number] | undefined;
  const ownsOutgoing = () => host.isCurrent() && host.viewer === outgoing && host.imageId === imageId;
  if (outgoing) {
    try {
      const [value, pose] = await Promise.all([
        outgoing.getBearing().catch(() => undefined),
        imageId ? readCenter(outgoing, imageId) : undefined,
      ]);
      if (!ownsOutgoing()) return interrupted();
      if (typeof value === 'number' && Number.isFinite(value)) {
        bearing = value;
        host.bearing = value;
      }
      center = pose;

      host.detachViewerTools();
      outgoing.remove();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if ((error as { name?: string }).name !== 'CancelMapillaryError' && !message.includes('aborted')) {
        console.warn('Error removing viewer:', error);
      }
    }
    if (host.viewer !== outgoing) return interrupted();
    host.viewer = null;
    await wait(100);
    if (!host.isCurrent() || host.viewer || host.imageId !== imageId) return interrupted();
  }

  // React owns this callback. The toggle promise completes after scheduling it.
  host.commitLayout(entering, async () => {
    await wait(50);
    if (!host.isCurrent() || host.fullscreen !== entering) return;
    // The minimap belongs to the layout even if a cold-start selection
    // has already supplied a viewer or is still resolving its image.
    if (entering) {
      setTimeout(() => {
        if (host.isCurrent() && host.fullscreen) host.createMinimap();
      }, 300);
    }
    const container = host.container;
    if (container && imageId && host.imageId === imageId && !host.viewer) {
      host.createViewer(container, imageId);
      const replacement = host.viewer;
      const ownsLayout = () => host.isCurrent() && host.viewer === replacement && host.fullscreen === entering;
      host.bearing = bearing;
      host.bindViewer();
      if (location) host.restoreMapFeedback(location, bearing);
      host.restoreViewerTools(imageId, center);

      const view = host.fullscreen ? undefined : host.mapView;
      if (view && location) {
        await wait(200);
        const canCenter = () => ownsLayout() && host.imageId === imageId && host.mapView === view;
        if (canCenter()) {
          await host.centerMap(view, location);
          if (canCenter()) host.reportMapCentered(location);
        }
      }
    }
    if (host.isCurrent() && !host.fullscreen) host.finishExit();
  });
}
