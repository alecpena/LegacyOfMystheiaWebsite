"""Builds the site's map data from the approved art: the coastline ("land"), the region shapes and the label positions.

Input   art-source/map/world-map-stormbound-1108x1420.png   (the original, not published)
Output  public/art/map/world-map.webp                       (the published picture, same pixels)
        src/content/map/schematic.json                       (what /v2/map and the region mini maps read)

Everything is traced over the art in ART PIXELS (1108 x 1420) and converted to map units (the viewBox is 670 x 859, 1 unit = 1.654 art px).
  * Coastline: found by colour for the lower island and the islets (sea is dark teal; land is green, brown or rock). The storm that covers
    the Forbidden Lands has no coast to find, so its outline and the floating rocks beside it are traced by eye (the lists below).
  * Regions: borders drawn by eye over the art's landmarks (the lava chasm, the World Tree, Clear Lake, Aurora Mountain, the central city).
    They are approximate: the Compendium gives no borders. Regions are clipped to the coastline when drawn.
The Arohani islands are in the art (the four islets in the west sea) but have no region of their own yet: the map page lists the six
region articles, so a seventh clickable shape would have no entry beside it.

Run:  python3 docs/map-mockup/build_site_map.py        (needs numpy, opencv-python-headless, Pillow)
Once you edit schematic.json by hand, stop using the script: it overwrites the file.
"""
import json
import os

import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
ART = os.path.join(ROOT, 'art-source', 'map', 'world-map-stormbound-1108x1420.png')
WEBP = os.path.join(ROOT, 'public', 'art', 'map', 'world-map.webp')
SCHEMATIC = os.path.join(ROOT, 'src', 'content', 'map', 'schematic.json')

AW, AH = 1108, 1420
VB = [0, 0, 670, 859]
K = AW / VB[2]             # art px per map unit
S = 2                      # supersampling for the land mask
u = lambda p: (round(p[0] / K, 1), round(p[1] / K, 1))


# ---------------------------------------------------------------- hand-traced outlines (art pixels)
# The storm over the Forbidden Lands, clockwise from the top-left, closing through the Ominous North's mountains.
STORM = [(210, 80), (300, 45), (400, 35), (500, 38), (600, 45), (700, 68), (780, 95), (830, 130), (835, 200), (850, 290), (880, 340), (890, 400),
         (870, 440), (860, 480), (830, 520), (790, 555), (780, 600), (800, 625), (850, 630), (885, 650), (890, 690), (700, 700), (310, 700),
         (300, 730), (292, 700), (300, 660), (280, 620), (255, 590), (215, 555), (185, 510), (150, 470), (140, 430), (120, 400), (110, 350),
         (105, 300), (95, 250), (95, 200), (125, 160), (170, 120)]
# floating rocks beside the storm
ROCKS = [
    [(930, 33), (948, 28), (975, 38), (972, 52), (950, 56), (930, 48)],
    [(945, 70), (985, 50), (1030, 38), (1070, 30), (1075, 60), (1060, 95), (1020, 110), (965, 120), (945, 105)],
    [(850, 58), (880, 55), (900, 70), (895, 95), (860, 100), (850, 85)],
    [(855, 135), (895, 130), (935, 135), (955, 150), (940, 185), (905, 200), (915, 240), (900, 266), (870, 262), (840, 245), (822, 232), (840, 200), (850, 165)],
    [(970, 155), (990, 152), (992, 175), (978, 185), (968, 172)],
    [(1005, 150), (1060, 140), (1085, 150), (1085, 185), (1060, 205), (1030, 230), (1000, 247), (990, 235), (1005, 200)],
    [(930, 215), (960, 213), (970, 228), (955, 248), (930, 250), (928, 235)],
    [(748, 285), (770, 272), (795, 275), (790, 295), (765, 305), (748, 300)],
    [(835, 290), (860, 283), (868, 298), (850, 305), (833, 300)],
    [(945, 285), (970, 277), (982, 285), (965, 298)],
    [(890, 325), (920, 318), (925, 335), (905, 345), (888, 338)],
    [(898, 358), (925, 357), (928, 372), (905, 375)],
    [(865, 470), (885, 440), (925, 405), (960, 372), (990, 365), (1015, 385), (1020, 405), (985, 430), (950, 460), (915, 480), (880, 487), (862, 478)],
]


