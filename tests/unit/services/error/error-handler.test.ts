import { ERROR_CODES } from '@/services/error/error-codes';
import { ErrorHandler } from '@/services/error/error-handler';
import type { UiError } from '@/services/types/error/error-handler';
import type { ObservabilityService } from '@/services/types/observability/observability';
import ParsedError from '@/utils/error/types';

const createObservability = (): jest.Mocked<ObservabilityService> => ({
  init: jest.fn(),
  captureError: jest.fn(),
  setUser: jest.fn(),
  clearUser: jest.fn(),
  reportVital: jest.fn(),
});

const observability = createObservability();
const errorHandler = new ErrorHandler(observability);

describe('ErrorHandler', () => {
  describe('toUiError', () => {
    describe('recognized error codes', () => {
      it.each([
        [ERROR_CODES.HTTP_401, 'errors.unauthorized', false],
        [ERROR_CODES.HTTP_500, 'errors.server', false],
        [ERROR_CODES.JS_ERROR, 'errors.client', false],
        [ERROR_CODES.UNKNOWN_ERROR, 'errors.unknown', false],
        [ERROR_CODES.SERVICE_UNAVAILABLE_ERROR, 'errors.service_unavailable', true],
      ])('maps %s to the %s message key', (code, messageKey, retryable) => {
        const error: ParsedError = { code, message: code };

        expect(errorHandler.toUiError(error)).toEqual({ messageKey, retryable });
      });
    });

    describe('unrecognized error codes', () => {
      it.each(['SOME_RANDOM_CODE', '', 'HTTP_404', 'HTTP_400', 'ERROR@#$%', 'http_401'])(
        'maps %p to the generic retryless message key',
        (code) => {
          const error: ParsedError = { code, message: 'Some error' };

          expect(errorHandler.toUiError(error)).toEqual({
            messageKey: 'errors.generic',
            retryable: false,
          });
        }
      );

      it('no longer recognizes the removed AUTH_INVALID code', () => {
        const error: ParsedError = { code: 'AUTH_INVALID', message: 'Authentication failed' };

        expect(errorHandler.toUiError(error)).toEqual({
          messageKey: 'errors.generic',
          retryable: false,
        });
      });
    });

    describe('message independence', () => {
      it.each(['A'.repeat(10000), '', 'Помилка сервера'])(
        'ignores the parsed message %#',
        (message) => {
          const error: ParsedError = { code: ERROR_CODES.HTTP_500, message };

          expect(errorHandler.toUiError(error).messageKey).toBe('errors.server');
        }
      );

      it.each([new Error('Original error'), { status: 401 }, 'string cause'])(
        'ignores the cause %#',
        (cause) => {
          const error: ParsedError = { code: ERROR_CODES.HTTP_401, message: 'x', cause };

          expect(errorHandler.toUiError(error)).toEqual({
            messageKey: 'errors.unauthorized',
            retryable: false,
          });
        }
      );
    });

    describe('consistency', () => {
      it('returns the same result for the same error code', () => {
        const error: ParsedError = { code: ERROR_CODES.HTTP_401, message: 'Unauthorized' };

        const results = Array.from({ length: 10 }, () => errorHandler.toUiError(error));

        results.forEach((result) => {
          expect(result).toEqual({ messageKey: 'errors.unauthorized', retryable: false });
        });
      });

      it('returns a UiError carrying a message key rather than display copy', () => {
        const error: ParsedError = { code: ERROR_CODES.HTTP_401, message: 'Unauthorized' };

        const result: UiError = errorHandler.toUiError(error);

        expect(Object.keys(result).sort()).toEqual(['messageKey', 'retryable']);
      });
    });
  });

  describe('handle', () => {
    let logger: { error: jest.Mock };

    beforeEach(() => {
      logger = { error: jest.fn() };
      errorHandler.setLogger(undefined);
    });

    afterEach(() => {
      errorHandler.setLogger(undefined);
    });

    it('logs errors through the configured logger', () => {
      const error = new Error('Test error');
      errorHandler.setLogger(logger);
      errorHandler.handle(error);

      expect(logger.error).toHaveBeenCalledWith('[ErrorHandler]', error);
    });

    it('logs unknown error types through the configured logger', () => {
      const unknownError = { message: 'Unknown error' };
      errorHandler.setLogger(logger);
      errorHandler.handle(unknownError);

      expect(logger.error).toHaveBeenCalledWith('[ErrorHandler]', unknownError);
    });

    it('logs string errors through the configured logger', () => {
      const stringError = 'String error';
      errorHandler.setLogger(logger);
      errorHandler.handle(stringError);

      expect(logger.error).toHaveBeenCalledWith('[ErrorHandler]', stringError);
    });

    it('logs null errors through the configured logger', () => {
      errorHandler.setLogger(logger);
      errorHandler.handle(null);

      expect(logger.error).toHaveBeenCalledWith('[ErrorHandler]', null);
    });

    it('logs undefined errors through the configured logger', () => {
      errorHandler.setLogger(logger);
      errorHandler.handle(undefined);

      expect(logger.error).toHaveBeenCalledWith('[ErrorHandler]', undefined);
    });

    it('logs number errors through the configured logger', () => {
      errorHandler.setLogger(logger);
      errorHandler.handle(42);

      expect(logger.error).toHaveBeenCalledWith('[ErrorHandler]', 42);
    });

    it('logs boolean errors through the configured logger', () => {
      errorHandler.setLogger(logger);
      errorHandler.handle(false);

      expect(logger.error).toHaveBeenCalledWith('[ErrorHandler]', false);
    });

    it('logs array errors through the configured logger', () => {
      const arrayError = ['error1', 'error2'];
      errorHandler.setLogger(logger);
      errorHandler.handle(arrayError);

      expect(logger.error).toHaveBeenCalledWith('[ErrorHandler]', arrayError);
    });

    it('falls back to console when no logger is configured', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const error = new Error('No console');

      expect(() => errorHandler.handle(error)).not.toThrow();
      expect(consoleSpy).toHaveBeenCalledWith('[ErrorHandler]', error);
      expect(logger.error).not.toHaveBeenCalled();
      expect(observability.captureError).toHaveBeenCalledWith(error);

      consoleSpy.mockRestore();
    });

    it('forwards handled errors to the injected observability service', () => {
      const injected = createObservability();
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const handler = new ErrorHandler(injected);
      const error = new Error('captured');

      handler.handle(error);

      expect(injected.captureError).toHaveBeenCalledWith(error);
      consoleSpy.mockRestore();
    });

    it('captures through the collaborator it was constructed with, not another instance', () => {
      const injected = createObservability();
      const other = createObservability();
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const handler = new ErrorHandler(injected);
      const error = new Error('routed');

      handler.handle(error);

      expect(injected.captureError).toHaveBeenCalledTimes(1);
      expect(other.captureError).not.toHaveBeenCalled();
      expect(observability.captureError).not.toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it('captures the error after logging it', () => {
      const injected = createObservability();
      const order: string[] = [];
      const handler = new ErrorHandler(injected);
      const error = new Error('ordered');

      handler.setLogger({
        error: () => {
          order.push('log');
        },
      });
      injected.captureError.mockImplementation(() => {
        order.push('capture');
      });

      handler.handle(error);

      expect(order).toEqual(['log', 'capture']);
    });
  });

  describe('instance methods', () => {
    it('maps on the instance it is called on', () => {
      const handler = new ErrorHandler(createObservability());
      const error: ParsedError = {
        code: ERROR_CODES.FORBIDDEN,
        message: 'Forbidden',
      };

      expect(handler.toUiError(error)).toEqual({
        messageKey: 'errors.forbidden',
        retryable: false,
      });
    });

    it('should delegate handle to static implementation', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      try {
        const handler = new ErrorHandler(createObservability());
        const error = new Error('instance test');

        handler.handle(error);

        expect(consoleErrorSpy).toHaveBeenCalledWith('[ErrorHandler]', error);
      } finally {
        consoleErrorSpy.mockRestore();
      }
    });
  });
});
