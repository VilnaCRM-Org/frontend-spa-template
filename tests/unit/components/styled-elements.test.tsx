import type { JSX } from 'react';

import loadIsolated from '@tests/unit/utils/isolated-module';

type Mounted = { container: HTMLElement; unmount: () => void };

const mountIsolated = (load: () => Promise<JSX.Element>): Promise<Mounted> =>
  loadIsolated(async () => {
    const { render } = await import('@testing-library/react/pure');
    const { I18nextProvider } = await import('react-i18next');
    const { default: testI18n } = await import('@tests/i18n/test-i18n');

    return render(<I18nextProvider i18n={testI18n}>{await load()}</I18nextProvider>);
  });

const tagsIn = ({ container }: Mounted): string[] =>
  [...container.querySelectorAll('*')].map(({ localName }) => localName);

describe('styled elements', () => {
  it('builds the live status on a span', async () => {
    const mounted = await mountIsolated(async () => {
      const { default: UILiveStatus } = await import('@/components/ui-live-status');
      return <UILiveStatus message="Loading" />;
    });

    expect(tagsIn(mounted)).toEqual(['span']);
    mounted.unmount();
  });

  it.each([
    ['main', 'main'],
    ['region', 'section'],
  ] as const)('builds the %s error fallback on a %s', async (landmark, tag) => {
    const mounted = await mountIsolated(async () => {
      const { default: ErrorFallback } = await import('@/components/error-boundary/error-fallback');
      const recovery = {
        recoverable: true,
        strategy: 'reset',
        messageKey: 'error_boundary.unexpected',
        severity: 'error',
      } as const;
      return <ErrorFallback landmark={landmark} recovery={recovery} reset={jest.fn()} />;
    });

    expect(tagsIn(mounted)).toEqual([tag, 'div', 'h1', 'p', 'div', 'button', 'a']);
    mounted.unmount();
  });

  it('builds the route fallback on nested blocks beside its live status', async () => {
    const mounted = await mountIsolated(async () => {
      const { default: RouteFallback } = await import('@/components/route-fallback');
      return <RouteFallback />;
    });
    const { waitFor } = await import('@testing-library/react/pure');

    await waitFor(() => expect(tagsIn(mounted)).toEqual(['div', 'div', 'div', 'span']));
    mounted.unmount();
  });
});
