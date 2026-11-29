"""Draft 2 of the Mystheia outline: a larger Forbidden Lands, plus the Arohani islands in the West.

Inputs
  * the existing outline (build_map.py, unchanged), and
  * the author's red sketch drawn over the first map art (art-source/map/sketch-v2-forbidden-arohani.webp, 1407 x 1804).
    The art sits in that sketch at x 275, y 415, 1:1 (1132 x 1389), and the old guide silhouette fills the same frame, so
    the old outline is placed at the same offset and scale and the red shapes are added to it.

What the red shapes become (their sizes and positions are the author's own, only smoothed):
  forbidden-main     the big outline: the Forbidden Lands grow to the north and west and swallow the cloud islands beside them
  forbidden-islands  the cluster off the north-east
  outer-islands      small islets in the north-east and south-east seas
  arohani-islands    the islands in the West (the Arohani are "the small fertile islands around Mystheia"); the islet off the
                     Forbidden Lands' west coast is NOT one of them, it belongs to the Forbidden Lands

Writes (all in docs/map-mockup/):
  silhouette-v2-1407x1804.png        white land on black sea, same format as the old guide
  silhouette-v2.svg                  the same outline as a vector, one path per landmass
  guide-regions-v2-1407x1804.png     flat colour per region, for segmentation / colour guides
  mystheia-map-mockup-v2.svg / .png  the schematic mockup, in the style of the first one
  silhouette-v2-over-sketch.jpg      the new outline drawn over the sketch, to check it
  v2-sketch-shapes.json              the traced sketch shapes (so the sketch image is only needed to re-trace)

Run:  python3 docs/map-mockup/build_map_v2.py [--retrace]      (needs numpy + opencv-python-headless; PNGs need Playwright's Chromium)
Nothing here touches src/content/map/schematic.json: the site keeps the first outline until the new art is approved.
"""
import json
import os
import re
import subprocess
import sys
import tempfile

import cv2
import numpy as np

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_map as bm  # noqa: E402  (the first outline; imported, never modified)

SKETCH = os.path.join(HERE, '..', '..', 'art-source', 'map', 'sketch-v2-forbidden-arohani.webp')
SHAPES_JSON = os.path.join(HERE, 'v2-sketch-shapes.json')

W, H = 1407, 1804          # canvas = the sketch, in pixels
OX, OY = 275, 415          # where the old art / silhouette sits in the sketch
OLD_VB = bm.VIEWBOX        # [91, 5, 670, 822]: the old silhouette's frame, in map units
SW, SH = 1132, 1389        # its size in sketch pixels
S = 2                      # supersampling for the raster work

to_px = lambda u, v: (OX + (u - OLD_VB[0]) * SW / OLD_VB[2], OY + (v - OLD_VB[1]) * SH / OLD_VB[3])
to_map = lambda x, y: (OLD_VB[0] + (x - OX) * OLD_VB[2] / SW, OLD_VB[1] + (y - OY) * OLD_VB[3] / SH)
F = SW / OLD_VB[2]         # sketch px per map unit


# ------------------------------------------------------------------ region borders changed for draft 2 (sketch pixels, as in build_map.py)
FAR = bm.FAR
_EAST_N = [(458, 295), (446, 302), (442, 330), (447, 365), (455, 395), (452, 418)]
# the Ominous North now reaches up to the coast at its east end (that strip used to count as Forbidden Lands)
FORBIDDEN2 = bm.region_path([
    ('M', [(-FAR, 331), (237, 331)]),
    ('S', [(300, 323), (358, 322), (380, 298), (392, 262)]),
    ('L', [(392, 240), (470, 240), (470, 284), (FAR, 284), (FAR, -FAR), (-FAR, -FAR)]),
])
NORTH2 = bm.region_path([
    ('M', [(237, 331)]),
    ('S', [(300, 323), (358, 322), (380, 298), (392, 262)]),
    ('L', [(392, 240), (470, 240), (463, 276)]),
    ('S', _EAST_N),
    ('S', [(443, 417), (413, 420), (397, 417), (377, 427), (360, 425), (347, 430), (340, 460), (320, 463), (307, 443), (290, 430), (280, 423), (260, 423),
           (243, 422), (237, 415), (257, 400), (262, 387)]),
])
# one smooth West/South border: from the Central Lands' south-west edge down to the neck of the south peninsula, then straight across the bay
WS_BORDER = [(296, 488), (289, 505), (278, 528), (247, 550)]
WEST2 = bm.region_path([
    ('M', [(-FAR, 380), (262, 380), (262, 387)]),
    ('S', [(257, 400), (237, 415), (243, 422), (260, 423), (280, 423), (290, 430), (307, 443), (320, 458), (335, 466), (337, 478)]),
    ('S', [(313, 480)] + WS_BORDER),
    ('L', [(222, 556), (208, 566), (200, 580), (-FAR, 580)]),
])
SOUTH2 = bm.region_path([
    ('M', [(247, 550)]),
    ('S', list(reversed(WS_BORDER[:-1])) + [(305, 480), (305, 463), (313, 452), (323, 450), (332, 463), (343, 477), (350, 493), (367, 503), (377, 505), (388, 490),
                                           (413, 488), (447, 497)]),
    ('L', [(FAR, 497), (FAR, FAR), (-FAR, FAR), (-FAR, 580), (200, 580), (208, 566), (222, 556)]),
])
OVERRIDE = {'forbidden': FORBIDDEN2, 'north': NORTH2, 'west': WEST2, 'south': SOUTH2}
bm.REGIONS = [t[:5] + ({'type': 'path', 'd': OVERRIDE[t[0]]},) + t[6:] if t[0] in OVERRIDE else t for t in bm.REGIONS]


