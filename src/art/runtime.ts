import type {
  ArtContext,
  ArtPostMeta,
  ArtScene,
  BandKind,
  SceneId,
  SeasonName,
  TerroirName,
} from './types';
import { createRng } from './noise';
import { resolvePalette } from './palette';
import { applyPaperGrain } from './primitives/paper';
import { resolveTerroir } from './primitives/atmosphere';
import { createGardenCanopyScene } from './scenes/garden-canopy';
import { createGardenMeadowScene } from './scenes/garden-meadow';
import { createPainterlyWaveScene } from './scenes/painterly-wave';
import { createSketchbookMarginScene } from './scenes/sketchbook-margin';
import { createRidgelineWashScene } from './scenes/ridgeline-wash';
import { mountTitleBlooms } from './scenes/title-bloom';

const SCENE_FACTORIES: Record<SceneId, () => ArtScene> = {
  'garden-canopy': createGardenCanopyScene,
  'garden-meadow': createGardenMeadowScene,
  'painterly-wave': createPainterlyWaveScene,
  'sketchbook-margin': createSketchbookMarginScene,
  'ridgeline-wash': createRidgelineWashScene,
};

export const AVAILABLE_SCENES: { id: SceneId; label: string; description: string }[] =
  (Object.keys(SCENE_FACTORIES) as SceneId[]).map((id) => {
    const s = SCENE_FACTORIES[id]();
    return { id: s.id, label: s.label, description: s.description };
  });

export function isDarkTheme(): boolean {
  const mode = document.documentElement.getAttribute('data-theme') || 'light';
  return mode === 'dark';
}

function readPageMeta(): ArtPostMeta {
  const el = document.getElementById('art-meta');
  if (el?.textContent) {
    try {
      return JSON.parse(el.textContent) as ArtPostMeta;
    } catch {
      // fall through to default
    }
  }
  return { slug: 'home', title: 'Home', tags: ['garden', 'craft', 'animation', 'design'] };
}

