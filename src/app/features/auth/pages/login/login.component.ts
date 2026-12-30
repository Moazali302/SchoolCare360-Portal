import { Component, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '@core/auth/auth.service';
import { ToastrService } from 'ngx-toastr';
import { createCountdown, formatCountdown } from '@app/shared/utlis/countdown.util';
import { LogoMarkComponent } from '@app/shared/components/logo-mark/logo-mark';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatIconModule, LogoMarkComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent implements OnDestroy {
  readonly isSubmitting = signal<boolean>(false);
  readonly showPassword = signal<boolean>(false);
  readonly currentYear = new Date().getFullYear();

readonly features = [
  { icon: '🏫', label: 'Student & Staff Management' },
  { icon: '📊', label: 'Academic Progress Tracking' },
  { icon: '📋', label: 'Attendance & Timetabling' },
  { icon: '🔒', label: 'Role-Based Secure Access' },
] as const;

  /** The server counts wrong passwords per email; these only show its answer. */
  readonly lock = createCountdown();
  readonly attemptsLeft = signal(0);
  readonly formatTime = formatCountdown;

  readonly loginForm: FormGroup;
  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly fb: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router,
    private readonly toaster: ToastrService,
  ) {
    this.loginForm = this.buildForm();
    this.loginForm
      .get('email')!
      .valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.showLimit());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((v) => !v);
  }

  onForgotPassword(): void {
    this.router.navigate(['/auth/forgot-password']);
  }

  private showLimit({ attemptsLeft = 0, retryAfter = 0 } = {}): void {
    this.attemptsLeft.set(attemptsLeft);
    this.lock.start(retryAfter);
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);

    const { email, password, schoolId } = this.loginForm.getRawValue() as {
      email: string;
      password: string;
      schoolId: string;
      remember: boolean;
    };

    this.authService
      .login({ email, password, schoolId })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (result) => {
          this.isSubmitting.set(false);

          if (!result?.success) {
            return;
          }

          // Case 1: OTP required (normal login on this device/session)
          if (result.requiresOtp) {
            this.toaster.success('Login successful! Please verify the OTP sent to your email.');
            this.router.navigate(['/auth/verify-otp'], {
              state: { email, schoolId, otpTiming: result.otpTiming },
            });
            return;
          }

          // Case 2: valid session cookie already existed -> backend skipped OTP
          if (result.token && result.role) {
            this.toaster.success('Login successful!');
            this.router.navigate(this.authService.getDashboardRoute(result.role));
          }
        },
        // The error interceptor shows the reason.
        error: ({ status, error }: HttpErrorResponse) => {
          this.isSubmitting.set(false);
          this.showLimit((status === 429 ? error : error?.message) ?? {});
        },
      });
  }

  isFieldInvalid(controlName: string): boolean {
    const control = this.loginForm.get(controlName);
    return !!(control && control.invalid && control.touched);
  }

  private buildForm(): FormGroup {
    return this.fb.group({
      schoolId: ['', [Validators.maxLength(255)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      remember: [false],
    });
  }
}