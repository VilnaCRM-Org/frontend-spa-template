import 'reflect-metadata';

import { container } from 'tsyringe';

import exampleModuleRegistrar from '@/modules/example/config/di';
import EXAMPLE_TOKENS from '@/modules/example/config/tokens';
import { ExampleListRepositoryImpl } from '@/modules/example/features/example-list/repositories';

describe('ExampleModuleRegistrar', () => {
  it('binds the example list repository on the given container', () => {
    const child = container.createChildContainer();

    exampleModuleRegistrar.register(child);

    expect(child.isRegistered(EXAMPLE_TOKENS.ExampleListRepository)).toBe(true);
    expect(child.resolve(EXAMPLE_TOKENS.ExampleListRepository)).toBeInstanceOf(
      ExampleListRepositoryImpl
    );
  });

  it('registers the repository as a singleton', () => {
    const child = container.createChildContainer();

    exampleModuleRegistrar.register(child);

    expect(child.resolve(EXAMPLE_TOKENS.ExampleListRepository)).toBe(
      child.resolve(EXAMPLE_TOKENS.ExampleListRepository)
    );
  });
});
