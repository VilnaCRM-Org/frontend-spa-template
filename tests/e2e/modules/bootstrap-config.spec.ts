import ROUTE_PATHS from '@/routes/route-paths';
import { test, expect } from '@tests/e2e/utils/fixtures';
import { t } from '@tests/e2e/utils/initialize-localization';
import { overrideRuntimeConfigBlock } from '@tests/utils/override-runtime-config';

const bootstrapMessage: string = t('error_boundary.bootstrap');
const reloadLabel: string = t('error_boundary.reload');
const homeHeading: string = t('home.heading');

test.describe('Malformed runtime config at boot', () => {
  test.beforeEach(async ({ page }) => {
    await overrideRuntimeConfigBlock(page, '{"apiBaseUrl":');
    await page.goto(ROUTE_PATHS.home, { waitUntil: 'domcontentloaded' });
  });

  test('shows the localized bootstrap error instead of mounting the app', async ({ page }) => {
    await expect(page.getByRole('alert')).toHaveText(bootstrapMessage);
    await expect(page.getByRole('heading', { level: 1, name: homeHeading })).toHaveCount(0);
  });

  test('offers a Reload action that reloads the document', async ({ page }) => {
    const reload = page.getByRole('button', { name: reloadLabel });

    await expect(reload).toBeVisible();
    const navigation = page.waitForEvent('framenavigated');
    await reload.click();
    await navigation;

    await expect(page.getByRole('alert')).toHaveText(bootstrapMessage);
  });
});
