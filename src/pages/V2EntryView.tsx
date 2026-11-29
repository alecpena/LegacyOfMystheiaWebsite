import { Link } from 'react-router-dom';
import { V2Shell } from '../v2/V2Shell';
import { CanonNote, Constellation, EntryHero, FactStrip, SectionTabs, SideToc, SiblingStrip } from '../v2/blocks';
import { ImageRail, hasImageRail } from '../v2/ImageRail';
import { EntryCard } from '../v2/cards';
import { ProseBlocks } from '../v2/prose';
import { Reveal } from '../v2/Reveal';
import { SpoilerVeil } from '../v2/SpoilerVeil';
import { HeadingLink } from '../v2/ShareButton';
import { GlossaryScope } from '../v2/glossaryContext';
import { CanonBadge, SpoilerChip, canonHelp } from '../components/common/CanonBadge';
import { articleById, v1Enabled } from '../data/archive';
import { articlePath } from '../app/paths';
import { plainText } from '../data/inline';
import { connectionsOf, homeRegionsOf, isEmptyFor, presentationOf, visibleBlocks, withoutLeadingSummary } from '../v2/model';
import type { Article, Block } from '../types/article';

const get = (id: string) => articleById.get(id);

export interface EntryViewProps {
  entry: Article;
  crumbs: { label: string; to?: string }[];
  /** Shown above the title: type, plus home region or subject. */
  eyebrow?: string;
  imageKind: 'peoples' | 'factions' | 'regions' | 'articles';
  siblings: Article[];
  siblingsTitle: string;
}

/**
 * The shared V2 detail page: hero, fact strip, tabs, every section of the article in the V2 style, home regions,
 * connections and a "keep exploring" strip, in three columns on wide screens (side list, text, image column).
 * Used by the peoples and factions profiles and by the general reader.
 */
export function EntryView({ entry, crumbs, eyebrow: eyebrowProp, imageKind, siblings, siblingsTitle }: EntryViewProps) {
  const homes = homeRegionsOf(entry, get);
  const connections = connectionsOf(entry, get);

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

  const tabs = [
    ...sections.map((s) => ({ id: `sec-${s.id}`, label: s.heading })),
    homes.length > 0 && { id: 'homes', label: homes.length > 1 ? 'Regions' : 'Region' },
    connections.length > 0 && { id: 'connections', label: 'Connections' },
    siblings.length > 0 && { id: 'siblings', label: 'More' },
  ].filter((x): x is { id: string; label: string } => !!x);

  const glossaryBlocks = sections.flatMap((s) => s.blocks);
  const eyebrow = eyebrowProp ?? `${entry.type}${homes.length === 1 ? ` · ${homes[0].title}` : ''}`;

  return (
    <V2Shell tone={presentationOf(entry).tone}>
      <GlossaryScope selfId={entry.id} blocks={glossaryBlocks}>
      <EntryHero
        article={entry}
        eyebrow={eyebrow}
        crumbs={crumbs}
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
              <div className="v2-h2row">
                <h2 id={`sec-${s.id}-h`}>{s.heading}{s.canonStatus && s.canonStatus !== 'established' && <CanonBadge status={s.canonStatus} />}{s.spoilerLevel && s.spoilerLevel !== 'none' && <SpoilerChip level={s.spoilerLevel} />}</h2>
                <HeadingLink id={`sec-${s.id}`} label={s.heading} />
              </div>
              <SpoilerVeil articleId={entry.id} sectionId={s.id} level={s.spoilerLevel} title={s.heading}>
                <div className="v2-prose"><ProseBlocks blocks={s.blocks} /></div>
              </SpoilerVeil>
            </Reveal>
          </section>
        ))}
        </div>
        <ImageRail article={entry} kind={imageKind} />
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
            <Reveal><div className="v2-eyebrow">Connections</div><h2 id="connections-h">How {entry.title.replace(/^The /, 'the ')} connects</h2><p className="v2-lede">Built from this entry’s relationships. <Link className="v2-inline" to={`/v2/web?focus=${entry.id}`}>Explore the web from here →</Link></p></Reveal>
            <Reveal><Constellation center={entry} connections={connections} /></Reveal>
          </div>
        </section>
      )}

      {siblings.length > 0 && (
        <section className="v2-section v2-anchor" id="siblings" aria-label="More entries">
          <div className="v2-wrap"><Reveal><SiblingStrip entries={siblings} eyebrow="Keep exploring" title={siblingsTitle} /></Reveal></div>
        </section>
      )}
      </GlossaryScope>
    </V2Shell>
  );
}
