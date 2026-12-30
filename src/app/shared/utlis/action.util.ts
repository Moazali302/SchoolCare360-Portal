import { DestroyRef, Signal, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize } from 'rxjs';

/** A request the user starts, one at a time. */
export interface Action {
  readonly isBusy: Signal<boolean>;
  /** Does nothing while the previous request is running. */
  run<T>(request: Observable<T>, done?: (value: T) => void): void;
}

/** Call it where `inject` works. The error interceptor shows what went wrong. */
export function createAction(): Action {
  const destroyRef = inject(DestroyRef);
  const isBusy = signal(false);
  return {
    isBusy: isBusy.asReadonly(),
    run: (request, done) => {
      if (isBusy()) return;
      isBusy.set(true);
      request
        .pipe(
          takeUntilDestroyed(destroyRef),
          finalize(() => isBusy.set(false)),
        )
        .subscribe({ next: done, error: () => undefined });
    },
  };
}
