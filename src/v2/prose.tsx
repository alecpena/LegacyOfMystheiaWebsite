import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { InlineText } from '../components/articles/InlineText';
import { CanonBadge } from '../components/common/CanonBadge';
import { useUI } from '../data/audience';
import { articleById } from '../data/archive';
import { presentationOf, visibleBlocks } from './model';
import type { Block } from '../types/article';

/** Renders article blocks in the V2 dark style. Classic-only blocks and spans are hidden for the public audience. */
export function ProseBlocks({ blocks }: { blocks: Block[] }) {
  const { audience, hrefFor } = useUI();
  return (
    <>
      {visibleBlocks(blocks, audience).map((block, i) => {
        switch (block.type) {
          case 'paragraph':
            return <p key={i}><InlineText text={block.text} /></p>;
          case 'heading':
            return <h3 key={i}>{block.text}</h3>;
          case 'quote':
            return <blockquote key={i} className="v2-quote"><InlineText text={block.text} />{block.cite && <footer>— {block.cite}</footer>}</blockquote>;
          case 'list': {
            const Tag = block.ordered ? 'ol' : 'ul';
            return <Tag key={i} className="v2-list">{block.items.map((item, j) => <li key={j}><InlineText text={item} /></li>)}</Tag>;
          }
          case 'callout':
            return (
              <aside key={i} className="v2-callout" data-tone={block.tone ?? 'note'}>
                {block.title && <span className="v2-callout-title">{block.title}</span>}
                <p><InlineText text={block.text} /></p>
              </aside>
            );
          case 'table':
            return (
              <div key={i} className="v2-tablewrap" role="region" aria-label="Table, scrollable" tabIndex={0}>
                <table className="v2-table">
                  <thead><tr>{block.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
                  <tbody>{block.rows.map((row, r) => (
                    <tr key={r}>{row.map((cell, c) => (c === 0 ? <th key={c} scope="row"><InlineText text={cell} /></th> : <td key={c}><InlineText text={cell} /></td>))}</tr>
                  ))}</tbody>
                </table>
              </div>
            );
          case 'timeline':
            return <ol key={i} className="v2-timeline">{block.items.map((t, j) => <li key={j}><strong>{t.title}</strong><p><InlineText text={t.text} /></p></li>)}</ol>;
          case 'steps':
            return (
              <figure key={i} className="v2-steps">
                {block.title && <figcaption>{block.title}</figcaption>}
                <ol>{block.items.map((s, j) => <li key={j}><strong>{s.label}</strong><span>{s.text}</span></li>)}</ol>
                {block.note && <p className="v2-steps-note"><InlineText text={block.note} /></p>}
              </figure>
            );
          case 'image':
            return <figure key={i} className="v2-figure"><img src={block.src} alt={block.alt} loading="lazy" />{block.caption && <figcaption>{block.caption}</figcaption>}</figure>;
          case 'gallery':
            return <div key={i} className="v2-gallery">{block.images.map((img) => <figure key={img.src} className="v2-figure"><img src={img.src} alt={img.alt} loading="lazy" />{img.caption && <figcaption>{img.caption}</figcaption>}</figure>)}</div>;
          case 'relatedEntries': {
            const items = block.ids.map((id) => articleById.get(id)).filter((a): a is NonNullable<typeof a> => !!a && !!hrefFor(a));
            return items.length ? (
              <ul key={i} className="v2-places">
                {items.map((a) => (
                  <li key={a.id}>
                    <Link className="v2-place" to={hrefFor(a)!} data-tone={presentationOf(a).tone}>
                      <span className="v2-kicker">{a.type}</span><strong>{a.title}</strong>
                      <span className="v2-place-sum"><InlineText text={a.summary} /></span>
                      <span className="v2-link">Read the entry <ArrowRight size={13} aria-hidden="true" /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null;
          }
        }
      })}
    </>
  );
}

export { CanonBadge };
