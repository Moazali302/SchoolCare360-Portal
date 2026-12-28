import { DestroyRef, Signal, inject, signal } from '@angular/core';

export interface Countdown {
  readonly secondsLeft: Signal<number>;
  /** Starts again from the given time. */
  start(seconds: number): void;
  stop(): void;
}

/**
 * Counts down to 0 and ends with the component that created it. It follows the
 * clock instead of counting ticks, which browsers slow down in hidden tabs.
 */
export function createCountdown(): Countdown {
  const secondsLeft = signal(0);
  let timer: ReturnType<typeof setInterval> | undefined;

  const stop = () => {
    clearInterval(timer);
    secondsLeft.set(0);
  };
  inject(DestroyRef).onDestroy(() => clearInterval(timer));

  return {
    secondsLeft: secondsLeft.asReadonly(),
    stop,
    start: (seconds) => {
      stop();
      const endsAt = Date.now() + seconds * 1000;
      const tick = () => {
        secondsLeft.set(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
        if (!secondsLeft()) clearInterval(timer);
      };
      timer = setInterval(tick, 1000);
      tick();
    },
  };
}

/** 299 → "4:59" */
export function formatCountdown(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
