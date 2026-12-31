import type { FlowerSpecies, LeafShape, RGB } from '../types';
import { createRng, range } from '../noise';
import { darken, GARDEN_GREENS, lighten, mixRgb, PIGMENTS, rgba } from '../palette';

/**
 * Renaissance Botanical × Studio Ghibli Watercolor Flower Library.
 *
 * Features 9 genuinely distinct silhouettes (`peony`, `tulip`, `iris`, `bluebell`,
 * `poppy`, `forgetmenot`, `anemone`, `foxglove`, `larkspur` + `wisteria`),
 * 3 botanical leaf shapes (`rose`, `lance`, `fern`), and 3x HiDPI pre-baked
 * butterfly & pollen sprites so rich gardens animate butter-smooth at 60/120 FPS.
 */

const GOLD: RGB = { r: 244, g: 188, b: 44 };
const WARM_CREAM: RGB = { r: 255, g: 247, b: 226 };
const MIDNIGHT: RGB = { r: 34, g: 32, b: 56 };
let depthInkScale = 1;
const SEPIA_INK = (dark: boolean, alpha: number) =>
  dark ? `rgba(218, 228, 244, ${alpha * depthInkScale})` : `rgba(54, 42, 34, ${alpha * depthInkScale})`;

function paintWatercolorPetal(
  ctx: CanvasRenderingContext2D,
  length: number,
  width: number,
  baseColor: RGB,
  rng: () => number,
  dark: boolean,
  opts: {
    cup?: number;
    notch?: number;
    inkAlpha?: number;
    opacity?: number;
    tipColor?: RGB;
    veins?: boolean;
  } = {},
): void {
  const cup = opts.cup ?? 0.56;
  const notch = opts.notch ?? range(rng, 0.04, 0.14);
  const inkAlpha = (opts.inkAlpha ?? 0.32) * depthInkScale;
  const opacity = opts.opacity ?? 0.9;
  const tipCol = opts.tipColor ?? lighten(baseColor, 0.36);

  const wL = width * range(rng, 0.48, 0.58);
  const wR = width * range(rng, 0.48, 0.58);
  const tipL = -length * range(rng, 0.94, 1.04);
  const tipR = -length * range(rng, 0.94, 1.04);
  const midDip = -length * (1 - notch);

  const tracePetal = (scale = 1, jitter = 0) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(
      -wL * scale + range(rng, -jitter, jitter),
      -length * cup * scale,
      -wL * 0.92 * scale,
      tipL * 0.94 * scale,
      -width * 0.16 * scale,
      tipL * scale,
    );
    ctx.quadraticCurveTo(
      range(rng, -width * 0.05, width * 0.05),
      midDip * scale,
      width * 0.16 * scale,
      tipR * scale,
    );
    ctx.bezierCurveTo(
      wR * 0.92 * scale,
      tipR * 0.94 * scale,
      wR * scale + range(rng, -jitter, jitter),
      -length * cup * scale,
      0,
      0,
    );
    ctx.closePath();
  };

  ctx.save();

  tracePetal(1.06, 0.8);
  ctx.fillStyle = rgba(lighten(baseColor, 0.42), 0.22 * opacity, dark);
  ctx.fill();

  tracePetal(1.0, 0.35);
  const grad = ctx.createLinearGradient(0, 0, 0, -length);
  grad.addColorStop(0, rgba(darken(baseColor, 0.22), 0.82 * opacity, dark));
  grad.addColorStop(0.55, rgba(baseColor, 0.68 * opacity, dark));
  grad.addColorStop(1, rgba(tipCol, 0.56 * opacity, dark));
  ctx.fillStyle = grad;
  ctx.fill();

  tracePetal(0.84, 0.9);
  ctx.fillStyle = rgba(baseColor, 0.2 * opacity, dark);
  ctx.fill();

  if (inkAlpha > 0.04) {
    tracePetal(1.0, 0.2);
    ctx.strokeStyle = rgba(darken(baseColor, 0.44), inkAlpha * 0.82, dark);
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  if ((opts.veins ?? true) && inkAlpha > 0.14) {
    ctx.strokeStyle = SEPIA_INK(dark, inkAlpha * 0.48);
    ctx.lineWidth = 0.5;
    for (let v = -1; v <= 1; v++) {
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.quadraticCurveTo(
        v * width * 0.14,
        -length * 0.44,
        v * width * 0.22,
        -length * range(rng, 0.66, 0.82),
      );
      ctx.stroke();
    }
  }

  ctx.restore();
}

