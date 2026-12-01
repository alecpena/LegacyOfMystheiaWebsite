import { describe, expect, it } from 'vitest';
import {
  clampView, easeInOutCubic, fitView, isVisible, lerpView, panBy, viewForPoint, viewForRect, viewRect, zoomAt,
  DEFAULT_MAX_ZOOM, type Rect,
} from '../src/v2/mapView';

const base: Rect = [0, 0, 670, 855];
const MAX = DEFAULT_MAX_ZOOM;
const close = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);

describe('map view maths', () => {
  it('starts fitted: the whole base, centred', () => {
    const v = fitView(base);
    expect(v).toEqual({ cx: 335, cy: 427.5, k: 1 });
    expect(viewRect(v, base)).toEqual(base);
  });

  it('keeps the base aspect ratio at every zoom', () => {
    for (const k of [1, 1.7, 2.5]) {
      const [, , w, h] = viewRect({ cx: 335, cy: 430, k }, base);
      close(w / h, base[2] / base[3]);
    }
  });

  it('cannot zoom out past the fit or in past the maximum', () => {
    expect(zoomAt(fitView(base), base, MAX, 0.2, 0.5, 0.5).k).toBe(1);
    expect(zoomAt(fitView(base), base, MAX, 50, 0.5, 0.5).k).toBe(MAX);
  });

  it('keeps the point under the cursor fixed while zooming', () => {
    const v0 = clampView({ cx: 300, cy: 400, k: 1.5 }, base, MAX);
    for (const [fx, fy] of [[0.2, 0.7], [0.5, 0.5], [0.9, 0.1]]) {
      const [x, y, w, h] = viewRect(v0, base);
      const ax = x + fx * w, ay = y + fy * h;
      const v1 = zoomAt(v0, base, MAX, 1.3, fx, fy);
      const [x1, y1, w1, h1] = viewRect(v1, base);
      close(x1 + fx * w1, ax);
      close(y1 + fy * h1, ay);
    }
  });

  it('never shows anything outside the base', () => {
    const lo = panBy(fitView(base), base, MAX, -9999, -9999);
    expect(lo).toEqual(fitView(base)); // fitted: nothing to pan
    const z = clampView({ cx: 0, cy: 0, k: 2 }, base, MAX);
    expect(viewRect(z, base).slice(0, 2)).toEqual([0, 0]);
    const far = panBy(z, base, MAX, 9999, 9999);
    const [x, y, w, h] = viewRect(far, base);
    close(x + w, 670);
    close(y + h, 855);
  });

  it('works inside a base that is not at the origin (the phone crop)', () => {
    const focus: Rect = [14, 14, 642, 831];
    const v = zoomAt(fitView(focus), focus, MAX, 2, 0, 0);
    const [x, y] = viewRect(v, focus);
    close(x, 14);
    close(y, 14);
  });

  it('frames a rectangle with air around it, within the zoom limits', () => {
    const small = viewForRect([300, 400, 20, 20], base, MAX);
    expect(small.k).toBe(MAX);
    const huge = viewForRect([0, 0, 670, 855], base, MAX);
    expect(huge.k).toBe(1.3);
    const mid = viewForRect([100, 100, 300, 300], base, MAX);
    expect(mid.k).toBeGreaterThan(1.3);
    expect(isVisible(mid, base, 250, 250, 0)).toBe(true);
  });

  it('centres on a point as far as the edges allow', () => {
    const v = viewForPoint(5, 5, 2.2, base, MAX);
    expect(viewRect(v, base)[0]).toBe(0);
    const mid = viewForPoint(335, 430, 2.2, base, MAX);
    expect(mid.cx).toBe(335);
  });

  it('reports whether a point is on screen, with a margin', () => {
    const v = viewForPoint(335, 430, 2, base, MAX);
    expect(isVisible(v, base, 335, 430)).toBe(true);
    expect(isVisible(v, base, 5, 5)).toBe(false);
  });

  it('eases from 0 to 1 and interpolates the zoom evenly', () => {
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(0.5)).toBe(0.5);
    const mid = lerpView({ cx: 0, cy: 0, k: 1 }, { cx: 100, cy: 50, k: 4 }, 0.5);
    close(mid.k, 2);
    expect(mid).toMatchObject({ cx: 50, cy: 25 });
  });
});
