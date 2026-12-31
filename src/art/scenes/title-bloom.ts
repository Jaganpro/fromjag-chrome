import type { RGB } from '../types';
import { createRng, range } from '../noise';
import { createPetalSprite } from '../primitives/botanical';
import { resolvePalette } from '../palette';

interface HoverPetal {
  sprite: HTMLCanvasElement;
  x: number;
  y: number;
  tx: number;
  ty: number;
  sx: number;
  sy: number;
  size: number;
  rot: number;
  tRot: number;
  alpha: number;
  targetAlpha: number;
}

/**
 * Rach Smith-inspired post-title hover bloom upgraded with painted watercolor petals:
 * hovering or focusing any headline blooms vivid hand-painted garden petals softly
 * behind the title and dissolves them cleanly on mouse-leave.
 */
export function mountTitleBlooms(dark: boolean): () => void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return () => {};

  const headings = Array.from(document.querySelectorAll<HTMLElement>('[data-title-bloom]'));
  if (headings.length === 0) return () => {};

  const cleanups: (() => void)[] = [];
  const spriteCache = new Map<string, HTMLCanvasElement>();

  const getSprite = (color: RGB, variant: number): HTMLCanvasElement => {
    const key = `${color.r}-${color.g}-${color.b}-${variant}-${dark ? 1 : 0}`;
    let sprite = spriteCache.get(key);
    if (!sprite) {
      sprite = createPetalSprite(color, `title-petal-${key}`, dark, 40);
      spriteCache.set(key, sprite);
    }
    return sprite;
  };

  for (const heading of headings) {
    const link = heading.querySelector<HTMLAnchorElement>('a');
    if (!link) continue;

    const tags = (heading.dataset.tags || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const colors = resolvePalette(undefined, tags);

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.position = 'absolute';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '0';
    canvas.style.inset = '-24px -16px';
    canvas.style.width = 'calc(100% + 32px)';
    canvas.style.height = 'calc(100% + 48px)';
    heading.prepend(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    let petals: HoverPetal[] = [];
    let rafId = 0;

    const sizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w: rect.width, h: rect.height };
    };

    const tick = () => {
      const rect = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);
      let active = false;

      for (const f of petals) {
        f.x += (f.tx - f.x) * 0.12;
        f.y += (f.ty - f.y) * 0.12;
        f.rot += (f.tRot - f.rot) * 0.1;
        f.alpha += (f.targetAlpha - f.alpha) * 0.12;
        if (f.alpha > 0.015) {
          active = true;
          ctx.save();
          ctx.globalAlpha = f.alpha;
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.drawImage(f.sprite, -f.size / 2, -f.size / 2, f.size, f.size);
          ctx.restore();
        }
      }

      if (active) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
        petals = [];
      }
    };

    const onEnter = () => {
      const { w, h } = sizeCanvas();
      const rng = createRng(`${heading.dataset.slug || link.textContent}-${Date.now()}`);
      const count = Math.min(14, Math.max(8, Math.round(w / 52)));
      petals = [];
      for (let i = 0; i < count; i++) {
        const sx = range(rng, 28, Math.max(40, w - 28));
        const sy = range(rng, h * 0.35, h * 0.65);
        const angle = range(rng, 0, Math.PI * 2);
        const drift = range(rng, 10, 26);
        const color = colors[i % colors.length];
        petals.push({
          sprite: getSprite(color, i % 5),
          x: sx,
          y: sy,
          sx,
          sy,
          tx: sx + Math.cos(angle) * drift,
          ty: sy + Math.sin(angle) * drift * 0.78,
          size: range(rng, 18, 30),
          rot: range(rng, -0.8, 0.8),
          tRot: range(rng, -1.8, 1.8),
          alpha: 0.02,
          targetAlpha: dark ? 0.56 : 0.62,
        });
      }
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const onLeave = () => {
      for (const f of petals) {
        f.tx = f.sx;
        f.ty = f.sy;
        f.targetAlpha = 0;
      }
      if (!rafId && petals.length > 0) rafId = requestAnimationFrame(tick);
    };

    link.addEventListener('mouseenter', onEnter);
    link.addEventListener('mouseleave', onLeave);
    link.addEventListener('focus', onEnter);
    link.addEventListener('blur', onLeave);

    cleanups.push(() => {
      if (rafId) cancelAnimationFrame(rafId);
      link.removeEventListener('mouseenter', onEnter);
      link.removeEventListener('mouseleave', onLeave);
      link.removeEventListener('focus', onEnter);
      link.removeEventListener('blur', onLeave);
      canvas.remove();
    });
  }

  return () => {
    for (const fn of cleanups) fn();
  };
}
