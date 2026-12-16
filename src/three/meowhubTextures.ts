import * as THREE from 'three';

export interface TrackedTextureHelpers {
  trackTex: <T extends THREE.Texture>(tex: T) => T;
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createHerringboneOakTexture(
  maxAniso: number,
  repeatX = 4,
  repeatY = 4
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#D9BE9B';
  ctx.fillRect(0, 0, 512, 512);

  const tones = ['#DEC5A2', '#D4B68D', '#E4CEAD', '#CCA97D', '#D9BC96'];
  const pw = 64;
  const ph = 32;
  let idx = 0;

  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 8; col++) {
      const x = col * pw;
      const y = row * ph;
      const tone = tones[(idx * 7 + row * 3 + col) % tones.length];
      ctx.fillStyle = tone;
      ctx.fillRect(x + 1, y + 1, pw - 2, ph - 2);

      // Subtle wood grain streaks
      ctx.strokeStyle = 'rgba(120, 79, 42, 0.14)';
      ctx.lineWidth = 1.2;
      for (let g = 0; g < 3; g++) {
        const gy = y + 6 + g * 8;
        ctx.beginPath();
        ctx.moveTo(x + 3, gy);
        ctx.bezierCurveTo(x + pw * 0.35, gy + (g % 2 === 0 ? 2 : -2), x + pw * 0.7, gy, x + pw - 3, gy);
        ctx.stroke();
      }

      // Plank bevel seam
      ctx.strokeStyle = 'rgba(98, 63, 32, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 0.5, y + 0.5, pw - 1, ph - 1);
      idx++;
    }
  }

  return finalizeColorTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createWovenRugTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#E8F3EC';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven threads
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.12)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 512; i += 8) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Concentric circular medallion bands
  const cx = 256;
  const cy = 256;
  const bands = [
    { r: 236, stroke: '#059669', w: 18 },
    { r: 210, stroke: '#F59E0B', w: 6 },
    { r: 175, stroke: '#10B981', w: 10 },
    { r: 112, stroke: '#FDE68A', w: 8 },
    { r: 58, stroke: '#047857', w: 12 },
  ];
  for (const b of bands) {
    ctx.beginPath();
    ctx.arc(cx, cy, b.r, 0, Math.PI * 2);
    ctx.strokeStyle = b.stroke;
    ctx.lineWidth = b.w;
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, maxAniso, 1, 1);
}

export function createObservatorySlateTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#1B2142';
  ctx.fillRect(0, 0, 512, 512);

  // Radial slate floor tiles
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Inlaid brass celestial rings
  const cx = 256;
  const cy = 256;
  [215, 168, 118].forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = idx === 1 ? '#FBBF24' : 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = idx === 1 ? 5 : 2.5;
    ctx.stroke();
  });

  // Compass / zodiac ticks
  ctx.strokeStyle = '#FCD34D';
  ctx.lineWidth = 2;
  for (let a = 0; a < 12; a++) {
    const ang = (a * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * 168, cy + Math.sin(ang) * 168);
    ctx.lineTo(cx + Math.cos(ang) * 215, cy + Math.sin(ang) * 215);
    ctx.stroke();
  }

  // Star motes
  ctx.fillStyle = 'rgba(224, 231, 255, 0.65)';
  for (let i = 0; i < 24; i++) {
    const ang = i * 1.15;
    const r = 60 + (i % 5) * 34;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTexture(canvas, maxAniso, 1, 1);
}

