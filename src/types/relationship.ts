import type { RelationshipType } from './article';

/** Reader-facing label for each relationship type, as it reads from the source article's point of view. */
export const RELATIONSHIP_LABELS: Record<RelationshipType, string> = {
  related_to: 'Related to',
  located_in: 'Located in',
  inhabited_by: 'Inhabited by',
  member_of: 'Member of',
  founded_by: 'Founded by',
  practices: 'Practices',
  uses: 'Uses',
  part_of: 'Part of',
  opposes: 'Opposes',
  appears_in: 'Appears in',
  occurred_at: 'Occurred at',
  caused_by: 'Caused by',
};

/** Order in which groups appear in the "Connections" panel. */
export const RELATIONSHIP_ORDER: RelationshipType[] = [
  'part_of', 'located_in', 'inhabited_by', 'member_of', 'practices', 'uses',
  'founded_by', 'caused_by', 'opposes', 'occurred_at', 'appears_in', 'related_to',
];
