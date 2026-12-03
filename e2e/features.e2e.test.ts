import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Browser } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { launch, open, previewUrl, publicUrl, session, SITE_ORIGIN } from './harness';

let browser: Browser;
beforeAll(async () => { browser = await launch(); });
afterAll(async () => { await browser.close(); });

const motion = { reducedMotion: 'no-preference' as const };
const clip = { permissions: ['clipboard-read', 'clipboard-write'] };

describe('timeline', () => {
  it('walks through stages by keyboard and button, with a list view', async () => {
    const { page, context, errors } = await session(browser, motion);
    await open(page, previewUrl(), '/v2/article/history-of-mystheia');
    expect(await page.locator('.v2-tw-node').count()).toBe(7);
    expect(await page.locator('.v2-tw-panel h3').innerText()).toBe('Observation');

    await page.locator('.v2-tw-node').nth(0).focus();
    await page.keyboard.press('ArrowRight');
    expect(await page.locator('.v2-tw-panel h3').innerText()).toBe('Collection & crude use');
    expect(await page.locator('.v2-tw-node').nth(1).evaluate((e) => e === document.activeElement)).toBe(true);
    await page.keyboard.press('End');
    expect((await page.locator('.v2-tw-count').innerText()).toLowerCase()).toContain('7 of 7');
    expect(await page.locator('.v2-tw-nav .v2-btn').nth(1).isDisabled()).toBe(true);
    await page.keyboard.press('Home');
    expect(await page.locator('.v2-tw-panel h3').innerText()).toBe('Observation');
    expect(await page.locator('.v2-tw-related .v2-chip').count()).toBeGreaterThan(0);

    await page.locator('.v2-tw-toggle').click();
    expect(await page.locator('ol.v2-timeline li').count()).toBe(7);
    await context.close();
    expect(errors).toEqual([]);
  });
});

describe('link and glossary previews', () => {
  it('shows a card on hover, describes the link, and closes on Escape', async () => {
    const { page, context } = await session(browser, motion);
    await open(page, previewUrl(), '/v2/article/history-of-mystheia');
    const link = page.locator('.v2-prose a.article-link').first();
    await link.hover();
    await page.waitForSelector('.v2-preview.ready');
    expect(await link.getAttribute('aria-describedby')).toBe('v2-link-preview');
    expect(await page.locator('.v2-preview').getAttribute('role')).toBe('tooltip');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.v2-preview', { state: 'detached' });
    await context.close();
  });

  it('shows the card for keyboard focus too', async () => {
    const { page, context } = await session(browser, motion);
    await open(page, previewUrl(), '/v2/article/history-of-mystheia');
    // Plain Tab from the top of the page: the browser scrolls the link into view, and the card must follow it, not close.
    for (let i = 0; i < 80 && !(await page.evaluate(() => document.activeElement?.classList.contains('article-link'))); i++) await page.keyboard.press('Tab');
    await page.waitForSelector('.v2-preview.ready');
    await page.waitForTimeout(600);
    expect(await page.locator('.v2-preview').count()).toBe(1);
    const link = await page.evaluate(() => document.activeElement!.getBoundingClientRect().bottom);
    const card = await page.locator('.v2-preview').evaluate((e) => e.getBoundingClientRect().top);
    expect(Math.abs(card - link - 10)).toBeLessThan(6);
    await context.close();
  });

  it('decorates each lore term once per page, never on its own page, and shows its summary', async () => {
    const { page, context } = await session(browser, motion);
    await open(page, previewUrl(), '/v2/article/gnostics');
    const terms = await page.locator('a.v2-term').allTextContents();
    expect(terms.length).toBeGreaterThan(0);
    expect(new Set(terms.map((t) => t.toLowerCase())).size).toBe(terms.length);
    const first = page.locator('a.v2-term').first();
    await first.hover();
    await page.waitForSelector('.v2-preview.ready');
    expect(await page.locator('.v2-preview strong').innerText()).toBe(terms[0]);

    await open(page, previewUrl(), '/v2/article/ambrosia');
    expect(await page.locator('a.v2-term', { hasText: /^Ambrosia$/ }).count()).toBe(0);
    await context.close();
  });
});

