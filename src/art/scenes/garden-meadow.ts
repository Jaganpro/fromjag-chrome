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
  createDragonflyCameo,
  createPollinator,
  createSunbeamField,
  createWindField,
  drawBotanicalNotes,
  drawSunbeams,
  getTerroirProfile,
  LATIN_NAMES,
  sampleSunlight,
  sampleWind,
  stepAndDrawDragonfly,
  stepAndDrawPollinator,
  stepWindField,
  type BotanicalNote,
  type DragonflyCameo,
  type FlowerVisitTarget,
  type Pollinator,
  type SunbeamField,
  type WindField,
} from '../primitives/atmosphere';
import { createPainterStudy, drawPaintedFlower, type PainterStudy } from '../primitives/painter';
import {
  captureArchivalPlate,
  createGrapevineSprite,
  createPerlageField,
  createRosemarySprite,
  createSaffronCrocusSprite,
  drawPerlage,
  drawTerroirPlate,
  plateNumberFromMeta,
  samplePranaBreath,
  TERROIR_ORDER,
  type LandBotanicalSprite,
  type PerlageBubble,
  type PlateHitZones,
  type TerroirProfile,
} from '../primitives/marginalia';
import {
  createMultiCameoDirector,
  drawJagColophonPlate,
  stepAndDrawMultiCameos,
  type MultiCameoDirector,
} from '../primitives/cameos';
import { GARDEN_GREENS, lighten, PIGMENTS, rgba } from '../palette';

interface MeadowPreset {
  species: FlowerSpecies;
  color: RGB;
  accent?: RGB;
  baseRadius: number;
  leafShape: LeafShape;
  layer: 0 | 1 | 2;
  stemRange: [number, number];
  scaleRange: [number, number];
}

interface MeadowEntry {
  preset: MeadowPreset;
  seedBase: string;
  sprites: Partial<Record<OpticalPlane, FlowerSprite>>;
  study?: PainterStudy;
  bleed?: HTMLCanvasElement;
}

interface MeadowClump {
  x: number;
  spread: number;
  heightBoost: number;
}

interface MeadowPlant {
  id: number;
  rootX: number;
  rootY: number;
  height: number;
  lean: number;
  pointerOffset: number;
  visitBend: number;
  visitedThisFrame: boolean;
  layer: 0 | 1 | 2;
  plane: OpticalPlane;
  entry: MeadowEntry;
  sprite: FlowerSprite;
  scale: number;
  leaves: { t: number; side: 1 | -1; sprite: HTMLCanvasElement; size: number }[];
  phase: number;
  age: number;
  lifeSpan: number;
  growDuration: number;
  stemColor: RGB;
  tipX: number;
  tipY: number;
  gustShedCooldown: number;
  shedDone: boolean;
  userPlanted?: boolean;
}

interface LandFloraAccent {
  sprite: LandBotanicalSprite;
  x: number;
  y: number;
  scale: number;
  lean: number;
  pointerBend: number;
  phase: number;
}

interface GrassBlade {
  x: number;
  height: number;
  lean: number;
  pointerBend: number;
  color: RGB;
  phase: number;
  width: number;
  foreground: boolean;
}

interface BurstPetal {
  sprite: HTMLCanvasElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  life: number;
  maxLife: number;
}

interface MeadowMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  isPetal: boolean;
  sprite?: HTMLCanvasElement;
  rot: number;
  vrot: number;
  life?: number;
  maxLife?: number;
}

/**
 * 9 distinct English Cottage Garden species across a full Renaissance color spectrum,
 * with wide overlapping stem ranges so flowers rise into dramatic hills & swooping valleys.
 */
const MEADOW_CATALOG: MeadowPreset[] = [
  // Layer 0: Tall graceful distant spires & arching bells (misty atmospheric plane)
  { species: 'foxglove', color: PIGMENTS.apricot, baseRadius: 27, leafShape: 'rose', layer: 0, stemRange: [0.34, 0.56], scaleRange: [0.92, 1.2] },
  { species: 'larkspur', color: PIGMENTS.turquoise, baseRadius: 27, leafShape: 'fern', layer: 0, stemRange: [0.32, 0.58], scaleRange: [0.92, 1.22] },
  { species: 'bluebell', color: PIGMENTS.lavender, baseRadius: 24, leafShape: 'lance', layer: 0, stemRange: [0.22, 0.48], scaleRange: [0.88, 1.15] },
  { species: 'foxglove', color: PIGMENTS.plum, baseRadius: 26, leafShape: 'rose', layer: 0, stemRange: [0.3, 0.54], scaleRange: [0.9, 1.18] },
  { species: 'larkspur', color: PIGMENTS.sapphire, baseRadius: 26, leafShape: 'fern', layer: 0, stemRange: [0.32, 0.56], scaleRange: [0.9, 1.16] },
  { species: 'bluebell', color: PIGMENTS.periwinkle, baseRadius: 23, leafShape: 'lance', layer: 0, stemRange: [0.2, 0.44], scaleRange: [0.86, 1.12] },

  // Layer 1: Hero peonies, sculptural tulips, bearded irises & silk poppies
  { species: 'peony', color: PIGMENTS.sunflower, baseRadius: 34, leafShape: 'rose', layer: 1, stemRange: [0.28, 0.72], scaleRange: [0.92, 1.26] },
  { species: 'iris', color: PIGMENTS.amethyst, accent: PIGMENTS.buttercup, baseRadius: 29, leafShape: 'lance', layer: 1, stemRange: [0.36, 0.74], scaleRange: [0.9, 1.2] },
  { species: 'tulip', color: PIGMENTS.tangerine, accent: PIGMENTS.buttercup, baseRadius: 25, leafShape: 'lance', layer: 1, stemRange: [0.26, 0.66], scaleRange: [0.86, 1.16] },
  { species: 'peony', color: PIGMENTS.apricot, baseRadius: 32, leafShape: 'rose', layer: 1, stemRange: [0.26, 0.68], scaleRange: [0.9, 1.2] },
  { species: 'poppy', color: PIGMENTS.vermilion, baseRadius: 31, leafShape: 'fern', layer: 1, stemRange: [0.28, 0.7], scaleRange: [0.88, 1.18] },
  { species: 'tulip', color: PIGMENTS.plum, accent: PIGMENTS.ivory, baseRadius: 25, leafShape: 'lance', layer: 1, stemRange: [0.24, 0.62], scaleRange: [0.85, 1.14] },
  { species: 'iris', color: PIGMENTS.sapphire, accent: PIGMENTS.sunflower, baseRadius: 28, leafShape: 'lance', layer: 1, stemRange: [0.34, 0.72], scaleRange: [0.88, 1.16] },
  { species: 'peony', color: PIGMENTS.crimson, baseRadius: 32, leafShape: 'rose', layer: 1, stemRange: [0.28, 0.68], scaleRange: [0.9, 1.22] },
  { species: 'poppy', color: PIGMENTS.tangerine, baseRadius: 29, leafShape: 'fern', layer: 1, stemRange: [0.24, 0.64], scaleRange: [0.86, 1.14] },

  // Layer 2: Low meadow cushions, ground-hugging micro-clusters & crisp foreground accents
  { species: 'forgetmenot', color: PIGMENTS.turquoise, accent: PIGMENTS.buttercup, baseRadius: 19, leafShape: 'rose', layer: 2, stemRange: [0.1, 0.36], scaleRange: [0.68, 1.04] },
  { species: 'cosmos', color: PIGMENTS.buttercup, baseRadius: 21, leafShape: 'fern', layer: 2, stemRange: [0.14, 0.44], scaleRange: [0.68, 0.98] },
  { species: 'anemone', color: PIGMENTS.ivory, baseRadius: 22, leafShape: 'fern', layer: 2, stemRange: [0.12, 0.42], scaleRange: [0.7, 1.02] },
  { species: 'forgetmenot', color: PIGMENTS.lavender, accent: PIGMENTS.apricot, baseRadius: 18, leafShape: 'rose', layer: 2, stemRange: [0.08, 0.32], scaleRange: [0.65, 0.98] },
  { species: 'anemone', color: PIGMENTS.amethyst, baseRadius: 20, leafShape: 'fern', layer: 2, stemRange: [0.14, 0.42], scaleRange: [0.68, 0.98] },
  { species: 'cosmos', color: PIGMENTS.tangerine, baseRadius: 20, leafShape: 'fern', layer: 2, stemRange: [0.14, 0.44], scaleRange: [0.66, 0.96] },
  { species: 'forgetmenot', color: PIGMENTS.cerulean, accent: PIGMENTS.sunflower, baseRadius: 18, leafShape: 'rose', layer: 2, stemRange: [0.09, 0.34], scaleRange: [0.64, 0.96] },
  { species: 'anemone', color: PIGMENTS.sunflower, baseRadius: 19, leafShape: 'fern', layer: 2, stemRange: [0.12, 0.38], scaleRange: [0.66, 0.96] },
];