# ------------------------------------------------------------------ 1. trace the red sketch into shapes
def trace_sketch(path):
    from PIL import Image
    im = np.array(Image.open(path).convert('RGB')).astype(int)
    R, G, B = im[..., 0], im[..., 1], im[..., 2]
    red = ((R > 150) & (R - G > 100) & (R - B > 90)).astype(np.uint8)
    red[980:1120, 760:940] = 0                      # orange lava in the art, not a pen stroke
    E5 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(red, E5))
    shapes = []
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if a < 150:
            continue
        comp = (lab == i).astype(np.uint8)
        ff = (1 - comp).copy()
        cv2.floodFill(ff, np.zeros((H + 2, W + 2), np.uint8), (0, 0), 2)
        holes = (ff == 1).astype(np.uint8)
        if w > 500 and h > 300:                     # the big outline is an open stroke: close it with a straight chord
            ys, xs = np.nonzero(comp)
            near = lambda px, py: (int(xs[np.argmin((xs - px) ** 2 + (ys - py) ** 2)]), int(ys[np.argmin((xs - px) ** 2 + (ys - py) ** 2)]))
            c2 = comp.copy()
            cv2.line(c2, near(418, 745), near(805, 840), 1, 5)
            ff = (1 - c2).copy()
            cv2.floodFill(ff, np.zeros((H + 2, W + 2), np.uint8), (0, 0), 2)
            filled = (ff != 2).astype(np.uint8)
        elif holes.sum() > 120:
            filled = (comp | holes).astype(np.uint8)
        else:                                       # a stroke that never closed: take its hull
            pts = np.vstack(cv2.findContours(comp, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0])
            filled = np.zeros_like(comp)
            cv2.fillPoly(filled, [cv2.convexHull(pts)], 1)
        filled = cv2.morphologyEx(filled, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))  # drop pen ticks
        cx, cy = x + w / 2, y + h / 2
        group = ('forbidden-main' if w > 500 and h > 300 else
                 'arohani-islands' if cx < 400 and cy > 1000 else
                 'forbidden-islands' if cy < 520 else 'outer-islands')
        for cnt in cv2.findContours(filled, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
            if cv2.contourArea(cnt) < 300:
                continue
            ap = cv2.approxPolyDP(cnt, 1.0, True)[:, 0, :]
            shapes.append({'group': group, 'cx': int(cx), 'cy': int(cy), 'points': ap.tolist()})
    shapes.sort(key=lambda s: (s['group'], s['cy'], s['cx']))
    counts = {}
    for s in shapes:
        counts[s['group']] = counts.get(s['group'], 0) + 1
        s['id'] = f"{s['group']}-{counts[s['group']]}"
    json.dump({'canvas': [W, H], 'shapes': shapes}, open(SHAPES_JSON, 'w'))
    return shapes


# ------------------------------------------------------------------ 2. the old outline, in sketch pixels
def flatten(d, steps=24):
    """Polylines (sketch px) from a path of absolute M / L / C / Z commands in map units."""
    toks = re.findall(r'[MLCZ]|-?\d*\.?\d+', d)
    polys, cur, i = [], [], 0
    while i < len(toks):
        t = toks[i]
        if t == 'M':
            cur = [to_px(float(toks[i + 1]), float(toks[i + 2]))]
            i += 3
        elif t == 'L':
            cur.append(to_px(float(toks[i + 1]), float(toks[i + 2])))
            i += 3
        elif t == 'C':
            p0 = np.array(cur[-1])
            p1, p2, p3 = (np.array(to_px(float(toks[i + k]), float(toks[i + k + 1]))) for k in (1, 3, 5))
            for s in range(1, steps + 1):
                u = s / steps
                cur.append(tuple((1 - u) ** 3 * p0 + 3 * (1 - u) ** 2 * u * p1 + 3 * (1 - u) * u ** 2 * p2 + u ** 3 * p3))
            i += 7
        elif t == 'Z':
            polys.append(cur)
            cur = []
            i += 1
        else:
            raise ValueError(t)
    return polys


def fill(polys, img=None):
    img = np.zeros((H * S, W * S), np.uint8) if img is None else img
    for p in polys:
        cv2.fillPoly(img, [np.round(np.array(p) * S).astype(np.int32)], 255)
    return img


def blur(mask, sigma):
    return (cv2.GaussianBlur(mask.astype(np.float32), (0, 0), sigma * S) > 127).astype(np.uint8) * 255


# ------------------------------------------------------------------ 3. combine
def pieces(mask):
    """Connected pieces of a mask, biggest first."""
    n, lab, st, _ = cv2.connectedComponentsWithStats(mask)
    return [(lab == i).astype(np.uint8) * 255 for i in sorted(range(1, n), key=lambda i: -st[i, 4])]


def build_masks(shapes):
    old = flatten(bm.LAND)
    # the old outline's biggest piece is the main island (with the Forbidden Lands arm); the rest are its northern islands
    areas = [cv2.contourArea(np.array(p, np.float32)) for p in old]
    big = int(np.argmax(areas))
    main_old = fill([old[big]])
    old_islands = [fill([p]) for i, p in enumerate(old) if i != big]
    groups = {g: fill([[tuple(pt) for pt in s['points']] for s in shapes if s['group'] == g])
              for g in ('forbidden-main', 'forbidden-islands', 'outer-islands', 'arohani-islands')}
    # the continent: the old main island plus the enlarged Forbidden Lands (pen wobble smoothed, size and place kept)
    land = cv2.morphologyEx(main_old | blur(groups['forbidden-main'], 4), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
    # every other piece: an old island or a sketched island. One that overlaps what is already placed by less than half keeps a
    # channel of sea (GAP px) between it and that land; one that is mostly inside it simply joins it.
    GAP = 9
    barrier_k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * GAP * S + 1, 2 * GAP * S + 1))
    others = old_islands + [p for g in ('forbidden-islands', 'outer-islands', 'arohani-islands') for p in pieces(blur(groups[g], 4))]
    others.sort(key=lambda m: -int((m > 0).sum()))
    for m in others:
        if ((m > 0) & (land > 0)).sum() < 0.5 * (m > 0).sum() and (m & cv2.dilate(land, barrier_k)).any():
            m = m & ~cv2.dilate(land, barrier_k)
            if not m.any():
                continue
            m = pieces(m)[0]
        land = land | m
    land = blur(land, 1.2)
    # drop tiny specks and tiny lagoons
    n, lab, st, _ = cv2.connectedComponentsWithStats(land)
    for i in range(1, n):
        if st[i, 4] < 150 * S * S:
            land[lab == i] = 0
    inv = (land == 0).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(inv)
    for i in range(1, n):
        if st[i, 4] < 400 * S * S and not (st[i, 0] == 0 or st[i, 1] == 0):
            land[lab == i] = 255
    return land, main_old, groups


