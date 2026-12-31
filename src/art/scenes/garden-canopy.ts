import type { ArtContext, ArtScene, FlowerSpecies, LeafShape, RGB } from '../types';
import { createRng, pick, range } from '../noise';
import { drawWashBlob } from '../primitives/watercolor';
import {
  createButterflySprite,
  createFlowerSprite,
  createLeafSprite,
  createPetalSprite,
  createPollenSprite,
  type FlowerSprite,
  type OpticalPlane,
} from '../primitives/botanical';
import {
  createBleedSprite,
  createPollinator,
  createSunbeamField,
  createWindField,
  drawBotanicalNotes,
  drawSunbeams,
  getTerroirProfile,
  LATIN_NAMES,
  sampleSunlight,
  sampleWind,
  stepAndDrawPollinator,
  stepWindField,
  type BotanicalNote,
  type FlowerVisitTarget,
  type Pollinator,
  type SunbeamField,
  type WindField,
} from '../primitives/atmosphere';
import { createPainterStudy, drawPaintedFlower, type PainterStudy } from '../primitives/painter';
import {
  captureArchivalPlate,
  drawTerroirPlate,
  plateNumberFromMeta,
  samplePranaBreath,
  type PlateHitZones,
  type TerroirProfile,
} from '../primitives/marginalia';
import {
  createMultiCameoDirector,
  drawJagColophonPlate,
  stepAndDrawMultiCameos,
  type MultiCameoDirector,
} from '../primitives/cameos';
import { GARDEN_GREENS, lighten, PIGMENTS } from '../palette';

interface BloomingLeaf {
  sprite: HTMLCanvasElement;
  baseAngle: number;
  spreadAngle: number;
  dist: number;
  scale: number;
  delay: number;
}

type SizeTier = 'hero' | 'medium' | 'petite';

interface DriftCluster {
  x: number;
  y: number;
  axisX: number;
  axisY: number;
  spreadLong: number;
  spreadShort: number;
}

interface FlowerEntry {
  preset: SpeciesPreset;
  seedBase: string;
  sprites: Partial<Record<OpticalPlane, FlowerSprite>>;
  study?: PainterStudy;
  bleed?: HTMLCanvasElement;
}

interface LivingBloom {
  id: number;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  pushX: number;
  pushY: number;
  visitDip: number;
  visitTilt: number;
  visitedThisFrame: boolean;
  plane: OpticalPlane;
  entry: FlowerEntry;
  sprite: FlowerSprite;
  tier: SizeTier;
  scale: number;
  rot: number;
  leaves: BloomingLeaf[];
  phase: number;
  driftAmpX: number;
  driftAmpY: number;
  age: number;
  lifeSpan: number;
  shedDone: boolean;
  gustShedCooldown: number;
  userPlanted?: boolean;
}

interface DriftingPetal {
  sprite: HTMLCanvasElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  phase: number;
  alpha: number;
  life?: number;
  maxLife?: number;
}

interface PollenMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  speed: number;
  phase: number;
  life?: number;
  maxLife?: number;
}

interface SpeciesPreset {
  species: FlowerSpecies;
  color: RGB;
  accent?: RGB;
  tier: SizeTier;
  baseRadius: number;
  leafShape: LeafShape;
}

/**
 * Full-spectrum Grand Cru English Cottage Garden catalog (default Burgundy terroir).
 */
const HEADER_CATALOG: SpeciesPreset[] = [
  // Grand Hero Focal Blooms
  { species: 'peony', color: PIGMENTS.sunflower, tier: 'hero', baseRadius: 31, leafShape: 'rose' },
  { species: 'iris', color: PIGMENTS.amethyst, accent: PIGMENTS.buttercup, tier: 'hero', baseRadius: 28, leafShape: 'lance' },
  { species: 'peony', color: PIGMENTS.apricot, tier: 'hero', baseRadius: 30, leafShape: 'rose' },
  { species: 'poppy', color: PIGMENTS.tangerine, tier: 'hero', baseRadius: 30, leafShape: 'fern' },
  { species: 'peony', color: PIGMENTS.crimson, tier: 'hero', baseRadius: 31, leafShape: 'rose' },
  { species: 'iris', color: PIGMENTS.sapphire, accent: PIGMENTS.sunflower, tier: 'hero', baseRadius: 27, leafShape: 'lance' },

  // Medium Sculptural & Star Blooms
  { species: 'tulip', color: PIGMENTS.sunflower, accent: PIGMENTS.tangerine, tier: 'medium', baseRadius: 22, leafShape: 'lance' },
  { species: 'anemone', color: PIGMENTS.turquoise, tier: 'medium', baseRadius: 22, leafShape: 'fern' },
  { species: 'tulip', color: PIGMENTS.plum, accent: PIGMENTS.ivory, tier: 'medium', baseRadius: 22, leafShape: 'lance' },
  { species: 'bluebell', color: PIGMENTS.lavender, tier: 'medium', baseRadius: 19, leafShape: 'lance' },
  { species: 'cosmos', color: PIGMENTS.buttercup, tier: 'medium', baseRadius: 23, leafShape: 'fern' },
  { species: 'anemone', color: PIGMENTS.ivory, tier: 'medium', baseRadius: 21, leafShape: 'fern' },
  { species: 'tulip', color: PIGMENTS.tangerine, accent: PIGMENTS.buttercup, tier: 'medium', baseRadius: 21, leafShape: 'lance' },
  { species: 'bluebell', color: PIGMENTS.turquoise, tier: 'medium', baseRadius: 19, leafShape: 'lance' },
  { species: 'poppy', color: PIGMENTS.vermilion, tier: 'medium', baseRadius: 23, leafShape: 'fern' },
  { species: 'iris', color: PIGMENTS.violet, accent: PIGMENTS.sunflower, tier: 'medium', baseRadius: 23, leafShape: 'lance' },
  { species: 'cosmos', color: PIGMENTS.apricot, tier: 'medium', baseRadius: 21, leafShape: 'fern' },
  { species: 'anemone', color: PIGMENTS.cobalt, tier: 'medium', baseRadius: 21, leafShape: 'fern' },

  // Petite Accent Sprays & Delicate Mini Blooms
  { species: 'forgetmenot', color: PIGMENTS.turquoise, accent: PIGMENTS.buttercup, tier: 'petite', baseRadius: 17, leafShape: 'rose' },
  { species: 'cosmos', color: PIGMENTS.sunflower, tier: 'petite', baseRadius: 15, leafShape: 'fern' },
  { species: 'forgetmenot', color: PIGMENTS.lavender, accent: PIGMENTS.apricot, tier: 'petite', baseRadius: 17, leafShape: 'rose' },
  { species: 'anemone', color: PIGMENTS.tangerine, tier: 'petite', baseRadius: 15, leafShape: 'fern' },
  { species: 'forgetmenot', color: PIGMENTS.cerulean, accent: PIGMENTS.sunflower, tier: 'petite', baseRadius: 17, leafShape: 'rose' },
  { species: 'cosmos', color: PIGMENTS.ivory, tier: 'petite', baseRadius: 15, leafShape: 'fern' },
];

