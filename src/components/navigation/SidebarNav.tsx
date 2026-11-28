import { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronRight, Home, Map as MapIcon, LibraryBig } from 'lucide-react';
import { archive, categories } from '../../data/archive';
import { articlesInCategory, getArticleBySlug } from '../../data/articleRepository';
import { articlePath, categoryPath } from '../../app/paths';
import { CategoryIcon } from '../common/CategoryIcon';

/** Expandable subject navigation. The category containing the current page opens automatically. */
export function SidebarNav() {
  const { pathname } = useLocation();

  const activeCategory = useMemo(() => {
    const art = pathname.startsWith('/article/') ? getArticleBySlug(pathname.slice('/article/'.length)) : undefined;
    if (art) return art.category;
    if (pathname.startsWith('/category/')) return pathname.slice('/category/'.length);
    return undefined;
  }, [pathname]);

  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set(activeCategory ? [activeCategory] : []));
  useEffect(() => {
    if (activeCategory) setOpenGroups((prev) => (prev.has(activeCategory) ? prev : new Set(prev).add(activeCategory)));
  }, [activeCategory]);

  const toggle = (id: string) =>
    setOpenGroups((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });

  return (
    <nav aria-label="Archive navigation">
      <div className="sidebar-label" id="explore-label">EXPLORE THE ARCHIVE</div>
      <div className="nav-top">
        <NavLink className="nav-link" to="/" end><Home size={16} aria-hidden="true" /> Overview</NavLink>
        {archive.map && <NavLink className="nav-link" to="/map"><MapIcon size={16} aria-hidden="true" /> World Map</NavLink>}
        <NavLink className="nav-link" to="/archive"><LibraryBig size={16} aria-hidden="true" /> Browse all entries</NavLink>
      </div>
      {categories.map((cat) => {
        const isOpen = openGroups.has(cat.id);
        const inCat = articlesInCategory(cat.id);
        return (
          <div key={cat.id}>
            <button
              type="button"
              className="nav-head"
              aria-expanded={isOpen}
              aria-controls={`nav-${cat.id}`}
              onClick={() => toggle(cat.id)}
            >
              <CategoryIcon name={cat.icon} size={16} />
              <span>{cat.title}</span>
              <ChevronRight className="chev" size={15} aria-hidden="true" />
            </button>
            {isOpen && (
              <div className="nav-sub" id={`nav-${cat.id}`}>
                <NavLink className="nav-item" to={categoryPath(cat.id)} end>All in {cat.title}</NavLink>
                {cat.subcategories.map((sub) => {
                  const items = inCat.filter((a) => a.subcategory === sub.id);
                  if (!items.length) return null;
                  return (
                    <div key={sub.id}>
                      <h3>{sub.title}</h3>
                      {items.map((a) => (
                        <NavLink key={a.id} className="nav-item" to={articlePath(a.slug)}>{a.title}</NavLink>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      <div className="sidebar-foot">WORLD · HISTORY · PEOPLES<br />KNOWLEDGE · COSMOLOGY</div>
    </nav>
  );
}
