import { createRequire } from 'node:module';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { inject } from 'vitest';

export const previewUrl = (): string => inject('previewUrl');
export const publicUrl = (): string => inject('publicUrl');
/** Origin the share tags were built with (see global-setup). */
export const SITE_ORIGIN = 'https://archive.example.test';

export const launch = (): Promise<Browser> => chromium.launch();

export interface Session { page: Page; context: BrowserContext; errors: string[] }

/** A fresh context (so saved entries and progress start empty) with console/page errors collected. */
export async function session(browser: Browser, opts: Parameters<Browser['newContext']>[0] = {}): Promise<Session> {
  // Reduced motion: scroll-in fades would otherwise be caught mid-transition and read as low contrast.
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', ...opts });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return { page, context, errors };
}

/** Opens a V2 path and waits until the app has mounted and its effects (key handlers, tracking) are attached. */
export async function open(page: Page, base: string, path: string): Promise<void> {
  await page.goto(base + path);
  await page.waitForSelector('body.v2-body');
  // Scroll-in reveals fade over 0.7s; wait so hover/click targets are not still moving.
  await page.waitForTimeout(800);
}

const require = createRequire(import.meta.url);
const axePath = require.resolve('axe-core/axe.min.js');

export interface AxeViolation { id: string; impact: string | null; help: string; nodes: { target: string[]; summary: string }[] }

/** Runs axe-core (WCAG 2.0–2.2 A/AA plus best practices) on the current page state. */
export async function axe(page: Page, include?: string): Promise<AxeViolation[]> {
  if (!(await page.evaluate(() => 'axe' in window))) await page.addScriptTag({ path: axePath });
  const result = await page.evaluate(async (inc) => {
    // @ts-expect-error axe is injected above
    const r = await window.axe.run(inc ? { include: [[inc]] } : document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
    return r.violations.map((v: { id: string; impact: string; help: string; nodes: { target: string[]; failureSummary: string }[] }) => ({
      id: v.id, impact: v.impact, help: v.help,
      nodes: v.nodes.slice(0, 5).map((n) => ({ target: n.target, summary: n.failureSummary.split('\n').slice(0, 3).join(' ') })),
    }));
  }, include ?? null);
  return result as AxeViolation[];
}

export const describeViolations = (v: AxeViolation[]): string =>
  v.map((x) => `[${x.impact}] ${x.id}: ${x.help}\n${x.nodes.map((n) => `    ${n.target.join(' ')}  ${n.summary}`).join('\n')}`).join('\n');
