import { Component, signal, ViewChildren, QueryList, ElementRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AccountKey, AuthService, OtpTiming } from '@core/auth/auth.service';
import { ToastrService } from 'ngx-toastr';
import { createCountdown, formatCountdown } from '@app/shared/utlis/countdown.util';
import { LogoMarkComponent } from '@app/shared/components/logo-mark/logo-mark';

@Component({
  selector: 'app-verify-otp',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, LogoMarkComponent],
  templateUrl: './verify-otp.component.html',
  styleUrl: './verify-otp.component.scss',
})
export class VerifyOtpComponent implements OnInit {
  @ViewChildren('otpInput') inputs!: QueryList<ElementRef>;
  readonly currentYear = new Date().getFullYear();

  otpForm: FormGroup;
  isSubmitting = signal(false);
  /** Both start from the times the server sent with the code. */
  readonly codeExpiry = createCountdown();
  readonly resendWait = createCountdown();
  readonly formatTime = formatCountdown;

  email: string = '';
  private schoolId?: string;
  mode: string = 'login';
  flow: 'login' | 'reset' = 'login';
  role!: string;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private toaster: ToastrService,
  ) {
    const group: any = {};
    for (let i = 0; i < 6; i++) {
      group['digit' + i] = ['', [Validators.required, Validators.pattern(/^\d$/)]];
    }
    this.otpForm = this.fb.group(group);

    const state = this.router.getCurrentNavigation()?.extras.state;

    if (!state?.['email']) {
      this.router.navigate(['/auth/login']);
      return;
    }

    this.email = state['email'];
    this.schoolId = state['schoolId'] || undefined;
    this.mode = state['mode'] || 'login';
    this.flow = this.mode === 'reset' ? 'reset' : 'login';
    this.startCountdowns(state['otpTiming']);
  }

  ngOnInit(): void {
    this.getRoleFromRoute();
  }
  readonly features = [
    { icon: 'groups', label: 'Student & Staff Management' },
    { icon: 'bar_chart', label: 'Academic Progress Tracking' },
    { icon: 'calendar_month', label: 'Attendance & Timetabling' },
    { icon: 'lock', label: 'Role-Based Secure Access' },
  ] as const;

  getRoleFromRoute(): void {
    this.route.queryParams.subscribe((params) => {
      this.role = params['role'];
    });
  }

  private get account(): AccountKey {
    return { email: this.email, ...(this.schoolId ? { schoolId: this.schoolId } : {}) };
  }

  private startCountdowns(timing?: OtpTiming): void {
    this.codeExpiry.start(timing?.expiresInSeconds ?? 0);
    this.resendWait.start(timing?.resendInSeconds ?? 0);
  }

  onInput(event: any, index: number): void {
    const value = event.target.value;
    if (value && index < 5) {
      this.inputs.get(index + 1)?.nativeElement.focus();
    }
  }

  onBackspace(event: any, index: number): void {
    if (!event.target.value && index > 0) {
      this.inputs.get(index - 1)?.nativeElement.focus();
    }
  }

  onResendOtp(): void {
    this.authService
      .resendOtp({
        ...this.account,
        mode: this.flow,
      })
      .subscribe({
        next: ({ otpTiming }) => {
          this.toaster.success('A new code has been sent.');
          this.otpForm.reset();
          this.startCountdowns(otpTiming);
        },
        error: ({ status, error }: HttpErrorResponse) => {
          if (status === 429) this.resendWait.start(error?.retryAfter ?? 0);
        },
      });
  }

  onVerifyOtp(): void {
    if (this.otpForm.invalid) {
      this.toaster.error('Please enter a valid 6-digit OTP');
      return;
    }

    this.isSubmitting.set(true);
    const otp = Object.values(this.otpForm.value).join('');

    if (this.flow === 'reset') {
      this.authService.verifyResetOtp({ ...this.account, otp }).subscribe({
        next: (result) => {
          this.isSubmitting.set(false);

          if (result?.success) {
            this.toaster.success('OTP verified successfully');
            this.router.navigate(['/auth/reset-password'], {
              state: { ...this.account, otp },
            });
          }
        },
        // The error interceptor shows the reason.
        error: () => this.isSubmitting.set(false),
      });
    } else {
      this.authService.verifyOtp({ ...this.account, otp }).subscribe({
        next: (result) => {
          this.isSubmitting.set(false);

          if (result?.success && result.role) {
            this.toaster.success('OTP verification successful');
            this.router.navigate(this.authService.getDashboardRoute(result.role));
          }
        },
        error: () => this.isSubmitting.set(false),
      });
    }
  }
}
