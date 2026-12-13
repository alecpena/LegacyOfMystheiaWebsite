import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import {
  anchor, camFor, clampCam, easeInOutCubic, fitCam, fitGeometry, lerpCam, middle, pitchAt, project, tiltSpec, unproject, zoomAtScreen, zoomForRect,
  type Cam, type Geometry, type Insets, type Screen, type Size,
} from './camera';

const KEY_ZOOM = 1.4;
const KEY_PAN = 0.18;
/** After the last wheel tick the map took, how long before a tick at a zoom limit may scroll the page instead. */
const WHEEL_HANDOFF_MS = 350;
/** A press that moves less than this (screen px) is still a click. */
const DRAG_SLOP = 5;
/** Wheel zoom glides: the zoom closes this fraction of the remaining distance every `GLIDE_MS` (an exponential ease-out). */
const GLIDE_MS = 85;
/** Parts of the stage that are controls: a press on them never starts a drag. */
const UI_SELECTOR = '[data-ix-ui]';

interface Options {
  /** The map's size in map units (the viewBox). */
  art: Size;
  max: number;
  narrow: boolean;
  /** Space taken at the top and bottom of the stage by the page's own controls; the map is fitted between them. */
  insets: Insets;
  /** The tilt switch. */
  tilt: boolean;
}

const clamp1 = (k: number, max: number) => Math.min(max, Math.max(1, k));
const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The immersive map's camera: drag, pinch, wheel, keys and animated fly-to, all through the exact projection in camera.ts so
 * the grabbed point stays under the pointer however far the view is tilted. It owns the camera; the caller draws it.
 */
