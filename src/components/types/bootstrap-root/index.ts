import type { ReactNode } from 'react';

export interface BootstrapRootProps {
  readonly configError: Error | undefined;
  readonly reload: () => void;
  readonly children: ReactNode;
}
