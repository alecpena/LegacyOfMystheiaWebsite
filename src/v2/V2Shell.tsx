import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { SearchBox } from '../components/search/SearchBox';
import { UIContext, type UIContextValue } from '../data/audience';
import { archive, articles, buildInfo, v1Enabled } from '../data/archive';
import { v2PathFor } from './config';
import { Motes } from './Motes';
import type { Tone } from '../types/article';
import './v2.css';

/**
 * In V2, articles that have a V2 page link there. Everything else opens the Classic (V1) article in dev and preview
 * builds, and has no link at all in a public build (V1 is the author-facing compendium and is not shipped).
 */
export const v2UI: UIContextValue = {
  audience: 'public',
  v1: v1Enabled,
  // Every entry has a V2 page (dedicated, or the general reader), so V2 never needs to link into V1.
  hrefFor: (a) => v2PathFor(a),
  searchHref: (q) => `/v2/search?q=${encodeURIComponent(q)}`,
  browseHref: '/v2/browse',
};

/**
 * Shared V2 frame: preview banner, sticky nav (overlaying the first section, or flowing above it), search,
 * mobile menu and footer. Provides the "public" audience so Classic-only text is hidden in everything below.
 * `tone` tints the page backdrop (soft glow, tracery and drifting motes) to match the entry; without it the backdrop is neutral.
 */
export function V2Shell({ children, overlay = true, tone }: { children: React.ReactNode; overlay?: boolean; tone?: Tone }) {
  const { pathname, hash } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const ui = useMemo(() => v2UI, []);

  useEffect(() => {
    document.body.classList.add('v2-body');
    return () => document.body.classList.remove('v2-body');
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Route/hash changes: close the menu, then scroll to the anchor or to the top.
  useEffect(() => {
    setMenuOpen(false);
    if (hash) {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) { el.scrollIntoView(); return; }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const pending = articles.filter((a) => a.publicationStatus !== 'published').length;
  const solid = !overlay || scrolled || menuOpen;

  return (
    <UIContext.Provider value={ui}>
      <div className="v2" data-atmos={tone}>
        <Motes />
        <a className="skip-link" href="#v2-main">Skip to content</a>
        {buildInfo.mode !== 'public' && (
          <div className="preview-banner" role="note"><strong>Preview build</strong>Includes {pending} article{pending === 1 ? '' : 's'} pending canon and spoiler review. Not for public release.</div>
        )}
        <header className={`v2-nav${solid ? ' solid' : ''}${overlay ? '' : ' flow'}`}>
          <Link className="v2-brand" to="/v2" aria-label="Legacy of Mystheia, The World Archive: V2 home">
            <span className="v2-sigil" aria-hidden="true">M</span>
            <span><b>MYSTHEIA</b><small>THE WORLD ARCHIVE</small></span>
          </Link>
          <nav className={`v2-links${menuOpen ? ' open' : ''}`} aria-label="Primary">
            <Link to="/v2/regions">Regions</Link>
            <Link to="/v2/peoples">Peoples</Link>
            <Link to="/v2/factions">Factions</Link>
            <Link to="/v2/powers">Powers</Link>
            <Link to="/v2/cosmology">Cosmology</Link>
            <Link to="/v2/history">History</Link>
            {archive.map && <Link to="/v2/map">Map</Link>}
            <Link to="/v2/browse">Browse</Link>
          </nav>
          <div className="v2-nav-right">
            <SearchBox />
            <button type="button" className="v2-menu" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
              {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
          </div>
        </header>
        <main id="v2-main" tabIndex={-1}>{children}</main>
        <footer className="v2-footer">
          <span>LEGACY OF MYSTHEIA · THE WORLD ARCHIVE</span>
          <span>{v1Enabled && <><Link to="/">Classic archive</Link> · V2 · </>}Content last built {buildInfo.generatedAt}</span>
        </footer>
      </div>
    </UIContext.Provider>
  );
}

