// Parser for the inline markup used in article text. Pure and framework-free so it can be tested.
// It never produces HTML: the renderer maps nodes to React elements, so article text cannot inject markup.

export type InlineNode =
  | { kind: 'text'; value: string }
  | { kind: 'bold'; children: InlineNode[] }
  | { kind: 'italic'; children: InlineNode[] }
  | { kind: 'link'; id: string; label: string }
  /** Content shown in V1 (Classic) only. */
  | { kind: 'classic'; children: InlineNode[] };

export type TextAudience = 'classic' | 'public';

const TOKEN = /\{\{classic\|([\s\S]*?)\}\}|\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]|\*\*([^*]+?)\*\*|\*([^*\s][^*]*?)\*/;

export function parseInline(text: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let rest = text;
  while (rest.length) {
    const m = TOKEN.exec(rest);
    if (!m) { nodes.push({ kind: 'text', value: rest }); break; }
    if (m.index > 0) nodes.push({ kind: 'text', value: rest.slice(0, m.index) });
    if (m[1] !== undefined) nodes.push({ kind: 'classic', children: parseInline(m[1]) });
    else if (m[2]) nodes.push({ kind: 'link', id: m[2], label: m[3] ?? m[2] });
    else if (m[4] !== undefined) nodes.push({ kind: 'bold', children: parseInline(m[4]) });
    else if (m[5] !== undefined) nodes.push({ kind: 'italic', children: parseInline(m[5]) });
    rest = rest.slice(m.index + m[0].length);
  }
  return nodes;
}

/** Removes (public) or unwraps (classic) {{classic|…}} spans. */
export function applyAudience(text: string, audience: TextAudience): string {
  return text.replace(/\{\{classic\|([\s\S]*?)\}\}/g, audience === 'public' ? '' : '$1');
}

/** Markup-free text, for search indexing and excerpts. Defaults to the Classic (everything) view. */
export function plainText(text: string, audience: TextAudience = 'classic'): string {
  return applyAudience(text, audience)
    .replace(/\[\[[a-z0-9-]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([a-z0-9-]+)\]\]/g, '$1')
    .replace(/\*\*([^*]+?)\*\*/g, '$1')
    .replace(/\*([^*\s][^*]*?)\*/g, '$1');
}

export function linkIds(text: string): string[] {
  return [...text.matchAll(/\[\[([a-z0-9-]+)(?:\|[^\]]+)?\]\]/g)].map((m) => m[1]);
}
