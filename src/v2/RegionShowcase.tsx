import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { InlineText } from '../components/articles/InlineText';
import { RegionArt } from './RegionArt';
import { REGION_CARDS } from './config';
import { getArticle } from '../data/articleRepository';
import { plainText } from '../data/inline';
import { useUI } from '../data/audience';
import { presentationOf } from './model';
import type { Article } from '../types/article';

const row = (a: Article, label: string): string | undefined => {
  const found = a.infobox.find((r) => r.label === label);
  return found ? plainText(found.value) : undefined;
};

/** Landing-card picture: a dedicated card image if there is one, otherwise the header's phone crop (a tall 3:5 slice). */
const cardSrc = (a: Article): string | undefined => a.presentation?.card?.src ?? a.presentation?.hero?.mobileSrc;

/**
 * Tall region cards; one is open at a time. Hover/focus opens a card on desktop, tap/Enter on touch.
 * The toggle is a real button (aria-expanded) so the pattern is keyboard- and screen-reader friendly.
 */
export function RegionShowcase() {
  const { hrefFor } = useUI();
  const cards = REGION_CARDS.map((c) => ({ ...c, article: getArticle(c.id) })).filter((c): c is typeof c & { article: Article } => !!c.article);
  const [open, setOpen] = useState(cards[0]?.id ?? '');
  if (cards.length === 0) return null;

  return (
    <div className="v2-regions" role="list">
      {cards.map(({ id, article, ...def }) => {
        const { tone, art } = presentationOf(article, { id, ...def });
        const isOpen = open === id;
        const identity = row(article, 'Regional identity');
        const peoples = [row(article, 'Predominant people'), row(article, 'Notable minority')].filter(Boolean).join(' · ');
        return (
          <article
            key={id}
            role="listitem"
            className={`v2-region${isOpen ? ' open' : ''}${cardSrc(article) ? ' has-img' : ''}`}
            data-tone={tone}
            onMouseEnter={() => setOpen(id)}
          >
            {cardSrc(article) ? <img className="v2-region-img" src={cardSrc(article)} alt="" loading="lazy" decoding="async" /> : <RegionArt art={art} />}
            <div className="v2-region-body">
              <button
                type="button"
                className="v2-region-toggle"
                aria-expanded={isOpen}
                aria-controls={`v2-region-${id}`}
                onClick={() => setOpen(id)}
                onFocus={() => setOpen(id)}
              >
                <span className="v2-kicker">{article.type}{identity ? ` · ${identity}` : ''}</span>
                <h3>{article.title}</h3>
              </button>
              <div className="v2-region-more" id={`v2-region-${id}`} hidden={!isOpen}>
                <p><InlineText text={article.summary} /></p>
                {peoples && <div className="v2-peoples-line">{peoples}</div>}
                {hrefFor(article) && (
                  <Link className="v2-link" to={hrefFor(article)!}>
                    Explore {article.title.replace(/^The /, 'the ')} <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
