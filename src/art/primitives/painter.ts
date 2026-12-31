import type { FlowerSpecies, RGB } from '../types';
import { createRng, range } from '../noise';
import { darken, lighten, mixRgb, rgba } from '../palette';
import { stampBloomingFlower, type FlowerSprite } from './botanical';

/**
 * 5-Stage "Painted-From-Scratch" Watercolor Engine (60/120 FPS).
 *
 * Instead of scaling a finished flower decal, each flower visibly paints itself
 * onto the cold-press cotton paper like an invisible Renaissance watercolorist:
 *   1. Wet-on-wet pigment halo bleeds softly into the paper (0.0 -> 1.2s)
 *   2. Fine sepia quill-ink contour guidelines trace stroke-by-stroke (0.15 -> 1.25s)
 *   3. Individual watercolor petals brush on ONE BY ONE from base to tip (0.5 -> 2.35s)
 *   4. Inner shadow glaze & golden stamens dot in one-by-one (1.75 -> 2.75s)
 *   5. Seamless crossfade into the full 3-plane living botanical sprite (2.4 -> 3.3s)
 *
 * Uses tiny pre-baked 3x HiDPI single-petal brushstroke sprites so even 25 blooms
 * painting simultaneously stay effortlessly locked at 60/120 FPS on mobile Safari.
 */

export interface PetalStrokePlan {
  angle: number;
  offsetX: number;
  offsetY: number;
  scaleX: number;
  scaleY: number;
  delay: number;
  inner: boolean;
}

export interface InkGuideArc {
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  len: number;
  delay: number;
}

export interface PainterStudy {
  outerStroke: HTMLCanvasElement;
  innerStroke: HTMLCanvasElement;
  strokeW: number;
  strokeH: number;
  petals: PetalStrokePlan[];
  guides: InkGuideArc[];
  stamenAngles: number[];
  baseRadius: number;
  radial: boolean;
  stamenColor: RGB;
  inkColor: RGB;
}

function bakeBrushPetal(
  length: number,
  width: number,
  color: RGB,
  tipColor: RGB,
  seed: string,
  dark: boolean,
  cup = 0.58,
  inkAlpha = 0.26,
): { canvas: HTMLCanvasElement; cssW: number; cssH: number } {
  const rng = createRng(seed);
  const dpr = 3;
  const cssW = Math.ceil(width * 1.45) + 8;
  const cssH = Math.ceil(length * 1.25) + 8;
  const canvas = document.createElement('canvas');
  canvas.width = cssW * dpr;
  canvas.height = cssH * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { canvas, cssW, cssH };

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(cssW * 0.5, cssH - 4);

  const wL = width * range(rng, 0.46, 0.56);
  const wR = width * range(rng, 0.46, 0.56);
  const tipY = -length;
  const notch = range(rng, 0.04, 0.12);

  const trace = (s = 1) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(
      -wL * s,
      -length * cup * s,
      -wL * 0.9 * s,
      tipY * 0.94 * s,
      -width * 0.16 * s,
      tipY * s,
    );
    ctx.quadraticCurveTo(0, tipY * (1 - notch) * s, width * 0.16 * s, tipY * s);
    ctx.bezierCurveTo(
      wR * 0.9 * s,
      tipY * 0.94 * s,
      wR * s,
      -length * cup * s,
      0,
      0,
    );
    ctx.closePath();
  };

  // Wet-edge outer bleed wash
  trace(1.06);
  ctx.fillStyle = rgba(lighten(color, 0.4), 0.22, dark);
  ctx.fill();

  // Main watercolor pigment gradient (richer near base, luminous near tip)
  trace(1.0);
  const grad = ctx.createLinearGradient(0, 0, 0, -length);
  grad.addColorStop(0, rgba(darken(color, 0.2), 0.84, dark));
  grad.addColorStop(0.55, rgba(color, 0.72, dark));
  grad.addColorStop(1, rgba(tipColor, 0.58, dark));
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle fine sepia outline & central vein
  if (inkAlpha > 0.04) {
    trace(1.0);
    ctx.strokeStyle = rgba(darken(color, 0.44), inkAlpha, dark);
    ctx.lineWidth = 0.75;
    ctx.stroke();

    ctx.strokeStyle = dark
      ? `rgba(218, 228, 244, ${inkAlpha * 0.45})`
      : `rgba(60, 48, 38, ${inkAlpha * 0.45})`;
    ctx.lineWidth = 0.45;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.quadraticCurveTo(range(rng, -2, 2), -length * 0.45, 0, -length * 0.78);
    ctx.stroke();
  }

  return { canvas, cssW, cssH };
}

