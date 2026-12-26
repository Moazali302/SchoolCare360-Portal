import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { loadAllPages, toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import { ApiResponse } from '../models/api-response.model';
import {
  CreateLeavePayload,
  LeaveFilters,
  LeaveRequest,
  LeaveSummary,
} from '../models/leave-request.model';
import { Page, PageQuery } from '../models/page.model';
import { ApiService } from './api.service';

/** The backend takes the teacher or admin from the login, never from the request. */
@Injectable({ providedIn: 'root' })
export class LeaveRequestsService {
  constructor(private readonly api: ApiService) {}

  /** Teacher only. */
  getMine(query: PageQuery): Observable<ApiResponse<Page<LeaveRequest>>> {
    return this.api.get<Page<LeaveRequest>>(API.LEAVES.MY, toHttpParams(query));
  }

  /** Teacher only. */
  create(payload: CreateLeavePayload): Observable<ApiResponse<LeaveRequest>> {
    return this.api.post<LeaveRequest>(API.LEAVES.CREATE, payload);
  }

  /** Admin only, like everything below. */
  getAll(query: LeaveFilters & PageQuery): Observable<ApiResponse<Page<LeaveRequest>>> {
    return this.api.get<Page<LeaveRequest>>(API.LEAVES.LIST, toHttpParams(query));
  }

  getEvery(filters: LeaveFilters): Observable<LeaveRequest[]> {
    return loadAllPages((page) => this.getAll({ ...filters, ...page }));
  }

  getSummary(): Observable<ApiResponse<LeaveSummary>> {
    return this.api.get<LeaveSummary>(API.LEAVES.SUMMARY);
  }

  approve(id: number, remark: string): Observable<ApiResponse<LeaveRequest>> {
    return this.api.patch<LeaveRequest>(API.LEAVES.APPROVE(id), { remark });
  }

  reject(id: number, remark: string): Observable<ApiResponse<LeaveRequest>> {
    return this.api.patch<LeaveRequest>(API.LEAVES.REJECT(id), { remark });
  }
}
