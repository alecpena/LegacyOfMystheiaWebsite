import { useParams } from 'react-router-dom';
import { articleById } from '../data/archive';
import { usePageTitle } from '../app/usePageTitle';
import { FACTION_IDS, PEOPLE_IDS } from '../v2/config';
import { siblingsOf } from '../v2/model';
import { EntryView } from './V2EntryView';
import { V2NotFoundPage } from './V2NotFoundPage';

const get = (id: string) => articleById.get(id);

const KIND = {
  peoples: { ids: PEOPLE_IDS, label: 'Peoples', noun: 'people', index: '/v2/peoples', siblingTitle: 'Other peoples of Mystheia' },
  factions: { ids: FACTION_IDS, label: 'Factions', noun: 'faction', index: '/v2/factions', siblingTitle: 'Other factions and organizations' },
} as const;

/** Profile page for a people or a faction (see EntryView for the layout). */
export function V2ProfilePage({ kind }: { kind: keyof typeof KIND }) {
  const { slug } = useParams();
  const cfg = KIND[kind];
  const entry = slug && (cfg.ids as readonly string[]).includes(slug) ? get(slug) : undefined;
  usePageTitle(entry?.title);
  if (!entry) return <V2NotFoundPage what={cfg.noun} />;
  return (
    <EntryView
      entry={entry}
      crumbs={[{ label: cfg.label, to: cfg.index }, { label: entry.title }]}
      imageKind={kind}
      siblings={siblingsOf(entry.id, get)}
      siblingsTitle={cfg.siblingTitle}
    />
  );
}
