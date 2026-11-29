import { Link, useSearchParams } from 'react-router-dom';
import { V2Shell, v2UI } from '../v2/V2Shell';
import { CanonBadge } from '../components/common/CanonBadge';
import { Highlight } from '../components/search/Highlight';
import { searchSite } from '../data/searchIndex';
import { articles, categories } from '../data/archive';
import { usePageTitle } from '../app/usePageTitle';

export function V2Result({ title, to, meta, canon, excerpt, query }: { title: string; to: string; meta: string; canon: React.ReactNode; excerpt: string; query?: string }) {
  return (
    <article className="v2-result">
      <div className="v2-result-meta"><span>{meta}</span>{canon}</div>
      <h2><Link to={to}>{query ? <Highlight text={title} query={query} /> : title}</Link></h2>
      <p>{query ? <Highlight text={excerpt} query={query} /> : excerpt}</p>
    </article>
  );
}

/** Full search results in the V2 style. The public index never matches or excerpts Classic-only text. */
export function V2SearchPage() {
  const [params] = useSearchParams();
  const q = (params.get('q') ?? '').trim();
  usePageTitle(q ? `Search: ${q}` : 'Search');
  const hits = q ? searchSite(q, 100, 'public').filter((h) => v2UI.hrefFor(h.article)) : [];
  const catTitle = (id: string) => categories.find((c) => c.id === id)?.title ?? id;

  return (
    <V2Shell overlay={false}>
      <div className="v2-wrap v2-top">
        <nav className="v2-crumb" aria-label="Breadcrumb"><ol><li>Search</li></ol></nav>
        <div className="v2-eyebrow">Search the archive</div>
        <h1 className="v2-h1">{q ? <>Results for “{q}”</> : 'Search'}</h1>
        <p className="v2-lede" role="status" aria-live="polite">{q ? (hits[0]?.fuzzy ? `No exact match for “${q}”. ${hits.length} close ${hits.length === 1 ? 'match' : 'matches'} shown.` : `${hits.length} ${hits.length === 1 ? 'entry' : 'entries'} found`) : 'Use the search box above (press / to focus it).'}</p>
        <div className="v2-results">
          {hits.map((h) => (
            <V2Result key={h.article.id} title={h.article.title} to={v2UI.hrefFor(h.article)!} query={q}
              meta={`${catTitle(h.article.category)} · ${h.article.type}${h.matchedAlias ? ` · also “${h.matchedAlias}”` : ''}`}
              canon={<CanonBadge status={h.article.canonStatus} />} excerpt={h.excerpt} />
          ))}
        </div>
        {q && hits.length === 0 && (
          <div className="v2-empty"><h2>No entries match “{q}”</h2><p>Check the spelling, try a broader term, or <Link className="v2-link" to="/v2/browse">browse everything</Link>.</p></div>
        )}
        {!q && <p className="v2-lede"><Link className="v2-link" to="/v2/browse">Browse all {articles.length} entries</Link></p>}
      </div>
    </V2Shell>
  );
}
