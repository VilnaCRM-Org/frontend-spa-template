import contrast from '@tests/unit/utils/contrast-ratio';
import loadIsolated from '@tests/unit/utils/isolated-module';

type Colors = (typeof import('@/styles/colors'))['paletteColors'];

const loadPalette = (): Promise<Colors> =>
  loadIsolated(async () => (await import('@/styles/colors')).paletteColors);

describe('paletteColors.error', () => {
  it('keeps error.main for borders and adds error.text for field-error text', async () => {
    const palette = await loadPalette();

    expect(palette.error).toEqual({ main: '#DC3939', text: '#D63333' });
  });

  it('gives error.text AA contrast on white for the field errors and the banner', async () => {
    const { error } = await loadPalette();

    expect(contrast(error.text, '#FFFFFF')).toBeGreaterThanOrEqual(4.75);
  });

  it('keeps error.main above 3:1 for graphics but below 4.5:1 for text', async () => {
    const { error } = await loadPalette();

    expect(contrast(error.main, '#FFFFFF')).toBeGreaterThanOrEqual(3);
    expect(contrast(error.main, '#FFFFFF')).toBeLessThan(4.5);
  });
});

describe('paletteColors.success', () => {
  it('pins the success tokens', async () => {
    const { success } = await loadPalette();

    expect(success).toEqual({ main: '#4CAF50', text: '#2E7D32' });
  });
});

type ColorsModule = typeof import('@/styles/colors');
type CustomColors = ColorsModule['customColors'];

const loadCustomColors = (): Promise<CustomColors> =>
  loadIsolated(async () => (await import('@/styles/colors')).customColors);

describe('surface tokens', () => {
  it('names the page surface and the Figma linked-tile tint', async () => {
    const { surface } = await loadCustomColors();

    expect(surface).toEqual({ page: '#FBFBFB', brandTint: '#E8F7FF' });
  });
});

describe('custom colour groups', () => {
  it('carries no CRM shell, checkbox or status group', async () => {
    const custom = await loadCustomColors();

    expect(Object.keys(custom)).toEqual([
      'social',
      'brand',
      'decorative',
      'text',
      'surface',
      'digitShadow',
      'shadow',
    ]);
  });
});
