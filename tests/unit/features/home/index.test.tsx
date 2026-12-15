import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { i18n as I18nType } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router';

import Home from '@/features/home';
import localization from '@/i18n/localization.json';
import createLocaleI18n from '@tests/unit/utils/create-locale-i18n';
import expectNoA11yViolations from '@tests/utils/a11y/expect-no-a11y-violations';

const { en, uk } = {
  en: localization.en.translation.home,
  uk: localization.uk.translation.home,
};

function renderHome(i18n: I18nType = createLocaleI18n('en')): ReturnType<typeof render> {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    </I18nextProvider>
  );
}

describe('Home page', () => {
  it('ships the approved English copy and nothing else', () => {
    expect(en).toEqual({
      title: 'Home',
      heading: 'Welcome to the VilnaCRM SPA template',
      description: 'Generate a module with make new-module to add your first page.',
      getting_started: {
        heading: 'Getting started',
        start: 'Run the dev server on port 3000:',
        module: 'Scaffold a module and its first feature:',
        verify: 'Check your change before you push:',
      },
      example: {
        heading: 'See it in action',
        description: 'The template ships one example module, wired end to end.',
        link: 'Open the example list',
      },
      docs: {
        heading: 'Documentation',
        contributing: 'Contributing guide',
        adr: 'Architecture decision records',
        storybook: 'Storybook component catalogue',
      },
    });
  });

  it('ships a Ukrainian translation for every English key', () => {
    expect(Object.keys(uk).sort()).toEqual(Object.keys(en).sort());
    expect(uk.heading).toBe('Ласкаво просимо до шаблону VilnaCRM SPA');
    expect(uk.getting_started.heading).toBe('Як почати');
    expect(uk.example.link).toBe('Відкрити список прикладів');
    expect(uk.docs.heading).toBe('Документація');
  });

  it('renders exactly one level-1 heading from the English catalog', () => {
    renderHome();

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: en.heading })).toBeInTheDocument();
  });

  it('renders the heading from the Ukrainian catalog', () => {
    renderHome(createLocaleI18n('uk'));

    expect(screen.getByRole('heading', { level: 1, name: uk.heading })).toBeInTheDocument();
  });

  it('describes the page in a paragraph', () => {
    renderHome();

    expect(screen.getByText(en.description).tagName).toBe('P');
  });

  it('renders the Ukrainian description', () => {
    renderHome(createLocaleI18n('uk'));

    expect(screen.getByText(uk.description)).toBeInTheDocument();
  });

  it('holds no button, only the example and documentation links', () => {
    renderHome();

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(4);
  });

  it('nests three level-2 section headings under the page heading', () => {
    renderHome();

    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      en.getting_started.heading,
      en.example.heading,
      en.docs.heading,
    ]);
  });

  it('draws the heading in the dashboard title style', () => {
    renderHome();

    expect(screen.getByRole('heading', { level: 1 })).toHaveStyle({
      color: '#1A1C1E',
      fontWeight: '700',
      fontSize: '1.375rem',
    });
  });

  it('focuses the heading on arrival as a programmatic focus target', () => {
    renderHome();

    const heading = screen.getByRole('heading', { level: 1, name: en.heading });
    expect(heading).toHaveFocus();
    expect(heading).toHaveAttribute('tabindex', '-1');
  });

  it('leaves focus where the reader moved it when the language changes', async () => {
    const i18n = createLocaleI18n('en', ['uk']);
    renderHome(i18n);
    await userEvent.tab();
    expect(screen.getByRole('link', { name: en.example.link })).toHaveFocus();

    await act(async () => {
      await i18n.changeLanguage('uk');
    });

    expect(screen.getByRole('link', { name: uk.example.link })).toHaveFocus();
  });

  it('titles the document from the home.title key', () => {
    renderHome();

    expect(document.title).toBe(`${en.title} - VilnaCRM`);
  });

  it('titles the document in Ukrainian', () => {
    renderHome(createLocaleI18n('uk'));

    expect(document.title).toBe(`${uk.title} - VilnaCRM`);
  });

  it('never renders a raw translation key', () => {
    renderHome(createLocaleI18n('uk'));

    expect(screen.queryByText(/home\./)).not.toBeInTheDocument();
  });

  it('has no axe violations inside a main landmark', async () => {
    const { container } = render(
      <I18nextProvider i18n={createLocaleI18n('uk')}>
        <MemoryRouter>
          <main>
            <Home />
          </main>
        </MemoryRouter>
      </I18nextProvider>
    );

    await expectNoA11yViolations(container);
  });
});
