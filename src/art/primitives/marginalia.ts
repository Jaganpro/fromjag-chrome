import type { RGB, TerroirName } from '../types';
import { createRng, range } from '../noise';
import { darken, GARDEN_GREENS, lighten, PIGMENTS, rgba } from '../palette';

/**
 * Personal Signature & Connoisseur Primitives for "Jag".
 *
 * Philosophy: "Terroir, Not Icons" — never clip-art badges; instead express
 * Burgundy, Piedmont, Champagne, Chablis, Hot Yoga, Photography, Food, and
 * Travel through authentic native flora, fine Champagne perlage, meditative
 * breath rhythm, whisper-soft Renaissance marginalia, GPS botanical plates,
 * and an archival viewfinder postcard capture.
 */

export interface TerroirProfile {
  id: TerroirName;
  label: string;
  plateNumber: string;
  region: string;
  coords: string;
  /** Subtle Barolo autumn mist ("nebbia") strength 0..1 */
  nebbia: number;
  /** Rising golden Champagne perlage bubble intensity 0..1 */
  perlage: number;
  flowers: RGB[];
  accents: RGB[];
  washes: RGB[];
  butterflies: [RGB, RGB][];
  sunLight: [string, string, string];
  sunDark: [string, string, string];
}

export const TERROIR_ORDER: TerroirName[] = ['burgundy', 'piedmont', 'champagne', 'chablis'];

export const TERROIR_PROFILES: Record<TerroirName, TerroirProfile> = {
  burgundy: {
    id: 'burgundy',
    label: 'Burgundy',
    plateNumber: 'Pl. I',
    region: 'Côte de Nuits',
    coords: '47°10′N 4°57′E',
    nebbia: 0.1,
    perlage: 0.45,
    flowers: [
      PIGMENTS.sunflower,
      PIGMENTS.amethyst,
      PIGMENTS.apricot,
      PIGMENTS.tangerine,
      PIGMENTS.crimson,
      PIGMENTS.sapphire,
      PIGMENTS.turquoise,
      PIGMENTS.plum,
      PIGMENTS.buttercup,
      PIGMENTS.ivory,
    ],
    accents: [PIGMENTS.buttercup, PIGMENTS.sunflower, PIGMENTS.tangerine, PIGMENTS.ivory],
    washes: [PIGMENTS.buttercup, PIGMENTS.apricot, PIGMENTS.turquoise, PIGMENTS.lavender, PIGMENTS.sage],
    butterflies: [
      [PIGMENTS.sunflower, PIGMENTS.tangerine],
      [PIGMENTS.turquoise, PIGMENTS.cerulean],
      [PIGMENTS.amethyst, PIGMENTS.lavender],
    ],
    sunLight: ['rgba(255, 216, 118, 0.26)', 'rgba(255, 226, 148, 0.13)', 'rgba(255, 232, 168, 0)'],
    sunDark: ['rgba(182, 212, 255, 0.34)', 'rgba(150, 192, 245, 0.14)', 'rgba(130, 175, 240, 0)'],
  },
  piedmont: {
    id: 'piedmont',
    label: 'Piedmont',
    plateNumber: 'Pl. II',
    region: 'Barolo, Langhe',
    coords: '44°36′N 7°56′E',
    nebbia: 0.72,
    perlage: 0.25,
    flowers: [
      PIGMENTS.crimson,
      PIGMENTS.plum,
      PIGMENTS.sunflower,
      PIGMENTS.marigold,
      PIGMENTS.tangerine,
      PIGMENTS.vermilion,
      PIGMENTS.apricot,
      PIGMENTS.ochre,
      PIGMENTS.amber,
      PIGMENTS.ivory,
    ],
    accents: [PIGMENTS.buttercup, PIGMENTS.amber, PIGMENTS.ivory, PIGMENTS.ochre],
    washes: [PIGMENTS.amber, PIGMENTS.apricot, PIGMENTS.ochre, PIGMENTS.plum, PIGMENTS.crimson],
    butterflies: [
      [PIGMENTS.tangerine, PIGMENTS.sunflower],
      [PIGMENTS.marigold, PIGMENTS.crimson],
      [PIGMENTS.plum, PIGMENTS.apricot],
    ],
    sunLight: ['rgba(255, 196, 98, 0.28)', 'rgba(255, 210, 130, 0.14)', 'rgba(255, 220, 152, 0)'],
    sunDark: ['rgba(232, 190, 136, 0.28)', 'rgba(210, 168, 120, 0.12)', 'rgba(190, 150, 110, 0)'],
  },
  champagne: {
    id: 'champagne',
    label: 'Champagne',
    plateNumber: 'Pl. III',
    region: 'Montagne de Reims',
    coords: '49°15′N 4°02′E',
    nebbia: 0.15,
    perlage: 1.0,
    flowers: [
      PIGMENTS.buttercup,
      PIGMENTS.ivory,
      PIGMENTS.apricot,
      PIGMENTS.sunflower,
      PIGMENTS.blush,
      PIGMENTS.rose,
      PIGMENTS.lavender,
      PIGMENTS.marigold,
      PIGMENTS.coral,
    ],
    accents: [PIGMENTS.sunflower, PIGMENTS.ivory, PIGMENTS.buttercup, PIGMENTS.apricot],
    washes: [PIGMENTS.buttercup, PIGMENTS.ivory, PIGMENTS.blush, PIGMENTS.apricot, PIGMENTS.ochre],
    butterflies: [
      [PIGMENTS.buttercup, PIGMENTS.ivory],
      [PIGMENTS.sunflower, PIGMENTS.apricot],
      [PIGMENTS.rose, PIGMENTS.ivory],
    ],
    sunLight: ['rgba(255, 226, 136, 0.30)', 'rgba(255, 236, 174, 0.15)', 'rgba(255, 242, 198, 0)'],
    sunDark: ['rgba(240, 222, 168, 0.30)', 'rgba(220, 200, 148, 0.13)', 'rgba(200, 180, 130, 0)'],
  },
  chablis: {
    id: 'chablis',
    label: 'Chablis',
    plateNumber: 'Pl. IV',
    region: 'Chablis, Yonne',
    coords: '47°48′N 3°48′E',
    nebbia: 0.22,
    perlage: 0.4,
    flowers: [
      PIGMENTS.turquoise,
      PIGMENTS.cerulean,
      PIGMENTS.sapphire,
      PIGMENTS.ivory,
      PIGMENTS.lavender,
      PIGMENTS.buttercup,
      PIGMENTS.periwinkle,
      PIGMENTS.amethyst,
      PIGMENTS.blush,
    ],
    accents: [PIGMENTS.ivory, PIGMENTS.buttercup, PIGMENTS.cerulean, PIGMENTS.lavender],
    washes: [PIGMENTS.turquoise, PIGMENTS.cerulean, PIGMENTS.lavender, PIGMENTS.ivory, PIGMENTS.sage],
    butterflies: [
      [PIGMENTS.turquoise, PIGMENTS.ivory],
      [PIGMENTS.cerulean, PIGMENTS.lavender],
      [PIGMENTS.buttercup, PIGMENTS.turquoise],
    ],
    sunLight: ['rgba(224, 238, 250, 0.30)', 'rgba(236, 244, 252, 0.14)', 'rgba(244, 248, 255, 0)'],
    sunDark: ['rgba(170, 212, 255, 0.36)', 'rgba(140, 188, 248, 0.16)', 'rgba(120, 168, 240, 0)'],
  },
};