export function useStageCamera({ art, max, narrow, insets, tilt }: Options) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>({ w: 1280, h: 720 });
  const geo = useMemo<Geometry>(() => fitGeometry(size, art, insets), [size, art, insets]);
  const spec = useMemo(() => tiltSpec(max, narrow), [max, narrow]);

  const [cam, setCamState] = useState<Cam>(() => fitCam(art, tilt ? 1 : 0));
  const camRef = useRef(cam);
  const geoRef = useRef(geo);
  const specRef = useRef(spec);
  const maxRef = useRef(max);
  const tiltRef = useRef(tilt);
  const insetsRef = useRef(insets);
  insetsRef.current = insets;
  geoRef.current = geo;
  specRef.current = spec;
  maxRef.current = max;
  tiltRef.current = tilt;

  const raf = useRef(0);
  const lastCapture = useRef(0);
  const pointers = useRef(new Map<number, Screen>());
  const gesture = useRef<{ moved: boolean; dragging: boolean; origin: Screen; at: { x: number; y: number } | null; lastDist: number; lastMid: Screen }>({
    moved: false, dragging: false, origin: { x: 0, y: 0 }, at: null, lastDist: 1, lastMid: { x: 0, y: 0 },
  });

  const commit = useCallback((c: Cam) => { camRef.current = c; setCamState(c); }, []);
  const stop = useCallback(() => { cancelAnimationFrame(raf.current); raf.current = 0; glide.current = null; }, []);

  const animateTo = useCallback((target: Cam, ms = 700) => {
    stop();
    const from = camRef.current;
    if (ms <= 0 || prefersReducedMotion()) { commit(target); return; }
    const t0 = performance.now();
    const step = (now: number) => {
      const u = Math.min(1, (now - t0) / ms);
      commit(lerpCam(from, target, easeInOutCubic(u)));
      if (u < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }, [commit, stop]);

  /** The zoom a wheel gesture is gliding to, and the point of the stage it keeps still. */
  const glide = useRef<{ k: number; x: number; y: number } | null>(null);
  const glideTo = useCallback((k: number, x: number, y: number) => {
    const wasRunning = glide.current !== null && raf.current !== 0;
    if (wasRunning) { glide.current = { k, x, y }; return; }
    stop();
    glide.current = { k, x, y };
    if (prefersReducedMotion()) {
      commit(zoomAtScreen(camRef.current, geoRef.current, specRef.current, maxRef.current, k / camRef.current.k, x, y));
      glide.current = null;
      return;
    }
    let last = performance.now();
    const step = (now: number) => {
      const g = glide.current;
      if (!g) return;
      const c = camRef.current;
      const dt = Math.min(64, now - last);
      last = now;
      const ratio = g.k / c.k;
      const done = Math.abs(Math.log(ratio)) < 0.0008;
      const f = done ? ratio : Math.pow(ratio, 1 - Math.exp(-dt / GLIDE_MS));
      commit(zoomAtScreen(c, geoRef.current, specRef.current, maxRef.current, f, g.x, g.y));
      if (done) { glide.current = null; raf.current = 0; } else raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }, [commit, stop]);

  // Measure the stage (before paint, so the first frame is already the right size).
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => setSize((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => () => stop(), [stop]);

  // The tilt switch eases the view between flat and tilted.
  const firstTilt = useRef(true);
  useEffect(() => {
    if (firstTilt.current) { firstTilt.current = false; return; }
    animateTo({ ...camRef.current, t: tilt ? 1 : 0 }, 450);
  }, [tilt, animateTo]);

  const pitch = pitchAt(cam.k, cam.t, spec);
  const pitchNow = () => pitchAt(camRef.current.k, camRef.current.t, specRef.current);
  const unprojectAt = (c: Cam, sx: number, sy: number) => unproject(c, geoRef.current, pitchAt(c.k, c.t, specRef.current), sx, sy);
  const local = (e: { clientX: number; clientY: number }): Screen => {
    const r = stageRef.current?.getBoundingClientRect();
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) };
  };
  const centre = (): Screen => middle(geoRef.current);
  const clampNow = (c: Cam) => clampCam(c, geoRef.current.art, maxRef.current);

  const api = useMemo(() => {
    const target = (x: number, y: number, k: number, shift: number, shiftY = 0): Cam => {
      const g = geoRef.current;
      const t = tiltRef.current ? 1 : 0;
      return camFor(x, y, k, t, g, specRef.current, maxRef.current, { x: g.stage.w / 2 + shift, y: g.stage.h / 2 + g.lift + shiftY });
    };
    return {
      zoomStep: (factor: number) => { const c = centre(); animateTo(zoomAtScreen({ ...camRef.current, t: tiltRef.current ? 1 : 0 }, geoRef.current, specRef.current, maxRef.current, factor, c.x, c.y), 420); },
      reset: (ms?: number) => animateTo(fitCam(geoRef.current.art, tiltRef.current ? 1 : 0), ms),
      /** Fly to a point of the map. `shift` moves it right of the middle of the stage, and `shiftY` down (negative: up), by that many px, to clear a panel. */
      flyToPoint: (x: number, y: number, k: number, shift = 0, ms?: number, shiftY = 0) => animateTo(target(x, y, k, shift, shiftY), ms),
      /** Fly to a rectangle of the map, fitted to the stage minus `inset` px on the left and `insetY` px at the bottom. */
      flyToRect: (rect: [number, number, number, number], inset = 0, ms?: number, insetY = 0) => {
        const g = geoRef.current;
        const k = zoomForRect(rect, { w: g.stage.w - inset, h: (g.stage.h - insetsRef.current.top - insetsRef.current.bottom) * 0.9 - insetY }, g, { max: Math.min(maxRef.current, 3.5) });
        animateTo(target(rect[0] + rect[2] / 2, rect[1] + rect[3] / 2, k, inset / 2, -insetY / 2), ms);
      },
      /** Bring a point into view without changing the zoom (keyboard focus on a pin that is off screen). */
      ensureVisible: (x: number, y: number) => {
        const c = camRef.current;
        const g = geoRef.current;
        if (c.k <= 1.001) return;
        const s = project(c, g, pitchNow(), x, y);
        const mx = g.stage.w * 0.1, my = g.stage.h * 0.12;
        if (s.x > mx && s.x < g.stage.w - mx && s.y > my && s.y < g.stage.h - my) return;
        animateTo(target(x, y, c.k, 0), 360);
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animateTo]);

  // The wheel listener must be non-passive to stop the page scrolling, which React's onWheel is not.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if ((e.target as Element).closest?.(UI_SELECTOR)) return;
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
      if (delta === 0) return;
      const pinch = e.ctrlKey || e.metaKey;
      // Scrolling up zooms in, down zooms out. Past either limit the wheel goes on to scroll the page, so the map is never a
      // trap; but not while a gesture is still running (trackpad momentum would otherwise jump the page the moment a limit is hit).
      const c = camRef.current;
      const goal = glide.current?.k ?? c.k;
      const blocked = delta > 0 ? goal <= 1.0001 : goal >= maxRef.current - 0.0001;
      const now = performance.now();
      if (blocked && !pinch && now - lastCapture.current > WHEEL_HANDOFF_MS) return;
      e.preventDefault();
      lastCapture.current = now;
      if (blocked) return;
      const p = local(e);
      const next = clamp1(goal * Math.exp(-delta * (e.ctrlKey ? 0.012 : 0.0018)), maxRef.current);
      glideTo(next, p.x, p.y);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [commit, stop, glideTo]);

  const bind = {
    onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
      if ((e.target as Element).closest(UI_SELECTOR) || (e.pointerType === 'mouse' && e.button !== 0)) return;
      stop();
      const pts = pointers.current;
      const p = local(e);
      pts.set(e.pointerId, p);
      const g = gesture.current;
      if (pts.size === 1) {
        g.moved = false;
        g.dragging = false;
        g.origin = { x: e.clientX, y: e.clientY };
        g.at = unprojectAt(camRef.current, p.x, p.y);
      } else if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        g.lastDist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        g.lastMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        g.moved = true;
        g.dragging = true;
      }
    },
    onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
      const pts = pointers.current;
      if (!pts.has(e.pointerId)) return;
      const g = gesture.current;
      const p = local(e);
      pts.set(e.pointerId, p);

      if (pts.size >= 2) {
        const [a, b] = [...pts.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const c = camRef.current;
        const at = unprojectAt(c, g.lastMid.x, g.lastMid.y);
        const k = c.k * (dist / g.lastDist);
        let next = clampNow({ ...c, k });
        if (at) next = clampNow(anchor(next, geoRef.current, specRef.current, at, mid.x, mid.y));
        g.lastDist = dist;
        g.lastMid = mid;
        commit(next);
        return;
      }

      if (!g.dragging) {
        if (Math.hypot(e.clientX - g.origin.x, e.clientY - g.origin.y) < DRAG_SLOP) return;
        g.dragging = true;
        g.moved = true;
        stageRef.current?.setAttribute('data-grabbing', '');
        // Capture only now, so that a plain click still reaches the region or pin under the cursor.
        if (e.pointerType === 'mouse') { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ } }
      }
      const c = camRef.current;
      if (c.k > 1.001 && g.at) commit(clampNow(anchor(c, geoRef.current, specRef.current, g.at, p.x, p.y)));
    },
    onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
      const pts = pointers.current;
      pts.delete(e.pointerId);
      const g = gesture.current;
      if (pts.size === 1) {
        // One finger of a pinch is left: carry on panning with it.
        const [rest] = [...pts.values()];
        g.origin = { x: rest.x + (stageRef.current?.getBoundingClientRect().left ?? 0), y: rest.y + (stageRef.current?.getBoundingClientRect().top ?? 0) };
        g.at = unprojectAt(camRef.current, rest.x, rest.y);
      }
      if (pts.size === 0) { g.dragging = false; stageRef.current?.removeAttribute('data-grabbing'); }
    },
    /** A drag that ends over a region or pin must not also select it. */
    onClickCapture(e: ReactMouseEvent<HTMLDivElement>) {
      if (gesture.current.moved) { gesture.current.moved = false; e.stopPropagation(); e.preventDefault(); }
    },
    onPointerCancel(e: ReactPointerEvent<HTMLDivElement>) { bind.onPointerUp(e); },
  };

  /** Arrow keys pan, + / - zoom and 0 fits. (T and Esc belong to the page.) */
  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || (e.target as Element).closest('input,textarea,select')) return;
    const c = camRef.current;
    const g = geoRef.current;
    const pan = (dx: number, dy: number) => {
      if (c.k <= 1.001) return; // fitted: let the arrow keys scroll the page
      e.preventDefault();
      stop();
      const mid = centre();
      const at = unprojectAt(c, mid.x, mid.y);
      if (at) commit(clampNow(anchor(c, g, specRef.current, at, mid.x - dx * g.stage.w * KEY_PAN, mid.y - dy * g.stage.h * KEY_PAN)));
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

  return {
    stageRef, cam, geo, spec, pitch, bind, onKeyDown, api,
    /** Where a point of the map is on the stage right now. */
    toScreen: (x: number, y: number) => project(cam, geo, pitch, x, y),
    atMin: cam.k <= 1.001,
    atMax: cam.k >= max - 0.001,
  };
}
