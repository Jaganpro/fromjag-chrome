import type { ArtContext, ArtScene } from '../types';
import { createNoise2D, range } from '../noise';
import { createBrushFleckSprite } from '../primitives/watercolor';
import { sketchPolyline, type Vec2 } from '../primitives/sketch';

interface WaveFleck {
  sprite: HTMLCanvasElement;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  size: number;
  restRot: number;
  rot: number;
  pushRot: number;
  phase: number;
  alpha: number;
  delay: number;
}

/**
 * Header Scene: "Painterly Wave" (Rach Smith × Watercolor)
 *
 * A sweeping Perlin-noised ribbon of vivid, procedurally painted watercolor flecks
 * over a faint delicate notebook pencil arc. Moving your cursor near the wave
 * gently pushes and rotates flecks aside before they spring back home.
 */
export function createPainterlyWaveScene(): ArtScene {
  let flecks: WaveFleck[] = [];
  let guidePts: Vec2[] = [];
  let elapsed = 0;
  let pointerBoost = 0;

  return {
    id: 'painterly-wave',
    label: 'Painterly Wave',
    description: 'Vivid brushstroke flecks drifting along a Perlin wave with gentle mouse repulsion.',

    mount(ctx: ArtContext) {
      elapsed = ctx.still ? 4 : 0;
      pointerBoost = 0;
      flecks = [];
      guidePts = [];

      const rng = ctx.rng('painterly-wave');
      const noise = createNoise2D(`${ctx.meta.seed || ctx.meta.slug}-wave`);

      // Build a small reusable bank of painted fleck sprites from this post's vivid palette
      const sprites: HTMLCanvasElement[] = [];
      for (let i = 0; i < 18; i++) {
        const color = ctx.colors[i % ctx.colors.length];
        sprites.push(
          createBrushFleckSprite(color, `${ctx.meta.slug}-fleck-${i}`, ctx.dark, 64),
        );
      }

      const w = ctx.width;
      const h = ctx.height;
      const startY = h * range(rng, 0.24, 0.42);
      const endY = h * range(rng, 0.56, 0.76);
      const amp = h * 0.28;
      const freq = 0.0028 + ctx.energy * 0.0012;

      const waveY = (x: number): number => {
        const t = x / Math.max(1, w);
        const trend = startY + (endY - startY) * t;
        return trend + noise(x * freq, 0.7) * amp;
      };

      // Delicate background sketchbook guide curve running softly through the wave
      const guideSteps = Math.max(24, Math.ceil(w / 32));
      for (let i = 0; i <= guideSteps; i++) {
        const x = (i / guideSteps) * w;
        guidePts.push({ x, y: waveY(x) + 6 });
      }

      // Populate vivid brushstroke flecks clustered organically along the ribbon
      const count = Math.min(260, Math.max(95, Math.round(w / 6.2)));
      for (let i = 0; i < count; i++) {
        const t = i / count;
        const x = t * (w + 60) - 30 + range(rng, -18, 18);
        const spread = (rng() + rng() - 1) * (h * 0.23);
        const y = waveY(x) + spread;
        const size = range(rng, 14, 38) * (1 - Math.min(0.45, Math.abs(spread) / (h * 0.4)));

        flecks.push({
          sprite: sprites[Math.floor(rng() * sprites.length)],
          homeX: x,
          homeY: y,
          x,
          y,
          size,
          restRot: range(rng, -Math.PI, Math.PI),
          rot: range(rng, -Math.PI, Math.PI),
          pushRot: range(rng, -1.6, 1.6),
          phase: range(rng, 0, Math.PI * 2),
          alpha: range(rng, 0.58, 0.94),
          delay: t * 0.75 + range(rng, 0, 0.25),
        });
      }
    },

    onPointer(_ctx, _x, _y, active) {
      if (active) pointerBoost = 1.4;
    },

    frame(ctx: ArtContext, now: number, dt: number): boolean | number {
      elapsed += dt;
      pointerBoost = Math.max(0, pointerBoost - dt);

      const { ctx: g, width, height, pointer, still } = ctx;
      g.clearRect(0, 0, width, height);

      // 1. Faint pencil construction curve underneath the paint ribbon
      const guideProgress = still ? 1 : Math.min(1, elapsed / 1.35);
      const guideRng = ctx.rng('wave-guide');
      sketchPolyline(g, guidePts, guideRng, {
        stroke: ctx.ink,
        lineWidth: 0.9,
        roughness: 0.7,
        alpha: ctx.dark ? 0.22 : 0.16,
        passes: 1,
        dashed: [5, 7],
        progress: guideProgress,
      });

      // 2. Vivid painted flecks with soft breathing drift + Rach-style cursor repulsion
      const driftAmp = 2.4 + ctx.energy * 3.2;
      const influenceRadius = 92;

      for (const f of flecks) {
        const appear = still ? 1 : Math.max(0, Math.min(1, (elapsed - f.delay) / 0.55));
        if (appear <= 0.01) continue;

        const driftX = still ? 0 : Math.cos(now * 0.55 + f.phase) * driftAmp * 0.65;
        const driftY = still ? 0 : Math.sin(now * 0.72 + f.phase) * driftAmp;
        let targetX = f.homeX + driftX;
        let targetY = f.homeY + driftY;
        let targetRot = f.restRot + (still ? 0 : Math.sin(now * 0.4 + f.phase) * 0.08);

        if (pointer.active && !still) {
          const dx = f.homeX - pointer.x;
          const dy = f.homeY - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.1 && dist < influenceRadius) {
            const strength = 1 - dist / influenceRadius;
            const push = strength * strength * 58;
            targetX += (dx / dist) * push;
            targetY += (dy / dist) * push;
            targetRot += strength * f.pushRot;
          }
        }

        if (still) {
          f.x = targetX;
          f.y = targetY;
          f.rot = targetRot;
        } else {
          f.x += (targetX - f.x) * 0.1;
          f.y += (targetY - f.y) * 0.1;
          f.rot += (targetRot - f.rot) * 0.1;
        }

        const scale = 0.65 + 0.35 * appear;
        const drawSize = f.size * scale;

        g.save();
        g.globalAlpha = f.alpha * appear;
        g.translate(f.x, f.y);
        g.rotate(f.rot);
        g.drawImage(f.sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
        g.restore();
      }

      if (still) return false;
      return true;
    },
  };
}