// ---------------------------------------------------------------------------
// 1. HOT YOGA — COHERENT PRANA BREATH (~5.5s inhale / ~5.5s exhale)
// ---------------------------------------------------------------------------

/**
 * Returns a calm, grounded meditative breath envelope (11s full cycle):
 *  - `breath`: 0..1 smooth inhale-to-exhale wave
 *  - `warmth`: subtle radiant sun-warmth boost at the peak of each inhale
 */
export function samplePranaBreath(now: number, still: boolean): { breath: number; warmth: number } {
  if (still) return { breath: 0.5, warmth: 0 };
  const cycle = (now / 11.0) * Math.PI * 2;
  const raw = 0.5 - 0.5 * Math.cos(cycle);
  // Smooth plateau near top of inhale (coherent breath retention)
  const breath = raw * raw * (3 - 2 * raw);
  return { breath, warmth: breath * 0.16 };
}

// ---------------------------------------------------------------------------
// 2. NATIVE WINE & CULINARY FLORA FOR THE MEADOW LAND (3x HiDPI Sprites)
// ---------------------------------------------------------------------------

export interface LandBotanicalSprite {
  canvas: HTMLCanvasElement;
  cssW: number;
  cssH: number;
  anchorX: number;
  anchorY: number;
  latinName: string;
}

/**
 * Pinot Noir / Nebbiolo botanical vine sprig: quilted 5-lobed grape leaf +
 * delicate pendant cluster of translucent ruby-plum wine berries with gouache glints.
 */
