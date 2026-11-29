import { useEffect, useId, useState } from 'react';
import { TONE_COLOR } from './config';
import type { MapRegion, SchematicMap, Tone } from '../types/article';
import './worldmap.css';

export interface MapLayers { regions: boolean; names: boolean; borders: boolean }
export const ALL_LAYERS: MapLayers = { regions: true, names: true, borders: true };

/** On phones the map is cropped to the island and names give way to numbered pins (the list below carries the names). */
const NARROW_QUERY = '(max-width: 700px)';

export function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(NARROW_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(NARROW_QUERY);
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return narrow;
}

interface Props {
  data: SchematicMap;
  /** 'select' and 'link' make regions focusable; 'static' is a picture (aria-label required). */
  mode: 'select' | 'link' | 'static';
  activeId?: string | null;
  hoverId?: string | null;
  /** Static mode: the article whose region is lit. */
  highlightArticleId?: string;
  layers?: MapLayers;
  /** Number shown on each region's pin on phones, by region id. */
  numbers?: Record<string, number>;
  label: string;
  onHover?: (id: string | null) => void;
  onSelect?: (region: MapRegion) => void;
  /** Hide names and pins (small previews). */
  bare?: boolean;
}

function Shape({ r, fill, className }: { r: MapRegion; fill?: string; className?: string }) {
  const s = r.shape;
  const style = fill ? { fill } : undefined;
  if (s.type === 'circle') return <circle className={className} style={style} cx={s.cx} cy={s.cy} r={s.r} />;
  if (s.type === 'path') return <path className={className} style={style} d={s.d} />;
  return <polygon className={className} style={style} points={s.points} />;
}

