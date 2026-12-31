export type PlateId =
  | 'blog'
  | 'photographs'
  | 'river-house'
  | 'cellar'
  | 'tango'
  | 'yoga';

export interface Plate {
  id: PlateId;
  roman: string;
  name: string;
  descriptor: string;
  href: string;
}

/**
 * Shared plate index across all *.fromjag.com properties.
 * Add a site by appending one object to this list.
 */
export const PLATES: readonly Plate[] = [
  { id: 'blog', roman: 'I', name: 'Blog', descriptor: 'architecture & AI', href: 'https://fromjag.com' },
  { id: 'photographs', roman: 'II', name: 'Photographs', descriptor: 'portraits, dance & travel', href: 'https://photography.fromjag.com' },
  { id: 'river-house', roman: 'III', name: 'The River House', descriptor: 'White Stone, Virginia', href: 'https://retreat.fromjag.com' },
  { id: 'cellar', roman: 'IV', name: 'The Cellar', descriptor: 'wine notes', href: 'https://cellar.fromjag.com' },
  { id: 'tango', roman: 'V', name: 'Tango', descriptor: 'Argentine tango', href: 'https://tango.fromjag.com' },
  { id: 'yoga', roman: 'VI', name: 'Yoga', descriptor: 'Bikram yoga', href: 'https://yoga.fromjag.com' },
];

export function getPlate(id: PlateId): Plate {
  return PLATES.find((plate) => plate.id === id) ?? PLATES[0];
}

export function plateCaptionPrefix(id: PlateId): string {
  const plate = getPlate(id);
  return `Pl. ${plate.roman} · ${plate.name}`;
}

export function plateNumber(id: PlateId): string {
  return `Pl. ${getPlate(id).roman}`;
}

export const DEFAULT_TERROIR = {
  region: 'Côte de Nuits',
  coords: '47°10′N 4°57′E',
  label: 'Burgundy',
} as const;

export function formatPlateCaption(
  id: PlateId,
  region: string = DEFAULT_TERROIR.region,
  coords: string = DEFAULT_TERROIR.coords,
): string {
  return `${plateCaptionPrefix(id)} · ${region} · ${coords}`;
}

/** Compact banner caption used below the narrow breakpoint: plate, name, terroir. */
export function formatCompactPlateCaption(
  id: PlateId,
  label: string = DEFAULT_TERROIR.label,
): string {
  return `${plateCaptionPrefix(id)} · ${label}`;
}