export function createGrapevineSprite(
  berryColor: RGB,
  seed: string,
  dark: boolean,
): LandBotanicalSprite {
  const rng = createRng(seed);
  const dpr = 3;
  const cssW = 76;
  const cssH = 92;
  const canvas = document.createElement('canvas');
  canvas.width = cssW * dpr;
  canvas.height = cssH * dpr;
  const g = canvas.getContext('2d');
  if (!g) return { canvas, cssW, cssH, anchorX: 0.5, anchorY: 0.9, latinName: 'Vitis vinifera · Pinot Noir' };

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  const ink = dark ? 'rgba(218, 228, 244, 0.34)' : 'rgba(58, 44, 34, 0.34)';

  // Arching botanical vine shoot rising from the meadow floor
  g.strokeStyle = rgba(GARDEN_GREENS[0], 0.72, dark);
  g.lineWidth = 1.6;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(cssW * 0.48, cssH * 0.94);
  g.quadraticCurveTo(cssW * 0.44, cssH * 0.56, cssW * 0.56, cssH * 0.24);
  g.stroke();

  // Whisper-thin curling vine tendril
  g.strokeStyle = rgba(GARDEN_GREENS[1], 0.55, dark);
  g.lineWidth = 0.85;
  g.beginPath();
  g.moveTo(cssW * 0.54, cssH * 0.32);
  g.bezierCurveTo(cssW * 0.74, cssH * 0.24, cssW * 0.78, cssH * 0.1, cssW * 0.68, cssH * 0.14);
  g.bezierCurveTo(cssW * 0.62, cssH * 0.17, cssW * 0.67, cssH * 0.22, cssW * 0.72, cssH * 0.18);
  g.stroke();

  // Five-lobed vine leaf painted in layered sage watercolor
  const leafX = cssW * 0.42;
  const leafY = cssH * 0.36;
  g.save();
  g.translate(leafX, leafY);
  g.rotate(-0.32);
  const lobes = [
    { a: -1.15, len: 15, w: 9 },
    { a: -0.55, len: 21, w: 12 },
    { a: 0, len: 25, w: 13 },
    { a: 0.55, len: 20, w: 11 },
    { a: 1.15, len: 14, w: 8 },
  ];
  for (const lb of lobes) {
    g.save();
    g.rotate(lb.a);
    const lg = g.createLinearGradient(0, 0, 0, -lb.len);
    lg.addColorStop(0, rgba(darken(GARDEN_GREENS[0], 0.16), 0.72, dark));
    lg.addColorStop(0.65, rgba(GARDEN_GREENS[1], 0.62, dark));
    lg.addColorStop(1, rgba(lighten(GARDEN_GREENS[2], 0.18), 0.54, dark));
    g.fillStyle = lg;
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(-lb.w * 0.75, -lb.len * 0.45, -lb.w * 0.5, -lb.len * 0.88, 0, -lb.len);
    g.bezierCurveTo(lb.w * 0.5, -lb.len * 0.88, lb.w * 0.75, -lb.len * 0.45, 0, 0);
    g.closePath();
    g.fill();
    g.strokeStyle = ink;
    g.lineWidth = 0.55;
    g.stroke();

    // Central vein
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -lb.len * 0.82);
    g.stroke();
    g.restore();
  }
  g.restore();

  // Pendant cluster of translucent Pinot / Nebbiolo berries
  const clusterX = cssW * 0.59;
  const clusterY = cssH * 0.46;
  const rows = [
    { y: 0, xs: [-5.5, 0, 5.5] },
    { y: 5.2, xs: [-7, -2.2, 2.8, 7.2] },
    { y: 10.6, xs: [-5.2, 0, 5.2] },
    { y: 16.0, xs: [-2.8, 2.8] },
    { y: 21.0, xs: [0] },
  ];
  for (const row of rows) {
    for (const bx of row.xs) {
      const rx = clusterX + bx + range(rng, -0.7, 0.7);
      const ry = clusterY + row.y + range(rng, -0.6, 0.6);
      const rad = range(rng, 3.2, 4.1);
      const bg = g.createRadialGradient(rx - 1.1, ry - 1.1, 0.4, rx, ry, rad);
      bg.addColorStop(0, rgba(lighten(berryColor, 0.36), 0.92, dark));
      bg.addColorStop(0.58, rgba(berryColor, 0.88, dark));
      bg.addColorStop(1, rgba(darken(berryColor, 0.32), 0.9, dark));
      g.fillStyle = bg;
      g.beginPath();
      g.arc(rx, ry, rad, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = rgba(darken(berryColor, 0.46), 0.28, dark);
      g.lineWidth = 0.5;
      g.stroke();

      // Tiny luminous gouache bloom-highlight on each grape skin
      g.fillStyle = dark ? 'rgba(245, 248, 255, 0.45)' : 'rgba(255, 252, 245, 0.58)';
      g.beginPath();
      g.arc(rx - rad * 0.32, ry - rad * 0.32, rad * 0.24, 0, Math.PI * 2);
      g.fill();
    }
  }

  return {
    canvas,
    cssW,
    cssH,
    anchorX: 0.48,
    anchorY: 0.94,
    latinName: 'Vitis vinifera · Grand Cru',
  };
}

