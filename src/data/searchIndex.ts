// Client-side search over the shipped (published) articles: title, aliases, summary, category, tags and body.
import { articles, categoryById } from './archive';
import { plainText, type TextAudience } from './inline';
import type { Article, Block } from '../types/article';

export interface IndexedArticle {
  article: Article;
  title: string;
  aliases: string[];
  tags: string;
  category: string;
  summary: string;
  body: string;
  bodyOriginal: string;
}

export interface SearchHit {
  article: Article;
  score: number;
  /** Plain-text excerpt around the first match. */
  excerpt: string;
  /** Alias that matched, when the query hit an alternate name rather than the title. */
  matchedAlias?: string;
  /** True when this is a close (typo-tolerant) match rather than an exact one. */
  fuzzy?: boolean;
}

/** Lowercase and strip diacritics so "Hajnalvar" finds "Hajnalvár". */
export const fold = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function tokenize(query: string): string[] {
  return fold(query).split(/[^a-z0-9]+/).filter(Boolean);
}

function blockText(block: Block): string[] {
  switch (block.type) {
    case 'paragraph': case 'quote': case 'callout': return [block.text];
    case 'heading': return [block.text];
    case 'list': return block.items;
    case 'table': return [...block.head, ...block.rows.flat()];
    case 'timeline': return block.items.flatMap((i) => [i.title, i.text]);
    case 'steps': return block.items.flatMap((i) => [i.label, i.text]);
    default: return [];
  }
}

export function indexArticle(article: Article, categoryTitle: string, audience: TextAudience = 'classic'): IndexedArticle {
  const pt = (t: string) => plainText(t, audience);
  const bodyParts: string[] = [];
  for (const row of article.infobox) bodyParts.push(`${row.label}: ${pt(row.value)}`);
  for (const section of article.sections) {
    if (audience === 'public' && section.audience === 'classic') continue;
    // V2 veils spoiler sections, so their text must not surface in search excerpts either.
    if (audience === 'public' && section.spoilerLevel && section.spoilerLevel !== 'none') continue;
    bodyParts.push(section.heading);
    for (const block of section.blocks) {
      if (audience === 'public' && block.audience === 'classic') continue;
      for (const t of blockText(block)) bodyParts.push(pt(t));
    }
  }
  const bodyOriginal = bodyParts.join('. ');
  return {
    article,
    title: fold(article.title),
    aliases: article.aliases.map(fold),
    tags: fold(article.tags.join(' ')),
    category: fold(`${categoryTitle} ${article.type}`),
    summary: fold(pt(article.summary)),
    body: fold(bodyOriginal),
    bodyOriginal,
  };
}

export function buildIndex(list: Article[], categoryTitleOf: (id: string) => string, audience: TextAudience = 'classic'): IndexedArticle[] {
  return list.map((a) => indexArticle(a, categoryTitleOf(a.category), audience));
}

const wordStarts = (haystack: string, token: string): boolean => new RegExp(`(?:^|[^a-z0-9])${token}`).test(haystack);

export function excerptFor(entry: IndexedArticle, tokens: string[]): string {
  const source = entry.bodyOriginal;
  const folded = entry.body;
  let at = -1;
  for (const t of tokens) {
    const i = folded.indexOf(t);
    if (i >= 0 && (at < 0 || i < at)) at = i;
  }
  if (at < 0) return entry.article.summary;
  const start = Math.max(0, at - 60);
  const end = Math.min(source.length, at + 140);
  const slice = source.slice(start, end).trim();
  return `${start > 0 ? '… ' : ''}${slice}${end < source.length ? ' …' : ''}`;
}

