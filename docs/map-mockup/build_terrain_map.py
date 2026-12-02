"""Builds the site's map from the terrain map (art-source/map/terrain-map-fog.svg): picture, coastline, regions, borders, landmarks.

Input   art-source/map/terrain-map-fog.svg                       the editable terrain map; rendered here (docs/map-mockup/render_terrain_svg.mjs)
                                                                 without its legend and scale bar, as 2320 x 2960 (1160 x 1480 at 1x)
        art-source/map/central-borders-mockup-v3.svg             the peaceful borders, claim borders and disputed territory
        src/content/map/schematic.json                           read only for what is not geometry (titles, blurbs, tones, article links)
Output  public/art/map/world-map.webp                            the published picture
        src/content/map/schematic.json                           what /v2/map and the region mini maps read

Everything is measured in ART PIXELS (1160 x 1480) and converted to map units (viewBox 670 x 855, 1 unit = 1.7313 art px).
  * Land: read from the SVG's own layers (dry land, tropical islands, and the Forbidden Lands' own shapes under the fog) rather than found by colour.
    Regions are clipped to this land when drawn.
  * Regions: the four principal regions are the v3 peaceful regions (the map follows the v3 silhouette, shifted by (39, 40) art px; its northern mountain arc is new, so the N/E peaceful borders are extended to it);
    every land pixel goes to the region it lies in, or the nearest one. The Central Lands is the circle where the claims overlap.
    The Arohani isles have no region (the map page lists the six region articles). The two islets off the south-east count as the South;
    the islets off the Forbidden Lands' coasts count as the Forbidden Lands.
  * Borders: the v3 shapes, shifted the same way. They are approximate: the Compendium gives no borders.

Run:  python3 docs/map-mockup/build_terrain_map.py        (needs numpy, scipy, opencv-python-headless, shapely, Pillow, and `npm ci` for Playwright)
Once you edit schematic.json by hand, stop using the script: it overwrites the geometry.
"""
import json
import os
import re
import subprocess
import tempfile

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
ART = os.path.join(ROOT, 'art-source', 'map', 'terrain-map-fog.svg')
V3 = os.path.join(ROOT, 'art-source', 'map', 'central-borders-mockup-v3.svg')
WEBP = os.path.join(ROOT, 'public', 'art', 'map', 'world-map.webp')
SCHEMATIC = os.path.join(ROOT, 'src', 'content', 'map', 'schematic.json')

AW, AH = 1160, 1480
VB = [0, 0, 670, 855]
K = AW / VB[2]                    # art px per map unit
SHIFT = (39, 40)                  # v3 coordinates -> art pixels
REGION_ORDER = ['south', 'west', 'east', 'north']   # the order of the paths in the v3 groups
ISLE_RECT = (0, 800, 265, 1040)   # the Arohani isles: x0, y0, x1, y1 (no region)
ARC_X0 = 668                      # art px: the foot of the arc's west leg
WEDGE_Y = 757                     # art px: the East's top border where it meets the coast; the arc tip above it is the North's
CENTRAL = (636, 990, 66)          # circle where the four claims overlap (art px)

num = lambda v: ('%.1f' % v).rstrip('0').rstrip('.')
u = lambda p: (p[0] / K, p[1] / K)


def pts(d):
    return [tuple(map(float, p.split(','))) for p in re.findall(r'-?[\d.]+,-?[\d.]+', d)]


def v3_group(svg, gid):
    g = re.search(r'<g id="%s"[^>]*>(.*?)</g>' % gid, svg, re.S).group(1)
    return [[(x + SHIFT[0], y + SHIFT[1]) for x, y in pts(d)] for d in re.findall(r'<path\b[^>]*?\bd="([^"]+)"', g)]


# ---------------------------------------------------------------- masks
work = tempfile.mkdtemp(prefix='terrain-render-')
subprocess.check_call(['node', os.path.join(HERE, 'render_terrain_svg.mjs'), ART, work], cwd=ROOT)
img2x = Image.open(os.path.join(work, 'art@2x.png')).convert('RGB')
alpha = lambda name: np.asarray(Image.open(os.path.join(work, name)).convert('RGBA'))[..., 3]

