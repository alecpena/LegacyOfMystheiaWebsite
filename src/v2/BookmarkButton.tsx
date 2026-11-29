import { Bookmark, BookmarkCheck } from 'lucide-react';
import { isBookmarked } from '../data/readerState';
import { reader, useReader } from './reader';

/** Save / unsave an entry. Kept in this browser only (see the Journey page). */
export function BookmarkButton({ id, title }: { id: string; title: string }) {
  const saved = isBookmarked(useReader(), id);
  const Icon = saved ? BookmarkCheck : Bookmark;
  return (
    <button type="button" className={`v2-save${saved ? ' on' : ''}`} aria-pressed={saved} onClick={() => reader.toggleBookmark(id)}>
      <Icon size={14} aria-hidden="true" />
      <span>{saved ? 'Saved' : 'Save'}</span>
      <span className="sr-only"> {saved ? 'to' : 'to your'} journey: {title}</span>
    </button>
  );
}
