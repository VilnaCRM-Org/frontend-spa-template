import type { Locator, Page } from '@playwright/test';

import ROUTE_PATHS from '@/routes/route-paths';
import { test, expect } from '@tests/e2e/utils/fixtures';
import { t } from '@tests/e2e/utils/initialize-localization';
import { expectTabOrder } from '@tests/utils/a11y/keyboard';

interface LegalPageCase {
  name: string;
  path: string;
  title: string;
}

const backHomeLabel: string = t('legal_page.back_home');
const homeHeading: string = t('home.heading');
const privacyLabel: string = t('footer.privacy');
const termsLabel: string = t('footer.usage_policy');

const legalPages: readonly LegalPageCase[] = [
  { name: 'privacy policy', path: ROUTE_PATHS.privacyPolicy, title: privacyLabel },
  { name: 'terms of use', path: ROUTE_PATHS.termsOfUse, title: termsLabel },
];

const headingOf = (page: Page): Locator => page.locator('main h1');
const backHomeLinkOf = (page: Page): Locator =>
  page.getByRole('main').getByRole('link', { name: backHomeLabel, exact: true });

async function openLegalPage(page: Page, legalPage: LegalPageCase): Promise<void> {
  await page.goto(legalPage.path, { waitUntil: 'domcontentloaded' });
  await expect(headingOf(page)).toHaveText(legalPage.title);
  await expect(page.getByRole('contentinfo')).toBeVisible();
  await expect(headingOf(page)).toBeFocused();
}

test.describe('Legal page keyboard contract', () => {
  for (const legalPage of legalPages) {
    test(`Tab on the ${legalPage.name} page visits back home, then the footer links`, async ({
      page,
    }) => {
      await openLegalPage(page, legalPage);
      const footer = page.getByRole('contentinfo');

      await expectTabOrder(page, [
        { locator: backHomeLinkOf(page), visibleFocus: true },
        { locator: footer.getByRole('link', { name: privacyLabel }), visibleFocus: true },
        { locator: footer.getByRole('link', { name: termsLabel }), visibleFocus: true },
      ]);
    });

    test(`Enter on the ${legalPage.name} back-home link opens the home page`, async ({ page }) => {
      await openLegalPage(page, legalPage);
      await expectTabOrder(page, [{ locator: backHomeLinkOf(page) }]);

      await page.keyboard.press('Enter');

      await expect(page).toHaveURL((url) => url.pathname === ROUTE_PATHS.home);
      await expect(page.getByRole('heading', { level: 1, name: homeHeading })).toBeVisible();
    });

    test(`focuses the ${legalPage.name} heading on load without an outline`, async ({ page }) => {
      await openLegalPage(page, legalPage);

      await expect(headingOf(page)).toHaveCSS('outline-style', 'none');
    });
  }
});
