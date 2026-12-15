import type { ExampleListItem } from '../example-list-repository';

export interface ExampleListPanelProps {
  readonly items: readonly ExampleListItem[];
  readonly isLoading: boolean;
  readonly hasError: boolean;
}
