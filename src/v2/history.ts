// Pure helpers for the History hub: pull the outline and the proposed ages out of the overview article.
// No React and no dataset imports, so it is unit-testable. All copy stays in the article.

import type { Article } from '../types/article';

export const HISTORY_OVERVIEW_ID = 'history-of-mystheia';
const AGES_SECTION_ID = 'proposed-historical-periods';

export interface OutlineStage { title: string; text: string }

/** The first timeline block of the overview article (the working outline), or [] when there is none. */
export function outlineOf(article: Article | undefined): OutlineStage[] {
  for (const s of article?.sections ?? []) {
    for (const b of s.blocks) if (b.type === 'timeline') return b.items.map((i) => ({ title: i.title, text: i.text }));
  }
  return [];
}

export interface HistoryAges { intro: string; names: string[]; sectionId: string; heading: string }

/**
 * The proposed periods are written as one sentence ("For organization only: A, B, C."). Split the part after the
 * colon into names. Anything that does not look like a list of at least two names yields null, so a rewrite of the
 * article hides the strip instead of showing garbage.
 */
export function agesOf(article: Article | undefined): HistoryAges | null {
  const section = article?.sections.find((s) => s.id === AGES_SECTION_ID);
  const para = section?.blocks.find((b) => b.type === 'paragraph');
  if (!section || !para || para.type !== 'paragraph') return null;
  const colon = para.text.indexOf(':');
  if (colon < 0) return null;
  const names = para.text.slice(colon + 1).replace(/\.\s*$/, '').split(',').map((n) => n.trim()).filter(Boolean);
  if (names.length < 2 || names.some((n) => n.length > 40 || /[.\[\]]/.test(n))) return null;
  return { intro: para.text.slice(0, colon).trim(), names, sectionId: section.id, heading: section.heading };
}
