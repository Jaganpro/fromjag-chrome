import { range } from '../noise';

export interface SketchOptions {
  stroke?: string;
  lineWidth?: number;
  roughness?: number;
  passes?: number;
  alpha?: number;
  /** 0..1 fraction of path drawn so lines can animate sketching themselves in. */
  progress?: number;
  dashed?: number[];
}

export interface Vec2 {
  x: number;
  y: number;
}

/**
 * Draw a slightly imperfect, hand-sketched polyline with optional multi-pass
 * pencil feel and smooth progressive draw-in (`progress` from 0 to 1).
 */
export function sketchPolyline(
  ctx: CanvasRenderingContext2D,
  points: Vec2[],
  rng: () => number,
  opts: SketchOptions = {},
): void {
  if (points.length < 2) return;
  const progress = Math.max(0, Math.min(1, opts.progress ?? 1));
  if (progress <= 0.001) return;

  const passes = opts.passes ?? 2;
  const roughness = opts.roughness ?? 1.2;
  const lineWidth = opts.lineWidth ?? 1.15;
  const baseAlpha = opts.alpha ?? 0.65;

  // Compute cumulative segment lengths so `progress` slices smoothly by arc length.
  const lengths: number[] = [0];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    lengths.push(total);
  }
  const targetLen = total * progress;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (opts.stroke) ctx.strokeStyle = opts.stroke;
  if (opts.dashed) ctx.setLineDash(opts.dashed);

  for (let pass = 0; pass < passes; pass++) {
    ctx.beginPath();
    ctx.lineWidth = pass === 0 ? lineWidth : lineWidth * 0.68;
    ctx.globalAlpha = pass === 0 ? baseAlpha : baseAlpha * 0.5;

    const jitterScale = pass === 0 ? roughness * 0.75 : roughness * 1.25;
    let first = true;

    for (let i = 0; i < points.length; i++) {
      const len = lengths[i];
      if (len > targetLen && i > 0) {
        const prev = points[i - 1];
        const curr = points[i];
        const segLen = lengths[i] - lengths[i - 1] || 1;
        const t = Math.max(0, Math.min(1, (targetLen - lengths[i - 1]) / segLen));
        const px = prev.x + (curr.x - prev.x) * t + range(rng, -jitterScale, jitterScale);
        const py = prev.y + (curr.y - prev.y) * t + range(rng, -jitterScale, jitterScale);
        if (first) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        break;
      }

      const px = points[i].x + range(rng, -jitterScale, jitterScale);
      const py = points[i].y + range(rng, -jitterScale, jitterScale);
      if (first) {
        ctx.moveTo(px, py);
        first = false;
      } else {
        ctx.lineTo(px, py);
      }
    }

    ctx.stroke();
  }

  ctx.restore();
}

export function sketchLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rng: () => number,
  opts: SketchOptions = {},
): void {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(3, Math.min(14, Math.ceil(dist / 24)));
  const pts: Vec2[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push({
      x: x1 + (x2 - x1) * t,
      y: y1 + (y2 - y1) * t,
    });
  }
  sketchPolyline(ctx, pts, rng, opts);
}

export function sketchArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
  rng: () => number,
  opts: SketchOptions = {},
): void {
  const span = Math.abs(endAngle - startAngle);
  const steps = Math.max(12, Math.ceil((span * radius) / 8));
  const pts: Vec2[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = startAngle + (endAngle - startAngle) * t;
    pts.push({
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    });
  }
  sketchPolyline(ctx, pts, rng, opts);
}

export function sketchCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rng: () => number,
  opts: SketchOptions = {},
): void {
  // Slight overdraw past 2π mimics a real compass/hand-drawn notebook circle.
  sketchArc(ctx, cx, cy, radius, 0, Math.PI * 2.08, rng, opts);
}
