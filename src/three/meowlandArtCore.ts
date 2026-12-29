import * as THREE from 'three';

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

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement | null; ctx: CanvasRenderingContext2D | null } {
  if (typeof document === 'undefined') return { canvas: null, ctx: null };
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(512, Math.max(16, w));
  canvas.height = Math.min(512, Math.max(16, h));
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

function makeDataFallback(rgba: [number, number, number, number], srgb: boolean): THREE.DataTexture {
  const tex = new THREE.DataTexture(new Uint8Array(rgba), 1, 1);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function finalizeTexture(
  canvas: HTMLCanvasElement | null,
  srgb: boolean,
  anisotropy: number,
  repeat: [number, number],
  fallbackRgba: [number, number, number, number]
): THREE.Texture {
  const tex = canvas ? new THREE.CanvasTexture(canvas) : makeDataFallback(fallbackRgba, srgb);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

export interface PbrTextureSet {
  map: THREE.Texture;
  roughnessMap: THREE.Texture;
  bumpMap: THREE.Texture;
  dispose: () => void;
}

/**
 * Generates seamless mossy carved stone block PBR maps (albedo + roughness + bump)
 * inspired by The Lost Compass temple walls and stepping pavers.
 */
export function createMossyStonePbrSet(options: {
  baseHex?: string;
  mortarHex?: string;
  mossHex?: string;
  mossAmount?: number;
  repeat?: [number, number];
  seed?: number;
  anisotropy?: number;
} = {}): PbrTextureSet {
  const {
    baseHex = '#b9ad92',
    mortarHex = '#6c6655',
    mossHex = '#669454',
    mossAmount = 0.42,
    repeat = [2, 2],
    seed = 7103,
    anisotropy = 4,
  } = options;
  const rand = mulberry32(seed);
  const size = 256;
  const colorC = makeCanvas(size, size);
  const roughC = makeCanvas(size, size);
  const bumpC = makeCanvas(size, size);

  if (colorC.ctx && roughC.ctx && bumpC.ctx) {
    const cCtx = colorC.ctx;
    const rCtx = roughC.ctx;
    const bCtx = bumpC.ctx;

    cCtx.fillStyle = mortarHex;
    cCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#e8e8e8';
    rCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#222222';
    bCtx.fillRect(0, 0, size, size);

    const rows = 4;
    const cols = 3;
    const rowH = size / rows;
    const colW = size / cols;
    const baseColor = new THREE.Color(baseHex);
    const mossColor = new THREE.Color(mossHex);
    const tmp = new THREE.Color();

    for (let r = 0; r < rows; r++) {
      const offsetX = r % 2 === 1 ? colW * 0.5 : 0;
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offsetX + 4;
        const y = r * rowH + 4;
        const bw = colW - 8;
        const bh = rowH - 8;
        const shade = 0.88 + rand() * 0.24;
        tmp.copy(baseColor).multiplyScalar(shade);

        cCtx.fillStyle = `#${tmp.getHexString()}`;
        cCtx.beginPath();
        cCtx.roundRect(x, y, bw, bh, 8);
        cCtx.fill();

        const rv = Math.round(170 + rand() * 55);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.beginPath();
        rCtx.roundRect(x, y, bw, bh, 8);
        rCtx.fill();

        const bv = Math.round(185 + rand() * 55);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.beginPath();
        bCtx.roundRect(x, y, bw, bh, 8);
        bCtx.fill();

        // Top soft highlight bevel
        cCtx.strokeStyle = 'rgba(255,250,235,0.28)';
        cCtx.lineWidth = 2;
        cCtx.beginPath();
        cCtx.roundRect(x + 2, y + 2, bw - 4, bh - 4, 6);
        cCtx.stroke();

        // Subtle stone pores & speckles
        for (let i = 0; i < 18; i++) {
          const sx = x + rand() * bw;
          const sy = y + rand() * bh;
          const sr = 1 + rand() * 3.2;
          cCtx.fillStyle = rand() > 0.5 ? 'rgba(60,52,40,0.16)' : 'rgba(255,255,245,0.14)';
          cCtx.beginPath();
          cCtx.arc(sx, sy, sr, 0, Math.PI * 2);
          cCtx.fill();
          bCtx.fillStyle = rand() > 0.5 ? 'rgba(90,90,90,0.35)' : 'rgba(255,255,255,0.2)';
          bCtx.beginPath();
          bCtx.arc(sx, sy, sr, 0, Math.PI * 2);
          bCtx.fill();
        }
      }
    }

    // Organic moss tufts clinging to mortar seams
    if (mossAmount > 0.01) {
      const tuftCount = Math.round(130 * mossAmount);
      for (let i = 0; i < tuftCount; i++) {
        const mx = rand() * size;
        const my = rand() * size;
        const nearSeam = (my % rowH) < 12 || (my % rowH) > rowH - 12 || rand() < 0.28;
        if (!nearSeam) continue;
        const mr = 3 + rand() * 8;
        tmp.copy(mossColor).multiplyScalar(0.82 + rand() * 0.36);
        cCtx.fillStyle = `rgba(${Math.round(tmp.r * 255)},${Math.round(tmp.g * 255)},${Math.round(tmp.b * 255)},${0.55 + rand() * 0.32})`;
        cCtx.beginPath();
        cCtx.arc(mx, my, mr, 0, Math.PI * 2);
        cCtx.fill();
        rCtx.fillStyle = 'rgb(235,235,235)';
        rCtx.beginPath();
        rCtx.arc(mx, my, mr, 0, Math.PI * 2);
        rCtx.fill();
        bCtx.fillStyle = 'rgba(220,220,220,0.35)';
        bCtx.beginPath();
        bCtx.arc(mx, my, mr * 0.85, 0, Math.PI * 2);
        bCtx.fill();
      }
    }
  }

  const map = finalizeTexture(colorC.canvas, true, anisotropy, repeat, [185, 173, 146, 255]);
  const roughnessMap = finalizeTexture(roughC.canvas, false, anisotropy, repeat, [205, 205, 205, 255]);
  const bumpMap = finalizeTexture(bumpC.canvas, false, anisotropy, repeat, [180, 180, 180, 255]);
  return {
    map,
    roughnessMap,
    bumpMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates tactile stylized terrain micro-grain (grass, moss, sand, or snow)
 * combined cleanly with vertex colors.
 */
export function createTerrainDetailTexture(options: {
  kind: 'lush' | 'sand' | 'snow' | 'stone';
  repeat?: [number, number];
  seed?: number;
  anisotropy?: number;
}): THREE.Texture {
  const { kind, repeat = [6, 6], seed = 4409, anisotropy = 4 } = options;
  const rand = mulberry32(seed);
  const { canvas, ctx } = makeCanvas(256, 256);
  if (ctx) {
    // Neutral bright base so vertex colors remain true and vibrant
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(0, 0, 256, 256);
    if (kind === 'lush') {
      for (let i = 0; i < 650; i++) {
        const x = rand() * 256;
        const y = rand() * 256;
        const h = 4 + rand() * 7;
        ctx.strokeStyle = rand() > 0.45 ? 'rgba(220,250,210,0.55)' : 'rgba(120,170,110,0.28)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rand() - 0.5) * 4, y - h);
        ctx.stroke();
      }
      for (let i = 0; i < 110; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,240,0.3)' : 'rgba(90,130,85,0.2)';
        ctx.beginPath();
        ctx.arc(rand() * 256, rand() * 256, 2 + rand() * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'sand') {
      for (let y = 0; y < 256; y += 10) {
        ctx.strokeStyle = 'rgba(205,175,130,0.22)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let x = 0; x <= 256; x += 16) {
          const wy = y + Math.sin(x * 0.05 + y * 0.1) * 2.5;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
      for (let i = 0; i < 360; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.38)' : 'rgba(180,145,95,0.22)';
        ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
      }
    } else if (kind === 'snow') {
      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = rand() > 0.35 ? 'rgba(255,255,255,0.55)' : 'rgba(190,218,245,0.25)';
        ctx.beginPath();
        ctx.arc(rand() * 256, rand() * 256, 2 + rand() * 9, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      for (let i = 0; i < 420; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.24)' : 'rgba(110,115,120,0.22)';
        ctx.beginPath();
        ctx.arc(rand() * 256, rand() * 256, 1.5 + rand() * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return finalizeTexture(canvas, true, anisotropy, repeat, [245, 245, 245, 255]);
}

/**
 * Generates an animated-ready turquoise water/waterfall streak texture with bright white foam crests.
 */
export function createWaterfallTexture(anisotropy = 4): THREE.Texture {
  const { canvas, ctx } = makeCanvas(256, 256);
  const rand = mulberry32(9203);
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, '#58c9dc');
    grad.addColorStop(0.5, '#38b6d1');
    grad.addColorStop(1, '#58c9dc');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 48; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const len = 34 + rand() * 88;
      const w = 2.5 + rand() * 7;
      ctx.fillStyle = rand() > 0.35 ? 'rgba(240, 253, 255, 0.52)' : 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.roundRect(x, y, w, len, w * 0.5);
      ctx.fill();
      if (y + len > 256) {
        ctx.beginPath();
        ctx.roundRect(x, y - 256, w, len, w * 0.5);
        ctx.fill();
      }
    }
    // Soft crest foam band
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let x = 0; x < 256; x += 24) {
      ctx.beginPath();
      ctx.arc(x + rand() * 12, 10 + rand() * 8, 8 + rand() * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeTexture(canvas, true, anisotropy, [1, 1.3], [70, 190, 214, 255]);
}

/**
 * Generates weathered warm timber planks texture for bridges, docks, and jungle huts.
 */
export function createTimberTexture(baseHex = '#b8895a', anisotropy = 4, repeat: [number, number] = [1, 1]): THREE.Texture {
  const { canvas, ctx } = makeCanvas(256, 256);
  const rand = mulberry32(5519);
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    const planks = 6;
    const pw = 256 / planks;
    const base = new THREE.Color(baseHex);
    const tmp = new THREE.Color();
    for (let i = 0; i < planks; i++) {
      tmp.copy(base).multiplyScalar(0.88 + rand() * 0.24);
      ctx.fillStyle = `#${tmp.getHexString()}`;
      ctx.fillRect(i * pw + 2, 0, pw - 4, 256);
      ctx.fillStyle = 'rgba(58, 36, 18, 0.34)';
      ctx.fillRect(i * pw, 0, 2, 256);
      ctx.strokeStyle = 'rgba(72, 44, 22, 0.16)';
      for (let g = 0; g < 6; g++) {
        ctx.lineWidth = 1.2 + rand() * 1.4;
        const gx = i * pw + 5 + rand() * (pw - 10);
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.bezierCurveTo(gx + (rand() - 0.5) * 8, 86, gx + (rand() - 0.5) * 8, 172, gx, 256);
        ctx.stroke();
      }
      // Nail heads
      ctx.fillStyle = 'rgba(65, 45, 32, 0.55)';
      ctx.beginPath();
      ctx.arc(i * pw + pw * 0.28, 18, 2.2, 0, Math.PI * 2);
      ctx.arc(i * pw + pw * 0.72, 238, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeTexture(canvas, true, anisotropy, repeat, [184, 137, 90, 255]);
}

/**
 * Generates golden compass medallion dial texture (used on Compass Atoll temple wall & pedestal).
 */
export function createCompassDialTexture(anisotropy = 4): THREE.Texture {
  const { canvas, ctx } = makeCanvas(256, 256);
  if (ctx) {
    ctx.fillStyle = '#fef6d8';
    ctx.fillRect(0, 0, 256, 256);

    const cx = 128;
    const cy = 128;
    const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 120);
    grad.addColorStop(0, '#fffdf0');
    grad.addColorStop(0.75, '#f6e7b2');
    grad.addColorStop(1, '#d8aa4b');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 120, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#9c6f23';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 114, 0, Math.PI * 2);
    ctx.stroke();

    // Ticks
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const inner = i % 3 === 0 ? 78 : 92;
      ctx.strokeStyle = i % 3 === 0 ? '#1e293b' : '#785a28';
      ctx.lineWidth = i % 3 === 0 ? 6 : 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * 106, cy + Math.sin(a) * 106);
      ctx.stroke();
    }

    // Cardinal rose
    ctx.fillStyle = '#dc6b4d';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 82);
    ctx.lineTo(cx + 16, cy);
    ctx.lineTo(cx - 16, cy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(cx, cy + 82);
    ctx.lineTo(cx + 16, cy);
    ctx.lineTo(cx - 16, cy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = finalizeTexture(canvas, true, anisotropy, [1, 1], [254, 246, 216, 255]);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export interface ArtAssetTracker {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
}

/**
 * Builds a composite curved tropical palm tree (segmented curved trunk + tapered arching fronds + coconuts)
 * inspired by The Lost Compass jungle art direction. Bottom-center anchored at y = 0.
 */
export function buildStylizedPalmGroup(
  scale: number,
  seed: number,
  trunkMat: THREE.Material,
  frondMat: THREE.Material,
  frondAltMat: THREE.Material,
  coconutMat: THREE.Material,
  tracker: ArtAssetTracker,
  detail: 'low' | 'standard' = 'standard'
): THREE.Group {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  const segCount = detail === 'low' ? 3 : 5;
  const totalH = (3.4 + rand() * 0.7) * scale;
  const leanX = (rand() - 0.5) * 0.55 * scale;
  const leanZ = (rand() - 0.5) * 0.45 * scale;

  let curX = 0;
  let curY = 0;
  let curZ = 0;
  const segH = totalH / segCount;

  for (let i = 0; i < segCount; i++) {
    const t0 = i / segCount;
    const t1 = (i + 1) / segCount;
    const rBot = (0.21 - t0 * 0.08) * scale;
    const rTop = (0.21 - t1 * 0.08) * scale;
    const seg = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(rTop, rBot, segH * 1.08, 7)),
      trunkMat
    );
    const nx = leanX * t1 * t1;
    const nz = leanZ * t1 * t1;
    seg.position.set((curX + nx) * 0.5, curY + segH * 0.5, (curZ + nz) * 0.5);
    seg.rotation.z = -(nx - curX) / Math.max(0.01, segH) * 0.75;
    seg.rotation.x = (nz - curZ) / Math.max(0.01, segH) * 0.75;
    seg.castShadow = true;
    seg.receiveShadow = true;
    group.add(seg);
    curX = nx;
    curY += segH;
    curZ = nz;
  }

  // Crown cluster
  const crown = new THREE.Group();
  crown.position.set(curX, curY - 0.06 * scale, curZ);

  const frondCount = detail === 'low' ? 5 : 8;
  const frondGeo = tracker.trackGeo(
    (() => {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.quadraticCurveTo(0.28, 0.55, 0.22, 1.15);
      shape.quadraticCurveTo(0.09, 1.55, 0, 1.78);
      shape.quadraticCurveTo(-0.09, 1.55, -0.22, 1.15);
      shape.quadraticCurveTo(-0.28, 0.55, 0, 0);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.035,
        bevelEnabled: false,
        curveSegments: 5,
      });
      // Bend frond gracefully downward along length (+Y becomes forward +Z arching)
      const pos = geo.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < pos.count; k++) {
        const lx = pos.getX(k);
        const ly = pos.getY(k);
        const lz = pos.getZ(k);
        const t = Math.min(1, Math.max(0, ly / 1.78));
        const archY = Math.sin(t * Math.PI * 0.85) * 0.34 - t * t * 0.62;
        pos.setXYZ(k, lx, archY + lz, ly);
      }
      geo.computeVertexNormals();
      return geo;
    })()
  );

  for (let f = 0; f < frondCount; f++) {
    const yaw = (f / frondCount) * Math.PI * 2 + rand() * 0.25;
    const mat = f % 2 === 0 ? frondMat : frondAltMat;
    const frond = new THREE.Mesh(frondGeo, mat);
    const fs = (f % 2 === 0 ? 1.05 : 0.88) * scale;
    frond.scale.setScalar(fs);
    frond.rotation.y = yaw;
    frond.rotation.x = f % 2 === 0 ? 0.14 : -0.18;
    frond.castShadow = true;
    crown.add(frond);
  }

  // Tiny coconut cluster
  const cocoGeo = tracker.trackGeo(new THREE.SphereGeometry(0.11 * scale, 7, 6));
  for (let c = 0; c < 3; c++) {
    const ca = (c / 3) * Math.PI * 2;
    const coco = new THREE.Mesh(cocoGeo, coconutMat);
    coco.position.set(Math.cos(ca) * 0.14 * scale, -0.1 * scale, Math.sin(ca) * 0.14 * scale);
    crown.add(coco);
  }

  group.add(crown);
  return group;
}

/**
 * Builds a multi-tier stylized alpine conifer pine with optional snow dusting. Bottom-center anchored at y = 0.
 */
export function buildStylizedPineGroup(
  scale: number,
  frosted: boolean,
  trunkMat: THREE.Material,
  darkMat: THREE.Material,
  lightMat: THREE.Material,
  snowMat: THREE.Material,
  tracker: ArtAssetTracker
): THREE.Group {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.15 * scale, 0.26 * scale, 1.55 * scale, 8)),
    trunkMat
  );
  trunk.position.y = 0.77 * scale;
  trunk.castShadow = true;
  group.add(trunk);

  const tiers: Array<[number, number, number, THREE.Material]> = [
    [1.22, 1.7, 1.85, darkMat],
    [0.92, 1.48, 2.75, lightMat],
    [0.58, 1.25, 3.55, darkMat],
  ];
  tiers.forEach(([r, h, y, m], idx) => {
    const cone = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(r * scale, h * scale, 8)), m);
    cone.position.y = y * scale;
    cone.rotation.y = idx * 0.45;
    cone.castShadow = true;
    cone.receiveShadow = true;
    group.add(cone);
    if (frosted) {
      const cap = new THREE.Mesh(
        tracker.trackGeo(new THREE.ConeGeometry(r * 0.74 * scale, h * 0.42 * scale, 8)),
        snowMat
      );
      cap.position.y = (y + h * 0.3) * scale;
      cap.rotation.y = idx * 0.45;
      group.add(cap);
    }
  });
  return group;
}

