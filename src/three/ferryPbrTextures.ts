import * as THREE from 'three';

export interface FerryPbrTextureBundle {
  deckColor: THREE.CanvasTexture | null;
  deckRoughness: THREE.CanvasTexture | null;
  deckBump: THREE.CanvasTexture | null;
  sailColor: THREE.CanvasTexture | null;
  sailRoughness: THREE.CanvasTexture | null;
  ropeColor: THREE.CanvasTexture | null;
  ropeBump: THREE.CanvasTexture | null;
  hullColor: THREE.CanvasTexture | null;
  hullBump: THREE.CanvasTexture | null;
  mapColor: THREE.CanvasTexture | null;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  textures: THREE.CanvasTexture[]
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  textures.push(tex);
  return tex;
}

/**
 * Generates a cohesive, warm "Sunlit Painted Coastal Storybook" procedural PBR
 * texture bundle for the Lighthouse Port ferry and harbor pier (wood planks,
 * stitched canvas sail seams, twisted hemp rope, hull boards, parchment map).
 *
 * Returns `null` texture entries in headless Node so `node:test` runs cleanly
 * without a DOM canvas.
 */
export function createFerryPbrTextureBundle(): FerryPbrTextureBundle {
  const textures: THREE.CanvasTexture[] = [];

  // 1. Sunlit Teak Deck Planks (color + linear roughness + linear bump)
  let deckColor: THREE.CanvasTexture | null = null;
  let deckRoughness: THREE.CanvasTexture | null = null;
  let deckBump: THREE.CanvasTexture | null = null;
  const dc = makeCanvas(256, 256);
  const dr = makeCanvas(256, 256);
  const db = makeCanvas(256, 256);
  if (dc && dr && db) {
    const [, ctx] = dc;
    const [, rCtx] = dr;
    const [, bCtx] = db;
    const plankCount = 8;
    const pw = 256 / plankCount;
    const tones = ['#c9925e', '#c08752', '#cf9a66', '#b9804c'];

    rCtx.fillStyle = '#b4b4b4';
    rCtx.fillRect(0, 0, 256, 256);
    bCtx.fillStyle = '#c8c8c8';
    bCtx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < plankCount; i++) {
      const x = i * pw;
      ctx.fillStyle = tones[i % tones.length];
      ctx.fillRect(x, 0, pw, 256);

      // Gentle painted grain strokes
      for (let g = 0; g < 10; g++) {
        const gx = x + 3 + ((g * 7 + i * 5) % (pw - 6));
        ctx.strokeStyle = g % 2 === 0 ? 'rgba(92, 54, 24, 0.14)' : 'rgba(255, 232, 198, 0.13)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.bezierCurveTo(gx + 2, 85, gx - 2, 170, gx, 256);
        ctx.stroke();

        bCtx.strokeStyle = g % 2 === 0 ? 'rgba(120,120,120,0.35)' : 'rgba(230,230,230,0.28)';
        bCtx.lineWidth = 1.2;
        bCtx.beginPath();
        bCtx.moveTo(gx, 0);
        bCtx.lineTo(gx, 256);
        bCtx.stroke();
      }

      // Dark caulked seam between planks (matte & recessed)
      ctx.fillStyle = '#5c3c22';
      ctx.fillRect(x, 0, 2.2, 256);
      rCtx.fillStyle = '#f2f2f2';
      rCtx.fillRect(x, 0, 2.5, 256);
      bCtx.fillStyle = '#383838';
      bCtx.fillRect(x, 0, 2.5, 256);

      // Staggered horizontal butt joint + tiny brass/iron peg dots
      const jy = ((i * 73) % 192) + 32;
      ctx.fillStyle = '#5c3c22';
      ctx.fillRect(x, jy, pw, 2);
      bCtx.fillStyle = '#404040';
      bCtx.fillRect(x, jy, pw, 2);
      ctx.fillStyle = '#4b3626';
      ctx.fillRect(x + 7, jy - 7, 3, 3);
      ctx.fillRect(x + pw - 10, jy - 7, 3, 3);
      ctx.fillRect(x + 7, jy + 5, 3, 3);
      ctx.fillRect(x + pw - 10, jy + 5, 3, 3);
    }

    deckColor = finalizeTexture(dc[0], true, 1.4, 2.2, textures);
    deckRoughness = finalizeTexture(dr[0], false, 1.4, 2.2, textures);
    deckBump = finalizeTexture(db[0], false, 1.4, 2.2, textures);
  }

  // 2. Stitched Canvas Sail (warm woven cream + panel seams + eyelet hem)
  let sailColor: THREE.CanvasTexture | null = null;
  let sailRoughness: THREE.CanvasTexture | null = null;
  const sc = makeCanvas(256, 256);
  const sr = makeCanvas(256, 256);
  if (sc && sr) {
    const [, ctx] = sc;
    const [, rCtx] = sr;
    ctx.fillStyle = '#fff9ee';
    ctx.fillRect(0, 0, 256, 256);
    rCtx.fillStyle = '#d4d4d4';
    rCtx.fillRect(0, 0, 256, 256);

    // Subtle horizontal cloth weave
    for (let y = 0; y < 256; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? 'rgba(214, 194, 160, 0.14)' : 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(0, y, 256, 3);
    }

    // Vertical stitched canvas panels
    for (let i = 1; i < 5; i++) {
      const x = (256 / 5) * i;
      ctx.fillStyle = 'rgba(180, 148, 108, 0.36)';
      ctx.fillRect(x - 1, 0, 2, 256);
      ctx.strokeStyle = 'rgba(120, 92, 62, 0.42)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x - 3, 0);
      ctx.lineTo(x - 3, 256);
      ctx.moveTo(x + 3, 0);
      ctx.lineTo(x + 3, 256);
      ctx.stroke();
      ctx.setLineDash([]);
      rCtx.fillStyle = '#ececec';
      rCtx.fillRect(x - 2, 0, 4, 256);
    }

    // Top & bottom hem trim + brass grommets
    ctx.strokeStyle = 'rgba(166, 128, 86, 0.55)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 250, 250);
    for (let i = 0; i < 6; i++) {
      const gx = 20 + i * 43;
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(gx, 11, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    sailColor = finalizeTexture(sc[0], true, 1, 1, textures);
    sailRoughness = finalizeTexture(sr[0], false, 1, 1, textures);
  }

  // 3. Braided Hemp Rope (diagonal twist strands)
  let ropeColor: THREE.CanvasTexture | null = null;
  let ropeBump: THREE.CanvasTexture | null = null;
  const rc = makeCanvas(64, 64);
  const rb = makeCanvas(64, 64);
  if (rc && rb) {
    const [, ctx] = rc;
    const [, bCtx] = rb;
    ctx.fillStyle = '#b4946c';
    ctx.fillRect(0, 0, 64, 64);
    bCtx.fillStyle = '#707070';
    bCtx.fillRect(0, 0, 64, 64);
    for (let i = -64; i < 128; i += 10) {
      ctx.strokeStyle = '#8b6a45';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 64, 64);
      ctx.stroke();

      ctx.strokeStyle = '#cfb089';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(i + 3, 0);
      ctx.lineTo(i + 67, 64);
      ctx.stroke();

      bCtx.strokeStyle = '#e0e0e0';
      bCtx.lineWidth = 4;
      bCtx.beginPath();
      bCtx.moveTo(i + 3, 0);
      bCtx.lineTo(i + 67, 64);
      bCtx.stroke();
    }
    ropeColor = finalizeTexture(rc[0], true, 2, 4, textures);
    ropeBump = finalizeTexture(rb[0], false, 2, 4, textures);
  }

  // 4. Painted Teal Hull Boards (subtle painted clinker bands + nail heads)
  let hullColor: THREE.CanvasTexture | null = null;
  let hullBump: THREE.CanvasTexture | null = null;
  const hc = makeCanvas(128, 128);
  const hb = makeCanvas(128, 128);
  if (hc && hb) {
    const [, ctx] = hc;
    const [, bCtx] = hb;
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 0, 128, 128);
    bCtx.fillStyle = '#b8b8b8';
    bCtx.fillRect(0, 0, 128, 128);
    for (let r = 0; r < 6; r++) {
      const y = (r * 128) / 6;
      ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(6,44,44,0.12)';
      ctx.fillRect(0, y, 128, 21);
      ctx.fillStyle = 'rgba(4, 38, 36, 0.42)';
      ctx.fillRect(0, y, 128, 2);
      bCtx.fillStyle = '#484848';
      bCtx.fillRect(0, y, 128, 2);
    }
    hullColor = finalizeTexture(hc[0], true, 2, 2, textures);
    hullBump = finalizeTexture(hb[0], false, 2, 2, textures);
  }

  // 5. Storybook Parchment Chart Map (for Captain Barnaby & Deckhand Milo)
  let mapColor: THREE.CanvasTexture | null = null;
  const mc = makeCanvas(128, 96);
  if (mc) {
    const [, ctx] = mc;
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, 128, 96);
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 120, 88);
    // Tiny archipelago island blobs + dashed route
    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.arc(30, 34, 12, 0, Math.PI * 2);
    ctx.arc(88, 60, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(30, 34);
    ctx.quadraticCurveTo(60, 22, 88, 60);
    ctx.stroke();
    ctx.setLineDash([]);
    // Mini compass star
    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(96, 18);
    ctx.lineTo(96, 36);
    ctx.moveTo(87, 27);
    ctx.lineTo(105, 27);
    ctx.stroke();
    mapColor = finalizeTexture(mc[0], true, 1, 1, textures);
  }

  return {
    deckColor,
    deckRoughness,
    deckBump,
    sailColor,
    sailRoughness,
    ropeColor,
    ropeBump,
    hullColor,
    hullBump,
    mapColor,
    dispose: () => {
      for (let i = 0; i < textures.length; i++) {
        textures[i].dispose();
      }
      textures.length = 0;
    },
  };
}
