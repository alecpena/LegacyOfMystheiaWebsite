import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { V2Shell } from '../v2/V2Shell';
import { PeopleCard } from '../v2/cards';
import { ProseBlocks } from '../v2/prose';
import { Reveal } from '../v2/Reveal';
import { InlineText } from '../components/articles/InlineText';
import { articleById, v1Enabled } from '../data/archive';
import { usePageTitle } from '../app/usePageTitle';
import { regionHref } from '../v2/config';
import { peopleGroups, presentationOf } from '../v2/model';
import type { Block } from '../types/article';

const get = (id: string) => articleById.get(id);

/** Peoples of Mystheia, grouped by the region that names them, then conditions and bloodlines. */
export function V2PeoplesPage() {
  usePageTitle('Peoples of Mystheia');
  const groups = peopleGroups(get);
  const overview = get('peoples-of-mystheia');
  const principle: Block | undefined = overview?.sections.flatMap((s) => s.blocks).find((b) => b.type === 'callout');
  const cultural = get('cultural-blending');

  return (
    <V2Shell overlay={false}>
      <div className="v2-wrap v2-top">
        <nav className="v2-crumb" aria-label="Breadcrumb"><ol><li>Peoples</li></ol></nav>
        <div className="v2-eyebrow">The peoples</div>
        <h1 className="v2-h1">Peoples of Mystheia</h1>
        <p className="v2-lede">{overview ? <InlineText text={overview.summary} /> : 'The peoples of Mystheia and where they live.'}</p>
        {principle && <div className="v2-prose v2-principle"><ProseBlocks blocks={[principle]} /></div>}
      </div>

      {groups.length === 0 && <div className="v2-wrap"><div className="v2-empty"><h2>The peoples are being prepared</h2><p>No entries have been published yet.</p></div></div>}

      {groups.map((g) => (
        <section key={g.title} className="v2-section v2-group" aria-labelledby={`g-${g.title.replace(/\W+/g, '-')}`}>
          <div className="v2-wrap">
            <Reveal>
              <div className="v2-eyebrow">{g.region ? 'Region' : 'Beyond the regions'}</div>
              <h2 id={`g-${g.title.replace(/\W+/g, '-')}`} className="v2-grouptitle" data-tone={g.region ? presentationOf(g.region).tone : 'mist'}>
                <i aria-hidden="true" />{g.title}
              </h2>
              {g.region && <p className="v2-lede v2-lede-tight"><Link className="v2-link" to={regionHref(g.region.slug)}>About {g.region.title.replace(/^The /, 'the ')} <ArrowRight size={13} aria-hidden="true" /></Link></p>}
            </Reveal>
            <Reveal><ul className="v2-pgrid">{g.entries.map((e) => <li key={e.article.id}><PeopleCard article={e.article} role={e.role} /></li>)}</ul></Reveal>
          </div>
        </section>
      ))}

      {v1Enabled && (overview || cultural) && (
        <section className="v2-section"><div className="v2-wrap"><Reveal>
          <div className="v2-eyebrow">Go deeper</div>
          <h2>Culture, ancestry and region</h2>
          <p className="v2-lede">The Classic archive has the full discussion of how these axes fit together.</p>
          <div className="v2-cta-row v2-left">
            {overview && <Link className="v2-btn ghost" to={`/article/${overview.slug}`}>Peoples of Mystheia (Classic)</Link>}
            {cultural && <Link className="v2-btn ghost" to={`/article/${cultural.slug}`}>Cultural Blending (Classic)</Link>}
          </div>
        </Reveal></div></section>
      )}
    </V2Shell>
  );
}
