import { Link, useSearchParams } from 'react-router-dom';
import { Breadcrumbs } from '../components/navigation/Breadcrumbs';
import { CanonBadge } from '../components/common/CanonBadge';
import { Highlight } from '../components/search/Highlight';
import { searchSite } from '../data/searchIndex';
import { featuredArticles, getCategory } from '../data/articleRepository';
import { articlePath } from '../app/paths';
import { usePageTitle } from '../app/usePageTitle';

export function SearchPage() {
  const [params] = useSearchParams();
  const q = (params.get('q') ?? '').trim();
  usePageTitle(q ? `Search: ${q}` : 'Search');
  const hits = q ? searchSite(q, 100) : [];

  return (
    <>
      <Breadcrumbs trail={[{ label: 'Search' }]} />
      <div className="content">
        <div className="eyebrow">Search</div>
        <h1 className="h1" style={{ fontSize: 38 }}>{q ? <>Results for “{q}”</> : 'Search the archive'}</h1>
        <p className="result-count" role="status" aria-live="polite">
          {q ? `${hits.length} ${hits.length === 1 ? 'entry' : 'entries'} found` : 'Use the search box above (press / to focus it).'}
        </p>
        {hits.map((hit) => (
          <article className="result" key={hit.article.id}>
            <div className="meta">
              <span>{getCategory(hit.article.category)?.title} · {hit.article.type}</span>
              <CanonBadge status={hit.article.canonStatus} />
              {hit.matchedAlias && <span>also “{hit.matchedAlias}”</span>}
            </div>
            <h2><Link to={articlePath(hit.article.slug)}><Highlight text={hit.article.title} query={q} /></Link></h2>
            <p><Highlight text={hit.excerpt} query={q} /></p>
          </article>
        ))}
        {q && hits.length === 0 && (
          <div className="empty-state">
            <h2>No entries match “{q}”</h2>
            <p>Check the spelling, try a broader term, or start from one of these:</p>
            <ul className="chips" style={{ justifyContent: 'center' }}>
              {featuredArticles(6).map((a) => <li key={a.id}><Link to={articlePath(a.slug)}>{a.title}</Link></li>)}
              <li><Link to="/archive">Browse everything</Link></li>
            </ul>
          </div>
        )}
      </div>
    </>
  );
}
