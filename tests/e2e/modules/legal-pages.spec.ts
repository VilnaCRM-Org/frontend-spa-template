import type { Locator, Page } from '@playwright/test';

import ROUTE_PATHS from '@/routes/route-paths';
import { test, expect } from '@tests/e2e/utils/fixtures';
import { t } from '@tests/e2e/utils/initialize-localization';

interface LegalPageCase {
  name: string;
  path: string;
  title: string;
  body: string;
}

const BASE_TITLE = 'VilnaCRM';

const homeHeading: string = t('home.heading');
const backHomeLabel: string = t('legal_page.back_home');

const legalPages: readonly LegalPageCase[] = [
  {
    name: 'privacy policy',
    path: ROUTE_PATHS.privacyPolicy,
    title: t('footer.privacy'),
    body: t('legal_page.privacy_policy.body'),
  },
  {
    name: 'terms of use',
    path: ROUTE_PATHS.termsOfUse,
    title: t('footer.usage_policy'),
    body: t('legal_page.terms_of_use.body'),
  },
];

const headingOf = (page: Page): Locator =>
  page.getByRole('main').getByRole('heading', { level: 1 });
const backHomeLinkOf = (page: Page): Locator =>
  page.getByRole('main').getByRole('link', { name: backHomeLabel, exact: true });

async function expectLegalPage(page: Page, legalPage: LegalPageCase): Promise<void> {
  await expect(page).toHaveURL((url) => url.pathname === legalPage.path);
  await expect(headingOf(page)).toHaveText(legalPage.title);
  await expect(headingOf(page)).toBeFocused();
  await expect(page).toHaveTitle(`${legalPage.title} - ${BASE_TITLE}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.getByRole('main').getByText(legalPage.body, { exact: true })).toBeVisible();
  await expect(page.getByRole('main').getByRole('link')).toHaveCount(1);
  await expect(page.getByRole('main').getByRole('button')).toHaveCount(0);
  await expect(page.getByRole('contentinfo')).toBeVisible();
  await expect(page.getByRole('main').getByRole('contentinfo')).toHaveCount(0);
}

test.describe('Legal placeholder pages E2E Tests', () => {
  for (const legalPage of legalPages) {
    test(`opens the ${legalPage.name} page from the footer link`, async ({ page }) => {
      await page.goto(ROUTE_PATHS.home, { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { level: 1, name: homeHeading })).toBeVisible();

      await page
        .getByRole('contentinfo')
        .getByRole('link', { name: legalPage.title, exact: true })
        .click();

      await expectLegalPage(page, legalPage);
    });

    test(`renders the ${legalPage.name} page on a direct visit`, async ({ page }) => {
      await page.goto(legalPage.path, { waitUntil: 'domcontentloaded' });

      await expectLegalPage(page, legalPage);
    });

    test(`follows the ${legalPage.name} back-home link to the home page`, async ({ page }) => {
      await page.goto(legalPage.path, { waitUntil: 'domcontentloaded' });
      await expect(headingOf(page)).toHaveText(legalPage.title);

      await backHomeLinkOf(page).click();

      await expect(page).toHaveURL((url) => url.pathname === ROUTE_PATHS.home);
      await expect(page.getByRole('heading', { level: 1, name: homeHeading })).toBeVisible();
    });
  }
});
