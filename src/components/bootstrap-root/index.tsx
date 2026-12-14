import type { JSX } from 'react';

import ErrorFallback from '@/components/error-boundary/error-fallback';
import type { BootstrapRootProps } from '@/components/types/bootstrap-root';
import runtimeConfigBootstrapGuard from '@/config/runtime/runtime-config-bootstrap-guard';

export default function BootstrapRoot({
  configError,
  reload,
  children,
}: BootstrapRootProps): JSX.Element {
  if (configError) {
    return (
      <ErrorFallback
        error={configError}
        recovery={runtimeConfigBootstrapGuard.recovery}
        reset={reload}
        reload={reload}
      />
    );
  }
  return <>{children}</>;
}
