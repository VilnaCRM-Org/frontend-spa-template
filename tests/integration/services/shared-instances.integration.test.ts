import '../setup';
import appConfig, { AppConfig } from '@/config/runtime/app-config';
import featureFlagService, { FeatureFlagService } from '@/config/runtime/feature-flag-service';
import chunkLoadErrorDetector, {
  ChunkLoadErrorDetector,
} from '@/lib/reliability/chunk-load-error-detector';
import boundaryErrorReporter, {
  BoundaryErrorReporter,
} from '@/services/error-reporting/boundary-error-reporter';
import localeFormatterCore, {
  LocaleFormatterCore,
} from '@/services/locale-formatter/locale-formatter-core';
import correlationIdProvider, {
  CorrelationIdProvider,
} from '@/services/observability/correlation-id-provider';
import observabilityCore, { ObservabilityCore } from '@/services/observability/observability-core';
import sessionCorrelation, {
  SessionCorrelation,
} from '@/services/observability/session-correlation';
import securityEventCore, {
  SecurityEventCore,
} from '@/services/security-events/security-event-core';

describe('Shared instances Integration', () => {
  it.each([
    ['AppConfig', appConfig, AppConfig],
    ['FeatureFlagService', featureFlagService, FeatureFlagService],
    ['ChunkLoadErrorDetector', chunkLoadErrorDetector, ChunkLoadErrorDetector],
    ['BoundaryErrorReporter', boundaryErrorReporter, BoundaryErrorReporter],
    ['LocaleFormatterCore', localeFormatterCore, LocaleFormatterCore],
    ['CorrelationIdProvider', correlationIdProvider, CorrelationIdProvider],
    ['ObservabilityCore', observabilityCore, ObservabilityCore],
    ['SessionCorrelation', sessionCorrelation, SessionCorrelation],
    ['SecurityEventCore', securityEventCore, SecurityEventCore],
  ])('shares one ready-made %s across the app', (_name, instance, SharedClass) => {
    expect(instance).toBeInstanceOf(SharedClass);
  });
});
