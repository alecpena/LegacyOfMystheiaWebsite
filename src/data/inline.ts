// Parser for the inline markup used in article text. Pure and framework-free so it can be tested.
// It never produces HTML: the renderer maps nodes to React elements, so article text cannot inject markup.

export type InlineNode =
  | { kind: 'text'; value: string }
  | { kind: 'bold'; children: InlineNode[] }
  | { kind: 'italic'; children: InlineNode[] }
  | { kind: 'link'; id: string; label: string };

const TOKEN = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]|\*\*([^*]+?)\*\*|\*([^*\s][^*]*?)\*/;

export function parseInline(text: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let rest = text;
  while (rest.length) {
    const m = TOKEN.exec(rest);
    if (!m) { nodes.push({ kind: 'text', value: rest }); break; }
    if (m.index > 0) nodes.push({ kind: 'text', value: rest.slice(0, m.index) });
    if (m[1]) nodes.push({ kind: 'link', id: m[1], label: m[2] ?? m[1] });
    else if (m[3] !== undefined) nodes.push({ kind: 'bold', children: parseInline(m[3]) });
    else if (m[4] !== undefined) nodes.push({ kind: 'italic', children: parseInline(m[4]) });
    rest = rest.slice(m.index + m[0].length);
  }
  return nodes;
}

/** Markup-free text, for search indexing and excerpts. */
export function plainText(text: string): string {
  return text
    .replace(/\[\[[a-z0-9-]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([a-z0-9-]+)\]\]/g, '$1')
    .replace(/\*\*([^*]+?)\*\*/g, '$1')
    .replace(/\*([^*\s][^*]*?)\*/g, '$1');
}

export function linkIds(text: string): string[] {
  return [...text.matchAll(/\[\[([a-z0-9-]+)(?:\|[^\]]+)?\]\]/g)].map((m) => m[1]);
}
