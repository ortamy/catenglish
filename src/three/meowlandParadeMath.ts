export interface ParadeWrapParams {
  fovDeg: number;
  aspect: number;
  cameraZ: number;
  furthestWalkerPlaneZ?: number;
  catMargin?: number;
  minWrapLimit?: number;
}

export const PARADE_BRIDGE_SPANS: readonly [number, number][] = [
  [-11.3, -8.0],
  [8.0, 11.3],
];

/**
 * Computes the horizontal wrap half-extent so walking cats spawn and despawn
 * completely outside the active camera frustum on ultra-wide desktops and phones alike.
 */
export function computeParadeWrapLimit(params: ParadeWrapParams): number {
  const {
    fovDeg,
    aspect,
    cameraZ,
    furthestWalkerPlaneZ = 1.35,
    catMargin = 3.2,
    minWrapLimit = 12.5,
  } = params;

  const distZ = Math.max(1, cameraZ - furthestWalkerPlaneZ);
  const halfFovRad = ((fovDeg * Math.PI) / 180) * 0.5;
  const visibleHalfHeight = distZ * Math.tan(halfFovRad);
  const visibleHalfWidth = visibleHalfHeight * Math.max(1, aspect);

  return Math.max(minWrapLimit, visibleHalfWidth + catMargin);
}

/**
 * Wraps a walker coordinate seamlessly across [-wrapLimit, +wrapLimit].
 */
export function wrapParadeX(x: number, wrapLimit: number): number {
  const span = wrapLimit * 2;
  if (span <= 0) return 0;
  let next = x;
  while (next > wrapLimit) next -= span;
  while (next < -wrapLimit) next += span;
  return next;
}

/**
 * Deterministic ground elevation along the Cat Town coastal promenade and arched footbridges.
 */
export function getParadeGroundY(x: number): number {
  const baseY = 0.08;
  for (const [startX, endX] of PARADE_BRIDGE_SPANS) {
    if (x >= startX && x <= endX) {
      const t = (x - startX) / (endX - startX);
      return baseY + 0.085 * Math.sin(t * Math.PI);
    }
  }
  return baseY;
}
