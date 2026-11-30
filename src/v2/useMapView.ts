import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, MouseEvent as ReactMouseEvent } from 'react';
import {
  clampView, easeInOutCubic, fitView, isVisible, lerpView, panBy, viewForPoint, viewForRect, viewRect, zoomAt,
  type MapView, type Rect,
} from './mapView';

const KEY_ZOOM = 1.4;
const KEY_PAN = 0.18;
/** After the last wheel tick the map took, how long before a tick at a zoom limit may scroll the page instead. */
const WHEEL_HANDOFF_MS = 350;
/** A press that moves less than this (screen px) is still a click. */
const DRAG_SLOP = 5;

interface Options {
  /** What k = 1 shows: the whole art, or the island on phones. */
  base: Rect;
  max: number;
  enabled: boolean;
}

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Pan and zoom for the map: drag, pinch, wheel, keys, and animated fly-to. It owns the view; the caller draws it by setting the SVG's viewBox to `rect`.
 */
export function useMapView({ base, max, enabled }: Options) {
  const [view, setViewState] = useState<MapView>(() => fitView(base));
  const viewRef = useRef(view);
  const baseRef = useRef(base);
  const maxRef = useRef(max);
  baseRef.current = base;
  maxRef.current = max;

  const svgRef = useRef<SVGSVGElement>(null);
  const raf = useRef(0);
  const lastCapture = useRef(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: false, dragging: false, origin: { x: 0, y: 0 }, lastDist: 0 });

  const commit = useCallback((v: MapView) => { viewRef.current = v; setViewState(v); }, []);
  const stop = useCallback(() => { cancelAnimationFrame(raf.current); raf.current = 0; }, []);

  const animateTo = useCallback((target: MapView, ms = 620) => {
    stop();
    const from = viewRef.current;
    if (ms <= 0 || prefersReducedMotion()) { commit(target); return; }
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / ms);
      commit(lerpView(from, target, easeInOutCubic(t)));
      if (t < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }, [commit, stop]);

  // A different base (phone <-> desktop) starts over.
  const baseKey = base.join(',');
  useEffect(() => { stop(); commit(fitView(baseRef.current)); }, [baseKey, commit, stop]);
  useEffect(() => () => stop(), [stop]);

  const api = useMemo(() => ({
    zoomStep: (factor: number) => animateTo(zoomAt(viewRef.current, baseRef.current, maxRef.current, factor, 0.5, 0.5), 220),
    reset: (ms?: number) => animateTo(fitView(baseRef.current), ms),
    flyToRect: (rect: Rect, ms?: number) => animateTo(viewForRect(rect, baseRef.current, maxRef.current), ms),
    flyToPoint: (x: number, y: number, k: number, ms?: number) => animateTo(viewForPoint(x, y, k, baseRef.current, maxRef.current), ms),
    /** Bring a point into view without changing the zoom (keyboard focus on a pin that is off screen). */
    ensureVisible: (x: number, y: number) => {
      const v = viewRef.current;
      if (v.k <= 1 || isVisible(v, baseRef.current, x, y)) return;
      animateTo(clampView({ ...v, cx: x, cy: y }, baseRef.current, maxRef.current), 320);
    },
  }), [animateTo]);

  /** Screen pixels to map units, for the current view. */
  const unitsPerPx = () => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r || r.width === 0) return null;
    return { rect: r, u: viewRect(viewRef.current, baseRef.current)[2] / r.width };
  };

  // The wheel listener must be non-passive to stop the page scrolling, which React's onWheel is not.
  useEffect(() => {
    const el = svgRef.current;
    if (!el || !enabled) return;
    const onWheel = (e: WheelEvent) => {
      const m = unitsPerPx();
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
      if (!m || delta === 0) return;
      const pinch = e.ctrlKey || e.metaKey;
      // Scrolling up zooms in, down zooms out. Past either limit the wheel goes on to scroll the page, so the map is never a
      // trap; but not while a gesture is still running (trackpad momentum would otherwise jump the page the moment a limit is hit).
      const blocked = delta > 0 ? viewRef.current.k <= 1.0001 : viewRef.current.k >= maxRef.current - 0.0001;
      const now = performance.now();
      if (blocked && !pinch && now - lastCapture.current > WHEEL_HANDOFF_MS) return;
      e.preventDefault();
      lastCapture.current = now;
      if (blocked) return;
      stop();
      const factor = Math.exp(-delta * (e.ctrlKey ? 0.012 : 0.0018));
      commit(zoomAt(viewRef.current, baseRef.current, maxRef.current, factor, (e.clientX - m.rect.left) / m.rect.width, (e.clientY - m.rect.top) / m.rect.height));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [enabled, commit, stop]);

  const bind = {
    onPointerDown(e: ReactPointerEvent<SVGSVGElement>) {
      if (!enabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
      stop();
      const pts = pointers.current;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const g = gesture.current;
      if (pts.size === 1) {
        g.moved = false;
        g.dragging = false;
        g.origin = { x: e.clientX, y: e.clientY };
      } else if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        g.lastDist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        g.moved = true;
        g.dragging = true;
      }
    },
    onPointerMove(e: ReactPointerEvent<SVGSVGElement>) {
      const pts = pointers.current;
      const p = pts.get(e.pointerId);
      if (!enabled || !p) return;
      const g = gesture.current;
      const m = unitsPerPx();
      if (!m) return;
      let dx = e.clientX - p.x;
      let dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;

      if (pts.size >= 2) {
        const [a, b] = [...pts.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        const fx = ((a.x + b.x) / 2 - m.rect.left) / m.rect.width;
        const fy = ((a.y + b.y) / 2 - m.rect.top) / m.rect.height;
        let next = zoomAt(viewRef.current, baseRef.current, maxRef.current, dist / g.lastDist, fx, fy);
        next = panBy(next, baseRef.current, maxRef.current, (-dx / 2) * m.u, (-dy / 2) * m.u);
        g.lastDist = dist;
        commit(next);
        return;
      }

      if (!g.dragging) {
        if (Math.hypot(e.clientX - g.origin.x, e.clientY - g.origin.y) < DRAG_SLOP) return;
        g.dragging = true;
        g.moved = true;
        dx = e.clientX - g.origin.x;
        dy = e.clientY - g.origin.y;
        svgRef.current?.setAttribute('data-grabbing', '');
        // Capture only now, so that a plain click still reaches the region under the cursor.
        if (e.pointerType === 'mouse') { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ } }
      }
      if (viewRef.current.k > 1) commit(panBy(viewRef.current, baseRef.current, maxRef.current, -dx * m.u, -dy * m.u));
    },
    onPointerUp(e: ReactPointerEvent<SVGSVGElement>) {
      const pts = pointers.current;
      pts.delete(e.pointerId);
      const g = gesture.current;
      if (pts.size === 1) {
        // One finger of a pinch is left: carry on panning with it.
        const [rest] = [...pts.values()];
        g.origin = { ...rest };
      }
      if (pts.size === 0) { g.dragging = false; svgRef.current?.removeAttribute('data-grabbing'); }
    },
    /** A drag that ends over a region must not also select it. */
    onClickCapture(e: ReactMouseEvent<SVGSVGElement>) {
      if (gesture.current.moved) { gesture.current.moved = false; e.stopPropagation(); e.preventDefault(); }
    },
    onPointerCancel(e: ReactPointerEvent<SVGSVGElement>) { bind.onPointerUp(e); },
  };

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (!enabled || e.altKey || e.ctrlKey || e.metaKey) return;
    const v = viewRef.current;
    const [, , w, h] = viewRect(v, baseRef.current);
    const pan = (dx: number, dy: number) => {
      if (v.k <= 1) return; // fitted: let the arrow keys scroll the page
      e.preventDefault();
      stop();
      commit(panBy(v, baseRef.current, maxRef.current, dx * w * KEY_PAN, dy * h * KEY_PAN));
    };
    switch (e.key) {
      case 'ArrowLeft': pan(-1, 0); break;
      case 'ArrowRight': pan(1, 0); break;
      case 'ArrowUp': pan(0, -1); break;
      case 'ArrowDown': pan(0, 1); break;
      case '+': case '=': e.preventDefault(); api.zoomStep(KEY_ZOOM); break;
      case '-': case '_': e.preventDefault(); api.zoomStep(1 / KEY_ZOOM); break;
      case '0': e.preventDefault(); api.reset(); break;
      default:
    }
  };

  return { view, rect: viewRect(view, base), svgRef, bind, onKeyDown, api, atMin: view.k <= 1.001, atMax: view.k >= max - 0.001 };
}
