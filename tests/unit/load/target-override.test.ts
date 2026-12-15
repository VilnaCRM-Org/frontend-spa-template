import fs from 'fs';
import path from 'path';

jest.mock('k6', () => ({ check: jest.fn() }), { virtual: true });

type K6Globals = { __ENV: Record<string, string | undefined>; open: (file: string) => string };

const k6 = globalThis as unknown as K6Globals;
const configPath = path.resolve(__dirname, '../../load/config.json.dist');
const configSource = fs.readFileSync(configPath, 'utf8');
const committedConfig = JSON.parse(configSource) as { endpoints: Record<string, object> };
const apiConfigSource = JSON.stringify({
  ...committedConfig,
  endpoints: { ...committedConfig.endpoints, api: { host: 'mockoon', port: '8080' } },
});

const tlsSkippedFor = async (env: Record<string, string | undefined>): Promise<boolean> => {
  k6.__ENV = env;
  k6.open = (file: string): string => {
    if (file === 'config.json') throw new Error('absent');
    return apiConfigSource;
  };
  jest.resetModules();
  const { default: Utils } = (await import('../../load/utils/utils.js')) as {
    default: new (endpoint?: string) => object;
  };
  const { default: ScenarioUtils } = (await import('../../load/utils/scenario-utils.js')) as {
    default: new (
      utils: object,
      scenario: string
    ) => { getOptions(): { insecureSkipTLSVerify: boolean } };
  };
  return new ScenarioUtils(new Utils('homepage'), 'homepage').getOptions().insecureSkipTLSVerify;
};

const baseUrlOf = async (
  endpoint: string,
  env: Record<string, string | undefined>
): Promise<string> => {
  k6.__ENV = env;
  k6.open = (file: string): string => {
    if (file === 'config.json') throw new Error('absent');
    return apiConfigSource;
  };
  jest.resetModules();
  const { default: Utils } = (await import('../../load/utils/utils.js')) as {
    default: new (endpoint?: string) => { getBaseUrl(): string };
  };
  return new Utils(endpoint).getBaseUrl();
};

describe('k6 target override (issue #148)', () => {
  it('keeps the config hosts when nothing is overridden', async () => {
    expect(await baseUrlOf('homepage', {})).toBe('http://prod:3001');
    expect(await baseUrlOf('api', {})).toBe('http://mockoon:8080');
  });

  it('repoints an endpoint that inherits the top-level host through LOAD_TARGET_URL', async () => {
    expect(
      await baseUrlOf('homepage', { LOAD_TARGET_URL: 'https://staging.vilnacrm.example/' })
    ).toBe('https://staging.vilnacrm.example');
  });

  it('never repoints an endpoint with its own host through the generic variable', async () => {
    expect(await baseUrlOf('api', { LOAD_TARGET_URL: 'https://staging.vilnacrm.example' })).toBe(
      'http://mockoon:8080'
    );
  });

  it('repoints an endpoint through its own LOAD_TARGET_URL_<ENDPOINT> variable', async () => {
    expect(
      await baseUrlOf('api', {
        LOAD_TARGET_URL: 'https://staging.vilnacrm.example',
        LOAD_TARGET_URL_API: 'https://api-staging.vilnacrm.example',
      })
    ).toBe('https://api-staging.vilnacrm.example');
  });

  it('treats an empty override as unset', async () => {
    expect(await baseUrlOf('homepage', { LOAD_TARGET_URL: '   ' })).toBe('http://prod:3001');
  });

  it('accepts an origin with a path prefix and a port', async () => {
    expect(await baseUrlOf('homepage', { LOAD_TARGET_URL: 'https://10.0.0.5:8080/crm/' })).toBe(
      'https://10.0.0.5:8080/crm'
    );
  });

  it.each(['http://localhost:3001', 'http://127.0.0.1:3001', 'http://prod:3001/app'])(
    'keeps plain http for the local or container target %s',
    async (value) => {
      expect(await baseUrlOf('homepage', { LOAD_TARGET_URL: value })).toBe(value);
    }
  );

  it.each(['http://staging.vilnacrm.example', 'http://10.0.0.5:8080'])(
    'refuses plain http for the remote target %s, which would carry credentials in cleartext',
    async (value) => {
      await expect(baseUrlOf('api', { LOAD_TARGET_URL_API: value })).rejects.toThrow(
        'LOAD_TARGET_URL_API must use https for a remote target'
      );
    }
  );

  it.each([
    'staging.vilnacrm.example',
    'ftp://files.example',
    'not a url',
    'https://staging.vilnacrm.example/path with space',
    'https://staging.vilnacrm.example/?q=1',
    'https://staging.vilnacrm.example/#fragment',
    'https://user:pass@staging.vilnacrm.example',
    'https://staging.vilnacrm.example/a b',
  ])('aborts on the malformed target %p', async (value) => {
    const reason = 'must be an absolute http(s) origin with an optional path';
    const message = `${reason}, got "${value}"`;

    await expect(baseUrlOf('homepage', { LOAD_TARGET_URL: value })).rejects.toThrow(
      `LOAD_TARGET_URL ${message}`
    );
  });

  it('names the endpoint-specific variable in its own error', async () => {
    await expect(baseUrlOf('api', { LOAD_TARGET_URL_API: 'nope' })).rejects.toThrow(
      'LOAD_TARGET_URL_API must be an absolute http(s) origin with an optional path'
    );
  });
});

