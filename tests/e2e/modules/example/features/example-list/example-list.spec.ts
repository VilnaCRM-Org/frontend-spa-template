import ROUTE_PATHS from '@/routes/route-paths';
import { test, expect } from '@tests/e2e/utils/fixtures';

const exampleListPath = ROUTE_PATHS.exampleList;
const panel = 'section:has(h1)';
const status = '[role="status"]';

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
    await expect(page.locator(status)).not.toHaveText(/^(?:Loading…|Завантаження…)$/);
    await expect(page.locator(status)).not.toHaveText(/went wrong|Щось пішло не так/);
  });

  test('keeps the panel visible at the narrowest supported viewport', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(exampleListPath);

    await expect(page.locator(panel)).toBeVisible();
  });
});
