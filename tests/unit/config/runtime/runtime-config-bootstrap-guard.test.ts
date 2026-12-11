import loadIsolated from '@tests/unit/utils/isolated-module';

type Guard = (typeof import('@/config/runtime/runtime-config-bootstrap-guard'))['default'];
type Source = (typeof import('@/config/runtime/app-config-source'))['default'];
type Core = (typeof import('@/services/observability/observability-core'))['default'];

interface LoadedGuard {
  guard: Guard;
  source: Source;
  core: Core;
}

const loadGuard = (): Promise<LoadedGuard> =>
  loadIsolated(async () => ({
    guard: (await import('@/config/runtime/runtime-config-bootstrap-guard')).default,
    source: (await import('@/config/runtime/app-config-source')).default,
    core: (await import('@/services/observability/observability-core')).default,
  }));

describe('runtimeConfigBootstrapGuard', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('offers a fatal reload recovery with the bootstrap message', async () => {
    const { guard } = await loadGuard();

    expect(guard.recovery).toEqual({
      recoverable: true,
      strategy: 'reload',
      messageKey: 'error_boundary.bootstrap',
      severity: 'fatal',
    });
  });

  it('reports nothing and returns no error when the runtime configuration loads', async () => {
    const { guard, source, core } = await loadGuard();
    const load = jest.spyOn(source, 'load').mockImplementation(() => undefined);
    const report = jest.spyOn(core, 'report').mockImplementation(() => undefined);

    expect(guard.check()).toBeUndefined();
    expect(load).toHaveBeenCalledTimes(1);
    expect(report).not.toHaveBeenCalled();
  });

  it('reports and returns the error a malformed runtime configuration throws', async () => {
    const { guard, source, core } = await loadGuard();
    const malformed = new Error('The runtime configuration block is not valid JSON');
    jest.spyOn(source, 'load').mockImplementation(() => {
      throw malformed;
    });
    const report = jest.spyOn(core, 'report').mockImplementation(() => undefined);

    expect(guard.check()).toBe(malformed);
    expect(report).toHaveBeenCalledTimes(1);
    expect(report).toHaveBeenCalledWith(malformed, { source: 'bootstrap:runtime-config' });
  });

  it('wraps a thrown non-error value in an error carrying its text', async () => {
    const { guard, source, core } = await loadGuard();
    jest.spyOn(source, 'load').mockImplementation(() => {
      throw 'config block missing';
    });
    const report = jest.spyOn(core, 'report').mockImplementation(() => undefined);

    const error = guard.check();

    expect(error).toBeInstanceOf(Error);
    expect(error?.message).toBe('config block missing');
    expect(report).toHaveBeenCalledWith(error, { source: 'bootstrap:runtime-config' });
  });
});
