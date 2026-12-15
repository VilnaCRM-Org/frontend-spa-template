import { expect, type Page } from '@playwright/test';

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), {
      message: 'document must not scroll horizontally at the emulated device width',
    })
    .toBeLessThanOrEqual(0);
}

export default expectNoHorizontalOverflow;
