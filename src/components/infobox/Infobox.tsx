import { InlineText } from '../articles/InlineText';
import type { Article } from '../../types/article';

export function Infobox({ article }: { article: Article }) {
  if (article.infobox.length === 0) return null;
  return (
    <aside className="panel" aria-labelledby="infobox-title">
      <h2 id="infobox-title">At a glance</h2>
      <dl>
        {article.infobox.map((row) => (
          <div className="info-row" key={row.label}>
            <dt>{row.label}</dt>
            <dd><InlineText text={row.value} /></dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}
