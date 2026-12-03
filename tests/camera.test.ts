import { describe, expect, it } from 'vitest';
import {
  anchor, camFor, clampCam, fitCam, fitGeometry, footprint, lerpCam, middle, pitchAt, planeTransform, project, tiltSpec, unproject, zoomAtScreen,
  THETA_DESKTOP, THETA_NARROW, type Cam, type Size,
} from '../src/v2/camera';

const art: Size = { w: 670, h: 855 };
const stage: Size = { w: 1440, h: 780 };
const geo = fitGeometry(stage, art);
const MAX = 2.5;
const spec = tiltSpec(MAX, false);
const close = (a: number, b: number, d = 5) => expect(a).toBeCloseTo(b, d);

describe('pitch', () => {
  it('is flat when zoomed out and reaches theta at the maximum zoom', () => {
    expect(pitchAt(1, 1, spec)).toBe(0);
    expect(pitchAt(1.1, 1, spec)).toBe(0);
    close(pitchAt(MAX, 1, spec), THETA_DESKTOP);
  });
  it('grows with the zoom', () => {
    let last = -1;
    for (const k of [1, 1.2, 1.5, 1.8, 2.1, 2.5]) { const p = pitchAt(k, 1, spec); expect(p).toBeGreaterThanOrEqual(last); last = p; }
  });
  it('is scaled by the tilt blend, and zero when the tilt is off', () => {
    close(pitchAt(MAX, 0.5, spec), THETA_DESKTOP / 2);
    expect(pitchAt(MAX, 0, spec)).toBe(0);
  });
  it('is gentler on a narrow screen', () => {
    close(pitchAt(MAX, 1, tiltSpec(MAX, true)), THETA_NARROW);
  });
});

describe('geometry', () => {
  it('fits the whole map by height on a wide stage and by width on a narrow one', () => {
    expect(geo.H).toBeCloseTo(stage.h * 0.94, 5);
    close(geo.W / geo.H, art.w / art.h);
    const phone = fitGeometry({ w: 390, h: 700 }, art);
    expect(phone.W).toBeLessThanOrEqual(390);
    close(phone.W / phone.H, art.w / art.h);
  });
});

describe('project and unproject', () => {
  const cams: Cam[] = [fitCam(art, 1), { cx: 300, cy: 500, k: 1.7, t: 1 }, { cx: 520, cy: 480, k: 2.5, t: 1 }, { cx: 100, cy: 120, k: 2.2, t: 0.4 }];

  it('puts the camera centre mid-stage when flat, and a little below the middle point of the view when tilted', () => {
    const flat = project({ cx: 300, cy: 500, k: 2, t: 0 }, geo, 0, 300, 500);
    close(flat.x, stage.w / 2); close(flat.y, stage.h / 2);
    const tilted = project({ cx: 300, cy: 500, k: 2, t: 1 }, geo, 30, 300, 500);
    close(tilted.x, stage.w / 2); close(tilted.y, stage.h / 2);
  });

  it('round-trips a map point through the screen at every pitch', () => {
    for (const c of cams) {
      const pitch = pitchAt(c.k, c.t, spec);
      for (const [x, y] of [[335, 427], [100, 700], [560, 200], [20, 20]]) {
        const s = project(c, geo, pitch, x, y);
        const back = unproject(c, geo, pitch, s.x, s.y)!;
        close(back.x, x, 4); close(back.y, y, 4);
      }
    }
  });

  it('looks beyond the horizon as null', () => {
    expect(unproject({ cx: 335, cy: 427, k: 2, t: 1 }, geo, 80, 700, -20000)).toBeNull();
  });

  it('shrinks the far side and enlarges the near side when tilted', () => {
    const c: Cam = { cx: 335, cy: 427, k: 2.5, t: 1 };
    const pitch = pitchAt(c.k, c.t, spec);
    expect(project(c, geo, pitch, 335, 300).scale).toBeLessThan(1);
    expect(project(c, geo, pitch, 335, 560).scale).toBeGreaterThan(1);
  });

  it('is the same transform the CSS applies: a flat plane at k = 1 fills H', () => {
    const top = project(fitCam(art, 0), geo, 0, 335, 0);
    const bottom = project(fitCam(art, 0), geo, 0, 335, art.h);
    close(bottom.y - top.y, geo.H);
    expect(planeTransform(fitCam(art), geo, 0)).toBe('rotateX(0.000deg) scale(1.00000) translate(0.00px, 0.00px)');
  });
});

