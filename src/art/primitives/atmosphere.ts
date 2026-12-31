import type { FlowerSpecies, RGB, SeasonName, TerroirName } from '../types';
import { createRng, range } from '../noise';
import { darken, lighten, PIGMENTS, rgba } from '../palette';
import { stampButterfly, type ButterflySprite } from './botanical';
import { TERROIR_PROFILES, type TerroirProfile } from './marginalia';

export function resolveTerroir(terroir?: TerroirName, season?: SeasonName): TerroirName {
  if (terroir) return terroir;
  if (season === 'autumn') return 'piedmont';
  if (season === 'spring') return 'champagne';
  if (season === 'winter') return 'chablis';
  return 'burgundy';
}

export function getTerroirProfile(terroir?: TerroirName, season?: SeasonName): TerroirProfile {
  return TERROIR_PROFILES[resolveTerroir(terroir, season)];
}

export const SEASON_THEMES = {
  spring: TERROIR_PROFILES.champagne,
  summer: TERROIR_PROFILES.burgundy,
  autumn: TERROIR_PROFILES.piedmont,
  winter: TERROIR_PROFILES.chablis,
};

/**
 * Shared Atmosphere, Light, Wind & Pollinator Primitives.
 *
 * Brings Studio Ghibli ("Komorebi" dappled sunlight + "Ma" rolling summer gusts)
 * and living Renaissance natural history (pollinating butterflies that actually
 * perch on flowers, rare iridescent dragonflies, wet-watercolor bleed halos,
 * and whispered Latin botanical annotations) to any garden scene at 60/120 FPS.
 */

export const LATIN_NAMES: Record<FlowerSpecies, string> = {
  peony: 'Paeonia lactiflora',
  rose: 'Rosa centifolia',
  tulip: 'Tulipa gesneriana',
  iris: 'Iris germanica',
  bluebell: 'Hyacinthoides non-scripta',
  poppy: 'Papaver rhoeas',
  forgetmenot: 'Myosotis sylvatica',
  anemone: 'Anemone coronaria',
  foxglove: 'Digitalis purpurea',
  larkspur: 'Delphinium consolida',
  cosmos: 'Cosmos bipinnatus',
  wisteria: 'Wisteria sinensis',
};

// ---------------------------------------------------------------------------
// 1. ROLLING SUMMER WIND GUSTS ("Ma" — calm stillness broken by sweeping waves)
// ---------------------------------------------------------------------------

export interface WindField {
  gustX: number;
  gustActive: boolean;
  gustSpeed: number;
  gustSigma: number;
  gustPeak: number;
  cooldown: number;
  direction: 1 | -1;
}

export function createWindField(rng: () => number): WindField {
  return {
    gustX: -320,
    gustActive: false,
    gustSpeed: 240,
    gustSigma: 195,
    gustPeak: 0.16,
    cooldown: range(rng, 2.2, 4.8),
    direction: 1,
  };
}

export function stepWindField(field: WindField, width: number, dt: number, energy: number): void {
  if (!field.gustActive) {
    field.cooldown -= dt;
    if (field.cooldown <= 0) {
      field.gustActive = true;
      field.direction = Math.random() < 0.82 ? 1 : -1;
      field.gustSigma = 155 + Math.random() * 115;
      field.gustSpeed = (210 + Math.random() * 135) * (0.85 + energy * 0.45);
      field.gustPeak = (0.12 + Math.random() * 0.1) * (0.8 + energy * 0.55);
      field.gustX = field.direction === 1 ? -field.gustSigma * 1.8 : width + field.gustSigma * 1.8;
    }
    return;
  }

  field.gustX += field.direction * field.gustSpeed * dt;
  const pastRight = field.direction === 1 && field.gustX > width + field.gustSigma * 2.2;
  const pastLeft = field.direction === -1 && field.gustX < -field.gustSigma * 2.2;
  if (pastRight || pastLeft) {
    field.gustActive = false;
    field.cooldown = 5.5 + Math.random() * 6.5;
  }
}

