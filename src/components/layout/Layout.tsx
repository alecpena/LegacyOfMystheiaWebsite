import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { SearchBox } from '../search/SearchBox';
import { SidebarNav } from '../navigation/SidebarNav';
import { archive, buildInfo, articles } from '../../data/archive';

export function Layout() {
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  // Route changes: close the mobile drawer, restore scroll, and move focus to the content (skipping first load).
  useEffect(() => {
    setDrawerOpen(false);
    if (location.hash) {
      const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (el) { el.scrollIntoView(); firstRender.current = false; return; }
    }
    window.scrollTo(0, 0);
    if (firstRender.current) { firstRender.current = false; return; }
    mainRef.current?.focus({ preventScroll: true });
  }, [location.pathname, location.search, location.hash]);

  // Drawer: Esc closes it and returns focus to the menu button; opening moves focus into it.
  useEffect(() => {
    if (!drawerOpen) return;
    sidebarRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setDrawerOpen(false); menuRef.current?.focus(); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const pending = articles.filter((a) => a.publicationStatus !== 'published').length;

  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}>Skip to content</a>
      {buildInfo.mode !== 'public' && (
        <div className="preview-banner" role="note">
          <strong>Preview build</strong>
          Includes {pending} article{pending === 1 ? '' : 's'} pending canon and spoiler review. Not for public release.
        </div>
      )}
      <header className="site-header">
        <button
          ref={menuRef}
          type="button"
          className="menu-button"
          aria-label={drawerOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={drawerOpen}
          aria-controls="sidebar"
          onClick={() => setDrawerOpen((o) => !o)}
        >
          {drawerOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
        <Link className="brand" to="/" aria-label="Legacy of Mystheia, The World Archive: home">
          <span className="sigil" aria-hidden="true">M</span>
          <span><span className="brand-name">MYSTHEIA</span><span className="brand-sub">THE WORLD ARCHIVE</span></span>
        </Link>
        <SearchBox />
        <nav className="header-nav" aria-label="Primary">
          <NavLink to="/archive">Browse</NavLink>
          {archive.map && <NavLink to="/map">Map</NavLink>}
        </nav>
      </header>
      <div className="shell">
        <aside id="sidebar" ref={sidebarRef} className="sidebar" data-open={drawerOpen}>
          <SidebarNav />
        </aside>
        <button type="button" className="drawer-overlay" data-open={drawerOpen} aria-label="Close navigation" tabIndex={-1} onClick={() => setDrawerOpen(false)} />
        <div>
          <main id="main" ref={mainRef} tabIndex={-1}>
            <Outlet />
          </main>
          <footer className="site-footer">
            <span>LEGACY OF MYSTHEIA · THE WORLD ARCHIVE</span>
            <span>Content last built {buildInfo.generatedAt} · <Link to="/archive">All entries</Link></span>
          </footer>
        </div>
      </div>
    </>
  );
}
