import '@testing-library/jest-dom';
import { act, render, type RenderResult, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { i18n as I18nType } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter, Route, Routes } from 'react-router';

import LegalPage from '@/components/legal-page';
import type { LegalPageVariantId } from '@/components/types/legal-page';
import localization from '@/i18n/localization.json';
import ROUTE_PATHS from '@/routes/route-paths';
import createLocaleI18n from '@tests/unit/utils/create-locale-i18n';
import expectNoA11yViolations from '@tests/utils/a11y/expect-no-a11y-violations';

type Locale = 'en' | 'uk';

interface PageCopy {
  title: string;
  body: string;
  backHome: string;
}

const PAGE_PATH = '/legal';

const copyOf = (locale: Locale, variant: LegalPageVariantId): PageCopy => {
  const { footer, legal_page: legalPage } = localization[locale].translation;
  const isPrivacy = variant === 'privacyPolicy';

  return {
    title: isPrivacy ? footer.privacy : footer.usage_policy,
    body: isPrivacy ? legalPage.privacy_policy.body : legalPage.terms_of_use.body,
    backHome: legalPage.back_home,
  };
};

const CASES: ReadonlyArray<readonly [LegalPageVariantId, Locale]> = [
  ['privacyPolicy', 'en'],
  ['privacyPolicy', 'uk'],
  ['termsOfUse', 'en'],
  ['termsOfUse', 'uk'],
];

const renderPage = (
  variant: LegalPageVariantId,
  i18n: I18nType = createLocaleI18n('en')
): RenderResult =>
  render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={[PAGE_PATH]}>
        <Routes>
          <Route path={PAGE_PATH} element={<LegalPage variant={variant} />} />
          <Route path={ROUTE_PATHS.home} element={<p>home page</p>} />
        </Routes>
      </MemoryRouter>
    </I18nextProvider>
  );

describe('LegalPage copy', () => {
  it('ships the approved English placeholder copy', () => {
    expect(localization.en.translation.legal_page).toEqual({
      privacy_policy: {
        body:
          'This page is a placeholder. A product built from this template replaces this text ' +
          'with its own privacy policy.',
      },
      terms_of_use: {
        body:
          'This page is a placeholder. A product built from this template replaces this text ' +
          'with its own terms of use.',
      },
      back_home: 'Back to the home page',
    });
  });

  it('ships the approved Ukrainian placeholder copy', () => {
    expect(localization.uk.translation.legal_page).toEqual({
      privacy_policy: {
        body:
          'Ця сторінка — заповнювач. Продукт, створений на основі цього шаблону, замінює цей ' +
          'текст власною політикою конфіденційності.',
      },
      terms_of_use: {
        body:
          'Ця сторінка — заповнювач. Продукт, створений на основі цього шаблону, замінює цей ' +
          'текст власними умовами користування.',
      },
      back_home: 'Повернутися на головну сторінку',
    });
  });
});

describe.each(CASES)('LegalPage %s in %s', (variant, locale) => {
  const copy = copyOf(locale, variant);

  it('names the page with exactly one level-1 heading carrying the footer link text', () => {
    renderPage(variant, createLocaleI18n(locale));

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(copy.title);
  });

  it('focuses the heading on arrival as a programmatic focus target', () => {
    renderPage(variant, createLocaleI18n(locale));

    const heading = screen.getByRole('heading', { level: 1, name: copy.title });
    expect(heading).toHaveFocus();
    expect(heading).toHaveAttribute('tabindex', '-1');
  });

  it('titles the document with the heading text', () => {
    renderPage(variant, createLocaleI18n(locale));

    expect(document.title).toBe(`${copy.title} - VilnaCRM`);
  });

  it('states the placeholder in a paragraph', () => {
    renderPage(variant, createLocaleI18n(locale));

    expect(screen.getByText(copy.body).tagName).toBe('P');
  });

  it('offers a single named link back to the home page and no button', () => {
    renderPage(variant, createLocaleI18n(locale));

    const link = screen.getByRole('link');
    expect(link).toHaveAccessibleName(copy.backHome);
    expect(link).toHaveAttribute('href', ROUTE_PATHS.home);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('never renders a raw translation key', () => {
    renderPage(variant, createLocaleI18n(locale));

    expect(screen.queryByText(/legal_page\.|footer\./)).not.toBeInTheDocument();
  });
});

describe('LegalPage behaviour', () => {
  it('wraps long words in the heading and the paragraph instead of overflowing', () => {
    const copy = copyOf('en', 'privacyPolicy');
    renderPage('privacyPolicy');

    expect(screen.getByRole('heading', { level: 1 })).toHaveStyle({ overflowWrap: 'anywhere' });
    expect(screen.getByText(copy.body)).toHaveStyle({ overflowWrap: 'anywhere' });
  });

  it('returns home client-side from the back link', async () => {
    renderPage('termsOfUse');

    await userEvent.click(screen.getByRole('link', { name: copyOf('en', 'termsOfUse').backHome }));

    expect(await screen.findByText('home page')).toBeInTheDocument();
  });

  it('restores the base document title when it unmounts', () => {
    const { unmount } = renderPage('privacyPolicy');

    unmount();

    expect(document.title).toBe('VilnaCRM');
  });

  it('follows a language change in the heading and the document title', async () => {
    const i18n = createLocaleI18n('en', ['uk']);
    renderPage('termsOfUse', i18n);

    await act(async () => {
      await i18n.changeLanguage('uk');
    });

    const { title } = copyOf('uk', 'termsOfUse');
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(document.title).toBe(`${title} - VilnaCRM`);
  });

  it.each(['privacyPolicy', 'termsOfUse'] as const)(
    'has no axe violations for %s inside a main landmark',
    async (variant) => {
      const { container } = render(
        <I18nextProvider i18n={createLocaleI18n('uk')}>
          <MemoryRouter>
            <main>
              <LegalPage variant={variant} />
            </main>
          </MemoryRouter>
        </I18nextProvider>
      );

      await expectNoA11yViolations(container);
    }
  );
});
