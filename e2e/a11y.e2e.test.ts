import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Browser } from 'playwright';
import { axe, describeViolations, launch, open, previewUrl, session } from './harness';

// Automated WCAG 2.x A/AA + best-practice checks on every V2 page and on the interactive states that change the DOM.
// axe catches roughly a third of real accessibility problems: it does not replace keyboard and screen-reader testing.

const PAGES = [
  '/v2', '/v2/regions', '/v2/regions/unforgiving-west', '/v2/peoples', '/v2/peoples/kalaia', '/v2/factions', '/v2/factions/gnostics',
  '/v2/article/history-of-mystheia', '/v2/article/chasmics', '/v2/article/gnostics', '/v2/article/ambrosia',
  '/v2/powers', '/v2/cosmology', '/v2/history', '/v2/map', '/v2/map/explore', '/v2/browse', '/v2/search?q=kalaya', '/v2/journey', '/v2/web?focus=unforgiving-west', '/v2/regions/compare?a=unforgiving-west&b=ominous-north', '/v2/regions/compare', '/v2/nope',
];

let browser: Browser;
beforeAll(async () => { browser = await launch(); });
afterAll(async () => { await browser.close(); });

describe('axe: pages', () => {
  for (const path of PAGES) {
    it(path, async () => {
      const { page, context } = await session(browser);
      await open(page, previewUrl(), path);
      const v = await axe(page);
      await context.close();
      expect(v, describeViolations(v)).toEqual([]);
    });
  }
});

describe('axe: interactive states', () => {
  it('command palette (empty and with results)', async () => {
    const { page, context } = await session(browser);
    await open(page, previewUrl(), '/v2');
    await page.keyboard.press('Control+k');
    await page.waitForSelector('.v2-palette');
    const empty = await axe(page);
    await page.keyboard.type('kalaya');
    await page.waitForSelector('.v2-palette-note');
    const typed = await axe(page);
    await context.close();
    expect(empty, describeViolations(empty)).toEqual([]);
    expect(typed, describeViolations(typed)).toEqual([]);
  });

  it('map: zoomed in on a place, and on a region', async () => {
    const { page, context } = await session(browser);
    await open(page, previewUrl(), '/v2/map');
    await page.locator('.v2-placelegend button', { hasText: 'World Tree' }).click();
    const place = await axe(page);
    await page.locator('.v2-maplegend:not(.v2-placelegend) button', { hasText: 'The Ominous North' }).click();
    const region = await axe(page);
    await context.close();
    expect(place, describeViolations(place)).toEqual([]);
    expect(region, describeViolations(region)).toEqual([]);
  });

  it('immersive map: tilted on a place, on a region, and flat', async () => {
    const { page, context } = await session(browser, { reducedMotion: 'no-preference' });
    await open(page, previewUrl(), '/v2/map/explore');
    await page.locator('.ix-rail ul button', { hasText: 'World Tree' }).click();
    await page.waitForTimeout(1200);
    const place = await axe(page);
    await page.locator('.ix-rail ol button', { hasText: 'The Ominous North' }).click();
    await page.waitForTimeout(1200);
    const region = await axe(page);
    await page.getByRole('switch', { name: /tilt/i }).click();
    await page.waitForTimeout(700);
    const flat = await axe(page);
    await context.close();
    expect(place, describeViolations(place)).toEqual([]);
    expect(region, describeViolations(region)).toEqual([]);
    expect(flat, describeViolations(flat)).toEqual([]);
  });

  it('link preview card', async () => {
    const { page, context } = await session(browser);
    await open(page, previewUrl(), '/v2/article/gnostics');
    await page.locator('a.v2-term').first().hover();
    await page.waitForSelector('.v2-preview.ready');
    const v = await axe(page);
    await context.close();
    expect(v, describeViolations(v)).toEqual([]);
  });

  it('timeline: walk-through at a later stage, and the list view', async () => {
    const { page, context } = await session(browser);
    await open(page, previewUrl(), '/v2/article/history-of-mystheia');
    await page.locator('.v2-tw-node').nth(3).click();
    const walk = await axe(page);
    await page.locator('.v2-tw-toggle').click();
    const list = await axe(page);
    await context.close();
    expect(walk, describeViolations(walk)).toEqual([]);
    expect(list, describeViolations(list)).toEqual([]);
  });

  it('spoiler veil: veiled and revealed', async () => {
    const { page, context } = await session(browser);
    await open(page, previewUrl(), '/v2/article/chasmics');
    const veiled = await axe(page);
    await page.locator('.v2-veil-cover button').click();
    const revealed = await axe(page);
    await context.close();
    expect(veiled, describeViolations(veiled)).toEqual([]);
    expect(revealed, describeViolations(revealed)).toEqual([]);
  });

  it('web: filter off, next ring off, after re-centring', async () => {
    const { page, context } = await session(browser);
    await open(page, previewUrl(), '/v2/web?focus=unforgiving-west');
    await page.locator('.v2-web-filter').first().click();
    await page.locator('.v2-web-toggle input').uncheck();
    await page.locator('.v2-web-node.d1').first().focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
    const v = await axe(page);
    await context.close();
    expect(v, describeViolations(v)).toEqual([]);
  });

  it('journey with saved entries and progress', async () => {
    const { page, context } = await session(browser);
    await open(page, previewUrl(), '/v2/peoples/kalaia');
    await page.locator('.v2-save:not(.v2-share)').click();
    await open(page, previewUrl(), '/v2/journey');
    const v = await axe(page);
    await context.close();
    expect(v, describeViolations(v)).toEqual([]);
  });

  it('compare: only differences, and the stacked phone layout', async () => {
    const { page, context } = await session(browser);
    await open(page, previewUrl(), '/v2/regions/compare?a=unforgiving-west&b=ominous-north');
    await page.getByLabel('Only show differences').check();
    const filtered = await axe(page);
    await context.close();
    expect(filtered, describeViolations(filtered)).toEqual([]);
    const phone = await session(browser, { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
    await open(phone.page, previewUrl(), '/v2/regions/compare?a=pristine-east&b=central-lands');
    const v = await axe(phone.page);
    await phone.context.close();
    expect(v, describeViolations(v)).toEqual([]);
  });

  it('share button after copying, and a focused heading link', async () => {
    const { page, context } = await session(browser, { permissions: ['clipboard-read', 'clipboard-write'] });
    await open(page, previewUrl(), '/v2/article/history-of-mystheia');
    await page.getByRole('button', { name: /^Share/ }).click();
    await page.getByText('Link copied', { exact: true }).first().waitFor();
    const copied = await axe(page);
    await page.locator('.v2-hlink').first().focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('.v2-hlink.on'); // audit the "Copied" state itself, not a race with it
    const heading = await axe(page);
    await context.close();
    expect(copied, describeViolations(copied)).toEqual([]);
    expect(heading, describeViolations(heading)).toEqual([]);
  });

  it('phone layout of the landing page and a region page', async () => {
    const { page, context } = await session(browser, { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
    const all = [];
    for (const path of ['/v2', '/v2/regions/unforgiving-west', '/v2/web?focus=kalaia']) {
      await open(page, previewUrl(), path);
      all.push(...(await axe(page)));
    }
    await context.close();
    expect(all, describeViolations(all)).toEqual([]);
  });
});