export function sampleWind(
  field: WindField,
  x: number,
  now: number,
  phase: number,
  still: boolean,
  scrollVelocity = 0,
): { bend: number; gustLocal: number } {
  if (still) return { bend: 0, gustLocal: 0 };
  // Quiet, poetic calm breathing (Ma — minimal restless jitter)
  const calmBreath =
    Math.sin(now * 0.48 + phase) * 0.018 + Math.sin(x * 0.004 - now * 0.42) * 0.014;

  let gustLocal = 0;
  if (field.gustActive) {
    const d = (x - field.gustX) / field.gustSigma;
    if (Math.abs(d) < 3.2) {
      gustLocal = Math.exp(-0.5 * d * d);
    }
  }

  const scrollGust = Math.max(-0.18, Math.min(0.18, scrollVelocity * 0.14));
  const bend = calmBreath + field.direction * gustLocal * field.gustPeak + scrollGust;
  return { bend, gustLocal: Math.min(1, gustLocal + Math.abs(scrollVelocity) * 0.35) };
}

// ---------------------------------------------------------------------------
// 2. DRIFTING DAPPLED SUNLIGHT ("Komorebi" — pre-baked soft light shafts)
// ---------------------------------------------------------------------------

interface SunShaft {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  phase: number;
  tilt: number;
  baseAlpha: number;
}

export interface SunbeamField {
  sprite: HTMLCanvasElement;
  shafts: SunShaft[];
  dark: boolean;
}

function createSunbeamSprite(dark: boolean, terroir: TerroirName = 'burgundy'): HTMLCanvasElement {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return c;

  const stops = dark ? TERROIR_PROFILES[terroir].sunDark : TERROIR_PROFILES[terroir].sunLight;
  const grad = g.createRadialGradient(size * 0.5, size * 0.5, 4, size * 0.5, size * 0.5, size * 0.5);
  grad.addColorStop(0, stops[0]);
  grad.addColorStop(0.45, stops[1]);
  grad.addColorStop(1, stops[2]);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

export function createSunbeamField(
  width: number,
  height: number,
  dark: boolean,
  rng: () => number,
  terroir: TerroirName = 'burgundy',
): SunbeamField {
  const sprite = createSunbeamSprite(dark, terroir);
  const count = width < 600 ? 2 : 3;
  const shafts: SunShaft[] = [];
  for (let i = 0; i < count; i++) {
    shafts.push({
      x: width * ((i + 0.35) / count) + range(rng, -50, 50),
      y: height * range(rng, 0.35, 0.62),
      w: Math.max(190, width * range(rng, 0.22, 0.34)),
      h: height * range(rng, 1.15, 1.55),
      speed: range(rng, 5.5, 11.5),
      phase: range(rng, 0, Math.PI * 2),
      tilt: range(rng, -0.34, -0.18),
      baseAlpha: dark ? range(rng, 0.22, 0.34) : range(rng, 0.32, 0.48),
    });
  }
  return { sprite, shafts, dark };
}

export function drawSunbeams(
  ctx: CanvasRenderingContext2D,
  field: SunbeamField,
  width: number,
  now: number,
  dt: number,
  still: boolean,
  warmthBoost = 0,
): void {
  ctx.save();
  ctx.globalCompositeOperation = field.dark ? 'screen' : 'source-over';
  for (const s of field.shafts) {
    if (!still) {
      s.x += s.speed * dt;
      if (s.x - s.w * 0.7 > width + 60) {
        s.x = -s.w * 0.75;
      }
    }
    const pulse = still ? 0.85 : 0.72 + Math.sin(now * 0.38 + s.phase) * 0.28;
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, s.baseAlpha * pulse * (1 + warmthBoost));
    ctx.translate(s.x, s.y);
    ctx.rotate(s.tilt);
    ctx.drawImage(field.sprite, -s.w * 0.5, -s.h * 0.5, s.w, s.h);
    ctx.restore();
  }
  ctx.restore();
}