export function createCafeTileTexture(
  maxAniso: number,
  repeatX = 4,
  repeatY = 4
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  const size = 64;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const isAlt = (r + c) % 2 === 0;
      ctx.fillStyle = isAlt ? '#FBF5EA' : '#D98E73';
      ctx.fillRect(c * size, r * size, size, size);

      // Decorative diamond inlay
      ctx.fillStyle = isAlt ? '#A7E3C6' : '#FBF5EA';
      ctx.beginPath();
      ctx.moveTo(c * size + size / 2, r * size + 16);
      ctx.lineTo(c * size + size - 16, r * size + size / 2);
      ctx.lineTo(c * size + size / 2, r * size + size - 16);
      ctx.lineTo(c * size + 16, r * size + size / 2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(120, 90, 70, 0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(c * size, r * size, size, size);
    }
  }
  return finalizeColorTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createTerrazzoTexture(
  maxAniso: number,
  repeatX = 4,
  repeatY = 4
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#E6E9F0';
  ctx.fillRect(0, 0, 512, 512);

  // Brass terrazzo expansion grid
  ctx.strokeStyle = '#C9A86A';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Deterministic colorful mineral flecks
  const flecks = ['#94A3B8', '#CBD5E1', '#FB7185', '#F59E0B', '#64748B', '#F8FAFC'];
  for (let i = 0; i < 280; i++) {
    const x = ((i * 73) % 496) + 8;
    const y = ((i * 139 + 31) % 496) + 8;
    const w = 3 + (i % 5);
    const h = 3 + ((i * 3) % 4);
    ctx.fillStyle = flecks[i % flecks.length];
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, (i % 6) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createDarkDeckPlanksTexture(
  maxAniso: number,
  repeatX = 4,
  repeatY = 4
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#2B223C';
  ctx.fillRect(0, 0, 512, 512);

  const plankColors = ['#35294A', '#2F2343', '#3D2F54', '#291E3B'];
  const pw = 128;
  const ph = 32;
  for (let r = 0; r < 16; r++) {
    const offset = (r % 2) * 64;
    for (let c = -1; c < 5; c++) {
      const x = c * pw + offset;
      const y = r * ph;
      ctx.fillStyle = plankColors[(r + c + 4) % plankColors.length];
      ctx.fillRect(x + 1, y + 1, pw - 2, ph - 2);
      ctx.strokeStyle = 'rgba(15, 10, 26, 0.65)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, pw, ph);
    }
  }
  return finalizeColorTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createStonePaverTexture(
  maxAniso: number,
  repeatX = 4,
  repeatY = 4
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#B7DEC7';
  ctx.fillRect(0, 0, 512, 512);

  const stones = ['#E2ECE6', '#D5E5DC', '#EBF3EE', '#C9DDD1'];
  const tile = 64;
  for (let r = 0; r < 8; r++) {
    const off = (r % 2) * 32;
    for (let c = -1; c < 9; c++) {
      const x = c * tile + off + 4;
      const y = r * tile + 4;
      ctx.fillStyle = stones[(r * 5 + c + 8) % stones.length];
      ctx.beginPath();
      ctx.roundRect(x, y, tile - 8, tile - 8, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  return finalizeColorTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createCobblestoneTexture(
  maxAniso: number,
  repeatX = 4,
  repeatY = 4
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#241B29';
  ctx.fillRect(0, 0, 512, 512);

  const stones = ['#3E2F42', '#4B3A4D', '#352839', '#554155'];
  const cw = 64;
  const ch = 42;
  for (let r = 0; r < 13; r++) {
    const off = (r % 2) * 28;
    for (let c = -1; c < 9; c++) {
      const x = c * cw + off + 3;
      const y = r * ch + 3;
      ctx.fillStyle = stones[(r * 3 + c + 9) % stones.length];
      ctx.beginPath();
      ctx.roundRect(x, y, cw - 7, ch - 7, 11);
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  return finalizeColorTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createConcreteFloorTexture(
  maxAniso: number,
  repeatX = 3,
  repeatY = 3
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#E6EBF1';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle concrete panel joints
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 256) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  for (let i = 0; i < 200; i++) {
    const x = (i * 97) % 512;
    const y = (i * 151) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(148,163,184,0.16)' : 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.arc(x, y, 4 + (i % 10), 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createBrickWallTexture(
  maxAniso: number,
  tint: 'cafe' | 'loft',
  repeatX = 4,
  repeatY = 2
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);
  ctx.fillStyle = tint === 'cafe' ? '#E2D4C5' : '#D2C6BA';
  ctx.fillRect(0, 0, 512, 256);

  const palette =
    tint === 'cafe'
      ? ['#D89C83', '#C9896E', '#DFA992', '#C27E63']
      : ['#B86B55', '#A95D48', '#C67A63', '#9F5440'];

  const bw = 64;
  const bh = 32;
  for (let r = 0; r < 8; r++) {
    const off = (r % 2) * 32;
    for (let c = -1; c < 9; c++) {
      ctx.fillStyle = palette[(r * 5 + c + 9) % palette.length];
      ctx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
    }
  }
  return finalizeColorTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createBlueprintArtTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);
  ctx.fillStyle = '#1E40AF';
  ctx.fillRect(0, 0, 512, 256);

  // Grid
  ctx.strokeStyle = 'rgba(191, 219, 254, 0.2)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 512; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // House floorplan & elevation lines
  ctx.strokeStyle = '#EFF6FF';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 40, 210, 176);
  ctx.beginPath();
  ctx.moveTo(36, 128);
  ctx.lineTo(156, 128);
  ctx.moveTo(156, 40);
  ctx.lineTo(156, 216);
  ctx.stroke();

  // Elevation view on right
  ctx.beginPath();
  ctx.moveTo(290, 200);
  ctx.lineTo(290, 118);
  ctx.lineTo(380, 54);
  ctx.lineTo(470, 118);
  ctx.lineTo(470, 200);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = '#BFDBFE';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('VILLA FLOORPLAN · LOT A2', 36, 26);

  return finalizeColorTexture(canvas, maxAniso);
}

export function createStarChartTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 102, 0, Math.PI * 2);
  ctx.stroke();

  const pts = [
    [66, 98],
    [104, 72],
    [146, 94],
    [186, 68],
    [164, 146],
    [112, 166],
    [76, 142],
  ];
  ctx.strokeStyle = '#818CF8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();

  ctx.fillStyle = '#FEF08A';
  pts.forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  return finalizeColorTexture(canvas, maxAniso);
}

export function createCafeChalkboardTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 246);

  ctx.fillStyle = '#FEF3C7';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('CAT CAFÉ MENU', 40, 56);

  ctx.fillStyle = '#6EE7B7';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('• Warm Matcha Latte ....... 3', 40, 108);
  ctx.fillText('• Honey Oat Espresso ...... 2', 40, 148);
  ctx.fillText('• Butter Croissant ........ 4', 40, 188);

  return finalizeColorTexture(canvas, maxAniso);
}

export function createDepartureBoardTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#F59E0B';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('DEPARTURES   GATE B2', 26, 40);

  const rows = [
    { code: 'PAW 104', dest: 'LONDON', status: 'BOARDING', color: '#34D399' },
    { code: 'CAT 208', dest: 'TOKYO', status: 'ON TIME', color: '#FBBF24' },
    { code: 'MEW 315', dest: 'LISBON', status: '18:45', color: '#FB7185' },
  ];
  rows.forEach((r, idx) => {
    const y = 92 + idx * 52;
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(22, y - 28, 468, 40);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 21px monospace';
    ctx.fillText(`${r.code}  ${r.dest}`, 34, y);
    ctx.fillStyle = r.color;
    ctx.fillText(r.status, 345, y);
  });

  return finalizeColorTexture(canvas, maxAniso);
}

export function createMarketSignTexture(
  maxAniso: number,
  title: string,
  subtitle: string
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 128);
  ctx.fillStyle = '#451A03';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 116);

  ctx.fillStyle = '#FEF3C7';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 128, 56);

  ctx.fillStyle = '#FBBF24';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(subtitle, 128, 92);

  return finalizeColorTexture(canvas, maxAniso);
}

