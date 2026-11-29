"""Writes the two guide images for AI map art at the site's map size (1340 x 1644): a plain land/sea silhouette and a flat-colour region guide.
Run:  python3 docs/map-mockup/build_guides.py   (needs Playwright's Chromium; the PNGs are rendered from SVG)."""
import os, subprocess, sys, tempfile
sys.dont_write_bytecode = True
import build_map as bm

HERE = os.path.dirname(os.path.abspath(__file__))
vx, vy, vw, vh = bm.VIEWBOX
# Flat colours, one per region (the Central Lands is drawn last, on top of the overlaps).
COL = {'forbidden': '#e8ecef', 'north': '#5b4a8a', 'west': '#c0763c', 'east': '#2f8a4f', 'south': '#c9b23a', 'central': '#2aa7b5'}


def head():
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vx} {vy} {vw} {vh}" width="{vw}" height="{vh}">'


def silhouette():
    return head() + f'<rect x="{vx}" y="{vy}" width="{vw}" height="{vh}" fill="#000"/><path d="{bm.LAND}" fill="#fff"/></svg>'


def regions():
    out = [head(), f'<defs><clipPath id="l"><path d="{bm.LAND}"/></clipPath></defs>',
           f'<rect x="{vx}" y="{vy}" width="{vw}" height="{vh}" fill="#0c2b3a"/><path d="{bm.LAND}" fill="#222"/><g clip-path="url(#l)">']
    for rid, _l, _a, _t, _b, shape, _d, _n in bm.REGIONS:
        c = COL[rid]
        out.append(f'<path d="{shape["d"]}" fill="{c}"/>' if shape['type'] == 'path' else f'<circle cx="{shape["cx"]}" cy="{shape["cy"]}" r="{shape["r"]}" fill="{c}"/>')
    out.append('</g></svg>')
    return ''.join(out)


JS = """const {chromium}=require('playwright');(async()=>{const [,, svg, png, w, h]=process.argv;const b=await chromium.launch();
const p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:2});await p.goto('file://'+svg);await p.screenshot({path:png});await b.close()})()"""

if __name__ == '__main__':
    tmp = tempfile.mkdtemp()
    js = os.path.join(tmp, 'r.cjs')
    open(js, 'w').write(JS)
    for name, content in [('guide-silhouette', silhouette()), ('guide-regions', regions())]:
        svg = os.path.join(tmp, name + '.svg')
        open(svg, 'w').write(content)
        png = os.path.join(HERE, name + '-1340x1644.png')
        subprocess.run(['node', js, svg, png, str(vw), str(vh)], check=True, env={**os.environ, 'NODE_PATH': os.popen('npm root -g').read().strip()})
        print('wrote', png)
