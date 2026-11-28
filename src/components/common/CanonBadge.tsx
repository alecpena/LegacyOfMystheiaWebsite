import { BadgeCheck, Hourglass, Ear, CircleHelp, Archive, EyeOff } from 'lucide-react';
import type { CanonStatus, SpoilerLevel } from '../../types/article';

const CANON: Record<CanonStatus, { label: string; Icon: typeof BadgeCheck; help: string }> = {
  established: { label: 'Established', Icon: BadgeCheck, help: 'Confirmed canon.' },
  provisional: { label: 'Provisional', Icon: Hourglass, help: 'Likely, but still subject to revision.' },
  rumored: { label: 'Rumored', Icon: Ear, help: 'Presented in-world as rumor or uncertain information.' },
  unconfirmed: { label: 'Unconfirmed', Icon: CircleHelp, help: 'Not yet established.' },
  deprecated: { label: 'Deprecated', Icon: Archive, help: 'Superseded by newer canon.' },
};

export const CANON_ORDER: CanonStatus[] = ['established', 'provisional', 'rumored', 'unconfirmed', 'deprecated'];
export const canonHelp = (s: CanonStatus): string => CANON[s].help;
export const canonLabel = (s: CanonStatus): string => CANON[s].label;

/** Canon status is always conveyed by icon + text, never colour alone. */
export function CanonBadge({ status }: { status: CanonStatus }) {
  const { label, Icon, help } = CANON[status];
  return (
    <span className={`canon ${status}`} title={help}>
      <Icon size={13} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function SpoilerChip({ level }: { level: SpoilerLevel }) {
  if (level === 'none') return null;
  return (
    <span className="canon spoiler-chip" title="This part may reveal plot details.">
      <EyeOff size={13} aria-hidden="true" />
      <span>Spoiler: {level}</span>
    </span>
  );
}