export function createWhiteboardSprintTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle grid
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  // Sprint columns
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(170, 24);
  ctx.lineTo(170, 232);
  ctx.moveTo(340, 24);
  ctx.lineTo(340, 232);
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('IDEAS', 52, 42);
  ctx.fillText('PROTOTYPE', 202, 42);
  ctx.fillText('LAUNCH', 385, 42);

  // Drawn sticky notes & rocket chart
  const notes = [
    { x: 36, y: 66, c: '#FDE047' },
    { x: 96, y: 120, c: '#6EE7B7' },
    { x: 200, y: 74, c: '#FDA4AF' },
    { x: 258, y: 132, c: '#7DD3FC' },
    { x: 375, y: 72, c: '#A7F3D0' },
  ];
  notes.forEach((n) => {
    ctx.fillStyle = n.c;
    ctx.fillRect(n.x, n.y, 52, 48);
  });

  // Growth arrow
  ctx.strokeStyle = '#0EA5E9';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(364, 212);
  ctx.lineTo(410, 178);
  ctx.lineTo(448, 186);
  ctx.lineTo(486, 134);
  ctx.stroke();

  return finalizeColorTexture(canvas, maxAniso);
}

export function createLaptopScreenTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 160);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(10, 10, 236, 22);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(14, 44, 96, 14);
  ctx.fillStyle = '#34D399';
  ctx.fillRect(14, 68, 168, 12);
  ctx.fillStyle = '#FBBF24';
  ctx.fillRect(14, 90, 132, 12);
  ctx.fillStyle = '#818CF8';
  ctx.fillRect(14, 112, 198, 12);
  return finalizeColorTexture(canvas, maxAniso);
}

