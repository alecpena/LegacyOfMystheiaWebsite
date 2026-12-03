// Pan and zoom maths for the map, kept free of React and the DOM so it can be tested.
//
// A view is the centre of what is visible (in map units, the space of `schematic.json`) and a zoom factor `k`.
// k = 1 shows the whole `base` rectangle; k = 2 shows half its width and height. The visible rectangle always has
// the base's aspect ratio, so the map keeps its height on the page while it zooms.

export type Rect = [x: number, y: number, w: number, h: number];
export interface MapView { cx: number; cy: number; k: number }

export const MIN_ZOOM = 1;
/** The painting is 2320 px wide, so 2.5x is still sharp; the limit is kept low and can be raised (artwork.maxZoom) up to about 5x before the art looks soft. */
export const DEFAULT_MAX_ZOOM = 2.5;
/** Zoomed out, only the region names show. From PLACES_ZOOM the landmark pins fade in and the region names fade out; at PLACES_FULL the swap is complete. */
export const PLACES_ZOOM = 1.2;
export const PLACES_FULL = 1.5;

export const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));

export const fitView = (base: Rect): MapView => ({ cx: base[0] + base[2] / 2, cy: base[1] + base[3] / 2, k: MIN_ZOOM });

/** Keep the zoom in range and the visible rectangle inside the base. */
export function clampView(v: MapView, base: Rect, max: number): MapView {
  const k = clamp(v.k, MIN_ZOOM, Math.max(MIN_ZOOM, max));
  const hw = base[2] / k / 2;
  const hh = base[3] / k / 2;
  return { k, cx: clamp(v.cx, base[0] + hw, base[0] + base[2] - hw), cy: clamp(v.cy, base[1] + hh, base[1] + base[3] - hh) };
}

export function viewRect(v: MapView, base: Rect): Rect {
  const w = base[2] / v.k;
  const h = base[3] / v.k;
  return [v.cx - w / 2, v.cy - h / 2, w, h];
}

/**
 * Zoom by `factor`, keeping the point under (fx, fy) fixed on screen. fx and fy run from 0 to 1 across the visible
 * rectangle, so the cursor, the middle of a pinch or the centre (0.5, 0.5) all work the same way.
 */
export function zoomAt(v: MapView, base: Rect, max: number, factor: number, fx: number, fy: number): MapView {
  const k = clamp(v.k * factor, MIN_ZOOM, Math.max(MIN_ZOOM, max));
  const [x, y, w, h] = viewRect(v, base);
  const ax = x + fx * w;
  const ay = y + fy * h;
  const nw = base[2] / k;
  const nh = base[3] / k;
  return clampView({ k, cx: ax - fx * nw + nw / 2, cy: ay - fy * nh + nh / 2 }, base, max);
}

/** Move the view by (dx, dy) map units. */
export const panBy = (v: MapView, base: Rect, max: number, dx: number, dy: number): MapView => clampView({ ...v, cx: v.cx + dx, cy: v.cy + dy }, base, max);

/** The view that shows `rect` with some air around it. A small rectangle is not zoomed past `max`, a huge one not below `minK`. */
export function viewForRect(rect: Rect, base: Rect, max: number, { pad = 1.2, minK = 1.3 }: { pad?: number; minK?: number } = {}): MapView {
  const fit = Math.min(base[2] / (rect[2] * pad), base[3] / (rect[3] * pad));
  return clampView({ k: clamp(fit, minK, max), cx: rect[0] + rect[2] / 2, cy: rect[1] + rect[3] / 2 }, base, max);
}

export const viewForPoint = (x: number, y: number, k: number, base: Rect, max: number): MapView => clampView({ k, cx: x, cy: y }, base, max);

/** Is (x, y) inside the visible rectangle, leaving a margin of `inset` (a fraction of its size) at each edge? */
export function isVisible(v: MapView, base: Rect, x: number, y: number, inset = 0.1): boolean {
  const [rx, ry, rw, rh] = viewRect(v, base);
  return x >= rx + rw * inset && x <= rx + rw * (1 - inset) && y >= ry + rh * inset && y <= ry + rh * (1 - inset);
}

/** Ease for the fly-to animation. */
export const easeInOutCubic = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** A step on the way between two views; the zoom is interpolated in log space so it feels even. */
export function lerpView(a: MapView, b: MapView, t: number): MapView {
  return { k: a.k * Math.pow(b.k / a.k, t), cx: a.cx + (b.cx - a.cx) * t, cy: a.cy + (b.cy - a.cy) * t };
}
