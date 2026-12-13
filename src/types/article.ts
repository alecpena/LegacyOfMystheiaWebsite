export type PublicationStatus = 'draft' | 'review' | 'published' | 'archived';
export type CanonStatus = 'established' | 'provisional' | 'rumored' | 'unconfirmed' | 'deprecated';
export type SpoilerLevel = 'none' | 'minor' | 'major';

/**
 * Which interface may show a piece of content. Omitted/'all' = every UI. 'classic' = V1 (compendium) only.
 * V2 (public-facing) hides 'classic' content. This is a presentation filter, not a security boundary:
 * both UIs ship from the same bundle, so never use it for unpublished or secret material.
 */
export type Audience = 'all' | 'classic';
export type Tone = 'south' | 'west' | 'east' | 'north' | 'central' | 'mist' | 'ambrosia' | 'nectar' | 'ichor' | 'nether' | 'syzygy';
export type PlaceholderArt = 'sun' | 'dunes' | 'tree' | 'peaks' | 'crossroads' | 'mist' | 'orbs' | 'rift' | 'none';

/**
 * Inline markup used inside any text field:
 *   **bold**   *italic*   [[article-id|label]]   (links use stable ids, never titles)
 *   {{classic|text}}   shown in V1 (Classic) only; V2 hides it
 */
export type InlineText = string;

export interface InfoboxRow {
  label: string;
  value: InlineText;
}

export interface ImageRef {
  src: string;
  alt: string;
  caption?: string;
  credit?: string;
}

type BlockVariant =
  | { type: 'paragraph'; text: InlineText }
  | { type: 'heading'; text: string }
  | { type: 'quote'; text: InlineText; cite?: string }
  | { type: 'list'; ordered?: boolean; items: InlineText[] }
  | { type: 'callout'; title?: string; tone?: 'note' | 'principle' | 'warning'; text: InlineText }
  | { type: 'table'; head: string[]; rows: InlineText[][] }
  | { type: 'timeline'; items: { title: string; text: InlineText }[] }
  | { type: 'steps'; title?: string; note?: InlineText; items: { label: string; text: InlineText }[] }
  | ({ type: 'image' } & ImageRef)
  | { type: 'gallery'; images: ImageRef[] }
  | { type: 'relatedEntries'; ids: string[] };

export type Block = BlockVariant & { audience?: Audience };

export interface ArticleSection {
  id: string;
  heading: string;
  canonStatus?: CanonStatus;
  spoilerLevel?: SpoilerLevel;
  audience?: Audience;
  blocks: Block[];
}

export type RelationshipType =
  | 'related_to' | 'located_in' | 'inhabited_by' | 'member_of' | 'founded_by' | 'practices'
  | 'uses' | 'part_of' | 'opposes' | 'appears_in' | 'occurred_at' | 'caused_by';

export interface Relationship {
  type: RelationshipType;
  target: string;
}

/** V2 presentation hints. Everything is optional; V2 falls back to its own defaults. */
export interface Presentation {
  tone?: Tone;
  /** Built-in placeholder illustration used until real art is supplied. */
  placeholderArt?: PlaceholderArt;
  tagline?: string;
  /** Real hero art. `mobileSrc` is an art-directed portrait crop. Alt text is required. */
  hero?: { src: string; alt: string; mobileSrc?: string };
  /** Tall card on the landing page (decorative, so no alt text). Falls back to `hero.mobileSrc`, then the built-in placeholder. */
  card?: { src: string };
  /** Right-hand image column on V2 profile pages: one 4:5 portrait and up to six 3:2 gallery images. */
  portrait?: ImageRef;
  gallery?: ImageRef[];
}

