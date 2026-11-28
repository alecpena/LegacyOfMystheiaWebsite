import { InlineText } from './InlineText';
import { ArticleCardGrid } from '../common/ArticleCard';
import { articleById } from '../../data/archive';
import type { Block } from '../../types/article';

export function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'paragraph':
      return <p><InlineText text={block.text} /></p>;
    case 'heading':
      return <h3>{block.text}</h3>;
    case 'quote':
      return (
        <blockquote>
          <InlineText text={block.text} />
          {block.cite && <footer>— {block.cite}</footer>}
        </blockquote>
      );
    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul';
      return <Tag>{block.items.map((item, i) => <li key={i}><InlineText text={item} /></li>)}</Tag>;
    }
    case 'callout':
      return (
        <aside className="callout" data-tone={block.tone ?? 'note'}>
          {block.title && <span className="callout-title">{block.title}</span>}
          <p><InlineText text={block.text} /></p>
        </aside>
      );
    case 'table':
      return (
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Table, scrollable">
          <table>
            <thead><tr>{block.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (c === 0
                    ? <th key={c} scope="row"><InlineText text={cell} /></th>
                    : <td key={c}><InlineText text={cell} /></td>))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'timeline':
      return (
        <ol className="timeline">
          {block.items.map((item, i) => (
            <li key={i}><strong>{item.title}</strong><p><InlineText text={item.text} /></p></li>
          ))}
        </ol>
      );
    case 'steps':
      return (
        <figure className="steps">
          {block.title && <figcaption>{block.title}</figcaption>}
          <ol>
            {block.items.map((item, i) => (
              <li key={i}><strong>{item.label}</strong><span>{item.text}</span></li>
            ))}
          </ol>
          {block.note && <p className="note"><InlineText text={block.note} /></p>}
        </figure>
      );
    case 'image':
      return (
        <figure className="hero-image">
          <img src={block.src} alt={block.alt} loading="lazy" />
          {block.caption && <figcaption>{block.caption}</figcaption>}
        </figure>
      );
    case 'gallery':
      return (
        <div className="card-grid">
          {block.images.map((img) => (
            <figure key={img.src} className="hero-image"><img src={img.src} alt={img.alt} loading="lazy" />{img.caption && <figcaption>{img.caption}</figcaption>}</figure>
          ))}
        </div>
      );
    case 'relatedEntries': {
      const items = block.ids.map((id) => articleById.get(id)).filter((a): a is NonNullable<typeof a> => !!a);
      return items.length ? <ArticleCardGrid items={items} showCanon /> : null;
    }
  }
}
