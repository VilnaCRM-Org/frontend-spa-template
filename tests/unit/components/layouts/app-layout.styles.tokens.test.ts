import loadIsolated from '@tests/unit/utils/isolated-module';

type AppLayoutStyles = (typeof import('@/components/layouts/app-layout.styles'))['default'];

const loadStyles = (): Promise<AppLayoutStyles> =>
  loadIsolated(async () => (await import('@/components/layouts/app-layout.styles')).default);

describe('app layout styles', () => {
  it('stretches the frame into a full-height column', async () => {
    const styles = await loadStyles();

    expect(styles.frame).toEqual({
      flexGrow: 1,
      display: 'flex',
      flexDirection: 'column',
      minHeight: '100vh',
    });
  });

  it('lets main grow and shrink as a column without a ring on pointer focus', async () => {
    const styles = await loadStyles();

    expect(styles.main).toEqual({
      flexGrow: 1,
      minWidth: 0,
      display: 'flex',
      flexDirection: 'column',
      '&:focus:not(:focus-visible)': { outline: 'none' },
    });
  });

  it('reserves the footer height before its chunk arrives', async () => {
    const styles = await loadStyles();

    expect(styles.footerSlot).toEqual({ minHeight: '4.125rem' });
  });
});