def components(land, main_old, groups):
    n, lab, st, _ = cv2.connectedComponentsWithStats(land)
    out = []
    for i in range(1, n):
        m = (lab == i)
        if (m & (groups['arohani-islands'] > 0)).sum() > 0.3 * m.sum():
            g = 'arohani-islands'
        elif (m & (main_old > 0)).sum() > 0:
            g = 'main-island'
        elif (m & (groups['outer-islands'] > 0)).sum() > 0.3 * m.sum():
            g = 'outer-islands'
        else:
            g = 'forbidden-islands'
        out.append({'mask': m.astype(np.uint8) * 255, 'group': g, 'area': int(m.sum())})
    out.sort(key=lambda c: -c['area'])
    return out


def path_of(mask, unit='px', t=0.5):
    """Smooth closed Bezier path (Catmull-Rom through simplified contour points). unit 'px' = sketch pixels, 'map' = map units."""
    d = ''
    cnts, hier = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    for cnt in cnts:
        if cv2.contourArea(cnt) < 20 * S * S:
            continue
        ap = cv2.approxPolyDP(cnt, 3.0, True)[:, 0, :] / S
        pts = [(float(x), float(y)) for x, y in ap]
        if unit == 'map':
            pts = [to_map(x, y) for x, y in pts]
            pts = [(round(a, 1), round(b, 1)) for a, b in pts]
        else:
            pts = [(round(a, 1), round(b, 1)) for a, b in pts]
        d += bm.spline(pts, closed=True, t=t) + ' '
    return d.strip()