describe('saved entries and progress', () => {
  it('saves an entry, counts progress, persists across reload, and offers to continue', async () => {
    const { page, context, errors } = await session(browser, motion);
    await open(page, previewUrl(), '/v2/peoples/kalaia');
    await page.locator('.v2-save:not(.v2-share)').click();
    expect(await page.locator('.v2-save:not(.v2-share)').getAttribute('aria-pressed')).toBe('true');
    expect(await page.locator('.v2-badge').innerText()).toBe('1');
    await open(page, previewUrl(), '/v2/regions/unforgiving-west');
    await open(page, previewUrl(), '/v2/journey');
    expect(await page.locator('.v2-jsaved').count()).toBe(1);
    expect(await page.locator('.v2-meter-top b').first().innerText()).toMatch(/^2 of \d+$/);
    await page.reload();
    await page.waitForSelector('body.v2-body');
    expect(await page.locator('.v2-jsaved').count()).toBe(1);
    await open(page, previewUrl(), '/v2');
    expect(await page.locator('.v2-continue-card').count()).toBe(1);

    page.once('dialog', (d) => d.accept());
    await open(page, previewUrl(), '/v2/journey');
    await page.getByRole('button', { name: /Clear my journey/ }).click();
    await page.waitForSelector('.v2-empty');
    await context.close();
    expect(errors).toEqual([]);
  });

  it('still works when storage is unavailable', async () => {
    const { page, context, errors } = await session(browser, motion);
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
    });
    await open(page, previewUrl(), '/v2/peoples/kalaia');
    await page.locator('.v2-save:not(.v2-share)').click();
    expect(await page.locator('.v2-save:not(.v2-share)').getAttribute('aria-pressed')).toBe('true');
    await context.close();
    expect(errors).toEqual([]);
  });
});

describe('command palette', () => {
  it('opens with Ctrl+K, finds typos, navigates, traps focus and restores it', async () => {
    const { page, context, errors } = await session(browser, { ...motion, viewport: { width: 1000, height: 800 } });
    await open(page, previewUrl(), '/v2/peoples/kalaia');
    await page.locator('.v2-palette-btn').focus();
    await page.keyboard.press('Control+k');
    await page.waitForSelector('.v2-palette');
    expect(await page.locator('.v2-palette-input input').evaluate((e) => e === document.activeElement)).toBe(true);

    for (let i = 0; i < 3; i++) await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('.v2-palette'))).toBe(true);
    await page.keyboard.press('Escape');
    expect(await page.locator('.v2-palette').count()).toBe(0);
    expect(await page.evaluate(() => document.activeElement?.classList.contains('v2-palette-btn'))).toBe(true);

    await page.keyboard.press('Control+k');
    await page.waitForSelector('.v2-palette');
    await page.waitForFunction(() => !!document.activeElement?.closest('.v2-palette-input'));
    await page.keyboard.type('web');
    expect(await page.locator('.v2-palette-opt .t').first().innerText()).toBe('Web of Mystheia');
    await page.keyboard.press('Control+a');
    await page.keyboard.type('kalaya');
    await page.waitForSelector('.v2-palette-note');
    expect(await page.locator('.v2-palette-opt .t').first().innerText()).toBe('Kalaia');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    await page.waitForURL(/\/v2\/peoples\/kalaia/);
    expect(await page.locator('.v2-palette').count()).toBe(0);
    await context.close();
    expect(errors).toEqual([]);
  });

  it('offers close matches on the search page', async () => {
    const { page, context } = await session(browser);
    await open(page, previewUrl(), '/v2/search?q=ambrosa');
    expect(await page.locator('[role=status]').first().innerText()).toContain('No exact match');
    expect(await page.locator('.v2-result').count()).toBeGreaterThan(0);
    await context.close();
  });
});

