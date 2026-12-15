import { customColors, paletteColors } from '@/styles/colors';
import loadIsolated from '@tests/unit/utils/isolated-module';

describe('app theme', () => {
  it('takes every palette group from the colour tokens', async () => {
    const { default: theme } = await loadIsolated(() => import('@/styles/theme'));

    expect(theme.palette).toMatchObject({
      primary: paletteColors.primary,
      secondary: paletteColors.secondary,
      error: paletteColors.error,
      success: paletteColors.success,
      warning: paletteColors.warning,
      info: paletteColors.info,
      background: paletteColors.background,
      grey: paletteColors.grey,
    });
    expect(theme.customColors).toEqual(customColors);
  });

  it('sets Golos as the text face and exposes Inter as the second one', async () => {
    const { default: theme } = await loadIsolated(() => import('@/styles/theme'));

    expect(theme.typography.fontFamily).toBe('Golos, sans-serif');
    expect(theme.customFonts).toEqual({ inter: 'Inter, sans-serif' });
  });
});