# ------------------------------------------------------------------ 4. outputs
JS = """const {chromium}=require('playwright');(async()=>{const [,, svg, png, w, h]=process.argv;const b=await chromium.launch();
const p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:1});await p.goto('file://'+svg);await p.screenshot({path:png});await b.close()})()"""


def render(svg_path, png_path, w, h):
    tmp = tempfile.mkdtemp()
    js = os.path.join(tmp, 'r.cjs')
    open(js, 'w').write(JS)
    subprocess.run(['node', js, svg_path, png_path, str(w), str(h)], check=True,
                   env={**os.environ, 'NODE_PATH': os.popen('npm root -g').read().strip()})


GROUP_LABEL = {'main-island': 'main island (with the Forbidden Lands)', 'forbidden-islands': 'northern islands',
               'outer-islands': 'outer islets', 'arohani-islands': 'Arohani islands'}
COL = {'forbidden': '#e8ecef', 'north': '#5b4a8a', 'west': '#c0763c', 'east': '#2f8a4f', 'south': '#c9b23a', 'central': '#2aa7b5',
       'arohani': '#d9577a'}
bm.TONE['arohani'] = COL['arohani']


def main():
    retrace = '--retrace' in sys.argv or not os.path.exists(SHAPES_JSON)
    if retrace:
        shapes = trace_sketch(SKETCH)
        print('traced', len(shapes), 'shapes from the sketch')
    else:
        shapes = json.load(open(SHAPES_JSON))['shapes']
    land, main_old, groups = build_masks(shapes)
    comps = components(land, main_old, groups)
    print('landmasses:', [(c['group'], c['area'] // (S * S)) for c in comps])

    # --- silhouette PNG (white land, black sea; anti-aliased from the supersampled mask)
    sil = cv2.resize(land, (W, H), interpolation=cv2.INTER_AREA)
    cv2.imwrite(os.path.join(HERE, f'silhouette-v2-{W}x{H}.png'), sil)

    # --- silhouette SVG, one path per landmass, in sketch pixels
    paths = [(c['group'], path_of(c['mask'])) for c in comps]
    names, seen = [], {}
    for g, _ in paths:
        seen[g] = seen.get(g, 0) + 1
        names.append(f'{g}' if g == 'main-island' else f'{g[:-1] if g.endswith("s") else g}-{seen[g]}')
    body = ''.join(f'<path id="{nm}" data-group="{g}" d="{d}"/>' for nm, (g, d) in zip(names, paths))
    sil_svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
               f'<title>Mystheia, silhouette (draft 2)</title><rect width="{W}" height="{H}" fill="#000"/><g fill="#fff">{body}</g></svg>\n')
    open(os.path.join(HERE, 'silhouette-v2.svg'), 'w').write(sil_svg)

    # --- the same outline in map units (the unit schematic.json uses), regions reused from the first outline
    land_map = ' '.join(path_of(c['mask'], 'map') for c in comps)
    aro = [c for c in comps if c['group'] == 'arohani-islands']
    aro_map = ' '.join(path_of(c['mask'], 'map') for c in aro)
    vb = [round(v) for v in (*to_map(0, 0), W / F, H / F)]
    data = bm.site_json()
    data['viewBox'] = vb
    data['focus'] = vb
    data['land'] = land_map
    for r in data['regions']:
        if r['id'] == 'forbidden':
            px, py = to_map(650, 520)
            r['name'].update({'x': round(px, 1), 'y': round(py, 1), 'pin': [round(px, 1), round(py - 14, 1)]})
            r['blurb'] = 'The territory closest to the Ominous North, where the Porceelies originated. Now drawn larger, with the islands off its coast.'
    ax, ay = to_map(150, 1392)
    data['regions'].append({'id': 'arohani', 'label': 'The Arohani Islands', 'articleId': 'arohani', 'tone': 'arohani',
                            'blurb': 'The small fertile islands off the west coast, home of the Arohani.', 'shape': {'type': 'path', 'd': aro_map},
                            'name': {'lines': ['THE AROHANI', 'ISLANDS'], 'sub': 'island communities', 'x': round(ax, 1), 'y': round(ay, 1),
                                     'anchor': 'middle', 'pin': [round(ax, 1), round(ay - 150 / F, 1)], 'leader': False}})
    data['notice'] = ('Draft 2: a schematic, not a canonical map. The Forbidden Lands are drawn larger and the Arohani islands are added in the West, '
                      'following the author\'s sketch. Shapes, sizes and borders carry no lore meaning.')

    bm.LAND = land_map
    svg = bm.svg(data)
    svg = re.sub(r'<title id="t">.*?</title><desc id="d">.*?</desc>',
                 '<title id="t">Mystheia, schematic mockup (draft 2)</title><desc id="d">A hand-drawn island with a larger Forbidden Lands in the north and north-west, '
                 'a cluster of islands off the north-east coast, and the Arohani islands in the west. The Ominous North, Unforgiving West, Pristine East and Flourishing South '
                 'overlap at the Central Lands. Layout mockup only, not a canonical map.</desc>', svg, flags=re.S)
    # the Arohani islands sit outside the old territory polygons, so give them a plain land base before their tint
    svg = svg.replace(f'<path d="{aro_map}" fill="{COL["arohani"]}"', f'<path d="{aro_map}" fill="#1b2318"/><path d="{aro_map}" fill="{COL["arohani"]}"', 1)
    mock = os.path.join(HERE, 'mystheia-map-mockup-v2.svg')
    open(mock, 'w').write(svg)
    json.dump(data, open(os.path.join(HERE, 'schematic-v2.draft.json'), 'w'), indent=2, ensure_ascii=False)

    # --- regions guide (flat colours, like guide-regions-1340x1644.png)
    vx, vy, vw, vh = vb
    head = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vx} {vy} {vw} {vh}" width="{W}" height="{H}">'
    out = [head, f'<defs><clipPath id="l"><path d="{land_map}"/></clipPath></defs>',
           f'<rect x="{vx}" y="{vy}" width="{vw}" height="{vh}" fill="#0c2b3a"/><path d="{land_map}" fill="#222"/><g clip-path="url(#l)">']
    for rid, _l, _a, _t, _b, shape, _d, _n in bm.REGIONS:
        c = COL[rid]
        out.append(f'<path d="{shape["d"]}" fill="{c}"/>' if shape['type'] == 'path' else f'<circle cx="{shape["cx"]}" cy="{shape["cy"]}" r="{shape["r"]}" fill="{c}"/>')
    out.append(f'<path d="{aro_map}" fill="{COL["arohani"]}"/></g></svg>')
    tmp = tempfile.mkdtemp()
    gsvg = os.path.join(tmp, 'guide.svg')
    open(gsvg, 'w').write(''.join(out))
    render(gsvg, os.path.join(HERE, f'guide-regions-v2-{W}x{H}.png'), W, H)
    msvg_w, msvg_h = (int(v) for v in re.search(r'width="(\d+)" height="(\d+)"', svg).groups())
    render(mock, os.path.join(HERE, 'mystheia-map-mockup-v2.png'), msvg_w, msvg_h)

    # --- check image: the new outline (cyan) over the sketch
    from PIL import Image
    ov = cv2.cvtColor(np.array(Image.open(SKETCH).convert('RGB')), cv2.COLOR_RGB2BGR)
    cnts = cv2.findContours(land, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)[0]
    cv2.drawContours(ov, [c // S for c in cnts], -1, (255, 255, 0), 2)
    cv2.imwrite(os.path.join(HERE, 'silhouette-v2-over-sketch.jpg'), ov, [cv2.IMWRITE_JPEG_QUALITY, 85])
    print('viewBox (map units)', vb)


if __name__ == '__main__':
    main()
