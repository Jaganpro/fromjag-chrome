import { createRng } from '../noise';

/**
 * Generates a 384x384 seamlessly tileable archival cotton rag paper texture
 * ONCE per theme on an offscreen canvas and exposes it as `--paper-grain-url`.
 *
 * Uses periodic multi-octave value noise (broad pulp clouds + cotton felt +
 * directional raking-light cold-press dimples) layered with wrapped cellulose
 * fibers and microscopic archival flecks. Baked once as a static CSS raster
 * tile so it costs 0% CPU/GPU during 60/120 FPS garden animation.
 */

const TILE_SIZE = 384;
const cache: { light?: string; dark?: string } = {};

function makePeriodicGrid(rng: () => number, gridSize: number): Float32Array {
  const arr = new Float32Array(gridSize * gridSize);
  for (let i = 0; i < arr.length; i++) {
    arr[i] = rng();
  }
  return arr;
}

function samplePeriodic(
  grid: Float32Array,
  gridSize: number,
  x: number,
  y: number,
  tileSize: number,
): number {
  const gx = (((x % tileSize) + tileSize) % tileSize) * (gridSize / tileSize);
  const gy = (((y % tileSize) + tileSize) % tileSize) * (gridSize / tileSize);

  const x0 = Math.floor(gx) % gridSize;
  const y0 = Math.floor(gy) % gridSize;
  const x1 = (x0 + 1) % gridSize;
  const y1 = (y0 + 1) % gridSize;

  const fx = gx - Math.floor(gx);
  const fy = gy - Math.floor(gy);
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const v00 = grid[y0 * gridSize + x0];
  const v10 = grid[y0 * gridSize + x1];
  const v01 = grid[y1 * gridSize + x0];
  const v11 = grid[y1 * gridSize + x1];

  const top = v00 + (v10 - v00) * ux;
  const bot = v01 + (v11 - v01) * ux;
  return top + (bot - top) * uy;
}

function buildPaperTile(dark: boolean): string {
  const size = TILE_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const rng = createRng(dark ? 'archival-cotton-night-v2' : 'archival-cotton-warm-v2');

  // Three periodic octaves for fine archival cotton book paper (zero seams)
  const cloudGrid = makePeriodicGrid(rng, 6); // 64px soft pulp warmth
  const feltGrid = makePeriodicGrid(rng, 24); // 16px gentle cotton felt
  const toothGrid = makePeriodicGrid(rng, 128); // 3px fine archival tooth

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const cloud = samplePeriodic(cloudGrid, 6, x, y, size) - 0.5;
      const felt = samplePeriodic(feltGrid, 24, x, y, size) - 0.5;
      const toothHere = samplePeriodic(toothGrid, 128, x, y, size);
      const toothUpLeft = samplePeriodic(toothGrid, 128, x - 1, y - 1, size);
      // Delicate directional raking light across fine cotton grain (never stucco)
      const bevel = toothHere - toothUpLeft;
      const micro = (rng() + rng() - 1) * 0.5;

      const v = cloud * 0.34 + felt * 0.22 + bevel * 0.36 + micro * 0.34;

      if (dark) {
        if (v >= 0) {
          data[idx] = 198;
          data[idx + 1] = 214;
          data[idx + 2] = 238;
          data[idx + 3] = Math.min(11, Math.round(v * 18));
        } else {
          data[idx] = 8;
          data[idx + 1] = 13;
          data[idx + 2] = 24;
          data[idx + 3] = Math.min(13, Math.round(-v * 22));
        }
      } else {
        if (v >= 0) {
          // Soft sunlit cotton highlight
          data[idx] = 255;
          data[idx + 1] = 253;
          data[idx + 2] = 248;
          data[idx + 3] = Math.min(26, Math.round(v * 42));
        } else {
          // Subtle pressed cotton valley in warm raw linen
          data[idx] = 152;
          data[idx + 1] = 132;
          data[idx + 2] = 104;
          data[idx + 3] = Math.min(22, Math.round(-v * 32));
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  // Hand-pressed organic cotton cellulose fibers (seamlessly wrapped across edges)
  ctx.lineCap = 'round';
  const fiberCount = 118;
  for (let f = 0; f < fiberCount; f++) {
    const x = rng() * size;
    const y = rng() * size;
    const angle = rng() * Math.PI * 2;
    const len = 6 + rng() * 15;
    const cx = x + Math.cos(angle) * len * 0.5 + (rng() - 0.5) * 4.5;
    const cy = y + Math.sin(angle) * len * 0.5 + (rng() - 0.5) * 4.5;
    const ex = x + Math.cos(angle) * len;
    const ey = y + Math.sin(angle) * len;

    const stroke = dark
      ? rng() > 0.48
        ? 'rgba(206, 220, 244, 0.032)'
        : 'rgba(8, 12, 22, 0.042)'
      : rng() > 0.45
        ? 'rgba(146, 126, 98, 0.052)'
        : 'rgba(255, 253, 246, 0.11)';

    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.48 + rng() * 0.52;

    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (x + ox < -24 || x + ox > size + 24 || y + oy < -24 || y + oy > size + 24) {
          continue;
        }
        ctx.beginPath();
        ctx.moveTo(x + ox, y + oy);
        ctx.quadraticCurveTo(cx + ox, cy + oy, ex + ox, ey + oy);
        ctx.stroke();
      }
    }
  }

  // Sparse microscopic cotton-hull archival flecks (unmistakable rag-paper signature)
  const fleckCount = 30;
  for (let k = 0; k < fleckCount; k++) {
    const fx = rng() * size;
    const fy = rng() * size;
    const rx = 0.45 + rng() * 0.65;
    const ry = 0.35 + rng() * 0.55;
    const rot = rng() * Math.PI;
    ctx.fillStyle = dark
      ? `rgba(210, 224, 244, ${(0.02 + rng() * 0.025).toFixed(3)})`
      : `rgba(128, 106, 78, ${(0.055 + rng() * 0.055).toFixed(3)})`;

    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (fx + ox < -6 || fx + ox > size + 6 || fy + oy < -6 || fy + oy > size + 6) {
          continue;
        }
        ctx.beginPath();
        ctx.ellipse(fx + ox, fy + oy, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  return canvas.toDataURL('image/png');
}

export function applyPaperGrain(dark: boolean): void {
  if (typeof document === 'undefined') return;
  const key = dark ? 'dark' : 'light';
  if (!cache[key]) {
    cache[key] = buildPaperTile(dark);
  }
  const url = cache[key];
  if (url) {
    document.documentElement.style.setProperty('--paper-grain-url', `url("${url}")`);
  }
}
