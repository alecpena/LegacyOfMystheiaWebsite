"""Builds the placeholder map: src/content/map/schematic.json (read by the V2 map page) and mystheia-map-mockup.svg.

The geometry was traced from the author's own sketch over the earlier mockup (extra landmass in red, territories in
blue/orange/green/yellow, overlapping at the Central Lands). All numbers below are in the SKETCH's pixel space (635 x 740)
and are converted to map units by `fx`/`fy`. It is a hand-drawn stand-in, not a survey: shapes, sizes and borders carry
no lore meaning.

Run:  python3 docs/map-mockup/build_map.py        (overwrites schematic.json: stop using it once you edit the JSON by hand)
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
fx = lambda x: round(216 + (x - 140) / 0.847, 1)
fy = lambda y: round(45 + (y - 30) / 0.847, 1)
conv = lambda pts: [(fx(x), fy(y)) for x, y in pts]


def spline(pts, closed=True, t=0.5, start=None):
    """Catmull-Rom through pts as cubic Beziers. Returns path text (no leading M when start is given)."""
    pts = list(pts)
    if start is not None:
        pts = [start] + pts
    n = len(pts)
    d = '' if start is not None else f"M{pts[0][0]} {pts[0][1]}"
    rng = range(n if closed else n - 1)
    for i in rng:
        p0 = pts[(i - 1) % n] if (closed or i > 0) else pts[0]
        p1, p2 = pts[i], pts[(i + 1) % n]
        p3 = pts[(i + 2) % n] if (closed or i + 2 < n) else pts[-1]
        c1 = (p1[0] + (p2[0] - p0[0]) * t / 3, p1[1] + (p2[1] - p0[1]) * t / 3)
        c2 = (p2[0] - (p3[0] - p1[0]) * t / 3, p2[1] - (p3[1] - p1[1]) * t / 3)
        d += f" C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]} {p2[1]}"
    return d + (' Z' if closed else '')


# ---------------------------------------------------------------- land (sketch pixels, counter-clockwise from the SW tip)
MAIN = [
    # south coast, west to east
    (115, 660), (137, 664), (173, 656), (187, 641), (213, 633), (250, 629), (273, 620), (285, 605), (305, 606), (340, 601),
    (372, 604), (403, 602), (434, 590), (462, 588), (488, 588), (512, 578), (530, 560), (540, 540), (538, 518), (528, 505),
    (505, 503), (478, 505), (448, 502),
    # east coast, south to north (the extra landmass)
    (470, 463), (480, 447), (497, 427), (537, 417), (550, 403), (543, 377), (547, 357), (573, 330), (563, 310), (567, 283),
    (547, 282), (480, 290), (463, 280), (467, 250), (457, 243), (413, 243), (393, 253), (367, 268), (323, 272),
    # the north (unchanged from the first mockup), then down the west side
    (303, 239), (277, 219), (277, 197), (277, 179), (300, 139), (313, 114), (246, 100), (220, 89), (220, 78), (257, 46),
    (255, 32), (242, 31), (171, 34), (163, 85), (141, 129), (123, 172), (145, 215), (136, 273), (171, 240), (185, 262),
    (176, 316), (233, 305), (242, 330), (264, 359), (257, 381),
    # the western bulge
    (250, 392), (230, 390), (213, 383), (187, 387), (163, 385), (140, 390), (114, 386), (103, 403), (103, 417), (112, 430),
    (88, 438), (85, 453), (83, 473), (63, 485), (63, 542), (77, 545), (93, 560), (112, 570), (127, 560), (140, 562),
    (153, 563), (173, 550), (183, 548), (213, 545), (227, 542), (244, 540), (248, 552), (247, 570), (227, 573), (210, 578),
    (212, 587), (183, 590), (153, 598), (132, 615), (130, 633), (113, 643),
]
ISLANDS = [
    [(288, 52), (300, 46), (340, 38), (372, 31), (400, 30), (425, 40), (428, 58), (400, 64), (379, 65), (376, 90), (340, 90), (332, 75), (300, 68), (288, 58)],
    [(430, 95), (450, 100), (465, 90), (500, 70), (527, 55), (531, 35), (520, 27), (497, 25), (480, 32), (465, 40), (459, 42), (456, 65), (445, 85), (429, 92)],
    [(345, 104), (383, 102), (385, 125), (370, 145), (346, 145)],
    [(400, 130), (412, 120), (425, 118), (418, 130), (405, 136)],
    [(365, 157), (373, 153), (382, 155), (375, 162)],
    [(325, 180), (335, 173), (345, 176), (338, 184), (327, 185)],
    [(347, 185), (358, 183), (362, 195), (357, 205), (349, 203)],
]
LAND = ' '.join([spline(conv(MAIN), t=0.45)] + [spline(conv(i), t=0.5) for i in ISLANDS])

# ---------------------------------------------------------------- territories (they overlap at the Central Lands)
FAR = 1400  # sketch-pixel distance well outside the island: the land clip trims everything beyond the coast


def region_path(parts):
    """parts: ('M'|'L', [pts]) straight moves, or ('S', [pts]) a smooth run through the points. Always closed."""
    d, cur = '', None
    for kind, pts in parts:
        pts = conv(pts)
        if kind in 'ML':
            for p in pts:
                d += f"{'M' if cur is None else 'L'}{p[0]} {p[1]} "
                cur = p
        else:
            d += spline(pts, closed=False, start=cur) + ' '
            cur = pts[-1]
    return d.strip() + ' Z'


FORBIDDEN = region_path([
    ('M', [(-FAR, 331), (237, 331)]),
    ('S', [(300, 323), (358, 322), (380, 298), (395, 274), (432, 270), (463, 276), (470, 284)]),
    ('L', [(FAR, 284), (FAR, -FAR), (-FAR, -FAR)]),
])
NORTH = region_path([
    ('M', [(237, 331)]),
    ('S', [(300, 323), (358, 322), (380, 298), (395, 274), (432, 270), (463, 276), (458, 295), (446, 302), (442, 330), (447, 365), (455, 395), (452, 418)]),
    ('S', [(443, 417), (413, 420), (397, 417), (377, 427), (360, 425), (347, 430), (340, 460), (320, 463), (307, 443), (290, 430), (280, 423), (260, 423), (243, 422), (237, 415), (257, 400), (262, 387)]),
])
WEST = region_path([
    ('M', [(-FAR, 380), (262, 380), (262, 387)]),
    ('S', [(257, 400), (237, 415), (243, 422), (260, 423), (280, 423), (290, 430), (307, 443), (320, 458), (335, 466), (337, 478)]),  # follows the North's southern edge
    ('S', [(313, 480), (295, 486), (292, 507), (293, 535), (277, 538), (247, 542)]),
    ('L', [(250, 572), (212, 580), (-FAR, 580)]),
])
EAST = region_path([
    ('M', [(FAR, 284), (470, 284), (463, 276)]),
    ('S', [(458, 295), (446, 302), (442, 330), (447, 365), (455, 395), (452, 418)]),  # shared with the North's east edge
    ('S', [(443, 417), (413, 420), (397, 417), (377, 427), (360, 425), (347, 430), (340, 447), (327, 457), (327, 463)]),
    ('S', [(343, 477), (350, 493), (367, 503), (377, 505), (388, 490), (413, 488), (447, 497)]),
    ('L', [(FAR, 497)]),
])
SOUTH = region_path([
    ('M', [(247, 542)]),
    ('S', [(277, 538), (293, 535), (292, 507), (295, 493), (305, 480), (305, 463), (313, 452), (323, 450), (332, 463), (343, 477), (350, 493), (367, 503), (377, 505), (388, 490), (413, 488), (447, 497)]),
    ('L', [(FAR, 497), (FAR, FAR), (-FAR, FAR), (-FAR, 580), (212, 580), (250, 572)]),
])
CENTRAL = {'type': 'circle', 'cx': fx(322), 'cy': fy(462), 'r': round(46 / 0.847, 1)}

# name: lines, sub, label position and a pin inside the region (sketch pixels)
REGIONS = [
    ('forbidden', 'The Forbidden Lands', 'forbidden-lands', 'mist', 'The territory closest to the Ominous North, where the Porceelies originated.',
     {'type': 'path', 'd': FORBIDDEN}, True, (['THE', 'FORBIDDEN', 'LANDS'], 'closest to the Ominous North', (255, 232), (255, 215))),
    ('south', 'The Flourishing South', 'flourishing-south', 'south', 'Home to the Sovereign States, with developed infrastructure, formal education and trade.',
     {'type': 'path', 'd': SOUTH}, False, (['THE FLOURISHING', 'SOUTH'], 'Sovereign States', (385, 555), (400, 575))),
    ('west', 'The Unforgiving West', 'unforgiving-west', 'west', 'Independent settlements, clan and nomadic groups, with strong survival and navigation skills.',
     {'type': 'path', 'd': WEST}, False, (['THE UNFORGIVING', 'WEST'], 'clans · nomads', (162, 462), (150, 480))),
    ('east', 'The Pristine East', 'pristine-east', 'east', 'Rainforest, jungle, wetlands, grassland and the World Tree.',
     {'type': 'path', 'd': EAST}, False, (['THE PRISTINE', 'EAST'], 'rainforest · World Tree', (443, 452), (480, 450))),
    ('north', 'The Ominous North', 'ominous-north', 'north', 'Home of the Voracin Empire, annexed settlements and Wargram communities.',
     {'type': 'path', 'd': NORTH}, False, (['THE OMINOUS', 'NORTH'], 'Voracin Empire', (352, 362), (360, 375))),
    ('central', 'The Central Lands', 'central-lands', 'central', 'A crossroads where the four regions meet; no single power controls them.',
     CENTRAL, False, (['THE CENTRAL', 'LANDS'], 'crossroads', (322, 456), (322, 478))),
]


def extent():
    xs = [p[0] for p in conv(MAIN)] + [p[0] for i in ISLANDS for p in conv(i)]
    ys = [p[1] for p in conv(MAIN)] + [p[1] for i in ISLANDS for p in conv(i)]
    return min(xs), min(ys), max(xs), max(ys)


X0, Y0, X1, Y1 = extent()
box = lambda m: [round(X0 - m), round(Y0 - m), round(X1 - X0 + 2 * m), round(Y1 - Y0 + 2 * m)]
VIEWBOX, FOCUS = box(34), box(14)

NOTICE = ('This is a schematic of how the regions relate, not a canonical map. The island outline is a hand-drawn stand-in: shapes, sizes and borders '
          'carry no lore meaning, and the regions overlap in the Central Lands where they meet. It follows the Compendium: the Forbidden Lands lie in the north, '
          'closest to the Ominous North, and the four principal regions meet around the Central Lands. Replace it with the approved world map once one exists.')


def site_json():
    regs = []
    for rid, label, aid, tone, blurb, shape, dashed, (lines, sub, (nx, ny), (px, py)) in REGIONS:
        r = {'id': rid, 'label': label, 'articleId': aid, 'tone': tone, 'blurb': blurb, 'shape': shape,
             'name': {'lines': lines, 'sub': sub, 'x': fx(nx), 'y': fy(ny), 'anchor': 'middle', 'pin': [fx(px), fy(py)], 'leader': False}}
        if dashed:
            r['dashed'] = True
        regs.append(r)
    return {'title': 'Schematic map of Mystheia', 'notice': NOTICE, 'viewBox': VIEWBOX, 'focus': FOCUS, 'land': LAND, 'regions': regs}


# ---------------------------------------------------------------- the standalone mockup picture
TONE = {'mist': '#9aa7b4', 'north': '#6b5b9a', 'west': '#c2703d', 'east': '#3f8f5a', 'south': '#c9962f', 'central': '#3d8a96'}


def svg(data):
    vx, vy, vw, vh = data['viewBox']
    o = []
    w = o.append
    w(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vx} {vy} {vw} {vh + 70}" width="{vw}" height="{vh + 70}" role="img" aria-labelledby="t d">')
    w('<title id="t">Mystheia, schematic mockup</title><desc id="d">A hand-drawn island with extra landmass to the north-east, east, west and south, and a group of small islands off the northern coast. The Forbidden Lands fill the north; the Ominous North, Unforgiving West, Pristine East and Flourishing South overlap at the Central Lands. Layout mockup only, not a canonical map.</desc>')
    w('<defs><linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd8e0" stop-opacity=".42"/><stop offset="1" stop-color="#cfd8e0" stop-opacity=".08"/></linearGradient>'
      '<pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="7" stroke="#c8aa6a" stroke-opacity=".16" stroke-width="1"/></pattern>'
      f'<clipPath id="land"><path d="{LAND}"/></clipPath></defs>')
    w(f'<rect x="{vx}" y="{vy}" width="{vw}" height="{vh + 70}" fill="#141d17"/>')
    for gw, op in [(40, .07), (22, .10), (9, .16)]:
        w(f'<path d="{LAND}" fill="none" stroke="#c8aa6a" stroke-opacity="{op}" stroke-width="{gw}" stroke-linejoin="round"/>')
    w(f'<path d="{LAND}" fill="#1b2318"/><g clip-path="url(#land)">')
    for r in data['regions']:
        s, c = r['shape'], TONE[r['tone']]
        el = (lambda extra='': f'<path d="{s["d"]}" {extra}/>') if s['type'] == 'path' else (lambda extra='': f'<circle cx="{s["cx"]}" cy="{s["cy"]}" r="{s["r"]}" {extra}/>')
        dash = ' stroke-dasharray="8 6"' if r.get('dashed') else ''
        w(el(f'fill="{c}" fill-opacity="{.4 if r["id"] == "central" else .3}" stroke="{c if r["id"] != "central" else "#e3cd92"}" stroke-opacity=".85" stroke-width="1.6"{dash}'))
        if r['tone'] == 'mist':
            w(el('fill="url(#mist)"'))
            w(el('fill="url(#hatch)"'))
    w('</g>')
    w(f'<path d="{LAND}" fill="none" stroke="#e3cd92" stroke-width="2.2" stroke-linejoin="round"/>')
    for r in data['regions']:
        n = r['name']
        big = r['tone'] == 'mist'
        small = r['id'] == 'central'
        size, lh = (20, 23) if big else (12.5, 14) if small else (16, 19)
        sub = 11 if small else 13
        tsp = ''.join(f'<tspan x="{n["x"]}" dy="{0 if i == 0 else lh}">{l}</tspan>' for i, l in enumerate(n['lines']))
        sy = n['y'] + (len(n['lines']) - 1) * lh + (15 if small else 19)
        w(f'<g text-anchor="middle" font-family="Georgia, \'Times New Roman\', serif" fill="#f2ead2" stroke="#0b100d" stroke-opacity=".75" stroke-linejoin="round" paint-order="stroke">'
          f'<text x="{n["x"]}" y="{n["y"]}" font-size="{size}" font-weight="600" letter-spacing="{1.2 if small else 2.2}" stroke-width="4">{tsp}</text>'
          f'<text x="{n["x"]}" y="{sy}" font-size="{sub}" font-style="italic" fill-opacity=".85" stroke-width="3">{n["sub"]}</text></g>')
    cx, cy = vx + 70, vy + 70
    w(f'<g transform="translate({cx},{cy})" font-family="Georgia, serif" fill="#e3cd92"><circle r="26" fill="none" stroke="#c8aa6a" stroke-opacity=".6"/><path d="M0 -24 L5 0 L0 24 L-5 0 Z" fill="#c8aa6a" fill-opacity=".8"/><path d="M-24 0 L0 -4 L24 0 L0 4 Z" fill="#c8aa6a" fill-opacity=".4"/><text y="-32" text-anchor="middle" font-size="12" font-weight="700">N</text></g>')
    ty = vy + vh + 24
    w(f'<g font-family="Georgia, serif" fill="#c3c6b8" font-size="12" text-anchor="middle"><text x="{vx + vw / 2}" y="{ty}" font-style="italic">Schematic mockup · hand-drawn outline · not a canonical map</text>'
      f'<text x="{vx + vw / 2}" y="{ty + 20}" fill-opacity=".7">Shapes, sizes and borders carry no lore meaning until an approved map replaces this.</text></g></svg>')
    return '\n'.join(o) + '\n'


if __name__ == '__main__':
    data = site_json()
    open(os.path.join(HERE, 'mystheia-map-mockup.svg'), 'w').write(svg(data))
    print('wrote mystheia-map-mockup.svg')
    if os.environ.get('WRITE_SITE_JSON', '1') == '1':
        target = os.path.normpath(os.path.join(HERE, '..', '..', 'src', 'content', 'map', 'schematic.json'))
        open(target, 'w').write(json.dumps(data, indent=2, ensure_ascii=False) + '\n')
        print('wrote', target)
    print('viewBox', VIEWBOX, 'focus', FOCUS)
