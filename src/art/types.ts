export type PigmentName =
  | 'crimson'
  | 'vermilion'
  | 'coral'
  | 'tangerine'
  | 'apricot'
  | 'rose'
  | 'magenta'
  | 'blush'
  | 'plum'
  | 'amethyst'
  | 'violet'
  | 'lavender'
  | 'sapphire'
  | 'cobalt'
  | 'cerulean'
  | 'periwinkle'
  | 'turquoise'
  | 'verdigris'
  | 'sage'
  | 'sunflower'
  | 'buttercup'
  | 'marigold'
  | 'ochre'
  | 'amber'
  | 'ivory';

export type MotifName =
  | 'spiral'
  | 'botanical'
  | 'compass'
  | 'constellation'
  | 'gears'
  | 'ruler';

export type FlowerSpecies =
  | 'peony'
  | 'tulip'
  | 'iris'
  | 'bluebell'
  | 'poppy'
  | 'forgetmenot'
  | 'foxglove'
  | 'larkspur'
  | 'anemone'
  | 'rose'
  | 'cosmos'
  | 'wisteria';

export type LeafShape = 'rose' | 'lance' | 'fern';

export type SceneId =
  | 'garden-canopy'
  | 'garden-meadow'
  | 'painterly-wave'
  | 'sketchbook-margin'
  | 'ridgeline-wash';

export type BandKind = 'header' | 'footer' | 'figure';

export type SeasonName = 'spring' | 'summer' | 'autumn' | 'winter';

export type TerroirName = 'burgundy' | 'piedmont' | 'champagne' | 'chablis';

export interface ArtPostMeta {
  slug: string;
  title: string;
  tags: string[];
  monogram?: string;
  header?: SceneId;
  footer?: SceneId;
  terroir?: TerroirName;
  season?: SeasonName;
  palette?: PigmentName[];
  motifs?: MotifName[];
  flowers?: FlowerSpecies[];
  energy?: number;
  seed?: string;
  /** Current site plate, e.g. "Pl. I · Blog". */
  plate?: string;
}

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface ArtContext {
  band: BandKind;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  dark: boolean;
  still: boolean;
  meta: ArtPostMeta;
  colors: RGB[];
  ink: string;
  paper: string;
  terroir: TerroirName;
  season: SeasonName;
  energy: number;
  scrollVelocity: number;
  pointer: { x: number; y: number; vx: number; vy: number; active: boolean };
  rng: (label: string) => () => number;
  invalidate: () => void;
}

export interface ArtScene {
  id: SceneId;
  label: string;
  description: string;
  mount(ctx: ArtContext): void;
  frame(ctx: ArtContext, now: number, dt: number): boolean | number;
  onPointer?(ctx: ArtContext, x: number, y: number, active: boolean): void;
  onTap?(ctx: ArtContext, x: number, y: number): void;
  destroy?(): void;
}
