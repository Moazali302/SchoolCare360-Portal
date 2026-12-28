import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API } from '../constants/api.constants';
import { ApiResponse } from '../models/api-response.model';
import {
  CampusLocation,
  CampusLocationPayload,
  SchoolFeeAccount,
  SchoolProfile,
  SchoolProfilePayload,
} from '../models/school-settings.model';
import { ApiService } from './api.service';

/** Admin only. The backend takes the school from the login, never from the request. */
@Injectable({ providedIn: 'root' })
export class SchoolSettingsService {
  constructor(private readonly api: ApiService) {}

  getProfile(): Observable<ApiResponse<SchoolProfile>> {
    return this.api.get<SchoolProfile>(API.SCHOOL_SETTINGS.PROFILE);
  }

  updateProfile(payload: SchoolProfilePayload): Observable<ApiResponse<SchoolProfile>> {
    return this.api.put<SchoolProfile>(API.SCHOOL_SETTINGS.UPDATE_PROFILE, payload);
  }

  getLogo(): Observable<Blob> {
    return this.api.getBlob(API.SCHOOL_SETTINGS.LOGO);
  }

  uploadLogo(file: File): Observable<ApiResponse<null>> {
    const body = new FormData();
    body.append('logo', file);
    return this.api.put<null>(API.SCHOOL_SETTINGS.UPLOAD_LOGO, body);
  }

  removeLogo(): Observable<ApiResponse<null>> {
    return this.api.delete<null>(API.SCHOOL_SETTINGS.REMOVE_LOGO);
  }

  /** Null until the school has set one. */
  getFeeAccount(): Observable<ApiResponse<SchoolFeeAccount | null>> {
    return this.api.get<SchoolFeeAccount | null>(API.SCHOOL_SETTINGS.FEE_ACCOUNT);
  }

  updateFeeAccount(payload: SchoolFeeAccount): Observable<ApiResponse<SchoolFeeAccount>> {
    return this.api.put<SchoolFeeAccount>(API.SCHOOL_SETTINGS.UPDATE_FEE_ACCOUNT, payload);
  }

  removeFeeAccount(): Observable<ApiResponse<null>> {
    return this.api.delete<null>(API.SCHOOL_SETTINGS.REMOVE_FEE_ACCOUNT);
  }

  getCampus(): Observable<ApiResponse<CampusLocation>> {
    return this.api.get<CampusLocation>(API.SCHOOL_SETTINGS.CAMPUS);
  }

  updateCampus(payload: CampusLocationPayload): Observable<ApiResponse<CampusLocation>> {
    return this.api.put<CampusLocation>(API.SCHOOL_SETTINGS.UPDATE_CAMPUS, payload);
  }
}
