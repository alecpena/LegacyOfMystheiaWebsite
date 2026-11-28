import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { HeroArt } from '../v2/HeroArt';
import { RegionShowcase } from '../v2/RegionShowcase';
import { Reveal } from '../v2/Reveal';
import { FORCE_CARDS, PEOPLE_CARDS } from '../v2/config';
import { SearchBox } from '../components/search/SearchBox';
import { CanonBadge } from '../components/common/CanonBadge';
import { InlineText } from '../components/articles/InlineText';
import { articles, archive, buildInfo } from '../data/archive';
import { getArticle } from '../data/articleRepository';
import { plainText } from '../data/inline';
import { articlePath } from '../app/paths';
import { usePageTitle } from '../app/usePageTitle';
import '../v2/v2.css';

/**
 * V2 UI — cinematic landing page (route: /v2).
 * It sits beside V1 rather than replacing it: V1 pages and routes are unchanged, and every call to action
 * here leads into the same articles. Copy is read from the articles, so the public/private rules still apply.
 */
export function V2LandingPage() {
  usePageTitle();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.body.classList.add('v2-body');
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { document.body.classList.remove('v2-body'); window.removeEventListener('scroll', onScroll); };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const people = PEOPLE_CARDS.map((c) => ({ ...c, article: getArticle(c.id) })).filter((c) => c.article);
  const forces = FORCE_CARDS.map((c) => ({ ...c, article: getArticle(c.id) })).filter((c) => c.article);
  const pending = articles.filter((a) => a.publicationStatus !== 'published').length;
  const close = () => setMenuOpen(false);

  return (
    <div className="v2">
      <a className="skip-link" href="#v2-main">Skip to content</a>
      {buildInfo.mode !== 'public' && (
        <div className="preview-banner" role="note"><strong>Preview build</strong>Includes {pending} article{pending === 1 ? '' : 's'} pending canon and spoiler review. Not for public release.</div>
      )}

      <header className={`v2-nav${scrolled || menuOpen ? ' solid' : ''}`}>
        <Link className="v2-brand" to="/v2" aria-label="Legacy of Mystheia, The World Archive: top of page">
          <span className="v2-sigil" aria-hidden="true">M</span>
          <span><b>MYSTHEIA</b><small>THE WORLD ARCHIVE</small></span>
        </Link>
        <nav className={`v2-links${menuOpen ? ' open' : ''}`} aria-label="Primary">
          <a href="#regions" onClick={close}>Regions</a>
          <a href="#peoples" onClick={close}>Peoples</a>
          <a href="#powers" onClick={close}>Powers</a>
          {archive.map && <Link to="/map" onClick={close}>Map</Link>}
          <Link to="/archive" onClick={close}>Browse</Link>
        </nav>
        <div className="v2-nav-right">
          <SearchBox />
          <button type="button" className="v2-menu" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
            {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </header>

      <main id="v2-main" tabIndex={-1}>
        <section className="v2-hero" aria-labelledby="v2-title">
          <HeroArt />
          <Link className="v2-skip-archive" to="/">Skip to the archive <ArrowRight size={13} aria-hidden="true" /></Link>
          <div className="v2-hero-copy">
            <div className="v2-eyebrow">An encyclopedia of a world yet to be discovered</div>
            <h1 id="v2-title">LEGACY OF<br />MYSTHEIA</h1>
            <p>A living archive of peoples, places, histories, Arts, and mysteries.</p>
            <a className="v2-btn" href="#regions">Begin the journey <ArrowRight size={16} aria-hidden="true" /></a>
          </div>
          <a className="v2-scroll" href="#regions" aria-label="Scroll to regions">SCROLL<i /></a>
        </section>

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
          </div>
        </section>

        {people.length > 0 && (
          <section className="v2-section" id="peoples" aria-labelledby="v2-peoples-h">
            <div className="v2-wrap">
              <Reveal>
                <div className="v2-eyebrow">The peoples</div>
                <h2 id="v2-peoples-h">Who lives in Mystheia</h2>
                <p className="v2-lede">Ancestry, culture, region and allegiance are separate axes. Each region has one predominant and one notable minority people.</p>
              </Reveal>
              <Reveal>
                <ul className="v2-cards">
                  {people.map(({ id, tone, article }) => (
                    <li key={id}>
                      <Link className="v2-people-card" to={articlePath(article!.slug)} data-tone={tone}>
                        <span className="v2-people-art" aria-hidden="true" />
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
                {getArticle('peoples-of-mystheia') && <p className="v2-more"><Link className="v2-link" to={articlePath('peoples-of-mystheia')}>All peoples of Mystheia <ArrowRight size={14} aria-hidden="true" /></Link></p>}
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
                        <Link className="v2-force" to={articlePath(article!.slug)}>
                          {domain && <span className="v2-kicker">Domain · {plainText(domain.value)}</span>}
                          <strong>{article!.title}</strong>
                          {kind && <span className="v2-force-kind">{plainText(kind.value).replace(/^Fundamental force \((.*)\)$/i, '$1')}</span>}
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

        <section className="v2-section v2-cta" aria-labelledby="v2-cta-h">
          <div className="v2-wrap">
            <Reveal>
              <h2 id="v2-cta-h">Continue into the archive</h2>
              <p className="v2-lede">Every entry connects to the wider world. Start anywhere.</p>
              <div className="v2-cta-row">
                <Link className="v2-btn" to="/archive">Browse all entries <ArrowRight size={16} aria-hidden="true" /></Link>
                {archive.map && <Link className="v2-btn ghost" to="/map">Explore the map</Link>}
                <Link className="v2-btn ghost" to="/">Open the classic archive</Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="v2-footer"><span>LEGACY OF MYSTHEIA · THE WORLD ARCHIVE</span><span>V2 landing page · Content last built {buildInfo.generatedAt}</span></footer>
    </div>
  );
}
