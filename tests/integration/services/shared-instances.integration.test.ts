import '../setup';
import container from '@/config/dependency-injection-config';
import appConfig, { AppConfig } from '@/config/runtime/app-config';
import featureFlagService, { FeatureFlagService } from '@/config/runtime/feature-flag-service';
import RUNTIME_TOKENS from '@/config/runtime/tokens';
import chunkLoadErrorDetector, {
  ChunkLoadErrorDetector,
} from '@/lib/reliability/chunk-load-error-detector';
import boundaryErrorReporter, {
  BoundaryErrorReporter,
} from '@/services/error-reporting/boundary-error-reporter';
import ERROR_REPORTING_TOKENS from '@/services/error-reporting/tokens';
import localeFormatterCore, {
  LocaleFormatterCore,
} from '@/services/locale-formatter/locale-formatter-core';
import LOCALE_FORMATTER_TOKENS from '@/services/locale-formatter/tokens';
import correlationIdProvider, {
  CorrelationIdProvider,
} from '@/services/observability/correlation-id-provider';
import observabilityCore, { ObservabilityCore } from '@/services/observability/observability-core';
import sessionCorrelation, {
  SessionCorrelation,
} from '@/services/observability/session-correlation';
import OBSERVABILITY_TOKENS from '@/services/observability/tokens';
import securityEventCore, {
  SecurityEventCore,
} from '@/services/security-events/security-event-core';
import SECURITY_EVENT_TOKENS from '@/services/security-events/tokens';

describe('Shared instances Integration', () => {
  it.each([
    ['AppConfig', RUNTIME_TOKENS.AppConfig, appConfig, AppConfig],
    [
      'FeatureFlagService',
      RUNTIME_TOKENS.FeatureFlagService,
      featureFlagService,
      FeatureFlagService,
    ],
    [
      'BoundaryErrorReporter',
      ERROR_REPORTING_TOKENS.BoundaryErrorReporter,
      boundaryErrorReporter,
      BoundaryErrorReporter,
    ],
    [
      'LocaleFormatterCore',
      LOCALE_FORMATTER_TOKENS.LocaleFormatterCore,
      localeFormatterCore,
      LocaleFormatterCore,
    ],
    [
      'CorrelationIdProvider',
      OBSERVABILITY_TOKENS.CorrelationIdProvider,
      correlationIdProvider,
      CorrelationIdProvider,
    ],
    [
      'ObservabilityCore',
      OBSERVABILITY_TOKENS.ObservabilityCore,
      observabilityCore,
      ObservabilityCore,
    ],
    [
      'SessionCorrelation',
      OBSERVABILITY_TOKENS.SessionCorrelation,
      sessionCorrelation,
      SessionCorrelation,
    ],
    [
      'SecurityEventCore',
      SECURITY_EVENT_TOKENS.SecurityEventCore,
      securityEventCore,
      SecurityEventCore,
    ],
  ])(
    'resolves %s to the instance the paint path imports',
    (_name, token, instance, SharedClass) => {
      expect(instance).toBeInstanceOf(SharedClass);
      expect(container.resolve(token)).toBe(instance);
    }
  );

  it('exports a ready-made chunk-load error detector', () => {
    expect(chunkLoadErrorDetector).toBeInstanceOf(ChunkLoadErrorDetector);
  });
});
