import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CornerDownLeft, Search as SearchIcon, X } from 'lucide-react';
import { archive, articleById, articles, categoryById } from '../data/archive';
import { featuredArticles } from '../data/articleRepository';
import { searchSite } from '../data/searchIndex';
import { surpriseId } from '../data/readerState';
import { v2PathFor } from './config';
import { entryItems, groupItems, matchPages, PAGE_ITEMS, type PaletteItem } from './palette';
import { reader, useReader } from './reader';

const asItem = (id: string, group: string, meta?: string): PaletteItem | null => {
  const a = articleById.get(id);
  return a ? { key: `${group}:${id}`, group, label: a.title, meta: meta ?? a.type, to: v2PathFor(a) } : null;
};
const compact = (xs: (PaletteItem | null)[]): PaletteItem[] => xs.filter((x): x is PaletteItem => !!x);
const hrefForId = (id: string): string | null => { const a = articleById.get(id); return a ? v2PathFor(a) : null; };
const pages = PAGE_ITEMS.filter((p) => p.key !== 'page:map' || !!archive.map);

/** Jump anywhere: Ctrl/Cmd+K. Search entries, jump to a hub, pick up where you left off, or be surprised. */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const reading = useReader();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const listId = useId();

  const { items, fuzzy } = useMemo<{ items: PaletteItem[]; fuzzy: boolean }>(() => {
    const q = query.trim();
    if (!q) {
      return { fuzzy: false, items: [
        ...pages,
        ...compact(reading.recent.slice(0, 4).map((id) => asItem(id, 'Continue reading'))),
        ...compact(reading.bookmarks.slice(0, 5).map((id) => asItem(id, 'Saved'))),
        ...compact(featuredArticles(5).map((a) => asItem(a.id, 'Featured'))),
      ] };
    }
    const hits = searchSite(q, 60, 'public');
    return {
      fuzzy: hits[0]?.fuzzy === true,
      items: [...matchPages(q, pages), ...entryItems(hits, (id) => categoryById.get(id)?.title ?? id, hrefForId, 5)],
    };
  }, [query, reading.recent, reading.bookmarks]);

  // Reset on open; return focus to where it was on close. A layout effect focuses the input in the same task as the
  // keypress that opened the palette, so keys typed straight after Ctrl+K are not lost (a timer would let them past).
  useLayoutEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    setQuery(''); setActive(0);
    document.body.classList.add('v2-palette-open');
    inputRef.current?.focus();
    // Esc closes from anywhere, even before focus has reached the input.
    const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); onClose(); } };
    document.addEventListener('keydown', onEsc);
    return () => { document.removeEventListener('keydown', onEsc); document.body.classList.remove('v2-palette-open'); previous?.focus?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => { setActive(0); }, [query]);
  useEffect(() => { listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }, [active, items]);

  if (!open) return null;

  const run = (item: PaletteItem | undefined) => {
    if (!item) return;
    onClose();
    if (item.action === 'surprise') {
      const id = surpriseId(reader.get(), articles.map((a) => a.id));
      const to = id ? hrefForId(id) : null;
      if (to) navigate(to);
    } else if (item.to) navigate(item.to);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => (items.length ? (i + 1) % items.length : 0)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (items.length ? (i - 1 + items.length) % items.length : 0)); }
    else if (e.key === 'Home' && e.target === inputRef.current && e.ctrlKey) { e.preventDefault(); setActive(0); }
    else if (e.key === 'Enter') { e.preventDefault(); if (query.trim() && e.shiftKey) { onClose(); navigate(`/v2/search?q=${encodeURIComponent(query.trim())}`); } else run(items[active]); }
    else if (e.key === 'Tab') {
      // Keep focus inside the dialog: the input and the close button are its only tab stops.
      const stops = dialogRef.current?.querySelectorAll<HTMLElement>('input, button');
      if (!stops?.length) return;
      const first = stops[0]; const last = stops[stops.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };

  let flat = -1;
  return (
    <div className="v2-palette-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={dialogRef} className="v2-palette" role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={onKeyDown}>
        <h2 id={titleId} className="sr-only">Search and jump</h2>
        <div className="v2-palette-input">
          <SearchIcon size={17} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={items.length > 0}
            aria-controls={items.length > 0 ? listId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={items[active] ? `${listId}-${active}` : undefined}
            aria-label="Search entries or jump to a page"
            placeholder="Search or jump to…"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="v2-palette-x" aria-label="Close" onClick={onClose}><X size={16} aria-hidden="true" /></button>
        </div>
        {fuzzy && <p className="v2-palette-note" role="status">No exact match. Showing close matches.</p>}
        {items.length === 0 && <p className="v2-palette-empty" role="status">No entries match “{query.trim()}”. Press Shift+Enter to search the full text.</p>}
        {items.length > 0 && (
          <div className="v2-palette-list" id={listId} role="listbox" aria-label="Results" ref={listRef}>
            {groupItems(items).map((g) => (
              <div key={g.group} role="group" aria-label={g.group}>
                <div className="v2-palette-group" aria-hidden="true">{g.group}</div>
                {g.items.map((item) => {
                  const i = ++flat;
                  return (
                    <div
                      key={item.key}
                      id={`${listId}-${i}`}
                      role="option"
                      aria-selected={i === active}
                      className="v2-palette-opt"
                      onMouseMove={() => { if (i !== active) setActive(i); }}
                      onClick={() => run(item)}
                    >
                      <span className="t">{item.label}</span>
                      {item.meta && <span className="m">{item.meta}</span>}
                      {i === active && <CornerDownLeft size={13} className="go" aria-hidden="true" />}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
        <div className="v2-palette-foot" aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Shift</kbd>+<kbd>Enter</kbd> full search</span><span><kbd>Esc</kbd> close</span>
        </div>
      </div>
    </div>
  );
}
