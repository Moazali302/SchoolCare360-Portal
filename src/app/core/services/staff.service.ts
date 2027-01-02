import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import {
  CreateAdvancePayload,
  SaveStaffPayload,
  StaffAccount,
  StaffMember,
} from '../models/account.model';
import { Page, PageQuery } from '../models/page.model';
import { ApiService } from './api.service';

/** Everyone the school pays, with their salary and advances. Admin only. */
@Injectable({ providedIn: 'root' })
export class StaffService {
  private readonly api = inject(ApiService);

  getAll(
    query: PageQuery & { search: string; kind: string; hasLeft: string },
  ): Observable<Page<StaffMember>> {
    return this.api
      .get<Page<StaffMember>>(API.STAFF.LIST, toHttpParams(query))
      .pipe(map(({ data }) => data));
  }

  get(id: number): Observable<StaffMember> {
    return this.api.get<StaffMember>(API.STAFF.GET(id)).pipe(map(({ data }) => data));
  }

  create(payload: SaveStaffPayload): Observable<StaffMember> {
    return this.api.post<StaffMember>(API.STAFF.CREATE, payload).pipe(map(({ data }) => data));
  }

  update(id: number, payload: SaveStaffPayload): Observable<StaffMember> {
    return this.api.put<StaffMember>(API.STAFF.UPDATE(id), payload).pipe(map(({ data }) => data));
  }

  getAccount(id: number): Observable<StaffAccount> {
    return this.api.get<StaffAccount>(API.PAYROLL.STAFF_ACCOUNT(id)).pipe(map(({ data }) => data));
  }

  giveAdvance(id: number, payload: CreateAdvancePayload): Observable<StaffAccount> {
    return this.api
      .post<StaffAccount>(API.PAYROLL.CREATE_ADVANCE(id), payload)
      .pipe(map(({ data }) => data));
  }

  cancelAdvance(advanceId: number): Observable<StaffAccount> {
    return this.api
      .post<StaffAccount>(API.PAYROLL.CANCEL_ADVANCE(advanceId))
      .pipe(map(({ data }) => data));
  }
}
