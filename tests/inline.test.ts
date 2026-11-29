import { describe, expect, it } from 'vitest';
import { applyAudience, linkIds, parseInline, plainText } from '../src/data/inline';

describe('inline markup', () => {
  it('parses links with and without labels', () => {
    expect(parseInline('See [[ambrosia|Ambrosia]] and [[nectar]].')).toEqual([
      { kind: 'text', value: 'See ' },
      { kind: 'link', id: 'ambrosia', label: 'Ambrosia' },
      { kind: 'text', value: ' and ' },
      { kind: 'link', id: 'nectar', label: 'nectar' },
      { kind: 'text', value: '.' },
    ]);
  });

  it('parses bold and italic, including nested links', () => {
    const nodes = parseInline('A **bold [[kalaia|Kalaia]]** and *italic* word');
    expect(nodes[1]).toEqual({ kind: 'bold', children: [{ kind: 'text', value: 'bold ' }, { kind: 'link', id: 'kalaia', label: 'Kalaia' }] });
    expect(nodes[3]).toEqual({ kind: 'italic', children: [{ kind: 'text', value: 'italic' }] });
  });

  it('leaves unmatched asterisks and raw HTML as inert text', () => {
    expect(parseInline('5 * 3 <script>alert(1)</script>')).toEqual([{ kind: 'text', value: '5 * 3 <script>alert(1)</script>' }]);
  });

  it('produces plain text and extracts link ids', () => {
    const s = 'The **[[exalted|Exalted]]** use *Lattices* [[latticecraft]].';
    expect(plainText(s)).toBe('The Exalted use Lattices latticecraft.');
    expect(linkIds(s)).toEqual(['exalted', 'latticecraft']);
  });

  it('parses Classic-only spans, including nested markup, and applies the audience', () => {
    const t = 'Bellacorte{{classic| (Venice & **Genoa**)}}: coastal.';
    expect(parseInline(t)[1]).toEqual({ kind: 'classic', children: [{ kind: 'text', value: ' (Venice & ' }, { kind: 'bold', children: [{ kind: 'text', value: 'Genoa' }] }, { kind: 'text', value: ')' }] });
    expect(plainText(t, 'public')).toBe('Bellacorte: coastal.');
    expect(plainText(t)).toBe('Bellacorte (Venice & Genoa): coastal.');
    expect(applyAudience(t, 'classic')).toBe('Bellacorte (Venice & **Genoa**): coastal.');
    expect(linkIds('{{classic|see [[ambrosia]]}}')).toEqual(['ambrosia']);
  });
});
