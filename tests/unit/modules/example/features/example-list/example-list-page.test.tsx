import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';

import localization from '@/i18n/localization.json';
import ExampleList from '@/modules/example/features/example-list';
import exampleListLoader from '@/modules/example/features/example-list/stores';
import { buildToken } from '@tests/builders';
import createLocaleI18n from '@tests/unit/utils/create-locale-i18n';

jest.mock('@/modules/example/features/example-list/stores', () => ({
  __esModule: true,
  default: { load: jest.fn() },
}));

const loader = exampleListLoader as jest.Mocked<typeof exampleListLoader>;
const copy = localization.en.translation.example_list;

describe('ExampleList page', () => {
  it('lists the examples the repository resolves', async () => {
    const title = buildToken();
    loader.load.mockResolvedValue({
      list: () => Promise.resolve({ items: [{ id: buildToken(), title }] }),
    });

    render(
      <I18nextProvider i18n={createLocaleI18n('en')}>
        <ExampleList />
      </I18nextProvider>
    );

    expect(await screen.findByText(title)).toBeInTheDocument();
  });

  it('titles the document from the example_list.title key', async () => {
    loader.load.mockResolvedValue({ list: () => Promise.resolve({ items: [] }) });

    render(
      <I18nextProvider i18n={createLocaleI18n('en')}>
        <ExampleList />
      </I18nextProvider>
    );

    expect(await screen.findAllByText(copy.empty)).not.toHaveLength(0);
    expect(document.title).toBe(`${copy.title} - VilnaCRM`);
  });
});
