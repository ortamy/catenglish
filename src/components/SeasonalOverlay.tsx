import React, { useEffect, useRef } from 'react';
import {
  SEASON_SPECS,
  type SeasonId,
  type SeasonSpec,
} from '../engine/seasonalThemeEngine';

interface SeasonalOverlayProps {
  season: SeasonId | null;
  reducedMotion?: boolean;
}

interface AmbientParticle {
  x: number;
  y: number;
  baseX: number;
  size: number;
  speedY: number;
  driftPhase: number;
  driftFreq: number;
  rotation: number;
  rotSpeed: number;
  colorIndex: number;
  twinklePhase: number;
}

function createParticles(
  spec: SeasonSpec,
  width: number,
  height: number
): AmbientParticle[] {
  const count = spec.particleCount;
  const list: AmbientParticle[] = new Array(count);
  for (let i = 0; i < count; i++) {
    const seed = (i * 0.61803398875) % 1;
    const seed2 = ((i * 0.38196601125) + 0.17) % 1;
    const x = seed * Math.max(width, 320);
    const y = seed2 * Math.max(height, 480);
    const tSize = ((i * 17) % 100) / 100;
    const tSpeed = ((i * 29) % 100) / 100;
    list[i] = {
      x,
      y,
      baseX: x,
      size: spec.minSize + tSize * (spec.maxSize - spec.minSize),
      speedY: spec.speedMin + tSpeed * (spec.speedMax - spec.speedMin),
      driftPhase: i * 1.37,
      driftFreq: 0.45 + (i % 5) * 0.12,
      rotation: (i * 0.9) % (Math.PI * 2),
      rotSpeed: (i % 2 === 0 ? 1 : -1) * (0.25 + (i % 4) * 0.12),
      colorIndex: i % spec.particleColors.length,
      twinklePhase: i * 1.1,
    };
  }
  return list;
}

function drawParticle(
  ctx: CanvasRenderingContext2D,
  spec: SeasonSpec,
  p: AmbientParticle,
  elapsedSec: number
): void {
  const color = spec.particleColors[p.colorIndex];
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);

  if (spec.particleShape === 'snowflake') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    const r = p.size;
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const angle = (k * Math.PI) / 3;
      const dx = Math.cos(angle) * r;
      const dy = Math.sin(angle) * r;
      ctx.moveTo(-dx, -dy);
      ctx.lineTo(dx, dy);
    }
    ctx.stroke();
  } else if (spec.particleShape === 'petal') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 0.9, p.size * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.particleShape === 'firefly') {
    const pulse = 0.55 + 0.45 * Math.sin(elapsedSec * 1.6 + p.twinklePhase);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, p.size, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -p.size);
    ctx.quadraticCurveTo(p.size * 0.85, 0, 0, p.size);
    ctx.quadraticCurveTo(-p.size * 0.85, 0, 0, -p.size);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

export const SeasonalOverlay: React.FC<SeasonalOverlayProps> = ({
  season,
  reducedMotion = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!season) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const spec = SEASON_SPECS[season];
    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let disposed = false;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const particles = createParticles(spec, width, height);

    const drawStaticFrame = () => {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
      for (let i = 0; i < particles.length; i++) {
        drawParticle(ctx, spec, particles[i], 0);
      }
    };

    if (reducedMotion) {
      drawStaticFrame();
      const onResizeReduced = () => {
        resize();
        drawStaticFrame();
      };
      window.addEventListener('resize', onResizeReduced);
      return () => {
        window.removeEventListener('resize', onResizeReduced);
      };
    }

    const tick = (now: number) => {
      if (disposed) return;
      if (document.visibilityState === 'hidden' || reducedMotion) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
      const isSummer = spec.particleShape === 'firefly';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.y += isSummer ? -p.speedY * dt * 0.65 : p.speedY * dt;
        p.x = p.baseX + Math.sin(elapsed * p.driftFreq + p.driftPhase) * spec.driftAmp;
        p.rotation += p.rotSpeed * dt;

        if (!isSummer && p.y > height + 12) {
          p.y = -12;
          p.baseX = ((p.baseX + width * 0.37) % Math.max(width, 1));
        } else if (isSummer && p.y < -12) {
          p.y = height + 12;
          p.baseX = ((p.baseX + width * 0.41) % Math.max(width, 1));
        }

        drawParticle(ctx, spec, p, elapsed);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('resize', resize);

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [season, reducedMotion]);

  if (!season) return null;

  return (
    <canvas
      ref={canvasRef}
      data-testid="seasonal-overlay"
      data-season={season}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      aria-hidden="true"
      className="fixed inset-0 z-[5] w-full h-full pointer-events-none select-none"
    />
  );
};
