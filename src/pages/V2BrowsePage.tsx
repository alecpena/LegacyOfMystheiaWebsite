import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { V2Shell, v2UI } from '../v2/V2Shell';
import { V2Result } from './V2SearchPage';
import { CanonBadge, CANON_ORDER, canonLabel } from '../components/common/CanonBadge';
import { articles, categories } from '../data/archive';
import { searchSite } from '../data/searchIndex';
import { plainText } from '../data/inline';
import { usePageTitle } from '../app/usePageTitle';
import type { CanonStatus } from '../types/article';

/** Every entry, filterable by keyword, subject, type and canon status. Filters live in the URL so a view can be shared. */
export function V2BrowsePage() {
  usePageTitle('Browse all entries');
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const subject = params.get('subject') ?? '';
  const type = params.get('type') ?? '';
  const canon = params.get('canon') ?? '';
  const types = useMemo(() => [...new Set(articles.map((a) => a.type))].sort(), []);
  const subjects = categories; // already limited to subjects that have entries
  const canonPresent = useMemo(() => CANON_ORDER.filter((c) => articles.some((a) => a.canonStatus === c)), []);

  const results = useMemo(() => {
    const base = q.trim() ? searchSite(q, 500, 'public').map((h) => h.article) : [...articles].sort((a, b) => a.title.localeCompare(b.title));
    return base.filter((a) => (!subject || a.category === subject) && (!type || a.type === type) && (!canon || a.canonStatus === (canon as CanonStatus)));
  }, [q, subject, type, canon]);

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };
  const catTitle = (id: string) => categories.find((c) => c.id === id)?.title ?? id;

  return (
    <V2Shell overlay={false}>
      <div className="v2-wrap v2-top">
        <nav className="v2-crumb" aria-label="Breadcrumb"><ol><li>Browse</li></ol></nav>
        <div className="v2-eyebrow">The archive</div>
        <h1 className="v2-h1">Browse all entries</h1>
        <form className="v2-filters" role="search" aria-label="Filter entries" onSubmit={(e) => e.preventDefault()}>
          <label>Contains<input type="search" value={q} onChange={(e) => set('q', e.target.value)} placeholder="Filter by keyword" /></label>
          <label>Subject<select value={subject} onChange={(e) => set('subject', e.target.value)}><option value="">All subjects</option>{subjects.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
          <label>Type<select value={type} onChange={(e) => set('type', e.target.value)}><option value="">All types</option>{types.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
          <label>Canon status<select value={canon} onChange={(e) => set('canon', e.target.value)}><option value="">Any</option>{canonPresent.map((c) => <option key={c} value={c}>{canonLabel(c)}</option>)}</select></label>
          {(q || subject || type || canon) && <button type="button" className="v2-btn ghost v2-clear" onClick={() => setParams({}, { replace: true })}>Clear filters</button>}
        </form>
        <p className="v2-lede v2-count" role="status" aria-live="polite">Showing {results.length} of {articles.length} entries</p>
        <div className="v2-results">
          {results.map((a) => (
            <V2Result key={a.id} title={a.title} to={v2UI.hrefFor(a)!} meta={`${catTitle(a.category)} · ${a.type}`} canon={<CanonBadge status={a.canonStatus} />} excerpt={plainText(a.summary, 'public')} />
          ))}
        </div>
        {results.length === 0 && <div className="v2-empty"><h2>No entries match these filters</h2><p>Try removing a filter.</p></div>}
      </div>
    </V2Shell>
  );
}
