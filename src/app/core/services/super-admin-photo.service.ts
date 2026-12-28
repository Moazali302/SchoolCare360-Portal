import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, switchMap, tap } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ImageUrlStore } from './image-url.store';
import { SuperAdminSettingsService } from './super-admin-settings.service';

/** The logged-in super admin's photo, shared by the header and the settings page. */
@Injectable({ providedIn: 'root' })
export class SuperAdminPhotoService extends ImageUrlStore {
  private readonly settingsService = inject(SuperAdminSettingsService);
  private readonly authService = inject(AuthService);

  protected fetch(): Observable<Blob> {
    return this.settingsService.getProfile().pipe(
      // The name can have been changed on another device since the login.
      tap(({ data }) => this.authService.updateStoredUser({ name: data.name, email: data.email })),
      switchMap(({ data }) => (data.hasPhoto ? this.settingsService.getPhoto() : EMPTY)),
    );
  }
}
