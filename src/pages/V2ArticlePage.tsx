import { Navigate, useParams } from 'react-router-dom';
import { articleById, articles, categories } from '../data/archive';
import { usePageTitle } from '../app/usePageTitle';
import { CATEGORY_HUBS, isFactionId, isPeopleId, isRegionId, v2PathFor } from '../v2/config';
import { categorySiblings } from '../v2/model';
import { EntryView } from './V2EntryView';
import { V2NotFoundPage } from './V2NotFoundPage';

/**
 * General V2 reader: every entry that has no dedicated page (the arts, cosmology, history, the world overview and
 * the overview entries). Regions, peoples and factions are redirected to their own pages so each entry has one address.
 */
export function V2ArticlePage() {
  const { slug } = useParams();
  const entry = slug ? articleById.get(slug) : undefined;
  usePageTitle(entry?.title);
  if (!entry) return <V2NotFoundPage what="entry" />;
  if (isRegionId(entry.id) || isPeopleId(entry.id) || isFactionId(entry.id)) return <Navigate to={v2PathFor(entry)} replace />;

  const category = categories.find((c) => c.id === entry.category);
  const hub = CATEGORY_HUBS[entry.category];
  return (
    <EntryView
      entry={entry}
      eyebrow={`${category?.title ?? entry.category} · ${entry.type}`}
      crumbs={[...(hub ? [{ label: hub.label, to: hub.href }] : []), { label: entry.title }]}
      imageKind="articles"
      siblings={categorySiblings(entry, articles)}
      siblingsTitle={`More in ${category?.title ?? 'this subject'}`}
    />
  );
}
