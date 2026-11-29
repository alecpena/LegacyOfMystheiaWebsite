import { createContext, useContext } from 'react';
import { articlePath } from '../app/paths';
import type { Article } from '../types/article';
import type { TextAudience } from './inline';

/**
 * Describes the interface rendering the current subtree. V1 (Classic) is the default and shows everything;
 * V2 provides audience "public", which hides {{classic|…}} spans and routes article links to V2 pages where they exist.
 */
export interface UIContextValue {
  audience: TextAudience;
  hrefFor: (article: Article) => string;
}

export const classicUI: UIContextValue = { audience: 'classic', hrefFor: (a) => articlePath(a.slug) };

export const UIContext = createContext<UIContextValue>(classicUI);
export const useUI = (): UIContextValue => useContext(UIContext);
