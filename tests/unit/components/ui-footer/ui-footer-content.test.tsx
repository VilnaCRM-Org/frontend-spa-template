import { fireEvent, render, screen, within } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { createMemoryRouter, RouterProvider } from 'react-router';

import UIFooterContent from '@/components/ui-footer/ui-footer-content/ui-footer';
import ROUTE_PATHS from '@/routes/route-paths';
import createLocaleI18n from '@tests/unit/utils/create-locale-i18n';
import renderWithProviders from '@tests/unit/utils/render-with-providers';

function mountFooterRouter(): ReturnType<typeof createMemoryRouter> {
  const router = createMemoryRouter([{ path: '*', element: <UIFooterContent /> }], {
    initialEntries: ['/'],
  });
  render(
    <I18nextProvider i18n={createLocaleI18n('en')}>
      <RouterProvider router={router} />
    </I18nextProvider>
  );
  return router;
}

jest.mock('@/assets/icons/logo/vilna-logo.svg', () => ({ ReactComponent: 'svg' }));

/**
 * The footer legal links are a localized contract: each anchor takes its accessible name from
 * its localized visible text alone, with no aria-label that could drift from it. The English
 * strings below are the golden values from src/i18n/localization.json, so a dropped or emptied
 * translation call fails here.
 */
describe('UIFooterContent', () => {
  it('links the privacy text to the privacy policy route', () => {
    renderWithProviders(<UIFooterContent />);

    const privacyLink = screen.getByRole('link', { name: 'Privacy Policy' });

    expect(ROUTE_PATHS.privacyPolicy).toBe('/privacy-policy');
    expect(privacyLink).toHaveAttribute('href', ROUTE_PATHS.privacyPolicy);
    expect(privacyLink).not.toHaveAttribute('aria-label');
    expect(privacyLink).toHaveTextContent('Privacy Policy');
  });

  it('links the terms text to the terms of use route', () => {
    renderWithProviders(<UIFooterContent />);

    const termsLink = screen.getByRole('link', { name: 'Terms of Use' });

    expect(ROUTE_PATHS.termsOfUse).toBe('/terms-of-use');
    expect(termsLink).toHaveAttribute('href', ROUTE_PATHS.termsOfUse);
    expect(termsLink).not.toHaveAttribute('aria-label');
    expect(termsLink).toHaveTextContent('Terms of Use');
  });

  it('groups the legal links in a navigation landmark with a localized name', () => {
    renderWithProviders(<UIFooterContent />);

    const legalNavigation = screen.getByRole('navigation', { name: 'Legal' });

    expect(legalNavigation.tagName).toBe('NAV');
    expect(
      within(legalNavigation)
        .getAllByRole('link')
        .map((link) => link.textContent)
    ).toEqual(['Privacy Policy', 'Terms of Use']);
  });

  it('navigates to a legal page inside the app on a plain click', () => {
    const router = mountFooterRouter();
    const termsLink = screen.getByRole('link', { name: 'Terms of Use' });

    const followed = fireEvent.click(termsLink);

    expect(followed).toBe(false);
    expect(router.state.location.pathname).toBe(ROUTE_PATHS.termsOfUse);
  });

  it('leaves a modified click to the browser', () => {
    const router = mountFooterRouter();
    const privacyLink = screen.getByRole('link', { name: 'Privacy Policy' });

    const followed = fireEvent.click(privacyLink, { ctrlKey: true });

    expect(followed).toBe(true);
    expect(router.state.location.pathname).toBe('/');
  });

  it('renders plain links to the legal routes when no router is mounted', () => {
    render(
      <I18nextProvider i18n={createLocaleI18n('en')}>
        <UIFooterContent />
      </I18nextProvider>
    );

    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'href',
      ROUTE_PATHS.privacyPolicy
    );
    expect(screen.getByRole('link', { name: 'Terms of Use' })).toHaveAttribute(
      'href',
      ROUTE_PATHS.termsOfUse
    );
  });

  it('exposes exactly the two localized legal links, named by their text', () => {
    renderWithProviders(<UIFooterContent />);

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Privacy Policy',
      'Terms of Use',
    ]);
  });
});
