import type { MapShape, SchematicMap } from '../types/article';
import type { Rect } from './mapView';

const shapePath = (s: MapShape): string => {
  if (s.type === 'path') return s.d;
  if (s.type === 'circle') return `M${s.cx - s.r},${s.cy}a${s.r},${s.r} 0 1,0 ${2 * s.r},0a${s.r},${s.r} 0 1,0 ${-2 * s.r},0Z`;
  const pts = s.points.trim().split(/[\s,]+/).map(Number);
  let d = '';
  for (let i = 0; i + 1 < pts.length; i += 2) d += `${i ? 'L' : 'M'}${pts[i]},${pts[i + 1]}`;
  return `${d}Z`;
};

const SCALE = 0.5;

/**
 * The extent of a region where it is land. Region shapes overshoot the coast (they are clipped when drawn), so their own
 * bounding box is mostly sea; this paints the shape through the land outline on a small canvas and reads off what is left.
 * Browser only: returns null where there is no canvas.
 */
export function landBounds(map: SchematicMap, shape: MapShape): Rect | null {
  if (typeof document === 'undefined') return null;
  const [x0, y0, w, h] = map.viewBox;
  const make = () => {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * SCALE);
    c.height = Math.ceil(h * SCALE);
    const g = c.getContext('2d', { willReadFrequently: true });
    g?.setTransform(SCALE, 0, 0, SCALE, -x0 * SCALE, -y0 * SCALE);
    return { c, g };
  };
  const region = make();
  const land = make();
  if (!region.g || !land.g || typeof Path2D === 'undefined') return null;
  try {
    land.g.fill(new Path2D(map.land));
    if (map.landPatch) land.g.fill(new Path2D(map.landPatch));
    region.g.fill(new Path2D(shapePath(shape)));
    region.g.setTransform(1, 0, 0, 1, 0, 0);
    region.g.globalCompositeOperation = 'destination-in';
    region.g.drawImage(land.c, 0, 0);
    const { data, width, height } = region.g.getImageData(0, 0, region.c.width, region.c.height);
    let minX = width, minY = height, maxX = -1, maxY = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] > 8) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
      }
    }
    if (maxX < 0) return null;
    return [x0 + minX / SCALE, y0 + minY / SCALE, (maxX - minX + 1) / SCALE, (maxY - minY + 1) / SCALE];
  } catch {
    return null;
  }
}
