import loadIsolated from '@tests/unit/utils/isolated-module';

type LegalPageVariantsModule = typeof import('@/components/legal-page/config/legal-page-variants');

const loadVariants = (): Promise<LegalPageVariantsModule> =>
  loadIsolated(() => import('@/components/legal-page/config/legal-page-variants'));

describe('legal page variant table', () => {
  it('titles each page with its footer link key and points at its own body copy', async () => {
    const { default: variants } = await loadVariants();

    expect(variants).toEqual({
      privacyPolicy: {
        titleKey: 'footer.privacy',
        bodyKey: 'legal_page.privacy_policy.body',
      },
      termsOfUse: {
        titleKey: 'footer.usage_policy',
        bodyKey: 'legal_page.terms_of_use.body',
      },
    });
  });
});
