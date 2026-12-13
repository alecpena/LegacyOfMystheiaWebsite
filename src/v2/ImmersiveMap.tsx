import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import { WorldMap, useNarrow, type MapLayers } from './WorldMap';
import { footprintPoints, planeTransform, type Insets, type Size } from './camera';
import { landBounds } from './mapBounds';
import { clamp, DEFAULT_MAX_ZOOM, PLACES_FULL, PLACES_ZOOM } from './mapView';
import { useStageCamera } from './useStageCamera';
import type { MapLandmark, MapRegion, SchematicMap } from '../types/article';
import './immersive.css';

/** How far a landmark is zoomed to when picked. */
const PLACE_ZOOM = 2.3;
/** Width, in px, of the panel on the left of the stage (the detail drawer) that a picked place is moved clear of. */
const DRAWER_INSET = 372;
/** The drawer is a floating panel only on screens at least this wide; below that it is a sheet at the bottom. */
const WIDE = 900;
const TILT_KEY = 'wm-tilt';
/** How much larger the ground is laid out than it is shown (see `groundStyle`). Strokes set in screen px in the CSS are multiplied by it. */
const GROUND_SCALE = 5;

/**
 * The tilt switch. It is remembered in this browser; with no saved choice the view stays flat for people who ask their
 * system for reduced motion, and tilts for everyone else.
 */
