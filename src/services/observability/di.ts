import type { DependencyContainer } from 'tsyringe';

import type { ModuleRegistrar } from '@/config/types/module-registrar';

import correlationIdProvider from './correlation-id-provider';
import observabilityCore from './observability-core';
import ObservabilityService from './observability-service';
import sessionCorrelation from './session-correlation';
import OBSERVABILITY_TOKENS from './tokens';

class ObservabilityRegistrar implements ModuleRegistrar {
  public register(container: DependencyContainer): void {
    container.registerSingleton(OBSERVABILITY_TOKENS.ObservabilityService, ObservabilityService);
    this.registerRenderPathSingletons(container);
  }

  private registerRenderPathSingletons(container: DependencyContainer): void {
    container.register(OBSERVABILITY_TOKENS.ObservabilityCore, { useValue: observabilityCore });
    container.register(OBSERVABILITY_TOKENS.CorrelationIdProvider, {
      useValue: correlationIdProvider,
    });
    container.register(OBSERVABILITY_TOKENS.SessionCorrelation, { useValue: sessionCorrelation });
  }
}

export default new ObservabilityRegistrar();
