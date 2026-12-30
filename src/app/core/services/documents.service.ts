import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import {
  AdmitCard,
  CardSheet,
  CardsQuery,
  Certificate,
  CertificateType,
  IssueCertificatePayload,
  ResultCardSheet,
} from '../models/document.model';
import { Page, PageQuery } from '../models/page.model';
import { ApiService } from './api.service';

const PATHS = API.DOCUMENTS;

/** Certificates and exam cards of the students. Admin only. */
@Injectable({ providedIn: 'root' })
export class DocumentsService {
  private readonly api = inject(ApiService);

  getCertificates(
    query: PageQuery & { type: CertificateType; search: string },
  ): Observable<Page<Certificate>> {
    return this.api
      .get<Page<Certificate>>(PATHS.CERTIFICATES, toHttpParams(query))
      .pipe(map(({ data }) => data));
  }

  getCertificate(id: number): Observable<Certificate> {
    return this.api.get<Certificate>(PATHS.CERTIFICATE(id)).pipe(map(({ data }) => data));
  }

  issue(payload: IssueCertificatePayload): Observable<Certificate> {
    return this.api.post<Certificate>(PATHS.ISSUE, payload).pipe(map(({ data }) => data));
  }

  cancel(id: number): Observable<Certificate> {
    return this.api.patch<Certificate>(PATHS.CANCEL(id)).pipe(map(({ data }) => data));
  }

  getStudentDues(studentId: string): Observable<{ bills: number; amount: number }> {
    return this.api
      .get<{ bills: number; amount: number }>(PATHS.STUDENT_DUES(studentId))
      .pipe(map(({ data }) => data));
  }

  getAdmitCards(examId: number, query: CardsQuery): Observable<CardSheet<AdmitCard>> {
    return this.api
      .get<CardSheet<AdmitCard>>(PATHS.ADMIT_CARDS(examId), toHttpParams(query))
      .pipe(map(({ data }) => data));
  }

  getResultCards(examId: number, query: CardsQuery): Observable<ResultCardSheet> {
    return this.api
      .get<ResultCardSheet>(PATHS.RESULT_CARDS(examId), toHttpParams(query))
      .pipe(map(({ data }) => data));
  }
}
