import { Injectable, inject } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API } from '../constants/api.constants';
import { silentRequest } from '../interceptors/silent-request';
import { AdminDashboard } from '../models/admin-dashboard.model';
import { ApiResponse } from '../models/api-response.model';
import { ApiService } from './api.service';

/** Admin only. The backend takes the school from the login, never from the request. */
@Injectable({ providedIn: 'root' })
export class AdminDashboardService {
  private readonly api = inject(ApiService);

  /** `isSilent` is for background refreshes. */
  getDashboard(isSilent = false): Observable<ApiResponse<AdminDashboard>> {
    return this.api.get<AdminDashboard>(
      API.ADMIN.DASHBOARD,
      new HttpParams(),
      isSilent ? silentRequest() : undefined,
    );
  }
}
