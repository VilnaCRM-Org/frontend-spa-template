import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import type { ComponentType } from 'react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router';

import PrivacyPolicy from '@/features/privacy-policy';
import TermsOfUse from '@/features/terms-of-use';
import localization from '@/i18n/localization.json';
import createLocaleI18n from '@tests/unit/utils/create-locale-i18n';

const { footer, legal_page: legalPage } = localization.en.translation;

const PAGES: ReadonlyArray<readonly [string, ComponentType, string, string]> = [
  ['PrivacyPolicy', PrivacyPolicy, footer.privacy, legalPage.privacy_policy.body],
  ['TermsOfUse', TermsOfUse, footer.usage_policy, legalPage.terms_of_use.body],
];

describe.each(PAGES)('%s route page', (_name, Page, title, body) => {
  it('renders the shared legal page with its own heading, title and body', () => {
    render(
      <I18nextProvider i18n={createLocaleI18n('en')}>
        <MemoryRouter>
          <Page />
        </MemoryRouter>
      </I18nextProvider>
    );

    expect(screen.getByRole('heading', { level: 1, name: title })).toHaveFocus();
    expect(screen.getByText(body).tagName).toBe('P');
    expect(document.title).toBe(`${title} - VilnaCRM`);
  });
});
