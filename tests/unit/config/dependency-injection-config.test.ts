import 'reflect-metadata';

import container from '@/config/dependency-injection-config';
import type { ExampleListRepository } from '@/modules/example';
import EXAMPLE_TOKENS from '@/modules/example/config/tokens';

describe('dependency-injection-config', () => {
  it('resolves the example module repository as a singleton', () => {
    const repository = container.resolve<ExampleListRepository>(
      EXAMPLE_TOKENS.ExampleListRepository
    );

    expect(typeof repository.list).toBe('function');
    expect(container.resolve(EXAMPLE_TOKENS.ExampleListRepository)).toBe(repository);
  });
});
