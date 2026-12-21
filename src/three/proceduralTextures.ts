import * as THREE from 'three';

export interface TextureRegistry {
  track: <T extends THREE.Texture>(tex: T) => T;
  count: () => number;
  dispose: () => void;
}

export function createTextureRegistry(): TextureRegistry {
  const textures = new Set<THREE.Texture>();
  return {
    track: <T extends THREE.Texture>(tex: T): T => {
      textures.add(tex);
      return tex;
    },
    count: () => textures.size,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      textures.clear();
    },
  };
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

function createCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  maxAnisotropy = 4
): THREE.Texture {
  const w = Math.min(512, Math.max(16, width));
  const h = Math.min(512, Math.max(16, height));

  if (typeof document === 'undefined') {
    const fallback = new THREE.DataTexture(new Uint8Array([235, 228, 216, 255]), 1, 1);
    fallback.colorSpace = THREE.SRGBColorSpace;
    fallback.needsUpdate = true;
    return fallback;
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const fallback = new THREE.DataTexture(new Uint8Array([235, 228, 216, 255]), 1, 1);
    fallback.colorSpace = THREE.SRGBColorSpace;
    fallback.needsUpdate = true;
    return fallback;
  }

  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

export interface WoodPlankTextureOptions {
  baseHex?: string;
  grainHex?: string;
  plankLines?: boolean;
  seed?: number;
  maxAnisotropy?: number;
  repeat?: [number, number];
}

export function createWoodPlankTexture(
  options: WoodPlankTextureOptions = {}
): THREE.Texture {
  const {
    baseHex = '#caa47c',
    grainHex = 'rgba(92, 56, 28, 0.14)',
    plankLines = true,
    seed = 1047,
    maxAnisotropy = 4,
    repeat = [1, 1],
  } = options;
  const rand = mulberry32(seed);

  const tex = createCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = grainHex;
      for (let i = 0; i < 42; i++) {
        const y = rand() * h;
        const amp = 2 + rand() * 5;
        ctx.lineWidth = 1 + rand() * 1.8;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(
          w * 0.33,
          y + (rand() - 0.5) * amp,
          w * 0.66,
          y + (rand() - 0.5) * amp,
          w,
          y + (rand() - 0.5) * 3
        );
        ctx.stroke();
      }

      if (plankLines) {
        ctx.strokeStyle = 'rgba(68, 42, 22, 0.22)';
        ctx.lineWidth = 2;
        for (let y = 64; y < h; y += 64) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
      }
    },
    maxAnisotropy
  );

  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  return tex;
}

export function createCorkBoardTexture(options: {
  seed?: number;
  maxAnisotropy?: number;
  repeat?: [number, number];
} = {}): THREE.Texture {
  const { seed = 2089, maxAnisotropy = 4, repeat = [1, 1] } = options;
  const rand = mulberry32(seed);

  const tex = createCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#c89b6b';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 1.2 + rand() * 3.4;
        ctx.fillStyle =
          rand() > 0.48
            ? 'rgba(138, 92, 48, 0.22)'
            : 'rgba(244, 214, 174, 0.22)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    maxAnisotropy
  );

  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  return tex;
}

export interface WainscotTextureOptions {
  upperHex?: string;
  panelHex?: string;
  trimHex?: string;
  seed?: number;
  maxAnisotropy?: number;
}

export function createWainscotTexture(
  options: WainscotTextureOptions = {}
): THREE.Texture {
  const {
    upperHex = '#e6eee9',
    panelHex = '#d5e4dc',
    trimHex = '#b7cfc2',
    seed = 3191,
    maxAnisotropy = 4,
  } = options;
  const rand = mulberry32(seed);

  return createCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = upperHex;
      ctx.fillRect(0, 0, w, h);

      // Vertical groove paneling
      const cols = 4;
      const colW = w / cols;
      for (let c = 0; c < cols; c++) {
        const x = c * colW;
        ctx.fillStyle = panelHex;
        ctx.fillRect(x + 8, 12, colW - 16, h - 24);
        ctx.strokeStyle = trimHex;
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 8, 12, colW - 16, h - 24);
      }

      // Subtle plaster speckle
      for (let i = 0; i < 80; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(rand() * w, rand() * h, 2, 2);
      }
    },
    maxAnisotropy
  );
}

export interface PlaymatTextureOptions {
  baseHex?: string;
  ringHex?: string;
  borderHex?: string;
  accentHex?: string;
  seed?: number;
  maxAnisotropy?: number;
}

export function createPlaymatTexture(
  options: PlaymatTextureOptions = {}
): THREE.Texture {
  const {
    baseHex = '#2a4d5c',
    ringHex = '#376475',
    borderHex = '#6ed3a7',
    accentHex = '#fbbf24',
    seed = 4099,
    maxAnisotropy = 4,
  } = options;
  const rand = mulberry32(seed);

  return createCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);

      // Soft woven noise lines
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 2;
      for (let y = 16; y < h; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y + (rand() - 0.5) * 3);
        ctx.stroke();
      }

      // Outer stitched border
      ctx.strokeStyle = borderHex;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.roundRect(22, 22, w - 44, h - 44, 48);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.roundRect(40, 40, w - 80, h - 80, 36);
      ctx.stroke();
      ctx.setLineDash([]);

      // Inner center ring highlight
      ctx.strokeStyle = ringHex;
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 134, 0, Math.PI * 2);
      ctx.stroke();

      // Corner stars / markers
      ctx.fillStyle = accentHex;
      for (const [cx, cy] of [
        [72, 72],
        [w - 72, 72],
        [72, h - 72],
        [w - 72, h - 72],
      ]) {
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    maxAnisotropy
  );
}
