import type { RGB, TerroirName } from '../types';
import { range } from '../noise';
import { darken, GARDEN_GREENS, lighten, PIGMENTS, rgba } from '../palette';
import {
  BIKRAM_YOGA_CATALOG,
  CHAMPAGNE_CATALOG,
  CULINARY_CATALOG,
  getWineCatalogForTerroir,
  TANGO_CATALOG,
  TRAVEL_CATALOG,
  type ActivityCaptionEntry,
} from './catalog';

/**
 * High-Craft 3x HiDPI Multi-Glaze Living Renaissance Activities for "Jag".
 *
 * Matches the exact botanical watercolor richness of the flowers:
 *  - Pre-baked 3x HiDPI multi-glaze watercolor washes, cross-hatched sepia quill ink,
 *    and warm cream gouache specular highlights.
 *  - Live 60/120 FPS animated moving parts (pouring DRC ruby wine ribbon, popping
 *    full-length Jacques Selosse Champagne cork & golden spill, swirling Argentine
 *    Tango crimson silk dress, breathing Hot Yoga Natarajasana posture, copper pan
 *    sauté herb toss with steam, and settling Grand Cru compass needle & voyage line).
 *  - Multiple simultaneous activities (2 on mobile, 2–3 on desktop) carefully spaced
 *    into open cotton-paper pockets across BOTH header and footer.
 */

export type ActionCameoKind =
  | 'drc-pour'
  | 'selosse-pop'
  | 'couple-tango'
  | 'yoga-natarajasana'
  | 'culinary-saute'
  | 'travel-grand-cru';

const SEPIA = (dark: boolean, alpha: number) =>
  dark ? `rgba(222, 232, 246, ${alpha})` : `rgba(56, 44, 34, ${alpha})`;

const GOLD_INK = (dark: boolean, alpha: number) =>
  dark ? `rgba(246, 206, 108, ${alpha})` : `rgba(198, 148, 42, ${alpha})`;

function makeHiDpi(cssW: number, cssH: number) {
  const dpr = 3;
  const canvas = document.createElement('canvas');
  canvas.width = cssW * dpr;
  canvas.height = cssH * dpr;
  const g = canvas.getContext('2d');
  if (g) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.lineCap = 'round';
    g.lineJoin = 'round';
  }
  return { canvas, g, cssW, cssH };
}

/**
 * Progressive stroke-by-stroke sepia ink reveal helper (used during Act I: Underdrawing!)
 */
function traceInkProgress(
  g: CanvasRenderingContext2D,
  progress: number,
  approxLen: number,
  trace: () => void,
): void {
  if (progress <= 0.01) return;
  const p = Math.min(1, progress);
  const ease = 1 - Math.pow(1 - p, 2);
  if (ease < 0.995) {
    g.setLineDash([approxLen * ease, approxLen + 24]);
  }
  trace();
  g.stroke();
  if (ease < 0.995) g.setLineDash([]);
}

/**
 * Draws a pre-baked 3x HiDPI watercolor sprite progressively from scratch (`paintP` 0..1)
 * using a soft diagonal brushstroke clip + gradual pigment saturation glaze, so the
 * illustration visibly paints itself onto the cotton paper before its motion begins!
 */
function drawBrushedSprite(
  g: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  x: number,
  y: number,
  w: number,
  h: number,
  paintP: number,
): void {
  if (paintP <= 0.01) return;
  if (paintP >= 0.995) {
    g.drawImage(canvas, x, y, w, h);
    return;
  }

  const ease = 1 - Math.pow(1 - paintP, 2.2);
  // 1) Faint wet under-wash appearing gently first across the whole silhouette
  const washAlpha = Math.min(1, paintP * 1.4) * 0.28;
  g.save();
  g.globalAlpha *= washAlpha;
  g.drawImage(canvas, x, y, w, h);
  g.restore();

  // 2) Progressive organic watercolor brush sweep (soft wavy sable edge, never ruler-straight!)
  const sweepH = h * (0.08 + 0.96 * ease);
  const topY = y + h - sweepH;
  const waveAmp = Math.min(8, h * 0.08) * (1 - ease * 0.7);
  g.save();
  g.beginPath();
  g.moveTo(x - 6, y + h + 6);
  g.lineTo(x - 6, topY + waveAmp * 0.4);
  g.bezierCurveTo(
    x + w * 0.25,
    topY - waveAmp,
    x + w * 0.52,
    topY + waveAmp * 0.9,
    x + w * 0.76,
    topY - waveAmp * 0.6,
  );
  g.quadraticCurveTo(x + w * 0.94, topY + waveAmp * 0.5, x + w + 6, topY);
  g.lineTo(x + w + 6, y + h + 6);
  g.closePath();
  g.clip();
  g.globalAlpha *= 0.38 + 0.62 * ease;
  g.drawImage(canvas, x, y, w, h);
  g.restore();
}

/**
 * Draws Act I wet-watercolor bloom + fine sepia quill-ink gesture underdrawing for each
 * activity (`age: 0 -> 1.8s`), gently fading into the painted artwork as Act II fills in.
 */
function drawActivityUnderdrawing(
  g: CanvasRenderingContext2D,
  kind: ActionCameoKind,
  age: number,
  _fade: number,
  dark: boolean,
): void {
  if (age <= 0.01 || age >= 3.1) return;
  const inkP = Math.min(1, age / 1.35);
  const inkFade = age < 1.7 ? 1 : Math.max(0, 1 - (age - 1.7) / 1.35);
  if (inkFade <= 0.01) return;

  // Soft wet-on-wet paper wash blooming first before the ink & pigment settle
  const washP = Math.min(1, age / 1.15);
  const washEase = 1 - Math.pow(1 - washP, 3);
  const washR = 54 * (0.3 + 0.8 * washEase);
  const washCol =
    kind === 'drc-pour'
      ? PIGMENTS.crimson
      : kind === 'selosse-pop'
        ? PIGMENTS.buttercup
        : kind === 'couple-tango'
          ? PIGMENTS.rose
          : kind === 'yoga-natarajasana'
            ? PIGMENTS.apricot
            : kind === 'culinary-saute'
              ? PIGMENTS.tangerine
              : PIGMENTS.cerulean;

  g.save();
  const wg = g.createRadialGradient(0, 0, 4, 0, 0, Math.max(6, washR));
  wg.addColorStop(0, rgba(washCol, (dark ? 0.22 : 0.2) * inkFade, dark));
  wg.addColorStop(1, rgba(washCol, 0, dark));
  g.fillStyle = wg;
  g.beginPath();
  g.arc(0, 0, Math.max(6, washR), 0, Math.PI * 2);
  g.fill();

  // Sepia quill-ink gesture lines sketching stroke-by-stroke onto the cotton paper!
  // (Parent renderer already sets g.globalAlpha = fade, so avoid squaring fade here.)
  g.strokeStyle = SEPIA(dark, (dark ? 0.68 : 0.64) * inkFade);
  g.lineWidth = 0.95;
  g.lineCap = 'round';
  g.lineJoin = 'round';

  if (kind === 'drc-pour') {
    traceInkProgress(g, inkP, 260, () => {
      g.beginPath();
      // Poised sloped bottle silhouette + crystal balloon glass gesture
      g.moveTo(-42, 42);
      g.lineTo(-34, -12);
      g.quadraticCurveTo(-28, -42, -18, -60);
      g.lineTo(-10, -58);
      g.quadraticCurveTo(-12, -36, -12, -8);
      g.lineTo(-20, 44);
      g.moveTo(20, -24);
      g.bezierCurveTo(10, -6, 12, 16, 30, 18);
      g.bezierCurveTo(48, 16, 50, -6, 40, -24);
      g.moveTo(30, 18);
      g.lineTo(30, 44);
    });
  } else if (kind === 'selosse-pop') {
    traceInkProgress(g, inkP, 270, () => {
      g.beginPath();
      // Full tilted Champagne bottle contour + tulip flute sketch
      g.moveTo(-48, 50);
      g.lineTo(-28, 4);
      g.quadraticCurveTo(-12, -26, 6, -54);
      g.lineTo(14, -49);
      g.quadraticCurveTo(4, -18, -4, 14);
      g.lineTo(-24, 60);
      g.moveTo(35, -24);
      g.bezierCurveTo(32, -4, 34, 14, 42, 18);
      g.bezierCurveTo(50, 14, 52, -4, 49, -24);
      g.moveTo(42, 18);
      g.lineTo(42, 46);
    });
  } else if (kind === 'couple-tango') {
    traceInkProgress(g, inkP, 260, () => {
      g.beginPath();
      // Expressive tango embrace gesture + sweeping diagonal skirt curve
      g.moveTo(-16, -24);
      g.quadraticCurveTo(-10, 10, -20, 52);
      g.moveTo(4, -22);
      g.quadraticCurveTo(14, 2, 10, 48);
      g.moveTo(6, 4);
      g.bezierCurveTo(-4, 24, 12, 48, 46, 34);
      g.bezierCurveTo(56, 24, 34, 12, 12, 4);
      g.moveTo(-28, -28);
      g.quadraticCurveTo(-4, -18, 14, -22);
    });
  } else if (kind === 'yoga-natarajasana') {
    traceInkProgress(g, inkP, 220, () => {
      g.beginPath();
      // Sweeping standing bow line (grounded leg + sweeping bow arc + reaching horizon arm!)
      g.moveTo(-6, 48);
      g.lineTo(-4, 6);
      g.quadraticCurveTo(-18, -10, -52, -22);
      g.moveTo(-4, 6);
      g.quadraticCurveTo(20, 2, 30, -34);
      g.quadraticCurveTo(8, -22, -20, -10);
    });
  } else if (kind === 'culinary-saute') {
    traceInkProgress(g, inkP, 210, () => {
      g.beginPath();
      g.ellipse(-8, 2, 27, 6.2, -0.05, 0, Math.PI * 2);
      g.moveTo(-34, 3);
      g.quadraticCurveTo(-30, 30, -8, 30);
      g.quadraticCurveTo(14, 30, 19, 2);
      g.moveTo(18, 5);
      g.quadraticCurveTo(42, -4, 62, -10);
    });
  } else {
    traceInkProgress(g, inkP, 250, () => {
      g.beginPath();
      g.moveTo(-52, -26);
      g.lineTo(-18, -32);
      g.lineTo(18, -26);
      g.lineTo(52, -32);
      g.lineTo(52, 22);
      g.lineTo(18, 28);
      g.lineTo(-18, 22);
      g.lineTo(-52, 28);
      g.closePath();
      g.moveTo(55, 16);
      g.arc(36, 16, 19, 0, Math.PI * 2);
    });
  }
  g.restore();
}

/**
 * Refined static colophon plate stamp matching `Pl. I · Côte de Nuits · 47°10′N 4°57′E`
 * (archival italic Jag Press serif + crisp hairline rule underneath).
 */