function paintStamenCenter(
  ctx: CanvasRenderingContext2D,
  radius: number,
  rng: () => number,
  dark: boolean,
  style: 'gold' | 'poppy' | 'indigo' = 'gold',
): void {
  ctx.save();
  const centerColor =
    style === 'indigo' ? MIDNIGHT : style === 'poppy' ? { r: 62, g: 34, b: 44 } : GOLD;
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.45);
  grad.addColorStop(0, rgba(centerColor, 0.92, dark));
  grad.addColorStop(
    0.65,
    rgba(style === 'gold' ? { r: 226, g: 144, b: 36 } : centerColor, 0.52, dark),
  );
  grad.addColorStop(1, rgba(centerColor, 0, dark));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
  ctx.fill();

  const count = Math.max(10, Math.round(radius * 1.8));
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + range(rng, -0.18, 0.18);
    const len = radius * range(rng, 0.72, 1.42);
    const ex = Math.cos(a) * len;
    const ey = Math.sin(a) * len;

    ctx.strokeStyle = SEPIA_INK(dark, style === 'gold' ? 0.36 : 0.6);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.fillStyle = rgba(style === 'gold' ? GOLD : WARM_CREAM, 0.92, dark);
    ctx.beginPath();
    ctx.arc(ex, ey, range(rng, 1.0, 1.75), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export type OpticalPlane = 'far' | 'mid' | 'near';

export interface FlowerSprite {
  canvas: HTMLCanvasElement;
  innerCanvas?: HTMLCanvasElement;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
  species: FlowerSpecies;
  color: RGB;
  /** Whether the flower naturally blooms symmetrically (rotates open) or grows upright (unfurls). */
  radial: boolean;
  /** Optical depth plane: misty inkless far, luminous mid, or crisp inked + gouache-lit near. */
  plane?: OpticalPlane;
}

export function createFlowerSprite(
  species: FlowerSpecies,
  color: RGB,
  seed: string | number,
  dark: boolean,
  baseRadius = 28,
  accentColor?: RGB,
  plane: OpticalPlane = 'mid',
): FlowerSprite {
  const rng = createRng(seed);
  const dpr = 3;

  // 3-Plane Atmospheric Perspective:
  //  - 'far':  soft, misty wet-in-wet blooms with virtually no ink outlines
  //  - 'mid':  luminous layered watercolor petals
  //  - 'near': crisp Renaissance sepia quill ink + warm cream gouache light glints
  const paintColor =
    plane === 'far'
      ? mixRgb(color, dark ? { r: 62, g: 84, b: 122 } : { r: 245, g: 240, b: 232 }, 0.3)
      : color;
  const paintAccent =
    accentColor && plane === 'far'
      ? mixRgb(accentColor, dark ? { r: 62, g: 84, b: 122 } : { r: 245, g: 240, b: 232 }, 0.3)
      : accentColor;
  color = paintColor;
  accentColor = paintAccent;

  const prevInkScale = depthInkScale;
  depthInkScale = plane === 'far' ? 0.04 : plane === 'near' ? 1.25 : 0.84;

  try {

  const isTall =
    species === 'foxglove' ||
    species === 'larkspur' ||
    species === 'wisteria' ||
    species === 'bluebell';
  const isSculptural = species === 'tulip' || species === 'iris';

  const cssW = Math.round(
    isTall
      ? baseRadius * 3.4
      : isSculptural
        ? baseRadius * 3.0
        : species === 'forgetmenot'
          ? baseRadius * 3.6
          : baseRadius * 3.4,
  );
  const cssH = Math.round(
    isTall
      ? baseRadius * 5.2
      : isSculptural
        ? baseRadius * 3.8
        : species === 'forgetmenot'
          ? baseRadius * 3.2
          : baseRadius * 3.4,
  );

  const makeLayer = () => {
    const c = document.createElement('canvas');
    c.width = cssW * dpr;
    c.height = cssH * dpr;
    const g = c.getContext('2d');
    if (g) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
    }
    return { c, g };
  };

  const outer = makeLayer();
  let innerCanvas: HTMLCanvasElement | undefined;
  let anchorX = 0.5;
  let anchorY = 0.5;
  let radial = true;

  const ctx = outer.g;
  if (!ctx) {
    return { canvas: outer.c, width: cssW, height: cssH, anchorX, anchorY, species, color, radial };
  }

  // 1. GRAND ENGLISH PEONY / CABBAGE ROSE — Lush 3-whorl ruffled rosette
  if (species === 'peony' || species === 'rose') {
    const cx = cssW * 0.5;
    const cy = cssH * 0.5;
    ctx.translate(cx, cy);

    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, baseRadius * 1.5);
    halo.addColorStop(0, rgba(lighten(color, 0.36), dark ? 0.32 : 0.25, dark));
    halo.addColorStop(1, rgba(color, 0, dark));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius * 1.5, 0, Math.PI * 2);
    ctx.fill();

    const offset0 = range(rng, 0, Math.PI * 2);
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate(offset0 + (i / 8) * Math.PI * 2 + range(rng, -0.18, 0.18));
      ctx.translate(0, -baseRadius * 0.12);
      paintWatercolorPetal(ctx, baseRadius * 1.22, baseRadius * 1.0, lighten(color, 0.3), rng, dark, {
        cup: 0.68,
        notch: 0.09,
        inkAlpha: 0.26,
        opacity: 0.8,
        tipColor: lighten(color, 0.52),
      });
      ctx.restore();
    }

    const inner = makeLayer();
    if (inner.g) {
      inner.g.translate(cx, cy);
      const innerRings = [
        { count: 6, len: baseRadius * 0.88, w: baseRadius * 0.82, col: color, op: 0.88 },
        { count: 5, len: baseRadius * 0.55, w: baseRadius * 0.58, col: darken(color, 0.2), op: 0.94 },
      ];
      for (const ring of innerRings) {
        const off = range(rng, 0, Math.PI * 2);
        for (let i = 0; i < ring.count; i++) {
          inner.g.save();
          inner.g.rotate(off + (i / ring.count) * Math.PI * 2 + range(rng, -0.2, 0.2));
          inner.g.translate(0, -ring.len * 0.08);
          paintWatercolorPetal(inner.g, ring.len, ring.w, ring.col, rng, dark, {
            cup: 0.7,
            notch: 0.08,
            inkAlpha: 0.28,
            opacity: ring.op,
          });
          inner.g.restore();
        }
      }
      paintStamenCenter(inner.g, baseRadius * 0.22, rng, dark, 'gold');
      innerCanvas = inner.c;
    }
  }

  // 2. RENAISSANCE TULIP — Sculpted side-view watercolor goblet with feathered flame stripes!
  else if (species === 'tulip') {
    radial = false;
    anchorX = 0.5;
    anchorY = 0.84;
    const cx = cssW * 0.5;
    const baseY = cssH * 0.84;
    const h = baseRadius * 2.15;
    const w = baseRadius * 1.38;
    const flame = accentColor ?? lighten(PIGMENTS.ochre, 0.15);

    // Outer back cupped petals
    ctx.save();
    ctx.translate(cx, baseY);
    for (const side of [-1, 1] as const) {
      ctx.save();
      ctx.rotate(side * 0.28);
      paintWatercolorPetal(ctx, h * 0.95, w * 0.72, darken(color, 0.12), rng, dark, {
        cup: 0.42,
        notch: -0.08, // pointed Renaissance tulip tip!
        inkAlpha: 0.34,
        opacity: 0.84,
        tipColor: mixRgb(color, flame, 0.45),
      });
      ctx.restore();
    }
    ctx.restore();

    // Inner front sculpted goblet petals + feathered bicolor flame streaks
    const inner = makeLayer();
    if (inner.g) {
      const g = inner.g;
      g.translate(cx, baseY);

      // Center teardrop petal
      paintWatercolorPetal(g, h * 1.04, w * 0.82, color, rng, dark, {
        cup: 0.38,
        notch: -0.1,
        inkAlpha: 0.36,
        opacity: 0.9,
        tipColor: mixRgb(color, flame, 0.55),
      });

      // Left & right embracing cup petals
      for (const side of [-1, 1] as const) {
        g.save();
        g.rotate(side * 0.17);
        g.translate(side * w * 0.08, -2);
        paintWatercolorPetal(g, h * 0.92, w * 0.64, lighten(color, 0.12), rng, dark, {
          cup: 0.44,
          notch: -0.06,
          inkAlpha: 0.32,
          opacity: 0.82,
          tipColor: flame,
        });
        g.restore();
      }

      // Delicate Renaissance striped flame veins on the tulip cup
      g.strokeStyle = rgba(flame, 0.55, dark);
      g.lineWidth = 1.25;
      for (let s = -1; s <= 1; s++) {
        g.beginPath();
        g.moveTo(s * 3, -h * 0.14);
        g.quadraticCurveTo(s * w * 0.16, -h * 0.52, s * w * 0.12, -h * 0.84);
        g.stroke();
      }

      // Crisp green calyx cup at base
      g.fillStyle = rgba(GARDEN_GREENS[0], 0.78, dark);
      g.beginPath();
      g.ellipse(0, 1, w * 0.16, 4.5, 0, 0, Math.PI * 2);
      g.fill();

      innerCanvas = inner.c;
    }
  }

  // 3. BEARDED ENGLISH IRIS — Unmistakable Renaissance fleur-de-lis silhouette!
  else if (species === 'iris') {
    radial = false;
    anchorX = 0.5;
    anchorY = 0.72;
    const cx = cssW * 0.5;
    const cy = cssH * 0.58;
    const h = baseRadius * 1.48;
    const beard = accentColor ?? GOLD;

    // 3 tall upright domed "standards" on `outer`
    ctx.save();
    ctx.translate(cx, cy);
    for (const tilt of [-0.36, 0, 0.36]) {
      ctx.save();
      ctx.rotate(tilt);
      paintWatercolorPetal(
        ctx,
        h * (tilt === 0 ? 1.12 : 0.98),
        baseRadius * 0.86,
        lighten(color, tilt === 0 ? 0.22 : 0.1),
        rng,
        dark,
        {
          cup: 0.52,
          notch: 0.04,
          inkAlpha: 0.34,
          opacity: 0.86,
        },
      );
      ctx.restore();
    }
    ctx.restore();

    // 3 dramatic sweeping downward "falls" with glowing golden beards on `inner`
    const inner = makeLayer();
    if (inner.g) {
      const g = inner.g;
      g.translate(cx, cy + 2);
      const falls = [
        { rot: Math.PI - 0.62, len: h * 0.92, w: baseRadius * 0.76 },
        { rot: Math.PI + 0.62, len: h * 0.92, w: baseRadius * 0.76 },
        { rot: Math.PI, len: h * 1.05, w: baseRadius * 0.88 },
      ];
      for (const f of falls) {
        g.save();
        g.rotate(f.rot);
        paintWatercolorPetal(g, f.len, f.w, darken(color, 0.14), rng, dark, {
          cup: 0.64,
          notch: 0.09,
          inkAlpha: 0.36,
          opacity: 0.92,
          tipColor: lighten(color, 0.18),
        });
        // Luminous golden iris beard ridge along the throat of each fall
        const bg = g.createLinearGradient(0, -2, 0, -f.len * 0.55);
        bg.addColorStop(0, rgba(WARM_CREAM, 0.9, dark));
        bg.addColorStop(0.5, rgba(beard, 0.85, dark));
        bg.addColorStop(1, rgba(beard, 0, dark));
        g.fillStyle = bg;
        g.beginPath();
        g.ellipse(0, -f.len * 0.24, f.w * 0.16, f.len * 0.26, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      innerCanvas = inner.c;
    }
  }

  // 4. ENGLISH WOODLAND BLUEBELL / CAMPANULA — Graceful arching spray of hanging bells!
  else if (species === 'bluebell') {
    radial = false;
    anchorX = 0.3;
    anchorY = 0.92;
    const sx = cssW * 0.3;
    const sy = cssH * 0.92;
    const ex = cssW * 0.84;
    const ey = cssH * 0.36;
    const ctrlX = cssW * 0.32;
    const ctrlY = cssH * 0.12;

    // Arching slender botanical stem
    ctx.strokeStyle = rgba(GARDEN_GREENS[0], 0.7, dark);
    ctx.lineWidth = 1.45;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(ctrlX, ctrlY, ex, ey);
    ctx.stroke();

    // 5 dainty flared pendant bells dangling gracefully beneath the arch
    const bells = 5;
    for (let i = 0; i < bells; i++) {
      const t = 0.3 + (i / (bells - 1)) * 0.66;
      const u = 1 - t;
      const bx = u * u * sx + 2 * u * t * ctrlX + t * t * ex;
      const by = u * u * sy + 2 * u * t * ctrlY + t * t * ey;
      const bSize = baseRadius * (0.68 - i * 0.06);
      const bellCol = mixRgb(color, lighten(color, 0.32), i * 0.12);

      // Tiny pedicel hook
      ctx.strokeStyle = rgba(GARDEN_GREENS[0], 0.62, dark);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + 3, by + 4, bx + 2, by + 9);
      ctx.stroke();

      ctx.save();
      ctx.translate(bx + 2, by + 9);
      ctx.rotate(0.18 + i * 0.05);

      // Flared scalloped bell lantern
      const grad = ctx.createLinearGradient(0, 0, 0, bSize);
      grad.addColorStop(0, rgba(darken(bellCol, 0.2), 0.88, dark));
      grad.addColorStop(0.55, rgba(bellCol, 0.76, dark));
      grad.addColorStop(1, rgba(lighten(bellCol, 0.42), 0.8, dark));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-bSize * 0.18, 0);
      ctx.bezierCurveTo(-bSize * 0.42, bSize * 0.45, -bSize * 0.68, bSize * 0.82, -bSize * 0.62, bSize);
      ctx.quadraticCurveTo(-bSize * 0.28, bSize * 0.82, 0, bSize * 1.06);
      ctx.quadraticCurveTo(bSize * 0.28, bSize * 0.82, bSize * 0.62, bSize);
      ctx.bezierCurveTo(bSize * 0.68, bSize * 0.82, bSize * 0.42, bSize * 0.45, bSize * 0.18, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = SEPIA_INK(dark, 0.34);
      ctx.lineWidth = 0.7;
      ctx.stroke();

      // Tiny pale stamen peeking from the bell mouth
      ctx.fillStyle = rgba(WARM_CREAM, 0.9, dark);
      ctx.beginPath();
      ctx.arc(0, bSize * 0.92, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 5. WILD SILK FIELD POPPY — Broad crinkled 4-petal translucent bowl + velvet crown
  else if (species === 'poppy') {
    const cx = cssW * 0.5;
    const cy = cssH * 0.5;
    ctx.translate(cx, cy);
    const petalCount = rng() > 0.35 ? 4 : 5;
    const offset = range(rng, 0, Math.PI * 2);
    for (let i = 0; i < petalCount; i++) {
      ctx.save();
      ctx.rotate(offset + (i / petalCount) * Math.PI * 2 + range(rng, -0.14, 0.14));
      paintWatercolorPetal(ctx, baseRadius * 1.32, baseRadius * 1.36, color, rng, dark, {
        cup: 0.74,
        notch: 0.12,
        inkAlpha: 0.34,
        opacity: 0.82,
      });
      // Signature dark ruby-black basal blotch near the poppy throat
      ctx.fillStyle = rgba(MIDNIGHT, 0.34, dark);
      ctx.beginPath();
      ctx.ellipse(0, -baseRadius * 0.24, baseRadius * 0.22, baseRadius * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const inner = makeLayer();
    if (inner.g) {
      inner.g.translate(cx, cy);
      paintStamenCenter(inner.g, baseRadius * 0.34, rng, dark, 'poppy');
      innerCanvas = inner.c;
    }
  }

  // 6. FORGET-ME-NOT SPRAY — Delicate cluster of 6 tiny starry blossoms + sunlit yellow eyes!
  else if (species === 'forgetmenot') {
    const cx = cssW * 0.5;
    const cy = cssH * 0.5;

    const florets = [
      { ox: 0, oy: 0, r: baseRadius * 0.44 },
      { ox: -baseRadius * 0.72, oy: -baseRadius * 0.24, r: baseRadius * 0.38 },
      { ox: baseRadius * 0.7, oy: -baseRadius * 0.32, r: baseRadius * 0.36 },
      { ox: -baseRadius * 0.36, oy: baseRadius * 0.62, r: baseRadius * 0.35 },
      { ox: baseRadius * 0.54, oy: baseRadius * 0.48, r: baseRadius * 0.34 },
      { ox: 0.08 * baseRadius, oy: -baseRadius * 0.74, r: baseRadius * 0.3 },
    ];

    // Fine connecting capillary stems behind the mini spray
    ctx.strokeStyle = rgba(GARDEN_GREENS[0], 0.5, dark);
    ctx.lineWidth = 0.85;
    for (const f of florets) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + baseRadius * 0.3);
      ctx.quadraticCurveTo(cx + f.ox * 0.4, cy + f.oy * 0.5, cx + f.ox, cy + f.oy);
      ctx.stroke();
    }

    const paintFloret = (target: CanvasRenderingContext2D, fx: number, fy: number, r: number, col: RGB) => {
      target.save();
      target.translate(fx, fy);
      const off = range(rng, 0, Math.PI * 2);
      for (let p = 0; p < 5; p++) {
        target.save();
        target.rotate(off + (p / 5) * Math.PI * 2);
        paintWatercolorPetal(target, r * 1.15, r * 0.88, col, rng, dark, {
          cup: 0.62,
          notch: 0.06,
          inkAlpha: 0.24,
          opacity: 0.9,
          veins: false,
        });
        target.restore();
      }
      // Crisp white ring + sunny yellow pinpoint eye (signature forget-me-not!)
      target.fillStyle = rgba(WARM_CREAM, 0.95, dark);
      target.beginPath();
      target.arc(0, 0, Math.max(2.1, r * 0.32), 0, Math.PI * 2);
      target.fill();
      target.fillStyle = rgba(GOLD, 0.98, dark);
      target.beginPath();
      target.arc(0, 0, Math.max(1.3, r * 0.18), 0, Math.PI * 2);
      target.fill();
      target.restore();
    };

    // Put outer 4 florets on `outer`, inner 2 + buds on `innerCanvas` so the cluster blooms organically!
    for (let i = 1; i < florets.length; i++) {
      const f = florets[i];
      const col = i === 5 && accentColor ? accentColor : mixRgb(color, lighten(color, 0.25), (i % 3) * 0.25);
      paintFloret(ctx, cx + f.ox, cy + f.oy, f.r, col);
    }

    const inner = makeLayer();
    if (inner.g) {
      paintFloret(inner.g, cx, cy, florets[0].r, color);
      // 2 tiny pink/blue unopened buds
      const budCol = accentColor ?? PIGMENTS.rose;
      for (const [bx, by] of [
        [-baseRadius * 0.78, baseRadius * 0.38],
        [baseRadius * 0.84, -baseRadius * 0.02],
      ]) {
        inner.g.fillStyle = rgba(budCol, 0.82, dark);
        inner.g.beginPath();
        inner.g.arc(cx + bx, cy + by, 3.2, 0, Math.PI * 2);
        inner.g.fill();
      }
      innerCanvas = inner.c;
    }
  }

  // 7. RENAISSANCE ANEMONE / COSMOS — Crisp scalloped radial star with dramatic indigo heart!
  else if (species === 'anemone' || species === 'cosmos') {
    const cx = cssW * 0.5;
    const cy = cssH * 0.5;
    ctx.translate(cx, cy);
    const isAnemone = species === 'anemone';
    const half = isAnemone ? 4 : 4;
    const offset = range(rng, 0, Math.PI * 2);

    for (let i = 0; i < half; i++) {
      ctx.save();
      ctx.rotate(offset + (i / half) * Math.PI * 2 + range(rng, -0.07, 0.07));
      paintWatercolorPetal(
        ctx,
        baseRadius * (isAnemone ? 1.2 : 1.32),
        baseRadius * (isAnemone ? 0.86 : 0.56),
        color,
        rng,
        dark,
        {
          cup: isAnemone ? 0.62 : 0.48,
          notch: isAnemone ? 0.04 : 0.16,
          inkAlpha: 0.32,
          opacity: 0.9,
        },
      );
      ctx.restore();
    }

    const inner = makeLayer();
    if (inner.g) {
      inner.g.translate(cx, cy);
      for (let i = 0; i < half; i++) {
        inner.g.save();
        inner.g.rotate(offset + ((i + 0.5) / half) * Math.PI * 2 + range(rng, -0.07, 0.07));
        paintWatercolorPetal(
          inner.g,
          baseRadius * (isAnemone ? 1.08 : 1.2),
          baseRadius * (isAnemone ? 0.78 : 0.52),
          lighten(color, 0.18),
          rng,
          dark,
          {
            cup: isAnemone ? 0.6 : 0.48,
            notch: isAnemone ? 0.04 : 0.16,
            inkAlpha: 0.3,
            opacity: 0.88,
          },
        );
        inner.g.restore();
      }
      paintStamenCenter(
        inner.g,
        baseRadius * (isAnemone ? 0.34 : 0.27),
        rng,
        dark,
        isAnemone ? 'indigo' : 'gold',
      );
      innerCanvas = inner.c;
    }
  }

  // 8. LARKSPUR / DELPHINIUM SPIRE — Feathery tall tower of starry blue/violet florets
  else if (species === 'larkspur') {
    radial = false;
    anchorX = 0.5;
    anchorY = 0.94;
    const cx = cssW * 0.5;
    const bottomY = cssH * 0.94;
    const topY = cssH * 0.1;
    const florets = 8;

    ctx.strokeStyle = rgba(GARDEN_GREENS[0], 0.62, dark);
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(cx, bottomY);
    ctx.quadraticCurveTo(cx + range(rng, -4, 4), cssH * 0.52, cx, topY);
    ctx.stroke();

    for (let i = 0; i < florets; i++) {
      const t = i / (florets - 1);
      const fy = bottomY - (bottomY - topY) * (0.1 + t * 0.86);
      const side = i % 2 === 0 ? -1 : 1;
      const fx = cx + side * (1 - t * 0.58) * baseRadius * 0.46 + range(rng, -3, 3);
      const fSize = baseRadius * (0.48 - t * 0.23);

      ctx.save();
      ctx.translate(fx, fy);
      const floretColor = mixRgb(color, lighten(color, 0.28), t * 0.5);
      for (let p = 0; p < 5; p++) {
        ctx.save();
        ctx.rotate((p / 5) * Math.PI * 2 + range(rng, -0.15, 0.15));
        paintWatercolorPetal(ctx, fSize * 1.25, fSize * 0.72, floretColor, rng, dark, {
          cup: 0.45,
          notch: 0.05,
          inkAlpha: 0.26,
          opacity: 0.9,
          veins: false,
        });
        ctx.restore();
      }
      ctx.fillStyle = rgba(WARM_CREAM, 0.94, dark);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1.8, fSize * 0.24), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 9. ENGLISH COTTAGE FOXGLOVE — Tall tapering spire of speckled nodding bells
  else if (species === 'foxglove') {
    radial = false;
    anchorX = 0.5;
    anchorY = 0.95;
    const cx = cssW * 0.48;
    const bottomY = cssH * 0.95;
    const topY = cssH * 0.1;

    ctx.strokeStyle = rgba(GARDEN_GREENS[0], 0.65, dark);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, bottomY);
    ctx.quadraticCurveTo(cx - 7, cssH * 0.5, cx + 5, topY);
    ctx.stroke();

    const bells = 6;
    for (let i = 0; i < bells; i++) {
      const t = i / (bells - 1);
      const by = bottomY - (bottomY - topY) * (0.14 + t * 0.78);
      const bx = cx - 4 + t * 8 + (i % 2 === 0 ? 7 : -6);
      const bLen = baseRadius * (0.74 - t * 0.28);
      const bW = bLen * 0.72;
      const tilt = i % 2 === 0 ? 0.55 : -0.45;

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(tilt);

      const grad = ctx.createLinearGradient(0, 0, 0, bLen);
      grad.addColorStop(0, rgba(darken(color, 0.2), 0.85, dark));
      grad.addColorStop(0.6, rgba(color, 0.74, dark));
      grad.addColorStop(1, rgba(lighten(color, 0.44), 0.8, dark));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-bW * 0.25, 0);
      ctx.bezierCurveTo(-bW * 0.6, bLen * 0.45, -bW * 0.62, bLen * 0.9, -bW * 0.42, bLen);
      ctx.quadraticCurveTo(0, bLen * 1.15, bW * 0.42, bLen);
      ctx.bezierCurveTo(bW * 0.62, bLen * 0.9, bW * 0.6, bLen * 0.45, bW * 0.25, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = SEPIA_INK(dark, 0.34);
      ctx.lineWidth = 0.75;
      ctx.stroke();

      ctx.fillStyle = rgba(WARM_CREAM, 0.86, dark);
      for (let d = 0; d < 3; d++) {
        ctx.beginPath();
        ctx.arc(range(rng, -bW * 0.22, bW * 0.22), bLen * range(rng, 0.55, 0.85), 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // 10. WISTERIA — Cascading pendant raceme
  else if (species === 'wisteria') {
    radial = false;
    anchorX = 0.5;
    anchorY = 0.05;
    const cx = cssW * 0.5;
    const topY = cssH * 0.05;
    const botY = cssH * 0.94;

    const tiers = 10;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const y = topY + (botY - topY) * (0.06 + t * 0.88);
      const spread = (1 - Math.pow(t, 1.15) * 0.78) * baseRadius * 0.92;
      const count = Math.max(1, Math.round(4 - t * 2.8));
      for (let k = 0; k < count; k++) {
        const px = cx + range(rng, -spread, spread);
        const py = y + range(rng, -4, 4);
        const pLen = baseRadius * (0.56 - t * 0.26);
        const pCol = mixRgb(color, lighten(color, 0.45), t * 0.5);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.PI + range(rng, -0.5, 0.5));
        paintWatercolorPetal(ctx, pLen, pLen * 0.82, pCol, rng, dark, {
          cup: 0.62,
          notch: 0.05,
          inkAlpha: 0.18,
          opacity: 0.84,
          veins: false,
        });
        ctx.restore();
      }
    }
  }

  // Post-process once at pre-bake time (zero runtime cost, 100% iOS Safari/WebKit compatible):
  // - 'far': silky multi-tap wet-in-wet watercolor atmospheric diffusion (no ctx.filter dependency!)
  // - 'near': subtle warm-cream gouache sunlight glint near the crown
  const softenLayer = (src: HTMLCanvasElement): HTMLCanvasElement => {
    const out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height;
    const g = out.getContext('2d');
    if (g) {
      const r = 3.2; // 3x DPR pixels (~1.1 CSS px dreamy wet-edge feather)
      const taps: [number, number, number][] = [
        [0, 0, 0.34],
        [-r, 0, 0.14],
        [r, 0, 0.14],
        [0, -r, 0.14],
        [0, r, 0.14],
        [-r * 0.7, -r * 0.7, 0.09],
        [r * 0.7, -r * 0.7, 0.09],
        [-r * 0.7, r * 0.7, 0.09],
        [r * 0.7, r * 0.7, 0.09],
      ];
      for (const [ox, oy, a] of taps) {
        g.globalAlpha = a;
        g.drawImage(src, ox, oy);
      }
      g.globalAlpha = 1;
    }
    return out;
  };

  let finalOuter = outer.c;
  let finalInner = innerCanvas;

  if (plane === 'far') {
    finalOuter = softenLayer(outer.c);
    if (innerCanvas) finalInner = softenLayer(innerCanvas);
  } else if (plane === 'near') {
    const targetCanvas = finalInner ?? finalOuter;
    const tg = targetCanvas.getContext('2d');
    if (tg) {
      tg.save();
      tg.setTransform(dpr, 0, 0, dpr, 0, 0);
      const gx = cssW * anchorX;
      const gy = radial ? cssH * anchorY - baseRadius * 0.25 : cssH * (anchorY - 0.36);
      const glint = tg.createRadialGradient(gx, gy, 1, gx, gy, baseRadius * 0.85);
      glint.addColorStop(0, dark ? 'rgba(255, 250, 232, 0.26)' : 'rgba(255, 252, 240, 0.34)');
      glint.addColorStop(0.55, dark ? 'rgba(255, 248, 224, 0.08)' : 'rgba(255, 250, 234, 0.1)');
      glint.addColorStop(1, 'rgba(255, 252, 240, 0)');
      tg.globalCompositeOperation = 'source-atop';
      tg.fillStyle = glint;
      tg.fillRect(0, 0, cssW, cssH);
      tg.restore();
    }
  }

  return {
    canvas: finalOuter,
    innerCanvas: finalInner,
    width: cssW,
    height: cssH,
    anchorX,
    anchorY,
    species,
    color,
    radial,
    plane,
  };
  } finally {
    depthInkScale = prevInkScale;
  }
}

/**
 * Pre-baked 3x HiDPI swelling botanical bud: pointed colored petals cradled
 * inside two curving sage-green sepals, shown just before a bloom unfurls.
 */
export function createBudSprite(color: RGB, seed: string, dark: boolean): HTMLCanvasElement {
  const rng = createRng(seed);
  const dpr = 3;
  const w = 36;
  const h = 44;
  const c = document.createElement('canvas');
  c.width = w * dpr;
  c.height = h * dpr;
  const g = c.getContext('2d');
  if (!g) return c;

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.translate(w * 0.5, h * 0.82);

  // Tightly furled colored bud tip
  const tipGrad = g.createLinearGradient(0, -2, 0, -26);
  tipGrad.addColorStop(0, rgba(darken(color, 0.16), 0.9, dark));
  tipGrad.addColorStop(0.65, rgba(color, 0.88, dark));
  tipGrad.addColorStop(1, rgba(lighten(color, 0.36), 0.78, dark));
  g.fillStyle = tipGrad;
  g.beginPath();
  g.moveTo(0, -2);
  g.bezierCurveTo(-8.5, -10, -6.5, -21, 0, -27);
  g.bezierCurveTo(6.5, -21, 8.5, -10, 0, -2);
  g.closePath();
  g.fill();
  g.strokeStyle = rgba(darken(color, 0.4), 0.32, dark);
  g.lineWidth = 0.7;
  g.stroke();

  // Two delicate green sepals cupping the swelling bud
  const sepalCol = GARDEN_GREENS[Math.floor(rng() * GARDEN_GREENS.length)];
  g.fillStyle = rgba(sepalCol, 0.86, dark);
  g.strokeStyle = rgba(darken(sepalCol, 0.35), 0.4, dark);
  g.lineWidth = 0.65;
  for (const side of [-1, 1] as const) {
    g.beginPath();
    g.moveTo(0, 2);
    g.bezierCurveTo(side * 10, -4, side * 9, -14, side * 4.5, -18);
    g.quadraticCurveTo(side * 3, -9, 0, -2);
    g.closePath();
    g.fill();
    g.stroke();
  }

  return c;
}

/**
 * Draw any flower sprite with organic two-layer blooming unfurl (`bloom` 0..1):
 * Radial blooms gently twist open petal-by-petal; sculpted upright blooms (tulip, iris)
 * unfurl gracefully upward without awkward full-body spinning.
 */
export function stampBloomingFlower(
  ctx: CanvasRenderingContext2D,
  sp: FlowerSprite,
  x: number,
  y: number,
  scale: number,
  rotation: number,
  bloom: number,
  alpha = 1,
): void {
  if (bloom <= 0.01 || alpha <= 0.01) return;
  const b1 = Math.min(1, bloom / 0.85);
  const ease1 = 1 - Math.pow(1 - b1, 3);
  const twist1 = sp.radial ? -(1 - ease1) * 0.36 : 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha * Math.min(1, bloom * 2.2);

  // Outer petals / sepals open first
  ctx.save();
  ctx.rotate(rotation + twist1);
  const sx1 = sp.radial ? (0.18 + 0.82 * ease1) * scale : (0.45 + 0.55 * ease1) * scale;
  const sy1 = (0.18 + 0.82 * ease1) * scale;
  ctx.scale(sx1, sy1);
  ctx.drawImage(sp.canvas, -sp.width * sp.anchorX, -sp.height * sp.anchorY, sp.width, sp.height);
  ctx.restore();

  // Inner lush petals / heart open right behind
  if (sp.innerCanvas) {
    const b2 = Math.max(0, Math.min(1, (bloom - 0.18) / 0.82));
    if (b2 > 0.01) {
      const ease2 = 1 - Math.pow(1 - b2, 3);
      const twist2 = sp.radial ? (1 - ease2) * 0.44 : 0;
      ctx.save();
      ctx.rotate(rotation + twist2);
      const sx2 = sp.radial ? (0.14 + 0.86 * ease2) * scale : (0.55 + 0.45 * ease2) * scale;
      const sy2 = (0.14 + 0.86 * ease2) * scale;
      ctx.scale(sx2, sy2);
      ctx.drawImage(
        sp.innerCanvas,
        -sp.width * sp.anchorX,
        -sp.height * sp.anchorY,
        sp.width,
        sp.height,
      );
      ctx.restore();
    }
  }

  ctx.restore();
}

/**
 * Paint one of 3 distinct botanical leaf shapes at 3x HiDPI:
 * - `rose`: classic broad veined cottage rose leaf
 * - `lance`: slender, arching sword/tulip/iris leaf
 * - `fern`: feathery Ghibli woodland fern sprig with paired pinnae
 */
export function createLeafSprite(
  color: RGB,
  seed: string | number,
  dark: boolean,
  length = 42,
  shape: LeafShape = 'rose',
): HTMLCanvasElement {
  const rng = createRng(seed);
  const dpr = 3;
  const cssW = Math.round(shape === 'lance' ? length * 0.72 : length * 1.15);
  const cssH = Math.round(length * 1.32);
  const canvas = document.createElement('canvas');
  canvas.width = cssW * dpr;
  canvas.height = cssH * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cx = cssW * 0.5;
  const baseY = cssH * 0.92;
  const tipY = cssH * 0.08;

  if (shape === 'fern') {
    // Graceful curving rachis stem + 6 pairs of delicate translucent watercolor pinnae
    const curve = range(rng, -5, 5);
    ctx.strokeStyle = rgba(darken(color, 0.16), 0.72, dark);
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + curve, (baseY + tipY) * 0.5, cx + curve * 0.5, tipY);
    ctx.stroke();

    const pairs = 6;
    for (let i = 0; i < pairs; i++) {
      const t = 0.15 + (i / (pairs - 1)) * 0.76;
      const omt = 1 - t;
      const ax = omt * omt * cx + 2 * omt * t * (cx + curve) + t * t * (cx + curve * 0.5);
      const ay = omt * omt * baseY + 2 * omt * t * ((baseY + tipY) * 0.5) + t * t * tipY;
      const pinLen = length * (0.34 - t * 0.22);

      for (const side of [-1, 1] as const) {
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(side * (0.95 - t * 0.2));
        const g = ctx.createLinearGradient(0, 0, 0, -pinLen);
        g.addColorStop(0, rgba(color, 0.7, dark));
        g.addColorStop(1, rgba(lighten(color, 0.3), 0.56, dark));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-pinLen * 0.26, -pinLen * 0.5, 0, -pinLen);
        ctx.quadraticCurveTo(pinLen * 0.26, -pinLen * 0.5, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = SEPIA_INK(dark, 0.26);
        ctx.lineWidth = 0.5;
        ctx.stroke();
        ctx.restore();
      }
    }
    return canvas;
  }

  const w = shape === 'lance' ? length * range(rng, 0.12, 0.18) : length * range(rng, 0.26, 0.38);
  const arch = shape === 'lance' ? range(rng, -5, 5) : 0;

  const grad = ctx.createLinearGradient(cx, baseY, cx, tipY);
  grad.addColorStop(0, rgba(darken(color, 0.18), 0.74, dark));
  grad.addColorStop(0.55, rgba(color, 0.64, dark));
  grad.addColorStop(1, rgba(lighten(color, 0.34), 0.56, dark));

  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.bezierCurveTo(
    cx - w + arch * 0.4,
    baseY - length * 0.32,
    cx - w * 0.75 + arch,
    tipY + length * 0.3,
    cx + arch,
    tipY,
  );
  ctx.bezierCurveTo(
    cx + w * 0.75 + arch,
    tipY + length * 0.3,
    cx + w + arch * 0.4,
    baseY - length * 0.32,
    cx,
    baseY,
  );
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = SEPIA_INK(dark, 0.3);
  ctx.lineWidth = 0.75;
  ctx.stroke();

  ctx.strokeStyle = SEPIA_INK(dark, 0.32);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + arch * 0.55, (baseY + tipY) * 0.5, cx + arch, tipY + 3);
  ctx.stroke();

  if (shape === 'rose') {
    for (let i = 1; i <= 3; i++) {
      const t = i / 4.2;
      const vy = baseY - (baseY - tipY) * t;
      const vw = w * (0.68 - Math.abs(t - 0.45) * 0.7);
      ctx.beginPath();
      ctx.moveTo(cx, vy);
      ctx.lineTo(cx - vw, vy - 5);
      ctx.moveTo(cx, vy);
      ctx.lineTo(cx + vw, vy - 5);
      ctx.stroke();
    }
  }

  return canvas;
}

export function createPetalSprite(
  color: RGB,
  seed: string | number,
  dark: boolean,
  size = 34,
): HTMLCanvasElement {
  const rng = createRng(seed);
  const dpr = 3;
  const canvas = document.createElement('canvas');
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.translate(size * 0.5, size * 0.84);
  paintWatercolorPetal(ctx, size * 0.68, size * 0.48, color, rng, dark, {
    cup: 0.6,
    notch: 0.1,
    inkAlpha: 0.22,
    opacity: 0.88,
  });
  return canvas;
}

export function createPollenSprite(dark: boolean): HTMLCanvasElement {
  const size = 24;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0.5, size / 2, size / 2, size / 2);
  g.addColorStop(0, rgba(GOLD, dark ? 0.95 : 0.85, dark));
  g.addColorStop(0.45, rgba(GOLD, dark ? 0.42 : 0.32, dark));
  g.addColorStop(1, rgba(GOLD, 0, dark));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

export interface ButterflySprite {
  wing: HTMLCanvasElement;
  body: HTMLCanvasElement;
  size: number;
}

export function createButterflySprite(
  color: RGB,
  dark: boolean,
  size = 16,
  accent?: RGB,
): ButterflySprite {
  const dpr = 3;
  const w = Math.ceil(size * 2.4);
  const h = Math.ceil(size * 1.3);

  const wing = document.createElement('canvas');
  wing.width = w * dpr;
  wing.height = h * dpr;
  const g = wing.getContext('2d');
  if (g) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.translate(w * 0.46, h - 2);

    const fg = g.createRadialGradient(size * 0.35, -size * 0.35, 1, size * 0.35, -size * 0.35, size * 0.95);
    fg.addColorStop(0, rgba(darken(color, 0.14), 0.9, dark));
    fg.addColorStop(0.65, rgba(color, 0.8, dark));
    fg.addColorStop(1, rgba(accent ?? lighten(color, 0.32), 0.72, dark));

    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(size * 0.48, -size * 1.02, size * 1.22, -size * 0.78, size * 0.76, -size * 0.04);
    g.closePath();
    g.fillStyle = fg;
    g.fill();
    g.strokeStyle = SEPIA_INK(dark, 0.36);
    g.lineWidth = 0.65;
    g.stroke();

    g.beginPath();
    g.moveTo(-size * 0.08, 0);
    g.bezierCurveTo(-size * 0.74, -size * 0.7, -size * 0.92, -size * 0.08, -size * 0.1, -size * 0.02);
    g.closePath();
    g.fillStyle = rgba(accent ?? lighten(color, 0.2), 0.78, dark);
    g.fill();
    g.stroke();

    g.fillStyle = rgba(WARM_CREAM, 0.9, dark);
    g.beginPath();
    g.arc(size * 0.5, -size * 0.38, Math.max(1.3, size * 0.11), 0, Math.PI * 2);
    g.arc(-size * 0.34, -size * 0.22, Math.max(1.0, size * 0.08), 0, Math.PI * 2);
    g.fill();
  }

  const body = document.createElement('canvas');
  body.width = w * dpr;
  body.height = Math.ceil(size * 1.0) * dpr;
  const bg = body.getContext('2d');
  if (bg) {
    bg.setTransform(dpr, 0, 0, dpr, 0, 0);
    bg.translate(w * 0.46, size * 0.5);
    bg.strokeStyle = SEPIA_INK(dark, 0.72);
    bg.lineWidth = 1.25;
    bg.lineCap = 'round';
    bg.beginPath();
    bg.moveTo(-size * 0.34, 0);
    bg.lineTo(size * 0.32, 0);
    bg.stroke();

    bg.lineWidth = 0.6;
    bg.beginPath();
    bg.moveTo(size * 0.3, 0);
    bg.quadraticCurveTo(size * 0.58, -size * 0.2, size * 0.65, -size * 0.32);
    bg.moveTo(size * 0.3, 0);
    bg.quadraticCurveTo(size * 0.58, size * 0.2, size * 0.65, size * 0.32);
    bg.stroke();
  }

  return { wing, body, size };
}

export function stampButterfly(
  ctx: CanvasRenderingContext2D,
  sprite: ButterflySprite,
  x: number,
  y: number,
  heading: number,
  wingPhase: number,
  scale = 1,
): void {
  const flap = 0.24 + Math.abs(Math.cos(wingPhase)) * 0.76;
  const w = sprite.wing.width / 3;
  const h = sprite.wing.height / 3;
  const bh = sprite.body.height / 3;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.scale(scale, scale);

  ctx.save();
  ctx.scale(1, flap);
  ctx.drawImage(sprite.wing, -w * 0.46, -h + 2, w, h);
  ctx.restore();

  ctx.save();
  ctx.scale(1, -flap);
  ctx.drawImage(sprite.wing, -w * 0.46, -h + 2, w, h);
  ctx.restore();

  ctx.drawImage(sprite.body, -w * 0.46, -bh * 0.5, w, bh);
  ctx.restore();
}

export function drawButterfly(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  heading: number,
  size: number,
  wingPhase: number,
  color: RGB,
  dark: boolean,
): void {
  stampButterfly(ctx, createButterflySprite(color, dark, size), x, y, heading, wingPhase, 1);
}
