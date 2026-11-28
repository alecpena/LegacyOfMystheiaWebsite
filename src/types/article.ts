export type PublicationStatus = 'draft' | 'review' | 'published' | 'archived';
export type CanonStatus = 'established' | 'provisional' | 'rumored' | 'unconfirmed' | 'deprecated';
export type SpoilerLevel = 'none' | 'minor' | 'major';

/**
 * Inline markup used inside any text field:
 *   **bold**   *italic*   [[article-id|label]]   (links use stable ids, never titles)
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
}

export type Block =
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

export interface ArticleSection {
  id: string;
  heading: string;
  canonStatus?: CanonStatus;
  spoilerLevel?: SpoilerLevel;
  blocks: Block[];
}

export type RelationshipType =
  | 'related_to' | 'located_in' | 'inhabited_by' | 'member_of' | 'founded_by' | 'practices'
  | 'uses' | 'part_of' | 'opposes' | 'appears_in' | 'occurred_at' | 'caused_by';

export interface Relationship {
  type: RelationshipType;
  target: string;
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

export interface MapRegion {
  id: string;
  label: string;
  articleId?: string;
  dashed?: boolean;
  tone: string;
  blurb: string;
  shape: { type: 'ellipse'; cx: number; cy: number; rx: number; ry: number };
}

export interface SchematicMap {
  title: string;
  notice: string;
  viewBox: [number, number, number, number];
  land: string;
  regions: MapRegion[];
}

export interface ArchivePayload {
  articles: Article[];
  categories: Category[];
  map: SchematicMap | null;
  build: { mode: 'public' | 'preview' | 'drafts'; withheld: number; generatedAt: string };
}
