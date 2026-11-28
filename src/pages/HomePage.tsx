import { Link } from 'react-router-dom';
import { ArrowRight, Map as MapIcon } from 'lucide-react';
import { Breadcrumbs } from '../components/navigation/Breadcrumbs';
import { ArticleCardGrid } from '../components/common/ArticleCard';
import { CanonBadge, CANON_ORDER, canonHelp } from '../components/common/CanonBadge';
import { CategoryIcon } from '../components/common/CategoryIcon';
import { categories, articles, archive } from '../data/archive';
import { articlesInCategory, featuredArticles, recentArticles } from '../data/articleRepository';
import { articlePath, categoryPath } from '../app/paths';
import { usePageTitle } from '../app/usePageTitle';

export function HomePage() {
  usePageTitle();
  const featured = featuredArticles(6);
  const recent = recentArticles(6);
  const canonPresent = CANON_ORDER.filter((c) => articles.some((a) => a.canonStatus === c));
  const start = articles.find((a) => a.id === 'mystheia') ?? articles[0];

  return (
    <>
      <Breadcrumbs trail={[{ label: 'Overview' }]} />
      <div className="content">
        <section className="home-hero" aria-labelledby="home-title">
          <div className="eyebrow">AN ENCYCLOPEDIA OF A WORLD YET TO BE DISCOVERED</div>
          <h1 id="home-title">LEGACY OF<br />MYSTHEIA</h1>
          <p>A living archive of peoples, places, histories, Arts, and mysteries. Explore the world through interconnected encyclopedia entries.</p>
          {start && <Link className="btn btn-gold" to={articlePath(start.slug)}>Begin with Mystheia <ArrowRight size={16} aria-hidden="true" /></Link>}
          {archive.map && <Link className="btn btn-ghost" to="/map"><MapIcon size={16} aria-hidden="true" /> Explore the map</Link>}
        </section>

        {articles.length === 0 && (
          <div className="empty-state"><h2>The archive is being prepared</h2><p>No entries have been published yet. Check back soon.</p></div>
        )}

        <div className="eyebrow">BROWSE BY SUBJECT</div>
        <h2 className="section-title" style={{ marginTop: 6 }}>Discover the archive</h2>
        <p className="lede">Choose a subject to begin. Every entry connects to the wider world.</p>
        <ul className="card-grid">
          {categories.map((c) => (
            <li key={c.id}>
              <Link className="card" to={categoryPath(c.id)}>
                <span className="kind"><CategoryIcon name={c.icon} size={15} /> {articlesInCategory(c.id).length} entries</span>
                <strong>{c.title}</strong>
                <p>{c.description}</p>
              </Link>
            </li>
          ))}
          {archive.map && (
            <li>
              <Link className="card" to="/map">
                <span className="kind"><MapIcon size={15} aria-hidden="true" /> Schematic</span>
                <strong>World Map</strong>
                <p>Explore the regions of Mystheia visually, or as a list.</p>
              </Link>
            </li>
          )}
        </ul>

        {featured.length > 0 && (
          <>
            <h2 className="section-title">Featured entries</h2>
            <ArticleCardGrid items={featured} />
          </>
        )}

        <h2 className="section-title">Recently added</h2>
        <ArticleCardGrid items={recent} />

        <h2 className="section-title">How to read canon labels</h2>
        <p className="lede">Lore is still being established. Each entry and section says how settled it is, in words as well as colour.</p>
        <ul className="legend">
          {canonPresent.map((c) => (
            <li key={c}><CanonBadge status={c} /><br />{canonHelp(c)}</li>
          ))}
        </ul>
      </div>
    </>
  );
}
