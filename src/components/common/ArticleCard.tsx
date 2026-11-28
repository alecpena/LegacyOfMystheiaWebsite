import { Link } from 'react-router-dom';
import { articlePath } from '../../app/paths';
import { CanonBadge } from './CanonBadge';
import { InlineText } from '../articles/InlineText';
import type { Article } from '../../types/article';

export function ArticleCard({ article, showCanon = true }: { article: Article; showCanon?: boolean }) {
  return (
    <Link className="card" to={articlePath(article.slug)}>
      <span className="kind">{article.type}</span>
      <strong>{article.title}</strong>
      <p><InlineText text={article.summary} /></p>
      {showCanon && <CanonBadge status={article.canonStatus} />}
    </Link>
  );
}

export function ArticleCardGrid({ items, showCanon }: { items: Article[]; showCanon?: boolean }) {
  return (
    <ul className="card-grid">
      {items.map((a) => <li key={a.id}><ArticleCard article={a} showCanon={showCanon} /></li>)}
    </ul>
  );
}
