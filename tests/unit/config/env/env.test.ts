describe('env', () => {
  const ORIGINAL_ENV = { ...process.env };

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...ORIGINAL_ENV };
  });

  afterAll(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it('parses, exposes, and freezes a valid environment', async () => {
    process.env.REACT_APP_MOCKOON_URL = 'https://api.example.com';
    process.env.NODE_ENV = 'production';

    const { env } = await import('@/config/env');

    expect(env.isProduction()).toBe(true);
    expect(env.get().mockoonUrl).toBe('https://api.example.com');
    expect(Object.isFrozen(env.get())).toBe(true);
  });

  it('treats a non-production environment as not production', async () => {
    process.env.NODE_ENV = 'test';
    delete process.env.REACT_APP_MOCKOON_URL;

    const { env } = await import('@/config/env');

    expect(env.isProduction()).toBe(false);
    expect(env.get().mockoonUrl).toBeUndefined();
  });

  it('fails fast with an aggregated error when a variable is malformed', async () => {
    process.env.REACT_APP_MOCKOON_URL = 'not-a-url';

    await expect(import('@/config/env')).rejects.toThrow(
      /Invalid environment configuration[\s\S]*mockoonUrl/
    );
  });

  it('lists every offending variable in one aggregated error, not just the first', async () => {
    process.env.REACT_APP_MOCKOON_URL = 'not-a-url';
    process.env.REACT_APP_MAIN_LANGUAGE = 'zz';
    process.env.REACT_APP_REQUEST_TIMEOUT_MS = '-1';

    const error = await import('@/config/env').then(
      () => null,
      (thrown: unknown) => thrown as Error
    );

    expect(error).toBeInstanceOf(Error);
    expect(error?.message).toMatch(/mockoonUrl/);
    expect(error?.message).toMatch(/mainLanguage/);
    expect(error?.message).toMatch(/requestTimeoutMs/);
  });

  it('re-exports the schema through the public barrel', async () => {
    const { EnvSchema } = await import('@/config/env');

    expect(EnvSchema.safeParse({}).success).toBe(true);
    expect(EnvSchema.safeParse({ mockoonUrl: 'not-a-url' }).success).toBe(false);
  });
});
