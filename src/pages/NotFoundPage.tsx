import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../components/navigation/Breadcrumbs';
import { featuredArticles } from '../data/articleRepository';
import { articlePath } from '../app/paths';
import { usePageTitle } from '../app/usePageTitle';

export function NotFoundPage() {
  usePageTitle('Entry not found');
  return (
    <>
      <Breadcrumbs trail={[{ label: 'Not found' }]} />
      <div className="content">
        <div className="empty-state">
          <h1 className="h1" style={{ fontSize: 34 }}>This entry isn’t in the archive</h1>
          <p>The page may have moved, or the entry may not be published yet.</p>
          <p>
            <Link to="/archive">Browse all entries</Link> or try:{' '}
            {featuredArticles(4).map((a, i) => (
              <span key={a.id}>{i > 0 && ', '}<Link to={articlePath(a.slug)}>{a.title}</Link></span>
            ))}
          </p>
        </div>
      </div>
    </>
  );
}
