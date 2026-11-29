// Pure glossary planning. For one page, decides which plain-text mention of which lore term gets a preview card:
// the first one, unless the page already links to that term earlier, is the term's own page, or the term has no page.
// No React and no dataset imports; the page supplies what it renders.

import { parseInline, type InlineNode } from '../data/inline';
import type { Block } from '../types/article';

export interface GlossaryEntry { id: string; forms: string[] }

/** Markup string -> ids of the terms to decorate (first plain-text mention) inside it. */
export type GlossaryPlan = ReadonlyMap<string, readonly string[]>;
export const NO_GLOSSARY: GlossaryPlan = new Map();

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const formRegex = (forms: string[]) =>
  new RegExp(`(?<![A-Za-z0-9])(${[...forms].sort((a, b) => b.length - a.length).map(escapeRe).join('|')})(?![A-Za-z0-9])`);

/** Every string of a block that is rendered as inline markup, in reading order. */
export function blockStrings(block: Block): string[] {
  switch (block.type) {
    case 'paragraph': case 'quote': case 'callout': return [block.text];
    case 'list': return block.items;
    case 'table': return block.rows.flat();
    case 'timeline': return block.items.map((i) => i.text);
    case 'steps': return [...block.items.map((i) => i.text), ...(block.note ? [block.note] : [])];
    default: return [];
  }
}

/** Plain-text nodes and links of a markup string in reading order, leaving out Classic-only spans. */
function flatten(nodes: InlineNode[], out: InlineNode[] = []): InlineNode[] {
  for (const n of nodes) {
    if (n.kind === 'text' || n.kind === 'link') out.push(n);
    else if (n.kind === 'bold' || n.kind === 'italic') flatten(n.children, out);
  }
  return out;
}

export function planGlossary(selfId: string | null, strings: string[], glossary: GlossaryEntry[], canLink: (id: string) => boolean): GlossaryPlan {
  const active = glossary.filter((g) => g.id !== selfId && canLink(g.id));
  const regexes = new Map(active.map((g) => [g.id, formRegex(g.forms)]));
  const done = new Set<string>();
  const plan = new Map<string, string[]>();
  for (const str of strings) {
    for (const node of flatten(parseInline(str))) {
      if (node.kind === 'link') { done.add(node.id); continue; }
      if (node.kind !== 'text') continue;
      for (const [id, re] of regexes) {
        if (done.has(id) || !re.test(node.value)) continue;
        done.add(id);
        plan.set(str, [...(plan.get(str) ?? []), id]);
      }
    }
  }
  return plan;
}

export type TermSegment = { text: string } | { text: string; term: string };

/** Splits one text node around the first mention of each of `ids` (not already used earlier in the same string). */
export function splitTerms(value: string, ids: readonly string[], used: Set<string>, glossary: GlossaryEntry[]): TermSegment[] {
  const spans: { start: number; end: number; term: string }[] = [];
  for (const id of ids) {
    if (used.has(id)) continue;
    const entry = glossary.find((g) => g.id === id);
    const m = entry ? formRegex(entry.forms).exec(value) : null;
    if (!m) continue;
    spans.push({ start: m.index, end: m.index + m[0].length, term: id });
  }
  spans.sort((a, b) => a.start - b.start);
  const out: TermSegment[] = [];
  let at = 0;
  for (const sp of spans) {
    if (sp.start < at) continue;
    used.add(sp.term);
    if (sp.start > at) out.push({ text: value.slice(at, sp.start) });
    out.push({ text: value.slice(sp.start, sp.end), term: sp.term });
    at = sp.end;
  }
  if (at < value.length) out.push({ text: value.slice(at) });
  return out.length ? out : [{ text: value }];
}
