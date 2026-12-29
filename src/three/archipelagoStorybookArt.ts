import * as THREE from 'three';

export interface StorybookCliffColorParams {
  height: number;
  peakY: number;
  normalY: number;
  worldX: number;
  worldZ: number;
  sandHex: number;
  turfHex: number;
  stoneHex: number;
  cliffWarmHex?: number;
  strataBandHex?: number;
}

export interface DownsampledSilhouetteParams {
  islandId: string;
  centerX: number;
  centerZ: number;
  radius: number;
  peakY: number;
  sandHex: number;
  turfHex: number;
  stoneHex: number;
  silhouetteTintHex: number;
  sampleHeight: (wx: number, wz: number) => number;
  sampleShoreRadius: (dx: number, dz: number) => number;
  sectors?: number;
}

export type RidgeArchetype = 'whaleback' | 'mesa-bluff';

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const _cSand = new THREE.Color();
const _cWetSand = new THREE.Color();
const _cTurf = new THREE.Color();
const _cStone = new THREE.Color();
const _cCliff = new THREE.Color();
const _cStrata = new THREE.Color();
const _cSilTint = new THREE.Color();

/**
 * Direction A (Sunlit Painted Coastal Storybook) normal-driven layered cliff coloring.
 * Flat terraces stay sandy/green; steep slopes expose warm horizontal sedimentary strata
 * with subtle base AO darkening. Pure & zero-allocation after initialization.
 */
export function computeStorybookTerrainVertexColor(
  out: THREE.Color,
  params: StorybookCliffColorParams
): THREE.Color {
  const {
    height,
    peakY,
    normalY,
    worldX,
    worldZ,
    sandHex,
    turfHex,
    stoneHex,
    cliffWarmHex = 0xc99c6d,
    strataBandHex = 0xe8cfa8,
  } = params;

  const hNorm = Math.max(0, Math.min(1, height / Math.max(1, peakY)));
  const slope = 1 - Math.max(0, Math.min(1, normalY));

  _cSand.setHex(sandHex);
  _cWetSand.copy(_cSand).multiplyScalar(0.84);
  _cTurf.setHex(turfHex);
  _cStone.setHex(stoneHex);
  _cCliff.setHex(cliffWarmHex);
  _cStrata.setHex(strataBandHex);

  // Base cover by elevation (wet rim -> beach -> grassy terrace -> sunlit stone summit)
  if (height < 0.28) {
    out.copy(_cWetSand);
  } else if (height < 1.25) {
    out.copy(_cWetSand).lerp(_cSand, smoothstep(0.28, 0.85, height));
  } else if (height < 2.25) {
    out.copy(_cSand).lerp(_cTurf, smoothstep(1.15, 2.2, height));
  } else if (hNorm < 0.78) {
    out.copy(_cTurf).lerp(_cStone, smoothstep(0.45, 0.78, hNorm) * 0.22);
  } else {
    out.copy(_cTurf).lerp(_cStone, 0.22 + smoothstep(0.78, 0.96, hNorm) * 0.48);
  }

  // Slope-driven warm limestone cliffs + horizontal sedimentary bands
  const rockMask =
    smoothstep(0.16, 0.36, slope) * smoothstep(0.65, 1.55, height);
  if (rockMask > 0.001) {
    const warp =
      Math.sin(worldX * 0.085 + worldZ * 0.065) * 0.55 +
      Math.cos(worldX * 0.045 - worldZ * 0.09) * 0.35;
    const band = 0.5 + 0.5 * Math.sin(height * 3.15 + warp);
    const strataBlend = smoothstep(0.32, 0.82, band);
    _cCliff.lerp(_cStrata, strataBlend * 0.62);

    // Subtle base AO so cliff feet ground visually against the beach/village
    const baseAo = 0.84 + 0.16 * smoothstep(0.6, 4.2, height);
    _cCliff.multiplyScalar(baseAo);
    out.lerp(_cCliff, rockMask);
  }

  return out;
}

/** Match the detailed terrain's existing submerged skirt instead of inventing
 * a second shore outline. The canonical sampler returns zero outside the island. */
