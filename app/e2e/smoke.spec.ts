import { expect, test, type Page } from '@playwright/test';
import { SAMPLE_JD } from '../src/data/samples';

// Fails the test on any uncaught page error or console error.
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
  return errors;
}

async function noHorizontalOverflow(page: Page) {
  // Compare with the emulated screen width: mobile browsers zoom out (and widen innerWidth) when content overflows.
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width, 'page is wider than the screen').toBeLessThanOrEqual(page.viewportSize()!.width);
}

test('upload a PDF resume, paste a JD and get a match score', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await expect(page.getByText('Your resume never leaves your device').first()).toBeVisible();

  await page.getByTestId('resume-file').setInputFiles('public/samples/sample-resume.pdf');
  await expect(page.getByTestId('resume-summary')).toContainText('Experience', { timeout: 20_000 });
  await expect(page.getByTestId('resume-summary')).toContainText('Skills');

  await page.getByLabel('Paste the full job posting').fill(SAMPLE_JD);
  await page.getByRole('button', { name: 'Analyze match' }).click();

  const score = page.getByTestId('overall-score');
  await expect(score).toBeVisible();
  expect(Number(await score.textContent())).toBeGreaterThan(0);
  await expect(page.getByRole('heading', { name: 'Missing must-haves' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Keyword density' })).toBeVisible();

  // The semantic part arrives once the in-browser model has loaded.
  await expect(page.getByTestId('component-semantic')).toHaveText(/^\d+$/, { timeout: 90_000 });
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test('DOCX resumes are parsed too', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await page.getByTestId('resume-file').setInputFiles('public/samples/sample-resume.docx');
  await expect(page.getByTestId('resume-summary')).toContainText('Experience', { timeout: 20_000 });
  expect(errors).toEqual([]);
});

test('every page in the navigation works', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Use sample resume' }).click();
  const nav = page.getByRole('navigation', { name: 'Main' });
  const pages: Array<[string, RegExp]> = [
    ['Roles', /Roles that fit your resume/],
    ['Bullets', /Bullet improver/],
    ['Trends', /Trending skills/],
    ['About', /How CareerPath AI works/],
    ['Analyze', /How well does your resume match/],
  ];
  for (const [link, heading] of pages) {
    await nav.getByRole('link', { name: link, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    await noHorizontalOverflow(page);
  }

  await nav.getByRole('link', { name: 'Roles', exact: true }).click();
  await expect(page.getByTestId('top-role')).toHaveText('Full-Stack Developer', { timeout: 90_000 });
  await nav.getByRole('link', { name: 'Bullets', exact: true }).click();
  await expect(page.getByTestId('bullet-summary')).toContainText('could be stronger');
  await nav.getByRole('link', { name: 'Trends', exact: true }).click();
  await expect(page.locator('.recharts-surface').first()).toBeVisible();

  await page.goto('/no-such-page');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  expect(errors).toEqual([]);
});
