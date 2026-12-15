import '../../setup';
import RequestDeadlineFactory from '@/lib/reliability/request-deadline-factory';

describe('RequestDeadline (integration with its factory)', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('starts aborted with no timer and no timeout when the caller already aborted', () => {
    jest.useFakeTimers();
    const controller = new AbortController();
    controller.abort();

    const deadline = new RequestDeadlineFactory(50).create(controller.signal, 50);
    jest.advanceTimersByTime(100);

    expect(deadline.signal.aborted).toBe(true);
    expect(deadline.timedOut).toBe(false);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('expires on its own timer when the caller never aborts', () => {
    jest.useFakeTimers();
    const controller = new AbortController();

    const deadline = new RequestDeadlineFactory(50).create(controller.signal, 50);
    expect(deadline.signal.aborted).toBe(false);
    jest.advanceTimersByTime(50);

    expect(deadline.signal.aborted).toBe(true);
    expect(deadline.timedOut).toBe(true);
  });
});
