export type ErrorLogger = Pick<Console, 'error'>;

export interface UiError {
  readonly messageKey: string;
  readonly retryable: boolean;
}
