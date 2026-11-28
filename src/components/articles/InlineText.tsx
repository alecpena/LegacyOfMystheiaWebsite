import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { articleById } from '../../data/archive';
import { parseInline, type InlineNode } from '../../data/inline';
import { articlePath } from '../../app/paths';

function renderNodes(nodes: InlineNode[], keyPrefix = ''): React.ReactNode {
  return nodes.map((node, i) => {
    const key = `${keyPrefix}${i}`;
    switch (node.kind) {
      case 'text': return <Fragment key={key}>{node.value}</Fragment>;
      case 'bold': return <strong key={key}>{renderNodes(node.children, `${key}.`)}</strong>;
      case 'italic': return <em key={key}>{renderNodes(node.children, `${key}.`)}</em>;
      case 'link': {
        // Links only render for articles that ship; anything else degrades to plain text,
        // so a reader can never be sent to (or learn about) an unpublished entry.
        const target = articleById.get(node.id);
        return target
          ? <Link key={key} className="article-link" to={articlePath(target.slug)}>{node.label}</Link>
          : <Fragment key={key}>{node.label}</Fragment>;
      }
    }
  });
}

/** Renders inline article markup safely (never via dangerouslySetInnerHTML). */
export function InlineText({ text }: { text: string }) {
  return <>{renderNodes(parseInline(text))}</>;
}
