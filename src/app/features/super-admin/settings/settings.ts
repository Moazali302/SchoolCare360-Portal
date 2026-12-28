import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize } from 'rxjs';
import { AuthService } from '@app/core/auth/auth.service';
import { LOGO_MAX_BYTES, LOGO_TYPES } from '@app/core/models/school-settings.model';
import { SuperAdminProfile } from '@app/core/models/super-admin-settings.model';
import { SuperAdminPhotoService } from '@app/core/services/super-admin-photo.service';
import { SuperAdminSettingsService } from '@app/core/services/super-admin-settings.service';
import { ToastService } from '@app/core/services/toast.service';
import {
  normalizePakistanMobilePhone,
  pakistanMobileValidator,
} from '@app/core/utils/pakistan-phone.util';
import { fieldError, notBlank } from '@app/features/admin/settings/settings-form.util';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { PasswordCardComponent } from './password-card/password-card';

/** The logged-in super admin's own account. */
@Component({
  selector: 'app-super-admin-settings',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmDialogComponent, PasswordCardComponent],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SuperAdminSettingsComponent {
  private readonly settingsService = inject(SuperAdminSettingsService);
  private readonly photoService = inject(SuperAdminPhotoService);
  private readonly authService = inject(AuthService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly photoTypes = LOGO_TYPES.join(',');
  readonly fieldError = fieldError;
  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [notBlank, Validators.maxLength(100)]],
    email: ['', [notBlank, Validators.email, Validators.maxLength(255)]],
    phone: ['', pakistanMobileValidator],
  });
  readonly code = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/^\d{6}$/)],
  });

  readonly profile = signal<SuperAdminProfile | null>(null);
  /** Loaded by the layout, which shows it in the header. */
  readonly photoUrl = this.photoService.url;
  readonly loadError = signal('');
  readonly isSaving = signal(false);
  readonly isPhotoBusy = signal(false);
  /** The new email while its code is being asked for. */
  readonly pendingEmail = signal<string | null>(null);
  readonly initials = computed(() =>
    (this.profile()?.name ?? '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0))
      .join('')
      .toUpperCase(),
  );

  constructor() {
    this.load();
  }

  load(): void {
    this.loadError.set('');
    this.settingsService
      .getProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.showProfile(data),
        error: (error: unknown) =>
          this.loadError.set(getHttpErrorMessage(error, 'Unable to load your profile.')),
      });
  }

  reset(): void {
    const profile = this.profile();
    if (profile) this.showProfile(profile);
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.isSaving()) return;
    const { name, email, phone } = this.form.getRawValue();
    const payload = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim() ? normalizePakistanMobilePhone(phone) : null,
    };

    this.run(this.settingsService.updateProfile(payload), this.isSaving, ({ data }) => {
      const { pendingEmail, ...profile } = data;
      this.showProfile(profile);
      this.code.reset();
      this.pendingEmail.set(pendingEmail);
      this.toaster.success(pendingEmail ? 'We sent a code to your new email.' : 'Profile saved.');
    });
  }

  verifyEmail(): void {
    this.code.markAsTouched();
    if (this.code.invalid || this.isSaving()) return;

    this.run(this.settingsService.verifyEmail(this.code.value), this.isSaving, ({ data }) => {
      this.pendingEmail.set(null);
      this.showProfile(data);
      this.toaster.success('Email updated. Use it the next time you log in.');
    });
  }

  onPhotoChosen(input: HTMLInputElement): void {
    const file = input.files?.[0];
    // Lets the same file be chosen again after an error.
    input.value = '';
    if (!file) return;
    if (!LOGO_TYPES.includes(file.type)) {
      this.toaster.error('Choose a PNG or JPG image.');
      return;
    }
    if (file.size > LOGO_MAX_BYTES) {
      this.toaster.error('The photo must be 2 MB or smaller.');
      return;
    }

    this.run(this.settingsService.uploadPhoto(file), this.isPhotoBusy, () => {
      this.photoService.set(file);
      this.toaster.success('Photo updated.');
    });
  }

  removePhoto(): void {
    this.run(this.settingsService.removePhoto(), this.isPhotoBusy, () => {
      this.photoService.set(null);
      this.toaster.success('Photo removed.');
    });
  }

  private run<T>(
    request: Observable<T>,
    busy: { set(value: boolean): void },
    onSuccess: (result: T) => void,
  ): void {
    busy.set(true);
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => busy.set(false)),
      )
      // The error interceptor already shows the message.
      .subscribe({ next: onSuccess, error: () => undefined });
  }

  private showProfile(profile: SuperAdminProfile): void {
    this.profile.set(profile);
    this.form.reset({ name: profile.name, email: profile.email, phone: profile.phone ?? '' });
    this.authService.updateStoredUser({ name: profile.name, email: profile.email });
  }
}
