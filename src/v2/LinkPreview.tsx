import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { CanonBadge } from '../components/common/CanonBadge';
import { categoryById } from '../data/archive';
import { plainText } from '../data/inline';
import { presentationOf } from './model';
import type { Article } from '../types/article';

// One shared preview card for every in-text article link. A module-level store (rather than per-link state)
// means only one card exists at a time, it can stay open while the pointer moves onto it, and Esc / scroll /
// navigation close it from one place.

interface Open { article: Article; el: HTMLElement }
let current: Open | null = null;
let showTimer: ReturnType<typeof setTimeout> | undefined;
let hideTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const PREVIEW_ID = 'v2-link-preview';

function set(next: Open | null): void {
  if (current?.el && current.el !== next?.el) current.el.removeAttribute('aria-describedby');
  current = next;
  next?.el.setAttribute('aria-describedby', PREVIEW_ID);
  listeners.forEach((l) => l());
}

export const previews = {
  show(article: Article, el: HTMLElement, delay = 280): void {
    clearTimeout(hideTimer);
    if (current?.el === el) return;
    clearTimeout(showTimer);
    showTimer = setTimeout(() => set({ article, el }), current ? 60 : delay);
  },
  hide(delay = 160): void {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => set(null), delay);
  },
  keep(): void { clearTimeout(hideTimer); },
  close(): void { clearTimeout(showTimer); clearTimeout(hideTimer); if (current) set(null); },
};

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const snapshot = () => current;

/** An in-text article link that shows a preview card on mouse hover and keyboard focus (not on touch). */
export function PreviewLink({ article, to, className, children }: { article: Article; to: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const el = () => ref.current as HTMLElement;
  return (
    <Link
      ref={ref}
      to={to}
      className={className}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') previews.show(article, el()); }}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') previews.hide(); }}
      onFocus={() => { if (el().matches(':focus-visible')) previews.show(article, el(), 120); }}
      onBlur={() => previews.hide(60)}
    >
      {children}
    </Link>
  );
}

const WIDTH = 320;
const GAP = 10;

/** Renders the shared preview card. Mounted once, in the V2 shell. */
export function LinkPreviewHost() {
  const open = useSyncExternalStore(subscribe, snapshot, () => null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; above: boolean } | null>(null);

  // Place the card under the link (or above it when there is no room), kept inside the viewport. While the link is
  // off screen (for instance during the smooth scroll that brings a keyboard-focused link into view) the card is
  // hidden, not closed, and appears as soon as the link is back; blur, mouse-leave and Esc still close it.
  const place = (): void => {
    if (!open || !cardRef.current) return;
    const r = open.el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) { setPos(null); return; }
    const h = cardRef.current.offsetHeight;
    const above = r.bottom + GAP + h > window.innerHeight && r.top - GAP - h > 0;
    const left = Math.min(Math.max(8, r.left + r.width / 2 - WIDTH / 2), window.innerWidth - WIDTH - 8);
    setPos({ left, top: above ? r.top - GAP - h : r.bottom + GAP, above });
  };

  useLayoutEffect(() => { if (!open) setPos(null); else place(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') previews.close(); };
    // Keyboard focus scrolls the link into view; the card follows it.
    let frame = 0;
    const follow = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(place); };
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', follow, { passive: true });
    window.addEventListener('resize', follow);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('keydown', onKey); window.removeEventListener('scroll', follow); window.removeEventListener('resize', follow); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null;
  const { article } = open;
  const { tone } = presentationOf(article);
  const summary = plainText(article.summary, 'public');
  return (
    <div
      ref={cardRef}
      id={PREVIEW_ID}
      role="tooltip"
      className={`v2-preview${pos ? ' ready' : ''}${pos?.above ? ' above' : ''}`}
      data-tone={tone}
      style={{ left: pos?.left ?? 0, top: pos?.top ?? 0, width: WIDTH }}
      onPointerEnter={() => previews.keep()}
      onPointerLeave={() => previews.hide()}
    >
      <span className="v2-kicker">{categoryById.get(article.category)?.title ?? article.category} · {article.type}</span>
      <strong>{article.title}</strong>
      <span className="v2-preview-sum">{summary.length > 230 ? `${summary.slice(0, 227).trimEnd()}…` : summary}</span>
      <span className="v2-preview-foot">{article.canonStatus !== 'established' && <CanonBadge status={article.canonStatus} />}<span className="v2-preview-open">Click to open</span></span>
    </div>
  );
}
