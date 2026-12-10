import type { RouteModule } from '@/routes/types/route-module';
import loadIsolated from '@tests/unit/utils/isolated-module';

jest.mock('@/features/home', () => ({
  __esModule: true,
  default: function MockHome(): null {
    return null;
  },
}));

jest.mock('@/components/forbidden/forbidden', () => ({
  __esModule: true,
  default: function MockForbidden(): null {
    return null;
  },
}));

jest.mock('@/components/server-error/server-error', () => ({
  __esModule: true,
  default: function MockServerError(): null {
    return null;
  },
}));

jest.mock('@/components/not-found/not-found', () => ({
  __esModule: true,
  default: function MockNotFound(): null {
    return null;
  },
}));

const loadContract = (): Promise<RouteModule> =>
  loadIsolated(async () => (await import('@/routes/app-routes')).default);

describe('app shell route contract', () => {
  it('registers one module named app.shell', async () => {
    const contract = await loadContract();

    expect(contract.id).toBe('app.shell');
  });

  it('declares home first, then the error pages, with the catch-all last', async () => {
    const { routes } = await loadContract();

    expect(routes.map(({ path, index }) => (index === true ? 'index' : path))).toEqual([
      'index',
      '/forbidden',
      '/server-error',
      '*',
    ]);
  });

  it('renders home in the app shell and every error page standalone', async () => {
    const { routes } = await loadContract();

    expect(routes.map(({ layout }) => layout ?? 'shell')).toEqual([
      'shell',
      'standalone',
      'standalone',
      'standalone',
    ]);
  });

  it.each([
    ['index', 'MockHome'],
    ['/forbidden', 'MockForbidden'],
    ['/server-error', 'MockServerError'],
    ['*', 'MockNotFound'],
  ])('loads the page for %s', async (key, component) => {
    const { routes } = await loadContract();
    const route = routes.find(({ path, index }) => (index === true ? 'index' : path) === key);

    const loaded = await route?.load();

    expect(loaded?.default.name).toBe(component);
  });
});
