import { Page, expect } from '@playwright/test';

import { currentLanguage } from '@tests/visual/constants';
import stabilizePage from '@tests/visual/stabilize-page';

const MOBILE_SNAPSHOT_OPTIONS = {
  fullPage: true,
  animations: 'disabled',
  scale: 'device',
} as const;

const mobileSnapshotName = (name: string): string => `${currentLanguage}_${name}.png`;

async function captureMobileSnapshot(page: Page, name: string): Promise<void> {
  await expect(page).toHaveScreenshot(mobileSnapshotName(name), MOBILE_SNAPSHOT_OPTIONS);
}

async function takeMobileSnapshot(page: Page, url: string, name: string): Promise<void> {
  await stabilizePage(page, url);
  await captureMobileSnapshot(page, name);
}

export default takeMobileSnapshot;