dry = ndi.binary_fill_holes(alpha('mask-dry-land.png') > 128)
dry[:575] = False                                         # the dry-land layer also holds dark patches under the fog, far above the island
lab, n = ndi.label(dry)
sz = ndi.sum(dry, lab, range(1, n + 1))
main_island = lab == (1 + int(np.argmax(sz)))            # the island; the dry-land layer also holds small bits under the fog
tropical = ndi.binary_fill_holes(alpha('mask-isles.png') > 128) & ~dry
lab, n = ndi.label(tropical)
sz = ndi.sum(tropical, lab, range(1, n + 1))
tropical = np.isin(lab, [i for i, s in enumerate(sz, 1) if s > 300])
tropical[:700] = False                                    # the isles are all below the storm
fog = alpha('mask-forbidden.png') > 20                    # the Forbidden Lands' own layers (the fog image is drawn over them)
fog = ndi.binary_fill_holes(ndi.binary_closing(fog, iterations=4))
# dark patches under the fog are gaps in these layers, some open to the sea: close them so the Forbidden Lands is one shape per landmass
fog = ndi.binary_fill_holes(cv2.morphologyEx(fog.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (71, 71))) > 0)
fog &= ~main_island
lab, n = ndi.label(fog)
sz = ndi.sum(fog, lab, range(1, n + 1))
storm = np.isin(lab, [i for i, s in enumerate(sz, 1) if s > 300])
storm = ndi.gaussian_filter(storm.astype(float), 3) > 0.5  # round the outline a little
storm &= ~main_island
land = main_island | tropical
everything = land | storm

# ---------------------------------------------------------------- regions
v3 = open(V3).read()
labels = np.full((AH, AW), -1, np.int32)
for i, poly in enumerate(v3_group(v3, 'regions')):
    layer = np.zeros((AH, AW), np.uint8)
    cv2.fillPoly(layer, [np.round(np.array(poly)).astype(np.int32)], 1)
    labels[(layer > 0) & (labels < 0)] = i
ix0, iy0, ix1, iy1 = ISLE_RECT
isle_zone = np.zeros_like(land)
isle_zone[iy0:iy1, ix0:ix1] = True
main = land & ~isle_zone
# SE islets are not covered by the v3 silhouette: give them to the South
lab, n = ndi.label(main)
for i in range(1, n + 1):
    comp = lab == i
    if (labels[comp] < 0).all():
        labels[comp] = REGION_ORDER.index('south')
_, near = ndi.distance_transform_edt(labels < 0, return_indices=True)
filled = labels[near[0], near[1]]
region_px = {rid: main & (filled == i) for i, rid in enumerate(REGION_ORDER)}
# the tip of the northern mountain arc (above the East's top border, y ~ 757) belongs to the Ominous North, not the East
tip = region_px['east'].copy()
tip[WEDGE_Y:] = False
region_px['east'] &= ~tip
region_px['north'] |= tip


def contours(mask, eps, min_area=40):
    m = ndi.binary_fill_holes(mask).astype(np.uint8)
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    out = []
    for c in cs:
        if cv2.contourArea(c) < min_area:
            continue
        ap = cv2.approxPolyDP(c, eps, True)[:, 0, :]
        if len(ap) >= 3:
            out.append(ap)
    return out


def to_path(polys):
    parts = []
    for ap in polys:
        p = [u(q) for q in ap]
        parts.append('M' + ' L'.join('%s %s' % (num(x), num(y)) for x, y in p) + ' Z')
    return ' '.join(parts)


land_d = to_path(contours(everything, 2.4))
storm_d = to_path(contours(storm, 3.0))
shapes = {rid: to_path(contours(m, 1.4)) for rid, m in region_px.items()}

# ---------------------------------------------------------------- borders
JUNCTION = (CENTRAL[0], CENTRAL[1])


def border_path(points, closed):
    if closed:
        s = Polygon(points).buffer(0).simplify(0.7)
        c = list(s.exterior.coords)[:-1]
    else:
        c = list(LineString(points).simplify(0.7).coords)
    p = [u(q) for q in c]
    return 'M' + ' L'.join('%s %s' % (num(x), num(y)) for x, y in p) + (' Z' if closed else '')


def largest(g):
    return max(g.geoms, key=lambda x: x.area) if g.geom_type == 'MultiPolygon' else g


north_in = ndi.binary_erosion(region_px['north'], iterations=6)
land_in = ndi.binary_erosion(region_px['north'] | region_px['east'], iterations=5)


def with_arc(points):
    """The North's v3 outline stops under its northern mountain arc; widen it to the arc's own coast (the whole arc is the North's)."""
    poly = Polygon(points).buffer(0)
    layer = np.zeros((AH, AW), np.uint8)
    cv2.fillPoly(layer, [np.round(np.array(points)).astype(np.int32)], 1)
    extra = ndi.binary_opening(north_in & (layer == 0), iterations=2)
    extra[:, :ARC_X0] = False                       # only the arc itself, not the highlands west of its foot
    arc = unary_union([Polygon(c).buffer(0) for c in contours(extra, 1.0, min_area=300)])
    return list(largest(poly.union(arc).buffer(4).buffer(-4)).exterior.coords)[:-1]


