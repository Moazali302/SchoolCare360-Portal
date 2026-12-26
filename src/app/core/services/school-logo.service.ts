import { Injectable, inject, signal } from '@angular/core';
import { EMPTY, Subscription, switchMap } from 'rxjs';
import { SchoolSettingsService } from './school-settings.service';

/** The logged-in admin's school logo, shared by the header and the settings page. */
@Injectable({ providedIn: 'root' })
export class SchoolLogoService {
  private readonly settingsService = inject(SchoolSettingsService);
  private readonly currentUrl = signal<string | null>(null);
  private request?: Subscription;

  /** Null while there is no logo. */
  readonly url = this.currentUrl.asReadonly();

  load(): void {
    this.request?.unsubscribe();
    this.request = this.settingsService
      .getProfile()
      .pipe(switchMap(({ data }) => (data.hasLogo ? this.settingsService.getLogo() : EMPTY)))
      // Without a logo the initials are shown.
      .subscribe({ next: (logo) => this.set(logo), error: () => undefined });
  }

  set(image: Blob | null): void {
    // A load still running would bring back the previous logo.
    this.request?.unsubscribe();
    const previous = this.currentUrl();
    if (previous) URL.revokeObjectURL(previous);
    this.currentUrl.set(image && URL.createObjectURL(image));
  }
}
