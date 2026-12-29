import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface StaticMeshBatchOptions {
  skipObjects?: ReadonlySet<THREE.Object3D>;
  groupName?: string;
  cellSize?: number;
  maxVertices?: number;
}
export interface StaticMeshBatchResult {
  group: THREE.Group;
  createdMeshes: THREE.Mesh[];
  createdGeos: THREE.BufferGeometry[];
  mergedSourceCount: number;
  batchCount: number;
  dispose: () => void;
}

function defaultObject(node: THREE.Object3D) {
  return node.visible && node.layers.mask === 1 && node.renderOrder === 0 && node.frustumCulled
    && !Object.keys(node.userData).length && !node.animations.length
    && node.onBeforeRender === THREE.Object3D.prototype.onBeforeRender
    && node.onAfterRender === THREE.Object3D.prototype.onAfterRender
    && node.onBeforeShadow === THREE.Object3D.prototype.onBeforeShadow
    && node.onAfterShadow === THREE.Object3D.prototype.onAfterShadow;
}
function safeMaterial(mat: THREE.Material) {
  return [THREE.MeshStandardMaterial, THREE.MeshBasicMaterial, THREE.MeshLambertMaterial].some(c => mat.constructor === c)
    && mat.visible && !mat.transparent && mat.opacity === 1 && mat.depthTest && mat.depthWrite && mat.colorWrite
    && mat.blending === THREE.NormalBlending && !mat.stencilWrite && !mat.alphaHash && !mat.alphaToCoverage
    && !mat.alphaTest && !Object.keys(mat.userData).length
    && mat.onBeforeCompile === THREE.Material.prototype.onBeforeCompile
    && mat.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey
    && !(mat as THREE.MeshStandardMaterial).wireframe
    && !(mat as THREE.MeshStandardMaterial).displacementMap
    && (mat as THREE.MeshStandardMaterial).normalMapType !== THREE.ObjectSpaceNormalMap;
}
function layout(geo: THREE.BufferGeometry): string | null {
  const entries = Object.entries(geo.attributes).sort(([a], [b]) => a.localeCompare(b));
  const pos = geo.getAttribute('position');
  if (!pos || pos.count < 3 || !geo.getAttribute('normal') || Object.keys(geo.morphAttributes).length) return null;
  const n = geo.index?.count ?? pos.count;
  if (n % 3 || geo.drawRange.start !== 0 || geo.drawRange.count < n) return null;
  for (const [key, attr] of entries) {
    const size = key === 'position' || key === 'normal' ? [3] : key === 'uv' ? [2] : key === 'color' ? [3,4] : [];
    if (!(attr instanceof THREE.BufferAttribute) || !(attr.array instanceof Float32Array)
      || attr.normalized || attr.count !== pos.count || !size.includes(attr.itemSize)
      || !attr.array.every(Number.isFinite)) return null;
  }
  if (geo.index && !geo.index.array.every(i => Number.isInteger(i) && i >= 0 && i < pos.count)) return null;
  return (geo.index ? 'indexed' : 'arrays') + entries.map(([k,a]) => ':' + k + a.itemSize).join('');
}
type Source = { mesh: THREE.Mesh; matrix: THREE.Matrix4; vertices: number; key: string };

/** Helium's material batching, restricted to explicitly static dressing roots.
 * Preserve indexed geometry and culling cells; reject whole unsupported subtrees.
 * Source assets remain owned by the calling trackers.
 */
export function batchStaticMeshesByMaterial(root: THREE.Object3D, options: StaticMeshBatchOptions = {}): StaticMeshBatchResult {
  const group = new THREE.Group();
  group.name = options.groupName ?? 'StaticBatchedMeshes';
  const createdMeshes: THREE.Mesh[] = [];
  const createdGeos: THREE.BufferGeometry[] = [];
  const buckets = new Map<string, Source[]>();
  const cell = options.cellSize ?? 20, cap = options.maxVertices ?? 32768;
  let mergedSourceCount = 0;
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert();
  function collect(node: THREE.Object3D, sources: Source[]): boolean {
    if (options.skipObjects?.has(node) || !defaultObject(node) || node.name) return false;
    if (node.constructor === THREE.Mesh) {
      const mesh = node as THREE.Mesh;
      if (mesh.children.length || Array.isArray(mesh.material) || !safeMaterial(mesh.material)
        || mesh.raycast !== THREE.Mesh.prototype.raycast || mesh.customDepthMaterial || mesh.customDistanceMaterial) return false;
      const geo = mesh.geometry;
      const format = layout(geo);
      const matrix = new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld);
      if (!format || !matrix.elements.every(Number.isFinite) || matrix.determinant() <= 1e-10) return false;
      const vertices = geo.getAttribute('position').count;
      geo.computeBoundingBox();
      const bounds = geo.boundingBox!.clone().applyMatrix4(matrix), size = bounds.getSize(new THREE.Vector3());
      if (size.x > cell || size.z > cell || vertices > cap) return false;
      const center = bounds.getCenter(new THREE.Vector3());
      const key = [mesh.material.uuid, mesh.castShadow, mesh.receiveShadow, format, Math.floor(center.x/cell), Math.floor(center.z/cell)].join('|');
      sources.push({mesh,matrix,vertices,key});
      return true;
    }
    if (node.constructor !== THREE.Group && node.constructor !== THREE.Object3D) return false;
    return node.children.every(child => collect(child, sources));
  }
  if (cell > 0 && cap > 0 && defaultObject(root) && !options.skipObjects?.has(root)) {
    for (const child of root.children) {
      const sources: Source[] = [];
      if (!collect(child, sources)) continue;
      for (const s of sources) {
        if (!buckets.has(s.key)) buckets.set(s.key, []);
        buckets.get(s.key)!.push(s);
      }
    }
  }
  function merge(sources: Source[]) {
    if (sources.length < 2) return;
    const clones = sources.map(s => s.mesh.geometry.clone().applyMatrix4(s.matrix));
    const geo = mergeGeometries(clones, false);
    clones.forEach(g => g.dispose());
    if (!geo) return;
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    const first = sources[0].mesh;
    const mesh = new THREE.Mesh(geo, first.material);
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    group.add(mesh);
    createdMeshes.push(mesh);
    createdGeos.push(geo);
    for (const s of sources) s.mesh.removeFromParent();
    mergedSourceCount += sources.length;
  }
  for (const sources of buckets.values()) {
    let chunk: Source[] = [], vertices = 0;
    for (const s of sources) {
      if (vertices + s.vertices > cap) { merge(chunk); chunk = []; vertices = 0; }
      chunk.push(s); vertices += s.vertices;
    }
    merge(chunk);
  }
  if (createdMeshes.length) root.add(group);
  let disposed = false;
  return { group, createdMeshes, createdGeos, mergedSourceCount, batchCount: createdMeshes.length,
    dispose: () => { if (disposed) return; disposed = true; group.removeFromParent(); createdGeos.forEach(g => g.dispose()); } };
}
