import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { EMPTY, Observable, expand, map, reduce } from 'rxjs';
import { API } from '../constants/api.constants';
import { ApiResponse } from '../models/api-response.model';
import {
  MyStudentsSummary,
  StudentPerformance,
  StudentPerformanceDetail,
  StudentPerformanceFilters,
  StudentPerformancePage,
} from '../models/student-performance.model';
import { ApiService } from './api.service';

const MAX_PAGE_SIZE = 100;

/** The backend takes the teacher or student from the login, never from the request. */
@Injectable({ providedIn: 'root' })
export class StudentPerformanceService {
  constructor(private readonly api: ApiService) {}

  /** Teacher only: students of their own classes. */
  getMyStudents(
    query: StudentPerformanceFilters & { page: number; limit: number },
  ): Observable<ApiResponse<StudentPerformancePage>> {
    // The API rejects blank filters, so they are left out.
    const entries = Object.entries(query).filter(([, value]) => value !== undefined && value !== '');
    return this.api.get<StudentPerformancePage>(
      API.STUDENT_PERFORMANCE.MY_STUDENTS,
      new HttpParams({ fromObject: Object.fromEntries(entries) }),
    );
  }

  /** Every matching student, page by page, for the export. */
  getAllMyStudents(filters: StudentPerformanceFilters): Observable<StudentPerformance[]> {
    const load = (page: number) => this.getMyStudents({ ...filters, page, limit: MAX_PAGE_SIZE });
    return load(1).pipe(
      expand(({ data }) => (data.page < data.totalPages ? load(data.page + 1) : EMPTY)),
      map(({ data }) => data.items),
      reduce((all, items) => all.concat(items), [] as StudentPerformance[]),
    );
  }

  getMySummary(): Observable<ApiResponse<MyStudentsSummary>> {
    return this.api.get<MyStudentsSummary>(API.STUDENT_PERFORMANCE.MY_SUMMARY);
  }

  /** Admins and the student's teachers. */
  getStudent(studentId: string): Observable<ApiResponse<StudentPerformanceDetail>> {
    return this.api.get<StudentPerformanceDetail>(API.STUDENT_PERFORMANCE.GET(studentId));
  }

  /** Student only: their own performance. */
  getOwn(): Observable<ApiResponse<StudentPerformanceDetail>> {
    return this.api.get<StudentPerformanceDetail>(API.STUDENT_PERFORMANCE.OWN);
  }

  /** Teacher only; an empty remark removes the saved one. */
  saveRemark(studentId: string, remark: string): Observable<ApiResponse<StudentPerformanceDetail>> {
    return this.api.put<StudentPerformanceDetail>(API.STUDENT_PERFORMANCE.SAVE_REMARK(studentId), { remark });
  }
}
