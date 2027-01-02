import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import {
  CreateExpensePayload,
  Expense,
  ExpensePage,
  RecurringExpense,
  SaveRecurringExpensePayload,
} from '../models/account.model';
import { PageQuery } from '../models/page.model';
import { ApiService } from './api.service';

const PATHS = API.EXPENSES;

/** What the school spends apart from salaries. Admin only. */
@Injectable({ providedIn: 'root' })
export class ExpensesService {
  private readonly api = inject(ApiService);

  getAll(
    query: PageQuery & { month: string; category: string; search: string },
  ): Observable<ExpensePage> {
    return this.api.get<ExpensePage>(PATHS.LIST, toHttpParams(query)).pipe(map(({ data }) => data));
  }

  getCategories(): Observable<string[]> {
    return this.api.get<string[]>(PATHS.CATEGORIES).pipe(map(({ data }) => data));
  }

  create(payload: CreateExpensePayload): Observable<Expense> {
    return this.api.post<Expense>(PATHS.CREATE, payload).pipe(map(({ data }) => data));
  }

  cancel(id: number): Observable<Expense> {
    return this.api.post<Expense>(PATHS.CANCEL(id)).pipe(map(({ data }) => data));
  }

  uploadBill(id: number, file: File): Observable<Expense> {
    const body = new FormData();
    body.append('bill', file);
    return this.api.put<Expense>(PATHS.UPLOAD_BILL(id), body).pipe(map(({ data }) => data));
  }

  getBill(id: number): Observable<Blob> {
    return this.api.getBlob(PATHS.BILL(id));
  }

  getRecurring(): Observable<RecurringExpense[]> {
    return this.api.get<RecurringExpense[]>(PATHS.RECURRING).pipe(map(({ data }) => data));
  }

  /** Adds one, or changes the one with `id`. */
  saveRecurring(
    id: number | null,
    payload: SaveRecurringExpensePayload,
  ): Observable<RecurringExpense[]> {
    return (
      id
        ? this.api.put<RecurringExpense[]>(PATHS.UPDATE_RECURRING(id), payload)
        : this.api.post<RecurringExpense[]>(PATHS.CREATE_RECURRING, payload)
    ).pipe(map(({ data }) => data));
  }

  removeRecurring(id: number): Observable<RecurringExpense[]> {
    return this.api
      .delete<RecurringExpense[]>(PATHS.DELETE_RECURRING(id))
      .pipe(map(({ data }) => data));
  }
}
