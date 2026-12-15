import { Page, expect } from '@playwright/test';

import { timeoutDuration } from './constants';
import waitForStableDom from './wait-for-stable-dom';

async function waitForNetworkIdle(page: Page): Promise<void> {
  try {
    await page.waitForLoadState('networkidle', { timeout: timeoutDuration });
  } catch {
    //
  }
}

async function stabilizePage(page: Page, url: string): Promise<void> {
  const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
  expect(
    response && response.ok(),
    `Navigation failed: ${response?.status()} ${response?.statusText()} for ${url}`
  ).toBeTruthy();
  await waitForNetworkIdle(page);

  await page.evaluate(async () => {
    if ('fonts' in document) {
      try {
        await document.fonts.ready;
      } catch {
        //
      }
    }
  });
  await waitForStableDom(page);

  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });

  await waitForNetworkIdle(page);
  await waitForStableDom(page);
}

export default stabilizePage;