export function createPainterStudy(
  species: FlowerSpecies,
  color: RGB,
  accent: RGB | undefined,
  seed: string,
  dark: boolean,
  baseRadius: number,
  radial: boolean,
): PainterStudy {
  const rng = createRng(`${seed}:study`);
  const isSpire = species === 'foxglove' || species === 'larkspur' || species === 'bluebell';
  const isSculptural = species === 'tulip' || species === 'iris';

  const pLen = isSpire
    ? baseRadius * 0.78
    : isSculptural
      ? baseRadius * 1.42
      : species === 'cosmos'
        ? baseRadius * 1.15
        : baseRadius * 1.1;
  const pWid = isSpire
    ? baseRadius * 0.58
    : species === 'cosmos'
      ? baseRadius * 0.48
      : species === 'tulip'
        ? baseRadius * 0.82
        : baseRadius * 0.86;

  const outerTip = accent ? mixRgb(lighten(color, 0.3), accent, 0.45) : lighten(color, 0.44);
  const outer = bakeBrushPetal(pLen, pWid, lighten(color, 0.14), outerTip, `${seed}-op`, dark, 0.6, 0.24);
  const inner = bakeBrushPetal(
    pLen * 0.74,
    pWid * 0.78,
    darken(color, 0.12),
    accent ?? lighten(color, 0.22),
    `${seed}-ip`,
    dark,
    0.66,
    0.22,
  );

  const petals: PetalStrokePlan[] = [];
  const guides: InkGuideArc[] = [];

  if (isSpire) {
    // Tall cottage spire: paint ascending bell-petals one by one from base upward!
    const count = 7;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const side = i % 2 === 0 ? -1 : 1;
      const y = -baseRadius * (0.28 + t * 2.35);
      const x = side * baseRadius * (0.34 - t * 0.14);
      petals.push({
        angle: side * (0.65 + range(rng, -0.18, 0.18)) + (species === 'bluebell' ? side * 0.65 : 0),
        offsetX: x,
        offsetY: y,
        scaleX: 0.92 - t * 0.25,
        scaleY: 0.92 - t * 0.25,
        delay: 0.5 + i * 0.14,
        inner: i % 3 === 0,
      });
    }
    guides.push({
      x0: 0,
      y0: 4,
      cx: range(rng, -8, 8),
      cy: -baseRadius * 1.4,
      x1: range(rng, -6, 6),
      y1: -baseRadius * 2.9,
      len: baseRadius * 3.1,
      delay: 0.15,
    });
  } else if (isSculptural) {
    // Tulip / Iris: paint back sepals first, then sculptural upright petals one by one!
    const angles =
      species === 'iris'
        ? [-0.62, 0.62, -0.24, 0.24, 0, -0.95, 0.95]
        : [-0.36, 0.36, -0.15, 0.15, 0];
    angles.forEach((a, i) => {
      petals.push({
        angle: a + range(rng, -0.05, 0.05),
        offsetX: Math.sin(a) * baseRadius * 0.1,
        offsetY: 0,
        scaleX: i >= angles.length - 2 && species === 'iris' ? 0.84 : 0.98,
        scaleY: i === angles.length - 1 ? 1.04 : 0.92,
        delay: 0.5 + i * 0.16,
        inner: i >= Math.floor(angles.length / 2),
      });
      guides.push({
        x0: 0,
        y0: 0,
        cx: Math.sin(a) * pLen * 0.5,
        cy: -Math.cos(a) * pLen * 0.55,
        x1: Math.sin(a) * pLen * 0.92,
        y1: -Math.cos(a) * pLen * 0.92,
        len: pLen,
        delay: 0.16 + i * 0.08,
      });
    });
  } else {
    // Radial blooms (peony, poppy, anemone, cosmos, forget-me-not): paint petals around the clock!
    const outerCount =
      species === 'peony' || species === 'rose'
        ? 7
        : species === 'cosmos'
          ? 8
          : species === 'poppy'
            ? 5
            : 6;
    const innerCount = species === 'peony' || species === 'rose' ? 5 : species === 'anemone' ? 4 : 3;
    const startA = range(rng, 0, Math.PI * 2);

    for (let i = 0; i < outerCount; i++) {
      const a = startA + (i / outerCount) * Math.PI * 2 + range(rng, -0.14, 0.14);
      petals.push({
        angle: a,
        offsetX: 0,
        offsetY: 0,
        scaleX: range(rng, 0.92, 1.08),
        scaleY: range(rng, 0.92, 1.08),
        delay: 0.48 + i * 0.13,
        inner: false,
      });
      if (i % 2 === 0 || outerCount <= 6) {
        const gx = Math.sin(a) * pLen * 0.92;
        const gy = -Math.cos(a) * pLen * 0.92;
        guides.push({
          x0: 0,
          y0: 0,
          cx: gx * 0.5 + range(rng, -5, 5),
          cy: gy * 0.5 + range(rng, -5, 5),
          x1: gx,
          y1: gy,
          len: pLen * 0.95,
          delay: 0.15 + i * 0.07,
        });
      }
    }

    for (let i = 0; i < innerCount; i++) {
      const a = startA + 0.35 + (i / innerCount) * Math.PI * 2 + range(rng, -0.16, 0.16);
      petals.push({
        angle: a,
        offsetX: 0,
        offsetY: 0,
        scaleX: range(rng, 0.85, 1.04),
        scaleY: range(rng, 0.85, 1.04),
        delay: 1.38 + i * 0.14,
        inner: true,
      });
    }
  }

  const stamenAngles: number[] = [];
  for (let i = 0; i < 7; i++) {
    stamenAngles.push((i / 7) * Math.PI * 2 + range(rng, -0.2, 0.2));
  }

  return {
    outerStroke: outer.canvas,
    innerStroke: inner.canvas,
    strokeW: outer.cssW,
    strokeH: outer.cssH,
    petals,
    guides,
    stamenAngles,
    baseRadius,
    radial,
    stamenColor: { r: 244, g: 192, b: 56 },
    inkColor: dark ? { r: 218, g: 228, b: 244 } : { r: 66, g: 52, b: 42 },
  };
}

