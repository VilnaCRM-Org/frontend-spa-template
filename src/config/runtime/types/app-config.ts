import type { FeatureFlagValues } from './feature-flag';

export interface AppConfigValues {
  readonly apiBaseUrl?: string | undefined;
  readonly flags?: FeatureFlagValues | undefined;
}

export type AppConfigUrlKey = 'apiBaseUrl';

export type AppConfigParse = (raw: unknown) => AppConfigValues;

export interface AppConfigReader {
  get(): AppConfigValues;
  apiBaseUrl(): string | undefined;
}
