import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { navItems as sections, projects } from '../lib/data';

const pageErrors = new WeakMap<Page, Error[]>();

// Keep the suite independent of third-party availability, and fail on any
// uncaught page error (hydration errors included).
test.beforeEach(async ({ page }) => {
  await page.route(/formspree\.io/, (route) => route.abort());
  const errors: Error[] = [];
  pageErrors.set(page, errors);
  page.on('pageerror', (error) => errors.push(error));
});

test.afterEach(async ({ page }) => {
  expect(pageErrors.get(page)?.map((e) => e.message) ?? []).toEqual([]);
});

async function openNav(page: Page, isMobile: boolean) {
  if (!isMobile) return page.getByRole('navigation', { name: 'Primary' });
  await page.getByRole('button', { name: 'Open menu' }).click();
  return page.locator('#mobile-menu');
}

test('primary navigation reaches every section', async ({ page, isMobile }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Jayden Mistry' })).toBeVisible();

  for (const { label, id } of sections) {
    const nav = await openNav(page, isMobile);
    await nav.getByRole('link', { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect(page.locator(`#${id}`)).toBeInViewport();
    if (isMobile) await expect(page.locator('#mobile-menu')).toHaveCount(0);
  }
});

test('every tile opens its write-up, and the nav leads back', async ({ page, isMobile }) => {
  await page.goto('/');
  for (const { slug, title } of projects) {
    await page.locator(`#${slug}`).getByRole('link', { name: title, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/work/${slug}$`));
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeInViewport();
    const nav = await openNav(page, isMobile);
    await nav.getByRole('link', { name: 'Work', exact: true }).click();
    await expect(page).toHaveURL(/\/#work$/);
    await expect(page.locator('#work')).toBeInViewport();
  }
});

test('mobile menu closes on Escape and returns focus', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only');
  await page.goto('/');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.locator('#mobile-menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#mobile-menu')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
});

test('critical links resolve', async ({ page, request }) => {
  await page.goto('/');

  // Every link to a section of this page has a target.
  const hashes = await page.locator('a[href^="#"], a[href^="/#"]').evaluateAll((links) =>
    [...new Set(links.map((a) => a.getAttribute('href')!.split('#')[1]))],
  );
  for (const id of hashes) await expect(page.locator(`[id="${id}"]`), `#${id}`).toHaveCount(1);

  // Every write-up is in the sitemap and has its own link preview.
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const { slug } of projects) {
    expect(sitemap).toContain(`/work/${slug}</loc>`);
    const html = await (await request.get(`/work/${slug}`)).text();
    const preview = html.match(/property="og:image" content="[^"]*?(\/work\/[^"]+)"/)?.[1];
    expect(preview, `${slug} preview`).toBeTruthy();
    expect((await request.get(preview!)).headers()['content-type']).toBe('image/png');
  }

  // The résumé is served as a PDF, and every résumé link is tracked.
  const resume = await request.get('/resume.pdf');
  expect(resume.status()).toBe(200);
  expect(resume.headers()['content-type']).toContain('application/pdf');
  const resumeLinks = page.locator('a[href="/resume.pdf"]');
  expect(await resumeLinks.count()).toBeGreaterThan(0);
  for (const link of await resumeLinks.all()) {
    await expect(link).toHaveAttribute('data-umami-event', 'resume-click');
  }

  expect((await request.get('/this-page-does-not-exist')).status()).toBe(404);
  expect((await request.get('/work/not-a-project')).status()).toBe(404);
});

/** The theme control: in the nav on desktop, in the menu sheet on phones. */
async function themeControl(page: Page, isMobile: boolean) {
  if (isMobile) {
    await page.getByRole('button', { name: 'Open menu' }).click();
    return page.locator('#mobile-menu').getByRole('radiogroup', { name: 'Theme' });
  }
  return page.getByRole('navigation', { name: 'Primary' }).getByRole('radiogroup', { name: 'Theme' });
}

test('theme follows the system and remembers an explicit choice', async ({ page, isMobile }) => {
  const root = page.locator('html');

  await page.goto('/');
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(root).toHaveAttribute('data-theme-pref', 'system');
  let control = await themeControl(page, isMobile);
  await expect(control.getByRole('radio', { name: 'System' })).toHaveAttribute('aria-checked', 'true');

  await control.getByRole('radio', { name: 'Dark' }).click();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(control.getByRole('radio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'true');

  await page.reload();
  // Applied by the head script before hydration.
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(root).toHaveAttribute('data-theme-pref', 'dark');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');

  control = await themeControl(page, isMobile);
  await control.getByRole('radio', { name: 'System' }).click();
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
});

test('theme follows a dark system setting with no stored choice', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
});

test('screenshot viewer opens, closes on Escape and returns focus', async ({ page }) => {
  await page.goto('/work/spotr');
  const open = page.getByRole('button', { name: /^View full size:/ }).first();
  await open.click();
  const viewer = page.getByRole('dialog');
  await expect(viewer).toBeVisible();
  await expect(viewer.getByRole('button', { name: 'Close image' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(viewer).toHaveCount(0);
  await expect(open).toBeFocused();
});

test('contact form reports missing fields inline', async ({ page }) => {
  await page.goto('/#contact');
  const form = page.locator('#contact form');
  await form.getByRole('button', { name: 'Send message' }).click();
  await expect(form.getByLabel('Name')).toBeFocused();
  await expect(form.getByLabel('Name')).toHaveAttribute('aria-invalid', 'true');
  await expect(form.getByText('Enter your name.')).toBeVisible();

  await form.getByLabel('Email').fill('not-an-email');
  await form.getByLabel('Name').fill('Ada');
  await expect(form.getByText('Enter your name.')).toHaveCount(0);
  await form.getByRole('button', { name: 'Send message' }).click();
  await expect(form.getByText('Enter an email address, like name@example.com.')).toBeVisible();
});

/** The running leader's name, such as n3. */
const leader = (page: Page) => page.locator('#demo').getByRole('button', { name: /^n\d, leader/ }).first();

test('the Raft demo elects a new leader and keeps a write through a crash', async ({ page }) => {
  await page.goto('/work/kv-store');
  const demo = page.locator('#demo');
  await demo.getByRole('button', { name: 'Start the cluster' }).click();
  await expect(demo.getByRole('button', { name: 'Write x = 1' })).toBeFocused({ timeout: 20_000 });
  await expect(leader(page)).toBeVisible({ timeout: 20_000 });
  const first = (await leader(page).getAttribute('aria-label'))!.slice(0, 2);

  await demo.getByRole('button', { name: 'Crash the leader' }).click();
  await demo.getByRole('button', { name: 'Write x = 1' }).click();
  await expect(demo.getByText(/^x = 1 is committed/)).toBeVisible({ timeout: 20_000 });
  expect((await leader(page).getAttribute('aria-label'))!.slice(0, 2)).not.toBe(first);

  // Hold still with one node down, and check that state for accessibility.
  await demo.getByRole('button', { name: 'Pause' }).click();
  await expect(demo.getByRole('log').getByRole('listitem').first()).toHaveCSS('opacity', '1');
  const results = await new AxeBuilder({ page }).include('#demo').analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
  await demo.getByRole('button', { name: 'Resume' }).click();

  // The crashed node gets the write once it's back.
  await demo.getByRole('button', { name: 'Bring it back' }).click();
  await expect(demo.getByRole('button', { name: new RegExp(`^${first}, follower, x is 1`) })).toBeVisible({ timeout: 10_000 });
});

test('security headers are sent and the page breaks no CSP rule', async ({ page }) => {
  const thirdParties: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).hostname !== '127.0.0.1' && r.url().startsWith('http')) thirdParties.push(r.url());
  });
  await page.addInitScript(() => {
    const violations: string[] = [];
    (window as unknown as { cspViolations: string[] }).cspViolations = violations;
    document.addEventListener('securitypolicyviolation', (e) => violations.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  const response = await page.goto('/');
  const headers = response!.headers();
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(headers['strict-transport-security']).toBeTruthy();
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['x-powered-by']).toBeUndefined();

  // Scroll through so every image loads, then run the page that needs the most.
  const violations = () => page.evaluate(() => (window as unknown as { cspViolations: string[] }).cspViolations);
  await page.goto('/#contact');
  await expect(page.locator('#contact')).toBeInViewport();
  expect(await violations()).toEqual([]);
  await page.goto('/work/kv-store');
  await page.getByRole('button', { name: 'Start the cluster' }).click();
  await expect(leader(page)).toBeVisible({ timeout: 20_000 });
  expect(await violations()).toEqual([]);

  // Everything a visitor loads comes from this site.
  expect(thirdParties).toEqual([]);
});

const pages = ['/', '/privacy', ...projects.map(({ slug }) => `/work/${slug}`)];
for (const [theme, path] of pages.flatMap((path) => [['light', path], ['dark', path]] as const)) {
  test(`no automatically detectable accessibility violations on ${path} in ${theme} theme`, async ({ page }) => {
    if (theme === 'dark') await page.addInitScript(() => localStorage.setItem('theme', 'dark'));
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
  });
}
