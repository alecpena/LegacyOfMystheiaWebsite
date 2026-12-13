// Camera maths for the immersive map, kept free of React and the DOM so it can be tested.
//
// The map is a flat plane (the painting) seen through a CSS 3D camera:
//
//   .ix-scene  { perspective: PERSPECTIVE; perspective-origin: 50% ORIGIN_Y }
//   .ix-plane  { transform: rotateX(pitch) scale(k) translate(tx, ty) }   (transform-origin: centre of the stage)
//
// `project` and `unproject` are the exact algebra of that transform, so pointer positions can be turned back into
// map units (drag, zoom at the cursor, pinch) and map units into screen positions (pins, the mini-map footprint).
// The view is described by the point of the map at the centre of the stage (cx, cy), a zoom `k` and a tilt blend `t`.

export interface Cam { cx: number; cy: number; k: number; /** 0 = flat, 1 = fully tilted for this zoom. Animated by the tilt switch. */ t: number }
export interface Size { w: number; h: number }

/**
 * Size of the plane on screen at k = 1, and the stage it sits in. `lift` is how far (px, negative = up) the middle of the plane
 * is from the middle of the stage: the map is centred in the space left between the toolbar at the top and the rail at the bottom.
 */
export interface Geometry { stage: Size; art: Size; W: number; H: number; lift: number }

/** Space (px) taken at the top and bottom of the stage by the page's own controls. */
export interface Insets { top: number; bottom: number }

export interface TiltSpec {
  /** Pitch, in degrees, at the maximum zoom. */
  theta: number;
  /** Zoom at which the tilt starts. */
  from: number;
  /** Zoom at which it is complete. */
  to: number;
}

export const PERSPECTIVE = 1500;
/** Where the camera looks from, as a fraction of the stage height (above the centre, so the view leans over the map). */
export const ORIGIN_Y = 0.36;
export const MIN_ZOOM = 1;
export const TILT_FROM = 1.1;
/** The tilt is complete by this zoom at the latest, so a higher zoom limit (sharper art) does not flatten the lean at mid zooms. */
export const TILT_TO_CAP = 4;
export const THETA_DESKTOP = 48;
export const THETA_NARROW = 30;
/** The map fills this much of the stage at k = 1, leaving a margin of sea. */
const FILL = 0.94;

export const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));
const smooth = (t: number): number => t * t * (3 - 2 * t);
const rad = (deg: number): number => (deg * Math.PI) / 180;

export const tiltSpec = (max: number, narrow: boolean): TiltSpec => ({ theta: narrow ? THETA_NARROW : THETA_DESKTOP, from: TILT_FROM, to: Math.max(Math.min(max, TILT_TO_CAP), TILT_FROM + 0.1) });

/** The pitch (degrees) at zoom `k`: 0 until `from`, easing to `theta` at `to`, scaled by the blend `t`. */
export function pitchAt(k: number, t: number, spec: TiltSpec): number {
  const u = clamp(Math.log(k / spec.from) / Math.log(spec.to / spec.from), 0, 1);
  return spec.theta * smooth(u) * clamp(t, 0, 1);
}

/** How the plane is sized for a stage: the whole map fits by height (between the insets), or by width on a narrow stage. */
export function fitGeometry(stage: Size, art: Size, insets: Insets = { top: 0, bottom: 0 }): Geometry {
  const ratio = art.w / art.h;
  const usable = Math.max(1, stage.h - insets.top - insets.bottom);
  const H = Math.max(1, Math.min(usable * FILL, (stage.w * 0.98) / ratio));
  return { stage, art, W: H * ratio, H, lift: (insets.top - insets.bottom) / 2 };
}

/** The middle of the space the map is fitted to. */
export const middle = (g: Geometry): Screen => ({ x: g.stage.w / 2, y: g.stage.h / 2 + g.lift });

export const clampCam = (c: Cam, art: Size, max: number): Cam => ({
  k: clamp(c.k, MIN_ZOOM, Math.max(MIN_ZOOM, max)),
  cx: clamp(c.cx, 0, art.w),
  cy: clamp(c.cy, 0, art.h),
  t: clamp(c.t, 0, 1),
});

export const fitCam = (art: Size, t = 1): Cam => ({ cx: art.w / 2, cy: art.h / 2, k: 1, t });

export interface Screen { x: number; y: number }

/** The CSS `transform` of the plane for a camera. */
export function planeTransform(c: Cam, g: Geometry, pitch: number): string {
  const tx = -(c.cx / g.art.w - 0.5) * g.W;
  const ty = -(c.cy / g.art.h - 0.5) * g.H;
  return `rotateX(${pitch.toFixed(3)}deg) scale(${c.k.toFixed(5)}) translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px)`;
}

/** Where a point of the map (map units) lands on the stage (px from its top left). `scale` is the extra perspective scale there. */
export function project(c: Cam, g: Geometry, pitch: number, x: number, y: number): Screen & { scale: number } {
  const a = ((x - c.cx) / g.art.w) * g.W;
  const b = ((y - c.cy) / g.art.h) * g.H;
  const X = c.k * a;
  const Y = c.k * b;
  const p = rad(pitch);
  const s = PERSPECTIVE / (PERSPECTIVE - Y * Math.sin(p));
  const oy = ORIGIN_Y * g.stage.h;
  const d0 = g.stage.h / 2 + g.lift - oy;
  return { x: g.stage.w / 2 + X * s, y: oy + (d0 + Y * Math.cos(p)) * s, scale: s };
}

