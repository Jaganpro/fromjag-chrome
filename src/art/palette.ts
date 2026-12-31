import type { PigmentName, RGB } from './types';
import { hashString } from './noise';

export const PIGMENTS: Record<PigmentName, RGB> = {
  // Vivid Reds, Oranges, Apricots & Pinks
  crimson: { r: 204, g: 34, b: 62 },
  vermilion: { r: 230, g: 68, b: 46 },
  coral: { r: 242, g: 112, b: 86 },
  tangerine: { r: 246, g: 122, b: 28 },
  apricot: { r: 246, g: 164, b: 100 },
  rose: { r: 228, g: 96, b: 132 },
  magenta: { r: 202, g: 52, b: 122 },
  blush: { r: 244, g: 164, b: 184 },

  // Rich Purples, Plums & Lavenders
  plum: { r: 128, g: 42, b: 114 },
  amethyst: { r: 142, g: 62, b: 202 },
  violet: { r: 116, g: 72, b: 202 },
  lavender: { r: 168, g: 126, b: 228 },

  // Vivid Blues & Luminous Turquoises
  sapphire: { r: 30, g: 76, b: 194 },
  cobalt: { r: 45, g: 102, b: 218 },
  cerulean: { r: 52, g: 158, b: 232 },
  periwinkle: { r: 108, g: 126, b: 226 },
  turquoise: { r: 28, g: 174, b: 166 },
  verdigris: { r: 40, g: 150, b: 122 },
  sage: { r: 77, g: 138, b: 91 },

  // Sunlit Yellows, Golds & Warm Ivory
  sunflower: { r: 246, g: 192, b: 24 },
  buttercup: { r: 248, g: 212, b: 56 },
  marigold: { r: 244, g: 140, b: 36 },
  ochre: { r: 238, g: 178, b: 36 },
  amber: { r: 235, g: 126, b: 40 },
  ivory: { r: 246, g: 234, b: 206 },
};

export const GARDEN_GREENS: RGB[] = [
  { r: 76, g: 132, b: 84 },   // English cottage sage
  { r: 108, g: 158, b: 82 },  // Sunlit Ghibli meadow leaf
  { r: 50, g: 112, b: 86 },   // Deep botanical emerald
  { r: 132, g: 170, b: 88 },  // Tender spring shoot
  { r: 66, g: 124, b: 98 },   // Cool blue-green eucalyptus
];

export const PIGMENT_NAMES = Object.keys(PIGMENTS) as PigmentName[];

const TAG_PIGMENTS: Record<string, PigmentName> = {
  craft: 'sapphire',
  design: 'crimson',
  animation: 'vermilion',
  cloudflare: 'marigold',
  engineering: 'verdigris',
  systems: 'cerulean',
  writing: 'violet',
  meta: 'ochre',
  canvas: 'verdigris',
  svg: 'magenta',
  garden: 'rose',
  ai: 'cobalt',
};

export function tagToPigment(tag: string): PigmentName {
  const key = tag.trim().toLowerCase();
  if (key in TAG_PIGMENTS) return TAG_PIGMENTS[key];
  return PIGMENT_NAMES[hashString(key) % PIGMENT_NAMES.length];
}

export function pigmentHex(name: PigmentName): string {
  const { r, g, b } = PIGMENTS[name];
  const hex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

export function tagColorHex(tag: string): string {
  return pigmentHex(tagToPigment(tag));
}

export function resolvePalette(
  explicit?: PigmentName[],
  tags: string[] = [],
): RGB[] {
  const names: PigmentName[] = [];

  if (explicit && explicit.length > 0) {
    names.push(...explicit);
  } else if (tags.length > 0) {
    for (const tag of tags) {
      const p = tagToPigment(tag);
      if (!names.includes(p)) names.push(p);
    }
  }

  const defaults: PigmentName[] = [
    'crimson',
    'sapphire',
    'marigold',
    'rose',
    'cerulean',
    'violet',
    'coral',
    'ochre',
  ];
  for (const fallback of defaults) {
    if (names.length >= 8) break;
    if (!names.includes(fallback)) names.push(fallback);
  }

  return names.map((name) => PIGMENTS[name]);
}

export function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return {
    r: Math.round(a.r + (b.r - a.r) * t),
    g: Math.round(a.g + (b.g - a.g) * t),
    b: Math.round(a.b + (b.b - a.b) * t),
  };
}

export function lighten(c: RGB, amount: number): RGB {
  return mixRgb(c, { r: 255, g: 251, b: 244 }, amount);
}

export function darken(c: RGB, amount: number): RGB {
  return mixRgb(c, { r: 30, g: 22, b: 32 }, amount);
}

export function adaptForTheme(c: RGB, dark: boolean): RGB {
  if (!dark) return c;
  const lift = (v: number) => Math.min(255, Math.round(v + (255 - v) * 0.32));
  return { r: lift(c.r), g: lift(c.g), b: lift(c.b) };
}

export function rgba(c: RGB, alpha: number, dark = false): string {
  const adapted = adaptForTheme(c, dark);
  return `rgba(${adapted.r}, ${adapted.g}, ${adapted.b}, ${alpha.toFixed(4)})`;
}