export function useTilt(): [boolean, (on: boolean) => void] {
  const [tilt, setTilt] = useState(() => {
    try {
      const saved = localStorage.getItem(TILT_KEY);
      if (saved !== null) return saved === '1';
    } catch { /* storage unavailable */ }
    return typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const set = (on: boolean) => {
    setTilt(on);
    try { localStorage.setItem(TILT_KEY, on ? '1' : '0'); } catch { /* storage unavailable */ }
  };
  return [tilt, set];
}

interface Props {
  data: SchematicMap;
  layers: MapLayers;
  numbers?: Record<string, number>;
  hoverId: string | null;
  activeId: string | null;
  activePlaceId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (region: MapRegion) => void;
  onSelectPlace: (place: MapLandmark) => void;
  label: string;
  /** The page's own controls (toolbar, drawer, rail), drawn over the map. */
  children?: ReactNode;
}

/**
 * The map as a stage: the painting is a plane seen by a camera that leans over it as you zoom in. Region shapes and borders
 * lie on the plane (the existing WorldMap draws them); landmark pins stand up facing the screen. Zoomed out it is the flat
 * top-down map; the tilt switch turns the lean off.
 */
export function ImmersiveMap({ data: base, layers, numbers, hoverId, activeId, activePlaceId, onHover, onSelect, onSelectPlace, label, children }: Props) {
  const narrow = useNarrow();
  const [tilt, setTilt] = useTilt();
  // With the wider painting the plane covers more than the island: its box starts at a negative x and y, so everything the
  // camera is told about (pins, fly-to targets, the overview) is moved by (ox, oy) from map units into plane units.
  const data = useMemo<SchematicMap>(
    () => (base.beyond ? { ...base, viewBox: base.beyond.viewBox, artwork: { src: base.beyond.src, alt: base.beyond.alt, maxZoom: base.beyond.maxZoom } } : base),
    [base],
  );
  const ox = -data.viewBox[0];
  const oy = -data.viewBox[1];
  const art = useMemo<Size>(() => ({ w: data.viewBox[2], h: data.viewBox[3] }), [data.viewBox]);
  const max = data.artwork?.maxZoom ?? DEFAULT_MAX_ZOOM;
  const [insets, setInsets] = useState<Insets>({ top: 76, bottom: 76 });
  const cam = useStageCamera({ art, max, narrow, insets, tilt });
  const { cam: c, geo, spec, pitch, api } = cam;
  const places = data.landmarks ?? [];
  const wide = geo.stage.w >= WIDE;
  const inset = wide ? DRAWER_INSET : 0;

  /** 0 zoomed out (region names) to 1 zoomed in (landmark pins). It only follows the zoom. */
  const swap = clamp((c.k - PLACES_ZOOM) / (PLACES_FULL - PLACES_ZOOM), 0, 1);
  const theta = spec.theta;

  // Fly to what was picked: a landmark, or a region's extent; clearing the pick flies back out.
  const focusKey = activePlaceId ? `p:${activePlaceId}` : activeId ? `r:${activeId}` : null;
  const prevFocus = useRef<string | null>(null);
  const firstFocus = useRef(true);
  const { flyToPoint, flyToRect, reset } = api;
  // On a narrow screen the drawer is a sheet over the bottom of the stage: keep what was picked above it.
  const insetY = wide ? 0 : Math.round(geo.stage.h * 0.4);
  const insetRef = useRef({ x: inset, y: insetY });
  insetRef.current = { x: inset, y: insetY };
  useEffect(() => {
    const was = prevFocus.current;
    prevFocus.current = focusKey;
    const ms = firstFocus.current ? 0 : undefined;
    firstFocus.current = false;
    if (focusKey?.startsWith('p:')) {
      const place = places.find((l) => l.id === activePlaceId);
      if (place) flyToPoint(place.x + ox, place.y + oy, PLACE_ZOOM, insetRef.current.x / 2, ms, -insetRef.current.y / 2);
    } else if (focusKey?.startsWith('r:')) {
      const region = data.regions.find((r) => r.id === activeId);
      const found = region ? landBounds(base, region.shape) : null;
      const rect: [number, number, number, number] | null = found ? [found[0] + ox, found[1] + oy, found[2], found[3]] : null;
      if (rect) flyToRect(rect, insetRef.current.x, ms, insetRef.current.y);
      else if (region) flyToPoint(region.name.pin[0] + ox, region.name.pin[1] + oy, 1.5, insetRef.current.x / 2, ms, -insetRef.current.y / 2);
    } else if (was) {
      reset(ms);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);

  // The stage is as tall as fits under the sticky header (a preview build's banner above it takes some of that too). The map is
  // fitted between the toolbar at the top and the rail at the bottom, so neither hides part of it.
  useEffect(() => {
    const el = cam.stageRef.current;
    if (!el) return;
    const measure = () => {
      el.style.setProperty('--ix-above', `${document.querySelector('.preview-banner')?.getBoundingClientRect().height ?? 0}px`);
      const box = el.getBoundingClientRect();
      const toolbar = el.querySelector('.ix-toolbar')?.getBoundingClientRect();
      const rail = el.querySelector('.ix-rail')?.getBoundingClientRect();
      const top = toolbar ? Math.max(0, toolbar.bottom - box.top) + 6 : 6;
      const bottom = rail ? Math.max(0, box.bottom - rail.top) + 6 : 6;
      el.style.setProperty('--ix-rail', `${Math.round(rail ? rail.height : 0)}px`);
      setInsets((i) => (Math.abs(i.top - top) < 1 && Math.abs(i.bottom - bottom) < 1 ? i : { top: Math.round(top), bottom: Math.round(bottom) }));
    };
    measure();
    window.addEventListener('resize', measure);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    for (const sel of ['.ix-toolbar', '.ix-rail']) { const n = el.querySelector(sel); if (n) ro?.observe(n); }
    return () => { window.removeEventListener('resize', measure); ro?.disconnect(); };
  }, [cam.stageRef]);

  const style = {
    '--k': c.k.toFixed(4),
    '--pitch': pitch.toFixed(2),
    '--p': (pitch / theta).toFixed(3),
    '--swap': swap.toFixed(3),
    '--W': `${geo.W}px`,
    '--H': `${geo.H}px`,
    '--S': GROUND_SCALE,
  } as CSSProperties;

  const onStageKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.key === 't' || e.key === 'T') && !e.altKey && !e.ctrlKey && !e.metaKey && !(e.target as Element).closest('input,textarea,select')) { setTilt(!tilt); return; }
    cam.onKeyDown(e);
  };

  const planeStyle: CSSProperties = { width: geo.W, height: geo.H, top: `calc(50% + ${geo.lift}px)`, margin: `${-geo.H / 2}px 0 0 ${-geo.W / 2}px`, transform: planeTransform(c, geo, pitch) };
  // Chrome draws a tilted (3D) layer at less than its true scale, which looks blocky when zoomed in. So the ground is laid out
  // GROUND_SCALE times larger and shrunk back by the same factor: the plane's own scale (k) then needs the layer drawn at
  // k / GROUND_SCALE (at most 1), which is never an enlargement, and the painting stays sharp at every zoom and tilt.
  const groundStyle: CSSProperties = {
    inset: 'auto', left: '50%', top: '50%', width: geo.W * GROUND_SCALE, height: geo.H * GROUND_SCALE,
    margin: `${(-geo.H * GROUND_SCALE) / 2}px 0 0 ${(-geo.W * GROUND_SCALE) / 2}px`, transform: `scale(${1 / GROUND_SCALE})`,
  };
  const pct = (x: number, y: number): CSSProperties => ({ left: `${((x + ox) / art.w) * 100}%`, top: `${((y + oy) / art.h) * 100}%` });
  const footprint = footprintPoints(c, geo, spec);
  const tiltLabel = tilt ? `Tilt ${Math.round(pitch)}°` : 'Tilt off';
  // The needle swings from flat (pointing left) to fully tilted (pointing up).
  const needle = -70 + (pitch / theta) * 70;
  const flat = c.k <= 1.001 && !activeId && !activePlaceId;

  return (
    <div
      ref={cam.stageRef}
      className="ix"
      style={style}
      tabIndex={0}
      role="group"
      aria-label={label}
      aria-describedby="ix-help"
      data-tilting={pitch > 0.5 ? '' : undefined}
      data-swapped={swap > 0.98 ? '' : undefined}
      onKeyDown={onStageKey}
      {...cam.bind}
    >
      <div className="ix-waves" aria-hidden="true" />
      <div className="ix-scene">
        <div className="ix-plane" style={planeStyle}>
          <div className="ix-ground" style={groundStyle}>
            <WorldMap
              data={data}
              mode="select"
              fullBase
              label={label}
              activeId={activeId}
              hoverId={hoverId}
              layers={{ ...layers, names: false }}
              numbers={numbers}
              onHover={onHover}
              onSelect={onSelect}
            />
          </div>
        </div>
      </div>
      <div className="ix-haze" aria-hidden="true" />
      <div className="ix-vignette" aria-hidden="true" />
      {/* The pins are a second layer with the same camera, above the haze, so the far ones are not washed out. */}
      <div className="ix-scene ix-scene-pins">
        <div className="ix-plane" style={planeStyle}>
          {places.map((l) => {
            const on = activePlaceId === l.id;
            const hidden = !layers.places || swap < 0.05;
            return (
              <div key={l.id} className="ix-pinw" style={pct(l.x, l.y)} data-hidden={hidden ? '' : undefined}>
                <span className="ix-pin-shadow" aria-hidden="true" />
                <button
                  type="button"
                  className={`ix-pin${on ? ' on' : ''}`}
                  aria-label={`${l.label}. ${l.blurb}`}
                  aria-pressed={on}
                  tabIndex={hidden ? -1 : 0}
                  onClick={() => onSelectPlace(l)}
                  onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) api.ensureVisible(l.x + ox, l.y + oy); }}
                >
                  <span className="ix-pin-label">{l.label}</span>
                  <span className="ix-pin-dot" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="ix-ui" data-ix-ui>{children}</div>

      <div className="ix-cam" data-ix-ui>
        <div className="ix-cam-btns" role="group" aria-label="Map zoom">
          <button type="button" aria-label="Zoom in" aria-disabled={cam.atMax} onClick={() => api.zoomStep(1.5)}><Plus size={18} aria-hidden="true" /></button>
          <button type="button" aria-label="Zoom out" aria-disabled={cam.atMin} onClick={() => api.zoomStep(1 / 1.5)}><Minus size={18} aria-hidden="true" /></button>
          <button type="button" aria-label="Show the whole map" aria-disabled={cam.atMin && flat} onClick={() => api.reset()}><Maximize2 size={16} aria-hidden="true" /></button>
        </div>
        <button type="button" role="switch" aria-checked={tilt} className="ix-tilt" title="Tilt the map as you zoom in (T)" onClick={() => setTilt(!tilt)}>
          <span className="ix-knob" aria-hidden="true" />
          <span className="ix-tilt-text">Tilt {tilt ? 'on' : 'off'}</span>
        </button>
        <div className="ix-dial" aria-hidden="true">
          <svg viewBox="0 0 64 40"><path d="M4 36 A28 28 0 0 1 60 36" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" /><line x1="32" y1="36" x2="32" y2="10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${needle.toFixed(1)} 32 36)`} /><circle cx="32" cy="36" r="3" fill="currentColor" /></svg>
          <span>{tiltLabel}</span>
        </div>
      </div>

      {data.artwork && (
        <button
          type="button"
          className="ix-mini"
          data-ix-ui
          aria-label={`Overview ${c.k.toFixed(1)}×, choose where to look on the map`}
          onClick={(e) => {
            const r = e.currentTarget.querySelector('.ix-mini-map')!.getBoundingClientRect();
            const fx = clamp((e.clientX - r.left) / r.width, 0, 1);
            const fy = clamp((e.clientY - r.top) / r.height, 0, 1);
            api.flyToPoint(fx * art.w, fy * art.h, Math.max(c.k, 1.4), 0, 600);
          }}
        >
          <span className="ix-mini-head"><span>Overview</span>{' '}<span>{c.k.toFixed(1)}×</span></span>
          <span className="ix-mini-map" style={{ backgroundImage: `url(${data.artwork.src})`, aspectRatio: `${art.w} / ${art.h}` }}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points={footprint} /></svg>
          </span>
        </button>
      )}

      <p id="ix-help" className="ix-hint" data-visible={flat ? '' : undefined}>
        Drag to pan · scroll or pinch to zoom in and tilt · arrow keys, + / − and T when focused · Esc to clear
      </p>
    </div>
  );
}
