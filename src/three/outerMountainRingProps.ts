import * as THREE from 'three';
import { generateOuterMountainRingSpecs, type OuterMountainRingNode } from '../engine/openSeaEngine.ts';
import { buildSculptedRidgeArchetypeGeometry } from './archipelagoStorybookArt.ts';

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
  const ridgeWhalebacks: OuterMountainRingNode[] = [];
  const ridgeMesas: OuterMountainRingNode[] = [];

  for (let i = 0; i < nodes.length; i += 1) {
    const n = nodes[i];
    if (n.layer === 'coastal-boulder') boulders.push(n);
    else if (n.layer === 'sea-stack') stacks.push(n);
    else if (n.layer === 'cliff-wall' || n.layer === 'alpine-peak') {
      if (n.tintMix < 0.52) ridgeWhalebacks.push(n);
      else ridgeMesas.push(n);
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
  const ridgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
      fog: true,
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

  // 3. Sculpted Distant Ridge Archetypes (whaleback + mesa-bluff, strata baked into vertex colors)
  const mountRidgeBatch = (list: OuterMountainRingNode[], archetype: 'whaleback' | 'mesa-bluff') => {
    if (list.length === 0) return;
    const rGeo = trackGeo(buildSculptedRidgeArchetypeGeometry(archetype, 7, 4));
    const rMesh = new THREE.InstancedMesh(rGeo, ridgeMat, list.length);
    rMesh.receiveShadow = false;
    cLow.setHex(0xd6e1e8);
    cHigh.setHex(0xf3ebe0);
    for (let i = 0; i < list.length; i += 1) {
      const n = list[i];
      const isPeak = n.layer === 'alpine-peak';
      // Keep outer ridges terraced and lower than former sharp spikes so playable islands remain focal.
      const heightScale = isPeak ? n.height * 0.68 : n.height * 0.82;
      dummy.position.set(n.x, isPeak ? -2.2 : -1.8, n.z);
      dummy.rotation.set(0, n.yaw, 0);
      dummy.scale.set(n.radius * 1.24, heightScale, n.radius * 1.08);
      dummy.updateMatrix();
      rMesh.setMatrixAt(i, dummy.matrix);
      cOut.copy(cLow).lerp(cHigh, n.tintMix);
      rMesh.setColorAt(i, cOut);
    }
    rMesh.instanceMatrix.needsUpdate = true;
    if (rMesh.instanceColor) rMesh.instanceColor.needsUpdate = true;
    rMesh.computeBoundingSphere();
    group.add(rMesh);
  };

  mountRidgeBatch(ridgeWhalebacks, 'whaleback');
  mountRidgeBatch(ridgeMesas, 'mesa-bluff');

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
