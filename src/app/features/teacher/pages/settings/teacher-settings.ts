import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, finalize } from 'rxjs';
import { AuthService } from '@app/core/auth/auth.service';
import { TeacherProfile } from '@app/core/models/teacher-profile.model';
import { TeacherProfileService } from '@app/core/services/teacher-profile.service';
import { ToastService } from '@app/core/services/toast.service';
import {
  normalizePakistanMobilePhone,
  pakistanMobileValidator,
  toInternationalPhone,
} from '@app/core/utils/pakistan-phone.util';
import { ChangePasswordComponent } from '@app/features/admin/settings/change-password/change-password';
import { fieldError, notBlank } from '@app/features/admin/settings/settings-form.util';
import { EmailCodeDialogComponent } from '@app/shared/components/email-code-dialog/email-code-dialog';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { classTitle } from '@app/shared/utlis/class-title.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { initials } from '../attendance/teacher-attendance.utils';

/** The teacher's contact details and password. */
@Component({
  selector: 'app-teacher-settings',
  imports: [
    ReactiveFormsModule,
    ChangePasswordComponent,
    EmailCodeDialogComponent,
    LoadStateComponent,
  ],
  templateUrl: './teacher-settings.html',
  styleUrl: './teacher-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeacherSettingsComponent {
  private readonly profileService = inject(TeacherProfileService);
  private readonly authService = inject(AuthService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly profile = loadable(
    () => this.profileService.getProfile(),
    'Unable to load your profile.',
  );
  /** "Mathematics, Class 8-A" */
  readonly teaches = computed(() => {
    const profile = this.profile.data();
    if (!profile) return '';
    return [profile.subject, ...profile.classes.map(classTitle)].filter(Boolean).join(', ');
  });

  readonly form = inject(FormBuilder).nonNullable.group({
    phone: ['', [notBlank, pakistanMobileValidator]],
    email: ['', [notBlank, Validators.email, Validators.maxLength(255)]],
  });
  readonly isSaving = signal(false);
  /** The new email while its code is being asked for. */
  readonly pendingEmail = signal<string | null>(null);

  protected readonly fieldError = fieldError;
  protected readonly initials = initials;

  constructor() {
    effect(() => {
      const profile = this.profile.data();
      if (!profile) return;
      const { phone, email } = profile;
      this.form.reset({ phone: phone ? normalizePakistanMobilePhone(phone) : '', email });
    });
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.isSaving()) return;
    const { phone, email } = this.form.getRawValue();

    this.run(
      this.profileService.updateContact({
        phone: toInternationalPhone(phone),
        email: email.trim(),
      }),
      ({ pendingEmail, ...profile }) => {
        this.profile.set(profile);
        this.pendingEmail.set(pendingEmail);
        this.toaster.success(
          pendingEmail ? 'We sent a code to your new email.' : 'Contact details saved.',
        );
      },
    );
  }

  verifyEmail(code: string): void {
    this.run(this.profileService.verifyEmail(code), (profile) => {
      this.profile.set(profile);
      this.pendingEmail.set(null);
      this.authService.updateStoredUser({ email: profile.email });
      this.toaster.success('Email updated. Use it the next time you log in.');
    });
  }

  private run<T extends TeacherProfile>(request: Observable<T>, onSaved: (saved: T) => void): void {
    this.isSaving.set(true);
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      // The error interceptor already shows the message.
      .subscribe({ next: onSaved, error: () => undefined });
  }
}