# ---------------------------------------------------------------- the coastline
def land_mask():
    art = cv2.imread(ART)
    hsv = cv2.cvtColor(art, cv2.COLOR_BGR2HSV)
    Hh, Ss, Vv = (hsv[..., i].astype(int) for i in range(3))
    sea = ((Hh >= 80) & (Hh <= 110) & (Ss > 60)) | (Vv < 55)
    wisp = (Ss < 70) & (Vv > 110)                                  # white cloud wisps in the sea
    low = ((~sea) & (~wisp)).astype(np.uint8)
    low[:540, :] = 0                                               # above this the storm takes over (traced by hand)
    ell = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
    low = cv2.morphologyEx(cv2.morphologyEx(low, cv2.MORPH_OPEN, ell(5)), cv2.MORPH_CLOSE, ell(15))
    n, lab, st, _ = cv2.connectedComponentsWithStats(low)
    m = np.zeros((AH * S, AW * S), np.uint8)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if a < 300 or (780 < x < 790 and 570 < y < 575):           # specks, and the dark cloud east of the Ominous North
            continue
        big = (lab == i).astype(np.uint8)
        for cnt in cv2.findContours(big, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:   # external contours only: snow and mist inside stay land
            cv2.drawContours(m, [cnt * S], -1, 255, -1)
    for poly in [STORM] + ROCKS:
        cv2.fillPoly(m, [np.array(poly) * S], 255)
    m = cv2.GaussianBlur(m, (0, 0), 4 * S) > 127                   # soften the hand-traced corners
    m = m.astype(np.uint8) * 255
    return cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9 * S, 9 * S)))


def spline(pts, closed=True, t=0.5, start=None):
    """Catmull-Rom through pts as cubic Beziers (path text without a leading M when start is given)."""
    pts = list(pts)
    if start is not None:
        pts = [start] + pts
    n = len(pts)
    d = '' if start is not None else f'M{pts[0][0]} {pts[0][1]}'
    for i in range(n if closed else n - 1):
        p0 = pts[(i - 1) % n] if (closed or i > 0) else pts[0]
        p1, p2 = pts[i], pts[(i + 1) % n]
        p3 = pts[(i + 2) % n] if (closed or i + 2 < n) else pts[-1]
        c1 = (p1[0] + (p2[0] - p0[0]) * t / 3, p1[1] + (p2[1] - p0[1]) * t / 3)
        c2 = (p2[0] - (p3[0] - p1[0]) * t / 3, p2[1] - (p3[1] - p1[1]) * t / 3)
        d += f' C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]} {p2[1]}'
    return d + (' Z' if closed else '')


def land_path(mask):
    d = []
    for cnt in cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
        if cv2.contourArea(cnt) < 150 * S * S:
            continue
        ap = cv2.approxPolyDP(cnt, 3.0, True)[:, 0, :] / S
        d.append(spline([u(p) for p in ap], t=0.5))
    return ' '.join(d)


# ---------------------------------------------------------------- regions (art pixels; ('S', ...) = smooth run, ('L', ...) = straight)
def region_path(parts):
    d, cur = '', None
    for kind, pts in parts:
        pts = [u(p) for p in pts]
        if kind in 'ML':
            for p in pts:
                d += f"{'M' if cur is None else 'L'}{p[0]} {p[1]} "
                cur = p
        else:
            d += spline(pts, closed=False, start=cur) + ' '
            cur = pts[-1]
    return d.strip() + ' Z'


# shared border runs, so neighbours meet exactly
FORB_NORTH = [(850, 625), (800, 625), (760, 630), (700, 620), (640, 600), (580, 580), (520, 585), (460, 610), (400, 650), (330, 690), (300, 725)]
NORTH_SOUTHSIDE = [(860, 715), (800, 730), (740, 745), (700, 790), (660, 830), (625, 895)]       # North/East border, running down to the central circle
NORTH_WESTSIDE = [(535, 860), (515, 805), (450, 800), (380, 790), (330, 760)]                      # North/West border, from the circle west
WEST_SOUTH = [(550, 994), (530, 1035), (500, 1075), (470, 1100), (440, 1110), (380, 1120), (300, 1135)]
EAST_SOUTH = [(650, 994), (700, 978), (760, 970), (820, 975), (870, 995), (960, 1000)]
BIG = 1500
CENTRAL = (600, 945, 80)

