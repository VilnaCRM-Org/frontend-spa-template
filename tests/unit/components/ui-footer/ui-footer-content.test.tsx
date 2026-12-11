import { screen, within } from '@testing-library/react';

import UIFooterContent from '@/components/ui-footer/ui-footer-content/ui-footer';
import ROUTE_PATHS from '@/routes/route-paths';
import renderWithProviders from '@tests/unit/utils/render-with-providers';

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

  it('exposes exactly the two localized legal links, named by their text', () => {
    renderWithProviders(<UIFooterContent />);

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Privacy Policy',
      'Terms of Use',
    ]);
  });
});
