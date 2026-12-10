import { test, expect, type Page } from '@playwright/test';

import ROUTE_PATHS from '@/routes/route-paths';
import { t } from '@tests/e2e/utils/initialize-localization';

import { NOT_FOUND_URL } from './constants';
import expectTouchTarget from './utils/touch-target';

const homeHeading: string = t('home.heading');
const homeLabel: string = t('error_page.actions.home');
const notFoundTitle: string = t('error_page.not_found.title');

async function readPointerCapabilities(page: Page): Promise<{
  touchEvents: boolean;
  pointerCoarse: boolean;
  hoverNone: boolean;
  devicePixelRatio: number;
}> {
  return page.evaluate(() => ({
    touchEvents: 'ontouchstart' in window,
    pointerCoarse: window.matchMedia('(pointer: coarse)').matches,
    hoverNone: window.matchMedia('(hover: none)').matches,
    devicePixelRatio: window.devicePixelRatio,
  }));
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), {
      message: 'document must not scroll horizontally at the emulated device width',
    })
    .toBeLessThanOrEqual(0);
}

async function openHome(page: Page): Promise<void> {
  await page.goto(ROUTE_PATHS.home);
  await expect(page.getByRole('heading', { level: 1, name: homeHeading })).toBeVisible();
}

test.describe('Mobile device emulation', () => {
  test('serves the app to a touch-primary, high-DPR context', async ({ page }) => {
    await openHome(page);

    const capabilities = await readPointerCapabilities(page);

    expect(capabilities.touchEvents).toBe(true);
    expect(capabilities.pointerCoarse).toBe(true);
    expect(capabilities.hoverNone).toBe(true);
    expect(capabilities.devicePixelRatio).toBeGreaterThan(1);
  });

  test('renders home without horizontal overflow', async ({ page }) => {
    await openHome(page);

    await expectNoHorizontalOverflow(page);
  });

  test('renders the 404 page without horizontal overflow', async ({ page }) => {
    await page.goto(NOT_FOUND_URL);
    await expect(page.locator('main h1')).toHaveText(notFoundTitle);

    await expectNoHorizontalOverflow(page);
  });

  test('keeps the footer links tappable', async ({ page }) => {
    await openHome(page);
    const footer = page.getByRole('contentinfo');

    await expectTouchTarget(
      footer.getByRole('link', { name: t('footer.privacy') }),
      'privacy footer link'
    );
    await expectTouchTarget(
      footer.getByRole('link', { name: t('footer.usage_policy') }),
      'terms footer link'
    );
  });

  test('taps the 404 home link through to the home page', async ({ page }) => {
    await page.goto(NOT_FOUND_URL);
    const homeLink = page.locator('main').getByRole('link', { name: homeLabel });
    await expectTouchTarget(homeLink, '404 home link');

    await homeLink.tap();

    await expect(page).toHaveURL((url) => url.pathname === ROUTE_PATHS.home);
    await expect(page.getByRole('heading', { level: 1, name: homeHeading })).toBeVisible();
  });
});
