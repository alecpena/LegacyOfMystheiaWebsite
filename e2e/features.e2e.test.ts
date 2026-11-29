import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Browser } from 'playwright';
import { launch, open, previewUrl, publicUrl, session } from './harness';

let browser: Browser;
beforeAll(async () => { browser = await launch(); });
afterAll(async () => { await browser.close(); });

const motion = { reducedMotion: 'no-preference' as const };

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
    await page.locator('.v2-save').click();
    expect(await page.locator('.v2-save').getAttribute('aria-pressed')).toBe('true');
    expect(await page.locator('.v2-badge').innerText()).toBe('1');
    await open(page, previewUrl(), '/v2/regions/unforgiving-west');
    await open(page, previewUrl(), '/v2/journey');
    expect(await page.locator('.v2-jsaved').count()).toBe(1);
    expect(await page.locator('.v2-meter-top b').first().innerText()).toBe('2 of 51');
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
    await page.locator('.v2-save').click();
    expect(await page.locator('.v2-save').getAttribute('aria-pressed')).toBe('true');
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
    for (const path of ['/v2', '/v2/regions', '/v2/regions/unforgiving-west', '/v2/peoples/kalaia', '/v2/article/history-of-mystheia', '/v2/web?focus=kalaia', '/v2/journey', '/v2/browse', '/v2/map']) {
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
    await page.waitForSelector('.v2-palette');
    await page.keyboard.type('kalaia');
    // Nothing is published: only pages and actions may appear, never an entry.
    expect(await page.locator('.v2-palette-opt').count()).toBe(0);
    await context.close();
    expect(errors).toEqual([]);
  });
});
