import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import { ApiResponse } from '../models/api-response.model';
import {
  Complaint,
  ComplaintAttachment,
  ComplaintListQuery,
  ComplaintMessage,
  ComplaintPage,
  ComplaintThread,
  CreateComplaintPayload,
  CreateMyComplaintPayload,
  MyComplaintQuery,
  SchoolComplaintQuery,
  UpdateComplaintPayload,
} from '../models/Complaint.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class ComplaintsService {
  constructor(private readonly api: ApiService) {}

  /** Admin only: the complaints of the logged-in school. */
  getSchoolComplaints(query: SchoolComplaintQuery): Observable<ApiResponse<ComplaintPage>> {
    return this.api.get<ComplaintPage>(API.COMPLAINTS.LIST, toHttpParams(query));
  }

  /** Admin only: the teacher or student sees the new status and remarks. */
  updateReceivedComplaint(
    id: string,
    payload: UpdateComplaintPayload,
  ): Observable<ApiResponse<Complaint>> {
    return this.api.patch<Complaint>(API.COMPLAINTS.UPDATE_RECEIVED(id), payload);
  }

  /** Teacher or student: their own complaints. */
  getMyComplaints(query: MyComplaintQuery): Observable<ApiResponse<ComplaintPage>> {
    return this.api.get<ComplaintPage>(API.COMPLAINTS.MINE, toHttpParams(query));
  }

  /** Teacher or student; the backend takes the sender from the login. */
  createMyComplaint(payload: CreateMyComplaintPayload): Observable<ApiResponse<Complaint>> {
    return this.api.post<Complaint>(API.COMPLAINTS.CREATE_MINE, payload);
  }

  /** Teacher or student: one of their complaints with its replies. */
  getMyComplaint(id: string): Observable<ComplaintThread> {
    return this.api.get<ComplaintThread>(API.COMPLAINTS.GET_MINE(id)).pipe(map(({ data }) => data));
  }

  /** Answering a resolved complaint opens it again. */
  reply(id: string, message: string): Observable<ComplaintThread> {
    return this.api
      .post<ComplaintThread>(API.COMPLAINTS.REPLY(id), { message })
      .pipe(map(({ data }) => data));
  }

  withdraw(id: string): Observable<ComplaintThread> {
    return this.api
      .patch<ComplaintThread>(API.COMPLAINTS.WITHDRAW(id))
      .pipe(map(({ data }) => data));
  }

  /** Admin only: the replies on a received complaint. */
  getMessages(id: string): Observable<ComplaintMessage[]> {
    return this.api
      .get<ComplaintMessage[]>(API.COMPLAINTS.MESSAGES(id))
      .pipe(map(({ data }) => data));
  }

  createSchoolComplaint(payload: CreateComplaintPayload): Observable<ApiResponse<Complaint>> {
    const formData = new FormData();
    formData.append('subject', payload.subject);
    formData.append('description', payload.description);
    formData.append('category', payload.category);
    formData.append('module', payload.module);
    formData.append('priority', payload.priority);

    if (payload.stepsToReproduce) {
      formData.append('stepsToReproduce', payload.stepsToReproduce);
    }
    payload.attachments?.forEach((file) => formData.append('attachments', file));

    return this.api.post<Complaint>(API.COMPLAINTS.CREATE, formData);
  }

  downloadAttachment(attachment: ComplaintAttachment): Observable<Blob> {
    return this.api.getBlob(attachment.downloadUrl);
  }

  getComplaints(query: ComplaintListQuery): Observable<ApiResponse<ComplaintPage>> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('limit', query.limit)
      .set('sortBy', query.sortBy)
      .set('sortOrder', query.sortOrder);

    if (query.search) {
      params = params.set('search', query.search);
    }
    if (query.priority) {
      params = params.set('priority', query.priority);
    }
    if (query.status) {
      params = params.set('status', query.status);
    }

    return this.api.get<ComplaintPage>(API.SUPER_ADMIN.COMPLAINTS, params);
  }

  getComplaint(id: string): Observable<ApiResponse<Complaint>> {
    return this.api.get<Complaint>(API.SUPER_ADMIN.COMPLAINT(id));
  }

  updateComplaint(
    id: string,
    payload: UpdateComplaintPayload,
  ): Observable<ApiResponse<Complaint>> {
    return this.api.patch<Complaint>(API.SUPER_ADMIN.UPDATE_COMPLAINT(id), payload);
  }
}
