import SecurityEventSignal from '@/services/security-events/security-event-signal';

describe('SecurityEventSignal', () => {
  it('carries a stable, groupable name and a namespaced message', () => {
    const signal = new SecurityEventSignal('unauthorized_response');

    expect(signal).toBeInstanceOf(Error);
    expect(signal.name).toBe('SecurityEventSignal');
    expect(signal.message).toBe('security.unauthorized_response');
    expect(signal.event).toBe('unauthorized_response');
  });

  it('keeps the prototype chain intact for every event name', () => {
    const signal = new SecurityEventSignal('error_boundary_catch');

    expect(signal).toBeInstanceOf(SecurityEventSignal);
    expect(signal).toBeInstanceOf(Error);
    expect(Object.getPrototypeOf(signal)).toBe(SecurityEventSignal.prototype);
    expect(signal.message).toBe('security.error_boundary_catch');
  });
});
