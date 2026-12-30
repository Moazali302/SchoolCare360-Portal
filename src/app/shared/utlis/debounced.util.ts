import { Signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';

/** What was typed, trimmed, once the user pauses. Call it where `inject` works. */
export const debounced = (text: Signal<string>): Signal<string> =>
  toSignal(
    toObservable(text).pipe(
      debounceTime(300),
      map((value) => value.trim()),
      distinctUntilChanged(),
    ),
    { initialValue: text().trim() },
  );
