import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import { Page, PageQuery } from '../models/page.model';
import {
  CreateStudentLeavePayload,
  StudentLeave,
  StudentLeaveFilters,
} from '../models/student-leave.model';
import { ApiService } from './api.service';

/** The backend takes the student, teacher or admin from the login, never from the request. */
@Injectable({ providedIn: 'root' })
export class StudentLeavesService {
  private readonly api = inject(ApiService);

  /** Student only. */
  getMine(query: PageQuery): Observable<Page<StudentLeave>> {
    return this.api
      .get<Page<StudentLeave>>(API.STUDENT_LEAVES.MINE, toHttpParams(query))
      .pipe(map(({ data }) => data));
  }

  /** Student only. */
  create(payload: CreateStudentLeavePayload): Observable<StudentLeave> {
    return this.api
      .post<StudentLeave>(API.STUDENT_LEAVES.CREATE, payload)
      .pipe(map(({ data }) => data));
  }

  /** Requests of the whole school for an admin, of their classes for a teacher. */
  getAll(query: StudentLeaveFilters & PageQuery): Observable<Page<StudentLeave>> {
    return this.api
      .get<Page<StudentLeave>>(API.STUDENT_LEAVES.LIST, toHttpParams(query))
      .pipe(map(({ data }) => data));
  }

  approve(id: number, remark: string): Observable<StudentLeave> {
    return this.api
      .patch<StudentLeave>(API.STUDENT_LEAVES.APPROVE(id), { remark })
      .pipe(map(({ data }) => data));
  }

  reject(id: number, remark: string): Observable<StudentLeave> {
    return this.api
      .patch<StudentLeave>(API.STUDENT_LEAVES.REJECT(id), { remark })
      .pipe(map(({ data }) => data));
  }
}
