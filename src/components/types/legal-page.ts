export type LegalPageVariantId = 'privacyPolicy' | 'termsOfUse';

export interface LegalPageVariant {
  readonly titleKey: string;
  readonly bodyKey: string;
}

export interface LegalPageProps {
  readonly variant: LegalPageVariantId;
}
