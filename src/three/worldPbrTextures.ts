import * as THREE from 'three';

/**
 * Pure procedural Sunlit Painted Coastal Storybook PBR texture bundle for Meowland.
 * Strictly Node-safe (`typeof document === 'undefined'` returns null textures)
 * with <=256px repeating canvases so GPU memory stays tiny across desktop & mobile.
 */
export interface WorldPbrBundle {
  readonly terrainDetailMap: THREE.CanvasTexture | null;
  readonly terrainDetailBump: THREE.CanvasTexture | null;
  readonly grassColor: THREE.CanvasTexture | null;
  readonly grassBump: THREE.CanvasTexture | null;
  readonly cobbleColor: THREE.CanvasTexture | null;
  readonly cobbleBump: THREE.CanvasTexture | null;
  readonly roadColor: THREE.CanvasTexture | null;
  readonly roadBump: THREE.CanvasTexture | null;
  readonly woodDeckColor: THREE.CanvasTexture | null;
  readonly woodDeckBump: THREE.CanvasTexture | null;
  readonly stoneColor: THREE.CanvasTexture | null;
  readonly stoneBump: THREE.CanvasTexture | null;
  readonly plasterColor: THREE.CanvasTexture | null;
  readonly plasterBump: THREE.CanvasTexture | null;
  readonly roofTileColor: THREE.CanvasTexture | null;
  readonly roofTileBump: THREE.CanvasTexture | null;
  readonly corkColor: THREE.CanvasTexture | null;
  readonly contactShadowTex: THREE.CanvasTexture | null;
  readonly dispose: () => void;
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

function makeCanvas(size: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

function finalizeTex(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  srgb: boolean,
  anisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createWorldPbrBundle(anisotropy = 4): WorldPbrBundle {
  const textures: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture): THREE.CanvasTexture => {
    textures.push(t);
    return t;
  };

  if (typeof document === 'undefined') {
    return {
      terrainDetailMap: null,
      terrainDetailBump: null,
      grassColor: null,
      grassBump: null,
      cobbleColor: null,
      cobbleBump: null,
      roadColor: null,
      roadBump: null,
      woodDeckColor: null,
      woodDeckBump: null,
      stoneColor: null,
      stoneBump: null,
      plasterColor: null,
      plasterBump: null,
      roofTileColor: null,
      roofTileBump: null,
      corkColor: null,
      contactShadowTex: null,
      dispose: () => {},
    };
  }

  const size = 256;
  const aniso = Math.max(1, Math.min(8, anisotropy));

  // 1. Neutral multiply detail map for mainland vertex-colored terrain (grass/sand/rock/snow)
  const tdC = makeCanvas(size)!;
  const tdB = makeCanvas(size)!;
  {
    const rand = mulberry32(101);
    tdC.ctx.fillStyle = '#f2f3f0';
    tdC.ctx.fillRect(0, 0, size, size);
    tdB.ctx.fillStyle = '#808080';
    tdB.ctx.fillRect(0, 0, size, size);

    // Soft painterly mottling
    for (let i = 0; i < 420; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 6 + rand() * 18;
      const light = rand() > 0.45;
      tdC.ctx.fillStyle = light ? 'rgba(255,255,255,0.14)' : 'rgba(130,145,132,0.11)';
      tdC.ctx.beginPath();
      tdC.ctx.arc(x, y, r, 0, Math.PI * 2);
      tdC.ctx.fill();

      tdB.ctx.fillStyle = light ? 'rgba(200,200,200,0.16)' : 'rgba(70,70,70,0.16)';
      tdB.ctx.beginPath();
      tdB.ctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
      tdB.ctx.fill();
    }
    // Fine painted grain/blades
    for (let i = 0; i < 1100; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const h = 3 + rand() * 5;
      const w = 1 + rand() * 1.4;
      tdC.ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,248,0.18)' : 'rgba(95,112,98,0.12)';
      tdC.ctx.fillRect(x, y, w, h);
      tdB.ctx.fillStyle = rand() > 0.5 ? 'rgba(220,220,220,0.22)' : 'rgba(65,65,65,0.2)';
      tdB.ctx.fillRect(x, y, w, h);
    }
  }
  const terrainDetailMap = track(finalizeTex(tdC.canvas, 18, 18, true, aniso));
  const terrainDetailBump = track(finalizeTex(tdB.canvas, 18, 18, false, aniso));

  // 2. Painted Sunny Park Meadow Grass
  const gC = makeCanvas(size)!;
  const gB = makeCanvas(size)!;
  {
    const rand = mulberry32(202);
    gC.ctx.fillStyle = '#a8dfb9';
    gC.ctx.fillRect(0, 0, size, size);
    gB.ctx.fillStyle = '#7f7f7f';
    gB.ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 240; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 8 + rand() * 18;
      gC.ctx.fillStyle = rand() > 0.5 ? 'rgba(195,240,204,0.28)' : 'rgba(92,168,120,0.2)';
      gC.ctx.beginPath();
      gC.ctx.arc(x, y, r, 0, Math.PI * 2);
      gC.ctx.fill();
    }
    for (let i = 0; i < 950; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const h = 4 + rand() * 7;
      gC.ctx.strokeStyle = rand() > 0.45 ? 'rgba(72,148,98,0.42)' : 'rgba(220,252,226,0.45)';
      gC.ctx.lineWidth = 1.2;
      gC.ctx.beginPath();
      gC.ctx.moveTo(x, y);
      gC.ctx.lineTo(x + (rand() - 0.5) * 3, y - h);
      gC.ctx.stroke();

      gB.ctx.strokeStyle = 'rgba(215,215,215,0.35)';
      gB.ctx.beginPath();
      gB.ctx.moveTo(x, y);
      gB.ctx.lineTo(x, y - h);
      gB.ctx.stroke();
    }
    // Occasional tiny sunlit daisy dots
    for (let i = 0; i < 18; i++) {
      const x = rand() * size;
      const y = rand() * size;
      gC.ctx.fillStyle = rand() > 0.4 ? '#fef9c3' : '#ffffff';
      gC.ctx.beginPath();
      gC.ctx.arc(x, y, 1.8 + rand() * 1.2, 0, Math.PI * 2);
      gC.ctx.fill();
    }
  }
  const grassColor = track(finalizeTex(gC.canvas, 6, 5, true, aniso));
  const grassBump = track(finalizeTex(gB.canvas, 6, 5, false, aniso));

