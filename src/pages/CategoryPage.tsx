import { useParams } from 'react-router-dom';
import { Breadcrumbs } from '../components/navigation/Breadcrumbs';
import { ArticleCardGrid } from '../components/common/ArticleCard';
import { getCategory, groupBySubcategory } from '../data/articleRepository';
import { usePageTitle } from '../app/usePageTitle';
import { NotFoundPage } from './NotFoundPage';

export function CategoryPage() {
  const { id } = useParams();
  const category = id ? getCategory(id) : undefined;
  usePageTitle(category?.title);
  if (!category) return <NotFoundPage />;
  const groups = groupBySubcategory(category);

  return (
    <>
      <Breadcrumbs trail={[{ label: category.title }]} />
      <div className="content">
        <div className="eyebrow">Subject</div>
        <h1 className="h1">{category.title}</h1>
        <p className="summary">{category.description}</p>
        {groups.length === 0 ? (
          <div className="empty-state">
            <h2>No entries yet</h2>
            <p>This section is planned, but no canon-approved entries are published yet.</p>
          </div>
        ) : groups.length === 1 ? (
          <ArticleCardGrid items={groups[0].articles} />
        ) : (
          groups.map((g) => (
            <section key={g.id} aria-labelledby={`g-${g.id}`}>
              <h2 className="subgroup-title" id={`g-${g.id}`}>{g.title}</h2>
              <ArticleCardGrid items={g.articles} />
            </section>
          ))
        )}
      </div>
    </>
  );
}
