import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import {
  CreateInquiryPayload,
  FollowUpPayload,
  Inquiry,
  InquiryDetail,
  InquiryFilters,
  InquirySummary,
  UpdateInquiryPayload,
} from '../models/admission.model';
import { Page, PageQuery } from '../models/page.model';
import { ApiService } from './api.service';

const PATHS = API.ADMISSIONS;

/** Parents who asked about an admission. Admin only. */
@Injectable({ providedIn: 'root' })
export class AdmissionsService {
  private readonly api = inject(ApiService);

  getAll(query: InquiryFilters & PageQuery): Observable<Page<Inquiry>> {
    return this.api
      .get<Page<Inquiry>>(PATHS.LIST, toHttpParams(query))
      .pipe(map(({ data }) => data));
  }

  getSummary(): Observable<InquirySummary> {
    return this.api.get<InquirySummary>(PATHS.SUMMARY).pipe(map(({ data }) => data));
  }

  get(id: number): Observable<InquiryDetail> {
    return this.api.get<InquiryDetail>(PATHS.GET(id)).pipe(map(({ data }) => data));
  }

  create(payload: CreateInquiryPayload): Observable<InquiryDetail> {
    return this.api.post<InquiryDetail>(PATHS.CREATE, payload).pipe(map(({ data }) => data));
  }

  update(id: number, payload: UpdateInquiryPayload): Observable<InquiryDetail> {
    return this.api.put<InquiryDetail>(PATHS.UPDATE(id), payload).pipe(map(({ data }) => data));
  }

  remove(id: number): Observable<unknown> {
    return this.api.delete<unknown>(PATHS.DELETE(id)).pipe(map(({ data }) => data));
  }

  addFollowUp(id: number, payload: FollowUpPayload): Observable<InquiryDetail> {
    return this.api
      .post<InquiryDetail>(PATHS.ADD_FOLLOW_UP(id), payload)
      .pipe(map(({ data }) => data));
  }

  /** Marks the inquiry as admitted. */
  linkStudent(id: number, studentId: string): Observable<unknown> {
    return this.api
      .patch<unknown>(PATHS.LINK_STUDENT(id), { studentId })
      .pipe(map(({ data }) => data));
  }
}