/**
 * Builds a lush broadleaf jungle bush cluster with optional tropical blossoms (pink / coral / gold).
 */
export interface JungleFloraMaterialCache {
  flowerByHex: Map<number, THREE.MeshStandardMaterial>;
  centerMat?: THREE.MeshStandardMaterial;
}

export function buildJungleFloraCluster(
  scale: number,
  seed: number,
  leafMat: THREE.Material,
  leafAltMat: THREE.Material,
  flowerColorHex: number | null,
  tracker: ArtAssetTracker,
  matCache?: JungleFloraMaterialCache
): THREE.Group {
  const rand = mulberry32(seed);
  const group = new THREE.Group();

  const mound = new THREE.Mesh(
    tracker.trackGeo(new THREE.DodecahedronGeometry(0.46 * scale, 1)),
    leafMat
  );
  mound.scale.set(1.25, 0.72, 1.15);
  mound.position.y = 0.24 * scale;
  mound.castShadow = true;
  mound.receiveShadow = true;
  group.add(mound);

  const bladeGeo = tracker.trackGeo(new THREE.ConeGeometry(0.18 * scale, 0.68 * scale, 4));
  bladeGeo.rotateX(Math.PI * 0.36);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rand() * 0.4;
    const leaf = new THREE.Mesh(bladeGeo, i % 2 === 0 ? leafAltMat : leafMat);
    leaf.position.set(Math.cos(a) * 0.34 * scale, 0.26 * scale, Math.sin(a) * 0.34 * scale);
    leaf.rotation.y = -a + Math.PI * 0.5;
    leaf.castShadow = true;
    group.add(leaf);
  }

  if (flowerColorHex !== null) {
    let flowerMat = matCache?.flowerByHex.get(flowerColorHex);
    if (!flowerMat) {
      flowerMat = tracker.trackMat(new THREE.MeshStandardMaterial({ color: flowerColorHex, roughness: 0.45 }));
      matCache?.flowerByHex.set(flowerColorHex, flowerMat);
    }
    let centerMat = matCache?.centerMat;
    if (!centerMat) {
      centerMat = tracker.trackMat(new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.4 }));
      if (matCache) matCache.centerMat = centerMat;
    }
    const count = 1 + Math.floor(rand() * 2);
    for (let f = 0; f < count; f++) {
      const fx = (rand() - 0.5) * 0.55 * scale;
      const fz = (rand() - 0.5) * 0.55 * scale;
      const fy = (0.48 + rand() * 0.14) * scale;
      const blossom = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.14 * scale, 0.08 * scale, 0.06 * scale, 5)),
        flowerMat
      );
      blossom.position.set(fx, fy, fz);
      blossom.rotation.set((rand() - 0.5) * 0.4, rand() * Math.PI, (rand() - 0.5) * 0.4);
      const bud = new THREE.Mesh(
        tracker.trackGeo(new THREE.SphereGeometry(0.055 * scale, 6, 6)),
        centerMat
      );
      bud.position.set(fx, fy + 0.03 * scale, fz);
      group.add(blossom, bud);
    }
  }
  return group;
}

