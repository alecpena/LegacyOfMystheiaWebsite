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
  hero: { id: 'hero', label: 'Hero', ratio: '≈21:9 (desktop) and 2:3 (mobile)', size: '2560 × 1080 desktop, 1200 × 1800 mobile', field: 'presentation.hero' },
  portrait: { id: 'portrait', label: 'Portrait', ratio: '4:5', size: '1200 × 1500', field: 'presentation.portrait' },
  gallery: { id: 'gallery', label: 'Gallery', ratio: '3:2', size: '1500 × 1000 each', field: 'presentation.gallery', max: 6 },
};

/** What belongs in the portrait slot, by kind of entry. */
export const PORTRAIT_HINT: Record<'peoples' | 'factions' | 'regions', string> = {
  peoples: 'A representative member of this people, shown in their setting. No text in the image.',
  factions: 'The emblem or insignia, or a representative member or place. No text in the image.',
  regions: 'A defining view of the region: a landscape, landmark or emblem. No text in the image.',
};

export const GALLERY_HINT = 'Scenes, artefacts, architecture or maps connected to this entry. Each image needs alt text and may carry a caption and credit.';
export const HERO_HINT = 'An atmospheric scene for the page header. Keep the lower third quiet: the fact strip sits there.';
