import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';

import UIRouterTextLink from '@/components/ui-router-text-link';

const label: string = 'Open the example list';
const targetPath: string = '/example/example-list';

function renderRoutes(): void {
  render(
    <MemoryRouter>
      <Routes>
        <Route
          path="/"
          element={
            <p>
              Start here.{' '}
              <UIRouterTextLink to={targetPath} variant="inline">
                {label}
              </UIRouterTextLink>
            </p>
          }
        />
        <Route path={targetPath} element={<h1>Example list</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('UIRouterTextLink', () => {
  it('renders an anchor whose href the router resolves from `to`', () => {
    renderRoutes();

    expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', targetPath);
  });

  it('prefixes the href with the router basename', () => {
    render(
      <MemoryRouter basename="/app" initialEntries={['/app/']}>
        <UIRouterTextLink to={targetPath}>{label}</UIRouterTextLink>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', `/app${targetPath}`);
  });

  it('navigates client-side on a plain click', async () => {
    renderRoutes();

    await userEvent.click(screen.getByRole('link', { name: label }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Example list' })).toBeVisible();
    expect(screen.queryByRole('link', { name: label })).not.toBeInTheDocument();
  });

  it('draws the variant it is given', () => {
    renderRoutes();

    expect(screen.getByRole('link', { name: label })).toHaveStyle({
      color: '#0074B5',
      textDecoration: 'underline',
    });
  });

  it('falls back to the accessible inline link without a variant', () => {
    render(
      <MemoryRouter>
        <UIRouterTextLink to="/">Home</UIRouterTextLink>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: 'Home' })).toHaveStyle({
      color: '#0074B5',
      textDecoration: 'underline',
    });
  });
});