/** One map renderer for the V2 map page, the regions index and the region pages' mini maps. */
export function WorldMap({ data, mode, activeId = null, hoverId = null, highlightArticleId, layers = ALL_LAYERS, numbers, label, onHover, onSelect, bare = false }: Props) {
  const uid = useId().replace(/:/g, '');
  const narrow = useNarrow();
  const [vx, vy, vw, vh] = (narrow || bare) && data.focus ? data.focus : data.viewBox;
  const interactive = mode !== 'static';
  const lit = (r: MapRegion) => (highlightArticleId ? r.articleId === highlightArticleId : activeId === r.id || hoverId === r.id);
  const anyLit = data.regions.some(lit);
  const colour = (r: MapRegion) => TONE_COLOR[r.tone as Tone] ?? '#888';
  const hover = (id: string | null) => onHover?.(id);
  const pick = (r: MapRegion) => onSelect?.(r);

  const cls = (r: MapRegion) => `wm-region${lit(r) ? ' on' : ''}${anyLit && !lit(r) ? ' dim' : ''}${r.dashed ? ' dashed' : ''}${activeId === r.id ? ' picked' : ''}`;

  return (
    <svg
      className={`wm${narrow && !bare ? ' wm-narrow' : ''}${bare ? ' wm-bare' : ''}${data.artwork ? ' wm-art' : ''}`}
      viewBox={`${vx} ${vy} ${vw} ${vh}`}
      role={interactive ? 'group' : 'img'}
      aria-label={label}
      data-layers={`${layers.regions ? 'r' : ''}${layers.names ? 'n' : ''}${layers.borders ? 'b' : ''}`}
    >
      <defs>
        <clipPath id={`${uid}-land`}><path d={data.land} />{data.landPatch && <path d={data.landPatch} />}</clipPath>
        <linearGradient id={`${uid}-mist`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cfd8e0" stopOpacity=".42" /><stop offset="1" stopColor="#cfd8e0" stopOpacity=".08" /></linearGradient>
        <pattern id={`${uid}-hatch`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="7" stroke="#c8aa6a" strokeOpacity=".16" strokeWidth="1" /></pattern>
      </defs>
      <rect className="wm-sea" x={vx - 40} y={vy - 40} width={vw + 80} height={vh + 80} />
      {[40, 22, 9].map((w, i) => <path key={w} d={data.land} className="wm-ring" strokeWidth={w} strokeOpacity={[0.07, 0.1, 0.16][i]} />)}
      {data.artwork
        ? <image href={data.artwork.src} x={data.viewBox[0]} y={data.viewBox[1]} width={data.viewBox[2]} height={data.viewBox[3]} preserveAspectRatio="xMidYMid slice"><title>{data.artwork.alt}</title></image>
        : <path className="wm-land" d={data.land} />}

      <g clipPath={`url(#${uid}-land)`} className="wm-shapes">
        {data.regions.map((r) => {
          const common = {
            className: cls(r),
            style: { ['--c' as string]: colour(r) },
            onMouseEnter: interactive ? () => hover(r.id) : undefined,
            onMouseLeave: interactive ? () => hover(null) : undefined,
          };
          if (!interactive) return <g key={r.id} {...common}><Shape r={r} />{r.tone === 'mist' && <><Shape r={r} className="wm-over" fill={`url(#${uid}-mist)`} /><Shape r={r} className="wm-over" fill={`url(#${uid}-hatch)`} /></>}</g>;
          return (
            <g
              key={r.id}
              {...common}
              role={mode === 'link' ? 'link' : 'button'}
              tabIndex={0}
              aria-label={`${r.label}. ${r.blurb}`}
              aria-pressed={mode === 'select' ? activeId === r.id : undefined}
              onFocus={() => hover(r.id)}
              onBlur={() => hover(null)}
              onClick={() => pick(r)}
              onKeyDown={(e) => { if (e.key === 'Enter' || (e.key === ' ' && mode === 'select')) { e.preventDefault(); pick(r); } }}
            >
              <Shape r={r} />
              {r.tone === 'mist' && <><Shape r={r} className="wm-over" fill={`url(#${uid}-mist)`} /><Shape r={r} className="wm-over" fill={`url(#${uid}-hatch)`} /></>}
            </g>
          );
        })}
      </g>
      <path className="wm-coast" d={data.land} />

      {!bare && (
        <g className="wm-names" aria-hidden="true">
          {data.regions.map((r) => {
            const n = r.name;
            const num = numbers?.[r.id];
            const pinned = n.leader;
            const lh = r.tone === 'mist' ? 23 : r.tone === 'central' ? 14 : 19;
            const subY = n.y + (n.lines.length - 1) * lh + (r.tone === 'central' ? 15 : 19);
            return (
              <g
                key={r.id}
                className={cls(r)}
                data-tone={r.tone}
                style={{ ['--c' as string]: colour(r) }}
                onMouseEnter={interactive ? () => hover(r.id) : undefined}
                onMouseLeave={interactive ? () => hover(null) : undefined}
                onClick={interactive ? () => pick(r) : undefined}
              >
                <g className="wm-label">
                  {pinned && (
                    <>
                      <polyline className="wm-leader" fill="none" points={`${n.pin[0]},${n.pin[1]} ${n.x + (n.anchor === 'start' ? -10 : 10)},${n.y - 4} ${n.x + (n.anchor === 'start' ? -6 : 6)},${n.y - 4}`} />
                      <circle className="wm-pin" cx={n.pin[0]} cy={n.pin[1]} r="2.8" />
                    </>
                  )}
                  <text className={`wm-name${r.tone === 'mist' ? ' big' : ''}`} x={n.x} y={n.y} textAnchor={n.anchor}>
                    {n.lines.map((l, i) => <tspan key={l} x={n.x} dy={i === 0 ? 0 : lh}>{l}</tspan>)}
                  </text>
                  {n.sub && <text className="wm-sub" x={n.x} y={subY} textAnchor={n.anchor}>{n.sub}</text>}
                </g>
                {num !== undefined && (
                  <g className="wm-num" transform={`translate(${n.pin[0]} ${n.pin[1]})`}>
                    <circle r="15" />
                    <text y="5" textAnchor="middle">{num}</text>
                  </g>
                )}
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );
}
