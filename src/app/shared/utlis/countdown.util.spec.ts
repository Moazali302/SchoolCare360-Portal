import { TestBed } from '@angular/core/testing';
import { createCountdown, formatCountdown } from './countdown.util';

describe('countdown', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const create = () => TestBed.runInInjectionContext(() => createCountdown());

  it('counts down to zero and can start again', () => {
    const countdown = create();
    countdown.start(300);
    expect(formatCountdown(countdown.secondsLeft())).toBe('5:00');

    vi.advanceTimersByTime(61_000);
    expect(formatCountdown(countdown.secondsLeft())).toBe('3:59');

    vi.advanceTimersByTime(600_000);
    expect(countdown.secondsLeft()).toBe(0);

    countdown.start(60);
    expect(countdown.secondsLeft()).toBe(60);
  });

  it('shows the right time after the browser slept', () => {
    const countdown = create();
    countdown.start(300);

    // The clock moved on while no timer ran.
    vi.setSystemTime(Date.now() + 200_000);
    vi.advanceTimersByTime(1000);

    expect(countdown.secondsLeft()).toBe(99);
  });
});