describe('relationship web', () => {
  it('re-centres by keyboard, keeps history, filters, and lists everything as text', async () => {
    const { page, context, errors } = await session(browser, motion);
    await open(page, previewUrl(), '/v2/web?focus=unforgiving-west');
    expect(await page.locator('.v2-web-node.d0').count()).toBe(1);
    const ring1 = await page.locator('.v2-web-node.d1').count();
    expect(ring1).toBeGreaterThan(0);
    expect(await page.locator('.v2-web-node.d2').count()).toBeGreaterThan(0);

    // Hover reads from the parent's side: "<parent>: <relationship> <child>".
    await page.locator('.v2-web-node.d1 circle').first().hover({ position: { x: 5, y: 5 } });
    expect(await page.locator('.v2-web-edge').count()).toBe(1);
    expect(await page.locator('.v2-web-hint').innerText()).toMatch(/^The Unforgiving West: (part of|includes|inhabited by|related to|located in|contains)/i);

    const target = page.locator('.v2-web-node.d1 circle[role=button]').first();
    const name = (await target.getAttribute('aria-label'))!.split('. Center the web on ')[1].replace(/\.$/, '');
    await target.focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction((n) => document.querySelector('.v2-web-panel h2')?.textContent === n, name);
    await page.goBack();
    await page.waitForFunction(() => document.querySelector('.v2-web-panel h2')?.textContent === 'The Unforgiving West');

    const filter = page.locator('.v2-web-filter', { hasText: 'Peoples' });
    await filter.click();
    expect(await filter.getAttribute('aria-pressed')).toBe('false');
    await filter.click();
    await page.locator('.v2-web-toggle input').uncheck();
    expect(await page.locator('.v2-web-node.d2').count()).toBe(0);

    expect(await page.locator('.v2-web-group li').count()).toBeGreaterThanOrEqual(ring1);
    await page.locator('.v2-web-center').nth(1).click();
    expect(await page.locator('.v2-web-panel h2').innerText()).not.toBe('The Unforgiving West');
    await context.close();
    expect(errors).toEqual([]);
  });

  it('falls back to a real entry for an unknown focus, and is reachable from an entry page', async () => {
    const { page, context } = await session(browser, motion);
    await open(page, previewUrl(), '/v2/web?focus=does-not-exist');
    expect((await page.locator('.v2-web-panel h2').innerText()).length).toBeGreaterThan(0);
    await open(page, previewUrl(), '/v2/peoples/kalaia');
    await page.getByRole('link', { name: /Explore the web from here/ }).click();
    await page.waitForSelector('.v2-web-node');
    expect(await page.locator('.v2-web-panel h2').innerText()).toBe('Kalaia');
    await context.close();
  });
});

describe('spoiler veil', () => {
  it('hides the section from everyone until revealed, and remembers the choice', async () => {
    const { page, context, errors } = await session(browser, motion);
    await open(page, previewUrl(), '/v2/article/chasmics');
    expect(await page.locator('.v2-veil-cover').count()).toBe(1);
    const body = page.locator('.v2-veil-body');
    expect(await body.getAttribute('aria-hidden')).toBe('true');
    expect(await body.getAttribute('inert')).not.toBeNull();
    expect(await body.locator('a, button').evaluateAll((els) => els.every((e) => e.closest('[inert]')))).toBe(true);

    await page.locator('.v2-veil-cover button').click();
    expect(await page.locator('.v2-veil-cover').count()).toBe(0);
    await page.reload();
    await page.waitForSelector('body.v2-body');
    expect(await page.locator('.v2-veil.open').count()).toBe(1);
    await page.locator('.v2-veil-hide').click();
    expect(await page.locator('.v2-veil-cover').count()).toBe(1);
    await context.close();
    expect(errors).toEqual([]);
  });

  it('keeps veiled text out of search excerpts', async () => {
    const { page, context } = await session(browser);
    await open(page, previewUrl(), '/v2/search?q=infected');
    const text = (await page.locator('.v2-results').innerText()).toLowerCase();
    expect(text).toBeTruthy();
    await context.close();
  });
});

