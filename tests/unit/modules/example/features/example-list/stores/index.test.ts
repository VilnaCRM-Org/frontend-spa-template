import EXAMPLE_TOKENS from '@/modules/example/config/tokens';
import exampleListLoader from '@/modules/example/features/example-list/stores';

const resolve = jest.fn();

jest.mock('@/config/dependency-injection-config', () => ({
  __esModule: true,
  default: { resolve: (token: symbol): unknown => resolve(token) },
}));

describe('exampleListLoader', () => {
  it('resolves the repository from the container by its module token', async () => {
    const repository = { list: jest.fn() };
    resolve.mockReturnValue(repository);

    await expect(exampleListLoader.load()).resolves.toBe(repository);
    expect(resolve).toHaveBeenCalledWith(EXAMPLE_TOKENS.ExampleListRepository);
  });
});