/**
 * Draws either the live 5-stage painted-from-scratch sequence (`age < 3.3s`)
 * or hands off seamlessly to the pre-baked 3-plane living sprite (`age >= 3.3s`).
 */
export function drawPaintedFlower(
  ctx: CanvasRenderingContext2D,
  study: PainterStudy,
  finalSprite: FlowerSprite,
  bleedSprite: HTMLCanvasElement,
  x: number,
  y: number,
  scale: number,
  rotation: number,
  age: number,
  fadeAlpha: number,
  planeAlpha: number,
  dark: boolean,
  still: boolean,
): void {
  if (still || age >= 3.35) {
    stampBloomingFlower(ctx, finalSprite, x, y, scale, rotation, 1, fadeAlpha * planeAlpha);
    return;
  }

  if (age <= 0.01 || fadeAlpha <= 0.01) return;

  // Stage 1: Wet-on-wet watercolor bleed soaking into the cold-press cotton paper (0 -> 2.1s)
  if (age < 2.2) {
    const washP = Math.min(1, age / 1.25);
    const washEase = 1 - Math.pow(1 - washP, 3);
    const washFade = age < 0.95 ? Math.min(1, age / 0.32) : Math.max(0, 1 - (age - 0.95) / 1.25);
    const bleedSz = study.baseRadius * 3.1 * scale * (0.24 + 0.86 * washEase);
    const by = study.radial ? y : y - study.baseRadius * 0.9 * scale;
    ctx.save();
    ctx.globalAlpha = washFade * 0.66 * planeAlpha * fadeAlpha;
    ctx.drawImage(bleedSprite, x - bleedSz * 0.5, by - bleedSz * 0.5, bleedSz, bleedSz);
    ctx.restore();
  }

  // Smooth crossfade from progressive brushstrokes into full 3-plane finished sprite (2.35 -> 3.35s)
  const handoff = Math.max(0, Math.min(1, (age - 2.25) / 1.05));
  const handoffEase = handoff * handoff * (3 - 2 * handoff);
  const paintLayerAlpha = (1 - handoffEase) * fadeAlpha * planeAlpha;

  if (paintLayerAlpha > 0.01) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);

    // Stage 2: Fine sepia quill-ink botanical guidelines literally sketching stroke-by-stroke!
    const inkFade = age < 1.55 ? 1 : Math.max(0, 1 - (age - 1.55) / 1.2);
    if (inkFade > 0.02 && finalSprite.plane !== 'far') {
      ctx.save();
      ctx.strokeStyle = rgba(study.inkColor, (dark ? 0.36 : 0.34) * inkFade * paintLayerAlpha, dark);
      ctx.lineWidth = 0.8;
      ctx.lineCap = 'round';
      for (const g of study.guides) {
        const gp = Math.max(0, Math.min(1, (age - g.delay) / 0.55));
        if (gp <= 0.01) continue;
        const gEase = 1 - Math.pow(1 - gp, 2);
        const drawLen = g.len * gEase;
        ctx.setLineDash([drawLen, g.len + 12]);
        ctx.beginPath();
        ctx.moveTo(g.x0, g.y0);
        ctx.quadraticCurveTo(g.cx, g.cy, g.x1, g.y1);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Stage 3: Individual petals painting onto the paper ONE BY ONE from base to tip!
    for (const p of study.petals) {
      const pp = Math.max(0, Math.min(1, (age - p.delay) / 0.52));
      if (pp <= 0.01) continue;
      // Brushstroke lengthens smoothly from the base outward (like pulling a wet sable brush!)
      const easeLen = 1 - Math.pow(1 - pp, 3);
      const easeWid = 0.42 + 0.58 * Math.min(1, pp * 1.45);
      const sprite = p.inner ? study.innerStroke : study.outerStroke;
      const w = sprite.width / 3;
      const h = sprite.height / 3;

      ctx.save();
      ctx.globalAlpha = Math.min(1, pp * 1.8) * paintLayerAlpha * (p.inner ? 0.92 : 0.86);
      ctx.translate(p.offsetX, p.offsetY);
      ctx.rotate(p.angle);
      ctx.scale(p.scaleX * easeWid, p.scaleY * easeLen);
      ctx.drawImage(sprite, -w * 0.5, -h + 4, w, h);
      ctx.restore();
    }

    // Stage 4: Golden stamen dots touched in one by one at the heart of the bloom!
    if (study.radial && age > 1.75) {
      ctx.fillStyle = rgba(study.stamenColor, 0.9 * paintLayerAlpha, dark);
      for (let i = 0; i < study.stamenAngles.length; i++) {
        const sp = Math.max(0, Math.min(1, (age - (1.75 + i * 0.07)) / 0.28));
        if (sp <= 0.01) continue;
        const a = study.stamenAngles[i];
        const dist = study.baseRadius * 0.24 * sp;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, 1.7 * sp, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // Stage 5: Crossfade in the rich full 3-plane botanical sprite seamlessly!
  if (handoffEase > 0.01) {
    stampBloomingFlower(
      ctx,
      finalSprite,
      x,
      y,
      scale,
      rotation,
      0.86 + 0.14 * handoffEase,
      handoffEase * fadeAlpha * planeAlpha,
    );
  }
}
