// @jest-environment jsdom

import './utils/setup-bun-dom';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import type { ClientOnErrorFunction } from 'react-router';

let mockCurrentPath = '/';

jest.mock('../../src/index.css', () => ({}));

jest.mock('react-i18next', () => ({
  useTranslation: (): { i18n: { language: string }; t: (k: string) => string } => ({
    i18n: { language: 'en' },
    t: (k: string): string => k,
  }),
}));

jest.mock('react-router', () => {
  const actual = jest.requireActual('react-router');
  return {
    __esModule: true,
    ...actual,
    createBrowserRouter: (routes: unknown): unknown => routes,
    RouterProvider: ({
      router,
      future,
      onError,
    }: {
      router: unknown;
      future?: unknown;
      onError?: ClientOnErrorFunction;
    }): ReactElement => {
      const memoryRouter = actual.createMemoryRouter(router, { initialEntries: [mockCurrentPath] });
      return <actual.RouterProvider router={memoryRouter} future={future} onError={onError} />;
    },
  };
});

jest.mock('@/components/layouts/root-layout', () => {
  const { Outlet } = jest.requireActual('react-router');
  return { __esModule: true, default: (): ReactElement => <Outlet /> };
});

jest.mock('@/components/layouts/app-layout', () => {
  const { Outlet } = jest.requireActual('react-router');
  return { __esModule: true, default: (): ReactElement => <Outlet /> };
});

jest.mock('@/components/error-boundary/route-error', () => ({
  __esModule: true,
  default: (): ReactElement => <div>route error</div>,
}));

jest.mock('@/components/not-found/not-found', () => ({
  __esModule: true,
  default: (): ReactElement => <div>not found page</div>,
}));

jest.mock('@/components/forbidden/forbidden', () => ({
  __esModule: true,
  default: (): ReactElement => <div>forbidden page</div>,
}));

jest.mock('@/features/home', () => ({
  __esModule: true,
  default: (): ReactElement => <div>home page</div>,
}));

const App = jest.requireActual<typeof import('@/app')>('@/app').default;

describe('App', () => {
  beforeEach(() => {
    mockCurrentPath = '/';
  });

  it('renders the home page via RouterProvider (AC1)', async () => {
    render(<App />);
    expect(await screen.findByText('home page')).toBeInTheDocument();
  });

  it('renders the forbidden page via RouterProvider (AC1)', async () => {
    mockCurrentPath = '/forbidden';
    render(<App />);
    expect(await screen.findByText('forbidden page')).toBeInTheDocument();
  });

  it('renders NotFound at an unknown path (AC2)', async () => {
    mockCurrentPath = '/unknown-path';
    render(<App />);
    expect(await screen.findByText('not found page')).toBeInTheDocument();
  });
});
