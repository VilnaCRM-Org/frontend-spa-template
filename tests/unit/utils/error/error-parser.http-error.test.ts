import ResponseMessages from '@/services/https-client/response-messages';

import loadIsolated from '../isolated-module';

type Loaded = {
  HttpError: typeof import('@/services/https-client/http-error').default;
  ErrorParser: typeof import('@/utils/error/error-parser').default;
};

const loadParser = (): Promise<Loaded> =>
  loadIsolated(async () => ({
    HttpError: (await import('@/services/https-client/http-error')).default,
    ErrorParser: (await import('@/utils/error/error-parser')).default,
  }));

describe('ErrorParser with the HTTP client HttpError', () => {
  it.each<[string, number, string, string]>([
    ['a timeout', 0, ResponseMessages.REQUEST_TIMEOUT, 'TIMEOUT'],
    ['a network failure', 0, ResponseMessages.NETWORK_ERROR, 'NETWORK_ERROR'],
    ['an unauthorized response', 401, 'Unauthorized', 'HTTP_401'],
    ['a forbidden response', 403, 'Forbidden', 'FORBIDDEN'],
    ['a missing resource', 404, 'Not Found', 'NOT_FOUND'],
    ['a request timeout response', 408, 'Request Timeout', 'TIMEOUT'],
    ['a rate limit', 429, 'Too Many Requests', 'RATE_LIMITED'],
    ['an unavailable service', 503, 'Service Unavailable', 'SERVICE_UNAVAILABLE_ERROR'],
    ['an internal server error', 500, 'Internal Server Error', 'SERVER_ERROR'],
    ['a gateway timeout', 504, 'Gateway Timeout', 'SERVER_ERROR'],
    ['an unmapped client error', 418, "I'm a teapot", 'HTTP_418'],
  ])('maps %s (status %i) to %s', async (_label, status, message, code) => {
    const { HttpError, ErrorParser } = await loadParser();
    const error = new HttpError({ status, message });

    expect(new ErrorParser().parseHttpError(error)).toEqual({ code, message, cause: error });
  });

  it('maps a caller abort to CANCELLED and any other Error to JS_ERROR', async () => {
    const { ErrorParser } = await loadParser();
    const abort = Object.assign(new Error('The operation was aborted'), { name: 'AbortError' });
    const failure = new Error('The operation was aborted');

    expect(new ErrorParser().parseHttpError(abort)).toEqual({
      code: 'CANCELLED',
      message: 'The operation was aborted',
      cause: abort,
    });
    expect(new ErrorParser().parseHttpError(failure).code).toBe('JS_ERROR');
  });

  it('classifies an HttpError before the generic Error matcher', async () => {
    const { HttpError, ErrorParser } = await loadParser();
    const error = new HttpError({ status: 503, message: 'Service Unavailable' });

    expect(new ErrorParser().parseHttpError(error).code).not.toBe('JS_ERROR');
  });
});
