import '@tests/unit/utils/setup-bun-dom';
import '@testing-library/jest-dom';
import { act, renderHook } from '@testing-library/react';

type MockI18n = {
  language: string;
  resolvedLanguage?: string;
  dir?: (language: string) => 'ltr' | 'rtl';
  on?: jest.Mock;
  off?: jest.Mock;
};

let mockI18n: MockI18n = { language: 'en' };

jest.mock('react-i18next', () => ({
  useTranslation: (): { i18n: MockI18n } => ({ i18n: mockI18n }),
}));

const useDocumentLocale = jest.requireActual<
  typeof import('@/components/layouts/use-document-locale')
>('@/components/layouts/use-document-locale').default;

function buildI18n(language: string, direction: 'ltr' | 'rtl'): MockI18n {
  return {
    language,
    dir: (): 'ltr' | 'rtl' => direction,
    on: jest.fn(),
    off: jest.fn(),
  };
}

function languageChangedHandler(i18n: MockI18n): () => void {
  const call = i18n.on?.mock.calls.find(([event]) => event === 'languageChanged');
  const handler: unknown = call?.[1];

  if (typeof handler !== 'function') {
    throw new Error('useDocumentLocale did not subscribe to languageChanged');
  }

  return handler as () => void;
}

describe('useDocumentLocale', () => {
  beforeEach(() => {
    document.documentElement.dir = '';
    document.documentElement.lang = '';
    mockI18n = buildI18n('en', 'ltr');
  });

  it('marks the document with the active language on the first render', () => {
    mockI18n = buildI18n('uk', 'ltr');

    renderHook(() => useDocumentLocale());

    expect(document.documentElement.lang).toBe('uk');
    expect(document.documentElement.dir).toBe('ltr');
  });

  it('prefers the resolved language over the requested one', () => {
    mockI18n = { ...buildI18n('uk-UA', 'ltr'), resolvedLanguage: 'uk' };

    renderHook(() => useDocumentLocale());

    expect(document.documentElement.lang).toBe('uk');
  });

  it('keeps the document language when i18n has not resolved one yet', () => {
    document.documentElement.lang = 'uk';
    mockI18n = buildI18n('', 'ltr');

    renderHook(() => useDocumentLocale());

    expect(document.documentElement.lang).toBe('uk');
    expect(document.documentElement.dir).toBe('ltr');
  });

  it('follows a languageChanged event with both the language and the direction', () => {
    const i18n = mockI18n;
    i18n.dir = (language: string): 'ltr' | 'rtl' => (language === 'ar' ? 'rtl' : 'ltr');
    renderHook(() => useDocumentLocale());

    expect(document.documentElement.lang).toBe('en');

    i18n.language = 'ar';
    act(() => {
      languageChangedHandler(i18n)();
    });

    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
  });

  it('removes the very listener it added when it unmounts', () => {
    const i18n = mockI18n;
    const { unmount } = renderHook(() => useDocumentLocale());
    const handler = languageChangedHandler(i18n);

    unmount();

    expect(i18n.off).toHaveBeenCalledWith('languageChanged', handler);
  });

  it('re-applies the locale and moves the listener when the i18n instance is swapped', () => {
    const first = mockI18n;
    const { rerender } = renderHook(() => useDocumentLocale());

    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');
    expect(first.on).toHaveBeenCalledWith('languageChanged', expect.any(Function));

    const second = buildI18n('ar', 'rtl');
    mockI18n = second;
    rerender();

    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect(first.off).toHaveBeenCalledWith('languageChanged', expect.any(Function));
    expect(second.on).toHaveBeenCalledWith('languageChanged', expect.any(Function));
  });

  it('does not re-subscribe while the same i18n instance is kept', () => {
    const only = mockI18n;
    const { rerender } = renderHook(() => useDocumentLocale());

    rerender();

    expect(only.on).toHaveBeenCalledTimes(1);
    expect(only.off).not.toHaveBeenCalled();
    expect(document.documentElement.dir).toBe('ltr');
  });
});
