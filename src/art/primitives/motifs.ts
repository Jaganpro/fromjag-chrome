import type { MotifName } from '../types';
import { range } from '../noise';
import { sketchArc, sketchCircle, sketchLine, sketchPolyline, type Vec2 } from './sketch';

export interface MotifDrawOptions {
  x: number;
  y: number;
  scale: number;
  ink: string;
  accent?: string;
  progress?: number;
}

/**
 * Simple, airy Renaissance-notebook line motifs.
 * Each stays under ~35 lines so an LLM agent can easily read, tune, or add new motifs.
 */
export function drawMotif(
  ctx: CanvasRenderingContext2D,
  motif: MotifName,
  rng: () => number,
  opts: MotifDrawOptions,
): void {
  const p = opts.progress ?? 1;
  switch (motif) {
    case 'spiral':
      drawGoldenSpiral(ctx, rng, opts, p);
      break;
    case 'botanical':
      drawBotanicalSprig(ctx, rng, opts, p);
      break;
    case 'compass':
      drawCompassStudy(ctx, rng, opts, p);
      break;
    case 'constellation':
      drawConstellation(ctx, rng, opts, p);
      break;
    case 'gears':
      drawClockworkGears(ctx, rng, opts, p);
      break;
    case 'ruler':
      drawMarginRuler(ctx, rng, opts, p);
      break;
  }
}

function drawGoldenSpiral(
  ctx: CanvasRenderingContext2D,
  rng: () => number,
  opts: MotifDrawOptions,
  progress: number,
): void {
  const { x, y, scale, ink } = opts;
  const pts: Vec2[] = [];
  const turns = 2.65;
  const steps = 76;
  const rot = range(rng, 0, Math.PI * 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = rot + t * turns * Math.PI * 2;
    const r = scale * 0.08 + Math.pow(t, 1.35) * scale * 0.92;
    pts.push({ x: x + Math.cos(angle) * r, y: y + Math.sin(angle) * r });
  }
  sketchPolyline(ctx, pts, rng, {
    stroke: ink,
    lineWidth: 1.25,
    roughness: 0.95,
    alpha: 0.68,
    progress,
  });

  // Subtle Da Vinci construction crosshairs
  sketchLine(ctx, x - scale * 1.05, y, x + scale * 1.05, y, rng, {
    stroke: ink,
    lineWidth: 0.7,
    alpha: 0.25,
    passes: 1,
    dashed: [3, 5],
    progress,
  });
  sketchLine(ctx, x, y - scale * 1.05, x, y + scale * 1.05, rng, {
    stroke: ink,
    lineWidth: 0.7,
    alpha: 0.25,
    passes: 1,
    dashed: [3, 5],
    progress,
  });
}

