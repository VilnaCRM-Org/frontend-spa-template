import ROUTE_PATHS from '@/routes/route-paths';
import { test, expect } from '@tests/e2e/utils/fixtures';
import { t } from '@tests/e2e/utils/initialize-localization';
import expectNoAxeViolations from '@tests/utils/a11y/expect-no-axe-violations';
import expectNoPositiveTabindex from '@tests/utils/a11y/expect-no-positive-tabindex';

const exampleListPath = ROUTE_PATHS.exampleList;
const panel = 'section:has(h1)';
const status = '[role="status"]';
const loadingCopy: string = t('example_list.loading');
const errorCopy: string = t('example_list.error');

test.describe('Example-List page', () => {
  test('renders the feature panel heading', async ({ page }) => {
    await page.goto(exampleListPath);
    await expect(page).toHaveURL(exampleListPath);

    await expect(page.locator(`${panel} h1`)).toHaveCount(1);
  });

  test('focuses the panel heading on arrival', async ({ page }) => {
    await page.goto(exampleListPath);

    await expect(page.locator(`${panel} h1`)).toBeFocused();
    await expect(page.locator(`${panel} h1`)).toHaveAttribute('tabindex', '-1');
  });

  test('announces a settled status that is not the error copy', async ({ page }) => {
    await page.goto(exampleListPath);

    await expect(page.locator(status)).not.toBeEmpty();
    await expect(page.locator(status)).not.toHaveText(loadingCopy);
    await expect(page.locator(status)).not.toHaveText(errorCopy);
  });

  test('has no axe violations and no positive tabindex once settled', async ({ page }) => {
    await page.goto(exampleListPath);
    await expect(page.locator(status)).not.toBeEmpty();
    await expect(page.locator(status)).not.toHaveText(loadingCopy);

    await expectNoAxeViolations(page);
    await expectNoPositiveTabindex(page);
  });

  test('keeps the panel visible at the narrowest supported viewport', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(exampleListPath);

    await expect(page.locator(panel)).toBeVisible();
  });
});