/**
 * Builds a wooden rope-post jungle bridge (walkable deck + side posts + sagging rope cords).
 * Centered at x=0, z=0, deck top flush at y=deckHeight.
 */
export function buildRopeBridgeGroup(
  length: number,
  width: number,
  timberMat: THREE.Material,
  darkWoodMat: THREE.Material,
  ropeMat: THREE.Material,
  tracker: ArtAssetTracker,
  deckThickness = 0.24
): { group: THREE.Group; walkableDeck: THREE.Mesh } {
  const group = new THREE.Group();
  const walkableDeck = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(length, deckThickness, width)),
    timberMat
  );
  walkableDeck.position.y = -deckThickness * 0.5;
  walkableDeck.castShadow = true;
  walkableDeck.receiveShadow = true;
  group.add(walkableDeck);

  // Decorative cross-planks sitting cleanly slightly proud without z-fighting
  const plankCount = Math.max(4, Math.floor(length / 0.55));
  const plankGeo = tracker.trackGeo(new THREE.BoxGeometry(0.4, 0.05, width + 0.14));
  for (let i = 0; i < plankCount; i++) {
    const t = plankCount === 1 ? 0 : (i / (plankCount - 1)) - 0.5;
    const plank = new THREE.Mesh(plankGeo, timberMat);
    plank.position.set(t * (length - 0.5), 0.025, 0);
    plank.receiveShadow = true;
    group.add(plank);
  }

  // Side railing posts + rope handrails
  const postCount = Math.max(3, Math.floor(length / 2.2) + 1);
  const postGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 1.05, 8));
  const sideZ = width * 0.5 + 0.06;

  [-sideZ, sideZ].forEach((sz) => {
    const ropePts: THREE.Vector3[] = [];
    for (let i = 0; i < postCount; i++) {
      const t = postCount === 1 ? 0 : (i / (postCount - 1)) - 0.5;
      const px = t * (length - 0.2);
      const post = new THREE.Mesh(postGeo, darkWoodMat);
      post.position.set(px, 0.48, sz);
      post.castShadow = true;
      group.add(post);
      ropePts.push(new THREE.Vector3(px, 0.88, sz));
      if (i < postCount - 1) {
        const nextX = ((i + 1) / (postCount - 1) - 0.5) * (length - 0.2);
        ropePts.push(new THREE.Vector3((px + nextX) * 0.5, 0.72, sz));
      }
    }
    const curve = new THREE.CatmullRomCurve3(ropePts);
    const ropeGeo = tracker.trackGeo(new THREE.TubeGeometry(curve, 18, 0.036, 6, false));
    const rope = new THREE.Mesh(ropeGeo, ropeMat);
    rope.castShadow = true;
    group.add(rope);
  });

  return { group, walkableDeck };
}

