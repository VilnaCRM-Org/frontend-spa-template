import type { DependencyContainer } from 'tsyringe';

import type { ModuleRegistrar } from '@/config/types/module-registrar';

import securityEventCore from './security-event-core';
import SecurityEventReporter from './security-event-reporter';
import SECURITY_EVENT_TOKENS from './tokens';

class SecurityEventRegistrar implements ModuleRegistrar {
  public register(container: DependencyContainer): void {
    container.registerSingleton(SECURITY_EVENT_TOKENS.SecurityEventReporter, SecurityEventReporter);
    this.registerRenderPathSingletons(container);
  }

  private registerRenderPathSingletons(container: DependencyContainer): void {
    container.register(SECURITY_EVENT_TOKENS.SecurityEventCore, { useValue: securityEventCore });
  }
}

export default new SecurityEventRegistrar();
