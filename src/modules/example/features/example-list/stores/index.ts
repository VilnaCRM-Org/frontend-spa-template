import EXAMPLE_TOKENS from '@/modules/example/config/tokens';

import type { ExampleListRepository } from '../types/example-list-repository';

class ExampleListRepositoryLoader {
  public async load(): Promise<ExampleListRepository> {
    const { default: container } = await import('@/config/dependency-injection-config');

    return container.resolve<ExampleListRepository>(EXAMPLE_TOKENS.ExampleListRepository);
  }
}

export default new ExampleListRepositoryLoader();
