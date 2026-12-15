import container from '@/config/dependency-injection-config';
import type { ExampleListRepository } from '@/modules/example';
import EXAMPLE_TOKENS from '@/modules/example/config/tokens';

describe('example list repository (integration)', () => {
  it('resolves through the composition root and lists an empty set', async () => {
    const repository = container.resolve<ExampleListRepository>(
      EXAMPLE_TOKENS.ExampleListRepository
    );

    await expect(repository.list()).resolves.toEqual({ items: [] });
  });
});
