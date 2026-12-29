import * as THREE from 'three';
import {
  isIslandCoordProtected,
  type IslandDressingLayout,
} from '../engine/archipelagoDressingLayout';
import {
  getArchipelagoCoastSeed,
  type ArchipelagoIslandSpec,
} from '../engine/meowlandArchipelagoEngine';
import {
  resolveScaledCount,
  resolveSpawnRadiusScale,
  shouldCastKeyPropShadow,
  shouldCastSmallFoliageShadow,
  type MeowlandQualityTier,
} from '../engine/meowlandQualityEngine';
import {
  buildBiomeHeroLandmarkExtras,
  buildDesertCactusOrScrubGroup,
  buildCrystalClusterGroup,
  buildFenceSegmentGroup,
  buildHangingVineCurtainGroup,
  buildStoneStatueGroup,
  type ArtAssetTracker,
} from './meowlandArtCore';
import { batchStaticMeshesByMaterial } from './staticMeshBatcher';

export interface BiomeDressingMats {
  stoneMat: THREE.Material;
  cliffRockMat: THREE.Material;
  woodMat: THREE.Material;
  darkWoodMat: THREE.Material;
  ropeMat: THREE.Material;
  brassMat: THREE.Material;
  accentMat: THREE.Material;
  beaconGlowMat: THREE.Material;
  foliageMat: THREE.Material;
  foliageAltMat: THREE.Material;
  snowMat: THREE.Material;
  iceMat: THREE.Material;
}

const biomeWindTimeUniform = { value: 0 };
const biomeWindStrengthUniform = { value: 1.0 };

export function updateBiomeFoliageWind(elapsed: number, reduced: boolean): void {
  biomeWindStrengthUniform.value = reduced ? 0.0 : 1.0;
  if (!reduced) {
    biomeWindTimeUniform.value = elapsed;
  }
}

