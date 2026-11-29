// V2 defaults. Copy always comes from the articles; an article's own `presentation` field wins over these fallbacks.
// Entries that are not in the current build are skipped everywhere.

import type { PlaceholderArt, Tone } from '../types/article';

/** Accent colour per tone (map shapes, list markers, card edges). */
export const TONE_COLOR: Record<Tone, string> = {
  south: '#c9962f', west: '#c2703d', east: '#3f8f5a', north: '#6b5b9a', central: '#3d8a96', mist: '#8eabb0',
  ambrosia: '#4a7fc4', nectar: '#b5485f', ichor: '#d4b06a', nether: '#5a3d7a',
};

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

/** Landing-page people cards, in reading order: top row, then bottom row (four per row on desktop). */
export const PEOPLE_CARDS: { id: string; tone: Tone }[] = [
  { id: 'humans', tone: 'south' },
  { id: 'kalaia', tone: 'west' },
  { id: 'voracins', tone: 'north' },
  { id: 'xoyari', tone: 'east' },
  { id: 'diamachs', tone: 'south' },
  { id: 'arohani', tone: 'west' },
  { id: 'wargrams', tone: 'north' },
  { id: 'porceelie', tone: 'east' },
];

export type ForceHue = 'ambrosia' | 'nectar' | 'ichor' | 'nether';

/** The three fundamental forces. */
export const FORCE_CARDS: { id: string; hue: ForceHue }[] = [
  { id: 'ambrosia', hue: 'ambrosia' },
  { id: 'nectar', hue: 'nectar' },
  { id: 'ichor', hue: 'ichor' },
];

/** The energy of the Nether Realm. Shown with the fundamental forces but not counted among them. */
export const NETHER_ENERGY_CARD: { id: string; hue: ForceHue } = { id: 'miasma', hue: 'nether' };

/** Peoples with a V2 profile page, in display order (the overview entries stay Classic for now). */
export const PEOPLE_IDS = ['humans', 'diamachs', 'kalaia', 'arohani', 'xoyari', 'porceelie', 'voracins', 'wargrams', 'wights', 'infected', 'cursed', 'draconoblesse'];

/**
 * Entries the peoples index shows after the regional groups, because no region owns them. `role` replaces the card's
 * kicker (the entry's own type) where a more precise label reads better. Entries that are not in the build are skipped.
 */
export const BEYOND_GROUPS: { id: string; eyebrow: string; title: string; lede: string; tone: Tone; entries: { id: string; role?: string }[] }[] = [
  {
    id: 'exceptional', eyebrow: 'Beyond the regions', title: 'Exceptional beings', tone: 'mist',
    lede: 'Orders, bloodlines and visitors from beyond the world. They cut across the peoples rather than belonging to one.',
    entries: [{ id: 'exalted', role: 'Order' }, { id: 'chasmics', role: 'Beings of the Nether' }, { id: 'draconoblesse', role: 'People and bloodline' }],
  },
  {
    id: 'afflictions', eyebrow: 'Conditions', title: 'Afflictions', tone: 'nether',
    lede: 'Not peoples: changes that can overtake a person of any people, through a hunger, a contagion or a curse.',
    entries: [{ id: 'wights', role: 'Condition' }, { id: 'infected', role: 'Condition' }, { id: 'cursed', role: 'Condition' }],
  },
];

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

/** Every entry has a V2 page: dedicated ones for regions, peoples and factions, and the general reader for the rest. */
export const hasV2Page = (_id: string): boolean => true;

export const articleHref = (slug: string): string => `/v2/article/${slug}`;

/** Where an article lives in V2. */
export function v2PathFor(article: { id: string; slug: string }): string {
  if (isRegionId(article.id)) return regionHref(article.slug);
  if (isPeopleId(article.id)) return peopleHref(article.slug);
  if (isFactionId(article.id)) return factionHref(article.slug);
  return articleHref(article.slug);
}

/** The V2 hub page for a subject, used as the breadcrumb parent of an entry. */
export const CATEGORY_HUBS: Record<string, { href: string; label: string }> = {
  world: { href: '/v2/regions', label: 'The World' },
  peoples: { href: '/v2/peoples', label: 'Peoples' },
  factions: { href: '/v2/factions', label: 'Factions' },
  arts: { href: '/v2/powers', label: 'Powers and Technologies' },
  cosmology: { href: '/v2/cosmology', label: 'Cosmology' },
  history: { href: '/v2/history', label: 'History' },
};

/** Explicit order for entries that read in sequence rather than alphabetically, keyed by subcategory id. */
export const GROUP_ORDER: Record<string, string[]> = {
  realms: ['soul-realm', 'physical-realm', 'nether-realm'],
};
