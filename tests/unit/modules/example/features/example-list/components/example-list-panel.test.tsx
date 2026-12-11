import '@testing-library/jest-dom';
import { render, screen, within } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';

import localization from '@/i18n/localization.json';
import type { ExampleListItem } from '@/modules/example';
import { buildToken } from '@tests/builders';
import createLocaleI18n from '@tests/unit/utils/create-locale-i18n';

const copy = localization.en.translation.example_list;

async function renderPanel(
  items: readonly ExampleListItem[],
  { isLoading = false, hasError = false }: { isLoading?: boolean; hasError?: boolean } = {}
): Promise<void> {
  const { default: ExampleListPanel } =
    await import('@/modules/example/features/example-list/components/example-list-panel');
  render(
    <I18nextProvider i18n={createLocaleI18n('en')}>
      <ExampleListPanel items={items} isLoading={isLoading} hasError={hasError} />
    </I18nextProvider>
  );
}

describe('ExampleListPanel', () => {
  it('renders one list item per example, titled and in order', async () => {
    const items = [
      { id: buildToken(), title: buildToken() },
      { id: buildToken(), title: buildToken() },
    ];

    await renderPanel(items);

    const rendered = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(rendered.map((item) => item.textContent)).toEqual(items.map((item) => item.title));
  });

  it('heads the section with the localized title', async () => {
    await renderPanel([{ id: buildToken(), title: buildToken() }]);

    expect(screen.getByRole('heading', { level: 1, name: copy.title })).toBeInTheDocument();
  });

  it('announces the loading status and renders no list item while the examples load', async () => {
    await renderPanel([], { isLoading: true });

    expect(screen.getAllByText(copy.loading).length).toBeGreaterThan(0);
    expect(screen.queryByText(copy.empty)).not.toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('shows the localized error and renders no list item when loading failed', async () => {
    await renderPanel([{ id: buildToken(), title: buildToken() }], { hasError: true });

    expect(screen.getAllByText(copy.error).length).toBeGreaterThan(0);
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });
});