export function storybookVisualTerrainY(
  height: number,
  effectiveRadius: number,
  islandRadius: number
): number {
  const safeH = Number.isFinite(height) ? height : 0.2;
  const skirtStart = Math.max(0.5, islandRadius - 1.8);
  if (effectiveRadius < skirtStart) return safeH;
  const t = Math.min(1, (effectiveRadius - skirtStart) / Math.max(0.2, islandRadius - skirtStart + 1.2));
  return safeH * (1 - t) - 1.45 * t;
}

/**
 * Downsamples the actual terrain heightfield onto a low-poly polar disk.
 * Canonical shoreline radius and the detailed skirt preserve physical parity;
 * no giant cones or duplicated coastline formula. 24 sectors => 408 triangles.
 */
export function buildDownsampledIslandSilhouetteGeometry(
  params: DownsampledSilhouetteParams
): THREE.BufferGeometry {
  const {
    islandId,
    centerX,
    centerZ,
    radius,
    peakY,
    sandHex,
    turfHex,
    stoneHex,
    silhouetteTintHex,
    sampleHeight,
    sampleShoreRadius,
    sectors = 24,
  } = params;

  // Includes 0.44 so +Z sector directly samples canonical hill center.
  const ringFractions = [0.14, 0.28, 0.44, 0.58, 0.72, 0.85, 0.94, 1.0, 1.06];
  const ringCount = ringFractions.length;
  const vertCount = 1 + ringCount * sectors;
  const positions = new Float32Array(vertCount * 3);
  const heights = new Float32Array(vertCount);
  const indices: number[] = [];

  // Vertex 0: island center. Keep real engine heights (the engine may legitimately
  // return peakY + 0.8, rather than clipping a real plateau to the nominal peak).
  const centerH = storybookVisualTerrainY(sampleHeight(centerX, centerZ), 0, radius);
  positions[1] = centerH;
  heights[0] = centerH;

  let vIdx = 1;
  for (let r = 0; r < ringCount; r++) {
    const frac = ringFractions[r];
    for (let s = 0; s < sectors; s++) {
      const ang = (s / sectors) * Math.PI * 2;
      const dx = Math.cos(ang);
      const dz = Math.sin(ang);
      const shoreR = sampleShoreRadius(dx, dz);
      // Keep inner rings proportional to base radius so +Z * .44 hits hillCenter.
      // Outer rim follows the canonical scalloped shoreline.
      const dist = frac <= 0.85 ? Math.min(shoreR * 0.96, radius * frac) : shoreR * frac;
      const lx = dx * dist;
      const lz = dz * dist;
      const rawH = sampleHeight(centerX + lx, centerZ + lz);
      const safeH = Number.isFinite(rawH) ? rawH : 0.2;
      const finalY = storybookVisualTerrainY(safeH, dist / shoreR * radius, radius);

      positions[vIdx * 3] = lx;
      positions[vIdx * 3 + 1] = finalY;
      positions[vIdx * 3 + 2] = lz;
      heights[vIdx] = safeH;
      vIdx++;
    }
  }

  // Center fan (CCW looking from +Y -> outward +Y normals)
  for (let s = 0; s < sectors; s++) {
    const next = (s + 1) % sectors;
    indices.push(0, 1 + next, 1 + s);
  }
  // Concentric rings
  for (let r = 0; r < ringCount - 1; r++) {
    const rowA = 1 + r * sectors;
    const rowB = 1 + (r + 1) * sectors;
    for (let s = 0; s < sectors; s++) {
      const next = (s + 1) % sectors;
      indices.push(rowA + s, rowA + next, rowB + s);
      indices.push(rowA + next, rowB + next, rowB + s);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const norms = geo.attributes.normal as THREE.BufferAttribute;
  const colors = new Float32Array(vertCount * 3);
  const cOut = new THREE.Color();
  _cSilTint.setHex(silhouetteTintHex);

  for (let i = 0; i < vertCount; i++) {
    computeStorybookTerrainVertexColor(cOut, {
      height: heights[i],
      peakY,
      normalY: norms.getY(i),
      worldX: centerX + positions[i * 3],
      worldZ: centerZ + positions[i * 3 + 2],
      sandHex,
      turfHex,
      stoneHex,
      // Pilot is sunlit limestone; other existing island climates retain their
      // own stone palette instead of imposing warm rocks on snowy islands.
      ...(islandId !== 'compass-atoll' ? {cliffWarmHex: stoneHex, strataBandHex: sandHex} : {}),
    });
    // Mild aerial-tint cohesion with island silhouette palette while fog handles distance haze
    cOut.lerp(_cSilTint, 0.24);
    colors[i * 3] = cOut.r;
    colors[i * 3 + 1] = cOut.g;
    colors[i * 3 + 2] = cOut.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/**
 * Builds 1 of 2 smooth sculpted ridge archetypes for the distant outer mountain ring:
 * - 'whaleback': asymmetrical double-shouldered coastal ridge
 * - 'mesa-bluff': stepped stratified headland plateau
 * 7x4 grid => 56 triangles per instanced mesh, unit radius ~1.0, height ~[0..1.0],
 * skirt tucked to y=-0.08 so bases embed cleanly with zero floating gaps.
 */
export function buildSculptedRidgeArchetypeGeometry(
  archetype: RidgeArchetype,
  segW = 7,
  segD = 4
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(2.0, 1.5, segW, segD);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const vertCount = pos.count;
  const colors = new Float32Array(vertCount * 3);
  const cBase = new THREE.Color(0x526475);
  const cStrata = new THREE.Color(0xb8a389);
  const cWarm = new THREE.Color(0xd9c7ad);
  const cCrown = new THREE.Color(0x7c9689);
  const cMist = new THREE.Color(0xeef4f8);
  const cOut = new THREE.Color();

  for (let i = 0; i < vertCount; i++) {
    const x = pos.getX(i); // -1..1
    const z = pos.getZ(i); // -0.75..0.75
    const nx = x; // -1..1
    const nz = z / 0.75; // -1..1
    const edgeDist = Math.hypot(nx, nz);

    const isOuter = Math.abs(nx) >= 0.999 || Math.abs(nz) >= 0.999;
    let h = 0;
    if (!isOuter) {
      const radialFalloff = Math.max(0, 1 - smoothstep(0.18, 1.0, edgeDist));
      if (archetype === 'whaleback') {
        const mainShoulder = Math.exp(-((nx + 0.16) * (nx + 0.16)) * 2.8 - nz * nz * 2.1);
        const subShoulder =
          0.62 * Math.exp(-((nx - 0.34) * (nx - 0.34)) * 4.4 - (nz + 0.08) * (nz + 0.08) * 3.0);
        h = Math.min(1.0, (mainShoulder * 0.96 + subShoulder * 0.78) * (0.35 + 0.65 * radialFalloff));
      } else {
        // 'mesa-bluff': stepped coastal terrace plateau
        const broad = Math.exp(-(nx * nx) * 1.45 - (nz - 0.06) * (nz - 0.06) * 2.4);
        const raw = broad * (0.3 + 0.7 * radialFalloff);
        const plateau = smoothstep(0.24, 0.56, raw) * 0.62 + smoothstep(0.58, 0.86, raw) * 0.28;
        h = Math.min(0.92, plateau + Math.sin(nx * 3.2) * 0.04 * radialFalloff);
      }
      // Subtle organic bend in Z so ridges never look ruler-straight
      pos.setZ(i, z + Math.sin(nx * 2.4) * 0.08 * (1 - Math.abs(nz)));
    }
    const finalY = isOuter ? -0.08 : h;
    pos.setY(i, finalY);

    // Baked horizontal rock strata + coastal scrub + soft high mist cap
    const band = 0.5 + 0.5 * Math.sin(h * 11.5 + nx * 1.8);
    if (h < 0.2) {
      cOut.copy(cBase).lerp(cStrata, smoothstep(0.0, 0.2, h) * 0.55);
    } else if (h < 0.62) {
      cOut.copy(cStrata).lerp(cWarm, band * 0.55);
    } else if (h < 0.8) {
      cOut.copy(cStrata).lerp(cCrown, smoothstep(0.6, 0.78, h) * 0.75);
    } else {
      cOut.copy(cCrown).lerp(cMist, smoothstep(0.78, 0.96, h) * 0.72);
    }
    colors[i * 3] = cOut.r;
    colors[i * 3 + 1] = cOut.g;
    colors[i * 3 + 2] = cOut.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  // PlaneGeometry can cache its old bounds when used in another renderer;
  // recompute for reliable instanced culling.
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}
