import { renderHook, waitFor } from '@testing-library/react';

import { useExampleList } from '@/modules/example/features/example-list/hooks';
import exampleListLoader from '@/modules/example/features/example-list/stores';
import type {
  ExampleListItem,
  ExampleListRepository,
} from '@/modules/example/features/example-list/types/example-list-repository';

jest.mock('@/modules/example/features/example-list/stores', () => ({
  __esModule: true,
  default: { load: jest.fn() },
}));

const loader = exampleListLoader as jest.Mocked<typeof exampleListLoader>;

const repositoryOf = (items: readonly ExampleListItem[]): ExampleListRepository => ({
  list: () => Promise.resolve({ items }),
});

describe('useExampleList', () => {
  it('exposes the items the repository resolves', async () => {
    const items = [{ id: 'seeded-id', title: 'seeded title' }];
    loader.load.mockResolvedValue(repositoryOf(items));

    const { result } = renderHook(() => useExampleList());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.items).toEqual(items);
    expect(result.current.hasError).toBe(false);
  });

  it('flags an error and keeps the list empty when loading rejects', async () => {
    loader.load.mockRejectedValue(new Error('repository unavailable'));

    const { result } = renderHook(() => useExampleList());

    await waitFor(() => expect(result.current.hasError).toBe(true));
    expect(result.current.items).toEqual([]);
    expect(result.current.isLoading).toBe(false);
  });

  it('settles into a loaded empty state when there is nothing to show', async () => {
    loader.load.mockResolvedValue(repositoryOf([]));

    const { result } = renderHook(() => useExampleList());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.items).toEqual([]);
    expect(result.current.hasError).toBe(false);
  });
});
