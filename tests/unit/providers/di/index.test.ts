import useServiceBarrelDefault, { useService } from '@/providers/di';
import useServiceModule from '@/providers/di/use-service';

describe('@/providers/di public API', () => {
  it('re-exports the useService bridge as both its named and its default export', () => {
    expect(useService).toBe(useServiceModule);
    expect(useServiceBarrelDefault).toBe(useServiceModule);
  });
});
