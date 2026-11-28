import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Breadcrumbs } from '../components/navigation/Breadcrumbs';
import { CanonBadge, CANON_ORDER, canonLabel } from '../components/common/CanonBadge';
import { InlineText } from '../components/articles/InlineText';
import { articles, categories } from '../data/archive';
import { getCategory } from '../data/articleRepository';
import { searchSite } from '../data/searchIndex';
import { articlePath } from '../app/paths';
import { usePageTitle } from '../app/usePageTitle';
import type { CanonStatus } from '../types/article';

/** Browse every entry, with filters held in the URL so a filtered view is shareable. */
export function ArchivePage() {
  usePageTitle('Browse all entries');
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const type = params.get('type') ?? '';
  const canon = params.get('canon') ?? '';

  const types = useMemo(() => [...new Set(articles.map((a) => a.type))].sort(), []);
  const canonPresent = useMemo(() => CANON_ORDER.filter((c) => articles.some((a) => a.canonStatus === c)), []);

  const results = useMemo(() => {
    const base = q.trim() ? searchSite(q, 500).map((h) => h.article) : [...articles].sort((a, b) => a.title.localeCompare(b.title));
    return base.filter((a) =>
      (!category || a.category === category) && (!type || a.type === type) && (!canon || a.canonStatus === (canon as CanonStatus)));
  }, [q, category, type, canon]);

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <>
      <Breadcrumbs trail={[{ label: 'Browse all entries' }]} />
      <div className="content">
        <div className="eyebrow">The archive</div>
        <h1 className="h1" style={{ fontSize: 42 }}>Browse all entries</h1>
        <form className="filters" role="search" aria-label="Filter entries" onSubmit={(e) => e.preventDefault()}>
          <label>Contains<input type="search" value={q} onChange={(e) => set('q', e.target.value)} placeholder="Filter by keyword" /></label>
          <label>Subject
            <select value={category} onChange={(e) => set('category', e.target.value)}>
              <option value="">All subjects</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </label>
          <label>Type
            <select value={type} onChange={(e) => set('type', e.target.value)}>
              <option value="">All types</option>
              {types.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label>Canon status
            <select value={canon} onChange={(e) => set('canon', e.target.value)}>
              <option value="">Any</option>
              {canonPresent.map((c) => <option key={c} value={c}>{canonLabel(c)}</option>)}
            </select>
          </label>
          {(q || category || type || canon) && <button type="button" className="btn-plain" onClick={() => setParams({}, { replace: true })}>Clear filters</button>}
        </form>
        <p className="result-count" role="status" aria-live="polite">Showing {results.length} of {articles.length} entries</p>
        {results.map((a) => (
          <article className="result" key={a.id}>
            <div className="meta">
              <span>{getCategory(a.category)?.title} · {a.type}</span>
              <CanonBadge status={a.canonStatus} />
            </div>
            <h2><Link to={articlePath(a.slug)}>{a.title}</Link></h2>
            <p><InlineText text={a.summary} /></p>
          </article>
        ))}
        {results.length === 0 && (
          <div className="empty-state"><h2>No entries match these filters</h2><p>Try removing a filter.</p></div>
        )}
      </div>
    </>
  );
}