/** Returns 0..1 intensity of warm dappled sunlight at (x, y) so pollen motes & blooms awaken inside sunbeams. */
export function sampleSunlight(field: SunbeamField, x: number): number {
  let maxLight = 0;
  for (const s of field.shafts) {
    const d = Math.abs(x - s.x) / (s.w * 0.46);
    if (d < 1.6) {
      const v = Math.exp(-d * d * 1.2);
      if (v > maxLight) maxLight = v;
    }
  }
  return maxLight;
}

// ---------------------------------------------------------------------------
// 3. WET-ON-WET WATERCOLOR BLEED HALO (with delicate capillary drying ring)
// ---------------------------------------------------------------------------

export function createBleedSprite(color: RGB, seed: string, dark: boolean): HTMLCanvasElement {
  const size = 96;
  const dpr = 2;
  const c = document.createElement('canvas');
  c.width = size * dpr;
  c.height = size * dpr;
  const g = c.getContext('2d');
  if (!g) return c;

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const rng = createRng(seed);
  const cx = size * 0.5;
  const cy = size * 0.5;
  const r = size * 0.38;

  // Soft organic wet puddle outline
  const pts: { x: number; y: number }[] = [];
  const count = 14;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const rad = r * range(rng, 0.82, 1.14);
    pts.push({ x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad });
  }

  const trace = () => {
    g.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[i];
      const p1 = pts[(i + 1) % pts.length];
      const mx = (p0.x + p1.x) * 0.5;
      const my = (p0.y + p1.y) * 0.5;
      if (i === 0) g.moveTo(mx, my);
      else g.quadraticCurveTo(p0.x, p0.y, mx, my);
    }
    g.closePath();
  };

  // Translucent watercolor pool (brighter in center, subtle capillary pigment edge at rim!)
  const grad = g.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 1.15);
  grad.addColorStop(0, rgba(lighten(color, 0.32), dark ? 0.16 : 0.12, dark));
  grad.addColorStop(0.68, rgba(color, dark ? 0.24 : 0.19, dark));
  grad.addColorStop(0.92, rgba(darken(color, 0.12), dark ? 0.28 : 0.24, dark));
  grad.addColorStop(1, rgba(color, 0, dark));

  trace();
  g.fillStyle = grad;
  g.fill();

  return c;
}

// ---------------------------------------------------------------------------
// 4. LIVING POLLINATING BUTTERFLIES (Seek → Land → Perch & Bow Bloom → Depart)
// ---------------------------------------------------------------------------

export interface FlowerVisitTarget {
  id: number;
  x: number;
  y: number;
  open: boolean;
  onVisit: (dt: number) => void;
}

export interface Pollinator {
  sprite: ButterflySprite;
  x: number;
  y: number;
  vx: number;
  vy: number;
  heading: number;
  wingPhase: number;
  scale: number;
  state: 'cruising' | 'landing' | 'perched' | 'departing';
  targetId: number | null;
  stateTimer: number;
  wanderPhase: number;
  pollenTick: number;
}

export function createPollinator(
  sprite: ButterflySprite,
  x: number,
  y: number,
  scale: number,
  rng: () => number,
): Pollinator {
  const angle = range(rng, -0.6, 0.6);
  return {
    sprite,
    x,
    y,
    vx: Math.cos(angle) * 34,
    vy: Math.sin(angle) * 18,
    heading: angle,
    wingPhase: range(rng, 0, Math.PI * 2),
    scale,
    state: 'cruising',
    targetId: null,
    stateTimer: range(rng, 1.0, 2.8),
    wanderPhase: range(rng, 0, Math.PI * 2),
    pollenTick: 0,
  };
}

