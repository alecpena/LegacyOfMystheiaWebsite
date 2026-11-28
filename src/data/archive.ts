import payload from 'virtual:archive';
import type { Article, ArchivePayload, Category } from '../types/article';

export const archive: ArchivePayload = payload;
export const articles: Article[] = payload.articles;
export const buildInfo = payload.build;

export const articleById = new Map<string, Article>(articles.map((a) => [a.id, a]));
export const articleBySlug = new Map<string, Article>(articles.map((a) => [a.slug, a]));

/** All categories defined by the content, including ones with no published articles yet. */
export const allCategories: Category[] = payload.categories;

/** Categories shown in navigation: empty categories stay hidden so no control leads nowhere. */
export const categories: Category[] = payload.categories.filter((c) => articles.some((a) => a.category === c.id));
export const categoryById = new Map<string, Category>(allCategories.map((c) => [c.id, c]));
