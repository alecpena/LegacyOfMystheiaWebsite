import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { InlineText } from '../components/articles/InlineText';
import { CanonBadge } from '../components/common/CanonBadge';
import { useUI } from '../data/audience';
import { presentationOf } from './model';
import type { Article } from '../types/article';

/** Wide card with a tone-coloured art strip: used for peoples on region pages and the peoples index. */
export function PeopleCard({ article, role }: { article: Article; role?: string }) {
  const { hrefFor } = useUI();
  const { tone } = presentationOf(article);
  return (
    <Link className="v2-pcard" to={hrefFor(article)} data-tone={tone}>
      <span className="v2-pcard-art" aria-hidden="true" style={article.presentation?.portrait ? { backgroundImage: `url(${article.presentation.portrait.src})`, backgroundSize: 'cover', backgroundPosition: 'center top' } : undefined} />
      <span className="v2-pcard-body">
        <span className="v2-kicker">{role ?? article.type}</span>
        <strong>{article.title}</strong>
        <span className="v2-pcard-sum"><InlineText text={article.summary} /></span>
        <span className="v2-pcard-foot"><CanonBadge status={article.canonStatus} /><span className="v2-link">Read more <ArrowRight size={13} aria-hidden="true" /></span></span>
      </span>
    </Link>
  );
}

/** Compact card with a coloured top edge: used for factions, organizations and related entries. */
export function EntryCard({ article, kicker }: { article: Article; kicker?: string }) {
  const { hrefFor } = useUI();
  const { tone } = presentationOf(article);
  return (
    <Link className="v2-ecard" to={hrefFor(article)} data-tone={tone}>
      <span className="v2-kicker">{kicker ?? article.type}</span>
      <strong>{article.title}</strong>
      <span className="v2-ecard-sum"><InlineText text={article.summary} /></span>
      <span className="v2-ecard-foot"><CanonBadge status={article.canonStatus} /><span className="v2-link">Read more <ArrowRight size={13} aria-hidden="true" /></span></span>
    </Link>
  );
}
