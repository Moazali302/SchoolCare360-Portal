import { Injectable, inject } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API } from '../constants/api.constants';
import { silentRequest } from '../interceptors/silent-request';
import { ApiResponse } from '../models/api-response.model';
import { TeacherDashboard } from '../models/teacher-dashboard.model';
import { ApiService } from './api.service';

/** Teacher only. The backend takes the teacher from the login, never from the request. */
@Injectable({ providedIn: 'root' })
export class TeacherDashboardService {
  private readonly api = inject(ApiService);

  /** `isSilent` is for background refreshes. */
  getDashboard(isSilent = false): Observable<ApiResponse<TeacherDashboard>> {
    return this.api.get<TeacherDashboard>(
      API.TEACHER_DASHBOARD,
      new HttpParams(),
      isSilent ? silentRequest() : undefined,
    );
  }
}
