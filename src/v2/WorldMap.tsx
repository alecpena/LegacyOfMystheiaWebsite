import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import { TONE_COLOR } from './config';
import { landBounds } from './mapBounds';
import { clamp, DEFAULT_MAX_ZOOM, PLACES_FULL, PLACES_ZOOM, type Rect } from './mapView';
import { useMapView } from './useMapView';
import type { MapLandmark, MapRegion, SchematicMap, Tone } from '../types/article';
import './worldmap.css';

export interface MapLayers { regions: boolean; names: boolean; peaceful: boolean; claims: boolean; disputed: boolean; places: boolean }
export const ALL_LAYERS: MapLayers = { regions: true, names: true, peaceful: true, claims: true, disputed: true, places: true };
/** What the small maps (regions index, mini maps) show: the claim and dispute layers are for the map page. */
const PLAIN_LAYERS: MapLayers = { ...ALL_LAYERS, claims: false, disputed: false };

/** Colours of the border layers: the peaceful border in the region's colour, its claim border and disputed stripes in a lighter one. */
const BORDER_COLOUR: Record<string, { peaceful: string; claim: string }> = {
  north: { peaceful: '#a24fb0', claim: '#c9c0e8' },
  east: { peaceful: '#22b04a', claim: '#b5e61d' },
  south: { peaceful: '#12a3e8', claim: '#9bd8e8' },
  west: { peaceful: '#ff7a1a', claim: '#ffc20e' },
};

/** How far a landmark is zoomed to when picked. */
const PLACE_ZOOM = 2.2;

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
  /** Always draw the whole painting, even on a phone (the immersive map crops it with its own camera). */
  fullBase?: boolean;
  /** Pan and zoom (drag, pinch, Ctrl+wheel, keys, +/- buttons) and fly to the active region or place. The map page only. */
  zoomable?: boolean;
  activePlaceId?: string | null;
  onSelectPlace?: (place: MapLandmark) => void;
}

function Shape({ r, fill, className }: { r: MapRegion; fill?: string; className?: string }) {
  const s = r.shape;
  const style = fill ? { fill } : undefined;
  if (s.type === 'circle') return <circle className={className} style={style} cx={s.cx} cy={s.cy} r={s.r} />;
  if (s.type === 'path') return <path className={className} style={style} d={s.d} />;
  return <polygon className={className} style={style} points={s.points} />;
}

