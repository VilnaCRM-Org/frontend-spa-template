export interface Env {
  readonly nodeEnv?: 'development' | 'production' | 'test' | undefined;
  readonly mockoonUrl?: string | undefined;
  readonly mainLanguage?: 'uk' | 'en' | undefined;
  readonly fallbackLanguage?: 'uk' | 'en' | undefined;
  readonly release?: string | undefined;
  readonly sentryDsn?: string | undefined;
  readonly sentryEnvironment?: string | undefined;
  readonly requestTimeoutMs?: number | undefined;
}

export interface RawEnvSnapshot {
  readonly nodeEnv: string | undefined;
  readonly mockoonUrl: string | undefined;
  readonly mainLanguage: string | undefined;
  readonly fallbackLanguage: string | undefined;
  readonly release: string | undefined;
  readonly sentryDsn: string | undefined;
  readonly sentryEnvironment: string | undefined;
  readonly requestTimeoutMs: string | undefined;
}
