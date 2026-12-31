import type { RGB } from '../types';
import { createRng, range } from '../noise';
import { rgba } from '../palette';

interface Point {
  x: number;
  y: number;
}

/**
 * Recursive midpoint deformation (Tyler Hobbs' generative watercolor trick):
 * takes a simple polygon and organically roughs up its edges so stacked translucent
 * layers look like wet pigment blooming into cotton paper.
 */
function deformPolygon(
  points: Point[],
  depth: number,
  variance: number,
  rng: () => number,
): Point[] {
  let pts = points;
  let spread = variance;
  for (let d = 0; d < depth; d++) {
    const next: Point[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      next.push(a);
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const offset = (rng() - 0.5) * spread * len;
      next.push({ x: mx + nx * offset, y: my + ny * offset });
    }
    pts = next;
    spread *= 0.62;
  }
  return pts;
}

function makeEllipsePolygon(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  sides: number,
  rng: () => number,
): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i < sides; i++) {
    const angle = (i / sides) * Math.PI * 2;
    const wobble = range(rng, 0.82, 1.18);
    pts.push({
      x: cx + Math.cos(angle) * rx * wobble,
      y: cy + Math.sin(angle) * ry * wobble,
    });
  }
  return pts;
}

/**
 * Paint a luminous, multi-glaze translucent watercolor wash onto a 2D canvas.
 * In light mode: soft multiply-like glazes on cotton paper.
 * In dark mode: gentle additive "screen" glow on deep Prussian navy.
 */
export function drawWashBlob(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: RGB,
  rng: () => number,
  dark: boolean,
  options: { layers?: number; intensity?: number } = {},
): void {
  const layers = options.layers ?? 7;
  const intensity = options.intensity ?? 1;

  ctx.save();
  ctx.globalCompositeOperation = dark ? 'screen' : 'multiply';

  // Soft radial under-glow so the center blooms smoothly outward with zero hard edges.
  const grad = ctx.createRadialGradient(x, y, Math.min(rx, ry) * 0.08, x, y, Math.max(rx, ry) * 1.15);
  grad.addColorStop(0, rgba(color, (dark ? 0.2 : 0.16) * intensity, dark));
  grad.addColorStop(0.55, rgba(color, (dark ? 0.1 : 0.08) * intensity, dark));
  grad.addColorStop(1, rgba(color, 0, dark));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 1.15, ry * 1.15, 0, 0, Math.PI * 2);
  ctx.fill();

  const basePoly = makeEllipsePolygon(x, y, rx * 0.82, ry * 0.82, 9, rng);

  for (let i = 0; i < layers; i++) {
    const poly = deformPolygon(basePoly, 3, 0.36, rng);
    ctx.beginPath();
    // Smooth closed organic spline through midpoints so washes never show faceted polygon corners
    const last = poly[poly.length - 1];
    ctx.moveTo((last.x + poly[0].x) * 0.5, (last.y + poly[0].y) * 0.5);
    for (let j = 0; j < poly.length; j++) {
      const curr = poly[j];
      const next = poly[(j + 1) % poly.length];
      ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
    }
    ctx.closePath();

    const glazeAlpha = (dark ? 0.04 : 0.042) * intensity;
    ctx.fillStyle = rgba(color, glazeAlpha, dark);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Procedurally paints a tiny organic gouache / watercolor brushstroke sprite
 * onto an offscreen canvas (Rach Smith's painted flecks — zero external PNGs needed).
 */
export function createBrushFleckSprite(
  color: RGB,
  seed: string | number,
  dark: boolean,
  size = 56,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const rng = createRng(seed);
  const cx = size * 0.5;
  const cy = size * 0.5;
  const rx = size * range(rng, 0.22, 0.34);
  const ry = size * range(rng, 0.14, 0.27);
  const rot = range(rng, -Math.PI, Math.PI);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  const base = makeEllipsePolygon(0, 0, rx, ry, 8, rng);
  for (let layer = 0; layer < 5; layer++) {
    const deformed = deformPolygon(base, 2, 0.45, rng);
    ctx.beginPath();
    ctx.moveTo(deformed[0].x, deformed[0].y);
    for (let i = 1; i < deformed.length; i++) {
      ctx.lineTo(deformed[i].x, deformed[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = rgba(color, dark ? 0.24 : 0.27, dark);
    ctx.fill();
  }

  // Slight vivid core dab for painterly richness
  ctx.fillStyle = rgba(color, dark ? 0.45 : 0.42, dark);
  ctx.beginPath();
  ctx.ellipse(
    range(rng, -2, 2),
    range(rng, -2, 2),
    rx * 0.48,
    ry * 0.44,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  ctx.restore();
  return canvas;
}
