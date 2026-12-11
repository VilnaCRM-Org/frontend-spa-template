import type { Page } from '@playwright/test';

import ROUTE_PATHS from '@/routes/route-paths';
import { test, expect } from '@tests/e2e/utils/fixtures';
import { t } from '@tests/e2e/utils/initialize-localization';

interface Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface Clip {
  scrollWidth: number;
  clientWidth: number;
  scrollHeight: number;
  clientHeight: number;
}

interface LegalLayout {
  viewportWidth: number;
  scrollWidth: number;
  main: Rect;
  footer: Rect;
  glyphs: Rect[];
  clips: Clip[];
  contentHeight: number;
}

interface SpacingViewport {
  width: number;
  height: number;
}

interface LegalPageCase {
  name: string;
  path: string;
  title: string;
}

const TEXT_SPACING_OVERRIDES = [
  '* { line-height: 1.5 !important; letter-spacing: 0.12em !important;',
  'word-spacing: 0.16em !important; }',
  'p { margin-bottom: 2em !important; }',
].join(' ');

const spacingViewports: readonly SpacingViewport[] = [
  { width: 1440, height: 940 },
  { width: 375, height: 812 },
  { width: 320, height: 640 },
];

const legalPages: readonly LegalPageCase[] = [
  { name: 'privacy policy', path: ROUTE_PATHS.privacyPolicy, title: t('footer.privacy') },
  { name: 'terms of use', path: ROUTE_PATHS.termsOfUse, title: t('footer.usage_policy') },
];

async function openLegalPage(
  page: Page,
  legalPage: LegalPageCase,
  viewport: SpacingViewport
): Promise<void> {
  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  await page.goto(legalPage.path, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('main h1')).toHaveText(legalPage.title);
  await expect(page.getByRole('contentinfo')).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

function readLegalLayout(page: Page): Promise<LegalLayout> {
  return page.evaluate((): LegalLayout => {
    const rectOf = (box: Element | Range): Rect => {
      const { left, right, top, bottom } = box.getBoundingClientRect();
      return { left, right, top, bottom };
    };
    const glyphsOf = (element: Element): Rect => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return rectOf(range);
    };
    const clipOf = (element: Element): Clip => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
    });
    const main = document.querySelector('main') as HTMLElement;
    const heading = main.querySelector('h1') as HTMLElement;
    const content = heading.parentElement as HTMLElement;
    const parts = [heading, ...content.querySelectorAll(':scope > p, :scope > a')];

    return {
      viewportWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      main: rectOf(main),
      footer: rectOf(document.querySelector('footer') as HTMLElement),
      glyphs: parts.map(glyphsOf),
      clips: [content, ...parts].map(clipOf),
      contentHeight: content.getBoundingClientRect().height,
    };
  });
}

test.describe('Legal page WCAG 1.4.10 reflow and 1.4.12 text spacing', () => {
  for (const legalPage of legalPages) {
    for (const viewport of spacingViewports) {
      test(`keeps spaced ${legalPage.name} text readable at ${viewport.width} px`, async ({
        page,
      }) => {
        await openLegalPage(page, legalPage, viewport);
        const resting = await readLegalLayout(page);

        await page.addStyleTag({ content: TEXT_SPACING_OVERRIDES });
        const spaced = await readLegalLayout(page);

        expect(spaced.contentHeight).toBeGreaterThan(resting.contentHeight);
        expect(spaced.scrollWidth).toBe(spaced.viewportWidth);
        expect(spaced.glyphs).toHaveLength(3);
        spaced.glyphs.forEach((glyphs) => {
          expect(glyphs.left).toBeGreaterThanOrEqual(0);
          expect(glyphs.right).toBeLessThanOrEqual(spaced.viewportWidth);
          expect(glyphs.top).toBeGreaterThanOrEqual(spaced.main.top);
          expect(glyphs.bottom).toBeLessThanOrEqual(spaced.main.bottom);
        });
        spaced.clips.forEach((clip) => {
          expect(clip.scrollWidth).toBeLessThanOrEqual(clip.clientWidth);
          expect(clip.scrollHeight).toBeLessThanOrEqual(clip.clientHeight);
        });
        expect(spaced.footer.top).toBeGreaterThanOrEqual(spaced.main.bottom);
      });
    }
  }
});