function readCssToken(name: string, fallback: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

interface MountedBand {
  canvas: HTMLCanvasElement;
  band: BandKind;
  scene: ArtScene;
  sceneId: SceneId;
  context: ArtContext;
  visible: boolean;
  rafId: number;
  timerId: number;
  lastNow: number;
  destroy: () => void;
}

let activeBands: MountedBand[] = [];
let cleanupBlooms: (() => void) | null = null;
let observersAttached = false;
let lastScrollY = 0;

function parseSeason(value: string | null | undefined): SeasonName {
  if (value === 'spring' || value === 'summer' || value === 'autumn' || value === 'winter') {
    return value;
  }
  return 'summer';
}

function parseTerroir(value: string | null | undefined): TerroirName | undefined {
  if (
    value === 'burgundy' ||
    value === 'piedmont' ||
    value === 'champagne' ||
    value === 'chablis'
  ) {
    return value;
  }
  return undefined;
}

export function mountSceneOnCanvas(
  canvas: HTMLCanvasElement,
  band: BandKind,
  sceneId: SceneId,
  meta: ArtPostMeta,
  overrides: { still?: boolean } = {},
): MountedBand | null {
  const ctx2d = canvas.getContext('2d');
  if (!ctx2d) return null;

  const factory = SCENE_FACTORIES[sceneId] ?? SCENE_FACTORIES['garden-canopy'];
  const scene = factory();
  const params = new URLSearchParams(window.location.search);
  const still =
    overrides.still ??
    (params.has('still') || window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const dark = isDarkTheme();
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(rect.width || window.innerWidth));
  const height = Math.max(1, Math.round(rect.height || 220));
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx2d.imageSmoothingEnabled = true;
  ctx2d.imageSmoothingQuality = 'high';

  const seedBase = meta.seed || meta.slug || 'home';
  const season = parseSeason(params.get('season') || meta.season);
  const explicitTerroir =
    parseTerroir(params.get('terroir')) ||
    parseTerroir(document.documentElement.dataset.terroir) ||
    meta.terroir;
  const terroir = resolveTerroir(explicitTerroir, season);
  const context: ArtContext = {
    band,
    canvas,
    ctx: ctx2d,
    width,
    height,
    dpr,
    dark,
    still,
    meta,
    colors: resolvePalette(meta.palette, meta.tags),
    ink: readCssToken('--sketch-ink', dark ? '#cfd9e8' : '#3c3630'),
    paper: readCssToken('--paper', dark ? '#182334' : '#f9f5eb'),
    terroir,
    season,
    energy: meta.energy ?? 0.45,
    scrollVelocity: 0,
    pointer: { x: 0, y: 0, vx: 0, vy: 0, active: false },
    rng: (label: string) => createRng(`${seedBase}:${band}:${label}`),
    invalidate: () => scheduleNow(),
  };

  const mounted: MountedBand = {
    canvas,
    band,
    scene,
    sceneId,
    context,
    visible: true,
    rafId: 0,
    timerId: 0,
    lastNow: performance.now() / 1000,
    destroy: () => {},
  };

  const cancelScheduled = () => {
    if (mounted.rafId) {
      cancelAnimationFrame(mounted.rafId);
      mounted.rafId = 0;
    }
    if (mounted.timerId) {
      window.clearTimeout(mounted.timerId);
      mounted.timerId = 0;
    }
  };

  const step = (ts: number) => {
    mounted.rafId = 0;
    if (!mounted.visible || document.hidden) return;
    const now = ts * 0.001;
    const rawDt = now - mounted.lastNow;
    const dt = rawDt > 0 && rawDt < 0.05 ? rawDt : 1 / 60;
    mounted.lastNow = now;

    const next = scene.frame(context, now, dt);
    context.pointer.vx *= 0.75;
    context.pointer.vy *= 0.75;
    context.scrollVelocity *= Math.exp(-4.5 * dt);
    if (Math.abs(context.scrollVelocity) < 0.002) context.scrollVelocity = 0;
    if (next === true) {
      mounted.rafId = requestAnimationFrame(step);
    } else if (typeof next === 'number' && next > 0) {
      mounted.timerId = window.setTimeout(() => {
        mounted.timerId = 0;
        mounted.rafId = requestAnimationFrame(step);
      }, Math.round(next * 1000));
    }
  };

  const scheduleNow = () => {
    if (!mounted.visible || document.hidden) return;
    if (mounted.timerId) {
      window.clearTimeout(mounted.timerId);
      mounted.timerId = 0;
    }
    if (!mounted.rafId) {
      mounted.lastNow = performance.now() * 0.001;
      mounted.rafId = requestAnimationFrame(step);
    }
  };

  const remount = () => {
    cancelScheduled();
    const r = canvas.getBoundingClientRect();
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    context.width = Math.max(1, Math.round(r.width || window.innerWidth));
    context.height = Math.max(1, Math.round(r.height || 220));
    context.dpr = nextDpr;
    canvas.width = Math.round(context.width * nextDpr);
    canvas.height = Math.round(context.height * nextDpr);
    ctx2d.setTransform(nextDpr, 0, 0, nextDpr, 0, 0);
    ctx2d.imageSmoothingEnabled = true;
    ctx2d.imageSmoothingQuality = 'high';

    context.dark = isDarkTheme();
    context.ink = readCssToken('--sketch-ink', context.dark ? '#cfd9e8' : '#3c3630');
    context.paper = readCssToken('--paper', context.dark ? '#182334' : '#f9f5eb');
    const overrideTerroir = parseTerroir(document.documentElement.dataset.terroir);
    if (overrideTerroir) {
      context.terroir = overrideTerroir;
    }
    scene.mount(context);
    scene.frame(context, performance.now() / 1000, 0.016);
    if (!context.still) scheduleNow();
  };

  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    const nx = e.clientX - r.left;
    const ny = e.clientY - r.top;
    context.pointer.vx = nx - context.pointer.x;
    context.pointer.vy = ny - context.pointer.y;
    context.pointer.x = nx;
    context.pointer.y = ny;
    context.pointer.active = true;
    scene.onPointer?.(context, nx, ny, true);
    scheduleNow();
  };

  const onDown = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    const nx = e.clientX - r.left;
    const ny = e.clientY - r.top;
    context.pointer.x = nx;
    context.pointer.y = ny;
    context.pointer.active = true;
    scene.onTap?.(context, nx, ny);
    scheduleNow();
  };

  const onLeave = () => {
    context.pointer.active = false;
    context.pointer.vx = 0;
    context.pointer.vy = 0;
    scene.onPointer?.(context, context.pointer.x, context.pointer.y, false);
  };

  const resizeObs = new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect();
    if (Math.abs(r.width - context.width) > 2 || Math.abs(r.height - context.height) > 2) {
      remount();
    }
  });
  resizeObs.observe(canvas);

  const interObs = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      if (!entry) return;
      mounted.visible = entry.isIntersecting;
      if (mounted.visible && !context.still) scheduleNow();
      else cancelScheduled();
    },
    { rootMargin: '100px' },
  );
  interObs.observe(canvas);

  canvas.addEventListener('pointermove', onMove, { passive: true });
  canvas.addEventListener('pointerdown', onDown, { passive: true });
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointercancel', onLeave);

  // Initial mount & draw
  scene.mount(context);
  scene.frame(context, performance.now() / 1000, 0.016);
  if (!context.still) scheduleNow();

  // Re-paint cleanly once custom "Jag Press" & "Noto Serif Tamil" webfonts finish loading
  if (typeof document !== 'undefined' && 'fonts' in document) {
    document.fonts.ready.then(() => {
      if (mounted.visible) {
        scene.frame(context, performance.now() / 1000, 0.016);
      }
    });
  }

  mounted.destroy = () => {
    cancelScheduled();
    resizeObs.disconnect();
    interObs.disconnect();
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointerleave', onLeave);
    canvas.removeEventListener('pointercancel', onLeave);
    scene.destroy?.();
  };

  (canvas as HTMLCanvasElement & { __remountArt?: () => void }).__remountArt = remount;
  return mounted;
}