def with_east_bump(points):
    """The East's claim also reaches up into the arc tip, to a line a little above its top border."""
    poly = Polygon(points).buffer(0)
    bump = Polygon([(905, 721), (925, 717), (945, 714), (975, 713), (975, 775), (905, 775)])
    land_poly = unary_union([Polygon(c).buffer(0) for c in contours(land_in, 1.0)])
    return list(largest(poly.union(bump.intersection(land_poly)).buffer(3).buffer(-3)).exterior.coords)[:-1]


borders = {}
for key, gid, closed in (('peaceful', 'peaceful-borders', False), ('claims', 'claim-borders', True), ('disputed', 'disputed-territory', True)):
    groups = v3_group(v3, gid)
    if key in ('peaceful', 'claims'):
        groups[REGION_ORDER.index('north')] = with_arc(groups[REGION_ORDER.index('north')])
    if key == 'claims':
        groups[REGION_ORDER.index('east')] = with_east_bump(groups[REGION_ORDER.index('east')])
    borders[key] = [{'regionId': rid, 'd': border_path(p, closed or (key == 'peaceful' and rid == 'north'))} for rid, p in zip(REGION_ORDER, groups)]

# ---------------------------------------------------------------- landmarks, labels
isles = land & isle_zone
isle_c = ndi.center_of_mass(isles)
LANDMARK_AT = {                    # art px (x, y)
    'abyssal-chasm': (580, 777),
    'world-tree': (927, 858),
    'clear-lake': (470, 945),
    'aurora-mountain': (775, 1097),
    'arohani-isles': (isle_c[1], isle_c[0]),
}
NAME_AT = {                        # label position and the point a phone's numbered pin sits on, art px
    'forbidden': ((560, 330), (560, 420), 'middle'),
    'north': ((745, 832), (690, 790), 'middle'),
    'east': ((955, 950), (960, 890), 'middle'),
    'west': ((375, 1020), (380, 1010), 'middle'),
    'south': ((480, 1282), (520, 1200), 'middle'),
    'central': ((CENTRAL[0], CENTRAL[1] + CENTRAL[2] + 24), (CENTRAL[0], CENTRAL[1]), 'middle'),
}
LINES = {'central': ['THE CENTRAL', 'LANDS'], 'west': ['THE', 'UNFORGIVING', 'WEST']}

# ---------------------------------------------------------------- write
data = json.load(open(SCHEMATIC))
data['viewBox'] = VB
data['focus'] = [9, 9, 652, 832]
data['land'] = land_d
data.pop('landPatch', None)
data['artwork'] = {
    'src': '/art/map/world-map.webp',
    'alt': ('Aerial painting of the island of Mystheia. A purple storm covers the north, the Forbidden Lands, with floating rocks off its '
            'east coast. Below it lie grey mountains with a glowing chasm in the north, forests and the great World Tree in the east, a blue lake '
            'and red canyon lands in the west, snow-capped Aurora Mountain and farmland in the south, and small islands in the west and south-east seas.'),
}
for reg in data['regions']:
    rid = reg['id']
    if rid == 'forbidden':
        reg['shape'] = {'type': 'path', 'd': storm_d}
    elif rid == 'central':
        reg['shape'] = {'type': 'circle', 'cx': round(CENTRAL[0] / K, 1), 'cy': round(CENTRAL[1] / K, 1), 'r': round(CENTRAL[2] / K, 1)}
        reg['dashed'] = True
    else:
        reg['shape'] = {'type': 'path', 'd': shapes[rid]}
    (nx, ny), (px, py), anchor = NAME_AT[rid]
    nm = reg['name']
    nm['x'], nm['y'] = round(nx / K, 1), round(ny / K, 1)
    nm['pin'] = [round(px / K, 1), round(py / K, 1)]
    nm['anchor'] = anchor
    if rid in LINES:
        nm['lines'] = LINES[rid]
for lm in data['landmarks']:
    x, y = LANDMARK_AT[lm['id']]
    lm['x'], lm['y'] = round(x / K), round(y / K)
data['borders'] = borders

with open(SCHEMATIC, 'w') as f:
    json.dump(data, f, indent=2, ensure_ascii=False)
    f.write('\n')
img2x.save(WEBP, 'WEBP', quality=88, method=6)
print('land', len(land_d), 'storm', len(storm_d), {k: len(v) for k, v in shapes.items()}, 'webp', os.path.getsize(WEBP))
print('landmarks', {k: (round(v[0] / K), round(v[1] / K)) for k, v in LANDMARK_AT.items()})
