import '../setup';
import { ERROR_CODES, ErrorHandler } from '@/services/error';
import type { ObservabilityService } from '@/services/types/observability/observability';
import type ParsedError from '@/utils/error/types';

const createObservability = (): jest.Mocked<ObservabilityService> => ({
  init: jest.fn(),
  captureError: jest.fn(),
  setUser: jest.fn(),
  clearUser: jest.fn(),
  reportVital: jest.fn(),
});

const observability = createObservability();
const errorHandler = new ErrorHandler(observability);

describe('ErrorHandler Coverage Tests', () => {
  it('maps every declared error code to its own UI error, never the generic fallback', () => {
    const keys = Object.values(ERROR_CODES).map(
      (code) => errorHandler.toUiError({ code, message: code }).messageKey
    );

    expect(keys).not.toContain('errors.generic');
    expect(keys).toHaveLength(15);
  });

  it('should return fallback error for unknown error codes', () => {
    const unknownError: ParsedError = {
      code: 'UNKNOWN_CODE_9999',
      message: 'Unknown error',
      cause: new Error('test'),
    };

    const result = errorHandler.toUiError(unknownError);

    expect(result.messageKey).toBe('errors.generic');
    expect(result.retryable).toBe(false);
  });

  it('should handle error with completely invalid code', () => {
    const invalidError: ParsedError = {
      code: '',
      message: 'Invalid',
      cause: null,
    };

    const result = errorHandler.toUiError(invalidError);

    expect(result.messageKey).toBe('errors.generic');
    expect(result.retryable).toBe(false);
  });

  it('should handle errors with special characters in code', () => {
    const specialError: ParsedError = {
      code: '!@#$%^&*()',
      message: 'Special',
      cause: {},
    };

    const result = errorHandler.toUiError(specialError);

    expect(result.messageKey).toBe('errors.generic');
    expect(result.retryable).toBe(false);
  });

  it('should return mapped error for known error codes', () => {
    const networkError: ParsedError = {
      code: 'NETWORK_ERROR',
      message: 'Network failed',
      cause: new Error('net'),
    };

    const result = errorHandler.toUiError(networkError);

    expect(result).toEqual({ messageKey: 'errors.network', retryable: true });
  });

  afterEach(() => {
    errorHandler.setLogger(undefined);
  });

  it('should call handle method and log error through the configured logger', () => {
    const logger = { error: jest.fn() };
    errorHandler.setLogger(logger);

    const testError = new Error('Test error');
    errorHandler.handle(testError);

    expect(logger.error).toHaveBeenCalledWith('[ErrorHandler]', testError);
  });

  it('should handle different error types in handle method', () => {
    const logger = { error: jest.fn() };
    errorHandler.setLogger(logger);

    errorHandler.handle('string error');
    errorHandler.handle({ custom: 'error' });
    errorHandler.handle(null);

    expect(logger.error).toHaveBeenCalledTimes(3);
  });

  it('should log to console and still capture through observability without a logger', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const error = new Error('No console available');

    try {
      expect(() => errorHandler.handle(error)).not.toThrow();

      expect(consoleError).toHaveBeenCalledWith('[ErrorHandler]', error);
      expect(observability.captureError).toHaveBeenCalledWith(error);
    } finally {
      consoleError.mockRestore();
    }
  });

  it('exposes instance methods for UI-error mapping and error handling', () => {
    const injected = createObservability();
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
    try {
      const handler = new ErrorHandler(injected);
      const parsedError = {
        code: 'NETWORK_ERROR',
        message: 'Network failed',
      };
      const handledError = new Error('instance handle');

      const result = handler.toUiError(parsedError);
      handler.handle(handledError);

      expect(result).toEqual({ messageKey: 'errors.network', retryable: true });
      expect(consoleSpy).toHaveBeenCalledWith('[ErrorHandler]', handledError);
      expect(injected.captureError).toHaveBeenCalledWith(handledError);
      expect(observability.captureError).not.toHaveBeenCalled();
    } finally {
      consoleSpy.mockRestore();
    }
  });
});
