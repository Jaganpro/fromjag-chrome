import type { ArtContext, ArtScene, MotifName } from '../types';
import { range } from '../noise';
import { drawWashBlob } from '../primitives/watercolor';
import { drawMotif } from '../primitives/motifs';
import { rgba } from '../palette';

interface PlacedMotif {
  motif: MotifName;
  x: number;
  y: number;
  scale: number;
  accent: string;
  delay: number;
}

const DEFAULT_MOTIFS: MotifName[] = [
  'constellation',
  'botanical',
  'compass',
  'spiral',
  'gears',
];

/**
 * Footer Scene: "Sketchbook Margin" (Armin Ronacher × Da Vinci Notebook)
 *
 * Paints luminous watercolor washes onto an offscreen canvas once, then renders
 * delicate Renaissance-notebook line sketches on top. After the ink sketches
 * finish drawing themselves in, only the wet watercolor wash layer gently flows
 * and breathes at ~12 FPS while the pencil lines stay crisp and still.
 */
export function createSketchbookMarginScene(): ArtScene {
  let washCanvas: HTMLCanvasElement | null = null;
  let sketchCanvas: HTMLCanvasElement | null = null;
  let placed: PlacedMotif[] = [];
  let elapsed = 0;
  let sketchFrozen = false;

  const paintSketches = (
    target: CanvasRenderingContext2D,
    ctx: ArtContext,
    progress: number,
  ) => {
    target.clearRect(0, 0, ctx.width, ctx.height);
    for (let i = 0; i < placed.length; i++) {
      const item = placed[i];
      const localP = Math.max(0, Math.min(1, (progress - item.delay) / 0.65));
      if (localP <= 0.005) continue;
      const motifRng = ctx.rng(`motif-${i}-${item.motif}`);
      drawMotif(target, item.motif, motifRng, {
        x: item.x,
        y: item.y,
        scale: item.scale,
        ink: ctx.ink,
        accent: item.accent,
        progress: localP,
      });
    }
  };

  return {
    id: 'sketchbook-margin',
    label: 'Sketchbook Margin',
    description: 'Da Vinci notebook line sketches over softly flowing vivid watercolor washes.',

    mount(ctx: ArtContext) {
      elapsed = ctx.still ? 4 : 0;
      sketchFrozen = false;

      const { width, height, dpr, dark } = ctx;
      washCanvas = document.createElement('canvas');
      washCanvas.width = Math.max(1, Math.round(width * dpr));
      washCanvas.height = Math.max(1, Math.round(height * dpr));
      const wCtx = washCanvas.getContext('2d');

      sketchCanvas = document.createElement('canvas');
      sketchCanvas.width = Math.max(1, Math.round(width * dpr));
      sketchCanvas.height = Math.max(1, Math.round(height * dpr));

      const rng = ctx.rng('sketchbook-layout');
      const motifs = ctx.meta.motifs && ctx.meta.motifs.length > 0
        ? ctx.meta.motifs
        : DEFAULT_MOTIFS;

      // Distribute 4-5 airy notebook studies across the full width with breathing room
      const slots = Math.min(5, Math.max(3, Math.floor(width / 230)));
      placed = [];

      if (wCtx) {
        wCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        wCtx.clearRect(0, 0, width, height);

        // Broad, overlapping atmospheric washes sweeping softly across the lower margin
        // so the footer reads as one cohesive wet watercolor spread, not isolated ovals.
        const veilCount = Math.max(4, slots + 1);
        for (let v = 0; v < veilCount; v++) {
          const vx = (width / (veilCount - 1)) * v + range(rng, -55, 55);
          const vy = height * range(rng, 0.62, 0.92);
          const color = ctx.colors[v % ctx.colors.length];
          drawWashBlob(
            wCtx,
            vx,
            vy,
            width * range(rng, 0.17, 0.27),
            height * range(rng, 0.34, 0.52),
            color,
            ctx.rng(`veil-${v}`),
            dark,
            { layers: 4, intensity: dark ? 0.72 : 0.65 },
          );
        }
      }

      for (let i = 0; i < slots; i++) {
        const motif = motifs[i % motifs.length];
        const color = ctx.colors[i % ctx.colors.length];
        const slotWidth = width / slots;
        const x = slotWidth * (i + 0.5) + range(rng, -slotWidth * 0.2, slotWidth * 0.2);
        const y = height * range(rng, 0.42, 0.72);
        const scale = Math.min(height * 0.26, range(rng, 32, 54));

        // Soft, slightly offset watercolor accent bloom tucked organically behind each sketch
        if (wCtx) {
          drawWashBlob(
            wCtx,
            x + range(rng, -32, 32),
            y + range(rng, -18, 26),
            scale * range(rng, 1.55, 2.35),
            scale * range(rng, 0.95, 1.45),
            color,
            ctx.rng(`wash-${i}`),
            dark,
            { layers: 5, intensity: dark ? 0.85 : 0.72 },
          );
        }

        placed.push({
          motif,
          x,
          y,
          scale,
          accent: rgba(color, 0.85, dark),
          delay: i * 0.08,
        });
      }

      // Subtle margin ruler tucked calmly near the lower edge
      placed.push({
        motif: 'ruler',
        x: width * range(rng, 0.28, 0.72),
        y: height - 22,
        scale: Math.min(110, width * 0.14),
        accent: ctx.ink,
        delay: 0.25,
      });

      if (ctx.still && sketchCanvas) {
        const sCtx = sketchCanvas.getContext('2d');
        if (sCtx) {
          sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          paintSketches(sCtx, ctx, 1);
          sketchFrozen = true;
        }
      }
    },

    frame(ctx: ArtContext, now: number, dt: number): boolean | number {
      elapsed += dt;
      const { ctx: g, width, height, dpr, still } = ctx;
      g.clearRect(0, 0, width, height);

      // 1. Draw the cached watercolor wash in gentle vertical slices so the pigment
      //    softly undulates like wet paint (Armin's low-CPU wave compositing trick).
      const washFade = still ? 1 : Math.min(1, elapsed / 1.4);
      if (washCanvas) {
        if (still) {
          g.save();
          g.globalAlpha = washFade;
          g.drawImage(washCanvas, 0, 0, width, height);
          g.restore();
        } else {
          const sliceCss = 10;
          const waveAmp = (3.5 + ctx.energy * 4.5) * Math.min(1, Math.max(0, (elapsed - 0.8) / 2));
          g.save();
          g.globalAlpha = washFade;
          for (let sx = 0; sx < width; sx += sliceCss) {
            const wCss = Math.min(sliceCss, width - sx);
            const wave =
              Math.sin(sx * 0.011 + now * 0.75) * 0.65 +
              Math.sin(sx * 0.023 - now * 0.45) * 0.35;
            const dy = wave * waveAmp;
            g.drawImage(
              washCanvas,
              sx * dpr,
              0,
              wCss * dpr,
              height * dpr,
              sx,
              dy,
              wCss,
              height,
            );
          }
          g.restore();
        }
      }

      // 2. Draw crisp, stationary notebook ink sketches on top
      const drawProgress = still ? 1 : Math.min(1, elapsed / 1.9);
      if (!sketchFrozen && sketchCanvas) {
        const sCtx = sketchCanvas.getContext('2d');
        if (sCtx) {
          sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          paintSketches(sCtx, ctx, drawProgress);
        }
        if (drawProgress >= 1) sketchFrozen = true;
      }

      if (sketchCanvas) {
        g.drawImage(sketchCanvas, 0, 0, width, height);
      }

      if (still) return false;
      return true;
    },

    destroy() {
      washCanvas = null;
      sketchCanvas = null;
    },
  };
}
