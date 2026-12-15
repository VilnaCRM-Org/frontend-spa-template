import loadIsolated from '@tests/unit/utils/isolated-module';

describe('ui-link theme', () => {
  it('drops the default underline from every link', async () => {
    const { default: theme } = await loadIsolated(() => import('@/components/ui-link/theme'));

    expect(theme.components).toEqual({
      MuiLink: { styleOverrides: { root: { textDecoration: 'none' } } },
    });
  });
});
