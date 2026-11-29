import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { InlineText } from '../components/articles/InlineText';
import { CanonBadge } from '../components/common/CanonBadge';
import { HeroScene } from './HeroScene';
import { BookmarkButton } from './BookmarkButton';
import { ShareButton } from './ShareButton';
import { LazyMount } from './LazyMount';
import { WorldMap } from './WorldMap';
import { articleById, archive, buildInfo } from '../data/archive';
import { HEADER_SPECS } from './imageSlots';
import { useUI } from '../data/audience';
import { plainText } from '../data/inline';
import { regionHref, v2PathFor } from './config';
import { isEmptyFor, layoutGraph, neighbours, presentationOf, shippedRegions, type Connection } from './model';
import type { Article, CanonStatus } from '../types/article';

const get = (id: string) => articleById.get(id);

/** Region hero: tone gradient, placeholder scene (or real art when supplied), title, lede, canon chip, actions. */
export function EntryHero({ article, eyebrow, actions, crumbs }: {
  article: Article; eyebrow: string; actions?: React.ReactNode; crumbs: { label: string; to?: string }[];
}) {
  const { tone, art } = presentationOf(article);
  const hero = article.presentation?.hero;
  return (
    <section className={`v2-ehero${hero ? ' has-img' : ''}`} data-tone={tone} aria-labelledby="v2-ehero-title">
      <div className="v2-ehero-clip">
        {hero ? (
          <picture>
            {hero.mobileSrc && <source media="(max-width: 760px)" srcSet={hero.mobileSrc} />}
            <img className="v2-hero-img" src={hero.src} alt={hero.alt} decoding="async" {...({ fetchpriority: 'high' } as object)} />
          </picture>
        ) : <HeroScene art={art} />}
      </div>
      <div className="v2-ehero-copy">
        <div className="v2-wrap">
          <nav className="v2-crumb" aria-label="Breadcrumb">
            <ol>{crumbs.map((c, i) => <li key={c.label} aria-current={i === crumbs.length - 1 ? 'page' : undefined}>{c.to && i < crumbs.length - 1 ? <Link to={c.to}>{c.label}</Link> : c.label}</li>)}</ol>
          </nav>
          <div className="v2-eyebrow v2-eyebrow-light">{eyebrow}</div>
          <h1 id="v2-ehero-title">{article.title}</h1>
          <p className="v2-ehero-lede"><InlineText text={article.presentation?.tagline ?? article.summary} /></p>
          <div className="v2-ehero-tools"><CanonBadge status={article.canonStatus} /><BookmarkButton id={article.id} title={article.title} /><ShareButton title={article.title} text={plainText(article.summary, 'public')} /></div>
        </div>
      </div>
      {actions && <div className="v2-ehero-actions">{actions}</div>}
      {!hero && buildInfo.mode !== 'public' && (
        <div className="v2-heroslot v2-heroslot-page" role="note">Header image slot · {HEADER_SPECS.page.desktop.size} desktop, {HEADER_SPECS.page.mobile.size} mobile · <code>{HEADER_SPECS.page.field}</code></div>
      )}
    </section>
  );
}

export function FactStrip({ rows: all }: { rows: { label: string; value: string }[] }) {
  // A row whose value is Classic-only (V1 shows it, V2 does not) is left out here too.
  const rows = all.filter((r) => !isEmptyFor(r.value, 'public'));
  if (!rows.length) return null;
  return (
    <div className="v2-wrap v2-factwrap">
      <dl className="v2-facts" style={{ ['--n' as string]: rows.length > 5 ? 3 : rows.length }}>
        {rows.map((r) => (
          <div className="v2-fact" key={r.label}><dt>{r.label}</dt><dd><InlineText text={r.value} /></dd></div>
        ))}
      </dl>
    </div>
  );
}

/** Which section id is currently in view. Shared by the tab bar and the side list. */
export function useScrollSpy(ids: string[], rootMargin = '-150px 0px -60% 0px'): string {
  const [active, setActive] = useState(ids[0] ?? '');
  const key = ids.join('|');
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActive(visible[0].target.id);
    }, { rootMargin });
    for (const id of ids) { const el = document.getElementById(id); if (el) io.observe(el); }
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, rootMargin]);
  return active;
}

/** Sticky in-page tabs with a scroll-spy. Only sections that exist are listed. */
export function SectionTabs({ items, className = '' }: { items: { id: string; label: string }[]; className?: string }) {
  const active = useScrollSpy(items.map((i) => i.id));
  if (items.length < 2) return null;
  return (
    <nav className={`v2-tabs ${className}`} aria-label="On this page">
      <div className="v2-wrap">
        {items.map((t) => <a key={t.id} href={`#${t.id}`} aria-current={active === t.id ? 'true' : undefined}>{t.label}</a>)}
      </div>
    </nav>
  );
}

/** Vertical "On this page" list for wide screens (sticky left column). */
export function SideToc({ items, extra }: { items: { id: string; label: string }[]; extra?: React.ReactNode }) {
  const active = useScrollSpy(items.map((i) => i.id));
  if (items.length < 2) return null;
  return (
    <nav className="v2-sidetoc" aria-label="On this page (side)">
      <div className="v2-panel">
        <h2 className="v2-panel-title">On this page</h2>
        <ol>{items.map((t) => <li key={t.id}><a href={`#${t.id}`} aria-current={active === t.id ? 'true' : undefined}>{t.label}</a></li>)}</ol>
      </div>
      {extra}
    </nav>
  );
}