/**
 * Culinary Rosemary Sprig (Rosmarinus officinalis) with delicate blue-violet herb blooms.
 */
export function createRosemarySprite(seed: string, dark: boolean): LandBotanicalSprite {
  const rng = createRng(seed);
  const dpr = 3;
  const cssW = 54;
  const cssH = 88;
  const canvas = document.createElement('canvas');
  canvas.width = cssW * dpr;
  canvas.height = cssH * dpr;
  const g = canvas.getContext('2d');
  if (!g) return { canvas, cssW, cssH, anchorX: 0.5, anchorY: 0.94, latinName: 'Salvia rosmarinus' };

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.lineCap = 'round';

  const herbGreen: RGB = { r: 78, g: 122, b: 96 };
  const silverGreen: RGB = { r: 126, g: 164, b: 138 };

  g.strokeStyle = rgba(darken(herbGreen, 0.15), 0.78, dark);
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(cssW * 0.5, cssH * 0.94);
  g.quadraticCurveTo(cssW * 0.46, cssH * 0.52, cssW * 0.53, cssH * 0.1);
  g.stroke();

  const pairs = 11;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1);
    const y = cssH * (0.86 - t * 0.72);
    const x = cssW * (0.5 - Math.sin(t * Math.PI) * 0.03 + t * 0.03);
    const len = (14 - t * 5.5) * range(rng, 0.88, 1.12);

    for (const side of [-1, 1] as const) {
      const a = -Math.PI * 0.5 + side * (0.48 + range(rng, -0.1, 0.12));
      const ex = x + Math.cos(a) * len;
      const ey = y + Math.sin(a) * len;
      g.strokeStyle = rgba(i % 2 === 0 ? herbGreen : silverGreen, 0.8, dark);
      g.lineWidth = 1.55;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo((x + ex) * 0.5, (y + ey) * 0.5 - 2, ex, ey);
      g.stroke();
    }

    // Occasional tiny pale periwinkle rosemary blossoms near the crown
    if (i > 5 && i % 2 === 0) {
      const bx = x + (i % 4 === 0 ? -5 : 5);
      g.fillStyle = rgba(PIGMENTS.periwinkle, 0.85, dark);
      g.beginPath();
      g.arc(bx, y - 2, 2.3, 0, Math.PI * 2);
      g.fill();
    }
  }

  return {
    canvas,
    cssW,
    cssH,
    anchorX: 0.5,
    anchorY: 0.94,
    latinName: 'Salvia rosmarinus',
  };
}

/**
 * Culinary Saffron Crocus (Crocus sativus) — royal amethyst goblet with three
 * vivid crimson-vermilion saffron threads arching gracefully out of the cup.
 */
export function createSaffronCrocusSprite(seed: string, dark: boolean): LandBotanicalSprite {
  const rng = createRng(seed);
  const dpr = 3;
  const cssW = 58;
  const cssH = 74;
  const canvas = document.createElement('canvas');
  canvas.width = cssW * dpr;
  canvas.height = cssH * dpr;
  const g = canvas.getContext('2d');
  if (!g) return { canvas, cssW, cssH, anchorX: 0.5, anchorY: 0.92, latinName: 'Crocus sativus' };

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cx = cssW * 0.5;
  const baseY = cssH * 0.92;
  const cupY = cssH * 0.56;

  // Slender grassy crocus blades
  g.strokeStyle = rgba(GARDEN_GREENS[1], 0.72, dark);
  g.lineWidth = 1.3;
  g.lineCap = 'round';
  for (const lean of [-0.38, -0.15, 0.22, 0.42]) {
    const h = range(rng, 28, 44);
    g.beginPath();
    g.moveTo(cx, baseY);
    g.quadraticCurveTo(cx + lean * 12, baseY - h * 0.55, cx + lean * h, baseY - h);
    g.stroke();
  }

  // Stem up to saffron cup
  g.strokeStyle = rgba(GARDEN_GREENS[0], 0.68, dark);
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(cx, baseY);
  g.lineTo(cx, cupY);
  g.stroke();

  // 5 translucent amethyst-violet crocus petals forming an open chalice
  const angles = [-0.52, 0.52, -0.24, 0.24, 0];
  angles.forEach((a, i) => {
    g.save();
    g.translate(cx, cupY);
    g.rotate(a);
    const len = i === 4 ? 24 : 22;
    const w = 8.5;
    const pg = g.createLinearGradient(0, 0, 0, -len);
    pg.addColorStop(0, rgba(PIGMENTS.plum, 0.8, dark));
    pg.addColorStop(0.55, rgba(PIGMENTS.amethyst, 0.72, dark));
    pg.addColorStop(1, rgba(lighten(PIGMENTS.lavender, 0.24), 0.62, dark));
    g.fillStyle = pg;
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(-w, -len * 0.45, -w * 0.75, -len * 0.9, 0, -len);
    g.bezierCurveTo(w * 0.75, -len * 0.9, w, -len * 0.45, 0, 0);
    g.closePath();
    g.fill();
    g.strokeStyle = rgba(darken(PIGMENTS.amethyst, 0.36), 0.26, dark);
    g.lineWidth = 0.6;
    g.stroke();
    g.restore();
  });

  // Signature three vivid crimson-vermilion saffron threads arching out!
  g.strokeStyle = rgba(PIGMENTS.vermilion, 0.96, dark);
  g.lineWidth = 1.45;
  for (const dir of [-1, 0.2, 1]) {
    g.beginPath();
    g.moveTo(cx, cupY - 4);
    g.bezierCurveTo(
      cx + dir * 4,
      cupY - 18,
      cx + dir * 13,
      cupY - 26,
      cx + dir * 17,
      cupY - 19,
    );
    g.stroke();
  }

  return {
    canvas,
    cssW,
    cssH,
    anchorX: 0.5,
    anchorY: 0.92,
    latinName: 'Crocus sativus · Saffron',
  };
}

