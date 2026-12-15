import observabilityCore from '@/services/observability/observability-core';
import { SecurityEventCore } from '@/services/security-events/security-event-core';
import SecurityEventSignal from '@/services/security-events/security-event-signal';

describe('SecurityEventCore', () => {
  let report: jest.SpyInstance;

  beforeEach(() => {
    report = jest.spyOn(observabilityCore, 'report').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const lastCall = (): [SecurityEventSignal, Record<string, unknown>] =>
    report.mock.calls.at(-1) as [SecurityEventSignal, Record<string, unknown>];

  it('emits a transport event for an unauthorized response status', () => {
    new SecurityEventCore().unauthorizedResponse(403);

    expect(lastCall()[1]).toEqual({
      event: 'unauthorized_response',
      category: 'transport',
      reason: 'http_403',
      severity: 'warning',
    });
  });

  it('emits a render event for an error-boundary catch', () => {
    new SecurityEventCore().boundaryCatch('auth');

    expect(lastCall()[1]).toEqual({
      event: 'error_boundary_catch',
      category: 'render',
      reason: 'auth',
      severity: 'warning',
    });
  });
});
