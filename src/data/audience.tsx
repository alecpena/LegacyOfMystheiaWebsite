import { createContext, useContext } from 'react';
import { articlePath, searchPath } from '../app/paths';
import type { Article } from '../types/article';
import type { TextAudience } from './inline';

/**
 * Describes the interface rendering the current subtree. V1 (Classic) is the default and shows everything;
 * V2 provides audience "public", which hides {{classic|…}} spans and routes article links to V2 pages where they exist.
 */
export interface UIContextValue {
  audience: TextAudience;
  /** Where an article lives in this UI, or null when it has no page here (the link is then shown as plain text). */
  hrefFor: (article: Article) => string | null;
  /** Whether V1 (Classic) pages exist in this build, so V2 may link to them. */
  v1: boolean;
  /** Where a full search for `q` goes, and where "browse everything" goes, in this UI. */
  searchHref: (q: string) => string;
  browseHref: string;
}

export const classicUI: UIContextValue = { audience: 'classic', hrefFor: (a) => articlePath(a.slug), v1: true, searchHref: searchPath, browseHref: '/archive' };

export const UIContext = createContext<UIContextValue>(classicUI);
export const useUI = (): UIContextValue => useContext(UIContext);
