import { Link, useParams } from 'react-router-dom';
import { V2Shell } from '../v2/V2Shell';
import { CanonNote, Constellation, EntryHero, FactStrip, SectionTabs, SideToc, SiblingStrip } from '../v2/blocks';
import { ImageRail, hasImageRail } from '../v2/ImageRail';
import { EntryCard } from '../v2/cards';
import { ProseBlocks } from '../v2/prose';
import { Reveal } from '../v2/Reveal';
import { CanonBadge, canonHelp } from '../components/common/CanonBadge';
import { articleById, v1Enabled } from '../data/archive';
import { articlePath } from '../app/paths';
import { plainText } from '../data/inline';
import { usePageTitle } from '../app/usePageTitle';
import { FACTION_IDS, PEOPLE_IDS } from '../v2/config';
import { connectionsOf, homeRegionsOf, isEmptyFor, siblingsOf, visibleBlocks, withoutLeadingSummary } from '../v2/model';
import { V2NotFoundPage } from './V2NotFoundPage';
import type { Block } from '../types/article';

const get = (id: string) => articleById.get(id);

const KIND = {
  peoples: { ids: PEOPLE_IDS, label: 'Peoples', noun: 'people', index: '/v2/peoples', sibling: 'Keep exploring', siblingTitle: 'Other peoples of Mystheia' },
  factions: { ids: FACTION_IDS, label: 'Factions', noun: 'faction', index: '/v2/factions', sibling: 'Keep exploring', siblingTitle: 'Other factions and organizations' },
} as const;

/**
 * Profile page for a people or a faction. Every section of the article is shown (the profile is the detail
 * page), in the same frame as a region page. This is also the template the general V2 reader will reuse.
 */
export function V2ProfilePage({ kind }: { kind: keyof typeof KIND }) {
  const { slug } = useParams();
  const cfg = KIND[kind];
  const entry = slug && (cfg.ids as readonly string[]).includes(slug) ? get(slug) : undefined;
  usePageTitle(entry?.title);
  if (!entry) return <V2NotFoundPage what={cfg.noun} />;

  const homes = homeRegionsOf(entry, get);
  const connections = connectionsOf(entry, get);
  const siblings = siblingsOf(entry.id, get);

  // Sections the public may see; the hero already shows the summary, so the first paragraph drops those sentences.
  const sections = entry.sections
    .filter((s) => s.audience !== 'classic')
    .map((s, si) => {
      let blocks: Block[] = visibleBlocks(s.blocks, 'public');
      if (si === 0) blocks = blocks.map((b, i) => (i === 0 && b.type === 'paragraph' ? { ...b, text: withoutLeadingSummary(b.text, entry.summary) } : b));
      blocks = blocks.filter((b) => !(b.type === 'paragraph' && isEmptyFor(b.text, 'public')));
      return { ...s, blocks };
    })
    .filter((s) => s.blocks.length > 0);

  const eyebrow = `${entry.type}${homes.length === 1 ? ` · ${homes[0].title}` : ''}`;
  const tabs = [
    ...sections.map((s) => ({ id: `sec-${s.id}`, label: s.heading })),
    homes.length > 0 && { id: 'homes', label: homes.length > 1 ? 'Regions' : 'Region' },
    connections.length > 0 && { id: 'connections', label: 'Connections' },
    siblings.length > 0 && { id: 'siblings', label: 'More' },
  ].filter((x): x is { id: string; label: string } => !!x);

  return (
    <V2Shell>
      <EntryHero
        article={entry}
        eyebrow={eyebrow}
        crumbs={[{ label: cfg.label, to: cfg.index }, { label: entry.title }]}
        actions={v1Enabled ? <Link className="v2-btn ghost" to={articlePath(entry.slug)}>Classic layout</Link> : undefined}
      />
      <FactStrip rows={entry.infobox.map((r) => ({ label: r.label, value: r.value }))} />
      <SectionTabs items={tabs} className="v2-tabs-narrow" />

      <div className={`v2-wrap v2-p3${hasImageRail(entry) ? '' : ' no-rail'}`}>
        <div className="v2-lrail"><SideToc items={tabs} extra={v1Enabled ? <Link className="v2-btn ghost v2-classic" to={articlePath(entry.slug)}>Classic layout</Link> : undefined} /></div>
        <div className="v2-pmain">
        {entry.canonStatus !== 'established' && <CanonNote status={entry.canonStatus}>{canonHelp(entry.canonStatus)} Details may change as canon develops.</CanonNote>}
        {entry.stub && <CanonNote status="established">A short entry: the established lore doesn’t yet support more, so this page isn’t padded.</CanonNote>}

        {sections.map((s) => (
          <section key={s.id} id={`sec-${s.id}`} className="v2-anchor v2-psection" aria-labelledby={`sec-${s.id}-h`}>
            <Reveal>
              <h2 id={`sec-${s.id}-h`}>{s.heading}{s.canonStatus && s.canonStatus !== 'established' && <CanonBadge status={s.canonStatus} />}</h2>
              <div className="v2-prose"><ProseBlocks blocks={s.blocks} /></div>
            </Reveal>
          </section>
        ))}
        </div>
        <ImageRail article={entry} kind={kind} />
      </div>

      {homes.length > 0 && (
        <section className="v2-section v2-anchor" id="homes" aria-labelledby="homes-h">
          <div className="v2-wrap">
            <Reveal><div className="v2-eyebrow">Where</div><h2 id="homes-h">{homes.length > 1 ? 'Home regions' : 'Home region'}</h2></Reveal>
            <Reveal><ul className="v2-egrid">{homes.map((r) => <li key={r.id}><EntryCard article={r} kicker={plainText(r.infobox.find((x) => x.label === 'Regional identity')?.value ?? r.type, 'public')} /></li>)}</ul></Reveal>
          </div>
        </section>
      )}

      {connections.length > 0 && (
        <section className="v2-section v2-anchor" id="connections" aria-labelledby="connections-h">
          <div className="v2-wrap">
            <Reveal><div className="v2-eyebrow">Connections</div><h2 id="connections-h">How {entry.title.replace(/^The /, 'the ')} connects</h2><p className="v2-lede">Built from this entry’s relationships.</p></Reveal>
            <Reveal><Constellation center={entry} connections={connections} /></Reveal>
          </div>
        </section>
      )}

      {siblings.length > 0 && (
        <section className="v2-section v2-anchor" id="siblings" aria-label="More entries">
          <div className="v2-wrap"><Reveal><SiblingStrip entries={siblings} eyebrow={cfg.sibling} title={cfg.siblingTitle} /></Reveal></div>
        </section>
      )}
    </V2Shell>
  );
}
