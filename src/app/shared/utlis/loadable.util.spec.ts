import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { loadable } from './loadable.util';

describe('loadable', () => {
  const create = <T>(request: Parameters<typeof loadable<T>>[0]) =>
    TestBed.runInInjectionContext(() => loadable(request, 'Unable to load.'));

  it('loads on its own and keeps the data while it loads again', () => {
    const responses = [new Subject<number>(), new Subject<number>()];
    let calls = 0;
    const source = create(() => responses[calls++]);
    TestBed.tick();
    expect(source.isLoading()).toBe(true);
    responses[0].next(1);
    expect(source.data()).toBe(1);
    expect(source.isLoading()).toBe(false);

    source.load();
    TestBed.tick();
    expect(source.data()).toBe(1);
    expect(source.isLoading()).toBe(true);
    responses[1].next(2);
    expect(source.data()).toBe(2);
  });

  it('loads again when a signal it reads changes and drops the older answer', () => {
    const page = signal(1);
    const answers = { 1: new Subject<string>(), 2: new Subject<string>() };
    const source = create(() => answers[page() as 1 | 2]);
    TestBed.tick();
    page.set(2);
    TestBed.tick();
    answers[2].next('second');
    answers[1].next('first');
    expect(source.data()).toBe('second');
  });

  it('shows the message of the API, and clears it on the next try', () => {
    let fails = true;
    const source = create(() =>
      fails ? throwError(() => ({ error: { message: 'No voucher yet' } })) : of(5),
    );
    TestBed.tick();
    expect(source.error()).toBe('No voucher yet');
    expect(source.data()).toBeNull();
    fails = false;
    source.load();
    TestBed.tick();
    expect(source.error()).toBe('');
    expect(source.data()).toBe(5);
  });
});
