import { Link } from 'react-router-dom';

/** A link when the target exists in this build; otherwise the same box without being clickable. */
export function MaybeLink({ to, className, tone, children }: { to: string | null; className: string; tone?: string; children: React.ReactNode }) {
  return to ? <Link className={className} to={to} data-tone={tone}>{children}</Link> : <div className={`${className} unlinked`} data-tone={tone}>{children}</div>;
}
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
  const href = hrefFor(article);
  return (
    <MaybeLink className="v2-pcard" to={href} tone={tone}>
      <span className="v2-pcard-art" aria-hidden="true" style={article.presentation?.portrait ? { backgroundImage: `url(${article.presentation.portrait.src})`, backgroundSize: 'cover', backgroundPosition: 'center top' } : undefined} />
      <span className="v2-pcard-body">
        <span className="v2-kicker">{role ?? article.type}</span>
        <strong>{article.title}</strong>
        <span className="v2-pcard-sum"><InlineText text={article.summary} /></span>
        <span className="v2-pcard-foot"><CanonBadge status={article.canonStatus} />{href && <span className="v2-link">Read more <ArrowRight size={13} aria-hidden="true" /></span>}</span>
      </span>
    </MaybeLink>
  );
}

/** Compact card with a coloured top edge: used for factions, organizations and related entries. */
export function EntryCard({ article, kicker, blend }: { article: Article; kicker?: string; blend?: { label: string; hue: 'ambrosia' | 'nectar' }[] }) {
  const { hrefFor } = useUI();
  const { tone } = presentationOf(article);
  const href = hrefFor(article);
  return (
    <MaybeLink className="v2-ecard" to={href} tone={tone}>
      <span className="v2-kicker">{kicker ?? article.type}</span>
      <strong>{article.title}</strong>
      {blend && (
        <span className="v2-blend">
          {blend.map((p, i) => <span key={p.label} className="v2-blend-part">{i > 0 && <span className="v2-blend-plus" aria-hidden="true">+</span>}<span className="v2-chip" data-hue={p.hue}><i aria-hidden="true" />{p.label}</span></span>)}
        </span>
      )}
      <span className="v2-ecard-sum"><InlineText text={article.summary} /></span>
      <span className="v2-ecard-foot"><CanonBadge status={article.canonStatus} />{href && <span className="v2-link">Read more <ArrowRight size={13} aria-hidden="true" /></span>}</span>
    </MaybeLink>
  );
}
