import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { AuthService } from '@app/core/auth/auth.service';
import { LOGO_MAX_BYTES, LOGO_TYPES, SchoolProfile } from '@app/core/models/school-settings.model';
import { CurrentSchoolService } from '@app/core/services/current-school.service';
import { SchoolLogoService } from '@app/core/services/school-logo.service';
import { SchoolSettingsService } from '@app/core/services/school-settings.service';
import { ToastService } from '@app/core/services/toast.service';
import { normalizePakistanMobilePhone, pakistanMobileValidator } from '@app/core/utils/pakistan-phone.util';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { fieldError, notBlank } from '../settings-form.util';

/** The school of the logged-in admin; the backend finds it from the login token. */
@Component({
  selector: 'app-school-profile',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './school-profile.html',
  styleUrl: './school-profile.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchoolProfileComponent {
  private readonly settingsService = inject(SchoolSettingsService);
  private readonly logoService = inject(SchoolLogoService);
  private readonly currentSchool = inject(CurrentSchoolService);
  private readonly authService = inject(AuthService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly logoTypes = LOGO_TYPES.join(',');
  readonly fieldError = fieldError;
  readonly form = inject(FormBuilder).nonNullable.group({
    schoolName: ['', [notBlank, Validators.maxLength(150)]],
    principalName: ['', [notBlank, Validators.maxLength(100)]],
    phone: ['', [notBlank, pakistanMobileValidator]],
    email: ['', [notBlank, Validators.email, Validators.maxLength(150)]],
    address: ['', [notBlank, Validators.maxLength(255)]],
    city: ['', [notBlank, Validators.maxLength(100)]],
  });

  readonly profile = signal<SchoolProfile | null>(null);
  /** Loaded by the admin layout, which shows it in the header. */
  readonly logoUrl = this.logoService.url;
  readonly loadError = signal('');
  readonly isSaving = signal(false);
  readonly isLogoBusy = signal(false);
  readonly initials = computed(() =>
    (this.profile()?.schoolName ?? '')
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
          this.loadError.set(getHttpErrorMessage(error, 'Unable to load the school profile.')),
      });
  }

  reset(): void {
    const profile = this.profile();
    if (profile) this.showProfile(profile);
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.isSaving()) return;
    this.isSaving.set(true);
    const value = this.form.getRawValue();

    this.settingsService
      .updateProfile({ ...value, phone: normalizePakistanMobilePhone(value.phone) })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.showProfile(data);
          this.authService.updateStoredUser({ name: data.principalName });
          this.currentSchool.name.set(data.schoolName);
          this.toaster.success('School profile saved.');
        },
        // The error interceptor already shows the message.
        error: () => undefined,
      });
  }

  onLogoChosen(input: HTMLInputElement): void {
    const file = input.files?.[0];
    // Lets the same file be chosen again after an error.
    input.value = '';
    if (!file) return;
    if (!LOGO_TYPES.includes(file.type)) {
      this.toaster.error('Choose a PNG or JPG image.');
      return;
    }
    if (file.size > LOGO_MAX_BYTES) {
      this.toaster.error('The logo must be 2 MB or smaller.');
      return;
    }

    this.isLogoBusy.set(true);
    this.settingsService
      .uploadLogo(file)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLogoBusy.set(false)),
      )
      .subscribe({
        next: () => {
          this.logoService.set(file);
          this.toaster.success('School logo updated.');
        },
        error: () => undefined,
      });
  }

  removeLogo(): void {
    this.isLogoBusy.set(true);
    this.settingsService
      .removeLogo()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLogoBusy.set(false)),
      )
      .subscribe({
        next: () => {
          this.logoService.set(null);
          this.toaster.success('School logo removed.');
        },
        error: () => undefined,
      });
  }

  private showProfile(profile: SchoolProfile): void {
    this.profile.set(profile);
    this.form.reset({
      ...profile,
      phone: profile.phone ?? '',
      email: profile.email ?? '',
      city: profile.city ?? '',
    });
  }
}
