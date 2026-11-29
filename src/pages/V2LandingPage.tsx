import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { V2Shell } from '../v2/V2Shell';
import { HeroArt } from '../v2/HeroArt';
import { RegionShowcase } from '../v2/RegionShowcase';
import { Reveal } from '../v2/Reveal';
import { FORCE_CARDS, PEOPLE_CARDS } from '../v2/config';
import { CanonBadge } from '../components/common/CanonBadge';
import { InlineText } from '../components/articles/InlineText';
import { articles, archive, buildInfo, site, v1Enabled } from '../data/archive';
import { HEADER_SPECS } from '../v2/imageSlots';
import { getArticle } from '../data/articleRepository';
import { plainText } from '../data/inline';
import { v2PathFor } from '../v2/config';
import { MaybeLink } from '../v2/cards';
import { ContinueStrip } from '../v2/Journey';
import { usePageTitle } from '../app/usePageTitle';

/**
 * V2 UI landing page (route: /v2). Copy is read from the articles, so the public/private rules still apply.
 * Region cards and their links go to the V2 region pages; other entries open in Classic (V1) until they get V2 pages.
 */
export function V2LandingPage() {
  usePageTitle();
  const people = PEOPLE_CARDS.map((c) => ({ ...c, article: getArticle(c.id) })).filter((c) => c.article);
  const forces = FORCE_CARDS.map((c) => ({ ...c, article: getArticle(c.id) })).filter((c) => c.article);

  return (
    <V2Shell>
      <section className={`v2-hero${site.landingHero ? ' v2-hero--img' : ''}`} aria-labelledby="v2-title">
        {site.landingHero ? (
          <picture>
            {site.landingHero.mobileSrc && <source media="(max-width: 860px)" srcSet={site.landingHero.mobileSrc} />}
            <img className="v2-hero-img" src={site.landingHero.src} alt={site.landingHero.alt} decoding="async" {...({ fetchpriority: 'high' } as object)} />
          </picture>
        ) : <HeroArt />}
        {!site.landingHero && buildInfo.mode !== 'public' && (
          <div className="v2-heroslot" role="note">Header image slot · {HEADER_SPECS.landing.desktop.size} desktop, {HEADER_SPECS.landing.mobile.size} mobile · <code>{HEADER_SPECS.landing.field}</code></div>
        )}
        {v1Enabled && <Link className="v2-skip-archive" to="/">Skip to the archive <ArrowRight size={13} aria-hidden="true" /></Link>}
        <div className="v2-hero-copy">
          <div className="v2-eyebrow">An encyclopedia of a world yet to be discovered</div>
          <h1 id="v2-title">LEGACY OF<br />MYSTHEIA</h1>
          <p>A living archive of peoples, places, histories, Arts, and mysteries.</p>
          <a className="v2-btn" href="#regions">Begin the journey <ArrowRight size={16} aria-hidden="true" /></a>
        </div>
        <a className="v2-scroll" href="#regions" aria-label="Scroll to regions">SCROLL<i /></a>
      </section>

      <ContinueStrip />

      {articles.length === 0 && (
        <section className="v2-section"><div className="v2-wrap"><div className="v2-empty"><h2>The archive is being prepared</h2><p>No entries have been published yet. Check back soon.</p></div></div></section>
      )}

      <section className="v2-section" id="regions" aria-labelledby="v2-regions-h">
        <div className="v2-wrap">
          <Reveal>
            <div className="v2-eyebrow">The island of Mystheia</div>
            <h2 id="v2-regions-h">Choose a region</h2>
            <p className="v2-lede">Four principal regions meet around the Central Lands. Their identities describe broad tendencies, never uniform populations.</p>
          </Reveal>
          <Reveal><RegionShowcase /></Reveal>
          <Reveal><p className="v2-more"><Link className="v2-link" to="/v2/regions">All regions and comparison <ArrowRight size={14} aria-hidden="true" /></Link></p></Reveal>
        </div>
      </section>

      {people.length > 0 && (
        <section className="v2-section" id="peoples" aria-labelledby="v2-peoples-h">
          <div className="v2-wrap">
            <Reveal>
              <div className="v2-eyebrow">The peoples</div>
              <h2 id="v2-peoples-h">Meet the Peoples of Mystheia</h2>
              <p className="v2-lede">Ancestry, culture, region and allegiance are separate axes. Each region has one predominant and one notable minority people.</p>
            </Reveal>
            <Reveal>
              <ul className="v2-cards">
                {people.map(({ id, tone, article }) => (
                  <li key={id}>
                    <Link className="v2-people-card" to={v2PathFor(article!)} data-tone={tone}>
                      <span className="v2-people-art" aria-hidden="true" style={article!.presentation?.portrait ? { backgroundImage: `url(${article!.presentation.portrait.src})` } : undefined} />
                      <span className="v2-people-body">
                        <span className="v2-kicker">{article!.type}</span>
                        <strong>{article!.title}</strong>
                        <span className="v2-people-sum"><InlineText text={article!.summary} /></span>
                        <CanonBadge status={article!.canonStatus} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="v2-more"><Link className="v2-link" to="/v2/peoples">All peoples of Mystheia <ArrowRight size={14} aria-hidden="true" /></Link></p>
            </Reveal>
          </div>
        </section>
      )}

      {forces.length > 0 && (
        <section className="v2-section" id="powers" aria-labelledby="v2-powers-h">
          <div className="v2-wrap">
            <Reveal>
              <div className="v2-eyebrow">Powers</div>
              <h2 id="v2-powers-h">Three fundamental forces</h2>
              <p className="v2-lede">Ambrosia, Nectar and Ichor always exist and are independent of one another.</p>
            </Reveal>
            <Reveal>
              <ul className="v2-forces">
                {forces.map(({ id, hue, article }) => {
                  const domain = article!.infobox.find((r) => r.label === 'Domain');
                  const kind = article!.infobox.find((r) => r.label === 'Classification');
                  return (
                    <li key={id} data-hue={hue}>
                      <MaybeLink className="v2-force" to={v2PathFor(article!)}>
                        {domain && <span className="v2-kicker">Domain · {plainText(domain.value, 'public')}</span>}
                        <strong>{article!.title}</strong>
                        {kind && <span className="v2-force-kind">{plainText(kind.value, 'public').replace(/^Fundamental force \((.*)\)$/i, '$1')}</span>}
                        <span className="v2-force-sum"><InlineText text={article!.summary} /></span>
                      </MaybeLink>
                    </li>
                  );
                })}
              </ul>
              <p className="v2-more"><Link className="v2-link" to="/v2/powers">All powers and technologies <ArrowRight size={14} aria-hidden="true" /></Link></p>
            </Reveal>
          </div>
        </section>
      )}

      <section className="v2-section v2-cta" aria-labelledby="v2-cta-h">
        <div className="v2-wrap">
          <Reveal>
            <h2 id="v2-cta-h">Continue into the archive</h2>
            <p className="v2-lede">Every entry connects to the wider world. Start anywhere.</p>
            <div className="v2-cta-row">
              <Link className="v2-btn" to="/v2/regions">Explore the regions <ArrowRight size={16} aria-hidden="true" /></Link>
              <Link className="v2-btn ghost" to="/v2/peoples">Meet the peoples</Link>
              <Link className="v2-btn ghost" to="/v2/factions">Factions and organizations</Link>
              <Link className="v2-btn ghost" to="/v2/web">Explore the web</Link>
              <Link className="v2-btn ghost" to="/v2/browse">Browse all entries</Link>
              {v1Enabled && archive.map && <Link className="v2-btn ghost" to="/map">Explore the map</Link>}
              {v1Enabled && <Link className="v2-btn ghost" to="/">Open the classic archive</Link>}
            </div>
          </Reveal>
        </div>
      </section>
    </V2Shell>
  );
}
