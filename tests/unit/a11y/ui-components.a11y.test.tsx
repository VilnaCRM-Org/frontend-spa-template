import { render, screen } from '@testing-library/react';
import type { JSX } from 'react';
import { Route, Routes } from 'react-router';

import ErrorPage from '@/components/error-page';
import AppLayout from '@/components/layouts/app-layout';
import UIBackToMain from '@/components/ui-back-to-main';
import UIButton from '@/components/ui-button';
import UILink from '@/components/ui-link';
import UILiveStatus from '@/components/ui-live-status';
import UIOfflineNotice from '@/components/ui-offline-notice';
import UITypography from '@/components/ui-typography';
import Home from '@/features/home';
import PrivacyPolicy from '@/features/privacy-policy';
import TermsOfUse from '@/features/terms-of-use';
import renderWithProviders from '@tests/unit/utils/render-with-providers';
import expectNoA11yViolations from '@tests/utils/a11y/expect-no-a11y-violations';

jest.mock('@/assets/icons/arrows/back-arrow.svg', () => 'back-arrow-mock.svg');
jest.mock('@/assets/icons/logo/vilna-logo.svg', () => ({ ReactComponent: 'svg' }));
jest.mock('@/assets/illustrations/error-page/curve.svg', () => ({ ReactComponent: 'svg' }));
jest.mock('@/assets/illustrations/error-page/diamond.svg', () => ({ ReactComponent: 'svg' }));
jest.mock('@/assets/illustrations/error-page/dot-columns.svg', () => ({ ReactComponent: 'svg' }));
jest.mock('@/assets/illustrations/error-page/dot-rows.svg', () => ({ ReactComponent: 'svg' }));

function HomeRoutes({ withLayout = false }: { withLayout?: boolean }): JSX.Element {
  const home = <Route index element={<Home />} />;

  return <Routes>{withLayout ? <Route element={<AppLayout />}>{home}</Route> : home}</Routes>;
}

interface ComponentCase {
  name: string;
  element: JSX.Element;
  withProviders?: boolean;
}

const componentCases: ComponentCase[] = [
  { name: 'UIButton as a button', element: <UIButton>Save changes</UIButton> },
  {
    name: 'UIButton as a link',
    element: <UIButton to="/">Back home</UIButton>,
    withProviders: true,
  },
  { name: 'UIButton while loading', element: <UIButton loading>Saving</UIButton> },
  {
    name: 'UIButton as an outlined pill',
    element: <UIButton variant="outlinedPill">Copy codes</UIButton>,
  },
  {
    name: 'UIButton as a disabled compact outlined pill',
    element: (
      <UIButton variant="outlinedPill" size="small" disabled>
        Dismiss
      </UIButton>
    ),
  },
  { name: 'UILink', element: <UILink href="/docs">Documentation</UILink> },
  { name: 'UITypography heading', element: <UITypography component="h1">Title</UITypography> },
  { name: 'UILiveStatus', element: <UILiveStatus message="Saved" /> },
  {
    name: 'UIOfflineNotice while offline',
    element: <UIOfflineNotice online={false} />,
    withProviders: true,
  },
  {
    name: 'UIOfflineNotice while online',
    element: <UIOfflineNotice online />,
    withProviders: true,
  },
  { name: 'UIBackToMain', element: <UIBackToMain />, withProviders: true },
  {
    name: 'ErrorPage 404 as the main landmark',
    element: <ErrorPage variant="notFound" landmark="main" />,
    withProviders: true,
  },
  {
    name: 'ErrorPage 403 as the main landmark',
    element: <ErrorPage variant="forbidden" landmark="main" />,
    withProviders: true,
  },
  {
    name: 'ErrorPage 5xx as the main landmark',
    element: <ErrorPage variant="serverError" landmark="main" />,
    withProviders: true,
  },
  {
    name: 'ErrorPage 403 as a region',
    element: <ErrorPage variant="forbidden" landmark="region" />,
    withProviders: true,
  },
  { name: 'Home page', element: <HomeRoutes />, withProviders: true },
  { name: 'Privacy policy page', element: <PrivacyPolicy />, withProviders: true },
  { name: 'Terms of use page', element: <TermsOfUse />, withProviders: true },
];

describe('WCAG 2.2 AA axe gate over the UI components (issue #118)', () => {
  it.each(componentCases)('$name has no axe violations', async ({ element, withProviders }) => {
    const { container } = withProviders ? renderWithProviders(element) : render(element);

    await expectNoA11yViolations(container);
  });

  it('keeps one main, one h1 and the footer outside main on the home page', async () => {
    const { container } = renderWithProviders(<HomeRoutes withLayout />);

    const footer = await screen.findByRole('contentinfo');

    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).not.toContainElement(footer);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    await expectNoA11yViolations(container);
  });
});
