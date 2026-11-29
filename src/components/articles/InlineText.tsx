import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { articleById } from '../../data/archive';
import { parseInline, type InlineNode } from '../../data/inline';
import { useUI, type UIContextValue } from '../../data/audience';
import { PreviewLink } from '../../v2/LinkPreview';
import { GLOSSARY } from '../../v2/config';
import { splitTerms } from '../../v2/glossary';
import { useGlossary } from '../../v2/glossaryContext';

/** Glossary terms to decorate in one markup string, and which of them this render has already used. */
interface Gloss { ids: readonly string[]; used: Set<string> }

function renderNodes(nodes: InlineNode[], ui: UIContextValue, gloss: Gloss | null, keyPrefix = ''): React.ReactNode {
  return nodes.map((node, i) => {
    const key = `${keyPrefix}${i}`;
    switch (node.kind) {
      case 'text': {
        if (!gloss || gloss.ids.length === 0) return <Fragment key={key}>{node.value}</Fragment>;
        return (
          <Fragment key={key}>
            {splitTerms(node.value, gloss.ids, gloss.used, GLOSSARY).map((seg, j) => {
              if (!('term' in seg)) return <Fragment key={j}>{seg.text}</Fragment>;
              const target = articleById.get(seg.term);
              const href = target ? ui.hrefFor(target) : null;
              return target && href
                ? <PreviewLink key={j} className="v2-term" to={href} article={target}>{seg.text}</PreviewLink>
                : <Fragment key={j}>{seg.text}</Fragment>;
            })}
          </Fragment>
        );
      }
      case 'bold': return <strong key={key}>{renderNodes(node.children, ui, gloss, `${key}.`)}</strong>;
      case 'italic': return <em key={key}>{renderNodes(node.children, ui, gloss, `${key}.`)}</em>;
      case 'classic':
        // V2 (public) hides Classic-only spans; V1 shows them as ordinary text.
        return ui.audience === 'classic' ? <Fragment key={key}>{renderNodes(node.children, ui, gloss, `${key}.`)}</Fragment> : null;
      case 'link': {
        // Links only render for articles that ship; anything else degrades to plain text,
        // so a reader can never be sent to (or learn about) an unpublished entry.
        const target = articleById.get(node.id);
        const href = target ? ui.hrefFor(target) : null;
        if (!href) return <Fragment key={key}>{node.label}</Fragment>;
        // V2 (public) shows a preview card on hover/focus; Classic keeps plain links.
        return target && ui.audience === 'public'
          ? <PreviewLink key={key} className="article-link" to={href} article={target}>{node.label}</PreviewLink>
          : <Link key={key} className="article-link" to={href}>{node.label}</Link>;
      }
    }
  });
}

/** Renders inline article markup safely (never via dangerouslySetInnerHTML). */
export function InlineText({ text }: { text: string }) {
  const ui = useUI();
  const ids = useGlossary().get(text);
  // Per-render state keeps the "first mention only" rule pure (safe under StrictMode double rendering).
  const gloss: Gloss | null = ui.audience === 'public' && ids ? { ids, used: new Set() } : null;
  return <>{renderNodes(parseInline(text), ui, gloss)}</>;
}
