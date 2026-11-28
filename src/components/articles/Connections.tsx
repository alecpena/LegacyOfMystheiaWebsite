import { Link } from 'react-router-dom';
import { articlePath } from '../../app/paths';
import { groupedRelationships } from '../../data/articleRepository';
import { RELATIONSHIP_LABELS, RELATIONSHIP_ORDER } from '../../types/relationship';
import type { Article } from '../../types/article';

/** Relationship-driven "Connections" panel (plan §8: the relationship type drives the panels). */
export function Connections({ article }: { article: Article }) {
  const groups = groupedRelationships(article);
  if (groups.size === 0) return null;
  return (
    <aside className="panel connections" aria-labelledby="connections-title">
      <h2 id="connections-title">Connections</h2>
      {RELATIONSHIP_ORDER.filter((t) => groups.has(t)).map((type) => (
        <div key={type}>
          <h3>{RELATIONSHIP_LABELS[type]}</h3>
          <ul className="chips">
            {groups.get(type)!.map((target) => (
              <li key={target.id}><Link to={articlePath(target.slug)}>{target.title}</Link></li>
            ))}
          </ul>
        </div>
      ))}
    </aside>
  );
}
