// Captures README screenshots from a running preview server: npm run build && npm run preview, then npm run screenshots.
import { chromium, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE_URL ?? 'http://localhost:4175';
const OUT = new URL('../../docs/screenshots/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const shot = (page: Page, name: string, fullPage = false) => page.screenshot({ path: new URL(`${name}.png`, OUT).pathname.slice(1), fullPage });

async function analyzed(page: Page) {
  await page.goto(BASE);
  await page.getByRole('button', { name: 'Use sample resume' }).click();
  await page.getByRole('button', { name: 'Use sample job' }).click();
  await page.getByRole('button', { name: 'Analyze match' }).click();
  await page.getByTestId('component-semantic').filter({ hasText: /^\d+$/ }).waitFor({ timeout: 90_000 });
}

const browser = await chromium.launch({ channel: 'chrome' });
for (const scheme of ['light', 'dark'] as const) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1.5, colorScheme: scheme });
  const page = await ctx.newPage();
  await analyzed(page);
  await page.getByRole('heading', { name: 'ATS match score' }).evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.evaluate(() => window.scrollBy(0, -110));
  await shot(page, `analyze-results-${scheme}`);
  if (scheme === 'light') {
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot(page, 'analyze-input');
    await page.getByRole('link', { name: 'Roles', exact: true }).click();
    await page.getByTestId('top-role').waitFor();
    await page.getByText('Semantic model loaded').waitFor();
    await shot(page, 'roles');
    await page.getByRole('link', { name: 'Bullets', exact: true }).click();
    await shot(page, 'bullets');
    await page.getByRole('link', { name: 'Trends', exact: true }).click();
    await page.locator('.recharts-surface').first().waitFor();
    await shot(page, 'trends');
  }
  await ctx.close();
}
const mobile = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true });
const page = await mobile.newPage();
await analyzed(page);
await page.getByRole('heading', { name: 'ATS match score' }).evaluate((el) => el.scrollIntoView({ block: 'start' }));
await page.evaluate(() => window.scrollBy(0, -130));
await shot(page, 'mobile-score');
await browser.close();
console.log('screenshots written to docs/screenshots');
