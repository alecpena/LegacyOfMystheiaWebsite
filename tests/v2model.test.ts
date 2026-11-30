import { describe, expect, it } from 'vitest';
import { categorySiblings, concentrationOf, connectionsOf, factionGroups, homeRegionsOf, layoutGraph, neighbours, peopleGroups, peoplesOf, placesOf, presentationOf, siblingsOf, stateTiles, visibleBlocks, withoutLeadingSummary } from '../src/v2/model';
import { v2PathFor } from '../src/v2/config';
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
    '**The Diamach Republic.** {{classic|Described in [[diamach-republic|its own article]].}}',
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
    expect(pub).toHaveLength(2); // the Diamach Republic tile has no public text, so it is omitted
    expect(JSON.stringify(pub)).not.toMatch(/Venice|Kievan|Slavic/);
    expect(stateTiles(states, 'classic')[0].text).toMatch(/Venice & Genoa/);
    expect(stateTiles(states, 'classic')).toHaveLength(3);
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
    const overview = make({ id: 'identities', title: 'Identities and Affiliations', category: 'factions', subcategory: 'identities', type: 'Overview' });
    expect(connectionsOf({ ...mystheia, relatedEntryIds: ['identities'] }, (id) => (id === 'identities' ? overview : undefined))[0].label).toBe('Overview');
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

describe('V2 peoples and factions', () => {
  const people = (id: string, title: string, rels: Article['relationships'] = []) => make({ id, title, category: 'peoples', subcategory: 'peoples', type: 'People', relationships: rels });
  const kalaia = people('kalaia', 'Kalaia');
  const arohani = people('arohani', 'Arohani');
  const wights = people('wights', 'Wights', [{ type: 'caused_by', target: 'requiemzirkel' }]);
  const infected = make({ id: 'infected', title: 'The Infected', category: 'peoples', subcategory: 'peoples', type: 'Condition' });
  const exalted = make({ id: 'exalted', title: 'The Exalted', category: 'factions', subcategory: 'groups', type: 'Order' });
  const draconoblesse = people('draconoblesse', 'Draconoblesse');
  const west = make({ id: 'unforgiving-west', title: 'The Unforgiving West',
    infobox: [{ label: 'Predominant people', value: '[[kalaia|Kalaia]]' }, { label: 'Notable minority', value: '[[arohani|Arohani]]' }],
    relationships: [{ type: 'inhabited_by', target: 'kalaia' }, { type: 'inhabited_by', target: 'arohani' }] });
  const humans2 = people('humans', 'Humans', [{ type: 'located_in', target: 'flourishing-south' }]);
  const freefolks = make({ id: 'freefolks', title: 'Freefolks', category: 'factions', subcategory: 'identities', relationships: [{ type: 'located_in', target: 'unforgiving-west' }] });
  const gnostics = make({ id: 'gnostics', title: 'Gnostics', category: 'factions', subcategory: 'groups' });
  const identities = make({ id: 'identities', title: 'Identities', category: 'factions', subcategory: 'identities', summary: 'Many identities at once.' });
  const world = [south, west, humans2, kalaia, arohani, wights, infected, draconoblesse, freefolks, gnostics, identities, diamachs];
  const g = (id: string) => world.find((a) => a.id === id);

  it('finds home regions from both directions, and none for unbound entries', () => {
    expect(homeRegionsOf(arohani, g).map((r) => r.id)).toEqual(['unforgiving-west']); // only the region names it
    expect(homeRegionsOf(humans2, g).map((r) => r.id)).toEqual(['flourishing-south']); // only it names the region
    expect(homeRegionsOf(freefolks, g).map((r) => r.id)).toEqual(['unforgiving-west']);
    expect(homeRegionsOf(wights, g)).toEqual([]);
    expect(homeRegionsOf(gnostics, g)).toEqual([]);
  });

  it('groups peoples by region with roles, then conditions and bloodlines', () => {
    const groups = peopleGroups(g);
    const westGroup = groups.find((x) => x.region?.id === 'unforgiving-west')!;
    expect(westGroup.entries.map((e) => [e.article.id, e.role])).toEqual([['kalaia', 'Predominant people'], ['arohani', 'Notable minority']]);
    // After the regions come the groups no region owns, with the card label the config gives each entry,
    // skipping entries that are not in the build (chasmics and cursed are missing here).
    const beyond = peopleGroups((id) => (id === 'exalted' ? exalted : g(id))).filter((x) => !x.region);
    expect(beyond.map((x) => [x.id, x.title])).toEqual([['exceptional', 'Exceptional beings'], ['afflictions', 'Afflictions']]);
    expect(beyond[0].entries.map((e) => [e.article.id, e.role])).toEqual([['exalted', 'Order'], ['draconoblesse', 'People and bloodline']]);
    expect(beyond[1].entries.map((e) => [e.article.id, e.role])).toEqual([['wights', 'Condition'], ['infected', 'Condition']]);
    expect(peopleGroups(g).at(-1)!.id).toBe('afflictions');
    const all = groups.flatMap((x) => x.entries.map((e) => e.article.id));
    expect(new Set(all).size).toBe(all.length); // nobody listed twice
  });

  it('groups factions, taking the lede from the overview entry and skipping empty groups', () => {
    const groups = factionGroups(g);
    expect(groups.map((x) => x.id)).toEqual(['identities', 'groups']);
    expect(groups[0].lede).toBe('Many identities at once.');
    expect(groups[1].entries.map((a) => a.id)).toEqual(['gnostics']);
  });

  it('lists siblings in the same V2 list, excluding the entry itself', () => {
    // PEOPLE_IDS order, minus the entry itself and anything not shipped
    expect(siblingsOf('kalaia', g).map((a) => a.id)).toEqual(['humans', 'diamachs', 'arohani', 'wights', 'infected', 'draconoblesse']);
    expect(siblingsOf('freefolks', g).map((a) => a.id)).toEqual(['gnostics']);
  });

  it('routes every entry to a V2 page: dedicated ones for regions, peoples and factions, the reader for the rest', () => {
    expect(v2PathFor({ id: 'flourishing-south', slug: 'flourishing-south' })).toBe('/v2/regions/flourishing-south');
    expect(v2PathFor({ id: 'kalaia', slug: 'kalaia' })).toBe('/v2/peoples/kalaia');
    expect(v2PathFor({ id: 'gnostics', slug: 'gnostics' })).toBe('/v2/factions/gnostics');
    expect(v2PathFor({ id: 'ambrosia', slug: 'ambrosia' })).toBe('/v2/article/ambrosia');
    expect(v2PathFor({ id: 'identities', slug: 'identities' })).toBe('/v2/article/identities');
  });

  it('lists other entries of the same subject for the reader, excluding the entry itself, capped', () => {
    const arts = ['a', 'b', 'c', 'd'].map((id) => make({ id, title: id.toUpperCase(), category: 'arts' }));
    const other = make({ id: 'z', title: 'Z', category: 'cosmology' });
    expect(categorySiblings(arts[0], [...arts, other]).map((a) => a.id)).toEqual(['b', 'c', 'd']);
    expect(categorySiblings(arts[0], [...arts, other], 2).map((a) => a.id)).toEqual(['b', 'c']);
  });
});

