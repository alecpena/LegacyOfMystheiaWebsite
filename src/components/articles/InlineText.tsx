import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { articleById } from '../../data/archive';
import { parseInline, type InlineNode } from '../../data/inline';
import { useUI, type UIContextValue } from '../../data/audience';

function renderNodes(nodes: InlineNode[], ui: UIContextValue, keyPrefix = ''): React.ReactNode {
  return nodes.map((node, i) => {
    const key = `${keyPrefix}${i}`;
    switch (node.kind) {
      case 'text': return <Fragment key={key}>{node.value}</Fragment>;
      case 'bold': return <strong key={key}>{renderNodes(node.children, ui, `${key}.`)}</strong>;
      case 'italic': return <em key={key}>{renderNodes(node.children, ui, `${key}.`)}</em>;
      case 'classic':
        // V2 (public) hides Classic-only spans; V1 shows them as ordinary text.
        return ui.audience === 'classic' ? <Fragment key={key}>{renderNodes(node.children, ui, `${key}.`)}</Fragment> : null;
      case 'link': {
        // Links only render for articles that ship; anything else degrades to plain text,
        // so a reader can never be sent to (or learn about) an unpublished entry.
        const target = articleById.get(node.id);
        const href = target ? ui.hrefFor(target) : null;
        return href
          ? <Link key={key} className="article-link" to={href}>{node.label}</Link>
          : <Fragment key={key}>{node.label}</Fragment>;
      }
    }
  });
}

/** Renders inline article markup safely (never via dangerouslySetInnerHTML). */
export function InlineText({ text }: { text: string }) {
  const ui = useUI();
  return <>{renderNodes(parseInline(text), ui)}</>;
}