export function bootPageArt(): void {
  for (const b of activeBands) b.destroy();
  activeBands = [];
  cleanupBlooms?.();

  applyPaperGrain(isDarkTheme());

  const meta = readPageMeta();
  const params = new URLSearchParams(window.location.search);

  const canvases = document.querySelectorAll<HTMLCanvasElement>('canvas[data-art-band]');
  for (const canvas of canvases) {
    const band = (canvas.dataset.artBand as BandKind) || 'header';
    const overrideParam = band === 'header' ? params.get('header') : params.get('footer');
    const sceneId = (overrideParam ||
      canvas.dataset.scene ||
      (band === 'header' ? meta.header || 'garden-canopy' : meta.footer || 'garden-meadow')) as SceneId;

    const mounted = mountSceneOnCanvas(canvas, band, sceneId, meta);
    if (mounted) activeBands.push(mounted);
  }

  cleanupBlooms = mountTitleBlooms(isDarkTheme());

  if (!observersAttached) {
    observersAttached = true;

    const refreshAll = () => {
      applyPaperGrain(isDarkTheme());
      for (const b of activeBands) {
        const fn = (b.canvas as HTMLCanvasElement & { __remountArt?: () => void }).__remountArt;
        fn?.();
      }
      cleanupBlooms?.();
      cleanupBlooms = mountTitleBlooms(isDarkTheme());
    };

    const themeObs = new MutationObserver(refreshAll);
    themeObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-terroir'],
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        for (const b of activeBands) b.context.invalidate();
      }
    });

    lastScrollY = window.scrollY;
    window.addEventListener(
      'scroll',
      () => {
        const y = window.scrollY;
        const dy = y - lastScrollY;
        lastScrollY = y;
        const impulse = Math.max(-1, Math.min(1, dy * 0.018));
        for (const b of activeBands) {
          if (b.visible && !b.context.still) {
            b.context.scrollVelocity = Math.max(
              -1,
              Math.min(1, b.context.scrollVelocity + impulse * 0.45),
            );
          }
        }
      },
      { passive: true },
    );
  }
}