export function stepAndDrawPollinator(
  ctx: CanvasRenderingContext2D,
  b: Pollinator,
  targets: FlowerVisitTarget[],
  width: number,
  height: number,
  pointer: { x: number; y: number; active: boolean },
  now: number,
  dt: number,
  still: boolean,
  onPollenSpark?: (x: number, y: number) => void,
): void {
  if (still) {
    stampButterfly(ctx, b.sprite, b.x, b.y, b.heading, b.wanderPhase, b.scale);
    return;
  }

  const findTargetById = (id: number | null): FlowerVisitTarget | undefined =>
    id === null ? undefined : targets.find((t) => t.id === id && t.open);

  const pickNextTarget = (avoidId: number | null): FlowerVisitTarget | undefined => {
    const open = targets.filter((t) => t.open && t.id !== avoidId);
    if (open.length === 0) return undefined;
    // Prefer a bloom at a pleasant scenic flight distance (110..420px away)
    const scenic = open.filter((t) => {
      const d = Math.hypot(t.x - b.x, t.y - b.y);
      return d > 95 && d < 460;
    });
    const pool = scenic.length > 0 ? scenic : open;
    return pool[Math.floor(Math.random() * pool.length)];
  };

  // Startle gently if the user's finger or cursor brushes close
  if (pointer.active) {
    const pdx = b.x - pointer.x;
    const pdy = b.y - pointer.y;
    const pDist = Math.hypot(pdx, pdy);
    if (pDist < 88 && pDist > 1) {
      if (b.state === 'perched' || b.state === 'landing') {
        b.state = 'departing';
        b.stateTimer = 0.75;
        b.targetId = null;
      }
      b.vx += (pdx / pDist) * 210 * dt;
      b.vy += ((pdy / pDist) - 0.35) * 210 * dt;
    }
  }

  let target = findTargetById(b.targetId);

  if (b.state === 'perched') {
    b.stateTimer -= dt;
    if (!target || b.stateTimer <= 0) {
      const oldId = b.targetId;
      b.state = 'departing';
      b.stateTimer = 0.65 + Math.random() * 0.45;
      const next = pickNextTarget(oldId);
      b.targetId = next ? next.id : null;
      b.vx = (Math.random() - 0.5) * 44;
      b.vy = -34 - Math.random() * 20;
    } else {
      // Follow the live swaying flower smoothly while perched!
      const lerp = 1 - Math.exp(-14 * dt);
      b.x += (target.x - b.x) * lerp;
      b.y += (target.y - 3 - b.y) * lerp;
      target.onVisit(dt);

      // Slow, peaceful breathing wing-fold while sipping nectar
      b.wingPhase += dt * 1.45;
      b.pollenTick += dt;
      if (b.pollenTick > 0.85 && onPollenSpark) {
        b.pollenTick = 0;
        onPollenSpark(target.x, target.y);
      }

      // Gently open-and-rest wing posture
      const restFlap = 0.28 + Math.pow(Math.abs(Math.sin(b.wingPhase)), 1.6) * 0.68;
      const w = b.sprite.wing.width / 3;
      const h = b.sprite.wing.height / 3;
      const bh = b.sprite.body.height / 3;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.heading);
      ctx.scale(b.scale, b.scale);
      ctx.save();
      ctx.scale(1, restFlap);
      ctx.drawImage(b.sprite.wing, -w * 0.46, -h + 2, w, h);
      ctx.restore();
      ctx.save();
      ctx.scale(1, -restFlap);
      ctx.drawImage(b.sprite.wing, -w * 0.46, -h + 2, w, h);
      ctx.restore();
      ctx.drawImage(b.sprite.body, -w * 0.46, -bh * 0.5, w, bh);
      ctx.restore();
      return;
    }
  }

  if (b.state === 'departing') {
    b.stateTimer -= dt;
    b.vy -= 14 * dt;
    b.wingPhase += dt * 8.4; // brisk flutter lift-off
    if (b.stateTimer <= 0) {
      b.state = 'cruising';
      b.stateTimer = 2.0 + Math.random() * 2.5;
    }
  } else {
    if (!target) {
      const next = pickNextTarget(null);
      b.targetId = next ? next.id : null;
      target = next;
    }

    if (target) {
      const dx = target.x - b.x;
      const dy = target.y - 3 - b.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 10) {
        b.state = 'perched';
        b.stateTimer = 2.0 + Math.random() * 2.4;
        b.pollenTick = 0.4;
        if (onPollenSpark) onPollenSpark(target.x, target.y);
      } else {
        b.state = dist < 56 ? 'landing' : 'cruising';
        const desiredSpeed = dist < 56 ? 16 + (dist / 56) * 40 : 54;
        // Organic curved fluttering arc toward the bloom
        const flutter = dist < 44 ? 0.15 : 1.0;
        const arcX = Math.cos(now * 1.4 + b.wanderPhase) * 16 * flutter;
        const arcY = Math.sin(now * 2.1 + b.wanderPhase) * 14 * flutter;
        const dirX = dx / dist;
        const dirY = dy / dist;
        const steerLerp = 1 - Math.exp(-(dist < 56 ? 4.8 : 2.2) * dt);
        b.vx += (dirX * desiredSpeed + arcX - b.vx) * steerLerp;
        b.vy += (dirY * desiredSpeed + arcY - b.vy) * steerLerp;
        b.wingPhase += dt * (dist < 42 ? 4.2 : 6.4);
      }
    } else {
      // Gentle open-air cruise if no flower is currently open
      const steerLerp = 1 - Math.exp(-1.5 * dt);
      b.vx += (Math.cos(now * 0.45 + b.wanderPhase) * 42 - b.vx) * steerLerp;
      b.vy += (Math.sin(now * 0.72 + b.wanderPhase) * 20 - b.vy) * steerLerp;
      b.wingPhase += dt * 5.8;
    }
  }

  b.x += b.vx * dt;
  b.y += b.vy * dt;

  // Softly keep inside canvas bounds
  if (b.x < 16) b.vx += 60 * dt;
  if (b.x > width - 16) b.vx -= 60 * dt;
  if (b.y < 16) b.vy += 60 * dt;
  if (b.y > height - 22) b.vy -= 60 * dt;

  const targetHeading = Math.atan2(b.vy, b.vx);
  let diff = targetHeading - b.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  b.heading += diff * (1 - Math.exp(-8 * dt));

  stampButterfly(ctx, b.sprite, b.x, b.y, b.heading, b.wingPhase, b.scale);
}

