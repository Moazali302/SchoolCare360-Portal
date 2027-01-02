import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import { MarkStaffPayload, StaffDay, StaffMonth } from '../models/staff-attendance.model';
import { ApiService } from './api.service';

const PATHS = API.STAFF_ATTENDANCE;

/** The attendance of staff without a login, marked by the admin. */
@Injectable({ providedIn: 'root' })
export class StaffAttendanceService {
  private readonly api = inject(ApiService);

  getDay(date: string): Observable<StaffDay> {
    return this.api.get<StaffDay>(PATHS.DAY, toHttpParams({ date })).pipe(map(({ data }) => data));
  }

  getMonth(staffId: number, month: string): Observable<StaffMonth> {
    return this.api
      .get<StaffMonth>(PATHS.MONTH(staffId), toHttpParams({ month }))
      .pipe(map(({ data }) => data));
  }

  /** Answers with the first day of it. */
  mark(payload: MarkStaffPayload): Observable<StaffDay> {
    return this.api.put<StaffDay>(PATHS.MARK, payload).pipe(map(({ data }) => data));
  }
}