export function createSunsetHorizonTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#312E81');
  grad.addColorStop(0.45, '#BE185D');
  grad.addColorStop(0.78, '#FB923C');
  grad.addColorStop(1, '#FDE047');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Soft sunset disc
  ctx.fillStyle = 'rgba(254, 240, 138, 0.72)';
  ctx.beginPath();
  ctx.arc(330, 188, 44, 0, Math.PI * 2);
  ctx.fill();

  return finalizeColorTexture(canvas, maxAniso);
}

export function createCitySkylineTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#0F172A');
  grad.addColorStop(1, '#1E1B4B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Towers with lit golden windows
  const towers = [
    { x: 18, w: 54, h: 140 },
    { x: 78, w: 66, h: 185 },
    { x: 150, w: 48, h: 120 },
    { x: 204, w: 72, h: 205 },
    { x: 282, w: 58, h: 150 },
    { x: 348, w: 76, h: 190 },
    { x: 430, w: 62, h: 135 },
  ];
  towers.forEach((t, ti) => {
    const y = 256 - t.h;
    ctx.fillStyle = '#0B1024';
    ctx.fillRect(t.x, y, t.w, t.h);
    for (let wy = y + 14; wy < 240; wy += 18) {
      for (let wx = t.x + 8; wx < t.x + t.w - 10; wx += 14) {
        if ((wx + wy + ti * 7) % 3 !== 0) {
          ctx.fillStyle = (wx + wy) % 5 === 0 ? '#A855F7' : '#FDE047';
          ctx.fillRect(wx, wy, 7, 9);
        }
      }
    }
  });

  return finalizeColorTexture(canvas, maxAniso);
}

export function createPressroomOakAndInkTexture(
  maxAniso: number,
  repeatX = 4,
  repeatY = 4
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#3B281E';
  ctx.fillRect(0, 0, 512, 512);

  const planks = ['#463024', '#39251C', '#4E3629', '#322017'];
  for (let r = 0; r < 16; r++) {
    const off = (r % 2) * 64;
    for (let c = -1; c < 5; c++) {
      const x = c * 128 + off;
      const y = r * 32;
      ctx.fillStyle = planks[(r * 3 + c + 5) % planks.length];
      ctx.fillRect(x + 1, y + 1, 126, 30);
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 0.5, y + 0.5, 127, 31);
    }
  }
  return finalizeColorTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createBroadsheetProofTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 320);
  ctx.fillStyle = '#F5EDD8';
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, 492, 300);

  ctx.fillStyle = '#1C1917';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE MIDNIGHT MEWS', 256, 52);

  ctx.strokeStyle = '#78716C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, 68);
  ctx.lineTo(484, 68);
  ctx.stroke();

  ctx.fillStyle = '#B45309';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('EDITION IV · FRAMING & SUBTEXT', 256, 96);

  ctx.textAlign = 'left';
  for (let col = 0; col < 3; col++) {
    const x = 32 + col * 154;
    ctx.fillStyle = '#44403C';
    for (let row = 0; row < 7; row++) {
      const w = row === 0 ? 128 : 112 + ((row * 17 + col * 9) % 24);
      ctx.fillRect(x, 122 + row * 22, w, 9);
    }
  }
  return finalizeColorTexture(canvas, maxAniso);
}

