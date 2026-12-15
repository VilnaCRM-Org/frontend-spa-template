import loadIsolated from '@tests/unit/utils/isolated-module';

type HomeStylesModule = typeof import('@/features/home/styles');

const loadStyles = (): Promise<HomeStylesModule> =>
  loadIsolated(() => import('@/features/home/styles'));

describe('home page styles', () => {
  it('draws the page heading without an outline when it takes focus', async () => {
    const { default: styles } = await loadStyles();

    expect(styles.heading).toEqual({
      margin: 0,
      color: '#1A1C1E',
      fontFamily: 'Golos, sans-serif',
      fontSize: '1.375rem',
      fontWeight: 700,
      lineHeight: 'normal',
      overflowWrap: 'anywhere',
      '&:focus': { outline: 'none' },
    });
  });

  it('sets the app font on the description and the lists, not the system stack', async () => {
    const { default: styles } = await loadStyles();

    expect(styles.description).toEqual({ margin: 0, fontFamily: 'Golos, sans-serif' });
    expect(styles.list).toEqual({
      margin: 0,
      paddingLeft: '1.5rem',
      fontFamily: 'Golos, sans-serif',
      display: 'flex',
      flexDirection: 'column',
      gap: '0.5rem',
    });
  });
});
