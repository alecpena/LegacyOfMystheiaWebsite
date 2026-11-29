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
        {kind && <span className="v2-force-kind">{plainText(kind.value, 'public').replace(/^Fundamental force \((.*)\)$/i, '$1')}</span>}
        <span className="v2-force-sum"><InlineText text={article.summary} /></span>
      </Link>
    </li>
  );
}

/**
 * Ambrosia, Nectar and Ichor as the three fundamental forces, with Miasma set apart beneath them as the energy
 * that originates from the Nether Realm. Used by the landing page and the Powers hub.
 */
export function ForceCards({ forces, nether }: { forces: Card[]; nether: Card | null }) {
  return (
    <>
      {forces.length > 0 && <ul className="v2-forces" aria-label="The three fundamental forces">{forces.map((c) => <ForceCard key={c.id} card={c} />)}</ul>}
      {nether && <ul className="v2-forces v2-forces-nether" aria-label="Energy of the Nether Realm"><ForceCard card={nether} /></ul>}
    </>
  );
}
