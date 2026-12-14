import { inject, injectable } from 'tsyringe';

import ERROR_CODES from '@/services/error/error-codes';
import OBSERVABILITY_TOKENS from '@/services/observability/tokens';
import type { ErrorCode } from '@/services/types/error/error-codes';
import type { ErrorLogger, UiError } from '@/services/types/error/error-handler';
import type { ObservabilityService } from '@/services/types/observability/observability';
import type ParsedError from '@/utils/error/types';

const errorMap: Record<ErrorCode, UiError> = {
  [ERROR_CODES.HTTP_401]: {
    messageKey: 'errors.unauthorized',
    retryable: false,
  },
  [ERROR_CODES.HTTP_500]: {
    messageKey: 'errors.server',
    retryable: false,
  },
  [ERROR_CODES.JS_ERROR]: { messageKey: 'errors.client', retryable: false },
  [ERROR_CODES.UNKNOWN_ERROR]: { messageKey: 'errors.unknown', retryable: false },
  AUTHENTICATION_ERROR: {
    messageKey: 'errors.authentication',
    retryable: false,
  },
  VALIDATION_ERROR: {
    messageKey: 'errors.validation',
    retryable: false,
  },
  CONFLICT_ERROR: {
    messageKey: 'errors.conflict',
    retryable: false,
  },
  SERVER_ERROR: {
    messageKey: 'errors.server',
    retryable: true,
  },
  SERVICE_UNAVAILABLE_ERROR: {
    messageKey: 'errors.service_unavailable',
    retryable: true,
  },
  NETWORK_ERROR: {
    messageKey: 'errors.network',
    retryable: true,
  },
  FORBIDDEN: {
    messageKey: 'errors.forbidden',
    retryable: false,
  },
  NOT_FOUND: {
    messageKey: 'errors.not_found',
    retryable: false,
  },
  TIMEOUT: {
    messageKey: 'errors.timeout',
    retryable: true,
  },
  RATE_LIMITED: {
    messageKey: 'errors.rate_limited',
    retryable: true,
  },
  CANCELLED: {
    messageKey: 'errors.cancelled',
    retryable: false,
  },
};

@injectable()
export default class ErrorHandler {
  private logger: ErrorLogger = console;

  constructor(
    @inject(OBSERVABILITY_TOKENS.ObservabilityService)
    private readonly observability: ObservabilityService
  ) {}

  public setLogger(logger?: ErrorLogger): void {
    this.logger = logger ?? console;
  }

  public toUiError(error: ParsedError): UiError {
    return (
      errorMap[error.code as ErrorCode] ?? {
        messageKey: 'errors.generic',
        retryable: false,
      }
    );
  }

  public handle(error: unknown): void {
    this.logger.error('[ErrorHandler]', error);
    this.observability.captureError(error);
  }
}
