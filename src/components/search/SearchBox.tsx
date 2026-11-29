import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search as SearchIcon } from 'lucide-react';
import { searchSite } from '../../data/searchIndex';
import { featuredArticles, getCategory } from '../../data/articleRepository';
import { searchPath } from '../../app/paths';
import type { Article } from '../../types/article';
import { Highlight } from './Highlight';
import { useUI } from '../../data/audience';

/** Global search with combobox semantics: ↑/↓ to move, Enter to open, Esc to close, "/" to focus. */
export function SearchBox() {
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const { audience, hrefFor, v1 } = useUI();

  // Only entries that have a page in this UI can be opened from it.
  const allHits = useMemo(() => (query.trim() ? searchSite(query, 200, audience).filter((h) => hrefFor(h.article) !== null) : []), [query, audience, hrefFor]);
  const hits = allHits.slice(0, 6);
  const totalHits = allHits.length;
  const showPanel = open && query.trim().length > 0;

  useEffect(() => { setOpen(false); setQuery(''); setActive(-1); }, [location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) { e.preventDefault(); inputRef.current?.focus(); }
    };
    const onPointer = (e: PointerEvent) => { if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onPointer); };
  }, []);

  const go = (article: Article) => { const to = hrefFor(article); if (to) navigate(to); inputRef.current?.blur(); };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, hits.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, -1)); }
    else if (e.key === 'Escape') { setOpen(false); setActive(-1); }
    else if (e.key === 'Enter' && query.trim()) {
      e.preventDefault();
      if (active >= 0 && hits[active]) go(hits[active].article);
      else if (v1) navigate(searchPath(query.trim()));
    }
  };

  return (
    <div className="search" ref={rootRef} role="search">
      <div className="search-input-wrap">
        <SearchIcon size={16} aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label="Search the encyclopedia"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          placeholder="Search the encyclopedia…"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
        <span className="search-kbd" aria-hidden="true">/</span>
      </div>
      {showPanel && (
        <div className="search-panel" id={listId} role="listbox" aria-label="Search results">
          {hits.length > 0 ? (
            <>
              {hits.map((hit, i) => (
                <div
                  key={hit.article.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  className="search-option"
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(hit.article)}
                >
                  <span className="t"><Highlight text={hit.article.title} query={query} /></span>
                  <span className="m">
                    {getCategory(hit.article.category)?.title} · {hit.article.type}
                    {hit.matchedAlias ? ` · also “${hit.matchedAlias}”` : ''}
                  </span>
                  <span className="x"><Highlight text={hit.excerpt.length > 150 ? `${hit.excerpt.slice(0, 150)}…` : hit.excerpt} query={query} /></span>
                </div>
              ))}
              {v1 && (
                <div className="search-footer">
                  <Link to={searchPath(query.trim())}>See all {totalHits} result{totalHits === 1 ? '' : 's'} →</Link>
                </div>
              )}
            </>
          ) : (
            <div className="search-empty" role="status">
              No entries match “{query.trim()}”. Try a shorter or alternate spelling, or explore:
              <ul>
                {featuredArticles(8).filter((a) => hrefFor(a)).slice(0, 5).map((a) => <li key={a.id}><Link to={hrefFor(a)!}>{a.title}</Link></li>)}
                {v1 && <li><Link to="/archive">Browse everything</Link></li>}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
