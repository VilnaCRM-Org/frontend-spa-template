import * as barrel from '@/services/error';
import ERROR_CODES from '@/services/error/error-codes';
import ErrorHandler from '@/services/error/error-handler';

describe('services/error barrel', () => {
  it('re-exports the handler and the error codes', () => {
    expect(barrel.ErrorHandler).toBe(ErrorHandler);
    expect(barrel.ERROR_CODES).toBe(ERROR_CODES);
  });
});
