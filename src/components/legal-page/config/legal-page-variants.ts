import type { LegalPageVariant, LegalPageVariantId } from '@/components/types/legal-page';

const LEGAL_PAGE_VARIANTS = {
  privacyPolicy: {
    titleKey: 'footer.privacy',
    bodyKey: 'legal_page.privacy_policy.body',
  },
  termsOfUse: {
    titleKey: 'footer.usage_policy',
    bodyKey: 'legal_page.terms_of_use.body',
  },
} as const satisfies Record<LegalPageVariantId, LegalPageVariant>;

export default LEGAL_PAGE_VARIANTS;
