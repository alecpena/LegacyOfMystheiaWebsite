import { Link } from 'react-router-dom';
import { V2Shell } from '../v2/V2Shell';
import { EntryCard } from '../v2/cards';
import { Reveal } from '../v2/Reveal';
import { InlineText } from '../components/articles/InlineText';
import { articleById } from '../data/archive';
import { usePageTitle } from '../app/usePageTitle';
import { factionGroups, homeRegionsOf } from '../v2/model';
import { v2PathFor } from '../v2/config';

const get = (id: string) => articleById.get(id);

/** Regional identities, groups and orders, and the independent organizations. */
export function V2FactionsPage() {
  usePageTitle('Factions and Organizations');
  const groups = factionGroups(get);
  const identities = get('identities');
  const overviews = [get('identities'), get('organizations')].filter((a): a is NonNullable<typeof a> => !!a);

  return (
    <V2Shell overlay={false}>
      <div className="v2-wrap v2-top">
        <nav className="v2-crumb" aria-label="Breadcrumb"><ol><li>Factions</li></ol></nav>
        <div className="v2-eyebrow">Powers and institutions</div>
        <h1 className="v2-h1">Factions and Organizations</h1>
        <p className="v2-lede">{identities ? <InlineText text={identities.summary} /> : 'The identities, orders and organizations of Mystheia.'}</p>
      </div>

      {groups.length === 0 && <div className="v2-wrap"><div className="v2-empty"><h2>The factions are being prepared</h2><p>No entries have been published yet.</p></div></div>}

      {groups.map((g) => (
        <section key={g.id} className="v2-section v2-group" aria-labelledby={`g-${g.id}`}>
          <div className="v2-wrap">
            <Reveal>
              <h2 id={`g-${g.id}`}>{g.title}</h2>
              {g.lede && g.id !== 'identities' && <p className="v2-lede"><InlineText text={g.lede} /></p>}
            </Reveal>
            <Reveal>
              <ul className="v2-egrid">
                {g.entries.map((a) => {
                  const home = homeRegionsOf(a, get)[0];
                  return <li key={a.id}><EntryCard article={a} kicker={home ? `${a.type} · ${home.title}` : a.type} /></li>;
                })}
              </ul>
            </Reveal>
          </div>
        </section>
      ))}

      {overviews.length > 0 && (
        <section className="v2-section"><div className="v2-wrap"><Reveal>
          <div className="v2-eyebrow">Go deeper</div>
          <h2>Identity is not affiliation</h2>
          <p className="v2-lede">Regional identity says where someone belongs culturally; affiliation says whom they serve. The full discussion is in the overview entries.</p>
          <div className="v2-cta-row v2-left">{overviews.map((a) => <Link key={a.id} className="v2-btn ghost" to={v2PathFor(a)}>{a.title}</Link>)}</div>
        </Reveal></div></section>
      )}
    </V2Shell>
  );
}
