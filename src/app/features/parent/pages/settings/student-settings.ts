import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { StudentPortalService } from '@app/core/services/student-portal.service';
import { ToastService } from '@app/core/services/toast.service';
import {
  normalizePakistanMobilePhone,
  pakistanMobileValidator,
} from '@app/core/utils/pakistan-phone.util';
import { ChangePasswordComponent } from '@app/features/admin/settings/change-password/change-password';
import { fieldError, notBlank } from '@app/features/admin/settings/settings-form.util';
import { initials } from '@app/features/teacher/pages/attendance/teacher-attendance.utils';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { loadable } from '@app/shared/utlis/loadable.util';

/** The student's record, contact details and password. */
@Component({
  selector: 'app-student-settings',
  imports: [DatePipe, ReactiveFormsModule, ChangePasswordComponent, LoadStateComponent],
  templateUrl: './student-settings.html',
  styleUrl: './student-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentSettingsComponent {
  private readonly portal = inject(StudentPortalService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly profile = loadable(() => this.portal.getProfile(), 'Unable to load your profile.');

  readonly form = inject(FormBuilder).nonNullable.group({
    phone: ['', [notBlank, pakistanMobileValidator]],
    email: ['', Validators.email],
  });
  readonly isSaving = signal(false);

  protected readonly fieldError = fieldError;
  protected readonly initials = initials;

  constructor() {
    effect(() => {
      const profile = this.profile.data();
      if (profile) this.form.reset({ phone: profile.phone ?? '', email: profile.email ?? '' });
    });
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.isSaving()) return;
    this.isSaving.set(true);
    const { phone, email } = this.form.getRawValue();

    this.portal
      .updateContact({ phone: normalizePakistanMobilePhone(phone), email: email.trim() })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (profile) => {
          this.profile.set(profile);
          this.toaster.success('Contact details saved.');
        },
        // The error interceptor already shows the message.
        error: () => undefined,
      });
  }
}
