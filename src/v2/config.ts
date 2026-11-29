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

/** Peoples with a V2 profile page, in display order (the overview entries stay Classic for now). */
export const PEOPLE_IDS = ['humans', 'diamachs', 'kalaia', 'arohani', 'xoyari', 'porceelie', 'voracins', 'wargrams', 'wights', 'draconoblesse'];

/** Factions with a V2 profile page, grouped as in the Classic navigation. `overview` supplies the group's lede. */
export const FACTION_GROUPS: { id: string; title: string; overview?: string; ids: string[] }[] = [
  { id: 'identities', title: 'Regional identities', overview: 'identities', ids: ['sovereigns', 'freefolks', 'imperials', 'verdants'] },
  { id: 'groups', title: 'Groups and orders', ids: ['gnostics', 'exalted'] },
  { id: 'organizations', title: 'Organizations', overview: 'organizations', ids: ['requiemzirkel', 'ardenglades', 'orichalloy', 'featherites'] },
];
export const FACTION_IDS = FACTION_GROUPS.flatMap((g) => g.ids);

export const regionHref = (slug: string): string => `/v2/regions/${slug}`;
export const peopleHref = (slug: string): string => `/v2/peoples/${slug}`;
export const factionHref = (slug: string): string => `/v2/factions/${slug}`;
export const isRegionId = (id: string): boolean => REGIONS.some((r) => r.id === id);
export const isPeopleId = (id: string): boolean => PEOPLE_IDS.includes(id);
export const isFactionId = (id: string): boolean => FACTION_IDS.includes(id);

/** True when the entry has its own V2 page. */
export const hasV2Page = (id: string): boolean => isRegionId(id) || isPeopleId(id) || isFactionId(id);

/** Where an article lives in V2; entries without a V2 page yet fall back to the Classic article. */
export function v2PathFor(article: { id: string; slug: string }): string {
  if (isRegionId(article.id)) return regionHref(article.slug);
  if (isPeopleId(article.id)) return peopleHref(article.slug);
  if (isFactionId(article.id)) return factionHref(article.slug);
  return `/article/${article.slug}`;
}