export function createPressTypeCaseTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#451A03';
  ctx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      const x = 10 + c * 39;
      const y = 10 + r * 39;
      ctx.fillStyle = (r + c) % 3 === 0 ? '#78350F' : '#292524';
      ctx.fillRect(x, y, 34, 34);
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, 34, 34);
    }
  }
  return finalizeColorTexture(canvas, maxAniso);
}

export function createMarquetryDebateFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#3B1822';
  ctx.fillRect(0, 0, 512, 512);

  // Warm walnut & mahogany checkerboard tiles
  const size = 64;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#4A2525' : '#31151B';
      ctx.fillRect(c * size + 1, r * size + 1, size - 2, size - 2);
    }
  }

  // Velvet burgundy central debate ring & brass inlay
  ctx.fillStyle = '#7F1D3A';
  ctx.beginPath();
  ctx.arc(256, 256, 178, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(256, 256, 178, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(256, 256, 118, 0, Math.PI * 2);
  ctx.stroke();

  return finalizeColorTexture(canvas, maxAniso);
}

export function createDebateMotionPlacardTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);
  ctx.fillStyle = '#1E1018';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 240);

  ctx.fillStyle = '#FDE68A';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OXFORD CAT DEBATE UNION · C2', 256, 56);

  ctx.fillStyle = '#FFF1F2';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('ETHICS, TRADE-OFFS & REBUTTALS', 256, 118);

  ctx.fillStyle = '#FDA4AF';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('PROPOSITION   vs.   OPPOSITION', 256, 182);

  return finalizeColorTexture(canvas, maxAniso);
}

export function createMahoganyVaultTileTexture(
  maxAniso: number,
  repeatX = 4,
  repeatY = 4
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  const size = 64;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const isEmerald = (r + c) % 2 === 0;
      ctx.fillStyle = isEmerald ? '#114232' : '#2C1B18';
      ctx.fillRect(c * size, r * size, size, size);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.32)';
      ctx.lineWidth = 2;
      ctx.strokeRect(c * size + 2, r * size + 2, size - 4, size - 4);
    }
  }
  return finalizeColorTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createIlluminatedManuscriptTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 320);
  ctx.fillStyle = '#F7EED7';
  ctx.fillRect(0, 0, 512, 320);

  // Center fold
  ctx.fillStyle = 'rgba(120, 80, 40, 0.22)';
  ctx.fillRect(252, 0, 8, 320);

  // Left page illuminated gold drop cap & ruled ink lines
  ctx.fillStyle = '#D97706';
  ctx.fillRect(36, 36, 68, 68);
  ctx.strokeStyle = '#047857';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, 68, 68);
  ctx.fillStyle = '#FEF3C7';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('E', 53, 86);

  ctx.fillStyle = '#3F2E21';
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(118, 44 + i * 24, 110, 8);
  }
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(36, 240 + i * 16, 192, 7);
  }

  // Right page etymology tree diagram
  ctx.strokeStyle = '#065F46';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(384, 240);
  ctx.lineTo(384, 120);
  ctx.lineTo(318, 72);
  ctx.moveTo(384, 120);
  ctx.lineTo(450, 72);
  ctx.stroke();

  [
    [384, 240, '#047857'],
    [318, 72, '#B45309'],
    [450, 72, '#B45309'],
  ].forEach(([cx, cy, color]) => {
    ctx.fillStyle = color as string;
    ctx.beginPath();
    ctx.arc(cx as number, cy as number, 16, 0, Math.PI * 2);
    ctx.fill();
  });

  return finalizeColorTexture(canvas, maxAniso);
}

