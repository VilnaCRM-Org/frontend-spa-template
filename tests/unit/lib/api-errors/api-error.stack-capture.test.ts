import ApiError from '@/lib/api-errors/api-error';
import ConflictError from '@/lib/api-errors/conflict-error';
import { buildToken } from '@tests/builders';

describe('ApiError stack capture', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('trims the constructor frames off the stack through captureStackTrace', () => {
    const captureStackTrace = jest.spyOn(Error, 'captureStackTrace');

    const error = new ApiError({ message: buildToken(), code: buildToken() });

    expect(captureStackTrace).toHaveBeenCalledTimes(1);
    expect(captureStackTrace).toHaveBeenCalledWith(error, ApiError);
  });

  it('hands captureStackTrace the concrete subclass constructor', () => {
    const captureStackTrace = jest.spyOn(Error, 'captureStackTrace');

    const error = new ConflictError();

    expect(captureStackTrace).toHaveBeenCalledWith(error, ConflictError);
  });

  it('leaves no ApiError constructor frame on top of the stack', () => {
    const error = new ApiError({ message: buildToken(), code: buildToken() });

    const [, topFrame] = (error.stack ?? '').split('\n');

    expect(topFrame).toBeDefined();
    expect(topFrame).not.toContain('new ApiError');
    expect(topFrame).not.toContain('api-error.ts');
  });
});
