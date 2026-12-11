import type { ComponentType, ReactElement } from 'react';
import type { ClientOnErrorFunction, RouteObject } from 'react-router';

import RouteError from '@/components/error-boundary/route-error';
import AppLayout from '@/components/layouts/app-layout';
import RootLayout from '@/components/layouts/root-layout';
import registry from '@/routes/registry';
import routeComposer from '@/routes/route-composer';
import ROUTE_PATHS from '@/routes/route-paths';
import boundaryErrorReporter from '@/services/error-reporting/boundary-error-reporter';
import sentryClient from '@/services/observability/sentry-client';
import { buildToken } from '@tests/builders';

type ErrorInfoArg = Parameters<ClientOnErrorFunction>[1];

const page = (): Promise<{ default: ComponentType }> =>
  Promise.resolve({ default: (): null => null });

const typeOf = (route: RouteObject): unknown => (route.element as ReactElement).type;
const landmarkOf = (route: RouteObject): unknown =>
  (route.errorElement as ReactElement<{ landmark: unknown }>).props.landmark;
const onlyChild = (routes: RouteObject[] | undefined): RouteObject => {
  const [child] = routes ?? [];
  if (routes?.length !== 1 || !child) {
    throw new Error('expected exactly one child route');
  }
  return child;
};
const routeErrorInfo = (overrides: Partial<ErrorInfoArg> = {}): ErrorInfoArg => ({
  location: { pathname: '/', search: '', hash: '', state: null, key: buildToken() },
  params: {},
  pattern: '/',
  ...overrides,
});

describe('route composer', () => {
  it('wraps shell routes in RootLayout then AppLayout, each with a route error boundary', () => {
    const tree = routeComposer.compose(registry).items;
    const root = onlyChild(tree);
    const [layout] = root.children ?? [];
    if (!layout) {
      throw new Error('expected the AppLayout branch');
    }

    expect(root.path).toBe(ROUTE_PATHS.home);
    expect(typeOf(root)).toBe(RootLayout);
    expect((root.errorElement as ReactElement).type).toBe(RouteError);
    expect(landmarkOf(root)).toBe('main');
    expect(typeOf(layout)).toBe(AppLayout);
    expect(landmarkOf(layout)).toBe('main');
  });

  it('maps shell routes under AppLayout with a region landmark', () => {
    const [layout] = onlyChild(routeComposer.compose(registry).items).children ?? [];
    const pages = layout?.children ?? [];
    const shelled = registry.items
      .flatMap((module) => module.routes)
      .filter((route) => route.layout !== 'standalone');

    expect(pages).toHaveLength(shelled.length);
    pages.forEach((route) => expect(landmarkOf(route)).toBe('region'));
    expect(pages.some((route) => route.index)).toBe(true);
  });

  it('mounts standalone routes beside AppLayout with a main landmark', () => {
    const tree = routeComposer.compose({
      items: [
        {
          id: 'mixed',
          routes: [
            { path: '/inside', load: page },
            { path: '/outside', layout: 'standalone', load: page },
          ],
        },
      ],
    }).items;
    const [layout, standalone, ...rest] = onlyChild(tree).children ?? [];

    expect(rest).toEqual([]);
    expect(typeOf(layout as RouteObject)).toBe(AppLayout);
    expect(onlyChild(layout?.children).path).toBe('/inside');
    expect(standalone?.path).toBe('/outside');
    expect(landmarkOf(standalone as RouteObject)).toBe('main');
  });

  it('maps nested child routes recursively', () => {
    const tree = routeComposer.compose({
      items: [
        {
          id: 'nested',
          routes: [{ path: '/a', load: page, children: [{ path: 'b', load: page }] }],
        },
      ],
    }).items;
    const parent = onlyChild(onlyChild(onlyChild(tree).children).children);

    expect(parent.path).toBe('/a');
    expect(onlyChild(parent.children).path).toBe('b');
    expect(landmarkOf(onlyChild(parent.children))).toBe('region');
  });

  it('refuses to compose modules that share an id', () => {
    expect(() =>
      routeComposer.compose({
        items: [
          { id: 'dupe', routes: [{ path: '/x', load: page }] },
          { id: 'dupe', routes: [{ path: '/y', load: page }] },
        ],
      })
    ).toThrow('Duplicate route module id: dupe');
  });
});

describe('route composer error handler (issue #116)', () => {
  let report: jest.SpyInstance;

  beforeEach(() => {
    report = jest.spyOn(boundaryErrorReporter, 'report').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reports a render error with its component stack on the route surface', () => {
    const error = new Error(buildToken());
    const componentStack = `\n    at ${buildToken()}`;
    const pattern = `/${buildToken()}/:id`;

    routeComposer.routeErrorHandler()(
      error,
      routeErrorInfo({ pattern, errorInfo: { componentStack } })
    );

    expect(report).toHaveBeenCalledTimes(1);
    expect(report).toHaveBeenCalledWith(error, { componentStack, surface: 'route', pattern });
    expect(report.mock.calls[0]?.[0]).toBe(error);
  });

  it('reports a loader-style error that carries no React error info', () => {
    const error = new Error(buildToken());

    routeComposer.routeErrorHandler()(error, routeErrorInfo({ pattern: '/' }));

    expect(report).toHaveBeenCalledWith(error, {
      componentStack: undefined,
      surface: 'route',
      pattern: '/',
    });
  });

  it('converts a thrown non-Error value into an Error carrying its string form', () => {
    const thrown = buildToken();

    routeComposer.routeErrorHandler()(thrown, routeErrorInfo());

    const [reported] = report.mock.calls[0] ?? [];
    expect(reported).toBeInstanceOf(Error);
    expect((reported as Error).message).toBe(thrown);
  });

  it('converts a route error response into an Error naming its status', () => {
    const statusText = buildToken();

    routeComposer.routeErrorHandler()(
      { status: 503, statusText, internal: false, data: null },
      routeErrorInfo()
    );

    const [reported] = report.mock.calls[0] ?? [];
    expect(reported).toBeInstanceOf(Error);
    expect((reported as Error).message).toBe(`503 ${statusText}`);
  });

  it('never forwards route params or the location into the capture context', () => {
    const info = routeErrorInfo({
      params: { id: buildToken() },
      location: { pathname: `/${buildToken()}`, search: '', hash: '', state: null, key: 'k' },
      errorInfo: { componentStack: buildToken() },
    });

    routeComposer.routeErrorHandler()(new Error(buildToken()), info);

    const [, context] = report.mock.calls[0] ?? [];
    expect(Object.keys(context as object).sort()).toEqual(['componentStack', 'pattern', 'surface']);
    expect(context).not.toHaveProperty('params');
    expect(context).not.toHaveProperty('location');
  });

  it('never lets a telemetry failure escape into the router boundary', () => {
    report.mockRestore();
    const capture = jest.spyOn(sentryClient, 'captureException').mockImplementation(() => {
      throw new Error(buildToken());
    });

    expect(() =>
      routeComposer.routeErrorHandler()(new Error(buildToken()), routeErrorInfo())
    ).not.toThrow();
    expect(capture).toHaveBeenCalledTimes(2);
  });
});