/**
 * Builds a cute thatched wooden jungle hut inspired by The Lost Compass scene.
 */
export function buildThatchedHutGroup(
  width: number,
  depth: number,
  height: number,
  timberMat: THREE.Material,
  darkWoodMat: THREE.Material,
  thatchMat: THREE.Material,
  doorMat: THREE.Material,
  tracker: ArtAssetTracker
): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width, height * 0.62, depth)),
    timberMat
  );
  body.position.y = height * 0.31;
  body.castShadow = true;
  body.receiveShadow = true;

  const door = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width * 0.34, height * 0.42, 0.1)),
    doorMat
  );
  door.position.set(0, height * 0.21, depth * 0.5 + 0.02);

  // Two sloped gable roof halves
  const roofLen = Math.hypot(width * 0.65, height * 0.48);
  const roofSlopeAngle = Math.atan2(height * 0.48, width * 0.58);
  const halfGeo = tracker.trackGeo(new THREE.BoxGeometry(roofLen, 0.18, depth + 0.56));
  const roofL = new THREE.Mesh(halfGeo, thatchMat);
  roofL.position.set(-width * 0.29, height * 0.78, 0);
  roofL.rotation.z = roofSlopeAngle;
  roofL.castShadow = true;

  const roofR = new THREE.Mesh(halfGeo, thatchMat);
  roofR.position.set(width * 0.29, height * 0.78, 0);
  roofR.rotation.z = -roofSlopeAngle;
  roofR.castShadow = true;

  const ridge = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.11, 0.11, depth + 0.64, 8)),
    darkWoodMat
  );
  ridge.rotation.x = Math.PI / 2;
  ridge.position.y = height * 0.99;

  group.add(body, door, roofL, roofR, ridge);
  return group;
}

