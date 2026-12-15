import registry from '@/routes/registry';
import ROUTE_PATHS from '@/routes/route-paths';

describe('route registry', () => {
  it('collects the module route contracts in composition order with unique ids', () => {
    const ids = registry.items.map((module) => module.id);

    expect(ids).toEqual(['app.shell', 'example.example-list']);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('declares every route with a loader and a locatable target', () => {
    registry.items.forEach((module) => {
      module.routes.forEach((route) => {
        expect(typeof route.load).toBe('function');
        expect(route.index === true || typeof route.path === 'string').toBe(true);
      });
    });
  });

  it('keeps the catch-all not-found route last in the app shell', () => {
    const shell = registry.items.find((module) => module.id === 'app.shell');

    expect(shell?.routes.at(-1)?.path).toBe(ROUTE_PATHS.notFound);
  });

  it('serves the example feature at its own path', () => {
    const example = registry.items.find((module) => module.id === 'example.example-list');

    expect(example?.routes.map(({ path }) => path)).toEqual(['/example/example-list']);
  });
});
