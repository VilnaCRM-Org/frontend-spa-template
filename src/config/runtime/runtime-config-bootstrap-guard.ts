import type { RecoverableError } from '@/lib/reliability/types/recoverable-error';
import observabilityCore from '@/services/observability/observability-core';

import appConfigSource from './app-config-source';

class RuntimeConfigBootstrapGuard {
  public readonly recovery: RecoverableError = {
    recoverable: true,
    strategy: 'reload',
    messageKey: 'error_boundary.bootstrap',
    severity: 'fatal',
  };

  public check(): Error | undefined {
    try {
      appConfigSource.load();
      return undefined;
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error(String(cause));
      observabilityCore.report(error, { source: 'bootstrap:runtime-config' });
      return error;
    }
  }
}

const runtimeConfigBootstrapGuard = new RuntimeConfigBootstrapGuard();

export default runtimeConfigBootstrapGuard;