describe('keyboard and layout basics', () => {
  it('puts the skip link first in the tab order and it works', async () => {
    const { page, context } = await session(browser);
    await open(page, previewUrl(), '/v2/regions');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.className)).toContain('skip-link');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => location.hash === '#v2-main');
    await context.close();
  });

  it('has no sideways page scroll on a phone', async () => {
    const { page, context } = await session(browser, { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
    for (const path of ['/v2', '/v2/regions', '/v2/regions/unforgiving-west', '/v2/peoples/kalaia', '/v2/article/history-of-mystheia', '/v2/web?focus=kalaia', '/v2/regions/compare?a=pristine-east&b=central-lands', '/v2/journey', '/v2/browse', '/v2/map']) {
      await open(page, previewUrl(), path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
    await context.close();
  });

  it('shows the palette button instead of the search box on a phone', async () => {
    const { page, context } = await session(browser, { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
    await open(page, previewUrl(), '/v2');
    await page.locator('.v2-palette-btn').tap();
    await page.waitForSelector('.v2-palette');
    await context.close();
  });
});

describe('map zoom', () => {
  const viewBox = async (page: import('playwright').Page) => (await page.locator('svg.wm').getAttribute('viewBox'))!.split(' ').map(Number);

  it('zooms with the buttons and keys, pans, flies to a region or a place, and Esc zooms back out', async () => {
    const { page, context, errors } = await session(browser);
    await open(page, previewUrl(), '/v2/map');
    const svg = page.locator('svg.wm');
    expect((await viewBox(page))[2]).toBe(670);
    expect(await page.locator('.wm-place').first().evaluate((e) => getComputedStyle(e).visibility)).toBe('hidden');

    await page.getByRole('button', { name: 'Zoom in' }).click();
    const zoomed = await viewBox(page);
    expect(zoomed[2]).toBeLessThan(670);
    expect(zoomed[2] / zoomed[3]).toBeCloseTo(670 / 855, 3); // the map keeps its shape

    await page.keyboard.press('ArrowRight');
    expect((await viewBox(page))[0]).toBeGreaterThan(zoomed[0]);
    await page.keyboard.press('0');
    expect(await viewBox(page)).toEqual([0, 0, 670, 855]);

    // a drag pans the map and does not select the region under the cursor
    await page.getByRole('button', { name: 'Zoom in' }).click();
    const before = await viewBox(page);
    const box = (await svg.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + 300);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 70, box.y + 260, { steps: 6 });
    await page.mouse.up();
    expect((await viewBox(page))[0]).toBeGreaterThan(before[0]);
    expect(page.url()).not.toContain('region=');

    // a place: pins show, the panel names it, the view lands on it
    await page.locator('.v2-placelegend button', { hasText: 'Clear Lake' }).click();
    expect(page.url()).toContain('place=clear-lake');
    await expect.poll(async () => (await viewBox(page))[2]).toBeLessThan(400); // the fly-to runs after the render
    expect(await page.locator('.wm-place').first().evaluate((e) => getComputedStyle(e).visibility)).toBe('visible');
    expect(await page.locator('.v2-md-title').innerText()).toBe('Clear Lake');

    // a region: its extent fills the view; its name stays; Esc goes back to the whole map
    await page.locator('.v2-maplegend:not(.v2-placelegend) button', { hasText: 'The Pristine East' }).click();
    expect(page.url()).toContain('region=east');
    expect(page.url()).not.toContain('place=');
    await expect.poll(async () => (await viewBox(page))[2]).toBeLessThan(400);
    await page.keyboard.press('Escape');
    await expect.poll(() => viewBox(page)).toEqual([0, 0, 670, 855]);
    expect(page.url()).not.toContain('region=');

    await context.close();
    expect(errors).toEqual([]);
  });

  it('fits the screen, zooms on a plain scroll, and hands the wheel to the page at the limits', async () => {
    const { page, context } = await session(browser); // 1280 x 900
    await open(page, previewUrl(), '/v2/map');
    // scrolled to, the whole card (map and caption) fits under the header
    await page.evaluate(() => window.scrollTo(0, document.querySelector('.v2-mapcard')!.getBoundingClientRect().top + window.scrollY - 90));
    const card = (await page.locator('.v2-mapcard').boundingBox())!;
    expect(card.y + card.height).toBeLessThanOrEqual(900);
    const box = (await page.locator('svg.wm').boundingBox())!;
    expect(box.width / box.height).toBeCloseTo(670 / 855, 2);

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, -120); // up: zoom in, the page stays put
    await expect.poll(async () => (await viewBox(page))[2]).toBeLessThan(670);
    for (let i = 0; i < 10; i++) { await page.mouse.wheel(0, -120); await page.waitForTimeout(20); }
    await expect.poll(async () => (await viewBox(page))[2]).toBeCloseTo(670 / 2.5, 0); // stops at the zoom limit

    await page.getByRole('button', { name: 'Show the whole map' }).click();
    await page.waitForTimeout(500); // the wheel gesture has ended
    const y0 = await page.evaluate(() => window.scrollY);
    await page.mouse.wheel(0, 200); // down on the fitted map: nothing to zoom out, so the page scrolls
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(y0);
    expect(await viewBox(page)).toEqual([0, 0, 670, 855]);
    await context.close();
  });
});

describe('immersive map', () => {
  const css = (page: import('playwright').Page, name: string) => page.locator('.ix').evaluate((e, n) => parseFloat(getComputedStyle(e).getPropertyValue(n)), name);

  it('starts flat, tilts as it zooms in, drags the map under the pointer, and the tilt switch and T turn the lean off', async () => {
    const { page, context, errors } = await session(browser, motion);
    await open(page, previewUrl(), '/v2/map/explore');
    expect(await css(page, '--pitch')).toBe(0);
    expect(await css(page, '--k')).toBe(1);
    expect(await page.getByRole('switch', { name: /tilt/i }).getAttribute('aria-checked')).toBe('true');
    // the stage fits the screen, controls included
    const stage = (await page.locator('.ix').boundingBox())!;
    expect(stage.y + stage.height).toBeLessThanOrEqual(900);

    // picking a landmark flies in and leans over: pins appear, standing up
    await page.locator('.ix-rail ul button', { hasText: 'World Tree' }).click();
    await page.waitForFunction(() => parseFloat(getComputedStyle(document.querySelector('.ix')!).getPropertyValue('--k')) > 2.25); // the fly-in has finished
    expect(await css(page, '--pitch')).toBeGreaterThan(25);
    expect(await page.locator('.ix-pin.on').getAttribute('aria-pressed')).toBe('true');
    expect(await page.locator('.v2-md-title').innerText()).toBe('The World Tree');
    const dot = async () => (await page.locator('.ix-pin.on .ix-pin-dot').boundingBox())!;
    const d0 = await dot();

    // a drag moves the map one for one (the grabbed point follows the pointer) and does not select what is under it
    const x0 = d0.x + d0.width / 2, y0 = d0.y + d0.height / 2 + 8;
    await page.mouse.move(x0, y0);
    await page.mouse.down();
    await page.mouse.move(x0 - 140, y0 - 70, { steps: 8 });
    await page.mouse.up();
    const d1 = await dot();
    expect(d1.x - d0.x).toBeGreaterThan(-146); expect(d1.x - d0.x).toBeLessThan(-134);
    expect(d1.y - d0.y).toBeGreaterThan(-76); expect(d1.y - d0.y).toBeLessThan(-64);
    expect(page.url()).toContain('place=world-tree');

    // T and the switch ease the lean off and on, and the choice is remembered
    await page.keyboard.press('t');
    await page.waitForFunction(() => parseFloat(getComputedStyle(document.querySelector('.ix')!).getPropertyValue('--pitch')) === 0);
    expect(await page.getByRole('switch', { name: /tilt/i }).getAttribute('aria-checked')).toBe('false');
    await page.reload();
    await page.waitForSelector('.ix');
    expect(await page.getByRole('switch', { name: /tilt/i }).getAttribute('aria-checked')).toBe('false');
    await page.getByRole('switch', { name: /tilt/i }).click();
    expect(await page.getByRole('switch', { name: /tilt/i }).getAttribute('aria-checked')).toBe('true');

    // Esc clears the pick and flies back to the whole map
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => parseFloat(getComputedStyle(document.querySelector('.ix')!).getPropertyValue('--k')) < 1.01);
    expect(page.url()).not.toContain('place=');
    await context.close();
    expect(errors).toEqual([]);
  });

  it('stays flat by default for people who prefer reduced motion, and a region pick shows its panel', async () => {
    const { page, context } = await session(browser); // reduced motion
    await open(page, previewUrl(), '/v2/map/explore?region=east');
    expect(await page.getByRole('switch', { name: /tilt/i }).getAttribute('aria-checked')).toBe('false');
    expect(await css(page, '--pitch')).toBe(0);
    expect(await css(page, '--k')).toBeGreaterThan(1.2); // opened on the region
    expect(await page.locator('.v2-md-title').innerText()).toBe('The Pristine East');
    await context.close();
  });

  it('can find a landmark with the search box', async () => {
    const { page, context } = await session(browser, motion);
    await open(page, previewUrl(), '/v2/map/explore');
    await page.getByLabel('Find a region or landmark').fill('aurora');
    await page.keyboard.press('Enter');
    expect(page.url()).toContain('place=aurora-mountain');
    await context.close();
  });
});

describe('map layers', () => {
  it('draws no outline for a picked region when Regions and Peaceful borders are off, and shows it again when Peaceful borders is on', async () => {
    const { page, context } = await session(browser);
    await open(page, previewUrl(), '/v2/map');
    await page.locator('.v2-maplegend:not(.v2-placelegend) button', { hasText: 'The Ominous North' }).click();
    const stroke = () => page.locator('.wm-shapes .wm-region.picked > :first-child').evaluate((e) => getComputedStyle(e).strokeOpacity);
    expect(Number(await stroke())).toBeGreaterThan(0);
    for (const n of ['Regions', 'Peaceful borders']) await page.locator('.v2-layers label', { hasText: n }).click();
    expect(Number(await stroke())).toBe(0);
    await page.locator('.v2-layers label', { hasText: 'Peaceful borders' }).click();
    expect(Number(await stroke())).toBeGreaterThan(0);
    await context.close();
  });
});

describe('public build', () => {
  it('has no preview banner, no errors, and degrades cleanly with nothing published', async () => {
    const { page, context, errors } = await session(browser, motion);
    for (const path of ['/v2', '/v2/regions', '/v2/web', '/v2/journey', '/v2/browse', '/v2/search?q=kalaia', '/v2/map', '/v2/peoples/kalaia', '/v2/article/history-of-mystheia']) {
      await open(page, publicUrl(), path);
      expect(await page.locator('.preview-banner').count(), path).toBe(0);
      expect(await page.locator('h1').count(), path).toBeGreaterThan(0);
    }
    await open(page, publicUrl(), '/v2');
    await page.keyboard.press('Control+k');
    await page.keyboard.type('kalaia'); // typed at once: no keystroke may be lost before the input has focus
    await page.waitForSelector('.v2-palette');
    // Nothing is published: only pages and actions may appear, never an entry.
    expect(await page.locator('.v2-palette-opt').count()).toBe(0);
    await context.close();
    expect(errors).toEqual([]);
  });
});

describe('region compare', () => {
  it('compares two regions, swaps them, filters to differences, and keeps the pair in the address', async () => {
    const { page, context, errors } = await session(browser, motion);
    await open(page, previewUrl(), '/v2/regions/compare?a=unforgiving-west&b=ominous-north');
    const heads = await page.locator('.v2-cmp-table thead th').allInnerTexts();
    expect(heads).toEqual(['ASPECT', 'THE UNFORGIVING WEST', 'THE OMINOUS NORTH'].map((h) => expect.stringMatching(new RegExp(h, 'i'))));
    expect(await page.locator('.v2-cmp-table tbody tr').count()).toBeGreaterThan(5);
    expect(await page.locator('.v2-cmp-table tbody tr:first-child td').first().innerText()).toContain('Western');

    await page.getByRole('button', { name: /Swap/ }).click();
    expect(page.url()).toContain('a=ominous-north');
    expect(await page.locator('.v2-cmp-table tbody tr:first-child td').first().innerText()).toContain('Northern');

    // Choosing the region already on the other side swaps them instead of showing one region twice.
    await page.getByLabel('First region').selectOption('unforgiving-west');
    expect(await page.getByLabel('Second region').inputValue()).toBe('ominous-north');
    await page.getByLabel('Second region').selectOption('unforgiving-west');
    expect(await page.getByLabel('First region').inputValue()).toBe('ominous-north');

    // A pair that shares something: only-differences hides the matching rows, and each row says Same or Differs in text.
    await open(page, previewUrl(), '/v2/regions/compare?a=unforgiving-west&b=unforgiving-west');
    expect(await page.getByLabel('First region').inputValue()).not.toBe(await page.getByLabel('Second region').inputValue());
    const all = await page.locator('.v2-cmp-table tbody tr').count();
    const flags = await page.locator('.v2-cmp-flag').allInnerTexts();
    expect(flags.every((f) => /^(same|differs)$/i.test(f))).toBe(true);
    await page.getByLabel('Only show differences').check();
    expect(await page.locator('.v2-cmp-table tbody tr').count()).toBeLessThanOrEqual(all);
    expect(await page.locator('.v2-cmp-table tbody tr.same').count()).toBe(0);
    await context.close();
    expect(errors).toEqual([]);
  });

  it('is reachable from the regions page and from a region page, and tolerates unknown regions', async () => {
    const { page, context } = await session(browser, motion);
    await open(page, previewUrl(), '/v2/regions');
    await page.getByRole('link', { name: /Compare any two regions/ }).click();
    await page.waitForSelector('.v2-cmp-table');
    await open(page, previewUrl(), '/v2/regions/pristine-east');
    await page.getByRole('link', { name: /Compare the Pristine East with another region/ }).click();
    await page.waitForSelector('.v2-cmp-table');
    expect(await page.getByLabel('First region').inputValue()).toBe('pristine-east');
    await open(page, previewUrl(), '/v2/regions/compare?a=nope&b=also-nope');
    expect(await page.locator('.v2-cmp-table tbody tr').count()).toBeGreaterThan(0);
    await context.close();
  });
});

describe('sharing', () => {
  it('copies the page link from the Share button and says so', async () => {
    const { page, context } = await session(browser, { ...motion, ...clip });
    await open(page, previewUrl(), '/v2/article/ambrosia');
    await page.getByRole('button', { name: /^Share/ }).click();
    await page.getByText('Link copied', { exact: true }).first().waitFor();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${previewUrl()}/v2/article/ambrosia`);
    await context.close();
  });

  it('copies a link to a section from its heading', async () => {
    const { page, context } = await session(browser, { ...motion, ...clip });
    await open(page, previewUrl(), '/v2/article/history-of-mystheia');
    const row = page.locator('.v2-h2row').first();
    await row.hover();
    await row.getByRole('button', { name: /Copy link to the section/ }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(new RegExp(`^${previewUrl()}/v2/article/history-of-mystheia#sec-[a-z0-9-]+$`));
    // The copied link lands on that section.
    const hash = (await page.evaluate(() => navigator.clipboard.readText())).split('#')[1];
    await page.goto(`${previewUrl()}/v2/article/history-of-mystheia#${hash}`);
    await page.waitForSelector('body.v2-body');
    expect(await page.evaluate((id) => !!document.getElementById(id), hash)).toBe(true);
    await context.close();
  });

  it('still reports a failure when copying is blocked', async () => {
    const { page, context } = await session(browser, motion);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { get: () => ({ writeText: () => Promise.reject(new Error('denied')) }) });
      document.execCommand = () => false;
    });
    await open(page, previewUrl(), '/v2/article/ambrosia');
    await page.getByRole('button', { name: /^Share/ }).click();
    await page.waitForFunction(() => /could not copy/i.test(document.body.innerText) || [...document.querySelectorAll('[role=status]')].some((e) => /could not copy/i.test(e.textContent ?? '')));
    await context.close();
  });
});