/**
 * Builds a stylized brass-trimmed adventure chest with articulated rear-hinged lid pivot.
 */
export function buildAdventureChestGroup(
  scale: number,
  woodMat: THREE.Material,
  brassMat: THREE.Material,
  glowFishMat: THREE.Material,
  tracker: ArtAssetTracker
): {
  group: THREE.Group;
  lidPivot: THREE.Group;
  rewardFish: THREE.Group;
} {
  const group = new THREE.Group();
  const w = 1.25 * scale;
  const h = 0.62 * scale;
  const d = 0.82 * scale;

  const base = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(w, h, d)), woodMat);
  base.position.y = h * 0.5;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Brass corner bands + lock clasp
  [-w * 0.42, w * 0.42].forEach((bx) => {
    const strap = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(0.11 * scale, h + 0.04 * scale, d + 0.04 * scale)),
      brassMat
    );
    strap.position.set(bx, h * 0.5, 0);
    group.add(strap);
  });
  const lockPlate = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(0.24 * scale, 0.24 * scale, 0.08 * scale)),
    brassMat
  );
  lockPlate.position.set(0, h * 0.72, d * 0.5 + 0.02 * scale);
  group.add(lockPlate);

  // Rear-hinged lid pivot
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, h, -d * 0.5);
  const lidBase = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(w + 0.04 * scale, 0.16 * scale, d + 0.04 * scale)),
    woodMat
  );
  lidBase.position.set(0, 0.08 * scale, d * 0.5);
  lidBase.castShadow = true;
  const lidArch = new THREE.Mesh(
    tracker.trackGeo(
      new THREE.CylinderGeometry(d * 0.46, d * 0.46, w + 0.02 * scale, 12, 1, false, 0, Math.PI)
    ),
    woodMat
  );
  lidArch.rotation.z = Math.PI / 2;
  lidArch.rotation.x = -Math.PI / 2;
  lidArch.position.set(0, 0.16 * scale, d * 0.5);
  lidArch.castShadow = true;
  lidPivot.add(lidBase, lidArch);
  group.add(lidPivot);

  // Golden treasure fish inside chest (rises on OPEN)
  const rewardFish = new THREE.Group();
  rewardFish.position.set(0, h * 0.72, 0);
  rewardFish.visible = false;
  const fishBody = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.22 * scale, 12, 10)),
    glowFishMat
  );
  fishBody.scale.set(1.55, 0.85, 0.62);
  const fishTail = new THREE.Mesh(
    tracker.trackGeo(new THREE.ConeGeometry(0.18 * scale, 0.28 * scale, 6)),
    glowFishMat
  );
  fishTail.rotation.z = Math.PI / 2;
  fishTail.position.set(-0.34 * scale, 0, 0);
  rewardFish.add(fishBody, fishTail);
  group.add(rewardFish);

  return { group, lidPivot, rewardFish };
}

