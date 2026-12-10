import {
  ApiError,
  ApiErrorCodes,
  AuthenticationError,
  ConflictError,
  ValidationError,
} from '@/lib/api-errors';

describe('typed API errors', () => {
  it('carries the code, status and cause it was built with', () => {
    const cause = new Error('socket closed');
    const error = new ApiError({ message: 'Upstream failed', code: 'X', status: 502, cause });

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('ApiError');
    expect(error.message).toBe('Upstream failed');
    expect(error.code).toBe('X');
    expect(error.status).toBe(502);
    expect(error.cause).toBe(cause);
  });

  it('builds without a stack capture where the runtime offers none', () => {
    const { captureStackTrace } = Error;
    Object.defineProperty(Error, 'captureStackTrace', { value: undefined, configurable: true });

    try {
      expect(new ApiError({ message: 'm', code: 'c' }).code).toBe('c');
    } finally {
      Object.defineProperty(Error, 'captureStackTrace', {
        value: captureStackTrace,
        configurable: true,
      });
    }
  });

  it('defaults an authentication error to a 401 with the auth code', () => {
    const error = new AuthenticationError();

    expect(error).toBeInstanceOf(ApiError);
    expect(error.name).toBe('AuthenticationError');
    expect(error.message).toBe('Invalid credentials');
    expect(error.code).toBe(ApiErrorCodes.AUTH);
    expect(error.status).toBe(401);
    expect(new AuthenticationError('Session expired').message).toBe('Session expired');
  });

  it('defaults a conflict error to a 409 and keeps the conflicting field', () => {
    const error = new ConflictError();

    expect(error.name).toBe('ConflictError');
    expect(error.message).toBe('Resource already exists');
    expect(error.code).toBe(ApiErrorCodes.CONFLICT);
    expect(error.status).toBe(409);
    expect(error.field).toBeUndefined();
    expect(new ConflictError('Taken', 'email').field).toBe('email');
  });

  it('defaults a validation error to a 400 and honours the given options', () => {
    const error = new ValidationError();
    const cause = new Error('schema');
    const custom = new ValidationError({ message: 'Bad input', status: 422, cause });

    expect(error.name).toBe('ValidationError');
    expect(error.message).toBe('Invalid data provided');
    expect(error.code).toBe(ApiErrorCodes.VALIDATION);
    expect(error.status).toBe(400);
    expect(custom.message).toBe('Bad input');
    expect(custom.status).toBe(422);
    expect(custom.cause).toBe(cause);
  });
});
