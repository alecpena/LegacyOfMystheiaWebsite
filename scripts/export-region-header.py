"""Exports a 3:1 header illustration for a page: a desktop WebP and a 3:5 mobile crop around a chosen focal point.

  python3 scripts/export-region-header.py <source.png> <article-id> <focal-x 0..1>

Writes public/art/<article-id>/hero.webp (desktop) and hero-mobile.webp (mobile), then prints their sizes.
Phones show a tall, narrow slice of the picture, so the focal point (how far across the image the subject sits) decides what a phone sees.
Needs Pillow.
"""
import os
import sys
from PIL import Image

src, article_id, focal = sys.argv[1], sys.argv[2], float(sys.argv[3])
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
out = os.path.join(root, 'public', 'art', article_id)
os.makedirs(out, exist_ok=True)

im = Image.open(src).convert('RGB')
w, h = im.size
assert abs(w / h - 3) < 0.02, f'expected a 3:1 image, got {w}x{h}'

desktop = os.path.join(out, 'hero.webp')
im.save(desktop, 'WEBP', quality=80, method=6)

cw = round(h * 0.6)                                   # 3:5 slice at full height
x0 = min(max(round(focal * w - cw / 2), 0), w - cw)
mobile = im.crop((x0, 0, x0 + cw, h)).resize((720, 1200), Image.LANCZOS)
mobile_path = os.path.join(out, 'hero-mobile.webp')
mobile.save(mobile_path, 'WEBP', quality=80, method=6)

for p in (desktop, mobile_path):
    print(os.path.relpath(p, root), os.path.getsize(p) // 1024, 'KB')
