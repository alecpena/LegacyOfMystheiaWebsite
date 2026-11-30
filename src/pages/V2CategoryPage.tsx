import { V2Shell } from '../v2/V2Shell';
import { EntryCard } from '../v2/cards';
import { Reveal } from '../v2/Reveal';
import { articleById, articles, categories } from '../data/archive';
import { usePageTitle } from '../app/usePageTitle';
import { ForceCards, resolveForceCards } from '../v2/ForceCards';
import { BLEND_GROUPS, GROUP_ORDER } from '../v2/config';
import { HistoryOverview } from '../v2/HistoryOverview';
import { V2NotFoundPage } from './V2NotFoundPage';

function orderEntries<T extends { id: string }>(group: string, entries: T[]): T[] {
  const order = GROUP_ORDER[group];
  if (!order) return entries;
  const rank = (id: string) => { const i = order.indexOf(id); return i < 0 ? order.length : i; };
  return [...entries].sort((a, b) => rank(a.id) - rank(b.id));
}

/** Hub page for a subject (powers, cosmology, history): its description, then its entries grouped by sub-subject. */
export function V2CategoryPage({ category }: { category: string }) {
  const cat = categories.find((c) => c.id === category);
  usePageTitle(cat?.title);
  if (!cat) return <V2NotFoundPage what="subject" />;

  const inCat = articles.filter((a) => a.category === cat.id);
  const groups = cat.subcategories
    .map((s) => ({ ...s, entries: orderEntries(s.id, inCat.filter((a) => a.subcategory === s.id)) }))
    .filter((g) => g.entries.length > 0);
  const known = new Set(cat.subcategories.map((s) => s.id));
  const loose = inCat.filter((a) => !a.subcategory || !known.has(a.subcategory));
  if (loose.length) groups.push({ id: '_other', title: 'Other entries', entries: loose });
  const { forces, nether } = cat.id === 'arts' ? resolveForceCards((id) => articleById.get(id)) : { forces: [], nether: null };

  return (
    <V2Shell overlay={false}>
      <div className="v2-wrap v2-top">
        <nav className="v2-crumb" aria-label="Breadcrumb"><ol><li>{cat.title}</li></ol></nav>
        <div className="v2-eyebrow">Subject</div>
        <h1 className="v2-h1">{cat.title}</h1>
        <p className="v2-lede">{cat.description}</p>
      </div>

      {inCat.length === 0 && <div className="v2-wrap"><div className="v2-empty"><h2>Nothing here yet</h2><p>No entries in this subject have been published.</p></div></div>}

      {cat.id === 'history' && <HistoryOverview />}

      {(forces.length > 0 || nether) && (
        <section className="v2-section v2-group" aria-labelledby="forces-h">
          <div className="v2-wrap">
            <Reveal>
              <div className="v2-eyebrow">The foundations</div>
              <h2 id="forces-h">The forces of Mystheia</h2>
              <p className="v2-lede">Ambrosia, Nectar and Ichor are the three fundamental forces: they always exist and are independent of one another. Miasma is the energy that originates from the Nether Realm.</p>
            </Reveal>
            <Reveal>
              <ForceCards forces={forces} nether={nether} />
            </Reveal>
          </div>
        </section>
      )}

      {groups.map((g) => {
        const blend = BLEND_GROUPS[g.id];
        return (
          <section key={g.id} className="v2-section v2-group" aria-labelledby={`g-${g.id}`}>
            <div className="v2-wrap">
              <Reveal>
                <h2 id={`g-${g.id}`} aria-label={g.title}>
                  {blend ? (
                    <>
                      {blend.lead}:{' '}
                      {blend.parts.map((p, i) => <span key={p.label}>{i > 0 && ' + '}<span className="v2-hue" data-hue={p.hue}>{p.label}</span></span>)}
                    </>
                  ) : g.title}
                </h2>
              </Reveal>
              <Reveal><ul className="v2-egrid">{g.entries.map((a) => <li key={a.id}><EntryCard article={a} blend={blend?.parts} /></li>)}</ul></Reveal>
            </div>
          </section>
        );
      })}
    </V2Shell>
  );
}
