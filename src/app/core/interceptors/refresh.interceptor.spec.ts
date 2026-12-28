import '@angular/compiler';
import { HttpErrorResponse, HttpHandler, HttpRequest } from '@angular/common/http';
import { throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { RefreshInterceptor } from './refresh.interceptor';

function failWith(status: number, body: unknown, url = '/students') {
  const tokens = { removeToken: vi.fn(), removeUser: vi.fn(), isTokenExpired: () => false };
  const http = { post: vi.fn() };
  const router = { navigate: vi.fn() };
  const toast = { error: vi.fn() };
  const failure = new HttpErrorResponse({ status, error: body, url });
  const next = { handle: () => throwError(() => failure) } as unknown as HttpHandler;
  const onError = vi.fn();

  new RefreshInterceptor(tokens as never, http as never, router as never, toast as never)
    .intercept(new HttpRequest('GET', url), next)
    .subscribe({ error: onError });

  expect(onError).toHaveBeenCalledWith(failure);
  expect(http.post).not.toHaveBeenCalled();
  return { tokens, router, toast };
}

describe('RefreshInterceptor', () => {
  const blocked = { message: { message: 'Your school account is inactive.', code: 'SCHOOL_BLOCKED' } };

  it('ends the session and says why when the school was deactivated', () => {
    const { tokens, router, toast } = failWith(403, blocked);

    expect(tokens.removeToken).toHaveBeenCalled();
    expect(tokens.removeUser).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login']);
    expect(toast.error).toHaveBeenCalledWith('Your school account is inactive.');
  });

  it('keeps the session on any other refusal', () => {
    const { tokens, router } = failWith(403, { message: { message: 'Access denied' } });

    expect(tokens.removeToken).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('ends the session when the API has ended it, even if the token has not expired', () => {
    const refused = throwError(() => new HttpErrorResponse({ status: 401 }));
    const tokens = { removeToken: vi.fn(), removeUser: vi.fn(), isTokenExpired: () => false };
    const router = { navigate: vi.fn() };

    new RefreshInterceptor(
      tokens as never,
      { post: () => refused } as never,
      router as never,
      {} as never,
    )
      .intercept(new HttpRequest('GET', '/students'), { handle: () => refused })
      .subscribe({ error: () => undefined });

    expect(tokens.removeToken).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login']);
  });

  it('leaves the message to the login page when the login itself is refused', () => {
    const { router, toast } = failWith(403, blocked, '/auth/AuthenticateUser');

    expect(router.navigate).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });
});