import { agesOf, outlineOf } from '../src/v2/history';
describe('history hub helpers', () => {
  const hist = make({ id: 'history-of-mystheia', title: 'History', category: 'history', subcategory: 'overview', sections: [
    { id: 'a', heading: 'Outline', blocks: [{ type: 'timeline', items: [{ title: 'One', text: 'First.' }, { title: 'Two', text: 'Second.' }] }] },
    { id: 'proposed-historical-periods', heading: 'Proposed historical periods', blocks: [{ type: 'paragraph', text: 'For organization only: Primordial Age, Age of the Exalted, Contemporary Age.' }] },
  ] });
  it('reads the outline and the ages from the overview article', () => {
    expect(outlineOf(hist).map((s) => s.title)).toEqual(['One', 'Two']);
    expect(agesOf(hist)?.names).toEqual(['Primordial Age', 'Age of the Exalted', 'Contemporary Age']);
    expect(agesOf(hist)?.intro).toBe('For organization only');
  });
  it('degrades to nothing when the article is missing or rewritten', () => {
    expect(outlineOf(undefined)).toEqual([]);
    expect(agesOf(undefined)).toBeNull();
    const prose = make({ id: 'x', title: 'X', sections: [{ id: 'proposed-historical-periods', heading: 'H', blocks: [{ type: 'paragraph', text: 'Note: one long sentence. And another.' }] }] });
    expect(agesOf(prose)).toBeNull();
  });
});

import { keyIdeasOf, stepsOf } from '../src/v2/history';
describe('history key ideas', () => {
  const art = make({ id: 'history-of-mystheia', title: 'H', canonStatus: 'provisional', sections: [
    { id: 'the-great-works', heading: 'The Great Works', canonStatus: 'provisional', blocks: [{ type: 'paragraph', text: 'Label for ancient installations.' }] },
    { id: 'ancient-is-not-inferior-or-superior', heading: 'Ancient is not inferior or superior', canonStatus: 'established', blocks: [{ type: 'paragraph', text: 'Capacity and precision are separate.' }] },
    { id: 'kalaia-history', heading: 'Kalaia history', blocks: [{ type: 'paragraph', text: 'Empire → collapse → warring clans → peace.' }] },
  ] });
  it('picks the sections in order with their status and arrow chains', () => {
    const k = keyIdeasOf(art);
    expect(k.map((x) => x.id)).toEqual(['the-great-works', 'ancient-is-not-inferior-or-superior', 'kalaia-history']);
    expect(k[1].canonStatus).toBe('established');
    expect(k[2].canonStatus).toBe('provisional');
    expect(k[2].steps).toEqual(['Empire', 'collapse', 'warring clans', 'peace']);
    expect(k[0].steps).toEqual([]);
  });
  it('skips missing sections and tolerates no article', () => {
    expect(keyIdeasOf(undefined)).toEqual([]);
    expect(keyIdeasOf({ ...art, sections: art.sections.slice(0, 1) }).length).toBe(1);
    expect(stepsOf('No arrows here.')).toEqual([]);
  });
});
