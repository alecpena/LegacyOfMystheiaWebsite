// Conversion helpers for the one-time Compendium import.
// Inline markup used in article JSON:  **bold**   *italic*   [[article-id|label]]

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };

/** Compendium HTML fragment -> inline markup string (no raw HTML survives). */
export function htmlToInline(html) {
  let s = html
    .replace(/<\s*(b|strong)\s*>/gi, '**').replace(/<\s*\/\s*(b|strong)\s*>/gi, '**')
    .replace(/<\s*(i|em)\s*>/gi, '*').replace(/<\s*\/\s*(i|em)\s*>/gi, '*')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '');
  s = s.replace(/&(?:amp|lt|gt|quot|nbsp|#39);/g, (m) => ENTITIES[m]);
  return s.replace(/\s+/g, ' ').trim();
}

export function plainText(inline) {
  return inline
    .replace(/\[\[[a-z0-9-]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([a-z0-9-]+)\]\]/g, '$1')
    .replace(/\*\*?/g, '');
}

const SENTENCE_SPLIT = /(?<=[.!?])\s+(?=[A-Z“"(*\[]|v\d)/;

/**
 * Remove author-facing commentary from a paragraph. Conservative and fully logged:
 * every removal is returned so the editor can review it. Returns { text, removed[] }.
 */
export function cleanAuthorNotes(text) {
  const removed = [];
  let out = text;

  // Parenthetical cross-references to compendium sections / version notes.
  out = out.replace(/\s*\((?:see|See)\s[^)]*\)/g, (m) => { removed.push(m.trim()); return ''; });
  out = out.replace(/\s*\([^)]*\bv\d+\.\d+[^)]*\)/g, (m) => { removed.push(m.trim()); return ''; });

  // Terminology-changelog clauses: ", which replaced the earlier Nordheim label"
  out = out.replace(/,\s*which replaced the earlier [^)]*(?=\))/g, (m) => { removed.push(m.trim()); return ''; });

  const sentences = out.split(SENTENCE_SPLIT);
  const kept = [];
  for (let sentence of sentences) {
    const trimmed = sentence.trim();
    if (/^(?:\*\*)?Open:/.test(trimmed)) { removed.push(trimmed); continue; }
    if (/^See\s/.test(trimmed)) { removed.push(trimmed); continue; }
    if (/\breplaces the v\d+\.\d+\b/i.test(trimmed)) { removed.push(trimmed); continue; }
    // Terminology changelog / reserve notes are editorial history, not world facts.
    if (/\b(?:replaces|replaced)\s+the\s+earlier\b|\bearlier working term\b|\bheld in reserve\b|\bretired and held\b/i.test(trimmed)) { removed.push(trimmed); continue; }
    // Story-side sentences about the narrative scaffolding rather than the world.
    if (/\bnarrative hub\b/i.test(trimmed)) { removed.push(trimmed); continue; }
    // Short "X is/remains open." sentences state an authorial unknown; omit rather than display it.
    if (trimmed.length < 140 && /\b(?:is|are|remains?|remain)\s+(?:still\s+)?(?:open|undecided|undeveloped|unwritten|unfixed)\.?$/i.test(trimmed) && !/[;:]/.test(trimmed)) { removed.push(trimmed); continue; }
    if (/^Whether\b[^.]*\bopen\.?$/i.test(trimmed)) { removed.push(trimmed); continue; }
    if (/\bNaming Bible\b/i.test(trimmed) && /(?:since|in|are in|see)\s+(?:the\s+)?Naming Bible/i.test(trimmed)) { removed.push(trimmed); continue; }
    // "v7.4: Exalted are..." -> keep the content, drop the version prefix.
    const prefixed = trimmed.replace(/^v\d+\.\d+:\s*/i, '');
    if (prefixed !== trimmed) { removed.push(trimmed.slice(0, trimmed.length - prefixed.length).trim()); sentence = prefixed.charAt(0).toUpperCase() + prefixed.slice(1); }
    kept.push(sentence);
  }
  out = kept.join(' ');
  // "...peoplehood; see X for Y." leftovers
  out = out.replace(/[;,]\s*see\s[^.]*\./g, (m) => { removed.push(m.trim()); return '.'; });
  return { text: out.replace(/\s{2,}/g, ' ').trim(), removed };
}

/** Split "lead text **A** a text **B** b text" into { lead, items:[{label,text}] }. */
export function splitOnBold(inline) {
  const re = /\*\*([^*]+)\*\*/g;
  const marks = [...inline.matchAll(re)];
  if (marks.length === 0) return { lead: inline, items: [] };
  const lead = inline.slice(0, marks[0].index).trim();
  const items = marks.map((m, i) => {
    const end = i + 1 < marks.length ? marks[i + 1].index : inline.length;
    const body = inline.slice(m.index + m[0].length, end).replace(/^[\s:.;,—-]+/, '').replace(/[\s;]+$/, '').trim();
    return { label: m[1].trim().replace(/[.:]$/, ''), text: body };
  });
  return { lead, items };
}

// ---------------------------------------------------------------------------------------------
// Auto-linker: link the first meaningful occurrence of each known term per article.
// ---------------------------------------------------------------------------------------------

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Build a linker from [{ id, terms: [...] }]. Terms match case-sensitively on word boundaries,
 * longest first, never inside an existing [[link]], and at most once per target per article.
 */
export function createLinker(targets) {
  const termToId = new Map();
  for (const t of targets) for (const term of t.terms) termToId.set(term, t.id);
  const terms = [...termToId.keys()].sort((a, b) => b.length - a.length);
  const re = terms.length
    ? new RegExp(`(?<![\\w\\[|*])(${terms.map(escapeRe).join('|')})(?![\\w\\]|])`, 'gu')
    : null;

  return function linkArticle(selfId, texts) {
    // texts: string[] in reading order; returns new strings, linking first occurrences only.
    const used = new Set([selfId]);
    if (!re) return texts;
    return texts.map((text) => {
      // Never link inside existing [[...]] spans or inside **bold** lead-in labels.
      const parts = text.split(/(\[\[[^\]]*\]\]|\*\*[^*]+\*\*)/);
      return parts
        .map((part) => {
          if (part.startsWith('[[') || part.startsWith('**')) return part;
          return part.replace(re, (match) => {
            const id = termToId.get(match);
            if (!id || used.has(id)) return match;
            used.add(id);
            return `[[${id}|${match}]]`;
          });
        })
        .join('');
    });
  };
}

export function firstSentences(inline, maxLen = 230) {
  const plain = plainText(inline);
  const sentences = plain.split(SENTENCE_SPLIT);
  let out = sentences[0];
  for (let i = 1; i < sentences.length && (out + ' ' + sentences[i]).length <= maxLen; i++) out += ' ' + sentences[i];
  return out;
}
