import type { BlockStickerId, TargetIconId } from '../engine/sleuthpawyRoomsEngine';

/**
 * Draws crisp vector operation/state stickers directly onto a 2D canvas context.
 * Zero external emoji fonts so rendering is identical across OSes and headless WebGL.
 */
export function drawBlockStickerIcon(
  ctx: CanvasRenderingContext2D,
  sticker: BlockStickerId,
  cx: number,
  cy: number,
  size: number,
  color: string
): void {
  if (sticker === 'none') return;
  const r = size * 0.44;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(3, size * 0.095);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (sticker) {
    case 'flip': {
      // 180-degree polarity flip arc (operation badge, NOT sadness)
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.8, -Math.PI * 0.85, Math.PI * 0.15);
      ctx.stroke();
      // arrowhead
      ctx.beginPath();
      ctx.moveTo(r * 0.72, r * 0.36);
      ctx.lineTo(r * 0.96, r * 0.02);
      ctx.lineTo(r * 0.48, r * 0.04);
      ctx.closePath();
      ctx.fill();
      // lower reverse arc
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.8, Math.PI * 0.18, Math.PI * 1.05);
      ctx.stroke();
      break;
    }
    case 'loop': {
      // Circular rewind loop arrow
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, -Math.PI * 0.35, Math.PI * 1.35);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, -r * 0.7);
      ctx.lineTo(-r * 0.12, -r * 0.78);
      ctx.lineTo(-r * 0.28, -r * 0.32);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'off-target': {
      // Deflected / off-target vector arrow
      ctx.beginPath();
      ctx.arc(r * 0.35, 0, r * 0.38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, r * 0.1);
      ctx.lineTo(-r * 0.05, r * 0.1);
      ctx.lineTo(r * 0.32, -r * 0.78);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r * 0.38, -r * 0.92);
      ctx.lineTo(r * 0.56, -r * 0.45);
      ctx.lineTo(r * 0.08, -r * 0.56);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'empty': {
      // Dashed empty outline ("without")
      ctx.setLineDash([r * 0.28, r * 0.24]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }
    case 'smile': {
      // Clean warm smile badge
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-r * 0.32, -r * 0.2, r * 0.1, 0, Math.PI * 2);
      ctx.arc(r * 0.32, -r * 0.2, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, r * 0.05, r * 0.46, Math.PI * 0.18, Math.PI * 0.82);
      ctx.stroke();
      break;
    }
    case 'book': {
      // Minimal open book icon
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.42);
      ctx.quadraticCurveTo(-r * 0.48, -r * 0.72, -r * 0.88, -r * 0.45);
      ctx.lineTo(-r * 0.88, r * 0.58);
      ctx.quadraticCurveTo(-r * 0.45, r * 0.34, 0, r * 0.62);
      ctx.quadraticCurveTo(r * 0.45, r * 0.34, r * 0.88, r * 0.58);
      ctx.lineTo(r * 0.88, -r * 0.45);
      ctx.quadraticCurveTo(r * 0.48, -r * 0.72, 0, -r * 0.42);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.42);
      ctx.lineTo(0, r * 0.62);
      ctx.stroke();
      break;
    }
    case 'brush-tool': {
      // Comb/bristle tool icon (State A: noun)
      ctx.beginPath();
      ctx.roundRect(-r * 0.85, -r * 0.5, r * 1.7, r * 0.5, r * 0.18);
      ctx.stroke();
      for (let i = -3; i <= 3; i += 2) {
        const tx = i * r * 0.2;
        ctx.beginPath();
        ctx.moveTo(tx, 0);
        ctx.lineTo(tx, r * 0.62);
        ctx.stroke();
      }
      break;
    }
    case 'brush-sweep': {
      // Sweeping bristle motion wave (State B: verb)
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -r * 0.3);
      ctx.quadraticCurveTo(-r * 0.1, -r * 0.85, r * 0.85, -r * 0.15);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, r * 0.22);
      ctx.quadraticCurveTo(-r * 0.05, -r * 0.25, r * 0.8, r * 0.38);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r * 0.5, r * 0.08);
      ctx.lineTo(r * 0.92, r * 0.42);
      ctx.lineTo(r * 0.36, r * 0.58);
      ctx.stroke();
      break;
    }
    case 'bridge': {
      ctx.beginPath();
      ctx.arc(-r * 0.65, r * 0.35, r * 0.18, 0, Math.PI * 2);
      ctx.arc(r * 0.65, r * 0.35, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, r * 0.35, r * 0.65, Math.PI, 0);
      ctx.stroke();
      break;
    }
    case 'jar': {
      ctx.beginPath();
      ctx.roundRect(-r * 0.55, -r * 0.42, r * 1.1, r * 1.12, r * 0.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.38, -r * 0.68);
      ctx.lineTo(r * 0.38, -r * 0.68);
      ctx.stroke();
      break;
    }
    case 'scale': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.68);
      ctx.lineTo(0, r * 0.68);
      ctx.moveTo(-r * 0.72, -r * 0.35);
      ctx.lineTo(r * 0.72, -r * 0.35);
      ctx.moveTo(-r * 0.48, r * 0.68);
      ctx.lineTo(r * 0.48, r * 0.68);
      ctx.stroke();
      break;
    }
    case 'run-sprint': {
      // Forward speed dashes + angled runner arrow
      ctx.beginPath();
      ctx.moveTo(-r * 0.88, -r * 0.25);
      ctx.lineTo(r * 0.22, -r * 0.25);
      ctx.moveTo(-r * 0.68, r * 0.28);
      ctx.lineTo(r * 0.78, r * 0.28);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r * 0.35, -r * 0.58);
      ctx.lineTo(r * 0.88, 0);
      ctx.lineTo(r * 0.35, r * 0.58);
      ctx.stroke();
      break;
    }
    case 'run-shop': {
      // Mini storefront awning + counter
      ctx.beginPath();
      ctx.roundRect(-r * 0.72, -r * 0.15, r * 1.44, r * 0.82, r * 0.12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.86, -r * 0.15);
      ctx.lineTo(-r * 0.58, -r * 0.68);
      ctx.lineTo(r * 0.58, -r * 0.68);
      ctx.lineTo(r * 0.86, -r * 0.15);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'friends': {
      // Two paired circles representing companion bond
      ctx.beginPath();
      ctx.arc(-r * 0.38, -r * 0.16, r * 0.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.38, -r * 0.16, r * 0.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-r * 0.38, r * 0.66, r * 0.38, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.38, r * 0.66, r * 0.38, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      break;
    }
    case 'spark-eye': {
      // Curious eye + tiny sparkle ray
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, r * 0.1);
      ctx.quadraticCurveTo(0, -r * 0.55, r * 0.78, r * 0.1);
      ctx.quadraticCurveTo(0, r * 0.72, -r * 0.78, r * 0.1);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, r * 0.1, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(r * 0.55, -r * 0.82);
      ctx.lineTo(r * 0.55, -r * 0.42);
      ctx.moveTo(r * 0.35, -r * 0.62);
      ctx.lineTo(r * 0.75, -r * 0.62);
      ctx.stroke();
      break;
    }
    case 'compass': {
      // Minimal compass circle + forward needle
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.36, r * 0.36);
      ctx.lineTo(r * 0.38, -r * 0.38);
      ctx.lineTo(r * 0.08, r * 0.08);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'lock-open': {
      // Capable open lock shackle
      ctx.beginPath();
      ctx.roundRect(-r * 0.58, -r * 0.05, r * 1.16, r * 0.78, r * 0.14);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -r * 0.05, r * 0.38, Math.PI, Math.PI * 1.82);
      ctx.stroke();
      break;
    }
    case 'star': {
      // 4-point crisp vector star ("full of")
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.85);
      ctx.lineTo(r * 0.24, -r * 0.24);
      ctx.lineTo(r * 0.85, 0);
      ctx.lineTo(r * 0.24, r * 0.24);
      ctx.lineTo(0, r * 0.85);
      ctx.lineTo(-r * 0.24, r * 0.24);
      ctx.lineTo(-r * 0.85, 0);
      ctx.lineTo(-r * 0.24, -r * 0.24);
      ctx.closePath();
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

