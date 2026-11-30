import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { V2Shell } from '../v2/V2Shell';
import { PeopleCard } from '../v2/cards';
import { ProseBlocks } from '../v2/prose';
import { Reveal } from '../v2/Reveal';
import { InlineText } from '../components/articles/InlineText';
import { articleById } from '../data/archive';
import { usePageTitle } from '../app/usePageTitle';
import { regionHref, v2PathFor } from '../v2/config';
import { peopleGroups, presentationOf, type PeopleGroup } from '../v2/model';
import type { Article, Block } from '../types/article';

const get = (id: string) => articleById.get(id);

/** Quick orientation beside the page intro: counts, a jump list to each region's peoples, and a way into the exceptional beings. */
function PeoplesGlance({ groups, spotlight }: { groups: PeopleGroup[]; spotlight?: Article }) {
  const regional = groups.filter((g) => g.region);
  if (regional.length === 0) return null;
  const peopleCount = regional.reduce((n, g) => n + g.entries.length, 0);
  const beyond = groups.filter((g) => !g.region);
  const beyondCount = beyond.reduce((n, g) => n + g.entries.length, 0);
  const portrait = spotlight?.presentation?.portrait?.src;
  return (
    <aside className="v2-glance" aria-labelledby="glance-title">
      <header>
        <h2 id="glance-title">Peoples at a glance</h2>
        <dl className="v2-glance-stats">
          <div><dt>Regions</dt><dd>{regional.length}</dd></div>
          <div><dt>Regional peoples</dt><dd>{peopleCount}</dd></div>
          {beyondCount > 0 && <div><dt>Beyond the regions</dt><dd>{beyondCount}</dd></div>}
        </dl>
      </header>
      <ul className="v2-glance-list">
        {regional.map((g) => (
          <li key={g.id}>
            <a href={`#g-${g.id}`} data-tone={presentationOf(g.region!).tone}>
              <i aria-hidden="true" />
              <span>
                <strong>{g.title}</strong>
                <small>{g.entries.map((e) => e.article.title).join(' · ')}</small>
              </span>
              <ArrowRight size={14} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
      {beyond.length > 0 && (
        <footer>
          {spotlight && (
            <Link className="v2-glance-spot" to={v2PathFor(spotlight)}>
              <span className="v2-glance-art" aria-hidden="true" style={portrait ? { backgroundImage: `url(${portrait})` } : undefined} />
              <span><strong>{spotlight.title}</strong><small>Exceptional bloodline</small></span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
          <nav className="v2-glance-beyond" aria-label="Beyond the regions">
            {beyond.map((g) => <a key={g.id} href={`#g-${g.id}`}>{g.title}</a>)}
          </nav>
        </footer>
      )}
    </aside>
  );
}

/** Peoples of Mystheia, grouped by the region that names them, then exceptional beings and afflictions. */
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
        <div className="v2-peoples-hero">
          <div className="v2-peoples-intro">
            <p className="v2-lede">{overview ? <InlineText text={overview.summary} /> : 'The peoples of Mystheia and where they live.'}</p>
            {principle && <div className="v2-prose v2-principle"><ProseBlocks blocks={[principle]} /></div>}
          </div>
          <PeoplesGlance groups={groups} spotlight={get('draconoblesse')} />
        </div>
      </div>

      {groups.length === 0 && <div className="v2-wrap"><div className="v2-empty"><h2>The peoples are being prepared</h2><p>No entries have been published yet.</p></div></div>}

      {groups.map((g) => (
        <section key={g.id} className="v2-section v2-group" aria-labelledby={`g-${g.id}`}>
          <div className="v2-wrap">
            <Reveal>
              <div className="v2-eyebrow">{g.region ? 'Region' : g.eyebrow}</div>
              <h2 id={`g-${g.id}`} className="v2-grouptitle" data-tone={g.region ? presentationOf(g.region).tone : g.tone ?? 'mist'}>
                <i aria-hidden="true" />{g.title}
              </h2>
              {!g.region && g.lede && <p className="v2-lede v2-lede-tight">{g.lede}</p>}
              {g.region && <p className="v2-lede v2-lede-tight"><Link className="v2-link" to={regionHref(g.region.slug)}>About {g.region.title.replace(/^The /, 'the ')} <ArrowRight size={13} aria-hidden="true" /></Link></p>}
            </Reveal>
            <Reveal><ul className="v2-pgrid">{g.entries.map((e) => <li key={e.article.id}><PeopleCard article={e.article} role={e.role} /></li>)}</ul></Reveal>
          </div>
        </section>
      ))}

      {(overview || cultural) && (
        <section className="v2-section"><div className="v2-wrap"><Reveal>
          <div className="v2-eyebrow">Go deeper</div>
          <h2>Culture, ancestry and region</h2>
          <p className="v2-lede">The full discussion of how these axes fit together.</p>
          <div className="v2-cta-row v2-left">
            {overview && <Link className="v2-btn ghost" to={v2PathFor(overview)}>Peoples of Mystheia</Link>}
            {cultural && <Link className="v2-btn ghost" to={v2PathFor(cultural)}>Cultural Blending</Link>}
          </div>
        </Reveal></div></section>
      )}
    </V2Shell>
  );
}
