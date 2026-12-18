import rawEnv from '@/config/env/raw-env';

describe('rawEnv', () => {
  const ORIGINAL_ENV = { ...process.env };

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  describe('mainLanguage', () => {
    it('trims the configured main language', () => {
      process.env.REACT_APP_MAIN_LANGUAGE = '  uk  ';
      expect(rawEnv.mainLanguage()).toBe('uk');
    });

    it('falls back to en for a blank or missing main language', () => {
      process.env.REACT_APP_MAIN_LANGUAGE = '   ';
      expect(rawEnv.mainLanguage()).toBe('en');

      delete process.env.REACT_APP_MAIN_LANGUAGE;
      expect(rawEnv.mainLanguage()).toBe('en');
    });
  });

  describe.each([
    ['nodeEnv', 'NODE_ENV'],
    ['release', 'REACT_APP_RELEASE'],
    ['sentryDsn', 'REACT_APP_SENTRY_DSN'],
    ['sentryEnvironment', 'REACT_APP_SENTRY_ENVIRONMENT'],
  ] as const)('%s', (method, variable) => {
    it(`trims ${variable}`, () => {
      process.env = { ...ORIGINAL_ENV, [variable]: '  probe  ' };

      expect(rawEnv[method]()).toBe('probe');
    });

    it(`reports a blank ${variable} as undefined`, () => {
      process.env = { ...ORIGINAL_ENV, [variable]: '   ' };

      expect(rawEnv[method]()).toBeUndefined();
    });
  });

  describe('requestTimeoutMs', () => {
    it('trims the configured request timeout', () => {
      process.env.REACT_APP_REQUEST_TIMEOUT_MS = '  2500  ';

      expect(rawEnv.requestTimeoutMs()).toBe('2500');
    });

    it('reports the request timeout as undefined when blank or missing', () => {
      process.env.REACT_APP_REQUEST_TIMEOUT_MS = '   ';
      expect(rawEnv.requestTimeoutMs()).toBeUndefined();

      delete process.env.REACT_APP_REQUEST_TIMEOUT_MS;
      expect(rawEnv.requestTimeoutMs()).toBeUndefined();
    });
  });

  describe('snapshot', () => {
    it('shapes every configuration variable into a single object', () => {
      process.env.NODE_ENV = 'test';
      process.env.REACT_APP_MOCKOON_URL = 'http://localhost:8080';
      process.env.REACT_APP_MAIN_LANGUAGE = 'uk';
      process.env.REACT_APP_FALLBACK_LANGUAGE = 'en';
      process.env.REACT_APP_RELEASE = 'v1.2.3';
      process.env.REACT_APP_SENTRY_DSN = 'https://key@sentry.io/1';
      process.env.REACT_APP_SENTRY_ENVIRONMENT = 'staging';
      process.env.REACT_APP_REQUEST_TIMEOUT_MS = '2500';

      expect(rawEnv.snapshot()).toEqual({
        nodeEnv: 'test',
        mockoonUrl: 'http://localhost:8080',
        mainLanguage: 'uk',
        fallbackLanguage: 'en',
        release: 'v1.2.3',
        sentryDsn: 'https://key@sentry.io/1',
        sentryEnvironment: 'staging',
        requestTimeoutMs: '2500',
      });
    });
  });
});