/** The map with one region lit. Hidden when no map ships. Not a canonical map, and says so. */
export function MiniMap({ highlightId, compact = false }: { highlightId: string; compact?: boolean }) {
  const map = archive.map;
  if (!map) return null;
  const region = map.regions.find((r) => r.articleId === highlightId);
  return (
    <div className="v2-mini">
      <LazyMount ratio={map.viewBox[2] / map.viewBox[3]}>
        <WorldMap data={map} mode="static" bare highlightArticleId={highlightId} label={`Map with ${articleById.get(highlightId)?.title ?? 'the region'} highlighted`} />
      </LazyMount>
      <div className="v2-mini-foot"><span>Concept art · not a canonical map</span>{!compact && <Link className="v2-link" to={`/v2/map${region ? `?region=${region.id}` : ''}`}>Open map <ArrowRight size={13} aria-hidden="true" /></Link>}</div>
    </div>
  );
}

/**
 * Relationship graph. The SVG is decorative (aria-hidden); the same links are always present as a list,
 * which is what screen readers and phone-width screens use.
 */
export function Constellation({ center, connections }: { center: Article; connections: Connection[] }) {
  const nodes = layoutGraph(connections);
  const { hrefFor } = useUI();
  const href = (a: Article) => hrefFor(a);
  const groups = new Map<string, Article[]>();
  for (const c of connections) groups.set(c.label, [...(groups.get(c.label) ?? []), c.article]);
  return (
    <div className="v2-constellation">
      <svg viewBox="0 0 900 430" aria-hidden="true" focusable="false">
        <g stroke="#c8aa6a" strokeOpacity=".4" strokeWidth="1.2" fill="none">{nodes.map((n) => <path key={n.id} d={`M450 215 L${n.x} ${n.y}`} />)}</g>
        <circle cx="450" cy="215" r="54" fill="#c9962f" fillOpacity=".9" stroke="#f1dc9f" strokeWidth="2" />
        <text x="450" y="219" className="v2-cn-center">{plainText(center.title, 'public').replace(/^The /, '')}</text>
        {nodes.map((n) => {
          const a = get(n.id)!;
          const to = href(a);
          const body = (
            <>
              <text className="v2-cn-rel" x={n.x} y={n.y - 26}>{n.label}</text>
              <rect x={n.x - n.w / 2} y={n.y - 19} width={n.w} height={38} rx={19} className="v2-cn-pill" />
              <text className="v2-cn-title" x={n.x} y={n.y + 5}>{n.title}</text>
            </>
          );
          return to ? <Link key={n.id} to={to} tabIndex={-1}>{body}</Link> : <g key={n.id} className="v2-cn-static">{body}</g>;
        })}
      </svg>
      <div className="v2-cn-list">
        {[...groups].map(([label, list]) => (
          <div key={label}>
            <h3>{label}</h3>
            <ul className="v2-chips">{list.map((a) => <li key={a.id}>{href(a) ? <Link to={href(a)!}>{a.title}</Link> : <span className="v2-chip-static">{a.title}</span>}</li>)}</ul>
          </div>
        ))}
      </div>
    </div>
  );
}

/** "Keep exploring": the other regions, with previous/next. */
export function RegionStrip({ currentId }: { currentId?: string }) {
  const regions = shippedRegions(get).filter((r) => r.article.id !== currentId);
  const { prev, next } = currentId ? neighbours(currentId, get) : {};
  if (!regions.length) return null;
  return (
    <>
      <div className="v2-sechead">
        <div><div className="v2-eyebrow">Keep exploring</div><h2>{currentId ? 'The other regions' : 'The regions'}</h2></div>
        {prev && next && (
          <div className="v2-arrows">
            <Link to={regionHref(prev.slug)} aria-label={`Previous region: ${prev.title}`}><ArrowLeft size={18} aria-hidden="true" /></Link>
            <Link to={regionHref(next.slug)} aria-label={`Next region: ${next.title}`}><ArrowRight size={18} aria-hidden="true" /></Link>
          </div>
        )}
      </div>
      <ul className="v2-others">
        {regions.map(({ article }) => {
          const { tone } = presentationOf(article);
          const identity = article.infobox.find((r) => r.label === 'Regional identity');
          return (
            <li key={article.id}>
              <Link className="v2-oc" to={regionHref(article.slug)} data-tone={tone}>
                <span className="v2-kicker">{identity ? plainText(identity.value, 'public') : article.type}</span>
                <strong>{article.title}</strong>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function CanonNote({ status, children }: { status: CanonStatus; children: React.ReactNode }) {
  return <div className="v2-note"><CanonBadge status={status} /> <span>{children}</span></div>;
}

/** "Keep exploring" strip for peoples/factions: sibling entries as tone-coloured cards. */
export function SiblingStrip({ entries, eyebrow, title }: { entries: Article[]; eyebrow: string; title: string }) {
  if (!entries.length) return null;
  return (
    <>
      <div className="v2-sechead"><div><div className="v2-eyebrow">{eyebrow}</div><h2>{title}</h2></div></div>
      <ul className="v2-others">
        {entries.map((a) => (
          <li key={a.id}>
            <Link className="v2-oc" to={v2PathFor(a)} data-tone={presentationOf(a).tone}>
              <span className="v2-kicker">{a.type}</span>
              <strong>{a.title}</strong>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