/**
 * Footer Scene: "Jag's Land — Personalized English Meadow"
 * Preserves our grounded undulating meadow hills, 3-plane depth, grass tufts, rolling gusts,
 * pollinating butterflies & dragonfly cameo — while subtly weaving in Jag's world:
 * Pinot/Nebbiolo grapevines, culinary rosemary & saffron crocus, rising Champagne perlage,
 * Piedmont morning nebbia, hot-yoga breath cadence, whisper-soft Renaissance marginalia,
 * interactive Terroir coordinates, and a photography viewfinder postcard capture.
 */
export function createGardenMeadowScene(): ArtScene {
  let washCanvas: HTMLCanvasElement | null = null;
  let pollenSprite: HTMLCanvasElement | null = null;
  let sunField: SunbeamField | null = null;
  let windField: WindField = createWindField(() => 0.5);
  let dragonfly: DragonflyCameo | null = null;
  let currentProfile: TerroirProfile = getTerroirProfile('burgundy');
  let plateHitZones: PlateHitZones | null = null;
  let shutterFlash = 0;

  let plants: MeadowPlant[] = [];
  let landFlora: LandFloraAccent[] = [];
  let cameoDir: MultiCameoDirector | null = null;
  let perlage: PerlageBubble[] = [];
  let clumps: MeadowClump[] = [];
  let grasses: GrassBlade[] = [];
  let butterflies: Pollinator[] = [];
  let bursts: BurstPetal[] = [];
  let motes: MeadowMote[] = [];
  let notes: BotanicalNote[] = [];
  let leavesByShape: Record<LeafShape, HTMLCanvasElement[]> = {
    rose: [],
    lance: [],
    fern: [],
  };
  let petalSprites: HTMLCanvasElement[] = [];
  let spriteCatalog: MeadowEntry[] = [];
  let nextPlantId = 1;
  let pointerWakeCooldown = 0;
  let currentDark = false;

  let hillPhase1 = 0.6;
  let hillPhase2 = 2.1;
  let hillFreq1 = 2.2;
  let hillFreq2 = 4.1;

  const getPlaneSprite = (entry: MeadowEntry, plane: OpticalPlane): FlowerSprite => {
    const resolvedPlane: OpticalPlane =
      plane === 'far' && entry.preset.layer === 2
        ? 'mid'
        : plane === 'near' && entry.preset.layer === 0
          ? 'mid'
          : plane;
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

  const getStudy = (entry: MeadowEntry, radial: boolean): PainterStudy => {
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

  const getBleed = (entry: MeadowEntry): HTMLCanvasElement => {
    if (!entry.bleed) {
      entry.bleed = createBleedSprite(entry.preset.color, `${entry.seedBase}-bleed`, currentDark);
    }
    return entry.bleed;
  };

  const canopyEnvelope = (u: number): number => {
    const wave1 = Math.sin(u * Math.PI * hillFreq1 + hillPhase1) * 0.28;
    const wave2 = Math.cos(u * Math.PI * hillFreq2 + hillPhase2) * 0.14;
    const edgeRise = Math.pow(Math.abs(u - 0.5) * 2, 1.8) * 0.14;
    return Math.max(0.46, Math.min(1.24, 0.82 + wave1 + wave2 + edgeRise));
  };

  const spawnBurstPetal = (x: number, y: number, windDir = 1, burst = false) => {
    if (petalSprites.length === 0 || bursts.length > 36) return;
    const a = Math.random() * Math.PI * 2;
    const spd = burst ? 20 + Math.random() * 40 : 12 + Math.random() * 20;
    bursts.push({
      sprite: petalSprites[Math.floor(Math.random() * petalSprites.length)],
      x,
      y,
      vx: burst ? Math.cos(a) * spd : windDir * spd,
      vy: burst ? Math.sin(a) * spd - 18 : -6 - Math.random() * 12,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 2.0,
      size: 10 + Math.random() * 8,
      life: 0,
      maxLife: burst ? 2.0 + Math.random() * 0.8 : 2.8 + Math.random() * 1.2,
    });
  };

  const spawnPollenSpark = (x: number, y: number) => {
    if (motes.length > 38) return;
    motes.push({
      x: x + (Math.random() - 0.5) * 14,
      y: y + (Math.random() - 0.5) * 12,
      vx: (Math.random() - 0.5) * 16,
      vy: -12 - Math.random() * 14,
      size: 7 + Math.random() * 6,
      phase: Math.random() * Math.PI * 2,
      isPetal: false,
      rot: 0,
      vrot: 0,
      life: 0,
      maxLife: 1.7 + Math.random() * 1.0,
    });
  };

  const pickMeadowPlacement = (
    width: number,
    height: number,
    entry: MeadowEntry,
    plane: OpticalPlane,
    rng: () => number,
    ignoreIndex = -1,
    forcedClumpIdx?: number,
  ): { rootX: number; rootY: number; stemH: number; lean: number; scale: number } => {
    const { preset } = entry;
    const sprite = getPlaneSprite(entry, plane);
    const padX = 24;
    const spriteTopReach = sprite.height * sprite.anchorY * preset.scaleRange[1];
    const maxSafeStemH = Math.max(height * 0.24, height - spriteTopReach * 0.88 - 10);

    let best = {
      rootX: range(rng, padX, Math.max(padX + 1, width - padX)),
      rootY: height + range(rng, 4, 22),
      stemH: height * range(rng, preset.stemRange[0], preset.stemRange[1]),
      lean: range(rng, -0.26, 0.26),
      scale: range(rng, preset.scaleRange[0], preset.scaleRange[1]),
    };
    let bestScore = -1e9;

    const candidates = 24;
    for (let c = 0; c < candidates; c++) {
      const useClump =
        clumps.length > 0 && (forcedClumpIdx !== undefined ? c < 16 : rng() < 0.68);
      let rootX: number;
      let lean: number;
      let clumpBoost = 1;

      if (useClump) {
        const cl =
          forcedClumpIdx !== undefined
            ? clumps[forcedClumpIdx % clumps.length]
            : clumps[Math.floor(rng() * clumps.length)];
        const offset = (rng() + rng() - 1) * cl.spread;
        rootX = cl.x + offset;
        const fanDir = offset / Math.max(12, cl.spread);
        lean = fanDir * range(rng, 0.12, 0.34) + range(rng, -0.1, 0.1);
        clumpBoost = cl.heightBoost;
      } else {
        rootX = range(rng, padX, Math.max(padX + 1, width - padX));
        lean = range(rng, -0.28, 0.28);
      }

      rootX = Math.max(padX, Math.min(width - padX, rootX));
      lean = Math.max(-0.36, Math.min(0.36, lean));

      const u = rootX / Math.max(1, width);
      const env = canopyEnvelope(u) * (0.85 + clumpBoost * 0.15);
      const rawFrac = range(rng, preset.stemRange[0], preset.stemRange[1]);
      const stemH = Math.max(height * 0.09, Math.min(maxSafeStemH, height * rawFrac * env));
      const rootY =
        preset.layer === 0
          ? height + range(rng, 2, 10)
          : preset.layer === 1
            ? height + range(rng, 6, 16)
            : height + range(rng, 10, 24);
      const scale = range(rng, preset.scaleRange[0], preset.scaleRange[1]);

      const tipX = rootX + Math.sin(lean) * stemH;
      const tipY = rootY - Math.cos(lean) * stemH;

      if (tipX < 18 || tipX > width - 18 || tipY < 26) continue;

      let score = rng() * 14;
      const myHeadRad = preset.baseRadius * scale * 0.85;

      for (let j = 0; j < plants.length; j++) {
        if (j === ignoreIndex) continue;
        const o = plants[j];
        const oTipX = o.rootX + Math.sin(o.lean) * o.height;
        const oTipY = o.rootY - Math.cos(o.lean) * o.height;
        const dx = tipX - oTipX;
        const dy = tipY - oTipY;
        const dist = Math.hypot(dx, dy);
        const minHeadDist = myHeadRad + o.scale * 22;

        if (dist < minHeadDist) {
          const overlap = minHeadDist - dist;
          score -= overlap * overlap * 0.45;
        }

        if (Math.abs(dx) < Math.min(210, width * 0.32) && Math.abs(dy) < 24) {
          score -= (24 - Math.abs(dy)) * 1.85;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        best = { rootX, rootY, stemH, lean, scale };
      }
    }

    return best;
  };

  const makePlantFromPlacement = (
    placement: { rootX: number; rootY: number; stemH: number; lean: number; scale: number },
    entry: MeadowEntry,
    plane: OpticalPlane,
    rng: () => number,
    initialAge: number,
    userPlanted = false,
  ): MeadowPlant => {
    const { preset } = entry;
    const sprite = getPlaneSprite(entry, plane);
    const bank = leavesByShape[preset.leafShape];
    const leafCount = preset.layer === 2 ? 2 : preset.leafShape === 'lance' ? 2 : 3;

    const leaves: MeadowPlant['leaves'] = [];
    for (let l = 0; l < leafCount; l++) {
      leaves.push({
        t: preset.leafShape === 'lance' ? 0.08 + l * 0.14 : 0.16 + (l / leafCount) * 0.54,
        side: l % 2 === 0 ? 1 : -1,
        sprite: pick(rng, bank),
        size: preset.leafShape === 'lance' ? range(rng, 36, 54) : range(rng, 24, 38),
      });
    }

    return {
      id: nextPlantId++,
      rootX: placement.rootX,
      rootY: placement.rootY,
      height: placement.stemH,
      lean: placement.lean,
      pointerOffset: 0,
      visitBend: 0,
      visitedThisFrame: false,
      layer: preset.layer,
      plane,
      entry,
      sprite,
      scale: placement.scale,
      leaves,
      phase: range(rng, 0, Math.PI * 2),
      age: initialAge,
      lifeSpan: userPlanted ? 28 : range(rng, 18, 28),
      growDuration: userPlanted ? 1.3 : range(rng, 1.7, 2.4),
      stemColor: pick(rng, GARDEN_GREENS),
      tipX: placement.rootX + Math.sin(placement.lean) * placement.stemH,
      tipY: placement.rootY - Math.cos(placement.lean) * placement.stemH,
      gustShedCooldown: 3,
      shedDone: false,
      userPlanted,
    };
  };

  const landingPointForPlant = (p: MeadowPlant): { x: number; y: number } => {
    if (p.sprite.radial) return { x: p.tipX, y: p.tipY };
    return {
      x: p.tipX,
      y: p.tipY - p.sprite.height * p.sprite.anchorY * p.scale * 0.5,
    };
  };

  return {
    id: 'garden-meadow',
    label: "Jag's Land — Personalized Meadow",
    description:
      'Grounded cottage meadow with native grapevines & culinary flora, Champagne perlage, Piedmont nebbia, Renaissance marginalia, Terroir plate & viewfinder capture.',

    mount(ctx: ArtContext) {
      plants = [];
      landFlora = [];
      perlage = [];
      clumps = [];
      grasses = [];
      butterflies = [];
      bursts = [];
      motes = [];
      notes = [];
      plateHitZones = null;
      shutterFlash = 0;
      nextPlantId = 1;
      pointerWakeCooldown = 0;

      const { width, height, dpr, dark, still } = ctx;
      currentDark = dark;
      const rng = still
        ? ctx.rng(`garden-meadow-v8-${ctx.terroir}`)
        : createRng(`${ctx.meta.slug}:meadow-live:${Math.random().toString(36).slice(2)}`);

      const isCompact = width < 580;
      currentProfile = getTerroirProfile(ctx.terroir, ctx.season);
      windField = createWindField(rng);
      sunField = createSunbeamField(width, height, dark, rng, currentProfile.id);
      dragonfly = createDragonflyCameo(dark, rng);

      // Rising ultra-fine Champagne perlage pearls across sunlit air
      perlage = createPerlageField(width, height, currentProfile.perlage, rng);

      hillPhase1 = range(rng, 0, Math.PI * 2);
      hillPhase2 = range(rng, 0, Math.PI * 2);
      hillFreq1 = isCompact ? range(rng, 1.6, 2.3) : range(rng, 2.1, 3.1);
      hillFreq2 = isCompact ? range(rng, 3.2, 4.4) : range(rng, 3.8, 5.4);

      // 1. Irregular organic wildflower clumps with sunlit grass glades
      const clumpCount = isCompact ? 4 : Math.min(8, Math.max(5, Math.round(width / 175)));
      const gapWeights: number[] = [];
      let totalGap = 0;
      for (let i = 0; i < clumpCount; i++) {
        const w = range(rng, 0.45, 1.65);
        gapWeights.push(w);
        totalGap += w;
      }
      let acc = 0;
      for (let i = 0; i < clumpCount; i++) {
        acc += gapWeights[i];
        const u = 0.06 + ((acc - gapWeights[i] * 0.5) / totalGap) * 0.88;
        const cx = width * u + range(rng, -24, 24);
        clumps.push({
          x: Math.max(36, Math.min(width - 36, cx)),
          spread: isCompact ? range(rng, 28, 54) : range(rng, 44, 82),
          heightBoost: range(rng, 0.72, 1.32),
        });
      }

      // 2. Silky undulating Ghibli watercolor meadow ground washes
      washCanvas = document.createElement('canvas');
      washCanvas.width = Math.max(1, Math.round(width * dpr));
      washCanvas.height = Math.max(1, Math.round(height * dpr));
      const wCtx = washCanvas.getContext('2d');
      if (wCtx) {
        wCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        wCtx.clearRect(0, 0, width, height);

        const washCount = Math.max(5, Math.ceil(width / 210));
        for (let i = 0; i < washCount; i++) {
          const u = i / Math.max(1, washCount - 1);
          const wx = width * u + range(rng, -55, 55);
          const env = canopyEnvelope(u);
          const wy = height * (0.98 - env * 0.22);
          const col =
            i % 3 === 0 ? GARDEN_GREENS[1] : i % 3 === 1 ? GARDEN_GREENS[0] : PIGMENTS.ochre;
          drawWashBlob(
            wCtx,
            wx,
            wy,
            width * range(rng, 0.16, 0.26),
            height * range(rng, 0.24, 0.42),
            lighten(col, dark ? 0 : 0.14),
            ctx.rng(`meadow-ground-${currentProfile.id}-${i}-${Math.round(wx)}`),
            dark,
            { layers: 4, intensity: dark ? 0.62 : 0.52 },
          );
        }

        const mistCols = currentProfile.washes;
        clumps.forEach((cl, i) => {
          const u = cl.x / Math.max(1, width);
          const env = canopyEnvelope(u);
          drawWashBlob(
            wCtx,
            cl.x + range(rng, -24, 24),
            height * (0.76 - env * 0.28),
            cl.spread * range(rng, 1.6, 2.3),
            height * range(rng, 0.16, 0.28),
            lighten(mistCols[i % mistCols.length], dark ? 0 : 0.25),
            ctx.rng(`meadow-mist-${currentProfile.id}-${i}-${Math.round(cl.x)}`),
            dark,
            { layers: 3, intensity: dark ? 0.44 : 0.34 },
          );
        });
      }

      // 3. Native Wine & Culinary Flora rooted subtly in Jag's land!
      //    - Pinot Noir / Nebbiolo ruby-plum grapevine cluster (or golden Chardonnay grapes in Champagne/Chablis!)
      //    - Culinary Rosemary sprig & royal Saffron Crocus nestled in the meadow grass!
      const isWhiteTerroir =
        currentProfile.id === 'champagne' || currentProfile.id === 'chablis';
      const grapeColor = isWhiteTerroir ? PIGMENTS.buttercup : PIGMENTS.plum;
      const grapeSprite = createGrapevineSprite(grapeColor, `jag-vine-${currentProfile.id}`, dark);
      const rosemarySprite = createRosemarySprite('jag-rosemary', dark);
      const crocusSprite = createSaffronCrocusSprite('jag-saffron', dark);

      if (isCompact) {
        landFlora.push(
          {
            sprite: grapeSprite,
            x: width * 0.14 + range(rng, -12, 12),
            y: height + 4,
            scale: 1.0,
            lean: 0.08,
            pointerBend: 0,
            phase: range(rng, 0, Math.PI * 2),
          },
          {
            sprite: crocusSprite,
            x: width * 0.54 + range(rng, -24, 24),
            y: height + 4,
            scale: 0.92,
            lean: -0.06,
            pointerBend: 0,
            phase: range(rng, 0, Math.PI * 2),
          },
          {
            sprite: rosemarySprite,
            x: width * 0.87 + range(rng, -12, 12),
            y: height + 4,
            scale: 0.95,
            lean: -0.1,
            pointerBend: 0,
            phase: range(rng, 0, Math.PI * 2),
          },
        );
      } else {
        landFlora.push(
          {
            sprite: grapeSprite,
            x: width * 0.08 + range(rng, -18, 22),
            y: height + 4,
            scale: 1.12,
            lean: 0.1,
            pointerBend: 0,
            phase: range(rng, 0, Math.PI * 2),
          },
          {
            sprite: crocusSprite,
            x: width * 0.34 + range(rng, -30, 30),
            y: height + 4,
            scale: 1.02,
            lean: -0.05,
            pointerBend: 0,
            phase: range(rng, 0, Math.PI * 2),
          },
          {
            sprite: rosemarySprite,
            x: width * 0.64 + range(rng, -30, 30),
            y: height + 4,
            scale: 1.08,
            lean: 0.06,
            pointerBend: 0,
            phase: range(rng, 0, Math.PI * 2),
          },
          {
            sprite: grapeSprite,
            x: width * 0.92 + range(rng, -22, 16),
            y: height + 4,
            scale: 1.04,
            lean: -0.12,
            pointerBend: 0,
            phase: range(rng, 0, Math.PI * 2),
          },
        );
      }

      // 4. Leaves, petals & lazy-cached flower catalog
      pollenSprite = createPollenSprite(dark);
      leavesByShape = {
        rose: GARDEN_GREENS.map((g, i) => createLeafSprite(g, `ml-rose-${i}`, dark, 42, 'rose')),
        lance: GARDEN_GREENS.map((g, i) => createLeafSprite(g, `ml-lance-${i}`, dark, 52, 'lance')),
        fern: GARDEN_GREENS.map((g, i) => createLeafSprite(g, `ml-fern-${i}`, dark, 48, 'fern')),
      };

      const petalColors = currentProfile.flowers;
      petalSprites = petalColors.map((c, i) => createPetalSprite(c, `m-petal-${i}`, dark, 28));

      spriteCatalog = MEADOW_CATALOG.map((basePreset, i) => {
        const preset: MeadowPreset =
          currentProfile.id !== 'burgundy'
            ? {
                ...basePreset,
                color: currentProfile.flowers[i % currentProfile.flowers.length],
                accent: basePreset.accent
                  ? currentProfile.accents[i % currentProfile.accents.length]
                  : undefined,
              }
            : basePreset;
        return {
          preset,
          seedBase: `${ctx.meta.slug}-${currentProfile.id}-mw-${preset.species}-${i}`,
          sprites: {},
        };
      });

      // 5. Tufted wild meadow grass
      const tuftCount = Math.min(20, Math.max(9, Math.round(width / 68)));
      for (let t = 0; t < tuftCount; t++) {
        const tx = range(rng, 6, Math.max(8, width - 6));
        const u = tx / Math.max(1, width);
        const env = canopyEnvelope(u);
        const bladesInTuft = Math.floor(range(rng, 3, 7));
        const baseColor = pick(rng, GARDEN_GREENS);
        for (let b = 0; b < bladesInTuft; b++) {
          const fan = bladesInTuft <= 1 ? 0 : (b / (bladesInTuft - 1) - 0.5) * 2;
          grasses.push({
            x: tx + range(rng, -10, 10),
            height: height * range(rng, 0.11, 0.42) * (0.7 + env * 0.35),
            lean: fan * range(rng, 0.16, 0.42) + range(rng, -0.08, 0.08),
            pointerBend: 0,
            color: rng() < 0.7 ? baseColor : pick(rng, GARDEN_GREENS),
            phase: range(rng, 0, Math.PI * 2),
            width: range(rng, 0.9, 1.85),
            foreground: b % 3 === 0,
          });
        }
      }

      // 6. Populate all 3 optical depth layers in fanning clumps & sunlit valleys
      const shuffle = <T,>(arr: T[]): T[] => {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
      };

      const layer0 = shuffle(spriteCatalog.filter((e) => e.preset.layer === 0));
      const layer1 = shuffle(spriteCatalog.filter((e) => e.preset.layer === 1));
      const layer2 = shuffle(spriteCatalog.filter((e) => e.preset.layer === 2));

      const backCount = Math.min(8, Math.max(3, Math.round(width / 170)));
      const midCount = Math.min(12, Math.max(5, Math.round(width / 115)));
      const frontCount = Math.min(12, Math.max(5, Math.round(width / 115)));

      const spawnLayer = (
        pool: MeadowEntry[],
        count: number,
        staggerMod: number,
        pickPlane: (i: number) => OpticalPlane,
      ) => {
        for (let i = 0; i < count; i++) {
          const entry = pool[i % pool.length];
          const plane = pickPlane(i);
          const clumpHint = rng() < 0.65 ? i % clumps.length : undefined;
          const placement = pickMeadowPlacement(width, height, entry, plane, rng, -1, clumpHint);
          const age = still
            ? 8
            : i % 3 === staggerMod
              ? range(rng, 0.1, 1.5)
              : range(rng, 4.5, 16);
          plants.push(makePlantFromPlacement(placement, entry, plane, rng, age, false));
        }
      };

      spawnLayer(layer0, backCount, 0, (i) => (i % 3 === 0 ? 'mid' : 'far'));
      spawnLayer(layer1, midCount, 1, (i) => (i % 3 === 0 ? 'near' : i % 4 === 2 ? 'far' : 'mid'));
      spawnLayer(layer2, frontCount, 2, (i) => (i % 2 === 0 ? 'near' : 'mid'));

      // Place simultaneous 3x HiDPI living Renaissance activities across open meadow sky pockets!
      cameoDir = createMultiCameoDirector(
        width,
        height,
        currentProfile.id,
        true,
        dark,
        rng,
        still,
        plants.map((p) => ({ x: p.tipX, y: p.tipY })),
      );

      // 7. Living Pollinating Butterflies
      const bfCount = width < 540 ? 2 : 3;
      const bfSpecs = currentProfile.butterflies;
      for (let i = 0; i < bfCount; i++) {
        const [col, acc] = bfSpecs[i % bfSpecs.length];
        butterflies.push(
          createPollinator(
            createButterflySprite(col, dark, 14, acc),
            width * range(rng, 0.16, 0.84),
            height * range(rng, 0.18, 0.5),
            range(rng, 0.85, 1.12),
            rng,
          ),
        );
      }

      // 8. Sunlit pollen orbs & lifted meadow petals
      const moteCount = Math.min(20, Math.max(10, Math.round(width / 66)));
      for (let i = 0; i < moteCount; i++) {
        const isPetal = i % 4 === 0;
        motes.push({
          x: range(rng, 0, width),
          y: range(rng, height * 0.14, height * 0.92),
          vx: 0,
          vy: range(rng, -8, -3.5),
          size: isPetal ? range(rng, 10, 15) : range(rng, 6.5, 12.5),
          phase: range(rng, 0, Math.PI * 2),
          isPetal,
          sprite: isPetal ? petalSprites[i % petalSprites.length] : undefined,
          rot: range(rng, 0, Math.PI * 2),
          vrot: range(rng, -0.6, 0.6),
        });
      }
    },

    onTap(ctx, x, y) {
      // Interactive Easter Egg 1: Tap the Terroir Plate ("Pl. I · Côte de Nuits · ...") to cycle Terroir live!
      if (plateHitZones) {
        const tr = plateHitZones.terroirRect;
        if (x >= tr.x && x <= tr.x + tr.w && y >= tr.y && y <= tr.y + tr.h) {
          const idx = TERROIR_ORDER.indexOf(currentProfile.id);
          const next = TERROIR_ORDER[(idx + 1) % TERROIR_ORDER.length];
          const apply = () => {
            document.documentElement.dataset.terroir = next;
          };
          const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          if (document.startViewTransition && !reduced && document.visibilityState === 'visible') {
            const vt = document.startViewTransition(apply);
            vt.ready.catch(() => {});
            vt.finished.catch(() => {});
          } else {
            apply();
          }
          return;
        }

        // Interactive Easter Egg 2: Tap "ƒ/1.4 ⌜⌝" viewfinder to capture a framed archival postcard PNG!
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

      // Otherwise: plant & paint a fresh cottage flower right where the reader tapped!
      if (spriteCatalog.length === 0) return;
      if (plants.length > 44) {
        const extraIdx = plants.findIndex((p) => p.userPlanted);
        if (extraIdx !== -1) plants.splice(extraIdx, 1);
      }

      const rng = () => Math.random();
      const entry = spriteCatalog[Math.floor(Math.random() * spriteCatalog.length)];
      const plane: OpticalPlane = 'near';
      const desiredH = Math.max(
        ctx.height * 0.18,
        Math.min(ctx.height * 0.8, ctx.height - y + 12),
      );
      const newPlant = makePlantFromPlacement(
        {
          rootX: x,
          rootY: ctx.height + 8,
          stemH: desiredH,
          lean: (Math.random() - 0.5) * 0.28,
          scale: range(rng, entry.preset.scaleRange[0], entry.preset.scaleRange[1]),
        },
        entry,
        plane,
        rng,
        0,
        true,
      );
      newPlant.layer = 2;
      plants.push(newPlant);

      notes.push({
        text: LATIN_NAMES[entry.preset.species] ?? entry.preset.species,
        x,
        y: Math.max(36, y - 16),
        age: 0,
        maxAge: 3.6,
      });

      for (let i = 0; i < 8; i++) spawnBurstPetal(x, y, 1, true);
      for (let i = 0; i < 4; i++) spawnPollenSpark(x, y);
      ctx.invalidate();
    },

    frame(ctx: ArtContext, now: number, dt: number): boolean | number {
      const { ctx: g, width, height, pointer, dark, still } = ctx;
      g.clearRect(0, 0, width, height);

      if (!still) {
        stepWindField(windField, width, dt, ctx.energy);
        if (pointerWakeCooldown > 0) pointerWakeCooldown -= dt;
        if (shutterFlash > 0) shutterFlash = Math.max(0, shutterFlash - dt * 3.4);

        if (pointer.active && pointer.y > height * 0.35 && pointerWakeCooldown <= 0) {
          const ptrSpeed = Math.hypot(pointer.vx, pointer.vy);
          if (ptrSpeed > 3.5) {
            pointerWakeCooldown = 0.09;
            spawnPollenSpark(pointer.x, pointer.y);
            if (Math.random() < 0.28) {
              spawnBurstPetal(pointer.x, pointer.y, pointer.vx >= 0 ? 1 : -1, false);
            }
          }
        }
      }

      // Hot-Yoga coherent breath cadence (~5.5s inhale / ~5.5s exhale)
      const prana = samplePranaBreath(now, still);

      // 1. Undulating watercolor meadow ground washes
      if (washCanvas) {
        g.drawImage(washCanvas, 0, 0, width, height);
      }

      // 2. Piedmont Barolo morning mist ("Nebbia") gently rolling across the mid-valley
      if (currentProfile.nebbia > 0.2) {
        const drift = still ? 0 : Math.sin(now * 0.16) * 42;
        g.save();
        const mistGrad = g.createLinearGradient(0, height * 0.36, 0, height * 0.82);
        const col = dark ? '200, 214, 236' : '252, 248, 240';
        const peak = currentProfile.nebbia * (dark ? 0.14 : 0.34);
        mistGrad.addColorStop(0, `rgba(${col}, 0)`);
        mistGrad.addColorStop(0.45, `rgba(${col}, ${peak})`);
        mistGrad.addColorStop(1, `rgba(${col}, 0)`);
        g.fillStyle = mistGrad;
        g.fillRect(-50 + drift, height * 0.36, width + 100, height * 0.46);
        g.restore();
      }

      const smoothLerp = 1 - Math.exp(-6.5 * dt);
      const visitLerp = 1 - Math.exp(-7.5 * dt);

      const drawGrassPass = (foregroundOnly: boolean) => {
        g.save();
        g.lineCap = 'round';
        for (const b of grasses) {
          if (b.foreground !== foregroundOnly) continue;
          const w = sampleWind(windField, b.x, now, b.phase, still, ctx.scrollVelocity);
          let targetPtr = 0;
          if (pointer.active && !still) {
            const dx = b.x - pointer.x;
            const dy = height - b.height * 0.55 - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 105) {
              const pushDir = Math.abs(dx) < 8 ? (pointer.vx >= 0 ? 1 : -1) : dx > 0 ? 1 : -1;
              targetPtr = pushDir * (1 - dist / 105) * 0.55;
            }
          }
          b.pointerBend += (targetPtr - b.pointerBend) * smoothLerp;

          const bend = b.lean + w.bend * 1.45 + b.pointerBend;
          const tipX = b.x + Math.sin(bend) * b.height;
          const tipY = height + 6 - Math.cos(bend) * b.height;
          const ctrlX = b.x + Math.sin(bend * 0.45) * b.height * 0.55;
          const ctrlY = height + 6 - b.height * 0.55;

          g.strokeStyle = rgba(b.color, dark ? 0.42 : 0.36, dark);
          g.lineWidth = b.width;
          g.beginPath();
          g.moveTo(b.x, height + 6);
          g.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
          g.stroke();
        }
        g.restore();
      };

      // 3. Background tufted meadow grass
      drawGrassPass(false);

      // 4. Champagne perlage rising softly from the meadow soil into sunlit air
      drawPerlage(g, perlage, height, dark, now, dt, still, prana.warmth * 2.5);

      const visitTargets: FlowerVisitTarget[] = [];

      const drawPlantLayer = (layer: 0 | 1 | 2) => {
        for (let i = 0; i < plants.length; i++) {
          const p = plants[i];
          if (p.layer !== layer) continue;

          const w = sampleWind(windField, p.rootX, now, p.phase, still, ctx.scrollVelocity);

          if (!still) {
            p.age += dt;
            if (p.gustShedCooldown > 0) p.gustShedCooldown -= dt;

            if (
              w.gustLocal > 0.72 &&
              p.gustShedCooldown <= 0 &&
              p.age > p.growDuration + 2.0 &&
              p.age < p.lifeSpan - 2.6 &&
              p.plane !== 'far' &&
              Math.random() < 0.012
            ) {
              p.gustShedCooldown = 7;
              spawnBurstPetal(p.tipX, p.tipY, windField.direction, false);
            }

            if (!p.shedDone && p.age >= p.lifeSpan - 2.2) {
              p.shedDone = true;
              spawnBurstPetal(p.tipX, p.tipY, windField.direction, false);
            }

            if (p.age >= p.lifeSpan) {
              if (p.userPlanted) {
                plants.splice(i, 1);
                i--;
                continue;
              }
              const rng = () => Math.random();
              const pool = spriteCatalog.filter((e) => e.preset.layer === p.layer);
              const nextEntry = pool[Math.floor(Math.random() * pool.length)] ?? spriteCatalog[0];
              const placement = pickMeadowPlacement(width, height, nextEntry, p.plane, rng, i);
              plants[i] = makePlantFromPlacement(placement, nextEntry, p.plane, rng, 0, false);
              continue;
            }
          }

          const growRaw = still ? 1 : Math.min(1, p.age / p.growDuration);
          if (growRaw <= 0.01) continue;
          const fadeOut = still
            ? 1
            : p.age > p.lifeSpan - 2.2
              ? Math.max(0, (p.lifeSpan - p.age) / 2.2)
              : 1;
          const fadeEase = fadeOut * fadeOut * (3 - 2 * fadeOut);
          const planeAlpha = p.plane === 'far' ? 0.66 : p.plane === 'mid' ? 0.92 : 1.0;

          const inv = 1 - growRaw;
          const stemEase = 1 - inv * inv * inv;
          const curH = p.height * stemEase;

          const targetVisitBend = p.visitedThisFrame ? (p.lean >= 0 ? 0.1 : -0.1) : 0;
          p.visitBend += (targetVisitBend - p.visitBend) * visitLerp;
          p.visitedThisFrame = false;

          let targetPointer = 0;
          if (pointer.active && !still && p.plane !== 'far') {
            const dx = p.tipX - pointer.x;
            const dy = p.tipY - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 125 && dist > 1) {
              targetPointer = (dx > 0 ? 1 : -1) * (1 - dist / 125) * 0.44;
            }
          }
          p.pointerOffset += (targetPointer - p.pointerOffset) * smoothLerp;
          const angle =
            p.lean + w.bend * (p.plane === 'far' ? 0.85 : 1.25) + p.pointerOffset + p.visitBend;

          const tipX = p.rootX + Math.sin(angle) * curH;
          const tipY = p.rootY - Math.cos(angle) * curH;
          const ctrlX = p.rootX + Math.sin(angle * 0.45) * curH * 0.55;
          const ctrlY = p.rootY - Math.cos(angle * 0.45) * curH * 0.55;
          p.tipX = tipX;
          p.tipY = tipY;

          g.save();
          g.globalAlpha = fadeEase * planeAlpha;
          g.strokeStyle = rgba(p.stemColor, dark ? 0.68 : 0.62, dark);
          g.lineWidth = layer === 0 ? 1.35 : 1.7;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(p.rootX, p.rootY);
          g.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
          g.stroke();

          for (const leaf of p.leaves) {
            if (stemEase < leaf.t + 0.05) continue;
            const t = leaf.t;
            const omt = 1 - t;
            const lx = omt * omt * p.rootX + 2 * omt * t * ctrlX + t * t * tipX;
            const ly = omt * omt * p.rootY + 2 * omt * t * ctrlY + t * t * tipY;
            const lProgress = Math.min(1, (stemEase - leaf.t) / 0.42);
            const lEase = 1 - Math.pow(1 - lProgress, 3);
            const lScale = lEase * (leaf.size / 44);
            const lw = leaf.sprite.width / 3;
            const lh = leaf.sprite.height / 3;
            g.save();
            g.translate(lx, ly);
            g.rotate(angle + leaf.side * (0.42 + 0.42 * lEase));
            g.scale(lScale, lScale);
            g.drawImage(leaf.sprite, -lw * 0.5, -lh + 4, lw, lh);
            g.restore();
          }

          const paintAge = still ? 10 : Math.max(0, p.age - p.growDuration * 0.45);
          const breath = still
            ? 1
            : 0.99 + prana.breath * 0.022 + Math.sin(now * 0.55 + p.phase) * 0.008;
          if (paintAge > 0.01) {
            drawPaintedFlower(
              g,
              getStudy(p.entry, p.sprite.radial),
              p.sprite,
              getBleed(p.entry),
              tipX,
              tipY,
              p.scale * breath,
              angle * 0.85,
              paintAge,
              fadeEase,
              planeAlpha,
              dark,
              still,
            );
          }
          g.restore();

          if (p.plane !== 'far' && paintAge > 2.8 && fadeEase > 0.75) {
            const lp = landingPointForPlant(p);
            visitTargets.push({
              id: p.id,
              x: lp.x,
              y: lp.y,
              open: true,
              onVisit: () => {
                p.visitedThisFrame = true;
              },
            });
          }
        }
      };

      // 5. Back & mid botanical layers
      drawPlantLayer(0);
      drawPlantLayer(1);

      // 6. Simultaneous 3x HiDPI painted-from-scratch living Renaissance activities prominently in open sky pockets!
      if (cameoDir) {
        stepAndDrawMultiCameos(
          g,
          cameoDir,
          width,
          height,
          true,
          dark,
          now,
          dt,
          still,
          plants.map((p) => ({ x: p.tipX, y: p.tipY })),
        );
      }

      // 7. Foreground layer-2 blooms, foreground grass blades & native grapevines/herbs
      drawPlantLayer(2);
      drawGrassPass(true);

      // 8. Native Wine & Culinary Flora rooted subtly along the meadow floor (grapevines, rosemary, saffron crocus!)
      for (const fl of landFlora) {
        const w = sampleWind(windField, fl.x, now, fl.phase, still, ctx.scrollVelocity);
        let targetPtr = 0;
        if (pointer.active && !still) {
          const dx = fl.x - pointer.x;
          const dy = height - 44 - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 110) {
            targetPtr = (dx > 0 ? 1 : -1) * (1 - dist / 110) * 0.35;
          }
        }
        fl.pointerBend += (targetPtr - fl.pointerBend) * smoothLerp;
        const rot = fl.lean + w.bend * 0.85 + fl.pointerBend;

        g.save();
        g.globalAlpha = 0.92;
        g.translate(fl.x, fl.y);
        g.rotate(rot);
        g.scale(fl.scale, fl.scale);
        g.drawImage(
          fl.sprite.canvas,
          -fl.sprite.cssW * fl.sprite.anchorX,
          -fl.sprite.cssH * fl.sprite.anchorY,
          fl.sprite.cssW,
          fl.sprite.cssH,
        );
        g.restore();
      }

      // 8. Burst & wind-lifted petals
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          bursts.splice(i, 1);
          continue;
        }
        const w = sampleWind(windField, b.x, now, b.rot, still, ctx.scrollVelocity);
        b.vx = b.vx * Math.exp(-0.8 * dt) + w.gustLocal * windField.direction * 40 * dt;
        b.vy = b.vy * Math.exp(-0.55 * dt) + 18 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += (b.vrot + w.gustLocal * 1.5) * dt;

        g.save();
        g.globalAlpha = Math.max(0, 1 - b.life / b.maxLife) * 0.88;
        g.translate(b.x, b.y);
        g.rotate(b.rot);
        g.drawImage(b.sprite, -b.size / 2, -b.size / 2, b.size, b.size);
        g.restore();
      }

      // 9. Sunlit pollen motes & gentle lifted petals
      for (let i = motes.length - 1; i >= 0; i--) {
        const m = motes[i];
        let lifeAlpha = 1;
        const w = sampleWind(windField, m.x, now, m.phase, still, ctx.scrollVelocity);
        if (!still) {
          if (m.life !== undefined && m.maxLife !== undefined) {
            m.life += dt;
            if (m.life >= m.maxLife) {
              motes.splice(i, 1);
              continue;
            }
            m.x += (m.vx + w.gustLocal * windField.direction * 35) * dt;
            m.y += m.vy * dt;
            lifeAlpha = Math.sin((m.life / m.maxLife) * Math.PI);
          } else {
            m.x +=
              (6.5 + w.gustLocal * windField.direction * 42 + Math.sin(now * 0.65 + m.phase) * 4) *
              dt;
            m.y += (m.vy + Math.cos(now * 0.85 + m.phase) * 2.5) * dt;
            m.rot += m.vrot * dt;
            if (m.x > width + 20) m.x = -16;
            if (m.x < -20) m.x = width + 16;
            if (m.y < 14) {
              m.y = height * 0.88;
              m.x = (m.x + width * 0.29) % width;
            }
          }
        }
        if (m.isPetal && m.sprite) {
          g.save();
          g.globalAlpha = 0.72 * lifeAlpha;
          g.translate(m.x, m.y);
          g.rotate(m.rot);
          g.drawImage(m.sprite, -m.size / 2, -m.size / 2, m.size, m.size);
          g.restore();
        } else if (pollenSprite) {
          const sunBoost = sunField ? sampleSunlight(sunField, m.x) : 0;
          const alpha =
            (0.24 + sunBoost * 0.48 + prana.warmth * 0.5 + Math.sin(now * 1.3 + m.phase) * 0.14) *
            lifeAlpha;
          g.globalAlpha = Math.max(0, Math.min(0.95, alpha));
          const sz = m.size * (1 + sunBoost * 0.25);
          g.drawImage(pollenSprite, m.x - sz / 2, m.y - sz / 2, sz, sz);
          g.globalAlpha = 1;
        }
      }

      // 10. Living Pollinating Butterflies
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

      // 11. Rare storybook iridescent watercolor dragonfly cameo
      if (dragonfly) {
        stepAndDrawDragonfly(g, dragonfly, width, height, now, dt, still);
      }

      // 12. Warm Komorebi dappled sunlight (swelling subtly with hot-yoga breath warmth!)
      if (sunField) {
        drawSunbeams(g, sunField, width, now, dt, still, prana.warmth);
      }

      // 13. Static colophon plate (left) symmetrically paired with the interactive
      //     Terroir Field Plate ("Pl. I · Côte de Nuits · 47°10′N 4°57′E") + "⌜ƒ/1.4⌝" (right)!
      const narrowColophon = width <= 480;
      drawJagColophonPlate(
        g,
        width < 560 ? 16 : 24,
        34,
        dark,
        narrowColophon ? '© 2026 · Jag' : 'Copyright 2026 — Jag',
        width < 560,
        narrowColophon ? 12.5 : undefined,
      );
      plateHitZones = drawTerroirPlate(g, currentProfile, width, dark, shutterFlash, 34, {
        plateNumber: plateNumberFromMeta(ctx.meta.plate, currentProfile.plateNumber),
      });

      // 14. Whispered Renaissance Latin pencil notes on tap-to-plant or plate capture
      drawBotanicalNotes(g, notes, width, dark, dt);

      if (still) return false;
      return true;
    },

    destroy() {
      washCanvas = null;
      pollenSprite = null;
      sunField = null;
      dragonfly = null;
      cameoDir = null;
    },
  };
}
