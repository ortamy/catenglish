import * as THREE from 'three';
import { generateOuterMountainRingSpecs, type OuterMountainRingNode } from '../engine/openSeaEngine.ts';

export interface OuterMountainRingHandle {
  group: THREE.Group;
  nodeCount: number;
  dispose: () => void;
}

function buildFacetedRockGeometry(
  radialSegs: number,
  taperTop: number,
  squashY: number
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(taperTop, 1.0, 1.0, radialSegs, 3, false);
  geo.translate(0, 0.5, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const angle = Math.atan2(vz, vx);
    const ridgeNoise =
      1 +
      0.16 * Math.sin(angle * 3 + vy * 2.4) +
      0.09 * Math.cos(angle * 5 - vy * 3.1);
    pos.setXYZ(i, vx * ridgeNoise, vy * squashY, vz * ridgeNoise);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildBoulderGeometry(): THREE.BufferGeometry {
  const geo = new THREE.DodecahedronGeometry(1.0, 1);
  geo.translate(0, 0.35, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const crag = 0.92 + 0.14 * Math.sin(vx * 3.1 + vz * 2.7);
    pos.setXYZ(i, vx * crag, Math.max(-0.2, vy * 0.72), vz * crag);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createOuterMountainRing(parentScene: THREE.Scene): OuterMountainRingHandle {
  const group = new THREE.Group();
  group.name = 'outerMountainRing';
  parentScene.add(group);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const nodes = generateOuterMountainRingSpecs();
  const boulders: OuterMountainRingNode[] = [];
  const stacks: OuterMountainRingNode[] = [];
  const walls: OuterMountainRingNode[] = [];
  const peaks: OuterMountainRingNode[] = [];
  const snowPeaks: OuterMountainRingNode[] = [];

  for (let i = 0; i < nodes.length; i += 1) {
    const n = nodes[i];
    if (n.layer === 'coastal-boulder') boulders.push(n);
    else if (n.layer === 'sea-stack') stacks.push(n);
    else if (n.layer === 'cliff-wall') walls.push(n);
    else if (n.layer === 'alpine-peak') {
      peaks.push(n);
      if (n.hasSnowCap) snowPeaks.push(n);
    }
  }

  const boulderMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.04,
      flatShading: true,
    })
  );
  const stackMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.06,
      flatShading: true,
    })
  );
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.04,
      flatShading: true,
    })
  );
  const peakMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0.02,
      flatShading: true,
    })
  );
  const snowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.78,
      metalness: 0.03,
      flatShading: true,
    })
  );
  const foamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    })
  );

  const dummy = new THREE.Object3D();
  const cLow = new THREE.Color();
  const cHigh = new THREE.Color();
  const cOut = new THREE.Color();

  // 1. Coastal Reef Boulders + Sea Spray Rings
  if (boulders.length > 0) {
    const bGeo = trackGeo(buildBoulderGeometry());
    const bMesh = new THREE.InstancedMesh(bGeo, boulderMat, boulders.length);
    bMesh.receiveShadow = true;
    const foamGeo = trackGeo(new THREE.RingGeometry(0.95, 1.32, 14));
    foamGeo.rotateX(-Math.PI / 2);
    const foamMesh = new THREE.InstancedMesh(foamGeo, foamMat, boulders.length);

    cLow.setHex(0x475569);
    cHigh.setHex(0x78716c);
    for (let i = 0; i < boulders.length; i += 1) {
      const b = boulders[i];
      dummy.position.set(b.x, -0.55, b.z);
      dummy.rotation.set(0.08 * (b.tintMix - 0.5), b.yaw, 0.06 * (0.5 - b.tintMix));
      dummy.scale.set(b.radius, b.height, b.radius * (0.85 + b.tintMix * 0.3));
      dummy.updateMatrix();
      bMesh.setMatrixAt(i, dummy.matrix);
      cOut.copy(cLow).lerp(cHigh, b.tintMix);
      bMesh.setColorAt(i, cOut);

      dummy.position.set(b.x, -0.25, b.z);
      dummy.rotation.set(0, b.yaw, 0);
      dummy.scale.set(b.radius * 1.08, 1, b.radius * 1.08);
      dummy.updateMatrix();
      foamMesh.setMatrixAt(i, dummy.matrix);
    }
    bMesh.instanceMatrix.needsUpdate = true;
    if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true;
    bMesh.computeBoundingSphere();
    foamMesh.instanceMatrix.needsUpdate = true;
    foamMesh.computeBoundingSphere();
    group.add(bMesh, foamMesh);
  }

  // 2. Jagged Coastal Sea Stacks
  if (stacks.length > 0) {
    const sGeo = trackGeo(buildFacetedRockGeometry(7, 0.24, 1.0));
    const sMesh = new THREE.InstancedMesh(sGeo, stackMat, stacks.length);
    sMesh.receiveShadow = true;
    cLow.setHex(0x334155);
    cHigh.setHex(0x64748b);
    for (let i = 0; i < stacks.length; i += 1) {
      const s = stacks[i];
      dummy.position.set(s.x, -1.2, s.z);
      dummy.rotation.set((s.tintMix - 0.5) * 0.12, s.yaw, (0.5 - s.tintMix) * 0.1);
      dummy.scale.set(s.radius, s.height, s.radius * 0.88);
      dummy.updateMatrix();
      sMesh.setMatrixAt(i, dummy.matrix);
      cOut.copy(cLow).lerp(cHigh, s.tintMix);
      sMesh.setColorAt(i, cOut);
    }
    sMesh.instanceMatrix.needsUpdate = true;
    if (sMesh.instanceColor) sMesh.instanceColor.needsUpdate = true;
    sMesh.computeBoundingSphere();
    group.add(sMesh);
  }

  // 3. Continuous Mid-Ring Cliff Wall Buttresses
  if (walls.length > 0) {
    const wGeo = trackGeo(buildFacetedRockGeometry(8, 0.42, 1.0));
    const wMesh = new THREE.InstancedMesh(wGeo, wallMat, walls.length);
    wMesh.receiveShadow = true;
    cLow.setHex(0x475569);
    cHigh.setHex(0x6b7280);
    for (let i = 0; i < walls.length; i += 1) {
      const w = walls[i];
      dummy.position.set(w.x, -2.0, w.z);
      dummy.rotation.set(0, w.yaw, 0);
      dummy.scale.set(w.radius * 1.15, w.height, w.radius * 0.78);
      dummy.updateMatrix();
      wMesh.setMatrixAt(i, dummy.matrix);
      cOut.copy(cLow).lerp(cHigh, w.tintMix);
      wMesh.setColorAt(i, cOut);
    }
    wMesh.instanceMatrix.needsUpdate = true;
    if (wMesh.instanceColor) wMesh.instanceColor.needsUpdate = true;
    wMesh.computeBoundingSphere();
    group.add(wMesh);
  }

  // 4. Outer Alpine Peaks + Misty Snow Caps
  if (peaks.length > 0) {
    const pGeo = trackGeo(buildFacetedRockGeometry(7, 0.08, 1.0));
    const pMesh = new THREE.InstancedMesh(pGeo, peakMat, peaks.length);
    cLow.setHex(0x52657a);
    cHigh.setHex(0x6e8599);
    for (let i = 0; i < peaks.length; i += 1) {
      const pk = peaks[i];
      dummy.position.set(pk.x, -2.5, pk.z);
      dummy.rotation.set(0, pk.yaw, 0);
      dummy.scale.set(pk.radius, pk.height, pk.radius * 0.92);
      dummy.updateMatrix();
      pMesh.setMatrixAt(i, dummy.matrix);
      cOut.copy(cLow).lerp(cHigh, pk.tintMix);
      pMesh.setColorAt(i, cOut);
    }
    pMesh.instanceMatrix.needsUpdate = true;
    if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
    pMesh.computeBoundingSphere();
    group.add(pMesh);
  }

  if (snowPeaks.length > 0) {
    const capGeo = trackGeo(buildFacetedRockGeometry(7, 0.05, 1.0));
    const capMesh = new THREE.InstancedMesh(capGeo, snowMat, snowPeaks.length);
    for (let i = 0; i < snowPeaks.length; i += 1) {
      const pk = snowPeaks[i];
      const capBaseY = -2.5 + pk.height * 0.68;
      const capH = pk.height * 0.34;
      const capR = pk.radius * 0.39;
      dummy.position.set(pk.x, capBaseY, pk.z);
      dummy.rotation.set(0, pk.yaw, 0);
      dummy.scale.set(capR, capH, capR * 0.92);
      dummy.updateMatrix();
      capMesh.setMatrixAt(i, dummy.matrix);
    }
    capMesh.instanceMatrix.needsUpdate = true;
    capMesh.computeBoundingSphere();
    group.add(capMesh);
  }

  return {
    group,
    nodeCount: nodes.length,
    dispose: () => {
      parentScene.remove(group);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
