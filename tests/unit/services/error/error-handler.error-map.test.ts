import localization from '@/i18n/localization.json';
import ERROR_CODES from '@/services/error/error-codes';
import type { ErrorCode } from '@/services/types/error/error-codes';
import type { UiError } from '@/services/types/error/error-handler';
import type { ObservabilityService } from '@/services/types/observability/observability';

type Catalog = Record<string, unknown>;

const LOCALES = ['en', 'uk'] as const;

const createObservability = (): jest.Mocked<ObservabilityService> => ({
  init: jest.fn(),
  captureError: jest.fn(),
  setUser: jest.fn(),
  clearUser: jest.fn(),
  reportVital: jest.fn(),
});

/**
 * The message key, its English copy and the retryability of each error code are a product
 * contract, so these are pinned literals rather than Faker data (CLAUDE.md pattern 8).
 */
const ERROR_MAP: ReadonlyArray<readonly [ErrorCode, string, string, boolean]> = [
  [ERROR_CODES.HTTP_401, 'errors.unauthorized', 'Unauthorized', false],
  [ERROR_CODES.HTTP_500, 'errors.server', 'Internal server error', false],
  [ERROR_CODES.JS_ERROR, 'errors.client', 'JavaScript error occurred', false],
  [ERROR_CODES.UNKNOWN_ERROR, 'errors.unknown', 'An unknown error occurred', false],
  [ERROR_CODES.AUTHENTICATION_ERROR, 'errors.authentication', 'Invalid credentials', false],
  [ERROR_CODES.VALIDATION_ERROR, 'errors.validation', 'Invalid data provided', false],
  [ERROR_CODES.CONFLICT_ERROR, 'errors.conflict', 'Resource already exists', false],
  [ERROR_CODES.SERVER_ERROR, 'errors.server', 'Internal server error', true],
  [
    ERROR_CODES.SERVICE_UNAVAILABLE_ERROR,
    'errors.service_unavailable',
    'Service unavailable. Please try again later.',
    true,
  ],
  [
    ERROR_CODES.NETWORK_ERROR,
    'errors.network',
    'Network error. Please check your connection.',
    true,
  ],
  [ERROR_CODES.FORBIDDEN, 'errors.forbidden', 'Access forbidden', false],
  [ERROR_CODES.NOT_FOUND, 'errors.not_found', 'Resource not found', false],
  [ERROR_CODES.TIMEOUT, 'errors.timeout', 'Request timed out', true],
  [ERROR_CODES.RATE_LIMITED, 'errors.rate_limited', 'Too many requests. Please slow down.', true],
  [ERROR_CODES.CANCELLED, 'errors.cancelled', 'Request was cancelled', false],
];

const FALLBACK_KEY = 'errors.generic';

const resolveKey = (catalog: Catalog, key: string): unknown =>
  key
    .split('.')
    .reduce<unknown>(
      (node, segment) =>
        typeof node === 'object' && node !== null ? (node as Catalog)[segment] : undefined,
      catalog
    );

const translationOf = (locale: (typeof LOCALES)[number]): Catalog =>
  localization[locale].translation as Catalog;

const loadHandler = async (): Promise<{ toUiError: (code: string) => UiError }> => {
  const { default: ErrorHandler } = await import('@/services/error/error-handler');
  const handler = new ErrorHandler(createObservability());
  return { toUiError: (code: string) => handler.toUiError({ code, message: code }) };
};

describe('ErrorHandler error map', () => {
  /**
   * The map is a module-level literal, so it is evaluated on import. Loading the module inside the
   * test is what puts those values under an assertion instead of leaving them evaluated before any
   * test starts.
   */
  beforeEach(() => {
    jest.resetModules();
  });

  it('covers every declared error code exactly once', () => {
    expect(ERROR_MAP.map(([code]) => code).sort()).toEqual(Object.values(ERROR_CODES).sort());
  });

  it.each(ERROR_MAP)(
    'presents %s as message key %s and its own retryability',
    async (code, messageKey, _copy, retryable) => {
      const { toUiError } = await loadHandler();

      expect(toUiError(code)).toEqual({ messageKey, retryable });
    }
  );

  it('falls back to the generic retryless message key for an unmapped code', async () => {
    const { toUiError } = await loadHandler();

    expect(toUiError('NOT_A_MAPPED_CODE')).toEqual({ messageKey: FALLBACK_KEY, retryable: false });
  });

  it('marks exactly the transient failures retryable', async () => {
    const { toUiError } = await loadHandler();
    const retryable = ERROR_MAP.filter(([code]) => toUiError(code).retryable).map(([code]) => code);

    expect(retryable).toEqual([
      ERROR_CODES.SERVER_ERROR,
      ERROR_CODES.SERVICE_UNAVAILABLE_ERROR,
      ERROR_CODES.NETWORK_ERROR,
      ERROR_CODES.TIMEOUT,
      ERROR_CODES.RATE_LIMITED,
    ]);
  });

  it.each(ERROR_MAP)('resolves the %s message key %s to its English copy', (_code, key, copy) => {
    expect(resolveKey(translationOf('en'), key)).toBe(copy);
  });

  it('resolves the fallback message key to its English copy', () => {
    expect(resolveKey(translationOf('en'), FALLBACK_KEY)).toBe(
      'Something went wrong. Please try again.'
    );
  });

  it.each(LOCALES)('resolves every message key to a non-empty %s string', (locale) => {
    const catalog = translationOf(locale);
    const keys = [...ERROR_MAP.map(([, key]) => key), FALLBACK_KEY];

    const unresolved = keys.filter((key) => {
      const value = resolveKey(catalog, key);

      return typeof value !== 'string' || value.trim() === '';
    });

    expect(unresolved).toEqual([]);
  });
});
