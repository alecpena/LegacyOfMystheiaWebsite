import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { V2Shell, v2UI } from '../v2/V2Shell';
import { GlossaryScope } from '../v2/glossaryContext';
import { comparePath } from '../v2/compare';
import { Constellation, EntryHero, FactStrip, MiniMap, RegionStrip, SectionTabs, SideToc, CanonNote } from '../v2/blocks';
import { ImageRail, hasImageRail } from '../v2/ImageRail';
import { Reveal } from '../v2/Reveal';
import { InlineText } from '../components/articles/InlineText';
import { CanonBadge } from '../components/common/CanonBadge';
import { archive, articleById, v1Enabled } from '../data/archive';
import { articlePath } from '../app/paths';
import { plainText } from '../data/inline';
import { usePageTitle } from '../app/usePageTitle';
import { articleHref, isRegionId } from '../v2/config';
import { MaybeLink, PeopleCard } from '../v2/cards';
import { concentrationOf, connectionsOf, facetOf, isEmptyFor, peoplesOf, placesOf, presentationOf, stateTiles, visibleBlocks, withoutLeadingSummary } from '../v2/model';
import { V2NotFoundPage } from './V2NotFoundPage';
import type { Article } from '../types/article';

const get = (id: string) => articleById.get(id);

/** Same resolver the shell provides: V2 page if there is one, Classic in preview builds, otherwise no link. */
const hrefFor = (a: Article): string | null => v2UI.hrefFor(a);