function drawBotanicalSprig(
  ctx: CanvasRenderingContext2D,
  rng: () => number,
  opts: MotifDrawOptions,
  progress: number,
): void {
  const { x, y, scale, ink, accent } = opts;
  const lean = range(rng, -0.35, 0.35);
  const stemPts: Vec2[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    stemPts.push({
      x: x + Math.sin(t * 2.2) * scale * 0.16 + lean * t * scale,
      y: y + scale * 0.85 - t * scale * 1.7,
    });
  }
  sketchPolyline(ctx, stemPts, rng, {
    stroke: ink,
    lineWidth: 1.2,
    roughness: 0.8,
    alpha: 0.72,
    progress,
  });

  // 4 simple delicate hand-drawn leaves alternating along the stem
  for (let i = 1; i <= 4; i++) {
    const idx = Math.floor((i / 5) * steps);
    const anchor = stemPts[idx];
    const side = i % 2 === 0 ? 1 : -1;
    const leafLen = scale * range(rng, 0.34, 0.48);
    const tipX = anchor.x + side * leafLen;
    const tipY = anchor.y - leafLen * 0.45;
    const leafTop: Vec2[] = [
      anchor,
      { x: anchor.x + side * leafLen * 0.48, y: anchor.y - leafLen * 0.48 },
      { x: tipX, y: tipY },
    ];
    const leafBot: Vec2[] = [
      anchor,
      { x: anchor.x + side * leafLen * 0.56, y: anchor.y - leafLen * 0.04 },
      { x: tipX, y: tipY },
    ];
    const leafProgress = Math.max(0, Math.min(1, (progress - i * 0.12) / 0.45));
    sketchPolyline(ctx, leafTop, rng, {
      stroke: ink,
      lineWidth: 1,
      roughness: 0.65,
      alpha: 0.65,
      passes: 1,
      progress: leafProgress,
    });
    sketchPolyline(ctx, leafBot, rng, {
      stroke: ink,
      lineWidth: 1,
      roughness: 0.65,
      alpha: 0.65,
      passes: 1,
      progress: leafProgress,
    });
  }

  // Tiny vivid bud at stem tip
  if (progress > 0.75) {
    const tip = stemPts[stemPts.length - 1];
    ctx.save();
    ctx.fillStyle = accent ?? ink;
    ctx.globalAlpha = Math.min(1, (progress - 0.75) / 0.25) * 0.75;
    ctx.beginPath();
    ctx.arc(tip.x, tip.y - 3, Math.max(2.5, scale * 0.075), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawCompassStudy(
  ctx: CanvasRenderingContext2D,
  rng: () => number,
  opts: MotifDrawOptions,
  progress: number,
): void {
  const { x, y, scale, ink } = opts;
  sketchCircle(ctx, x, y, scale * 0.84, rng, {
    stroke: ink,
    lineWidth: 1.15,
    roughness: 0.9,
    alpha: 0.65,
    progress,
  });
  sketchCircle(ctx, x, y, scale * 0.54, rng, {
    stroke: ink,
    lineWidth: 0.85,
    roughness: 0.7,
    alpha: 0.4,
    passes: 1,
    dashed: [4, 4],
    progress: Math.max(0, Math.min(1, (progress - 0.15) / 0.85)),
  });

  // Intersecting geometric Renaissance proportion arcs & axes
  const tilt = range(rng, -0.4, 0.4);
  const dx = Math.cos(tilt) * scale * 1.12;
  const dy = Math.sin(tilt) * scale * 1.12;
  sketchLine(ctx, x - dx, y - dy, x + dx, y + dy, rng, {
    stroke: ink,
    lineWidth: 0.85,
    alpha: 0.45,
    passes: 1,
    progress,
  });
  sketchLine(ctx, x + dy, y - dx, x - dy, y + dx, rng, {
    stroke: ink,
    lineWidth: 0.85,
    alpha: 0.45,
    passes: 1,
    progress,
  });
  sketchArc(ctx, x + scale * 0.38, y, scale * 0.62, Math.PI * 0.65, Math.PI * 1.38, rng, {
    stroke: ink,
    lineWidth: 0.9,
    alpha: 0.42,
    passes: 1,
    progress,
  });
}

function drawConstellation(
  ctx: CanvasRenderingContext2D,
  rng: () => number,
  opts: MotifDrawOptions,
  progress: number,
): void {
  const { x, y, scale, ink, accent } = opts;
  const count = 6;
  const nodes: Vec2[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + range(rng, -0.35, 0.35);
    const dist = scale * range(rng, 0.35, 0.96);
    nodes.push({ x: x + Math.cos(angle) * dist, y: y + Math.sin(angle) * dist * 0.75 });
  }

  // Connect adjacent nodes + 2 cross-chords
  for (let i = 0; i < count; i++) {
    const a = nodes[i];
    const b = nodes[(i + 1) % count];
    sketchLine(ctx, a.x, a.y, b.x, b.y, rng, {
      stroke: ink,
      lineWidth: 0.9,
      alpha: 0.45,
      passes: 1,
      progress,
    });
  }
  sketchLine(ctx, nodes[0].x, nodes[0].y, nodes[3].x, nodes[3].y, rng, {
    stroke: ink,
    lineWidth: 0.75,
    alpha: 0.3,
    passes: 1,
    dashed: [3, 4],
    progress,
  });
  sketchLine(ctx, nodes[1].x, nodes[1].y, nodes[4].x, nodes[4].y, rng, {
    stroke: ink,
    lineWidth: 0.75,
    alpha: 0.3,
    passes: 1,
    dashed: [3, 4],
    progress,
  });

  // Small sketched star nodes
  for (let i = 0; i < nodes.length; i++) {
    if (progress < i / (count + 1)) continue;
    const n = nodes[i];
    ctx.save();
    ctx.fillStyle = i === 0 && accent ? accent : ink;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.arc(n.x, n.y, i === 0 ? 3.2 : 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawClockworkGears(
  ctx: CanvasRenderingContext2D,
  rng: () => number,
  opts: MotifDrawOptions,
  progress: number,
): void {
  const { x, y, scale, ink } = opts;

  const drawGear = (gx: number, gy: number, r: number, teeth: number) => {
    sketchCircle(ctx, gx, gy, r, rng, {
      stroke: ink,
      lineWidth: 1.1,
      roughness: 0.75,
      alpha: 0.62,
      progress,
    });
    sketchCircle(ctx, gx, gy, r * 0.34, rng, {
      stroke: ink,
      lineWidth: 0.9,
      roughness: 0.6,
      alpha: 0.48,
      passes: 1,
      progress,
    });
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      sketchLine(
        ctx,
        gx + Math.cos(a) * r,
        gy + Math.sin(a) * r,
        gx + Math.cos(a) * (r + 5),
        gy + Math.sin(a) * (r + 5),
        rng,
        { stroke: ink, lineWidth: 1.1, alpha: 0.55, passes: 1, progress },
      );
    }
  };

  drawGear(x - scale * 0.32, y + scale * 0.1, scale * 0.48, 10);
  drawGear(x + scale * 0.42, y - scale * 0.22, scale * 0.32, 8);
}

function drawMarginRuler(
  ctx: CanvasRenderingContext2D,
  rng: () => number,
  opts: MotifDrawOptions,
  progress: number,
): void {
  const { x, y, scale, ink } = opts;
  const half = scale * 1.45;
  sketchLine(ctx, x - half, y, x + half, y, rng, {
    stroke: ink,
    lineWidth: 0.85,
    alpha: 0.38,
    passes: 1,
    progress,
  });
  const ticks = 12;
  for (let i = 0; i <= ticks; i++) {
    const t = i / ticks;
    if (t > progress) break;
    const tx = x - half + t * half * 2;
    const h = i % 4 === 0 ? 9 : 4.5;
    sketchLine(ctx, tx, y - h, tx, y + 2, rng, {
      stroke: ink,
      lineWidth: 0.8,
      alpha: i % 4 === 0 ? 0.45 : 0.28,
      passes: 1,
    });
  }
}
