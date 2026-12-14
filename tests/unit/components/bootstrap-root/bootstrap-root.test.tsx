import '@tests/unit/utils/setup-bun-dom';
import '@testing-library/jest-dom';
import { faker } from '@faker-js/faker';
import { fireEvent, screen } from '@testing-library/react';

import BootstrapRoot from '@/components/bootstrap-root';

import createLocaleI18n from '../../utils/create-locale-i18n';
import renderWithProviders from '../../utils/render-with-providers';

const APP_TEXT = 'Application tree';

function renderRoot(configError: Error | undefined): { reload: jest.Mock } {
  const reload = jest.fn();
  renderWithProviders(
    <BootstrapRoot configError={configError} reload={reload}>
      <p>{APP_TEXT}</p>
    </BootstrapRoot>,
    { i18nMock: createLocaleI18n('en') }
  );
  return { reload };
}

describe('BootstrapRoot', () => {
  it('renders the application tree when the runtime config loaded', () => {
    renderRoot(undefined);

    expect(screen.getByText(APP_TEXT)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('renders the bootstrap error screen instead of the app when the config is broken', () => {
    renderRoot(new Error(faker.lorem.sentence()));

    expect(screen.queryByText(APP_TEXT)).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'The application could not start. Reload the page.'
    );
  });

  it('reloads the page from the bootstrap error screen', () => {
    const { reload } = renderRoot(new Error(faker.lorem.sentence()));

    fireEvent.click(screen.getByRole('button', { name: 'Reload the page' }));

    expect(reload).toHaveBeenCalledTimes(1);
  });
});
