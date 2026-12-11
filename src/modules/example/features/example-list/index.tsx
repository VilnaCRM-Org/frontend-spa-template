import type { JSX } from 'react';

import usePageTitle from '@/hooks/use-page-title';

import ExampleListPanel from './components/example-list-panel';
import { useExampleList } from './hooks';

export default function ExampleList(): JSX.Element {
  const { items, isLoading, hasError } = useExampleList();

  usePageTitle('example_list.title');

  return <ExampleListPanel items={items} isLoading={isLoading} hasError={hasError} />;
}
