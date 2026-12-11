import type { AsyncListState } from '@/hooks/types/use-async-list';

import type { ExampleListItem } from '../example-list-repository';

export type UseExampleListResult = AsyncListState<ExampleListItem>;
