import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import { AccountSettings, Holiday, OpeningBalance, PayrollRules } from '../models/account.model';
import { ApiService } from './api.service';

const PATHS = API.ACCOUNT_SETTINGS;

/** The rules salaries are worked out by, holidays and the start of the ledger. Admin only. */
@Injectable({ providedIn: 'root' })
export class AccountSettingsService {
  private readonly api = inject(ApiService);

  get(): Observable<AccountSettings> {
    return this.api.get<AccountSettings>(PATHS.GET).pipe(map(({ data }) => data));
  }

  updateRules(payload: PayrollRules): Observable<AccountSettings> {
    return this.put(PATHS.UPDATE_RULES, payload);
  }

  updateOpeningBalance(payload: OpeningBalance): Observable<AccountSettings> {
    return this.put(PATHS.UPDATE_OPENING_BALANCE, payload);
  }

  /** Closes up to and including this month; null opens all months again. */
  closeThrough(month: string | null): Observable<AccountSettings> {
    return this.put(PATHS.CLOSE, { month });
  }

  getHolidays(year: number): Observable<Holiday[]> {
    return this.api
      .get<Holiday[]>(PATHS.HOLIDAYS, toHttpParams({ year }))
      .pipe(map(({ data }) => data));
  }

  addHoliday(payload: Omit<Holiday, 'id'>): Observable<Holiday> {
    return this.api.post<Holiday>(PATHS.CREATE_HOLIDAY, payload).pipe(map(({ data }) => data));
  }

  removeHoliday(id: number): Observable<unknown> {
    return this.api.delete<unknown>(PATHS.DELETE_HOLIDAY(id));
  }

  private put(path: string, payload: object): Observable<AccountSettings> {
    return this.api.put<AccountSettings>(path, payload).pipe(map(({ data }) => data));
  }
}
