export type SecurityEventName = 'unauthorized_response' | 'error_boundary_catch';

export type SecurityEventCategory = 'transport' | 'render';

export type SecurityEventSeverity = 'warning' | 'critical';

export interface SecurityEvent {
  readonly event: SecurityEventName;
  readonly category: SecurityEventCategory;
  readonly reason: string;
  readonly severity: SecurityEventSeverity;
}

export type SecurityEventPayload = SecurityEvent;

export interface SecurityEventRecorder {
  unauthorizedResponse(status: number): void;
  boundaryCatch(surface: string): void;
}
