import { Injectable } from '@angular/core';
import {
  HttpClient,
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, finalize, map, shareReplay, switchMap, tap } from 'rxjs/operators';
import { Router } from '@angular/router';
import { TokenService } from '../auth/token.service';
import { API } from '../constants/api.constants';
import { ToastService } from '../services/toast.service';
import { getHttpErrorMessage } from '../../shared/utlis/http-error.util';
import { environment } from '@env/environment';

interface RefreshResponse {
  success: boolean;
  token: string;
  role: string;
}

/** Sent by the API when the school is no longer approved (inactive, closed, …). */
const SCHOOL_BLOCKED_CODE = 'SCHOOL_BLOCKED';

/** Under /auth/, but they need a login like any other protected endpoint. */
const PROTECTED_AUTH_PATHS = [API.AUTH.PROFILE, API.AUTH.CHANGE_PASSWORD];

/**
 * On a 401 from a protected endpoint, tries once to silently mint a fresh access token via
 * the httpOnly refresh cookie (POST /auth/RefreshAuthToken), then retries the original request.
 *
 * - Authentication endpoints are never refreshed, except the protected ones listed above.
 *   A 401 from login/OTP/logout means invalid credentials or no session, not an expired
 *   access token. Those need a valid access token, so they use the standard session refresh.
 * - Concurrent 401s share ONE in-flight refresh call. If it fails, every waiting request
 *   fails with it (no request is left hanging, so the global loader can't get stuck).
 * - When the school was blocked by the super admin, the session ends at once.
 */
@Injectable()
export class RefreshInterceptor implements HttpInterceptor {
  private refresh$: Observable<string> | null = null;

  constructor(
    private tokenService: TokenService,
    private http: HttpClient,
    private router: Router,
    private toast: ToastService,
  ) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (
      request.url.includes('/auth/')
      && !PROTECTED_AUTH_PATHS.some((path) => request.url.includes(path))
    ) {
      return next.handle(request);
    }

    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        if (isSchoolBlocked(error)) {
          // The page closes with its requests, so the reason is shown from here.
          this.toast.error(getHttpErrorMessage(error));
          this.endSession();
        }
        if (error.status !== 401) {
          return throwError(() => error);
        }

        return this.refreshAccessToken().pipe(
          switchMap((token) => next.handle(this.attachToken(request, token))),
        );
      }),
    );
  }

  private refreshAccessToken(): Observable<string> {
    if (!this.refresh$) {
      const baseUrl = environment.apiUrl.replace(/\/$/, '');

      this.refresh$ = this.http
        .post<RefreshResponse>(`${baseUrl}${API.AUTH.REFRESH_TOKEN}`, {}, { withCredentials: true })
        .pipe(
          map((res) => res.token),
          tap((token) => this.tokenService.saveToken(token)),
          catchError((refreshError: HttpErrorResponse) => {
            // 401: the API refused both the token and its session, so the login is over,
            // whatever the token's own expiry says. 403 alone can be a mere refusal.
            if (
              refreshError.status === 401 ||
              (refreshError.status === 403 && this.tokenService.isTokenExpired())
            ) {
              this.endSession();
            }
            return throwError(() => refreshError);
          }),
          finalize(() => (this.refresh$ = null)),
          shareReplay({ bufferSize: 1, refCount: false }),
        );
    }

    return this.refresh$;
  }

  private endSession(): void {
    this.tokenService.removeToken();
    this.tokenService.removeUser();
    void this.router.navigate(['/auth/login']);
  }

  private attachToken(request: HttpRequest<any>, token: string): HttpRequest<any> {
    return request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
}

function isSchoolBlocked(error: HttpErrorResponse): boolean {
  return error.status === 403 && error.error?.message?.code === SCHOOL_BLOCKED_CODE;
}