  // 3. Sunlit Cobblestone Plaza & Avenues
  const cC = makeCanvas(size)!;
  const cB = makeCanvas(size)!;
  {
    const rand = mulberry32(303);
    cC.ctx.fillStyle = '#b4c2bc';
    cC.ctx.fillRect(0, 0, size, size);
    cB.ctx.fillStyle = '#2d2d2d';
    cB.ctx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 6;
    const cellH = size / rows;
    const cellW = size / cols;
    const palette = ['#e4ebe7', '#dce5e0', '#eef2ee', '#d5e0da', '#e9eae3'];

    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 1 ? cellW * 0.5 : 0;
      for (let c = -1; c <= cols; c++) {
        const px = c * cellW + off + 3;
        const py = r * cellH + 3;
        const pw = cellW - 6;
        const ph = cellH - 6;
        cC.ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
        cC.ctx.beginPath();
        cC.ctx.roundRect(px, py, pw, ph, 7);
        cC.ctx.fill();
        cC.ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        cC.ctx.lineWidth = 1.2;
        cC.ctx.stroke();

        const bVal = 175 + Math.floor(rand() * 48);
        cB.ctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
        cB.ctx.beginPath();
        cB.ctx.roundRect(px, py, pw, ph, 7);
        cB.ctx.fill();
      }
    }
    // Subtle speckle grain
    for (let i = 0; i < 450; i++) {
      cC.ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(110,126,120,0.12)';
      cC.ctx.fillRect(rand() * size, rand() * size, 2, 2);
    }
  }
  const cobbleColor = track(finalizeTex(cC.canvas, 6, 6, true, aniso));
  const cobbleBump = track(finalizeTex(cB.canvas, 6, 6, false, aniso));

  // 4. Coastal Slate Boulevard Asphalt Road
  const rC = makeCanvas(size)!;
  const rB = makeCanvas(size)!;
  {
    const rand = mulberry32(404);
    rC.ctx.fillStyle = '#475569';
    rC.ctx.fillRect(0, 0, size, size);
    rB.ctx.fillStyle = '#787878';
    rB.ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 2400; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const lum = rand() > 0.5;
      rC.ctx.fillStyle = lum ? 'rgba(148,163,184,0.22)' : 'rgba(30,41,59,0.24)';
      rC.ctx.fillRect(x, y, 2, 2);
      rB.ctx.fillStyle = lum ? 'rgba(195,195,195,0.32)' : 'rgba(60,60,60,0.3)';
      rB.ctx.fillRect(x, y, 2, 2);
    }
    // Subtle stone curb border strips along top/bottom edge
    rC.ctx.fillStyle = '#cbd5e1';
    rC.ctx.fillRect(0, 0, size, 12);
    rC.ctx.fillRect(0, size - 12, size, 12);
    rC.ctx.fillStyle = '#94a3b8';
    rC.ctx.fillRect(0, 12, size, 4);
    rC.ctx.fillRect(0, size - 16, size, 4);
    // Dashed center stripe
    rC.ctx.fillStyle = 'rgba(248,250,252,0.52)';
    rC.ctx.fillRect(28, size * 0.5 - 4, 82, 8);
    rC.ctx.fillRect(156, size * 0.5 - 4, 82, 8);
  }
  const roadColor = track(finalizeTex(rC.canvas, 8, 1, true, aniso));
  const roadBump = track(finalizeTex(rB.canvas, 8, 1, false, aniso));

  // 5. Warm Cedar Boardwalk & Terrace Wood Planks
  const wC = makeCanvas(size)!;
  const wB = makeCanvas(size)!;
  {
    const rand = mulberry32(505);
    const planks = 8;
    const ph = size / planks;
    for (let p = 0; p < planks; p++) {
      const py = p * ph;
      const shade = Math.floor((rand() - 0.5) * 18);
      wC.ctx.fillStyle = `rgb(${208 + shade},${163 + shade},${112 + shade})`;
      wC.ctx.fillRect(0, py + 1.5, size, ph - 3);
      wB.ctx.fillStyle = '#bdbdbd';
      wB.ctx.fillRect(0, py + 1.5, size, ph - 3);

      // Grain streaks
      for (let g = 0; g < 16; g++) {
        const gy = py + 3 + rand() * (ph - 6);
        wC.ctx.strokeStyle = rand() > 0.5 ? 'rgba(128,82,42,0.2)' : 'rgba(252,232,200,0.22)';
        wC.ctx.lineWidth = 1;
        wC.ctx.beginPath();
        wC.ctx.moveTo(0, gy);
        wC.ctx.bezierCurveTo(size * 0.33, gy + (rand() - 0.5) * 3, size * 0.66, gy + (rand() - 0.5) * 3, size, gy);
        wC.ctx.stroke();
      }
      // Soft caulk seam between planks
      wC.ctx.fillStyle = 'rgba(116,76,40,0.52)';
      wC.ctx.fillRect(0, py, size, 1.5);
      wB.ctx.fillStyle = '#4a4a4a';
      wB.ctx.fillRect(0, py, size, 2.0);

      // Prime-staggered plank butt joint + subtle nail pegs (no dark H/X clumping)
      const jx = ((p * 113 + 37) % (size - 40)) + 20;
      wC.ctx.fillStyle = 'rgba(116,76,40,0.34)';
      wC.ctx.fillRect(jx, py, 1.3, ph);
      wC.ctx.fillStyle = 'rgba(92,58,28,0.28)';
      wC.ctx.beginPath();
      wC.ctx.arc(jx - 5, py + 7.5, 1.0, 0, Math.PI * 2);
      wC.ctx.arc(jx - 5, py + ph - 7.5, 1.0, 0, Math.PI * 2);
      wC.ctx.arc(jx + 6.5, py + 7.5, 1.0, 0, Math.PI * 2);
      wC.ctx.arc(jx + 6.5, py + ph - 7.5, 1.0, 0, Math.PI * 2);
      wC.ctx.fill();
    }
  }
  const woodDeckColor = track(finalizeTex(wC.canvas, 3.5, 3.5, true, aniso));
  const woodDeckBump = track(finalizeTex(wB.canvas, 3.5, 3.5, false, aniso));

  // 6. Warm Coursed Ashlar Stone Masonry (Quay walls, Library, Arches, Lighthouse Base)
  const sC = makeCanvas(size)!;
  const sB = makeCanvas(size)!;
  {
    const rand = mulberry32(606);
    sC.ctx.fillStyle = '#b4a895';
    sC.ctx.fillRect(0, 0, size, size);
    sB.ctx.fillStyle = '#383838';
    sB.ctx.fillRect(0, 0, size, size);
    const rows = 6;
    const cols = 4;
    const rh = size / rows;
    const cw = size / cols;
    const tones = ['#f1ebe1', '#e8dfd1', '#ebe4d8', '#ddd3c4'];
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 1 ? cw * 0.5 : 0;
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + off + 2.5;
        const by = r * rh + 2.5;
        sC.ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
        sC.ctx.beginPath();
        sC.ctx.roundRect(bx, by, cw - 5, rh - 5, 4);
        sC.ctx.fill();
        const bv = 175 + Math.floor(rand() * 55);
        sB.ctx.fillStyle = `rgb(${bv},${bv},${bv})`;
        sB.ctx.beginPath();
        sB.ctx.roundRect(bx, by, cw - 5, rh - 5, 4);
        sB.ctx.fill();
      }
    }
  }
  const stoneColor = track(finalizeTex(sC.canvas, 2.5, 1.5, true, aniso));
  const stoneBump = track(finalizeTex(sB.canvas, 2.5, 1.5, false, aniso));

  // 7. Cream Storybook Stucco Plaster
  const pC = makeCanvas(size)!;
  const pB = makeCanvas(size)!;
  {
    const rand = mulberry32(707);
    pC.ctx.fillStyle = '#fbf6ee';
    pC.ctx.fillRect(0, 0, size, size);
    pB.ctx.fillStyle = '#808080';
    pB.ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 650; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 4 + rand() * 14;
      pC.ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(214,198,176,0.16)';
      pC.ctx.beginPath();
      pC.ctx.arc(x, y, r, 0, Math.PI * 2);
      pC.ctx.fill();
      pB.ctx.fillStyle = rand() > 0.5 ? 'rgba(180,180,180,0.2)' : 'rgba(95,95,95,0.18)';
      pB.ctx.beginPath();
      pB.ctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
      pB.ctx.fill();
    }
  }
  const plasterColor = track(finalizeTex(pC.canvas, 2, 2, true, aniso));
  const plasterBump = track(finalizeTex(pB.canvas, 2, 2, false, aniso));

  // 8. Scalloped Terracotta Roof Shingles
  const tC = makeCanvas(size)!;
  const tB = makeCanvas(size)!;
  {
    const rand = mulberry32(808);
    tC.ctx.fillStyle = '#9c4e35';
    tC.ctx.fillRect(0, 0, size, size);
    tB.ctx.fillStyle = '#383838';
    tB.ctx.fillRect(0, 0, size, size);
    const rows = 8;
    const cols = 8;
    const rh = size / rows;
    const cw = size / cols;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 1 ? cw * 0.5 : 0;
      for (let c = -1; c <= cols; c++) {
        const sx = c * cw + off;
        const sy = r * rh;
        const shift = Math.floor((rand() - 0.5) * 20);
        tC.ctx.fillStyle = `rgb(${206 + shift},${110 + Math.floor(shift * 0.6)},${78 + Math.floor(shift * 0.5)})`;
        tC.ctx.beginPath();
        tC.ctx.roundRect(sx + 1, sy + 1, cw - 2, rh - 1, [3, 3, 12, 12]);
        tC.ctx.fill();
        tB.ctx.fillStyle = `rgb(${180 + shift},${180 + shift},${180 + shift})`;
        tB.ctx.beginPath();
        tB.ctx.roundRect(sx + 1, sy + 1, cw - 2, rh - 1, [3, 3, 12, 12]);
        tB.ctx.fill();
      }
    }
  }
  const roofTileColor = track(finalizeTex(tC.canvas, 3, 2, true, aniso));
  const roofTileBump = track(finalizeTex(tB.canvas, 3, 2, false, aniso));

  // 9. Warm Cork Noticeboard
  const kC = makeCanvas(128)!;
  {
    const rand = mulberry32(909);
    kC.ctx.fillStyle = '#d8b48a';
    kC.ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 650; i++) {
      kC.ctx.fillStyle = rand() > 0.5 ? 'rgba(154,104,58,0.32)' : 'rgba(254,243,199,0.28)';
      kC.ctx.fillRect(rand() * 128, rand() * 128, 2 + rand() * 2, 2);
    }
  }
  const corkColor = track(finalizeTex(kC.canvas, 1, 1, true, aniso));

  // 10. Soft radial contact shadow disc texture (used under buildings, props, trees)
  const shC = makeCanvas(128)!;
  {
    const grad = shC.ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, 'rgba(18, 36, 48, 0.34)');
    grad.addColorStop(0.55, 'rgba(18, 36, 48, 0.14)');
    grad.addColorStop(1, 'rgba(18, 36, 48, 0.0)');
    shC.ctx.fillStyle = grad;
    shC.ctx.fillRect(0, 0, 128, 128);
  }
  const contactShadowTex = new THREE.CanvasTexture(shC.canvas);
  contactShadowTex.needsUpdate = true;
  textures.push(contactShadowTex);

  return {
    terrainDetailMap,
    terrainDetailBump,
    grassColor,
    grassBump,
    cobbleColor,
    cobbleBump,
    roadColor,
    roadBump,
    woodDeckColor,
    woodDeckBump,
    stoneColor,
    stoneBump,
    plasterColor,
    plasterBump,
    roofTileColor,
    roofTileBump,
    corkColor,
    contactShadowTex,
    dispose: () => {
      for (let i = 0; i < textures.length; i++) {
        textures[i].dispose();
      }
    },
  };
}