/**
 * Builds a gnarled coastal cypress tree with curved trunk and layered rounded crowns.
 * Bottom-center anchored at y = 0.
 */
export function buildTwistedCypressGroup(
  scale: number,
  seed: number,
  trunkMat: THREE.Material,
  leafMat: THREE.Material,
  leafAltMat: THREE.Material,
  tracker: ArtAssetTracker
): THREE.Group {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  const leanX = (rand() - 0.5) * 0.42 * scale;
  const leanZ = (rand() - 0.5) * 0.36 * scale;

  const lower = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.16 * scale, 0.27 * scale, 1.45 * scale, 8)),
    trunkMat
  );
  lower.position.set(leanX * 0.25, 0.72 * scale, leanZ * 0.25);
  lower.rotation.z = -leanX * 0.22;
  lower.castShadow = true;
  lower.receiveShadow = true;

  const upper = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.1 * scale, 0.16 * scale, 1.35 * scale, 7)),
    trunkMat
  );
  upper.position.set(leanX * 0.68, 1.88 * scale, leanZ * 0.68);
  upper.rotation.z = -leanX * 0.32;
  upper.rotation.x = leanZ * 0.28;
  upper.castShadow = true;
  group.add(lower, upper);

  const crowns: Array<[number, number, number, number, THREE.Material]> = [
    [leanX * 0.85 - 0.45 * scale, 2.38 * scale, leanZ * 0.7, 0.82 * scale, leafMat],
    [leanX * 0.9 + 0.42 * scale, 2.55 * scale, leanZ * 0.85 + 0.22 * scale, 0.74 * scale, leafAltMat],
    [leanX * 1.0, 3.12 * scale, leanZ * 0.95 - 0.1 * scale, 0.92 * scale, leafMat],
  ];
  crowns.forEach(([cx, cy, cz, r, mat]) => {
    const puff = new THREE.Mesh(tracker.trackGeo(new THREE.DodecahedronGeometry(r, 1)), mat);
    puff.scale.set(1.18, 0.82, 1.12);
    puff.position.set(cx, cy, cz);
    puff.castShadow = true;
    puff.receiveShadow = true;
    group.add(puff);
  });

  return group;
}

/**
 * Builds either a ribbed desert saguaro cactus with blooms or sun-baked acacia scrub.
 * Bottom-center anchored at y = 0.
 */
export function buildDesertCactusOrScrubGroup(
  scale: number,
  seed: number,
  cactusMat: THREE.Material,
  woodMat: THREE.Material,
  bloomMat: THREE.Material,
  tracker: ArtAssetTracker
): THREE.Group {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  const isCactus = rand() > 0.32;

  if (isCactus) {
    const h = (1.6 + rand() * 0.7) * scale;
    const stem = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.18 * scale, 0.22 * scale, h, 8)),
      cactusMat
    );
    stem.position.y = h * 0.5;
    stem.castShadow = true;
    const cap = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(0.18 * scale, 8, 6)),
      cactusMat
    );
    cap.position.y = h;
    group.add(stem, cap);

    // Two side arms
    [-1, 1].forEach((side, idx) => {
      const armH = (0.55 + rand() * 0.35) * scale;
      const elbowY = h * (0.44 + idx * 0.16);
      const horz = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.12 * scale, 0.13 * scale, 0.44 * scale, 7)),
        cactusMat
      );
      horz.rotation.z = Math.PI / 2;
      horz.position.set(side * 0.28 * scale, elbowY, 0);
      const vert = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.12 * scale, 0.13 * scale, armH, 7)),
        cactusMat
      );
      vert.position.set(side * 0.48 * scale, elbowY + armH * 0.5, 0);
      vert.castShadow = true;
      group.add(horz, vert);
    });

    const flower = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(0.1 * scale, 6, 5)),
      bloomMat
    );
    flower.position.y = h + 0.16 * scale;
    group.add(flower);
  } else {
    // Low dry desert acacia scrub
    const trunk = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.09 * scale, 0.16 * scale, 1.35 * scale, 7)),
      woodMat
    );
    trunk.position.y = 0.68 * scale;
    trunk.rotation.z = (rand() - 0.5) * 0.25;
    trunk.castShadow = true;
    const canopy = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(1.18 * scale, 0.45 * scale, 0.38 * scale, 9)),
      cactusMat
    );
    canopy.position.y = 1.46 * scale;
    canopy.castShadow = true;
    group.add(trunk, canopy);
  }

  return group;
}

/**
 * Builds a crystalline quartz/aurora spire cluster anchored in rock. Bottom-center at y = 0.
 */
export function buildCrystalClusterGroup(
  scale: number,
  seed: number,
  crystalMat: THREE.Material,
  rockMat: THREE.Material,
  tracker: ArtAssetTracker
): THREE.Group {
  const rand = mulberry32(seed);
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(
    tracker.trackGeo(new THREE.DodecahedronGeometry(0.54 * scale, 0)),
    rockMat
  );
  plinth.scale.set(1.25, 0.52, 1.15);
  plinth.position.y = 0.18 * scale;
  plinth.receiveShadow = true;
  group.add(plinth);

  const count = 4;
  for (let i = 0; i < count; i++) {
    const h = (0.75 + rand() * 0.85) * scale;
    const r = (0.14 + rand() * 0.1) * scale;
    const shard = new THREE.Mesh(
      tracker.trackGeo(new THREE.ConeGeometry(r, h, 5)),
      crystalMat
    );
    const ang = (i / count) * Math.PI * 2 + rand() * 0.4;
    const off = i === 0 ? 0 : 0.22 * scale;
    shard.position.set(Math.cos(ang) * off, h * 0.5 + 0.15 * scale, Math.sin(ang) * off);
    shard.rotation.set(Math.sin(ang) * 0.26, rand() * Math.PI, -Math.cos(ang) * 0.26);
    shard.castShadow = true;
    group.add(shard);
  }

  return group;
}

