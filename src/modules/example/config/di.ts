import type { DependencyContainer } from 'tsyringe';

import type { ModuleRegistrar } from '@/config/types/module-registrar';
import { ExampleListRepositoryImpl } from '@/modules/example/features/example-list/repositories';

import EXAMPLE_TOKENS from './tokens';

class ExampleModuleRegistrar implements ModuleRegistrar {
  public register(container: DependencyContainer): void {
    container.registerSingleton(EXAMPLE_TOKENS.ExampleListRepository, ExampleListRepositoryImpl);
  }
}

export default new ExampleModuleRegistrar();
