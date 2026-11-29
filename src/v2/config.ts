// V2 defaults. Copy always comes from the articles; an article's own `presentation` field wins over these fallbacks.
// Entries that are not in the current build are skipped everywhere.

import type { PlaceholderArt, Tone } from '../types/article';

export interface RegionDef {
  id: string;
  /** "principal" = one of the four regions; "beyond" = the Central Lands and the Forbidden Lands. */
  group: 'principal' | 'beyond';
  tone: Tone;
  art: PlaceholderArt;
}

/** Display order for region lists, previous/next navigation and the comparison table. */
export const REGIONS: RegionDef[] = [
  { id: 'flourishing-south', group: 'principal', tone: 'south', art: 'sun' },
  { id: 'unforgiving-west', group: 'principal', tone: 'west', art: 'dunes' },
  { id: 'pristine-east', group: 'principal', tone: 'east', art: 'tree' },
  { id: 'ominous-north', group: 'principal', tone: 'north', art: 'peaks' },
  { id: 'central-lands', group: 'beyond', tone: 'central', art: 'crossroads' },
  { id: 'forbidden-lands', group: 'beyond', tone: 'mist', art: 'mist' },
];

/** Back-compat alias used by the landing page. */
export const REGION_CARDS = REGIONS;

export const PEOPLE_CARDS: { id: string; tone: Tone }[] = [
  { id: 'diamachs', tone: 'south' },
  { id: 'kalaia', tone: 'west' },
  { id: 'porceelie', tone: 'east' },
  { id: 'voracins', tone: 'north' },
];

export const FORCE_CARDS: { id: string; hue: 'ambrosia' | 'nectar' | 'ichor' }[] = [
  { id: 'ambrosia', hue: 'ambrosia' },
  { id: 'nectar', hue: 'nectar' },
  { id: 'ichor', hue: 'ichor' },
];

export const regionHref = (slug: string): string => `/v2/regions/${slug}`;
export const isRegionId = (id: string): boolean => REGIONS.some((r) => r.id === id);