// ---------------------------------------------------------------------------
// 5. RARE STORYBOOK CAMEO — IRIDESCENT WATERCOLOR DRAGONFLY
// ---------------------------------------------------------------------------

export interface DragonflySprite {
  body: HTMLCanvasElement;
  wing: HTMLCanvasElement;
  size: number;
}

export function createDragonflySprite(dark: boolean): DragonflySprite {
  const size = 24;
  const dpr = 3;
  const w = 64;
  const h = 44;

  const body = document.createElement('canvas');
  body.width = w * dpr;
  body.height = h * dpr;
  const bg = body.getContext('2d');
  if (bg) {
    bg.setTransform(dpr, 0, 0, dpr, 0, 0);
    bg.translate(w * 0.56, h * 0.5);

    // Slender iridescent turquoise-verdigris abdomen
    const grad = bg.createLinearGradient(-26, 0, 12, 0);
    grad.addColorStop(0, rgba(PIGMENTS.turquoise, 0.9, dark));
    grad.addColorStop(0.55, rgba(PIGMENTS.verdigris, 0.92, dark));
    grad.addColorStop(1, rgba(PIGMENTS.sapphire, 0.95, dark));
    bg.strokeStyle = grad;
    bg.lineCap = 'round';
    bg.lineWidth = 2.0;
    bg.beginPath();
    bg.moveTo(-24, 0);
    bg.lineTo(7, 0);
    bg.stroke();

    // Thorax & tiny golden glint head
    bg.fillStyle = rgba(PIGMENTS.verdigris, 0.95, dark);
    bg.beginPath();
    bg.ellipse(6, 0, 4.2, 2.5, 0, 0, Math.PI * 2);
    bg.fill();

    bg.fillStyle = rgba(PIGMENTS.sunflower, 0.9, dark);
    bg.beginPath();
    bg.arc(11, -1.1, 1.4, 0, Math.PI * 2);
    bg.arc(11, 1.1, 1.4, 0, Math.PI * 2);
    bg.fill();
  }

  const wing = document.createElement('canvas');
  wing.width = w * dpr;
  wing.height = h * dpr;
  const wg = wing.getContext('2d');
  if (wg) {
    wg.setTransform(dpr, 0, 0, dpr, 0, 0);
    wg.translate(w * 0.56, h * 0.5);

    // Pair of gossamer translucent fore & hind wings on one side
    const drawPair = (angle: number, len: number, wid: number) => {
      wg.save();
      wg.rotate(angle);
      const g = wg.createLinearGradient(0, 0, 0, -len);
      g.addColorStop(0, dark ? 'rgba(180, 238, 255, 0.42)' : 'rgba(142, 215, 224, 0.34)');
      g.addColorStop(0.6, dark ? 'rgba(225, 248, 255, 0.24)' : 'rgba(255, 252, 240, 0.36)');
      g.addColorStop(1, 'rgba(200, 238, 246, 0.08)');
      wg.fillStyle = g;
      wg.strokeStyle = dark ? 'rgba(190, 232, 248, 0.38)' : 'rgba(62, 92, 96, 0.24)';
      wg.lineWidth = 0.55;
      wg.beginPath();
      wg.ellipse(0, -len * 0.52, wid, len * 0.5, 0, 0, Math.PI * 2);
      wg.fill();
      wg.stroke();
      wg.restore();
    };

    wg.translate(4, 0);
    drawPair(0.14, 17, 2.7);
    drawPair(-0.18, 15, 2.4);
  }

  return { body, wing, size };
}

