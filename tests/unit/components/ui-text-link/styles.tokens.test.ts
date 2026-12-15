import loadIsolated from '@tests/unit/utils/isolated-module';

describe('text link styles', () => {
  it('pins the standalone brand link and the inline accessible link', async () => {
    const styles = await loadIsolated(
      async () => (await import('@/components/ui-text-link/styles')).default
    );

    expect(styles).toEqual({
      standalone: {
        tone: 'brand',
        underline: 'none',
        responsiveSize: true,
        sx: {
          '&:visited:not(:hover):not(:active)': {
            color: '#1EAEFF',
          },
        },
      },
      inline: {
        tone: 'accessible',
        underline: 'always',
        responsiveSize: false,
        sx: {
          fontFamily: 'inherit',
          fontSize: 'inherit',
          fontWeight: 'inherit',
          lineHeight: 'inherit',
          textUnderlineOffset: '0.2em',
          '&:visited:not(:hover):not(:active)': {
            color: '#0074B5',
          },
        },
      },
    });
  });
});
