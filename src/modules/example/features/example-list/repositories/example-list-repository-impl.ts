import { injectable } from 'tsyringe';

import type { ExampleListItemSet, ExampleListRepository } from '../types/example-list-repository';

@injectable()
export default class ExampleListRepositoryImpl implements ExampleListRepository {
  public list(): Promise<ExampleListItemSet> {
    return Promise.resolve({ items: [] });
  }
}
