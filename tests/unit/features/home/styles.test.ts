import loadIsolated from '@tests/unit/utils/isolated-module';

type HomeStylesModule = typeof import('@/features/home/styles');

const loadStyles = (): Promise<HomeStylesModule> =>
  loadIsolated(() => import('@/features/home/styles'));

describe('home page styles', () => {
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