// ---------------------------------------------------------------------------
// 3. CHAMPAGNE PERLAGE — ULTRA-FINE RISING GOLDEN EFFERVESCENCE
// ---------------------------------------------------------------------------

export interface PerlageBubble {
  streamX: number;
  x: number;
  y: number;
  vy: number;
  radius: number;
  phase: number;
  alpha: number;
}

export function createPerlageField(
  width: number,
  height: number,
  intensity: number,
  rng: () => number,
): PerlageBubble[] {
  const streams = width < 560 ? 2 : 3;
  const perStream = Math.max(3, Math.round(4 + intensity * 6));
  const bubbles: PerlageBubble[] = [];
  for (let s = 0; s < streams; s++) {
    const sx = width * (0.2 + (s / Math.max(1, streams - 1)) * 0.6) + range(rng, -45, 45);
    for (let i = 0; i < perStream; i++) {
      bubbles.push({
        streamX: sx,
        x: sx + range(rng, -5, 5),
        y: range(rng, height * 0.14, height * 0.94),
        vy: range(rng, -16, -28),
        radius: range(rng, 1.15, 2.35),
        phase: range(rng, 0, Math.PI * 2),
        alpha: range(rng, 0.24, 0.54) * (0.55 + intensity * 0.55),
      });
    }
  }
  return bubbles;
}