/**
 * Header Scene: "Painted-From-Scratch English Garden"
 * Flowers visibly paint themselves stroke-by-stroke onto cold-press cotton paper
 * (wet wash → sepia ink contour guidelines → petal-by-petal brushwork → golden stamens),
 * guided by Terroir palettes, coherent hot-yoga breath cadence, rolling summer gusts,
 * Komorebi sunbeams, and living pollinating butterflies.
 */
export function createGardenCanopyScene(): ArtScene {
  let washCanvas: HTMLCanvasElement | null = null;
  let pollenSprite: HTMLCanvasElement | null = null;
  let sunField: SunbeamField | null = null;
  let windField: WindField = createWindField(() => 0.5);
  let blooms: LivingBloom[] = [];
  let clusters: DriftCluster[] = [];
  let petals: DriftingPetal[] = [];
  let petalSprites: HTMLCanvasElement[] = [];
  let leavesByShape: Record<LeafShape, HTMLCanvasElement[]> = {
    rose: [],
    lance: [],
    fern: [],
  };
  let flowerEntries: FlowerEntry[] = [];
  let butterflies: Pollinator[] = [];
  let pollen: PollenMote[] = [];
  let cameoDir: MultiCameoDirector | null = null;
  let currentProfile: TerroirProfile = getTerroirProfile('burgundy', 'summer');
  let plateHitZones: PlateHitZones | null = null;
  let shutterFlash = 0;
  let notes: BotanicalNote[] = [];
  let nextBloomId = 1;
  let currentDark = false;

  const getPlaneSprite = (entry: FlowerEntry, plane: OpticalPlane): FlowerSprite => {
    const resolvedPlane: OpticalPlane =
      plane === 'near' && entry.preset.tier === 'petite' ? 'mid' : plane;
    let sp = entry.sprites[resolvedPlane];
    if (!sp) {
      sp = createFlowerSprite(
        entry.preset.species,
        entry.preset.color,
        `${entry.seedBase}-${resolvedPlane}`,
        currentDark,
        entry.preset.baseRadius,
        entry.preset.accent,
        resolvedPlane,
      );
      entry.sprites[resolvedPlane] = sp;
    }
    return sp;
  };

  const getStudy = (entry: FlowerEntry, radial: boolean): PainterStudy => {
    if (!entry.study) {
      entry.study = createPainterStudy(
        entry.preset.species,
        entry.preset.color,
        entry.preset.accent,
        entry.seedBase,
        currentDark,
        entry.preset.baseRadius,
        radial,
      );
    }
    return entry.study;
  };

  const getBleed = (entry: FlowerEntry): HTMLCanvasElement => {
    if (!entry.bleed) {
      entry.bleed = createBleedSprite(entry.preset.color, `${entry.seedBase}-bleed`, currentDark);
    }
    return entry.bleed;
  };

  const visualRadius = (tier: SizeTier, scale: number): number => {
    const base = tier === 'hero' ? 36 : tier === 'medium' ? 24 : 16;
    return base * scale;
  };

  const scaleForTier = (tier: SizeTier, plane: OpticalPlane, rng: () => number): number => {
    const planeMult = plane === 'far' ? 0.86 : plane === 'near' ? 1.08 : 1.0;
    if (tier === 'hero') return range(rng, 1.0, 1.24) * planeMult;
    if (tier === 'medium') return range(rng, 0.74, 1.0) * planeMult;
    return range(rng, 0.54, 0.84) * planeMult;
  };

  const buildLeaves = (
    rng: () => number,
    shape: LeafShape,
    radial: boolean,
    count: number,
  ): BloomingLeaf[] => {
    const bank = leavesByShape[shape];
    const out: BloomingLeaf[] = [];
    if (!radial) {
      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const spread = 0.28 + Math.floor(i / 2) * 0.28 + range(rng, -0.1, 0.1);
        out.push({
          sprite: pick(rng, bank),
          baseAngle: -Math.PI * 0.5 + side * spread,
          spreadAngle: side * 0.25,
          dist: range(rng, 4, 10),
          scale: range(rng, 0.65, 1.05),
          delay: i * 0.08,
        });
      }
      return out;
    }

    const startAngle = range(rng, 0, Math.PI * 2);
    for (let i = 0; i < count; i++) {
      const a = startAngle + (i / count) * Math.PI * 2 + range(rng, -0.34, 0.34);
      out.push({
        sprite: pick(rng, bank),
        baseAngle: a,
        spreadAngle: range(rng, -0.24, 0.24),
        dist: range(rng, 5, 13),
        scale: range(rng, 0.54, 0.96),
        delay: i * 0.09,
      });
    }
    return out;
  };

  const spriteYBounds = (
    sprite: FlowerSprite,
    scale: number,
    height: number,
  ): [number, number] => {
    const topReach = sprite.height * sprite.anchorY * scale;
    const bottomReach = sprite.height * (1 - sprite.anchorY) * scale;
    const minY = Math.max(16, topReach * 0.86);
    const maxY = Math.max(minY + 12, Math.min(height - 14, height - bottomReach * 0.86));
    return [minY, maxY];
  };

  const pickOrganicPosition = (
    width: number,
    height: number,
    sprite: FlowerSprite,
    tier: SizeTier,
    scale: number,
    rng: () => number,
    ignoreIndex = -1,
    forcedClusterIdx?: number,
  ): { x: number; y: number } => {
    const [minY, maxY] = spriteYBounds(sprite, scale, height);
    const padX = Math.min(34, Math.max(18, visualRadius(tier, scale) * 0.72));
    const myRad = visualRadius(tier, scale);

    let bestX = range(rng, padX, Math.max(padX + 1, width - padX));
    let bestY = range(rng, minY, maxY);
    let bestScore = -1e9;

    const candidates = 28;
    for (let c = 0; c < candidates; c++) {
      let cx: number;
      let cy: number;

      const useCluster =
        clusters.length > 0 && (forcedClusterIdx !== undefined ? c < 18 : rng() < 0.6);

      if (useCluster) {
        const cl =
          forcedClusterIdx !== undefined
            ? clusters[forcedClusterIdx % clusters.length]
            : clusters[Math.floor(rng() * clusters.length)];
        const g1 = (rng() + rng() + rng() - 1.5) * 1.15;
        const g2 = (rng() + rng() - 1.0) * 1.1;
        const tierStretch = tier === 'hero' ? 0.62 : tier === 'medium' ? 0.95 : 1.18;
        const along = g1 * cl.spreadLong * tierStretch;
        const across = g2 * cl.spreadShort * tierStretch;
        cx = cl.x + cl.axisX * along - cl.axisY * across;
        cy = cl.y + cl.axisY * along + cl.axisX * across;
      } else {
        cx = range(rng, padX, Math.max(padX + 1, width - padX));
        cy = range(rng, minY, maxY);
      }

      cx = Math.max(padX, Math.min(width - padX, cx));
      cy = Math.max(minY, Math.min(maxY, cy));

      let score = rng() * 14;
      let minDistRatio = 99;

      for (let j = 0; j < blooms.length; j++) {
        if (j === ignoreIndex) continue;
        const other = blooms[j];
        const dx = cx - other.baseX;
        const dy = cy - other.baseY;
        const dist = Math.hypot(dx, dy);
        const oRad = visualRadius(other.tier, other.scale);

        const comfortDist =
          (myRad + oRad) * (tier === 'petite' || other.tier === 'petite' ? 0.72 : 0.94);
        const ratio = dist / Math.max(14, comfortDist);
        if (ratio < minDistRatio) minDistRatio = ratio;

        if (dist < comfortDist) {
          const overlap = comfortDist - dist;
          score -= overlap * overlap * 0.42;
        }

        if (Math.abs(dx) < Math.min(200, width * 0.34) && Math.abs(dy) < 22) {
          score -= (22 - Math.abs(dy)) * 1.9;
        }
      }

      if (minDistRatio >= 0.95 && minDistRatio <= 1.75) {
        score += 18;
      }

      const normX = cx / Math.max(1, width);
      const normY = cy / Math.max(1, height);
      if (normX > 0.34 && normX < 0.66 && normY > 0.78) {
        score -= (normY - 0.78) * 110;
      }

      // Keep top-left ("Copyright 2026 — Jag") and top-right ("Pl. I · Blog · ... ⌜ƒ/1.4⌝") plate corners spotless
      // Check the flower's actual top petal reach (cy - myRad), not just its stem center!
      const leftPlateW = width < 560 ? 185 : 230;
      const rightPlateW = width < 560 ? 250 : 430;
      const topEdge = cy - myRad * 1.05;
      const inLeftPlate = cx - myRad * 0.9 < leftPlateW;
      const inRightPlate = cx + myRad * 0.9 > width - rightPlateW;
      if (topEdge < 52 && (inLeftPlate || inRightPlate)) {
        score -= (52 - topEdge) * 9.5;
      }

      if (score > bestScore) {
        bestScore = score;
        bestX = cx;
        bestY = cy;
      }
    }

    return { x: bestX, y: bestY };
  };

  const spawnPetal = (x: number, y: number, burst = false, windDir = 1) => {
    if (petalSprites.length === 0 || petals.length > 42) return;
    const angle = Math.random() * Math.PI * 2;
    const spd = burst ? 18 + Math.random() * 38 : 14 + Math.random() * 18;
    petals.push({
      sprite: petalSprites[Math.floor(Math.random() * petalSprites.length)],
      x,
      y,
      vx: burst ? Math.cos(angle) * spd : windDir * spd,
      vy: burst ? Math.sin(angle) * spd - 10 : 3 + Math.random() * 8,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 1.5,
      size: 10 + Math.random() * 10,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.86,
      life: 0,
      maxLife: burst ? 2.6 + Math.random() * 1.2 : 4.0 + Math.random() * 1.8,
    });
  };

  const spawnPollenSpark = (x: number, y: number) => {
    if (pollen.length > 36) return;
    pollen.push({
      x: x + (Math.random() - 0.5) * 12,
      y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 14,
      vy: -8 - Math.random() * 12,
      size: 8 + Math.random() * 6,
      speed: 4,
      phase: Math.random() * Math.PI * 2,
      life: 0,
      maxLife: 1.8 + Math.random() * 1.0,
    });
  };

  const landingPointForBloom = (b: LivingBloom): { x: number; y: number } => {
    if (b.sprite.radial) return { x: b.x, y: b.y };
    return { x: b.x, y: b.y - b.sprite.height * b.sprite.anchorY * b.scale * 0.52 };
  };

  return {
    id: 'garden-canopy',
    label: 'Painted English Garden',
    description:
      'Flowers visibly paint themselves stroke-by-stroke from scratch onto cotton paper with Terroir moods, Komorebi light & pollinating butterflies.',

    mount(ctx: ArtContext) {
      blooms = [];
      clusters = [];
      petals = [];
      butterflies = [];
      pollen = [];
      notes = [];
      plateHitZones = null;
      shutterFlash = 0;
      nextBloomId = 1;

      const { width, height, dpr, dark, still } = ctx;
      currentDark = dark;
      const rng = still
        ? ctx.rng(`garden-bloom-drift-v7-${ctx.terroir}`)
        : createRng(`${ctx.meta.slug}:canopy-live:${Math.random().toString(36).slice(2)}`);

      const isCompact = width < 640;
      currentProfile = getTerroirProfile(ctx.terroir, ctx.season);
      const profile = currentProfile;
      windField = createWindField(rng);
      sunField = createSunbeamField(width, height, dark, rng, profile.id);

      // 1. Asymmetric 2D drift clusters at alternating elevations & diagonal tilts
      const clusterCount = isCompact ? 3 : Math.min(6, Math.max(4, Math.round(width / 235)));
      const yLevels = isCompact ? [0.24, 0.72, 0.34] : [0.22, 0.74, 0.28, 0.72, 0.24, 0.66];
      const yOffset = Math.floor(rng() * yLevels.length);

      const rawWeights: number[] = [];
      let totalW = 0;
      for (let i = 0; i < clusterCount; i++) {
        const w = range(rng, 0.55, 1.55);
        rawWeights.push(w);
        totalW += w;
      }
      let acc = 0;
      for (let i = 0; i < clusterCount; i++) {
        acc += rawWeights[i];
        const frac = (acc - rawWeights[i] * 0.5) / totalW;
        const cx = width * (0.07 + frac * 0.86) + range(rng, -24, 24);
        const baseYFrac = yLevels[(i + yOffset) % yLevels.length];
        const cy = height * Math.max(0.18, Math.min(0.78, baseYFrac + range(rng, -0.09, 0.09)));
        const tiltSign = i % 2 === 0 ? 1 : -1;
        const tilt = tiltSign * range(rng, 0.38, 1.02);
        clusters.push({
          x: Math.max(36, Math.min(width - 36, cx)),
          y: cy,
          axisX: Math.cos(tilt),
          axisY: Math.sin(tilt),
          spreadLong: isCompact ? range(rng, 48, 86) : range(rng, 72, 132),
          spreadShort: isCompact ? range(rng, 28, 52) : range(rng, 38, 68),
        });
      }

      // 2. Mirrored Ghibli sage-green & sunlit-ochre watercolor canopy washes (matching footer meadow!)
      washCanvas = document.createElement('canvas');
      washCanvas.width = Math.max(1, Math.round(width * dpr));
      washCanvas.height = Math.max(1, Math.round(height * dpr));
      const wCtx = washCanvas.getContext('2d');
      if (wCtx) {
        wCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        wCtx.clearRect(0, 0, width, height);

        // Pass A: Continuous undulating sage, moss & warm ochre canopy clouds across the upper garden
        const washCount = Math.max(5, Math.ceil(width / 210));
        for (let i = 0; i < washCount; i++) {
          const u = i / Math.max(1, washCount - 1);
          const wx = width * u + range(rng, -50, 50);
          const env = 0.5 + Math.sin(u * Math.PI * 2.1 + 0.5) * 0.25 + Math.cos(u * Math.PI) * 0.22;
          const wy = height * (0.04 + env * 0.26);
          const col =
            i % 3 === 0 ? GARDEN_GREENS[1] : i % 3 === 1 ? GARDEN_GREENS[0] : PIGMENTS.ochre;
          drawWashBlob(
            wCtx,
            wx,
            wy,
            width * range(rng, 0.18, 0.28),
            height * range(rng, 0.34, 0.52),
            lighten(col, dark ? 0 : 0.14),
            ctx.rng(`canopy-sage-${profile.id}-${i}-${Math.round(wx)}`),
            dark,
            { layers: 4, intensity: dark ? 0.58 : 0.5 },
          );
        }

        // Pass B: Soft mid-canopy garden sage haze bridging open sky pockets behind blooms & cameos
        const midCount = isCompact ? 3 : 4;
        for (let i = 0; i < midCount; i++) {
          const u = (i + 0.5) / midCount;
          const wx = width * u + range(rng, -42, 42);
          const wy = height * range(rng, 0.38, 0.56);
          const col = i % 2 === 0 ? GARDEN_GREENS[2] : GARDEN_GREENS[1];
          drawWashBlob(
            wCtx,
            wx,
            wy,
            width * range(rng, 0.18, 0.26),
            height * range(rng, 0.26, 0.38),
            lighten(col, dark ? 0 : 0.18),
            ctx.rng(`canopy-mid-sage-${profile.id}-${i}`),
            dark,
            { layers: 3, intensity: dark ? 0.36 : 0.32 },
          );
        }

        // Pass C: Subtle chromatic terroir mist pooled organically beneath the floral drifts
        const washCols = profile.washes;
        clusters.forEach((cl, i) => {
          drawWashBlob(
            wCtx,
            cl.x + range(rng, -22, 22),
            cl.y + range(rng, -18, 18),
            cl.spreadLong * range(rng, 1.25, 1.7),
            cl.spreadShort * range(rng, 1.35, 1.85),
            lighten(washCols[i % washCols.length], dark ? 0 : 0.24),
            ctx.rng(`drift-wash-${profile.id}-${i}-${Math.round(cl.x)}`),
            dark,
            { layers: 3, intensity: dark ? 0.42 : 0.3 },
          );
        });

        // Pass D: Seamless bottom paper dissolve so the sage canopy melts cleanly into cotton paper
        // right above "Jag · terroir, craft & intelligent systems" with zero hard seam!
        wCtx.save();
        wCtx.globalCompositeOperation = 'destination-out';
        const fadeGrad = wCtx.createLinearGradient(0, height * 0.72, 0, height);
        fadeGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        fadeGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.45)');
        fadeGrad.addColorStop(1, 'rgba(0, 0, 0, 1)');
        wCtx.fillStyle = fadeGrad;
        wCtx.fillRect(0, height * 0.72, width, height * 0.28 + 2);
        wCtx.restore();
      }

      // 3. Pre-bake leaf & petal sprites; lazy-cache flower sprites + painter studies on demand
      pollenSprite = createPollenSprite(dark);
      leavesByShape = {
        rose: GARDEN_GREENS.map((g, i) => createLeafSprite(g, `l-rose-${i}`, dark, 40, 'rose')),
        lance: GARDEN_GREENS.map((g, i) => createLeafSprite(g, `l-lance-${i}`, dark, 48, 'lance')),
        fern: GARDEN_GREENS.map((g, i) => createLeafSprite(g, `l-fern-${i}`, dark, 46, 'fern')),
      };

      const petalColors = profile.flowers;
      petalSprites = petalColors.map((c, i) => createPetalSprite(c, `drift-petal-${i}`, dark, 30));

      flowerEntries = HEADER_CATALOG.map((basePreset, i) => {
        const preset: SpeciesPreset =
          profile.id !== 'burgundy'
            ? {
                ...basePreset,
                color: profile.flowers[i % profile.flowers.length],
                accent: basePreset.accent
                  ? profile.accents[i % profile.accents.length]
                  : undefined,
              }
            : basePreset;
        return {
          preset,
          seedBase: `${ctx.meta.slug}-${profile.id}-hdr-${preset.species}-${i}`,
          sprites: {},
        };
      });

      // 4. Populate blooms across 3 optical depth planes — staggered so the viewer IMMEDIATELY
      //    sees blooms painting themselves from scratch stroke-by-stroke upon arrival!
      const shuffle = <T,>(arr: T[]): T[] => {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
      };

      const heroes = shuffle(flowerEntries.filter((e) => e.preset.tier === 'hero'));
      const mediums = shuffle(flowerEntries.filter((e) => e.preset.tier === 'medium'));
      const petites = shuffle(flowerEntries.filter((e) => e.preset.tier === 'petite'));

      const heroCount = isCompact ? 4 : Math.min(7, Math.max(5, Math.round(width / 195)));
      const mediumCount = isCompact ? 7 : Math.min(12, Math.max(8, Math.round(width / 118)));
      const petiteCount = isCompact ? 6 : Math.min(11, Math.max(7, Math.round(width / 120)));

      let globalIdx = 0;
      const placeTier = (pool: FlowerEntry[], count: number, tier: SizeTier) => {
        for (let i = 0; i < count; i++) {
          const entry = pool[i % pool.length];
          const plane: OpticalPlane =
            tier === 'hero'
              ? i < Math.ceil(count * 0.55)
                ? 'near'
                : i === count - 1
                  ? 'far'
                  : 'mid'
              : tier === 'medium'
                ? i % 3 === 0
                  ? 'far'
                  : i % 4 === 1
                    ? 'near'
                    : 'mid'
                : i % 2 === 0
                  ? 'far'
                  : 'mid';

          const sprite = getPlaneSprite(entry, plane);
          const scale = scaleForTier(tier, plane, rng);
          const clusterHint =
            tier === 'hero' && i < clusters.length
              ? i
              : rng() < 0.56
                ? Math.floor(rng() * clusters.length)
                : undefined;

          const pos = pickOrganicPosition(width, height, sprite, tier, scale, rng, -1, clusterHint);
          const lifeSpan = range(rng, 16, 26);

          // Live arrival choreography:
          // ~55% actively paint themselves from scratch over the first 4 seconds;
          // ~45% are freshly painted so butterflies already have real flowers to visit!
          const gIdx = globalIdx++;
          const initialAge = still
            ? lifeSpan * 0.48
            : gIdx % 5 === 0
              ? range(rng, 4.2, lifeSpan * 0.65)
              : gIdx % 5 === 1
                ? range(rng, 1.6, 2.7)
                : -range(rng, 0.0, 2.2); // staggered fresh paint start from scratch!

          const rot = sprite.radial ? range(rng, -1.2, 1.2) : range(rng, -0.32, 0.32);
          const leafCount = plane === 'far' ? 2 : tier === 'hero' ? 4 : tier === 'medium' ? 3 : 2;

          blooms.push({
            id: nextBloomId++,
            x: pos.x,
            y: pos.y,
            baseX: pos.x,
            baseY: pos.y,
            pushX: 0,
            pushY: 0,
            visitDip: 0,
            visitTilt: 0,
            visitedThisFrame: false,
            plane,
            entry,
            sprite,
            tier,
            scale,
            rot,
            leaves: buildLeaves(rng, entry.preset.leafShape, sprite.radial, leafCount),
            phase: range(rng, 0, Math.PI * 2),
            driftAmpX: range(rng, 1.3, 2.8),
            driftAmpY: range(rng, 1.1, 2.4),
            age: initialAge,
            lifeSpan,
            shedDone: false,
            gustShedCooldown: 0,
          });
        }
      };

      placeTier(heroes, heroCount, 'hero');
      placeTier(mediums, mediumCount, 'medium');
      placeTier(petites, petiteCount, 'petite');

      const planeOrder: Record<OpticalPlane, number> = { far: 0, mid: 1, near: 2 };
      const tierOrder: Record<SizeTier, number> = { petite: 0, medium: 1, hero: 2 };
      blooms.sort(
        (a, b) => planeOrder[a.plane] - planeOrder[b.plane] || tierOrder[a.tier] - tierOrder[b.tier],
      );

      // Place simultaneous 3x HiDPI living Renaissance activities in the widest open paper pockets!
      cameoDir = createMultiCameoDirector(
        width,
        height,
        profile.id,
        false,
        dark,
        rng,
        still,
        blooms.filter((b) => b.plane !== 'far').map((b) => ({ x: b.baseX, y: b.baseY })),
      );

      // 5. Slow drifting multicolored petals
      const petalCount = isCompact ? 7 : 12;
      for (let i = 0; i < petalCount; i++) {
        petals.push({
          sprite: petalSprites[i % petalSprites.length],
          x: range(rng, 0, width),
          y: range(rng, 10, height * 0.9),
          vx: range(rng, 7, 15),
          vy: range(rng, 2, 6),
          rot: range(rng, 0, Math.PI * 2),
          vrot: range(rng, -0.5, 0.5),
          size: range(rng, 10, 16),
          phase: range(rng, 0, Math.PI * 2),
          alpha: range(rng, 0.54, 0.84),
        });
      }

      // 6. Living Pollinating Butterflies
      const bfCount = isCompact ? 2 : 3;
      const bfSpecs = profile.butterflies;
      for (let i = 0; i < bfCount; i++) {
        const [col, acc] = bfSpecs[i % bfSpecs.length];
        butterflies.push(
          createPollinator(
            createButterflySprite(col, dark, 14, acc),
            width * range(rng, 0.16, 0.84),
            height * range(rng, 0.24, 0.72),
            range(rng, 0.84, 1.12),
            rng,
          ),
        );
      }

      // 7. Sunlit golden pollen motes
      const moteCount = isCompact ? 10 : 20;
      for (let i = 0; i < moteCount; i++) {
        pollen.push({
          x: range(rng, 0, width),
          y: range(rng, 10, height * 0.9),
          vx: 0,
          vy: 0,
          size: range(rng, 6.5, 12.5),
          speed: range(rng, 4.5, 10),
          phase: range(rng, 0, Math.PI * 2),
        });
      }
    },

    onTap(ctx, x, y) {
      if (plateHitZones) {
        // Interactive Top Banner Plate: Tap "⌜ƒ/1.4⌝" viewfinder to capture an archival postcard PNG!
        const sr = plateHitZones.shutterRect;
        if (x >= sr.x && x <= sr.x + sr.w && y >= sr.y && y <= sr.y + sr.h) {
          shutterFlash = 1.0;
          captureArchivalPlate(
            ctx.canvas,
            currentProfile,
            ctx.dark,
            plateNumberFromMeta(ctx.meta.plate, currentProfile.plateNumber),
          );
          notes.push({
            text: `Plate captured · ${currentProfile.label} · ƒ/1.4`,
            x: sr.x - 40,
            y: sr.y + 34,
            age: 0,
            maxAge: 2.8,
          });
          ctx.invalidate();
          return;
        }
      }

      if (flowerEntries.length === 0) return;
      if (blooms.length > 44) {
        const extra = blooms.findIndex((b) => b.userPlanted);
        if (extra !== -1) blooms.splice(extra, 1);
      }
      const rng = () => Math.random();
      const entry = flowerEntries[Math.floor(Math.random() * flowerEntries.length)];
      const plane: OpticalPlane = entry.preset.tier === 'petite' ? 'mid' : 'near';
      const sprite = getPlaneSprite(entry, plane);
      blooms.push({
        id: nextBloomId++,
        x,
        y,
        baseX: x,
        baseY: y,
        pushX: 0,
        pushY: 0,
        visitDip: 0,
        visitTilt: 0,
        visitedThisFrame: false,
        plane,
        entry,
        sprite,
        tier: entry.preset.tier,
        scale: scaleForTier(entry.preset.tier, plane, rng),
        rot: sprite.radial ? (Math.random() - 0.5) * 1.5 : (Math.random() - 0.5) * 0.36,
        leaves: buildLeaves(rng, entry.preset.leafShape, sprite.radial, 3),
        phase: Math.random() * Math.PI * 2,
        driftAmpX: 2.0,
        driftAmpY: 1.6,
        age: 0, // paints live from scratch right under the user's tap!
        lifeSpan: 26,
        shedDone: false,
        gustShedCooldown: 3,
        userPlanted: true,
      });

      notes.push({
        text: LATIN_NAMES[entry.preset.species] ?? entry.preset.species,
        x,
        y: y + (sprite.radial ? 34 : 18),
        age: 0,
        maxAge: 3.6,
      });

      for (let i = 0; i < 6; i++) spawnPetal(x, y, true);
      for (let i = 0; i < 3; i++) spawnPollenSpark(x, y);
      ctx.invalidate();
    },

    frame(ctx: ArtContext, now: number, dt: number): boolean | number {
      const { ctx: g, width, height, pointer, dark, still } = ctx;
      g.clearRect(0, 0, width, height);

      if (!still) {
        stepWindField(windField, width, dt, ctx.energy);
      }
      if (shutterFlash > 0) {
        shutterFlash = Math.max(0, shutterFlash - dt * 2.4);
      }

      // Hot-Yoga coherent breath cadence (~5.5s inhale / ~5.5s exhale)
      const prana = samplePranaBreath(now, still);

      if (washCanvas) {
        g.drawImage(washCanvas, 0, 0, width, height);
      }

      if (pollenSprite) {
        for (let i = pollen.length - 1; i >= 0; i--) {
          const m = pollen[i];
          const wSample = sampleWind(windField, m.x, now, m.phase, still, ctx.scrollVelocity);
          let lifeAlpha = 1;
          if (!still) {
            if (m.life !== undefined && m.maxLife !== undefined) {
              m.life += dt;
              if (m.life >= m.maxLife) {
                pollen.splice(i, 1);
                continue;
              }
              m.x += (m.vx + wSample.gustLocal * windField.direction * 35) * dt;
              m.y += m.vy * dt;
              lifeAlpha = Math.sin((m.life / m.maxLife) * Math.PI);
            } else {
              m.x = (m.x + (m.speed + wSample.gustLocal * 36) * dt + width + 18) % (width + 18);
              m.y += Math.sin(now * 0.65 + m.phase) * 3.0 * dt;
            }
          }
          const sunBoost = sunField ? sampleSunlight(sunField, m.x) : 0;
          const alpha =
            (0.24 + sunBoost * 0.48 + prana.warmth * 0.5 + Math.sin(now * 1.4 + m.phase) * 0.14) *
            lifeAlpha;
          g.globalAlpha = Math.max(0, Math.min(0.95, alpha));
          const sz = m.size * (1 + sunBoost * 0.25);
          g.drawImage(pollenSprite, m.x - sz / 2, m.y - sz / 2, sz, sz);
        }
        g.globalAlpha = 1;
      }

      const smoothLerp = 1 - Math.exp(-6.5 * dt);
      const visitLerp = 1 - Math.exp(-8.0 * dt);
      const visitTargets: FlowerVisitTarget[] = [];

      for (let i = 0; i < blooms.length; i++) {
        const b = blooms[i];
        const wind = sampleWind(windField, b.baseX, now, b.phase, still, ctx.scrollVelocity);

        if (!still) {
          b.age += dt;
          if (b.age < 0) continue; // Waiting for staggered paint cue on initial arrival

          if (b.gustShedCooldown > 0) b.gustShedCooldown -= dt;

          if (
            wind.gustLocal > 0.72 &&
            b.gustShedCooldown <= 0 &&
            b.age > 3.8 &&
            b.age < b.lifeSpan - 2.6 &&
            b.plane !== 'far' &&
            Math.random() < 0.012
          ) {
            b.gustShedCooldown = 7;
            spawnPetal(b.x, b.y, false, windField.direction);
          }

          const fadeStart = b.lifeSpan - 2.4;
          if (!b.shedDone && b.age >= fadeStart) {
            b.shedDone = true;
            const shedCount = b.tier === 'hero' ? 3 : 2;
            for (let s = 0; s < shedCount; s++) {
              spawnPetal(
                b.x + (Math.random() - 0.5) * 14,
                b.y + (Math.random() - 0.5) * 14,
                false,
                windField.direction,
              );
            }
          }

          if (b.age >= b.lifeSpan) {
            if (b.userPlanted) {
              blooms.splice(i, 1);
              i--;
              continue;
            }
            const rng = () => Math.random();
            const pool = flowerEntries.filter((e) => e.preset.tier === b.tier);
            const nextEntry = pool[Math.floor(Math.random() * pool.length)] ?? flowerEntries[0];
            const nextSprite = getPlaneSprite(nextEntry, b.plane);
            const nextScale = scaleForTier(b.tier, b.plane, rng);

            if (clusters.length > 0 && Math.random() < 0.22) {
              const ci = Math.floor(Math.random() * clusters.length);
              clusters[ci].x = Math.max(
                44,
                Math.min(width - 44, clusters[ci].x + (Math.random() - 0.5) * 90),
              );
              clusters[ci].y = Math.max(
                height * 0.18,
                Math.min(height * 0.8, clusters[ci].y + (Math.random() - 0.5) * 70),
              );
            }

            const pos = pickOrganicPosition(
              width,
              height,
              nextSprite,
              b.tier,
              nextScale,
              rng,
              i,
            );
            b.id = nextBloomId++;
            b.age = 0; // paints freshly from scratch in its new home!
            b.shedDone = false;
            b.gustShedCooldown = 4;
            b.lifeSpan = 16 + Math.random() * 11;
            b.baseX = pos.x;
            b.baseY = pos.y;
            b.entry = nextEntry;
            b.sprite = nextSprite;
            b.scale = nextScale;
            b.rot = nextSprite.radial
              ? (Math.random() - 0.5) * 1.8
              : (Math.random() - 0.5) * 0.42;
            b.leaves = buildLeaves(
              rng,
              nextEntry.preset.leafShape,
              nextSprite.radial,
              b.plane === 'far' ? 2 : b.tier === 'hero' ? 4 : b.tier === 'medium' ? 3 : 2,
            );
          }
        }

        const targetDip = b.visitedThisFrame ? 5.2 : 0;
        const targetTilt = b.visitedThisFrame ? 0.08 : 0;
        b.visitDip += (targetDip - b.visitDip) * visitLerp;
        b.visitTilt += (targetTilt - b.visitTilt) * visitLerp;
        b.visitedThisFrame = false;

        const leafGrow = still ? 1 : Math.max(0, Math.min(1, (b.age - 0.25) / 1.9));
        const fadeOut = still
          ? 1
          : b.age > b.lifeSpan - 2.4
            ? Math.max(0, (b.lifeSpan - b.age) / 2.4)
            : 1;
        const fadeEase = fadeOut * fadeOut * (3 - 2 * fadeOut);
        const planeAlpha = b.plane === 'far' ? 0.64 : b.plane === 'mid' ? 0.92 : 1.0;

        const calmX = still ? 0 : Math.sin(now * 0.38 + b.phase) * b.driftAmpX;
        const calmY = still ? 0 : Math.cos(now * 0.48 + b.phase) * b.driftAmpY;
        const gustDriftX = wind.bend * (b.plane === 'far' ? 18 : 34);
        const gustDriftY = Math.abs(wind.bend) * 9;

        let targetPushX = 0;
        let targetPushY = 0;
        if (pointer.active && !still && b.plane !== 'far') {
          const dx = b.baseX - pointer.x;
          const dy = b.baseY - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 115 && dist > 1) {
            const strength = (1 - dist / 115) * 26;
            targetPushX = (dx / dist) * strength;
            targetPushY = (dy / dist) * strength;
          }
        }
        b.pushX += (targetPushX - b.pushX) * smoothLerp;
        b.pushY += (targetPushY - b.pushY) * smoothLerp;

        b.x = b.baseX + calmX + gustDriftX + b.pushX;
        b.y = b.baseY + calmY + gustDriftY + b.pushY + b.visitDip;

        // Grounded Hot-Yoga coherent breath pulse (subtle 2.2% expansion across ~11s breath)
        const breath = still ? 1 : 0.99 + prana.breath * 0.024 + Math.sin(now * 0.55 + b.phase) * 0.008;
        const swayRot = (still ? 0 : wind.bend * 0.55) + b.visitTilt;

        // Leaves brush outward as the watercolor wash blooms
        if (leafGrow > 0.01) {
          for (const lf of b.leaves) {
            const lg = still ? 1 : Math.max(0, Math.min(1, (leafGrow - lf.delay) / (1 - lf.delay)));
            if (lg <= 0.01) continue;
            const easeL = 1 - Math.pow(1 - lg, 3);
            const lw = lf.sprite.width / 3;
            const lh = lf.sprite.height / 3;
            const angle = lf.baseAngle + swayRot * 0.8 + (1 - easeL) * lf.spreadAngle;
            const dist = lf.dist * easeL;
            const sc = easeL * lf.scale * b.scale * breath;

            g.save();
            g.globalAlpha =
              fadeEase * planeAlpha * Math.min(1, lg * 2.2) * (b.plane === 'far' ? 0.65 : 0.9);
            g.translate(b.x + Math.cos(angle) * dist, b.y + Math.sin(angle) * dist);
            g.rotate(angle + Math.PI * 0.5);
            g.scale(sc, sc);
            g.drawImage(lf.sprite, -lw * 0.5, -lh * 0.92, lw, lh);
            g.restore();
          }
        }

        // 5-Stage Painted-From-Scratch emergence → seamless 3-plane living bloom!
        drawPaintedFlower(
          g,
          getStudy(b.entry, b.sprite.radial),
          b.sprite,
          getBleed(b.entry),
          b.x,
          b.y,
          b.scale * breath,
          b.rot + swayRot,
          b.age,
          fadeEase,
          planeAlpha,
          dark,
          still,
        );

        if (b.plane !== 'far' && b.age > 2.8 && fadeEase > 0.75) {
          const lp = landingPointForBloom(b);
          visitTargets.push({
            id: b.id,
            x: lp.x,
            y: lp.y,
            open: true,
            onVisit: () => {
              b.visitedThisFrame = true;
            },
          });
        }
      }

      for (let i = petals.length - 1; i >= 0; i--) {
        const p = petals[i];
        let alpha = p.alpha;
        if (!still) {
          const w = sampleWind(windField, p.x, now, p.phase, still, ctx.scrollVelocity);
          if (p.life !== undefined && p.maxLife !== undefined) {
            p.life += dt;
            if (p.life >= p.maxLife) {
              petals.splice(i, 1);
              continue;
            }
            p.vx = p.vx * Math.exp(-0.5 * dt) + w.gustLocal * windField.direction * 32 * dt;
            p.vy = p.vy * Math.exp(-0.35 * dt) + 12 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            alpha *= Math.sin((p.life / p.maxLife) * Math.PI);
          } else {
            p.x +=
              (p.vx + w.gustLocal * windField.direction * 46 + Math.sin(now * 0.65 + p.phase) * 5) *
              dt;
            p.y += (p.vy + Math.sin(now * 1.05 + p.phase) * 4) * dt;
            if (p.x > width + 24) p.x = -20;
            if (p.x < -24) p.x = width + 20;
            if (p.y > height + 16) {
              p.y = -10;
              p.x = (p.x + width * 0.37) % width;
            }
          }
          p.rot += (p.vrot + w.gustLocal * 1.4) * dt;
        }

        g.save();
        g.globalAlpha = Math.max(0, Math.min(1, alpha));
        g.translate(p.x, p.y);
        g.rotate(p.rot);
        g.drawImage(p.sprite, -p.size / 2, -p.size / 2, p.size, p.size);
        g.restore();
      }

      // 5.5 Simultaneous 3x HiDPI painted-from-scratch living Renaissance activities prominently in open pockets!
      if (cameoDir) {
        stepAndDrawMultiCameos(
          g,
          cameoDir,
          width,
          height,
          false,
          dark,
          now,
          dt,
          still,
          blooms.filter((b) => b.plane !== 'far').map((b) => ({ x: b.baseX, y: b.baseY })),
        );
      }

      for (const b of butterflies) {
        stepAndDrawPollinator(
          g,
          b,
          visitTargets,
          width,
          height,
          pointer,
          now,
          dt,
          still,
          spawnPollenSpark,
        );
      }

      if (sunField) {
        drawSunbeams(g, sunField, width, now, dt, still, prana.warmth);
      }

      // Top Banner Plates: static colophon (left) & interactive Terroir Field Plate + "⌜ƒ/1.4⌝" (right)
      const narrowColophon = width <= 480;
      drawJagColophonPlate(
        g,
        width < 560 ? 16 : 24,
        32,
        dark,
        narrowColophon ? '© 2026 · Jag' : 'Copyright 2026 — Jag',
        width < 560,
        narrowColophon ? 12.5 : undefined,
      );
      plateHitZones = drawTerroirPlate(g, currentProfile, width, dark, shutterFlash, 32, {
        omitLabel: true,
      });

      drawBotanicalNotes(g, notes, width, dark, dt);

      if (still) return false;
      return true;
    },

    destroy() {
      washCanvas = null;
      pollenSprite = null;
      sunField = null;
      cameoDir = null;
    },
  };
}
