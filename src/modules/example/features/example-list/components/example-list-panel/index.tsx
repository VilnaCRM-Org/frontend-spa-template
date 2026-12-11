import type { JSX } from 'react';

import UIAsyncSection from '@/components/ui-async-section';

import type { ExampleListPanelProps } from '../../types/components/example-list-panel';

export default function ExampleListPanel({
  items,
  isLoading,
  hasError,
  headingRef,
}: ExampleListPanelProps): JSX.Element {
  return (
    <UIAsyncSection
      namespace="example_list"
      isLoading={isLoading}
      hasError={hasError}
      count={items.length}
      headingRef={headingRef}
    >
      <ul>
        {items.map((item) => (
          <li key={item.id}>{item.title}</li>
        ))}
      </ul>
    </UIAsyncSection>
  );
}