export function drawPerlage(
  ctx: CanvasRenderingContext2D,
  bubbles: PerlageBubble[],
  height: number,
  dark: boolean,
  now: number,
  dt: number,
  still: boolean,
  warmthBoost = 0,
): void {
  if (bubbles.length === 0) return;
  ctx.save();
  for (const b of bubbles) {
    if (!still) {
      b.y += b.vy * dt;
      b.x = b.streamX + Math.sin(now * 1.4 + b.phase) * 3.8;
      if (b.y < height * 0.1) {
        b.y = height * 0.95;
      }
    }
    const edgeFade =
      Math.min(1, (b.y - height * 0.1) / 36) * Math.min(1, (height - b.y) / 36);
    const a = Math.max(0, Math.min(0.85, b.alpha * edgeFade * (1 + warmthBoost)));
    if (a <= 0.02) continue;

    // Delicate champagne pearl ring + tiny luminous glint
    ctx.strokeStyle = dark
      ? `rgba(255, 238, 178, ${a})`
      : `rgba(218, 168, 56, ${a * 0.92})`;
    ctx.fillStyle = dark
      ? `rgba(255, 248, 214, ${a * 0.38})`
      : `rgba(255, 244, 198, ${a * 0.58})`;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Specular highlight speck
    ctx.fillStyle = `rgba(255, 255, 250, ${a * 0.95})`;
    ctx.beginPath();
    ctx.arc(b.x - b.radius * 0.34, b.y - b.radius * 0.34, b.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 4. WHISPER-FAINT RENAISSANCE MARGINALIA (1 subtle sketch per page load)
// ---------------------------------------------------------------------------

export type MarginaliaKind = 'burgundy-glass' | 'rangefinder' | 'compass' | 'prana' | 'culinary';

const MARGINALIA_KINDS: MarginaliaKind[] = [
  'burgundy-glass',
  'rangefinder',
  'compass',
  'prana',
  'culinary',
];

export function pickMarginaliaKind(rng: () => number): MarginaliaKind {
  return MARGINALIA_KINDS[Math.floor(rng() * MARGINALIA_KINDS.length)];
}

/**
 * Renders ONE whisper-soft (18-24% sepia ink) Renaissance sketchbook margin
 * study onto a pre-baked 2x canvas — subtle enough never to compete with the
 * blooms, personal enough that observant visitors immediately sense hand-built craft.
 */
export function createMarginaliaSprite(
  kind: MarginaliaKind,
  dark: boolean,
): { canvas: HTMLCanvasElement; cssW: number; cssH: number; caption: string } {
  const cssW = 92;
  const cssH = 92;
  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = cssW * dpr;
  canvas.height = cssH * dpr;
  const g = canvas.getContext('2d');
  if (!g) return { canvas, cssW, cssH, caption: '' };

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const ink = dark ? 'rgba(214, 224, 240, 0.24)' : 'rgba(64, 52, 42, 0.22)';
  const faintInk = dark ? 'rgba(214, 224, 240, 0.13)' : 'rgba(64, 52, 42, 0.12)';
  g.strokeStyle = ink;
  g.fillStyle = ink;
  g.lineWidth = 0.9;
  g.lineCap = 'round';
  g.lineJoin = 'round';

  const cx = cssW * 0.5;
  const cy = cssH * 0.48;
  let caption = '';

  if (kind === 'burgundy-glass') {
    // Delicate Burgundian balloon stemware silhouette + whisper ruby meniscus
    caption = 'grand cru';
    // Translucent Pinot ruby wine meniscus inside lower bowl
    g.save();
    g.fillStyle = rgba(PIGMENTS.crimson, dark ? 0.16 : 0.13, dark);
    g.beginPath();
    g.moveTo(cx - 14.5, cy - 1);
    g.quadraticCurveTo(cx, cy + 2.5, cx + 14.5, cy - 1);
    g.bezierCurveTo(cx + 14, cy + 12, cx + 5, cy + 16, cx, cy + 16);
    g.bezierCurveTo(cx - 5, cy + 16, cx - 14, cy + 12, cx - 14.5, cy - 1);
    g.closePath();
    g.fill();
    g.restore();

    // Bowl rim & wide Burgundian globe
    g.beginPath();
    g.ellipse(cx, cy - 20, 9.5, 2.2, 0, 0, Math.PI * 2);
    g.stroke();

    g.beginPath();
    g.moveTo(cx - 9.5, cy - 20);
    g.bezierCurveTo(cx - 18, cy - 8, cx - 18, cy + 12, cx, cy + 16);
    g.bezierCurveTo(cx + 18, cy + 12, cx + 18, cy - 8, cx + 9.5, cy - 20);
    g.stroke();

    // Meniscus curve
    g.strokeStyle = faintInk;
    g.beginPath();
    g.moveTo(cx - 14.5, cy - 1);
    g.quadraticCurveTo(cx, cy + 2.2, cx + 14.5, cy - 1);
    g.stroke();

    // Slender stem & foot
    g.strokeStyle = ink;
    g.beginPath();
    g.moveTo(cx, cy + 16);
    g.lineTo(cx, cy + 33);
    g.stroke();
    g.beginPath();
    g.ellipse(cx, cy + 33.5, 11.5, 2.4, 0, 0, Math.PI * 2);
    g.stroke();
  } else if (kind === 'rangefinder') {
    // Vintage rangefinder aperture iris ring (Photography)
    caption = 'ƒ/1.4 · 35mm';
    const rOuter = 24;
    const rInner = 11;
    g.beginPath();
    g.arc(cx, cy, rOuter, 0, Math.PI * 2);
    g.stroke();

    g.strokeStyle = faintInk;
    g.beginPath();
    g.arc(cx, cy, rOuter + 4.5, 0, Math.PI * 2);
    g.stroke();

    // 7 overlapping optical aperture blades
    g.strokeStyle = ink;
    for (let i = 0; i < 7; i++) {
      const a1 = (i / 7) * Math.PI * 2;
      const a2 = a1 + 1.12;
      g.beginPath();
      g.moveTo(cx + Math.cos(a1) * rOuter, cy + Math.sin(a1) * rOuter);
      g.lineTo(cx + Math.cos(a2) * rInner, cy + Math.sin(a2) * rInner);
      g.stroke();
    }

    // Subtle viewfinder corner ticks
    g.strokeStyle = faintInk;
    const m = 31;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx + sx * m, cy + sy * (m - 6));
        g.lineTo(cx + sx * m, cy + sy * m);
        g.lineTo(cx + sx * (m - 6), cy + sy * m);
        g.stroke();
      }
    }
  } else if (kind === 'compass') {
    // Renaissance traveler's compass rose + meridian arc
    caption = 'terra · iter';
    g.strokeStyle = faintInk;
    g.beginPath();
    g.arc(cx, cy, 24, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, 18, 0, Math.PI * 2);
    g.stroke();

    g.strokeStyle = ink;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
      g.lineTo(cx + Math.cos(a + 0.35) * 6, cy + Math.sin(a + 0.35) * 6);
      g.lineTo(cx, cy);
      g.lineTo(cx + Math.cos(a - 0.35) * 6, cy + Math.sin(a - 0.35) * 6);
      g.closePath();
      g.stroke();
    }
    // Diagonal minor rays
    g.strokeStyle = faintInk;
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * 0.25 + (i / 4) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
      g.stroke();
    }
  } else if (kind === 'prana') {
    // Coherent breath spiral & radiant heat sun-rays (Hot Yoga)
    caption = 'prāṇa · heat';
    g.beginPath();
    for (let t = 0; t <= Math.PI * 5; t += 0.14) {
      const r = t * 1.45;
      const px = cx + Math.cos(t - Math.PI * 0.5) * r;
      const py = cy + Math.sin(t - Math.PI * 0.5) * r;
      if (t === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.stroke();

    // Fine radiant solar warmth ticks around the outer breath halo
    g.strokeStyle = faintInk;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 25, cy + Math.sin(a) * 25);
      g.lineTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30);
      g.stroke();
    }
  } else {
    // Heirloom culinary study: mortar, pestle & herb sprig
    caption = 'mise en place';
    // Bowl silhouette
    g.beginPath();
    g.ellipse(cx, cy + 4, 18, 4.2, 0, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(cx - 18, cy + 4);
    g.bezierCurveTo(cx - 17, cy + 20, cx - 10, cy + 25, cx - 8, cy + 26);
    g.lineTo(cx + 8, cy + 26);
    g.bezierCurveTo(cx + 10, cy + 25, cx + 17, cy + 20, cx + 18, cy + 4);
    g.stroke();
    // Pestle resting diagonally
    g.beginPath();
    g.moveTo(cx - 3, cy + 5);
    g.lineTo(cx + 14, cy - 19);
    g.quadraticCurveTo(cx + 17, cy - 22, cx + 19, cy - 17);
    g.lineTo(cx + 4, cy + 6);
    g.stroke();
    // Whisper rosemary sprig
    g.strokeStyle = faintInk;
    g.beginPath();
    g.moveTo(cx - 14, cy - 14);
    g.quadraticCurveTo(cx - 8, cy - 6, cx - 4, cy + 4);
    g.stroke();
  }

  if (caption) {
    g.font = 'italic 9.5px Newsreader, Georgia, serif';
    g.textAlign = 'center';
    g.fillStyle = faintInk;
    g.fillText(caption, cx, cssH - 6);
  }

  return { canvas, cssW, cssH, caption };
}

