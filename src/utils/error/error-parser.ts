import { injectable } from 'tsyringe';

import { ApiError } from '@/lib/api-errors';
import HttpError from '@/services/https-client/http-error';
import ResponseMessages from '@/services/https-client/response-messages';
import type ParsedError from '@/utils/error/types';
import type { Matcher } from '@/utils/types/error/error-parser';

const UNKNOWN_ERROR: Omit<ParsedError, 'cause'> = {
  code: 'UNKNOWN_ERROR',
  message: 'An unknown error occurred',
};

const HTTP_STATUS_CODES: Readonly<Record<number, string>> = {
  401: 'HTTP_401',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  408: 'TIMEOUT',
  429: 'RATE_LIMITED',
  503: 'SERVICE_UNAVAILABLE_ERROR',
};

@injectable()
export default class ErrorParser {
  private readonly matchers: Matcher[];

  constructor() {
    this.matchers = [
      {
        match: (error): boolean => error instanceof HttpError,
        parse: (error): ParsedError => {
          const httpError = error as HttpError;
          return {
            code: this.httpErrorCode(httpError),
            message: httpError.message,
            cause: httpError,
          };
        },
      },
      {
        match: (error): boolean => typeof Response !== 'undefined' && error instanceof Response,
        parse: (error): ParsedError => {
          const response = error as Response;
          return {
            code: `HTTP_${response.status}`,
            message: `HTTP error ${response.status}`,
            cause: response,
          };
        },
      },
      {
        match: (error): boolean => error instanceof Error,
        parse: (error): ParsedError => {
          const jsError = error as Error;
          const plainCode = jsError.name === 'AbortError' ? 'CANCELLED' : 'JS_ERROR';
          const code = jsError instanceof ApiError ? jsError.code : plainCode;
          return { code, message: jsError.message, cause: jsError };
        },
      },
    ];
  }

  public parseHttpError(error: unknown): ParsedError {
    return this.parse(error);
  }

  private httpErrorCode({ status, message }: HttpError): string {
    if (status === 0) {
      return message === ResponseMessages.REQUEST_TIMEOUT ? 'TIMEOUT' : 'NETWORK_ERROR';
    }
    return HTTP_STATUS_CODES[status] ?? (status >= 500 ? 'SERVER_ERROR' : `HTTP_${status}`);
  }

  private parse(error: unknown): ParsedError {
    const matched = this.matchers.find((matcher) => matcher.match(error));
    return matched ? matched.parse(error) : { ...UNKNOWN_ERROR, cause: error };
  }
}
