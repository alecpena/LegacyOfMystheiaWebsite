// The V2 image slots: what each one is for, its size, and the content field that fills it.
// This is the single source of truth for the on-page guides and the authoring docs.

export interface SlotSpec {
  id: 'hero' | 'portrait' | 'gallery';
  label: string;
  ratio: string;
  size: string;
  field: string;
  max?: number;
}

export const SLOTS: Record<SlotSpec['id'], SlotSpec> = {
  hero: { id: 'hero', label: 'Header image', ratio: '3:1 (desktop), 3:5 (mobile)', size: '2880 × 960 desktop, 1200 × 2000 mobile', field: 'presentation.hero' },
  portrait: { id: 'portrait', label: 'Portrait', ratio: '4:5', size: '1200 × 1500', field: 'presentation.portrait' },
  gallery: { id: 'gallery', label: 'Gallery', ratio: '3:2', size: '1500 × 1000 each', field: 'presentation.gallery', max: 6 },
};

/** What belongs in the portrait slot, by kind of entry. */
export const PORTRAIT_HINT: Record<'peoples' | 'factions' | 'regions' | 'articles', string> = {
  peoples: 'A representative member of this people, shown in their setting. No text in the image.',
  factions: 'The emblem or insignia, or a representative member or place. No text in the image.',
  regions: 'A defining view of the region: a landscape, landmark or emblem. No text in the image.',
  articles: 'An illustration, diagram or object that represents this entry. No text in the image.',
};

export const GALLERY_HINT = 'Scenes, artefacts, architecture or maps connected to this entry. Each image needs alt text and may carry a caption and credit.';
export const HERO_HINT = 'An atmospheric scene for the page header. Keep the subject in the centre-right and the lowest quarter quiet: the fact strip sits there.';

/**
 * Header images fill a full-width band that is 610px tall on desktop (660px on phones) and are scaled to cover it, so the
 * visible part changes with the screen. These masters and safe areas keep the subject visible everywhere.
 * (Visible share of the master: page header 2880 × 960 shows 75% of the width at 1366px, 100% of the width but 71% of the
 * height at 2560px.)
 */
export const HEADER_SPECS = {
  page: {
    label: 'Page header (regions, peoples, factions, entries)',
    field: 'presentation.hero', mobileField: 'presentation.hero.mobileSrc',
    desktop: { size: '2880 × 960', ratio: '3:1', safe: 'central 75% wide × 70% tall (about x 360–2520, y 150–820)' },
    mobile: { size: '1200 × 2000', ratio: '3:5', safe: 'central 90% wide; the text covers the upper two thirds, so keep the art soft and low-contrast there and put any focal element 65–80% of the way down' },
    display: '610px tall on desktop, 660px on phones, full width',
  },
  landing: {
    label: 'Landing page header (V2 home)',
    field: 'site.json › landingHero', mobileField: 'site.json › landingHero.mobileSrc',
    desktop: { size: '2880 × 1500', ratio: '1.92:1', safe: 'central 83% wide × 67% tall (about x 245–2635, y 250–1250)' },
    mobile: { size: '1200 × 2600', ratio: '6:13', safe: 'central 85% wide × 80% tall' },
    display: 'full screen height up to 900px, full width',
  },
} as const;
