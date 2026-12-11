import type { JSX } from 'react';

import usePageTitle from '@/hooks/use-page-title';
import useFocusOnMount from '@/utils/use-focus-on-mount';

import ExampleListPanel from './components/example-list-panel';
import { useExampleList } from './hooks';

export default function ExampleList(): JSX.Element {
  const { items, isLoading, hasError } = useExampleList();
  const focusHeading = useFocusOnMount();

  usePageTitle('example_list.title');

  return (
    <ExampleListPanel
      items={items}
      isLoading={isLoading}
      hasError={hasError}
      headingRef={focusHeading}
    />
  );
}