function attachBiomeWind(
  mat: THREE.MeshStandardMaterial,
  amp: number,
  freq: number
): THREE.MeshStandardMaterial {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = biomeWindTimeUniform;
    shader.uniforms.uWindStrength = biomeWindStrengthUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uTime;\nuniform float uWindStrength;'
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float bWindH = max(0.0, position.y);
        float bWindPhase = 0.0;
        #ifdef USE_INSTANCING
          bWindPhase = instanceMatrix[3].x * 0.33 + instanceMatrix[3].z * 0.27;
        #endif
        float bWindSway = sin(uTime * ${freq.toFixed(2)} + bWindPhase) * ${amp.toFixed(3)} * bWindH * uWindStrength;
        transformed.x += bWindSway;
        transformed.z += bWindSway * 0.42;`
      );
  };
  return mat;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createShoreRibbonAlphaTexture(): THREE.Texture {
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 180]), 1, 1);
    tex.needsUpdate = true;
    return tex;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 32);
    grad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    grad.addColorStop(0.28, 'rgba(255,255,255,0.85)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.82, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createPierWaterContactTexture(): THREE.Texture {
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array([32, 74, 92, 128]), 1, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Soft outer surf glow around pier perimeter
    const foamGrad = ctx.createRadialGradient(64, 64, 24, 64, 64, 62);
    foamGrad.addColorStop(0.0, 'rgba(230, 250, 255, 0.0)');
    foamGrad.addColorStop(0.68, 'rgba(230, 250, 255, 0.42)');
    foamGrad.addColorStop(0.88, 'rgba(230, 250, 255, 0.18)');
    foamGrad.addColorStop(1.0, 'rgba(230, 250, 255, 0.0)');
    ctx.fillStyle = foamGrad;
    ctx.fillRect(0, 0, 128, 128);

    // Soft slate-teal underside contact shadow directly under timber pier (never black)
    const shadowGrad = ctx.createRadialGradient(64, 64, 6, 64, 64, 48);
    shadowGrad.addColorStop(0.0, 'rgba(18, 56, 74, 0.44)');
    shadowGrad.addColorStop(0.65, 'rgba(22, 66, 86, 0.24)');
    shadowGrad.addColorStop(1.0, 'rgba(22, 66, 86, 0.0)');
    ctx.fillStyle = shadowGrad;
    ctx.fillRect(14, 6, 100, 116);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Merges a list of non-indexed BufferGeometries into one single draw-call geometry.
 */
function mergeSimpleGeometries(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = parts.map((p) => (p.index ? p.toNonIndexed() : p));
  let totalVerts = 0;
  for (const g of nonIndexed) {
    totalVerts += g.attributes.position.count;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  let offset = 0;
  for (const g of nonIndexed) {
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    positions.set(pos.array as Float32Array, offset * 3);
    if (norm) {
      normals.set(norm.array as Float32Array, offset * 3);
    }
    offset += pos.count;
    if (g !== parts[nonIndexed.indexOf(g)]) {
      g.dispose();
    }
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return merged;
}

/**
 * Adds unique per-island architectural dressing (fences, guardian statues,
 * courtyard hero landmarks, biome meso accents, hanging vine curtains) and
 * 6 instanced ground/flora layers (dual-blade grass, ferns, wildflowers,
 * pebbles, driftwood logs, terrain ground patches) while honoring all protected
 * paths, spawns, camera sightlines, buildings, NPCs, puzzles, and traps.
 */
export function buildBiomeDressingLayers(params: {
  island: ArchipelagoIslandSpec;
  layout: IslandDressingLayout;
  terrainFn: (x: number, z: number) => number;
  group: THREE.Group;
  tracker: ArtAssetTracker;
  mats: BiomeDressingMats;
  qualityTier?: MeowlandQualityTier;
}): number {
  const { island, layout, terrainFn, group, tracker, mats, qualityTier = 'balanced' } = params;
  const cx = island.center.x;
  const cz = island.center.z;
  const profile = layout.floraProfile;
  const scaledGrassCount = resolveScaledCount(profile.grassCount, qualityTier, 8);
  const scaledFernCount = resolveScaledCount(profile.fernCount, qualityTier, 6);
  const scaledFlowerCount = resolveScaledCount(profile.flowerCount, qualityTier, 6);
  const scaledPebbleCount = resolveScaledCount(profile.pebbleCount, qualityTier, 6);
  const scaledDriftwoodCount = resolveScaledCount(profile.driftwoodCount, qualityTier, 4);
  const scaledPatchCount = resolveScaledCount(profile.groundPatchCount, qualityTier, 6);
  const castSmallShadows = shouldCastSmallFoliageShadow(qualityTier);
  const castKeyShadows = shouldCastKeyPropShadow(qualityTier);
  const spawnRadiusScale = resolveSpawnRadiusScale(qualityTier);
  const effectiveMaxRadius = Math.max(12, island.radius * spawnRadiusScale);
  const rand = mulberry32(profile.seed ^ 0x51a7b3);
  let addedCount = 0;

  const isNorthern = island.climate === 'northern';
  const isDesert = island.climate === 'desert';
  const isAurora = island.climate === 'aurora';
  const isMist = island.climate === 'mist';

  // --- 1. Fences ---
  for (const fn of layout.fences) {
    const wy = terrainFn(fn.x, fn.z) - 0.08;
    if (wy < 0.25) continue;
    const fence = buildFenceSegmentGroup(
      fn.length,
      mats.woodMat,
      mats.darkWoodMat,
      mats.ropeMat,
      tracker
    );
    fence.position.set(fn.x, wy, fn.z);
    fence.rotation.y = fn.yaw;
    group.add(fence);
    addedCount += 1;
  }

  // --- 2. Mossy Guardian Statues ---
  for (const st of layout.statues) {
    const wy = terrainFn(st.x, st.z) - 0.08;
    if (wy < 0.35) continue;
    const statue = buildStoneStatueGroup(
      st.scale,
      mats.stoneMat,
      isNorthern ? mats.snowMat : mats.foliageMat,
      mats.beaconGlowMat,
      tracker
    );
    statue.position.set(st.x, wy, st.z);
    statue.rotation.y = st.yaw;
    group.add(statue);
    addedCount += 1;
  }

  // --- 3. Hero Courtyard Monument + Biome-Specific Meso Props ---
  const cactusMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b8f4d, roughness: 0.78 })
  );
  const cactusBloomMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 })
  );
  const crystalMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: isAurora ? 0xc084fc : isMist ? 0x7dd3fc : 0xbae6fd,
      emissive: island.beaconColorHex,
      emissiveIntensity: 0.42,
      roughness: 0.2,
      metalness: 0.28,
    })
  );

  for (let i = 0; i < layout.heroProps.length; i++) {
    const hp = layout.heroProps[i];
    const wy = terrainFn(hp.x, hp.z) - 0.1;
    if (wy < 0.25) continue;

    let propGroup: THREE.Group;
    if (hp.kind === 'hero-landmark') {
      propGroup = buildBiomeHeroLandmarkExtras(
        island.id,
        mats.stoneMat,
        mats.woodMat,
        mats.darkWoodMat,
        mats.brassMat,
        mats.accentMat,
        mats.beaconGlowMat,
        tracker
      );
    } else if (hp.kind === 'cactus') {
      propGroup = buildDesertCactusOrScrubGroup(
        hp.scale,
        profile.seed + i * 97,
        cactusMat,
        mats.darkWoodMat,
        cactusBloomMat,
        tracker
      );
    } else if (hp.kind === 'crystal') {
      propGroup = buildCrystalClusterGroup(
        hp.scale,
        profile.seed + i * 113,
        crystalMat,
        mats.cliffRockMat,
        tracker
      );
    } else if (hp.kind === 'urn') {
      propGroup = new THREE.Group();
      const base = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.65 * hp.scale, 0.78 * hp.scale, 0.26, 10)),
        mats.stoneMat
      );
      base.position.y = 0.13;
      const urn = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.4 * hp.scale, 0.25 * hp.scale, 0.78 * hp.scale, 10)),
        mats.accentMat
      );
      urn.position.y = 0.62 * hp.scale;
      urn.castShadow = true;
      const shrub = new THREE.Mesh(
        tracker.trackGeo(new THREE.DodecahedronGeometry(0.42 * hp.scale, 1)),
        mats.foliageMat
      );
      shrub.position.y = 1.15 * hp.scale;
      propGroup.add(base, urn, shrub);
    } else if (hp.kind === 'lantern-shrine') {
      propGroup = new THREE.Group();
      const plinth = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(0.75 * hp.scale, 0.68 * hp.scale, 0.75 * hp.scale)),
        mats.stoneMat
      );
      plinth.position.y = 0.34 * hp.scale;
      const chamber = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(0.44 * hp.scale, 0.44 * hp.scale, 0.44 * hp.scale)),
        mats.beaconGlowMat
      );
      chamber.position.y = 0.88 * hp.scale;
      const roof = new THREE.Mesh(
        tracker.trackGeo(new THREE.ConeGeometry(0.65 * hp.scale, 0.45 * hp.scale, 4)),
        mats.accentMat
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 1.28 * hp.scale;
      propGroup.add(plinth, chamber, roof);
    } else {
      // driftwood-rack
      propGroup = new THREE.Group();
      for (const sx of [-0.55, 0.55]) {
        const post = new THREE.Mesh(
          tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 1.35 * hp.scale, 7)),
          mats.darkWoodMat
        );
        post.position.set(sx * hp.scale, 0.65 * hp.scale, 0);
        post.castShadow = true;
        propGroup.add(post);
      }
      const bar = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.07, 0.08, 1.45 * hp.scale, 7)),
        mats.woodMat
      );
      bar.rotation.z = Math.PI / 2;
      bar.position.y = 1.22 * hp.scale;
      const buoy = new THREE.Mesh(
        tracker.trackGeo(new THREE.SphereGeometry(0.24 * hp.scale, 8, 6)),
        mats.accentMat
      );
      buoy.position.set(0, 0.88 * hp.scale, 0.08);
      propGroup.add(bar, buoy);
    }

    propGroup.position.set(hp.x, wy, hp.z);
    propGroup.rotation.y = hp.yaw;
    group.add(propGroup);
    addedCount += 1;
  }

  // --- 4. Hanging Vine Curtains on Sea-Arch Islet & Hilltop Pergola Flanks ---
  if (profile.vineCurtainCount > 0) {
    const staticVineGroup = new THREE.Group();
    staticVineGroup.name = `${island.id}_StaticVineCurtains`;
    const vineMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3b6e3c, roughness: 0.85 })
    );
    const blossomMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: profile.floraPalette[0] ?? 0xf9a8d4,
        roughness: 0.6,
      })
    );
    const archIslet = layout.horizonIslets[0];
    const archCurtain = buildHangingVineCurtainGroup(
      8.2,
      3.8,
      vineMat,
      mats.foliageMat,
      blossomMat,
      profile.seed + 19,
      tracker
    );
    archCurtain.position.set(archIslet.x, 9.2, archIslet.z - 2.9);
    staticVineGroup.add(archCurtain);
    addedCount += 1;

    // Additional vine curtains hanging from beacon hilltop pergola / arches
    const extraCount = Math.min(4, profile.vineCurtainCount - 1);
    for (let v = 0; v < extraCount; v++) {
      const ang = (v / Math.max(1, extraCount)) * Math.PI * 2 + 0.45;
      const vx = island.beaconPos.x + Math.cos(ang) * 3.15;
      const vz = island.beaconPos.z + Math.sin(ang) * 3.15;
      const vy = terrainFn(vx, vz) + 3.25;
      const curtain = buildHangingVineCurtainGroup(
        2.1,
        1.75,
        vineMat,
        mats.foliageAltMat,
        v % 2 === 0 ? blossomMat : null,
        profile.seed + 300 + v * 41,
        tracker
      );
      curtain.position.set(vx, vy, vz);
      curtain.rotation.y = -ang + Math.PI / 2;
      staticVineGroup.add(curtain);
      addedCount += 1;
    }
    const batch = batchStaticMeshesByMaterial(staticVineGroup);
    batch.createdGeos.forEach(g => tracker.trackGeo(g));
    group.add(staticVineGroup);
  }

  // --- 5. Six Deterministic InstancedMesh Micro-Dressing Layers ---
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  const pickProtectedFreePoint = (minRad: number, maxRad: number, minY: number, maxY: number) => {
    const cappedMax = Math.max(minRad + 1, Math.min(maxRad, effectiveMaxRadius - 2.5));
    for (let attempt = 0; attempt < 6; attempt++) {
      const a = rand() * Math.PI * 2;
      const r = minRad + rand() * (cappedMax - minRad);
      const wx = cx + Math.cos(a) * r;
      const wz = cz + Math.sin(a) * r;
      if (isIslandCoordProtected(island, wx, wz, 0.25)) continue;
      const wy = terrainFn(wx, wz);
      if (wy < minY || wy > maxY) continue;
      return { wx, wy, wz };
    }
    return null;
  };

  // Curated slope, stair-flank, and pier-approach shoulder anchors for organic clumping
  const pathFloraAnchors: Array<{ wx: number; wz: number }> = [];
  for (const rw of layout.retainingWalls) {
    pathFloraAnchors.push(
      { wx: rw.x - 1.9, wz: rw.z - 1.4 },
      { wx: rw.x + 1.9, wz: rw.z - 1.2 },
      { wx: rw.x, wz: rw.z + 1.55 }
    );
  }
  const pathMinZ = Math.min(island.pierEndZ, island.center.z - 25.5 * layout.scaleR);
  const pathMaxZ = Math.max(island.pierEndZ, island.center.z - 25.5 * layout.scaleR);
  for (let s = 0; s < 5; s++) {
    const pz = pathMinZ + ((s + 0.5) / 5) * Math.max(4, pathMaxZ - pathMinZ);
    pathFloraAnchors.push(
      { wx: cx - 6.8 - (s % 2) * 1.4, wz: pz },
      { wx: cx + 6.8 + ((s + 1) % 2) * 1.4, wz: pz }
    );
  }
  // Hill slope anchors encircling the climb to summit/overlook
  for (let s = 0; s < 8; s++) {
    const ang = (s / 8) * Math.PI * 2 + 0.25;
    const rad = (11 + (s % 3) * 5.2) * layout.scaleR * spawnRadiusScale;
    pathFloraAnchors.push({
      wx: island.hillCenter.x + Math.cos(ang) * rad,
      wz: island.hillCenter.z + Math.sin(ang) * rad,
    });
  }

  let clusterCenter: { wx: number; wz: number } | null = null;
  let clusterRemaining = 0;
  const pickClusteredPoint = (
    minRad: number,
    maxRad: number,
    minY: number,
    maxY: number,
    spread: number,
    preferPaths = true
  ) => {
    for (let attempt = 0; attempt < 5; attempt++) {
      if (clusterRemaining <= 0 || !clusterCenter) {
        if (preferPaths && pathFloraAnchors.length > 0 && rand() < 0.45) {
          const anchor = pathFloraAnchors[Math.floor(rand() * pathFloraAnchors.length)];
          clusterCenter = { wx: anchor.wx, wz: anchor.wz };
          clusterRemaining = 3 + Math.floor(rand() * 4);
        } else {
          const basePt = pickProtectedFreePoint(minRad, maxRad, minY, maxY);
          if (!basePt) return null;
          clusterCenter = { wx: basePt.wx, wz: basePt.wz };
          clusterRemaining = 2 + Math.floor(rand() * 4);
        }
      }
      const ox = (rand() - 0.5) * spread * 2;
      const oz = (rand() - 0.5) * spread * 2;
      const wx = clusterCenter.wx + ox;
      const wz = clusterCenter.wz + oz;
      clusterRemaining -= 1;
      if (isIslandCoordProtected(island, wx, wz, 0.28)) continue;
      const wy = terrainFn(wx, wz);
      if (wy < minY || wy > maxY) continue;
      return { wx, wy, wz };
    }
    return pickProtectedFreePoint(minRad, maxRad, minY, maxY);
  };

  // Layer A: Dual-Blade Crossed Grass Tufts (clustered along slopes, stairs & path edges)
  const bladeA = new THREE.ConeGeometry(0.14, 0.68, 4);
  bladeA.translate(-0.06, 0.32, 0);
  bladeA.rotateZ(0.14);
  const bladeB = new THREE.ConeGeometry(0.12, 0.56, 4);
  bladeB.translate(0.08, 0.26, 0.04);
  bladeB.rotateZ(-0.18);
  const grassGeo = tracker.trackGeo(mergeSimpleGeometries([bladeA, bladeB]));
  bladeA.dispose();
  bladeB.dispose();
  const grassMat = tracker.trackMat(
    attachBiomeWind(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 }), 0.18, 2.25)
  );
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, scaledGrassCount);
  let gIdx = 0;
  clusterRemaining = 0;
  clusterCenter = null;
  for (let i = 0; i < scaledGrassCount; i++) {
    const pt = pickClusteredPoint(6.5, island.radius - 6, 0.45, island.peakY - 0.3, 2.2, true);
    if (!pt) continue;
    const sc = 0.62 + rand() * 0.92;
    dummy.position.set(pt.wx, pt.wy - 0.04, pt.wz);
    dummy.rotation.set((rand() - 0.5) * 0.22, rand() * Math.PI * 2, (rand() - 0.5) * 0.22);
    dummy.scale.set(sc * (0.88 + rand() * 0.28), sc * (0.78 + rand() * 0.58), sc * (0.88 + rand() * 0.28));
    dummy.updateMatrix();
    grassInst.setMatrixAt(gIdx, dummy.matrix);
    if (isNorthern) tint.setHex(i % 2 === 0 ? 0xdbeafe : 0x93c5fd);
    else if (isDesert) tint.setHex(i % 2 === 0 ? 0xc29e57 : 0x8ea860);
    else if (isMist) tint.setHex(i % 3 === 0 ? 0x458f74 : i % 3 === 1 ? 0x67b08e : 0x35755f);
    else tint.setHex(i % 3 === 0 ? 0x4ca65a : i % 3 === 1 ? 0x6ec15f : 0x3b8c4e);
    grassInst.setColorAt(gIdx, tint);
    gIdx += 1;
  }
  grassInst.count = gIdx;
  grassInst.castShadow = false;
  grassInst.receiveShadow = false;
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.computeBoundingSphere();
  group.add(grassInst);
  addedCount += gIdx;

  // Layer B: Multi-Frond Fern / Agave Rosettes (clustered near stairs, retaining walls & shaded slopes)
  const frond1 = new THREE.BoxGeometry(0.16, 0.06, 0.72);
  frond1.rotateX(-0.34);
  frond1.translate(0, 0.2, 0.22);
  const frond2 = frond1.clone();
  frond2.rotateY((Math.PI * 2) / 3);
  const frond3 = frond1.clone();
  frond3.rotateY((Math.PI * 4) / 3);
  const fernGeo = tracker.trackGeo(mergeSimpleGeometries([frond1, frond2, frond3]));
  frond1.dispose();
  frond2.dispose();
  frond3.dispose();
  const fernMat = tracker.trackMat(
    attachBiomeWind(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }), 0.09, 1.85)
  );
  const fernInst = new THREE.InstancedMesh(fernGeo, fernMat, scaledFernCount);
  fernInst.castShadow = castSmallShadows;
  let fIdx = 0;
  clusterRemaining = 0;
  clusterCenter = null;
  for (let i = 0; i < scaledFernCount; i++) {
    const pt = pickClusteredPoint(7.5, island.radius - 7.5, 0.6, island.peakY - 0.3, 2.5, true);
    if (!pt) continue;
    const sc = 0.74 + rand() * 0.92;
    dummy.position.set(pt.wx, pt.wy - 0.04, pt.wz);
    dummy.rotation.set((rand() - 0.5) * 0.14, rand() * Math.PI * 2, (rand() - 0.5) * 0.14);
    dummy.scale.set(sc * (0.9 + rand() * 0.24), sc * (0.85 + rand() * 0.35), sc * (0.9 + rand() * 0.24));
    dummy.updateMatrix();
    fernInst.setMatrixAt(fIdx, dummy.matrix);
    if (isNorthern) tint.setHex(i % 2 === 0 ? 0xbae6fd : 0x5f8aa6);
    else if (isDesert) tint.setHex(i % 2 === 0 ? 0x5e9460 : 0x739c56);
    else if (isAurora) tint.setHex(i % 2 === 0 ? 0x34d399 : 0x67a8a3);
    else if (isMist) tint.setHex(i % 2 === 0 ? 0x2e7d67 : 0x52a183);
    else tint.setHex(i % 2 === 0 ? 0x2f8f54 : 0x4db566);
    fernInst.setColorAt(fIdx, tint);
    fIdx += 1;
  }
  fernInst.count = fIdx;
  fernInst.instanceMatrix.needsUpdate = true;
  if (fernInst.instanceColor) fernInst.instanceColor.needsUpdate = true;
  fernInst.computeBoundingSphere();
  group.add(fernInst);
  addedCount += fIdx;

  // Layer C: Wildflower / Blossom / Crystal Blooms
  const flowerGeo = tracker.trackGeo(new THREE.DodecahedronGeometry(0.16, 0));
  const flowerMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62 })
  );
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, scaledFlowerCount);
  let flIdx = 0;
  for (let i = 0; i < scaledFlowerCount; i++) {
    const pt = pickProtectedFreePoint(8, island.radius - 10, 0.7, island.peakY - 0.3);
    if (!pt) continue;
    const sc = 0.75 + rand() * 0.75;
    dummy.position.set(pt.wx, pt.wy + 0.14 * sc, pt.wz);
    dummy.rotation.set(rand() * 0.3, rand() * Math.PI * 2, rand() * 0.3);
    dummy.scale.set(sc * 1.1, sc * 0.75, sc * 1.1);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(flIdx, dummy.matrix);
    tint.setHex(profile.floraPalette[i % profile.floraPalette.length]);
    flowerInst.setColorAt(flIdx, tint);
    flIdx += 1;
  }
  flowerInst.count = flIdx;
  flowerInst.castShadow = false;
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  flowerInst.computeBoundingSphere();
  group.add(flowerInst);
  addedCount += flIdx;

  // Layer D: Coastal Pebbles / Scree / Ice Shards
  const pebbleGeo = tracker.trackGeo(new THREE.DodecahedronGeometry(0.32, 0));
  const pebbleMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: isNorthern ? 0.45 : 0.92 })
  );
  const pebbles = new THREE.InstancedMesh(pebbleGeo, pebbleMat, scaledPebbleCount);
  pebbles.castShadow = false;
  pebbles.receiveShadow = true;
  let pIdx = 0;
  for (let i = 0; i < scaledPebbleCount; i++) {
    const pt = pickProtectedFreePoint(9, island.radius - 4, 0.18, island.peakY - 0.25);
    if (!pt) continue;
    const sx = 0.68 + rand() * 0.95;
    const sy = 0.34 + rand() * 0.45;
    dummy.position.set(pt.wx, pt.wy + sy * 0.1, pt.wz);
    dummy.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4);
    dummy.scale.set(sx, sy, sx * (0.85 + rand() * 0.3));
    dummy.updateMatrix();
    pebbles.setMatrixAt(pIdx, dummy.matrix);
    if (isNorthern) tint.setHex(i % 2 === 0 ? 0xbae6fd : 0xcbd5e1);
    else if (isDesert) tint.setHex(i % 2 === 0 ? 0xd9a86c : 0xe8c796);
    else if (isAurora) tint.setHex(i % 2 === 0 ? 0xc4b5fd : 0xdbeafe);
    else tint.setHex(i % 2 === 0 ? 0xa39c8c : 0xc2b69e);
    pebbles.setColorAt(pIdx, tint);
    pIdx += 1;
  }
  pebbles.count = pIdx;
  pebbles.instanceMatrix.needsUpdate = true;
  if (pebbles.instanceColor) pebbles.instanceColor.needsUpdate = true;
  pebbles.computeBoundingSphere();
  group.add(pebbles);
  addedCount += pIdx;

  // Layer E: Driftwood & Fallen Mossy Logs
  const logGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 1.35, 7));
  logGeo.rotateZ(Math.PI / 2);
  const logMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 })
  );
  const driftwood = new THREE.InstancedMesh(logGeo, logMat, scaledDriftwoodCount);
  driftwood.castShadow = castSmallShadows;
  let dIdx = 0;
  for (let i = 0; i < scaledDriftwoodCount; i++) {
    const pt = pickProtectedFreePoint(11, island.radius - 6, 0.2, island.peakY - 0.5);
    if (!pt) continue;
    const sc = 0.78 + rand() * 0.72;
    dummy.position.set(pt.wx, pt.wy + 0.08 * sc, pt.wz);
    dummy.rotation.set((rand() - 0.5) * 0.12, rand() * Math.PI * 2, (rand() - 0.5) * 0.14);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    driftwood.setMatrixAt(dIdx, dummy.matrix);
    tint.setHex(isNorthern ? 0x64748b : isDesert ? 0xa88154 : i % 2 === 0 ? 0x7a5738 : 0x5c422c);
    driftwood.setColorAt(dIdx, tint);
    dIdx += 1;
  }
  driftwood.count = dIdx;
  driftwood.instanceMatrix.needsUpdate = true;
  if (driftwood.instanceColor) driftwood.instanceColor.needsUpdate = true;
  driftwood.computeBoundingSphere();
  group.add(driftwood);
  addedCount += dIdx;

  // Layer F: Painterly Terrain Ground-Tint Patches (moss, sand pockets, snowdrifts)
  const patchGeo = tracker.trackGeo(new THREE.CircleGeometry(1.15, 7));
  patchGeo.rotateX(-Math.PI / 2);
  const patchMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, depthWrite: false })
  );
  const patches = new THREE.InstancedMesh(patchGeo, patchMat, scaledPatchCount);
  patches.receiveShadow = true;
  let ptIdx = 0;
  for (let i = 0; i < scaledPatchCount; i++) {
    const pt = pickProtectedFreePoint(8, island.radius - 7, 0.3, island.peakY - 0.4);
    if (!pt) continue;
    const sc = 0.85 + rand() * 1.15;
    dummy.position.set(pt.wx, pt.wy + 0.035, pt.wz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(sc * (0.9 + rand() * 0.45), 1, sc * (0.85 + rand() * 0.4));
    dummy.updateMatrix();
    patches.setMatrixAt(ptIdx, dummy.matrix);
    tint.setHex(profile.patchPalette[i % profile.patchPalette.length]);
    patches.setColorAt(ptIdx, tint);
    ptIdx += 1;
  }
  patches.count = ptIdx;
  patches.castShadow = false;
  patches.instanceMatrix.needsUpdate = true;
  if (patches.instanceColor) patches.instanceColor.needsUpdate = true;
  patches.computeBoundingSphere();
  group.add(patches);
  addedCount += ptIdx;

  // Layer G: Quality-Scaled Clustered Shrubs & Bushes along slopes, stairs & paths (no shadows on low/balanced)
  const scaledBushCount = resolveScaledCount(isDesert || isNorthern ? 22 : 36, qualityTier, 8);
  const bushGeo = tracker.trackGeo(new THREE.DodecahedronGeometry(0.36, 1));
  const bushMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 })
  );
  const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, scaledBushCount);
  bushInst.castShadow = castSmallShadows;
  bushInst.receiveShadow = true;
  let bIdx = 0;
  clusterRemaining = 0;
  clusterCenter = null;
  for (let i = 0; i < scaledBushCount * 2 && bIdx < scaledBushCount; i++) {
    const pt = pickClusteredPoint(8.0, island.radius - 6.5, 0.35, island.peakY - 0.45, 2.4, true);
    if (!pt) continue;
    const sc = 0.65 + rand() * 0.88;
    dummy.position.set(pt.wx, pt.wy + 0.14 * sc, pt.wz);
    dummy.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI * 2, (rand() - 0.5) * 0.25);
    dummy.scale.set(sc * (1.1 + rand() * 0.32), sc * (0.68 + rand() * 0.32), sc * (1.05 + rand() * 0.28));
    dummy.updateMatrix();
    bushInst.setMatrixAt(bIdx, dummy.matrix);
    if (isNorthern) tint.setHex(i % 2 === 0 ? 0x7da0b5 : 0x5c8094);
    else if (isMist) tint.setHex(i % 3 === 0 ? 0x3b866f : i % 3 === 1 ? 0x5ca489 : 0x2e6e5c);
    else if (isDesert) tint.setHex(i % 2 === 0 ? 0x6f9458 : 0x8ea35a);
    else if (isAurora) tint.setHex(i % 2 === 0 ? 0x389e89 : 0x648eb5);
    else tint.setHex(i % 2 === 0 ? 0x348c55 : 0x56b064);
    bushInst.setColorAt(bIdx, tint);
    bIdx += 1;
  }
  bushInst.count = bIdx;
  bushInst.instanceMatrix.needsUpdate = true;
  if (bushInst.instanceColor) bushInst.instanceColor.needsUpdate = true;
  bushInst.computeBoundingSphere();
  group.add(bushInst);
  addedCount += bIdx;

  // Layer H: Quality-Scaled Pathside Border Stones (no shadows on low/balanced)
  const scaledPathRockCount = resolveScaledCount(24, qualityTier, 6);
  const pathRockGeo = tracker.trackGeo(new THREE.DodecahedronGeometry(0.42, 0));
  const pathRockMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })
  );
  const pathRockInst = new THREE.InstancedMesh(pathRockGeo, pathRockMat, scaledPathRockCount);
  pathRockInst.castShadow = castSmallShadows;
  pathRockInst.receiveShadow = true;
  let prIdx = 0;
  for (let i = 0; i < scaledPathRockCount * 2 && prIdx < scaledPathRockCount; i++) {
    const pt = pickProtectedFreePoint(8.5, island.radius - 5.5, 0.22, island.peakY - 0.35);
    if (!pt) continue;
    const sc = 0.65 + rand() * 0.72;
    dummy.position.set(pt.wx, pt.wy + 0.12 * sc, pt.wz);
    dummy.rotation.set(rand() * 0.35, rand() * Math.PI * 2, rand() * 0.35);
    dummy.scale.set(sc * 1.18, sc * 0.64, sc * 1.04);
    dummy.updateMatrix();
    pathRockInst.setMatrixAt(prIdx, dummy.matrix);
    if (isNorthern) tint.setHex(i % 2 === 0 ? 0xaec2d4 : 0x8ea4b8);
    else if (isMist) tint.setHex(i % 2 === 0 ? 0x99aab8 : 0x7c8e9e);
    else if (isDesert) tint.setHex(i % 2 === 0 ? 0xd2a872 : 0xb38a56);
    else tint.setHex(i % 2 === 0 ? 0x8e968f : 0xa5a193);
    pathRockInst.setColorAt(prIdx, tint);
    prIdx += 1;
  }
  pathRockInst.count = prIdx;
  pathRockInst.instanceMatrix.needsUpdate = true;
  if (pathRockInst.instanceColor) pathRockInst.instanceColor.needsUpdate = true;
  pathRockInst.computeBoundingSphere();
  group.add(pathRockInst);
  addedCount += prIdx;

  // --- 6. Organic Wet Shoreline Belt & Pier Waterline Contact Shadow/Foam ---
  const coastSeed = getArchipelagoCoastSeed(island.id);
  const shoreSegs = 72;
  const shorePos = new Float32Array((shoreSegs + 1) * 2 * 3);
  const shoreUv = new Float32Array((shoreSegs + 1) * 2 * 2);
  const shoreIndices: number[] = [];
  const skirtStart = Math.max(0.5, island.radius - 1.8);
  for (let s = 0; s <= shoreSegs; s++) {
    const u = s / shoreSegs;
    const ang = u * Math.PI * 2;
    const org =
      1 +
      Math.sin(ang * 3 + coastSeed) * 0.045 +
      Math.cos(ang * 5 - coastSeed * 1.4) * 0.028;
    const rCoast = skirtStart * org;
    const rIn = Math.max(1, rCoast - 1.25);
    const rOut = rCoast + 1.45;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const wxIn = cx + cosA * rIn;
    const wzIn = cz + sinA * rIn;
    const wxOut = cx + cosA * rOut;
    const wzOut = cz + sinA * rOut;
    const yIn = Math.max(0.03, Math.min(0.52, terrainFn(wxIn, wzIn) + 0.04));

    const vIdx = s * 2;
    shorePos[vIdx * 3] = wxIn;
    shorePos[vIdx * 3 + 1] = yIn;
    shorePos[vIdx * 3 + 2] = wzIn;
    shoreUv[vIdx * 2] = u * 8;
    shoreUv[vIdx * 2 + 1] = 0;

    shorePos[(vIdx + 1) * 3] = wxOut;
    shorePos[(vIdx + 1) * 3 + 1] = 0.035;
    shorePos[(vIdx + 1) * 3 + 2] = wzOut;
    shoreUv[(vIdx + 1) * 2] = u * 8;
    shoreUv[(vIdx + 1) * 2 + 1] = 1;

    if (s < shoreSegs) {
      const a = vIdx;
      const b = vIdx + 1;
      const c = vIdx + 2;
      const d = vIdx + 3;
      shoreIndices.push(a, b, c, b, d, c);
    }
  }
  const wetShoreGeo = tracker.trackGeo(new THREE.BufferGeometry());
  wetShoreGeo.setAttribute('position', new THREE.BufferAttribute(shorePos, 3));
  wetShoreGeo.setAttribute('uv', new THREE.BufferAttribute(shoreUv, 2));
  wetShoreGeo.setIndex(shoreIndices);
  wetShoreGeo.computeVertexNormals();

  const shoreAlphaTex = tracker.trackTex(createShoreRibbonAlphaTexture());
  const wetShoreMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: isNorthern ? 0x62788e : isMist ? 0x526577 : isDesert ? 0x9b7440 : 0x64553e,
      alphaMap: shoreAlphaTex,
      transparent: true,
      opacity: 0.44,
      roughness: 0.32,
      metalness: 0.04,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      side: THREE.DoubleSide,
    })
  );
  const wetShoreMesh = new THREE.Mesh(wetShoreGeo, wetShoreMat);
  wetShoreMesh.receiveShadow = true;
  group.add(wetShoreMesh);

  const pierLen = Math.max(2, island.pierEndZ - island.pierStartZ);
  const pierMidZ = (island.pierStartZ + island.pierEndZ) * 0.5;
  const pierContactTex = tracker.trackTex(createPierWaterContactTexture());
  const pierContactGeo = tracker.trackGeo(new THREE.PlaneGeometry(5.1, pierLen + 1.8));
  pierContactGeo.rotateX(-Math.PI / 2);
  const pierContactMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      map: pierContactTex,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    })
  );
  const pierContactMesh = new THREE.Mesh(pierContactGeo, pierContactMat);
  pierContactMesh.position.set(cx, 0.032, pierMidZ);
  group.add(pierContactMesh);

  // --- 7. Waterline Transition: Coastal Boulders & Reeds/Sedge (InstancedMesh) ---
  const shoreBoulderCount = resolveScaledCount(26, qualityTier, 8);
  const shoreBoulderGeo = tracker.trackGeo(new THREE.DodecahedronGeometry(0.68, 1));
  const shoreBoulderMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: isNorthern ? 0.56 : 0.72,
      metalness: 0.04,
    })
  );
  const shoreBoulderInst = new THREE.InstancedMesh(shoreBoulderGeo, shoreBoulderMat, shoreBoulderCount);
  shoreBoulderInst.castShadow = castKeyShadows;
  shoreBoulderInst.receiveShadow = true;
  let sbIdx = 0;
  for (let i = 0; i < shoreBoulderCount * 2 && sbIdx < shoreBoulderCount; i++) {
    const ang = (i / Math.max(1, shoreBoulderCount)) * Math.PI * 2 + (rand() - 0.5) * 0.24;
    const org =
      1 +
      Math.sin(ang * 3 + coastSeed) * 0.045 +
      Math.cos(ang * 5 - coastSeed * 1.4) * 0.028;
    const rad = (skirtStart + (rand() - 0.4) * 2.2) * org;
    const wx = cx + Math.cos(ang) * rad;
    const wz = cz + Math.sin(ang) * rad;
    // Keep boat dock / pier corridor completely unobstructed
    if (Math.abs(wx - cx) < 6.8 && wz < island.pierEndZ + 7.2) continue;
    const sc = 0.62 + rand() * 0.95;
    const wy = Math.max(-0.18, Math.min(0.45, terrainFn(wx, wz)));
    dummy.position.set(wx, wy + 0.1 * sc, wz);
    dummy.rotation.set(rand() * 0.5, rand() * Math.PI * 2, rand() * 0.5);
    dummy.scale.set(sc * (1.05 + rand() * 0.5), sc * (0.58 + rand() * 0.36), sc * (0.95 + rand() * 0.4));
    dummy.updateMatrix();
    shoreBoulderInst.setMatrixAt(sbIdx, dummy.matrix);
    if (isNorthern) tint.setHex(i % 2 === 0 ? 0x8ea6bc : 0x6f879d);
    else if (isMist) tint.setHex(i % 2 === 0 ? 0x6b7f8f : 0x516472);
    else if (isDesert) tint.setHex(i % 2 === 0 ? 0xb58d5a : 0x946e42);
    else tint.setHex(i % 2 === 0 ? 0x6e786e : 0x848272);
    shoreBoulderInst.setColorAt(sbIdx, tint);
    sbIdx += 1;
  }
  shoreBoulderInst.count = sbIdx;
  shoreBoulderInst.instanceMatrix.needsUpdate = true;
  if (shoreBoulderInst.instanceColor) shoreBoulderInst.instanceColor.needsUpdate = true;
  shoreBoulderInst.computeBoundingSphere();
  group.add(shoreBoulderInst);
  addedCount += sbIdx;

  // Waterline Reeds / Sedge tufts (never cast shadows)
  const reedBaseCount = isDesert || isNorthern ? 14 : 30;
  const reedCount = resolveScaledCount(reedBaseCount, qualityTier, 6);
  const stalkA = new THREE.CylinderGeometry(0.025, 0.045, 0.92, 5);
  stalkA.translate(-0.08, 0.44, 0.02);
  stalkA.rotateZ(0.11);
  const stalkB = new THREE.CylinderGeometry(0.022, 0.04, 1.15, 5);
  stalkB.translate(0.04, 0.56, -0.05);
  stalkB.rotateX(-0.09);
  const stalkC = new THREE.CylinderGeometry(0.022, 0.04, 0.78, 5);
  stalkC.translate(0.11, 0.37, 0.07);
  stalkC.rotateZ(-0.14);
  const reedGeo = tracker.trackGeo(mergeSimpleGeometries([stalkA, stalkB, stalkC]));
  stalkA.dispose();
  stalkB.dispose();
  stalkC.dispose();
  const reedMat = tracker.trackMat(
    attachBiomeWind(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 }), 0.16, 1.9)
  );
  const reedInst = new THREE.InstancedMesh(reedGeo, reedMat, reedCount);
  reedInst.castShadow = false;
  reedInst.receiveShadow = false;
  let rdIdx = 0;
  for (let i = 0; i < reedCount * 2 && rdIdx < reedCount; i++) {
    const ang = (i / Math.max(1, reedCount)) * Math.PI * 2 + 0.14 + (rand() - 0.5) * 0.32;
    const org =
      1 +
      Math.sin(ang * 3 + coastSeed) * 0.045 +
      Math.cos(ang * 5 - coastSeed * 1.4) * 0.028;
    const rad = (skirtStart - 0.95 + rand() * 1.65) * org;
    const wx = cx + Math.cos(ang) * rad;
    const wz = cz + Math.sin(ang) * rad;
    if (Math.abs(wx - cx) < 6.4 && wz < island.pierEndZ + 6.5) continue;
    const sc = 0.72 + rand() * 0.78;
    const wy = Math.max(-0.06, Math.min(0.32, terrainFn(wx, wz)));
    dummy.position.set(wx, wy - 0.06, wz);
    dummy.rotation.set((rand() - 0.5) * 0.12, rand() * Math.PI * 2, (rand() - 0.5) * 0.12);
    dummy.scale.set(sc, sc * (0.85 + rand() * 0.48), sc);
    dummy.updateMatrix();
    reedInst.setMatrixAt(rdIdx, dummy.matrix);
    if (isNorthern) tint.setHex(i % 2 === 0 ? 0x8ea9ba : 0x6f8b9c);
    else if (isDesert) tint.setHex(i % 2 === 0 ? 0xa38e53 : 0x879957);
    else if (isMist) tint.setHex(i % 2 === 0 ? 0x4b876d : 0x6fa684);
    else tint.setHex(i % 2 === 0 ? 0x568d4a : 0x7aa657);
    reedInst.setColorAt(rdIdx, tint);
    rdIdx += 1;
  }
  reedInst.count = rdIdx;
  reedInst.instanceMatrix.needsUpdate = true;
  if (reedInst.instanceColor) reedInst.instanceColor.needsUpdate = true;
  reedInst.computeBoundingSphere();
  group.add(reedInst);
  addedCount += rdIdx;

  // --- 8. Zonal Micro-Narrative Props (InstancedMesh: barrels, crates, lanterns, signposts, low stone walls) ---
  const narrativeZones: Array<{ wx: number; wz: number; yaw: number }> = [];
  // Near pier shore shoulders (outside pier walkway!)
  narrativeZones.push(
    { wx: cx - 7.8, wz: island.pierEndZ + 4.4, yaw: 0.4 },
    { wx: cx + 7.8, wz: island.pierEndZ + 4.4, yaw: -0.4 },
    { wx: cx - 9.4, wz: island.pierEndZ + 9.2, yaw: 0.2 },
    { wx: cx + 9.4, wz: island.pierEndZ + 9.2, yaw: -0.2 }
  );
  // Retaining wall stair landings
  for (let rwIdx = 0; rwIdx < layout.retainingWalls.length; rwIdx++) {
    const rw = layout.retainingWalls[rwIdx];
    narrativeZones.push({
      wx: rw.x + (rwIdx < 2 ? 2.4 : -2.4),
      wz: rw.z - 1.65,
      yaw: rw.yaw,
    });
  }
  // Overlook viewpoint flanks near spyglass
  narrativeZones.push(
    { wx: layout.spyglass.x - 2.4, wz: layout.spyglass.z + 0.8, yaw: 0.6 },
    { wx: layout.spyglass.x + 2.4, wz: layout.spyglass.z + 0.8, yaw: -0.6 }
  );

  // Merged Barrel geometry (stave cylinder + upper/lower brass hoop)
  const bBody = new THREE.CylinderGeometry(0.28, 0.31, 0.72, 10);
  bBody.translate(0, 0.36, 0);
  const bRingTop = new THREE.CylinderGeometry(0.305, 0.305, 0.06, 10);
  bRingTop.translate(0, 0.56, 0);
  const bRingBot = new THREE.CylinderGeometry(0.32, 0.32, 0.06, 10);
  bRingBot.translate(0, 0.16, 0);
  const instBarrelGeo = tracker.trackGeo(mergeSimpleGeometries([bBody, bRingTop, bRingBot]));
  bBody.dispose();
  bRingTop.dispose();
  bRingBot.dispose();
  const instBarrelMax = resolveScaledCount(12, qualityTier, 4);
  const barrelInst = new THREE.InstancedMesh(instBarrelGeo, mats.woodMat, instBarrelMax);
  barrelInst.castShadow = castKeyShadows;
  barrelInst.receiveShadow = true;
  let brIdx = 0;
  for (let i = 0; i < narrativeZones.length && brIdx < instBarrelMax; i++) {
    const zPt = narrativeZones[i];
    const ox = zPt.wx + (rand() - 0.5) * 1.4;
    const oz = zPt.wz + (rand() - 0.5) * 1.4;
    if (isIslandCoordProtected(island, ox, oz, 0.4)) continue;
    const wy = terrainFn(ox, oz);
    if (wy < 0.18 || wy > island.peakY - 0.3) continue;
    const sc = 0.85 + rand() * 0.28;
    dummy.position.set(ox, wy - 0.04, oz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    barrelInst.setMatrixAt(brIdx, dummy.matrix);
    brIdx += 1;
  }
  barrelInst.count = brIdx;
  barrelInst.instanceMatrix.needsUpdate = true;
  barrelInst.computeBoundingSphere();
  group.add(barrelInst);
  addedCount += brIdx;

  // Merged Framed Crate geometry
  const cCore = new THREE.BoxGeometry(0.68, 0.64, 0.68);
  cCore.translate(0, 0.32, 0);
  const cCap = new THREE.BoxGeometry(0.76, 0.08, 0.76);
  cCap.translate(0, 0.64, 0);
  const instCrateGeo = tracker.trackGeo(mergeSimpleGeometries([cCore, cCap]));
  cCore.dispose();
  cCap.dispose();
  const instCrateMax = resolveScaledCount(10, qualityTier, 4);
  const crateInst = new THREE.InstancedMesh(instCrateGeo, mats.darkWoodMat, instCrateMax);
  crateInst.castShadow = castKeyShadows;
  crateInst.receiveShadow = true;
  let crIdx = 0;
  for (let i = 0; i < narrativeZones.length && crIdx < instCrateMax; i++) {
    const zPt = narrativeZones[(i + 2) % narrativeZones.length];
    const ox = zPt.wx + (rand() < 0.5 ? -0.92 : 0.92);
    const oz = zPt.wz + (rand() - 0.5) * 0.9;
    if (isIslandCoordProtected(island, ox, oz, 0.4)) continue;
    const wy = terrainFn(ox, oz);
    if (wy < 0.18 || wy > island.peakY - 0.3) continue;
    const sc = 0.82 + rand() * 0.32;
    dummy.position.set(ox, wy - 0.04, oz);
    dummy.rotation.set(0, zPt.yaw + (rand() - 0.5) * 0.5, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    crateInst.setMatrixAt(crIdx, dummy.matrix);
    crIdx += 1;
  }
  crateInst.count = crIdx;
  crateInst.instanceMatrix.needsUpdate = true;
  crateInst.computeBoundingSphere();
  group.add(crateInst);
  addedCount += crIdx;

  // Batched Trail Lanterns (posts + glowing orbs) along pier approach, stairs & overlook
  const lpPole = new THREE.CylinderGeometry(0.06, 0.09, 2.05, 7);
  lpPole.translate(0, 1.02, 0);
  const lpArm = new THREE.BoxGeometry(0.46, 0.08, 0.08);
  lpArm.translate(0.2, 1.98, 0);
  const instLanternPostGeo = tracker.trackGeo(mergeSimpleGeometries([lpPole, lpArm]));
  lpPole.dispose();
  lpArm.dispose();
  const instLanternOrbGeo = tracker.trackGeo(new THREE.SphereGeometry(0.19, 8, 6));
  const instLanternOrbMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: isNorthern ? 0xe0f2fe : 0xfef3c7,
      emissive: isNorthern ? 0x38bdf8 : 0xf59e0b,
      emissiveIntensity: 1.15,
      roughness: 0.28,
    })
  );
  const instLanternMax = resolveScaledCount(8, qualityTier, 3);
  const lanternPostInst = new THREE.InstancedMesh(instLanternPostGeo, mats.darkWoodMat, instLanternMax);
  lanternPostInst.castShadow = castKeyShadows;
  lanternPostInst.receiveShadow = true;
  const lanternOrbInst = new THREE.InstancedMesh(instLanternOrbGeo, instLanternOrbMat, instLanternMax);
  lanternOrbInst.castShadow = false;
  let lnIdx = 0;
  for (let i = 0; i < narrativeZones.length && lnIdx < instLanternMax; i++) {
    const zPt = narrativeZones[i];
    const ox = zPt.wx + (i % 2 === 0 ? -0.45 : 0.45);
    const oz = zPt.wz;
    if (isIslandCoordProtected(island, ox, oz, 0.35)) continue;
    const wy = terrainFn(ox, oz);
    if (wy < 0.16 || wy > island.peakY - 0.25) continue;
    dummy.position.set(ox, wy - 0.05, oz);
    dummy.rotation.set(0, zPt.yaw, 0);
    dummy.scale.setScalar(1.0);
    dummy.updateMatrix();
    lanternPostInst.setMatrixAt(lnIdx, dummy.matrix);

    const cosY = Math.cos(zPt.yaw);
    const sinY = Math.sin(zPt.yaw);
    dummy.position.set(ox + cosY * 0.4, wy + 1.78, oz - sinY * 0.4);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1.0);
    dummy.updateMatrix();
    lanternOrbInst.setMatrixAt(lnIdx, dummy.matrix);
    lnIdx += 1;
  }
  lanternPostInst.count = lnIdx;
  lanternOrbInst.count = lnIdx;
  lanternPostInst.instanceMatrix.needsUpdate = true;
  lanternOrbInst.instanceMatrix.needsUpdate = true;
  lanternPostInst.computeBoundingSphere();
  lanternOrbInst.computeBoundingSphere();
  group.add(lanternPostInst, lanternOrbInst);
  addedCount += lnIdx;

  // Batched Wooden Signposts along pier & trail forks
  const sgPole = new THREE.CylinderGeometry(0.06, 0.08, 1.65, 6);
  sgPole.translate(0, 0.82, 0);
  const sgBoard = new THREE.BoxGeometry(0.95, 0.28, 0.07);
  sgBoard.translate(0.18, 1.38, 0);
  const instSignGeo = tracker.trackGeo(mergeSimpleGeometries([sgPole, sgBoard]));
  sgPole.dispose();
  sgBoard.dispose();
  const instSignMax = resolveScaledCount(5, qualityTier, 2);
  const signpostInst = new THREE.InstancedMesh(instSignGeo, mats.woodMat, instSignMax);
  signpostInst.castShadow = castKeyShadows;
  signpostInst.receiveShadow = true;
  let sgIdx = 0;
  for (let i = 0; i < narrativeZones.length && sgIdx < instSignMax; i += 2) {
    const zPt = narrativeZones[i];
    const ox = zPt.wx + (i % 4 === 0 ? 1.15 : -1.15);
    const oz = zPt.wz + 0.65;
    if (isIslandCoordProtected(island, ox, oz, 0.42)) continue;
    const wy = terrainFn(ox, oz);
    if (wy < 0.2 || wy > island.peakY - 0.3) continue;
    dummy.position.set(ox, wy - 0.04, oz);
    dummy.rotation.set(0, zPt.yaw + 0.25, 0);
    dummy.scale.setScalar(1.0);
    dummy.updateMatrix();
    signpostInst.setMatrixAt(sgIdx, dummy.matrix);
    sgIdx += 1;
  }
  signpostInst.count = sgIdx;
  signpostInst.instanceMatrix.needsUpdate = true;
  signpostInst.computeBoundingSphere();
  group.add(signpostInst);
  addedCount += sgIdx;

  // Batched Low Stone Parapet Walls near shore bluffs & overlook viewpoints
  const wBase = new THREE.BoxGeometry(2.3, 0.62, 0.56);
  wBase.translate(0, 0.31, 0);
  const wCap = new THREE.BoxGeometry(2.45, 0.14, 0.68);
  wCap.translate(0, 0.64, 0);
  const instWallGeo = tracker.trackGeo(mergeSimpleGeometries([wBase, wCap]));
  wBase.dispose();
  wCap.dispose();
  const instWallMax = resolveScaledCount(10, qualityTier, 4);
  const lowWallInst = new THREE.InstancedMesh(instWallGeo, mats.stoneMat, instWallMax);
  lowWallInst.castShadow = castKeyShadows;
  lowWallInst.receiveShadow = true;
  let lwIdx = 0;
  for (let i = 0; i < instWallMax; i++) {
    const isOverlookWall = i < 4;
    const ang = isOverlookWall
      ? Math.PI * 0.2 + i * 0.55
      : (i / instWallMax) * Math.PI * 2 + 0.42;
    const wx = isOverlookWall
      ? layout.spyglass.x + Math.cos(ang) * 4.4
      : cx + Math.cos(ang) * (skirtStart - 4.8) * spawnRadiusScale;
    const wz = isOverlookWall
      ? layout.spyglass.z + Math.sin(ang) * 4.4
      : cz + Math.sin(ang) * (skirtStart - 4.8) * spawnRadiusScale;
    if (isIslandCoordProtected(island, wx, wz, 0.85)) continue;
    const wy = terrainFn(wx, wz);
    if (wy < 0.35 || wy > island.peakY - 0.15) continue;
    dummy.position.set(wx, wy - 0.08, wz);
    dummy.rotation.set(0, -ang + Math.PI / 2, 0);
    dummy.scale.set(0.88 + rand() * 0.28, 0.92 + rand() * 0.2, 1.0);
    dummy.updateMatrix();
    lowWallInst.setMatrixAt(lwIdx, dummy.matrix);
    lwIdx += 1;
  }
  lowWallInst.count = lwIdx;
  lowWallInst.instanceMatrix.needsUpdate = true;
  lowWallInst.computeBoundingSphere();
  group.add(lowWallInst);
  addedCount += lwIdx;

  return addedCount;
}
