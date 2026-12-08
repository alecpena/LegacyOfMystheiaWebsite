// V2 defaults. Copy always comes from the articles; an article's own `presentation` field wins over these fallbacks.
// Entries that are not in the current build are skipped everywhere.

import type { PlaceholderArt, Tone } from '../types/article';
import theme from './share-theme.json';

// Colours live in share-theme.json so the build script that renders share cards uses the very same values.
/** Accent colour per tone (map shapes, list markers, card edges). */
export const TONE_COLOR = theme.tones as Record<Tone, string>;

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
export const PEOPLE_IDS = ['humans', 'diamachs', 'kalaia', 'arohani', 'xoyari', 'porceelie', 'voracins', 'wargrams', 'wights', 'infected', 'cursed', 'draconoblesse', 'theraxi', 'musteri'];

/**
 * Entries the peoples index shows after the regional groups, because no region owns them. `role` replaces the card's
 * kicker (the entry's own type) where a more precise label reads better. Entries that are not in the build are skipped.
 */
export const BEYOND_GROUPS: { id: string; eyebrow: string; title: string; lede: string; tone: Tone; entries: { id: string; role?: string }[] }[] = [
  {
    id: 'exceptional', eyebrow: 'Beyond the regions', title: 'Exceptional beings', tone: 'mist',
    lede: 'Orders and bloodlines that cut across the peoples rather than belonging to one.',
    entries: [{ id: 'exalted', role: 'Order' }, { id: 'draconoblesse', role: 'People and bloodline' }],
  },
  {
    id: 'otherworld', eyebrow: 'Beyond the regions', title: 'Beings from another world', tone: 'ichor',
    lede: 'Visitors and refugees from realms beyond the Physical Realm.',
    entries: [{ id: 'chasmics', role: 'Beings of the Nether' }, { id: 'theraxi', role: 'People of the Soul Realm' }, { id: 'musteri', role: 'Mustelid people' }],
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

/** Hub groups titled as a blend of two forces: the title's lead word, then each force tinted in its own hue. */
export const BLEND_GROUPS: Record<string, { lead: string; parts: { label: string; hue: 'ambrosia' | 'nectar' }[] }> = {
  syzygy: { lead: 'Syzygy', parts: [{ label: 'Ambrosia', hue: 'ambrosia' }, { label: 'Nectar', hue: 'nectar' }] },
};

/** Explicit order for entries that read in sequence rather than alphabetically, keyed by subcategory id. */
export const GROUP_ORDER: Record<string, string[]> = {
  realms: ['soul-realm', 'physical-realm', 'nether-realm'],
};

/** The article slug a V2 path shows, or null for every other page (landing, hubs, search, map…). */
export function slugFromPath(pathname: string): string | null {
  const m = /^\/v2\/(?:regions|peoples|factions|article)\/([^/]+)\/?$/.exec(pathname);
  if (!m) return null;
  try { return decodeURIComponent(m[1]); } catch { return null; }
}

/**
 * Lore terms that get a preview card on their first plain mention on a page. The definition is the entry's own
 * summary, so nothing here is written separately from the canon. `forms` are the exact, case-sensitive spellings
 * that count as a mention (lowercase "nectar" the common noun is deliberately not matched).
 */
export const GLOSSARY: { id: string; forms: string[] }[] = [
  { id: 'ambrosia', forms: ['Ambrosia'] },
  { id: 'nectar', forms: ['Nectar'] },
  { id: 'ichor', forms: ['Ichor'] },
  { id: 'ambrosial-arts', forms: ['Ambrosial Arts'] },
  { id: 'nectarial-arts', forms: ['Nectarial Arts'] },
  { id: 'ichorial-arts', forms: ['Ichorial Arts'] },
  { id: 'latticecraft', forms: ['Latticecraft', 'Lattices', 'Lattice'] },
  { id: 'orichalcum', forms: ['Orichalcum'] },
  { id: 'syzygy', forms: ['Syzygy'] },
  { id: 'miasma', forms: ['Miasma'] },
  { id: 'chasmics', forms: ['Chasmics'] },
  { id: 'nether-realm', forms: ['Nether Realm'] },
  { id: 'soul-realm', forms: ['Soul Realm'] },
  { id: 'physical-realm', forms: ['Physical Realm'] },
];

/** Dot colour per subject in the relationship web and on share cards. Always paired with a text label, never colour alone. */
export const CATEGORY_COLOR: Record<string, string> = theme.categories;
export const categoryColor = (id: string): string => CATEGORY_COLOR[id] ?? theme.fallback;
