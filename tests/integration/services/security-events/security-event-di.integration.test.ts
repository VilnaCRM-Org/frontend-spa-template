import 'reflect-metadata';

import container from '@/config/dependency-injection-config';
import ObservabilityErrorReporter from '@/services/error-reporting/observability-error-reporter';
import ERROR_REPORTING_TOKENS from '@/services/error-reporting/tokens';
import securityEventCore from '@/services/security-events/security-event-core';
import SECURITY_EVENT_TOKENS from '@/services/security-events/tokens';
import type { ErrorReporter } from '@/services/types/error-reporting';
import type { SecurityEventRecorder } from '@/services/types/security-events/security-event';

const resolveRecorder = (): SecurityEventRecorder =>
  container.resolve<SecurityEventRecorder>(SECURITY_EVENT_TOKENS.SecurityEventReporter);

describe('security-event DI surface (integration)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('routes every recorder method through the container-free core', () => {
    const unauthorized = jest.spyOn(securityEventCore, 'unauthorizedResponse').mockImplementation();
    const boundary = jest.spyOn(securityEventCore, 'boundaryCatch').mockImplementation();
    const recorder = resolveRecorder();

    recorder.unauthorizedResponse(403);
    recorder.boundaryCatch('app');

    expect(unauthorized).toHaveBeenCalledWith(403);
    expect(boundary).toHaveBeenCalledWith('app');
  });

  it('resolves an ErrorReporter that reaches the observability boundary', async () => {
    const observabilityCore = (await import('@/services/observability/observability-core')).default;
    const captureError = jest.spyOn(observabilityCore, 'captureError').mockImplementation();
    const error = new Error('boundary crash');

    container
      .resolve<ErrorReporter>(ERROR_REPORTING_TOKENS.ErrorReporter)
      .report(error, { surface: 'app' });

    expect(captureError).toHaveBeenCalledWith(error, { surface: 'app' });
  });

  // The reporter takes the container-free core through DI rather than value-importing it
  // (issue #130), so the fallback is what the observability root registers by value — the same
  // instance the render path already holds, not a second copy.
  it('falls back to the container-free core the observability root registers', async () => {
    const observabilityCore = (await import('@/services/observability/observability-core')).default;
    const captureError = jest.spyOn(observabilityCore, 'captureError').mockImplementation();
    const error = new Error('standalone crash');

    new ObservabilityErrorReporter(undefined, observabilityCore).report(error);

    expect(captureError).toHaveBeenCalledWith(error, undefined);
  });

  it('reports nothing when constructed outside the container with no core', async () => {
    const observabilityCore = (await import('@/services/observability/observability-core')).default;
    const captureError = jest.spyOn(observabilityCore, 'captureError').mockImplementation();

    new ObservabilityErrorReporter().report(new Error('standalone crash'));

    expect(captureError).not.toHaveBeenCalled();
  });
});
