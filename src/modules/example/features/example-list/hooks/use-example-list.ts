import useAsyncList from '@/hooks/use-async-list';

import exampleListLoader from '../stores';
import type { UseExampleListResult } from '../types/hooks/use-example-list';

export default function useExampleList(): UseExampleListResult {
  return useAsyncList(async () => {
    const repository = await exampleListLoader.load();

    return repository.list();
  });
}
