import { useId } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { spoilerKey } from '../data/readerState';
import { reader, useReader } from './reader';
import type { SpoilerLevel } from '../types/article';

/**
 * Hides a section that may reveal plot details until the reader chooses to see it. While veiled the text is blurred,
 * inert and hidden from assistive technology (not merely covered), and the choice is remembered in this browser.
 * The section heading stays visible so contents links and anchors keep working.
 */
export function SpoilerVeil({ articleId, sectionId, level, title, children }: {
  articleId: string; sectionId: string; level: SpoilerLevel | undefined; title: string; children: React.ReactNode;
}) {
  const key = spoilerKey(articleId, sectionId);
  const revealed = useReader().revealed.includes(key);
  const bodyId = useId();
  if (!level || level === 'none') return <>{children}</>;

  if (revealed) {
    return (
      <div className="v2-veil open">
        <button type="button" className="v2-veil-hide" onClick={() => reader.setRevealed(key, false)}>
          <EyeOff size={13} aria-hidden="true" /> Hide spoilers again<span className="sr-only"> for {title}</span>
        </button>
        {children}
      </div>
    );
  }

  return (
    <div className="v2-veil">
      <div id={bodyId} className="v2-veil-body" aria-hidden="true" {...({ inert: '' } as object)}>{children}</div>
      <div className="v2-veil-cover">
        <p><EyeOff size={16} aria-hidden="true" /> This section contains {level} spoilers.</p>
        <button type="button" className="v2-btn ghost" aria-controls={bodyId} onClick={() => reader.setRevealed(key, true)}>
          <Eye size={14} aria-hidden="true" /> Reveal<span className="sr-only"> {title}</span>
        </button>
      </div>
    </div>
  );
}
