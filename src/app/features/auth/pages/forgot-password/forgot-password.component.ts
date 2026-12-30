import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss',
})
export class ForgotPasswordComponent {
  forgotPasswordForm: FormGroup;
  isSubmitting = signal(false);

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private toaster: ToastrService,
  ) {
    this.forgotPasswordForm = this.fb.group({
      schoolId: ['', [Validators.maxLength(255)]],
      email: ['', [Validators.required, Validators.email]],
    });
  }

  onSubmit(): void {
    if (this.forgotPasswordForm.valid) {
      this.isSubmitting.set(true);
      const { email, schoolId } = this.forgotPasswordForm.getRawValue() as {
        email: string;
        schoolId: string;
      };
      const account = { email, ...(schoolId.trim() ? { schoolId: schoolId.trim() } : {}) };
      this.authService.forgotPassword(account).subscribe({
        next: (res) => {
          this.isSubmitting.set(false);
          if (res.success) {
            this.toaster.success(res.message ?? 'Enter the code we have emailed you.');
            this.router.navigate(['/auth/verify-otp'], {
              state: { ...account, mode: 'reset', otpTiming: res.otpTiming },
            });
          }
        },
        // The error interceptor shows the reason.
        error: () => this.isSubmitting.set(false),
      });
    } else {
      this.forgotPasswordForm.markAllAsTouched();
    }
  }
}
