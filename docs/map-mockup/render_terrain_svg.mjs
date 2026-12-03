// Renders art-source/map/terrain-map-fog.svg for build_terrain_map.py, without its legend and scale bar.
//   node docs/map-mockup/render_terrain_svg.mjs <svg> <outDir>
// Writes into outDir (the SVG's own coordinates -40..1120 x, -40..1440 y, i.e. the 1160 x 1480 crop that drops the legend column):
//   art@2x.png        the picture, 2320 x 2960
//   mask-dry-land.png, mask-isles.png, mask-forbidden.png   1160 x 1480, the alpha of that layer alone (1x)
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const [svgPath, out] = process.argv.slice(2);
if (!svgPath || !out) { console.error('usage: node render_terrain_svg.mjs <svg> <outDir>'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const svg = fs.readFileSync(svgPath, 'utf8');
const tmp = path.join(out, '_render.svg');
const browser = await chromium.launch();

async function shot(name, css, dpr, transparent) {
  const page = await browser.newPage({ viewport: { width: 1160, height: 1480 }, deviceScaleFactor: dpr });
  const s = svg.replace(/viewBox="[^"]*" width="1520" height="1480"/, 'viewBox="-40 -40 1160 1480" width="1160" height="1480"').replace('</svg>', `<style>${css}</style></svg>`);
  fs.writeFileSync(tmp, s);
  await page.goto('file://' + path.resolve(tmp));
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(out, name), omitBackground: transparent });
  await page.close();
}
const only = (ids) => `svg>g,svg>image,svg>rect,svg>path{display:none}${ids.map((i) => `#${i}`).join(',')}{display:inline}`;
await shot('art@2x.png', '.lg,.sc{display:none}', 2, false);
await shot('mask-dry-land.png', only(['dry-land']), 1, true);
await shot('mask-isles.png', only(['tropical-islands', 'g-tropical-land', 'tropical-relief']), 1, true);
await shot('mask-forbidden.png', only(['storm-shrouded', 'storm-islets', 'forbidden-terrain', 'fl-base']), 1, true);
fs.rmSync(tmp);
await browser.close();