/**
 * Builds a weathered stone guardian cat totem / mossy ruin statue. Bottom-center at y = 0.
 */
export function buildStoneStatueGroup(
  scale: number,
  stoneMat: THREE.Material,
  mossMat: THREE.Material,
  eyeGlowMat: THREE.Material,
  tracker: ArtAssetTracker
): THREE.Group {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(1.1 * scale, 0.36 * scale, 1.1 * scale)),
    stoneMat
  );
  plinth.position.y = 0.18 * scale;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const torso = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.3 * scale, 0.42 * scale, 1.05 * scale, 8)),
    stoneMat
  );
  torso.position.y = 0.88 * scale;
  torso.castShadow = true;

  const head = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.3 * scale, 10, 8)),
    stoneMat
  );
  head.position.y = 1.56 * scale;
  head.castShadow = true;

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(
      tracker.trackGeo(new THREE.ConeGeometry(0.11 * scale, 0.26 * scale, 4)),
      stoneMat
    );
    ear.position.set(side * 0.18 * scale, 1.84 * scale, 0);
    ear.rotation.z = -side * 0.22;

    const eye = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(0.045 * scale, 6, 5)),
      eyeGlowMat
    );
    eye.position.set(side * 0.1 * scale, 1.58 * scale, 0.26 * scale);
    group.add(ear, eye);
  });

  const mossCap = new THREE.Mesh(
    tracker.trackGeo(new THREE.DodecahedronGeometry(0.24 * scale, 0)),
    mossMat
  );
  mossCap.scale.set(1.3, 0.42, 1.1);
  mossCap.position.set(-0.22 * scale, 0.38 * scale, 0.26 * scale);

  group.add(plinth, torso, head, mossCap);
  return group;
}

/**
 * Builds a rustic timber & rope fence/railing segment centered along local X axis.
 * Bottom-center anchored at y = 0.
 */
export function buildFenceSegmentGroup(
  length: number,
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  ropeMat: THREE.Material,
  tracker: ArtAssetTracker
): THREE.Group {
  const group = new THREE.Group();
  const postCount = Math.max(2, Math.round(length / 1.45) + 1);
  const postGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.075, 0.095, 0.96, 7));

  for (let i = 0; i < postCount; i++) {
    const t = postCount === 1 ? 0 : i / (postCount - 1) - 0.5;
    const post = new THREE.Mesh(postGeo, darkWoodMat);
    post.position.set(t * length, 0.46, 0);
    post.castShadow = true;
    group.add(post);
  }

  const railTop = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(length, 0.08, 0.08)),
    woodMat
  );
  railTop.position.y = 0.78;
  railTop.castShadow = true;

  const railMid = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(length, 0.06, 0.06)),
    ropeMat
  );
  railMid.position.y = 0.46;

  group.add(railTop, railMid);
  return group;
}

/**
 * Builds a hanging vine / liana curtain anchored at top y = 0 draping downward (-Y).
 */
export function buildHangingVineCurtainGroup(
  width: number,
  dropHeight: number,
  vineMat: THREE.Material,
  leafMat: THREE.Material,
  blossomMat: THREE.Material | null,
  seed: number,
  tracker: ArtAssetTracker
): THREE.Group {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  const strands = Math.max(3, Math.round(width * 2.2));
  const leafGeo = tracker.trackGeo(new THREE.DodecahedronGeometry(0.11, 0));

  for (let i = 0; i < strands; i++) {
    const u = strands === 1 ? 0 : i / (strands - 1) - 0.5;
    const sx = u * width;
    const len = dropHeight * (0.55 + rand() * 0.45);
    const strand = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.024, 0.015, len, 5)),
      vineMat
    );
    strand.position.set(sx, -len * 0.5, (rand() - 0.5) * 0.14);
    strand.rotation.z = (rand() - 0.5) * 0.12;
    group.add(strand);

    const leavesOnStrand = 2 + Math.floor(rand() * 3);
    for (let l = 0; l < leavesOnStrand; l++) {
      const ly = -len * (0.25 + (l / leavesOnStrand) * 0.72);
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.scale.set(0.95, 1.35, 0.55);
      leaf.position.set(sx + (rand() - 0.5) * 0.08, ly, (rand() - 0.5) * 0.08);
      group.add(leaf);
    }

    if (blossomMat && i % 2 === 0) {
      const bloom = new THREE.Mesh(leafGeo, blossomMat);
      bloom.scale.setScalar(0.72);
      bloom.position.set(sx, -len * (0.45 + rand() * 0.45), 0.06);
      group.add(bloom);
    }
  }
  return group;
}

/**
 * Builds each island's distinct signature courtyard / terrace centerpiece extras
 * so no two islands share identical architectural silhouettes.
 */