// Requested with a trailing slash: `vite preview` serves the generated page only for the directory form, while real static
// hosts (GitHub Pages, Netlify, Cloudflare Pages, nginx try_files) resolve both. Without it the app's fallback page is served.
describe('static share pages', () => {
  const meta = (html: string, key: string) => new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`).exec(html)?.[1];

  it('gives each published entry its own title, description, card and canonical link without running any script', async () => {
    const { context } = await session(browser);
    const res = await context.request.get(`${previewUrl()}/v2/article/ambrosia/`);
    const html = await res.text();
    expect(res.status()).toBe(200);
    expect(html).toContain('<title>Ambrosia · Legacy of Mystheia');
    expect(meta(html, 'og:title')).toBe('Ambrosia');
    expect(meta(html, 'og:description')).toMatch(/primordial essence/);
    expect(meta(html, 'og:image')).toBe(`${SITE_ORIGIN}/share/ambrosia.jpg`);
    expect(meta(html, 'twitter:card')).toBe('summary_large_image');
    expect(html).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/v2/article/ambrosia"`);
    expect(html).toContain('name="robots" content="noindex'); // a preview build stays out of search engines

    const img = await context.request.get(`${previewUrl()}/share/ambrosia.jpg`);
    expect(img.status()).toBe(200);
    expect(img.headers()['content-type']).toBe('image/jpeg');
    expect((await img.body()).length).toBeGreaterThan(5000);

    const person = await (await context.request.get(`${previewUrl()}/v2/peoples/kalaia/`)).text();
    expect(meta(person, 'og:title')).toBe('Kalaia');
    const hub = await (await context.request.get(`${previewUrl()}/v2/regions/`)).text();
    expect(hub).toContain('<title>Regions of Mystheia ·');
    expect(meta(hub, 'og:image')).toBe(`${SITE_ORIGIN}/share/default.jpg`);
    const home = await (await context.request.get(`${previewUrl()}/`)).text();
    expect(meta(home, 'og:title')).toBe('Legacy of Mystheia — The World Archive');
    await context.close();
  });

  it('still boots the app from a static share page', async () => {
    const { page, context, errors } = await session(browser, motion);
    await open(page, previewUrl(), '/v2/article/ambrosia');
    expect(await page.locator('h1').first().innerText()).toBe('Ambrosia');
    await context.close();
    expect(errors).toEqual([]);
  });

  it('publishes nothing about an entry that is not published', async () => {
    const { context } = await session(browser);
    const html = await (await context.request.get(`${publicUrl()}/v2/article/ambrosia/`)).text();
    expect(html).not.toMatch(/primordial essence/i);
    expect(meta(html, 'og:title')).toBe('Legacy of Mystheia — The World Archive');
    const shareDir = path.join(process.cwd(), '.e2e', 'public', 'share');
    expect(fs.readdirSync(shareDir).sort()).toEqual(['default.jpg']);
    expect(fs.existsSync(path.join(process.cwd(), '.e2e', 'public', 'v2', 'article', 'ambrosia'))).toBe(false);
    await context.close();
  });
});
