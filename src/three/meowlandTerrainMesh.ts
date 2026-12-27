// Reallocate the existing 140×140 terrain quads toward the playable land.
// Far scenery remains coarse because the player never reaches it; the central
// mesh now more closely matches the continuous analytical collision terrain.
export const MAINLAND_TERRAIN_HALF_EXTENT = 140;
export const MAINLAND_TERRAIN_SEGMENTS = 140;
const CORE_GRID_HALF_EXTENT = 112;

export function mainlandTerrainCoordinate(value: number, playableHalfExtent: number): number {
  const magnitude = Math.abs(value);
  if (magnitude <= CORE_GRID_HALF_EXTENT) {
    return value * playableHalfExtent / CORE_GRID_HALF_EXTENT;
  }
  return Math.sign(value) * (playableHalfExtent +
    (magnitude - CORE_GRID_HALF_EXTENT) *
    (MAINLAND_TERRAIN_HALF_EXTENT - playableHalfExtent) /
    (MAINLAND_TERRAIN_HALF_EXTENT - CORE_GRID_HALF_EXTENT));
}

// Very subtle low-frequency, world-space grass/sand variation; no per-frame
// shader changes, extra textures, geometry or draw calls.
export function mainlandTerrainTint(x: number, z: number): number {
  return 1 + 0.018 * Math.sin(x * 1.1 + z * 0.73) + 0.012 * Math.cos(x * 0.39 - z * 0.82);
}