export function drawJagColophonPlate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dark: boolean,
  text = 'Copyright 2026 — Jag',
  compact = false,
  fontSize?: number,
): void {
  ctx.save();
  const px = fontSize ?? (compact ? 14.5 : 17);
  ctx.font = `italic 500 ${px}px "Jag Press", Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const w = ctx.measureText(text).width;
  ctx.strokeStyle = dark ? 'rgba(220, 229, 244, 0.42)' : 'rgba(54, 48, 42, 0.38)';
  ctx.fillStyle = dark ? 'rgba(226, 234, 247, 0.86)' : 'rgba(46, 41, 36, 0.84)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(x, y + 7);
  ctx.lineTo(x + w, y + 7);
  ctx.stroke();
  ctx.fillText(text, x, y);
  ctx.restore();
}

const CAPTION_FONT_STACK = '"Jag Press", "Noto Serif Tamil", "Tamil Sangam MN", Georgia, serif';

/** Draws a museum-grade two-line Renaissance engraved caption below each living study */
function drawStudyPlateCaption(
  g: CanvasRenderingContext2D,
  title: string,
  detail: string,
  x: number,
  y: number,
  fade: number,
  dark: boolean,
): void {
  if (fade <= 0.04) return;
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';

  // Adaptively size long Sanskrit Bikram names & English+Tamil titles so they stay balanced & legible
  const baseTitlePx = 16.5;
  const baseDetailPx = 13.8;
  g.font = `italic 500 ${baseTitlePx}px ${CAPTION_FONT_STACK}`;
  const rawTw = g.measureText(title).width;
  const titlePx = rawTw > 300 ? Math.max(13.2, baseTitlePx * (300 / rawTw)) : baseTitlePx;
  const tw = rawTw * (titlePx / baseTitlePx);

  g.font = `italic ${baseDetailPx}px ${CAPTION_FONT_STACK}`;
  const rawDw = g.measureText(detail).width;
  const detailPx = rawDw > 320 ? Math.max(11.4, baseDetailPx * (320 / rawDw)) : baseDetailPx;
  const dw = rawDw * (detailPx / baseDetailPx);
  const maxW = Math.max(tw, dw);

  // Soft archival cotton-paper halo behind caption so engraved text stays crisp over blooms
  const pillR = Math.max(72, maxW * 0.58);
  const bg = g.createRadialGradient(x, y + 7, 6, x, y + 7, pillR);
  if (dark) {
    bg.addColorStop(0, `rgba(24, 35, 52, ${0.74 * fade})`);
    bg.addColorStop(1, 'rgba(24, 35, 52, 0)');
  } else {
    bg.addColorStop(0, `rgba(249, 245, 235, ${0.86 * fade})`);
    bg.addColorStop(1, 'rgba(249, 245, 235, 0)');
  }
  g.save();
  g.translate(x, y + 7);
  g.scale(1, 29 / pillR);
  g.fillStyle = bg;
  g.beginPath();
  g.arc(0, 0, pillR, 0, Math.PI * 2);
  g.fill();
  g.restore();

  g.font = `italic 500 ${titlePx.toFixed(2)}px ${CAPTION_FONT_STACK}`;
  g.fillStyle = SEPIA(dark, 0.94 * fade);
  g.fillText(title, x, y);

  // Crisp delicate hairline divider
  const ruleW = Math.min(200, Math.max(76, tw * 0.62));
  g.strokeStyle = SEPIA(dark, 0.36 * fade);
  g.lineWidth = 0.75;
  g.beginPath();
  g.moveTo(x - ruleW * 0.5, y + 6);
  g.lineTo(x + ruleW * 0.5, y + 6);
  g.stroke();

  g.font = `italic ${detailPx.toFixed(2)}px ${CAPTION_FONT_STACK}`;
  g.fillStyle = SEPIA(dark, 0.8 * fade);
  g.fillText(detail, x, y + 21);
  g.restore();
}

// ---------------------------------------------------------------------------
// 3x HiDPI PRE-BAKED WATERCOLOR SPRITE BANK (Matches Flower Art Quality!)
// ---------------------------------------------------------------------------

interface CameoSpriteBank {
  drcBottle: { canvas: HTMLCanvasElement; w: number; h: number };
  drcGlass: { canvas: HTMLCanvasElement; w: number; h: number };
  selosseBottle: { canvas: HTMLCanvasElement; w: number; h: number };
  selosseFlute: { canvas: HTMLCanvasElement; w: number; h: number };
  tangoCouple: { canvas: HTMLCanvasElement; w: number; h: number };
  tangoSkirt: { canvas: HTMLCanvasElement; w: number; h: number };
  yogaFigure: { canvas: HTMLCanvasElement; w: number; h: number };
  copperPan: { canvas: HTMLCanvasElement; w: number; h: number };
  atlasMap: { canvas: HTMLCanvasElement; w: number; h: number };
  brassCompass: { canvas: HTMLCanvasElement; w: number; h: number };
  wineColor: RGB;
}

/**
 * 1. FULL-LENGTH GRAND CRU BOTTLE (DRC / Giacomo Conterno Monfortino / Raveneau Les Clos)
 * Painted at 3x HiDPI with full punt, sloped Burgundian shoulders, layered dark glass
 * washes, crimson/gold wax seal, ornate parchment label, sepia cross-hatching & gouache gleam!
 */
function bakeFullGrandCruBottle(terroir: TerroirName, dark: boolean) {
  const { canvas, g, cssW, cssH } = makeHiDpi(48, 128);
  if (!g) return { canvas, w: cssW, h: cssH };

  const cx = cssW * 0.5;
  const bot = cssH - 8;
  const isWhite = terroir === 'chablis';
  const glassMid: RGB = isWhite ? { r: 108, g: 126, b: 68 } : { r: 44, g: 68, b: 48 };
  const glassDeep: RGB = isWhite ? { r: 62, g: 76, b: 36 } : { r: 22, g: 38, b: 28 };
  const sealCol: RGB =
    terroir === 'chablis'
      ? PIGMENTS.ochre
      : terroir === 'piedmont'
        ? PIGMENTS.plum
        : PIGMENTS.crimson;

  const traceFullBottle = () => {
    g.beginPath();
    g.moveTo(cx - 15.5, bot);
    g.lineTo(cx - 15.5, bot - 54);
    // Signature graceful Burgundian sloped shoulders
    g.bezierCurveTo(cx - 15.5, bot - 76, cx - 6.2, bot - 82, cx - 5.4, bot - 96);
    g.lineTo(cx - 5.4, bot - 114);
    // Bottle lip ring
    g.lineTo(cx - 6.4, bot - 114.5);
    g.lineTo(cx - 6.4, bot - 117.5);
    g.lineTo(cx + 6.4, bot - 117.5);
    g.lineTo(cx + 6.4, bot - 114.5);
    g.lineTo(cx + 5.4, bot - 114);
    g.lineTo(cx + 5.4, bot - 96);
    g.bezierCurveTo(cx + 6.2, bot - 82, cx + 15.5, bot - 76, cx + 15.5, bot - 54);
    g.lineTo(cx + 15.5, bot);
    // Authentic arched punt base
    g.quadraticCurveTo(cx, bot + 4.2, cx - 15.5, bot);
    g.closePath();
  };

  // Multi-glaze translucent bottle glass
  const grad = g.createLinearGradient(cx - 16, bot - 50, cx + 16, bot - 50);
  grad.addColorStop(0, rgba(glassDeep, 0.92, dark));
  grad.addColorStop(0.28, rgba(glassMid, 0.84, dark));
  grad.addColorStop(0.56, rgba(lighten(glassMid, 0.24), 0.72, dark));
  grad.addColorStop(0.84, rgba(glassMid, 0.84, dark));
  grad.addColorStop(1, rgba(glassDeep, 0.94, dark));
  traceFullBottle();
  g.fillStyle = grad;
  g.fill();

  // Subtle dark punt shadow inside bottom glass
  g.fillStyle = rgba(glassDeep, 0.45, dark);
  g.beginPath();
  g.ellipse(cx, bot - 2, 11, 4.5, 0, Math.PI, Math.PI * 2);
  g.fill();

  // Tall wax/foil capsule seal (signature DRC deep crimson!)
  const capGrad = g.createLinearGradient(cx - 6, bot - 118, cx + 6, bot - 96);
  capGrad.addColorStop(0, rgba(lighten(sealCol, 0.14), 0.94, dark));
  capGrad.addColorStop(0.55, rgba(sealCol, 0.92, dark));
  capGrad.addColorStop(1, rgba(darken(sealCol, 0.28), 0.94, dark));
  g.fillStyle = capGrad;
  g.beginPath();
  g.roundRect(cx - 6.2, bot - 117.5, 12.4, 21, 1.5);
  g.fill();
  g.strokeStyle = SEPIA(dark, 0.42);
  g.lineWidth = 0.7;
  g.stroke();

  // Ornate parchment Grand Cru Domaine Label (DRC style cream-ivory with burgundy typography!)
  const lx = cx - 13.6;
  const ly = bot - 55;
  const lw = 27.2;
  const lh = 35;
  g.fillStyle = dark ? 'rgba(246, 239, 222, 0.92)' : 'rgba(253, 248, 234, 0.96)';
  g.strokeStyle = SEPIA(dark, 0.36);
  g.lineWidth = 0.7;
  g.beginPath();
  g.roundRect(lx, ly, lw, lh, 1.4);
  g.fill();
  g.stroke();

  // Inner archival double-border frame on label
  g.strokeStyle = rgba(sealCol, 0.42, dark);
  g.lineWidth = 0.5;
  g.strokeRect(lx + 2, ly + 2, lw - 4, lh - 4);

  // Miniature Domaine crest & red Romanée-Conti title band
  g.fillStyle = rgba(sealCol, 0.85, dark);
  g.beginPath();
  g.arc(cx, ly + 7.5, 2.2, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = rgba(sealCol, 0.75, dark);
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(cx - 8.5, ly + 13.5);
  g.lineTo(cx + 8.5, ly + 13.5);
  g.stroke();

  // Delicate serif lines + vintage mark
  g.strokeStyle = SEPIA(dark, 0.48);
  g.lineWidth = 0.65;
  g.beginPath();
  g.moveTo(cx - 6.5, ly + 18.5);
  g.lineTo(cx + 6.5, ly + 18.5);
  g.moveTo(cx - 8.5, ly + 22.5);
  g.lineTo(cx + 8.5, ly + 22.5);
  g.moveTo(cx - 5, ly + 26.5);
  g.lineTo(cx + 5, ly + 26.5);
  g.stroke();

  // Tiny gold monopole seal at bottom of label
  g.fillStyle = rgba(PIGMENTS.ochre, 0.75, dark);
  g.beginPath();
  g.arc(cx, ly + 30.5, 1.5, 0, Math.PI * 2);
  g.fill();

  // Luminous cream gouache glass reflection sweeping up the shoulder & neck
  g.strokeStyle = dark ? 'rgba(244, 248, 255, 0.38)' : 'rgba(255, 253, 246, 0.65)';
  g.lineWidth = 2.0;
  g.beginPath();
  g.moveTo(cx - 10.5, bot - 6);
  g.lineTo(cx - 10.5, bot - 54);
  g.bezierCurveTo(cx - 10.2, bot - 72, cx - 4.4, bot - 78, cx - 3.2, bot - 94);
  g.stroke();

  // Fine right-side sepia cross-hatching for volumetric Renaissance depth
  g.strokeStyle = SEPIA(dark, 0.24);
  g.lineWidth = 0.55;
  for (let i = 0; i < 6; i++) {
    const hy = bot - 10 - i * 7;
    g.beginPath();
    g.moveTo(cx + 10.5, hy);
    g.lineTo(cx + 14.5, hy - 2.5);
    g.stroke();
  }

  // Crisp sepia ink contour
  traceFullBottle();
  g.strokeStyle = SEPIA(dark, 0.52);
  g.lineWidth = 0.95;
  g.stroke();

  return { canvas, w: cssW, h: cssH };
}

/**
 * Ultra-fine Zalto / Burgundy Grand Cru crystal balloon glass (3x HiDPI)
 */
function bakeBurgundyCrystalGlass(dark: boolean) {
  const { canvas, g, cssW, cssH } = makeHiDpi(54, 84);
  if (!g) return { canvas, w: cssW, h: cssH };
  const cx = cssW * 0.5;
  const bot = cssH - 6;
  const bowlBot = bot - 28;

  // Translucent glass shimmer wash
  const gg = g.createLinearGradient(cx - 18, bowlBot - 22, cx + 18, bowlBot - 22);
  gg.addColorStop(0, dark ? 'rgba(225, 236, 252, 0.14)' : 'rgba(255, 253, 248, 0.45)');
  gg.addColorStop(0.5, dark ? 'rgba(225, 236, 252, 0.04)' : 'rgba(255, 253, 248, 0.12)');
  gg.addColorStop(1, dark ? 'rgba(225, 236, 252, 0.12)' : 'rgba(220, 212, 198, 0.22)');
  g.fillStyle = gg;
  g.beginPath();
  g.moveTo(cx - 11.5, bowlBot - 40);
  g.bezierCurveTo(cx - 21.5, bowlBot - 24, cx - 20.5, bowlBot - 2, cx, bowlBot + 1);
  g.bezierCurveTo(cx + 20.5, bowlBot - 2, cx + 21.5, bowlBot - 24, cx + 11.5, bowlBot - 40);
  g.closePath();
  g.fill();

  // Crisp sepia crystal contour
  g.strokeStyle = SEPIA(dark, 0.56);
  g.lineWidth = 0.95;
  g.beginPath();
  g.ellipse(cx, bowlBot - 40, 11.5, 2.6, 0, 0, Math.PI * 2);
  g.stroke();

  g.beginPath();
  g.moveTo(cx - 11.5, bowlBot - 40);
  g.bezierCurveTo(cx - 21.5, bowlBot - 24, cx - 20.5, bowlBot - 2, cx, bowlBot + 1);
  g.bezierCurveTo(cx + 20.5, bowlBot - 2, cx + 21.5, bowlBot - 24, cx + 11.5, bowlBot - 40);
  g.stroke();

  // Whisper-slender hand-blown stem & foot
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(cx, bowlBot + 1);
  g.lineTo(cx, bot - 1);
  g.stroke();
  g.lineWidth = 0.95;
  g.beginPath();
  g.ellipse(cx, bot - 0.5, 13.5, 2.8, 0, 0, Math.PI * 2);
  g.stroke();

  // Luminous crystal reflection arc
  g.strokeStyle = dark ? 'rgba(248, 252, 255, 0.45)' : 'rgba(255, 255, 252, 0.85)';
  g.lineWidth = 1.35;
  g.beginPath();
  g.moveTo(cx - 13.5, bowlBot - 28);
  g.quadraticCurveTo(cx - 15.5, bowlBot - 14, cx - 9, bowlBot - 5);
  g.stroke();

  return { canvas, w: cssW, h: cssH };
}

/**
 * 2. FULL-LENGTH JACQUES SELOSSE CHAMPAGNE BOTTLE (Complete from Punt to Gold-Foiled Neck!)
 */
function bakeFullSelosseBottle(dark: boolean) {
  const { canvas, g, cssW, cssH } = makeHiDpi(52, 134);
  if (!g) return { canvas, w: cssW, h: cssH };

  const cx = cssW * 0.5;
  const bot = cssH - 8;
  const champMid: RGB = { r: 58, g: 88, b: 56 };
  const champDeep: RGB = { r: 28, g: 46, b: 30 };

  const traceBottle = () => {
    g.beginPath();
    g.moveTo(cx - 16.5, bot);
    g.lineTo(cx - 16.5, bot - 48);
    // Broad sculpted Champagne shoulders tapering to tall gold neck
    g.bezierCurveTo(cx - 16.5, bot - 76, cx - 7, bot - 86, cx - 5.6, bot - 108);
    g.lineTo(cx - 5.8, bot - 122);
    g.lineTo(cx + 5.8, bot - 122);
    g.lineTo(cx + 5.6, bot - 108);
    g.bezierCurveTo(cx + 7, bot - 86, cx + 16.5, bot - 76, cx + 16.5, bot - 48);
    g.lineTo(cx + 16.5, bot);
    g.quadraticCurveTo(cx, bot + 4.8, cx - 16.5, bot);
    g.closePath();
  };

  const bGrad = g.createLinearGradient(cx - 17, bot - 50, cx + 17, bot - 50);
  bGrad.addColorStop(0, rgba(champDeep, 0.92, dark));
  bGrad.addColorStop(0.3, rgba(champMid, 0.86, dark));
  bGrad.addColorStop(0.58, rgba(lighten(champMid, 0.22), 0.74, dark));
  bGrad.addColorStop(0.85, rgba(champMid, 0.86, dark));
  bGrad.addColorStop(1, rgba(champDeep, 0.94, dark));
  traceBottle();
  g.fillStyle = bGrad;
  g.fill();

  // Deep champagne punt shadow
  g.fillStyle = rgba(champDeep, 0.5, dark);
  g.beginPath();
  g.ellipse(cx, bot - 2, 11.5, 5, 0, Math.PI, Math.PI * 2);
  g.fill();

  // Iconic Champagne burnished gold-foil neck hood
  const foil = g.createLinearGradient(cx - 9, bot - 122, cx + 9, bot - 84);
  foil.addColorStop(0, rgba(PIGMENTS.buttercup, 0.95, dark));
  foil.addColorStop(0.42, rgba(PIGMENTS.sunflower, 0.94, dark));
  foil.addColorStop(0.78, rgba(PIGMENTS.ochre, 0.94, dark));
  foil.addColorStop(1, rgba(darken(PIGMENTS.ochre, 0.22), 0.94, dark));
  g.fillStyle = foil;
  g.beginPath();
  g.moveTo(cx - 5.9, bot - 122);
  g.lineTo(cx + 5.9, bot - 122);
  g.lineTo(cx + 9.2, bot - 84);
  g.quadraticCurveTo(cx, bot - 79.5, cx - 9.2, bot - 84);
  g.closePath();
  g.fill();

  // Gold-foil collar band & subtle highlight
  g.strokeStyle = SEPIA(dark, 0.4);
  g.lineWidth = 0.7;
  g.stroke();
  g.strokeStyle = 'rgba(255, 253, 240, 0.58)';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(cx - 3.2, bot - 119);
  g.lineTo(cx - 4.8, bot - 86);
  g.stroke();

  // Ornate Jacques Selosse Avize parchment label with gilded medallion
  const lx = cx - 14;
  const ly = bot - 54;
  const lw = 28;
  const lh = 34;
  g.fillStyle = dark ? 'rgba(248, 242, 224, 0.92)' : 'rgba(255, 250, 236, 0.96)';
  g.strokeStyle = rgba(PIGMENTS.ochre, 0.72, dark);
  g.lineWidth = 0.9;
  g.beginPath();
  g.roundRect(lx, ly, lw, lh, 2);
  g.fill();
  g.stroke();

  // Gilded sun-cartouche & fine script lines
  g.fillStyle = rgba(PIGMENTS.sunflower, 0.92, dark);
  g.strokeStyle = rgba(PIGMENTS.ochre, 0.78, dark);
  g.lineWidth = 0.6;
  g.beginPath();
  g.arc(cx, ly + 8.5, 3.2, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  g.strokeStyle = SEPIA(dark, 0.52);
  g.lineWidth = 0.85;
  g.beginPath();
  g.moveTo(cx - 9, ly + 15.5);
  g.lineTo(cx + 9, ly + 15.5);
  g.stroke();
  g.lineWidth = 0.6;
  g.beginPath();
  g.moveTo(cx - 6.5, ly + 20);
  g.lineTo(cx + 6.5, ly + 20);
  g.moveTo(cx - 8, ly + 24);
  g.lineTo(cx + 8, ly + 24);
  g.moveTo(cx - 5, ly + 28);
  g.lineTo(cx + 5, ly + 28);
  g.stroke();

  // Vertical glass gleam & hatching
  g.strokeStyle = dark ? 'rgba(250, 252, 255, 0.36)' : 'rgba(255, 253, 246, 0.64)';
  g.lineWidth = 2.0;
  g.beginPath();
  g.moveTo(cx - 11.2, bot - 7);
  g.lineTo(cx - 11.2, bot - 50);
  g.quadraticCurveTo(cx - 10.6, bot - 66, cx - 7, bot - 78);
  g.stroke();

  traceBottle();
  g.strokeStyle = SEPIA(dark, 0.52);
  g.lineWidth = 0.95;
  g.stroke();

  return { canvas, w: cssW, h: cssH };
}

/** Crystal Champagne tulip glass (the connoisseur Selosse glass!) */
function bakeChampagneTulip(dark: boolean) {
  const { canvas, g, cssW, cssH } = makeHiDpi(38, 86);
  if (!g) return { canvas, w: cssW, h: cssH };
  const cx = cssW * 0.5;
  const bot = cssH - 6;
  const bowlBot = bot - 28;
  const bowlTop = bowlBot - 44;

  // Golden Selosse Champagne liquid inside tulip
  const lg = g.createLinearGradient(cx, bowlTop + 10, cx, bowlBot);
  lg.addColorStop(0, rgba(PIGMENTS.buttercup, 0.64, dark));
  lg.addColorStop(0.55, rgba(PIGMENTS.sunflower, 0.72, dark));
  lg.addColorStop(1, rgba(PIGMENTS.ochre, 0.78, dark));
  g.fillStyle = lg;
  g.beginPath();
  g.moveTo(cx - 8.5, bowlTop + 12);
  g.lineTo(cx + 8.5, bowlTop + 12);
  g.bezierCurveTo(cx + 9.2, bowlBot - 8, cx + 4.5, bowlBot, cx, bowlBot);
  g.bezierCurveTo(cx - 4.5, bowlBot, cx - 9.2, bowlBot - 8, cx - 8.5, bowlTop + 12);
  g.closePath();
  g.fill();

  // Tulip glass outline, stem & base
  g.strokeStyle = SEPIA(dark, 0.56);
  g.lineWidth = 0.92;
  g.beginPath();
  g.ellipse(cx, bowlTop, 6.8, 1.8, 0, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.moveTo(cx - 6.8, bowlTop);
  g.bezierCurveTo(cx - 10.5, bowlTop + 18, cx - 8.5, bowlBot - 4, cx, bowlBot);
  g.bezierCurveTo(cx + 8.5, bowlBot - 4, cx + 10.5, bowlTop + 18, cx + 6.8, bowlTop);
  g.stroke();
  g.beginPath();
  g.moveTo(cx, bowlBot);
  g.lineTo(cx, bot - 1);
  g.stroke();
  g.beginPath();
  g.ellipse(cx, bot - 0.5, 9.8, 2.2, 0, 0, Math.PI * 2);
  g.stroke();

  g.strokeStyle = dark ? 'rgba(255, 255, 248, 0.48)' : 'rgba(255, 255, 252, 0.82)';
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(cx - 5.2, bowlTop + 6);
  g.quadraticCurveTo(cx - 6.8, bowlTop + 22, cx - 4.2, bowlBot - 8);
  g.stroke();

  return { canvas, w: cssW, h: cssH };
}

/**
 * 3. COUPLE ARGENTINE TANGO (3x HiDPI Multi-Glaze Watercolor — Leader + Follower + Flowing Silk Skirt!)
 */
function bakeTangoSprites(dark: boolean) {
  // Base dancing couple in intimate embrace (abrazo)
  const base = makeHiDpi(108, 128);
  const g = base.g;
  if (g) {
    const cx = 54;
    const bot = 116;

    // Soft rose-gold Buenos Aires lamplight watercolor glow behind the dancers
    const lamp = g.createRadialGradient(cx, 54, 6, cx, 54, 50);
    lamp.addColorStop(0, rgba(PIGMENTS.rose, dark ? 0.22 : 0.18, dark));
    lamp.addColorStop(0.55, rgba(PIGMENTS.apricot, dark ? 0.1 : 0.1, dark));
    lamp.addColorStop(1, rgba(PIGMENTS.rose, 0, dark));
    g.fillStyle = lamp;
    g.beginPath();
    g.arc(cx, 54, 50, 0, Math.PI * 2);
    g.fill();

    // --- LEADER (Left-back, tailored midnight-indigo & charcoal watercolor suit) ---
    const suitMid: RGB = dark ? { r: 162, g: 184, b: 220 } : { r: 46, g: 52, b: 74 };
    const suitDeep: RGB = dark ? { r: 118, g: 142, b: 186 } : { r: 28, g: 32, b: 48 };

    // Leader's legs in a crisp tango lunge (caminata)
    g.strokeStyle = rgba(suitDeep, 0.88, dark);
    g.lineWidth = 5.4;
    g.beginPath();
    g.moveTo(cx - 9, 68);
    g.quadraticCurveTo(cx - 13, 90, cx - 22, bot - 2);
    g.moveTo(cx - 3, 68);
    g.quadraticCurveTo(cx - 2, 90, cx - 6, bot - 1);
    g.stroke();

    // Leader's tapered tailored jacket torso
    const sg = g.createLinearGradient(cx - 20, 34, cx + 2, 70);
    sg.addColorStop(0, rgba(suitDeep, 0.9, dark));
    sg.addColorStop(0.55, rgba(suitMid, 0.84, dark));
    sg.addColorStop(1, rgba(suitDeep, 0.9, dark));
    g.fillStyle = sg;
    g.beginPath();
    g.moveTo(cx - 17, 37);
    g.quadraticCurveTo(cx - 6, 32, cx + 1, 38);
    g.lineTo(cx - 1, 70);
    g.lineTo(cx - 15, 70);
    g.closePath();
    g.fill();
    g.strokeStyle = SEPIA(dark, 0.42);
    g.lineWidth = 0.75;
    g.stroke();

    // Crisp ivory shirt collar glint
    g.fillStyle = dark ? 'rgba(248, 246, 240, 0.85)' : 'rgba(255, 252, 246, 0.92)';
    g.beginPath();
    g.moveTo(cx - 8, 35);
    g.lineTo(cx - 4, 42);
    g.lineTo(cx - 2, 35);
    g.closePath();
    g.fill();

    // Leader's head leaning tenderly close in el abrazo
    g.fillStyle = rgba(suitDeep, 0.9, dark);
    g.beginPath();
    g.ellipse(cx - 6.5, 24.5, 6.2, 7.2, 0.18, 0, Math.PI * 2);
    g.fill();

    // Leader's outstretched hand holding partner's hand gracefully in air
    g.strokeStyle = rgba(suitMid, 0.86, dark);
    g.lineWidth = 3.2;
    g.beginPath();
    g.moveTo(cx - 16, 40);
    g.quadraticCurveTo(cx - 28, 42, cx - 31, 30);
    g.stroke();

    // --- FOLLOWER (Right-front, arching gracefully in a crimson-garnet silk gown!) ---
    const skinTone: RGB = dark ? { r: 238, g: 204, b: 184 } : { r: 218, g: 174, b: 148 };
    const dressMid = PIGMENTS.crimson;
    const dressDeep = PIGMENTS.plum;

    // Follower's graceful legs with signature Argentine Tango *ocho / gancho* heel kick!
    g.strokeStyle = rgba(skinTone, 0.9, dark);
    g.lineWidth = 3.4;
    g.beginPath();
    // Standing leg en pointe
    g.moveTo(cx + 8, 76);
    g.quadraticCurveTo(cx + 10, 96, cx + 6, bot - 1);
    // Expressive bent tango leg sweeping backward!
    g.moveTo(cx + 12, 76);
    g.quadraticCurveTo(cx + 22, 88, cx + 19, 102);
    g.quadraticCurveTo(cx + 26, 98, cx + 32, 92);
    g.stroke();

    // Tiny crimson tango heels
    g.fillStyle = rgba(dressMid, 0.94, dark);
    g.beginPath();
    g.ellipse(cx + 6.5, bot - 0.5, 3.6, 1.8, 0.1, 0, Math.PI * 2);
    g.ellipse(cx + 33, 91.5, 3.6, 1.8, -0.5, 0, Math.PI * 2);
    g.fill();

    // Follower's sculpted crimson silk bodice arching elegantly back
    const dg = g.createLinearGradient(cx - 2, 38, cx + 18, 72);
    dg.addColorStop(0, rgba(lighten(dressMid, 0.18), 0.9, dark));
    dg.addColorStop(0.55, rgba(dressMid, 0.92, dark));
    dg.addColorStop(1, rgba(dressDeep, 0.92, dark));
    g.fillStyle = dg;
    g.beginPath();
    g.moveTo(cx + 1, 41);
    g.quadraticCurveTo(cx + 12, 42, cx + 15, 52);
    g.quadraticCurveTo(cx + 13, 64, cx + 15, 72);
    g.lineTo(cx + 1, 72);
    g.quadraticCurveTo(cx + 3, 56, cx + 1, 41);
    g.closePath();
    g.fill();
    g.strokeStyle = SEPIA(dark, 0.4);
    g.lineWidth = 0.7;
    g.stroke();

    // Follower's graceful bare shoulders & arms embracing partner + joining leader's raised hand
    g.strokeStyle = rgba(skinTone, 0.92, dark);
    g.lineWidth = 2.6;
    g.beginPath();
    // Arm draped around leader's shoulder
    g.moveTo(cx + 6, 42);
    g.quadraticCurveTo(cx - 1, 35, cx - 10, 38);
    // Extended graceful hand meeting leader's lead hand
    g.moveTo(cx + 10, 44);
    g.quadraticCurveTo(cx - 8, 49, cx - 30, 30);
    g.stroke();

    // Follower's head tilted in serene tango poise + swept dark chignon bun with tiny crimson rose!
    g.fillStyle = rgba(skinTone, 0.94, dark);
    g.beginPath();
    g.ellipse(cx + 9.5, 29.5, 5.2, 6.2, -0.25, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = rgba(suitDeep, 0.92, dark);
    g.beginPath();
    g.arc(cx + 11.5, 27.5, 5.2, -Math.PI * 0.9, Math.PI * 0.35);
    g.fill();
    g.beginPath();
    g.arc(cx + 17.2, 29.5, 3.6, 0, Math.PI * 2); // chignon hair bun
    g.fill();

    // Tiny vivid crimson tango rose tucked into her hair bun!
    g.fillStyle = rgba(PIGMENTS.vermilion, 0.95, dark);
    g.beginPath();
    g.arc(cx + 15.2, 26.8, 2.5, 0, Math.PI * 2);
    g.fill();

    // Leader's dark right hand resting gently on her crimson waist (el abrazo!)
    g.fillStyle = rgba(suitDeep, 0.85, dark);
    g.beginPath();
    g.ellipse(cx + 11, 56, 4.2, 2.2, 0.2, 0, Math.PI * 2);
    g.fill();
  }

  // Separate animated multi-glaze billowing crimson silk skirt layer (swirls dynamically!)
  const skirt = makeHiDpi(88, 66);
  const sg = skirt.g;
  if (sg) {
    // Anchor around top-left waist (26, 8) so rotating slightly creates lush silk billowing!
    const wx = 26;
    const wy = 8;

    // Outer translucent vermilion-rose silk veil (wet watercolor bleed!)
    const s1 = sg.createRadialGradient(wx + 12, wy + 22, 4, wx + 18, wy + 24, 48);
    s1.addColorStop(0, rgba(PIGMENTS.crimson, 0.78, dark));
    s1.addColorStop(0.55, rgba(PIGMENTS.vermilion, 0.56, dark));
    s1.addColorStop(0.88, rgba(PIGMENTS.rose, 0.34, dark));
    s1.addColorStop(1, rgba(PIGMENTS.rose, 0, dark));
    sg.fillStyle = s1;
    sg.beginPath();
    sg.moveTo(wx - 7, wy);
    sg.bezierCurveTo(wx - 14, wy + 20, wx - 10, wy + 46, wx + 6, wy + 52);
    sg.bezierCurveTo(wx + 24, wy + 56, wx + 46, wy + 44, wx + 54, wy + 26);
    sg.bezierCurveTo(wx + 42, wy + 18, wx + 20, wy + 10, wx + 8, wy);
    sg.closePath();
    sg.fill();

    // Rich inner ruby-garnet pleated skirt body
    const s2 = sg.createLinearGradient(wx - 6, wy, wx + 42, wy + 44);
    s2.addColorStop(0, rgba(PIGMENTS.plum, 0.84, dark));
    s2.addColorStop(0.45, rgba(PIGMENTS.crimson, 0.86, dark));
    s2.addColorStop(1, rgba(lighten(PIGMENTS.crimson, 0.24), 0.72, dark));
    sg.fillStyle = s2;
    sg.beginPath();
    sg.moveTo(wx - 6, wy);
    sg.bezierCurveTo(wx - 10, wy + 20, wx - 4, wy + 40, wx + 10, wy + 44);
    sg.quadraticCurveTo(wx + 24, wy + 34, wx + 36, wy + 38);
    sg.bezierCurveTo(wx + 44, wy + 32, wx + 46, wy + 22, wx + 40, wy + 16);
    sg.quadraticCurveTo(wx + 22, wy + 10, wx + 7, wy);
    sg.closePath();
    sg.fill();

    // Fine Renaissance sepia ink silk fold lines & gold-cream highlight
    sg.strokeStyle = SEPIA(dark, 0.34);
    sg.lineWidth = 0.7;
    sg.beginPath();
    sg.moveTo(wx - 1, wy + 2);
    sg.quadraticCurveTo(wx + 4, wy + 24, wx + 12, wy + 42);
    sg.moveTo(wx + 3, wy + 2);
    sg.quadraticCurveTo(wx + 16, wy + 20, wx + 32, wy + 34);
    sg.moveTo(wx + 6, wy + 2);
    sg.quadraticCurveTo(wx + 24, wy + 16, wx + 44, wy + 26);
    sg.stroke();

    sg.strokeStyle = dark ? 'rgba(255, 240, 232, 0.34)' : 'rgba(255, 248, 238, 0.56)';
    sg.lineWidth = 1.2;
    sg.beginPath();
    sg.moveTo(wx + 4, wy + 5);
    sg.quadraticCurveTo(wx + 18, wy + 16, wx + 34, wy + 22);
    sg.stroke();
  }

  return {
    tangoCouple: { canvas: base.canvas, w: base.cssW, h: base.cssH },
    tangoSkirt: { canvas: skirt.canvas, w: skirt.cssW, h: skirt.cssH },
  };
}

/**
 * 3.5 HOT YOGA — SCULPTED 3x HiDPI WATERCOLOR NATARAJASANA (Standing Bow Pulling Pose)
 * Richly shaded plum-terracotta watercolor attire, sculpted anatomy, swept ponytail &
 * luminous golden-hour rim light matching the craft of our Tango & Grand Cru studies!
 */
function bakeYogaNatarajasanaSprite(dark: boolean) {
  const { canvas, g, cssW, cssH } = makeHiDpi(124, 124);
  if (!g) return { canvas, w: cssW, h: cssH };

  const cx = 62;
  const bot = 110;
  const skinMid: RGB = dark ? { r: 238, g: 204, b: 180 } : { r: 214, g: 168, b: 140 };
  const skinDeep: RGB = dark ? { r: 196, g: 158, b: 136 } : { r: 168, g: 120, b: 96 };
  const attireMid: RGB = dark ? PIGMENTS.lavender : PIGMENTS.plum;
  const attireDeep: RGB = dark ? PIGMENTS.amethyst : darken(PIGMENTS.plum, 0.34);
  const hairCol: RGB = dark ? { r: 198, g: 182, b: 168 } : { r: 44, g: 34, b: 30 };

  // Subtle plum watercolor yoga mat shadow line grounded cleanly
  g.strokeStyle = rgba(attireMid, dark ? 0.38 : 0.32, dark);
  g.lineWidth = 2.2;
  g.beginPath();
  g.moveTo(cx - 28, bot + 1);
  g.lineTo(cx + 28, bot + 1);
  g.stroke();

  // Key anatomical anchors for authentic Bikram Standing Bow Pulling Pose (Natarajasana)
  const hipX = cx - 4;
  const hipY = 66;
  const footX = cx - 6;
  const footY = bot;
  const chestX = cx - 22;
  const chestY = 47;
  const headX = cx - 28;
  const headY = 34;
  const reachX = cx - 54;
  const reachY = 31;
  const kneeBackX = cx + 22;
  const kneeBackY = 58;
  const liftFootX = cx + 32;
  const liftFootY = 21;

  // --- Sculpted Standing Leg (tapered watercolor thigh + calf + poised bare foot) ---
  const legG = g.createLinearGradient(hipX - 5, hipY, hipX + 5, footY);
  legG.addColorStop(0, rgba(attireMid, 0.92, dark));
  legG.addColorStop(0.58, rgba(attireDeep, 0.88, dark));
  legG.addColorStop(0.85, rgba(skinMid, 0.92, dark));
  legG.addColorStop(1, rgba(skinDeep, 0.92, dark));
  g.fillStyle = legG;
  g.beginPath();
  g.moveTo(hipX - 5.2, hipY);
  g.quadraticCurveTo(hipX - 5.8, hipY + 20, footX - 2.6, footY - 4);
  g.lineTo(footX - 6.5, footY);
  g.lineTo(footX + 3.2, footY);
  g.lineTo(footX + 2.5, footY - 6);
  g.quadraticCurveTo(hipX + 4.4, hipY + 18, hipX + 4.8, hipY);
  g.closePath();
  g.fill();
  g.strokeStyle = SEPIA(dark, 0.34);
  g.lineWidth = 0.65;
  g.stroke();

  // --- Arched Back Leg sweeping dramatically up into the standing bow! ---
  const backLegG = g.createLinearGradient(hipX, hipY, liftFootX, liftFootY);
  backLegG.addColorStop(0, rgba(attireMid, 0.92, dark));
  backLegG.addColorStop(0.45, rgba(attireDeep, 0.86, dark));
  backLegG.addColorStop(0.7, rgba(skinMid, 0.94, dark));
  backLegG.addColorStop(1, rgba(skinDeep, 0.92, dark));
  g.fillStyle = backLegG;
  g.beginPath();
  g.moveTo(hipX + 1, hipY - 4.5);
  g.quadraticCurveTo(kneeBackX - 2, kneeBackY - 7, liftFootX - 3.2, liftFootY + 1);
  g.lineTo(liftFootX + 2.8, liftFootY - 4.5);
  g.lineTo(liftFootX + 3.2, liftFootY + 4);
  g.quadraticCurveTo(kneeBackX + 5, kneeBackY + 4, hipX + 3, hipY + 4.5);
  g.closePath();
  g.fill();
  g.strokeStyle = SEPIA(dark, 0.34);
  g.lineWidth = 0.65;
  g.stroke();

  // --- Sculpted Arched Torso (layered plum watercolor top + subtle warm gouache back rim!) ---
  const torsoG = g.createLinearGradient(chestX, chestY - 6, hipX + 4, hipY + 4);
  torsoG.addColorStop(0, rgba(lighten(attireMid, 0.16), 0.92, dark));
  torsoG.addColorStop(0.55, rgba(attireMid, 0.92, dark));
  torsoG.addColorStop(1, rgba(attireDeep, 0.92, dark));
  g.fillStyle = torsoG;
  g.beginPath();
  g.moveTo(hipX - 4.5, hipY + 1);
  g.quadraticCurveTo(cx - 15, 58, chestX - 2, chestY - 4);
  g.quadraticCurveTo(chestX + 5, chestY - 7, chestX + 7, chestY + 2);
  g.quadraticCurveTo(cx - 6, 56, hipX + 4.5, hipY - 2);
  g.closePath();
  g.fill();
  g.strokeStyle = SEPIA(dark, 0.36);
  g.lineWidth = 0.7;
  g.stroke();

  // --- Forward Reaching Arm (tapered watercolor skin, poised fingers level with eye!) ---
  g.strokeStyle = rgba(skinMid, 0.94, dark);
  g.lineWidth = 3.2;
  g.beginPath();
  g.moveTo(chestX - 1, chestY - 1);
  g.quadraticCurveTo(chestX - 16, chestY - 9, reachX, reachY);
  g.stroke();
  g.strokeStyle = SEPIA(dark, 0.32);
  g.lineWidth = 0.6;
  g.stroke();

  // --- Rear Arm sweeping gracefully behind to hold the inside ankle of the lifted foot! ---
  g.strokeStyle = rgba(skinDeep, 0.92, dark);
  g.lineWidth = 2.8;
  g.beginPath();
  g.moveTo(chestX + 5, chestY);
  g.quadraticCurveTo(cx + 6, 36, liftFootX - 1.5, liftFootY + 3.5);
  g.stroke();
  g.strokeStyle = SEPIA(dark, 0.3);
  g.lineWidth = 0.55;
  g.stroke();

  // --- Poised Head & Flowing Watercolor Ponytail sweeping back with the bow curve ---
  g.fillStyle = rgba(skinMid, 0.95, dark);
  g.beginPath();
  g.ellipse(headX, headY, 5.4, 6.2, -0.25, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = SEPIA(dark, 0.34);
  g.lineWidth = 0.6;
  g.stroke();

  g.fillStyle = rgba(hairCol, 0.9, dark);
  g.beginPath();
  g.arc(headX + 1.5, headY - 1.5, 5.2, -Math.PI * 0.85, Math.PI * 0.25);
  g.fill();
  // Graceful flowing ponytail ribbon trailing back
  g.strokeStyle = rgba(hairCol, 0.84, dark);
  g.lineWidth = 2.8;
  g.beginPath();
  g.moveTo(headX + 5, headY - 1);
  g.quadraticCurveTo(headX + 14, headY - 6, headX + 20, headY + 2);
  g.stroke();

  // Warm golden sunlit gouache highlight along the upper curve of the bow!
  g.strokeStyle = dark ? 'rgba(255, 240, 200, 0.36)' : 'rgba(255, 250, 232, 0.68)';
  g.lineWidth = 1.25;
  g.beginPath();
  g.moveTo(chestX, chestY - 3.5);
  g.quadraticCurveTo(cx - 10, 52, hipX - 2, hipY - 3);
  g.stroke();

  return { canvas, w: cssW, h: cssH };
}

/**
 * 4. HAMMERED FRENCH MAUVIEL COPPER SAUTÉ PAN (3x HiDPI Multi-Glaze)
 */
function bakeCopperPan(dark: boolean) {
  const { canvas, g, cssW, cssH } = makeHiDpi(120, 66);
  if (!g) return { canvas, w: cssW, h: cssH };

  const px = 44;
  const py = 42;

  // Riveted dark cast-iron French handle sweeping gracefully right
  const iron: RGB = dark ? { r: 168, g: 176, b: 192 } : { r: 58, g: 52, b: 48 };
  g.strokeStyle = rgba(iron, 0.9, dark);
  g.lineWidth = 4.2;
  g.beginPath();
  g.moveTo(px + 25, py - 10);
  g.quadraticCurveTo(px + 48, py - 18, px + 66, py - 24);
  g.stroke();
  g.strokeStyle = SEPIA(dark, 0.5);
  g.lineWidth = 0.85;
  g.stroke();
  // Hanging eyelet loop
  g.beginPath();
  g.arc(px + 68, py - 25, 2.8, 0, Math.PI * 2);
  g.stroke();

  // Rich multi-glaze burnished French copper pan body
  const cop = g.createLinearGradient(px - 28, py, px + 28, py);
  cop.addColorStop(0, rgba(darken(PIGMENTS.tangerine, 0.3), 0.94, dark));
  cop.addColorStop(0.24, rgba(PIGMENTS.tangerine, 0.92, dark));
  cop.addColorStop(0.48, rgba(PIGMENTS.apricot, 0.95, dark));
  cop.addColorStop(0.75, rgba(PIGMENTS.vermilion, 0.9, dark));
  cop.addColorStop(1, rgba(darken(PIGMENTS.vermilion, 0.36), 0.94, dark));
  g.fillStyle = cop;
  g.beginPath();
  g.moveTo(px - 27, py - 14);
  g.bezierCurveTo(px - 26, py + 8, px - 14, py + 15, px, py + 15.5);
  g.bezierCurveTo(px + 14, py + 15, px + 26, py + 8, px + 27, py - 14);
  g.closePath();
  g.fill();

  // Subtle hammered copper light facets
  g.fillStyle = dark ? 'rgba(255, 240, 214, 0.25)' : 'rgba(255, 248, 232, 0.45)';
  for (const [dx, dy, r] of [
    [-12, -3, 3.2],
    [-4, 4, 2.8],
    [7, -1, 2.5],
    [-14, 5, 2.2],
  ] as const) {
    g.beginPath();
    g.ellipse(px + dx, py + dy, r, r * 0.65, -0.2, 0, Math.PI * 2);
    g.fill();
  }

  // Tin-lined rim + bubbling golden beurre noisette glaze inside
  g.fillStyle = dark ? 'rgba(228, 224, 214, 0.8)' : 'rgba(245, 239, 226, 0.95)';
  g.beginPath();
  g.ellipse(px, py - 14, 27, 6.2, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = rgba(PIGMENTS.ochre, 0.68, dark);
  g.beginPath();
  g.ellipse(px, py - 13.4, 22.5, 4.4, 0, 0, Math.PI * 2);
  g.fill();

  // Two brass rivets + crisp sepia ink outline
  g.fillStyle = rgba(PIGMENTS.sunflower, 0.92, dark);
  g.beginPath();
  g.arc(px + 22, py - 8, 1.5, 0, Math.PI * 2);
  g.arc(px + 22, py - 4, 1.5, 0, Math.PI * 2);
  g.fill();

  g.strokeStyle = SEPIA(dark, 0.56);
  g.lineWidth = 0.95;
  g.beginPath();
  g.ellipse(px, py - 14, 27, 6.2, 0, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.moveTo(px - 27, py - 14);
  g.bezierCurveTo(px - 26, py + 8, px - 14, py + 15, px, py + 15.5);
  g.bezierCurveTo(px + 14, py + 15, px + 26, py + 8, px + 27, py - 14);
  g.stroke();

  return { canvas, w: cssW, h: cssH };
}

/**
 * 5. ILLUMINATED GRAND CRU VELLUM ATLAS & GILDED BRASS COMPASS (3x HiDPI)
 */
function bakeTravelSprites(dark: boolean) {
  const map = makeHiDpi(132, 82);
  const mg = map.g;
  if (mg) {
    // Deckled Renaissance vellum scroll with translucent watercolor terrain washes
    const pCol = dark ? 'rgba(228, 220, 200, 0.24)' : 'rgba(246, 236, 212, 0.74)';
    const pShade = dark ? 'rgba(196, 188, 168, 0.2)' : 'rgba(232, 218, 190, 0.68)';

    // Three accordion folds
    mg.strokeStyle = SEPIA(dark, 0.42);
    mg.lineWidth = 0.8;
    const panels = [
      { pts: [14, 18, 48, 12, 48, 66, 14, 72], fill: pCol },
      { pts: [48, 12, 84, 18, 84, 72, 48, 66], fill: pShade },
      { pts: [84, 18, 118, 12, 118, 66, 84, 72], fill: pCol },
    ];
    for (const p of panels) {
      mg.fillStyle = p.fill;
      mg.beginPath();
      mg.moveTo(p.pts[0], p.pts[1]);
      mg.lineTo(p.pts[2], p.pts[3]);
      mg.lineTo(p.pts[4], p.pts[5]);
      mg.lineTo(p.pts[6], p.pts[7]);
      mg.closePath();
      mg.fill();
      mg.stroke();
    }

    // Watercolor vineyard hills of Côte d'Or (sage/gold) & Piedmont Alps (cerulean/lavender)
    mg.fillStyle = rgba(GARDEN_GREENS[1], dark ? 0.28 : 0.24, dark);
    mg.beginPath();
    mg.ellipse(42, 44, 18, 11, -0.15, 0, Math.PI * 2);
    mg.fill();
    mg.fillStyle = rgba(PIGMENTS.ochre, dark ? 0.24 : 0.22, dark);
    mg.beginPath();
    mg.ellipse(72, 48, 16, 10, 0.2, 0, Math.PI * 2);
    mg.fill();
    mg.fillStyle = rgba(PIGMENTS.cerulean, dark ? 0.24 : 0.2, dark);
    mg.beginPath();
    mg.ellipse(100, 34, 13, 12, -0.3, 0, Math.PI * 2);
    mg.fill();

    // Fine Renaissance engraved mountain ridge ticks (Alps between Burgundy & Piedmont!)
    mg.strokeStyle = SEPIA(dark, 0.34);
    mg.lineWidth = 0.65;
    for (const [mx, my] of [
      [78, 30],
      [84, 27],
      [90, 31],
      [34, 34],
      [40, 32],
    ] as const) {
      mg.beginPath();
      mg.moveTo(mx - 4, my + 3);
      mg.lineTo(mx, my - 3);
      mg.lineTo(mx + 4, my + 3);
      mg.stroke();
    }
  }

  const compass = makeHiDpi(56, 56);
  const cg = compass.g;
  if (cg) {
    const cx = 28;
    const cy = 28;
    // Brass hanging ring at top
    cg.strokeStyle = rgba(PIGMENTS.ochre, 0.9, dark);
    cg.lineWidth = 2.0;
    cg.beginPath();
    cg.arc(cx, 6.5, 4.2, 0, Math.PI * 2);
    cg.stroke();

    // Gilded antique brass bezel
    const bg = cg.createRadialGradient(cx - 5, cy - 5, 3, cx, cy, 20);
    bg.addColorStop(0, rgba(PIGMENTS.buttercup, 0.95, dark));
    bg.addColorStop(0.6, rgba(PIGMENTS.ochre, 0.92, dark));
    bg.addColorStop(1, rgba(darken(PIGMENTS.ochre, 0.35), 0.95, dark));
    cg.fillStyle = bg;
    cg.beginPath();
    cg.arc(cx, cy, 19, 0, Math.PI * 2);
    cg.fill();
    cg.strokeStyle = SEPIA(dark, 0.56);
    cg.lineWidth = 0.95;
    cg.stroke();

    // Ivory dial with ornate 8-point Renaissance rose
    cg.fillStyle = dark ? 'rgba(246, 240, 224, 0.94)' : 'rgba(254, 250, 238, 0.97)';
    cg.beginPath();
    cg.arc(cx, cy, 15, 0, Math.PI * 2);
    cg.fill();
    cg.strokeStyle = SEPIA(dark, 0.36);
    cg.lineWidth = 0.65;
    cg.stroke();

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r0 = i % 2 === 0 ? 9 : 11.5;
      cg.beginPath();
      cg.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      cg.lineTo(cx + Math.cos(a) * 14.5, cy + Math.sin(a) * 14.5);
      cg.stroke();
    }
  }

  return {
    atlasMap: { canvas: map.canvas, w: map.cssW, h: map.cssH },
    brassCompass: { canvas: compass.canvas, w: compass.cssW, h: compass.cssH },
  };
}

function createCameoSpriteBank(terroir: TerroirName, dark: boolean): CameoSpriteBank {
  const tango = bakeTangoSprites(dark);
  const travel = bakeTravelSprites(dark);
  const wineColor = terroir === 'chablis' ? PIGMENTS.buttercup : PIGMENTS.crimson;

  return {
    drcBottle: bakeFullGrandCruBottle(terroir, dark),
    drcGlass: bakeBurgundyCrystalGlass(dark),
    selosseBottle: bakeFullSelosseBottle(dark),
    selosseFlute: bakeChampagneTulip(dark),
    tangoCouple: tango.tangoCouple,
    tangoSkirt: tango.tangoSkirt,
    yogaFigure: bakeYogaNatarajasanaSprite(dark),
    copperPan: bakeCopperPan(dark),
    atlasMap: travel.atlasMap,
    brassCompass: travel.brassCompass,
    wineColor,
  };
}

// ---------------------------------------------------------------------------
// LIVE ANIMATED RENDERERS (Multi-Glaze 3x Sprites + Fluid 60/120 FPS Action!)
// ---------------------------------------------------------------------------

/**
 * 1. GRAND CRU POUR (DRC / Giacomo Conterno Monfortino / François Raveneau Les Clos)
 * Act I (0..1.3s): sepia ink underdrawing sketches bottle & glass.
 * Act II (0.9..2.5s): 3x HiDPI bottle & crystal glass brush in progressively with watercolor.
 * Act III (2.4s+): bottle smoothly tilts and pours a live glowing wine ribbon that swirls!
 */
function renderGrandCruPour(
  g: CanvasRenderingContext2D,
  bank: CameoSpriteBank,
  caption: ActivityCaptionEntry,
  age: number,
  fade: number,
  dark: boolean,
  still: boolean,
): void {
  const wineColor = caption.wineColor ?? bank.wineColor;
  const paintP = still ? 1 : Math.max(0, Math.min(1, (age - 0.85) / 1.65));
  const motionAge = still ? 4.4 : Math.max(0, age - 2.35);

  // Poised slightly upright while painting, then tilts smoothly to pour!
  const pourPhase = Math.max(0, Math.min(1, motionAge / 2.0));
  const easePour = pourPhase * pourPhase * (3 - 2 * pourPhase);
  const pourActive = motionAge > 0.55 && motionAge < 7.6;
  const fillLevel = Math.min(1, Math.max(0.14, (motionAge - 0.5) / 4.2));
  const bottleTilt = 0.16 + easePour * 1.0 + (motionAge > 0 ? Math.sin(motionAge * 0.9) * 0.03 : 0);

  g.save();
  g.globalAlpha = fade;

  if (!still) {
    drawActivityUnderdrawing(g, 'drc-pour', age, fade, dark);
  }

  // Soft sunlit wine-cellar watercolor aura (shifts ruby Pinot/Nebbiolo ↔ pale-gold Chardonnay!)
  const aura = g.createRadialGradient(0, 0, 6, 0, 0, 74);
  aura.addColorStop(0, rgba(wineColor, (dark ? 0.13 : 0.11) * paintP, dark));
  aura.addColorStop(0.65, rgba(PIGMENTS.ochre, (dark ? 0.06 : 0.06) * paintP, dark));
  aura.addColorStop(1, rgba(wineColor, 0, dark));
  g.fillStyle = aura;
  g.beginPath();
  g.arc(0, 0, 74, 0, Math.PI * 2);
  g.fill();

  // Right: Zalto Burgundy Crystal Glass receiving the pour!
  const gx = 30;
  const gy = 8;
  const bowlBot = gy + 11;

  if (paintP > 0.35) {
    const wineVis = Math.min(1, (paintP - 0.35) / 0.65);
    const swirl = motionAge > 0 ? Math.sin(motionAge * 2.2) * 2.1 : 0;
    const wineH = 5 + fillLevel * 15;
    const halfW = 10.2 + fillLevel * 7.0;
    const wg = g.createRadialGradient(gx - 2, bowlBot - wineH * 0.5, 2, gx, bowlBot - wineH * 0.5, 19);
    wg.addColorStop(0, rgba(lighten(wineColor, 0.24), (dark ? 0.85 : 0.82) * wineVis, dark));
    wg.addColorStop(0.62, rgba(wineColor, (dark ? 0.84 : 0.84) * wineVis, dark));
    wg.addColorStop(1, rgba(darken(wineColor, 0.3), (dark ? 0.88 : 0.86) * wineVis, dark));
    g.fillStyle = wg;
    g.beginPath();
    g.moveTo(gx - halfW, bowlBot - wineH + swirl);
    g.quadraticCurveTo(gx, bowlBot - wineH + 2.5 - swirl * 0.5, gx + halfW, bowlBot - wineH - swirl);
    g.bezierCurveTo(gx + halfW * 0.95, bowlBot - 3, gx + 5, bowlBot + 1, gx, bowlBot + 1);
    g.bezierCurveTo(gx - 5, bowlBot + 1, gx - halfW * 0.95, bowlBot - 3, gx - halfW, bowlBot - wineH + swirl);
    g.closePath();
    g.fill();

    g.fillStyle = rgba(lighten(wineColor, 0.36), 0.52 * wineVis, dark);
    g.beginPath();
    g.ellipse(gx, bowlBot - wineH, halfW * 0.98, 2.4, swirl * 0.02, 0, Math.PI * 2);
    g.fill();
  }

  // Paint in 3x HiDPI crystal glass progressively!
  drawBrushedSprite(
    g,
    bank.drcGlass.canvas,
    gx - bank.drcGlass.w * 0.5,
    gy - bank.drcGlass.h * 0.5,
    bank.drcGlass.w,
    bank.drcGlass.h,
    paintP,
  );

  // Left: FULL-LENGTH 3x HiDPI DRC / Roumier / Conterno / Raveneau bottle brushing in & tilting!
  const bx = -28;
  const by = -4;
  g.save();
  g.translate(bx, by);
  g.rotate(bottleTilt);
  drawBrushedSprite(
    g,
    bank.drcBottle.canvas,
    -bank.drcBottle.w * 0.5,
    -bank.drcBottle.h * 0.56,
    bank.drcBottle.w,
    bank.drcBottle.h,
    paintP,
  );
  g.restore();

  const neckDist = bank.drcBottle.h * 0.5;
  const lipX = bx + Math.sin(bottleTilt) * neckDist;
  const lipY = by - Math.cos(bottleTilt) * neckDist;
  const wineH = 5 + fillLevel * 15;

  if (pourActive && easePour > 0.55) {
    const streamAlpha =
      Math.min(1, (motionAge - 0.55) / 0.55) *
      (motionAge > 6.8 ? Math.max(0, (7.6 - motionAge) / 0.8) : 1);
    const shimmer = Math.sin(motionAge * 9) * 1.1;
    const pg = g.createLinearGradient(lipX, lipY, gx - 2, bowlBot - wineH);
    pg.addColorStop(0, rgba(lighten(wineColor, 0.25), 0.88 * streamAlpha, dark));
    pg.addColorStop(0.55, rgba(wineColor, 0.82 * streamAlpha, dark));
    pg.addColorStop(1, rgba(lighten(wineColor, 0.18), 0.72 * streamAlpha, dark));
    g.strokeStyle = pg;
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(lipX, lipY);
    g.quadraticCurveTo(
      (lipX + gx) * 0.5 + 8 + shimmer,
      lipY + 12,
      gx - 1,
      bowlBot - wineH + 1,
    );
    g.stroke();

    g.strokeStyle = `rgba(255, 250, 240, ${0.48 * streamAlpha})`;
    g.lineWidth = 0.85;
    g.beginPath();
    g.moveTo(lipX, lipY + 2);
    g.quadraticCurveTo((lipX + gx) * 0.5 + 7, lipY + 12, gx - 1, bowlBot - wineH);
    g.stroke();

    const rip = (motionAge * 2.2) % 1;
    g.strokeStyle = rgba(lighten(wineColor, 0.4), Math.sin(rip * Math.PI) * 0.65 * streamAlpha, dark);
    g.lineWidth = 0.75;
    g.beginPath();
    g.ellipse(gx - 1, bowlBot - wineH, 2 + rip * 9, 0.8 + rip * 2, 0, 0, Math.PI * 2);
    g.stroke();
  }

  const capFade = still ? fade : fade * Math.min(1, Math.max(0, (age - 1.4) / 1.0));
  drawStudyPlateCaption(g, caption.title, caption.detail, 2, 64, capFade, dark);
  g.restore();
}

/**
 * 2. JACQUES SELOSSE CHAMPAGNE POP & GOLDEN SPILL
 * Sketches & paints full-length bottle & tulip first (0..2.4s), THEN pops the cork & spills gold fizz!
 */
function renderSelossePop(
  g: CanvasRenderingContext2D,
  bank: CameoSpriteBank,
  caption: ActivityCaptionEntry,
  age: number,
  fade: number,
  dark: boolean,
  still: boolean,
): void {
  const paintP = still ? 1 : Math.max(0, Math.min(1, (age - 0.85) / 1.6));
  const motionAge = still ? 3.2 : Math.max(0, age - 2.45);
  const popT = motionAge;
  const recoil = popT > 0 && popT < 0.55 ? Math.sin((popT / 0.55) * Math.PI) * 4.5 : 0;

  g.save();
  g.globalAlpha = fade;

  if (!still) {
    drawActivityUnderdrawing(g, 'selosse-pop', age, fade, dark);
  }

  const glow = g.createRadialGradient(12, -16, 4, 12, -16, 76);
  glow.addColorStop(0, rgba(PIGMENTS.buttercup, (dark ? 0.16 : 0.2) * paintP, dark));
  glow.addColorStop(0.6, rgba(PIGMENTS.apricot, (dark ? 0.08 : 0.09) * paintP, dark));
  glow.addColorStop(1, rgba(PIGMENTS.buttercup, 0, dark));
  g.fillStyle = glow;
  g.beginPath();
  g.arc(12, -16, 76, 0, Math.PI * 2);
  g.fill();

  const fx = 42;
  const fy = 12;
  drawBrushedSprite(
    g,
    bank.selosseFlute.canvas,
    fx - bank.selosseFlute.w * 0.5,
    fy - bank.selosseFlute.h * 0.5,
    bank.selosseFlute.w,
    bank.selosseFlute.h,
    paintP,
  );

  const bx = -22 - recoil * 0.8;
  const by = 6 + recoil * 0.6;
  const tilt = 0.56;
  g.save();
  g.translate(bx, by);
  g.rotate(tilt);
  drawBrushedSprite(
    g,
    bank.selosseBottle.canvas,
    -bank.selosseBottle.w * 0.5,
    -bank.selosseBottle.h * 0.56,
    bank.selosseBottle.w,
    bank.selosseBottle.h,
    paintP,
  );
  g.restore();

  const neckLen = bank.selosseBottle.h * 0.51;
  const mx = bx + Math.sin(tilt) * neckLen;
  const my = by - Math.cos(tilt) * neckLen;

  if (popT <= 0.01) {
    if (paintP > 0.55) {
      const ca = Math.min(1, (paintP - 0.55) / 0.45);
      g.save();
      g.globalAlpha = ca * fade;
      g.translate(mx + Math.sin(tilt) * 4, my - Math.cos(tilt) * 4);
      g.rotate(tilt);
      g.fillStyle = rgba(PIGMENTS.ochre, 0.86, dark);
      g.strokeStyle = SEPIA(dark, 0.55);
      g.lineWidth = 0.85;
      g.beginPath();
      g.roundRect(-5, -5, 10, 7.5, 2.8);
      g.fill();
      g.stroke();
      g.restore();
    }
  } else {
    const ct = Math.min(2.6, popT);
    const corkFade = ct > 1.85 ? Math.max(0, 1 - (ct - 1.85) / 0.75) : 1;
    const cx = mx + ct * 28;
    const cy = my - ct * 42 + ct * ct * 15;
    g.save();
    g.globalAlpha = corkFade * fade;
    g.translate(cx, cy);
    g.rotate(tilt + ct * 4.2);
    g.fillStyle = rgba(PIGMENTS.ochre, 0.9, dark);
    g.strokeStyle = SEPIA(dark, 0.56);
    g.lineWidth = 0.85;
    g.beginPath();
    g.roundRect(-5.2, -4, 10.4, 7.8, 3);
    g.fill();
    g.stroke();
    g.restore();

    const spill = Math.min(1, popT / 1.4);
    const arcs = [
      { vx: 38, vy: -38, col: PIGMENTS.buttercup, w: 3.4 },
      { vx: 52, vy: -22, col: PIGMENTS.sunflower, w: 2.5 },
      { vx: 26, vy: -48, col: PIGMENTS.ivory, w: 2.2 },
    ];
    for (let i = 0; i < arcs.length; i++) {
      const ar = arcs[i];
      const wave = Math.sin(popT * 4.2 + i * 1.9) * 3.5;
      g.strokeStyle = rgba(ar.col, (dark ? 0.62 : 0.56) * fade, dark);
      g.lineWidth = ar.w;
      g.beginPath();
      g.moveTo(mx, my);
      g.quadraticCurveTo(
        mx + (ar.vx * 0.55) * spill,
        my + (ar.vy * 0.92 + wave) * spill,
        mx + (ar.vx + wave) * spill,
        my + (ar.vy + 34 * spill) * spill,
      );
      g.stroke();
    }

    const foamR = (6 + Math.sin(popT * 6) * 1.5) * spill;
    const fg = g.createRadialGradient(mx + 3, my - 3, 1, mx + 3, my - 3, foamR * 1.9);
    fg.addColorStop(0, dark ? 'rgba(255, 250, 232, 0.72)' : 'rgba(255, 252, 240, 0.92)');
    fg.addColorStop(0.6, rgba(PIGMENTS.buttercup, 0.45, dark));
    fg.addColorStop(1, rgba(PIGMENTS.buttercup, 0, dark));
    g.fillStyle = fg;
    g.beginPath();
    g.arc(mx + 3, my - 3, foamR * 1.9, 0, Math.PI * 2);
    g.fill();

    for (let b = 0; b < 18; b++) {
      const cyc = (popT * 0.78 + b * 0.14) % 1.45;
      const p = cyc / 1.45;
      const bx2 = mx + (14 + (b % 6) * 8) * p + Math.sin(b * 2.1 + popT * 2) * 5 * p;
      const by2 = my - 46 * p + 52 * p * p;
      const ba = Math.sin(p * Math.PI) * 0.85 * fade;
      const br = (1.3 + (b % 3) * 0.8) * (1 - p * 0.3);
      g.fillStyle = rgba(PIGMENTS.buttercup, ba * 0.65, dark);
      g.strokeStyle = GOLD_INK(dark, ba);
      g.lineWidth = 0.7;
      g.beginPath();
      g.arc(bx2, by2, br, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
  }

  const capFade = still ? fade : fade * Math.min(1, Math.max(0, (age - 1.4) / 1.0));
  drawStudyPlateCaption(g, caption.title, caption.detail, 8, 68, capFade, dark);
  g.restore();
}

/**
 * 3. COUPLE ARGENTINE TANGO (Sketches & paints couple + crimson silk first → THEN begins to dance!)
 */
function renderCoupleTango(
  g: CanvasRenderingContext2D,
  bank: CameoSpriteBank,
  caption: ActivityCaptionEntry,
  age: number,
  fade: number,
  dark: boolean,
  still: boolean,
): void {
  const paintP = still ? 1 : Math.max(0, Math.min(1, (age - 0.85) / 1.65));
  const motionAge = still ? 4.4 : Math.max(0, age - 2.35);
  const motionBlend = still ? 1 : Math.min(1, motionAge / 1.0);

  const sway = Math.sin(motionAge * 1.35) * motionBlend;
  const dip = (0.5 - 0.5 * Math.cos(motionAge * 1.35 * 0.5)) * motionBlend;
  const lean = sway * 0.075;
  const shiftX = sway * 5.5;
  const shiftY = dip * 3.5;

  g.save();
  g.globalAlpha = fade;

  if (!still) {
    drawActivityUnderdrawing(g, 'couple-tango', age, fade, dark);
  }

  g.save();
  g.translate(shiftX, shiftY - 4);
  g.rotate(lean);

  drawBrushedSprite(
    g,
    bank.tangoCouple.canvas,
    -bank.tangoCouple.w * 0.5,
    -bank.tangoCouple.h * 0.5,
    bank.tangoCouple.w,
    bank.tangoCouple.h,
    paintP,
  );

  // Billowing crimson silk gown paints in right after the couple, then swirls fluidly!
  const skirtPaintP = still ? 1 : Math.max(0, Math.min(1, (age - 1.25) / 1.35));
  const skirtSway = Math.sin(motionAge * 1.35 - 0.65) * 0.16 * motionBlend;
  const skirtFlare = 0.96 + Math.abs(sway) * 0.12;
  g.save();
  g.translate(10, 6);
  g.rotate(skirtSway);
  g.scale(skirtFlare, 1);
  drawBrushedSprite(g, bank.tangoSkirt.canvas, -26, -8, bank.tangoSkirt.w, bank.tangoSkirt.h, skirtPaintP);
  g.restore();

  if (motionAge > 0.2) {
    for (let p = 0; p < 3; p++) {
      const cyc = (motionAge * 0.35 + p * 0.33) % 1;
      const pa = Math.sin(cyc * Math.PI) * 0.62 * fade * motionBlend;
      const px = 22 + cyc * 24 + Math.sin(motionAge * 2 + p) * 5;
      const py = 24 - cyc * 16 + Math.cos(motionAge * 1.5 + p) * 6;
      g.save();
      g.translate(px, py);
      g.rotate(motionAge * 1.2 + p * 2);
      g.fillStyle = rgba(PIGMENTS.crimson, pa, dark);
      g.beginPath();
      g.ellipse(0, 0, 3.6, 2.0, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }
  g.restore();

  const capFade = still ? fade : fade * Math.min(1, Math.max(0, (age - 1.4) / 1.0));
  drawStudyPlateCaption(g, caption.title, caption.detail, 0, 66, capFade, dark);
  g.restore();
}

/**
 * 4. HOT YOGA — BIKRAM 26 & 2 (Sketches & brushes in watercolor first → THEN breathes & deepens bow!)
 */
function renderYogaNatarajasana(
  g: CanvasRenderingContext2D,
  bank: CameoSpriteBank,
  caption: ActivityCaptionEntry,
  age: number,
  fade: number,
  dark: boolean,
  still: boolean,
): void {
  const paintP = still ? 1 : Math.max(0, Math.min(1, (age - 0.85) / 1.65));
  const motionAge = still ? 4.4 : Math.max(0, age - 2.35);
  const motionBlend = still ? 1 : Math.min(1, motionAge / 1.0);
  const breath = (0.5 - 0.5 * Math.cos(motionAge * 0.72)) * motionBlend;
  const easeB = breath * breath * (3 - 2 * breath);

  g.save();
  g.globalAlpha = fade;

  if (!still) {
    drawActivityUnderdrawing(g, 'yoga-natarajasana', age, fade, dark);
  }

  const auraR = 50 + easeB * 14;
  const aura = g.createRadialGradient(-2, -6, 6, -2, -6, auraR);
  aura.addColorStop(
    0,
    rgba(PIGMENTS.sunflower, (dark ? 0.28 : 0.32) * (0.7 + easeB * 0.35) * paintP, dark),
  );
  aura.addColorStop(0.45, rgba(PIGMENTS.apricot, (dark ? 0.16 : 0.2) * paintP, dark));
  aura.addColorStop(0.78, rgba(PIGMENTS.coral, (dark ? 0.08 : 0.1) * paintP, dark));
  aura.addColorStop(1, rgba(PIGMENTS.coral, 0, dark));
  g.fillStyle = aura;
  g.beginPath();
  g.arc(-2, -6, auraR, 0, Math.PI * 2);
  g.fill();

  if (motionAge > 0.1) {
    for (let r = 0; r < 2; r++) {
      const rp = (motionAge * 0.22 + r * 0.5) % 1;
      g.strokeStyle = GOLD_INK(dark, Math.sin(rp * Math.PI) * 0.36 * motionBlend);
      g.lineWidth = 0.8;
      g.setLineDash([3, 5]);
      g.beginPath();
      g.arc(-2, -6, 28 + rp * 30, -Math.PI * 0.92, -Math.PI * 0.08);
      g.stroke();
      g.setLineDash([]);
    }
  }

  g.save();
  g.translate(-4, 48);
  g.rotate(-0.04 - easeB * 0.09);
  g.scale(1 + easeB * 0.025, 1 + easeB * 0.025);
  drawBrushedSprite(
    g,
    bank.yogaFigure.canvas,
    -bank.yogaFigure.w * 0.5 + 4,
    -bank.yogaFigure.h + 14,
    bank.yogaFigure.w,
    bank.yogaFigure.h,
    paintP,
  );
  g.restore();

  if (motionAge > 0.1) {
    for (let h = 0; h < 4; h++) {
      const hp = (motionAge * 0.34 + h * 0.25) % 1;
      const hx = -28 + h * 18 + Math.sin(motionAge * 1.5 + h * 1.8) * 4;
      const hy = 34 - hp * 64;
      g.strokeStyle = rgba(PIGMENTS.apricot, Math.sin(hp * Math.PI) * 0.34 * motionBlend, dark);
      g.lineWidth = 1.0;
      g.beginPath();
      g.moveTo(hx, hy + 10);
      g.quadraticCurveTo(hx + 3.5, hy + 5, hx - 1, hy);
      g.stroke();
    }
  }

  const capFade = still ? fade : fade * Math.min(1, Math.max(0, (age - 1.4) / 1.0));
  drawStudyPlateCaption(g, caption.title, caption.detail, -2, 64, capFade, dark);
  g.restore();
}

/**
 * 5. HAUTE CUISINE — ITALIAN & FRENCH GASTRONOMY (Sketches & brushes copper first → THEN tosses!)
 */
function renderCulinarySaute(
  g: CanvasRenderingContext2D,
  bank: CameoSpriteBank,
  caption: ActivityCaptionEntry,
  age: number,
  fade: number,
  dark: boolean,
  still: boolean,
): void {
  const paintP = still ? 1 : Math.max(0, Math.min(1, (age - 0.85) / 1.55));
  const motionAge = still ? 4.4 : Math.max(0, age - 2.35);
  const cyc = motionAge > 0 ? (motionAge % 3.0) / 3.0 : 0;
  const toss = motionAge > 0 && cyc < 0.24 ? Math.sin((cyc / 0.24) * Math.PI) : 0;
  const tilt = -0.05 - toss * 0.2;
  const lift = -toss * 7;

  g.save();
  g.globalAlpha = fade;

  if (!still) {
    drawActivityUnderdrawing(g, 'culinary-saute', age, fade, dark);
  }

  const aura = g.createRadialGradient(-8, 0, 4, -8, 0, 62);
  aura.addColorStop(0, rgba(PIGMENTS.apricot, (dark ? 0.14 : 0.16) * paintP, dark));
  aura.addColorStop(1, rgba(PIGMENTS.apricot, 0, dark));
  g.fillStyle = aura;
  g.beginPath();
  g.arc(-8, 0, 62, 0, Math.PI * 2);
  g.fill();

  g.save();
  g.translate(4, 16 + lift);
  g.rotate(tilt);
  drawBrushedSprite(
    g,
    bank.copperPan.canvas,
    -bank.copperPan.w * 0.5,
    -bank.copperPan.h * 0.5,
    bank.copperPan.w,
    bank.copperPan.h,
    paintP,
  );
  g.restore();

  if (motionAge > 0.05) {
    const items = [
      { col: PIGMENTS.sunflower, rx: 4.5, ry: 2.8 },
      { col: PIGMENTS.vermilion, rx: 4.8, ry: 1.1 },
      { col: GARDEN_GREENS[0], rx: 4.2, ry: 1.5 },
      { col: PIGMENTS.ochre, rx: 3.6, ry: 2.6 },
      { col: PIGMENTS.vermilion, rx: 4.4, ry: 1.0 },
      { col: PIGMENTS.buttercup, rx: 2.4, ry: 2.4 },
      { col: GARDEN_GREENS[1], rx: 3.8, ry: 1.6 },
    ];
    for (let k = 0; k < items.length; k++) {
      const p = Math.min(1, Math.max(0, (cyc - k * 0.025) / 0.62));
      if (p <= 0.01 || p >= 0.99) continue;
      const it = items[k];
      const ix = -30 + k * 6.5 + Math.sin(k * 2.1) * 5 + p * 8;
      const iy = 6 - Math.sin(p * Math.PI) * (32 + (k % 3) * 11);
      g.save();
      g.translate(ix, iy);
      g.rotate(p * 4.5 + k);
      g.fillStyle = rgba(it.col, Math.sin(p * Math.PI) * 0.92, dark);
      g.beginPath();
      g.ellipse(0, 0, it.rx, it.ry, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    for (let s = 0; s < 4; s++) {
      const sp = (motionAge * 0.34 + s * 0.25) % 1;
      const sa = Math.sin(sp * Math.PI) * (dark ? 0.36 : 0.3);
      const ox = -26 + s * 10;
      const rise = sp * 46;
      const sway = Math.sin(motionAge * 1.9 + s * 2.2) * 6 * sp;
      g.strokeStyle = dark ? `rgba(235, 240, 250, ${sa})` : `rgba(116, 100, 84, ${sa})`;
      g.lineWidth = 1.6 - sp * 0.7;
      g.beginPath();
      g.moveTo(ox, 2 - rise * 0.1);
      g.quadraticCurveTo(ox + sway + (s % 2 === 0 ? 5 : -5), 2 - rise * 0.55, ox + sway, 2 - rise);
      g.stroke();
    }
  }

  const capFade = still ? fade : fade * Math.min(1, Math.max(0, (age - 1.4) / 1.0));
  drawStudyPlateCaption(g, caption.title, caption.detail, 0, 58, capFade, dark);
  g.restore();
}

/**
 * 6. ROUTE DES GRANDS CRUS — ILLUMINATED ATLAS & COMPASS (Paints map & brass first → THEN traces route!)
 */
function renderTravelGrandCru(
  g: CanvasRenderingContext2D,
  bank: CameoSpriteBank,
  caption: ActivityCaptionEntry,
  age: number,
  fade: number,
  dark: boolean,
  still: boolean,
): void {
  const paintP = still ? 1 : Math.max(0, Math.min(1, (age - 0.85) / 1.55));
  const motionAge = still ? 4.4 : Math.max(0, age - 2.3);
  const routeP = Math.min(1, motionAge / 3.4);
  const settle = Math.exp(-motionAge * 0.65);
  const needleA =
    motionAge > 0
      ? 0.65 + Math.sin(motionAge * 2.6) * 0.5 * settle + Math.sin(motionAge * 0.9) * 0.04
      : 0.25;

  g.save();
  g.globalAlpha = fade;

  if (!still) {
    drawActivityUnderdrawing(g, 'travel-grand-cru', age, fade, dark);
  }

  drawBrushedSprite(
    g,
    bank.atlasMap.canvas,
    -bank.atlasMap.w * 0.5,
    -bank.atlasMap.h * 0.5 - 2,
    bank.atlasMap.w,
    bank.atlasMap.h,
    paintP,
  );

  if (routeP > 0.01) {
    g.save();
    g.beginPath();
    g.rect(-56, -42, routeP * 112, 82);
    g.clip();
    g.strokeStyle = rgba(PIGMENTS.crimson, 0.76, dark);
    g.lineWidth = 1.3;
    g.setLineDash([3.2, 3.2]);
    g.beginPath();
    g.moveTo(-42, 8);
    g.bezierCurveTo(-18, -18, 12, 14, 46, -10);
    g.stroke();
    g.restore();

    const pins = [
      { t: 0.08, x: -42, y: 8 },
      { t: 0.42, x: -6, y: -4 },
      { t: 0.72, x: 20, y: 3 },
      { t: 0.94, x: 46, y: -10 },
    ];
    for (const pin of pins) {
      if (routeP < pin.t) continue;
      const sp = Math.min(1, (routeP - pin.t) / 0.14);
      g.fillStyle = rgba(PIGMENTS.sunflower, 0.94 * sp, dark);
      g.strokeStyle = SEPIA(dark, 0.52 * sp);
      g.lineWidth = 0.8;
      g.beginPath();
      g.arc(pin.x, pin.y, 3.0 * sp, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
  }

  const kx = 36;
  const ky = 16;
  drawBrushedSprite(
    g,
    bank.brassCompass.canvas,
    kx - bank.brassCompass.w * 0.5,
    ky - bank.brassCompass.h * 0.5,
    bank.brassCompass.w,
    bank.brassCompass.h,
    paintP,
  );

  if (paintP > 0.55) {
    const na = Math.min(1, (paintP - 0.55) / 0.45);
    g.save();
    g.globalAlpha *= na;
    g.translate(kx, ky);
    g.rotate(needleA);
    g.fillStyle = rgba(PIGMENTS.crimson, 0.9, dark);
    g.beginPath();
    g.moveTo(0, -11.5);
    g.lineTo(2.6, 0);
    g.lineTo(-2.6, 0);
    g.closePath();
    g.fill();
    g.fillStyle = SEPIA(dark, 0.68);
    g.beginPath();
    g.moveTo(0, 11.5);
    g.lineTo(2.2, 0);
    g.lineTo(-2.2, 0);
    g.closePath();
    g.fill();
    g.fillStyle = rgba(PIGMENTS.sunflower, 0.96, dark);
    g.beginPath();
    g.arc(0, 0, 1.8, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  const capFade = still ? fade : fade * Math.min(1, Math.max(0, (age - 1.4) / 1.0));
  drawStudyPlateCaption(g, caption.title, caption.detail, 0, 60, capFade, dark);
  g.restore();
}

// ---------------------------------------------------------------------------
// MULTI-ACTIVITY ENSEMBLE DIRECTOR (2–3 Simultaneous Living Scenes!)
// ---------------------------------------------------------------------------

interface CaptionDeck {
  items: ActivityCaptionEntry[];
  idx: number;
}

interface ActiveCameoSlot {
  active: boolean;
  kind: ActionCameoKind;
  caption: ActivityCaptionEntry;
  x: number;
  y: number;
  scale: number;
  age: number;
  duration: number;
  cooldown: number;
  phase: number;
}

export interface MultiCameoDirector {
  bank: CameoSpriteBank;
  decks: Record<ActionCameoKind, CaptionDeck>;
  slots: ActiveCameoSlot[];
  queue: ActionCameoKind[];
  queueIdx: number;
}

function makeDeck(
  source: ActivityCaptionEntry[],
  rng: () => number,
  still: boolean,
): CaptionDeck {
  const items = source.slice();
  if (!still && items.length > 1) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
  }
  return { items, idx: 0 };
}

function drawNextCaption(
  decks: Record<ActionCameoKind, CaptionDeck>,
  kind: ActionCameoKind,
): ActivityCaptionEntry {
  const deck = decks[kind];
  const entry = deck.items[deck.idx % deck.items.length];
  deck.idx += 1;
  return entry;
}

function buildEnsembleQueue(terroir: TerroirName, isFooter: boolean): ActionCameoKind[] {
  if (terroir === 'champagne') {
    return isFooter
      ? ['selosse-pop', 'couple-tango', 'culinary-saute', 'drc-pour', 'yoga-natarajasana', 'travel-grand-cru']
      : ['drc-pour', 'yoga-natarajasana', 'travel-grand-cru', 'selosse-pop', 'couple-tango', 'culinary-saute'];
  }
  if (terroir === 'piedmont') {
    return isFooter
      ? ['drc-pour', 'culinary-saute', 'couple-tango', 'travel-grand-cru', 'yoga-natarajasana', 'selosse-pop']
      : ['couple-tango', 'travel-grand-cru', 'selosse-pop', 'drc-pour', 'yoga-natarajasana', 'culinary-saute'];
  }
  if (terroir === 'chablis') {
    return isFooter
      ? ['drc-pour', 'travel-grand-cru', 'yoga-natarajasana', 'selosse-pop', 'couple-tango', 'culinary-saute']
      : ['selosse-pop', 'couple-tango', 'culinary-saute', 'drc-pour', 'yoga-natarajasana', 'travel-grand-cru'];
  }
  // Default Burgundy: Header opens with DRC Pour + Argentine Tango + Travel; Footer opens with Selosse Pop + Hot Yoga + Culinary!
  return isFooter
    ? ['selosse-pop', 'yoga-natarajasana', 'culinary-saute', 'couple-tango', 'drc-pour', 'travel-grand-cru']
    : ['drc-pour', 'couple-tango', 'travel-grand-cru', 'selosse-pop', 'yoga-natarajasana', 'culinary-saute'];
}

function pickPocketForSlot(
  width: number,
  height: number,
  isFooter: boolean,
  slotIdx: number,
  slotCount: number,
  rng: () => number,
  avoid: { x: number; y: number }[],
  otherSlots: ActiveCameoSlot[],
): { x: number; y: number } {
  // Partition horizontal zones with wide breathing room so larger captions never collide!
  const zoneW = width / slotCount;
  const padEdge = slotCount === 1 ? width * 0.34 : Math.min(195, Math.max(155, width * 0.14));
  const zoneMargin = Math.min(125, zoneW * 0.24);
  const xMin = Math.max(padEdge, slotIdx * zoneW + zoneMargin);
  const xMax = Math.min(width - padEdge, (slotIdx + 1) * zoneW - zoneMargin);
  const yMin = isFooter ? height * 0.26 : height * 0.42;
  const yMax = isFooter ? height * 0.44 : height * 0.58;

  let bestX = (xMin + xMax) * 0.5;
  let bestY = (yMin + yMax) * 0.5;
  let bestScore = -1e9;
  const minSep = width >= 960 ? 355 : 280;

  for (let c = 0; c < 20; c++) {
    const cx = xMax > xMin ? range(rng, xMin, xMax) : (xMin + xMax) * 0.5;
    const cy = range(rng, yMin, yMax);
    let minFlowerD = 999;
    for (const pt of avoid) {
      const d = Math.hypot(cx - pt.x, cy - pt.y);
      if (d < minFlowerD) minFlowerD = d;
    }
    let minSlotD = 999;
    for (const o of otherSlots) {
      if (!o.active) continue;
      const d = Math.hypot(cx - o.x, cy - o.y);
      if (d < minSlotD) minSlotD = d;
    }
    const slotPenalty = minSlotD < minSep ? -(minSep - minSlotD) * 6 : 0;
    const score = Math.min(minFlowerD, 135) + slotPenalty + rng() * 14;
    if (score > bestScore) {
      bestScore = score;
      bestX = cx;
      bestY = cy;
    }
  }
  return { x: bestX, y: bestY };
}

export function createMultiCameoDirector(
  width: number,
  height: number,
  terroir: TerroirName,
  isFooter: boolean,
  dark: boolean,
  rng: () => number,
  still: boolean,
  avoid: { x: number; y: number }[] = [],
): MultiCameoDirector {
  const bank = createCameoSpriteBank(terroir, dark);
  const queue = buildEnsembleQueue(terroir, isFooter);
  const decks: Record<ActionCameoKind, CaptionDeck> = {
    'drc-pour': makeDeck(getWineCatalogForTerroir(terroir), rng, still),
    'selosse-pop': makeDeck(CHAMPAGNE_CATALOG, rng, still),
    'couple-tango': makeDeck(TANGO_CATALOG, rng, still),
    'yoga-natarajasana': makeDeck(BIKRAM_YOGA_CATALOG, rng, still),
    'culinary-saute': makeDeck(CULINARY_CATALOG, rng, still),
    'travel-grand-cru': makeDeck(TRAVEL_CATALOG, rng, still),
  };

  // Wide desktop: 3 activities in footer, 2 in header; medium: 2; narrow/mobile: 1 centered so captions never collide!
  const slotCount =
    width >= 1120
      ? isFooter
        ? 3
        : 2
      : width >= 760
        ? 2
        : 1;

  const baseScale = width < 540 ? 0.78 : width < 960 ? 0.88 : 0.96;
  const slots: ActiveCameoSlot[] = [];
  let qIdx = 0;

  for (let s = 0; s < slotCount; s++) {
    const kind = queue[qIdx++ % queue.length];
    const pos = pickPocketForSlot(width, height, isFooter, s, slotCount, rng, avoid, slots);
    slots.push({
      active: true,
      kind,
      caption: drawNextCaption(decks, kind),
      x: pos.x,
      y: pos.y,
      scale: baseScale,
      // Stagger live arrivals right at age 0 so the viewer immediately watches them paint from scratch!
      age: still ? 5.6 : -s * 1.1,
      duration: 15.5 + s * 2.5,
      cooldown: 0,
      phase: range(rng, 0, Math.PI * 2),
    });
  }

  return { bank, decks, slots, queue, queueIdx: qIdx };
}

export function stepAndDrawMultiCameos(
  ctx: CanvasRenderingContext2D,
  dir: MultiCameoDirector,
  width: number,
  height: number,
  isFooter: boolean,
  dark: boolean,
  now: number,
  dt: number,
  still: boolean,
  avoid: { x: number; y: number }[] = [],
): void {
  const slotCount = dir.slots.length;

  for (let s = 0; s < slotCount; s++) {
    const slot = dir.slots[s];
    if (!still) {
      if (!slot.active) {
        slot.cooldown -= dt;
        if (slot.cooldown <= 0) {
          const activeKinds = new Set(dir.slots.filter((o) => o.active).map((o) => o.kind));
          let chosen = dir.queue[dir.queueIdx % dir.queue.length];
          for (let tries = 0; tries < dir.queue.length; tries++) {
            const cand = dir.queue[(dir.queueIdx + tries) % dir.queue.length];
            if (!activeKinds.has(cand)) {
              chosen = cand;
              dir.queueIdx += tries + 1;
              break;
            }
          }
          const pos = pickPocketForSlot(
            width,
            height,
            isFooter,
            s,
            slotCount,
            () => Math.random(),
            avoid,
            dir.slots.filter((_, idx) => idx !== s),
          );
          slot.active = true;
          slot.kind = chosen;
          slot.caption = drawNextCaption(dir.decks, chosen);
          slot.x = pos.x;
          slot.y = pos.y;
          slot.age = 0;
          slot.duration = 15 + Math.random() * 4;
        }
        continue;
      }

      slot.age += dt;
      if (slot.age < 0) continue;
      if (slot.age >= slot.duration) {
        slot.active = false;
        slot.cooldown = 1.4 + Math.random() * 1.8;
        continue;
      }
    }

    if (!slot.active || slot.age < 0) continue;

    const fadeOut = still
      ? 1
      : slot.age > slot.duration - 2.4
        ? Math.max(0, (slot.duration - slot.age) / 2.4)
        : 1;
    const fade = fadeOut * fadeOut * (3 - 2 * fadeOut);
    if (fade <= 0.01) continue;

    const floatX = still ? 0 : Math.sin(now * 0.42 + slot.phase) * 3.4;
    const floatY = still ? 0 : Math.cos(now * 0.54 + slot.phase) * 2.6;

    ctx.save();
    ctx.translate(slot.x + floatX, slot.y + floatY);
    ctx.scale(slot.scale, slot.scale);

    switch (slot.kind) {
      case 'drc-pour':
        renderGrandCruPour(ctx, dir.bank, slot.caption, slot.age, fade, dark, still);
        break;
      case 'selosse-pop':
        renderSelossePop(ctx, dir.bank, slot.caption, slot.age, fade, dark, still);
        break;
      case 'couple-tango':
        renderCoupleTango(ctx, dir.bank, slot.caption, slot.age, fade, dark, still);
        break;
      case 'yoga-natarajasana':
        renderYogaNatarajasana(ctx, dir.bank, slot.caption, slot.age, fade, dark, still);
        break;
      case 'culinary-saute':
        renderCulinarySaute(ctx, dir.bank, slot.caption, slot.age, fade, dark, still);
        break;
      case 'travel-grand-cru':
        renderTravelGrandCru(ctx, dir.bank, slot.caption, slot.age, fade, dark, still);
        break;
    }

    ctx.restore();
  }
}
