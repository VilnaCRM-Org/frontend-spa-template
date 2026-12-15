import { render, screen, waitFor } from '@testing-library/react';
import type { JSX } from 'react';
import { I18nextProvider } from 'react-i18next';
import { createMemoryRouter, Outlet, Route, RouterProvider, Routes } from 'react-router';

import ErrorFallback from '@/components/error-boundary/error-fallback';
import RouteErrorFallback from '@/components/error-boundary/route-error-fallback';
import ErrorPage from '@/components/error-page';
import AppLayout from '@/components/layouts/app-layout';
import RouteFallback from '@/components/route-fallback';
import UIAsyncSection from '@/components/ui-async-section';
import UIBackToMain from '@/components/ui-back-to-main';
import UIButton from '@/components/ui-button';
import UICodeSnippet from '@/components/ui-code-snippet';
import UIContainer from '@/components/ui-container';
import UIFooter from '@/components/ui-footer';
import UILink from '@/components/ui-link';
import UILinkButton from '@/components/ui-link-button';
import UILiveStatus from '@/components/ui-live-status';
import UIOfflineNotice from '@/components/ui-offline-notice';
import UIRouterTextLink from '@/components/ui-router-text-link';
import UITextLink from '@/components/ui-text-link';
import UITypography from '@/components/ui-typography';
import Home from '@/features/home';
import PrivacyPolicy from '@/features/privacy-policy';
import TermsOfUse from '@/features/terms-of-use';
import type { RecoverableError, RecoveryStrategy } from '@/lib/reliability/types/recoverable-error';
import createLocaleI18n from '@tests/unit/utils/create-locale-i18n';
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

const noop = (): undefined => undefined;

function recoveryFor(strategy: RecoveryStrategy): RecoverableError {
  return {
    recoverable: strategy !== 'none',
    strategy,
    messageKey: 'error_boundary.unexpected',
    severity: 'error',
  };
}

interface ComponentCase {
  name: string;
  element: JSX.Element;
  withProviders?: boolean;
}

const asyncSectionStates = [
  { state: 'loading', isLoading: true, hasError: false, count: 0 },
  { state: 'error', isLoading: false, hasError: true, count: 0 },
  { state: 'empty', isLoading: false, hasError: false, count: 0 },
  { state: 'loaded', isLoading: false, hasError: false, count: 1 },
] as const;

const asyncSectionCases: ComponentCase[] = (['h1', 'h2'] as const).flatMap((headingLevel) =>
  asyncSectionStates.map(({ state, isLoading, hasError, count }) => ({
    name: `UIAsyncSection while ${state} with an ${headingLevel} heading`,
    element: (
      <UIAsyncSection
        namespace="example_list"
        isLoading={isLoading}
        hasError={hasError}
        count={count}
        headingLevel={headingLevel}
      >
        <ul>
          <li>First item</li>
        </ul>
      </UIAsyncSection>
    ),
    withProviders: true,
  }))
);

const componentCases: ComponentCase[] = [
  ...asyncSectionCases,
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
  {
    name: 'UILinkButton',
    element: <UILinkButton onClick={noop}>Send again</UILinkButton>,
  },
  {
    name: 'UILinkButton while unavailable',
    element: (
      <>
        <p id="resend-wait">Available in one minute</p>
        <UILinkButton onClick={noop} unavailable describedBy="resend-wait">
          Send again
        </UILinkButton>
      </>
    ),
  },
  { name: 'UITextLink', element: <UITextLink href="/docs">Documentation</UITextLink> },
  {
    name: 'UIRouterTextLink',
    element: <UIRouterTextLink to="/docs">Documentation</UIRouterTextLink>,
    withProviders: true,
  },
  { name: 'UICodeSnippet', element: <UICodeSnippet>make start</UICodeSnippet> },
  { name: 'UIContainer', element: <UIContainer>Content</UIContainer> },
  { name: 'UIFooter', element: <UIFooter />, withProviders: true },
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
  ...(['reset', 'reload', 'navigate-home'] as const).map((strategy) => ({
    name: `ErrorFallback with the ${strategy} strategy as the main landmark`,
    element: (
      <ErrorFallback
        error={new Error('Rendering failed')}
        recovery={recoveryFor(strategy)}
        reset={noop}
        reload={noop}
        landmark="main"
      />
    ),
    withProviders: true,
  })),
  {
    name: 'ErrorFallback as a region inside main',
    element: (
      <main tabIndex={-1}>
        <ErrorFallback recovery={recoveryFor('reset')} reset={noop} landmark="region" />
      </main>
    ),
    withProviders: true,
  },
];

describe('WCAG 2.2 AA axe gate over the UI components (issue #118)', () => {
  it.each(componentCases)('$name has no axe violations', async ({ element, withProviders }) => {
    const { container } = withProviders ? renderWithProviders(element) : render(element);

    await expectNoA11yViolations(container);
  });

  it('RouteErrorFallback for a failed route has no axe violations', async () => {
    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: (
            <main tabIndex={-1}>
              <Outlet />
            </main>
          ),
          children: [
            {
              id: 'page',
              index: true,
              element: <p>Unreachable</p>,
              errorElement: <RouteErrorFallback landmark="region" />,
            },
          ],
        },
      ],
      { initialEntries: ['/'], hydrationData: { errors: { page: new Error('Page failed') } } }
    );
    const { container } = render(
      <I18nextProvider i18n={createLocaleI18n('en')}>
        <RouterProvider router={router} />
      </I18nextProvider>
    );

    await screen.findByRole('alert');
    await expectNoA11yViolations(container);
  });

  it('RouteFallback once its loader is showing has no axe violations', async () => {
    const { container } = renderWithProviders(<RouteFallback />);

    await waitFor(() => expect(screen.getByRole('status')).not.toBeEmptyDOMElement());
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
