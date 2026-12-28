import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API } from '../constants/api.constants';
import { ApiResponse } from '../models/api-response.model';
import {
  SuperAdminProfile,
  SuperAdminProfilePayload,
  UpdatedSuperAdminProfile,
} from '../models/super-admin-settings.model';
import { ApiService } from './api.service';

/** The backend takes the account from the login, never from the request. */
@Injectable({ providedIn: 'root' })
export class SuperAdminSettingsService {
  private readonly api = inject(ApiService);

  getProfile(): Observable<ApiResponse<SuperAdminProfile>> {
    return this.api.get<SuperAdminProfile>(API.SUPER_ADMIN_SETTINGS.PROFILE);
  }

  updateProfile(
    payload: SuperAdminProfilePayload,
  ): Observable<ApiResponse<UpdatedSuperAdminProfile>> {
    return this.api.put<UpdatedSuperAdminProfile>(API.SUPER_ADMIN_SETTINGS.UPDATE_PROFILE, payload);
  }

  verifyEmail(otp: string): Observable<ApiResponse<SuperAdminProfile>> {
    return this.api.post<SuperAdminProfile>(API.SUPER_ADMIN_SETTINGS.VERIFY_EMAIL, { otp });
  }

  getPhoto(): Observable<Blob> {
    return this.api.getBlob(API.SUPER_ADMIN_SETTINGS.PHOTO);
  }

  uploadPhoto(file: File): Observable<ApiResponse<null>> {
    const body = new FormData();
    body.append('photo', file);
    return this.api.put<null>(API.SUPER_ADMIN_SETTINGS.UPLOAD_PHOTO, body);
  }

  removePhoto(): Observable<ApiResponse<null>> {
    return this.api.delete<null>(API.SUPER_ADMIN_SETTINGS.REMOVE_PHOTO);
  }
}
