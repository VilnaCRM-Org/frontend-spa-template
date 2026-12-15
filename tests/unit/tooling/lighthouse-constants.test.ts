// @jest-environment @stryker-mutator/jest-runner/jest-env/node

import path from 'path';

const constantsModulePath = path.resolve(__dirname, '..', '..', '..', 'lighthouse/constants.js');

describe('lighthouse constants', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    jest.resetModules();

    delete process.env.LHCI_TARGET_URL;
    delete process.env.REACT_APP_PROD_CONTAINER_API_URL;
    delete process.env.REACT_APP_PROD_HOST_API_URL;
    delete process.env.PROD_HOST;
    delete process.env.PROD_PORT;
    delete process.env.WEBSITE_DOMAIN;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('expands the base URL into every audited page', () => {
    const { pages } = jest.requireActual<{ pages: string[] }>(constantsModulePath);

    expect(pages).toEqual([
      'http://prod.localhost:3001',
      'http://prod.localhost:3001/forbidden',
      'http://prod.localhost:3001/server-error',
      'http://prod.localhost:3001/example/example-list',
      'http://prod.localhost:3001/privacy-policy',
      'http://prod.localhost:3001/terms-of-use',
      'http://prod.localhost:3001/definitely-not-a-route',
    ]);
  });

  it('drops a trailing slash from the base URL', () => {
    process.env.LHCI_TARGET_URL = 'http://localhost:3001/';
    const { pages } = jest.requireActual<{ pages: string[] }>(constantsModulePath);

    expect(pages[1]).toBe('http://localhost:3001/forbidden');
  });

  it('keeps a base path in front of every audited route', () => {
    process.env.LHCI_TARGET_URL = 'https://example.test/app/';
    const { baseUrl, pages } = jest.requireActual<{ baseUrl: string; pages: string[] }>(
      constantsModulePath
    );

    expect(baseUrl).toBe('https://example.test/app');
    expect(pages[6]).toBe('https://example.test/app/definitely-not-a-route');
  });

  it.each(['/', 'localhost:3001', 'ftp://prod'])('rejects the non-absolute target %s', (target) => {
    process.env.LHCI_TARGET_URL = target;

    expect(() => jest.requireActual(constantsModulePath)).toThrow('absolute http(s) target URL');
  });

  it.each(['https://example.test/?q=1', 'https://example.test/#top', 'http://user:pw@prod:3001'])(
    'rejects the target %s that a route suffix cannot extend',
    (target) => {
      process.env.LHCI_TARGET_URL = target;

      expect(() => jest.requireActual(constantsModulePath)).toThrow(
        'without a query, fragment or credentials'
      );
    }
  );

  it('does not echo a rejected target, which may carry a secret', () => {
    process.env.LHCI_TARGET_URL = 'https://deploy:s3cr3t-token@example.test/?key=abc';

    const failure = ((): unknown => {
      try {
        jest.requireActual(constantsModulePath);
        return undefined;
      } catch (caught: unknown) {
        return caught;
      }
    })();

    expect(failure).toBeInstanceOf(Error);
    expect(String(failure)).toContain('is not echoed');
    expect(String(failure)).not.toMatch(/s3cr3t-token|key=abc|deploy/);
  });
});
