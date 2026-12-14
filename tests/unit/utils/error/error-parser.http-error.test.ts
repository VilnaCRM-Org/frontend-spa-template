import HttpError from '@/services/https-client/http-error';
import ResponseMessages from '@/services/https-client/response-messages';
import ErrorParser from '@/utils/error/error-parser';

const errorParser = new ErrorParser();

describe('ErrorParser with the HTTP client HttpError', () => {
  it.each<[string, number, string, string]>([
    ['a timeout', 0, ResponseMessages.REQUEST_TIMEOUT, 'TIMEOUT'],
    ['a network failure', 0, ResponseMessages.NETWORK_ERROR, 'NETWORK_ERROR'],
    ['an unauthorized response', 401, 'Unauthorized', 'HTTP_401'],
    ['a forbidden response', 403, 'Forbidden', 'FORBIDDEN'],
    ['a missing resource', 404, 'Not Found', 'NOT_FOUND'],
    ['a rate limit', 429, 'Too Many Requests', 'RATE_LIMITED'],
    ['an unavailable service', 503, 'Service Unavailable', 'SERVICE_UNAVAILABLE_ERROR'],
    ['an internal server error', 500, 'Internal Server Error', 'SERVER_ERROR'],
    ['a gateway timeout', 504, 'Gateway Timeout', 'SERVER_ERROR'],
    ['an unmapped client error', 418, "I'm a teapot", 'HTTP_418'],
  ])('maps %s (status %i) to %s', (_label, status, message, code) => {
    const error = new HttpError({ status, message });

    expect(errorParser.parseHttpError(error)).toEqual({ code, message, cause: error });
  });

  it('classifies an HttpError before the generic Error matcher', () => {
    const error = new HttpError({ status: 503, message: 'Service Unavailable' });

    expect(errorParser.parseHttpError(error).code).not.toBe('JS_ERROR');
  });
});
