import { describe, expect, it } from 'vitest';
import { concentrationOf, connectionsOf, layoutGraph, neighbours, peoplesOf, placesOf, presentationOf, stateTiles, visibleBlocks, withoutLeadingSummary } from '../src/v2/model';
import type { Article } from '../src/types/article';

const make = (over: Partial<Article> & Pick<Article, 'id' | 'title'>): Article => ({
  slug: over.id, type: 'Region', category: 'world', subcategory: 'regions', summary: 'S.', aliases: [], tags: [],
  publicationStatus: 'published', canonStatus: 'established', spoilerLevel: 'none', heroImage: null,
  infobox: [], sections: [], relatedEntryIds: [], relationships: [], updatedAt: null, ...over,
});

const humans = make({ id: 'humans', title: 'Humans', category: 'peoples', subcategory: 'peoples', type: 'People' });
const diamachs = make({ id: 'diamachs', title: 'Diamachs', category: 'peoples', subcategory: 'peoples', type: 'People' });
const states = make({ id: 'sovereign-states', title: 'The Sovereign States', subcategory: 'territories', type: 'Political entities',
  sections: [{ id: 's', heading: 'The seven states', blocks: [{ type: 'list', items: [
    '**Bellacorte**{{classic| (Venice & Genoa)}}: coastal, the strongest navy.',
    '**Medovia**{{classic| (Kievan Rus\' & Poland; from Slavic *med*, “honey”)}}: neutral breadbasket.',
    '**The Diamach Republic.** Described in [[diamach-republic|its own article]].',
  ] }] }] });
const sovereigns = make({ id: 'sovereigns', title: 'Sovereigns', category: 'factions', subcategory: 'identities', type: 'Regional identity' });
const conc = make({ id: 'ambrosial-concentrations', title: 'Sources and Concentrations of Ambrosia', category: 'arts', subcategory: 'ambrosial',
  sections: [{ id: 'c', heading: 'Four', blocks: [{ type: 'table', head: ['Site', 'Kind', 'Notes'], rows: [
    ['World Tree of the East', 'Eastern forests', 'A vast living center.'],
    ['Aurora Mountain of the South', 'Rocky peak', 'Highest point in Mystheia.{{classic| Mechanism unspecified.}}'],
  ] }] }] });
const south = make({ id: 'flourishing-south', title: 'The Flourishing South', summary: 'Home to seven states.',
  infobox: [{ label: 'Predominant people', value: '[[humans|Humans]]' }, { label: 'Notable minority', value: '[[diamachs|Diamachs]]' }, { label: 'Ambrosial concentration', value: 'Aurora Mountain' }],
  relationships: [{ type: 'inhabited_by', target: 'humans' }, { type: 'inhabited_by', target: 'diamachs' }, { type: 'part_of', target: 'mystheia' }],
  relatedEntryIds: ['sovereign-states', 'sovereigns', 'humans', 'ambrosial-concentrations', 'mystheia', 'missing-entry'] });
const mystheia = make({ id: 'mystheia', title: 'Mystheia', subcategory: 'island', type: 'Landmass' });
const all = [humans, diamachs, states, sovereigns, conc, south, mystheia];
const get = (id: string) => all.find((a) => a.id === id);

