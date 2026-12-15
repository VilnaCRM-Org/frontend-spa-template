import ROUTE_PATHS from '@/routes/route-paths';
import { test, expect } from '@tests/e2e/utils/fixtures';
import { t } from '@tests/e2e/utils/initialize-localization';

const BASE_TITLE = 'VilnaCRM';
const MAIN_LANGUAGE = 'en';

const homeTitle: string = t('home.title');
const homeHeading: string = t('home.heading');
const homeDescription: string = t('home.description');
const exampleLinkLabel: string = t('home.example.link');
const docsLabels: string[] = [
  t('home.docs.contributing'),
  t('home.docs.adr'),
  t('home.docs.storybook'),
];
const privacyLabel: string = t('footer.privacy');
const termsLabel: string = t('footer.usage_policy');

test.describe('Home page E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(ROUTE_PATHS.home, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1, name: homeHeading })).toBeVisible();
  });

  test('renders the localized welcome content inside the main landmark', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(page).toHaveURL(/\/$/);
    await expect(page).toHaveTitle(`${homeTitle} - ${BASE_TITLE}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(main.getByRole('heading', { level: 1 })).toHaveText(homeHeading);
    await expect(main.getByText(homeDescription, { exact: true })).toBeVisible();
  });

  test('marks the document with the language it renders', async ({ page }) => {
    await expect(page.locator('html')).toHaveAttribute('lang', MAIN_LANGUAGE);
  });

  test('holds only the example and documentation links inside main', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('button')).toHaveCount(0);
    await expect(main.getByRole('link')).toHaveText([exampleLinkLabel, ...docsLabels]);
  });

  test('opens the example module from its link', async ({ page }) => {
    await page.getByRole('main').getByRole('link', { name: exampleLinkLabel }).click();

    await expect(page).toHaveURL((url) => url.pathname === ROUTE_PATHS.exampleList);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  });

  for (const width of [1440, 1024, 768, 375, 320] as const) {
    test(`never scrolls horizontally at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });

      await expect
        .poll(async () => page.evaluate(() => document.documentElement.scrollWidth))
        .toBe(width);
    });
  }

  test('keeps WCAG 1.4.12 spaced text inside a 320 px viewport', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    await page.addStyleTag({
      content: [
        '* { line-height: 1.5 !important; letter-spacing: 0.12em !important;',
        'word-spacing: 0.16em !important; }',
        'p { margin-bottom: 2em !important; }',
      ].join(' '),
    });

    await expect
      .poll(async () => page.evaluate(() => document.documentElement.scrollWidth))
      .toBe(320);
    const layout = await page.evaluate(() => {
      const main = document.querySelector('main') as HTMLElement;
      const mainBox = main.getBoundingClientRect();
      const text = [...main.querySelectorAll('h1, h2, p, a')].map((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const { left, right } = range.getBoundingClientRect();
        return { left, right };
      });
      const clipped = [...main.querySelectorAll('h1, h2, p')].filter(
        (element) => element.scrollWidth > element.clientWidth
      ).length;
      const footerTop = (document.querySelector('footer') as HTMLElement).getBoundingClientRect()
        .top;
      return { mainBottom: mainBox.bottom, footerTop, text, clipped };
    });

    expect(layout.text.length).toBeGreaterThan(0);
    layout.text.forEach(({ left, right }) => {
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(320);
    });
    expect(layout.clipped).toBe(0);
    expect(layout.footerTop).toBeGreaterThanOrEqual(layout.mainBottom);
  });

  test('renders the footer as a contentinfo landmark outside main', async ({ page }) => {
    const footer = page.getByRole('contentinfo');

    await expect(footer).toHaveCount(1);
    await expect(footer).toBeVisible();
    await expect(footer.getByRole('link', { name: privacyLabel })).toBeVisible();
    await expect(footer.getByRole('link', { name: termsLabel })).toBeVisible();
    await expect(page.getByRole('main').getByRole('contentinfo')).toHaveCount(0);
  });
});
