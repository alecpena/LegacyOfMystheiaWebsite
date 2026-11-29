import { Link } from 'react-router-dom';
import { V2Shell } from '../v2/V2Shell';
import { EntryCard } from '../v2/cards';
import { Reveal } from '../v2/Reveal';
import { InlineText } from '../components/articles/InlineText';
import { articleById, articles, categories } from '../data/archive';
import { plainText } from '../data/inline';
import { usePageTitle } from '../app/usePageTitle';
import { FORCE_CARDS, v2PathFor } from '../v2/config';
import { V2NotFoundPage } from './V2NotFoundPage';

/** Hub page for a subject (powers, cosmology, history): its description, then its entries grouped by sub-subject. */
export function V2CategoryPage({ category }: { category: string }) {
  const cat = categories.find((c) => c.id === category);
  usePageTitle(cat?.title);
  if (!cat) return <V2NotFoundPage what="subject" />;

  const inCat = articles.filter((a) => a.category === cat.id);
  const groups = cat.subcategories
    .map((s) => ({ ...s, entries: inCat.filter((a) => a.subcategory === s.id) }))
    .filter((g) => g.entries.length > 0);
  const known = new Set(cat.subcategories.map((s) => s.id));
  const loose = inCat.filter((a) => !a.subcategory || !known.has(a.subcategory));
  if (loose.length) groups.push({ id: '_other', title: 'Other entries', entries: loose });
  const forces = cat.id === 'arts' ? FORCE_CARDS.map((f) => ({ ...f, article: articleById.get(f.id) })).filter((f) => f.article) : [];

  return (
    <V2Shell overlay={false}>
      <div className="v2-wrap v2-top">
        <nav className="v2-crumb" aria-label="Breadcrumb"><ol><li>{cat.title}</li></ol></nav>
        <div className="v2-eyebrow">Subject</div>
        <h1 className="v2-h1">{cat.title}</h1>
        <p className="v2-lede">{cat.description}</p>
      </div>

      {inCat.length === 0 && <div className="v2-wrap"><div className="v2-empty"><h2>Nothing here yet</h2><p>No entries in this subject have been published.</p></div></div>}

      {forces.length > 0 && (
        <section className="v2-section v2-group" aria-labelledby="forces-h">
          <div className="v2-wrap">
            <Reveal>
              <div className="v2-eyebrow">The foundations</div>
              <h2 id="forces-h">Three fundamental forces</h2>
              <p className="v2-lede">Ambrosia, Nectar and Ichor always exist and are independent of one another.</p>
            </Reveal>
            <Reveal>
              <ul className="v2-forces">
                {forces.map(({ id, hue, article }) => {
                  const domain = article!.infobox.find((r) => r.label === 'Domain');
                  const kind = article!.infobox.find((r) => r.label === 'Classification');
                  return (
                    <li key={id} data-hue={hue}>
                      <Link className="v2-force" to={v2PathFor(article!)}>
                        {domain && <span className="v2-kicker">Domain · {plainText(domain.value, 'public')}</span>}
                        <strong>{article!.title}</strong>
                        {kind && <span className="v2-force-kind">{plainText(kind.value, 'public').replace(/^Fundamental force \((.*)\)$/i, '$1')}</span>}
                        <span className="v2-force-sum"><InlineText text={article!.summary} /></span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Reveal>
          </div>
        </section>
      )}

      {groups.map((g) => (
        <section key={g.id} className="v2-section v2-group" aria-labelledby={`g-${g.id}`}>
          <div className="v2-wrap">
            <Reveal><h2 id={`g-${g.id}`}>{g.title}</h2></Reveal>
            <Reveal><ul className="v2-egrid">{g.entries.map((a) => <li key={a.id}><EntryCard article={a} /></li>)}</ul></Reveal>
          </div>
        </section>
      ))}
    </V2Shell>
  );
}