// ---------------------------------------------------------------------------
// 5. INTERACTIVE TERROIR PLATE STAMP + PHOTOGRAPHY ARCHIVAL POSTCARD CAPTURE
// ---------------------------------------------------------------------------

export interface PlateHitZones {
  terroirRect: { x: number; y: number; w: number; h: number };
  shutterRect: { x: number; y: number; w: number; h: number };
}

/**
 * Draws the personalized botanical plate stamp (`Pl. I · Côte de Nuits · 47°10′N 4°57′E`)
 * and the understated photography aperture mark (`ƒ/1.4 ⌜⌝`) in the upper-right of the
 * bottom meadow, returning hit zones so tapping cycles Terroir or captures an archival plate.
 */
export function plateNumberFromMeta(plate?: string, fallback = 'Pl. I'): string {
  const match = plate?.match(/^Pl\.\s*[IVXLC]+/i);
  return match ? match[0].replace(/\s+/, ' ') : fallback;
}

export function drawTerroirPlate(
  ctx: CanvasRenderingContext2D,
  profile: TerroirProfile,
  width: number,
  dark: boolean,
  shutterFlash: number,
  y = 34,
  options?: { omitLabel?: boolean; plateNumber?: string },
): PlateHitZones {
  const compact = width < 560;
  const omitLabel = options?.omitLabel === true;
  const plateNumber = options?.plateNumber || profile.plateNumber;
  const label = compact
    ? `${plateNumber} · ${profile.label}`
    : `${plateNumber} · ${profile.region} · ${profile.coords}`;

  ctx.save();
  const px = compact ? 14.5 : 17;
  ctx.font = `italic 500 ${px}px "Jag Press", Georgia, serif`;
  const labelW = omitLabel ? 0 : ctx.measureText(label).width;
  const shutterW = compact ? 48 : 54;
  const gap = compact ? 10 : 14;
  const totalW = labelW + gap + shutterW;
  const startX = Math.max(16, width - totalW - (compact ? 16 : 24));

  if (!omitLabel) {
    // Fine hairline rule beneath plate stamp
    ctx.strokeStyle = dark ? 'rgba(220, 229, 244, 0.42)' : 'rgba(54, 48, 42, 0.38)';
    ctx.fillStyle = dark ? 'rgba(226, 234, 247, 0.86)' : 'rgba(46, 41, 36, 0.84)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(startX, y + 7);
    ctx.lineTo(startX + labelW, y + 7);
    ctx.stroke();

    ctx.fillText(label, startX, y);
  }

  // Subtle Photography viewfinder crop mark & aperture ("ƒ/1.4 ⌜⌝")
  const sx = omitLabel
    ? Math.max(16, width - shutterW - (compact ? 16 : 24))
    : startX + labelW + gap;
  const sh = compact ? 18 : 20;
  const sy = y - (compact ? 12 : 14);
  const sw = shutterW;

  ctx.strokeStyle = dark ? 'rgba(220, 229, 244, 0.56)' : 'rgba(54, 48, 42, 0.54)';
  ctx.lineWidth = 1;
  const tick = 4;
  // Four tiny archival viewfinder corner brackets
  ctx.beginPath();
  ctx.moveTo(sx, sy + tick);
  ctx.lineTo(sx, sy);
  ctx.lineTo(sx + tick, sy);
  ctx.moveTo(sx + sw - tick, sy);
  ctx.lineTo(sx + sw, sy);
  ctx.lineTo(sx + sw, sy + tick);
  ctx.moveTo(sx, sy + sh - tick);
  ctx.lineTo(sx, sy + sh);
  ctx.lineTo(sx + tick, sy + sh);
  ctx.moveTo(sx + sw - tick, sy + sh);
  ctx.lineTo(sx + sw, sy + sh);
  ctx.lineTo(sx + sw, sy + sh - tick);
  ctx.stroke();

  ctx.font = `${compact ? 10.5 : 12}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillStyle = dark ? 'rgba(226, 234, 247, 0.82)' : 'rgba(46, 41, 36, 0.78)';
  ctx.fillText('ƒ/1.4', sx + sw * 0.5, y - 0.5);

  // Whisper-soft camera shutter flash when capturing an archival garden plate!
  if (shutterFlash > 0.01) {
    ctx.fillStyle = dark
      ? `rgba(240, 246, 255, ${shutterFlash * 0.28})`
      : `rgba(255, 253, 246, ${shutterFlash * 0.55})`;
    ctx.fillRect(0, 0, width, 600);
  }
  ctx.restore();

  return {
    terroirRect: { x: startX - 6, y: y - 18, w: labelW + 12, h: 34 },
    shutterRect: { x: sx - 6, y: sy - 6, w: sw + 12, h: sh + 12 },
  };
}

/**
 * Exports a one-of-a-kind archival cotton-paper postcard PNG of the current
 * living garden composition, framed cleanly with "Jag", terroir coordinates, and date.
 */
export function captureArchivalPlate(
  sourceCanvas: HTMLCanvasElement,
  profile: TerroirProfile,
  dark: boolean,
  plateNumber = profile.plateNumber,
): void {
  const pad = 42;
  const footerH = 68;
  const out = document.createElement('canvas');
  out.width = sourceCanvas.width + pad * 2;
  out.height = sourceCanvas.height + pad + footerH;
  const g = out.getContext('2d');
  if (!g) return;

  g.fillStyle = dark ? '#182334' : '#f9f5eb';
  g.fillRect(0, 0, out.width, out.height);

  // Crisp hairline archival border around the living meadow capture
  g.drawImage(sourceCanvas, pad, pad);
  g.strokeStyle = dark ? 'rgba(218, 228, 244, 0.2)' : 'rgba(60, 54, 48, 0.16)';
  g.lineWidth = 2;
  g.strokeRect(pad, pad, sourceCanvas.width, sourceCanvas.height);

  // Monograph footer colophon stamped onto the cotton border
  const textY = pad + sourceCanvas.height + 42;
  g.fillStyle = dark ? 'rgba(232, 238, 248, 0.85)' : 'rgba(34, 32, 29, 0.82)';
  g.font = '500 26px "Jag Press", Georgia, serif';
  g.textAlign = 'left';
  g.fillText('Jag', pad, textY);

  g.fillStyle = dark ? 'rgba(182, 196, 218, 0.7)' : 'rgba(94, 86, 76, 0.72)';
  g.font = 'italic 500 20px "Jag Press", Georgia, serif';
  g.textAlign = 'right';
  const dateStr = new Date().toISOString().slice(0, 10);
  g.fillText(
    `${plateNumber} · ${profile.region} · ${profile.coords} · ${dateStr}`,
    out.width - pad,
    textY,
  );

  const link = document.createElement('a');
  link.download = `jag-${profile.id}-plate-${dateStr}.png`;
  link.href = out.toDataURL('image/png');
  link.click();
}
