import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, switchMap } from 'rxjs';
import { ImageUrlStore } from './image-url.store';
import { SchoolSettingsService } from './school-settings.service';

/** The logged-in admin's school logo, shared by the header and the settings page. */
@Injectable({ providedIn: 'root' })
export class SchoolLogoService extends ImageUrlStore {
  private readonly settingsService = inject(SchoolSettingsService);

  protected fetch(): Observable<Blob> {
    return this.settingsService
      .getProfile()
      .pipe(switchMap(({ data }) => (data.hasLogo ? this.settingsService.getLogo() : EMPTY)));
  }
}