export function search(index: IndexedArticle[], query: string, limit = 20): SearchHit[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];
  const phrase = fold(query).trim();
  const hits: SearchHit[] = [];

  for (const entry of index) {
    let score = 0;
    let matchedAlias: string | undefined;
    let allMatched = true;

    for (const token of tokens) {
      let s = 0;
      if (entry.title === token) s += 120;
      else if (wordStarts(entry.title, token)) s += 60;
      else if (entry.title.includes(token)) s += 25;

      const alias = entry.aliases.find((a) => a === token || wordStarts(a, token));
      if (alias) {
        s += alias === token ? 90 : 45;
        if (!wordStarts(entry.title, token)) matchedAlias = entry.article.aliases[entry.aliases.indexOf(alias)];
      }
      if (wordStarts(entry.tags, token)) s += 12;
      if (wordStarts(entry.category, token)) s += 10;
      if (wordStarts(entry.summary, token)) s += 14;
      else if (entry.summary.includes(token)) s += 5;
      const bodyCount = entry.body.split(token).length - 1;
      if (bodyCount > 0) s += Math.min(bodyCount, 8) * 2;

      if (s === 0) { allMatched = false; break; }
      score += s;
    }
    if (!allMatched) continue;
    if (tokens.length > 1 && entry.title.includes(phrase)) score += 50;
    hits.push({ article: entry.article, score, excerpt: excerptFor(entry, tokens), matchedAlias });
  }
  return hits.sort((a, b) => b.score - a.score || a.article.title.localeCompare(b.article.title)).slice(0, limit);
}

/** Edit distance (insert, delete, substitute, swap neighbours), giving up once it must exceed `max`. */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

/** How many mistakes a word of this length may contain and still count as a match. */
const allowedTypos = (len: number): number => (len <= 3 ? 0 : len <= 5 ? 1 : 2);

/**
 * Typo-tolerant search over names only (title, aliases, tags), for when nothing matches exactly: "Kalaya" finds Kalaia,
 * "Ambrosa" finds Ambrosia. Every query word must be within a few edits of some word of the entry's name.
 */
export function fuzzySearch(index: IndexedArticle[], query: string, limit = 20): SearchHit[] {
  const tokens = tokenize(query).filter((t) => t.length >= 4);
  if (tokens.length === 0 || tokens.length !== tokenize(query).length) return [];
  const hits: SearchHit[] = [];
  for (const entry of index) {
    const words = [...new Set([entry.title, ...entry.aliases, entry.tags].flatMap((s) => s.split(/[^a-z0-9]+/)).filter((w) => w.length >= 3))];
    let total = 0;
    let ok = true;
    for (const token of tokens) {
      const max = allowedTypos(token.length);
      let best = max + 1;
      for (const w of words) {
        // Also compare against the same-length start of longer words, so a typo in a half-typed name still matches.
        const d = Math.min(editDistance(token, w, max), w.length > token.length ? editDistance(token, w.slice(0, token.length), max) + 1 : max + 1);
        if (d < best) best = d;
      }
      if (best > max) { ok = false; break; }
      total += best;
    }
    if (ok) hits.push({ article: entry.article, score: 100 - total * 20, excerpt: entry.article.summary, fuzzy: true });
  }
  return hits.sort((a, b) => b.score - a.score || a.article.title.localeCompare(b.article.title)).slice(0, limit);
}

/** Exact search first; only when it finds nothing, fall back to close matches. */
export function searchWithTypos(index: IndexedArticle[], query: string, limit = 20): SearchHit[] {
  const exact = search(index, query, limit);
  return exact.length > 0 ? exact : fuzzySearch(index, query, limit);
}

const cached: Partial<Record<TextAudience, IndexedArticle[]>> = {};
export function siteIndex(audience: TextAudience = 'classic'): IndexedArticle[] {
  cached[audience] ??= buildIndex(articles, (id) => categoryById.get(id)?.title ?? id, audience);
  return cached[audience]!;
}

/** Search the shipped articles (close matches when there is no exact one). The public (V2) view never matches or excerpts Classic-only text. */
export const searchSite = (query: string, limit = 20, audience: TextAudience = 'classic'): SearchHit[] =>
  searchWithTypos(siteIndex(audience), query, limit);
