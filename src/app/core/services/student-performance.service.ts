import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { loadAllPages, toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import { ApiResponse } from '../models/api-response.model';
import { PageQuery } from '../models/page.model';
import {
  MyStudentsSummary,
  StudentPerformance,
  StudentPerformanceDetail,
  StudentPerformanceFilters,
  StudentPerformancePage,
  StudentRecord,
  StudentRecordFilters,
  StudentRecordsSummary,
} from '../models/student-performance.model';
import { ApiService } from './api.service';

/** The backend takes the teacher or student from the login, never from the request. */
@Injectable({ providedIn: 'root' })
export class StudentPerformanceService {
  constructor(private readonly api: ApiService) {}

  /** Teacher only: students of their own classes. */
  getMyStudents(query: StudentPerformanceFilters & PageQuery): Observable<ApiResponse<StudentPerformancePage>> {
    return this.api.get<StudentPerformancePage>(API.STUDENT_PERFORMANCE.MY_STUDENTS, toHttpParams(query));
  }

  getAllMyStudents(filters: StudentPerformanceFilters): Observable<StudentPerformance[]> {
    return loadAllPages((page) => this.getMyStudents({ ...filters, ...page }));
  }

  /** Admin only: every student of the school, with their fees. */
  getRecords(query: StudentRecordFilters & PageQuery): Observable<ApiResponse<StudentPerformancePage<StudentRecord>>> {
    return this.api.get<StudentPerformancePage<StudentRecord>>(API.STUDENT_PERFORMANCE.RECORDS, toHttpParams(query));
  }

  getAllRecords(filters: StudentRecordFilters): Observable<StudentRecord[]> {
    return loadAllPages((page) => this.getRecords({ ...filters, ...page }));
  }

  getRecordsSummary(): Observable<ApiResponse<StudentRecordsSummary>> {
    return this.api.get<StudentRecordsSummary>(API.STUDENT_PERFORMANCE.RECORDS_SUMMARY);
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
