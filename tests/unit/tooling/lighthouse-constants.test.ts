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
      'http://prod:3001',
      'http://prod:3001/forbidden',
      'http://prod:3001/server-error',
      'http://prod:3001/definitely-not-a-route',
    ]);
  });

  it('drops a trailing slash from the base URL', () => {
    process.env.LHCI_TARGET_URL = 'http://localhost:3001/';
    const { pages } = jest.requireActual<{ pages: string[] }>(constantsModulePath);

    expect(pages[1]).toBe('http://localhost:3001/forbidden');
  });

  it.each(['/', 'localhost:3001', 'ftp://prod'])('rejects the non-absolute target %s', (target) => {
    process.env.LHCI_TARGET_URL = target;

    expect(() => jest.requireActual(constantsModulePath)).toThrow('absolute http(s) target URL');
  });
});
