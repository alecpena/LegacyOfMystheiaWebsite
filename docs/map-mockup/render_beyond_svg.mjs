// Renders art-source/map/terrain-map-fog-beyond-clouded.svg (the main island plus Beyond Mystheia) for the immersive map,
// without its legend and scale bar.
//   node docs/map-mockup/render_beyond_svg.mjs <svg> <out.png> [scale=1.6]
// The SVG's own viewBox is -300 -560 2260 x 2000; the picture covers all of it.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const [svgPath, out, scaleArg] = process.argv.slice(2);
if (!svgPath || !out) { console.error('usage: node render_beyond_svg.mjs <svg> <out.png> [scale]'); process.exit(1); }
const scale = Number(scaleArg ?? 1.6);
const tmp = path.join(path.dirname(path.resolve(out)), '_render-beyond.svg');
fs.writeFileSync(tmp, fs.readFileSync(svgPath, 'utf8').replace('</svg>', '<style>.lg,.sc{display:none}</style></svg>'));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2260, height: 2000 }, deviceScaleFactor: scale });
await page.goto('file://' + tmp);
await page.waitForTimeout(1500);
await page.screenshot({ path: out });
await browser.close();
fs.rmSync(tmp);