/** One map renderer for the V2 map page, the regions index and the region pages' mini maps. */
export function WorldMap({ data, mode, activeId = null, hoverId = null, highlightArticleId, layers = PLAIN_LAYERS, numbers, label, onHover, onSelect, bare = false, zoomable: zoomProp = false, activePlaceId = null, onSelectPlace, fullBase = false }: Props) {
  const uid = useId().replace(/:/g, '');
  const narrow = useNarrow();
  const base: Rect = (narrow || bare) && data.focus && !fullBase ? data.focus : data.viewBox;
  const interactive = mode !== 'static';
  const zoomable = zoomProp && interactive && !bare;
  const maxZoom = data.artwork?.maxZoom ?? DEFAULT_MAX_ZOOM;
  const mv = useMapView({ base, max: maxZoom, enabled: zoomable });
  const [vx, vy, vw, vh] = zoomable ? mv.rect : base;
  const k = zoomable ? mv.view.k : 1;
  /** Labels and pins are drawn at 1/k so they keep their size on screen while the map grows under them. */
  const sc = 1 / k;
  /** 0 zoomed out (names only) to 1 zoomed in (landmarks only). It only follows the zoom: a picked landmark does not bring the pins back when the map is zoomed out. */
  const swap = zoomable ? clamp((k - PLACES_ZOOM) / (PLACES_FULL - PLACES_ZOOM), 0, 1) : 0;
  const places = data.landmarks ?? [];
  const regionEls = useRef(new Map<string, SVGGElement>());

  // Fly to what was picked: a region's extent, or a place; clearing the pick zooms back out.
  const focusKey = activePlaceId ? `p:${activePlaceId}` : activeId ? `r:${activeId}` : null;
  const prevFocus = useRef<string | null>(null);
  const firstFocus = useRef(true);
  const { flyToPoint, flyToRect, reset } = mv.api;
  useEffect(() => {
    if (!zoomable) return;
    const was = prevFocus.current;
    prevFocus.current = focusKey;
    const ms = firstFocus.current ? 0 : undefined;
    firstFocus.current = false;
    if (focusKey?.startsWith('p:')) {
      const place = places.find((l) => l.id === activePlaceId);
      if (place) flyToPoint(place.x, place.y, PLACE_ZOOM, ms);
    } else if (focusKey?.startsWith('r:')) {
      const region = data.regions.find((r) => r.id === activeId);
      const el = regionEls.current.get(activeId ?? '');
      const rect = (region && landBounds(data, region.shape)) ?? (el ? ((b) => [b.x, b.y, b.width, b.height] as Rect)(el.getBBox()) : null);
      if (rect) flyToRect(rect, ms);
    } else if (was) {
      reset(ms);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey, zoomable]);

  const keyboardFocus = (e: { currentTarget: Element }, x: number, y: number) => {
    if (zoomable && e.currentTarget.matches(':focus-visible')) mv.api.ensureVisible(x, y);
  };
  const lit = (r: MapRegion) => (highlightArticleId ? r.articleId === highlightArticleId : activeId === r.id || hoverId === r.id);
  const anyLit = data.regions.some(lit);
  const colour = (r: MapRegion) => TONE_COLOR[r.tone as Tone] ?? '#888';
  const hover = (id: string | null) => onHover?.(id);
  const pick = (r: MapRegion) => onSelect?.(r);

  const cls = (r: MapRegion) => `wm-region${lit(r) ? ' on' : ''}${anyLit && !lit(r) ? ' dim' : ''}${r.dashed ? ' dashed' : ''}${activeId === r.id ? ' picked' : ''}`;

  const svg = (
    <svg
      ref={mv.svgRef}
      className={`wm${narrow && !bare ? ' wm-narrow' : ''}${bare ? ' wm-bare' : ''}${data.artwork ? ' wm-art' : ''}${zoomable ? ' wm-zoomable' : ''}${swap > 0 ? ' wm-zoomed' : ''}`}
      viewBox={`${vx} ${vy} ${vw} ${vh}`}
      role={interactive ? 'group' : 'img'}
      aria-label={label}
      data-layers={`${layers.regions ? 'r' : ''}${layers.names ? 'n' : ''}${layers.peaceful ? 'b' : ''}${layers.claims ? 'c' : ''}${layers.disputed ? 'd' : ''}${layers.places ? 'p' : ''}`}
      style={zoomable ? ({ touchAction: k > 1.001 ? 'none' : 'pan-x pan-y', '--wm-places': swap, '--wm-names': 1 - swap } as CSSProperties) : undefined}
      {...(zoomable ? mv.bind : {})}
    >
      <defs>
        <clipPath id={`${uid}-land`}><path d={data.land} />{data.landPatch && <path d={data.landPatch} />}</clipPath>
        <linearGradient id={`${uid}-mist`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cfd8e0" stopOpacity=".42" /><stop offset="1" stopColor="#cfd8e0" stopOpacity=".08" /></linearGradient>
        {Object.entries(BORDER_COLOUR).map(([id, c]) => (
          <pattern key={id} id={`${uid}-dis-${id}`} width="6.4" height="6.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6.4" stroke={c.claim} strokeWidth="1.7" strokeOpacity=".7" /></pattern>
        ))}
        <pattern id={`${uid}-hatch`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="7" stroke="#c8aa6a" strokeOpacity=".16" strokeWidth="1" /></pattern>
      </defs>
      <rect className="wm-sea" x={base[0] - 40} y={base[1] - 40} width={base[2] + 80} height={base[3] + 80} />
      {[40, 22, 9].map((w, i) => <path key={w} d={data.land} className="wm-ring" strokeWidth={w} strokeOpacity={[0.07, 0.1, 0.16][i]} />)}
      {data.artwork
        ? <image href={data.artwork.src} x={data.viewBox[0]} y={data.viewBox[1]} width={data.viewBox[2]} height={data.viewBox[3]} preserveAspectRatio="xMidYMid slice"><title>{data.artwork.alt}</title></image>
        : <path className="wm-land" d={data.land} />}

      <g clipPath={`url(#${uid}-land)`} className="wm-shapes">
        {data.regions.map((r) => {
          const common = {
            className: cls(r),
            style: { ['--c' as string]: colour(r) },
            'data-region': r.id,
            onMouseEnter: interactive ? () => hover(r.id) : undefined,
            onMouseLeave: interactive ? () => hover(null) : undefined,
          };
          if (!interactive) return <g key={r.id} {...common}><Shape r={r} />{r.tone === 'mist' && <><Shape r={r} className="wm-over" fill={`url(#${uid}-mist)`} /><Shape r={r} className="wm-over" fill={`url(#${uid}-hatch)`} /></>}</g>;
          return (
            <g
              key={r.id}
              {...common}
              ref={(el) => { if (el) regionEls.current.set(r.id, el); else regionEls.current.delete(r.id); }}
              role={mode === 'link' ? 'link' : 'button'}
              tabIndex={0}
              aria-label={`${r.label}. ${r.blurb}`}
              aria-pressed={mode === 'select' ? activeId === r.id : undefined}
              onFocus={(e) => { hover(r.id); keyboardFocus(e, r.name.pin[0], r.name.pin[1]); }}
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
      {data.borders && !bare && (
        <g clipPath={`url(#${uid}-land)`} className="wm-borders" aria-hidden="true">
          <g className="wm-disputed">{data.borders.disputed?.map((b) => <path key={b.regionId} d={b.d} fill={`url(#${uid}-dis-${b.regionId})`} />)}</g>
          <g className="wm-claims">{data.borders.claims?.map((b) => <path key={b.regionId} d={b.d} style={{ stroke: BORDER_COLOUR[b.regionId]?.claim }} />)}</g>
          <g className="wm-peaceful">{data.borders.peaceful?.map((b) => <path key={b.regionId} d={b.d} style={{ stroke: BORDER_COLOUR[b.regionId]?.peaceful }} />)}</g>
        </g>
      )}
      <path className="wm-coast" d={data.land} />

      {!bare && (
        <g className="wm-names" aria-hidden="true">
          {data.regions.map((r) => {
            const n = r.name;
            const num = numbers?.[r.id];
            const pinned = n.leader;
            const lh = 19;
            const dir = n.anchor === 'start' ? -1 : 1;
            const subY = n.y + (n.lines.length - 1) * lh + 19;
            const subLines = n.sub ? n.sub.split('\n') : [];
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
                      <polyline className="wm-leader" fill="none" points={`${n.pin[0]},${n.pin[1]} ${n.x + dir * 10 * sc},${n.y - 4 * sc} ${n.x + dir * 6 * sc},${n.y - 4 * sc}`} />
                      <circle className="wm-pin" cx={n.pin[0]} cy={n.pin[1]} r={2.8 * sc} />
                    </>
                  )}
                  <g transform={sc === 1 ? undefined : `translate(${n.x} ${n.y}) scale(${sc}) translate(${-n.x} ${-n.y})`}>
                    <text className="wm-name" x={n.x} y={n.y} textAnchor={n.anchor}>
                      {n.lines.map((l, i) => <tspan key={l} x={n.x} dy={i === 0 ? 0 : lh}>{l}</tspan>)}
                    </text>
                    {subLines.length > 0 && <text className="wm-sub" x={n.x} y={subY} textAnchor={n.anchor}>{subLines.map((l, i) => <tspan key={l} x={n.x} dy={i === 0 ? 0 : 15}>{l}</tspan>)}</text>}
                  </g>
                </g>
                {num !== undefined && (
                  <g className="wm-num" transform={`translate(${n.pin[0]} ${n.pin[1]}) scale(${sc})`}>
                    <circle r="15" />
                    <text y="5" textAnchor="middle">{num}</text>
                  </g>
                )}
              </g>
            );
          })}
        </g>
      )}

      {zoomable && places.length > 0 && (
        <g className="wm-places">
          {places.map((l) => {
            const on = activePlaceId === l.id;
            return (
              <g
                key={l.id}
                className={`wm-place${on ? ' picked' : ''}`}
                transform={`translate(${l.x} ${l.y}) scale(${sc})`}
                role="button"
                tabIndex={0}
                aria-label={`${l.label}. ${l.blurb}`}
                aria-pressed={on}
                onClick={() => onSelectPlace?.(l)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelectPlace?.(l); } }}
                onFocus={(e) => keyboardFocus(e, l.x, l.y)}
              >
                <circle className="wm-place-hit" r="17" />
                <circle className="wm-place-halo" r="11" />
                <circle className="wm-place-dot" r="5.5" />
                <text className="wm-place-name" x="16" y="4.5">{l.label}</text>
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );

  if (!zoomable) return svg;

  const step = (f: number) => (e: { preventDefault: () => void }) => { e.preventDefault(); mv.api.zoomStep(f); };
  return (
    <div className="wm-stage" style={{ ['--wm-ratio' as string]: base[2] / base[3] }} onKeyDown={mv.onKeyDown}>
      {svg}
      <div className="wm-ctl" role="group" aria-label="Map zoom">
        <button type="button" aria-label="Zoom in" aria-disabled={mv.atMax} onClick={step(1.5)}><Plus size={18} aria-hidden="true" /></button>
        <button type="button" aria-label="Zoom out" aria-disabled={mv.atMin} onClick={step(1 / 1.5)}><Minus size={18} aria-hidden="true" /></button>
        <button type="button" aria-label="Show the whole map" aria-disabled={mv.atMin} onClick={(e) => { e.preventDefault(); mv.api.reset(); }}><Maximize2 size={16} aria-hidden="true" /></button>
      </div>
    </div>
  );
}
