import { Signal, effect, signal, untracked } from '@angular/core';
import { Observable } from 'rxjs';
import { getHttpErrorMessage } from './http-error.util';

/** What a page shows: its data, or why there is none. */
export interface Loadable<T> {
  /** Null until the first load; kept on screen while loading again. */
  readonly data: Signal<T | null>;
  /** Empty when nothing went wrong. */
  readonly error: Signal<string>;
  readonly isLoading: Signal<boolean>;
  load(): void;
  /** Shows data that came with another request, such as a saved form. */
  set(data: T): void;
}

/**
 * Loads on its own, on `load()`, and when a signal that `request` reads changes.
 * A newer request replaces an older one. Call it where `inject` works.
 */
export function loadable<T>(request: () => Observable<T>, errorMessage: string): Loadable<T> {
  const data = signal<T | null>(null);
  const error = signal('');
  const isLoading = signal(true);
  const reloads = signal(0);

  effect((onCleanup) => {
    reloads();
    const response = request();
    untracked(() => {
      error.set('');
      isLoading.set(true);
      const subscription = response.subscribe({
        next: (value) => {
          data.set(value);
          isLoading.set(false);
        },
        error: (cause: unknown) => {
          data.set(null);
          error.set(getHttpErrorMessage(cause, errorMessage));
          isLoading.set(false);
        },
      });
      onCleanup(() => subscription.unsubscribe());
    });
  });

  return {
    data: data.asReadonly(),
    error: error.asReadonly(),
    isLoading: isLoading.asReadonly(),
    load: () => reloads.update((count) => count + 1),
    set: (value) => data.set(value),
  };
}
