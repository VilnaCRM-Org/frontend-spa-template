import { container } from 'tsyringe';

import exampleModuleRegistrar from '@/modules/example/config/di';
import EXAMPLE_TOKENS from '@/modules/example/config/tokens';
import { ExampleListRepositoryImpl } from '@/modules/example/features/example-list/repositories';

describe('exampleModuleRegistrar', () => {
  it('registers the example-list repository as a singleton under its module token', () => {
    const scope = container.createChildContainer();

    exampleModuleRegistrar.register(scope);
    const repository = scope.resolve(EXAMPLE_TOKENS.ExampleListRepository);

    expect(repository).toBeInstanceOf(ExampleListRepositoryImpl);
    expect(scope.resolve(EXAMPLE_TOKENS.ExampleListRepository)).toBe(repository);
  });
});