describe('insets (the space taken by the toolbar and the rail)', () => {
  const inset = fitGeometry(stage, art, { top: 70, bottom: 130 });

  it('fits the map between the insets and centres it in the space left', () => {
    expect(inset.H).toBeLessThanOrEqual(stage.h - 200);
    expect(inset.lift).toBe(-30);
    expect(middle(inset)).toEqual({ x: stage.w / 2, y: stage.h / 2 - 30 });
    const top = project(fitCam(art, 0), inset, 0, 335, 0);
    const bottom = project(fitCam(art, 0), inset, 0, 335, art.h);
    expect(top.y).toBeGreaterThanOrEqual(70);
    expect(bottom.y).toBeLessThanOrEqual(stage.h - 130);
  });

  it('still round-trips, tilted or not, and still anchors', () => {
    for (const c of [{ cx: 300, cy: 500, k: 1.7, t: 1 }, { cx: 520, cy: 480, k: 2.5, t: 1 }] as Cam[]) {
      const pitch = pitchAt(c.k, c.t, spec);
      const s = project(c, inset, pitch, 410, 380);
      const back = unproject(c, inset, pitch, s.x, s.y)!;
      close(back.x, 410, 4); close(back.y, 380, 4);
      const mid = project(c, inset, pitch, c.cx, c.cy);
      close(mid.x, stage.w / 2, 3); close(mid.y, stage.h / 2 - 30, 3);
    }
    const c: Cam = { cx: 335, cy: 427, k: 2.4, t: 1 };
    const pitch = pitchAt(c.k, c.t, spec);
    const grabbed = unproject(c, inset, pitch, 700, 450)!;
    const moved = anchor(c, inset, spec, grabbed, 640, 380);
    const under = unproject(moved, inset, pitch, 640, 380)!;
    close(under.x, grabbed.x, 3); close(under.y, grabbed.y, 3);
  });
});

describe('anchoring', () => {
  it('keeps the map under the cursor while zooming, tilted or not', () => {
    for (const t of [0, 1]) {
      const c: Cam = { cx: 335, cy: 427, k: 1.4, t };
      const sx = 900, sy = 300;
      const before = unproject(c, geo, pitchAt(c.k, c.t, spec), sx, sy)!;
      const z = zoomAtScreen(c, geo, spec, MAX, 1.6, sx, sy);
      expect(z.k).toBeCloseTo(2.24, 5);
      const after = unproject(z, geo, pitchAt(z.k, z.t, spec), sx, sy)!;
      close(after.x, before.x, 3); close(after.y, before.y, 3);
    }
  });

  it('drags the map one for one: the grabbed point follows the pointer', () => {
    const c: Cam = { cx: 335, cy: 427, k: 2.4, t: 1 };
    const pitch = pitchAt(c.k, c.t, spec);
    const grabbed = unproject(c, geo, pitch, 700, 450)!;
    const moved = anchor(c, geo, spec, grabbed, 640, 380);
    const under = unproject(moved, geo, pitch, 640, 380)!;
    close(under.x, grabbed.x, 3); close(under.y, grabbed.y, 3);
  });

  it('cannot zoom past the limits', () => {
    expect(zoomAtScreen(fitCam(art), geo, spec, MAX, 0.1, 700, 400).k).toBe(1);
    expect(zoomAtScreen(fitCam(art), geo, spec, MAX, 99, 700, 400).k).toBe(MAX);
  });

  it('keeps the camera centre on the art', () => {
    const c = clampCam({ cx: -50, cy: 5000, k: 9, t: 2 }, art, MAX);
    expect(c).toEqual({ cx: 0, cy: art.h, k: MAX, t: 1 });
  });
});

describe('camFor', () => {
  it('shows a point at the requested place on the stage', () => {
    const target = { x: stage.w / 2 + 180, y: stage.h / 2 };
    const c = camFor(448, 634, 2.3, 1, geo, spec, MAX, target);
    const s = project(c, geo, pitchAt(c.k, c.t, spec), 448, 634);
    close(s.x, target.x, 2); close(s.y, target.y, 2);
  });
});

describe('footprint', () => {
  it('is the whole map when fitted and flat', () => {
    const f = footprint(fitCam(art, 1), geo, spec);
    expect(f.every(Boolean)).toBe(true);
    expect(f[0]!.x).toBeLessThan(0); // sea around the map
  });
  it('is a trapezoid wider on the far side when tilted', () => {
    const c: Cam = { cx: 335, cy: 427, k: 2.5, t: 1 };
    const [tl, tr, br, bl] = footprint(c, geo, spec) as { x: number; y: number }[];
    expect(tr.x - tl.x).toBeGreaterThan(br.x - bl.x);
    expect(tl.y).toBeLessThan(bl.y);
  });
});

describe('lerpCam', () => {
  it('moves between two cameras and interpolates the zoom in log space', () => {
    const a: Cam = { cx: 0, cy: 0, k: 1, t: 0 };
    const b: Cam = { cx: 100, cy: 200, k: 4, t: 1 };
    expect(lerpCam(a, b, 0)).toEqual(a);
    expect(lerpCam(a, b, 1)).toEqual(b);
    close(lerpCam(a, b, 0.5).k, 2);
    close(lerpCam(a, b, 0.5).t, 0.5);
  });
});
