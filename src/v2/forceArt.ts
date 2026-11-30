import type { ForceHue } from './config';

/**
 * Sigils and background patterns for the four energy cards. Everything is built on one argyle diamond so the set
 * reads as a family: Ambrosia is stitched, Nectar repeats itself (a Sierpinski diamond), Ichor is nested, and
 * Miasma is the same diamond with something pooled in it. The strings are generated once from fixed seeds, so the
 * artwork is identical on every render and never user-supplied.
 */

/* ---------------------------------------------------------------- helpers */

const W = 440;
const H = 320;

const fmt = (n: number) => Math.round(n * 10) / 10;
const even = (n: number) => ((n % 2) + 2) % 2 === 0;
type Pt = [number, number];

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(x: number, y: number, s: number) {
  let h = Math.imul(Math.round(x * 10) + 7919, 374761393) ^ Math.imul(Math.round(y * 10) + 104729, 668265263) ^ Math.imul(s, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const poly = (P: Pt[]) => 'M' + P.map((p) => `${fmt(p[0])} ${fmt(p[1])}`).join('L') + 'Z';
const seg = (p: Pt, q: Pt) => `M${fmt(p[0])} ${fmt(p[1])}L${fmt(q[0])} ${fmt(q[1])}`;

/** Pattern layers fill their card and anchor to the top right, where the sigil sits. */
const patternSvg = (inner: string) =>
  `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMin slice" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;

const sigilSvg = (inner: string) =>
  `<svg viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;

/** Diamond centres on a rhombic grid: x = j*a, y = i*b, with i + j even. */
function eachDiamond(a: number, b: number, cb: (x: number, y: number, i: number) => void) {
  for (let i = -1; i <= Math.ceil(H / b) + 1; i++) {
    for (let j = -2; j <= Math.ceil(W / a) + 2; j++) {
      if (even(i + j)) cb(j * a, i * b, i);
    }
  }
}

/* ---------------------------------------------------------------- argyle */

type ArgyleOpts = {
  a: number;
  b: number;
  seed: number;
  lineOpacity?: number;
  lineDash?: string;
  nodeRate?: number;
  nodeR?: number;
  noFill?: boolean;
  noStitch?: boolean;
  jitter?: number;
  shear?: number;
  drop?: number;
  stitchDrop?: number;
  fillB?: number;
  drips?: number;
};

/** Diamond edges, tinted alternate diamonds, and a dashed stitch through every centre. Options damage it for Miasma. */
function argyle(o: ArgyleOpts) {
  const { a, b, seed } = o;
  const edges: Record<string, 1> = {};
  const nodes: Record<string, 1> = {};
  let d = '';
  let st = '';
  let fill = '';
  let nd = '';
  let dr = '';
  const sh = (y: number) => (o.shear ? (hash(0, Math.round(y / b), seed + 3) - 0.5) * 2 * o.shear : 0);
  const pt = (x: number, y: number): Pt => {
    const j = o.jitter || 0;
    return [x + sh(y) + (j ? (hash(x, y, seed) - 0.5) * 2 * j : 0), y + (j ? (hash(x, y, seed + 1) - 0.5) * 2 * j : 0)];
  };
  eachDiamond(a, b, (x, y, i) => {
    const V: Pt[] = [[x, y - b], [x + a, y], [x, y + b], [x - a, y]];
    const P = V.map((v) => pt(v[0], v[1]));
    for (let k = 0; k < 4; k++) {
      const A = V[k];
      const B = V[(k + 1) % 4];
      const key = `${fmt(A[0])},${fmt(A[1])}|${fmt(B[0])},${fmt(B[1])}`;
      const rv = `${fmt(B[0])},${fmt(B[1])}|${fmt(A[0])},${fmt(A[1])}`;
      if (!edges[key] && !edges[rv]) {
        edges[key] = 1;
        if (!(o.drop && hash(A[0] + B[0], A[1] + B[1], seed + 5) < o.drop)) d += seg(P[k], P[(k + 1) % 4]);
      }
      const nk = `${fmt(A[0])},${fmt(A[1])}`;
      if (!nodes[nk]) {
        nodes[nk] = 1;
        if (hash(A[0], A[1], seed + 9) < (o.nodeRate || 0)) nd += `<circle cx="${fmt(P[k][0])}" cy="${fmt(P[k][1])}" r="${o.nodeR || 2.2}"/>`;
        if (o.drips && k === 2 && hash(A[0], A[1], seed + 13) < o.drips) {
          const L = 6 + hash(A[0], A[1], seed + 14) * 12;
          dr += `<path d="M${fmt(P[k][0])} ${fmt(P[k][1])}v${fmt(L)}" stroke-width="1.2"/><circle cx="${fmt(P[k][0])}" cy="${fmt(P[k][1] + L + 2.6)}" r="1.9"/>`;
        }
      }
    }
    const ev = even(i);
    if (!o.noFill && (ev || (o.fillB && hash(x, y, seed + 7) < o.fillB))) fill += `<path d="${poly(P)}" opacity="${ev ? 0.12 : 0.2}"/>`;
    if (!o.noStitch) {
      ([[a, b], [a, -b]] as Pt[]).forEach((s, si) => {
        if (o.stitchDrop && hash(x, y, seed + 20 + si) < o.stitchDrop) return;
        st += seg(pt(x, y), pt(x + s[0], y + s[1]));
      });
    }
  });
  return (
    `<g fill="currentColor" stroke="none">${fill}</g>` +
    `<path d="${d}" stroke-width="1" opacity="${o.lineOpacity || 0.55}"${o.lineDash ? ` stroke-dasharray="${o.lineDash}"` : ''}/>` +
    (o.noStitch ? '' : `<path d="${st}" stroke-width=".8" stroke-dasharray="2.5 4.5" opacity=".6"/>`) +
    `<g fill="currentColor" stroke="none" opacity=".85">${nd}</g>` +
    (dr ? `<g fill="currentColor" opacity=".8">${dr}</g>` : '')
  );
}

/* ---------------------------------------------------------------- patterns */

function ambrosiaPattern() {
  return patternSvg(argyle({ a: 24, b: 36, seed: 3, nodeRate: 0.3, nodeR: 2.3 }));
}

/** Nectar: every tinted diamond holds a Sierpinski diamond, three of four sub-diamonds kept at each of two levels. */
function nectarPattern() {
  const a = 24;
  const b = 36;
  let out = argyle({ a, b, seed: 2, lineOpacity: 0.5, nodeRate: 0.3, nodeR: 2, noFill: true });
  eachDiamond(a, b, (x, y, i) => {
    if (!even(i)) return;
    const cells: string[] = [];
    const go = (cx: number, cy: number, aa: number, bb: number, depth: number): void => {
      if (depth === 0) {
        cells.push(poly([[cx, cy - bb * 0.84], [cx + aa * 0.84, cy], [cx, cy + bb * 0.84], [cx - aa * 0.84, cy]]));
        return;
      }
      ([[cx - aa / 2, cy], [cx + aa / 2, cy], [cx, cy - bb / 2]] as Pt[]).forEach((c) => go(c[0], c[1], aa / 2, bb / 2, depth - 1));
    };
    go(x, y, a, b, 2);
    out += `<path d="${cells.join('')}" fill="currentColor" fill-opacity=".55" stroke-width=".6" opacity=".9"/>`;
  });
  return patternSvg(out);
}

/** Ichor: each tinted diamond holds nested diamonds, the stitch is dotted, and a few sparks drift. */
function ichorPattern() {
  const a = 24;
  const b = 36;
  let out = argyle({ a, b, seed: 6, lineOpacity: 0.5, lineDash: '1 5', noFill: true, noStitch: true });
  const rand = rng(17);
  eachDiamond(a, b, (x, y, i) => {
    if (even(i)) {
      ([[0.8, 0.65], [0.52, 0.8], [0.26, 1]] as Pt[]).forEach(([sc, op]) => {
        out += `<path d="M${x} ${fmt(y - b * sc)}L${fmt(x + a * sc)} ${y}L${x} ${fmt(y + b * sc)}L${fmt(x - a * sc)} ${y}Z" stroke-width="${sc < 0.3 ? 1.1 : 0.9}" opacity="${fmt(op * 0.8)}"/>`;
      });
      out += `<circle cx="${x}" cy="${y}" r="1.8" fill="currentColor" stroke="none"/>`;
    } else {
      out += `<circle cx="${x}" cy="${y}" r="1.3" fill="currentColor" stroke="none" opacity=".6"/>`;
    }
  });
  let sparks = '';
  for (let s = 0; s < 22; s++) {
    sparks += `<circle cx="${fmt(W * 0.35 + rand() * W * 0.65)}" cy="${fmt(rand() * H * 0.6)}" r="${fmt(0.6 + rand() * 1.2)}" opacity="${fmt(0.3 + rand() * 0.6)}"/>`;
  }
  return patternSvg(out + `<g fill="currentColor" stroke="none">${sparks}</g>`);
}

/** Miasma: the Ambrosia argyle, sheared, with dropped edges, broken stitching, slipped diamonds, cracks, drips and ash. */
function netherPattern() {
  const a = 24;
  const b = 36;
  const rand = rng(11);
  let out = argyle({ a, b, seed: 4, jitter: 4.5, shear: 5, drop: 0.24, stitchDrop: 0.4, fillB: 0.14, nodeRate: 0.15, nodeR: 1.8, drips: 0.14, lineOpacity: 0.5 });
  eachDiamond(a, b, (x, y) => {
    if (hash(x, y, 31) < 0.1) {
      out += `<path d="${poly([[x + 5, y - b + 4], [x + a + 5, y + 4], [x + 5, y + b + 4], [x - a + 5, y + 4]])}" stroke-width="1.3" opacity=".8"/>`;
    }
  });
  const crack = (x: number, y: number, angle: number, n: number) => {
    let p = `M${x} ${y}`;
    for (let i = 0; i < n; i++) {
      angle += (rand() - 0.5) * 1.1;
      const len = 16 + rand() * 18;
      x += Math.cos(angle) * len;
      y += Math.sin(angle) * len;
      p += `L${fmt(x)} ${fmt(y)}`;
    }
    return `<path d="${p}" stroke-width="1.6" opacity=".9"/>`;
  };
  out += crack(W - 6, 18, 2.5, 7) + crack(W - 120, 0, 1.9, 6) + crack(W - 40, 120, 2.9, 5);
  let ash = '';
  for (let i = 0; i < 46; i++) {
    ash += `<circle cx="${fmt(rand() * W)}" cy="${fmt(rand() * H)}" r="${fmt(0.5 + rand() * 1.6)}" opacity="${fmt(0.25 + rand() * 0.6)}"/>`;
  }
  return patternSvg(out + `<g fill="currentColor" stroke="none">${ash}</g>`);
}

/* ---------------------------------------------------------------- sigils (96 x 96, diamond half-sizes 28 x 40) */

const dia = (cx: number, cy: number, a: number, b: number) =>
  `M${fmt(cx)} ${fmt(cy - b)}L${fmt(cx + a)} ${fmt(cy)}L${fmt(cx)} ${fmt(cy + b)}L${fmt(cx - a)} ${fmt(cy)}Z`;

/** Ambrosia: the diamond, stitched through the centre, a hub and four corner nodes. */
function ambrosiaSigil() {
  return sigilSvg(
    '<path d="M48 8 L76 48 L48 88 L20 48 Z" stroke-width="3.6"/>' +
      '<path d="M34 28 L62 68 M62 28 L34 68" stroke-width="2.6" stroke-dasharray="1 6"/>' +
      '<circle cx="48" cy="48" r="6.5" fill="currentColor" stroke="none"/>' +
      '<g fill="currentColor" stroke="none"><circle cx="48" cy="8" r="3.6"/><circle cx="76" cy="48" r="3.6"/><circle cx="48" cy="88" r="3.6"/><circle cx="20" cy="48" r="3.6"/></g>',
  );
}

/** Nectar: a Sierpinski diamond, nine solid diamonds with the bottom of each split left open like a root. */
function nectarSigil() {
  const cells: string[] = [];
  const go = (cx: number, cy: number, a: number, b: number, depth: number): void => {
    if (depth === 0) {
      cells.push(dia(cx, cy, a * 0.84, b * 0.84));
      return;
    }
    ([[cx - a / 2, cy], [cx + a / 2, cy], [cx, cy - b / 2]] as Pt[]).forEach((c) => go(c[0], c[1], a / 2, b / 2, depth - 1));
  };
  go(48, 48, 28, 40, 2);
  return sigilSvg(`<path d="${dia(48, 48, 28, 40)}" stroke-width="3.4"/><path d="${cells.join('')}" fill="currentColor" stroke-width="1.2"/>`);
}

/** Ichor: nested diamonds around one point inside a dotted halo. */
function ichorSigil() {
  return sigilSvg(
    '<path d="M48 10 L73 48 L48 86 L23 48 Z" stroke-width="3.4"/><path d="M48 26 L61 48 L48 70 L35 48 Z" stroke-width="2.6"/>' +
      '<circle cx="48" cy="48" r="5" fill="currentColor" stroke="none"/>' +
      '<path d="M48 2 V5 M48 91 V94 M6 48 H16 M80 48 H90" stroke-width="2.4"/>' +
      '<circle cx="48" cy="48" r="43" stroke-width="1.6" stroke-dasharray="1 7"/>',
  );
}

/** Miasma: the diamond filled from below with a ragged edge, two dots above. */
function netherSigil() {
  return sigilSvg(
    `<path d="${dia(48, 48, 28, 40)}" stroke-width="3.4"/>` +
      '<path d="M25.6 56L33 50L40 58L48 49L56 59L63 51L70.4 56L48 88Z" fill="currentColor" stroke-width="1.6"/>' +
      '<g fill="currentColor" stroke="none"><circle cx="41" cy="38" r="2.8"/><circle cx="56" cy="31" r="2.2"/></g>',
  );
}

/* ---------------------------------------------------------------- public */

const SIGILS: Record<ForceHue, () => string> = {
  ambrosia: ambrosiaSigil,
  nectar: nectarSigil,
  ichor: ichorSigil,
  nether: netherSigil,
};

const PATTERNS: Record<ForceHue, () => string> = {
  ambrosia: ambrosiaPattern,
  nectar: nectarPattern,
  ichor: ichorPattern,
  nether: netherPattern,
};

const cache: { sigil: Partial<Record<ForceHue, string>>; pattern: Partial<Record<ForceHue, string>> } = { sigil: {}, pattern: {} };

/** SVG markup for an energy's sigil. Generated once and reused. */
export function forceSigil(hue: ForceHue): string {
  return (cache.sigil[hue] ??= SIGILS[hue]());
}

/** SVG markup for an energy's card pattern. Generated once and reused. */
export function forcePattern(hue: ForceHue): string {
  return (cache.pattern[hue] ??= PATTERNS[hue]());
}