export interface DragonflyCameo {
  sprite: DragonflySprite;
  active: boolean;
  cooldown: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  heading: number;
  waypoints: { x: number; y: number; hover: number }[];
  wpIndex: number;
  hoverTimer: number;
}

export function createDragonflyCameo(dark: boolean, rng: () => number): DragonflyCameo {
  return {
    sprite: createDragonflySprite(dark),
    active: false,
    cooldown: range(rng, 5.5, 11.5),
    x: -60,
    y: 80,
    vx: 0,
    vy: 0,
    heading: 0,
    waypoints: [],
    wpIndex: 0,
    hoverTimer: 0,
  };
}

export function stepAndDrawDragonfly(
  ctx: CanvasRenderingContext2D,
  df: DragonflyCameo,
  width: number,
  height: number,
  now: number,
  dt: number,
  still: boolean,
): void {
  if (still) return;

  if (!df.active) {
    df.cooldown -= dt;
    if (df.cooldown <= 0) {
      df.active = true;
      const fromLeft = Math.random() < 0.5;
      df.x = fromLeft ? -45 : width + 45;
      df.y = height * (0.2 + Math.random() * 0.28);
      df.heading = fromLeft ? 0 : Math.PI;
      df.vx = 0;
      df.vy = 0;
      const x1 = width * (fromLeft ? 0.28 + Math.random() * 0.22 : 0.52 + Math.random() * 0.22);
      const x2 = width * (fromLeft ? 0.62 + Math.random() * 0.2 : 0.18 + Math.random() * 0.2);
      df.waypoints = [
        { x: x1, y: height * (0.18 + Math.random() * 0.28), hover: 1.4 + Math.random() * 1.1 },
        { x: x2, y: height * (0.16 + Math.random() * 0.26), hover: 1.0 + Math.random() * 0.9 },
        { x: fromLeft ? width + 70 : -70, y: height * (0.12 + Math.random() * 0.24), hover: 0 },
      ];
      df.wpIndex = 0;
      df.hoverTimer = 0;
    }
    return;
  }

  const wp = df.waypoints[df.wpIndex];
  if (!wp) {
    df.active = false;
    df.cooldown = 16 + Math.random() * 12;
    return;
  }

  const dx = wp.x - df.x;
  const dy = wp.y - df.y;
  const dist = Math.hypot(dx, dy);

  if (dist < 14) {
    if (df.hoverTimer < wp.hover) {
      df.hoverTimer += dt;
      // Poised midair hover with delicate bobbing
      const brake = Math.exp(-7 * dt);
      df.vx *= brake;
      df.vy *= brake;
      df.y += Math.sin(now * 5.2) * 5 * dt;
    } else {
      df.wpIndex++;
      df.hoverTimer = 0;
    }
  } else {
    // Swift, graceful darting flight!
    const speed = Math.min(230, 85 + dist * 1.15);
    const lerp = 1 - Math.exp(-5.2 * dt);
    df.vx += ((dx / dist) * speed - df.vx) * lerp;
    df.vy += ((dy / dist) * speed - df.vy) * lerp;
  }

  df.x += df.vx * dt;
  df.y += df.vy * dt;

  if (Math.hypot(df.vx, df.vy) > 14) {
    const targetH = Math.atan2(df.vy, df.vx);
    let diff = targetH - df.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    df.heading += diff * (1 - Math.exp(-10 * dt));
  }

  // Shimmering high-frequency translucent dragonfly wings
  const shimmer = 0.65 + Math.sin(now * 46) * 0.32;
  const w = df.sprite.body.width / 3;
  const h = df.sprite.body.height / 3;

  ctx.save();
  ctx.translate(df.x, df.y);
  ctx.rotate(df.heading);

  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.scale(1, shimmer);
  ctx.drawImage(df.sprite.wing, -w * 0.56, -h * 0.5, w, h);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.scale(1, -shimmer);
  ctx.drawImage(df.sprite.wing, -w * 0.56, -h * 0.5, w, h);
  ctx.restore();

  ctx.drawImage(df.sprite.body, -w * 0.56, -h * 0.5, w, h);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 6. WHISPERED RENAISSANCE NATURALIST PENCIL NOTES (on Tap-to-Plant)
// ---------------------------------------------------------------------------

export interface BotanicalNote {
  text: string;
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

export function drawBotanicalNotes(
  ctx: CanvasRenderingContext2D,
  notes: BotanicalNote[],
  width: number,
  dark: boolean,
  dt: number,
): void {
  if (notes.length === 0) return;
  ctx.save();
  ctx.font = 'italic 500 13px "Jag Press", Georgia, serif';
  ctx.textAlign = 'center';

  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i];
    n.age += dt;
    if (n.age >= n.maxAge) {
      notes.splice(i, 1);
      continue;
    }
    const fadeIn = Math.min(1, n.age / 0.55);
    const fadeOut = n.age > n.maxAge - 1.1 ? Math.max(0, (n.maxAge - n.age) / 1.1) : 1;
    const alpha = fadeIn * fadeOut * (dark ? 0.58 : 0.48);
    const nx = Math.max(72, Math.min(width - 72, n.x));
    const ny = Math.max(20, n.y - n.age * 4.5);

    ctx.fillStyle = dark ? `rgba(214, 224, 240, ${alpha})` : `rgba(68, 56, 46, ${alpha})`;
    ctx.fillText(n.text, nx, ny);
  }
  ctx.restore();
}