/**
 * Draws crisp vector icons for the 4 physical target doors/shelves/seats in 3D space.
 */
export function drawTargetIcon(
  ctx: CanvasRenderingContext2D,
  icon: TargetIconId,
  cx: number,
  cy: number,
  size: number,
  color: string
): void {
  const r = size * 0.44;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(4, size * 0.085);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (icon) {
    case 'droop-bowl': {
      // Empty tilted bowl + sad arc
      ctx.beginPath();
      ctx.arc(0, r * 0.15, r * 0.72, 0.12, Math.PI - 0.12);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -r * 0.15, r * 0.36, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
      break;
    }
    case 'sparkle': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.9);
      ctx.lineTo(r * 0.24, -r * 0.24);
      ctx.lineTo(r * 0.9, 0);
      ctx.lineTo(r * 0.24, r * 0.24);
      ctx.lineTo(0, r * 0.9);
      ctx.lineTo(-r * 0.24, r * 0.24);
      ctx.lineTo(-r * 0.9, 0);
      ctx.lineTo(-r * 0.24, -r * 0.24);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'loop-arrow': {
      drawBlockStickerIcon(ctx, 'loop', 0, 0, size, color);
      break;
    }
    case 'wing-foot': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.75, r * 0.45);
      ctx.lineTo(r * 0.75, r * 0.45);
      ctx.moveTo(-r * 0.45, 0);
      ctx.lineTo(r * 0.55, 0);
      ctx.moveTo(-r * 0.75, -r * 0.45);
      ctx.lineTo(r * 0.25, -r * 0.45);
      ctx.stroke();
      break;
    }
    case 'loop-book': {
      drawBlockStickerIcon(ctx, 'book', 0, r * 0.12, size * 0.78, color);
      ctx.beginPath();
      ctx.arc(0, -r * 0.52, r * 0.32, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      break;
    }
    case 'crossed-book': {
      drawBlockStickerIcon(ctx, 'book', 0, 0, size * 0.85, color);
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, -r * 0.72);
      ctx.lineTo(r * 0.78, r * 0.72);
      ctx.stroke();
      break;
    }
    case 'quill': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, r * 0.72);
      ctx.quadraticCurveTo(-r * 0.15, -r * 0.45, r * 0.68, -r * 0.78);
      ctx.quadraticCurveTo(r * 0.42, r * 0.12, -r * 0.45, r * 0.52);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'sound-wave': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, -r * 0.25);
      ctx.lineTo(-r * 0.32, -r * 0.25);
      ctx.lineTo(r * 0.08, -r * 0.62);
      ctx.lineTo(r * 0.08, r * 0.62);
      ctx.lineTo(-r * 0.32, r * 0.25);
      ctx.lineTo(-r * 0.72, r * 0.25);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.18, 0, r * 0.34, -0.8, 0.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.22, 0, r * 0.64, -0.8, 0.8);
      ctx.stroke();
      break;
    }
    case 'comb-wave': {
      drawBlockStickerIcon(ctx, 'brush-tool', -r * 0.18, -r * 0.18, size * 0.68, color);
      drawBlockStickerIcon(ctx, 'brush-sweep', r * 0.2, r * 0.35, size * 0.65, color);
      break;
    }
    case 'wheel': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, 0);
      ctx.lineTo(r * 0.78, 0);
      ctx.moveTo(0, -r * 0.78);
      ctx.lineTo(0, r * 0.78);
      ctx.stroke();
      break;
    }
    case 'bell-burst': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, Math.PI, 0);
      ctx.lineTo(r * 0.72, r * 0.48);
      ctx.lineTo(-r * 0.72, r * 0.48);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, r * 0.62, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'angry-brow': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.46, -r * 0.28);
      ctx.lineTo(-r * 0.12, -r * 0.08);
      ctx.moveTo(r * 0.46, -r * 0.28);
      ctx.lineTo(r * 0.12, -r * 0.08);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, r * 0.38);
      ctx.lineTo(r * 0.35, r * 0.38);
      ctx.stroke();
      break;
    }
    case 'eye-flash': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.88, 0);
      ctx.quadraticCurveTo(0, -r * 0.72, r * 0.88, 0);
      ctx.quadraticCurveTo(0, r * 0.72, -r * 0.88, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'spotlight': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 0.65);
      ctx.lineTo(r * 0.65, r * 0.55);
      ctx.moveTo(r * 0.15, -r * 0.62);
      ctx.lineTo(r * 0.75, r * 0.55);
      ctx.moveTo(-r * 0.8, r * 0.62);
      ctx.lineTo(r * 0.85, r * 0.62);
      ctx.stroke();
      break;
    }
    case 'tracking-rail': {
      ctx.beginPath();
      ctx.roundRect(-r * 0.82, -r * 0.55, r * 1.64, r * 1.1, r * 0.18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.22, -r * 0.26);
      ctx.lineTo(r * 0.32, 0);
      ctx.lineTo(-r * 0.22, r * 0.26);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'tilt-scale': {
      // Tilted balance scale (misjudged)
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.58);
      ctx.lineTo(0, r * 0.72);
      ctx.moveTo(-r * 0.78, -r * 0.48);
      ctx.lineTo(r * 0.78, r * 0.08);
      ctx.moveTo(-r * 0.42, r * 0.72);
      ctx.lineTo(r * 0.42, r * 0.72);
      ctx.stroke();
      break;
    }
    case 'ruler': {
      ctx.beginPath();
      ctx.roundRect(-r * 0.82, -r * 0.28, r * 1.64, r * 0.56, r * 0.1);
      ctx.stroke();
      for (let i = -2; i <= 2; i += 1) {
        const tx = i * r * 0.26;
        ctx.beginPath();
        ctx.moveTo(tx, -r * 0.28);
        ctx.lineTo(tx, i % 2 === 0 ? r * 0.04 : -r * 0.06);
        ctx.stroke();
      }
      break;
    }
    case 'megaphone': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.74, -r * 0.22);
      ctx.lineTo(r * 0.38, -r * 0.62);
      ctx.lineTo(r * 0.38, r * 0.62);
      ctx.lineTo(-r * 0.74, r * 0.22);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r * 0.62, -r * 0.24);
      ctx.lineTo(r * 0.86, -r * 0.38);
      ctx.moveTo(r * 0.62, r * 0.24);
      ctx.lineTo(r * 0.86, r * 0.38);
      ctx.stroke();
      break;
    }
    case 'bond-heart': {
      drawBlockStickerIcon(ctx, 'bridge', 0, -r * 0.12, size * 0.88, color);
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, r * 0.52);
      ctx.lineTo(r * 0.65, r * 0.52);
      ctx.stroke();
      break;
    }
    case 'boat': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.82, r * 0.18);
      ctx.lineTo(r * 0.82, r * 0.18);
      ctx.lineTo(r * 0.54, r * 0.64);
      ctx.lineTo(-r * 0.54, r * 0.64);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, r * 0.18);
      ctx.lineTo(0, -r * 0.72);
      ctx.lineTo(r * 0.56, r * 0.02);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'empty-box': {
      ctx.beginPath();
      ctx.roundRect(-r * 0.68, -r * 0.42, r * 1.36, r * 1.05, r * 0.1);
      ctx.stroke();
      ctx.setLineDash([r * 0.22, r * 0.18]);
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, -r * 0.42);
      ctx.lineTo(r * 0.42, -r * 0.42);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }
    case 'search-lens': {
      ctx.beginPath();
      ctx.arc(-r * 0.16, -r * 0.16, r * 0.52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r * 0.24, r * 0.24);
      ctx.lineTo(r * 0.76, r * 0.76);
      ctx.stroke();
      break;
    }
    case 'moon-dark': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0.55, Math.PI * 1.72);
      ctx.quadraticCurveTo(r * 0.08, 0, Math.cos(0.55) * r * 0.72, Math.sin(0.55) * r * 0.72);
      ctx.stroke();
      break;
    }
    case 'stack-books': {
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.roundRect(-r * 0.72, i * r * 0.46 - r * 0.16, r * 1.44, r * 0.34, r * 0.08);
        ctx.stroke();
      }
      break;
    }
    case 'fast-clock': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.44);
      ctx.lineTo(0, 0);
      ctx.lineTo(r * 0.36, r * 0.22);
      ctx.stroke();
      break;
    }
    case 'shuffle-wind': {
      // Swirling unpredictable wind arcs
      ctx.beginPath();
      ctx.moveTo(-r * 0.82, -r * 0.28);
      ctx.quadraticCurveTo(-r * 0.1, -r * 0.78, r * 0.52, -r * 0.22);
      ctx.moveTo(-r * 0.72, r * 0.28);
      ctx.quadraticCurveTo(r * 0.1, r * 0.78, r * 0.82, r * 0.12);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.56, -r * 0.28, r * 0.16, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'calendar':
    case 'calendar-one': {
      ctx.beginPath();
      ctx.roundRect(-r * 0.7, -r * 0.52, r * 1.4, r * 1.18, r * 0.14);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, -r * 0.12);
      ctx.lineTo(r * 0.7, -r * 0.12);
      ctx.moveTo(-r * 0.34, -r * 0.74);
      ctx.lineTo(-r * 0.34, -r * 0.42);
      ctx.moveTo(r * 0.34, -r * 0.74);
      ctx.lineTo(r * 0.34, -r * 0.42);
      ctx.stroke();
      if (icon === 'calendar-one') {
        ctx.beginPath();
        ctx.moveTo(0, r * 0.08);
        ctx.lineTo(0, r * 0.48);
        ctx.stroke();
      }
      break;
    }
    case 'crack-wrench': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, r * 0.68);
      ctx.lineTo(r * 0.55, -r * 0.52);
      ctx.moveTo(-r * 0.65, -r * 0.62);
      ctx.lineTo(-r * 0.1, -r * 0.08);
      ctx.lineTo(r * 0.15, r * 0.42);
      ctx.stroke();
      break;
    }
    case 'shop-store': {
      drawBlockStickerIcon(ctx, 'run-shop', 0, 0, size * 0.92, color);
      break;
    }
    case 'paint-brush': {
      ctx.beginPath();
      ctx.roundRect(-r * 0.68, -r * 0.58, r * 1.36, r * 0.44, r * 0.12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.14);
      ctx.lineTo(0, r * 0.72);
      ctx.stroke();
      break;
    }
    case 'stairs-up': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.76, r * 0.62);
      ctx.lineTo(-r * 0.25, r * 0.62);
      ctx.lineTo(-r * 0.25, r * 0.18);
      ctx.lineTo(r * 0.25, r * 0.18);
      ctx.lineTo(r * 0.25, -r * 0.26);
      ctx.lineTo(r * 0.76, -r * 0.26);
      ctx.stroke();
      break;
    }
    case 'key-off': {
      ctx.beginPath();
      ctx.arc(-r * 0.36, -r * 0.1, r * 0.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.04, -r * 0.1);
      ctx.lineTo(r * 0.72, -r * 0.1);
      ctx.lineTo(r * 0.72, r * 0.26);
      ctx.moveTo(r * 0.42, -r * 0.1);
      ctx.lineTo(r * 0.42, r * 0.18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, -r * 0.72);
      ctx.lineTo(r * 0.78, r * 0.72);
      ctx.stroke();
      break;
    }
    case 'mask-shell': {
      // Outer shell outline over inner core circle
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, Math.PI * 0.2, Math.PI * 1.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'check-heart': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.36, r * 0.04);
      ctx.lineTo(-r * 0.08, r * 0.32);
      ctx.lineTo(r * 0.4, -r * 0.26);
      ctx.stroke();
      break;
    }
    case 'cushion-soft': {
      // Soft pillow dampening waves
      ctx.beginPath();
      ctx.roundRect(-r * 0.74, -r * 0.28, r * 1.48, r * 0.78, r * 0.32);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -r * 0.46, r * 0.36, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      break;
    }
    case 'door-stop': {
      ctx.beginPath();
      ctx.roundRect(-r * 0.56, -r * 0.74, r * 1.12, r * 1.48, r * 0.12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, -r * 0.42);
      ctx.lineTo(r * 0.42, r * 0.42);
      ctx.moveTo(r * 0.42, -r * 0.42);
      ctx.lineTo(-r * 0.42, r * 0.42);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}
