import type { ComponentType } from 'react';

import routeValidator from '@/routes/route-validator';
import type { AppRouteObject } from '@/routes/types/app-route';
import type { RouteModule } from '@/routes/types/route-module';

const page = (): Promise<{ default: ComponentType }> =>
  Promise.resolve({ default: (): null => null });

describe('route validator', () => {
  it('accepts unique module ids and locatable routes', () => {
    const modules: RouteModule[] = [
      { id: 'a', routes: [{ index: true, load: page }] },
      { id: 'b', routes: [{ path: '/b', load: page, children: [{ path: 'c', load: page }] }] },
    ];

    expect(() => routeValidator.validate({ items: modules })).not.toThrow();
  });

  it('rejects duplicate module ids (negative)', () => {
    const modules: RouteModule[] = [
      { id: 'dupe', routes: [{ path: '/x', load: page }] },
      { id: 'dupe', routes: [{ path: '/y', load: page }] },
    ];

    expect(() => routeValidator.validate({ items: modules })).toThrow(
      'Duplicate route module id: dupe'
    );
  });

  it('rejects a route with neither path nor index (negative)', () => {
    const modules: RouteModule[] = [
      { id: 'a', routes: [{ load: page } as unknown as AppRouteObject] },
    ];

    expect(() => routeValidator.validate({ items: modules })).toThrow(
      'Route must declare a path or be an index route'
    );
  });

  it('rejects a nested child with neither path nor index (negative)', () => {
    const modules: RouteModule[] = [
      {
        id: 'a',
        routes: [
          { path: '/a', load: page, children: [{ load: page } as unknown as AppRouteObject] },
        ],
      },
    ];

    expect(() => routeValidator.validate({ items: modules })).toThrow(
      'Route must declare a path or be an index route'
    );
  });

  it('accepts a layout on a top-level route', () => {
    const modules: RouteModule[] = [
      {
        id: 'a',
        routes: [
          { path: '/a', load: page, layout: 'standalone', children: [{ path: 'b', load: page }] },
          { path: '/c', load: page, layout: 'shell' },
        ],
      },
    ];

    expect(() => routeValidator.validate({ items: modules })).not.toThrow();
  });

  it.each(['standalone', 'shell'] as const)(
    'rejects a %s layout on a nested child (negative)',
    (layout) => {
      const modules: RouteModule[] = [
        {
          id: 'a',
          routes: [{ path: '/a', load: page, children: [{ path: 'b', load: page, layout }] }],
        },
      ];

      expect(() => routeValidator.validate({ items: modules })).toThrow(
        'Only a top-level route may declare a layout'
      );
    }
  );

  it('rejects a layout on a grandchild (negative)', () => {
    const grandchild: AppRouteObject = { index: true, load: page, layout: 'standalone' };
    const modules: RouteModule[] = [
      {
        id: 'a',
        routes: [
          { path: '/a', load: page, children: [{ path: 'b', load: page, children: [grandchild] }] },
        ],
      },
    ];

    expect(() => routeValidator.validate({ items: modules })).toThrow(
      'Only a top-level route may declare a layout'
    );
  });
});