FORBIDDEN = region_path([('M', [(-300, -300), (BIG, -300), (BIG, 640), (905, 640)]), ('S', FORB_NORTH), ('L', [(330, 760), (-300, 760)])])
NORTH = region_path([('M', [(300, 725)]), ('S', list(reversed(FORB_NORTH[:-1]))), ('L', [(905, 640), (905, 700)]),
                     ('S', NORTH_SOUTHSIDE), ('S', [(560, 905)] + NORTH_WESTSIDE)])
WEST = region_path([('M', [(330, 760)]), ('S', list(reversed(NORTH_WESTSIDE[:-1])) + [(540, 860), (555, 910), (560, 960)] + WEST_SOUTH), ('L', [(-300, 1135), (-300, 760)])])
EAST = region_path([('M', [(905, 700)]), ('S', NORTH_SOUTHSIDE + [(645, 945)] + EAST_SOUTH), ('L', [(BIG, 1000), (BIG, 700)])])
SOUTH = region_path([('M', [(300, 1135)]), ('S', list(reversed(WEST_SOUTH[:-1])) + [(550, 994), (600, 1006)] + EAST_SOUTH), ('L', [(BIG, 1000), (BIG, 1600), (-300, 1600), (-300, 1135)])])
SHAPES = {
    'forbidden': {'type': 'path', 'd': FORBIDDEN}, 'north': {'type': 'path', 'd': NORTH}, 'west': {'type': 'path', 'd': WEST},
    'east': {'type': 'path', 'd': EAST}, 'south': {'type': 'path', 'd': SOUTH},
    'central': {'type': 'circle', 'cx': u(CENTRAL)[0], 'cy': u(CENTRAL)[1], 'r': round(CENTRAL[2] / K, 1)},
}
# label (lines, top line's centre x/y in art px) and a pin inside the region (phones show numbered pins)
LABELS = {
    'forbidden': ((470, 300), (470, 330)), 'north': ((690, 700), (690, 705)), 'west': ((355, 975), (360, 960)),
    'east': ((860, 925), (860, 880)), 'south': ((730, 1195), (730, 1180)), 'central': ((600, 938), (600, 975)),
}


def site_json(land):
    old = json.load(open(SCHEMATIC))
    regions = []
    for r in old['regions']:
        r = dict(r)
        r['shape'] = SHAPES[r['id']]
        (nx, ny), pin = LABELS[r['id']]
        lines = len(r['name']['lines'])
        # the renderer puts the first line at y and each further line one line-height lower; centre the block on the label point
        lh = 23 if r['tone'] == 'mist' else 14 if r['tone'] == 'central' else 19
        top = ny / K - (lines - 1) * lh / 2 - (4 if r['tone'] != 'central' else 2)
        r['name'] = {**r['name'], 'x': u((nx, 0))[0], 'y': round(top, 1), 'pin': list(u(pin))}
        regions.append(r)
    return {
        'title': 'Map of Mystheia',
        'notice': ('This map is concept art, not a canonical map. Region borders are approximate and only the Compendium\'s own statements are meant to be read '
                   'from it: the Forbidden Lands lie in the north under a permanent storm, closest to the Ominous North, and the four principal regions meet '
                   'around the Central Lands. The small islands in the west sea are where the Arohani live.'),
        'viewBox': VB,
        'focus': [14, 14, 642, 831],
        'artwork': {'src': '/art/map/world-map.webp',
                    'alt': ('Aerial painting of the island of Mystheia. A purple storm covers the north, the Forbidden Lands, with floating rocks off its north-east coast. '
                            'Below it lie dark mountains split by a glowing chasm, then the red cliffs and a blue lake of the west, the great World Tree and forests of the east, '
                            'farmland and an aurora over a snow-capped mountain in the south, and small islands in the west and south-east seas.')},
        'land': land,
        'regions': regions,
    }


def main():
    mask = land_mask()
    os.makedirs(os.path.dirname(WEBP), exist_ok=True)
    Image.open(ART).convert('RGB').save(WEBP, 'WEBP', quality=82, method=6)
    data = site_json(land_path(mask))
    open(SCHEMATIC, 'w').write(json.dumps(data, indent=2, ensure_ascii=False) + '\n')
    print('wrote', os.path.relpath(WEBP, ROOT), f'({os.path.getsize(WEBP) // 1024} KB) and', os.path.relpath(SCHEMATIC, ROOT))


if __name__ == '__main__':
    main()
