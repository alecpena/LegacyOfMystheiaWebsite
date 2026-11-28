import { articles, articleById, articleBySlug, categories, categoryById } from './archive';
import { linkIds } from './inline';
import type { Article, ArticleSection, Block, Category, Relationship } from '../types/article';

export const getArticle = (id: string): Article | undefined => articleById.get(id);
export const getArticleBySlug = (slug: string): Article | undefined => articleBySlug.get(slug);
export const getCategory = (id: string): Category | undefined => categoryById.get(id);

export function articlesInCategory(categoryId: string): Article[] {
  return articles.filter((a) => a.category === categoryId);
}

export function groupBySubcategory(category: Category): { id: string; title: string; articles: Article[] }[] {
  const inCat = articlesInCategory(category.id);
  const groups = category.subcategories
    .map((s) => ({ id: s.id, title: s.title, articles: inCat.filter((a) => a.subcategory === s.id) }))
    .filter((g) => g.articles.length > 0);
  const known = new Set(category.subcategories.map((s) => s.id));
  const loose = inCat.filter((a) => !a.subcategory || !known.has(a.subcategory));
  if (loose.length) groups.push({ id: '_other', title: 'Other entries', articles: loose });
  return groups;
}

export function featuredArticles(limit = 6): Article[] {
  return articles.filter((a) => a.featured).slice(0, limit);
}

export function recentArticles(limit = 6): Article[] {
  return [...articles]
    .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '') || a.title.localeCompare(b.title))
    .slice(0, limit);
}

function blockTexts(block: Block): string[] {
  switch (block.type) {
    case 'paragraph': case 'quote': case 'callout': return [block.text];
    case 'list': return block.items;
    case 'table': return block.rows.flat();
    case 'timeline': return block.items.map((i) => i.text);
    case 'steps': return [...block.items.map((i) => i.text), ...(block.note ? [block.note] : [])];
    default: return [];
  }
}

/** Ids this article points at: inline links, related entries, relationship targets and relatedEntries blocks. */
export function outgoingIds(article: Article): Set<string> {
  const ids = new Set<string>();
  for (const row of article.infobox) linkIds(row.value).forEach((i) => ids.add(i));
  for (const section of article.sections) {
    for (const block of section.blocks) {
      blockTexts(block).forEach((t) => linkIds(t).forEach((i) => ids.add(i)));
      if (block.type === 'relatedEntries') block.ids.forEach((i) => ids.add(i));
    }
  }
  article.relatedEntryIds.forEach((i) => ids.add(i));
  article.relationships.forEach((r) => ids.add(r.target));
  ids.delete(article.id);
  return ids;
}

const backlinkMap: Map<string, Set<string>> = (() => {
  const map = new Map<string, Set<string>>();
  for (const a of articles) {
    for (const target of outgoingIds(a)) {
      if (!map.has(target)) map.set(target, new Set());
      map.get(target)!.add(a.id);
    }
  }
  return map;
})();

/** Articles that reference the given article ("What links here"), alphabetical. */
export function backlinksFor(id: string): Article[] {
  return [...(backlinkMap.get(id) ?? [])]
    .map((i) => articleById.get(i))
    .filter((a): a is Article => !!a)
    .sort((a, b) => a.title.localeCompare(b.title));
}

export function groupedRelationships(article: Article): Map<Relationship['type'], Article[]> {
  const groups = new Map<Relationship['type'], Article[]>();
  for (const rel of article.relationships) {
    const target = articleById.get(rel.target);
    if (!target) continue;
    const list = groups.get(rel.type) ?? [];
    if (!list.includes(target)) list.push(target);
    groups.set(rel.type, list);
  }
  return groups;
}

export function relatedArticles(article: Article): Article[] {
  return article.relatedEntryIds.map((id) => articleById.get(id)).filter((a): a is Article => !!a);
}

export function tableOfContents(article: Article): { id: string; heading: string }[] {
  return article.sections.map((s: ArticleSection) => ({ id: s.id, heading: s.heading }));
}

export { categories };
