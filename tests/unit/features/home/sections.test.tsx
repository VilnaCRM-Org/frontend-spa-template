import '@testing-library/jest-dom';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter, Route, Routes } from 'react-router';

import Home from '@/features/home';
import localization from '@/i18n/localization.json';
import exampleListRoutes from '@/modules/example/features/example-list/routes';
import ROUTE_PATHS from '@/routes/route-paths';
import createLocaleI18n from '@tests/unit/utils/create-locale-i18n';

const en = localization.en.translation.home;
const uk = localization.uk.translation.home;
const exampleListPath: string = ROUTE_PATHS.exampleList;
const repository = 'https://github.com/VilnaCRM-Org/frontend-spa-template';

function renderHome(locale: 'en' | 'uk' = 'en'): void {
  render(
    <I18nextProvider i18n={createLocaleI18n(locale)}>
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path={exampleListPath} element={<p>example list page</p>} />
        </Routes>
      </MemoryRouter>
    </I18nextProvider>
  );
}

describe('Home getting-started section', () => {
  it('labels its region with the section heading', () => {
    renderHome();

    const region = screen.getByRole('region', { name: en.getting_started.heading });
    expect(within(region).getByRole('heading', { level: 2 })).toHaveTextContent(
      en.getting_started.heading
    );
  });

  it('lists the three first steps in order, each with its command', () => {
    renderHome();

    const region = screen.getByRole('region', { name: en.getting_started.heading });
    const list = within(region).getByRole('list');
    expect(list.tagName).toBe('OL');
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((step) => step.textContent)
    ).toEqual([
      `${en.getting_started.start} make start`,
      `${en.getting_started.module} make new-module name=orders feature=order-list`,
      `${en.getting_started.verify} make lint && make test-unit-all`,
    ]);
  });

  it('marks every command up as wrapping code', () => {
    renderHome();

    [
      'make start',
      'make new-module name=orders feature=order-list',
      'make lint && make test-unit-all',
    ].forEach((command) => {
      const element = screen.getByText(command);
      expect(element.tagName).toBe('CODE');
      expect(element).toHaveStyle({ overflowWrap: 'anywhere' });
    });
  });

  it('renders the Ukrainian step labels', () => {
    renderHome('uk');

    expect(
      screen.getByRole('heading', { level: 2, name: uk.getting_started.heading })
    ).toBeInTheDocument();
    expect(screen.getByText(uk.getting_started.verify, { exact: false })).toBeInTheDocument();
  });
});

describe('Home example-module section', () => {
  it('points at the route the example module registers', () => {
    expect(exampleListPath).toBe('/example/example-list');
    expect(exampleListRoutes.routes.map((route) => route.path)).toContain(exampleListPath);
  });

  it('labels its region and describes the example in a paragraph', () => {
    renderHome();

    expect(screen.getByRole('region', { name: en.example.heading })).toBeInTheDocument();
    const paragraph = screen.getByText(en.example.description, { exact: false });
    expect(paragraph.tagName).toBe('P');
    expect(paragraph).toHaveTextContent(`${en.example.description} ${en.example.link}`, {
      normalizeWhitespace: false,
    });
  });

  it('links to the example list in the accessible link colour', () => {
    renderHome();

    const link = screen.getByRole('link', { name: en.example.link });
    expect(link).toHaveAttribute('href', exampleListPath);
    expect(link).toHaveStyle({ color: '#0074B5', textDecoration: 'underline' });
  });

  it('navigates client-side to the example list', async () => {
    renderHome();

    await userEvent.click(screen.getByRole('link', { name: en.example.link }));

    expect(await screen.findByText('example list page')).toBeInTheDocument();
  });
});

describe('Home documentation section', () => {
  it('lists the contributing guide, the ADR index and the Storybook catalogue', () => {
    renderHome();

    const region = screen.getByRole('region', { name: en.docs.heading });
    const list = within(region).getByRole('list');
    expect(list.tagName).toBe('UL');
    expect(
      within(list)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')])
    ).toEqual([
      [en.docs.contributing, `${repository}/blob/main/CONTRIBUTING.md`],
      [en.docs.adr, `${repository}/tree/main/docs/adr`],
      [en.docs.storybook, 'https://vilnacrm-org.github.io/frontend-spa-template/'],
    ]);
  });

  it('draws the documentation links in the accessible link colour', () => {
    renderHome();

    expect(screen.getByRole('link', { name: en.docs.adr })).toHaveStyle({
      color: '#0074B5',
      textDecoration: 'underline',
    });
  });

  it('renders the Ukrainian documentation labels', () => {
    renderHome('uk');

    expect(screen.getByRole('link', { name: uk.docs.storybook })).toBeInTheDocument();
  });
});
