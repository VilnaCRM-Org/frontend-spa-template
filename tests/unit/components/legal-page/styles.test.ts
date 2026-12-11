import loadIsolated from '@tests/unit/utils/isolated-module';

type LegalPageStylesModule = typeof import('@/components/legal-page/styles');

const loadStyles = (): Promise<LegalPageStylesModule> =>
  loadIsolated(() => import('@/components/legal-page/styles'));

describe('legal page styles', () => {
  it('stacks the content, wraps long words and hides the focused heading outline', async () => {
    const { default: styles } = await loadStyles();

    expect(styles).toEqual({
      content: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: '1rem',
        padding: '2rem 0',
      },
      heading: {
        margin: 0,
        color: '#1A1C1E',
        fontFamily: 'Golos, sans-serif',
        fontSize: '1.375rem',
        fontWeight: 700,
        lineHeight: 'normal',
        overflowWrap: 'anywhere',
        '&:focus': { outline: 'none' },
      },
      body: {
        margin: 0,
        color: '#1A1C1E',
        fontFamily: 'Golos, sans-serif',
        overflowWrap: 'anywhere',
      },
    });
  });
});