export function buildBiomeHeroLandmarkExtras(
  islandId: string,
  stoneMat: THREE.Material,
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  brassMat: THREE.Material,
  accentMat: THREE.Material,
  glowMat: THREE.Material,
  tracker: ArtAssetTracker
): THREE.Group {
  const group = new THREE.Group();

  if (islandId === 'lantern-cove') {
    // Crimson Coral Torii Gate + hanging glowing paper lanterns
    for (const sx of [-1.45, 1.45]) {
      const pillar = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.16, 0.2, 3.2, 9)),
        accentMat
      );
      pillar.position.set(sx, 1.6, 0);
      pillar.castShadow = true;
      group.add(pillar);
    }
    const lintelTop = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(3.85, 0.28, 0.36)),
      accentMat
    );
    lintelTop.position.y = 3.2;
    lintelTop.castShadow = true;
    const lintelSub = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(3.25, 0.18, 0.24)),
      darkWoodMat
    );
    lintelSub.position.y = 2.65;
    group.add(lintelTop, lintelSub);
    for (const lx of [-0.95, 0.95]) {
      const orb = new THREE.Mesh(
        tracker.trackGeo(new THREE.SphereGeometry(0.22, 8, 6)),
        glowMat
      );
      orb.position.set(lx, 2.34, 0);
      group.add(orb);
    }
  } else if (islandId === 'compass-atoll') {
    // Carved Brass Compass Sundial Plinth
    const plinth = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.92, 1.15, 0.85, 8)),
      stoneMat
    );
    plinth.position.y = 0.42;
    plinth.castShadow = true;
    const dialRing = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(0.75, 0.08, 8, 20)),
      brassMat
    );
    dialRing.rotation.x = Math.PI / 2;
    dialRing.position.y = 0.9;
    const gnomon = new THREE.Mesh(
      tracker.trackGeo(new THREE.ConeGeometry(0.18, 0.88, 4)),
      brassMat
    );
    gnomon.position.y = 1.32;
    gnomon.rotation.x = 0.22;
    group.add(plinth, dialRing, gnomon);
  } else if (islandId === 'mist-observatory') {
    // Brass Equatorial Astrolabe Armillary Sphere
    const base = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.75, 0.95, 0.95, 10)),
      stoneMat
    );
    base.position.y = 0.48;
    const ringA = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(0.82, 0.06, 8, 24)),
      brassMat
    );
    ringA.position.y = 1.72;
    const ringB = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(0.68, 0.05, 8, 22)),
      brassMat
    );
    ringB.position.y = 1.72;
    ringB.rotation.y = Math.PI * 0.42;
    ringB.rotation.x = Math.PI * 0.25;
    const starCore = new THREE.Mesh(
      tracker.trackGeo(new THREE.OctahedronGeometry(0.24, 0)),
      glowMat
    );
    starCore.position.y = 1.72;
    group.add(base, ringA, ringB, starCore);
  } else if (islandId === 'aurora-citadel') {
    // Floating Starlight Prism Shrine
    const dais = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(1.15, 1.35, 0.48, 6)),
      stoneMat
    );
    dais.position.y = 0.24;
    const shard = new THREE.Mesh(
      tracker.trackGeo(new THREE.OctahedronGeometry(0.65, 0)),
      glowMat
    );
    shard.scale.set(0.78, 1.55, 0.78);
    shard.position.y = 1.68;
    const ring = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(0.95, 0.06, 8, 24)),
      accentMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.48;
    group.add(dais, shard, ring);
  } else if (islandId === 'oasis-dunes') {
    // Desert Sun-Gate Archway + Spice Amphora Urns
    for (const sx of [-1.4, 1.4]) {
      const col = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(0.55, 2.75, 0.55)),
        stoneMat
      );
      col.position.set(sx, 1.38, 0);
      col.castShadow = true;
      const urn = new THREE.Mesh(
        tracker.trackGeo(new THREE.SphereGeometry(0.32, 8, 7)),
        accentMat
      );
      urn.scale.set(0.9, 1.25, 0.9);
      urn.position.set(sx * 1.45, 0.38, 0.35);
      group.add(col, urn);
    }
    const lintel = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(3.55, 0.42, 0.62)),
      stoneMat
    );
    lintel.position.y = 2.86;
    const sunHalo = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(0.52, 0.07, 7, 18)),
      brassMat
    );
    sunHalo.position.y = 3.45;
    group.add(lintel, sunHalo);
  } else if (islandId === 'coral-lagoon') {
    // Carved Coral Totem Arch + Driftwood Bench
    for (const sx of [-1.3, 1.3]) {
      const post = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.2, 0.28, 2.8, 7)),
        woodMat
      );
      post.position.set(sx, 1.4, 0);
      post.castShadow = true;
      const shellCap = new THREE.Mesh(
        tracker.trackGeo(new THREE.OctahedronGeometry(0.32, 0)),
        glowMat
      );
      shellCap.position.set(sx, 2.95, 0);
      group.add(post, shellCap);
    }
    const beam = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 3.2, 7)),
      darkWoodMat
    );
    beam.rotation.z = Math.PI / 2;
    beam.position.y = 2.55;
    group.add(beam);
  } else if (islandId === 'citrus-harbor') {
    // Mediterranean Terracotta Urn Fountain Courtyard Planters
    const plinth = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(1.15, 1.3, 0.55, 12)),
      stoneMat
    );
    plinth.position.y = 0.28;
    const urn = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.62, 0.36, 0.95, 10)),
      accentMat
    );
    urn.position.y = 1.02;
    const citrusOrb = new THREE.Mesh(
      tracker.trackGeo(new THREE.DodecahedronGeometry(0.65, 1)),
      woodMat
    );
    citrusOrb.position.y = 1.85;
    group.add(plinth, urn, citrusOrb);
  } else {
    // Frost Hearth: Runic Ember Forge Cairn
    const hearthRing = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(1.25, 1.45, 0.65, 8)),
      stoneMat
    );
    hearthRing.position.y = 0.32;
    const runePillar = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(0.75, 2.2, 0.75)),
      stoneMat
    );
    runePillar.position.y = 1.45;
    const runeCore = new THREE.Mesh(
      tracker.trackGeo(new THREE.OctahedronGeometry(0.36, 0)),
      glowMat
    );
    runeCore.position.y = 2.85;
    group.add(hearthRing, runePillar, runeCore);
  }

  return group;
}