/** A structured, labelled fact (unlike an infobox row it has a stable id and its own canon status). */
export interface Facet {
  id: string;
  label: string;
  value?: string;
  items?: string[];
  detail?: InlineText;
  canonStatus?: CanonStatus;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  type: string;
  category: string;
  subcategory?: string;
  summary: string;
  aliases: string[];
  tags: string[];
  publicationStatus: PublicationStatus;
  canonStatus: CanonStatus;
  spoilerLevel: SpoilerLevel;
  featured?: boolean;
  /** True when canon currently supports only a brief entry; the page says so rather than padding. */
  stub?: boolean;
  heroImage: ImageRef | null;
  presentation?: Presentation;
  facets?: Facet[];
  infobox: InfoboxRow[];
  sections: ArticleSection[];
  relatedEntryIds: string[];
  relationships: Relationship[];
  updatedAt: string | null;
}

export interface Subcategory {
  id: string;
  title: string;
}

export interface Category {
  id: string;
  title: string;
  icon: string;
  description: string;
  subcategories: Subcategory[];
}

export type MapShape =
  | { type: 'polygon'; points: string }
  | { type: 'path'; d: string }
  | { type: 'circle'; cx: number; cy: number; r: number };

export interface MapRegion {
  id: string;
  label: string;
  articleId?: string;
  dashed?: boolean;
  tone: string;
  blurb: string;
  /** Drawn in array order and clipped to the land, so shapes may overshoot the coast. */
  shape: MapShape;
  /** The name on the map: lines, a short italic line, where it sits, and the point inside the region it refers to. */
  name: { lines: string[]; sub?: string; x: number; y: number; anchor: 'start' | 'middle' | 'end'; pin: [number, number]; leader?: boolean };
}

/** A named place drawn as a pin that appears once the map is zoomed in. Each one cites the article that says it exists. */
export interface MapLandmark {
  id: string;
  label: string;
  /** The article the pin opens. */
  articleId: string;
  /** The map region it lies in (a `MapRegion.id`), shown as a link in the panel. */
  regionId?: string;
  /** Position in map units (the same space as `viewBox`). */
  x: number;
  y: number;
  /** One or two sentences taken from the Compendium. Lore text: it ships only with its article. */
  blurb: string;
}

export interface SchematicMap {
  title: string;
  notice: string;
  viewBox: [number, number, number, number];
  /** Tighter crop around the island, used on phones and in small previews. Defaults to viewBox. */
  focus?: [number, number, number, number];
  /** Island outline (SVG path). */
  land: string;
  /** Optional extra area added to the region clip only (not the coast): fills where the colour-traced outline cut into the art, e.g. the snow-capped Aurora Mountain. */
  landPatch?: string;
  /** Optional approved artwork, in viewBox units; when set it replaces the flat land fill. File lives in public/. */
  artwork?: { src: string; alt: string; /** How far the map may zoom in (default 2.5). Raise it when sharper art is supplied. */ maxZoom?: number };
  /** Wider painting for the immersive map: the island plus the clouded lands beyond it. `viewBox` is in the same map units as the rest (it starts at negative x and y, because it reaches past the island's own box). */
  beyond?: { src: string; alt: string; viewBox: [number, number, number, number]; maxZoom?: number };
  regions: MapRegion[];
  /** Pins that appear when zoomed in. */
  landmarks?: MapLandmark[];
  /** Border layers, one SVG path per region (region ids of the four principal regions). Approximate: the Compendium gives no borders. */
  borders?: MapBorders;
}

export interface MapBorder { regionId: string; d: string }

export interface MapBorders {
  /** The accepted border of each region (open line). */
  peaceful?: MapBorder[];
  /** How far each region claims (closed outline). */
  claims?: MapBorder[];
  /** Land claimed beyond the peaceful border (closed shape, drawn striped in the claiming region's colour). */
  disputed?: MapBorder[];
}

/** Site-wide V2 settings (src/content/site.json). */
export interface SiteConfig {
  landingHero?: { src: string; alt: string; mobileSrc?: string };
  /** Optional crossfade slideshow for the landing hero; replaces landingHero when present. */
  landingSlides?: { src: string; alt: string; mobileSrc?: string }[];
}

export interface ArchivePayload {
  articles: Article[];
  site: SiteConfig;
  categories: Category[];
  map: SchematicMap | null;
  build: { mode: 'public' | 'preview' | 'drafts'; withheld: number; generatedAt: string };
}
