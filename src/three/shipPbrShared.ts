import { createFerryPbrTextureBundle, type FerryPbrTextureBundle } from './ferryPbrTextures.ts';

let sharedBundle: FerryPbrTextureBundle | null = null;
let refCount = 0;

/**
 * Ref-counted shared procedural PBR texture bundle reused across all non-ferry
 * Meowland ships (`brig`, `caravel`, `skiff`, `derelict`). Keeps GPU texture
 * memory tiny while disposing deterministically when the last ship unmounts.
 */
export function acquireSharedShipPbr(): FerryPbrTextureBundle {
  if (!sharedBundle) {
    sharedBundle = createFerryPbrTextureBundle();
  }
  refCount += 1;
  return sharedBundle;
}

export function releaseSharedShipPbr(): void {
  if (refCount <= 0) return;
  refCount -= 1;
  if (refCount === 0 && sharedBundle) {
    sharedBundle.dispose();
    sharedBundle = null;
  }
}
