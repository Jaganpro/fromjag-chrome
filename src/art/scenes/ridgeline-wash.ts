import type { ArtContext, ArtScene } from '../types';
import { createNoise2D, fbm2D, range } from '../noise';
import { rgba } from '../palette';
import { sketchPolyline, type Vec2 } from '../primitives/sketch';

interface RidgeLayer {
  points: Vec2[];
  fill: string;
  crest: string;
  valleyY: number;
}

/**
 * Alternate Header Scene: "Ridgeline Wash" (Armin Ronacher's `strata` inspiration)
 *
 * Layered pencil-sketched mountain ridges filled with translucent watercolor washes,
 * with slow atmospheric mist ribbons drifting through the valleys at ~12 FPS.
 */
export function createRidgelineWashScene(): ArtScene {
  let baseCanvas: HTMLCanvasElement | null = null;
  let ridges: RidgeLayer[] = [];
  let elapsed = 0;

  return {
    id: 'ridgeline-wash',
    label: 'Ridgeline Wash',
    description: 'Sketched watercolor mountain ridges with gently drifting valley mist.',

    mount(ctx: ArtContext) {
      elapsed = ctx.still ? 4 : 0;
      const { width, height, dpr, dark } = ctx;
      const rng = ctx.rng('ridgeline-wash');
      const noise = createNoise2D(`${ctx.meta.seed || ctx.meta.slug}-ridge`);

      ridges = [];
      const layerCount = 4;

      for (let layer = 0; layer < layerCount; layer++) {
        const depth = layer / (layerCount - 1); // 0 = far, 1 = near
        const baseY = height * (0.34 + depth * 0.42);
        const amp = height * (0.22 - depth * 0.05);
        const freq = 0.0022 + depth * 0.0014;
        const steps = Math.max(40, Math.ceil(width / 14));
        const pts: Vec2[] = [];

        for (let i = 0; i <= steps; i++) {
          const x = (i / steps) * width;
          const n = fbm2D(noise, x * freq + layer * 4.7, layer * 2.1, 3);
          pts.push({ x, y: baseY + n * amp });
        }

        const color = ctx.colors[layer % ctx.colors.length];
        ridges.push({
          points: pts,
          fill: rgba(color, (dark ? 0.16 : 0.14) + depth * 0.08, dark),
          crest: rgba(color, dark ? 0.48 : 0.34, dark),
          valleyY: baseY + amp * 0.3,
        });
      }

      // Pre-render the static watercolor mountain silhouette onto an offscreen canvas
      baseCanvas = document.createElement('canvas');
      baseCanvas.width = Math.max(1, Math.round(width * dpr));
      baseCanvas.height = Math.max(1, Math.round(height * dpr));
      const bCtx = baseCanvas.getContext('2d');
      if (bCtx) {
        bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        bCtx.clearRect(0, 0, width, height);

        // Soft watercolor horizon glow
        const sky = bCtx.createLinearGradient(0, 0, width, height);
        sky.addColorStop(0, rgba(ctx.colors[0], dark ? 0.14 : 0.09, dark));
        sky.addColorStop(0.55, rgba(ctx.colors[1 % ctx.colors.length], dark ? 0.1 : 0.07, dark));
        sky.addColorStop(1, rgba(ctx.colors[2 % ctx.colors.length], 0, dark));
        bCtx.fillStyle = sky;
        bCtx.fillRect(0, 0, width, height);

        for (let i = 0; i < ridges.length; i++) {
          const r = ridges[i];
          bCtx.save();
          bCtx.beginPath();
          bCtx.moveTo(0, height);
          for (const p of r.points) bCtx.lineTo(p.x, p.y);
          bCtx.lineTo(width, height);
          bCtx.closePath();

          const grad = bCtx.createLinearGradient(0, r.valleyY - 50, 0, height);
          grad.addColorStop(0, r.fill);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          bCtx.fillStyle = grad;
          bCtx.fill();
          bCtx.restore();

          // Delicate hand-sketched ridgeline crest
          sketchPolyline(bCtx, r.points, ctx.rng(`crest-${i}`), {
            stroke: i === ridges.length - 1 ? ctx.ink : r.crest,
            lineWidth: 0.9 + (i / ridges.length) * 0.45,
            roughness: 0.75,
            alpha: dark ? 0.45 : 0.38,
            passes: 1,
          });
        }

        // Tiny subtle stars in dark mode
        if (dark) {
          bCtx.fillStyle = ctx.ink;
          for (let s = 0; s < 22; s++) {
            bCtx.globalAlpha = range(rng, 0.18, 0.55);
            bCtx.beginPath();
            bCtx.arc(range(rng, 10, width - 10), range(rng, 8, height * 0.45), range(rng, 0.7, 1.4), 0, Math.PI * 2);
            bCtx.fill();
          }
          bCtx.globalAlpha = 1;
        }
      }
    },

    frame(ctx: ArtContext, now: number, dt: number): boolean | number {
      elapsed += dt;
      const { ctx: g, width, height, dark, still } = ctx;
      g.clearRect(0, 0, width, height);

      const reveal = still ? 1 : Math.min(1, elapsed / 1.4);
      if (baseCanvas) {
        g.save();
        g.globalAlpha = reveal;
        g.drawImage(baseCanvas, 0, 0, width, height);
        g.restore();
      }

      // Gentle drifting translucent valley mist wisps
      if (!still) {
        const mistAlpha = Math.min(1, Math.max(0, (elapsed - 0.6) / 1.8));
        const speed = 10 + ctx.energy * 16;
        g.save();
        for (let i = 0; i < 3; i++) {
          const span = width + 420;
          const x = ((now * speed * (0.7 + i * 0.25) + i * 340) % span) - 210;
          const y = height * (0.42 + i * 0.16);
          const rx = 180 + i * 45;
          const ry = 22 + i * 8;
          const grad = g.createRadialGradient(x, y, 4, x, y, rx);
          const color = dark ? ctx.colors[i % ctx.colors.length] : { r: 251, g: 249, b: 244 };
          grad.addColorStop(0, rgba(color, (dark ? 0.11 : 0.42) * mistAlpha, dark));
          grad.addColorStop(1, rgba(color, 0, dark));
          g.fillStyle = grad;
          g.beginPath();
          g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
      }

      if (still) return false;
      return true;
    },

    destroy() {
      baseCanvas = null;
    },
  };
}
