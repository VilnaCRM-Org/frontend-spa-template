import type { Page } from '@playwright/test';

import ROUTE_PATHS from '@/routes/route-paths';
import { test, expect } from '@tests/e2e/utils/fixtures';
import expectNoAxeViolations from '@tests/utils/a11y/expect-no-axe-violations';
import expectNoPositiveTabindex from '@tests/utils/a11y/expect-no-positive-tabindex';

const UNKNOWN_PATH = '/definitely-not-a-route';

interface RouteScan {
  key: keyof typeof ROUTE_PATHS;
  path: string;
}

const routeScans: readonly RouteScan[] = [
  { key: 'home', path: ROUTE_PATHS.home },
  { key: 'forbidden', path: ROUTE_PATHS.forbidden },
  { key: 'serverError', path: ROUTE_PATHS.serverError },
  { key: 'exampleList', path: ROUTE_PATHS.exampleList },
  { key: 'privacyPolicy', path: ROUTE_PATHS.privacyPolicy },
  { key: 'termsOfUse', path: ROUTE_PATHS.termsOfUse },
  { key: 'notFound', path: UNKNOWN_PATH },
];

async function openRoute(page: Page, scan: RouteScan): Promise<void> {
  await page.goto(scan.path, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('main h1').first()).toBeVisible();
  await expect(page.getByRole('contentinfo')).toBeVisible();
}

test.describe('WCAG 2.2 AA route scans', () => {
  for (const scan of routeScans) {
    test(`${scan.key} (${scan.path}) has no axe violations outside the allowlist`, async ({
      page,
    }) => {
      await openRoute(page, scan);

      await expectNoAxeViolations(page);
    });

    test(`${scan.key} (${scan.path}) declares no positive tabindex`, async ({ page }) => {
      await openRoute(page, scan);

      await expectNoPositiveTabindex(page);
    });
  }
});
