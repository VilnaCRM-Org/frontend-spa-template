import ROUTE_PATHS from '@/routes/route-paths';
import { test, expect } from '@tests/e2e/utils/fixtures';
import { t } from '@tests/e2e/utils/initialize-localization';
import { expectTabOrder } from '@tests/utils/a11y/keyboard';

const homeHeading: string = t('home.heading');
const mainLinkLabels: string[] = [
  t('home.example.link'),
  t('home.docs.contributing'),
  t('home.docs.adr'),
  t('home.docs.storybook'),
];
const privacyLabel: string = t('footer.privacy');
const termsLabel: string = t('footer.usage_policy');

test.describe('Home page keyboard contract', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(ROUTE_PATHS.home, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1, name: homeHeading })).toBeVisible();
  });

  test('focuses the heading on load without an outline', async ({ page }) => {
    const heading = page.getByRole('heading', { level: 1, name: homeHeading });

    await expect(heading).toBeFocused();
    await expect(heading).toHaveCSS('outline-style', 'none');
  });

  test('Tab reaches the page links, then the footer links, with a focus ring', async ({ page }) => {
    const main = page.getByRole('main');
    const footer = page.getByRole('contentinfo');

    await expectTabOrder(page, [
      ...mainLinkLabels.map((name) => ({
        locator: main.getByRole('link', { name }),
        visibleFocus: true,
      })),
      { locator: footer.getByRole('link', { name: privacyLabel }), visibleFocus: true },
      { locator: footer.getByRole('link', { name: termsLabel }), visibleFocus: true },
    ]);
  });
});
