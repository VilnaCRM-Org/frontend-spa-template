import type { Decorator } from '@storybook/react-webpack5';
import { type JSX, useState } from 'react';
import { createMemoryRouter, MemoryRouter, RouterProvider, type RouteObject } from 'react-router';

export function withMemoryRouter(initialPath = '/'): Decorator {
  return function MemoryRouterDecorator(Story): JSX.Element {
    return (
      <MemoryRouter initialEntries={[initialPath]}>
        <Story />
      </MemoryRouter>
    );
  };
}

export function DataRouterStory({
  routes,
  initialPath = '/',
}: {
  routes: RouteObject[];
  initialPath?: string;
}): JSX.Element {
  const [router] = useState(() => createMemoryRouter(routes, { initialEntries: [initialPath] }));

  return <RouterProvider router={router} />;
}
