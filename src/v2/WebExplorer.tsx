import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Crosshair } from 'lucide-react';
import { InlineText } from '../components/articles/InlineText';
import { CanonBadge } from '../components/common/CanonBadge';
import { articleById, articles, categories, categoryById } from '../data/archive';
import { useUI } from '../data/audience';
import { categoryColor } from './config';
import { buildEdgeIndex, connectionGroups, layoutWeb, neighbourhood, shorten, WEB_H, WEB_W } from './web';

const index = buildEdgeIndex(articles);
const get = (id: string) => articleById.get(id);
const R = { 0: 30, 1: 11, 2: 6.5 } as const;

/**
 * Explore how entries connect: the focused entry in the middle, its connections around it, optionally the
 * connections of those. Click (or Enter on) any dot to re-centre; filter by subject; the full list below is the
 * same information as text, with a Center button on every entry.
 */
export function WebExplorer({ focusId, onFocus }: { focusId: string; onFocus: (id: string) => void }) {
  const { hrefFor } = useUI();
  const [second, setSecond] = useState(true);
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [hot, setHot] = useState<string | null>(null);
  const [trail, setTrail] = useState<string[]>([]);
  const stageRef = useRef<HTMLDivElement>(null);

  const web = useMemo(() => neighbourhood(focusId, index, get, { second, hidden }), [focusId, second, hidden]);
  const placed = useMemo(() => layoutWeb(web.nodes), [web]);
  const groups = useMemo(() => connectionGroups(focusId, index, get), [focusId]);
  const focus = get(focusId);

  useEffect(() => { setTrail((t) => [focusId, ...t.filter((x) => x !== focusId)].slice(0, 6)); setHot(null); }, [focusId]);
  // On a narrow screen the graph scrolls sideways; keep the centre in view.
  useEffect(() => { const s = stageRef.current; if (s) s.scrollLeft = (s.scrollWidth - s.clientWidth) / 2; }, [focusId, second]);

  if (!focus) return null;

  const hotNode = hot ? web.nodes.find((n) => n.id === hot) : undefined;
  const near = new Set<string>(hotNode ? [hotNode.id, focusId, ...(hotNode.parent ? [hotNode.parent] : []), ...web.nodes.filter((n) => n.parent === hotNode.id).map((n) => n.id)] : []);
  const dim = (id: string) => hotNode && !near.has(id);
  const toggleCategory = (id: string) => setHidden((h) => { const n = new Set(h); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const open = hrefFor(focus);
  const place = (id: string) => placed.get(id)!;
  const anchorFor = (x: number) => (x > WEB_W / 2 + 40 ? 'start' : x < WEB_W / 2 - 40 ? 'end' : 'middle');
  const edgeNote = hotNode?.label ? { n: hotNode, a: place(hotNode.parent ?? focusId), b: place(hotNode.id) } : null;

  return (
    <div className="v2-web">
      <div className="v2-web-controls">
        <ul className="v2-web-filters" aria-label="Show subjects">
          {categories.map((c) => (
            <li key={c.id}>
              <button type="button" className="v2-web-filter" aria-pressed={!hidden.has(c.id)} onClick={() => toggleCategory(c.id)}>
                <i style={{ background: categoryColor(c.id) }} aria-hidden="true" />{c.title}
              </button>
            </li>
          ))}
        </ul>
        <label className="v2-web-toggle"><input type="checkbox" checked={second} onChange={(e) => setSecond(e.target.checked)} /> Show the next ring</label>
      </div>

      <div className="v2-web-grid">
        <div className="v2-web-stage" ref={stageRef}>
          <svg viewBox={`0 0 ${WEB_W} ${WEB_H}`} role="group" aria-label={`Web of connections around ${focus.title}. The same connections are listed below.`}>
            <g key={focusId} className="v2-web-layer">
              <g className="v2-web-links">
                {web.links.map((l) => {
                  const a = place(l.from), b = place(l.to);
                  const lit = !hotNode || l.from === hotNode.id || l.to === hotNode.id;
                  return <line key={`${l.from}-${l.to}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={lit ? 'lit' : 'dim'} />;
                })}
              </g>
              {edgeNote && <text className="v2-web-edge" x={(edgeNote.a.x + edgeNote.b.x) / 2} y={(edgeNote.a.y + edgeNote.b.y) / 2} textAnchor="middle">{hotNode!.label}</text>}
              {web.nodes.map((n) => {
                const p = place(n.id);
                const showLabel = n.depth <= 1 || (hotNode && near.has(n.id));
                const anchor = n.depth === 0 ? 'middle' : anchorFor(p.x);
                const dx = anchor === 'start' ? R[n.depth] + 7 : anchor === 'end' ? -(R[n.depth] + 7) : 0;
                const dy = anchor === 'middle' ? (p.y < WEB_H / 2 && n.depth !== 0 ? -(R[n.depth] + 8) : R[n.depth] + 17) : 4;
                // The label reads from the parent's side: "West: Inhabited by Kalaia".
                const parentTitle = n.parent ? (get(n.parent)?.title ?? '') : '';
                const label = `${parentTitle}: ${n.label} ${n.title}`;
                return (
                  <g
                    key={n.id}
                    className={`v2-web-node d${n.depth}${dim(n.id) ? ' dim' : ''}`}
                    transform={`translate(${p.x} ${p.y})`}
                    onClick={n.depth === 0 ? undefined : () => onFocus(n.id)}
                    onMouseEnter={() => setHot(n.id)}
                    onMouseLeave={() => setHot(null)}
                    onFocus={() => setHot(n.id)}
                    onBlur={() => setHot(null)}
                  >
                    {/* The dot is the control and carries the full accessible name; the visible (possibly shortened) label is decorative. */}
                    <circle
                      r={R[n.depth]}
                      fill={categoryColor(n.category)}
                      role={n.depth === 0 ? undefined : 'button'}
                      tabIndex={n.depth === 0 ? undefined : 0}
                      aria-label={n.depth === 0 ? undefined : `${label}. Center the web on ${n.title}.`}
                      onKeyDown={n.depth === 0 ? undefined : (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onFocus(n.id); } }}
                    />
                    {n.depth === 0 && <circle r={R[0] + 7} className="v2-web-halo" aria-hidden="true" />}
                    <title>{n.title}</title>
                    {showLabel && <text aria-hidden="true" x={dx} y={dy} textAnchor={anchor} className={n.depth === 0 ? 'c' : n.depth === 2 ? 's' : ''}>{shorten(n.title, n.depth === 0 ? 30 : n.depth === 2 ? 20 : 24)}</text>}
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
        <p className="v2-web-scrollhint">Drag sideways to see the whole web, or use the list below.</p>

        <aside className="v2-web-panel" aria-label="Centered entry">
          <span className="v2-kicker">{categoryById.get(focus.category)?.title} · {focus.type}</span>
          <h2>{focus.title}</h2>
          <p><InlineText text={focus.summary} /></p>
          <CanonBadge status={focus.canonStatus} />
          <p className="v2-web-actions">{open && <Link className="v2-btn" to={open}>Open entry <ArrowRight size={14} aria-hidden="true" /></Link>}</p>
          <p className="v2-web-hint" role="status" aria-live="polite">
            {hotNode && hotNode.depth > 0 ? `${get(hotNode.parent ?? focusId)?.title ?? focus.title}: ${hotNode.label?.toLowerCase()} ${hotNode.title}.` : `${web.nodes.length - 1} connection${web.nodes.length === 2 ? '' : 's'} shown${web.omitted > 0 ? `, ${web.omitted} more in the list` : ''}. Click a dot to move the web there.`}
          </p>
          {trail.length > 1 && (
            <div className="v2-web-trail"><span>Recently centered</span>
              {trail.filter((id) => id !== focusId).map((id) => <button key={id} type="button" className="v2-chip" onClick={() => onFocus(id)}>{get(id)?.title}</button>)}
            </div>
          )}
        </aside>
      </div>

      <section className="v2-web-list" aria-labelledby="web-list-h">
        <h2 id="web-list-h">Everything connected to {focus.title.replace(/^The /, 'the ')}</h2>
        {groups.length === 0 && <p className="v2-lede">This entry has no stated connections yet.</p>}
        {groups.map((g) => (
          <div key={g.label} className="v2-web-group">
            <h3>{g.label}</h3>
            <ul>
              {g.items.map((a) => (
                <li key={a.id}>
                  {hrefFor(a) ? <Link to={hrefFor(a)!}>{a.title}</Link> : <span>{a.title}</span>}
                  <button type="button" className="v2-web-center" onClick={() => onFocus(a.id)} aria-label={`Center the web on ${a.title}`}><Crosshair size={13} aria-hidden="true" /> Center</button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