describe('V2 region model', () => {
  it('labels peoples by the infobox row that names them', () => {
    expect(peoplesOf(south, get).map((p) => [p.article.id, p.role])).toEqual([['humans', 'Predominant people'], ['diamachs', 'Notable minority']]);
  });

  it('lists states and institutions, not peoples or the island, territories first', () => {
    expect(placesOf(south, get, ['humans']).map((a) => a.id)).toEqual(['sovereign-states', 'sovereigns']);
    expect(placesOf(south, get, ['sovereign-states']).map((a) => a.id)).toEqual(['sovereigns']);
  });

  it('reads the concentration description from the table, hiding Classic-only text for the public view', () => {
    const c = concentrationOf(south, get)!;
    expect(c).toMatchObject({ name: 'Aurora Mountain', kind: 'Rocky peak' });
    expect(c.note).toContain('{{classic|'); // raw; the renderer decides
  });

  it('builds state tiles without the real-world analogies for the public audience, with them for Classic', () => {
    const pub = stateTiles(states, 'public');
    expect(pub[0]).toEqual({ name: 'Bellacorte', text: 'coastal, the strongest navy.' });
    expect(pub[1].text).toBe('neutral breadbasket.');
    expect(JSON.stringify(pub)).not.toMatch(/Venice|Kievan|Slavic/);
    expect(stateTiles(states, 'classic')[0].text).toMatch(/Venice & Genoa/);
  });

  it('does not repeat the summary in the overview', () => {
    const raw = 'Home to seven states. Rivalries persist. Another note.';
    expect(withoutLeadingSummary(raw, 'Home to seven states.')).toBe('Rivalries persist. Another note.');
    expect(withoutLeadingSummary('Home to seven states.', 'Home to seven states.')).toBe('');
    expect(withoutLeadingSummary('Something else entirely.', 'Home to seven states.')).toBe('Something else entirely.');
    expect(withoutLeadingSummary('Home to [[sovereign-states|Sovereign States]]. More.', 'Home to Sovereign States.')).toBe('More.');
  });

  it('builds de-duplicated connections, typed relationships first, skipping missing entries', () => {
    const conns = connectionsOf(south, get);
    expect(conns.map((c) => c.article.id)).toEqual(['humans', 'diamachs', 'mystheia', 'sovereign-states', 'sovereigns', 'ambrosial-concentrations']);
    expect(conns.find((c) => c.article.id === 'humans')!.label).toBe('Inhabited by');
    expect(conns.find((c) => c.article.id === 'sovereigns')!.label).toBe('Regional identity');
    const withRegion = connectionsOf({ ...mystheia, relatedEntryIds: ['flourishing-south'] }, (id) => (id === 'flourishing-south' ? south : undefined));
    expect(withRegion[0].label).toBe('Regions');
    expect(connectionsOf(south, get, 3)).toHaveLength(3);
  });

  it('lays graph nodes out inside the canvas', () => {
    const nodes = layoutGraph(connectionsOf(south, get));
    expect(nodes).toHaveLength(6);
    for (const n of nodes) {
      expect(n.x - n.w / 2).toBeGreaterThanOrEqual(0);
      expect(n.x + n.w / 2).toBeLessThanOrEqual(900);
      expect(n.y).toBeGreaterThan(20);
      expect(n.y).toBeLessThan(410);
    }
  });

  it('hides Classic-only blocks from the public audience', () => {
    const blocks = [{ type: 'paragraph' as const, text: 'a' }, { type: 'paragraph' as const, text: 'b', audience: 'classic' as const }];
    expect(visibleBlocks(blocks, 'public')).toHaveLength(1);
    expect(visibleBlocks(blocks, 'classic')).toHaveLength(2);
  });

  it('prefers the article\'s own presentation over V2 defaults', () => {
    expect(presentationOf(south)).toEqual({ tone: 'south', art: 'sun' });
    expect(presentationOf({ ...south, presentation: { tone: 'north', placeholderArt: 'peaks' } })).toEqual({ tone: 'north', art: 'peaks' });
    expect(presentationOf(humans)).toEqual({ tone: 'central', art: 'none' });
  });

  it('gives previous/next only among shipped regions', () => {
    const west = make({ id: 'unforgiving-west', title: 'The Unforgiving West' });
    const list = [south, west];
    const g = (id: string) => list.find((a) => a.id === id);
    expect(neighbours('flourishing-south', g)).toEqual({ prev: west, next: west });
    expect(neighbours('flourishing-south', () => undefined)).toEqual({});
    expect(neighbours('flourishing-south', (id) => (id === 'flourishing-south' ? south : undefined))).toEqual({});
  });
});
