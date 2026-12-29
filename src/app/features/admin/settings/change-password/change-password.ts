import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { AuthService } from '@app/core/auth/auth.service';
import { ToastService } from '@app/core/services/toast.service';
import { PasswordFieldComponent } from '@app/shared/components/password-field/password-field';
import { fieldError } from '../settings-form.util';

/** Same rule as the backend. */
const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

const passwordsMatch = (group: AbstractControl): ValidationErrors | null =>
  group.get('newPassword')?.value === group.get('confirmPassword')?.value ? null : { mismatch: true };

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [ReactiveFormsModule, PasswordFieldComponent],
  templateUrl: './change-password.html',
  styleUrl: './change-password.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangePasswordComponent {
  private readonly authService = inject(AuthService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly fieldError = fieldError;
  readonly isSaving = signal(false);
  readonly form = inject(FormBuilder).nonNullable.group(
    {
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.pattern(STRONG_PASSWORD)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  newPasswordError(): string {
    const control = this.form.controls.newPassword;
    return control.touched && control.hasError('pattern')
      ? 'Use at least 8 characters with an uppercase letter, a lowercase letter and a number.'
      : fieldError(control);
  }

  confirmError(): string {
    const control = this.form.controls.confirmPassword;
    return (
      fieldError(control) ||
      (control.touched && this.form.hasError('mismatch') ? 'The passwords do not match.' : '')
    );
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.isSaving()) return;
    this.isSaving.set(true);
    const { currentPassword, newPassword } = this.form.getRawValue();

    this.authService
      .changePassword({ currentPassword, newPassword })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: () => {
          this.form.reset();
          this.toaster.success('Password changed. Your other devices have been signed out.');
        },
        // The error interceptor already shows the message.
        error: () => undefined,
      });
  }
}
