import '../setup';

import { buildHttpUrl } from '@tests/builders';

import server from './server';

describe('integration msw server', () => {
  afterEach(() => server.resetHandlers());

  it('fails a request no handler answers instead of reaching the network', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(fetch(buildHttpUrl('/api/unhandled'))).rejects.toThrow();

    expect(consoleError).toHaveBeenCalledWith(
      expect.stringContaining('intercepted a request without a matching request handler')
    );
  });
});
