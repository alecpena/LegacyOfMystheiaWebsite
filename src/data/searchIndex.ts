// Client-side search over the shipped (published) articles: title, aliases, summary, category, tags and body.
import { articles, categoryById } from './archive';
import { plainText } from './inline';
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

export function indexArticle(article: Article, categoryTitle: string): IndexedArticle {
  const bodyParts: string[] = [];
  for (const row of article.infobox) bodyParts.push(`${row.label}: ${plainText(row.value)}`);
  for (const section of article.sections) {
    bodyParts.push(section.heading);
    for (const block of section.blocks) for (const t of blockText(block)) bodyParts.push(plainText(t));
  }
  const bodyOriginal = bodyParts.join('. ');
  return {
    article,
    title: fold(article.title),
    aliases: article.aliases.map(fold),
    tags: fold(article.tags.join(' ')),
    category: fold(`${categoryTitle} ${article.type}`),
    summary: fold(plainText(article.summary)),
    body: fold(bodyOriginal),
    bodyOriginal,
  };
}

export function buildIndex(list: Article[], categoryTitleOf: (id: string) => string): IndexedArticle[] {
  return list.map((a) => indexArticle(a, categoryTitleOf(a.category)));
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

let cached: IndexedArticle[] | null = null;
export function siteIndex(): IndexedArticle[] {
  cached ??= buildIndex(articles, (id) => categoryById.get(id)?.title ?? id);
  return cached;
}

export const searchSite = (query: string, limit = 20): SearchHit[] => search(siteIndex(), query, limit);
