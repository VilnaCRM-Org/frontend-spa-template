import exampleListRoutes from '@/modules/example/features/example-list/routes';

jest.mock('@/modules/example/features/example-list', () => ({
  __esModule: true,
  default: (): null => null,
}));

describe('example-list route contract', () => {
  it('lazy-loads the example list page at its path', async () => {
    const [route] = exampleListRoutes.routes;

    expect(exampleListRoutes.id).toBe('example.example-list');
    expect(route?.path).toBe('/example/example-list');
    expect(route?.meta).toEqual({ titleKey: 'example_list.title' });
    await expect(route?.load()).resolves.toHaveProperty('default');
  });
});