export function V2RegionPage() {
  const { slug } = useParams();
  const region = slug && isRegionId(slug) ? get(slug) : undefined;
  usePageTitle(region?.title);
  if (!region) return <V2NotFoundPage what="region" />;

  const identity = region.infobox.find((r) => r.label === 'Regional identity');
  const eyebrow = `${region.type}${identity ? ` · ${plainText(identity.value, 'public')}` : ''}`;

  // Overview: the first section's blocks, minus the sentences the hero already shows, minus Classic-only text.
  const overviewSection = region.sections[0];
  const overview = visibleBlocks(overviewSection?.blocks ?? [], 'public')
    .map((b, i) => (i === 0 && b.type === 'paragraph' ? { ...b, text: withoutLeadingSummary(b.text, region.summary) } : b))
    .filter((b) => !(b.type === 'paragraph' && isEmptyFor(b.text, 'public')));
  const strengths = facetOf(region, 'tendencies-strengths');
  const flaws = facetOf(region, 'tendencies-flaws');
  const craft = facetOf(region, 'latticecraft-tradition');

  const peoples = peoplesOf(region, get);
  const stateList = get('sovereign-states');
  const showStates = region.relatedEntryIds.includes('sovereign-states') && stateList;
  const tiles = showStates ? stateTiles(stateList, 'public') : [];
  // The tiles are built from the Sovereign States entry, so it does not also get its own card.
  const places = placesOf(region, get, [...peoples.map((p) => p.article.id), ...(tiles.length ? ['sovereign-states'] : [])]);
  const concentration = concentrationOf(region, get);
  const connections = connectionsOf(region, get);

  const hasProse = overview.length > 0 || !!strengths;
  const hasOverview = hasProse || !!archive.map;
  const sections = [
    hasOverview && { id: 'overview', label: hasProse ? 'Overview' : 'On the map' },
    peoples.length > 0 && { id: 'peoples', label: 'Peoples' },
    (places.length > 0 || tiles.length > 0) && { id: 'places', label: 'States & institutions' },
    (concentration || craft) && { id: 'powers', label: 'Powers & craft' },
    connections.length > 0 && { id: 'connections', label: 'Connections' },
    { id: 'regions', label: 'Other regions' },
  ].filter((x): x is { id: string; label: string } => !!x);
  // On wide screens the mini map lives in the left column, so an overview with no prose has nothing left to show.
  const tocWide = sections.filter((x) => hasProse || x.id !== 'overview');

  return (
    <V2Shell tone={presentationOf(region).tone}>
      <GlossaryScope selfId={region.id} blocks={overview}>
      <EntryHero
        article={region}
        eyebrow={eyebrow}
        crumbs={[{ label: 'Regions', to: '/v2/regions' }, { label: region.title }]}
        actions={<>
          {archive.map && <Link className="v2-btn ghost" to={`/v2/map?region=${archive.map.regions.find((r) => r.articleId === region.id)?.id ?? ''}`}>Open on the map</Link>}
          {v1Enabled && <Link className="v2-btn ghost" to={articlePath(region.slug)}>Classic layout</Link>}
        </>}
      />
      <FactStrip rows={region.infobox.map((r) => ({ label: r.label, value: r.value }))} />
      <SectionTabs items={sections} className="v2-tabs-narrow" />

      <div className={`v2-wrap v2-p3 v2-p3-region${hasImageRail(region) ? '' : ' no-rail'}`}>
        <div className="v2-lrail">
          <SideToc
            items={tocWide}
            extra={<>
              {archive.map && <div className="v2-railmap"><MiniMap highlightId={region.id} compact /></div>}
              {v1Enabled && <Link className="v2-btn ghost v2-classic" to={articlePath(region.slug)}>Classic layout</Link>}
            </>}
          />
        </div>
        <div className="v2-pmain wide">

      {hasOverview && (
        <section className={`v2-section v2-anchor${hasProse ? '' : ' v2-narrow-only'}`} id="overview" aria-labelledby="overview-h">
          <div className="v2-wrap v2-one">
            {hasProse ? (
              <Reveal className="v2-prose">
                <div className="v2-eyebrow">Overview</div>
                <h2 id="overview-h">{overviewSection?.heading === 'Overview' ? `About ${region.title.replace(/^The /, 'the ')}` : overviewSection?.heading}</h2>
                {overview.map((b, i) => (b.type === 'paragraph' ? <p key={i}><InlineText text={b.text} /></p> : null))}
                {strengths && (
                  <div className="v2-tend">
                    <div><h3>Tendencies · strengths</h3><ul>{strengths.items?.map((s) => <li key={s}>{s}</li>)}</ul></div>
                    {flaws && <div><h3>Tendencies · flaws</h3><ul>{flaws.items?.map((s) => <li key={s}>{s}</li>)}</ul></div>}
                    <p>Tendencies, never rules for individuals.</p>
                  </div>
                )}
              </Reveal>
            ) : (
              <Reveal><div className="v2-eyebrow">On the map</div><h2 id="overview-h">Where {region.title.replace(/^The /, 'the ')} sits</h2></Reveal>
            )}
            {archive.map && <Reveal className="v2-narrow-only"><MiniMap highlightId={region.id} /></Reveal>}
          </div>
        </section>
      )}

      {peoples.length > 0 && (
        <section className="v2-section v2-anchor" id="peoples" aria-labelledby="peoples-h">
          <div className="v2-wrap">
            <Reveal><div className="v2-eyebrow">Peoples</div><h2 id="peoples-h">Who lives in {region.title.replace(/^The /, 'the ')}</h2></Reveal>
            <Reveal>
              <ul className="v2-pgrid">
                {peoples.map(({ article, role }) => <li key={article.id}><PeopleCard article={article} role={role} /></li>)}
              </ul>
            </Reveal>
          </div>
        </section>
      )}

      {(places.length > 0 || tiles.length > 0) && (
        <section className="v2-section v2-anchor" id="places" aria-labelledby="places-h">
          <div className="v2-wrap">
            <Reveal><div className="v2-eyebrow">States &amp; institutions</div><h2 id="places-h">{tiles.length ? 'The Sovereign States' : 'Places and institutions'}</h2></Reveal>
            {tiles.length > 0 && stateList && (
              <Reveal>
                <CanonNote status={stateList.sections.find((s) => s.blocks.some((b) => b.type === 'list'))?.canonStatus ?? 'provisional'}>Working labels, not final state names.</CanonNote>
                <ul className="v2-states">
                  {tiles.map((t) => (
                    <li key={t.name} className="v2-state"><strong>{t.name}</strong>{t.text && <span><InlineText text={t.text} /></span>}</li>
                  ))}
                </ul>
                {hrefFor(stateList) && <p className="v2-more"><Link className="v2-link" to={hrefFor(stateList)!}>Read the Sovereign States entry <ArrowRight size={13} aria-hidden="true" /></Link></p>}
              </Reveal>
            )}
            {places.length > 0 && (
              <Reveal>
                <ul className="v2-places">
                  {places.map((a) => (
                    <li key={a.id}>
                      <MaybeLink className="v2-place" to={hrefFor(a)}>
                        <span className="v2-kicker">{a.type}</span>
                        <strong>{a.title}</strong>
                        <span className="v2-place-sum"><InlineText text={a.summary} /></span>
                        {hrefFor(a) && <span className="v2-link">Read the entry <ArrowRight size={13} aria-hidden="true" /></span>}
                      </MaybeLink>
                    </li>
                  ))}
                </ul>
              </Reveal>
            )}
          </div>
        </section>
      )}

      {(concentration || craft) && (
        <section className="v2-section v2-anchor" id="powers" aria-labelledby="powers-h">
          <div className="v2-wrap">
            <Reveal><div className="v2-eyebrow">Powers &amp; craft</div><h2 id="powers-h">Ambrosia in {region.title.replace(/^The /, 'the ')}</h2></Reveal>
            <Reveal>
              <div className="v2-pw">
                {concentration && (
                  <div className="v2-pwc v2-pwc-glow">
                    <span className="v2-kicker">Ambrosia concentration</span>
                    <h3>{concentration.name}</h3>
                    {concentration.kind && <span className="v2-tag">{concentration.kind}</span>}
                    {concentration.note && <p><InlineText text={concentration.note} /></p>}
                    {get('ambrosial-concentrations') && <Link className="v2-link" to={articleHref('ambrosial-concentrations')}>Sources &amp; concentrations <ArrowRight size={13} aria-hidden="true" /></Link>}
                  </div>
                )}
                {craft && (
                  <div className="v2-pwc">
                    <span className="v2-kicker">{craft.label} {craft.canonStatus && craft.canonStatus !== 'established' && <CanonBadge status={craft.canonStatus} />}</span>
                    <h3>{craft.value}</h3>
                    {craft.detail && <p><InlineText text={craft.detail} /></p>}
                    {get('regional-latticecraft') && <Link className="v2-link" to={articleHref('regional-latticecraft')}>Regional Latticecraft <ArrowRight size={13} aria-hidden="true" /></Link>}
                  </div>
                )}
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {connections.length > 0 && (
        <section className="v2-section v2-anchor" id="connections" aria-labelledby="connections-h">
          <div className="v2-wrap">
            <Reveal><div className="v2-eyebrow">Connections</div><h2 id="connections-h">How {region.title.replace(/^The /, 'the ')} connects</h2><p className="v2-lede">Built from this entry’s relationships. <Link className="v2-inline" to={`/v2/web?focus=${region.id}`}>Explore the web from here →</Link></p></Reveal>
            <Reveal><Constellation center={region} connections={connections} /></Reveal>
          </div>
        </section>
      )}

      <section className="v2-section v2-anchor" id="regions" aria-label="Other regions">
        <div className="v2-wrap"><Reveal><RegionStrip currentId={region.id} /><p className="v2-more"><Link className="v2-link" to={comparePath(region.id)}>Compare {region.title.replace(/^The /, 'the ')} with another region <ArrowRight size={13} aria-hidden="true" /></Link></p></Reveal></div>
      </section>

        </div>
        <ImageRail article={region} kind="regions" />
      </div>
      </GlossaryScope>
    </V2Shell>
  );
}
