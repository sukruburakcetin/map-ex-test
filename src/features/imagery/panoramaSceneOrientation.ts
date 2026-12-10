/** A Mapillary render view matrix uses a column-major ENU basis. The
 * camera's forward vector is the negative third row of its rotation.
 */
export function panoramaSceneHeading(matrix: ArrayLike<number>): number | null {
  const east = -matrix[2], north = -matrix[6];
  const horizontal = Math.hypot(east, north);
  if (!Number.isFinite(horizontal) || horizontal < 0.01) return null;
  return (Math.atan2(east, north) * 180 / Math.PI + 360) % 360;
}

export function sceneHeadingChanged(current: number, next: number): boolean {
  return Math.abs((next - current + 540) % 360 - 180) >= 0.5;
}

/** Rotate the camera-to-anchor offset with the view, keeping the anchor at the
 * same camera-space coordinates and at a constant distance from the camera.
 */
export function panoramaOrbitOffset(
  offset: readonly number[],
  current: { heading: number; tilt: number },
  next: { heading: number; tilt: number },
) {
  const radians = Math.PI / 180;
  const yaw = (next.heading - current.heading) * radians;
  const pitch = (next.tilt - current.tilt) * radians;
  const heading = next.heading * radians;
  const east = offset[0] * Math.cos(yaw) + offset[1] * Math.sin(yaw);
  const north = offset[1] * Math.cos(yaw) - offset[0] * Math.sin(yaw);
  const right = east * Math.cos(heading) - north * Math.sin(heading);
  const forward = east * Math.sin(heading) + north * Math.cos(heading);
  const pitchedForward = forward * Math.cos(pitch) - offset[2] * Math.sin(pitch);
  return {
    x: right * Math.cos(heading) + pitchedForward * Math.sin(heading),
    y: pitchedForward * Math.cos(heading) - right * Math.sin(heading),
    z: forward * Math.sin(pitch) + offset[2] * Math.cos(pitch),
  };
}

/** Lightly mirror pitch while leaving the scene's chosen tilt as the neutral position. */
export function briefPanoramaTilt(up: number, horizontal: number, baselinePitch: number, baselineTilt: number): number {
  const pitch = Math.atan2(up, horizontal) * 180 / Math.PI;
  const offset = Math.max(-10, Math.min(10, (pitch - baselinePitch) * 0.35));
  return Math.max(0, Math.min(180, baselineTilt + offset));
}
