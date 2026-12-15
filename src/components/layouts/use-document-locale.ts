import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

function applyLocale(i18n: ReturnType<typeof useTranslation>['i18n']): void {
  const root = document.documentElement;
  const language = i18n.resolvedLanguage ?? i18n.language;
  if (language) {
    root.lang = language;
  }
  root.dir = i18n.dir?.(i18n.language) ?? 'ltr';
}

export default function useDocumentLocale(): void {
  const { i18n } = useTranslation();
  useEffect(() => {
    const handleLanguageChanged = (): void => applyLocale(i18n);
    handleLanguageChanged();
    i18n.on?.('languageChanged', handleLanguageChanged);
    return (): void => {
      i18n.off?.('languageChanged', handleLanguageChanged);
    };
  }, [i18n]);
}