describe('k6 budgets are calibrated and documented (issue #148)', () => {
  const config = JSON.parse(configSource) as {
    endpoints: Record<
      string,
      Record<string, { threshold?: number }> & {
        thresholds?: { errorRate: Record<string, number>; checkPassRate: Record<string, number> };
      }
    >;
  };
  const usage = fs.readFileSync(path.resolve(__dirname, '../../load/usage.md'), 'utf8');

  it.each([
    ['homepage', 'smoke', 1000],
    ['homepage', 'average', 1500],
    ['homepage', 'stress', 3000],
    ['homepage', 'spike', 5000],
    ['errorPages', 'smoke', 1000],
    ['errorPages', 'average', 1500],
    ['errorPages', 'stress', 3000],
    ['errorPages', 'spike', 5000],
  ])('%s %s keeps its p(99) budget at %d ms', (endpoint, scenario, budget) => {
    expect(config.endpoints[endpoint]?.[scenario]?.threshold).toBe(budget);
    expect(usage).toMatch(new RegExp(`\\| ${endpoint}\\s+\\| ${scenario}\\s+\\|`));
    expect(usage).toContain(`${String(budget).replace(/(\d)(\d{3})$/, '$1 $2')} ms`);
  });

  it('keeps the gate scenarios at a near-zero failure tolerance', async () => {
    const { default: ThresholdsBuilder } =
      (await import('../../load/utils/thresholds-builder.js')) as {
        default: new () => {
          addThreshold(testType: string, config: { threshold: number }): unknown;
          build(): Record<string, string[]>;
        };
      };
    const builder = new ThresholdsBuilder();
    builder.addThreshold('smoke', { threshold: 1000 });
    builder.addThreshold('average', { threshold: 1500 });
    const thresholds = builder.build();

    expect(thresholds['http_req_failed{scenario:smoke}']).toEqual(['rate<=0']);
    expect(thresholds['http_req_failed{scenario:average}']).toEqual(['rate<=0.01']);
    expect(thresholds['checks{scenario:smoke}']).toEqual(['rate>=0.99']);
    expect(thresholds['checks{scenario:average}']).toEqual(['rate>=0.99']);
  });

  it.each([
    ['the local prod container', {}, true],
    ['a localhost override', { LOAD_TARGET_URL: 'http://localhost:3001' }, true],
    ['a local https override', { LOAD_TARGET_URL: 'https://localhost:3001' }, true],
    ['a loopback IPv4 https override', { LOAD_TARGET_URL: 'https://127.0.0.1:3001' }, true],
    ['a host that only starts with 127.', { LOAD_TARGET_URL: 'https://127.example.com' }, false],
    ['a remote https override', { LOAD_TARGET_URL: 'https://staging.vilnacrm.example' }, false],
  ])('skips TLS verification only for local hosts: %s', async (_name, env, skipped) => {
    expect(await tlsSkippedFor(env)).toBe(skipped);
  });

  it('passes the target overrides through the k6 compose service', () => {
    const compose = fs.readFileSync(
      path.resolve(__dirname, '../../../docker-compose.test.yml'),
      'utf8'
    );

    expect(compose).toContain('- LOAD_TARGET_URL=${LOAD_TARGET_URL-}');
    expect(usage).toContain('LOAD_TARGET_URL=https://');
  });
});
