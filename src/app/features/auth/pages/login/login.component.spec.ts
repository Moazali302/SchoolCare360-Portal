import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  const submit = (status: number, error: unknown) => {
    const login = vi.fn(() => throwError(() => new HttpErrorResponse({ status, error })));
    const component = TestBed.runInInjectionContext(
      () => new LoginComponent(new FormBuilder(), { login } as never, {} as never, {} as never),
    );
    component.loginForm.patchValue({ email: 'a@school.pk', password: 'Wrong-pass-1' });
    component.onSubmit();
    return component;
  };

  it('shows the attempts the server says are left', () => {
    const component = submit(401, { message: { message: 'Invalid', attemptsLeft: 3 } });

    expect(component.attemptsLeft()).toBe(3);
    expect(component.lock.secondsLeft()).toBe(0);
  });

  it("follows the server's lock, for that email only", () => {
    const component = submit(429, { message: 'Too many attempts.', retryAfter: 840 });
    expect(component.lock.secondsLeft()).toBe(840);

    component.loginForm.patchValue({ email: 'b@school.pk' });
    expect(component.lock.secondsLeft()).toBe(0);
  });

  it('shows no limit on any other failure', () => {
    for (const [status, body] of [
      [0, null],
      [403, { message: { message: 'School inactive', code: 'SCHOOL_BLOCKED' } }],
      [400, { message: { message: ['email must be an email'] } }],
      [502, '<html>'],
      [429, null],
    ] as const) {
      const component = submit(status, body);
      expect(component.lock.secondsLeft()).toBe(0);
      expect(component.attemptsLeft()).toBe(0);
      expect(component.isSubmitting()).toBe(false);
    }
  });
});
