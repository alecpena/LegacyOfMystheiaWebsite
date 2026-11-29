import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, List, Route } from 'lucide-react';
import { InlineText } from '../components/articles/InlineText';
import { articleById } from '../data/archive';
import { useUI } from '../data/audience';
import { linkedIds } from './model';

export interface TimelineItem { title: string; text: string }

/**
 * An ordered outline as a walk-through: a rail of numbered stages, the selected stage's text below, previous/next,
 * arrow-key navigation, and the entries each stage mentions as quick links. The outline is ordered, not dated,
 * so nothing here implies dates. "All stages" shows the plain list.
 */
export function TimelineWalk({ items }: { items: TimelineItem[] }) {
  const { hrefFor } = useUI();
  const [i, setI] = useState(0);
  const [asList, setAsList] = useState(false);
  const railRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();
  const last = items.length - 1;

  // Keep the selected stage in view on a narrow, scrolling rail without moving the page.
  useEffect(() => {
    const rail = railRef.current; const tab = tabRefs.current[i];
    if (!rail || !tab) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    rail.scrollTo({ left: tab.offsetLeft - rail.clientWidth / 2 + tab.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
  }, [i]);

  if (items.length < 2) return <ol className="v2-timeline">{items.map((t, j) => <li key={j}><strong>{t.title}</strong><p><InlineText text={t.text} /></p></li>)}</ol>;

  const go = (n: number, focus = false) => {
    const next = Math.max(0, Math.min(last, n));
    setI(next);
    if (focus) tabRefs.current[next]?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); go(i + 1, true); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go(i - 1, true); }
    else if (e.key === 'Home') { e.preventDefault(); go(0, true); }
    else if (e.key === 'End') { e.preventDefault(); go(last, true); }
  };

  const toggle = (
    <button type="button" className="v2-tw-toggle" aria-pressed={asList} onClick={() => setAsList((v) => !v)}>
      {asList ? <Route size={14} aria-hidden="true" /> : <List size={14} aria-hidden="true" />}
      {asList ? 'Walk through the stages' : 'Show all stages'}
    </button>
  );

  if (asList) {
    return (
      <div className="v2-tw">
        <div className="v2-tw-bar">{toggle}</div>
        <ol className="v2-timeline">{items.map((t, j) => <li key={j}><strong>{t.title}</strong><p><InlineText text={t.text} /></p></li>)}</ol>
      </div>
    );
  }

  const item = items[i];
  const related = linkedIds(item.text)
    .map((id) => articleById.get(id))
    .filter((a): a is NonNullable<typeof a> => !!a && !!hrefFor(a));

  return (
    <div className="v2-tw" style={{ ['--tw-pct' as string]: `${(i / last) * 100}%` }}>
      <div className="v2-tw-bar">
        <span className="v2-tw-count" aria-live="polite">Stage {i + 1} of {items.length}</span>
        {toggle}
      </div>
      <div className="v2-tw-rail" ref={railRef}>
        <div className="v2-tw-track" role="tablist" aria-label="Stages, in order" onKeyDown={onKeyDown}>
          <span className="v2-tw-line" aria-hidden="true"><span /></span>
          {items.map((t, j) => (
            <button
              key={j}
              ref={(el) => { tabRefs.current[j] = el; }}
              id={`${base}-t${j}`}
              type="button"
              role="tab"
              aria-selected={j === i}
              aria-controls={`${base}-p`}
              tabIndex={j === i ? 0 : -1}
              className={`v2-tw-node${j <= i ? ' passed' : ''}`}
              onClick={() => go(j)}
            >
              <span className="v2-tw-dot" aria-hidden="true">{j + 1}</span>
              <span className="v2-tw-name">{t.title}</span>
            </button>
          ))}
        </div>
      </div>
      <div id={`${base}-p`} role="tabpanel" aria-labelledby={`${base}-t${i}`} className="v2-tw-panel" tabIndex={0}>
        <h3>{item.title}</h3>
        <p><InlineText text={item.text} /></p>
        {related.length > 0 && (
          <p className="v2-tw-related"><span>Mentioned here</span>{related.map((a) => <Link key={a.id} className="v2-chip" to={hrefFor(a)!}>{a.title}</Link>)}</p>
        )}
      </div>
      <div className="v2-tw-nav">
        <button type="button" className="v2-btn ghost" onClick={() => go(i - 1)} disabled={i === 0}><ArrowLeft size={14} aria-hidden="true" /> {i > 0 ? items[i - 1].title : 'Previous'}</button>
        <button type="button" className="v2-btn ghost" onClick={() => go(i + 1)} disabled={i === last}>{i < last ? items[i + 1].title : 'Next'} <ArrowRight size={14} aria-hidden="true" /></button>
      </div>
    </div>
  );
}
