// V2 landing page: which entries to feature and how to tint them. Copy comes from the articles themselves
// (summary, infobox), so nothing here can drift from canon. Entries that are not in the current build are skipped.

export type RegionArt = 'sun' | 'dunes' | 'tree' | 'peaks' | 'none';
export type Tone = 'south' | 'west' | 'east' | 'north' | 'central' | 'mist';

export const REGION_CARDS: { id: string; tone: Tone; art: RegionArt }[] = [
  { id: 'flourishing-south', tone: 'south', art: 'sun' },
  { id: 'unforgiving-west', tone: 'west', art: 'dunes' },
  { id: 'pristine-east', tone: 'east', art: 'tree' },
  { id: 'ominous-north', tone: 'north', art: 'peaks' },
  { id: 'central-lands', tone: 'central', art: 'none' },
  { id: 'forbidden-lands', tone: 'mist', art: 'none' },
];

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