export function createWalnutBoardroomFloorTexture(
  maxAniso: number,
  repeatX = 4,
  repeatY = 4
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#E5E7EB';
  ctx.fillRect(0, 0, 512, 512);

  // Travertine stone band + warm walnut parquet center
  ctx.fillStyle = '#B89B7A';
  ctx.fillRect(32, 32, 448, 448);

  const tones = ['#C2A582', '#B1916D', '#CEB392', '#A88763'];
  for (let r = 0; r < 14; r++) {
    for (let c = 0; c < 7; c++) {
      ctx.fillStyle = tones[(r + c) % tones.length];
      ctx.fillRect(36 + c * 63, 36 + r * 31, 61, 29);
    }
  }
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 472, 472);
  return finalizeColorTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createStrategyMatrixTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);
  ctx.fillStyle = '#F0F9FF';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#0284C7';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 240);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('NEGOTIATION STRATEGY MATRIX', 30, 46);

  const cols = [
    { x: 30, title: 'INTERESTS', c: '#BAE6FD' },
    { x: 186, title: 'LEVERAGE', c: '#A7F3D0' },
    { x: 342, title: 'CONSENSUS', c: '#FDE68A' },
  ];
  cols.forEach((col) => {
    ctx.fillStyle = col.c;
    ctx.fillRect(col.x, 72, 138, 150);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(col.title, col.x + 12, 102);
    ctx.fillStyle = '#334155';
    ctx.fillRect(col.x + 12, 122, 104, 10);
    ctx.fillRect(col.x + 12, 146, 86, 10);
    ctx.fillRect(col.x + 12, 170, 96, 10);
  });

  return finalizeColorTexture(canvas, maxAniso);
}

export function createDaySkylineTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#BAE6FD');
  grad.addColorStop(1, '#F8FAFC');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  const towers = [
    { x: 24, w: 58, h: 135, c: '#93C5FD' },
    { x: 96, w: 72, h: 185, c: '#7DD3FC' },
    { x: 184, w: 54, h: 145, c: '#CBD5E1' },
    { x: 256, w: 80, h: 205, c: '#60A5FA' },
    { x: 354, w: 64, h: 155, c: '#94A3B8' },
    { x: 432, w: 58, h: 125, c: '#BAE6FD' },
  ];
  towers.forEach((t) => {
    ctx.fillStyle = t.c;
    ctx.fillRect(t.x, 256 - t.h, t.w, t.h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (let y = 256 - t.h + 14; y < 240; y += 20) {
      ctx.fillRect(t.x + 8, y, t.w - 16, 6);
    }
  });
  return finalizeColorTexture(canvas, maxAniso);
}

export function createStudioAcousticWallTexture(
  maxAniso: number,
  repeatX = 4,
  repeatY = 2
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#2A1B2E';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 24) {
    ctx.fillStyle = x % 48 === 0 ? '#78350F' : '#581C87';
    ctx.fillRect(x + 2, 0, 14, 256);
  }
  return finalizeColorTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createVinylLabelTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 256, 256);

  // Grooves
  [112, 96, 82, 68].forEach((r) => {
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // Pink & gold center label
  ctx.fillStyle = '#EC4899';
  ctx.beginPath();
  ctx.arc(128, 128, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(128, 128, 10, 0, Math.PI * 2);
  ctx.fill();

  return finalizeColorTexture(canvas, maxAniso);
}

export function createFerryTeakDeckTexture(
  maxAniso: number,
  repeatX = 4,
  repeatY = 4
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#7C5432';
  ctx.fillRect(0, 0, 512, 512);

  const planks = ['#8B603B', '#7A5230', '#966A43', '#6E4829'];
  for (let r = 0; r < 16; r++) {
    const off = (r % 2) * 64;
    for (let c = -1; c < 5; c++) {
      const x = c * 128 + off;
      const y = r * 32;
      ctx.fillStyle = planks[(r + c + 4) % planks.length];
      ctx.fillRect(x, y + 1.5, 127, 29);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(x, y, 128, 2);
    }
  }
  return finalizeColorTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createNauticalChartTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#0284C7';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, 236, 236);

  // Island contours
  ctx.fillStyle = '#6EE7B7';
  ctx.beginPath();
  ctx.arc(78, 86, 28, 0, Math.PI * 2);
  ctx.arc(178, 166, 34, 0, Math.PI * 2);
  ctx.fill();

  // Dashed ferry course
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = '#E11D48';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(78, 86);
  ctx.quadraticCurveTo(135, 102, 178, 166);
  ctx.stroke();
  ctx.setLineDash([]);

  // Compass rose
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(192, 64, 22, 0, Math.PI * 2);
  ctx.stroke();

  return finalizeColorTexture(canvas, maxAniso);
}