/** The point of the map (map units) under a stage position, or null above the horizon. The inverse of `project`. */
export function unproject(c: Cam, g: Geometry, pitch: number, sx: number, sy: number): { x: number; y: number } | null {
  const p = rad(pitch);
  const oy = ORIGIN_Y * g.stage.h;
  const d0 = g.stage.h / 2 + g.lift - oy;
  const dx = sx - g.stage.w / 2;
  const dy = sy - oy;
  const denom = PERSPECTIVE * Math.cos(p) + dy * Math.sin(p);
  if (denom <= 1e-6) return null;
  const Y = (PERSPECTIVE * (dy - d0)) / denom;
  const room = PERSPECTIVE - Y * Math.sin(p);
  if (room <= 1e-6) return null;
  const s = PERSPECTIVE / room;
  const X = dx / s;
  return { x: c.cx + ((X / c.k) * g.art.w) / g.W, y: c.cy + ((Y / c.k) * g.art.h) / g.H };
}

/**
 * Move the camera so the map point `at` sits under the stage position (sx, sy). Used after the zoom or the pitch changed
 * and for dragging: the point you grabbed stays under your finger. Two passes are enough because the pitch is fixed here.
 */
export function anchor(c: Cam, g: Geometry, spec: TiltSpec, at: { x: number; y: number }, sx: number, sy: number): Cam {
  let cam = c;
  for (let i = 0; i < 3; i++) {
    const now = unproject(cam, g, pitchAt(cam.k, cam.t, spec), sx, sy);
    if (!now) break;
    cam = { ...cam, cx: cam.cx + (at.x - now.x), cy: cam.cy + (at.y - now.y) };
  }
  return cam;
}

/** Zoom by `factor` keeping the map under the stage position (sx, sy) where it is. */
export function zoomAtScreen(c: Cam, g: Geometry, spec: TiltSpec, max: number, factor: number, sx: number, sy: number): Cam {
  const at = unproject(c, g, pitchAt(c.k, c.t, spec), sx, sy);
  const k = clamp(c.k * factor, MIN_ZOOM, Math.max(MIN_ZOOM, max));
  const next = { ...c, k };
  return clampCam(at ? anchor(next, g, spec, at, sx, sy) : next, g.art, max);
}

/** The camera that shows (x, y) at zoom `k`, with that point at `target` on the stage (default the middle). */
export function camFor(x: number, y: number, k: number, t: number, g: Geometry, spec: TiltSpec, max: number, target: Screen = middle(g)): Cam {
  const base = clampCam({ cx: x, cy: y, k, t }, g.art, max);
  return clampCam(anchor(base, g, spec, { x, y }, target.x, target.y), g.art, max);
}

/** The zoom at which a map rectangle fits a stage area, with some air around it. */
export function zoomForRect(rect: [number, number, number, number], area: Size, g: Geometry, { pad = 1.25, min = 1.25, max }: { pad?: number; min?: number; max: number }): number {
  const wpx = (rect[2] / g.art.w) * g.W;
  const hpx = (rect[3] / g.art.h) * g.H;
  return clamp(Math.min(area.w / (wpx * pad), area.h / (hpx * pad)), min, max);
}

/** Interpolate between two cameras; the zoom is interpolated in log space so it feels even. */
export function lerpCam(a: Cam, b: Cam, u: number): Cam {
  return { k: a.k * Math.pow(b.k / a.k, u), cx: a.cx + (b.cx - a.cx) * u, cy: a.cy + (b.cy - a.cy) * u, t: a.t + (b.t - a.t) * u };
}

/** The ground the stage shows, as the four corners in map units (top left, top right, bottom right, bottom left); null above the horizon. */
export function footprint(c: Cam, g: Geometry, spec: TiltSpec): ({ x: number; y: number } | null)[] {
  const pitch = pitchAt(c.k, c.t, spec);
  const { w, h } = g.stage;
  return [[0, 0], [w, 0], [w, h], [0, h]].map(([sx, sy]) => unproject(c, g, pitch, sx, sy));
}

/** The footprint as polygon points in 0..100 of the art, with the edges of the art as the limit. */
export function footprintPoints(c: Cam, g: Geometry, spec: TiltSpec): string {
  const pts = footprint(c, g, spec);
  const fallback = [{ x: 0, y: 0 }, { x: g.art.w, y: 0 }, { x: g.art.w, y: g.art.h }, { x: 0, y: g.art.h }];
  return pts
    .map((p, i) => p ?? fallback[i])
    .map((p) => `${(clamp(p.x / g.art.w, 0, 1) * 100).toFixed(1)},${(clamp(p.y / g.art.h, 0, 1) * 100).toFixed(1)}`)
    .join(' ');
}

export const easeInOutCubic = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
