import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import { ApiResponse } from '../models/api-response.model';
import { PageQuery } from '../models/page.model';
import {
  CheckIn,
  CheckInDecision,
  CheckInPayload,
  MyAttendance,
  TeacherDayFilters,
  TeacherDayPage,
  TeacherMonthReport,
} from '../models/teacher-attendance.model';
import { ApiService } from './api.service';

/** The backend takes the teacher or admin from the login, never from the request. */
@Injectable({ providedIn: 'root' })
export class TeacherAttendanceService {
  constructor(private readonly api: ApiService) {}

  /** Teacher only. */
  getMine(): Observable<ApiResponse<MyAttendance>> {
    return this.api.get<MyAttendance>(API.TEACHER_ATTENDANCE.MINE);
  }

  /** Teacher only, once a day. */
  markMine(payload: CheckInPayload): Observable<ApiResponse<MyAttendance>> {
    return this.api.post<MyAttendance>(API.TEACHER_ATTENDANCE.MARK, payload);
  }

  /** Admin only: every teacher on one day. */
  getDay(query: TeacherDayFilters & PageQuery): Observable<ApiResponse<TeacherDayPage>> {
    return this.api.get<TeacherDayPage>(API.TEACHER_ATTENDANCE.DAY, toHttpParams(query));
  }

  /** Admin only: `month` is "YYYY-MM". */
  getMonthlyReport(month: string): Observable<ApiResponse<TeacherMonthReport[]>> {
    return this.api.get<TeacherMonthReport[]>(
      API.TEACHER_ATTENDANCE.MONTHLY_REPORT,
      new HttpParams().set('month', month),
    );
  }

  /** Admin only, for check-ins outside the campus. */
  review(checkInId: number, decision: CheckInDecision): Observable<ApiResponse<CheckIn>> {
    return this.api.put<CheckIn>(API.TEACHER_ATTENDANCE.REVIEW(checkInId), { decision });
  }
}
