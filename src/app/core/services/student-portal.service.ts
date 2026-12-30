import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import {
  DateSheet,
  FamilyMember,
  StudentAttendanceRecord,
  StudentContactPayload,
  StudentDashboard,
  StudentFees,
  StudentProfile,
  StudentResults,
  StudentVoucher,
  StudentWeek,
} from '../models/student-portal.model';
import { ApiService } from './api.service';

/** The signed-in student's own data; the backend takes the student from the login. */
@Injectable({ providedIn: 'root' })
export class StudentPortalService {
  private readonly api = inject(ApiService);

  getDashboard(): Observable<StudentDashboard> {
    return this.get(API.STUDENT_PORTAL.DASHBOARD);
  }

  getSchedule(): Observable<StudentWeek> {
    return this.get(API.STUDENT_PORTAL.SCHEDULE);
  }

  getDateSheet(): Observable<DateSheet> {
    return this.get(API.STUDENT_PORTAL.DATE_SHEET);
  }

  /** The latest exam unless one is given. */
  getResults(examId?: number): Observable<StudentResults> {
    return this.get(API.STUDENT_PORTAL.RESULTS, { examId });
  }

  getAttendance(): Observable<StudentAttendanceRecord> {
    return this.get(API.STUDENT_PORTAL.ATTENDANCE);
  }

  getFees(): Observable<StudentFees> {
    return this.get(API.STUDENT_PORTAL.FEES);
  }

  /** The newest voucher unless a bill is given. */
  getVoucher(billId?: string): Observable<StudentVoucher> {
    return this.get(API.STUDENT_PORTAL.VOUCHER, { billId });
  }

  /** Empty without a family account. */
  getFamily(): Observable<FamilyMember[]> {
    return this.get(API.STUDENT_PORTAL.FAMILY);
  }

  getProfile(): Observable<StudentProfile> {
    return this.get(API.STUDENT_PORTAL.PROFILE);
  }

  updateContact(payload: StudentContactPayload): Observable<StudentProfile> {
    return this.api
      .put<StudentProfile>(API.STUDENT_PORTAL.UPDATE_CONTACT, payload)
      .pipe(map(({ data }) => data));
  }

  private get<T>(path: string, query: object = {}): Observable<T> {
    return this.api.get<T>(path, toHttpParams(query)).pipe(map(({ data }) => data));
  }
}
