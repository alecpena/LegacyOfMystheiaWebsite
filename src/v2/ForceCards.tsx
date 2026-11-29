import { Link } from 'react-router-dom';
import { InlineText } from '../components/articles/InlineText';
import { plainText } from '../data/inline';
import type { Article } from '../types/article';
import { FORCE_CARDS, NETHER_ENERGY_CARD, v2PathFor, type ForceHue } from './config';

type Card = { id: string; hue: ForceHue; article: Article };

/** Resolve the force cards that exist in the current build. */
export function resolveForceCards(lookup: (id: string) => Article | undefined): { forces: Card[]; nether: Card | null } {
  const pick = (c: { id: string; hue: ForceHue }): Card | null => {
    const article = lookup(c.id);
    return article ? { ...c, article } : null;
  };
  return {
    forces: FORCE_CARDS.map(pick).filter((c): c is Card => c !== null),
    nether: pick(NETHER_ENERGY_CARD),
  };
}

function ForceCard({ card }: { card: Card }) {
  const { article } = card;
  const domain = article.infobox.find((r) => r.label === 'Domain');
  const kind = article.infobox.find((r) => r.label === 'Classification');
  return (
    <li data-hue={card.hue}>
      <Link className="v2-force" to={v2PathFor(article)}>
        {domain && <span className="v2-kicker">Domain · {plainText(domain.value, 'public')}</span>}
        <strong>{article.title}</strong>
        {kind && <span className="v2-force-kind">{plainText(kind.value, 'public')}</span>}
        <span className="v2-force-sum"><InlineText text={article.summary} /></span>
      </Link>
    </li>
  );
}

/**
 * Ambrosia, Nectar and Ichor as the three fundamental forces, with Miasma set apart as the energy that originates
 * from the Nether Realm. One list so the layout can reflow: three across with Miasma centred below on wide screens,
 * two by two (Ichor beside Miasma) on medium screens, and a single column on phones. Used by the landing page and
 * the Powers hub.
 */
export function ForceCards({ forces, nether }: { forces: Card[]; nether: Card | null }) {
  const cards = nether ? [...forces, nether] : forces;
  return <ul className="v2-forces">{cards.map((c) => <ForceCard key={c.id} card={c} />)}</ul>;
}
